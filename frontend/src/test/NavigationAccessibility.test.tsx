import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { Navbar } from '../components/layout/Navbar';

describe('Mobile drawer keyboard and focus accessibility', () => {
  it('manages Navbar mobile drawer aria attributes, focus, and Escape close', async () => {
    const user = userEvent.setup();

    const { container } = render(
      <MemoryRouter>
        <Navbar />
      </MemoryRouter>,
    );

    expect(container.querySelectorAll('a button, button a')).toHaveLength(0);

    const toggleBtn = screen.getByRole('button', { name: /open navigation menu/i });
    const drawer = document.getElementById('navbar-mobile-drawer');
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'false');
    expect(toggleBtn).toHaveAttribute('aria-controls', 'navbar-mobile-drawer');
    expect(drawer).toHaveAttribute('hidden');

    await user.click(toggleBtn);
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'true');
    expect(drawer).not.toHaveAttribute('hidden');

    // Focus should move inside the mobile drawer
    expect(drawer?.contains(document.activeElement)).toBe(true);

    await user.keyboard('{Escape}');
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'false');
    expect(drawer).toHaveAttribute('hidden');
    expect(document.activeElement).toBe(toggleBtn);
  });

  it('manages DashboardLayout mobile sidebar dialog, focus trap, and Escape restore', async () => {
    const user = userEvent.setup();
    const onSelectSection = vi.fn();

    render(
      <MemoryRouter>
        <DashboardLayout
          activeSection="overview"
          onSelectSection={onSelectSection}
          studentName="Aarav Mehta"
          studentMeta="Junior · CS"
          dataSourceLabel="Sample Data Mode"
        >
          <div>Workspace Body</div>
        </DashboardLayout>
      </MemoryRouter>,
    );

    const openBtn = screen.getByRole('button', { name: /open dashboard menu/i });
    const sidebar = document.getElementById('dashboard-sidebar');
    expect(openBtn).toHaveAttribute('aria-expanded', 'false');
    expect(openBtn).toHaveAttribute('aria-controls', 'dashboard-sidebar');
    expect(sidebar).not.toHaveAttribute('aria-modal', 'true');

    await user.click(openBtn);
    expect(openBtn).toHaveAttribute('aria-expanded', 'true');
    expect(sidebar).toHaveAttribute('role', 'dialog');
    expect(sidebar).toHaveAttribute('aria-modal', 'true');

    const closeBtn = screen.getByRole('button', { name: /close dashboard navigation/i });
    expect(document.activeElement).toBe(closeBtn);

    // Shift+Tab from first focusable in drawer should stay inside the sidebar
    await user.tab({ shift: true });
    expect(sidebar?.contains(document.activeElement)).toBe(true);

    // Escape closes sidebar and returns focus to open button
    await user.keyboard('{Escape}');
    expect(openBtn).toHaveAttribute('aria-expanded', 'false');
    expect(document.activeElement).toBe(openBtn);
  });
});
