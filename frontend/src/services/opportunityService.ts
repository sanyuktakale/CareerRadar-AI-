import { SAMPLE_OPPORTUNITIES_PAYLOAD } from '../data/sampleOpportunities';
import type {
  OpportunityDetailItem,
  OpportunityFeedPayload,
  OpportunityPagination,
  OpportunityQueryParams,
} from '../types/opportunity';
import { ApiClientError } from './apiClient';
import { getRuntimeConfig } from './config';

export interface OpportunityServiceAdapter {
  signal?: AbortSignal;
  params?: OpportunityQueryParams;
  /**
   * Optional future adapter hook: once Rajvardhan implements GET /api/v1/opportunities
   * per docs/OPPORTUNITY_DASHBOARD_API_REQUIREMENTS.md, pass a loader calling
   * apiRequest<OpportunityFeedPayload>(`/api/v1/opportunities${buildOpportunityQueryString(params)}`, { signal }).
   */
  loadLiveOpportunities?: (
    signal?: AbortSignal,
    params?: OpportunityQueryParams,
  ) => Promise<OpportunityFeedPayload>;
}

const DEFAULT_PAGE_SIZE = 12;
const MAX_PAGE_SIZE = 50;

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
 * Normalizes query parameters to the exact field names and bounds
 * documented in docs/OPPORTUNITY_DASHBOARD_API_REQUIREMENTS.md.
 */
export function normalizeOpportunityQueryParams(
  params?: OpportunityQueryParams,
): OpportunityQueryParams {
  if (!params) return {};

  const normalized: OpportunityQueryParams = {};

  const q = params.q?.trim();
  if (q) {
    normalized.q = q;
  }

  const trackId = params.trackId?.trim();
  if (trackId && trackId !== 'all') {
    normalized.trackId = trackId;
  }

  if (params.workMode) {
    normalized.workMode = params.workMode;
  }

  if (params.opportunityType) {
    normalized.opportunityType = params.opportunityType;
  }

  if (params.verificationStatus) {
    normalized.verificationStatus = params.verificationStatus;
  }

  if (typeof params.page === 'number' && Number.isFinite(params.page)) {
    normalized.page = Math.max(1, Math.floor(params.page));
  }

  if (typeof params.pageSize === 'number' && Number.isFinite(params.pageSize)) {
    normalized.pageSize = Math.min(
      MAX_PAGE_SIZE,
      Math.max(1, Math.floor(params.pageSize)),
    );
  }

  return normalized;
}

/**
 * Serializes documented filter and pagination parameters into a query string.
 */
export function buildOpportunityQueryString(
  params?: OpportunityQueryParams,
): string {
  const normalized = normalizeOpportunityQueryParams(params);
  const searchParams = new URLSearchParams();

  if (normalized.q) searchParams.set('q', normalized.q);
  if (normalized.trackId) searchParams.set('trackId', normalized.trackId);
  if (normalized.workMode) searchParams.set('workMode', normalized.workMode);
  if (normalized.opportunityType) {
    searchParams.set('opportunityType', normalized.opportunityType);
  }
  if (normalized.verificationStatus) {
    searchParams.set('verificationStatus', normalized.verificationStatus);
  }
  if (normalized.page !== undefined) {
    searchParams.set('page', String(normalized.page));
  }
  if (normalized.pageSize !== undefined) {
    searchParams.set('pageSize', String(normalized.pageSize));
  }

  const serialized = searchParams.toString();
  return serialized ? `?${serialized}` : '';
}

function filterSampleOpportunities(
  items: OpportunityDetailItem[],
  params: OpportunityQueryParams,
): OpportunityDetailItem[] {
  const q = params.q?.toLowerCase();

  return items.filter((item) => {
    if (params.trackId && item.trackId !== params.trackId) {
      return false;
    }
    if (params.workMode && item.workMode !== params.workMode) {
      return false;
    }
    if (params.opportunityType && item.opportunityType !== params.opportunityType) {
      return false;
    }
    if (
      params.verificationStatus &&
      item.verificationStatus !== params.verificationStatus
    ) {
      return false;
    }
    if (!q) {
      return true;
    }

    const haystack = [
      item.title,
      item.companyName,
      item.location,
      item.eligibility,
      ...item.requiredSkills,
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(q);
  });
}

function buildFallbackPagination(
  itemCount: number,
  params?: OpportunityQueryParams,
): OpportunityPagination {
  const pageSize =
    params?.pageSize ?? (itemCount > 0 ? itemCount : DEFAULT_PAGE_SIZE);
  const safePageSize = Math.max(1, pageSize);
  const totalPages = Math.max(1, Math.ceil(itemCount / safePageSize));
  const page = Math.min(totalPages, Math.max(1, params?.page ?? 1));

  return {
    page,
    pageSize: safePageSize,
    totalItems: itemCount,
    totalPages,
  };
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

  const hasParams = adapter?.params !== undefined;
  const normalizedParams = hasParams
    ? normalizeOpportunityQueryParams(adapter.params)
    : undefined;

  if (adapter?.loadLiveOpportunities) {
    const livePayload = normalizedParams
      ? await adapter.loadLiveOpportunities(adapter.signal, normalizedParams)
      : await adapter.loadLiveOpportunities(adapter.signal);

    return {
      ...livePayload,
      meta: {
        ...livePayload.meta,
        source: 'api',
      },
      pagination:
        livePayload.pagination ??
        buildFallbackPagination(livePayload.opportunities.length, normalizedParams),
    };
  }

  const config = getRuntimeConfig();

  if (config.useSampleData || !config.apiBaseUrl) {
    const cloned = structuredClone(SAMPLE_OPPORTUNITIES_PAYLOAD);

    if (!normalizedParams || Object.keys(normalizedParams).length === 0) {
      return {
        ...cloned,
        pagination: buildFallbackPagination(cloned.opportunities.length),
      };
    }

    const filtered = filterSampleOpportunities(
      cloned.opportunities,
      normalizedParams,
    );
    const totalItems = filtered.length;
    const pageSize =
      normalizedParams.pageSize ?? (totalItems > 0 ? totalItems : DEFAULT_PAGE_SIZE);
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    const page = Math.min(totalPages, Math.max(1, normalizedParams.page ?? 1));
    const startIndex = (page - 1) * pageSize;

    return {
      ...cloned,
      opportunities: filtered.slice(startIndex, startIndex + pageSize),
      pagination: {
        page,
        pageSize,
        totalItems,
        totalPages,
      },
    };
  }

  throw new ApiClientError(
    'Live API mode is enabled, but dedicated Opportunity Dashboard endpoints are not implemented yet. See docs/OPPORTUNITY_DASHBOARD_API_REQUIREMENTS.md.',
    'NOT_CONFIGURED',
  );
}
