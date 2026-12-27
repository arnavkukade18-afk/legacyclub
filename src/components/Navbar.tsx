import * as React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { LogOut, Menu, X } from 'lucide-react';
import { useSiteData } from '../contexts/SiteDataContext';
import { useAuth } from '../contexts/AuthContext';
import { Button } from './ui/button';
import { cn } from '../lib/utils';

const NAV_LINKS = [
  { label: 'Hackathons', to: '/hackathons' },
  { label: 'Vibe Coding', to: '/vibe-coding' },
  { label: 'Courses', to: '/courses' },
  { label: 'Level Test', to: '/level-test' },
  { label: 'Game', to: '/game' },
];

export function Navbar() {
  const [menuOpen, setMenuOpen] = React.useState(false);
  const navigate = useNavigate();
  const { settings } = useSiteData();
  const { user, isAdmin, authReady, logout } = useAuth();

  const ctaLabel = !authReady
    ? 'Sign In'
    : user
    ? isAdmin
      ? 'Admin Panel'
      : 'Dashboard'
    : 'Sign In';

  const ctaTarget = user ? (isAdmin ? '/admin' : '/dashboard') : '/auth';

  return (
    <header className="sticky top-0 z-40 w-full bg-[#090C10]/92 backdrop-blur-md border-b border-white/[0.08]">
      <div className="max-w-[1200px] mx-auto h-16 px-5 sm:px-8 flex items-center justify-between gap-8">
        {/* Zone 1: Brand mark & single-line wordmark */}
        <Link
          to="/"
          onClick={() => setMenuOpen(false)}
          className="inline-flex items-center gap-2.5 font-display text-lg font-semibold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A3E635] rounded"
        >
          <span
            aria-hidden="true"
            className="w-7 h-7 rounded-md bg-[#A3E635] flex items-center justify-center shrink-0"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M2 12H6V8H10V4H14V14H2V12Z" fill="#090C10" />
            </svg>
          </span>
          <span>{settings.brandName}</span>
        </Link>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 py-1 border-b-2',
                  isActive
                    ? 'text-white border-[#A3E635]'
                    : 'text-[#94A0B4] border-transparent hover:text-white hover:border-white/25'
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Zone 3: Account action + Logout when signed in */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden md:flex items-center gap-2">
            <Button size="sm" onClick={() => navigate(ctaTarget)}>
              {ctaLabel}
            </Button>
            {user && (
              <Button
                size="sm"
                variant="outline"
                aria-label="Log out"
                title="Log out"
                onClick={async () => {
                  await logout();
                  navigate('/');
                }}
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                Log out
              </Button>
            )}
          </div>
          <button
            type="button"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-[#E2E8F0] hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="md:hidden bg-[#090C10] border-b border-white/[0.08] px-5 py-5">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'px-3 py-3 rounded-lg text-base font-medium transition-colors',
                    isActive
                      ? 'bg-[#141923] text-white'
                      : 'text-[#94A0B4] hover:text-white hover:bg-white/[0.04]'
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
            <NavLink
              to="/guide"
              onClick={() => setMenuOpen(false)}
              className="px-3 py-3 rounded-lg text-base font-medium text-[#94A0B4] hover:text-white hover:bg-white/[0.04]"
            >
              Beginner Guide
            </NavLink>
            <NavLink
              to="/tiers"
              onClick={() => setMenuOpen(false)}
              className="px-3 py-3 rounded-lg text-base font-medium text-[#94A0B4] hover:text-white hover:bg-white/[0.04]"
            >
              Competition Tiers
            </NavLink>
            <NavLink
              to="/hacks"
              onClick={() => setMenuOpen(false)}
              className="px-3 py-3 rounded-lg text-base font-medium text-[#94A0B4] hover:text-white hover:bg-white/[0.04]"
            >
              Builder Hacks
            </NavLink>
            <NavLink
              to="/verify"
              onClick={() => setMenuOpen(false)}
              className="px-3 py-3 rounded-lg text-base font-medium text-[#94A0B4] hover:text-white hover:bg-white/[0.04]"
            >
              Verify Certificate
            </NavLink>
            <NavLink
              to="/support"
              onClick={() => setMenuOpen(false)}
              className="px-3 py-3 rounded-lg text-base font-medium text-[#94A0B4] hover:text-white hover:bg-white/[0.04]"
            >
              Support
            </NavLink>
            {user && (
              <NavLink
                to="/dashboard"
                onClick={() => setMenuOpen(false)}
                className="px-3 py-3 rounded-lg text-base font-medium text-[#A3E635] hover:bg-white/[0.04]"
              >
                Participant Dashboard
              </NavLink>
            )}
            <div className="pt-3 mt-2 border-t border-white/[0.08] space-y-2">
              <Button
                className="w-full"
                onClick={() => {
                  setMenuOpen(false);
                  navigate(ctaTarget);
                }}
              >
                {ctaLabel}
              </Button>
              {user && (
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={async () => {
                    setMenuOpen(false);
                    await logout();
                    navigate('/');
                  }}
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  Log Out
                </Button>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
