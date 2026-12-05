from functools import lru_cache
import json
from typing import Literal

from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded safely from environment variables."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    app_name: str = Field(default="CareerRadar AI API")
    app_version: str = Field(default="0.1.0")
    app_env: Literal["development", "test", "staging", "production"] = Field(
        default="development"
    )
    debug: bool = Field(default=False)
    api_v1_prefix: str = Field(default="/api/v1")

    database_url: str = Field(default="sqlite:///./careerradar.db")
    database_echo: bool = Field(default=False)
    auto_init_db: bool = Field(default=True)
    seed_demo_data: bool = Field(default=True)

    cors_origins: list[str] | str = Field(
        default="http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173"
    )

    @field_validator("api_v1_prefix")
    @classmethod
    def validate_api_prefix(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned.startswith("/"):
            raise ValueError("API_V1_PREFIX must start with '/'.")
        return cleaned.rstrip("/") or "/api/v1"

    @field_validator("database_url")
    @classmethod
    def validate_database_url(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("DATABASE_URL must not be empty.")
        return cleaned

    @field_validator("cors_origins", mode="before")
    @classmethod
    def parse_cors_origins(cls, value: list[str] | str) -> list[str]:
        if isinstance(value, str):
            trimmed = value.strip()
            if not trimmed:
                return []
            if trimmed.startswith("["):
                parsed = json.loads(trimmed)
                if not isinstance(parsed, list):
                    raise ValueError("CORS_ORIGINS JSON value must be a list of strings.")
                items = [str(item).strip().rstrip("/") for item in parsed if str(item).strip()]
            else:
                items = [item.strip().rstrip("/") for item in trimmed.split(",") if item.strip()]
        elif isinstance(value, list):
            items = [str(item).strip().rstrip("/") for item in value if str(item).strip()]
        else:
            raise ValueError("CORS_ORIGINS must be a comma-separated string or list.")

        for origin in items:
            if origin == "*":
                continue
            if not (origin.startswith("http://") or origin.startswith("https://")):
                raise ValueError(
                    f"Invalid CORS origin '{origin}': origins must use http:// or https://."
                )
        return items

    @model_validator(mode="after")
    def validate_production_cors(self) -> "Settings":
        if "*" in self.cors_origins:
            raise ValueError(
                "Wildcard '*' is not allowed in CORS_ORIGINS when credentialed requests are enabled."
            )
        return self

    @property
    def cors_origins_list(self) -> list[str]:
        if isinstance(self.cors_origins, list):
            return self.cors_origins
        return []


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings instance."""
    return Settings()
