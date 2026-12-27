"""Connects a browser WebSocket to a Gemini Live session."""

import asyncio
import base64
import json
import logging
from urllib.parse import urlsplit

from fastapi import WebSocket, WebSocketDisconnect
from google.genai import types

from python.config.settings import settings
from python.gemini import live_client

logger = logging.getLogger("megha")
open_sessions: set[WebSocket] = set()


def same_origin(websocket: WebSocket) -> bool:
    """Browsers always send the page address. Only our own page may use the API key."""
    return urlsplit(websocket.headers.get("origin", "")).netloc == websocket.headers.get("host")


async def browser_to_gemini(websocket: WebSocket, session) -> None:
    while True:
        text = await websocket.receive_text()
        try:
            data = json.loads(text)
            kind = data.get("type")
            if kind == "audio":
                blob = types.Blob(data=base64.b64decode(data["audio"], validate=True), mime_type="audio/pcm;rate=16000")
                await session.send_realtime_input(audio=blob)
            elif kind == "text":
                await session.send_realtime_input(text=str(data["text"])[:2000])
            elif kind == "toolResponse":
                responses = [
                    types.FunctionResponse(id=r.get("id"), name=r.get("name"), response=r.get("response", {}))
                    for r in data["functionResponses"]
                ]
                await session.send_tool_response(function_responses=responses)
        except (AttributeError, KeyError, TypeError, ValueError) as error:
            logger.warning("Ignored a bad message: %s", error)


async def gemini_to_browser(websocket: WebSocket, session) -> None:
    async for message in live_client.all_messages(session):
        content = message.server_content
        if content:
            for part in (content.model_turn.parts or []) if content.model_turn else []:
                if part.inline_data and part.inline_data.data:
                    audio = base64.b64encode(part.inline_data.data).decode()
                    await websocket.send_json({"type": "audio", "audio": audio})
            if content.output_transcription and content.output_transcription.text:
                await websocket.send_json({"type": "transcription", "text": content.output_transcription.text})
            if content.interrupted:
                await websocket.send_json({"type": "interrupted"})
            if content.turn_complete:
                await websocket.send_json({"type": "turnComplete"})
        if message.tool_call:
            calls = [{"id": c.id, "name": c.name, "args": c.args or {}} for c in message.tool_call.function_calls or []]
            await websocket.send_json({"type": "toolCall", "toolCall": {"functionCalls": calls}})


async def handle_live_websocket(websocket: WebSocket) -> None:
    if not same_origin(websocket):
        await websocket.close(code=1008)
        return
    await websocket.accept()

    async def fail(message: str) -> None:
        try:
            await websocket.send_json({"type": "error", "message": message})
            await websocket.close()
        except (RuntimeError, WebSocketDisconnect):
            pass  # the browser has already left

    if not settings.gemini_api_key:
        await fail("GEMINI_API_KEY is not set on the server. See the README.")
        return
    if len(open_sessions) >= settings.max_sessions:
        await fail("Too many open sessions. Close another tab first.")
        return

    open_sessions.add(websocket)
    try:
        async with live_client.open_session() as session:
            await websocket.send_json({"type": "connected"})
            tasks = [
                asyncio.create_task(browser_to_gemini(websocket, session)),
                asyncio.create_task(gemini_to_browser(websocket, session)),
            ]
            done, pending = await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
            for task in pending:
                task.cancel()
            await asyncio.gather(*pending, return_exceptions=True)
            for task in done:
                task.result()
        await websocket.close()
    except WebSocketDisconnect:
        pass
    except Exception:
        logger.exception("The Gemini session failed")
        await fail("The connection to Gemini had a problem.")
    finally:
        open_sessions.discard(websocket)
