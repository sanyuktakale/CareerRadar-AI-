import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OpportunitiesPage } from '../pages/OpportunitiesPage';
import * as apiClientModule from '../services/apiClient';
import * as configModule from '../services/config';
import type { CareerTrackOption } from '../types/career';
import type {
  OpportunityFeedPayload,
  OpportunityQueryParams,
} from '../types/opportunity';

const MOCK_FEED: OpportunityFeedPayload = {
  meta: {
    source: 'sample',
    label: 'Sample Opportunity Feed',
    note: 'Mock opportunity feed for automated tests.',
    lastUpdated: 'Sample Snapshot',
  },
  opportunities: [
    {
      id: 'opp-1',
      trackId: 'frontend-eng',
      title: 'Frontend Engineer Intern',
      companyName: 'Northstar Cloud',
      location: 'San Francisco, CA',
      workMode: 'Hybrid',
      opportunityType: 'Internship',
      compensation: '$40 / hr',
      duration: '12 weeks',
      eligibility: 'BS CS juniors graduating 2027',
      applicationDeadline: '2027-02-15',
      sourceName: 'Northstar Careers',
      verificationStatus: 'Verified',
      applicationUrl: 'https://example.com/apply/northstar',
      readinessFit: 88,
      summary: 'Build accessible React UI workflows.',
      responsibilities: ['Develop React components', 'Write unit tests'],
      requiredSkills: ['React', 'TypeScript'],
    },
    {
      id: 'opp-2',
      trackId: 'fullstack-ai',
      title: 'Backend & AI Engineer',
      companyName: 'VectorPulse AI',
      location: 'Remote (US)',
      workMode: 'Remote',
      opportunityType: 'Full-Time',
      duration: 'Full-Time (New Grad)',
      eligibility: 'Class of 2026–2027 BS/MS CS',
      sourceName: 'VectorPulse Direct',
      verificationStatus: 'Official Source',
      applicationUrl: 'javascript:alert(1)',
      readinessFit: 79,
      summary: 'Build retrieval pipelines with FastAPI.',
      responsibilities: ['Scale FastAPI services'],
      requiredSkills: ['Python', 'FastAPI', 'SQL'],
    },
    {
      id: 'opp-3',
      trackId: 'product-data',
      title: 'Product Analytics Co-op',
      companyName: 'CivicMetric Labs',
      location: 'Chicago, IL',
      workMode: 'On-site',
      opportunityType: 'Co-op',
      compensation: '$30 / hr',
      duration: '6 months',
      eligibility: 'BS/MS Data Science students',
      applicationDeadline: '2027-03-01',
      sourceName: 'University Board',
      verificationStatus: 'Pending Verification',
      applicationUrl: 'https://example.com/apply/civicmetric',
      readinessFit: 85,
      summary: 'Analyze cohort retention metrics.',
      responsibilities: ['Build SQL retention queries'],
      requiredSkills: ['SQL', 'Experimentation'],
    },
  ],
};

describe('OpportunitiesPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('displays loading state, renders cards safely, filters results, paginates, and manages details modal accessibility', async () => {
    const user = userEvent.setup();

    let resolveFeed!: (payload: OpportunityFeedPayload) => void;
    const loadLiveOpportunities = vi.fn().mockImplementation(
      () =>
        new Promise<OpportunityFeedPayload>((resolve) => {
          resolveFeed = resolve;
        }),
    );

    render(
      <MemoryRouter>
        <OpportunitiesPage
          adapter={{ loadLiveOpportunities }}
          pageSize={2}
        />
      </MemoryRouter>,
    );

    expect(
      screen.getByText(/loading opportunity dashboard/i),
    ).toBeInTheDocument();

    resolveFeed(MOCK_FEED);

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /opportunity dashboard/i }),
      ).toBeInTheDocument();
    });

    // Does not fabricate a Save Opportunity button when backend does not support it
    expect(
      screen.queryByRole('button', { name: /save opportunity/i }),
    ).not.toBeInTheDocument();

    // Page 1 shows 2 of 3 items
    expect(screen.getByText(/northstar cloud/i)).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /frontend engineer intern/i }),
    ).toBeInTheDocument();
    expect(screen.getByText('$40 / hr')).toBeInTheDocument();
    expect(screen.getByText('2027-02-15')).toBeInTheDocument();
    expect(screen.getByText('Northstar Careers')).toBeInTheDocument();

    // First card has safe external Apply Now link
    const applyLink = screen.getByRole('link', { name: /apply now/i });
    expect(applyLink).toHaveAttribute('href', 'https://example.com/apply/northstar');
    expect(applyLink).toHaveAttribute('target', '_blank');

    // Second card has unsafe javascript: URL -> disabled unavailable button instead of Apply link
    expect(
      screen.getByRole('button', { name: /apply url unavailable/i }),
    ).toBeDisabled();

    // Open details modal for second card (missing compensation and deadline) and verify fallback values + Escape close + focus restoration
    const detailButtons = screen.getAllByRole('button', { name: /view details/i });
    await user.click(detailButtons[1]);

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(
      within(dialog).getByText(/not disclosed by employer/i),
    ).toBeInTheDocument();
    expect(within(dialog).getByText(/rolling until filled/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/scale fastapi services/i)).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(detailButtons[1]).toHaveFocus();

    // Pagination to page 2 shows 3rd card
    await user.click(screen.getByRole('button', { name: /^next$/i }));
    expect(
      screen.getByRole('heading', { name: /product analytics co-op/i }),
    ).toBeInTheDocument();

    // Search filter resets to page 1 cleanly
    const searchInput = screen.getByLabelText(/search opportunities/i);
    await user.type(searchInput, 'Northstar');
    expect(
      screen.getByRole('heading', { name: /frontend engineer intern/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: /product analytics co-op/i }),
    ).not.toBeInTheDocument();

    // Filter combination producing empty state -> Clear All Filters restores results
    await user.selectOptions(screen.getByLabelText(/work mode/i), 'Remote');
    expect(
      screen.getByRole('heading', { name: /no matching opportunities found/i }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /clear all filters/i }));
    expect(
      screen.getByRole('heading', { name: /frontend engineer intern/i }),
    ).toBeInTheDocument();
  });

  it('renders an error state and recovers when retrying', async () => {
    const user = userEvent.setup();
    const loadLiveOpportunities = vi
      .fn()
      .mockRejectedValueOnce(new Error('Feed temporarily unavailable'))
      .mockResolvedValueOnce(MOCK_FEED);

    render(
      <MemoryRouter>
        <OpportunitiesPage adapter={{ loadLiveOpportunities }} />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /opportunity dashboard unavailable/i }),
      ).toBeInTheDocument();
    });

    expect(screen.getByText(/feed temporarily unavailable/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /retry/i }));

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /opportunity dashboard/i }),
      ).toBeInTheDocument();
    });
  });

  it('traps keyboard focus inside OpportunityDetailsModal (Tab, Shift+Tab, Escape, focus return)', async () => {
    const user = userEvent.setup();
    const loadLiveOpportunities = vi.fn().mockResolvedValue(MOCK_FEED);

    render(
      <MemoryRouter>
        <OpportunitiesPage adapter={{ loadLiveOpportunities }} pageSize={2} />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /opportunity dashboard/i }),
      ).toBeInTheDocument();
    });

    // Verify KPI section uses responsive .cr-grid-4 class
    const kpiSection = screen.getByRole('region', {
      name: /opportunity feed summary/i,
    });
    expect(kpiSection).toHaveClass('cr-grid-4');

    // Open modal from first card (has safe Apply Now link)
    const detailButtons = screen.getAllByRole('button', { name: /view details/i });
    const triggerButton = detailButtons[0];
    await user.click(triggerButton);

    const dialog = screen.getByRole('dialog');
    const closeIconButton = within(dialog).getByRole('button', {
      name: /close opportunity details/i,
    });
    const footerCloseButton = within(dialog).getByRole('button', {
      name: /^close$/i,
    });
    const applyLink = within(dialog).getByRole('link', { name: /apply now/i });

    // 1. Modal opens and initial focus enters the modal
    expect(closeIconButton).toHaveFocus();

    // 2. Tab cycles forward through modal controls and wraps back to first
    await user.tab();
    expect(footerCloseButton).toHaveFocus();

    await user.tab();
    expect(applyLink).toHaveFocus();

    await user.tab();
    expect(closeIconButton).toHaveFocus();
    expect(dialog.contains(document.activeElement)).toBe(true);

    // 3. Shift+Tab cycles backward and wraps to last focusable control
    await user.tab({ shift: true });
    expect(applyLink).toHaveFocus();

    await user.tab({ shift: true });
    expect(footerCloseButton).toHaveFocus();

    // 4. Focus cannot escape the modal even if external focus attempt occurs
    const searchInput = screen.getByLabelText(/search opportunities/i);
    searchInput.focus();
    expect(dialog.contains(document.activeElement)).toBe(true);

    // 5. Escape closes the modal and 6. Focus returns to triggering element
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(triggerButton).toHaveFocus();
  });

  it('surfaces career tracks loading and error states with retry without hardcoded sample hints', async () => {
    const user = userEvent.setup();
    const loadLiveOpportunities = vi.fn().mockResolvedValue(MOCK_FEED);

    let resolveTracks!: (tracks: CareerTrackOption[]) => void;
    const loadLiveTracks = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise<CareerTrackOption[]>((resolve) => {
            resolveTracks = resolve;
          }),
      )
      .mockRejectedValueOnce(new Error('Tracks endpoint timed out'))
      .mockResolvedValueOnce([
        { id: 'frontend-eng', label: 'Frontend Engineering' },
        { id: 'fullstack-ai', label: 'Fullstack & AI' },
      ]);

    render(
      <MemoryRouter>
        <OpportunitiesPage
          adapter={{ loadLiveOpportunities }}
          tracksAdapter={{ loadLiveTracks }}
        />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /opportunity dashboard/i }),
      ).toBeInTheDocument();
    });

    // Loading state is surfaced while career tracks are pending
    expect(screen.getAllByText(/loading career tracks/i).length).toBeGreaterThan(0);
    expect(screen.getByLabelText(/career track/i)).toBeDisabled();
    expect(
      screen.queryByText(/alignment with sample career tracks/i),
    ).not.toBeInTheDocument();

    // Resolving tracks populates dropdown and updates KPI hint
    resolveTracks([
      { id: 'frontend-eng', label: 'Frontend Engineering' },
      { id: 'fullstack-ai', label: 'Fullstack & AI' },
    ]);

    await waitFor(() => {
      expect(screen.getByLabelText(/career track/i)).not.toBeDisabled();
    });
    expect(
      screen.getByRole('option', { name: 'Frontend Engineering' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/across 2 loaded career tracks/i),
    ).toBeInTheDocument();

    // Refresh fails tracks -> displays meaningful error alert and Retry Tracks button
    await user.click(screen.getByRole('button', { name: /refresh/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        /unable to load career tracks: tracks endpoint timed out/i,
      );
    });
    expect(screen.getByLabelText(/career track/i)).toBeDisabled();

    // Retry Tracks recovers cleanly
    await user.click(screen.getByRole('button', { name: /retry tracks/i }));

    await waitFor(() => {
      expect(screen.getByLabelText(/career track/i)).not.toBeDisabled();
    });
    expect(
      screen.queryByText(/unable to load career tracks/i),
    ).not.toBeInTheDocument();
  });

  it('computes Previous and Next pagination cleanly from effectivePage when page count shrinks', async () => {
    const user = userEvent.setup();
    const smallerFeed: OpportunityFeedPayload = {
      ...MOCK_FEED,
      opportunities: MOCK_FEED.opportunities.slice(0, 2),
      pagination: { page: 1, pageSize: 1, totalItems: 2, totalPages: 2 },
    };

    const loadLiveOpportunities = vi
      .fn()
      .mockResolvedValueOnce(MOCK_FEED)
      .mockResolvedValueOnce(smallerFeed);

    render(
      <MemoryRouter>
        <OpportunitiesPage adapter={{ loadLiveOpportunities }} pageSize={1} />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /opportunity dashboard/i }),
      ).toBeInTheDocument();
    });

    // Navigate to Page 3 of 3
    await user.click(screen.getByRole('button', { name: 'Page 3' }));
    expect(screen.getByRole('button', { name: 'Page 3' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('button', { name: /^next$/i })).toBeDisabled();

    // Refresh reduces total results to 2 pages -> effectivePage clamps to 2
    await user.click(screen.getByRole('button', { name: /refresh/i }));

    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Page 3' })).not.toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: 'Page 2' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('button', { name: /^next$/i })).toBeDisabled();

    // Previous uses effectivePage (2 -> 1), not stale currentPage (3 -> 2)
    await user.click(screen.getByRole('button', { name: /^previous$/i }));
    expect(screen.getByRole('button', { name: 'Page 1' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('button', { name: /^previous$/i })).toBeDisabled();
  });

  it('triggers fresh API requests for server-side pagination and filters, updates range, and avoids duplicate calls', async () => {
    const user = userEvent.setup();

    const page1Payload: OpportunityFeedPayload = {
      meta: {
        source: 'api',
        label: 'Live FastAPI Feed',
        note: 'Server-paginated results',
        lastUpdated: '2026-12-06',
      },
      opportunities: [MOCK_FEED.opportunities[0], MOCK_FEED.opportunities[1]],
      pagination: { page: 1, pageSize: 2, totalItems: 3, totalPages: 2 },
    };

    const page2Payload: OpportunityFeedPayload = {
      ...page1Payload,
      opportunities: [MOCK_FEED.opportunities[2]],
      pagination: { page: 2, pageSize: 2, totalItems: 3, totalPages: 2 },
    };

    const filteredRemotePayload: OpportunityFeedPayload = {
      ...page1Payload,
      opportunities: [MOCK_FEED.opportunities[1]],
      pagination: { page: 1, pageSize: 2, totalItems: 1, totalPages: 1 },
    };

    const loadLiveOpportunities = vi
      .fn<(signal?: AbortSignal, params?: OpportunityQueryParams) => Promise<OpportunityFeedPayload>>()
      .mockResolvedValueOnce(page1Payload)
      .mockResolvedValueOnce(page2Payload)
      .mockResolvedValueOnce(filteredRemotePayload)
      .mockResolvedValueOnce(page1Payload);

    render(
      <MemoryRouter>
        <OpportunitiesPage adapter={{ loadLiveOpportunities }} pageSize={2} />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /frontend engineer intern/i }),
      ).toBeInTheDocument();
    });

    // Initial mount made exactly 1 call (no duplicate fetch after detecting server pagination)
    expect(loadLiveOpportunities).toHaveBeenCalledTimes(1);
    expect(
      screen.getByText((_, node) => node?.textContent === 'Showing 1–2 of 3 opportunities'),
    ).toBeInTheDocument();

    // Clicking already active Page 1 triggers no extra API call
    await user.click(screen.getByRole('button', { name: 'Page 1' }));
    expect(loadLiveOpportunities).toHaveBeenCalledTimes(1);

    // Clicking Page 2 triggers a fresh API fetch and renders Page 2 cards + range
    await user.click(screen.getByRole('button', { name: 'Page 2' }));

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /product analytics co-op/i }),
      ).toBeInTheDocument();
    });

    expect(loadLiveOpportunities).toHaveBeenCalledTimes(2);
    expect(loadLiveOpportunities.mock.calls[1][1]).toEqual({
      page: 2,
      pageSize: 2,
    });
    expect(
      screen.queryByRole('heading', { name: /frontend engineer intern/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText((_, node) => node?.textContent === 'Showing 3–3 of 3 opportunities'),
    ).toBeInTheDocument();

    // Applying Work Mode filter while on Page 2 resets page to 1 and triggers API fetch
    await user.selectOptions(screen.getByLabelText(/work mode/i), 'Remote');

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /backend & ai engineer/i }),
      ).toBeInTheDocument();
    });

    expect(loadLiveOpportunities).toHaveBeenCalledTimes(3);
    expect(loadLiveOpportunities.mock.calls[2][1]).toEqual({
      workMode: 'Remote',
      page: 1,
      pageSize: 2,
    });
    expect(
      screen.getByText((_, node) => node?.textContent === 'Showing 1–1 of 1 opportunities'),
    ).toBeInTheDocument();

    // Resetting filters keeps server pagination active and fetches unfiltered Page 1
    await user.click(screen.getByRole('button', { name: /reset filters/i }));

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /frontend engineer intern/i }),
      ).toBeInTheDocument();
    });

    expect(loadLiveOpportunities).toHaveBeenCalledTimes(4);
    expect(loadLiveOpportunities.mock.calls[3][1]).toEqual({
      page: 1,
      pageSize: 2,
    });
  });

  it('prevents stale server-pagination responses from overwriting newer filter/page results', async () => {
    const user = userEvent.setup();

    const page1Payload: OpportunityFeedPayload = {
      meta: {
        source: 'api',
        label: 'Live FastAPI Feed',
        note: 'Server-paginated results',
        lastUpdated: '2026-12-06',
      },
      opportunities: [MOCK_FEED.opportunities[0], MOCK_FEED.opportunities[1]],
      pagination: { page: 1, pageSize: 2, totalItems: 3, totalPages: 2 },
    };

    const stalePage2Payload: OpportunityFeedPayload = {
      ...page1Payload,
      opportunities: [MOCK_FEED.opportunities[2]],
      pagination: { page: 2, pageSize: 2, totalItems: 3, totalPages: 2 },
    };

    const newerFilterPayload: OpportunityFeedPayload = {
      ...page1Payload,
      opportunities: [MOCK_FEED.opportunities[0]],
      pagination: { page: 1, pageSize: 2, totalItems: 1, totalPages: 1 },
    };

    let resolveSlowPage2!: (value: OpportunityFeedPayload) => void;
    let slowPage2Signal: AbortSignal | undefined;

    const loadLiveOpportunities = vi
      .fn<(signal?: AbortSignal, params?: OpportunityQueryParams) => Promise<OpportunityFeedPayload>>()
      .mockResolvedValueOnce(page1Payload)
      .mockImplementationOnce(
        (signal) =>
          new Promise<OpportunityFeedPayload>((resolve) => {
            slowPage2Signal = signal;
            resolveSlowPage2 = resolve;
          }),
      )
      .mockResolvedValueOnce(newerFilterPayload);

    render(
      <MemoryRouter>
        <OpportunitiesPage adapter={{ loadLiveOpportunities }} pageSize={2} />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /frontend engineer intern/i }),
      ).toBeInTheDocument();
    });

    // Trigger slow Page 2 fetch
    await user.click(screen.getByRole('button', { name: 'Page 2' }));
    expect(loadLiveOpportunities).toHaveBeenCalledTimes(2);

    // Before Page 2 finishes, user switches Work Mode filter -> aborts Page 2 and triggers newer request
    await user.selectOptions(screen.getByLabelText(/work mode/i), 'Hybrid');

    await waitFor(() => {
      expect(loadLiveOpportunities).toHaveBeenCalledTimes(3);
    });
    expect(slowPage2Signal?.aborted).toBe(true);
    expect(
      screen.getByRole('heading', { name: /frontend engineer intern/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByText((_, node) => node?.textContent === 'Showing 1–1 of 1 opportunities'),
    ).toBeInTheDocument();

    // Even if stale Page 2 promise resolves late, newer filtered results remain displayed
    await act(async () => {
      resolveSlowPage2(stalePage2Payload);
    });

    expect(
      screen.getByRole('heading', { name: /frontend engineer intern/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: /product analytics co-op/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText((_, node) => node?.textContent === 'Showing 1–1 of 1 opportunities'),
    ).toBeInTheDocument();
  });

  it('supports combined advanced filters, skill tags, Apply Filters, removable active chips, Clear All, and empty results', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <OpportunitiesPage pageSize={12} />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /opportunity dashboard/i }),
      ).toBeInTheDocument();
    });

    // All 9 sample opportunities load initially
    expect(
      screen.getByText((_, node) => node?.textContent === 'Showing 1–9 of 9 opportunities'),
    ).toBeInTheDocument();

    // Filter by Domain (AI/ML) + Company + Skill tag, then Apply Filters
    await user.selectOptions(screen.getByLabelText(/^domain$/i), 'AI/ML');
    await user.type(screen.getByLabelText(/^company$/i), 'Launchpad');
    await user.type(screen.getByLabelText(/^skills$/i), 'FastAPI');
    await user.click(screen.getByRole('button', { name: /add skill/i }));
    await user.click(screen.getByRole('button', { name: /apply filters/i }));

    expect(
      screen.getByRole('heading', { name: /junior applied ai\/ml developer/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: /frontend software engineer intern/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText((_, node) => node?.textContent === 'Showing 1–1 of 1 opportunities'),
    ).toBeInTheDocument();

    // Selected filters bar shows active chips; remove individual chips cleanly
    expect(screen.getByText(/selected filters \(3\):/i)).toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: /remove company: launchpad/i }),
    );
    await user.click(
      screen.getByRole('button', { name: /remove domain: ai\/ml/i }),
    );

    // Remaining skill=FastAPI now matches both SignalMesh (GenAI) and Launchpad (AI/ML)
    expect(
      screen.getByRole('heading', { name: /full-stack ai engineering intern/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /junior applied ai\/ml developer/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByText((_, node) => node?.textContent === 'Showing 1–2 of 2 opportunities'),
    ).toBeInTheDocument();

    // Test Compensation = Not disclosed and Unpaid filters
    await user.selectOptions(
      screen.getByLabelText(/^compensation type$/i),
      'not-disclosed',
    );
    await user.click(screen.getByRole('button', { name: /apply filters/i }));
    expect(
      screen.getByRole('heading', { name: /no matching opportunities found/i }),
    ).toBeInTheDocument();

    // Clear All restores all 9 opportunities
    await user.click(screen.getByRole('button', { name: /^clear all$/i }));
    expect(
      screen.getByText((_, node) => node?.textContent === 'Showing 1–9 of 9 opportunities'),
    ).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/^compensation type$/i), 'unpaid');
    await user.click(screen.getByRole('button', { name: /apply filters/i }));
    expect(
      screen.getByRole('heading', { name: /product analytics & data science intern/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByText((_, node) => node?.textContent === 'Showing 1–1 of 1 opportunities'),
    ).toBeInTheDocument();
  });

  it('hydrates filters from URL params and sends documented query params when Apply Filters triggers live API search', async () => {
    const user = userEvent.setup();

    const apiResponse: OpportunityFeedPayload = {
      meta: {
        source: 'api',
        label: 'FastAPI Opportunity Search',
        note: 'Server filtered response.',
        lastUpdated: '2026-12-06T12:00:00Z',
      },
      opportunities: [
        {
          ...MOCK_FEED.opportunities[0],
          domain: 'Software Development',
        },
      ],
      pagination: { page: 1, pageSize: 4, totalItems: 6, totalPages: 2 },
    };

    const secondApiResponse: OpportunityFeedPayload = {
      ...apiResponse,
      opportunities: [MOCK_FEED.opportunities[1]],
      pagination: { page: 1, pageSize: 4, totalItems: 1, totalPages: 1 },
    };

    const loadLiveOpportunities = vi
      .fn<
        (
          signal?: AbortSignal,
          params?: OpportunityQueryParams,
        ) => Promise<OpportunityFeedPayload>
      >()
      .mockResolvedValueOnce(apiResponse)
      .mockResolvedValueOnce(secondApiResponse);

    render(
      <MemoryRouter
        initialEntries={['/opportunities?domain=Software%20Development&company=Northstar']}
      >
        <OpportunitiesPage adapter={{ loadLiveOpportunities }} pageSize={4} />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /frontend engineer intern/i }),
      ).toBeInTheDocument();
    });

    // Hydrated initial values match URL query params
    expect(screen.getByLabelText(/^domain$/i)).toHaveValue('Software Development');
    expect(screen.getByLabelText(/^company$/i)).toHaveValue('Northstar');
    expect(loadLiveOpportunities.mock.calls[0][1]).toEqual({
      domain: 'Software Development',
      company: 'Northstar',
      page: 1,
      pageSize: 4,
    });

    // Add Location, Role, Duration, Skill, Sort By, Sort Order then click Apply Filters once
    await user.type(screen.getByLabelText(/^location$/i), 'Remote');
    await user.type(screen.getByLabelText(/job role/i), 'AI Engineer');
    await user.selectOptions(screen.getByLabelText(/internship duration/i), 'Full-Time');
    await user.click(screen.getByRole('button', { name: 'Python' }));
    await user.selectOptions(screen.getByLabelText(/^sort by$/i), 'deadline');
    await user.selectOptions(screen.getByLabelText(/^sort order$/i), 'asc');
    // Draft edits do NOT trigger premature API requests before Apply Filters
    expect(loadLiveOpportunities).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /apply filters/i }));

    await waitFor(() => {
      expect(loadLiveOpportunities).toHaveBeenCalledTimes(2);
    });

    expect(loadLiveOpportunities.mock.calls[1][1]).toEqual({
      domain: 'Software Development',
      company: 'Northstar',
      location: 'Remote',
      role: 'AI Engineer',
      duration: 'Full-Time',
      skill: 'Python',
      sortBy: 'deadline',
      sortOrder: 'asc',
      page: 1,
      pageSize: 4,
    });
    expect(
      screen.getByRole('heading', { name: /backend & ai engineer/i }),
    ).toBeInTheDocument();
  });

  it('dispatches server GET requests in live apiRequest mode and when totalItems <= pageSize without premature draft requests', async () => {
    const user = userEvent.setup();

    // Case A: meta.source === 'api' with totalItems (2) <= pageSize (4)
    const smallLivePage: OpportunityFeedPayload = {
      meta: {
        source: 'api',
        label: 'FastAPI Opportunity Search',
        note: 'Live API results.',
        lastUpdated: '2026-12-09T10:00:00Z',
      },
      opportunities: [MOCK_FEED.opportunities[0], MOCK_FEED.opportunities[1]],
      pagination: { page: 1, pageSize: 4, totalItems: 2, totalPages: 1 },
    };

    const filteredLivePage: OpportunityFeedPayload = {
      ...smallLivePage,
      opportunities: [MOCK_FEED.opportunities[2]],
      pagination: { page: 1, pageSize: 4, totalItems: 1, totalPages: 1 },
    };

    const resetLivePage: OpportunityFeedPayload = smallLivePage;

    const loadLiveOpportunities = vi
      .fn<
        (
          signal?: AbortSignal,
          params?: OpportunityQueryParams,
        ) => Promise<OpportunityFeedPayload>
      >()
      .mockResolvedValueOnce(smallLivePage)
      .mockResolvedValueOnce(filteredLivePage)
      .mockResolvedValueOnce(resetLivePage);

    const { unmount } = render(
      <MemoryRouter>
        <OpportunitiesPage adapter={{ loadLiveOpportunities }} pageSize={4} />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /frontend engineer intern/i }),
      ).toBeInTheDocument();
    });
    expect(loadLiveOpportunities).toHaveBeenCalledTimes(1);

    // Edit draft filters + sort controls; no request fires before clicking Apply Filters
    await user.selectOptions(screen.getByLabelText(/^domain$/i), 'Data Science');
    await user.type(screen.getByLabelText(/job role/i), 'Analytics');
    await user.type(screen.getByLabelText(/^location$/i), 'Chicago');
    await user.selectOptions(screen.getByLabelText(/^compensation type$/i), 'paid');
    await user.selectOptions(screen.getByLabelText(/internship duration/i), '6 months');
    await user.type(screen.getByLabelText(/^company$/i), 'CivicMetric');
    await user.type(screen.getByLabelText(/^skills$/i), 'SQL');
    await user.click(screen.getByRole('button', { name: /add skill/i }));
    await user.selectOptions(screen.getByLabelText(/^sort by$/i), 'readinessFit');
    await user.selectOptions(screen.getByLabelText(/^sort order$/i), 'asc');

    expect(loadLiveOpportunities).toHaveBeenCalledTimes(1);

    // Apply Filters dispatches a server query even though totalItems (2) <= pageSize (4)
    await user.click(screen.getByRole('button', { name: /apply filters/i }));

    await waitFor(() => {
      expect(loadLiveOpportunities).toHaveBeenCalledTimes(2);
    });
    expect(loadLiveOpportunities.mock.calls[1][1]).toEqual({
      domain: 'Data Science',
      role: 'Analytics',
      skill: 'SQL',
      location: 'Chicago',
      compensationType: 'paid',
      duration: '6 months',
      company: 'CivicMetric',
      sortBy: 'readinessFit',
      sortOrder: 'asc',
      page: 1,
      pageSize: 4,
    });
    expect(
      screen.getByRole('heading', { name: /product analytics co-op/i }),
    ).toBeInTheDocument();

    // Clear All resets all 9 fields + sorting and dispatches clean server GET
    await user.click(screen.getByRole('button', { name: /^clear all$/i }));

    await waitFor(() => {
      expect(loadLiveOpportunities).toHaveBeenCalledTimes(3);
    });
    expect(loadLiveOpportunities.mock.calls[2][1]).toEqual({
      page: 1,
      pageSize: 4,
    });
    expect(screen.getByLabelText(/^domain$/i)).toHaveValue('all');
    expect(screen.getByLabelText(/job role/i)).toHaveValue('');
    expect(screen.getByLabelText(/^location$/i)).toHaveValue('');
    expect(screen.getByLabelText(/^compensation type$/i)).toHaveValue('all');
    expect(screen.getByLabelText(/internship duration/i)).toHaveValue('all');
    expect(screen.getByLabelText(/^company$/i)).toHaveValue('');
    expect(screen.getByLabelText(/^sort by$/i)).toHaveValue('relevance');
    expect(screen.getByLabelText(/^sort order$/i)).toHaveValue('desc');

    unmount();

    // Case B: Default apiRequest live mode (VITE_USE_SAMPLE_DATA=false + apiBaseUrl) with totalItems <= pageSize
    vi.spyOn(configModule, 'getRuntimeConfig').mockReturnValue({
      apiBaseUrl: 'http://127.0.0.1:8000',
      useSampleData: false,
    });

    const apiRequestSpy = vi
      .spyOn(apiClientModule, 'apiRequest')
      .mockImplementation(async (path: string) => {
        if (path === '/api/v1/tracks') {
          return [{ id: 'frontend-eng', label: 'Frontend Engineering' }];
        }
        return {
          meta: {
            source: 'sample',
            label: 'Sample Opportunity Catalog',
            note: 'DB starter rows.',
            lastUpdated: '2026-12-09T10:00:00Z',
          },
          opportunities: [MOCK_FEED.opportunities[0]],
          pagination: { page: 1, pageSize: 12, totalItems: 1, totalPages: 1 },
        };
      });

    render(
      <MemoryRouter>
        <OpportunitiesPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /frontend engineer intern/i }),
      ).toBeInTheDocument();
    });

    await user.selectOptions(screen.getByLabelText(/^domain$/i), 'AI/ML');
    await user.click(screen.getByRole('button', { name: /apply filters/i }));

    await waitFor(() => {
      expect(apiRequestSpy).toHaveBeenCalledWith(
        '/api/v1/opportunities?domain=AI%2FML&page=1&pageSize=12',
        expect.objectContaining({ signal: expect.any(AbortSignal) }),
      );
    });
  });

  it('verifies every individual filter, sample sorting direction, pagination reset on Apply Filters, and sample-mode isolation', async () => {
    const user = userEvent.setup();
    vi.spyOn(configModule, 'getRuntimeConfig').mockReturnValue({
      apiBaseUrl: '',
      useSampleData: true,
    });
    const apiRequestSpy = vi.spyOn(apiClientModule, 'apiRequest');

    render(
      <MemoryRouter>
        <OpportunitiesPage pageSize={4} />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(
        screen.getByText((_, node) => node?.textContent === 'Showing 1–4 of 9 opportunities'),
      ).toBeInTheDocument();
    });

    // Advance to Page 2 first, then apply a multi-page filter -> pagination resets to Page 1 cleanly
    await user.click(screen.getByRole('button', { name: 'Page 2' }));
    expect(screen.getByRole('button', { name: 'Page 2' })).toHaveAttribute(
      'aria-current',
      'page',
    );

    await user.selectOptions(screen.getByLabelText(/^compensation type$/i), 'paid');
    await user.click(screen.getByRole('button', { name: /apply filters/i }));
    expect(screen.getByRole('button', { name: 'Page 1' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(
      screen.getByText((_, node) => node?.textContent === 'Showing 1–4 of 7 opportunities'),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^clear all$/i }));

    // Individual filter checks (resetting between each)
    // 1. Track
    await user.selectOptions(screen.getByLabelText(/career track/i), 'product-data');
    expect(
      screen.getByText((_, node) => node?.textContent === 'Showing 1–2 of 2 opportunities'),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^clear all$/i }));

    // 2. Opportunity Type
    await user.selectOptions(screen.getByLabelText(/opportunity type/i), 'Co-op');
    expect(
      screen.getByRole('heading', { name: /associate product software co-op/i }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^clear all$/i }));

    // 3. Verification Status
    await user.selectOptions(
      screen.getByLabelText(/verification status/i),
      'Pending Verification',
    );
    expect(
      screen.getByRole('heading', { name: /associate product software co-op/i }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^clear all$/i }));

    // 4. Job Role + Apply Filters resets Page 2 -> Page 1 cleanly
    await user.click(screen.getByRole('button', { name: 'Page 2' }));
    await user.type(screen.getByLabelText(/job role/i), 'Accessibility');
    await user.click(screen.getByRole('button', { name: /apply filters/i }));
    expect(
      screen.getByRole('heading', { name: /frontend accessibility & qa intern/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByText((_, node) => node?.textContent === 'Showing 1–1 of 1 opportunities'),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^clear all$/i }));

    // 5. Location
    await user.type(screen.getByLabelText(/^location$/i), 'Seattle');
    await user.click(screen.getByRole('button', { name: /apply filters/i }));
    expect(
      screen.getByRole('heading', { name: /frontend accessibility & qa intern/i }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^clear all$/i }));

    // 6. Duration
    await user.selectOptions(screen.getByLabelText(/internship duration/i), '16 weeks');
    await user.click(screen.getByRole('button', { name: /apply filters/i }));
    expect(
      screen.getByRole('heading', { name: /business intelligence apprentice/i }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^clear all$/i }));

    // 7. Compensation Type (paid)
    await user.selectOptions(screen.getByLabelText(/^compensation type$/i), 'paid');
    await user.click(screen.getByRole('button', { name: /apply filters/i }));
    expect(
      screen.getByText((_, node) => node?.textContent === 'Showing 1–4 of 7 opportunities'),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^clear all$/i }));

    // 8. Sorting by readinessFit ascending vs descending in sample mode
    await user.selectOptions(screen.getByLabelText(/^sort by$/i), 'readinessFit');
    await user.selectOptions(screen.getByLabelText(/^sort order$/i), 'asc');
    await user.click(screen.getByRole('button', { name: /apply filters/i }));

    const ascTitles = screen
      .getAllByRole('heading', { level: 3 })
      .map((h) => h.textContent);
    expect(ascTitles[0]).toMatch(/associate product software co-op/i); // readinessFit 72

    await user.selectOptions(screen.getByLabelText(/^sort order$/i), 'desc');
    await user.click(screen.getByRole('button', { name: /apply filters/i }));

    const descTitles = screen
      .getAllByRole('heading', { level: 3 })
      .map((h) => h.textContent);
    expect(descTitles[0]).toMatch(/frontend software engineer intern/i); // readinessFit 86

    // Sample/client mode never dispatches live backend API requests
    expect(apiRequestSpy).not.toHaveBeenCalled();
  });

  it('keeps draft filters separate from URL and supports browser Back and Forward navigation', async () => {
    const user = userEvent.setup();

    function NavigationHarness() {
      const navigate = useNavigate();
      const location = useLocation();
      return (
        <>
          <div data-testid="current-search">{location.search}</div>
          <button type="button" onClick={() => navigate(-1)}>
            Browser Back
          </button>
          <button type="button" onClick={() => navigate(1)}>
            Browser Forward
          </button>
          <OpportunitiesPage pageSize={12} />
        </>
      );
    }

    render(
      <MemoryRouter initialEntries={['/opportunities']}>
        <NavigationHarness />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(
        screen.getByText((_, node) => node?.textContent === 'Showing 1–9 of 9 opportunities'),
      ).toBeInTheDocument();
    });

    // Editing draft filters must NOT change URL before Apply Filters
    await user.selectOptions(screen.getByLabelText(/^domain$/i), 'AI/ML');
    await user.type(screen.getByLabelText(/^company$/i), 'Launchpad');
    expect(screen.getByTestId('current-search')).toHaveTextContent('');

    // Clicking Apply Filters syncs URL and pushes history entry
    await user.click(screen.getByRole('button', { name: /apply filters/i }));
    expect(screen.getByTestId('current-search')).toHaveTextContent(
      '?domain=AI%2FML&company=Launchpad',
    );
    expect(
      screen.getByRole('heading', { name: /junior applied ai\/ml developer/i }),
    ).toBeInTheDocument();

    // Browser Back restores unfiltered state without URL overwrite loops
    await user.click(screen.getByRole('button', { name: /browser back/i }));
    await waitFor(() => {
      expect(screen.getByTestId('current-search')).toHaveTextContent('');
    });
    expect(
      screen.getByText((_, node) => node?.textContent === 'Showing 1–9 of 9 opportunities'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/^domain$/i)).toHaveValue('all');
    expect(screen.getByLabelText(/^company$/i)).toHaveValue('');

    // Browser Forward restores ?domain=AI%2FML&company=Launchpad cleanly
    await user.click(screen.getByRole('button', { name: /browser forward/i }));
    await waitFor(() => {
      expect(screen.getByTestId('current-search')).toHaveTextContent(
        '?domain=AI%2FML&company=Launchpad',
      );
    });
    expect(
      screen.getByText((_, node) => node?.textContent === 'Showing 1–1 of 1 opportunities'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/^domain$/i)).toHaveValue('AI/ML');
    expect(screen.getByLabelText(/^company$/i)).toHaveValue('Launchpad');
  });

  it('activates live server querying even when totalItems (5) <= allOpportunities.length (12)', async () => {
    const user = userEvent.setup();

    const twelveItems = Array.from({ length: 12 }, (_, idx) => ({
      ...MOCK_FEED.opportunities[idx % MOCK_FEED.opportunities.length],
      id: `opp-live-${idx + 1}`,
      title: `Live Role ${idx + 1}`,
      domain: 'Software Development',
    }));

    const initialLivePayload: OpportunityFeedPayload = {
      meta: {
        source: 'api',
        label: 'FastAPI Opportunity Search',
        note: 'Live backend results.',
        lastUpdated: '2026-12-09T12:00:00Z',
      },
      opportunities: twelveItems,
      // Explicitly reproduce the reported edge case: totalItems (5) <= opportunities.length (12)
      pagination: { page: 1, pageSize: 12, totalItems: 5, totalPages: 1 },
    };

    const filteredLivePayload: OpportunityFeedPayload = {
      ...initialLivePayload,
      opportunities: [
        {
          ...MOCK_FEED.opportunities[0],
          id: 'opp-live-filtered',
          title: 'Matched Server Role',
          domain: 'GenAI',
        },
      ],
      pagination: { page: 1, pageSize: 12, totalItems: 1, totalPages: 1 },
    };

    const loadLiveOpportunities = vi
      .fn<
        (
          signal?: AbortSignal,
          params?: OpportunityQueryParams,
        ) => Promise<OpportunityFeedPayload>
      >()
      .mockResolvedValueOnce(initialLivePayload)
      .mockResolvedValueOnce(filteredLivePayload);

    render(
      <MemoryRouter>
        <OpportunitiesPage adapter={{ loadLiveOpportunities }} pageSize={12} />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Live Role 1' })).toBeInTheDocument();
    });
    expect(loadLiveOpportunities).toHaveBeenCalledTimes(1);

    await user.selectOptions(screen.getByLabelText(/^domain$/i), 'GenAI');
    await user.click(screen.getByRole('button', { name: /apply filters/i }));

    await waitFor(() => {
      expect(loadLiveOpportunities).toHaveBeenCalledTimes(2);
    });
    expect(loadLiveOpportunities.mock.calls[1][1]).toEqual({
      domain: 'GenAI',
      page: 1,
      pageSize: 12,
    });
    expect(
      screen.getByRole('heading', { name: 'Matched Server Role' }),
    ).toBeInTheDocument();
  });
});
