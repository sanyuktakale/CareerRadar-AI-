import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SAMPLE_DASHBOARD_DATA } from '../data/sampleDashboardData';
import { useDashboardData } from '../hooks/useDashboardData';
import type { DashboardDataPayload } from '../types/career';

function clonePayload(name: string): DashboardDataPayload {
  const copy = structuredClone(SAMPLE_DASHBOARD_DATA);
  copy.profile.name = name;
  return copy;
}

describe('useDashboardData', () => {
  it('supports custom data adapters and sets api source metadata', async () => {
    const loadLiveDashboard = vi.fn().mockResolvedValue(clonePayload('Live Student'));

    const { result } = renderHook(() => useDashboardData({ loadLiveDashboard }));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(loadLiveDashboard).toHaveBeenCalledTimes(1);
    expect(loadLiveDashboard.mock.calls[0][0]).toBeInstanceOf(AbortSignal);
    expect(result.current.data?.profile.name).toBe('Live Student');
    expect(result.current.data?.meta.source).toBe('api');
  });

  it('aborts in-flight requests on unmount and ignores stale responses', async () => {
    let capturedSignal: AbortSignal | undefined;
    let resolvePending: ((value: DashboardDataPayload) => void) | undefined;

    const loadLiveDashboard = vi.fn((signal?: AbortSignal) => {
      capturedSignal = signal;
      return new Promise<DashboardDataPayload>((resolve) => {
        resolvePending = resolve;
      });
    });

    const { unmount } = renderHook(() => useDashboardData({ loadLiveDashboard }));
    expect(capturedSignal?.aborted).toBe(false);

    unmount();
    expect(capturedSignal?.aborted).toBe(true);

    // Resolving after unmount should not throw or trigger state updates
    resolvePending?.(clonePayload('Late Student'));
    await Promise.resolve();
  });

  it('cancels previous request when refresh is triggered and keeps latest payload only', async () => {
    const signals: AbortSignal[] = [];
    const resolvers: Array<(value: DashboardDataPayload) => void> = [];

    const loadLiveDashboard = vi.fn((signal?: AbortSignal) => {
      if (signal) signals.push(signal);
      return new Promise<DashboardDataPayload>((resolve) => {
        resolvers.push(resolve);
      });
    });

    const { result } = renderHook(() => useDashboardData({ loadLiveDashboard }));
    expect(signals).toHaveLength(1);
    expect(signals[0].aborted).toBe(false);

    await act(async () => {
      void result.current.refresh();
    });

    expect(signals).toHaveLength(2);
    expect(signals[0].aborted).toBe(true);
    expect(signals[1].aborted).toBe(false);

    // Resolve older request first, then newer request
    await act(async () => {
      resolvers[0]?.(clonePayload('Stale Student'));
    });
    expect(result.current.data).toBeNull();

    await act(async () => {
      resolvers[1]?.(clonePayload('Fresh Student'));
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });
    expect(result.current.data?.profile.name).toBe('Fresh Student');
  });
});
