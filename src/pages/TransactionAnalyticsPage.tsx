import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useData } from '../context/DataContext';
import {
  buildAmountDistribution,
  buildCategoryStats,
  buildDailyTrend,
  buildHourlyStats,
  buildMerchantStats,
  buildMonthlyTrend,
  buildStateStats,
} from '../utils/analytics';
import { formatCurrency, formatDateAxis, formatNumber } from '../utils/format';
import { ChartCard } from '../components/ui/ChartCard';
import { CustomTooltip } from '../components/ui/CustomTooltip';
import { UsGeoMap } from '../components/charts/UsGeoMap';
import { TransactionTable } from '../components/charts/TransactionTable';
import { DashboardSkeleton } from '../components/ui/Skeleton';

export const TransactionAnalyticsPage: React.FC = () => {
  const {
    filteredTransactions,
    loading,
    settings,
    prefersReducedMotion,
    filters,
    setFilter,
  } = useData();
  const isDark = settings.theme === 'dark';
  const gridStroke = isDark ? 'rgba(148,163,184,0.08)' : 'rgba(15,23,42,0.08)';
  const axisTick = isDark ? '#64748b' : '#475569';

  const [merchantSort, setMerchantSort] = useState<'amount' | 'txns'>('amount');

  const monthly = useMemo(() => buildMonthlyTrend(filteredTransactions), [filteredTransactions]);
  const daily = useMemo(() => buildDailyTrend(filteredTransactions), [filteredTransactions]);
  const hourly = useMemo(() => buildHourlyStats(filteredTransactions), [filteredTransactions]);
  const merchants = useMemo(
    () =>
      buildMerchantStats(
        filteredTransactions,
        settings.stripMerchantPrefix,
        merchantSort,
        10,
      ),
    [filteredTransactions, settings.stripMerchantPrefix, merchantSort],
  );
  const categories = useMemo(
    () => buildCategoryStats(filteredTransactions),
    [filteredTransactions],
  );
  const amountBins = useMemo(
    () => buildAmountDistribution(filteredTransactions),
    [filteredTransactions],
  );
  const stateStats = useMemo(
    () => buildStateStats(filteredTransactions),
    [filteredTransactions],
  );

  if (loading) return <DashboardSkeleton />;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
          Transaction Analytics
        </h1>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Temporal velocity, merchant &amp; category spend, amount histogram, geographic footprint,
          and auditable ledger exploration.
        </p>
      </div>

      {/* Row 1: Monthly Volume + Daily Trend */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <ChartCard
          className="lg:col-span-5"
          title="Monthly Transaction Volume"
          subtitle="Gross count & spend aggregated by calendar month"
          footer={
            monthly.length === 1
              ? `Single month observed (${monthly[0].label}: ${monthly[0].txns.toLocaleString()} txns / ${formatCurrency(monthly[0].amount)}).`
              : undefined
          }
        >
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthly} margin={{ top: 10, right: 12, left: -8, bottom: 4 }}>
                <CartesianGrid stroke={gridStroke} vertical={false} />
                <XAxis dataKey="label" tick={{ fill: axisTick, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: axisTick, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  content={
                    <CustomTooltip
                      valueFormatter={(val, name) =>
                        name === 'Amount' ? formatCurrency(val) : formatNumber(val)
                      }
                    />
                  }
                />
                <Bar
                  dataKey="txns"
                  name="Transactions"
                  fill="#4263EB"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={72}
                  isAnimationActive={!prefersReducedMotion}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          className="lg:col-span-7"
          title="Daily Transaction Trends"
          subtitle="Day-over-day spend amount across the active period"
        >
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={daily} margin={{ top: 10, right: 14, left: 0, bottom: 4 }}>
                <defs>
                  <linearGradient id="dailyTxnGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#00D4FF" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#00D4FF" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={gridStroke} vertical={false} />
                <XAxis
                  dataKey="key"
                  tickFormatter={formatDateAxis}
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
                      labelFormatter={formatDateAxis}
                      valueFormatter={(val, name) =>
                        name === 'Spend' ? formatCurrency(val) : formatNumber(val)
                      }
                    />
                  }
                />
                <Area
                  type="monotone"
                  dataKey="amount"
                  name="Spend"
                  stroke="#00D4FF"
                  strokeWidth={2.2}
                  fill="url(#dailyTxnGrad)"
                  dot={{ r: 3, fill: '#070B18', stroke: '#00D4FF', strokeWidth: 2 }}
                  isAnimationActive={!prefersReducedMotion}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Row 2: Hour-Wise Activity + Amount Distribution */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <ChartCard
          className="lg:col-span-7"
          title="Hour-Wise Transaction Activity"
          subtitle="Hourly spend curve & transaction velocity (00:00–23:00)"
        >
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={hourly} margin={{ top: 10, right: 16, left: -4, bottom: 4 }}>
                <CartesianGrid stroke={gridStroke} vertical={false} />
                <XAxis
                  dataKey="hour"
                  tick={{ fill: axisTick, fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  interval={1}
                  tickFormatter={(h) => `${h}`}
                />
                <YAxis tick={{ fill: axisTick, fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip
                  content={
                    <CustomTooltip
                      labelFormatter={(h) => `${String(h).padStart(2, '0')}:00 – ${String(h).padStart(2, '0')}:59`}
                      valueFormatter={(val, name) =>
                        name === 'Spend' ? formatCurrency(val) : formatNumber(val)
                      }
                    />
                  }
                />
                <Line
                  type="monotone"
                  dataKey="txns"
                  name="Transactions"
                  stroke="#20D6A2"
                  strokeWidth={2.2}
                  dot={false}
                  activeDot={{ r: 4.5, fill: '#20D6A2' }}
                  isAnimationActive={!prefersReducedMotion}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          className="lg:col-span-5"
          title="Transaction Amount Distribution"
          subtitle="Histogram of ticket sizes across dollar bands"
        >
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={amountBins} margin={{ top: 10, right: 10, left: -12, bottom: 4 }}>
                <CartesianGrid stroke={gridStroke} vertical={false} />
                <XAxis dataKey="label" tick={{ fill: axisTick, fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: axisTick, fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip
                  content={<CustomTooltip valueFormatter={(val) => `${formatNumber(val)} txns`} />}
                />
                <Bar
                  dataKey="txns"
                  name="Transactions"
                  fill="#9B5CFF"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={36}
                  isAnimationActive={!prefersReducedMotion}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Row 3: Merchant Spending + Category Spending */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <ChartCard
          className="lg:col-span-6"
          title="Merchant-Wise Spending"
          subtitle="Top 10 merchants ranked by spend or frequency"
          rightSlot={
            <div className="flex rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 dark:border-white/10 dark:bg-white/[0.03]">
              <button
                onClick={() => setMerchantSort('amount')}
                className={`rounded-md px-2 py-1 text-[11px] font-medium ${
                  merchantSort === 'amount' ? 'bg-[#00D4FF]/15 text-[#00D4FF]' : 'text-slate-500'
                }`}
              >
                Value
              </button>
              <button
                onClick={() => setMerchantSort('txns')}
                className={`rounded-md px-2 py-1 text-[11px] font-medium ${
                  merchantSort === 'txns' ? 'bg-[#00D4FF]/15 text-[#00D4FF]' : 'text-slate-500'
                }`}
              >
                Volume
              </button>
            </div>
          }
        >
          <div className="h-[360px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={merchants}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 6, bottom: 4 }}
              >
                <CartesianGrid stroke={gridStroke} horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fill: axisTick, fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => (merchantSort === 'amount' ? `$${v}` : String(v))}
                />
                <YAxis
                  type="category"
                  dataKey="merchant"
                  width={138}
                  interval={0}
                  tick={{ fill: isDark ? '#cbd5e1' : '#334155', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  content={
                    <CustomTooltip
                      valueFormatter={(val) =>
                        merchantSort === 'amount' ? formatCurrency(val) : `${val} txns`
                      }
                    />
                  }
                />
                <Bar
                  dataKey={merchantSort}
                  name={merchantSort === 'amount' ? 'Spend' : 'Transactions'}
                  fill="#00D4FF"
                  radius={[0, 4, 4, 0]}
                  maxBarSize={16}
                  isAnimationActive={!prefersReducedMotion}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          className="lg:col-span-6"
          title="Category-Wise Spending"
          subtitle="All merchant categories ranked by gross transaction value"
        >
          <div className="h-[360px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={categories}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 6, bottom: 4 }}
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
                  width={116}
                  interval={0}
                  tick={{ fill: isDark ? '#cbd5e1' : '#334155', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<CustomTooltip valueFormatter={(val) => formatCurrency(val)} />} />
                <Bar
                  dataKey="amount"
                  name="Spend"
                  fill="#4263EB"
                  radius={[0, 4, 4, 0]}
                  maxBarSize={14}
                  isAnimationActive={!prefersReducedMotion}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Row 4: Geographic US Visualization */}
      <ChartCard
        title="Geographic Transaction Visualization"
        subtitle={`State-level distribution across ${stateStats.length} US states represented in active data`}
      >
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <UsGeoMap
              stateStats={stateStats}
              isDark={isDark}
              selectedState={filters.state}
              onSelectState={(abbr) => setFilter('state', abbr)}
            />
          </div>
          <div className="lg:col-span-4">
            <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Top States by Spend
            </h4>
            <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
              {stateStats.slice(0, 12).map((s) => (
                <button
                  key={s.state}
                  onClick={() => setFilter('state', filters.state === s.state ? 'all' : s.state)}
                  className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                    filters.state === s.state
                      ? 'border-[#00D4FF]/40 bg-[#00D4FF]/10'
                      : 'border-slate-200/70 bg-slate-100/50 hover:bg-slate-200/50 dark:border-white/[0.06] dark:bg-white/[0.02] dark:hover:bg-white/[0.05]'
                  }`}
                >
                  <div>
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                      {s.stateName} <span className="font-mono text-slate-500">({s.state})</span>
                    </p>
                    <p className="text-[10px] text-slate-500 tabular-nums">
                      {s.txns.toLocaleString()} txns · {s.customers} customers
                    </p>
                  </div>
                  <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                    {formatCurrency(s.amount, 0)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </ChartCard>

      {/* Row 5: Full Interactive Transaction Ledger */}
      <ChartCard
        title="Audit Transaction Ledger"
        subtitle="Sortable, searchable table of active records with masked sensitive fields"
      >
        <TransactionTable
          transactions={filteredTransactions}
          stripMerchantPrefix={settings.stripMerchantPrefix}
          anomalyZThreshold={settings.anomalyZThreshold}
          currencyDecimals={settings.currencyDecimals}
        />
      </ChartCard>
    </div>
  );
};
