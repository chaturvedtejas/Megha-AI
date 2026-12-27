// Connects a browser WebSocket to a Gemini Live session.
import type { IncomingMessage, Server } from 'node:http';
import { GoogleGenAI, Modality, type LiveServerMessage } from '@google/genai';
import { WebSocket, WebSocketServer } from 'ws';
import { PERSONA, TOOLS } from './persona';

export interface LiveSession {
  sendRealtimeInput(input: any): void;
  sendToolResponse(input: any): void;
  close(): void;
}
export interface LiveCallbacks {
  onmessage(message: LiveServerMessage): void;
  onclose(): void;
  onerror(error: { message?: string }): void;
}
export type ConnectLive = (callbacks: LiveCallbacks) => Promise<LiveSession>;

export function geminiLive(apiKey: string): ConnectLive {
  const ai = new GoogleGenAI({ apiKey });
  return (callbacks) => ai.live.connect({
    model: process.env.GEMINI_LIVE_MODEL || 'gemini-3.1-flash-live-preview',
    config: {
      responseModalities: [Modality.AUDIO],
      outputAudioTranscription: {},
      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: process.env.GEMINI_VOICE || 'Aoede' } } },
      systemInstruction: PERSONA,
      tools: TOOLS,
    },
    callbacks,
  });
}

// Browsers always send the page address. Only our own page may use the API key.
export function sameOrigin(req: IncomingMessage): boolean {
  try {
    return new URL(req.headers.origin ?? '').host === req.headers.host;
  } catch {
    return false;
  }
}

export function attachLive(server: Server, connect: ConnectLive | null, maxSessions = 3) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 1024 * 1024 });

  server.on('upgrade', (req, socket, head) => {
    if (new URL(req.url ?? '/', 'http://localhost').pathname !== '/api/live') return; // Vite handles its own sockets
    if (!sameOrigin(req)) {
      socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => void handle(ws));
  });

  async function handle(ws: WebSocket) {
    const send = (data: object) => ws.readyState === WebSocket.OPEN && ws.send(JSON.stringify(data));
    const fail = (message: string) => {
      send({ type: 'error', message });
      ws.close();
    };
    ws.on('error', () => ws.terminate());
    if (!connect) return fail('GEMINI_API_KEY is not set on the server. See the README.');
    if (wss.clients.size > maxSessions) return fail('Too many open sessions. Close another tab first.');

    let session: LiveSession | null = null;
    const waiting: any[] = [];

    const forward = (data: any) => {
      if (data.type === 'audio' && typeof data.audio === 'string') {
        session!.sendRealtimeInput({ audio: { data: data.audio, mimeType: 'audio/pcm;rate=16000' } });
      } else if (data.type === 'text' && typeof data.text === 'string') {
        session!.sendRealtimeInput({ text: data.text.slice(0, 2000) });
      } else if (data.type === 'toolResponse' && Array.isArray(data.functionResponses)) {
        session!.sendToolResponse({ functionResponses: data.functionResponses });
      }
    };

    // Listen before Gemini is ready, so that early messages are not lost.
    ws.on('message', (raw) => {
      try {
        const data = JSON.parse(raw.toString());
        if (session) forward(data);
        else if (data?.type === 'text' && waiting.length < 5) waiting.push(data);
      } catch (err) {
        console.warn('[Live] Ignored a bad message:', (err as Error).message);
      }
    });
    ws.on('close', () => session?.close());

    try {
      const live = await connect({
        onmessage: (message) => {
          const content = message.serverContent;
          for (const part of content?.modelTurn?.parts ?? []) {
            if (part.inlineData?.data) send({ type: 'audio', audio: part.inlineData.data });
          }
          if (content?.outputTranscription?.text) send({ type: 'transcription', text: content.outputTranscription.text });
          if (content?.interrupted) send({ type: 'interrupted' });
          if (content?.turnComplete) send({ type: 'turnComplete' });
          if (message.toolCall) send({ type: 'toolCall', toolCall: message.toolCall });
        },
        onclose: () => ws.close(),
        onerror: (error) => {
          console.error('[Live] Gemini error:', error?.message);
          fail('The connection to Gemini had a problem.');
        },
      });
      if (ws.readyState !== WebSocket.OPEN) return live.close(); // the user left while we were connecting
      session = live;
      send({ type: 'connected' });
      waiting.splice(0).forEach(forward);
    } catch (err) {
      console.error('[Live] Could not connect to Gemini:', (err as Error).message);
      fail('Could not connect to Gemini. Check the API key and the model name.');
    }
  }
  return wss;
}
