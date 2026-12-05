import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiClientError } from '../services/apiClient';
import {
  type DashboardServiceAdapter,
  fetchStudentDashboardData,
} from '../services/dashboardService';
import type { DashboardDataPayload } from '../types/career';

interface UseDashboardDataResult {
  data: DashboardDataPayload | null;
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

function isAbortLikeError(error: unknown): boolean {
  if (error instanceof ApiClientError && error.code === 'ABORTED') {
    return true;
  }
  return error instanceof DOMException && error.name === 'AbortError';
}

export function useDashboardData(
  adapter?: DashboardServiceAdapter,
): UseDashboardDataResult {
  const [data, setData] = useState<DashboardDataPayload | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const adapterRef = useRef<DashboardServiceAdapter | undefined>(adapter);
  adapterRef.current = adapter;

  const isMountedRef = useRef<boolean>(true);
  const activeControllerRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef<number>(0);

  const load = useCallback(async () => {
    activeControllerRef.current?.abort();
    const controller = new AbortController();
    activeControllerRef.current = controller;
    const requestId = ++requestIdRef.current;

    setIsLoading(true);
    setError(null);

    try {
      const payload = await fetchStudentDashboardData({
        ...adapterRef.current,
        signal: controller.signal,
      });

      if (
        !isMountedRef.current ||
        controller.signal.aborted ||
        requestId !== requestIdRef.current
      ) {
        return;
      }

      setData(payload);
    } catch (err) {
      if (
        !isMountedRef.current ||
        controller.signal.aborted ||
        requestId !== requestIdRef.current ||
        isAbortLikeError(err)
      ) {
        return;
      }

      const message =
        err instanceof Error ? err.message : 'Unable to load dashboard data.';
      setError(message);
    } finally {
      if (
        isMountedRef.current &&
        !controller.signal.aborted &&
        requestId === requestIdRef.current
      ) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    void load();

    return () => {
      isMountedRef.current = false;
      activeControllerRef.current?.abort();
    };
  }, [load]);

  return {
    data,
    isLoading,
    error,
    refresh: load,
  };
}
