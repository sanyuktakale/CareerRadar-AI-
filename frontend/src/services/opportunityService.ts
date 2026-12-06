import { SAMPLE_OPPORTUNITIES_PAYLOAD } from '../data/sampleOpportunities';
import type { OpportunityFeedPayload } from '../types/opportunity';
import { ApiClientError } from './apiClient';
import { getRuntimeConfig } from './config';

export interface OpportunityServiceAdapter {
  signal?: AbortSignal;
  /**
   * Optional future adapter hook: once Rajvardhan implements GET /api/v1/opportunities
   * per docs/OPPORTUNITY_DASHBOARD_API_REQUIREMENTS.md, pass a loader calling
   * apiRequest<OpportunityFeedPayload>(..., { signal }).
   */
  loadLiveOpportunities?: (signal?: AbortSignal) => Promise<OpportunityFeedPayload>;
}

/**
 * Validates external application URLs safely so non-HTTP(S) links
 * (such as javascript: or malformed strings) are never rendered as Apply actions.
 */
export function isSafeApplicationUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Fetches rich opportunity listings while keeping isolated sample data strictly
 * separated from future backend discovery endpoints.
 */
export async function fetchOpportunitiesFeed(
  adapter?: OpportunityServiceAdapter,
): Promise<OpportunityFeedPayload> {
  if (adapter?.signal?.aborted) {
    throw new ApiClientError('Opportunities request was aborted.', 'ABORTED');
  }

  if (adapter?.loadLiveOpportunities) {
    const livePayload = await adapter.loadLiveOpportunities(adapter.signal);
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
    return structuredClone(SAMPLE_OPPORTUNITIES_PAYLOAD);
  }

  throw new ApiClientError(
    'Live API mode is enabled, but dedicated Opportunity Dashboard endpoints are not implemented yet. See docs/OPPORTUNITY_DASHBOARD_API_REQUIREMENTS.md.',
    'NOT_CONFIGURED',
  );
}
