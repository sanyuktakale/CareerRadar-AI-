import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SAMPLE_OPPORTUNITIES_PAYLOAD } from '../data/sampleOpportunities';
import { useOpportunities } from '../hooks/useOpportunities';
import type { OpportunityFeedPayload } from '../types/opportunity';

describe('useOpportunities', () => {
  it('loads opportunities cleanly and updates loading state', async () => {
    const { result } = renderHook(() => useOpportunities());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toBeNull();
    expect(result.current.payload?.opportunities.length).toBe(
      SAMPLE_OPPORTUNITIES_PAYLOAD.opportunities.length,
    );
  });

  it('aborts an in-flight request when refreshed and ignores stale resolution', async () => {
    let resolveFirst!: (value: OpportunityFeedPayload) => void;
    let firstSignal: AbortSignal | undefined;

    const loadLiveOpportunities = vi
      .fn<(signal?: AbortSignal) => Promise<OpportunityFeedPayload>>()
      .mockImplementationOnce(
        (signal) =>
          new Promise((resolve) => {
            firstSignal = signal;
            resolveFirst = resolve;
          }),
      )
      .mockResolvedValueOnce({
        meta: {
          source: 'api',
          label: 'Latest Feed',
          note: 'Updated response.',
          lastUpdated: '2026-12-06',
        },
        opportunities: [SAMPLE_OPPORTUNITIES_PAYLOAD.opportunities[0]],
      });

    const { result } = renderHook(() =>
      useOpportunities({ loadLiveOpportunities }),
    );

    expect(result.current.isLoading).toBe(true);

    await act(async () => {
      await result.current.refresh();
    });

    expect(firstSignal?.aborted).toBe(true);
    expect(result.current.payload?.opportunities).toHaveLength(1);
    expect(result.current.isLoading).toBe(false);

    // Resolve stale promise after abort; state must remain the latest result
    await act(async () => {
      resolveFirst({
        meta: {
          source: 'api',
          label: 'Stale Feed',
          note: 'Stale response.',
          lastUpdated: '2026-12-06',
        },
        opportunities: SAMPLE_OPPORTUNITIES_PAYLOAD.opportunities,
      });
    });

    expect(result.current.payload?.opportunities).toHaveLength(1);
    expect(result.current.payload?.meta.label).toBe('Latest Feed');
  });

  it('exposes error state when loading fails', async () => {
    const loadLiveOpportunities = vi
      .fn()
      .mockRejectedValue(new Error('Network unavailable'));

    const { result } = renderHook(() =>
      useOpportunities({ loadLiveOpportunities }),
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toBe('Network unavailable');
    expect(result.current.payload).toBeNull();
  });
});
