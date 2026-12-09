import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SAMPLE_DASHBOARD_DATA } from '../data/sampleDashboardData';
import { SAMPLE_STUDENT_PROFILE_PAYLOAD } from '../data/sampleStudentProfile';
import { apiRequest, ApiClientError } from '../services/apiClient';
import * as configModule from '../services/config';
import {
  fetchCareerTracks,
  fetchStudentDashboardData,
  toggleRoadmapMilestone,
} from '../services/dashboardService';
import { saveStudentProfile } from '../services/profileService';

describe('frontend service layer', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it('returns isolated sample dashboard data by default and syncs saved local profile', async () => {
    const payload = await fetchStudentDashboardData();
    expect(payload.meta.source).toBe('sample');
    expect(payload.tracks.length).toBeGreaterThanOrEqual(3);
    expect(payload.careerMatches.length).toBeGreaterThan(0);

    await saveStudentProfile({
      ...SAMPLE_STUDENT_PROFILE_PAYLOAD.profile,
      fullName: 'Sanyukta Kale',
      major: 'Data Engineering',
      academicStanding: 'Senior (4th Year)',
      targetTrackId: 'product-data',
      weeklyStudyHoursGoal: 14,
    });

    const synced = await fetchStudentDashboardData();
    expect(synced.profile.name).toBe('Sanyukta Kale');
    expect(synced.profile.major).toBe('Data Engineering');
    expect(synced.profile.academicStanding).toBe('Senior (4th Year)');
    expect(synced.profile.targetTrackId).toBe('product-data');
    expect(synced.profile.weeklyStudyHoursGoal).toBe(14);
    expect(synced.profile.readinessScore).toBe(77);
  });

  it('loads tracks dynamically in sample mode and via live adapter/API in live mode', async () => {
    const sampleTracks = await fetchCareerTracks();
    expect(sampleTracks).toHaveLength(3);

    const controller = new AbortController();
    const loadLiveTracks = vi.fn().mockResolvedValue([
      { id: 'custom-track', label: 'Custom Track' },
    ]);
    const customTracks = await fetchCareerTracks({
      signal: controller.signal,
      loadLiveTracks,
    });
    expect(loadLiveTracks).toHaveBeenCalledWith(controller.signal);
    expect(customTracks[0].id).toBe('custom-track');

    vi.spyOn(configModule, 'getRuntimeConfig').mockReturnValue({
      apiBaseUrl: 'http://127.0.0.1:8000',
      useSampleData: false,
    });
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify([{ id: 'frontend-eng', label: 'Frontend Engineering' }]), {
        status: 200,
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const liveTracks = await fetchCareerTracks();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toBe('http://127.0.0.1:8000/api/v1/tracks');
    expect(liveTracks[0].id).toBe('frontend-eng');
  });

  it('forwards AbortSignal to custom live adapter and rejects pre-aborted signals', async () => {
    const controller = new AbortController();
    const loadLiveDashboard = vi.fn().mockResolvedValue(structuredClone(SAMPLE_DASHBOARD_DATA));

    const payload = await fetchStudentDashboardData({
      signal: controller.signal,
      loadLiveDashboard,
    });

    expect(loadLiveDashboard).toHaveBeenCalledWith(controller.signal);
    expect(payload.meta.source).toBe('api');

    controller.abort();
    await expect(
      fetchStudentDashboardData({ signal: controller.signal, loadLiveDashboard }),
    ).rejects.toMatchObject({ code: 'ABORTED' });
  });

  it('rejects live API requests cleanly when VITE_API_BASE_URL is not configured', async () => {
    await expect(apiRequest('/unconfigured')).rejects.toBeInstanceOf(ApiClientError);
    await expect(apiRequest('/unconfigured')).rejects.toMatchObject({
      code: 'NOT_CONFIGURED',
    });
  });

  it('fetches live dashboard and toggles milestones via FastAPI when live mode is active', async () => {
    vi.spyOn(configModule, 'getRuntimeConfig').mockReturnValue({
      apiBaseUrl: 'http://127.0.0.1:8000',
      useSampleData: false,
    });

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify(SAMPLE_DASHBOARD_DATA), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            milestone: { ...SAMPLE_DASHBOARD_DATA.roadmap[0], completed: true },
            readiness: {
              score: 75,
              skillScore: 87,
              roadmapScore: 50,
              completedMilestones: 2,
              totalMilestones: 4,
            },
          }),
          { status: 200 },
        ),
      );
    vi.stubGlobal('fetch', fetchMock);

    const liveDashboard = await fetchStudentDashboardData();
    expect(String(fetchMock.mock.calls[0][0])).toBe('http://127.0.0.1:8000/api/v1/dashboard');
    expect(liveDashboard.tracks.length).toBeGreaterThan(0);

    const toggleResult = await toggleRoadmapMilestone('fe-m2', true);
    expect(String(fetchMock.mock.calls[1][0])).toBe(
      'http://127.0.0.1:8000/api/v1/dashboard/roadmap/fe-m2',
    );
    expect(fetchMock.mock.calls[1][1]?.method).toBe('PATCH');
    expect(toggleResult?.readiness.score).toBe(75);
  });
});
