import { SAMPLE_OPPORTUNITIES_PAYLOAD } from '../data/sampleOpportunities';
import type {
  OpportunityCompensationType,
  OpportunityFeedPayload,
  OpportunityFilterState,
  OpportunityJobType,
  OpportunityPagination,
  OpportunityQueryParams,
  OpportunitySortBy,
  OpportunitySortOrder,
  OpportunityVerificationStatus,
  OpportunityWorkMode,
} from '../types/opportunity';
import {
  INITIAL_OPPORTUNITY_FILTERS,
  matchesOpportunityFilters,
  normalizeSkillList,
  parseSkillsInput,
  sortOpportunitiesList,
} from '../utils/opportunityFilters';
import { ApiClientError, apiRequest } from './apiClient';
import { getRuntimeConfig } from './config';

export interface OpportunityServiceAdapter {
  signal?: AbortSignal;
  params?: OpportunityQueryParams;
  /**
   * Optional adapter hook: overrides the default GET /api/v1/opportunities
   * call for tests or custom API transports.
   */
  loadLiveOpportunities?: (
    signal?: AbortSignal,
    params?: OpportunityQueryParams,
  ) => Promise<OpportunityFeedPayload>;
}

const DEFAULT_PAGE_SIZE = 12;
const MAX_PAGE = 1000;
const MAX_PAGE_SIZE = 50;

const ALLOWED_WORK_MODES = new Set<OpportunityWorkMode>(['Remote', 'Hybrid', 'On-site']);
const ALLOWED_JOB_TYPES = new Set<OpportunityJobType>([
  'Internship',
  'Full-Time',
  'Co-op',
  'Apprenticeship',
]);
const ALLOWED_VERIFICATION = new Set<OpportunityVerificationStatus>([
  'Verified',
  'Official Source',
  'Pending Verification',
]);
const ALLOWED_COMPENSATION_TYPE = new Set<OpportunityCompensationType>([
  'paid',
  'unpaid',
]);
const ALLOWED_SORT_BY = new Set<OpportunitySortBy>([
  'relevance',
  'readinessFit',
  'deadline',
  'recent',
]);
const ALLOWED_SORT_ORDER = new Set<OpportunitySortOrder>(['asc', 'desc']);
const TRACK_SLUG_PATTERN = /^[a-z0-9-]+$/;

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

function cleanTextParam(value: string | undefined, maxLength: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, maxLength);
}

function cleanEnumParam<T extends string>(
  value: T | string | undefined,
  allowed: Set<T>,
): T | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim() as T;
  return allowed.has(trimmed) ? trimmed : undefined;
}

/**
 * Normalizes query parameters to the exact field names, allowed enums,
 * and bounds documented in docs/api-documentation.md.
 */
export function normalizeOpportunityQueryParams(
  params?: OpportunityQueryParams,
): OpportunityQueryParams {
  if (!params) return {};

  const normalized: OpportunityQueryParams = {};

  const q = cleanTextParam(params.q, 120);
  if (q) normalized.q = q;

  const trackId = cleanTextParam(params.trackId, 64);
  if (trackId && trackId !== 'all' && TRACK_SLUG_PATTERN.test(trackId)) {
    normalized.trackId = trackId;
  }

  const domain = cleanTextParam(params.domain, 80);
  if (domain && domain !== 'all') normalized.domain = domain;

  const role = cleanTextParam(params.role, 120);
  if (role) normalized.role = role;

  if (typeof params.skill === 'string') {
    const cleanedSkills = normalizeSkillList(params.skill.split(',')).join(',');
    const boundedSkill = cleanTextParam(cleanedSkills, 120)?.replace(/,+$/, '');
    if (boundedSkill) normalized.skill = boundedSkill;
  }

  const location = cleanTextParam(params.location, 120);
  if (location) normalized.location = location;

  const workMode = cleanEnumParam(params.workMode, ALLOWED_WORK_MODES);
  if (workMode) normalized.workMode = workMode;

  const opportunityType = cleanEnumParam(
    params.opportunityType,
    ALLOWED_JOB_TYPES,
  );
  if (opportunityType) normalized.opportunityType = opportunityType;

  const compensationType = cleanEnumParam(
    params.compensationType,
    ALLOWED_COMPENSATION_TYPE,
  );
  if (compensationType) normalized.compensationType = compensationType;

  const duration = cleanTextParam(params.duration, 80);
  if (duration && duration !== 'all') normalized.duration = duration;

  const company = cleanTextParam(params.company, 120);
  if (company) normalized.company = company;

  const verificationStatus = cleanEnumParam(
    params.verificationStatus,
    ALLOWED_VERIFICATION,
  );
  if (verificationStatus) normalized.verificationStatus = verificationStatus;

  if (typeof params.page === 'number' && Number.isFinite(params.page)) {
    normalized.page = Math.min(MAX_PAGE, Math.max(1, Math.floor(params.page)));
  }

  if (typeof params.pageSize === 'number' && Number.isFinite(params.pageSize)) {
    normalized.pageSize = Math.min(
      MAX_PAGE_SIZE,
      Math.max(1, Math.floor(params.pageSize)),
    );
  }

  const sortBy = cleanEnumParam(params.sortBy, ALLOWED_SORT_BY);
  if (sortBy) normalized.sortBy = sortBy;

  const sortOrder = cleanEnumParam(params.sortOrder, ALLOWED_SORT_ORDER);
  if (sortOrder) normalized.sortOrder = sortOrder;

  return normalized;
}

/**
 * Serializes documented filter, sorting, and pagination parameters into a query string.
 */
export function buildOpportunityQueryString(
  params?: OpportunityQueryParams,
): string {
  const normalized = normalizeOpportunityQueryParams(params);
  const searchParams = new URLSearchParams();

  if (normalized.q) searchParams.set('q', normalized.q);
  if (normalized.trackId) searchParams.set('trackId', normalized.trackId);
  if (normalized.domain) searchParams.set('domain', normalized.domain);
  if (normalized.role) searchParams.set('role', normalized.role);
  if (normalized.skill) searchParams.set('skill', normalized.skill);
  if (normalized.location) searchParams.set('location', normalized.location);
  if (normalized.workMode) searchParams.set('workMode', normalized.workMode);
  if (normalized.opportunityType) {
    searchParams.set('opportunityType', normalized.opportunityType);
  }
  if (normalized.compensationType) {
    searchParams.set('compensationType', normalized.compensationType);
  }
  if (normalized.duration) searchParams.set('duration', normalized.duration);
  if (normalized.company) searchParams.set('company', normalized.company);
  if (normalized.verificationStatus) {
    searchParams.set('verificationStatus', normalized.verificationStatus);
  }
  if (normalized.page !== undefined) {
    searchParams.set('page', String(normalized.page));
  }
  if (normalized.pageSize !== undefined) {
    searchParams.set('pageSize', String(normalized.pageSize));
  }
  if (normalized.sortBy) searchParams.set('sortBy', normalized.sortBy);
  if (normalized.sortOrder) searchParams.set('sortOrder', normalized.sortOrder);

  const serialized = searchParams.toString();
  return serialized ? `?${serialized}` : '';
}

function queryParamsToSampleFilters(
  params: OpportunityQueryParams,
): OpportunityFilterState {
  return {
    ...INITIAL_OPPORTUNITY_FILTERS,
    q: params.q ?? '',
    trackId: params.trackId ?? 'all',
    domain: params.domain ?? 'all',
    role: params.role ?? '',
    skills: parseSkillsInput(params.skill),
    location: params.location ?? '',
    workMode: params.workMode ?? 'all',
    opportunityType: params.opportunityType ?? 'all',
    compensation: params.compensationType ?? 'all',
    duration: params.duration ?? 'all',
    company: params.company ?? '',
    verificationStatus: params.verificationStatus ?? 'all',
    sortBy: params.sortBy ?? 'relevance',
    sortOrder: params.sortOrder ?? 'desc',
  };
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

function normalizeLivePayload(
  livePayload: OpportunityFeedPayload,
  normalizedParams?: OpportunityQueryParams,
): OpportunityFeedPayload {
  return {
    ...livePayload,
    meta: {
      ...livePayload.meta,
      source: livePayload.meta?.source === 'sample' ? 'sample' : 'api',
    },
    pagination:
      livePayload.pagination ??
      buildFallbackPagination(livePayload.opportunities.length, normalizedParams),
  };
}

/**
 * Fetches rich opportunity listings from the documented GET /api/v1/opportunities
 * endpoint in live mode, or from isolated sample fixtures in Sample Data Mode.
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

    return normalizeLivePayload(livePayload, normalizedParams);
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

    const sampleFilters = queryParamsToSampleFilters(normalizedParams);
    const filtered = cloned.opportunities.filter((item) =>
      matchesOpportunityFilters(item, sampleFilters),
    );
    const sorted = sortOpportunitiesList(
      filtered,
      sampleFilters.sortBy,
      sampleFilters.sortOrder,
      sampleFilters.q,
    );

    const totalItems = sorted.length;
    const pageSize =
      normalizedParams.pageSize ?? (totalItems > 0 ? totalItems : DEFAULT_PAGE_SIZE);
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    const page = Math.min(totalPages, Math.max(1, normalizedParams.page ?? 1));
    const startIndex = (page - 1) * pageSize;

    return {
      ...cloned,
      opportunities: sorted.slice(startIndex, startIndex + pageSize),
      pagination: {
        page,
        pageSize,
        totalItems,
        totalPages,
      },
    };
  }

  const queryString = buildOpportunityQueryString(normalizedParams);
  const livePayload = await apiRequest<OpportunityFeedPayload>(
    `/api/v1/opportunities${queryString}`,
    { signal: adapter?.signal },
  );

  return normalizeLivePayload(livePayload, normalizedParams);
}
