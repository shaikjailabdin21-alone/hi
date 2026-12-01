import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, X, ArrowRight, LayoutDashboard } from 'lucide-react';
import { BrandLogo } from '../ui/BrandLogo.jsx';
import { Button } from '../ui/Button.jsx';
import { ThemeToggle } from '../ui/ThemeToggle.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const navLinks = [
    { label: 'Career Categories', href: '/#categories' },
    { label: 'Templates', to: '/templates' },
    { label: 'AI Features', href: '/#ai-features' },
    { label: 'FAQ', href: '/#faq' },
  ];

  return (
    <header className="sticky top-0 z-40 glass-nav no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="focus:outline-none">
          <BrandLogo showTagline />
        </Link>

        <nav className="hidden md:flex items-center gap-7" aria-label="Main navigation">
          {navLinks.map((item) =>
            item.to ? (
              <Link
                key={item.label}
                to={item.to}
                className="text-sm font-medium text-slate-300 hover:text-[#20D9F2] transition-colors"
              >
                {item.label}
              </Link>
            ) : (
              <a
                key={item.label}
                href={item.href}
                className="text-sm font-medium text-slate-300 hover:text-[#20D9F2] transition-colors"
              >
                {item.label}
              </a>
            )
          )}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <ThemeToggle />
          {isAuthenticated ? (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/dashboard')}
              >
                <LayoutDashboard className="h-4 w-4 text-[#20D9F2]" />
                {user?.name?.split(' ')[0] || 'Dashboard'}
              </Button>
              <Button size="sm" onClick={() => navigate('/onboarding')}>
                Create Resume
                <ArrowRight className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/login')}
              >
                Login
              </Button>
              <Button size="sm" onClick={() => navigate('/signup')}>
                Create Resume
                <ArrowRight className="h-4 w-4" />
              </Button>
            </>
          )}
        </div>

        <div className="md:hidden flex items-center gap-2">
          <ThemeToggle showLabel={false} />
          <button
            type="button"
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-800 bg-[#080D1B]/95 px-4 py-4 space-y-3">
          {navLinks.map((item) =>
            item.to ? (
              <Link
                key={item.label}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="block py-2 text-sm font-medium text-slate-200 hover:text-[#20D9F2]"
              >
                {item.label}
              </Link>
            ) : (
              <a
                key={item.label}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="block py-2 text-sm font-medium text-slate-200 hover:text-[#20D9F2]"
              >
                {item.label}
              </a>
            )
          )}
          <div className="pt-3 border-t border-slate-800 flex flex-col gap-2">
            {isAuthenticated ? (
              <Button onClick={() => { setMobileOpen(false); navigate('/dashboard'); }}>
                Go to Dashboard
              </Button>
            ) : (
              <>
                <Button
                  variant="secondary"
                  onClick={() => { setMobileOpen(false); navigate('/login'); }}
                >
                  Login
                </Button>
                <Button onClick={() => { setMobileOpen(false); navigate('/signup'); }}>
                  Create Resume
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
