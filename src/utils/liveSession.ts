import { ConnectionStatus, ThemeColor, ToolExecutionEvent, VisualReactionMood } from '../types';
import { AudioEngine } from './audio';
import { MOODS, THEMES, cleanUrl, pick } from './tools';

export interface LiveSessionCallbacks {
  onStatusChange: (status: ConnectionStatus) => void;
  onVolumeChange: (inputVol: number, outputVol: number) => void;
  onToolExecution: (event: ToolExecutionEvent) => void;
  onThemeChange: (theme: ThemeColor) => void;
  onVisualReaction: (mood: VisualReactionMood) => void;
  onError: (errorMsg: string) => void;
  onTranscription?: (text: string) => void;
}

export class LiveSessionManager {
  private ws: WebSocket | null = null;
  private audioEngine: AudioEngine;
  private callbacks: LiveSessionCallbacks;
  
  private status: ConnectionStatus = 'disconnected';
  private isUserMuted: boolean = false;
  private queuedText: string[] = [];
  private caption = '';

  constructor(callbacks: LiveSessionCallbacks) {
    this.callbacks = callbacks;
    this.audioEngine = new AudioEngine();

    this.audioEngine.setOnAudioData((base64Pcm) => {
      this.sendAudioFrame(base64Pcm);
    });

    this.audioEngine.setOnVolume((inputVol, outputVol) => {
      this.callbacks.onVolumeChange(inputVol, outputVol);

      // Auto-update high level visual state based on audio levels if connected
      if (this.status === 'connected' || this.status === 'listening' || this.status === 'speaking') {
        if (outputVol > 0.08) {
          this.updateStatus('speaking');
        } else if (inputVol > 0.08) {
          this.updateStatus('listening');
        } else {
          this.updateStatus('connected');
        }
      }
    });
  }

  private updateStatus(newStatus: ConnectionStatus) {
    if (this.status !== newStatus) {
      this.status = newStatus;
      this.callbacks.onStatusChange(newStatus);
    }
  }

  public getStatus(): ConnectionStatus {
    return this.status;
  }

  /**
   * Connect to Gemini Live WebSocket via Express backend
   */
  public async connect(): Promise<boolean> {
    if (this.status === 'connecting' || this.status === 'connected' || this.status === 'listening' || this.status === 'speaking') {
      return true;
    }

    this.updateStatus('connecting');

    try {
      // Determine protocol (ws: or wss:)
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/api/live`;

      const ws = new WebSocket(wsUrl);
      this.ws = ws;

      this.ws.onopen = async () => {
        console.log('[LiveSession] WebSocket connected to backend');
        // Start microphone capture
        const micSuccess = await this.audioEngine.startRecording();
        if (this.ws !== ws) {
          this.audioEngine.stopRecording(); // the user disconnected while the browser was asking for the microphone
          return;
        }
        if (!micSuccess) {
          this.callbacks.onError('Microphone access was denied or unavailable.');
        }
      };

      this.ws.onmessage = (event) => {
        this.handleServerMessage(event.data);
      };

      this.ws.onerror = (err) => {
        console.error('[LiveSession] WebSocket error:', err);
        this.callbacks.onError('Connection error to Megha AI backend.');
        this.updateStatus('error');
      };

      this.ws.onclose = () => {
        if (this.ws !== ws) return;
        this.ws = null;
        this.queuedText = [];
        this.audioEngine.stopRecording();
        this.audioEngine.interruptPlayback();
        if (this.status !== 'error') this.updateStatus('disconnected'); // keep an error visible
      };

      return true;
    } catch (err) {
      console.error('[LiveSession] Failed to connect:', err);
      this.callbacks.onError('Failed to initiate live session connection.');
      this.updateStatus('error');
      return false;
    }
  }

  /**
   * Handle incoming messages from Express backend
   */
  private handleServerMessage(rawData: string) {
    try {
      const msg = JSON.parse(rawData);

      if (msg.type === 'connected') {
        this.updateStatus('connected');
        this.queuedText.splice(0).forEach((text) => this.sendTextMessage(text));
      } else if (msg.type === 'audio' && msg.audio) {
        this.updateStatus('speaking');
        this.audioEngine.playAudioChunk(msg.audio);
      } else if (msg.type === 'transcription' && msg.text) {
        this.caption = (this.caption + msg.text).slice(-300);
        this.callbacks.onTranscription?.(this.caption);
      } else if (msg.type === 'interrupted') {
        console.log('[LiveSession] Megha response interrupted by user input');
        this.audioEngine.interruptPlayback();
        this.caption = '';
        this.updateStatus('listening');
      } else if (msg.type === 'turnComplete') {
        this.caption = '';
        this.updateStatus('listening');
      } else if (msg.type === 'toolCall' && msg.toolCall) {
        this.handleToolCalls(msg.toolCall);
      } else if (msg.type === 'error') {
        this.callbacks.onError(msg.message || 'Error received from Megha session.');
        this.updateStatus('error');
      }
    } catch (e) {
      console.error('[LiveSession] Error handling server message:', e);
    }
  }

  /**
   * Send microphone audio frame to server
   */
  private sendAudioFrame(base64Pcm: string) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN && !this.isUserMuted) {
      this.ws.send(
        JSON.stringify({
          type: 'audio',
          audio: base64Pcm,
                  })
      );
    }
  }

  /**
   * Send text prompt or trigger command directly
   */
  public sendTextMessage(text: string) {
    if (this.status === 'connecting') {
      this.queuedText.push(text); // sent as soon as the session is ready
    } else if (this.ws?.readyState === WebSocket.OPEN) {
      this.audioEngine.interruptPlayback();
      this.updateStatus('thinking');
      this.ws.send(JSON.stringify({ type: 'text', text }));
    } else {
      this.callbacks.onError('Not connected. Press Start Voice Chat first.');
    }
  }

  /**
   * Execute browser tool calls from Gemini Live
   */
  private async handleToolCalls(toolCallPayload: any) {
    const functionCalls = toolCallPayload.functionCalls;
    if (!Array.isArray(functionCalls) || functionCalls.length === 0) return;

    const functionResponses: any[] = [];

    for (const { id, name, args = {} } of functionCalls) {
      const response = this.runTool(name, args);
      if (response.message) {
        this.callbacks.onToolExecution({
          id: id || crypto.randomUUID(),
          toolName: name,
          args: response.args,
          timestamp: Date.now(),
          message: response.message,
          status: 'completed',
        });
      }
      functionResponses.push({ id, name, response: { output: response.output } });
    }

    // Send tool response back to Gemini Live
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(
        JSON.stringify({
          type: 'toolResponse',
          functionResponses: functionResponses,
        })
      );
    }
  }

  /** The model chooses the arguments, so every value is checked first. */
  private runTool(name: string, args: any): { output: string; message?: string; args?: any } {
    if (name === 'openWebsite') {
      const url = cleanUrl(args.url);
      if (!url) return { output: 'Failed: this is not a valid web address.' };
      const site = String(args.name || new URL(url).hostname.replace('www.', '')).slice(0, 60);
      const tab = window.open(url, '_blank');
      if (tab) tab.opener = null;
      return tab
        ? { output: `Opened ${site}.`, message: `Opened ${site} for you 😉`, args: { url, name: site } }
        : { output: `The browser blocked the new tab. The user can press the link for ${site} on the screen.`,
            message: `Your browser blocked the tab. Tap to open ${site}:`, args: { url, name: site } };
    }
    if (name === 'changeThemeColor') {
      const color = pick(args.color, THEMES);
      if (!color) return { output: `Failed: choose one of ${THEMES.join(', ')}.` };
      this.callbacks.onThemeChange(color);
      return { output: `The color is now ${color}.`, message: `Switched aura to ${color}! ✨`, args: { color } };
    }
    if (name === 'showVisualReaction') {
      const mood = pick(args.mood, MOODS);
      if (!mood) return { output: `Failed: choose one of ${MOODS.join(', ')}.` };
      this.callbacks.onVisualReaction(mood);
      return { output: `Showed ${mood}.`, message: `Megha reaction: ${mood.toUpperCase()}! 🔥`, args: { mood } };
    }
    return { output: `Failed: there is no tool called ${name}.` };
  }

  public setMuted(muted: boolean) {
    this.isUserMuted = muted;
    this.audioEngine.setMuted(muted);
    if (muted && this.status === 'listening') {
      this.updateStatus('connected');
    }
  }

  public disconnect() {
    this.audioEngine.stopRecording();
    this.audioEngine.interruptPlayback();
    const ws = this.ws;
    this.ws = null;
    this.queuedText = [];
    ws?.close();
    this.updateStatus('disconnected');
  }

  /** Frees everything. Use it when the page goes away. */
  public dispose() {
    this.disconnect();
    this.audioEngine.dispose();
  }
}
