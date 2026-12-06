import { Link } from 'react-router-dom';
import { BrandLogo } from './BrandLogo';

export function Footer() {
  return (
    <footer className="cr-footer">
      <div className="container cr-footer__inner">
        <div>
          <BrandLogo />
          <p style={{ marginTop: 8, color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>
            Student career intelligence for skill clarity, role matching, and guided roadmaps.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'center' }}>
          <a href="/#features" className="cr-navbar__link">
            Features
          </a>
          <a href="/#how-it-works" className="cr-navbar__link">
            How It Works
          </a>
          <Link to="/dashboard" className="cr-navbar__link">
            Student Dashboard
          </Link>
          <Link to="/opportunities" className="cr-navbar__link">
            Opportunities
          </Link>
          <Link to="/profile" className="cr-navbar__link">
            Student Profile
          </Link>
        </div>

        <div style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
          © {new Date().getFullYear()} CareerRadar AI
        </div>
      </div>
    </footer>
  );
}
