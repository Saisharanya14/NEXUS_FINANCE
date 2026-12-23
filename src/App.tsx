import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { DataProvider, useData } from './context/DataContext';
import { HeroLanding } from './components/hero/HeroLanding';
import { Sidebar } from './components/layout/Sidebar';
import { Topbar } from './components/layout/Topbar';
import { FilterBar } from './components/layout/FilterBar';
import { AmbientCanvas } from './components/three/AmbientCanvas';
import { ToastContainer } from './components/ui/ToastContainer';
import { OverviewPage } from './pages/OverviewPage';
import { CustomerAnalyticsPage } from './pages/CustomerAnalyticsPage';
import { TransactionAnalyticsPage } from './pages/TransactionAnalyticsPage';
import { FraudIntelligencePage } from './pages/FraudIntelligencePage';
import { ReportsInsightsPage } from './pages/ReportsInsightsPage';
import { DatasetManagementPage } from './pages/DatasetManagementPage';
import { SettingsPage } from './pages/SettingsPage';

const DashboardShell: React.FC = () => {
  const { showHero, activePage, settings, prefersReducedMotion, loadError } = useData();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activePage, showHero]);

  if (showHero) {
    return (
      <>
        <HeroLanding />
        <ToastContainer />
      </>
    );
  }

  const showFilterBar =
    activePage === 'overview' ||
    activePage === 'customers' ||
    activePage === 'transactions' ||
    activePage === 'fraud' ||
    activePage === 'reports';

  const renderPage = () => {
    switch (activePage) {
      case 'overview':
        return <OverviewPage />;
      case 'customers':
        return <CustomerAnalyticsPage />;
      case 'transactions':
        return <TransactionAnalyticsPage />;
      case 'fraud':
        return <FraudIntelligencePage />;
      case 'reports':
        return <ReportsInsightsPage />;
      case 'datasets':
        return <DatasetManagementPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <OverviewPage />;
    }
  };

  return (
    <div className="relative flex min-h-screen bg-[#f4f6fb] text-slate-900 dark:bg-[#070B18] dark:text-slate-100">
      {/* Subtle grid & optional low-opacity 3D architectural backdrop */}
      <div className="nexus-grid-bg pointer-events-none fixed inset-0 z-0 opacity-60 no-print" aria-hidden="true" />
      {settings.enable3DAmbient && (
        <AmbientCanvas
          isDark={settings.theme === 'dark'}
          reducedMotion={prefersReducedMotion}
        />
      )}

      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <Topbar onOpenMobileMenu={() => setMobileMenuOpen(true)} />

        <main className="mx-auto w-full max-w-[1480px] flex-1 px-4 py-5 sm:px-6 lg:px-7">
          {loadError && (
            <div className="mb-4 rounded-xl border border-[#F05252]/35 bg-[#F05252]/10 px-4 py-3 text-xs text-[#F87171]">
              {loadError}
            </div>
          )}

          {showFilterBar && <FilterBar />}

          <AnimatePresence mode="wait">
            <motion.div
              key={activePage}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              {renderPage()}
            </motion.div>
          </AnimatePresence>

          <footer className="no-print mt-8 border-t border-slate-200/70 pt-4 pb-2 text-center text-[11px] text-slate-500 dark:border-white/[0.06] sm:flex sm:items-center sm:justify-between sm:text-left">
            <span>NEXUS FINANCE · Client-side transaction &amp; customer intelligence</span>
            <span>Historical dataset analysis only · All PII masked</span>
          </footer>
        </main>
      </div>

      <ToastContainer />
    </div>
  );
};

export function App() {
  return (
    <DataProvider>
      <DashboardShell />
    </DataProvider>
  );
}

export default App;
