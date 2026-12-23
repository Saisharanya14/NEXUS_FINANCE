import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Database, ShieldCheck, Layers, UploadCloud } from 'lucide-react';
import { CreditCardScene } from '../three/CreditCardScene';
import { NexusLogo } from '../ui/NexusLogo';
import { useData } from '../../context/DataContext';
import { formatCurrency, formatNumber, formatPercent } from '../../utils/format';

export const HeroLanding: React.FC = () => {
  const {
    setShowHero,
    setActivePage,
    transactions,
    customers,
    loading,
    prefersReducedMotion,
    transactionReport,
  } = useData();

  const totalAmt = transactions.reduce((s, t) => s + t.amt, 0);
  const fraudCount = transactions.filter((t) => t.is_fraud === 1).length;
  const fraudPct = transactions.length > 0 ? (fraudCount / transactions.length) * 100 : 0;

  const enterDashboard = (page: 'overview' | 'datasets' = 'overview') => {
    setActivePage(page);
    setShowHero(false);
  };

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#070B18] text-slate-100">
      {/* Subtle architectural background grid & restrained ambient light */}
      <div className="nexus-grid-bg pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-[8%] top-[14%] h-[520px] w-[520px] rounded-full opacity-25 blur-[130px]"
        style={{
          background:
            'radial-gradient(circle, rgba(0,212,255,0.45) 0%, rgba(66,99,235,0.28) 45%, rgba(7,11,24,0) 75%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 bottom-0 h-[380px] w-[380px] rounded-full opacity-15 blur-[120px]"
        style={{ background: 'radial-gradient(circle, #4263EB 0%, transparent 70%)' }}
      />

      {/* Minimal Institutional Top Bar */}
      <header className="relative z-20 mx-auto flex w-full max-w-[1440px] items-center justify-between px-6 py-6 md:px-12">
        <div className="flex items-center gap-3">
          <NexusLogo size={34} />
          <div>
            <p className="font-display text-sm font-semibold tracking-[0.14em] text-white">
              NEXUS FINANCE
            </p>
            <p className="text-[10px] uppercase tracking-[0.16em] text-slate-400">
              Credit Intelligence Suite
            </p>
          </div>
        </div>

        <nav className="hidden items-center gap-7 text-xs font-medium text-slate-400 lg:flex">
          <button
            onClick={() => enterDashboard('overview')}
            className="whitespace-nowrap transition-colors hover:text-white"
          >
            Overview
          </button>
          <button
            onClick={() => {
              setActivePage('customers');
              setShowHero(false);
            }}
            className="whitespace-nowrap transition-colors hover:text-white"
          >
            Customers
          </button>
          <button
            onClick={() => {
              setActivePage('fraud');
              setShowHero(false);
            }}
            className="whitespace-nowrap transition-colors hover:text-white"
          >
            Fraud Labels
          </button>
          <button
            onClick={() => enterDashboard('datasets')}
            className="whitespace-nowrap transition-colors hover:text-white"
          >
            Datasets
          </button>
        </nav>

        <button
          onClick={() => enterDashboard('overview')}
          className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-slate-100 backdrop-blur-md transition-all hover:border-[#00D4FF]/45 hover:bg-white/10"
        >
          Open Workspace
          <ArrowRight className="h-3.5 w-3.5 text-[#00D4FF]" />
        </button>
      </header>

      {/* Main Split Editorial + Real 3D Card Showcase */}
      <main className="relative z-10 mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 items-center gap-8 px-6 pb-10 pt-4 md:px-12 lg:grid-cols-12 lg:gap-6">
        <div className="lg:col-span-6">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-700/70 bg-slate-900/70 px-3 py-1 text-[11px] font-medium text-slate-300 backdrop-blur-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-[#20D6A2]" />
              {loading
                ? 'Parsing local transaction ledger...'
                : `${transactionReport?.fileName ?? 'Dataset'} ready · PII masked`}
            </div>

            <h1 className="mt-6 font-display text-4xl font-semibold leading-[1.06] tracking-[-0.025em] text-white sm:text-5xl xl:text-[62px]">
              NEXUS FINANCE
            </h1>
            <p className="mt-3 font-display text-lg font-medium text-[#00D4FF]/90 sm:text-xl">
              Intelligent Transaction &amp; Customer Analytics
            </p>
            <p className="mt-5 max-w-xl text-sm leading-relaxed text-slate-400 sm:text-[15px]">
              Transform financial transactions into actionable intelligence. Inspect spending
              cohorts, merchant concentration, geographic volume, and historical fraud labels in an
              auditable client-side workspace built for accuracy and privacy.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                onClick={() => enterDashboard('overview')}
                className="group inline-flex items-center gap-2.5 rounded-xl bg-[#00D4FF] px-6 py-3.5 text-sm font-semibold text-[#070B18] shadow-[0_0_0_1px_rgba(0,212,255,0.4),0_12px_36px_-10px_rgba(0,212,255,0.55)] transition-all hover:bg-[#33DDFF] active:scale-[0.985]"
              >
                Explore Analytics
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </button>
              <button
                onClick={() => enterDashboard('datasets')}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-900/50 px-5 py-3.5 text-sm font-medium text-slate-200 backdrop-blur-md transition-all hover:border-slate-500 hover:bg-slate-800/60"
              >
                <UploadCloud className="h-4 w-4 text-slate-400" />
                Upload CSV Dataset
              </button>
            </div>

            {/* Subtle Trust Pillars */}
            <div className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-white/10 pt-6">
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-300">
                  <Database className="h-3.5 w-3.5 text-[#00D4FF]" />
                  Real CSV Engine
                </div>
                <p className="mt-1 text-[11px] leading-snug text-slate-500">
                  Zero hardcoded figures or synthetic mock rows
                </p>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-300">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#20D6A2]" />
                  PII Protection
                </div>
                <p className="mt-1 text-[11px] leading-snug text-slate-500">
                  Card PANs masked &amp; names stripped on parse
                </p>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-300">
                  <Layers className="h-3.5 w-3.5 text-[#4263EB]" />
                  Auditable Labels
                </div>
                <p className="mt-1 text-[11px] leading-snug text-slate-500">
                  Separates ground truth from outlier stats
                </p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Real Three.js / R3F Metallic Card Stage */}
        <div className="relative h-[380px] w-full sm:h-[460px] lg:col-span-6 lg:h-[540px]">
          <CreditCardScene reducedMotion={prefersReducedMotion} />
          <div className="pointer-events-none absolute bottom-4 right-4 hidden rounded-lg border border-white/10 bg-[#0B1224]/70 px-3 py-2 text-[10px] text-slate-400 backdrop-blur-md sm:block">
            Interactive 3D · Move cursor to tilt
          </div>
        </div>
      </main>

      {/* Bottom Live Dataset Telemetry Strip (real CSV numbers) */}
      <footer className="relative z-10 border-t border-white/10 bg-[#090F1F]/70 backdrop-blur-md">
        <div className="mx-auto grid w-full max-w-[1440px] grid-cols-2 divide-x divide-white/5 px-6 md:grid-cols-4 md:px-12">
          <div className="py-4 pr-4">
            <p className="text-[10px] uppercase tracking-[0.12em] text-slate-500">
              Loaded Transactions
            </p>
            <p className="mt-1 font-display text-lg font-semibold text-white tabular-nums">
              {loading ? '—' : formatNumber(transactions.length)}
            </p>
          </div>
          <div className="px-4 py-4">
            <p className="text-[10px] uppercase tracking-[0.12em] text-slate-500">
              Gross Volume
            </p>
            <p className="mt-1 font-display text-lg font-semibold text-white tabular-nums">
              {loading ? '—' : formatCurrency(totalAmt, 0)}
            </p>
          </div>
          <div className="py-4 pr-4 md:px-4">
            <p className="text-[10px] uppercase tracking-[0.12em] text-slate-500">
              Unique Customers
            </p>
            <p className="mt-1 font-display text-lg font-semibold text-white tabular-nums">
              {loading ? '—' : formatNumber(customers.length)}
            </p>
          </div>
          <div className="pl-4 py-4">
            <p className="text-[10px] uppercase tracking-[0.12em] text-slate-500">
              Labelled Fraud Rate
            </p>
            <p className="mt-1 font-display text-lg font-semibold text-[#FFB84D] tabular-nums">
              {loading ? '—' : `${formatPercent(fraudPct, 2)} (${fraudCount})`}
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};
