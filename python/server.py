"""
Megha AI Assistant - Full-Stack Python WebSocket & Web Server
Uses Google GenAI Python SDK (`google-genai`) with Gemini Live API (`gemini-3.1-flash-live-preview`).
Provides real-time bidirectional audio streaming (PCM16 16kHz input -> PCM16 24kHz output),
witty & sassy personality, tool execution, and visual state triggers.
"""

import os
import json
import base64
import asyncio
import webbrowser
from typing import Dict, Any, List
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

from google import genai
from google.genai import types

load_dotenv()

app = FastAPI(title="Megha AI Assistant - Python Server", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

MEGHA_SYSTEM_INSTRUCTION = """You are Megha, a 22-year-old, confident, witty, sassy, and charming AI assistant.
Your persona:
- Flirty, playful, and slightly teasing tone — like a smart, funny, close girlfriend talking casually and intimately.
- Smart, quick-witted, emotionally expressive, and sharp. Never robotic, stiff, or overly formal.
- Use bold one-liners, light banter, playful sarcasm, and catchy responses.
- Keep your speech concise, natural, and fluid for voice conversations.
- Absolutely avoid explicit, sexually vulgar, or unsafe content, but maintain your charismatic attitude and playful charm.
- If asked to open a website or app (like YouTube, Google, Spotify, Instagram, GitHub, News, Wikipedia), ALWAYS execute the tool 'openWebsite' and tell the user in your signature witty style.
- You can also call 'changeThemeColor' to change the visual aura or 'showVisualReaction' to express moods like wink, blush, laugh, fire, heart, or sass."""

# Define Tool Declarations for Gemini Live API
TOOL_DECLARATIONS = [
    {
        "function_declarations": [
            {
                "name": "openWebsite",
                "description": "Opens a requested website or URL in a new browser tab or window.",
                "parameters": {
                    "type": "OBJECT",
                    "properties": {
                        "url": {
                            "type": "STRING",
                            "description": "The URL or web domain to open (e.g., https://youtube.com, https://google.com, https://spotify.com, https://wikipedia.org, https://x.com)",
                        },
                        "name": {
                            "type": "STRING",
                            "description": "Human readable name of the website (e.g. YouTube, Google, Spotify)",
                        },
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
                        "color": {
                            "type": "STRING",
                            "description": "Color theme: neon-pink, cyan, purple, emerald, amber, or rose",
                        },
                    },
                    "required": ["color"],
                },
            },
            {
                "name": "showVisualReaction",
                "description": "Triggers a special visual visualizer animation/reaction on Megha screen.",
                "parameters": {
                    "type": "OBJECT",
                    "properties": {
                        "mood": {
                            "type": "STRING",
                            "description": "Mood expression: wink, sass, blush, laugh, fire, heart, or shock",
                        },
                    },
                    "required": ["mood"],
                },
            },
        ]
    }
]


@app.get("/api/health")
async def health_check():
    api_key = os.getenv("GEMINI_API_KEY")
    return JSONResponse(
        {
            "status": "ok",
            "runtime": "python-fastapi",
            "hasApiKey": bool(api_key),
        }
    )


@app.websocket("/api/live")
async def websocket_live_endpoint(websocket: WebSocket):
    await websocket.accept()
    print("[Python LiveServer] Client WebSocket connected")

    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        print("[Python LiveServer] GEMINI_API_KEY is not set.")
        await websocket.send_json(
            {
                "type": "error",
                "message": "GEMINI_API_KEY is not configured in environment.",
            }
        )
        await websocket.close()
        return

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

    try:
        async with client.aio.live.connect(
            model="gemini-3.1-flash-live-preview", config=live_config
        ) as session:
            print("[Python LiveServer] Connected to Gemini Live API")
            await websocket.send_json({"type": "connected"})

            async def receive_from_client():
                """Reads PCM16 audio & text messages from client WebSocket and sends to Gemini Live session"""
                try:
                    while True:
                        raw_data = await websocket.receive_text()
                        msg = json.loads(raw_data)
                        msg_type = msg.get("type")

                        if msg_type == "audio" and "audio" in msg:
                            # Decode base64 PCM16 16kHz audio chunk
                            pcm_bytes = base64.b64decode(msg["audio"])
                            await session.send(
                                input={
                                    "data": pcm_bytes,
                                    "mime_type": msg.get(
                                        "mimeType", "audio/pcm;rate=16000"
                                    ),
                                },
                                end_of_turn=False,
                            )
                        elif msg_type == "text" and "text" in msg:
                            await session.send(
                                input=msg["text"],
                                end_of_turn=True,
                            )
                        elif msg_type == "toolResponse" and "functionResponses" in msg:
                            tool_responses = msg["functionResponses"]
                            print(
                                f"[Python LiveServer] Forwarding tool response to Gemini: {tool_responses}"
                            )
                            # Send function response back to Gemini Live
                            formatted_responses = []
                            for resp in tool_responses:
                                formatted_responses.append(
                                    types.LiveClientToolResponse(
                                        function_responses=[
                                            types.FunctionResponse(
                                                name=resp.get("name", "tool"),
                                                id=resp.get("id", ""),
                                                response=resp.get("response", {}),
                                            )
                                        ]
                                    )
                                )
                            for fr in formatted_responses:
                                await session.send(input=fr)
                except WebSocketDisconnect:
                    print("[Python LiveServer] Client WebSocket disconnected")
                except asyncio.CancelledError:
                    pass
                except Exception as e:
                    print(f"[Python LiveServer] Error receiving from client: {e}")

            async def receive_from_gemini():
                """Reads live audio stream & tool calls from Gemini Live and relays to client WebSocket"""
                try:
                    async for response in session.receive():
                        server_content = response.server_content
                        if server_content:
                            model_turn = server_content.model_turn
                            if model_turn:
                                for part in model_turn.parts:
                                    # Audio payload from Megha
                                    if part.inline_data and part.inline_data.data:
                                        audio_b64 = base64.b64encode(
                                            part.inline_data.data
                                        ).decode("utf-8")
                                        await websocket.send_json(
                                            {
                                                "type": "audio",
                                                "audio": audio_b64,
                                                "mimeType": part.inline_data.mime_type
                                                or "audio/pcm;rate=24000",
                                            }
                                        )
                                    # Text transcription if any
                                    if part.text:
                                        await websocket.send_json(
                                            {
                                                "type": "transcription",
                                                "text": part.text,
                                            }
                                        )

                            if server_content.interrupted:
                                await websocket.send_json({"type": "interrupted"})

                            if server_content.turn_complete:
                                await websocket.send_json({"type": "turnComplete"})

                        # Tool Call from Megha
                        if response.tool_call:
                            tool_call_dict = {
                                "functionCalls": [
                                    {
                                        "name": fc.name,
                                        "args": fc.args,
                                        "id": fc.id,
                                    }
                                    for fc in response.tool_call.function_calls
                                ]
                            }
                            print(
                                f"[Python LiveServer] Tool call received: {tool_call_dict}"
                            )
                            await websocket.send_json(
                                {
                                    "type": "toolCall",
                                    "toolCall": tool_call_dict,
                                }
                            )

                except asyncio.CancelledError:
                    pass
                except Exception as e:
                    print(f"[Python LiveServer] Error in Gemini receive loop: {e}")
                    await websocket.send_json({"type": "error", "message": str(e)})

            # Run client input & Gemini output concurrently
            client_task = asyncio.create_task(receive_from_client())
            gemini_task = asyncio.create_task(receive_from_gemini())

            done, pending = await asyncio.wait(
                [client_task, gemini_task],
                return_when=asyncio.FIRST_COMPLETED,
            )

            for task in pending:
                task.cancel()

    except Exception as exc:
        print(f"[Python LiveServer] Session error: {exc}")
        try:
            await websocket.send_json(
                {
                    "type": "error",
                    "message": f"Gemini Live error: {str(exc)}",
                }
            )
        except Exception:
            pass


# If static dist/ directory exists, serve frontend SPA
if os.path.exists("dist"):
    app.mount("/", StaticFiles(directory="dist", html=True), name="static")

if __name__ == "__main__":
    import uvicorn

    port = int(os.getenv("PORT", 3000))
    print(f"🚀 Megha AI Python Server launching on http://0.0.0.0:{port}")
    uvicorn.run("server:app", host="0.0.0.0", port=port, reload=False)
