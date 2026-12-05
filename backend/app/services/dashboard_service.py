from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..db.models import (
    CareerMatchRecord,
    CareerTrackRecord,
    OpportunityRecord,
    RoadmapMilestoneRecord,
    SkillMetricRecord,
    StudentProfileRecord,
)
from ..schemas.career import (
    CareerMatchSchema,
    CareerTrackDetailSchema,
    CareerTrackOptionSchema,
    DashboardDataPayloadSchema,
    DataSourceMetaSchema,
    MilestoneToggleResponse,
    OpportunityItemSchema,
    RoadmapMilestoneSchema,
    SkillMetricSchema,
    StudentProfileSchema,
    TrackReadinessSchema,
)
from .readiness import calculate_track_readiness


def list_tracks(db: Session) -> list[CareerTrackOptionSchema]:
    """Return all available career track options ordered by ID."""
    rows = db.scalars(select(CareerTrackRecord).order_by(CareerTrackRecord.id)).all()
    return [CareerTrackOptionSchema.model_validate(row) for row in rows]


def get_track_detail(db: Session, track_id: str) -> CareerTrackDetailSchema:
    """Return a single career track or raise 404 if not found."""
    track = db.get(CareerTrackRecord, track_id)
    if track is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Career track '{track_id}' was not found.",
        )
    return CareerTrackDetailSchema.model_validate(track)


def get_dashboard_payload(
    db: Session,
    track_id: str | None = None,
) -> DashboardDataPayloadSchema:
    """Fetch dashboard payload from the database matching the frontend contract."""
    profile = db.scalar(select(StudentProfileRecord).limit(1))
    if profile is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No student profile record exists in the database.",
        )

    tracks = db.scalars(select(CareerTrackRecord).order_by(CareerTrackRecord.id)).all()
    if track_id is not None and not any(track.id == track_id for track in tracks):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Career track '{track_id}' was not found.",
        )

    active_track_id = track_id or profile.target_track_id

    matches_stmt = select(CareerMatchRecord)
    skills_stmt = select(SkillMetricRecord)
    roadmap_stmt = select(RoadmapMilestoneRecord)
    opportunities_stmt = select(OpportunityRecord)

    if track_id is not None:
        matches_stmt = matches_stmt.where(CareerMatchRecord.track_id == track_id)
        skills_stmt = skills_stmt.where(SkillMetricRecord.track_id == track_id)
        roadmap_stmt = roadmap_stmt.where(RoadmapMilestoneRecord.track_id == track_id)
        opportunities_stmt = opportunities_stmt.where(OpportunityRecord.track_id == track_id)

    matches = db.scalars(matches_stmt.order_by(CareerMatchRecord.match_percentage.desc())).all()
    skills = db.scalars(skills_stmt.order_by(SkillMetricRecord.id)).all()
    roadmap = db.scalars(roadmap_stmt.order_by(RoadmapMilestoneRecord.id)).all()
    opportunities = db.scalars(opportunities_stmt.order_by(OpportunityRecord.id)).all()

    active_skills = [item for item in skills if item.track_id == active_track_id]
    active_roadmap = [item for item in roadmap if item.track_id == active_track_id]
    readiness = calculate_track_readiness(active_skills, active_roadmap)

    profile_schema = StudentProfileSchema(
        id=profile.id,
        name=profile.name,
        academic_standing=profile.academic_standing,
        major=profile.major,
        target_track_id=active_track_id,
        readiness_score=readiness.score,
        weekly_study_hours_goal=profile.weekly_study_hours_goal,
        completed_weekly_hours=profile.completed_weekly_hours,
    )

    timestamp = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    meta = DataSourceMetaSchema(
        source="api",
        label="FastAPI Backend",
        note="Serving database-backed starter records via FastAPI. AI matching and external feeds are not connected yet.",
        last_updated=timestamp,
    )

    return DashboardDataPayloadSchema(
        meta=meta,
        profile=profile_schema,
        tracks=[CareerTrackOptionSchema.model_validate(item) for item in tracks],
        career_matches=[CareerMatchSchema.model_validate(item) for item in matches],
        skills=[SkillMetricSchema.model_validate(item) for item in skills],
        roadmap=[RoadmapMilestoneSchema.model_validate(item) for item in roadmap],
        opportunities=[OpportunityItemSchema.model_validate(item) for item in opportunities],
    )


def update_milestone_completion(
    db: Session,
    milestone_id: str,
    completed: bool,
) -> MilestoneToggleResponse:
    """Persist milestone completion status and return updated readiness metrics."""
    milestone = db.get(RoadmapMilestoneRecord, milestone_id)
    if milestone is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Roadmap milestone '{milestone_id}' was not found.",
        )

    milestone.completed = completed
    db.add(milestone)
    db.commit()
    db.refresh(milestone)

    track_skills = db.scalars(
        select(SkillMetricRecord).where(SkillMetricRecord.track_id == milestone.track_id)
    ).all()
    track_roadmap = db.scalars(
        select(RoadmapMilestoneRecord).where(RoadmapMilestoneRecord.track_id == milestone.track_id)
    ).all()
    readiness = calculate_track_readiness(track_skills, track_roadmap)

    return MilestoneToggleResponse(
        milestone=RoadmapMilestoneSchema.model_validate(milestone),
        readiness=TrackReadinessSchema(
            score=readiness.score,
            skill_score=readiness.skill_score,
            roadmap_score=readiness.roadmap_score,
            completed_milestones=readiness.completed_milestones,
            total_milestones=readiness.total_milestones,
        ),
    )
