import React, { useEffect, useRef, useState } from 'react';
import { Bell, Calendar, Menu, Moon, Search, Sparkles, Sun, X, Settings, Database } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { NAV_ITEMS } from './Sidebar';

interface TopbarProps {
  onOpenMobileMenu: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({ onOpenMobileMenu }) => {
  const {
    activePage,
    setActivePage,
    setShowHero,
    filters,
    setFilter,
    settings,
    updateSettings,
    notifications,
    markAllNotificationsRead,
  } = useData();

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target as Node))
        setProfileOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const pageMeta = NAV_ITEMS.find((n) => n.id === activePage);
  const formattedToday = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <header className="no-print sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/80 px-4 backdrop-blur-xl dark:border-white/[0.07] dark:bg-[#070B18]/80 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          onClick={onOpenMobileMenu}
          className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-4 w-4" />
        </button>
        <div className="hidden min-w-0 sm:block">
          <h2 className="truncate font-display text-sm font-semibold text-slate-900 dark:text-white">
            {pageMeta?.label ?? 'Dashboard'}
          </h2>
        </div>
      </div>

      {/* Global Search Input */}
      <div className="relative flex-1 max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={filters.search}
          onChange={(e) => setFilter('search', e.target.value)}
          placeholder="Search merchant, customer ID, city, state..."
          className="w-full rounded-lg border border-slate-200/90 bg-slate-100/70 py-1.5 pl-9 pr-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#00D4FF]/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#00D4FF]/15 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-100 dark:focus:bg-[#0D1426]"
        />
        {filters.search && (
          <button
            onClick={() => setFilter('search', '')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
            aria-label="Clear search"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Right Utilities */}
      <div className="flex shrink-0 items-center gap-2">
        <div className="hidden items-center gap-1.5 rounded-lg border border-slate-200/80 px-2.5 py-1.5 text-[11px] font-medium text-slate-600 dark:border-white/[0.07] dark:text-slate-400 xl:flex">
          <Calendar className="h-3.5 w-3.5 text-slate-400" />
          {formattedToday}
        </div>

        <button
          onClick={() =>
            updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
          }
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
          aria-label="Toggle color theme"
          title={`Switch to ${settings.theme === 'dark' ? 'light' : 'dark'} theme`}
        >
          {settings.theme === 'dark' ? (
            <Sun className="h-3.5 w-3.5 text-[#FFB84D]" />
          ) : (
            <Moon className="h-3.5 w-3.5 text-[#4263EB]" />
          )}
        </button>

        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => {
              setNotifOpen((v) => !v);
              setProfileOpen(false);
            }}
            className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
            aria-label="Notifications"
          >
            <Bell className="h-3.5 w-3.5" />
            {unreadCount > 0 && (
              <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#00D4FF]" />
            )}
          </button>

          {notifOpen && (
            <div className="nexus-panel absolute right-0 mt-2 w-80 rounded-xl p-3 shadow-2xl">
              <div className="mb-2 flex items-center justify-between border-b border-slate-200 pb-2 dark:border-white/10">
                <span className="text-xs font-semibold text-slate-900 dark:text-white">
                  System Log ({notifications.length})
                </span>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllNotificationsRead}
                    className="text-[11px] font-medium text-[#00D4FF] hover:underline"
                  >
                    Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                {notifications.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500">No events recorded.</p>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`rounded-lg border p-2.5 text-xs ${
                        n.read
                          ? 'border-transparent bg-slate-100/50 dark:bg-white/[0.02]'
                          : 'border-[#00D4FF]/20 bg-[#00D4FF]/[0.05]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-slate-900 dark:text-slate-100">
                          {n.title}
                        </span>
                        <span className="font-mono text-[10px] text-slate-500">
                          {n.timestamp}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                        {n.message}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Profile Menu */}
        <div className="relative" ref={profileRef}>
          <button
            onClick={() => {
              setProfileOpen((v) => !v);
              setNotifOpen(false);
            }}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#00D4FF]/30 bg-gradient-to-br from-[#0F2744] to-[#1E1B4B] text-[11px] font-semibold text-[#00D4FF] transition-transform hover:scale-105"
            aria-label="Profile menu"
          >
            FA
          </button>

          {profileOpen && (
            <div className="nexus-panel absolute right-0 mt-2 w-56 rounded-xl p-1.5 shadow-2xl">
              <div className="border-b border-slate-200 px-3 py-2 dark:border-white/10">
                <p className="text-xs font-semibold text-slate-900 dark:text-white">
                  Financial Analyst
                </p>
                <p className="text-[11px] text-slate-500">Client-side local workspace</p>
              </div>
              <button
                onClick={() => {
                  setProfileOpen(false);
                  setShowHero(true);
                }}
                className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#00D4FF]" />
                3D Overview Cover
              </button>
              <button
                onClick={() => {
                  setProfileOpen(false);
                  setActivePage('datasets');
                }}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5"
              >
                <Database className="h-3.5 w-3.5 text-slate-400" />
                Manage Datasets
              </button>
              <button
                onClick={() => {
                  setProfileOpen(false);
                  setActivePage('settings');
                }}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5"
              >
                <Settings className="h-3.5 w-3.5 text-slate-400" />
                Preferences
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
