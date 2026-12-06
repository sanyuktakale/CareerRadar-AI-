from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from ...db.session import get_db
from ...schemas.common import ApiErrorResponse
from ...schemas.profile import (
    StudentProfilePatchRequest,
    StudentProfilePayloadSchema,
    StudentProfileUpdateRequest,
)
from ...services.profile_service import (
    create_student_profile,
    get_student_profile,
    patch_student_profile,
    replace_student_profile,
)

router = APIRouter(prefix="/profile", tags=["Student Profile"])


@router.get(
    "",
    response_model=StudentProfilePayloadSchema,
    responses={404: {"model": ApiErrorResponse}},
    summary="Get student profile",
)
def read_student_profile(
    db: Session = Depends(get_db),
) -> StudentProfilePayloadSchema:
    """Return the persisted student profile payload matching frontend StudentProfilePayload."""
    return get_student_profile(db)


@router.post(
    "",
    response_model=StudentProfilePayloadSchema,
    status_code=status.HTTP_201_CREATED,
    responses={
        404: {"model": ApiErrorResponse},
        409: {"model": ApiErrorResponse},
        422: {"model": ApiErrorResponse},
    },
    summary="Create student profile",
)
def create_profile(
    payload: StudentProfileUpdateRequest,
    db: Session = Depends(get_db),
) -> StudentProfilePayloadSchema:
    """Create a student profile when none exists in the database."""
    return create_student_profile(db, payload)


@router.put(
    "",
    response_model=StudentProfilePayloadSchema,
    responses={
        404: {"model": ApiErrorResponse},
        422: {"model": ApiErrorResponse},
    },
    summary="Replace student profile",
)
def update_student_profile(
    payload: StudentProfileUpdateRequest,
    db: Session = Depends(get_db),
) -> StudentProfilePayloadSchema:
    """Persist full student profile updates and sync dashboard summary fields."""
    return replace_student_profile(db, payload)


@router.patch(
    "",
    response_model=StudentProfilePayloadSchema,
    responses={
        404: {"model": ApiErrorResponse},
        422: {"model": ApiErrorResponse},
    },
    summary="Partially update student profile",
)
def partially_update_student_profile(
    payload: StudentProfilePatchRequest,
    db: Session = Depends(get_db),
) -> StudentProfilePayloadSchema:
    """Persist partial student profile updates and sync dashboard summary fields."""
    return patch_student_profile(db, payload)
