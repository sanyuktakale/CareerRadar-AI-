from typing import Annotated

from fastapi import APIRouter, Depends, Path
from sqlalchemy.orm import Session

from ...db.session import get_db
from ...schemas.career import CareerTrackDetailSchema, CareerTrackOptionSchema
from ...services.dashboard_service import get_track_detail, list_tracks

router = APIRouter(prefix="/tracks", tags=["Career Tracks"])

TrackIdPath = Annotated[
    str,
    Path(
        min_length=1,
        max_length=64,
        pattern=r"^[a-z0-9-]+$",
        description="Career track slug identifier (e.g., frontend-eng).",
    ),
]


@router.get(
    "",
    response_model=list[CareerTrackOptionSchema],
    summary="List available career tracks",
)
def read_tracks(db: Session = Depends(get_db)) -> list[CareerTrackOptionSchema]:
    """Return all configured career track options."""
    return list_tracks(db)


@router.get(
    "/{track_id}",
    response_model=CareerTrackDetailSchema,
    summary="Get details for a single career track",
)
def read_track_detail(
    track_id: TrackIdPath,
    db: Session = Depends(get_db),
) -> CareerTrackDetailSchema:
    """Return metadata for a specific career track by ID."""
    return get_track_detail(db, track_id)
