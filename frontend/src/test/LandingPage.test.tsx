import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { LandingPage } from '../pages/LandingPage';

describe('LandingPage', () => {
  it('renders hero heading, features, and dashboard CTA', () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('heading', { name: /turn career uncertainty into a clear radar/i }),
    ).toBeInTheDocument();

    expect(screen.getByText(/skill gap detection/i)).toBeInTheDocument();
    expect(screen.getByText(/ai role matching/i)).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /open student dashboard/i }),
    ).toHaveAttribute('href', '/dashboard');
  });
});
