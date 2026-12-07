"""Application configuration loaded from environment variables."""

from functools import lru_cache
from pathlib import Path
from typing import List, Optional

from dotenv import load_dotenv
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

# Load .env from project root or backend directory if present
_BACKEND_DIR = Path(__file__).resolve().parent.parent.parent
_PROJECT_ROOT = _BACKEND_DIR.parent
load_dotenv(_PROJECT_ROOT / ".env")
load_dotenv(_BACKEND_DIR / ".env")


class Settings(BaseSettings):
    """Application settings with safe defaults for local development."""

    app_name: str = "HealthTrack API"
    app_version: str = "1.0.0"
    database_url: str = Field(default=f"sqlite:///{(_BACKEND_DIR / 'healthtrack.db').as_posix()}")
    cors_origins_raw: str = Field(
        default="http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173",
        alias="CORS_ORIGINS",
    )
    groq_api_key: Optional[str] = Field(default=None, alias="GROQ_API_KEY")
    groq_model: str = Field(default="llama-3.3-70b-versatile", alias="GROQ_MODEL")
    groq_timeout_seconds: float = Field(default=15.0, alias="GROQ_TIMEOUT_SECONDS")
    demo_patient_id: str = "demo-patient-001"

    model_config = SettingsConfigDict(
        extra="ignore",
        populate_by_name=True,
    )

    @property
    def cors_origins(self) -> List[str]:
        return [origin.strip() for origin in self.cors_origins_raw.split(",") if origin.strip()]

    @property
    def is_groq_configured(self) -> bool:
        if not self.groq_api_key:
            return False
        cleaned = self.groq_api_key.strip()
        return bool(cleaned) and cleaned != "your_groq_api_key_here"


@lru_cache()
def get_settings() -> Settings:
    """Return cached application settings."""
    return Settings()
