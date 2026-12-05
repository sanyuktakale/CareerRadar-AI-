import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { DashboardPage } from '../pages/DashboardPage';

describe('DashboardPage', () => {
  it('computes track-aware readiness and updates live when switching tracks and toggling milestones', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText(/welcome back, aarav mehta/i)).toBeInTheDocument();
    });

    expect(screen.getAllByText(/sample data mode/i).length).toBeGreaterThan(0);
    expect(
      screen.getByRole('heading', { name: /frontend software engineer intern/i }),
    ).toBeInTheDocument();

    // Frontend Engineering default: skills 87%, roadmap 25% => 68%
    expect(screen.getByText('68%')).toBeInTheDocument();
    expect(screen.getByText(/70% skills \(87%\) \+ 30% roadmap \(25%\)/i)).toBeInTheDocument();

    const trackSelect = screen.getByLabelText(/target track/i);
    await user.selectOptions(trackSelect, 'product-data');

    expect(
      screen.getByRole('heading', { name: /product analytics intern/i }),
    ).toBeInTheDocument();

    // Product & Data Analytics: skills 88%, roadmap 50% => 77%
    expect(screen.getByText('77%')).toBeInTheDocument();
    expect(screen.getByText(/70% skills \(88%\) \+ 30% roadmap \(50%\)/i)).toBeInTheDocument();

    const milestoneButton = screen.getByRole('button', {
      name: /build a cohort retention case study/i,
    });
    expect(milestoneButton).toHaveAttribute('aria-pressed', 'false');
    await user.click(milestoneButton);
    expect(milestoneButton).toHaveAttribute('aria-pressed', 'true');

    // Completing milestone raises roadmap from 50% to 100% => readiness 92%
    expect(screen.getByText('92%')).toBeInTheDocument();
    expect(screen.getByText(/70% skills \(88%\) \+ 30% roadmap \(100%\)/i)).toBeInTheDocument();
  });

  it('filters skill gaps and switches dashboard sections via sidebar navigation', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText(/skill gap analysis/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('tab', { name: /focus needed/i }));
    expect(screen.getByText(/frontend testing \(vitest \/ rtl\)/i)).toBeInTheDocument();
    expect(
      screen.queryByText(/react & component architecture/i),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^opportunities$/i }));
    expect(
      screen.getByRole('heading', { name: /internship & role readiness tracker/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: /recommended career matches/i }),
    ).not.toBeInTheDocument();
  });
});
