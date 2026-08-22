"""
HTTP API Endpoints for Megha AI
Provides health checks, system configuration, and status information.
"""

from fastapi import APIRouter
from fastapi.responses import JSONResponse
from python.config.settings import settings

router = APIRouter(prefix="/api", tags=["System"])


@router.get("/health")
async def health_check():
    """Health check endpoint confirming Python FastAPI backend status."""
    has_key = bool(settings.gemini_api_key)
    return JSONResponse(
        {
            "status": "ok",
            "runtime": "python-fastapi",
            "model": settings.model_name,
            "voice": settings.voice_name,
            "hasApiKey": has_key,
        }
    )


@router.get("/info")
async def get_assistant_info():
    """Returns information about Megha AI persona and capabilities."""
    return JSONResponse(
        {
            "name": "Megha",
            "age": 22,
            "archetype": "Confident, Witty, Flirty & Sassy AI Voice Companion",
            "supportedFeatures": [
                "Real-time voice-to-voice conversation (Gemini Live API)",
                "Full duplex audio streaming with natural interruptions",
                "Browser command automation (YouTube, Spotify, Google, etc.)",
                "Dynamic visualizer & aura glow themes",
                "Emotional badge reactions",
            ],
            "audioConfig": {
                "inputSampleRate": settings.input_sample_rate,
                "outputSampleRate": settings.output_sample_rate,
                "model": settings.model_name,
                "voice": settings.voice_name,
            },
        }
    )
