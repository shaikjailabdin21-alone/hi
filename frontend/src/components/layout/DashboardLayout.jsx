import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  FilePlus2,
  LayoutTemplate,
  Sparkles,
  UserCircle,
  Settings,
  HelpCircle,
  LogOut,
  Search,
  Bell,
  Menu,
  X,
} from 'lucide-react';
import { BrandLogo } from '../ui/BrandLogo.jsx';
import { ThemeToggle } from '../ui/ThemeToggle.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';

const SIDEBAR_ITEMS = [
  { label: 'Overview', to: '/dashboard', icon: LayoutDashboard, end: true },
  { label: 'My Resumes', to: '/dashboard/resumes', icon: FileText },
  { label: 'Create Resume', to: '/onboarding', icon: FilePlus2 },
  { label: 'Templates', to: '/templates', icon: LayoutTemplate },
  { label: 'AI Assistant', to: '/ai-assistant', icon: Sparkles },
  { label: 'Profile', to: '/profile', icon: UserCircle },
  { label: 'Settings', to: '/settings', icon: Settings },
  { label: 'Help & Support', to: '/help', icon: HelpCircle },
];

export function DashboardLayout({
  children,
  searchQuery = '',
  onSearchChange,
  notifications = [],
  pageTitle,
}) {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const initials = (user?.name || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  async function handleLogout() {
    await logout();
    toast.info('You have been logged out securely.');
    navigate('/login');
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    if (!onSearchChange && searchQuery.trim()) {
      navigate(`/dashboard/resumes?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  }

  const SidebarContent = (
    <div className="flex flex-col h-full">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800/80">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="text-left focus:outline-none"
        >
          <BrandLogo size="sm" showTagline />
        </button>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Dashboard navigation">
        {SIDEBAR_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-[#7548F5]/25 to-[#20D9F2]/10 text-white border border-[#7548F5]/40 shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0 text-[#20D9F2]" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-800/80">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-rose-300 hover:text-rose-200 hover:bg-rose-500/10 transition-colors"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#080D1B] text-[#F8FAFC]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-[#101A35]/70 border-r border-slate-800/80 sticky top-0 h-screen no-print">
        {SidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/65 backdrop-blur-sm no-print"
          onClick={() => setSidebarOpen(false)}
        >
          <aside
            className="w-68 max-w-[82vw] h-full bg-[#101A35] border-r border-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 glass-nav px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-slate-400 truncate">
                Welcome back, <span className="text-[#20D9F2] font-semibold">{user?.name}</span>
              </p>
              {pageTitle && (
                <h1 className="text-sm sm:text-base font-bold text-white truncate">
                  {pageTitle}
                </h1>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-4">
            {onSearchChange ? (
              <div className="relative hidden sm:block w-56 md:w-64">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search resumes..."
                  className="w-full rounded-xl bg-[#0D1426] border border-slate-700/80 pl-9 pr-3 py-1.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#20D9F2]"
                />
              </div>
            ) : (
              <form onSubmit={handleSearchSubmit} className="relative hidden sm:block w-52">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && e.currentTarget.value.trim()) {
                      navigate(
                        `/dashboard/resumes?search=${encodeURIComponent(e.currentTarget.value.trim())}`
                      );
                    }
                  }}
                  placeholder="Search my resumes..."
                  className="w-full rounded-xl bg-[#0D1426] border border-slate-700/80 pl-9 pr-3 py-1.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#20D9F2]"
                />
              </form>
            )}

            <ThemeToggle />

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative p-2 rounded-xl bg-[#151D32] border border-slate-700/70 text-slate-300 hover:text-white transition-colors"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {notifications.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#20D9F2]" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-[#151D32] border border-slate-700/80 shadow-2xl p-3 z-50">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                      Workspace Activity
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs text-slate-400 hover:text-white"
                    >
                      Close
                    </button>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-xs text-slate-400 py-3 text-center">
                      Email verified & account synced. Create or edit a resume to see updates here.
                    </p>
                  ) : (
                    <ul className="space-y-2 max-h-56 overflow-y-auto">
                      {notifications.slice(0, 5).map((item) => (
                        <li
                          key={item._id || item.id}
                          className="text-xs p-2 rounded-lg bg-[#0D1426] border border-slate-800"
                        >
                          <p className="text-slate-200 font-medium">{item.details || item.action}</p>
                          {item.createdAt && (
                            <p className="text-slate-500 mt-0.5">
                              {new Date(item.createdAt).toLocaleString()}
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => navigate('/profile')}
              className="flex items-center gap-2.5 pl-1 pr-2 py-1 rounded-xl hover:bg-white/5 transition-colors"
              aria-label="Open profile"
            >
              {user?.profile?.avatarUrl ? (
                <img
                  src={user.profile.avatarUrl}
                  alt={user.name}
                  className="h-8 w-8 rounded-full object-cover border border-[#20D9F2]/50"
                />
              ) : (
                <div className="h-8 w-8 rounded-full bg-gradient-to-br from-[#7548F5] to-[#20D9F2] flex items-center justify-center text-xs font-bold text-white">
                  {initials}
                </div>
              )}
              <span className="hidden md:inline text-sm font-medium text-slate-200 max-w-[120px] truncate">
                {user?.name}
              </span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
