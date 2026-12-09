from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from .common import CamelModel


class DataSourceMetaSchema(CamelModel):
    source: Literal["sample", "api"]
    label: str
    note: str
    last_updated: str


class StudentProfileSchema(CamelModel):
    id: str
    name: str
    academic_standing: str
    major: str
    target_track_id: str
    readiness_score: int = Field(ge=0, le=100)
    weekly_study_hours_goal: int = Field(ge=1)
    completed_weekly_hours: int = Field(ge=0)


class CareerTrackOptionSchema(CamelModel):
    id: str
    label: str


class CareerTrackDetailSchema(CamelModel):
    id: str
    label: str
    description: str


class CareerMatchSchema(CamelModel):
    id: str
    track_id: str
    role_title: str
    company_type: str
    match_percentage: int = Field(ge=0, le=100)
    demand_level: Literal["High Demand", "Growing", "Steady"]
    matched_skills: list[str]
    missing_skills: list[str]
    summary: str


class SkillMetricSchema(CamelModel):
    id: str
    track_id: str
    name: str
    category: Literal["Core Technical", "Tools & Workflow", "Product & Soft Skills"]
    current_level: int = Field(ge=0, le=100)
    target_level: int = Field(ge=1, le=100)
    status: Literal["Strong", "On Track", "Focus Needed"]


class RoadmapMilestoneSchema(CamelModel):
    id: str
    track_id: str
    title: str
    phase: Literal[
        "Phase 1: Foundations",
        "Phase 2: Portfolio",
        "Phase 3: Interview Prep",
    ]
    estimated_hours: int = Field(ge=1)
    priority: Literal["High", "Medium"]
    completed: bool
    outcome: str


class OpportunityItemSchema(CamelModel):
    id: str
    track_id: str
    role: str
    organization: str
    location: str
    readiness_fit: int = Field(ge=0, le=100)
    status: Literal["Ready to Apply", "Skill Gap Remaining", "Saved"]
    deadline_label: str


class TrackReadinessSchema(CamelModel):
    score: int = Field(ge=0, le=100)
    skill_score: int = Field(ge=0, le=100)
    roadmap_score: int = Field(ge=0, le=100)
    completed_milestones: int = Field(ge=0)
    total_milestones: int = Field(ge=0)


class DashboardDataPayloadSchema(CamelModel):
    meta: DataSourceMetaSchema
    profile: StudentProfileSchema
    tracks: list[CareerTrackOptionSchema]
    career_matches: list[CareerMatchSchema]
    skills: list[SkillMetricSchema]
    roadmap: list[RoadmapMilestoneSchema]
    opportunities: list[OpportunityItemSchema]


class MilestoneToggleRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    completed: bool


class MilestoneToggleResponse(CamelModel):
    milestone: RoadmapMilestoneSchema
    readiness: TrackReadinessSchema
