"""
Gemini Live API Client for Megha AI
Interfaces with `gemini-3.1-flash-live-preview` over bidirectional WebSockets using `google-genai` Python SDK.
"""

import logging
from typing import AsyncGenerator, Dict, Any, List, Optional, Union
from google import genai
from google.genai import types

from python.config.settings import settings
from python.prompts.persona import get_system_instruction
from python.tools.declarations import get_tool_declarations

logger = logging.getLogger("GeminiLiveClient")


class GeminiLiveSessionManager:
    """Manages an active real-time bidirectional session with Gemini Live API."""

    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key or settings.gemini_api_key
        if not self.api_key:
            raise ValueError("GEMINI_API_KEY is not set in environment or configuration.")

        self.client = genai.Client(api_key=self.api_key)
        self.model_name = settings.model_name
        self.voice_name = settings.voice_name

    def build_live_config(self) -> types.LiveConnectConfig:
        """Constructs the LiveConnectConfig with voice, system persona, and tool declarations."""
        return types.LiveConnectConfig(
            response_modalities=[types.LiveModality.AUDIO],
            speech_config=types.SpeechConfig(
                voice_config=types.VoiceConfig(
                    prebuilt_voice_config=types.PrebuiltVoiceConfig(voice_name=self.voice_name)
                )
            ),
            system_instruction=types.Content(
                parts=[types.Part.from_text(text=get_system_instruction())]
            ),
            tools=get_tool_declarations(),
        )

    def connect(self):
        """Returns an async context manager for the Live connection session."""
        config = self.build_live_config()
        logger.info(f"Connecting to Gemini Live API with model={self.model_name}, voice={self.voice_name}")
        return self.client.aio.live.connect(model=self.model_name, config=config)
