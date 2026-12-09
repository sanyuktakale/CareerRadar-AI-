from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..db.models import (
    CareerTrackRecord,
    RoadmapMilestoneRecord,
    SkillMetricRecord,
    StudentProfileDetailsRecord,
    StudentProfileRecord,
)
from ..schemas.career import DataSourceMetaSchema
from ..schemas.profile import (
    StudentProfileFullSchema,
    StudentProfilePatchRequest,
    StudentProfilePayloadSchema,
    StudentProfileUpdateRequest,
)
from .readiness import calculate_track_readiness

DEFAULT_PROFILE_ID = "student-demo-01"

_DETAIL_FIELDS = (
    "email",
    "location",
    "headline",
    "github_url",
    "linkedin_url",
    "portfolio_url",
    "institution",
    "degree",
    "graduation_year",
    "gpa",
    "technical_skills",
    "preferred_domains",
    "preferred_roles",
    "opportunity_type",
    "work_mode",
    "preferred_locations",
    "availability_window",
)


def _require_track_and_compute_readiness(db: Session, track_id: str) -> int:
    track = db.get(CareerTrackRecord, track_id)
    if track is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Career track '{track_id}' was not found.",
        )

    track_skills = db.scalars(
        select(SkillMetricRecord).where(SkillMetricRecord.track_id == track_id)
    ).all()
    track_roadmap = db.scalars(
        select(RoadmapMilestoneRecord).where(RoadmapMilestoneRecord.track_id == track_id)
    ).all()
    return calculate_track_readiness(track_skills, track_roadmap).score


def _build_profile_payload(
    profile: StudentProfileRecord,
    details: StudentProfileDetailsRecord,
    note: str,
) -> StudentProfilePayloadSchema:
    timestamp = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    meta = DataSourceMetaSchema(
        source="api",
        label="FastAPI Backend",
        note=note,
        last_updated=timestamp,
    )
    full_profile = StudentProfileFullSchema(
        id=profile.id,
        full_name=profile.name,
        email=details.email,
        location=details.location,
        headline=details.headline,
        github_url=details.github_url,
        linkedin_url=details.linkedin_url,
        portfolio_url=details.portfolio_url,
        institution=details.institution,
        degree=details.degree,
        major=profile.major,
        academic_standing=profile.academic_standing,
        graduation_year=details.graduation_year,
        gpa=details.gpa,
        technical_skills=details.technical_skills,
        target_track_id=profile.target_track_id,
        preferred_domains=details.preferred_domains,
        preferred_roles=details.preferred_roles,
        opportunity_type=details.opportunity_type,
        work_mode=details.work_mode,
        preferred_locations=details.preferred_locations,
        availability_window=details.availability_window,
        weekly_study_hours_goal=profile.weekly_study_hours_goal,
    )
    return StudentProfilePayloadSchema(meta=meta, profile=full_profile)


def get_student_profile(db: Session) -> StudentProfilePayloadSchema:
    """Retrieve the active student profile and extended details from the database."""
    profile = db.scalar(select(StudentProfileRecord).limit(1))
    if profile is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No student profile record exists in the database.",
        )

    details = db.get(StudentProfileDetailsRecord, profile.id)
    if details is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student profile details have not been initialized.",
        )

    return _build_profile_payload(
        profile,
        details,
        note="Loaded student profile from database.",
    )


def create_student_profile(
    db: Session,
    payload: StudentProfileUpdateRequest,
) -> StudentProfilePayloadSchema:
    """Create the student profile record when none exists yet."""
    existing = db.scalar(select(StudentProfileRecord).limit(1))
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A student profile already exists. Use PUT or PATCH /api/v1/profile to update it.",
        )

    readiness_score = _require_track_and_compute_readiness(db, payload.target_track_id)

    profile = StudentProfileRecord(
        id=DEFAULT_PROFILE_ID,
        name=payload.full_name,
        academic_standing=payload.academic_standing,
        major=payload.major,
        target_track_id=payload.target_track_id,
        readiness_score=readiness_score,
        weekly_study_hours_goal=payload.weekly_study_hours_goal,
        completed_weekly_hours=0,
    )
    details = StudentProfileDetailsRecord(
        profile_id=DEFAULT_PROFILE_ID,
        **{field: getattr(payload, field) for field in _DETAIL_FIELDS},
    )

    db.add(profile)
    db.add(details)
    db.commit()
    db.refresh(profile)
    db.refresh(details)

    return _build_profile_payload(
        profile,
        details,
        note="Created student profile in database.",
    )


def replace_student_profile(
    db: Session,
    payload: StudentProfileUpdateRequest,
) -> StudentProfilePayloadSchema:
    """Replace all editable student profile fields and sync dashboard summary fields."""
    profile = db.scalar(select(StudentProfileRecord).limit(1))
    if profile is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No student profile record exists in the database. Use POST /api/v1/profile to create one.",
        )

    readiness_score = _require_track_and_compute_readiness(db, payload.target_track_id)

    profile.name = payload.full_name
    profile.academic_standing = payload.academic_standing
    profile.major = payload.major
    profile.target_track_id = payload.target_track_id
    profile.readiness_score = readiness_score
    profile.weekly_study_hours_goal = payload.weekly_study_hours_goal

    details = db.get(StudentProfileDetailsRecord, profile.id)
    if details is None:
        details = StudentProfileDetailsRecord(
            profile_id=profile.id,
            **{field: getattr(payload, field) for field in _DETAIL_FIELDS},
        )
    else:
        for field in _DETAIL_FIELDS:
            setattr(details, field, getattr(payload, field))

    db.add(profile)
    db.add(details)
    db.commit()
    db.refresh(profile)
    db.refresh(details)

    return _build_profile_payload(
        profile,
        details,
        note="Saved student profile updates to database.",
    )


def patch_student_profile(
    db: Session,
    payload: StudentProfilePatchRequest,
) -> StudentProfilePayloadSchema:
    """Partially update selected student profile fields and sync dashboard summary fields."""
    profile = db.scalar(select(StudentProfileRecord).limit(1))
    if profile is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No student profile record exists in the database. Use POST /api/v1/profile to create one.",
        )

    details = db.get(StudentProfileDetailsRecord, profile.id)
    if details is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student profile details have not been initialized.",
        )

    updates = payload.model_dump(exclude_unset=True)

    if "target_track_id" in updates:
        new_track_id = updates["target_track_id"]
        profile.readiness_score = _require_track_and_compute_readiness(db, new_track_id)
        profile.target_track_id = new_track_id
    if "full_name" in updates:
        profile.name = updates["full_name"]
    if "academic_standing" in updates:
        profile.academic_standing = updates["academic_standing"]
    if "major" in updates:
        profile.major = updates["major"]
    if "weekly_study_hours_goal" in updates:
        profile.weekly_study_hours_goal = updates["weekly_study_hours_goal"]

    for field in _DETAIL_FIELDS:
        if field in updates:
            setattr(details, field, updates[field])

    db.add(profile)
    db.add(details)
    db.commit()
    db.refresh(profile)
    db.refresh(details)

    return _build_profile_payload(
        profile,
        details,
        note="Updated student profile in database.",
    )
