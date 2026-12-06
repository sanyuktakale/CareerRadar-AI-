import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { ProfilePage } from '../pages/ProfilePage';

describe('StudentProfilePage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders student profile sections, ARIA attributes, validates invalid input, and saves updates', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /student profile & career preferences/i }),
      ).toBeInTheDocument();
    });

    const trackSelect = screen.getByLabelText(/primary careerradar track/i);
    expect(trackSelect).toHaveAttribute('aria-required', 'true');
    expect(trackSelect).toHaveAttribute('aria-invalid', 'false');
    expect(screen.getByRole('option', { name: /frontend engineering/i })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /product & data analytics/i })).toBeInTheDocument();

    // Verify targetTrackId error ID and aria-describedby when cleared/invalid
    fireEvent.change(trackSelect, { target: { value: '' } });
    fireEvent.blur(trackSelect);
    expect(trackSelect).toHaveAttribute('aria-invalid', 'true');
    expect(trackSelect).toHaveAttribute('aria-describedby', 'profile-target-track-error');
    expect(document.getElementById('profile-target-track-error')).toHaveTextContent(
      /select a target career track/i,
    );

    // Restore valid track before form save
    await user.selectOptions(trackSelect, 'frontend-eng');
    expect(trackSelect).toHaveAttribute('aria-invalid', 'false');

    const nameInput = screen.getByLabelText(/full name/i);
    const emailInput = screen.getByLabelText(/email address/i);

    await user.clear(nameInput);
    await user.clear(emailInput);
    await user.type(emailInput, 'bad-email');

    await user.click(screen.getByRole('button', { name: /save student profile/i }));

    expect(screen.getByText(/please review 2 validation issue/i)).toBeInTheDocument();
    expect(nameInput).toHaveAttribute('aria-invalid', 'true');
    expect(emailInput).toHaveAttribute('aria-invalid', 'true');
    expect(
      screen.getAllByText(/please enter your full name \(at least 2 characters\)/i),
    ).toHaveLength(2);
    expect(screen.getAllByText(/enter a valid email address/i)).toHaveLength(2);

    // Fix validation issues, add a technical skill, and verify case-insensitive role deduplication
    await user.type(nameInput, 'Sanyukta Kale');
    await user.clear(emailInput);
    await user.type(emailInput, 'sanyukta@university.edu');

    const skillInput = screen.getByLabelText(/add a technical skill/i);
    await user.type(skillInput, 'GraphQL{enter}');
    expect(screen.getByRole('button', { name: /remove graphql/i })).toBeInTheDocument();

    const customRoleInput = screen.getByLabelText(/add another target role title/i);
    await user.type(customRoleInput, 'frontend software engineer intern{enter}');
    expect(
      screen.queryByRole('button', { name: /remove frontend software engineer intern/i }),
    ).not.toBeInTheDocument();

    const fintechBtn = screen.getByRole('button', { name: /^fintech$/i });
    expect(fintechBtn).toHaveAttribute('aria-pressed', 'false');
    await user.click(fintechBtn);
    expect(fintechBtn).toHaveAttribute('aria-pressed', 'true');

    await user.click(screen.getByRole('button', { name: /save student profile/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/student profile saved locally in your browser/i),
      ).toBeInTheDocument();
    });
  });

  it('resets saved draft back to sample profile defaults', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByLabelText(/full name/i)).toHaveValue('Aarav Mehta');
    });

    const nameInput = screen.getByLabelText(/full name/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Custom Name');
    await user.click(screen.getByRole('button', { name: /save student profile/i }));

    await waitFor(() => {
      expect(screen.getByLabelText(/full name/i)).toHaveValue('Custom Name');
    });

    await user.click(screen.getByRole('button', { name: /reset to sample profile/i }));

    await waitFor(() => {
      expect(screen.getByLabelText(/full name/i)).toHaveValue('Aarav Mehta');
    });
  });
});
