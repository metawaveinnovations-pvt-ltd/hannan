import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X, ArrowUpRight } from 'lucide-react';
import { IdhBrandMark } from './IdhBrandMark';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About' },
  { to: '/courses', label: 'Courses' },
  { to: '/internship', label: 'Internship' },
  { to: '/contact', label: 'Contact' },
  { to: '/portal', label: 'Portal' },
] as const;

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 16);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  return (
    <header
      className={`sticky top-0 z-50 w-full bg-white/95 backdrop-blur-md border-b transition-shadow duration-300 ${
        scrolled
          ? 'border-[#B8B8B5]/80 shadow-[0_10px_30px_rgba(8,8,8,0.08)]'
          : 'border-[#B8B8B5]/55 shadow-[0_4px_16px_rgba(8,8,8,0.04)]'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 sm:gap-4 lg:gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand lockup */}
        <Link
          to="/"
          className="flex min-w-0 items-center gap-2 sm:gap-3 whitespace-nowrap rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#080808]"
          aria-label="Innovative Design Hub Home"
        >
          <IdhBrandMark
            variant="dark"
            className="h-8 w-9 sm:h-9 sm:w-10 shrink-0"
          />
          <span className="font-display text-[15px] sm:text-lg font-bold tracking-tight text-[#080808] truncate transition-colors duration-200">
            Innovative Design Hub
          </span>
        </Link>

        {/* Zone 2: Primary navigation links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-1 lg:gap-2 xl:gap-4"
        >
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `relative px-2.5 lg:px-3.5 py-2 text-[13px] lg:text-sm transition-colors duration-150 whitespace-nowrap shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#080808] ${
                  isActive
                    ? 'font-bold text-[#080808] bg-[#F5F5F3]'
                    : 'font-semibold text-[#414340] hover:text-[#080808] hover:bg-[#F5F5F3]/80'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span>{item.label}</span>
                  <span
                    aria-hidden="true"
                    className={`absolute inset-x-2.5 lg:inset-x-3.5 -bottom-[11px] h-[2px] rounded-full bg-[#080808] transition-opacity duration-150 ${
                      isActive ? 'opacity-100' : 'opacity-0'
                    }`}
                  />
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Zone 3: Single Primary CTA + Mobile Toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/contact?topic=admissions"
            className="hidden md:inline-flex items-center gap-1.5 rounded-lg bg-[#080808] px-3.5 lg:px-5 py-2 lg:py-2.5 text-[13px] lg:text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#414340] whitespace-nowrap shrink-0 shadow-[0_2px_10px_rgba(8,8,8,0.18)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#080808]"
          >
            <span>Apply Now</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex md:hidden h-11 w-11 items-center justify-center rounded-lg border border-[#B8B8B5] bg-white text-[#080808] hover:bg-[#F5F5F3] transition-colors focus-visible:outline-2 focus-visible:outline-[#080808]"
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div
          id="mobile-navigation"
          className="md:hidden max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-[#B8B8B5]/60 bg-white text-[#080808] px-4 py-5 shadow-2xl"
        >
          <nav aria-label="Mobile Navigation" className="flex flex-col gap-1.5">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex min-h-[44px] items-center justify-between rounded-lg px-3.5 py-2.5 text-base transition-colors ${
                    isActive
                      ? 'bg-[#F5F5F3] text-[#080808] font-bold'
                      : 'text-[#414340] font-medium hover:bg-[#F5F5F3]'
                  }`
                }
              >
                <span>{item.label}</span>
              </NavLink>
            ))}
            <div className="pt-3 mt-2 border-t border-[#B8B8B5]/50">
              <Link
                to="/contact?topic=admissions"
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#080808] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#414340]"
              >
                <span>Apply Now</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
