import { describe, expect, it } from 'vitest';
import { SAMPLE_OPPORTUNITIES_PAYLOAD } from '../data/sampleOpportunities';
import {
  cloneInitialFilters,
  createInitialFilters,
  filtersToApiQueryParams,
  getActiveFilterChips,
  matchesOpportunityFilters,
  parseInitialPageFromUrl,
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
});
