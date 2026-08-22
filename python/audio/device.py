"""
Hardware Audio Device Controller
Manages native microphone capture and speaker output streams using sounddevice or pyaudio.
"""

import sys
import logging
import asyncio
from typing import Optional, Callable
import numpy as np

logger = logging.getLogger("AudioDevice")

# Optional sounddevice import with graceful fallback
try:
    import sounddevice as sd
    SOUNDDEVICE_AVAILABLE = True
except ImportError:
    SOUNDDEVICE_AVAILABLE = False
    logger.warning("sounddevice is not installed. Native hardware audio will be disabled.")


class HardwareAudioDevice:
    """Controls local microphone recording and speaker playback."""

    def __init__(
        self,
        input_sample_rate: int = 16000,
        output_sample_rate: int = 24000,
        chunk_size: int = 2048,
    ):
        self.input_sample_rate = input_sample_rate
        self.output_sample_rate = output_sample_rate
        self.chunk_size = chunk_size
        self.input_stream = None
        self.output_stream = None
        self.is_recording = False
        self.is_playing = False

    def is_available(self) -> bool:
        return SOUNDDEVICE_AVAILABLE

    def start_input(self, callback: Callable[[bytes], None]):
        """Starts capturing microphone input in 16kHz PCM16."""
        if not SOUNDDEVICE_AVAILABLE:
            raise RuntimeError("sounddevice library is not available.")

        def _sd_callback(indata, frames, time_info, status):
            if status:
                logger.warning(f"Audio input status: {status}")
            # Convert float32 mono array to 16-bit PCM bytes
            audio_int16 = (indata[:, 0] * 32767.0).astype(np.int16)
            pcm_bytes = audio_int16.tobytes()
            callback(pcm_bytes)

        self.input_stream = sd.InputStream(
            samplerate=self.input_sample_rate,
            channels=1,
            dtype="float32",
            blocksize=self.chunk_size,
            callback=_sd_callback,
        )
        self.input_stream.start()
        self.is_recording = True
        logger.info(f"Microphone stream started at {self.input_sample_rate}Hz")

    def start_output(self):
        """Starts the output speaker stream in 24kHz PCM16."""
        if not SOUNDDEVICE_AVAILABLE:
            raise RuntimeError("sounddevice library is not available.")

        self.output_stream = sd.RawOutputStream(
            samplerate=self.output_sample_rate,
            channels=1,
            dtype="int16",
            blocksize=1024,
        )
        self.output_stream.start()
        self.is_playing = True
        logger.info(f"Speaker output stream started at {self.output_sample_rate}Hz")

    def play_pcm_chunk(self, pcm_bytes: bytes):
        """Writes PCM bytes to output stream."""
        if self.output_stream and self.is_playing:
            self.output_stream.write(pcm_bytes)

    def stop_all(self):
        """Stops all input and output streams."""
        if self.input_stream:
            try:
                self.input_stream.stop()
                self.input_stream.close()
            except Exception:
                pass
            self.input_stream = None
            self.is_recording = False

        if self.output_stream:
            try:
                self.output_stream.stop()
                self.output_stream.close()
            except Exception:
                pass
            self.output_stream = None
            self.is_playing = False
        logger.info("Audio hardware streams closed.")
