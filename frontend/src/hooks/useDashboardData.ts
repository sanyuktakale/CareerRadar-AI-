import { useCallback, useEffect, useState } from 'react';
import { fetchStudentDashboardData } from '../services/dashboardService';
import type { DashboardDataPayload } from '../types/career';

interface UseDashboardDataResult {
  data: DashboardDataPayload | null;
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export function useDashboardData(): UseDashboardDataResult {
  const [data, setData] = useState<DashboardDataPayload | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const payload = await fetchStudentDashboardData();
      setData(payload);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to load dashboard data.';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return {
    data,
    isLoading,
    error,
    refresh: load,
  };
}
