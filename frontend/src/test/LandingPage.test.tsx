import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { LandingPage } from '../pages/LandingPage';

describe('LandingPage', () => {
  it('renders hero heading, features, and valid non-nested dashboard CTAs', () => {
    const { container } = render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('heading', { name: /turn career uncertainty into a clear radar/i }),
    ).toBeInTheDocument();

    expect(screen.getByText(/skill gap detection/i)).toBeInTheDocument();
    expect(screen.getByText(/ai role matching/i)).toBeInTheDocument();

    const heroCta = screen.getByRole('link', { name: /open student dashboard/i });
    expect(heroCta).toHaveAttribute('href', '/dashboard');

    const howItWorksLink = screen.getByRole('link', { name: /see how it works/i });
    expect(howItWorksLink).toHaveAttribute('href', '#how-it-works');

    // H2: No interactive <button> inside <a> or <a> inside <button>
    expect(container.querySelectorAll('a button, button a')).toHaveLength(0);

    // H3: Preview card reflects computed track readiness breakdown
    expect(screen.getAllByText('68%').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/skills 87% \(70%\) \+ roadmap 25% \(30%\)/i)).toBeInTheDocument();
  });
});
