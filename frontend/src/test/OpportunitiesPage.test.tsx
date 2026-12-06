import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { OpportunitiesPage } from '../pages/OpportunitiesPage';
import type { OpportunityFeedPayload } from '../types/opportunity';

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
});
