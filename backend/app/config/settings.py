"""
Application settings loaded from environment variables via Pydantic BaseSettings.
All configuration is centralized here — no hardcoded secrets anywhere in the codebase.
"""

from pydantic_settings import BaseSettings, SettingsConfigDict
from functools import lru_cache


class Settings(BaseSettings):
    # Supabase
    SUPABASE_URL: str
    SUPABASE_KEY: str  # service_role key for server-side operations

    # JWT
    JWT_SECRET: str
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # Application
    APP_DOMAIN: str = "http://localhost:5173"  # Frontend origin (for CORS + QR URLs)
    MAX_UPLOAD_SIZE_MB: int = 10

    # AI thresholds
    FACE_THRESHOLD: float = 0.55     # Combined face score threshold (lower = stricter)
    VOICE_THRESHOLD: float = 0.65    # Cosine similarity threshold for voice ID
    FACE_DISTANCE_THRESHOLD: float = 0.55  # Raw L2 distance cap

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
    )


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return a cached singleton Settings instance."""
    return Settings()
