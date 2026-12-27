"""Talk to Megha from the terminal, with your own microphone and speakers (use headphones)."""

import asyncio
import queue
import sys

from google.genai import types

from python.audio.processing import AudioProcessor
from python.config.settings import settings
from python.gemini import live_client
from python.tools.executor import ToolExecutor


class Speaker:
    """Plays sound in its own thread, so it never blocks the talk and can stop at once."""

    def __init__(self) -> None:
        self.waiting: queue.Queue[bytes] = queue.Queue()
        self.left = b""

    def callback(self, out, frames, time_info, status) -> None:
        need = len(out)
        while len(self.left) < need:
            try:
                self.left += self.waiting.get_nowait()
            except queue.Empty:
                break
        chunk, self.left = self.left[:need], self.left[need:]
        out[:] = chunk.ljust(need, b"\0")

    def stop(self) -> None:
        while not self.waiting.empty():
            self.waiting.get_nowait()
        self.left = b""


async def receive(session, speaker: Speaker) -> None:
    async for message in live_client.all_messages(session):
        content = message.server_content
        if content:
            for part in (content.model_turn.parts or []) if content.model_turn else []:
                if part.inline_data and part.inline_data.data:
                    speaker.waiting.put(part.inline_data.data)
            if content.output_transcription and content.output_transcription.text:
                print(content.output_transcription.text, end="", flush=True)
            if content.interrupted:
                speaker.stop()
            if content.interrupted or content.turn_complete:
                print()
        if message.tool_call:
            responses = []
            for call in message.tool_call.function_calls or []:
                result, log = ToolExecutor.execute_tool(call.name, call.args or {}, is_desktop_mode=True)
                print(f"\n[{log}]")
                responses.append(types.FunctionResponse(id=call.id, name=call.name, response=result))
            await session.send_tool_response(function_responses=responses)


async def talk() -> None:
    try:
        import sounddevice as sd
    except (ImportError, OSError):
        sys.exit("Sound library missing. Run: pip install sounddevice (on Linux also: apt install libportaudio2)")
    if not settings.gemini_api_key:
        sys.exit("GEMINI_API_KEY is not set. Put it in the .env file.")

    loop = asyncio.get_running_loop()
    microphone: asyncio.Queue[bytes] = asyncio.Queue()

    def on_sound(data, frames, time_info, status) -> None:
        # sounddevice calls this from another thread, so hand the sound over safely
        loop.call_soon_threadsafe(microphone.put_nowait, AudioProcessor.float32_to_pcm16(data[:, 0]))

    async def send(session) -> None:
        while True:
            blob = types.Blob(data=await microphone.get(), mime_type="audio/pcm;rate=16000")
            await session.send_realtime_input(audio=blob)

    speaker = Speaker()
    async with live_client.open_session() as session:
        print("Megha is listening. Press Ctrl+C to stop.\n")
        with (
            sd.InputStream(
                settings.input_sample_rate, settings.chunk_size, channels=1, dtype="float32", callback=on_sound
            ),
            sd.RawOutputStream(
                settings.output_sample_rate, channels=1, dtype="int16", callback=speaker.callback
            ),
        ):
            sender = asyncio.create_task(send(session))
            try:
                await receive(session, speaker)
            finally:
                sender.cancel()


if __name__ == "__main__":
    try:
        asyncio.run(talk())
    except KeyboardInterrupt:
        print("\nBye!")
