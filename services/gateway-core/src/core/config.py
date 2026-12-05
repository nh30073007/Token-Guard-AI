from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    """Enterprise Configuration for Token Guard AI Gateway."""
    
    # App Settings
    APP_NAME: str = "Token Guard AI Gateway"
    APP_VERSION: str = "1.0.0"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True

    # Security (API Keys for Customers)
    # বাস্তবে এটি ডাটাবেস থেকে ভেরিফাই হবে, আপাতত ডেমো কী
    MASTER_API_KEY: str = "tg_sk_test_123456789"

    # Infrastructure
    REDIS_URL: str = "redis://localhost:6379/0"
    DATABASE_URL: str = "postgresql://user:password@localhost:5432/tokenguard"

    # LLM Providers
    OPENAI_API_KEY: str = ""
    GROQ_API_KEY: str = ""
    ANTHROPIC_API_KEY: str = ""

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

settings = Settings()