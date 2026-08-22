"""
Configuration & Settings for Megha AI Assistant
Uses Pydantic Settings for type-safe environment configuration.
"""

import os
from pydantic import Field
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # Gemini AI Configuration
    gemini_api_key: str = Field(
        default_factory=lambda: os.getenv("GEMINI_API_KEY", ""),
        description="Google Gemini API Key",
    )
    model_name: str = Field(
        default="gemini-3.1-flash-live-preview",
        description="Gemini Live model identifier",
    )
    voice_name: str = Field(
        default="Aoede",
        description="Prebuilt voice name for Megha (Aoede, Kore, Puck, Fenrir, Zephyr)",
    )

    # Server Configuration
    host: str = Field(default="0.0.0.0", description="Server bind host")
    port: int = Field(default=3000, description="Server port")
    debug: bool = Field(default=False, description="Debug mode")

    # Audio Engine Specifications
    input_sample_rate: int = Field(
        default=16000,
        description="PCM16 input sampling rate for microphone capture (16kHz)",
    )
    output_sample_rate: int = Field(
        default=24000,
        description="PCM16 output sampling rate from Gemini Live (24kHz)",
    )
    input_channels: int = Field(default=1, description="Audio input channel count (mono)")
    output_channels: int = Field(default=1, description="Audio output channel count (mono)")
    chunk_size: int = Field(default=2048, description="Audio buffer chunk size in samples")

    # Frontend Static Directory
    static_dir: str = Field(default="dist", description="Path to static web build")

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        extra = "ignore"


settings = Settings()
