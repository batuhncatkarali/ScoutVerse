import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';

const navClass = ({ isActive }) =>
  `font-semibold uppercase tracking-wide text-sm transition-colors ${
    isActive ? 'text-accent' : 'text-gray-300 hover:text-white'
  }`;

const mobileNavClass = ({ isActive }) =>
  `block px-4 py-3 font-display italic font-extrabold uppercase text-2xl transition-colors ${
    isActive ? 'text-accent' : 'text-white hover:text-accent'
  }`;

export const Logo = ({ className = '' }) => (
  <span className={`font-display italic font-black uppercase tracking-tight ${className}`}>
    Scout<span className="text-accent">Verse</span>
  </span>
);

// Site header: full navigation on desktop, a menu button that opens a panel on phones.
const Header = ({ isLoggedIn, userRole, onLogout }) => {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  // Close the mobile menu after navigating.
  useEffect(() => setOpen(false), [location.pathname]);

  const links = [
    { to: '/', label: 'Videos', end: true },
    { to: '/players', label: 'Players' },
    ...(userRole === 'scout' && isLoggedIn
      ? [
          { to: '/shortlist', label: '★ Shortlist' },
          { to: '/chat', label: 'Scout Chat' },
        ]
      : []),
    ...(userRole === 'club' && isLoggedIn ? [{ to: '/club', label: 'Club Panel' }] : []),
  ];

  return (
    <header className="sticky top-0 z-40 bg-ink/90 backdrop-blur border-b border-gray-800">
      <div className="max-w-7xl mx-auto px-4 md:px-8 h-16 flex items-center justify-between gap-6">
        <Link to="/" className="text-3xl shrink-0" aria-label="ScoutVerse home">
          <Logo />
        </Link>

        <nav className="hidden md:flex items-center gap-7">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={navClass}>
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-3 shrink-0">
          {isLoggedIn ? (
            <>
              <span className="text-xs uppercase tracking-widest text-gray-500">{userRole}</span>
              <button
                onClick={onLogout}
                className="border border-gray-700 text-gray-300 px-4 py-2 rounded-sm text-sm font-bold uppercase tracking-wide hover:border-white hover:text-white transition-colors cursor-pointer"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-sm font-bold uppercase tracking-wide text-gray-300 hover:text-white px-2">
                Login
              </Link>
              <Link
                to="/register"
                className="bg-accent text-black px-5 py-2 rounded-sm text-sm font-extrabold uppercase tracking-wide hover:bg-accent-hover transition-colors"
              >
                Join now
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="md:hidden w-11 h-11 flex items-center justify-center border border-gray-800 rounded-sm text-white cursor-pointer"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
        >
          {open ? (
            <span className="text-2xl leading-none">×</span>
          ) : (
            <span className="flex flex-col gap-1.5">
              <span className="block w-5 h-0.5 bg-white"></span>
              <span className="block w-5 h-0.5 bg-white"></span>
              <span className="block w-5 h-0.5 bg-accent"></span>
            </span>
          )}
        </button>
      </div>

      {open && (
        <div className="md:hidden border-t border-gray-800 bg-ink">
          <nav className="py-2">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end} className={mobileNavClass}>
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="px-4 pb-5 pt-2 flex gap-3">
            {isLoggedIn ? (
              <button
                onClick={onLogout}
                className="flex-1 border border-gray-700 text-gray-200 py-3 rounded-sm font-bold uppercase tracking-wide cursor-pointer"
              >
                Logout ({userRole})
              </button>
            ) : (
              <>
                <Link to="/login" className="flex-1 text-center border border-gray-700 text-gray-200 py-3 rounded-sm font-bold uppercase tracking-wide">
                  Login
                </Link>
                <Link to="/register" className="flex-1 text-center bg-accent text-black py-3 rounded-sm font-extrabold uppercase tracking-wide">
                  Join now
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;
