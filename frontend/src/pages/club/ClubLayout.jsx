import React from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';

const NAV = [
  { to: '/club', label: 'Overview', icon: '📊', end: true },
  { to: '/club/players', label: 'My Players', icon: '👟' },
  { to: '/club/upload', label: 'Upload Video', icon: '⬆️' },
  { to: '/club/videos', label: 'My Videos', icon: '🎬' },
];

// Shared layout for all Club Panel pages: sidebar on the left, page content on the right.
const ClubLayout = () => {
  const isClub = !!localStorage.getItem('token') && localStorage.getItem('role') === 'club';

  if (!isClub) {
    return (
      <div className="max-w-xl mx-auto mt-20 text-center">
        <p className="text-xl font-bold text-gray-300 mb-6">The Club Panel is only available to club accounts.</p>
        <Link to="/login" className="bg-[#059669] text-white px-6 py-3 rounded-full font-bold hover:bg-[#10b981] transition-all">
          Login as a club
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto flex flex-col md:flex-row gap-8">
      <aside className="md:w-56 shrink-0">
        <p className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-4 ml-3">Club Panel</p>
        <nav className="flex md:flex-col gap-2 overflow-x-auto">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl font-bold whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-[#059669]/20 text-[#34d399] border border-[#34d399]/40'
                    : 'text-gray-400 hover:text-white hover:bg-gray-900/60 border border-transparent'
                }`
              }
            >
              <span>{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <section className="flex-1 min-w-0">
        <Outlet />
      </section>
    </div>
  );
};

export default ClubLayout;
