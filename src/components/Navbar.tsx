import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { AppRoute } from '../types/auth.ts';

interface NavbarProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute, hash?: string) => void;
}

export function Navbar({ currentRoute, onNavigate }: NavbarProps) {
  const { user, authReady } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isSignedIn = authReady && Boolean(user);

  const handleLinkClick = (route: AppRoute, hash?: string) => {
    setMobileOpen(false);
    onNavigate(route, hash);
  };

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-[#E2E6EE] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => handleLinkClick('/')}
          className="cursor-pointer font-display text-lg font-bold tracking-tight text-[#0F141E] transition-colors hover:text-[#1D4ED8] whitespace-nowrap shrink-0"
        >
          Kova
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 text-sm font-medium text-[#525C6E] md:flex"
        >
          <button
            type="button"
            onClick={() => handleLinkClick('/')}
            className={`cursor-pointer border-b-2 py-1 transition-colors duration-150 whitespace-nowrap shrink-0 ${
              currentRoute === '/'
                ? 'border-[#1D4ED8] text-[#0F141E]'
                : 'border-transparent hover:border-[#CBD5E1] hover:text-[#0F141E]'
            }`}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('/', 'security')}
            className="cursor-pointer border-b-2 border-transparent py-1 transition-colors duration-150 hover:border-[#CBD5E1] hover:text-[#0F141E] whitespace-nowrap shrink-0"
          >
            Security
          </button>
          {isSignedIn ? (
            <button
              type="button"
              onClick={() => handleLinkClick('/dashboard')}
              className={`cursor-pointer border-b-2 py-1 transition-colors duration-150 whitespace-nowrap shrink-0 ${
                currentRoute === '/dashboard'
                  ? 'border-[#1D4ED8] text-[#0F141E]'
                  : 'border-transparent hover:border-[#CBD5E1] hover:text-[#0F141E]'
              }`}
            >
              Dashboard
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => handleLinkClick('/login')}
                className={`cursor-pointer border-b-2 py-1 transition-colors duration-150 whitespace-nowrap shrink-0 ${
                  currentRoute === '/login'
                    ? 'border-[#1D4ED8] text-[#0F141E]'
                    : 'border-transparent hover:border-[#CBD5E1] hover:text-[#0F141E]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => handleLinkClick('/signup')}
                className={`cursor-pointer border-b-2 py-1 transition-colors duration-150 whitespace-nowrap shrink-0 ${
                  currentRoute === '/signup'
                    ? 'border-[#1D4ED8] text-[#0F141E]'
                    : 'border-transparent hover:border-[#CBD5E1] hover:text-[#0F141E]'
                }`}
              >
                Sign Up
              </button>
            </>
          )}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleLinkClick(isSignedIn ? '/dashboard' : '/signup')}
            className="hidden cursor-pointer rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#1E40AF] whitespace-nowrap shrink-0 md:inline-flex"
          >
            {isSignedIn ? 'Open Dashboard' : 'Get Started'}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-[#E2E6EE] bg-white text-[#0F141E] transition-colors hover:bg-[#F1F3F7] md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Responsive mobile drawer */}
      {mobileOpen && (
        <div className="border-b border-[#E2E6EE] bg-white px-4 py-4 shadow-sm md:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => handleLinkClick('/')}
              className={`flex min-h-11 w-full cursor-pointer items-center rounded-lg px-3 text-left text-sm font-medium transition-colors ${
                currentRoute === '/'
                  ? 'bg-[#F1F3F7] text-[#0F141E]'
                  : 'text-[#525C6E] hover:bg-[#F8F9FB] hover:text-[#0F141E]'
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick('/', 'security')}
              className="flex min-h-11 w-full cursor-pointer items-center rounded-lg px-3 text-left text-sm font-medium text-[#525C6E] transition-colors hover:bg-[#F8F9FB] hover:text-[#0F141E]"
            >
              Security
            </button>
            {isSignedIn ? (
              <button
                type="button"
                onClick={() => handleLinkClick('/dashboard')}
                className="mt-2 flex min-h-11 w-full cursor-pointer items-center justify-center rounded-lg bg-[#1D4ED8] px-4 text-sm font-medium text-white transition-colors hover:bg-[#1E40AF]"
              >
                Open Dashboard
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleLinkClick('/login')}
                  className={`flex min-h-11 w-full cursor-pointer items-center rounded-lg px-3 text-left text-sm font-medium transition-colors ${
                    currentRoute === '/login'
                      ? 'bg-[#F1F3F7] text-[#0F141E]'
                      : 'text-[#525C6E] hover:bg-[#F8F9FB] hover:text-[#0F141E]'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => handleLinkClick('/signup')}
                  className="mt-2 flex min-h-11 w-full cursor-pointer items-center justify-center rounded-lg bg-[#1D4ED8] px-4 text-sm font-medium text-white transition-colors hover:bg-[#1E40AF]"
                >
                  Create Free Account
                </button>
              </>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
