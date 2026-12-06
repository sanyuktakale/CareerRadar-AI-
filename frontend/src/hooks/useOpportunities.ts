import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiClientError } from '../services/apiClient';
import {
  buildOpportunityQueryString,
  fetchOpportunitiesFeed,
  type OpportunityServiceAdapter,
} from '../services/opportunityService';
import type { OpportunityFeedPayload } from '../types/opportunity';

interface UseOpportunitiesResult {
  payload: OpportunityFeedPayload | null;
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

export function useOpportunities(
  adapter?: OpportunityServiceAdapter,
): UseOpportunitiesResult {
  const [payload, setPayload] = useState<OpportunityFeedPayload | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const adapterRef = useRef<OpportunityServiceAdapter | undefined>(adapter);
  adapterRef.current = adapter;

  const queryKey = buildOpportunityQueryString(adapter?.params);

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
      const nextPayload = await fetchOpportunitiesFeed({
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

      setPayload(nextPayload);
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
        err instanceof Error ? err.message : 'Unable to load opportunities.';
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
  }, [load, queryKey]);

  return {
    payload,
    isLoading,
    error,
    refresh: load,
  };
}
