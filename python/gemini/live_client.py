"""Opens a Gemini Live session with Megha's voice, persona and tools."""

from collections.abc import AsyncIterator

from google import genai
from google.genai import types

from python.config.settings import settings
from python.prompts.persona import get_system_instruction
from python.tools.declarations import get_tool_declarations


def live_config() -> types.LiveConnectConfig:
    voice = types.PrebuiltVoiceConfig(voice_name=settings.gemini_voice)
    return types.LiveConnectConfig(
        response_modalities=[types.Modality.AUDIO],
        output_audio_transcription=types.AudioTranscriptionConfig(),
        speech_config=types.SpeechConfig(voice_config=types.VoiceConfig(prebuilt_voice_config=voice)),
        system_instruction=types.Content(parts=[types.Part.from_text(text=get_system_instruction())]),
        tools=get_tool_declarations(),
    )


def open_session():
    """Use it as: async with open_session() as session."""
    client = genai.Client(api_key=settings.gemini_api_key)
    return client.aio.live.connect(model=settings.gemini_live_model, config=live_config())


async def all_messages(session) -> AsyncIterator[types.LiveServerMessage]:
    """session.receive() stops after every answer, so call it again to keep the talk going."""
    while True:
        empty = True
        async for message in session.receive():
            empty = False
            yield message
        if empty:  # the connection was closed
            return
