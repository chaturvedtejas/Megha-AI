"""Settings, read from environment variables or a .env file in the project folder."""

from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    # python/.env is read last, so it wins when both files exist
    model_config = SettingsConfigDict(env_file=(ROOT / ".env", ROOT / "python" / ".env"), extra="ignore")

    gemini_api_key: str = ""
    gemini_live_model: str = "gemini-3.1-flash-live-preview"
    gemini_voice: str = "Aoede"  # or Kore, Puck, Fenrir, Zephyr
    host: str = "127.0.0.1"
    port: int = 3000
    max_sessions: int = 3
    static_dir: Path = ROOT / "dist"

    # Sound formats that Gemini Live uses: 16 kHz in, 24 kHz out, one channel
    input_sample_rate: int = 16000
    output_sample_rate: int = 24000
    chunk_size: int = 2048


settings = Settings()
