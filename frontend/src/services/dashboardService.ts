import { SAMPLE_DASHBOARD_DATA } from '../data/sampleDashboardData';
import type { DashboardDataPayload } from '../types/career';
import { ApiClientError } from './apiClient';
import { getRuntimeConfig } from './config';

export interface DashboardServiceAdapter {
  signal?: AbortSignal;
  /**
   * Optional future adapter hook: once backend endpoints are finalized by the backend team,
   * pass a loader calling apiRequest(..., { signal }) with the documented endpoint path.
   */
  loadLiveDashboard?: (signal?: AbortSignal) => Promise<DashboardDataPayload>;
}

/**
 * Fetches student dashboard data while keeping sample data strictly separated
 * from live backend API integration.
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
    return structuredClone(SAMPLE_DASHBOARD_DATA);
  }

  throw new ApiClientError(
    'Live API mode is enabled, but no backend endpoint contract has been wired into dashboardService yet.',
    'NOT_CONFIGURED',
  );
}
