from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    runner_url: str = "http://127.0.0.1:8001"
    runner_secret: str = ""
    gemini_api_key: str = ""
    gemini_text_model: str = "gemini-3.8-flash"
    supabase_jwks_url: str = ""
    supabase_issuer: str = ""
    allowed_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    database_url: str = "sqlite:///./hiphoo-dev.db"
    local_dev_auth: bool = False

    model_config = SettingsConfigDict(env_prefix="HIPHOO_", env_file=".env", extra="ignore")

    @property
    def origins(self) -> list[str]:
        return [origin.strip() for origin in self.allowed_origins.split(",") if origin.strip()]


settings = Settings()
