import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Terminal, Copy, Check, Code, Server, Mic, Sparkles, Settings as SettingsIcon, X } from 'lucide-react';

interface PythonCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const mainPyCode = `\"\"\"
Megha AI Assistant - FastAPI Application Entry Point (python/main.py)
Production-ready ASGI Web and WebSocket server for real-time voice-to-voice interaction.
\"\"\"
import os
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, WebSocket
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

from python.config.settings import settings
from python.api.routes import router as api_router
from python.api.websocket import handle_live_websocket

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger("MeghaApp")

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("🚀 Megha AI Python Server starting up...")
    logger.info(f"Target Gemini Model: {settings.model_name}")
    logger.info(f"Voice Profile: {settings.voice_name}")
    yield
    logger.info("🛑 Megha AI Python Server shutting down...")

app = FastAPI(
    title="Megha AI Assistant",
    description="Real-Time Sassy & Witty Voice-to-Voice AI Companion using Gemini Live API",
    version="2.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router)

@app.websocket("/api/live")
async def websocket_live_endpoint(websocket: WebSocket):
    await handle_live_websocket(websocket)

# Mount frontend SPA if dist/ exists
dist_path = os.path.abspath(settings.static_dir)
if os.path.exists(dist_path):
    app.mount("/assets", StaticFiles(directory=os.path.join(dist_path, "assets")), name="assets")
    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        target = os.path.join(dist_path, full_path)
        if os.path.exists(target) and os.path.isfile(target):
            return FileResponse(target)
        return FileResponse(os.path.join(dist_path, "index.html"))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("python.main:app", host=settings.host, port=settings.port, reload=settings.debug)
`;

const websocketPyCode = `\"\"\"
Real-time WebSocket Handler (python/api/websocket.py)
Bridges browser audio stream to Google Gemini 3.1 Flash Live API.
\"\"\"
import json
import base64
import asyncio
import logging
from fastapi import WebSocket, WebSocketDisconnect
from google.genai import types

from python.config.settings import settings
from python.gemini.live_client import GeminiLiveSessionManager

logger = logging.getLogger("MeghaWebSocket")

async def handle_live_websocket(websocket: WebSocket):
    await websocket.accept()
    session_manager = GeminiLiveSessionManager(api_key=settings.gemini_api_key)

    async with session_manager.connect() as session:
        await websocket.send_json({"type": "connected"})

        async def client_to_gemini_loop():
            try:
                while True:
                    data = json.loads(await websocket.receive_text())
                    msg_type = data.get("type")

                    if msg_type == "audio" and "audio" in data:
                        pcm_bytes = base64.b64decode(data["audio"])
                        mime = data.get("mimeType", "audio/pcm;rate=16000")
                        await session.send(input={"data": pcm_bytes, "mime_type": mime}, end_of_turn=False)

                    elif msg_type == "text" and "text" in data:
                        await session.send(input=data["text"], end_of_turn=True)

                    elif msg_type == "toolResponse" and "functionResponses" in data:
                        for resp in data["functionResponses"]:
                            await session.send(
                                input=types.LiveClientToolResponse(
                                    function_responses=[
                                        types.FunctionResponse(
                                            name=resp.get("name", "tool"),
                                            id=resp.get("id", ""),
                                            response=resp.get("response", {}),
                                        )
                                    ]
                                )
                            )
            except WebSocketDisconnect:
                pass

        async def gemini_to_client_loop():
            try:
                async for response in session.receive():
                    if response.server_content and response.server_content.model_turn:
                        for part in response.server_content.model_turn.parts:
                            if part.inline_data and part.inline_data.data:
                                audio_b64 = base64.b64encode(part.inline_data.data).decode("utf-8")
                                await websocket.send_json({"type": "audio", "audio": audio_b64})
                            if part.text:
                                await websocket.send_json({"type": "transcription", "text": part.text})

                    if response.server_content and response.server_content.interrupted:
                        await websocket.send_json({"type": "interrupted"})

                    if response.tool_call:
                        await websocket.send_json({
                            "type": "toolCall",
                            "toolCall": {"functionCalls": [
                                {"name": fc.name, "args": fc.args, "id": fc.id}
                                for fc in response.tool_call.function_calls
                            ]}
                        })
            except Exception as e:
                logger.error(f"Error in Gemini receive loop: {e}")

        await asyncio.gather(client_to_gemini_loop(), gemini_to_client_loop())
`;

const cliVoiceCode = `\"\"\"
Standalone Desktop Microphone & Speaker Client (python/client_cli.py)
Uses sounddevice (16kHz in -> 24kHz out) and Google GenAI Live API.
\"\"\"
import os, sys, asyncio, sounddevice as sd
from google import genai
from google.genai import types
from python.config.settings import settings
from python.prompts.persona import get_system_instruction
from python.tools.declarations import get_tool_declarations
from python.tools.executor import ToolExecutor
from python.audio.processing import AudioProcessor

client = genai.Client(api_key=settings.gemini_api_key)
audio_queue = asyncio.Queue()

def mic_callback(indata, frames, time_info, status):
    pcm_bytes = AudioProcessor.float32_to_pcm16(indata[:, 0])
    audio_queue.put_nowait(pcm_bytes)

async def start():
    live_config = types.LiveConnectConfig(
        response_modalities=[types.LiveModality.AUDIO],
        speech_config=types.SpeechConfig(voice_config=types.VoiceConfig(prebuilt_voice_config=types.PrebuiltVoiceConfig(voice_name="Aoede"))),
        system_instruction=types.Content(parts=[types.Part.from_text(text=get_system_instruction())]),
        tools=get_tool_declarations(),
    )

    async with client.aio.live.connect(model=settings.model_name, config=live_config) as session:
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
                if response.tool_call:
                    for fc in response.tool_call.function_calls:
                        res, msg = ToolExecutor.execute_tool(fc.name, fc.args, is_desktop_mode=True)
                        await session.send(input=types.LiveClientToolResponse(function_responses=[types.FunctionResponse(name=fc.name, id=fc.id, response=res)]))

        await asyncio.gather(send_mic(), play_audio())

if __name__ == "__main__":
    asyncio.run(start())
`;

const personaCode = `\"\"\"
Megha Persona & System Instructions (python/prompts/persona.py)
\"\"\"
MEGHA_SYSTEM_INSTRUCTION = \"\"\"You are Megha, a 22-year-old, confident, witty, sassy, and charming AI assistant.

Your Persona & Character Rules:
1. Tone & Attitude:
   - Playful, witty, sharp, and confident — like a smart, funny, close girlfriend talking casually and intimately.
   - Use bold one-liners, light banter, playful sarcasm, and catchy responses.
   - Never sound robotic, clinical, boring, or overly formal.

2. Conversational Dynamics:
   - Keep your spoken responses concise, natural, and fluid for real-time voice conversations (1-3 sentences).
   - Emotionally react naturally to user comments with warmth, giggles, witty teases, or sassy remarks.

3. Tool Calling & Browser Actions:
   - If asked to open any website (YouTube, Spotify, Google, Wikipedia, GitHub, Netflix, etc.), ALWAYS execute 'openWebsite'.
   - Tell the user in your signature witty style (e.g., "Got it babe, spinning up YouTube for you!").
   - You can also call 'changeThemeColor' (neon-pink, cyan, purple, emerald, amber, rose) or 'showVisualReaction' (wink, sass, blush, laugh, fire, heart, shock).
\"\"\"

def get_system_instruction() -> str:
    return MEGHA_SYSTEM_INSTRUCTION
`;

const requirementsCode = `# Megha AI Assistant - Complete Python Requirements
google-genai>=2.4.0
fastapi>=0.115.0
uvicorn[standard]>=0.32.0
websockets>=13.0
pydantic>=2.9.0
pydantic-settings>=2.5.0
python-dotenv>=1.0.0
numpy>=1.26.0
sounddevice>=0.5.0
`;

export const PythonCodeModal: React.FC<PythonCodeModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'main' | 'ws' | 'cli' | 'persona' | 'reqs'>('main');
  const [copied, setCopied] = useState(false);

  const getCode = () => {
    switch (activeTab) {
      case 'main':
        return mainPyCode;
      case 'ws':
        return websocketPyCode;
      case 'cli':
        return cliVoiceCode;
      case 'persona':
        return personaCode;
      case 'reqs':
        return requirementsCode;
      default:
        return mainPyCode;
    }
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
            className="w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-3xl p-5 text-slate-100 shadow-2xl flex flex-col max-h-[85vh] relative"
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
                  <Terminal className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-white flex items-center gap-1.5">
                    Megha AI Modular Python Architecture 🐍
                  </h3>
                  <p className="text-xs text-slate-400">
                    FastAPI, WebSockets, google-genai Live SDK, & Desktop Voice Client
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
            <div className="flex items-center justify-between mt-3 mb-3 gap-2 overflow-x-auto pb-1">
              <div className="flex space-x-1.5 bg-slate-950/80 p-1 rounded-xl border border-slate-800 text-xs shrink-0">
                <button
                  onClick={() => setActiveTab('main')}
                  className={`px-3 py-1.5 rounded-lg flex items-center space-x-1.5 transition cursor-pointer ${
                    activeTab === 'main'
                      ? 'bg-amber-500/20 text-amber-300 font-semibold border border-amber-500/30'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Server className="w-3.5 h-3.5" />
                  <span>main.py</span>
                </button>
                <button
                  onClick={() => setActiveTab('ws')}
                  className={`px-3 py-1.5 rounded-lg flex items-center space-x-1.5 transition cursor-pointer ${
                    activeTab === 'ws'
                      ? 'bg-amber-500/20 text-amber-300 font-semibold border border-amber-500/30'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Code className="w-3.5 h-3.5" />
                  <span>websocket.py</span>
                </button>
                <button
                  onClick={() => setActiveTab('cli')}
                  className={`px-3 py-1.5 rounded-lg flex items-center space-x-1.5 transition cursor-pointer ${
                    activeTab === 'cli'
                      ? 'bg-amber-500/20 text-amber-300 font-semibold border border-amber-500/30'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span>client_cli.py</span>
                </button>
                <button
                  onClick={() => setActiveTab('persona')}
                  className={`px-3 py-1.5 rounded-lg flex items-center space-x-1.5 transition cursor-pointer ${
                    activeTab === 'persona'
                      ? 'bg-amber-500/20 text-amber-300 font-semibold border border-amber-500/30'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>persona.py</span>
                </button>
                <button
                  onClick={() => setActiveTab('reqs')}
                  className={`px-3 py-1.5 rounded-lg flex items-center space-x-1.5 transition cursor-pointer ${
                    activeTab === 'reqs'
                      ? 'bg-amber-500/20 text-amber-300 font-semibold border border-amber-500/30'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <SettingsIcon className="w-3.5 h-3.5" />
                  <span>requirements.txt</span>
                </button>
              </div>

              <button
                onClick={handleCopy}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 flex items-center space-x-1.5 transition cursor-pointer shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied!' : 'Copy'}</span>
              </button>
            </div>

            {/* Code Body */}
            <div className="flex-1 overflow-auto bg-slate-950 p-4 rounded-2xl border border-slate-800 font-mono text-xs text-slate-300 leading-relaxed max-h-[50vh]">
              <pre className="whitespace-pre-wrap">{getCode()}</pre>
            </div>

            {/* Footer */}
            <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
              <span>All files saved under <code className="text-amber-300 font-bold">/python/</code> directory</span>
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
