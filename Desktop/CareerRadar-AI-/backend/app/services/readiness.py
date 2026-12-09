from dataclasses import dataclass
from typing import Sequence

from ..db.models import RoadmapMilestoneRecord, SkillMetricRecord

SKILL_WEIGHT = 0.7
ROADMAP_WEIGHT = 0.3


@dataclass(frozen=True)
class TrackReadinessBreakdown:
    score: int
    skill_score: int
    roadmap_score: int
    completed_milestones: int
    total_milestones: int


def calculate_track_readiness(
    skills: Sequence[SkillMetricRecord],
    roadmap: Sequence[RoadmapMilestoneRecord],
) -> TrackReadinessBreakdown:
    """Compute weighted track readiness (70% skill attainment, 30% roadmap completion)."""
    if skills:
        total_attainment = sum(
            min(1.0, max(0, skill.current_level) / (skill.target_level if skill.target_level > 0 else 100))
            for skill in skills
        )
        skill_score = round((total_attainment / len(skills)) * 100)
    else:
        skill_score = 0

    total_milestones = len(roadmap)
    completed_milestones = sum(1 for item in roadmap if item.completed)
    roadmap_score = (
        round((completed_milestones / total_milestones) * 100)
        if total_milestones > 0
        else 0
    )

    if not skills and total_milestones == 0:
        score = 0
    else:
        score = round(skill_score * SKILL_WEIGHT + roadmap_score * ROADMAP_WEIGHT)

    return TrackReadinessBreakdown(
        score=score,
        skill_score=skill_score,
        roadmap_score=roadmap_score,
        completed_milestones=completed_milestones,
        total_milestones=total_milestones,
    )
