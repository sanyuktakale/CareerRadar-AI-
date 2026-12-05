from fastapi import APIRouter, Depends, Request, status
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from ...core.config import Settings, get_settings
from ...db.session import check_db_health, get_db
from ...schemas.common import DatabaseHealth, HealthResponse

router = APIRouter(tags=["Health"])


def _evaluate_health(
    db: Session,
    settings: Settings,
) -> HealthResponse | JSONResponse:
    db_ok, dialect, detail = check_db_health(db)
    payload = HealthResponse(
        status="ok" if db_ok else "degraded",
        app=settings.app_name,
        version=settings.app_version,
        environment=settings.app_env,
        database=DatabaseHealth(
            status="connected" if db_ok else "error",
            dialect=dialect,
            detail=detail,
        ),
    )
    if not db_ok:
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content=payload.model_dump(),
        )
    return payload


@router.get(
    "/health",
    response_model=HealthResponse,
    summary="Health and database connectivity check",
)
def health_check(
    request: Request,
    db: Session = Depends(get_db),
) -> HealthResponse | JSONResponse:
    """Verify API availability and live database connectivity."""
    settings: Settings = getattr(request.app.state, "settings", None) or get_settings()
    return _evaluate_health(db, settings)
