"""Central configuration. All secrets come from environment variables (.env)."""
from functools import lru_cache
from urllib.parse import quote_plus

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=(".env", "../.env"), extra="ignore")

    app_name: str = "SmartSpend AI"
    environment: str = "development"

    # --- Security ---
    secret_key: str = "dev-only-insecure-key-change-me-please-0123456789"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60

    # --- Database (MySQL). DATABASE_URL overrides everything (used by tests -> SQLite) ---
    database_url: str | None = None
    mysql_host: str = "localhost"
    mysql_port: int = 3306
    mysql_user: str = "smartspend"
    mysql_password: str = "smartspend_password"
    mysql_database: str = "smartspend"

    cors_origins: str = "http://localhost:5173,http://localhost:3000"

    # --- AI provider: gemini | openai | mock ---
    llm_provider: str = "mock"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"
    openai_api_key: str = ""
    openai_base_url: str = "https://api.openai.com/v1"
    openai_model: str = "gpt-4o-mini"
    llm_timeout_seconds: float = 30.0

    # --- n8n (outbound webhook for budget alerts) ---
    n8n_webhook_url: str = ""
    n8n_webhook_secret: str = ""

    @property
    def sqlalchemy_url(self) -> str:
        if self.database_url:
            return self.database_url
        pw = quote_plus(self.mysql_password)
        return (
            f"mysql+pymysql://{self.mysql_user}:{pw}@{self.mysql_host}:"
            f"{self.mysql_port}/{self.mysql_database}?charset=utf8mb4"
        )

    @property
    def cors_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
