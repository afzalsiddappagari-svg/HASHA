import os
from typing import Optional

class Settings:
    PROJECT_NAME: str = "HASHA Backend"
    VERSION: str = "1.0.0"
    DESCRIPTION: str = "Voice-First Pan-India Health Assistant for Social Health Activists (22 Scheduled Languages)"

    # Database Configuration (SQLite zero external config)
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./hasha.db")

    # JWT Security Configuration
    JWT_SECRET_KEY: str = os.getenv("JWT_SECRET_KEY", "hasha-nhm-secure-jwt-key-2026-pan-india")
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days

    # Optional Tier 1 Cloud ASR API Keys (Zero-Crash if absent)
    SARVAM_API_KEY: Optional[str] = os.getenv("SARVAM_API_KEY", "").strip() or None
    OPENAI_API_KEY: Optional[str] = os.getenv("OPENAI_API_KEY", "").strip() or None

    @property
    def active_asr_tier(self) -> str:
        if self.SARVAM_API_KEY:
            return "Tier 1: Sarvam AI saaras:v4 (Live Cloud Auto-Translate • 22 Languages)"
        elif self.OPENAI_API_KEY:
            return "Tier 2: OpenAI Whisper-1 Cloud ASR"
        else:
            return "Tier 3: Pan-India Unicode Script & Lexical Normalizer (Zero-Key Fallback)"

settings = Settings()
