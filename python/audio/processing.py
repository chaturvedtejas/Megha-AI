"""
Audio Processing & VAD Utilities for Megha AI
Handles PCM16 format conversions, byte parsing, volume estimation, and base64 codecs.
"""

import base64
import math
import numpy as np
from typing import Tuple


class AudioProcessor:
    """Provides audio transcoding and signal analysis utilities."""

    @staticmethod
    def decode_b64_pcm(b64_string: str) -> bytes:
        """Decodes base64-encoded PCM bytes."""
        return base64.b64decode(b64_string)

    @staticmethod
    def encode_pcm_b64(raw_pcm: bytes) -> str:
        """Encodes raw PCM bytes to a base64 string."""
        return base64.b64encode(raw_pcm).decode("utf-8")

    @staticmethod
    def float32_to_pcm16(audio_float32: np.ndarray) -> bytes:
        """Converts normalized float32 audio [-1.0, 1.0] to 16-bit signed PCM bytes."""
        # Clip to prevent overflow
        clipped = np.clip(audio_float32, -1.0, 1.0)
        pcm16 = (clipped * 32767.0).astype(np.int16)
        return pcm16.tobytes()

    @staticmethod
    def pcm16_to_float32(pcm_bytes: bytes) -> np.ndarray:
        """Converts 16-bit signed PCM bytes to normalized float32 array [-1.0, 1.0]."""
        int16_arr = np.frombuffer(pcm_bytes, dtype=np.int16)
        return int16_arr.astype(np.float32) / 32768.0

    @staticmethod
    def calculate_rms_volume(pcm_bytes: bytes) -> float:
        """Calculates normalized RMS volume [0.0, 1.0] for live visualizer and VAD."""
        if not pcm_bytes:
            return 0.0
        int16_arr = np.frombuffer(pcm_bytes, dtype=np.int16)
        if len(int16_arr) == 0:
            return 0.0
        # Compute root mean square
        rms = np.sqrt(np.mean(int16_arr.astype(np.float64) ** 2))
        normalized = min(1.0, rms / 15000.0)
        return float(normalized)

    @staticmethod
    def is_speech_active(pcm_bytes: bytes, threshold: float = 0.02) -> bool:
        """Simple energy-based Voice Activity Detection (VAD)."""
        vol = AudioProcessor.calculate_rms_volume(pcm_bytes)
        return vol > threshold
