import { SAMPLE_DASHBOARD_DATA } from '../data/sampleDashboardData';
import type {
  CareerTrackOption,
  DashboardDataPayload,
  RoadmapMilestone,
} from '../types/career';
import { calculateTrackReadiness } from '../utils/readiness';
import { ApiClientError, apiRequest } from './apiClient';
import { getRuntimeConfig } from './config';
import { readLocalProfileDraft } from './profileService';

export interface MilestoneToggleResult {
  milestone: RoadmapMilestone;
  readiness: {
    score: number;
    skillScore: number;
    roadmapScore: number;
    completedMilestones: number;
    totalMilestones: number;
  };
}

export interface DashboardServiceAdapter {
  signal?: AbortSignal;
  /**
   * Optional future adapter hook: once backend endpoints are finalized by the backend team,
   * pass a loader calling apiRequest(..., { signal }) with the documented endpoint path.
   */
  loadLiveDashboard?: (signal?: AbortSignal) => Promise<DashboardDataPayload>;
}

export interface TracksServiceAdapter {
  signal?: AbortSignal;
  loadLiveTracks?: (signal?: AbortSignal) => Promise<CareerTrackOption[]>;
}

/**
 * Fetches student dashboard data while keeping sample data strictly separated
 * from live backend API integration. In Sample/Draft mode, synchronizes saved
 * local profile updates (fullName, major, academicStanding, targetTrackId,
 * weeklyStudyHoursGoal) into the dashboard profile view.
 */
export async function fetchStudentDashboardData(
  adapter?: DashboardServiceAdapter,
): Promise<DashboardDataPayload> {
  if (adapter?.signal?.aborted) {
    throw new ApiClientError('Dashboard request was aborted.', 'ABORTED');
  }

  if (adapter?.loadLiveDashboard) {
    const livePayload = await adapter.loadLiveDashboard(adapter.signal);
    return {
      ...livePayload,
      meta: {
        ...livePayload.meta,
        source: 'api',
      },
    };
  }

  const config = getRuntimeConfig();

  if (config.useSampleData || !config.apiBaseUrl) {
    const dashboard = structuredClone(SAMPLE_DASHBOARD_DATA);
    const savedDraft = readLocalProfileDraft();

    if (savedDraft) {
      const hasTrack = dashboard.tracks.some(
        (track) => track.id === savedDraft.profile.targetTrackId,
      );
      const nextTrackId = hasTrack
        ? savedDraft.profile.targetTrackId
        : dashboard.profile.targetTrackId;

      const trackSkills = dashboard.skills.filter((s) => s.trackId === nextTrackId);
      const trackRoadmap = dashboard.roadmap.filter((r) => r.trackId === nextTrackId);
      const readiness = calculateTrackReadiness(trackSkills, trackRoadmap);

      dashboard.profile = {
        ...dashboard.profile,
        name: savedDraft.profile.fullName,
        major: savedDraft.profile.major,
        academicStanding: savedDraft.profile.academicStanding,
        targetTrackId: nextTrackId,
        weeklyStudyHoursGoal: savedDraft.profile.weeklyStudyHoursGoal,
        readinessScore: readiness.score,
      };
    }

    return dashboard;
  }

  return apiRequest<DashboardDataPayload>('/api/v1/dashboard', {
    signal: adapter?.signal,
  });
}

/**
 * Persists a roadmap milestone completion toggle to PATCH /api/v1/dashboard/roadmap/{milestoneId}
 * when running in live API mode. Returns null in sample mode (handled locally in UI state).
 */
export async function toggleRoadmapMilestone(
  milestoneId: string,
  completed: boolean,
  signal?: AbortSignal,
): Promise<MilestoneToggleResult | null> {
  if (signal?.aborted) {
    throw new ApiClientError('Milestone update was aborted.', 'ABORTED');
  }

  const config = getRuntimeConfig();
  if (config.useSampleData || !config.apiBaseUrl) {
    return null;
  }

  return apiRequest<MilestoneToggleResult>(
    `/api/v1/dashboard/roadmap/${encodeURIComponent(milestoneId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ completed }),
      signal,
    },
  );
}

/**
 * Loads available career tracks dynamically (from sample fixtures in Sample mode
 * or from the existing GET /api/v1/tracks backend endpoint when live mode is active).
 */
export async function fetchCareerTracks(
  adapter?: TracksServiceAdapter,
): Promise<CareerTrackOption[]> {
  if (adapter?.signal?.aborted) {
    throw new ApiClientError('Tracks request was aborted.', 'ABORTED');
  }

  if (adapter?.loadLiveTracks) {
    return adapter.loadLiveTracks(adapter.signal);
  }

  const config = getRuntimeConfig();

  if (config.useSampleData || !config.apiBaseUrl) {
    return structuredClone(SAMPLE_DASHBOARD_DATA.tracks);
  }

  return apiRequest<CareerTrackOption[]>('/api/v1/tracks', {
    signal: adapter?.signal,
  });
}
