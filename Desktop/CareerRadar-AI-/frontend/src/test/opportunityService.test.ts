import { afterEach, describe, expect, it, vi } from 'vitest';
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
    vi.unstubAllGlobals();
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

  it('supports an injected live opportunities adapter and normalizes source metadata', async () => {
    const mockPayload: OpportunityFeedPayload = {
      meta: {
        source: 'sample',
        label: 'FastAPI Opportunities',
        note: 'Mock live response.',
        lastUpdated: '2026-12-06',
      },
      opportunities: [],
    };

    const loadLiveOpportunities = vi.fn().mockResolvedValue(mockPayload);
    const controller = new AbortController();

    const result = await fetchOpportunitiesFeed({
      signal: controller.signal,
      loadLiveOpportunities,
    });

    expect(loadLiveOpportunities).toHaveBeenCalledWith(controller.signal);
    expect(result.meta.source).toBe('api');
  });

  it('throws ABORTED if called with an already-aborted signal', async () => {
    const controller = new AbortController();
    controller.abort();

    await expect(
      fetchOpportunitiesFeed({ signal: controller.signal }),
    ).rejects.toMatchObject({ code: 'ABORTED' });
  });

  it('queries GET /api/v1/opportunities with serialized params in live mode', async () => {
    vi.spyOn(configModule, 'getRuntimeConfig').mockReturnValue({
      apiBaseUrl: 'http://127.0.0.1:8000',
      useSampleData: false,
    });
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          meta: {
            source: 'sample',
            label: 'Sample Opportunity Catalog',
            note: 'Serving starter listings.',
            lastUpdated: '2026-12-09T00:00:00Z',
          },
          opportunities: [],
          pagination: {
            page: 1,
            pageSize: 4,
            totalItems: 0,
            totalPages: 1,
          },
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const result = await fetchOpportunitiesFeed({
      params: { q: 'React', page: 1, pageSize: 4 },
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toBe(
      'http://127.0.0.1:8000/api/v1/opportunities?q=React&page=1&pageSize=4',
    );
    expect(result.pagination?.totalPages).toBe(1);
  });

  it('normalizes and serializes documented query parameters and pagination bounds', async () => {
    expect(
      normalizeOpportunityQueryParams({
        q: '  react  ',
        trackId: 'all',
        workMode: 'Remote',
        page: 0,
        pageSize: 100,
      }),
    ).toEqual({
      q: 'react',
      workMode: 'Remote',
      page: 1,
      pageSize: 50,
    });

    expect(
      buildOpportunityQueryString({
        q: 'frontend',
        trackId: 'frontend-eng',
        workMode: 'Hybrid',
        opportunityType: 'Internship',
        verificationStatus: 'Verified',
        page: 2,
        pageSize: 12,
      }),
    ).toBe(
      '?q=frontend&trackId=frontend-eng&workMode=Hybrid&opportunityType=Internship&verificationStatus=Verified&page=2&pageSize=12',
    );

    const loadLiveOpportunities = vi.fn().mockResolvedValue({
      meta: {
        source: 'api',
        label: 'FastAPI Opportunities',
        note: 'Live API',
        lastUpdated: '2026-12-06',
      },
      opportunities: [],
    });

    const controller = new AbortController();
    const result = await fetchOpportunitiesFeed({
      signal: controller.signal,
      params: { q: '  React  ', page: 2, pageSize: 10 },
      loadLiveOpportunities,
    });

    expect(loadLiveOpportunities).toHaveBeenCalledWith(controller.signal, {
      q: 'React',
      page: 2,
      pageSize: 10,
    });
    expect(result.pagination).toEqual({
      page: 1,
      pageSize: 10,
      totalItems: 0,
      totalPages: 1,
    });
  });

  it('applies documented filter and pagination params in sample mode and returns pagination metadata', async () => {
    vi.spyOn(configModule, 'getRuntimeConfig').mockReturnValue({
      apiBaseUrl: '',
      useSampleData: true,
    });

    const result = await fetchOpportunitiesFeed({
      params: {
        trackId: 'frontend-eng',
        page: 1,
        pageSize: 2,
      },
    });

    expect(result.opportunities.length).toBeLessThanOrEqual(2);
    expect(
      result.opportunities.every((item) => item.trackId === 'frontend-eng'),
    ).toBe(true);
    expect(result.pagination).toBeDefined();
    expect(result.pagination?.page).toBe(1);
    expect(result.pagination?.pageSize).toBe(2);
    expect(result.pagination?.totalItems).toBeGreaterThanOrEqual(
      result.opportunities.length,
    );
  });
});
