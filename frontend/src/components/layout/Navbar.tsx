import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from '../ui/Button';
import { BrandLogo } from './BrandLogo';

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const isHome = location.pathname === '/';

  const closeMenu = () => setMobileOpen(false);

  return (
    <header className="cr-navbar">
      <div className="container cr-navbar__inner">
        <BrandLogo />

        <nav className="cr-navbar__links" aria-label="Primary navigation">
          <a
            href={isHome ? '#features' : '/#features'}
            className="cr-navbar__link"
          >
            Features
          </a>
          <a
            href={isHome ? '#how-it-works' : '/#how-it-works'}
            className="cr-navbar__link"
          >
            How It Works
          </a>
          <Link
            to="/dashboard"
            className={`cr-navbar__link ${
              location.pathname.startsWith('/dashboard') ? 'cr-navbar__link--active' : ''
            }`.trim()}
          >
            Student Dashboard
          </Link>
        </nav>

        <div className="cr-navbar__actions">
          <Link to="/dashboard">
            <Button variant="primary" size="sm">
              Open Dashboard
            </Button>
          </Link>
        </div>

        <button
          type="button"
          className="cr-navbar__mobile-toggle"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      <div
        className={`cr-navbar__mobile-drawer ${
          mobileOpen ? 'cr-navbar__mobile-drawer--open' : ''
        }`.trim()}
      >
        <a
          href={isHome ? '#features' : '/#features'}
          className="cr-navbar__link"
          onClick={closeMenu}
        >
          Features
        </a>
        <a
          href={isHome ? '#how-it-works' : '/#how-it-works'}
          className="cr-navbar__link"
          onClick={closeMenu}
        >
          How It Works
        </a>
        <Link to="/dashboard" className="cr-navbar__link" onClick={closeMenu}>
          Student Dashboard
        </Link>
        <Link to="/dashboard" onClick={closeMenu}>
          <Button variant="primary" size="md" style={{ width: '100%' }}>
            Open Dashboard
          </Button>
        </Link>
      </div>
    </header>
  );
}
