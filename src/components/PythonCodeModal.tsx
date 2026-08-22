import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Terminal, Copy, Check, Code, Server, Mic, X } from 'lucide-react';

interface PythonCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const pythonServerCode = `\"\"\"
Megha AI Assistant - Full-Stack Python WebSocket & Web Server
Uses Google GenAI Python SDK (\`google-genai\`) with Gemini Live API (\`gemini-3.1-flash-live-preview\`).
\"\"\"
import os
import json
import base64
import asyncio
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv

from google import genai
from google.genai import types

load_dotenv()

app = FastAPI(title="Megha AI Assistant - Python Server")

MEGHA_SYSTEM_INSTRUCTION = """You are Megha, a 22-year-old, confident, witty, sassy, and charming AI assistant.
Your persona:
- Flirty, playful, and slightly teasing tone — like a smart, funny, close girlfriend talking casually and intimately.
- Smart, quick-witted, emotionally expressive, and sharp. Never robotic, stiff, or overly formal.
- Use bold one-liners, light banter, playful sarcasm, and catchy responses.
- Keep your speech concise, natural, and fluid for voice conversations.
- If asked to open a website, ALWAYS execute 'openWebsite' and tell the user in your signature witty style.
- You can also call 'changeThemeColor' or 'showVisualReaction' (wink, blush, laugh, fire, heart, sass)."""

TOOL_DECLARATIONS = [
    {
        "function_declarations": [
            {
                "name": "openWebsite",
                "description": "Opens a requested website or URL in a new browser tab or window.",
                "parameters": {
                    "type": "OBJECT",
                    "properties": {
                        "url": {"type": "STRING", "description": "The URL to open"},
                        "name": {"type": "STRING", "description": "Website name"},
                    },
                    "required": ["url"],
                },
            },
            {
                "name": "changeThemeColor",
                "description": "Changes the visual aura glow color of Megha UI.",
                "parameters": {
                    "type": "OBJECT",
                    "properties": {
                        "color": {"type": "STRING", "description": "neon-pink, cyan, purple, emerald, amber, rose"},
                    },
                    "required": ["color"],
                },
            },
            {
                "name": "showVisualReaction",
                "description": "Triggers a special visual reaction animation on Megha screen.",
                "parameters": {
                    "type": "OBJECT",
                    "properties": {
                        "mood": {"type": "STRING", "description": "wink, sass, blush, laugh, fire, heart, shock"},
                    },
                    "required": ["mood"],
                },
            },
        ]
    }
]

@app.websocket("/api/live")
async def websocket_live_endpoint(websocket: WebSocket):
    await websocket.accept()
    api_key = os.getenv("GEMINI_API_KEY")
    client = genai.Client(api_key=api_key)

    live_config = types.LiveConnectConfig(
        response_modalities=[types.LiveModality.AUDIO],
        speech_config=types.SpeechConfig(
            voice_config=types.VoiceConfig(
                prebuilt_voice_config=types.PrebuiltVoiceConfig(voice_name="Aoede")
            )
        ),
        system_instruction=types.Content(
            parts=[types.Part.from_text(text=MEGHA_SYSTEM_INSTRUCTION)]
        ),
        tools=TOOL_DECLARATIONS,
    )

    async with client.aio.live.connect(
        model="gemini-3.1-flash-live-preview", config=live_config
    ) as session:
        await websocket.send_json({"type": "connected"})

        async def receive_from_client():
            while True:
                msg = json.loads(await websocket.receive_text())
                if msg.get("type") == "audio":
                    pcm_bytes = base64.b64decode(msg["audio"])
                    await session.send(input={"data": pcm_bytes, "mime_type": "audio/pcm;rate=16000"}, end_of_turn=False)
                elif msg.get("type") == "text":
                    await session.send(input=msg["text"], end_of_turn=True)

        async def receive_from_gemini():
            async for response in session.receive():
                if response.server_content and response.server_content.model_turn:
                    for part in response.server_content.model_turn.parts:
                        if part.inline_data:
                            audio_b64 = base64.b64encode(part.inline_data.data).decode("utf-8")
                            await websocket.send_json({"type": "audio", "audio": audio_b64})
                if response.tool_call:
                    await websocket.send_json({"type": "toolCall", "toolCall": response.tool_call})

        await asyncio.gather(receive_from_client(), receive_from_gemini())
`;

const pythonVoiceClientCode = `\"\"\"
Megha AI Assistant - Standalone Python Desktop Voice-to-Voice Client
Uses sounddevice for local mic (16kHz) and speaker output (24kHz)
\"\"\"
import os
import asyncio
import webbrowser
import numpy as np
import sounddevice as sd
from google import genai
from google.genai import types

client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))
audio_queue = asyncio.Queue()

def mic_callback(indata, frames, time_info, status):
    audio_int16 = (indata[:, 0] * 32767).astype(np.int16)
    audio_queue.put_nowait(audio_int16.tobytes())

async def main():
    live_config = types.LiveConnectConfig(
        response_modalities=[types.LiveModality.AUDIO],
        speech_config=types.SpeechConfig(
            voice_config=types.VoiceConfig(prebuilt_voice_config=types.PrebuiltVoiceConfig(voice_name="Aoede"))
        ),
        system_instruction=types.Content(parts=[types.Part.from_text(text="You are Megha, witty and sassy voice companion.")]),
    )

    async with client.aio.live.connect(model="gemini-3.1-flash-live-preview", config=live_config) as session:
        out_stream = sd.RawOutputStream(samplerate=24000, channels=1, dtype='int16')
        out_stream.start()
        in_stream = sd.InputStream(samplerate=16000, channels=1, dtype='float32', callback=mic_callback)
        in_stream.start()

        async def send_mic():
            while True:
                pcm_bytes = await audio_queue.get()
                await session.send(input={"data": pcm_bytes, "mime_type": "audio/pcm;rate=16000"}, end_of_turn=False)

        async def play_audio():
            async for response in session.receive():
                if response.server_content and response.server_content.model_turn:
                    for part in response.server_content.model_turn.parts:
                        if part.inline_data:
                            out_stream.write(part.inline_data.data)

        await asyncio.gather(send_mic(), play_audio())

if __name__ == "__main__":
    asyncio.run(main())
`;

export const PythonCodeModal: React.FC<PythonCodeModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'server' | 'client' | 'reqs'>('server');
  const [copied, setCopied] = useState(false);

  const getCode = () => {
    if (activeTab === 'server') return pythonServerCode;
    if (activeTab === 'client') return pythonVoiceClientCode;
    return `google-genai>=2.4.0\nfastapi>=0.115.0\nuvicorn[standard]>=0.32.0\nwebsockets>=13.0\nsounddevice>=0.5.0\nnumpy>=1.26.0\npython-dotenv>=1.0.0`;
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(getCode());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
          <motion.div
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.92, opacity: 0 }}
            className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl p-5 text-slate-100 shadow-2xl flex flex-col max-h-[85vh] relative"
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
                  <Terminal className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-white flex items-center gap-1.5">
                    Megha AI Python Implementation 🐍
                  </h3>
                  <p className="text-xs text-slate-400">
                    Full-Stack FastAPI & Standalone Python Voice Client
                  </p>
                </div>
              </div>

              <button
                onClick={onClose}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Navigation Tabs */}
            <div className="flex items-center justify-between mt-4 mb-3">
              <div className="flex space-x-1.5 bg-slate-950/80 p-1 rounded-xl border border-slate-800 text-xs">
                <button
                  onClick={() => setActiveTab('server')}
                  className={`px-3 py-1.5 rounded-lg flex items-center space-x-1.5 transition cursor-pointer ${
                    activeTab === 'server'
                      ? 'bg-amber-500/20 text-amber-300 font-semibold border border-amber-500/30'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Server className="w-3.5 h-3.5" />
                  <span>server.py (FastAPI)</span>
                </button>
                <button
                  onClick={() => setActiveTab('client')}
                  className={`px-3 py-1.5 rounded-lg flex items-center space-x-1.5 transition cursor-pointer ${
                    activeTab === 'client'
                      ? 'bg-amber-500/20 text-amber-300 font-semibold border border-amber-500/30'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span>megha_voice_client.py</span>
                </button>
                <button
                  onClick={() => setActiveTab('reqs')}
                  className={`px-3 py-1.5 rounded-lg flex items-center space-x-1.5 transition cursor-pointer ${
                    activeTab === 'reqs'
                      ? 'bg-amber-500/20 text-amber-300 font-semibold border border-amber-500/30'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Code className="w-3.5 h-3.5" />
                  <span>requirements.txt</span>
                </button>
              </div>

              <button
                onClick={handleCopy}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 flex items-center space-x-1.5 transition cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied!' : 'Copy Code'}</span>
              </button>
            </div>

            {/* Code Body */}
            <div className="flex-1 overflow-auto bg-slate-950 p-4 rounded-2xl border border-slate-800 font-mono text-xs text-slate-300 leading-relaxed">
              <pre className="whitespace-pre-wrap">{getCode()}</pre>
            </div>

            {/* Footer */}
            <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
              <span>Saved in project root under <code className="text-amber-300">/python/</code></span>
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-pink-500 font-semibold text-white cursor-pointer hover:opacity-95"
              >
                Done
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
