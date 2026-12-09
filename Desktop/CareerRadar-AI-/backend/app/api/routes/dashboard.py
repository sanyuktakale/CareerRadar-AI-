from typing import Annotated

from fastapi import APIRouter, Depends, Path, Query
from sqlalchemy.orm import Session

from ...db.session import get_db
from ...schemas.career import (
    DashboardDataPayloadSchema,
    MilestoneToggleRequest,
    MilestoneToggleResponse,
)
from ...services.dashboard_service import (
    get_dashboard_payload,
    update_milestone_completion,
)

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])

TrackIdQuery = Annotated[
    str | None,
    Query(
        min_length=1,
        max_length=64,
        pattern=r"^[a-z0-9-]+$",
        description="Optional career track ID to filter dashboard records.",
    ),
]

MilestoneIdPath = Annotated[
    str,
    Path(
        min_length=1,
        max_length=64,
        pattern=r"^[a-z0-9-]+$",
        description="Roadmap milestone identifier.",
    ),
]


@router.get(
    "",
    response_model=DashboardDataPayloadSchema,
    summary="Get student career dashboard payload",
)
def read_dashboard(
    track_id: TrackIdQuery = None,
    db: Session = Depends(get_db),
) -> DashboardDataPayloadSchema:
    """Return the database-backed student dashboard payload matching the frontend contract."""
    return get_dashboard_payload(db, track_id=track_id)


@router.patch(
    "/roadmap/{milestone_id}",
    response_model=MilestoneToggleResponse,
    summary="Update roadmap milestone completion status",
)
def toggle_roadmap_milestone(
    milestone_id: MilestoneIdPath,
    payload: MilestoneToggleRequest,
    db: Session = Depends(get_db),
) -> MilestoneToggleResponse:
    """Persist milestone completion in the database and return recalculated track readiness."""
    return update_milestone_completion(
        db,
        milestone_id=milestone_id,
        completed=payload.completed,
    )
