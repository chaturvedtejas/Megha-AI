"""
Real-time WebSocket Streaming Handler for Megha AI
Bridges browser/client audio stream to Google Gemini Live API.
"""

import json
import base64
import asyncio
import logging
from typing import Optional
from fastapi import WebSocket, WebSocketDisconnect
from google.genai import types

from python.config.settings import settings
from python.gemini.live_client import GeminiLiveSessionManager
from python.audio.processing import AudioProcessor
from python.tools.executor import ToolExecutor
from python.models.schemas import ConnectionStatus

logger = logging.getLogger("MeghaWebSocket")


async def handle_live_websocket(websocket: WebSocket):
    """
    Handles a real-time full-duplex WebSocket session with the frontend client.
    Streams 16kHz PCM16 audio input from user -> Gemini Live session -> Streams 24kHz PCM16 audio back to user.
    """
    await websocket.accept()
    logger.info("Client WebSocket connected to /api/live")

    api_key = settings.gemini_api_key
    if not api_key:
        logger.error("GEMINI_API_KEY is not configured in environment.")
        await websocket.send_json(
            {
                "type": "error",
                "message": "GEMINI_API_KEY is not configured. Please set GEMINI_API_KEY in .env.",
            }
        )
        await websocket.close()
        return

    try:
        session_manager = GeminiLiveSessionManager(api_key=api_key)
    except Exception as e:
        logger.error(f"Failed to initialize Gemini session manager: {e}")
        await websocket.send_json({"type": "error", "message": str(e)})
        await websocket.close()
        return

    try:
        async with session_manager.connect() as session:
            logger.info("Successfully established connection with Gemini Live API")
            await websocket.send_json({"type": "connected"})

            async def client_to_gemini_loop():
                """Reads PCM audio / text messages from browser client and pipes to Gemini Live."""
                try:
                    while True:
                        raw_data = await websocket.receive_text()
                        data = json.loads(raw_data)
                        msg_type = data.get("type")

                        if msg_type == "audio" and "audio" in data:
                            pcm_bytes = base64.b64decode(data["audio"])
                            mime = data.get("mimeType", "audio/pcm;rate=16000")
                            await session.send(
                                input={"data": pcm_bytes, "mime_type": mime},
                                end_of_turn=False,
                            )

                        elif msg_type == "text" and "text" in data:
                            logger.info(f"User sent text: {data['text']}")
                            await session.send(
                                input=data["text"],
                                end_of_turn=True,
                            )

                        elif msg_type == "toolResponse" and "functionResponses" in data:
                            tool_responses = data["functionResponses"]
                            logger.info(f"Received tool responses from client: {tool_responses}")

                            formatted = []
                            for resp in tool_responses:
                                formatted.append(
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
                            for item in formatted:
                                await session.send(input=item)

                except WebSocketDisconnect:
                    logger.info("Client WebSocket disconnected gracefully")
                except asyncio.CancelledError:
                    pass
                except Exception as ex:
                    logger.warning(f"Exception in client_to_gemini_loop: {ex}")

            async def gemini_to_client_loop():
                """Receives audio stream, transcriptions, and tool calls from Gemini and relays to client."""
                try:
                    async for response in session.receive():
                        server_content = response.server_content

                        if server_content:
                            model_turn = server_content.model_turn
                            if model_turn:
                                for part in model_turn.parts:
                                    # Audio packet from Megha
                                    if part.inline_data and part.inline_data.data:
                                        audio_b64 = base64.b64encode(part.inline_data.data).decode("utf-8")
                                        mime = part.inline_data.mime_type or "audio/pcm;rate=24000"
                                        await websocket.send_json(
                                            {
                                                "type": "audio",
                                                "audio": audio_b64,
                                                "mimeType": mime,
                                            }
                                        )

                                    # Text transcription from Megha
                                    if part.text:
                                        await websocket.send_json(
                                            {
                                                "type": "transcription",
                                                "text": part.text,
                                            }
                                        )

                            # Interruption event
                            if server_content.interrupted:
                                logger.info("Gemini Live turn was interrupted by user voice")
                                await websocket.send_json({"type": "interrupted"})

                            # Turn completed event
                            if server_content.turn_complete:
                                await websocket.send_json({"type": "turnComplete"})

                        # Tool Call Event
                        if response.tool_call:
                            function_calls = []
                            for fc in response.tool_call.function_calls:
                                function_calls.append(
                                    {
                                        "name": fc.name,
                                        "args": fc.args,
                                        "id": fc.id,
                                    }
                                )

                            logger.info(f"Relaying tool call to client: {function_calls}")
                            await websocket.send_json(
                                {
                                    "type": "toolCall",
                                    "toolCall": {"functionCalls": function_calls},
                                }
                            )

                except asyncio.CancelledError:
                    pass
                except Exception as ex:
                    logger.error(f"Exception in gemini_to_client_loop: {ex}")
                    try:
                        await websocket.send_json({"type": "error", "message": str(ex)})
                    except Exception:
                        pass

            # Run both streaming tasks concurrently
            task_in = asyncio.create_task(client_to_gemini_loop())
            task_out = asyncio.create_task(gemini_to_client_loop())

            done, pending = await asyncio.wait(
                [task_in, task_out],
                return_when=asyncio.FIRST_COMPLETED,
            )

            for task in pending:
                task.cancel()

    except Exception as exc:
        logger.error(f"Gemini Live session error: {exc}")
        try:
            await websocket.send_json(
                {
                    "type": "error",
                    "message": f"Gemini Live session error: {str(exc)}",
                }
            )
        except Exception:
            pass
