import {
  ArrowLeft,
  Briefcase,
  CheckSquare,
  Compass,
  LayoutDashboard,
  Menu,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../ui/Badge';
import { BrandLogo } from './BrandLogo';

export type DashboardSectionKey =
  | 'overview'
  | 'matches'
  | 'skills'
  | 'roadmap'
  | 'opportunities';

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
];

export function DashboardLayout({
  activeSection,
  onSelectSection,
  studentName,
  studentMeta,
  dataSourceLabel,
  children,
}: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleSelect = (key: DashboardSectionKey) => {
    onSelectSection(key);
    setSidebarOpen(false);
  };

  return (
    <div className="cr-dash-shell">
      <div
        className={`cr-dash-backdrop ${sidebarOpen ? 'cr-dash-backdrop--open' : ''}`.trim()}
        onClick={() => setSidebarOpen(false)}
        aria-hidden="true"
      />

      <aside
        className={`cr-dash-sidebar ${sidebarOpen ? 'cr-dash-sidebar--open' : ''}`.trim()}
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
            type="button"
            className="cr-dash-mobile-btn"
            aria-label="Close sidebar"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="cr-dash-nav">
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              type="button"
              className="cr-dash-mobile-btn"
              aria-label="Open dashboard menu"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={18} />
            </button>
            <div>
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
