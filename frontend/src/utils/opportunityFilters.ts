import type { CareerTrackOption } from '../types/career';
import type {
  OpportunityCompensationFilter,
  OpportunityDetailItem,
  OpportunityFilterState,
  OpportunityJobType,
  OpportunityQueryParams,
  OpportunitySortBy,
  OpportunitySortOrder,
  OpportunityVerificationStatus,
  OpportunityWorkMode,
} from '../types/opportunity';

export const DOMAIN_FILTER_OPTIONS = [
  'AI/ML',
  'GenAI',
  'Data Science',
  'Software Development',
  'Frontend & UI Engineering',
  'Full-Stack & AI Applications',
  'Developer Tools & SaaS',
  'EdTech & Learning Platforms',
] as const;

export const DURATION_FILTER_OPTIONS = [
  '8 weeks',
  '10 weeks',
  '12 weeks',
  '16 weeks',
  '6 months',
  'Full-Time',
] as const;

export const QUICK_SKILL_SUGGESTIONS = [
  'React',
  'TypeScript',
  'Python',
  'FastAPI',
  'SQL',
  'Vitest',
] as const;

export const INITIAL_OPPORTUNITY_FILTERS: OpportunityFilterState = {
  q: '',
  trackId: 'all',
  domain: 'all',
  role: '',
  skills: [],
  location: '',
  workMode: 'all',
  opportunityType: 'all',
  compensation: 'all',
  duration: 'all',
  company: '',
  verificationStatus: 'all',
  sortBy: 'relevance',
  sortOrder: 'desc',
};

const VALID_WORK_MODES = new Set<OpportunityWorkMode>(['Remote', 'Hybrid', 'On-site']);
const VALID_JOB_TYPES = new Set<OpportunityJobType>([
  'Internship',
  'Full-Time',
  'Co-op',
  'Apprenticeship',
]);
const VALID_VERIFICATION = new Set<OpportunityVerificationStatus>([
  'Verified',
  'Official Source',
  'Pending Verification',
]);
const VALID_COMPENSATION = new Set<OpportunityCompensationFilter>([
  'all',
  'paid',
  'unpaid',
  'not-disclosed',
]);
const VALID_SORT_BY = new Set<OpportunitySortBy>([
  'relevance',
  'readinessFit',
  'deadline',
  'recent',
]);
const VALID_SORT_ORDER = new Set<OpportunitySortOrder>(['asc', 'desc']);
const TRACK_SLUG_PATTERN = /^[a-z0-9-]+$/;

export interface ActiveFilterChip {
  key:
    | 'q'
    | 'trackId'
    | 'domain'
    | 'role'
    | 'skill'
    | 'location'
    | 'workMode'
    | 'opportunityType'
    | 'compensation'
    | 'duration'
    | 'company'
    | 'verificationStatus';
  label: string;
  valueLabel: string;
  skillToken?: string;
}

export function cloneInitialFilters(): OpportunityFilterState {
  return {
    ...INITIAL_OPPORTUNITY_FILTERS,
    skills: [],
  };
}

export function normalizeSkillList(skills: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const raw of skills) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const lower = trimmed.toLowerCase();
    if (seen.has(lower)) continue;
    seen.add(lower);
    result.push(trimmed);
  }

  return result;
}

export function parseSkillsInput(raw?: string | null): string[] {
  if (!raw) return [];
  return normalizeSkillList(raw.split(','));
}

export function createInitialFilters(
  searchParams: URLSearchParams,
  adapterParams?: OpportunityQueryParams,
): OpportunityFilterState {
  const urlQ = searchParams.get('q')?.trim() ?? '';
  const urlTrack = searchParams.get('trackId')?.trim() ?? '';
  const urlDomain = searchParams.get('domain')?.trim() ?? '';
  const urlRole = searchParams.get('role')?.trim() ?? '';
  const urlSkills = parseSkillsInput(searchParams.get('skill'));
  const urlLocation = searchParams.get('location')?.trim() ?? '';
  const urlWorkMode = searchParams.get('workMode') ?? '';
  const urlJobType = searchParams.get('opportunityType') ?? '';
  const urlComp =
    searchParams.get('compensation') ?? searchParams.get('compensationType') ?? '';
  const urlDuration = searchParams.get('duration')?.trim() ?? '';
  const urlCompany = searchParams.get('company')?.trim() ?? '';
  const urlVerification = searchParams.get('verificationStatus') ?? '';
  const urlSortBy = searchParams.get('sortBy') ?? '';
  const urlSortOrder = searchParams.get('sortOrder') ?? '';

  const adapterSkills = parseSkillsInput(adapterParams?.skill);

  const trackCandidate = adapterParams?.trackId ?? urlTrack;
  const workModeCandidate = adapterParams?.workMode ?? urlWorkMode;
  const jobTypeCandidate = adapterParams?.opportunityType ?? urlJobType;
  const compCandidate = adapterParams?.compensationType ?? urlComp;
  const verificationCandidate = adapterParams?.verificationStatus ?? urlVerification;
  const sortByCandidate = adapterParams?.sortBy ?? urlSortBy;
  const sortOrderCandidate = adapterParams?.sortOrder ?? urlSortOrder;

  return {
    q: adapterParams?.q ?? urlQ,
    trackId:
      trackCandidate && TRACK_SLUG_PATTERN.test(trackCandidate)
        ? trackCandidate
        : 'all',
    domain: adapterParams?.domain ?? (urlDomain || 'all'),
    role: adapterParams?.role ?? urlRole,
    skills: adapterSkills.length > 0 ? adapterSkills : urlSkills,
    location: adapterParams?.location ?? urlLocation,
    workMode: VALID_WORK_MODES.has(workModeCandidate as OpportunityWorkMode)
      ? (workModeCandidate as OpportunityWorkMode)
      : 'all',
    opportunityType: VALID_JOB_TYPES.has(jobTypeCandidate as OpportunityJobType)
      ? (jobTypeCandidate as OpportunityJobType)
      : 'all',
    compensation: VALID_COMPENSATION.has(compCandidate as OpportunityCompensationFilter)
      ? (compCandidate as OpportunityCompensationFilter)
      : 'all',
    duration: adapterParams?.duration ?? (urlDuration || 'all'),
    company: adapterParams?.company ?? urlCompany,
    verificationStatus: VALID_VERIFICATION.has(
      verificationCandidate as OpportunityVerificationStatus,
    )
      ? (verificationCandidate as OpportunityVerificationStatus)
      : 'all',
    sortBy: VALID_SORT_BY.has(sortByCandidate as OpportunitySortBy)
      ? (sortByCandidate as OpportunitySortBy)
      : 'relevance',
    sortOrder: VALID_SORT_ORDER.has(sortOrderCandidate as OpportunitySortOrder)
      ? (sortOrderCandidate as OpportunitySortOrder)
      : 'desc',
  };
}

export function parseInitialPageFromUrl(
  searchParams: URLSearchParams,
  adapterParams?: OpportunityQueryParams,
): number {
  if (typeof adapterParams?.page === 'number' && Number.isFinite(adapterParams.page)) {
    return Math.min(1000, Math.max(1, Math.floor(adapterParams.page)));
  }
  const rawPage = searchParams.get('page');
  if (!rawPage) return 1;
  const parsed = Number(rawPage);
  if (!Number.isFinite(parsed)) return 1;
  return Math.min(1000, Math.max(1, Math.floor(parsed)));
}

export function parseInitialPageSizeFromUrl(
  searchParams: URLSearchParams,
  adapterParams?: OpportunityQueryParams,
): number | undefined {
  if (
    typeof adapterParams?.pageSize === 'number' &&
    Number.isFinite(adapterParams.pageSize)
  ) {
    return Math.min(50, Math.max(1, Math.floor(adapterParams.pageSize)));
  }
  const rawPageSize = searchParams.get('pageSize');
  if (!rawPageSize) return undefined;
  const parsed = Number(rawPageSize);
  if (!Number.isFinite(parsed) || parsed < 1) return undefined;
  return Math.min(50, Math.max(1, Math.floor(parsed)));
}

/**
 * Converts UI filter state into strictly valid backend query parameters
 * for GET /api/v1/opportunities (never emitting unsupported values).
 */
export function filtersToApiQueryParams(
  filters: OpportunityFilterState,
  page: number,
  pageSize: number,
  baseParams?: OpportunityQueryParams,
): OpportunityQueryParams {
  const next: OpportunityQueryParams = {
    page: Math.min(1000, Math.max(1, Math.floor(page))),
    pageSize: Math.min(50, Math.max(1, Math.floor(pageSize))),
  };

  const q = filters.q.trim();
  if (q) next.q = q;

  if (filters.trackId !== 'all' && TRACK_SLUG_PATTERN.test(filters.trackId)) {
    next.trackId = filters.trackId;
  }

  const domain = filters.domain.trim();
  if (domain && domain !== 'all') next.domain = domain;

  const role = filters.role.trim();
  if (role) next.role = role;

  const cleanSkills = normalizeSkillList(filters.skills);
  if (cleanSkills.length > 0) next.skill = cleanSkills.join(',');

  const location = filters.location.trim();
  if (location) next.location = location;

  if (filters.workMode !== 'all') next.workMode = filters.workMode;
  if (filters.opportunityType !== 'all') {
    next.opportunityType = filters.opportunityType;
  }
  if (filters.compensation === 'paid' || filters.compensation === 'unpaid') {
    next.compensationType = filters.compensation;
  }

  const duration = filters.duration.trim();
  if (duration && duration !== 'all') next.duration = duration;

  const company = filters.company.trim();
  if (company) next.company = company;

  if (filters.verificationStatus !== 'all') {
    next.verificationStatus = filters.verificationStatus;
  }

  if (
    filters.sortBy !== 'relevance' ||
    filters.sortOrder !== 'desc' ||
    baseParams?.sortBy ||
    baseParams?.sortOrder
  ) {
    next.sortBy = filters.sortBy;
    next.sortOrder = filters.sortOrder;
  }

  return next;
}

const MANAGED_URL_PARAM_KEYS = [
  'q',
  'trackId',
  'domain',
  'role',
  'skill',
  'location',
  'workMode',
  'opportunityType',
  'compensation',
  'compensationType',
  'duration',
  'company',
  'verificationStatus',
  'sortBy',
  'sortOrder',
  'page',
  'pageSize',
] as const;

export function hasEmptyOrStaleManagedUrlParams(
  searchParams: URLSearchParams,
): boolean {
  if (searchParams.has('compensationType')) {
    return true;
  }
  const rawPage = searchParams.get('page');
  if (rawPage !== null && (rawPage.trim() === '' || Number(rawPage) <= 1)) {
    return true;
  }
  const rawPageSize = searchParams.get('pageSize');
  if (
    rawPageSize !== null &&
    (rawPageSize.trim() === '' ||
      !Number.isFinite(Number(rawPageSize)) ||
      Number(rawPageSize) < 1)
  ) {
    return true;
  }
  for (const key of MANAGED_URL_PARAM_KEYS) {
    for (const value of searchParams.getAll(key)) {
      if (value.trim() === '') {
        return true;
      }
    }
  }
  return false;
}

export function serializeFiltersToUrlSearchParams(
  filters: OpportunityFilterState,
  page: number,
  existingParams?: URLSearchParams,
  explicitPageSize?: number,
): URLSearchParams {
  const params = existingParams
    ? new URLSearchParams(existingParams)
    : new URLSearchParams();

  const existingUrlPageSize = parseInitialPageSizeFromUrl(params);

  for (const key of MANAGED_URL_PARAM_KEYS) {
    params.delete(key);
  }

  if (filters.q.trim()) params.set('q', filters.q.trim());
  if (filters.trackId !== 'all') params.set('trackId', filters.trackId);
  if (filters.domain !== 'all' && filters.domain.trim()) {
    params.set('domain', filters.domain.trim());
  }
  if (filters.role.trim()) params.set('role', filters.role.trim());

  const cleanSkills = normalizeSkillList(filters.skills);
  if (cleanSkills.length > 0) params.set('skill', cleanSkills.join(','));

  if (filters.location.trim()) params.set('location', filters.location.trim());
  if (filters.workMode !== 'all') params.set('workMode', filters.workMode);
  if (filters.opportunityType !== 'all') {
    params.set('opportunityType', filters.opportunityType);
  }
  if (filters.compensation !== 'all') {
    params.set('compensation', filters.compensation);
  }
  if (filters.duration !== 'all' && filters.duration.trim()) {
    params.set('duration', filters.duration.trim());
  }
  if (filters.company.trim()) params.set('company', filters.company.trim());
  if (filters.verificationStatus !== 'all') {
    params.set('verificationStatus', filters.verificationStatus);
  }
  if (filters.sortBy !== 'relevance') params.set('sortBy', filters.sortBy);
  if (filters.sortOrder !== 'desc') params.set('sortOrder', filters.sortOrder);
  if (page > 1) params.set('page', String(page));

  const effectiveUrlPageSize = explicitPageSize ?? existingUrlPageSize;
  if (
    typeof effectiveUrlPageSize === 'number' &&
    Number.isFinite(effectiveUrlPageSize) &&
    effectiveUrlPageSize >= 1
  ) {
    params.set(
      'pageSize',
      String(Math.min(50, Math.max(1, Math.floor(effectiveUrlPageSize)))),
    );
  }

  return params;
}

export function areOpportunityFiltersEqual(
  left: OpportunityFilterState,
  right: OpportunityFilterState,
): boolean {
  const leftSkills = normalizeSkillList(left.skills)
    .map((s) => s.toLowerCase())
    .join(',');
  const rightSkills = normalizeSkillList(right.skills)
    .map((s) => s.toLowerCase())
    .join(',');

  return (
    left.q.trim() === right.q.trim() &&
    left.trackId === right.trackId &&
    left.domain.trim() === right.domain.trim() &&
    left.role.trim() === right.role.trim() &&
    leftSkills === rightSkills &&
    left.location.trim() === right.location.trim() &&
    left.workMode === right.workMode &&
    left.opportunityType === right.opportunityType &&
    left.compensation === right.compensation &&
    left.duration.trim() === right.duration.trim() &&
    left.company.trim() === right.company.trim() &&
    left.verificationStatus === right.verificationStatus &&
    left.sortBy === right.sortBy &&
    left.sortOrder === right.sortOrder
  );
}

export function hasAnyActiveFilter(filters: OpportunityFilterState): boolean {
  return (
    filters.q.trim() !== '' ||
    filters.trackId !== 'all' ||
    filters.domain !== 'all' ||
    filters.role.trim() !== '' ||
    filters.skills.length > 0 ||
    filters.location.trim() !== '' ||
    filters.workMode !== 'all' ||
    filters.opportunityType !== 'all' ||
    filters.compensation !== 'all' ||
    filters.duration !== 'all' ||
    filters.company.trim() !== '' ||
    filters.verificationStatus !== 'all'
  );
}

export function hasNonDefaultSort(filters: OpportunityFilterState): boolean {
  return filters.sortBy !== 'relevance' || filters.sortOrder !== 'desc';
}

export function isNotDisclosedCompensation(item: OpportunityDetailItem): boolean {
  if (item.isPaid === false || item.isPaid === true) {
    return false;
  }
  return !item.compensation || item.compensation.trim() === '';
}

export function matchesOpportunityFilters(
  item: OpportunityDetailItem,
  filters: OpportunityFilterState,
): boolean {
  if (filters.trackId !== 'all' && item.trackId !== filters.trackId) {
    return false;
  }
  if (filters.workMode !== 'all' && item.workMode !== filters.workMode) {
    return false;
  }
  if (
    filters.opportunityType !== 'all' &&
    item.opportunityType !== filters.opportunityType
  ) {
    return false;
  }
  if (
    filters.verificationStatus !== 'all' &&
    item.verificationStatus !== filters.verificationStatus
  ) {
    return false;
  }

  if (filters.compensation === 'paid') {
    if (item.isPaid === false) return false;
    if (item.isPaid === undefined && isNotDisclosedCompensation(item)) return false;
  } else if (filters.compensation === 'unpaid') {
    if (item.isPaid !== false) return false;
  } else if (filters.compensation === 'not-disclosed') {
    if (!isNotDisclosedCompensation(item)) return false;
  }

  if (filters.domain !== 'all' && filters.domain.trim()) {
    const domainQuery = filters.domain.trim().toLowerCase();
    const itemDomain = (item.domain ?? '').toLowerCase();
    if (!itemDomain.includes(domainQuery)) {
      return false;
    }
  }

  if (filters.role.trim()) {
    const roleQuery = filters.role.trim().toLowerCase();
    if (
      !item.title.toLowerCase().includes(roleQuery) &&
      !item.summary.toLowerCase().includes(roleQuery)
    ) {
      return false;
    }
  }

  if (filters.location.trim()) {
    const locationQuery = filters.location.trim().toLowerCase();
    if (!item.location.toLowerCase().includes(locationQuery)) {
      return false;
    }
  }

  if (filters.duration !== 'all' && filters.duration.trim()) {
    const durationQuery = filters.duration.trim().toLowerCase();
    if (!item.duration.toLowerCase().includes(durationQuery)) {
      return false;
    }
  }

  if (filters.company.trim()) {
    const companyQuery = filters.company.trim().toLowerCase();
    if (!item.companyName.toLowerCase().includes(companyQuery)) {
      return false;
    }
  }

  const skillTokens = normalizeSkillList(filters.skills).map((token) =>
    token.toLowerCase(),
  );
  if (skillTokens.length > 0) {
    const itemSkillsLower = item.requiredSkills.map((skill) => skill.toLowerCase());
    for (const token of skillTokens) {
      if (!itemSkillsLower.some((skillName) => skillName.includes(token))) {
        return false;
      }
    }
  }

  const query = filters.q.trim().toLowerCase();
  if (query) {
    const haystack = [
      item.title,
      item.companyName,
      item.location,
      item.domain ?? '',
      item.workMode,
      item.opportunityType,
      item.eligibility,
      item.summary,
      item.sourceName,
      ...item.requiredSkills,
    ]
      .join(' ')
      .toLowerCase();

    if (!haystack.includes(query)) {
      return false;
    }
  }

  return true;
}

export function sortOpportunitiesList(
  items: OpportunityDetailItem[],
  sortBy: OpportunitySortBy,
  sortOrder: OpportunitySortOrder,
  q = '',
): OpportunityDetailItem[] {
  const dir = sortOrder === 'asc' ? 1 : -1;
  const copy = [...items];

  if (sortBy === 'readinessFit') {
    return copy.sort((a, b) => {
      if (a.readinessFit !== b.readinessFit) {
        return (a.readinessFit - b.readinessFit) * dir;
      }
      return a.id.localeCompare(b.id) * dir;
    });
  }

  if (sortBy === 'recent') {
    return copy.sort((a, b) => {
      const timeA = a.lastCheckedAt ?? '';
      const timeB = b.lastCheckedAt ?? '';
      if (timeA !== timeB) {
        return timeA.localeCompare(timeB) * dir;
      }
      return a.id.localeCompare(b.id) * dir;
    });
  }

  if (sortBy === 'deadline') {
    const withDeadline = copy
      .filter((item) => Boolean(item.applicationDeadline))
      .sort((a, b) => {
        const cmp = (a.applicationDeadline ?? '').localeCompare(
          b.applicationDeadline ?? '',
        );
        if (cmp !== 0) return cmp * dir;
        return a.id.localeCompare(b.id) * dir;
      });
    const withoutDeadline = copy
      .filter((item) => !item.applicationDeadline)
      .sort((a, b) => a.id.localeCompare(b.id));
    return [...withDeadline, ...withoutDeadline];
  }

  const trimmedQ = q.trim().toLowerCase();
  if (!trimmedQ && sortOrder === 'desc') {
    return copy;
  }

  const scoreItem = (item: OpportunityDetailItem): number => {
    if (!trimmedQ) return 0;
    let score = 0;
    if (item.title.toLowerCase().includes(trimmedQ)) score += 4;
    if (item.requiredSkills.some((s) => s.toLowerCase().includes(trimmedQ))) {
      score += 3;
    }
    if (
      item.companyName.toLowerCase().includes(trimmedQ) ||
      (item.domain ?? '').toLowerCase().includes(trimmedQ)
    ) {
      score += 2;
    }
    if (
      item.location.toLowerCase().includes(trimmedQ) ||
      item.summary.toLowerCase().includes(trimmedQ)
    ) {
      score += 1;
    }
    return score;
  };

  return copy.sort((a, b) => {
    const scoreDiff = scoreItem(a) - scoreItem(b);
    if (scoreDiff !== 0) return scoreDiff * dir;
    if (a.readinessFit !== b.readinessFit) {
      return (a.readinessFit - b.readinessFit) * dir;
    }
    return a.id.localeCompare(b.id) * dir;
  });
}

export function getActiveFilterChips(
  filters: OpportunityFilterState,
  tracks: CareerTrackOption[],
): ActiveFilterChip[] {
  const chips: ActiveFilterChip[] = [];

  if (filters.q.trim()) {
    chips.push({ key: 'q', label: 'Search', valueLabel: filters.q.trim() });
  }
  if (filters.trackId !== 'all') {
    const trackLabel =
      tracks.find((track) => track.id === filters.trackId)?.label ?? filters.trackId;
    chips.push({ key: 'trackId', label: 'Track', valueLabel: trackLabel });
  }
  if (filters.opportunityType !== 'all') {
    chips.push({
      key: 'opportunityType',
      label: 'Type',
      valueLabel: filters.opportunityType,
    });
  }
  if (filters.domain !== 'all' && filters.domain.trim()) {
    chips.push({
      key: 'domain',
      label: 'Domain',
      valueLabel: filters.domain.trim(),
    });
  }
  if (filters.role.trim()) {
    chips.push({
      key: 'role',
      label: 'Role',
      valueLabel: filters.role.trim(),
    });
  }
  if (filters.location.trim()) {
    chips.push({
      key: 'location',
      label: 'Location',
      valueLabel: filters.location.trim(),
    });
  }
  if (filters.workMode !== 'all') {
    chips.push({
      key: 'workMode',
      label: 'Work Mode',
      valueLabel: filters.workMode,
    });
  }
  if (filters.compensation !== 'all') {
    const labelMap: Record<
      Exclude<OpportunityCompensationFilter, 'all'>,
      string
    > = {
      paid: 'Paid',
      unpaid: 'Unpaid',
      'not-disclosed': 'Not disclosed',
    };
    chips.push({
      key: 'compensation',
      label: 'Compensation',
      valueLabel: labelMap[filters.compensation],
    });
  }
  if (filters.duration !== 'all' && filters.duration.trim()) {
    chips.push({
      key: 'duration',
      label: 'Duration',
      valueLabel: filters.duration.trim(),
    });
  }
  if (filters.company.trim()) {
    chips.push({
      key: 'company',
      label: 'Company',
      valueLabel: filters.company.trim(),
    });
  }
  for (const skill of normalizeSkillList(filters.skills)) {
    chips.push({
      key: 'skill',
      label: 'Skill',
      valueLabel: skill,
      skillToken: skill,
    });
  }
  if (filters.verificationStatus !== 'all') {
    chips.push({
      key: 'verificationStatus',
      label: 'Status',
      valueLabel: filters.verificationStatus,
    });
  }

  return chips;
}

export function removeFilterChip(
  filters: OpportunityFilterState,
  chip: ActiveFilterChip,
): OpportunityFilterState {
  switch (chip.key) {
    case 'q':
      return { ...filters, q: '' };
    case 'trackId':
      return { ...filters, trackId: 'all' };
    case 'domain':
      return { ...filters, domain: 'all' };
    case 'role':
      return { ...filters, role: '' };
    case 'location':
      return { ...filters, location: '' };
    case 'workMode':
      return { ...filters, workMode: 'all' };
    case 'opportunityType':
      return { ...filters, opportunityType: 'all' };
    case 'compensation':
      return { ...filters, compensation: 'all' };
    case 'duration':
      return { ...filters, duration: 'all' };
    case 'company':
      return { ...filters, company: '' };
    case 'verificationStatus':
      return { ...filters, verificationStatus: 'all' };
    case 'skill': {
      const target = chip.skillToken?.toLowerCase();
      return {
        ...filters,
        skills: filters.skills.filter((s) => s.toLowerCase() !== target),
      };
    }
  }
}
