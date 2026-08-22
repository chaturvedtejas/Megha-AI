"""
Megha AI - Standalone Desktop Voice-to-Voice Client
Direct microphone capture (16kHz PCM16) and speaker output (24kHz PCM16) using sounddevice and Google GenAI Live API.
"""

import os
import sys
import asyncio
import logging
import numpy as np

# Adjust python path if executed directly
current_dir = os.path.dirname(os.path.abspath(__file__))
parent_dir = os.path.dirname(current_dir)
if parent_dir not in sys.path:
    sys.path.insert(0, parent_dir)

from google import genai
from google.genai import types

from python.config.settings import settings
from python.prompts.persona import get_system_instruction
from python.tools.declarations import get_tool_declarations
from python.tools.executor import ToolExecutor
from python.audio.processing import AudioProcessor

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("MeghaCLI")

try:
    import sounddevice as sd
except ImportError:
    print("\n❌ 'sounddevice' is required for standalone desktop voice streaming.")
    print("Please install requirements with:\n  pip install -r python/requirements.txt\n")
    sys.exit(1)


class MeghaDesktopVoiceClient:
    """Manages full duplex microphone capture, Gemini Live connection, and speaker playback."""

    def __init__(self):
        if not settings.gemini_api_key:
            print("\n❌ Error: GEMINI_API_KEY is not set in environment or .env file.")
            print("Please export GEMINI_API_KEY='your_api_key' before running.\n")
            sys.exit(1)

        self.client = genai.Client(api_key=settings.gemini_api_key)
        self.input_sample_rate = settings.input_sample_rate  # 16000
        self.output_sample_rate = settings.output_sample_rate  # 24000
        self.audio_queue = asyncio.Queue()
        self.is_running = True

    def _audio_callback(self, indata, frames, time_info, status):
        """Captures microphone buffer and enqueues PCM16 bytes."""
        if status:
            logger.warning(f"Audio input status: {status}")
        # Convert float32 [-1, 1] to 16-bit PCM
        pcm_bytes = AudioProcessor.float32_to_pcm16(indata[:, 0])
        self.audio_queue.put_nowait(pcm_bytes)

    async def start(self):
        print("\n" + "=" * 55)
        print("✨   MEGHA AI ASSISTANT — DESKTOP VOICE CLIENT 🐍   ✨")
        print("=" * 55)
        print("🎙️ Persona: 22y/o Sassy, Witty & Flirty AI Companion")
        print("🔊 Model:   gemini-3.1-flash-live-preview (Aoede Voice)")
        print("=" * 55)
        print("\nInitializing real-time bidirectional audio session...\n")

        live_config = types.LiveConnectConfig(
            response_modalities=[types.LiveModality.AUDIO],
            speech_config=types.SpeechConfig(
                voice_config=types.VoiceConfig(
                    prebuilt_voice_config=types.PrebuiltVoiceConfig(voice_name=settings.voice_name)
                )
            ),
            system_instruction=types.Content(
                parts=[types.Part.from_text(text=get_system_instruction())]
            ),
            tools=get_tool_declarations(),
        )

        try:
            async with self.client.aio.live.connect(
                model=settings.model_name, config=live_config
            ) as session:
                print("✨ Connected! Megha is now live and listening.")
                print("💡 Speak naturally into your mic or try:")
                print("   - 'Hey Megha, what's on your mind today?'")
                print("   - 'Can you open YouTube and find some music?'")
                print("   - 'Give me a witty roast!'")
                print("\n[Press Ctrl+C to exit]\n")

                # Setup output audio speaker stream (24kHz, mono, int16)
                out_stream = sd.RawOutputStream(
                    samplerate=self.output_sample_rate,
                    channels=1,
                    dtype="int16",
                    blocksize=1024,
                )
                out_stream.start()

                # Setup input mic recording stream (16kHz, mono, float32)
                in_stream = sd.InputStream(
                    samplerate=self.input_sample_rate,
                    channels=1,
                    dtype="float32",
                    blocksize=settings.chunk_size,
                    callback=self._audio_callback,
                )
                in_stream.start()

                async def send_mic_loop():
                    while self.is_running:
                        pcm_bytes = await self.audio_queue.get()
                        await session.send(
                            input={"data": pcm_bytes, "mime_type": "audio/pcm;rate=16000"},
                            end_of_turn=False,
                        )

                async def receive_gemini_loop():
                    async for response in session.receive():
                        # Audio payload from Megha
                        if response.server_content:
                            mt = response.server_content.model_turn
                            if mt:
                                for part in mt.parts:
                                    if part.inline_data and part.inline_data.data:
                                        out_stream.write(part.inline_data.data)
                                    if part.text:
                                        print(f"Megha: {part.text}", end="", flush=True)

                            if response.server_content.interrupted:
                                print("\n⚡ [Interrupted by you]")

                            if response.server_content.turn_complete:
                                print("\n🎙️ [Megha finished speaking — listening...]")

                        # Tool calling from Megha
                        if response.tool_call:
                            for fc in response.tool_call.function_calls:
                                name = fc.name
                                args = fc.args
                                print(f"\n⚡ [Megha executing tool: {name}] {args}")

                                result, msg = ToolExecutor.execute_tool(
                                    name, args, is_desktop_mode=True
                                )
                                print(f"   ↳ {msg}")

                                # Send tool response back to Gemini Live
                                await session.send(
                                    input=types.LiveClientToolResponse(
                                        function_responses=[
                                            types.FunctionResponse(
                                                name=name,
                                                id=fc.id,
                                                response=result,
                                            )
                                        ]
                                    )
                                )

                # Run both tasks concurrently
                await asyncio.gather(send_mic_loop(), receive_gemini_loop())

        except KeyboardInterrupt:
            print("\n👋 Goodbye! Megha session ended.")
        except Exception as e:
            logger.error(f"Session error: {e}")


def main():
    client = MeghaDesktopVoiceClient()
    asyncio.run(client.start())


if __name__ == "__main__":
    main()
