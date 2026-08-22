"""
Megha AI Assistant - FastAPI Application Entry Point
Production-ready ASGI Web and WebSocket server for real-time voice-to-voice interaction.
"""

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

# Configure logging format
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("MeghaApp")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifecycle events for FastAPI."""
    logger.info("🚀 Megha AI Python Server starting up...")
    logger.info(f"Target Gemini Model: {settings.model_name}")
    logger.info(f"Voice Profile: {settings.voice_name}")
    logger.info(f"API Key configured: {'YES' if settings.gemini_api_key else 'NO (Set GEMINI_API_KEY)'}")
    yield
    logger.info("🛑 Megha AI Python Server shutting down...")


app = FastAPI(
    title="Megha AI Assistant",
    description="Real-Time Sassy & Witty Voice-to-Voice AI Companion using Gemini Live API",
    version="2.0.0",
    lifespan=lifespan,
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register HTTP API Routes
app.include_router(api_router)


# Register WebSocket Live Audio Stream
@app.websocket("/api/live")
async def websocket_live_endpoint(websocket: WebSocket):
    await handle_live_websocket(websocket)


# Serve Static Frontend Files if built (SPA Support)
dist_path = os.path.abspath(settings.static_dir)
if os.path.exists(dist_path):
    logger.info(f"Mounting static assets from: {dist_path}")
    # Mount assets subfolder
    assets_path = os.path.join(dist_path, "assets")
    if os.path.exists(assets_path):
        app.mount("/assets", StaticFiles(directory=assets_path), name="assets")

    # Fallback to index.html for SPA routes
    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        target_file = os.path.join(dist_path, full_path)
        if os.path.exists(target_file) and os.path.isfile(target_file):
            return FileResponse(target_file)
        index_file = os.path.join(dist_path, "index.html")
        if os.path.exists(index_file):
            return FileResponse(index_file)
        return {"message": "Megha AI Backend Running"}
else:
    logger.info(f"Static directory '{dist_path}' not found. Serving API and WebSocket only.")


def run_server():
    """Runs the FastAPI server using Uvicorn."""
    import uvicorn

    uvicorn.run(
        "python.main:app",
        host=settings.host,
        port=settings.port,
        reload=settings.debug,
        log_level="info",
    )


if __name__ == "__main__":
    run_server()
