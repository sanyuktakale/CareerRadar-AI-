from pydantic import ValidationError
import pytest

from app.core.config import Settings
from app.db.session import normalize_database_url


def test_settings_parses_comma_separated_and_json_cors_origins() -> None:
    csv_settings = Settings(
        _env_file=None,
        cors_origins="http://localhost:5173, http://127.0.0.1:5173/",
    )
    assert csv_settings.cors_origins_list == [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]

    json_settings = Settings(
        _env_file=None,
        cors_origins='["https://app.careerradar.dev/"]',
    )
    assert json_settings.cors_origins_list == ["https://app.careerradar.dev"]


def test_settings_rejects_wildcard_or_invalid_cors_and_empty_db_url() -> None:
    with pytest.raises(ValidationError):
        Settings(_env_file=None, cors_origins="*")

    with pytest.raises(ValidationError):
        Settings(_env_file=None, cors_origins="ftp://invalid-origin.test")

    with pytest.raises(ValidationError):
        Settings(_env_file=None, database_url="   ")


def test_normalize_database_url_maps_postgres_to_psycopg() -> None:
    assert (
        normalize_database_url("postgresql://user:pass@localhost:5432/careerradar")
        == "postgresql+psycopg://user:pass@localhost:5432/careerradar"
    )
    assert (
        normalize_database_url("sqlite:///./careerradar.db")
        == "sqlite:///./careerradar.db"
    )
