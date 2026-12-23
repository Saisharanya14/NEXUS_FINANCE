import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileBarChart2,
  Info,
  Printer,
  ShieldAlert,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { computeKpis, generateInsights, type GeneratedInsight } from '../utils/analytics';
import { downloadCsv } from '../utils/export';
import { formatCurrency, formatPercent } from '../utils/format';
import { GlassCard } from '../components/ui/GlassCard';
import { DashboardSkeleton } from '../components/ui/Skeleton';

const severityStyles: Record<GeneratedInsight['severity'], { border: string; badge: string; icon: React.ReactNode }> = {
  neutral: {
    border: 'border-slate-200/80 dark:border-white/[0.08]',
    badge: 'bg-[#00D4FF]/12 text-[#00D4FF]',
    icon: <Info className="h-4 w-4 text-[#00D4FF]" />,
  },
  positive: {
    border: 'border-[#20D6A2]/25',
    badge: 'bg-[#20D6A2]/12 text-[#20D6A2]',
    icon: <CheckCircle2 className="h-4 w-4 text-[#20D6A2]" />,
  },
  warning: {
    border: 'border-[#FFB84D]/30',
    badge: 'bg-[#FFB84D]/12 text-[#FFB84D]',
    icon: <AlertTriangle className="h-4 w-4 text-[#FFB84D]" />,
  },
  critical: {
    border: 'border-[#F05252]/35',
    badge: 'bg-[#F05252]/12 text-[#F87171]',
    icon: <ShieldAlert className="h-4 w-4 text-[#F87171]" />,
  },
};

export const ReportsInsightsPage: React.FC = () => {
  const {
    filteredTransactions,
    filteredCustomers,
    transactionReport,
    loading,
    settings,
    activeFilterCount,
    pushToast,
  } = useData();

  const [categoryFilter, setCategoryFilter] = useState<string>('All');

  const kpis = useMemo(
    () => computeKpis(filteredTransactions, settings.anomalyZThreshold),
    [filteredTransactions, settings.anomalyZThreshold],
  );
  const insights = useMemo(
    () =>
      generateInsights(
        filteredTransactions,
        filteredCustomers,
        settings.stripMerchantPrefix,
        settings.anomalyZThreshold,
      ),
    [
      filteredTransactions,
      filteredCustomers,
      settings.stripMerchantPrefix,
      settings.anomalyZThreshold,
    ],
  );

  const cats = useMemo(
    () => ['All', ...Array.from(new Set(insights.map((i) => i.category)))],
    [insights],
  );
  const visibleInsights =
    categoryFilter === 'All'
      ? insights
      : insights.filter((i) => i.category === categoryFilter);

  const exportInsights = () => {
    downloadCsv(
      'nexus_executive_insights.csv',
      insights.map((i) => ({
        category: i.category,
        severity: i.severity,
        title: i.title,
        headline_metric: i.metric,
        observation: i.detail,
      })),
    );
    pushToast('success', 'Insights Exported', 'Saved nexus_executive_insights.csv');
  };

  const exportFilteredTransactions = () => {
    downloadCsv(
      'nexus_filtered_transactions.csv',
      filteredTransactions.map((t) => ({
        transaction_date: t.transaction_date,
        customer_id: t.customer_id,
        merchant: settings.stripMerchantPrefix ? t.merchant_clean : t.merchant,
        category: t.category,
        amount: t.amt.toFixed(2),
        city: t.city,
        state: t.state,
        gender: t.gender,
        age_group: t.age_group,
        is_fraud_label: t.is_fraud,
        fraud_status: t.fraud_status,
        z_score: t.z_score ?? 0,
      })),
    );
    pushToast('success', 'Transactions Exported', `${filteredTransactions.length.toLocaleString()} rows exported.`);
  };

  const exportCustomers = () => {
    downloadCsv(
      'nexus_customer_summary_export.csv',
      filteredCustomers.map((c) => ({
        customer_id: c.customer_id,
        total_spending: c.total_spending.toFixed(2),
        total_transactions: c.total_transactions,
        average_spending: c.average_spending.toFixed(2),
        fraud_transactions: c.fraud_transactions,
        fraud_rate_pct: c.fraud_rate.toFixed(2),
        age: c.age,
        gender: c.gender,
        city: c.city,
        state: c.state,
      })),
    );
    pushToast('success', 'Customers Exported', `${filteredCustomers.length.toLocaleString()} profiles exported.`);
  };

  const exportFraudOnly = () => {
    const fraudRows = filteredTransactions.filter((t) => t.is_fraud === 1);
    downloadCsv(
      'nexus_labelled_fraud_records.csv',
      fraudRows.map((t) => ({
        transaction_date: t.transaction_date,
        timestamp: t.trans_date_trans_time,
        customer_id: t.customer_id,
        merchant: settings.stripMerchantPrefix ? t.merchant_clean : t.merchant,
        category: t.category,
        amount: t.amt.toFixed(2),
        city: t.city,
        state: t.state,
        is_fraud_label: t.is_fraud,
      })),
    );
    pushToast('success', 'Fraud Records Exported', `${fraudRows.length.toLocaleString()} labelled rows exported.`);
  };

  if (loading) return <DashboardSkeleton />;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-semibold tracking-tight text-slate-900 dark:text-white print-text-dark">
            Reports &amp; Insights
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Descriptive intelligence generated dynamically from the active CSV dataset — zero hardcoded claims.
          </p>
        </div>

        <button
          onClick={() => window.print()}
          className="no-print inline-flex items-center gap-2 rounded-lg bg-[#00D4FF] px-4 py-2 text-xs font-semibold text-[#070B18] transition-colors hover:bg-[#33DDFF]"
        >
          <Printer className="h-3.5 w-3.5" />
          Print / Save PDF Report
        </button>
      </div>

      {/* Printable Executive Snapshot Card */}
      <GlassCard className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200/80 pb-4 dark:border-white/[0.08]">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#00D4FF]/25 bg-[#00D4FF]/10 text-[#00D4FF]">
              <FileBarChart2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white print-text-dark">
                NEXUS FINANCE — Analytical Brief
              </h2>
              <p className="text-[11px] text-slate-500">
                Source: <span className="font-mono">{transactionReport?.fileName ?? 'N/A'}</span> ·
                Date window: <span className="font-mono">{kpis.dateFrom || '—'} → {kpis.dateTo || '—'}</span> ·
                Generated {new Date().toLocaleDateString('en-US', { dateStyle: 'medium' })}
                {activeFilterCount > 0 ? ` · ${activeFilterCount} active filter(s)` : ''}
              </p>
            </div>
          </div>
          <span className="rounded-md border border-slate-200 bg-slate-100/80 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-slate-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300">
            Historical Label Audit
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-slate-500">Transactions</p>
            <p className="mt-1 font-display text-lg font-semibold text-slate-900 dark:text-white tabular-nums print-text-dark">
              {kpis.totalTransactions.toLocaleString()}
            </p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-slate-500">Gross Volume</p>
            <p className="mt-1 font-display text-lg font-semibold text-slate-900 dark:text-white tabular-nums print-text-dark">
              {formatCurrency(kpis.totalAmount, 2)}
            </p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-slate-500">Customers</p>
            <p className="mt-1 font-display text-lg font-semibold text-slate-900 dark:text-white tabular-nums print-text-dark">
              {kpis.uniqueCustomers.toLocaleString()}
            </p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-slate-500">Avg Ticket</p>
            <p className="mt-1 font-display text-lg font-semibold text-slate-900 dark:text-white tabular-nums print-text-dark">
              {formatCurrency(kpis.averageAmount, 2)}
            </p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-slate-500">Labelled Fraud</p>
            <p className="mt-1 font-display text-lg font-semibold text-[#F87171] tabular-nums">
              {kpis.fraudTransactions} ({formatPercent(kpis.fraudPercentage, 2)})
            </p>
          </div>
        </div>
      </GlassCard>

      {/* Export Center */}
      <div className="no-print grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: 'Insights Summary CSV',
            desc: `${insights.length} computed observations`,
            action: exportInsights,
          },
          {
            label: 'Filtered Ledger CSV',
            desc: `${filteredTransactions.length.toLocaleString()} transactions`,
            action: exportFilteredTransactions,
          },
          {
            label: 'Customer Profiles CSV',
            desc: `${filteredCustomers.length.toLocaleString()} customers`,
            action: exportCustomers,
          },
          {
            label: 'Labelled Fraud CSV',
            desc: `${kpis.fraudTransactions} records (is_fraud = 1)`,
            action: exportFraudOnly,
          },
        ].map((item) => (
          <button
            key={item.label}
            onClick={item.action}
            className="nexus-panel flex items-center justify-between rounded-xl px-4 py-3.5 text-left transition-colors hover:border-[#00D4FF]/40"
          >
            <div>
              <p className="text-xs font-semibold text-slate-900 dark:text-white">{item.label}</p>
              <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">{item.desc}</p>
            </div>
            <Download className="h-4 w-4 shrink-0 text-[#00D4FF]" />
          </button>
        ))}
      </div>

      {/* Category Filter Pills */}
      <div className="no-print flex flex-wrap gap-1.5">
        {cats.map((c) => (
          <button
            key={c}
            onClick={() => setCategoryFilter(c)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
              categoryFilter === c
                ? 'border-[#00D4FF]/40 bg-[#00D4FF]/15 text-[#00D4FF]'
                : 'border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:text-slate-400 dark:hover:bg-white/[0.04]'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Insights Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {visibleInsights.map((ins) => {
          const st = severityStyles[ins.severity];
          return (
            <GlassCard key={ins.id} className={`flex flex-col justify-between border p-5 ${st.border}`}>
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${st.badge}`}>
                    {ins.category}
                  </span>
                  {st.icon}
                </div>
                <h3 className="mt-3 font-display text-sm font-semibold text-slate-900 dark:text-white print-text-dark">
                  {ins.title}
                </h3>
                <p className="mt-1 font-display text-xl font-semibold tracking-tight text-[#00D4FF] print-text-dark">
                  {ins.metric}
                </p>
                <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300 print-text-dark">
                  {ins.detail}
                </p>
              </div>
            </GlassCard>
          );
        })}
      </div>
    </div>
  );
};
