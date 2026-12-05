import type { RoadmapMilestone, SkillMetric } from '../types/career';

export interface TrackReadinessBreakdown {
  score: number;
  skillScore: number;
  roadmapScore: number;
  completedMilestones: number;
  totalMilestones: number;
}

const SKILL_WEIGHT = 0.7;
const ROADMAP_WEIGHT = 0.3;

/**
 * Computes a track-specific readiness score directly from the track's
 * skill benchmark attainment (70% weight) and roadmap completion (30% weight).
 */
export function calculateTrackReadiness(
  skills: SkillMetric[],
  roadmap: RoadmapMilestone[],
): TrackReadinessBreakdown {
  const skillScore =
    skills.length > 0
      ? Math.round(
          (skills.reduce((sum, skill) => {
            const target = skill.targetLevel > 0 ? skill.targetLevel : 100;
            return sum + Math.min(1, Math.max(0, skill.currentLevel) / target);
          }, 0) /
            skills.length) *
            100,
        )
      : 0;

  const totalMilestones = roadmap.length;
  const completedMilestones = roadmap.filter((item) => item.completed).length;
  const roadmapScore =
    totalMilestones > 0 ? Math.round((completedMilestones / totalMilestones) * 100) : 0;

  const score =
    skills.length === 0 && totalMilestones === 0
      ? 0
      : Math.round(skillScore * SKILL_WEIGHT + roadmapScore * ROADMAP_WEIGHT);

  return {
    score,
    skillScore,
    roadmapScore,
    completedMilestones,
    totalMilestones,
  };
}
