import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Users,
  ArrowLeftRight,
  ShieldAlert,
  FileBarChart2,
  Database,
  Settings,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import type { PageId } from '../../types/data';
import { NexusLogo } from '../ui/NexusLogo';
import { useData } from '../../context/DataContext';

export const NAV_ITEMS: { id: PageId; label: string; shortLabel: string; icon: React.ReactNode }[] = [
  { id: 'overview', label: 'Overview', shortLabel: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
  { id: 'customers', label: 'Customer Analytics', shortLabel: 'Customers', icon: <Users className="h-4 w-4" /> },
  { id: 'transactions', label: 'Transaction Analytics', shortLabel: 'Transactions', icon: <ArrowLeftRight className="h-4 w-4" /> },
  { id: 'fraud', label: 'Fraud Intelligence', shortLabel: 'Fraud', icon: <ShieldAlert className="h-4 w-4" /> },
  { id: 'reports', label: 'Reports & Insights', shortLabel: 'Reports', icon: <FileBarChart2 className="h-4 w-4" /> },
  { id: 'datasets', label: 'Dataset Management', shortLabel: 'Datasets', icon: <Database className="h-4 w-4" /> },
  { id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: <Settings className="h-4 w-4" /> },
];

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) => {
  const { activePage, setActivePage, setShowHero, transactionReport } = useData();

  const handleSelect = (id: PageId) => {
    setActivePage(id);
    onCloseMobile();
  };

  const renderInner = (isMobile: boolean) => {
    const showText = isMobile || !collapsed;
    return (
      <div className="flex h-full flex-col justify-between">
        <div>
          {/* Brand Header */}
          <div className="flex h-16 items-center justify-between border-b border-slate-200/80 px-4 dark:border-white/[0.07]">
            <button
              onClick={() => setShowHero(true)}
              className="flex min-w-0 items-center gap-2.5 text-left transition-opacity hover:opacity-85"
              title="Return to 3D Overview Cover"
            >
              <NexusLogo size={32} className="shrink-0" />
              {showText && (
                <div className="min-w-0 overflow-hidden">
                  <p className="truncate font-display text-[13px] font-semibold tracking-[0.12em] text-slate-900 dark:text-white">
                    NEXUS FINANCE
                  </p>
                  <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                    Intelligence Platform
                  </p>
                </div>
              )}
            </button>
            {isMobile && (
              <button
                onClick={onCloseMobile}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/60 dark:hover:bg-white/5"
                aria-label="Close navigation menu"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Navigation Items */}
          <nav className="mt-4 space-y-1 px-2.5" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleSelect(item.id)}
                  title={!showText ? item.label : undefined}
                  className={`group relative flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition-colors ${
                    isActive
                      ? 'text-slate-900 dark:text-white'
                      : 'text-slate-600 hover:bg-slate-200/50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.04] dark:hover:text-slate-100'
                  } ${!showText ? 'justify-center px-0' : ''}`}
                >
                  {isActive && (
                    <motion.span
                      layoutId={isMobile ? 'sidebar-active-mobile' : 'sidebar-active-desktop'}
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-lg border border-[#00D4FF]/25 bg-[#00D4FF]/[0.09] dark:bg-[#00D4FF]/[0.11]"
                    />
                  )}
                  {isActive && (
                    <span className="absolute left-0 top-2 bottom-2 w-[2.5px] rounded-full bg-[#00D4FF]" />
                  )}
                  <span
                    className={`relative z-10 transition-transform duration-200 group-hover:scale-105 ${
                      isActive ? 'text-[#00D4FF]' : item.id === 'fraud' ? 'group-hover:text-[#F87171]' : ''
                    }`}
                  >
                    {item.icon}
                  </span>
                  {showText && <span className="relative z-10 truncate">{item.label}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Status + Profile */}
        <div className="border-t border-slate-200/80 p-3 dark:border-white/[0.07]">
          {showText && (
            <div className="mb-3 rounded-lg border border-slate-200/80 bg-slate-100/70 px-3 py-2 dark:border-white/[0.06] dark:bg-white/[0.02]">
              <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-slate-500">
                <span className="h-1.5 w-1.5 rounded-full bg-[#20D6A2]" />
                Active Dataset
              </div>
              <p className="mt-1 truncate font-mono text-[11px] text-slate-700 dark:text-slate-300">
                {transactionReport?.fileName ?? 'None loaded'}
              </p>
              <p className="text-[10px] text-slate-500 tabular-nums">
                {transactionReport
                  ? `${transactionReport.validRowCount.toLocaleString()} verified rows`
                  : 'Upload CSV to begin'}
              </p>
            </div>
          )}

          <div className={`flex items-center gap-2.5 ${!showText ? 'justify-center' : ''}`}>
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#00D4FF]/30 bg-gradient-to-br from-[#0F2744] to-[#1E1B4B] text-[11px] font-semibold text-[#00D4FF]">
              FA
            </div>
            {showText && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-slate-900 dark:text-slate-100">
                  Risk Analyst
                </p>
                <p className="truncate text-[10px] text-slate-500">Local Client Session</p>
              </div>
            )}
            {!isMobile && (
              <button
                onClick={onToggleCollapse}
                className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-md border border-slate-200 text-slate-500 transition-colors hover:bg-slate-200/60 hover:text-slate-900 dark:border-white/10 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white lg:flex"
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              >
                {collapsed ? (
                  <ChevronRight className="h-3.5 w-3.5" />
                ) : (
                  <ChevronLeft className="h-3.5 w-3.5" />
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside
        className={`no-print sticky top-0 z-30 hidden h-screen shrink-0 border-r border-slate-200/80 bg-white/85 backdrop-blur-xl transition-[width] duration-250 ease-out dark:border-white/[0.07] dark:bg-[#090E1C]/90 lg:block ${
          collapsed ? 'w-[72px]' : 'w-[248px]'
        }`}
      >
        {renderInner(false)}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onCloseMobile}
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
            />
            <motion.aside
              initial={{ x: -272 }}
              animate={{ x: 0 }}
              exit={{ x: -272 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="fixed left-0 top-0 z-50 h-screen w-[264px] border-r border-white/10 bg-white dark:bg-[#090E1C] lg:hidden"
            >
              {renderInner(true)}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
};
