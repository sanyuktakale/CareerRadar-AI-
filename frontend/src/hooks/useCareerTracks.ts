import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiClientError } from '../services/apiClient';
import {
  fetchCareerTracks,
  type TracksServiceAdapter,
} from '../services/dashboardService';
import type { CareerTrackOption } from '../types/career';

interface UseCareerTracksResult {
  tracks: CareerTrackOption[];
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

export function useCareerTracks(
  adapter?: TracksServiceAdapter,
): UseCareerTracksResult {
  const [tracks, setTracks] = useState<CareerTrackOption[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const adapterRef = useRef<TracksServiceAdapter | undefined>(adapter);
  adapterRef.current = adapter;

  const isMountedRef = useRef<boolean>(true);
  const controllerRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef<number>(0);

  const load = useCallback(async () => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    const requestId = ++requestIdRef.current;

    setIsLoading(true);
    setError(null);

    try {
      const nextTracks = await fetchCareerTracks({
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

      setTracks(nextTracks);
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
        err instanceof Error ? err.message : 'Unable to load career tracks.';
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
      controllerRef.current?.abort();
    };
  }, [load]);

  return {
    tracks,
    isLoading,
    error,
    refresh: load,
  };
}
