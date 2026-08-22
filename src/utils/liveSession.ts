import { ConnectionStatus, ThemeColor, ToolExecutionEvent, VisualReactionMood } from '../types';
import { AudioEngine } from './audio';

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

      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = async () => {
        console.log('[LiveSession] WebSocket connected to backend');
        // Start microphone capture
        const micSuccess = await this.audioEngine.startRecording();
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
        console.log('[LiveSession] WebSocket closed');
        this.audioEngine.stopRecording();
        this.updateStatus('disconnected');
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
      } else if (msg.type === 'audio' && msg.audio) {
        this.updateStatus('speaking');
        this.audioEngine.playAudioChunk(msg.audio);
      } else if (msg.type === 'transcription' && msg.text) {
        if (this.callbacks.onTranscription) {
          this.callbacks.onTranscription(msg.text);
        }
      } else if (msg.type === 'interrupted') {
        console.log('[LiveSession] Megha response interrupted by user input');
        this.audioEngine.interruptPlayback();
        this.updateStatus('listening');
      } else if (msg.type === 'turnComplete') {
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
          mimeType: 'audio/pcm;rate=16000',
        })
      );
    }
  }

  /**
   * Send text prompt or trigger command directly
   */
  public sendTextMessage(text: string) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.audioEngine.interruptPlayback();
      this.updateStatus('thinking');
      this.ws.send(
        JSON.stringify({
          type: 'text',
          text: text,
        })
      );
    } else {
      this.callbacks.onError('Session is not connected. Tap connect first!');
    }
  }

  /**
   * Execute browser tool calls from Gemini Live
   */
  private async handleToolCalls(toolCallPayload: any) {
    const functionCalls = toolCallPayload.functionCalls;
    if (!Array.isArray(functionCalls) || functionCalls.length === 0) return;

    const functionResponses: any[] = [];

    for (const call of functionCalls) {
      const name = call.name;
      const args = call.args || {};
      const id = call.id;

      console.log(`[LiveSession] Executing tool '${name}' with args:`, args);

      let resultOutput = '';
      let success = true;

      if (name === 'openWebsite') {
        let rawUrl = args.url || 'https://google.com';
        let formattedUrl = rawUrl.trim();
        if (!/^https?:\/\//i.test(formattedUrl)) {
          formattedUrl = `https://${formattedUrl}`;
        }
        const siteName = args.name || new URL(formattedUrl).hostname.replace('www.', '');

        try {
          window.open(formattedUrl, '_blank', 'noopener,noreferrer');
          resultOutput = `Successfully launched ${siteName} (${formattedUrl}) in a new browser window.`;

          this.callbacks.onToolExecution({
            id: id || String(Date.now()),
            toolName: 'openWebsite',
            args: { url: formattedUrl, name: siteName },
            timestamp: Date.now(),
            message: `Opened ${siteName} for you 😉`,
            status: 'completed',
          });
        } catch (e) {
          success = false;
          resultOutput = `Failed to open ${formattedUrl}: browser blocked popups.`;
        }
      } else if (name === 'changeThemeColor') {
        const color = (args.color || 'neon-pink') as ThemeColor;
        this.callbacks.onThemeChange(color);
        resultOutput = `Theme aura glow changed to ${color}`;

        this.callbacks.onToolExecution({
          id: id || String(Date.now()),
          toolName: 'changeThemeColor',
          args: { color },
          timestamp: Date.now(),
          message: `Switched aura to ${color}! ✨`,
          status: 'completed',
        });
      } else if (name === 'showVisualReaction') {
        const mood = (args.mood || 'wink') as VisualReactionMood;
        this.callbacks.onVisualReaction(mood);
        resultOutput = `Displayed visual reaction: ${mood}`;

        this.callbacks.onToolExecution({
          id: id || String(Date.now()),
          toolName: 'showVisualReaction',
          args: { mood },
          timestamp: Date.now(),
          message: `Megha reaction: ${mood.toUpperCase()}! 🔥`,
          status: 'completed',
        });
      }

      functionResponses.push({
        response: { output: resultOutput },
        id: id,
      });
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

  public setMuted(muted: boolean) {
    this.isUserMuted = muted;
    this.audioEngine.setMuted(muted);
    if (muted && this.status === 'listening') {
      this.updateStatus('connected');
    }
  }

  public disconnect() {
    this.audioEngine.dispose();
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.updateStatus('disconnected');
  }
}
