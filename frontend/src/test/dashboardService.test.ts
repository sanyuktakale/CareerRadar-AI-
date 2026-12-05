import { describe, expect, it } from 'vitest';
import { apiRequest, ApiClientError } from '../services/apiClient';
import { fetchStudentDashboardData } from '../services/dashboardService';

describe('frontend service layer', () => {
  it('returns isolated sample dashboard data by default', async () => {
    const payload = await fetchStudentDashboardData();
    expect(payload.meta.source).toBe('sample');
    expect(payload.tracks.length).toBeGreaterThanOrEqual(3);
    expect(payload.careerMatches.length).toBeGreaterThan(0);
  });

  it('rejects live API requests cleanly when VITE_API_BASE_URL is not configured', async () => {
    await expect(apiRequest('/unconfigured')).rejects.toBeInstanceOf(ApiClientError);
    await expect(apiRequest('/unconfigured')).rejects.toMatchObject({
      code: 'NOT_CONFIGURED',
    });
  });
});
