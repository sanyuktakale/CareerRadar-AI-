import { describe, expect, it, vi } from 'vitest';
import { SAMPLE_DASHBOARD_DATA } from '../data/sampleDashboardData';
import { apiRequest, ApiClientError } from '../services/apiClient';
import { fetchStudentDashboardData } from '../services/dashboardService';

describe('frontend service layer', () => {
  it('returns isolated sample dashboard data by default', async () => {
    const payload = await fetchStudentDashboardData();
    expect(payload.meta.source).toBe('sample');
    expect(payload.tracks.length).toBeGreaterThanOrEqual(3);
    expect(payload.careerMatches.length).toBeGreaterThan(0);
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
});
