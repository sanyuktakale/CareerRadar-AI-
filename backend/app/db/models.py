from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from .base import Base


class StudentProfileRecord(Base):
    __tablename__ = "student_profiles"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    academic_standing: Mapped[str] = mapped_column(String(120), nullable=False)
    major: Mapped[str] = mapped_column(String(120), nullable=False)
    target_track_id: Mapped[str] = mapped_column(String(64), nullable=False)
    readiness_score: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    weekly_study_hours_goal: Mapped[int] = mapped_column(Integer, nullable=False, default=10)
    completed_weekly_hours: Mapped[int] = mapped_column(Integer, nullable=False, default=0)


class StudentProfileDetailsRecord(Base):
    __tablename__ = "student_profile_details"

    profile_id: Mapped[str] = mapped_column(
        String(64),
        ForeignKey("student_profiles.id", ondelete="CASCADE"),
        primary_key=True,
    )
    email: Mapped[str] = mapped_column(String(254), nullable=False)
    location: Mapped[str] = mapped_column(String(120), nullable=False)
    headline: Mapped[str] = mapped_column(String(240), nullable=False, default="")
    github_url: Mapped[str] = mapped_column(String(500), nullable=False, default="")
    linkedin_url: Mapped[str] = mapped_column(String(500), nullable=False, default="")
    portfolio_url: Mapped[str] = mapped_column(String(500), nullable=False, default="")
    institution: Mapped[str] = mapped_column(String(140), nullable=False)
    degree: Mapped[str] = mapped_column(String(64), nullable=False)
    graduation_year: Mapped[int] = mapped_column(Integer, nullable=False)
    gpa: Mapped[str] = mapped_column(String(16), nullable=False, default="")
    technical_skills: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    preferred_domains: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    preferred_roles: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    opportunity_type: Mapped[str] = mapped_column(String(64), nullable=False)
    work_mode: Mapped[str] = mapped_column(String(32), nullable=False)
    preferred_locations: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    availability_window: Mapped[str] = mapped_column(String(120), nullable=False)


class CareerTrackRecord(Base):
    __tablename__ = "career_tracks"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    label: Mapped[str] = mapped_column(String(120), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False, default="")


class CareerMatchRecord(Base):
    __tablename__ = "career_matches"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    track_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("career_tracks.id", ondelete="CASCADE"), nullable=False, index=True
    )
    role_title: Mapped[str] = mapped_column(String(160), nullable=False)
    company_type: Mapped[str] = mapped_column(String(160), nullable=False)
    match_percentage: Mapped[int] = mapped_column(Integer, nullable=False)
    demand_level: Mapped[str] = mapped_column(String(32), nullable=False)
    matched_skills: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    missing_skills: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    summary: Mapped[str] = mapped_column(Text, nullable=False)


class SkillMetricRecord(Base):
    __tablename__ = "skill_metrics"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    track_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("career_tracks.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    category: Mapped[str] = mapped_column(String(64), nullable=False)
    current_level: Mapped[int] = mapped_column(Integer, nullable=False)
    target_level: Mapped[int] = mapped_column(Integer, nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False)


class RoadmapMilestoneRecord(Base):
    __tablename__ = "roadmap_milestones"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    track_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("career_tracks.id", ondelete="CASCADE"), nullable=False, index=True
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    phase: Mapped[str] = mapped_column(String(64), nullable=False)
    estimated_hours: Mapped[int] = mapped_column(Integer, nullable=False)
    priority: Mapped[str] = mapped_column(String(32), nullable=False)
    completed: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    outcome: Mapped[str] = mapped_column(Text, nullable=False)


class OpportunityRecord(Base):
    __tablename__ = "opportunities"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    track_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("career_tracks.id", ondelete="CASCADE"), nullable=False, index=True
    )
    role: Mapped[str] = mapped_column(String(160), nullable=False)
    organization: Mapped[str] = mapped_column(String(160), nullable=False)
    location: Mapped[str] = mapped_column(String(120), nullable=False)
    readiness_fit: Mapped[int] = mapped_column(Integer, nullable=False)
    status: Mapped[str] = mapped_column(String(64), nullable=False)
    deadline_label: Mapped[str] = mapped_column(String(80), nullable=False)


class OpportunityDetailsRecord(Base):
    __tablename__ = "opportunity_details"

    opportunity_id: Mapped[str] = mapped_column(
        String(64),
        ForeignKey("opportunities.id", ondelete="CASCADE"),
        primary_key=True,
    )
    domain: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    work_mode: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    opportunity_type: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    is_paid: Mapped[bool | None] = mapped_column(Boolean, nullable=True, index=True)
    compensation: Mapped[str | None] = mapped_column(String(120), nullable=True)
    duration: Mapped[str] = mapped_column(String(80), nullable=False)
    eligibility: Mapped[str] = mapped_column(String(240), nullable=False)
    application_deadline: Mapped[str | None] = mapped_column(String(32), nullable=True)
    source_name: Mapped[str] = mapped_column(String(120), nullable=False)
    source_type: Mapped[str] = mapped_column(String(32), nullable=False, default="sample")
    verification_status: Mapped[str] = mapped_column(
        String(32), nullable=False, default="Pending Verification", index=True
    )
    application_url: Mapped[str] = mapped_column(String(500), nullable=False)
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    responsibilities: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    required_skills: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    dedupe_key: Mapped[str] = mapped_column(String(320), nullable=False, unique=True, index=True)
    last_checked_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
