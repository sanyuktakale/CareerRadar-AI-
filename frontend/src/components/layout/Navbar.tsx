import { Menu, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ButtonLink } from '../ui/Button';
import { BrandLogo } from './BrandLogo';

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const isHome = location.pathname === '/';

  const toggleButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const shouldRestoreFocusRef = useRef(false);

  const closeMenu = (restoreFocus = false) => {
    shouldRestoreFocusRef.current = restoreFocus;
    setMobileOpen(false);
  };

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (mobileOpen) {
      const firstFocusable = drawerRef.current?.querySelector<HTMLElement>(
        'a[href], button:not([disabled])',
      );
      firstFocusable?.focus();
    } else if (shouldRestoreFocusRef.current) {
      shouldRestoreFocusRef.current = false;
      toggleButtonRef.current?.focus();
    }
  }, [mobileOpen]);

  useEffect(() => {
    if (!mobileOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeMenu(true);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen]);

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
          <Link
            to="/opportunities"
            className={`cr-navbar__link ${
              location.pathname.startsWith('/opportunities') ? 'cr-navbar__link--active' : ''
            }`.trim()}
          >
            Opportunities
          </Link>
          <Link
            to="/profile"
            className={`cr-navbar__link ${
              location.pathname.startsWith('/profile') ? 'cr-navbar__link--active' : ''
            }`.trim()}
          >
            Student Profile
          </Link>
        </nav>

        <div className="cr-navbar__actions">
          <ButtonLink to="/dashboard" variant="primary" size="sm">
            Open Dashboard
          </ButtonLink>
        </div>

        <button
          ref={toggleButtonRef}
          type="button"
          className="cr-navbar__mobile-toggle"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          aria-controls="navbar-mobile-drawer"
          onClick={() => {
            if (mobileOpen) {
              closeMenu(true);
            } else {
              setMobileOpen(true);
            }
          }}
        >
          {mobileOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
        </button>
      </div>

      <nav
        id="navbar-mobile-drawer"
        ref={drawerRef}
        aria-label="Mobile navigation"
        hidden={!mobileOpen}
        className={`cr-navbar__mobile-drawer ${
          mobileOpen ? 'cr-navbar__mobile-drawer--open' : ''
        }`.trim()}
      >
        <a
          href={isHome ? '#features' : '/#features'}
          className="cr-navbar__link"
          onClick={() => closeMenu(false)}
        >
          Features
        </a>
        <a
          href={isHome ? '#how-it-works' : '/#how-it-works'}
          className="cr-navbar__link"
          onClick={() => closeMenu(false)}
        >
          How It Works
        </a>
        <Link
          to="/dashboard"
          className="cr-navbar__link"
          onClick={() => closeMenu(false)}
        >
          Student Dashboard
        </Link>
        <Link
          to="/opportunities"
          className="cr-navbar__link"
          onClick={() => closeMenu(false)}
        >
          Opportunities
        </Link>
        <Link
          to="/profile"
          className="cr-navbar__link"
          onClick={() => closeMenu(false)}
        >
          Student Profile
        </Link>
        <ButtonLink
          to="/dashboard"
          variant="primary"
          size="md"
          style={{ width: '100%' }}
          onClick={() => closeMenu(false)}
        >
          Open Dashboard
        </ButtonLink>
      </nav>
    </header>
  );
}
