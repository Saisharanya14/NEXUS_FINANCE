import React, { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  CreditCard,
  DollarSign,
  Percent,
  ShieldAlert,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useData } from '../context/DataContext';
import {
  buildCategoryStats,
  buildDailyTrend,
  buildHourlyStats,
  buildMerchantStats,
  buildMonthlyTrend,
  computeKpis,
} from '../utils/analytics';
import {
  formatCurrency,
  formatDateAxis,
  formatNumber,
  formatPercent,
} from '../utils/format';
import { KpiCard } from '../components/ui/KpiCard';
import { ChartCard } from '../components/ui/ChartCard';
import { CustomTooltip } from '../components/ui/CustomTooltip';
import { DashboardSkeleton } from '../components/ui/Skeleton';

const CATEGORY_COLORS = [
  '#00D4FF',
  '#4263EB',
  '#9B5CFF',
  '#20D6A2',
  '#FFB84D',
  '#38BDF8',
  '#818CF8',
  '#34D399',
  '#F59E0B',
  '#64748B',
  '#22D3EE',
  '#60A5FA',
  '#A78BFA',
  '#475569',
];

export const OverviewPage: React.FC = () => {
  const {
    filteredTransactions,
    loading,
    settings,
    prefersReducedMotion,
    setActivePage,
  } = useData();

  const isDark = settings.theme === 'dark';
  const gridStroke = isDark ? 'rgba(148,163,184,0.08)' : 'rgba(15,23,42,0.08)';
  const axisTick = isDark ? '#64748b' : '#475569';

  const kpis = useMemo(
    () => computeKpis(filteredTransactions, settings.anomalyZThreshold),
    [filteredTransactions, settings.anomalyZThreshold],
  );
  const monthly = useMemo(() => buildMonthlyTrend(filteredTransactions), [filteredTransactions]);
  const daily = useMemo(() => buildDailyTrend(filteredTransactions), [filteredTransactions]);
  const categories = useMemo(
    () => buildCategoryStats(filteredTransactions),
    [filteredTransactions],
  );
  const topMerchants = useMemo(
    () =>
      buildMerchantStats(filteredTransactions, settings.stripMerchantPrefix, 'amount', 8),
    [filteredTransactions, settings.stripMerchantPrefix],
  );
  const hourly = useMemo(() => buildHourlyStats(filteredTransactions), [filteredTransactions]);

  const [trendMode, setTrendMode] = useState<'auto' | 'monthly' | 'daily'>('auto');
  const effectiveTrendMode: 'monthly' | 'daily' =
    trendMode === 'auto' ? (monthly.length >= 2 ? 'monthly' : 'daily') : trendMode;

  const trendData = effectiveTrendMode === 'monthly' ? monthly : daily;

  const [catChartType, setCatChartType] = useState<'bar' | 'donut'>('bar');

  const fraudSplit = useMemo(
    () => [
      {
        name: 'Legitimate',
        count: kpis.legitimateTransactions,
        amount: Number(kpis.legitimateAmount.toFixed(2)),
        avgTicket: Number(kpis.legitimateAvgAmount.toFixed(2)),
        color: '#20D6A2',
      },
      {
        name: 'Labelled Fraud',
        count: kpis.fraudTransactions,
        amount: Number(kpis.fraudAmount.toFixed(2)),
        avgTicket: Number(kpis.fraudAvgAmount.toFixed(2)),
        color: '#F05252',
      },
    ],
    [kpis],
  );

  if (loading) return <DashboardSkeleton />;

  if (filteredTransactions.length === 0) {
    return (
      <div className="nexus-panel flex flex-col items-center justify-center rounded-2xl p-12 text-center">
        <Activity className="h-8 w-8 text-slate-500" />
        <h3 className="mt-3 font-display text-base font-semibold text-slate-900 dark:text-white">
          No matching transactions
        </h3>
        <p className="mt-1 max-w-md text-xs text-slate-500">
          Adjust or reset your active filters, or upload a valid CSV dataset from Dataset Management.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Scope Header */}
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-display text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Executive Overview
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Observed range:{' '}
            <span className="font-mono text-slate-700 dark:text-slate-300">
              {kpis.dateFrom} → {kpis.dateTo}
            </span>{' '}
            ({kpis.distinctDays} day{kpis.distinctDays === 1 ? '' : 's'}, {kpis.distinctMonths} month
            {kpis.distinctMonths === 1 ? '' : 's'})
          </p>
        </div>
        <button
          onClick={() => setActivePage('fraud')}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#F05252]/30 bg-[#F05252]/10 px-3 py-1.5 text-xs font-medium text-[#F87171] transition-colors hover:bg-[#F05252]/15"
        >
          <ShieldAlert className="h-3.5 w-3.5" />
          Review {kpis.fraudTransactions} labelled fraud records
        </button>
      </div>

      {/* 6 Animated KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <KpiCard
          title="Total Transactions"
          value={kpis.totalTransactions}
          formatter={(v) => formatNumber(Math.round(v))}
          subtitle={`${kpis.distinctDays} active day${kpis.distinctDays === 1 ? '' : 's'}`}
          icon={<CreditCard className="h-4 w-4" />}
          accentColor="#00D4FF"
          glowColor="cyan"
          delta={kpis.deltas.txns}
          sparkline={kpis.sparklines.txns}
          reducedMotion={prefersReducedMotion}
        />
        <KpiCard
          title="Total Transaction Amount"
          value={kpis.totalAmount}
          formatter={(v) => formatCurrency(v, settings.currencyDecimals)}
          subtitle={`Legit: ${formatCurrency(kpis.legitimateAmount, 0)}`}
          icon={<DollarSign className="h-4 w-4" />}
          accentColor="#4263EB"
          glowColor="blue"
          delta={kpis.deltas.amount}
          sparkline={kpis.sparklines.amount}
          reducedMotion={prefersReducedMotion}
        />
        <KpiCard
          title="Total Unique Customers"
          value={kpis.uniqueCustomers}
          formatter={(v) => formatNumber(Math.round(v))}
          subtitle={`${(kpis.totalTransactions / Math.max(1, kpis.uniqueCustomers)).toFixed(1)} avg txns / customer`}
          icon={<Users className="h-4 w-4" />}
          accentColor="#9B5CFF"
          glowColor="violet"
          delta={kpis.deltas.customers}
          sparkline={kpis.sparklines.customers}
          reducedMotion={prefersReducedMotion}
        />
        <KpiCard
          title="Average Transaction Amount"
          value={kpis.averageAmount}
          formatter={(v) => formatCurrency(v, 2)}
          subtitle={`Fraud avg: ${formatCurrency(kpis.fraudAvgAmount, 2)}`}
          icon={<BarChart3 className="h-4 w-4" />}
          accentColor="#20D6A2"
          glowColor="emerald"
          delta={kpis.deltas.avgAmount}
          sparkline={kpis.sparklines.avgAmount}
          reducedMotion={prefersReducedMotion}
        />
        <KpiCard
          title="Fraudulent Transactions"
          value={kpis.fraudTransactions}
          formatter={(v) => formatNumber(Math.round(v))}
          subtitle={`Labelled amount: ${formatCurrency(kpis.fraudAmount, 2)}`}
          icon={<ShieldAlert className="h-4 w-4" />}
          accentColor="#F05252"
          glowColor="crimson"
          delta={kpis.deltas.fraudCount}
          deltaInvertGood
          sparkline={kpis.sparklines.fraudCount}
          reducedMotion={prefersReducedMotion}
        />
        <KpiCard
          title="Fraud Percentage"
          value={kpis.fraudPercentage}
          formatter={(v) => formatPercent(v, 2)}
          subtitle={`${formatPercent((kpis.fraudAmount / Math.max(1, kpis.totalAmount)) * 100, 2)} of gross spend`}
          icon={<Percent className="h-4 w-4" />}
          accentColor="#FFB84D"
          glowColor="amber"
          delta={kpis.deltas.fraudPct}
          deltaInvertGood
          sparkline={kpis.sparklines.fraudPct}
          reducedMotion={prefersReducedMotion}
        />
      </div>

      {/* Primary Row: Trend + Category Distribution */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <ChartCard
          className="lg:col-span-7"
          title={effectiveTrendMode === 'monthly' ? 'Monthly Transaction Trend' : 'Daily Transaction Trend'}
          subtitle={
            effectiveTrendMode === 'monthly'
              ? `${monthly.length} month${monthly.length === 1 ? '' : 's'} represented in active dataset`
              : `Intra-month spend & volume (${kpis.distinctDays} days observed)`
          }
          rightSlot={
            <div className="flex rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 dark:border-white/10 dark:bg-white/[0.03]">
              <button
                onClick={() => setTrendMode('daily')}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  effectiveTrendMode === 'daily'
                    ? 'bg-[#00D4FF]/15 text-[#00D4FF]'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
                }`}
              >
                Daily
              </button>
              <button
                onClick={() => setTrendMode('monthly')}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  effectiveTrendMode === 'monthly'
                    ? 'bg-[#00D4FF]/15 text-[#00D4FF]'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
                }`}
              >
                Monthly
              </button>
            </div>
          }
          footer={
            monthly.length === 1 && effectiveTrendMode === 'monthly'
              ? 'Active CSV spans 1 calendar month (Jan 2019). Upload a multi-month dataset (e.g., fraudTrain.csv) for multi-month curves, or switch to Daily view.'
              : undefined
          }
        >
          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              {effectiveTrendMode === 'monthly' && trendData.length === 1 ? (
                <BarChart data={trendData} margin={{ top: 10, right: 16, left: 0, bottom: 8 }}>
                  <CartesianGrid stroke={gridStroke} vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: axisTick, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: axisTick, fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                  <Tooltip
                    content={
                      <CustomTooltip
                        valueFormatter={(val, name) =>
                          name.includes('Amount') ? formatCurrency(val) : formatNumber(val)
                        }
                      />
                    }
                  />
                  <Bar dataKey="amount" name="Spend Amount" fill="#00D4FF" radius={[6, 6, 0, 0]} maxBarSize={96} />
                </BarChart>
              ) : (
                <AreaChart data={trendData} margin={{ top: 10, right: 16, left: 0, bottom: 8 }}>
                  <defs>
                    <linearGradient id="overviewTrendGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#00D4FF" stopOpacity={0.28} />
                      <stop offset="100%" stopColor="#00D4FF" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke={gridStroke} vertical={false} />
                  <XAxis
                    dataKey={effectiveTrendMode === 'monthly' ? 'label' : 'key'}
                    tickFormatter={(v) =>
                      effectiveTrendMode === 'monthly' ? v : formatDateAxis(v)
                    }
                    tick={{ fill: axisTick, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: axisTick, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
                  />
                  <Tooltip
                    content={
                      <CustomTooltip
                        labelFormatter={(lbl) =>
                          effectiveTrendMode === 'monthly' ? lbl : formatDateAxis(lbl)
                        }
                        valueFormatter={(val, name) =>
                          name.includes('Amount') ? formatCurrency(val) : formatNumber(val)
                        }
                      />
                    }
                  />
                  <Area
                    type="monotone"
                    dataKey="amount"
                    name="Spend Amount"
                    stroke="#00D4FF"
                    strokeWidth={2.2}
                    fill="url(#overviewTrendGrad)"
                    dot={{ r: 3.5, fill: '#070B18', stroke: '#00D4FF', strokeWidth: 2 }}
                    activeDot={{ r: 5.5, fill: '#00D4FF' }}
                    isAnimationActive={!prefersReducedMotion}
                  />
                </AreaChart>
              )}
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          className="lg:col-span-5"
          title="Category Distribution"
          subtitle="Gross spending share across merchant categories"
          rightSlot={
            <div className="flex rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 dark:border-white/10 dark:bg-white/[0.03]">
              <button
                onClick={() => setCatChartType('bar')}
                className={`rounded-md px-2 py-1 text-[11px] font-medium ${
                  catChartType === 'bar'
                    ? 'bg-[#00D4FF]/15 text-[#00D4FF]'
                    : 'text-slate-500'
                }`}
              >
                Bars
              </button>
              <button
                onClick={() => setCatChartType('donut')}
                className={`rounded-md px-2 py-1 text-[11px] font-medium ${
                  catChartType === 'donut'
                    ? 'bg-[#00D4FF]/15 text-[#00D4FF]'
                    : 'text-slate-500'
                }`}
              >
                Donut
              </button>
            </div>
          }
        >
          <div className="h-[290px] w-full">
            {catChartType === 'bar' ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={categories.slice(0, 8)}
                  layout="vertical"
                  margin={{ top: 4, right: 18, left: 6, bottom: 4 }}
                >
                  <CartesianGrid stroke={gridStroke} horizontal={false} />
                  <XAxis
                    type="number"
                    tick={{ fill: axisTick, fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
                  />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={106}
                    interval={0}
                    tick={{ fill: isDark ? '#cbd5e1' : '#334155', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    content={
                      <CustomTooltip
                        valueFormatter={(val, name) =>
                          name === 'Spend' ? formatCurrency(val) : formatNumber(val)
                        }
                      />
                    }
                  />
                  <Bar dataKey="amount" name="Spend" radius={[0, 5, 5, 0]} maxBarSize={18} isAnimationActive={!prefersReducedMotion}>
                    {categories.slice(0, 8).map((c, idx) => (
                      <Cell key={c.category} fill={CATEGORY_COLORS[idx % CATEGORY_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="grid h-full grid-cols-12 items-center gap-2">
                <div className="col-span-6 h-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categories.slice(0, 8)}
                        dataKey="amount"
                        nameKey="label"
                        innerRadius="58%"
                        outerRadius="84%"
                        paddingAngle={2}
                        stroke="none"
                        isAnimationActive={!prefersReducedMotion}
                      >
                        {categories.slice(0, 8).map((c, idx) => (
                          <Cell key={c.category} fill={CATEGORY_COLORS[idx % CATEGORY_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        content={
                          <CustomTooltip valueFormatter={(val) => formatCurrency(val)} />
                        }
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="col-span-6 space-y-1.5 overflow-y-auto pr-1">
                  {categories.slice(0, 8).map((c, idx) => (
                    <div key={c.category} className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="flex min-w-0 items-center gap-1.5 text-slate-600 dark:text-slate-300">
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: CATEGORY_COLORS[idx % CATEGORY_COLORS.length] }}
                        />
                        <span className="truncate">{c.label}</span>
                      </span>
                      <span className="font-mono text-slate-900 dark:text-slate-100 tabular-nums">
                        {c.sharePct.toFixed(1)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </ChartCard>
      </div>

      {/* Secondary Row: Fraud vs Legit, Top Merchants, Hourly Activity */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <ChartCard
          className="lg:col-span-4"
          title="Fraud vs Legitimate"
          subtitle="Ground-truth dataset label comparison"
          footer={`Avg fraud ticket (${formatCurrency(kpis.fraudAvgAmount)}) vs legit (${formatCurrency(kpis.legitimateAvgAmount)})`}
        >
          <div className="flex h-[240px] flex-col justify-between">
            <div className="h-[150px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={fraudSplit}
                    dataKey="count"
                    nameKey="name"
                    innerRadius="62%"
                    outerRadius="86%"
                    startAngle={90}
                    endAngle={-270}
                    stroke="none"
                    isAnimationActive={!prefersReducedMotion}
                  >
                    {fraudSplit.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    content={
                      <CustomTooltip
                        valueFormatter={(val) => `${formatNumber(val)} txns`}
                      />
                    }
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2 border-t border-slate-200/70 pt-3 dark:border-white/[0.06]">
              {fraudSplit.map((s) => (
                <div key={s.name} className="flex items-center justify-between text-xs tabular-nums">
                  <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                    <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: s.color }} />
                    {s.name}
                  </span>
                  <div className="text-right font-mono">
                    <span className="font-medium text-slate-900 dark:text-white">
                      {s.count.toLocaleString()}
                    </span>
                    <span className="ml-2 text-[11px] text-slate-500">
                      {formatCurrency(s.amount, 0)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </ChartCard>

        <ChartCard
          className="lg:col-span-4"
          title="Top Merchants by Value"
          subtitle={
            settings.stripMerchantPrefix
              ? 'Synthetic "fraud_" prefix cleaned'
              : 'Raw dataset merchant strings'
          }
        >
          <div className="space-y-2.5 pt-1">
            {topMerchants.slice(0, 6).map((m, idx) => {
              const maxAmt = topMerchants[0]?.amount || 1;
              const widthPct = Math.max(4, (m.amount / maxAmt) * 100);
              return (
                <div key={m.merchant} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                      <span className="mr-1.5 font-mono text-slate-400">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      {m.merchant}
                    </span>
                    <span className="shrink-0 font-mono text-slate-900 dark:text-slate-100 tabular-nums">
                      {formatCurrency(m.amount, 0)}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/70 dark:bg-white/[0.06]">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${widthPct}%`,
                        background: 'linear-gradient(90deg, #4263EB 0%, #00D4FF 100%)',
                      }}
                    />
                  </div>
                  <p className="text-[10px] text-slate-500 tabular-nums">
                    {m.txns} txns · {m.category}
                  </p>
                </div>
              );
            })}
          </div>
        </ChartCard>

        <ChartCard
          className="lg:col-span-4"
          title="Activity by Hour"
          subtitle="Transaction count across 24-hour clock"
        >
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hourly} margin={{ top: 8, right: 6, left: -14, bottom: 2 }}>
                <CartesianGrid stroke={gridStroke} vertical={false} />
                <XAxis
                  dataKey="hour"
                  tick={{ fill: axisTick, fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  interval={3}
                  tickFormatter={(h) => `${h}h`}
                />
                <YAxis tick={{ fill: axisTick, fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip
                  content={
                    <CustomTooltip
                      labelFormatter={(h) => `Hour ${String(h).padStart(2, '0')}:00`}
                      valueFormatter={(val, name) =>
                        name === 'Labelled Fraud' ? `${val} fraud` : `${formatNumber(val)} txns`
                      }
                    />
                  }
                />
                <Bar
                  dataKey="legitCount"
                  name="Legitimate"
                  stackId="a"
                  fill="#4263EB"
                  radius={[0, 0, 0, 0]}
                  isAnimationActive={!prefersReducedMotion}
                />
                <Bar
                  dataKey="fraudCount"
                  name="Labelled Fraud"
                  stackId="a"
                  fill="#F05252"
                  radius={[3, 3, 0, 0]}
                  isAnimationActive={!prefersReducedMotion}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>
    </div>
  );
};
