import { afterEach, describe, expect, it, vi } from 'vitest';
import * as apiClientModule from '../services/apiClient';
import * as configModule from '../services/config';
import {
  buildOpportunityQueryString,
  fetchOpportunitiesFeed,
  isSafeApplicationUrl,
  normalizeOpportunityQueryParams,
} from '../services/opportunityService';
import type { OpportunityFeedPayload } from '../types/opportunity';

describe('opportunityService', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('validates application URLs safely for http and https protocols only', () => {
    expect(isSafeApplicationUrl('https://example.com/jobs/apply')).toBe(true);
    expect(isSafeApplicationUrl('http://localhost:8000/apply')).toBe(true);
    expect(isSafeApplicationUrl('  https://careers.acme.dev/role/1  ')).toBe(true);

    expect(isSafeApplicationUrl('')).toBe(false);
    expect(isSafeApplicationUrl('   ')).toBe(false);
    expect(isSafeApplicationUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeApplicationUrl('data:text/html,<h1>x</h1>')).toBe(false);
    expect(isSafeApplicationUrl('ftp://files.example.com/job.pdf')).toBe(false);
    expect(isSafeApplicationUrl('not-a-valid-url')).toBe(false);
  });

  it('returns an isolated clone of sample opportunities when sample mode is active', async () => {
    vi.spyOn(configModule, 'getRuntimeConfig').mockReturnValue({
      apiBaseUrl: '',
      useSampleData: true,
    });

    const first = await fetchOpportunitiesFeed();
    const second = await fetchOpportunitiesFeed();

    expect(first.meta.source).toBe('sample');
    expect(first.opportunities.length).toBeGreaterThanOrEqual(8);

    first.opportunities[0].title = 'Mutated Title';
    expect(second.opportunities[0].title).not.toBe('Mutated Title');
  });

  it('supports an injected live opportunities adapter and preserves backend source classification', async () => {
    const apiPayload: OpportunityFeedPayload = {
      meta: {
        source: 'api',
        label: 'FastAPI Opportunities',
        note: 'Live API response.',
        lastUpdated: '2026-12-06T12:00:00Z',
      },
      opportunities: [],
    };
    const dbSamplePayload: OpportunityFeedPayload = {
      meta: {
        source: 'sample',
        label: 'Sample Opportunity Catalog',
        note: 'Starter DB catalog.',
        lastUpdated: '2026-12-06T12:00:00Z',
      },
      opportunities: [],
    };

    const loadLiveOpportunities = vi
      .fn()
      .mockResolvedValueOnce(apiPayload)
      .mockResolvedValueOnce(dbSamplePayload);
    const controller = new AbortController();

    const first = await fetchOpportunitiesFeed({
      signal: controller.signal,
      loadLiveOpportunities,
    });
    const second = await fetchOpportunitiesFeed({
      signal: controller.signal,
      loadLiveOpportunities,
    });

    expect(loadLiveOpportunities).toHaveBeenNthCalledWith(1, controller.signal);
    expect(first.meta.source).toBe('api');
    expect(second.meta.source).toBe('sample');
  });

  it('throws ABORTED if called with an already-aborted signal', async () => {
    const controller = new AbortController();
    controller.abort();

    await expect(
      fetchOpportunitiesFeed({ signal: controller.signal }),
    ).rejects.toMatchObject({ code: 'ABORTED' });
  });

  it('calls documented GET /api/v1/opportunities endpoint with normalized filters in live mode', async () => {
    vi.spyOn(configModule, 'getRuntimeConfig').mockReturnValue({
      apiBaseUrl: 'http://127.0.0.1:8000',
      useSampleData: false,
    });

    const mockResponse: OpportunityFeedPayload = {
      meta: {
        source: 'sample',
        label: 'Sample Opportunity Catalog',
        note: 'Starter database listings.',
        lastUpdated: '2026-12-06T12:00:00Z',
      },
      opportunities: [],
      pagination: {
        page: 1,
        pageSize: 12,
        totalItems: 0,
        totalPages: 1,
      },
    };

    const apiRequestSpy = vi
      .spyOn(apiClientModule, 'apiRequest')
      .mockResolvedValue(mockResponse);

    const result = await fetchOpportunitiesFeed({
      params: {
        domain: 'GenAI',
        skill: 'React,TypeScript',
        compensationType: 'paid',
        page: 1,
        pageSize: 12,
      },
    });

    expect(apiRequestSpy).toHaveBeenCalledWith(
      '/api/v1/opportunities?domain=GenAI&skill=React%2CTypeScript&compensationType=paid&page=1&pageSize=12',
      { signal: undefined },
    );
    expect(result.meta.source).toBe('sample');
  });

  it('normalizes and serializes all documented query parameters and bounds', async () => {
    expect(
      normalizeOpportunityQueryParams({
        q: '  react  ',
        trackId: 'all',
        domain: '  AI/ML ',
        role: ' Intern ',
        skill: 'React,TypeScript',
        location: 'Remote',
        workMode: 'Remote',
        opportunityType: 'Internship',
        compensationType: 'paid',
        duration: '12 weeks',
        company: 'Northstar',
        verificationStatus: 'Verified',
        sortBy: 'readinessFit',
        sortOrder: 'desc',
        page: 0,
        pageSize: 100,
      }),
    ).toEqual({
      q: 'react',
      domain: 'AI/ML',
      role: 'Intern',
      skill: 'React,TypeScript',
      location: 'Remote',
      workMode: 'Remote',
      opportunityType: 'Internship',
      compensationType: 'paid',
      duration: '12 weeks',
      company: 'Northstar',
      verificationStatus: 'Verified',
      sortBy: 'readinessFit',
      sortOrder: 'desc',
      page: 1,
      pageSize: 50,
    });

    expect(
      buildOpportunityQueryString({
        q: 'frontend',
        trackId: 'frontend-eng',
        domain: 'Software Development',
        company: 'Northstar',
        workMode: 'Hybrid',
        opportunityType: 'Internship',
        verificationStatus: 'Verified',
        page: 2,
        pageSize: 12,
      }),
    ).toBe(
      '?q=frontend&trackId=frontend-eng&domain=Software+Development&workMode=Hybrid&opportunityType=Internship&company=Northstar&verificationStatus=Verified&page=2&pageSize=12',
    );
  });

  it('applies documented filter and pagination params in sample mode and returns pagination metadata', async () => {
    vi.spyOn(configModule, 'getRuntimeConfig').mockReturnValue({
      apiBaseUrl: '',
      useSampleData: true,
    });

    const result = await fetchOpportunitiesFeed({
      params: {
        trackId: 'frontend-eng',
        domain: 'Software Development',
        page: 1,
        pageSize: 2,
      },
    });

    expect(result.opportunities.length).toBeLessThanOrEqual(2);
    expect(
      result.opportunities.every(
        (item) =>
          item.trackId === 'frontend-eng' &&
          (item.domain ?? '').includes('Software Development'),
      ),
    ).toBe(true);
    expect(result.pagination).toBeDefined();
    expect(result.pagination?.page).toBe(1);
    expect(result.pagination?.pageSize).toBe(2);
    expect(result.pagination?.totalItems).toBeGreaterThanOrEqual(
      result.opportunities.length,
    );
  });

  it('normalizes and serializes each of the nine filter/sort params individually and in combinations', () => {
    expect(buildOpportunityQueryString({ domain: '  AI/ML  ' })).toBe('?domain=AI%2FML');
    expect(buildOpportunityQueryString({ role: '  AI/ML & C++  ' })).toBe('?role=AI%2FML+%26+C%2B%2B');
    expect(buildOpportunityQueryString({ skill: ' React , TypeScript , react ' })).toBe('?skill=React%2CTypeScript');
    expect(buildOpportunityQueryString({ location: 'San Francisco, CA' })).toBe('?location=San+Francisco%2C+CA');
    expect(buildOpportunityQueryString({ compensationType: 'paid' })).toBe('?compensationType=paid');
    expect(buildOpportunityQueryString({ duration: '12 weeks' })).toBe('?duration=12+weeks');
    expect(buildOpportunityQueryString({ company: 'Northstar & Co.' })).toBe('?company=Northstar+%26+Co.');
    expect(buildOpportunityQueryString({ sortBy: 'deadline' })).toBe('?sortBy=deadline');
    expect(buildOpportunityQueryString({ sortOrder: 'asc' })).toBe('?sortOrder=asc');

    // Combinations
    expect(
      buildOpportunityQueryString({ domain: 'Software Development', role: 'Frontend' }),
    ).toBe('?domain=Software+Development&role=Frontend');

    expect(
      buildOpportunityQueryString({
        domain: 'GenAI',
        skill: 'React,Python',
        location: 'New York',
      }),
    ).toBe('?domain=GenAI&skill=React%2CPython&location=New+York');

    expect(
      buildOpportunityQueryString({ role: 'Analytics', company: 'BrightPath' }),
    ).toBe('?role=Analytics&company=BrightPath');

    expect(
      buildOpportunityQueryString({ compensationType: 'paid', duration: '16 weeks' }),
    ).toBe('?compensationType=paid&duration=16+weeks');

    // All 9 parameters together in arbitrary input property order -> deterministic output
    const firstOrder = buildOpportunityQueryString({
      sortOrder: 'asc',
      company: 'Launchpad Tools',
      domain: 'AI/ML',
      role: 'Developer',
      skill: 'Python,FastAPI',
      location: 'Bengaluru',
      compensationType: 'paid',
      duration: 'Full-Time',
      sortBy: 'readinessFit',
    });
    const secondOrder = buildOpportunityQueryString({
      domain: 'AI/ML',
      role: 'Developer',
      skill: 'Python,FastAPI',
      location: 'Bengaluru',
      compensationType: 'paid',
      duration: 'Full-Time',
      company: 'Launchpad Tools',
      sortBy: 'readinessFit',
      sortOrder: 'asc',
    });
    expect(firstOrder).toBe(secondOrder);
    expect(firstOrder).toBe(
      '?domain=AI%2FML&role=Developer&skill=Python%2CFastAPI&location=Bengaluru&compensationType=paid&duration=Full-Time&company=Launchpad+Tools&sortBy=readinessFit&sortOrder=asc',
    );
  });

  it('omits empty, whitespace, comma-only, and undefined query parameters safely', () => {
    expect(
      normalizeOpportunityQueryParams({
        q: '   ',
        domain: 'all',
        role: '',
        skill: ' , , ',
        location: undefined,
        compensationType: undefined,
        duration: '  ',
        company: '   ',
        sortBy: undefined,
        sortOrder: undefined,
      }),
    ).toEqual({});

    expect(
      buildOpportunityQueryString({
        domain: '   ',
        role: '',
        skill: ' , ',
        location: '',
        company: undefined,
      }),
    ).toBe('');
  });

  it('filters and sorts sample opportunities deterministically across all nine parameters', async () => {
    vi.spyOn(configModule, 'getRuntimeConfig').mockReturnValue({
      apiBaseUrl: '',
      useSampleData: true,
    });

    const filteredAllNine = await fetchOpportunitiesFeed({
      params: {
        domain: 'AI/ML',
        role: 'AI/ML Developer',
        skill: 'Python,FastAPI',
        location: 'Bengaluru',
        compensationType: 'paid',
        duration: 'Full-Time',
        company: 'Launchpad',
        sortBy: 'readinessFit',
        sortOrder: 'asc',
        page: 1,
        pageSize: 10,
      },
    });

    expect(filteredAllNine.meta.source).toBe('sample');
    expect(filteredAllNine.opportunities.map((o) => o.id)).toEqual([
      'opp-fs-launchpad',
    ]);

    // Verify deterministic ascending vs descending readinessFit sorting in sample mode
    const sortedAsc = await fetchOpportunitiesFeed({
      params: { sortBy: 'readinessFit', sortOrder: 'asc', page: 1, pageSize: 12 },
    });
    const sortedDesc = await fetchOpportunitiesFeed({
      params: { sortBy: 'readinessFit', sortOrder: 'desc', page: 1, pageSize: 12 },
    });
    expect(sortedAsc.opportunities[0].readinessFit).toBeLessThanOrEqual(
      sortedAsc.opportunities[sortedAsc.opportunities.length - 1].readinessFit,
    );
    expect(sortedDesc.opportunities[0].readinessFit).toBeGreaterThanOrEqual(
      sortedDesc.opportunities[sortedDesc.opportunities.length - 1].readinessFit,
    );
  });

  it('normalizes and serializes all 16 documented parameters individually, combined, and strips trailing commas at 120-char skill boundary', () => {
    expect(buildOpportunityQueryString({ q: '  react  ' })).toBe('?q=react');
    expect(buildOpportunityQueryString({ trackId: 'frontend-eng' })).toBe('?trackId=frontend-eng');
    expect(buildOpportunityQueryString({ domain: 'GenAI' })).toBe('?domain=GenAI');
    expect(buildOpportunityQueryString({ role: 'Engineer' })).toBe('?role=Engineer');
    expect(buildOpportunityQueryString({ skill: 'React,TypeScript' })).toBe('?skill=React%2CTypeScript');
    expect(buildOpportunityQueryString({ location: 'Boston' })).toBe('?location=Boston');
    expect(buildOpportunityQueryString({ workMode: 'Hybrid' })).toBe('?workMode=Hybrid');
    expect(buildOpportunityQueryString({ opportunityType: 'Co-op' })).toBe('?opportunityType=Co-op');
    expect(buildOpportunityQueryString({ compensationType: 'unpaid' })).toBe('?compensationType=unpaid');
    expect(buildOpportunityQueryString({ duration: '6 months' })).toBe('?duration=6+months');
    expect(buildOpportunityQueryString({ company: 'OrbitEd' })).toBe('?company=OrbitEd');
    expect(buildOpportunityQueryString({ verificationStatus: 'Official Source' })).toBe('?verificationStatus=Official+Source');
    expect(buildOpportunityQueryString({ page: 3 })).toBe('?page=3');
    expect(buildOpportunityQueryString({ pageSize: 12 })).toBe('?pageSize=12');
    expect(buildOpportunityQueryString({ sortBy: 'recent' })).toBe('?sortBy=recent');
    expect(buildOpportunityQueryString({ sortOrder: 'asc' })).toBe('?sortOrder=asc');

    const allSixteen = buildOpportunityQueryString({
      q: 'python',
      trackId: 'fullstack-ai',
      domain: 'AI/ML',
      role: 'Developer',
      skill: 'Python,FastAPI',
      location: 'Bengaluru',
      workMode: 'On-site',
      opportunityType: 'Full-Time',
      compensationType: 'paid',
      duration: 'Full-Time',
      company: 'Launchpad',
      verificationStatus: 'Official Source',
      page: 2,
      pageSize: 12,
      sortBy: 'deadline',
      sortOrder: 'asc',
    });

    expect(allSixteen).toBe(
      '?q=python&trackId=fullstack-ai&domain=AI%2FML&role=Developer&skill=Python%2CFastAPI&location=Bengaluru&workMode=On-site&opportunityType=Full-Time&compensationType=paid&duration=Full-Time&company=Launchpad&verificationStatus=Official+Source&page=2&pageSize=12&sortBy=deadline&sortOrder=asc',
    );

    // 119-char token followed by comma and another token: truncation at 120 must not leave trailing comma
    const token119 = 'a'.repeat(119);
    const normalizedBoundary = normalizeOpportunityQueryParams({
      skill: `${token119},React`,
    });
    expect(normalizedBoundary.skill).toBe(token119);
    expect(normalizedBoundary.skill?.endsWith(',')).toBe(false);
  });

  it('drops invalid enum values and invalid trackId slugs safely without throwing', () => {
    const normalized = normalizeOpportunityQueryParams({
      trackId: 'Invalid Track Slug!',
      workMode: 'Teleport' as never,
      opportunityType: 'Contract' as never,
      compensationType: 'crypto' as never,
      verificationStatus: 'Rumored' as never,
      sortBy: 'salary' as never,
      sortOrder: 'sideways' as never,
    });

    expect(normalized).toEqual({});
    expect(
      buildOpportunityQueryString({
        trackId: 'Bad Slug',
        workMode: 'Teleport' as never,
        sortBy: 'unknown' as never,
      }),
    ).toBe('');
  });

  it('handles null deadlines and missing optional fields safely during sample filtering and sorting', async () => {
    vi.spyOn(configModule, 'getRuntimeConfig').mockReturnValue({
      apiBaseUrl: '',
      useSampleData: true,
    });

    const deadlineSorted = await fetchOpportunitiesFeed({
      params: { sortBy: 'deadline', sortOrder: 'asc', page: 1, pageSize: 12 },
    });
    const lastItem = deadlineSorted.opportunities[deadlineSorted.opportunities.length - 1];
    expect(lastItem.applicationDeadline).toBeUndefined();

    const recentSorted = await fetchOpportunitiesFeed({
      params: { sortBy: 'recent', sortOrder: 'asc', page: 1, pageSize: 12 },
    });
    expect(recentSorted.opportunities.length).toBeGreaterThan(0);

    const relevanceSorted = await fetchOpportunitiesFeed({
      params: { q: 'React', sortBy: 'relevance', sortOrder: 'desc', page: 1, pageSize: 12 },
    });
    expect(relevanceSorted.opportunities.length).toBeGreaterThan(0);
  });
});
