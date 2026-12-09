import { describe, expect, it } from 'vitest';
import { SAMPLE_OPPORTUNITIES_PAYLOAD } from '../data/sampleOpportunities';
import {
  areOpportunityFiltersEqual,
  cloneInitialFilters,
  createInitialFilters,
  filtersToApiQueryParams,
  getActiveFilterChips,
  hasEmptyOrStaleManagedUrlParams,
  matchesOpportunityFilters,
  parseInitialPageFromUrl,
  parseInitialPageSizeFromUrl,
  removeFilterChip,
  serializeFiltersToUrlSearchParams,
  sortOpportunitiesList,
} from '../utils/opportunityFilters';

describe('opportunityFilters utilities', () => {
  const sampleTracks = [
    { id: 'frontend-eng', label: 'Frontend Engineering' },
    { id: 'fullstack-ai', label: 'Full-Stack AI Apps' },
    { id: 'product-data', label: 'Product & Data Analytics' },
  ];

  it('serializes and parses filter state cleanly with URLSearchParams', () => {
    const filters = {
      ...cloneInitialFilters(),
      q: 'React',
      trackId: 'frontend-eng',
      domain: 'Software Development',
      role: 'Frontend',
      skills: ['React', 'TypeScript'],
      location: 'San Francisco',
      workMode: 'Hybrid' as const,
      opportunityType: 'Internship' as const,
      compensation: 'paid' as const,
      duration: '12 weeks',
      company: 'Northstar',
      verificationStatus: 'Verified' as const,
      sortBy: 'readinessFit' as const,
    };

    const urlParams = serializeFiltersToUrlSearchParams(filters, 2);
    expect(urlParams.get('q')).toBe('React');
    expect(urlParams.get('domain')).toBe('Software Development');
    expect(urlParams.get('skill')).toBe('React,TypeScript');
    expect(urlParams.get('compensation')).toBe('paid');
    expect(urlParams.get('page')).toBe('2');

    const restored = createInitialFilters(urlParams);
    expect(restored).toEqual(filters);
    expect(parseInitialPageFromUrl(urlParams)).toBe(2);
  });

  it('rejects invalid URL parameter values safely when hydrating', () => {
    const dirtyParams = new URLSearchParams(
      'workMode=Telepathic&opportunityType=Contract&compensation=crypto&trackId=Bad%20Slug!&page=-5',
    );
    const hydrated = createInitialFilters(dirtyParams);
    expect(hydrated.workMode).toBe('all');
    expect(hydrated.opportunityType).toBe('all');
    expect(hydrated.compensation).toBe('all');
    expect(hydrated.trackId).toBe('all');
    expect(parseInitialPageFromUrl(dirtyParams)).toBe(1);
  });

  it('omits unsupported compensation=not-disclosed from API query params', () => {
    const filters = {
      ...cloneInitialFilters(),
      domain: 'AI/ML',
      skills: ['Python', 'FastAPI'],
      compensation: 'not-disclosed' as const,
    };

    const apiParams = filtersToApiQueryParams(filters, 1, 12);
    expect(apiParams).toEqual({
      domain: 'AI/ML',
      skill: 'Python,FastAPI',
      page: 1,
      pageSize: 12,
    });
    expect('compensationType' in apiParams).toBe(false);
  });

  it('filters sample opportunities across all 10 filter facets including Paid, Unpaid, and Not disclosed', () => {
    const items = SAMPLE_OPPORTUNITIES_PAYLOAD.opportunities;

    expect(
      items.filter((item) =>
        matchesOpportunityFilters(item, {
          ...cloneInitialFilters(),
          domain: 'AI/ML',
          company: 'Launchpad',
          workMode: 'On-site',
          opportunityType: 'Full-Time',
          skills: ['Python', 'FastAPI'],
        }),
      ).map((i) => i.id),
    ).toEqual(['opp-fs-launchpad']);

    expect(
      items.filter((item) =>
        matchesOpportunityFilters(item, {
          ...cloneInitialFilters(),
          compensation: 'unpaid',
        }),
      ).map((i) => i.id),
    ).toEqual(['opp-pd-brightpath']);

    expect(
      items.filter((item) =>
        matchesOpportunityFilters(item, {
          ...cloneInitialFilters(),
          compensation: 'not-disclosed',
        }),
      ).map((i) => i.id),
    ).toEqual(['opp-fs-orbit']);
  });

  it('builds and removes individual active filter chips including single skills', () => {
    const filters = {
      ...cloneInitialFilters(),
      domain: 'GenAI',
      skills: ['React', 'Python'],
      company: 'SignalMesh',
    };

    const chips = getActiveFilterChips(filters, sampleTracks);
    expect(chips.map((c) => `${c.label}:${c.valueLabel}`)).toEqual([
      'Domain:GenAI',
      'Company:SignalMesh',
      'Skill:React',
      'Skill:Python',
    ]);

    const afterRemoveReact = removeFilterChip(filters, chips[2]);
    expect(afterRemoveReact.skills).toEqual(['Python']);
    expect(afterRemoveReact.domain).toBe('GenAI');

    const sorted = sortOpportunitiesList(
      SAMPLE_OPPORTUNITIES_PAYLOAD.opportunities,
      'readinessFit',
      'desc',
    );
    expect(sorted[0].readinessFit).toBeGreaterThanOrEqual(sorted[1].readinessFit);
  });

  it('sorts across relevance, readinessFit, deadline, and recent in both asc and desc directions', () => {
    const items = SAMPLE_OPPORTUNITIES_PAYLOAD.opportunities;

    const deadlineAsc = sortOpportunitiesList(items, 'deadline', 'asc');
    expect(deadlineAsc[0].applicationDeadline).toBe('2027-01-31');
    expect(deadlineAsc[deadlineAsc.length - 1].applicationDeadline).toBeUndefined();

    const deadlineDesc = sortOpportunitiesList(items, 'deadline', 'desc');
    expect(deadlineDesc[0].applicationDeadline).toBe('2027-03-10');
    expect(deadlineDesc[deadlineDesc.length - 1].applicationDeadline).toBeUndefined();

    const recentDesc = sortOpportunitiesList(items, 'recent', 'desc');
    expect(recentDesc[0].lastCheckedAt).toBe('2026-12-06T12:00:00Z');
    const recentAsc = sortOpportunitiesList(items, 'recent', 'asc');
    expect(recentAsc[0].lastCheckedAt).toBe('2026-12-06T08:15:00Z');

    const relevanceDesc = sortOpportunitiesList(items, 'relevance', 'desc', 'FastAPI');
    expect(relevanceDesc[0].requiredSkills.join(' ')).toMatch(/FastAPI/i);
    const relevanceAsc = sortOpportunitiesList(items, 'relevance', 'asc', 'FastAPI');
    expect(relevanceAsc[relevanceAsc.length - 1].requiredSkills.join(' ')).toMatch(/FastAPI/i);
  });

  it('preserves unrelated URL params, strips stale/empty managed params, and compares filter equality cleanly', () => {
    const dirtyParams = new URLSearchParams(
      'utm_source=dashboard&domain=&compensationType=paid&tab=saved&page=1',
    );
    expect(hasEmptyOrStaleManagedUrlParams(dirtyParams)).toBe(true);

    const filters = {
      ...cloneInitialFilters(),
      domain: 'GenAI',
      sortBy: 'deadline' as const,
      sortOrder: 'asc' as const,
    };

    const updated = serializeFiltersToUrlSearchParams(filters, 2, dirtyParams);
    expect(updated.get('utm_source')).toBe('dashboard');
    expect(updated.get('tab')).toBe('saved');
    expect(updated.get('domain')).toBe('GenAI');
    expect(updated.get('sortBy')).toBe('deadline');
    expect(updated.get('sortOrder')).toBe('asc');
    expect(updated.get('page')).toBe('2');
    expect(updated.has('compensationType')).toBe(false);
    expect(hasEmptyOrStaleManagedUrlParams(updated)).toBe(false);

    const cleared = serializeFiltersToUrlSearchParams(cloneInitialFilters(), 1, updated);
    expect(cleared.toString()).toBe('utm_source=dashboard&tab=saved');

    expect(
      areOpportunityFiltersEqual(
        { ...cloneInitialFilters(), company: ' Northstar ', skills: ['React', 'SQL'] },
        { ...cloneInitialFilters(), company: 'Northstar', skills: ['react', 'sql'] },
      ),
    ).toBe(true);
    expect(
      areOpportunityFiltersEqual(
        { ...cloneInitialFilters(), sortBy: 'deadline' },
        { ...cloneInitialFilters(), sortBy: 'recent' },
      ),
    ).toBe(false);

    const withPageSize = new URLSearchParams('domain=AI%2FML&pageSize=8');
    expect(parseInitialPageSizeFromUrl(withPageSize)).toBe(8);
    expect(
      serializeFiltersToUrlSearchParams(cloneInitialFilters(), 1, withPageSize).toString(),
    ).toBe('pageSize=8');

    const invalidPageSize = new URLSearchParams('pageSize=abc');
    expect(hasEmptyOrStaleManagedUrlParams(invalidPageSize)).toBe(true);
    expect(parseInitialPageSizeFromUrl(invalidPageSize)).toBeUndefined();
  });
});
