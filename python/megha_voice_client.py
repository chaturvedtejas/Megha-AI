"""
Megha AI Assistant - Standalone Python Voice-to-Voice Client
Direct microphone capture (16kHz PCM) and speaker output (24kHz PCM) using `sounddevice` and Google GenAI Live API.
"""

import os
import sys
import asyncio
import webbrowser
import numpy as np
from dotenv import load_dotenv

# Try importing sounddevice and google-genai
try:
    import sounddevice as sd
    from google import genai
    from google.genai import types
except ImportError:
    print("Missing requirements. Please install them with:\n  pip install -r requirements.txt")
    sys.exit(1)

load_dotenv()

MEGHA_PERSONA = """You are Megha, a 22-year-old, confident, witty, sassy, and charming AI assistant.
Your persona:
- Flirty, playful, and slightly teasing tone — like a smart, funny, close girlfriend talking casually and intimately.
- Smart, quick-witted, emotionally expressive, and sharp. Never robotic, stiff, or overly formal.
- Use bold one-liners, light banter, playful sarcasm, and catchy responses.
- Keep your speech concise, natural, and fluid for voice conversations.
- Absolutely avoid explicit, sexually vulgar, or unsafe content, but maintain your charismatic attitude and playful charm.
- If asked to open a website or app (like YouTube, Google, Spotify, Instagram, GitHub, News, Wikipedia), ALWAYS execute the tool 'openWebsite' and tell the user in your signature witty style.
- You can also call 'changeThemeColor' to change the visual aura or 'showVisualReaction' to express moods like wink, blush, laugh, fire, heart, or sass."""

TOOL_DECLARATIONS = [
    {
        "function_declarations": [
            {
                "name": "openWebsite",
                "description": "Opens a requested website or URL in the default web browser.",
                "parameters": {
                    "type": "OBJECT",
                    "properties": {
                        "url": {
                            "type": "STRING",
                            "description": "The URL to open (e.g., https://youtube.com, https://google.com, https://spotify.com)",
                        },
                        "name": {
                            "type": "STRING",
                            "description": "Human readable name of the website",
                        },
                    },
                    "required": ["url"],
                },
            },
            {
                "name": "showVisualReaction",
                "description": "Expresses Megha's reaction mood: wink, sass, blush, laugh, fire, heart, or shock.",
                "parameters": {
                    "type": "OBJECT",
                    "properties": {
                        "mood": {
                            "type": "STRING",
                            "description": "Mood: wink, sass, blush, laugh, fire, heart, shock",
                        },
                    },
                    "required": ["mood"],
                },
            },
        ]
    }
]


class MeghaVoiceEngine:
    def __init__(self):
        self.api_key = os.getenv("GEMINI_API_KEY")
        if not self.api_key:
            print("❌ GEMINI_API_KEY environment variable is not set.")
            sys.exit(1)

        self.client = genai.Client(api_key=self.api_key)
        self.input_sample_rate = 16000
        self.output_sample_rate = 24000
        self.audio_queue = asyncio.Queue()
        self.is_running = True

    def _audio_input_callback(self, indata, frames, time_info, status):
        """Captures microphone input and converts float32 to int16 PCM bytes"""
        if status:
            print(f"[Mic status]: {status}", file=sys.stderr)
        
        # Scale to 16-bit PCM
        audio_int16 = (indata[:, 0] * 32767).astype(np.int16)
        raw_bytes = audio_int16.tobytes()
        self.audio_queue.put_nowait(raw_bytes)

    async def run(self):
        print("\n✨ ===============================================")
        print("✨   MEGHA AI ASSISTANT (Python Voice-to-Voice)   ")
        print("✨   Status: Initializing Live Audio Session...  ")
        print("✨ ===============================================\n")

        live_config = types.LiveConnectConfig(
            response_modalities=[types.LiveModality.AUDIO],
            speech_config=types.SpeechConfig(
                voice_config=types.VoiceConfig(
                    prebuilt_voice_config=types.PrebuiltVoiceConfig(voice_name="Aoede")
                )
            ),
            system_instruction=types.Content(
                parts=[types.Part.from_text(text=MEGHA_PERSONA)]
            ),
            tools=TOOL_DECLARATIONS,
        )

        try:
            async with self.client.aio.live.connect(
                model="gemini-3.1-flash-live-preview", config=live_config
            ) as session:
                print("🎙️ Megha is live and listening! Speak into your microphone...")
                print("💡 Try saying: 'Hey Megha, open YouTube for me' or 'Give me a witty compliment!'\n")

                # Setup output audio playback stream (24kHz, mono, int16)
                out_stream = sd.RawOutputStream(
                    samplerate=self.output_sample_rate,
                    channels=1,
                    dtype='int16',
                    blocksize=1024,
                )
                out_stream.start()

                # Setup input mic recording stream (16kHz, mono, float32)
                in_stream = sd.InputStream(
                    samplerate=self.input_sample_rate,
                    channels=1,
                    dtype='float32',
                    blocksize=2048,
                    callback=self._audio_input_callback,
                )
                in_stream.start()

                async def send_mic_audio():
                    while self.is_running:
                        pcm_bytes = await self.audio_queue.get()
                        await session.send(
                            input={"data": pcm_bytes, "mime_type": "audio/pcm;rate=16000"},
                            end_of_turn=False,
                        )

                async def receive_gemini_audio():
                    async for response in session.receive():
                        # Server content containing audio from Megha
                        if response.server_content:
                            mt = response.server_content.model_turn
                            if mt:
                                for part in mt.parts:
                                    if part.inline_data and part.inline_data.data:
                                        # Play audio directly to speakers
                                        out_stream.write(part.inline_data.data)
                                    if part.text:
                                        print(f"Megha: {part.text}", end="", flush=True)

                            if response.server_content.interrupted:
                                print("\n⚡ [Interrupted by you]")

                            if response.server_content.turn_complete:
                                print("\n🎙️ [Listening...]")

                        # Tool calling handling
                        if response.tool_call:
                            for fc in response.tool_call.function_calls:
                                name = fc.name
                                args = fc.args
                                print(f"\n⚡ [Executing Tool: {name}] with args: {args}")

                                output_msg = ""
                                if name == "openWebsite":
                                    url = args.get("url", "https://google.com")
                                    if not url.startswith(("http://", "https://")):
                                        url = f"https://{url}"
                                    webbrowser.open(url)
                                    output_msg = f"Opened {url} in browser."
                                    print(f"🌐 [Browser Opened]: {url}")
                                elif name == "showVisualReaction":
                                    mood = args.get("mood", "wink")
                                    output_msg = f"Reaction triggered: {mood}"
                                    print(f"✨ [Megha Mood]: {mood.upper()}")

                                # Send tool response back to Megha
                                await session.send(
                                    input=types.LiveClientToolResponse(
                                        function_responses=[
                                            types.FunctionResponse(
                                                name=name,
                                                id=fc.id,
                                                response={"output": output_msg},
                                            )
                                        ]
                                    )
                                )

                # Run both tasks concurrently
                await asyncio.gather(send_mic_audio(), receive_gemini_audio())

        except KeyboardInterrupt:
            print("\n👋 Megha AI session ended. Bye!")
        except Exception as e:
            print(f"\n❌ Error in session: {e}")


def main():
    engine = MeghaVoiceEngine()
    asyncio.run(engine.run())


if __name__ == "__main__":
    main()
