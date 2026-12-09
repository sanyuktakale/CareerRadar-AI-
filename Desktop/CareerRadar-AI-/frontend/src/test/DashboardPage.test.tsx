import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { SAMPLE_STUDENT_PROFILE_PAYLOAD } from '../data/sampleStudentProfile';
import { DashboardPage } from '../pages/DashboardPage';
import { saveStudentProfile } from '../services/profileService';

describe('DashboardPage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });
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

  it('displays synchronized student profile updates saved in Sample/Draft mode', async () => {
    await saveStudentProfile({
      ...SAMPLE_STUDENT_PROFILE_PAYLOAD.profile,
      fullName: 'Sanyukta Kale',
      major: 'Artificial Intelligence',
      academicStanding: 'Senior (4th Year)',
      targetTrackId: 'product-data',
      weeklyStudyHoursGoal: 15,
    });

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText(/welcome back, sanyukta kale/i)).toBeInTheDocument();
    });

    expect(screen.getByText(/senior \(4th year\) · artificial intelligence/i)).toBeInTheDocument();
    expect(screen.getByText(/sample weekly study log: 7 of 15 hours/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/target track/i)).toHaveValue('product-data');
    expect(
      screen.getByRole('heading', { name: /product analytics intern/i }),
    ).toBeInTheDocument();
  });
});
