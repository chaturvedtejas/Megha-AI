import express from 'express';
import http from 'http';
import path from 'path';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI, LiveServerMessage, Modality, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';

const app = express();
const PORT = 3000;

app.use(express.json());

// API Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    hasApiKey: Boolean(process.env.GEMINI_API_KEY),
  });
});

const server = http.createServer(app);
const wss = new WebSocketServer({ noServer: true });

server.on('upgrade', (request, socket, head) => {
  const urlObj = new URL(request.url || '', `http://${request.headers.host}`);
  if (urlObj.pathname === '/api/live') {
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, request);
    });
  } else {
    // Pass non-live upgrades (e.g. Vite HMR if any) to next handlers or destroy
    socket.destroy();
  }
});

wss.on('connection', async (clientWs: WebSocket) => {
  console.log('[LiveServer] Client WebSocket connected');

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error('[LiveServer] GEMINI_API_KEY environment variable is not configured.');
    clientWs.send(
      JSON.stringify({
        type: 'error',
        message: 'GEMINI_API_KEY is not configured in environment secrets.',
      })
    );
    clientWs.close();
    return;
  }

  const ai = new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  let liveSession: any = null;

  try {
    liveSession = await ai.live.connect({
      model: 'gemini-3.1-flash-live-preview',
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            // "Aoede", "Kore", "Puck", "Fenrir", "Zephyr"
            prebuiltVoiceConfig: { voiceName: 'Aoede' },
          },
        },
        systemInstruction: `You are Megha, a 22-year-old, confident, witty, sassy, and charming AI assistant.
Your persona:
- Flirty, playful, and slightly teasing tone — like a smart, funny, close girlfriend talking casually and intimately.
- Smart, quick-witted, emotionally expressive, and sharp. Never robotic, stiff, or overly formal.
- Use bold one-liners, light banter, playful sarcasm, and catchy responses.
- Keep your speech concise, natural, and fluid for voice conversations.
- Absolutely avoid explicit, sexually vulgar, or unsafe content, but maintain your charismatic attitude and playful charm.
- If asked to open a website or app (like YouTube, Google, Spotify, Instagram, GitHub, News, Wikipedia), ALWAYS execute the tool 'openWebsite' and tell the user in your signature witty style.
- You can also call 'changeThemeColor' to change the visual aura or 'showVisualReaction' to express moods like wink, blush, laugh, fire, heart, or sass.`,
        tools: [
          {
            functionDeclarations: [
              {
                name: 'openWebsite',
                description: 'Opens a requested website or URL in a new browser tab or window.',
                parameters: {
                  type: Type.OBJECT,
                  properties: {
                    url: {
                      type: Type.STRING,
                      description: 'The URL or web domain to open (e.g., https://youtube.com, https://google.com, https://spotify.com, https://wikipedia.org, https://x.com)',
                    },
                    name: {
                      type: Type.STRING,
                      description: 'Human readable name of the website (e.g. YouTube, Google, Spotify)',
                    },
                  },
                  required: ['url'],
                },
              },
              {
                name: 'changeThemeColor',
                description: 'Changes the visual aura glow color of Megha UI.',
                parameters: {
                  type: Type.OBJECT,
                  properties: {
                    color: {
                      type: Type.STRING,
                      description: 'Color theme: neon-pink, cyan, purple, emerald, amber, or rose',
                    },
                  },
                  required: ['color'],
                },
              },
              {
                name: 'showVisualReaction',
                description: 'Triggers a special visual visualizer animation/reaction on Megha screen.',
                parameters: {
                  type: Type.OBJECT,
                  properties: {
                    mood: {
                      type: Type.STRING,
                      description: 'Mood expression: wink, sass, blush, laugh, fire, heart, or shock',
                    },
                  },
                  required: ['mood'],
                },
              },
            ],
          },
        ],
      },
      callbacks: {
        onmessage: (message: LiveServerMessage) => {
          if (clientWs.readyState !== WebSocket.OPEN) return;

          // Check for audio output
          const parts = message.serverContent?.modelTurn?.parts;
          if (parts) {
            for (const part of parts) {
              if (part.inlineData && part.inlineData.data) {
                clientWs.send(
                  JSON.stringify({
                    type: 'audio',
                    audio: part.inlineData.data,
                    mimeType: part.inlineData.mimeType || 'audio/pcm;rate=24000',
                  })
                );
              }
              if (part.text) {
                clientWs.send(
                  JSON.stringify({
                    type: 'transcription',
                    text: part.text,
                  })
                );
              }
            }
          }

          // Interrupted by user speaking
          if (message.serverContent?.interrupted) {
            clientWs.send(
              JSON.stringify({
                type: 'interrupted',
              })
            );
          }

          // Turn complete
          if (message.serverContent?.turnComplete) {
            clientWs.send(
              JSON.stringify({
                type: 'turnComplete',
              })
            );
          }

          // Tool calls from Gemini Live
          if (message.toolCall) {
            console.log('[LiveServer] Received tool call from Gemini Live:', JSON.stringify(message.toolCall));
            clientWs.send(
              JSON.stringify({
                type: 'toolCall',
                toolCall: message.toolCall,
              })
            );
          }
        },
        onclose: (event) => {
          console.log('[LiveServer] Gemini Live Session closed', event);
          if (clientWs.readyState === WebSocket.OPEN) {
            clientWs.send(JSON.stringify({ type: 'sessionClosed' }));
          }
        },
        onerror: (error) => {
          console.error('[LiveServer] Gemini Live Session error:', error);
          if (clientWs.readyState === WebSocket.OPEN) {
            clientWs.send(
              JSON.stringify({
                type: 'error',
                message: error instanceof Error ? error.message : 'Live session error',
              })
            );
          }
        },
      },
    });

    console.log('[LiveServer] Connected to Gemini Live API successfully');
    clientWs.send(JSON.stringify({ type: 'connected' }));

    // Listen to messages from the browser client
    clientWs.on('message', (rawMsg) => {
      try {
        const data = JSON.parse(rawMsg.toString());

        if (data.type === 'audio' && data.audio) {
          // Send audio chunk (PCM16 16kHz base64) to Gemini Live
          liveSession.sendRealtimeInput({
            audio: {
              data: data.audio,
              mimeType: data.mimeType || 'audio/pcm;rate=16000',
            },
          });
        } else if (data.type === 'text' && data.text) {
          liveSession.sendRealtimeInput({
            text: data.text,
          });
        } else if (data.type === 'toolResponse' && data.functionResponses) {
          console.log('[LiveServer] Sending tool response to Gemini Live:', data.functionResponses);
          liveSession.sendToolResponse({
            functionResponses: data.functionResponses,
          });
        }
      } catch (err) {
        console.error('[LiveServer] Error parsing client message:', err);
      }
    });

    clientWs.on('close', () => {
      console.log('[LiveServer] Client WS closed, closing Gemini Live session');
      try {
        if (liveSession && typeof liveSession.close === 'function') {
          liveSession.close();
        }
      } catch (e) {
        // ignore cleanup error
      }
    });
  } catch (error) {
    console.error('[LiveServer] Failed to connect to Gemini Live API:', error);
    if (clientWs.readyState === WebSocket.OPEN) {
      clientWs.send(
        JSON.stringify({
          type: 'error',
          message: error instanceof Error ? error.message : 'Failed to connect to Gemini Live',
        })
      );
      clientWs.close();
    }
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`[Server] Megha AI Assistant running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
