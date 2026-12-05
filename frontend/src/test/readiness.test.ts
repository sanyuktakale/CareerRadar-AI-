import { describe, expect, it } from 'vitest';
import type { RoadmapMilestone, SkillMetric } from '../types/career';
import { calculateTrackReadiness } from '../utils/readiness';

const makeSkill = (currentLevel: number, targetLevel: number): SkillMetric => ({
  id: 's1',
  trackId: 't1',
  name: 'Skill',
  category: 'Core Technical',
  currentLevel,
  targetLevel,
  status: 'On Track',
});

const makeMilestone = (completed: boolean): RoadmapMilestone => ({
  id: 'm1',
  trackId: 't1',
  title: 'Milestone',
  phase: 'Phase 1: Foundations',
  estimatedHours: 2,
  priority: 'High',
  completed,
  outcome: 'Done',
});

describe('calculateTrackReadiness', () => {
  it('computes weighted score from skill attainment (70%) and roadmap completion (30%)', () => {
    const result = calculateTrackReadiness(
      [makeSkill(80, 80), makeSkill(60, 80)], // 100% and 75% -> avg 88%
      [makeMilestone(true), makeMilestone(false)], // 50%
    );

    expect(result.skillScore).toBe(88);
    expect(result.roadmapScore).toBe(50);
    expect(result.score).toBe(Math.round(88 * 0.7 + 50 * 0.3));
    expect(result.completedMilestones).toBe(1);
    expect(result.totalMilestones).toBe(2);
  });

  it('caps skill attainment at 100% and handles empty inputs safely', () => {
    const capped = calculateTrackReadiness(
      [makeSkill(120, 80)],
      [makeMilestone(true)],
    );
    expect(capped.skillScore).toBe(100);
    expect(capped.score).toBe(100);

    const empty = calculateTrackReadiness([], []);
    expect(empty.score).toBe(0);
    expect(empty.skillScore).toBe(0);
    expect(empty.roadmapScore).toBe(0);
  });
});
