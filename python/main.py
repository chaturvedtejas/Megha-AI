"""Megha web server: the web page plus the live voice connection."""

import logging

from fastapi import FastAPI, WebSocket
from fastapi.staticfiles import StaticFiles

from python.api.websocket import handle_live_websocket
from python.config.settings import settings

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger("megha")

app = FastAPI(title="Megha AI")


@app.get("/api/health")
def health() -> dict:
    return {"status": "ok", "hasApiKey": bool(settings.gemini_api_key)}


@app.websocket("/api/live")
async def live(websocket: WebSocket) -> None:
    await handle_live_websocket(websocket)


if settings.static_dir.is_dir():
    app.mount("/", StaticFiles(directory=settings.static_dir, html=True), name="web")
else:
    logger.warning("The web page is not built yet. Run: npm install && npm run build")


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host=settings.host, port=settings.port)
