from pathlib import Path

from fastapi.testclient import TestClient
import pytest

from app.core.config import Settings
from app.main import create_app


def test_root_and_health_endpoints_return_ok(client: TestClient) -> None:
    root_res = client.get("/")
    assert root_res.status_code == 200
    root_body = root_res.json()
    assert root_body["service"] == "CareerRadar AI API"
    assert root_body["health"] == "/health"
    assert root_body["apiHealth"] == "/api/v1/health"

    for path in ("/health", "/api/v1/health"):
        res = client.get(path)
        assert res.status_code == 200
        body = res.json()
        assert body["status"] == "ok"
        assert body["environment"] == "test"
        assert body["database"] == {
            "status": "connected",
            "dialect": "sqlite",
            "detail": None,
        }


def test_health_endpoint_reports_503_when_db_check_fails(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    from app.api.routes import health as health_route

    settings = Settings(
        _env_file=None,
        app_env="test",
        database_url=f"sqlite:///{tmp_path / 'degraded.db'}",
    )
    application = create_app(settings)

    def broken_db_health(_db):
        return False, "sqlite", "OperationalError"

    monkeypatch.setattr(health_route, "check_db_health", broken_db_health)

    with TestClient(application) as degraded_client:
        res = degraded_client.get("/api/v1/health")
        assert res.status_code == 503
        body = res.json()
        assert body["status"] == "degraded"
        assert body["database"]["status"] == "error"
        assert body["database"]["detail"] == "OperationalError"
