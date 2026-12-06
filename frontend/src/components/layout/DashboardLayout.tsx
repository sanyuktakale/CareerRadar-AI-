import {
  ArrowLeft,
  Briefcase,
  CheckSquare,
  Compass,
  Globe,
  LayoutDashboard,
  Menu,
  SlidersHorizontal,
  User,
  X,
} from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../ui/Badge';
import { BrandLogo } from './BrandLogo';

export type DashboardSectionKey =
  | 'overview'
  | 'matches'
  | 'skills'
  | 'roadmap'
  | 'opportunities'
  | 'opportunity-board'
  | 'profile';

interface DashboardLayoutProps {
  activeSection: DashboardSectionKey;
  onSelectSection: (section: DashboardSectionKey) => void;
  studentName: string;
  studentMeta: string;
  dataSourceLabel: string;
  children: ReactNode;
}

const NAV_ITEMS: Array<{
  key: DashboardSectionKey;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard },
  { key: 'matches', label: 'Career Matches', icon: Compass },
  { key: 'skills', label: 'Skill Gaps', icon: SlidersHorizontal },
  { key: 'roadmap', label: 'Learning Roadmap', icon: CheckSquare },
  { key: 'opportunities', label: 'Opportunities', icon: Briefcase },
  { key: 'opportunity-board', label: 'Opportunity Board', icon: Globe },
  { key: 'profile', label: 'Student Profile', icon: User },
];

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function DashboardLayout({
  activeSection,
  onSelectSection,
  studentName,
  studentMeta,
  dataSourceLabel,
  children,
}: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const openButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const sidebarRef = useRef<HTMLElement>(null);
  const shouldRestoreFocusRef = useRef(false);

  const closeSidebar = (restoreFocus = true) => {
    shouldRestoreFocusRef.current = restoreFocus;
    setSidebarOpen(false);
  };

  const handleSelect = (key: DashboardSectionKey) => {
    onSelectSection(key);
    if (sidebarOpen) {
      closeSidebar(true);
    }
  };

  useEffect(() => {
    if (sidebarOpen) {
      closeButtonRef.current?.focus();
    } else if (shouldRestoreFocusRef.current) {
      shouldRestoreFocusRef.current = false;
      openButtonRef.current?.focus();
    }
  }, [sidebarOpen]);

  useEffect(() => {
    if (!sidebarOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeSidebar(true);
        return;
      }

      if (event.key === 'Tab' && sidebarRef.current) {
        const focusable = Array.from(
          sidebarRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        ).filter((el) => el.offsetParent !== null || el === document.activeElement);

        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [sidebarOpen]);

  return (
    <div className="cr-dash-shell">
      <div
        className={`cr-dash-backdrop ${sidebarOpen ? 'cr-dash-backdrop--open' : ''}`.trim()}
        onClick={() => closeSidebar(true)}
        aria-hidden="true"
      />

      <aside
        id="dashboard-sidebar"
        ref={sidebarRef}
        className={`cr-dash-sidebar ${sidebarOpen ? 'cr-dash-sidebar--open' : ''}`.trim()}
        role={sidebarOpen ? 'dialog' : undefined}
        aria-modal={sidebarOpen ? true : undefined}
        aria-label="Dashboard navigation"
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
          }}
        >
          <BrandLogo />
          <button
            ref={closeButtonRef}
            type="button"
            className="cr-dash-mobile-btn"
            aria-label="Close dashboard navigation"
            onClick={() => closeSidebar(true)}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <nav className="cr-dash-nav" aria-label="Workspace sections">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.key;
            return (
              <button
                key={item.key}
                type="button"
                className={`cr-dash-nav__item ${
                  active ? 'cr-dash-nav__item--active' : ''
                }`.trim()}
                onClick={() => handleSelect(item.key)}
                aria-current={active ? 'page' : undefined}
              >
                <Icon size={18} aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div
          style={{
            borderTop: '1px solid var(--color-border)',
            paddingTop: 16,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{studentName}</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
              {studentMeta}
            </div>
          </div>

          <Link
            to="/"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: '0.85rem',
              fontWeight: 600,
              color: 'var(--color-primary)',
            }}
          >
            <ArrowLeft size={15} aria-hidden="true" />
            Back to Landing Page
          </Link>
        </div>
      </aside>

      <div className="cr-dash-main">
        <header className="cr-dash-topbar">
          <div className="cr-dash-topbar__leading">
            <button
              ref={openButtonRef}
              type="button"
              className="cr-dash-mobile-btn"
              aria-label="Open dashboard menu"
              aria-expanded={sidebarOpen}
              aria-controls="dashboard-sidebar"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={18} aria-hidden="true" />
            </button>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: '1rem', fontFamily: 'var(--font-display)' }}>
                Student Career Workspace
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                Track readiness, skill gaps, and next milestones
              </div>
            </div>
          </div>

          <Badge tone="info">{dataSourceLabel}</Badge>
        </header>

        <main className="cr-dash-content">{children}</main>
      </div>
    </div>
  );
}
