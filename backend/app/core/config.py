from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    # Database
    DATABASE_URL: str = "postgresql://postgres:password@localhost:5432/exportintel"

    # JWT
    SECRET_KEY: str = "change_me_in_production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    # Google Gemini
    GEMINI_API_KEY: Optional[str] = None

    # Google Places
    GOOGLE_PLACES_API_KEY: Optional[str] = None

    # Google Custom Search
    GOOGLE_SEARCH_API_KEY: Optional[str] = None
    GOOGLE_SEARCH_CX: Optional[str] = None

    # Gmail OAuth
    GMAIL_CLIENT_ID: Optional[str] = None
    GMAIL_CLIENT_SECRET: Optional[str] = None
    GMAIL_REDIRECT_URI: str = "http://localhost:8000/api/gmail/oauth/callback"

    # App
    FRONTEND_URL: str = "http://localhost:5173"
    APP_ENV: str = "development"
    MAX_DISCOVERY_RESULTS: int = 50
    GMAIL_SEND_RATE_LIMIT: int = 100

    class Config:
        env_file = ".env"
        extra = "ignore"


settings = Settings()
