import React, { useMemo, useState } from 'react';
import {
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
  buildAgeGroupStats,
  buildCityStats,
  buildCustomerFrequencyDistribution,
  buildCustomerSegments,
  buildGenderStats,
} from '../utils/analytics';
import { formatCurrency, formatNumber, formatPercent } from '../utils/format';
import { ChartCard } from '../components/ui/ChartCard';
import { CustomTooltip } from '../components/ui/CustomTooltip';
import { DashboardSkeleton } from '../components/ui/Skeleton';

export const CustomerAnalyticsPage: React.FC = () => {
  const { filteredTransactions, filteredCustomers, loading, settings, prefersReducedMotion } =
    useData();
  const isDark = settings.theme === 'dark';
  const gridStroke = isDark ? 'rgba(148,163,184,0.08)' : 'rgba(15,23,42,0.08)';
  const axisTick = isDark ? '#64748b' : '#475569';

  const [cityMetric, setCityMetric] = useState<'spend' | 'customers'>('spend');

  const ageGroups = useMemo(
    () => buildAgeGroupStats(filteredTransactions, filteredCustomers),
    [filteredTransactions, filteredCustomers],
  );
  const genderStats = useMemo(
    () => buildGenderStats(filteredTransactions),
    [filteredTransactions],
  );
  const freqDist = useMemo(
    () => buildCustomerFrequencyDistribution(filteredCustomers),
    [filteredCustomers],
  );
  const cityStats = useMemo(
    () => buildCityStats(filteredCustomers, filteredTransactions, 10),
    [filteredCustomers, filteredTransactions],
  );
  const segments = useMemo(
    () => buildCustomerSegments(filteredCustomers),
    [filteredCustomers],
  );

  const top10Customers = useMemo(
    () =>
      [...filteredCustomers]
        .sort((a, b) => b.total_spending - a.total_spending)
        .slice(0, 10),
    [filteredCustomers],
  );

  if (loading) return <DashboardSkeleton />;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
          Customer Analytics
        </h1>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Demographics, transaction frequency, cohort tiers, and top accounts across{' '}
          <span className="font-mono text-slate-700 dark:text-slate-200">
            {filteredCustomers.length.toLocaleString()}
          </span>{' '}
          anonymized customer profiles.
        </p>
      </div>

      {/* Row 1: Age Distribution & Gender Spending */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <ChartCard
          className="lg:col-span-7"
          title="Customer Age Distribution"
          subtitle="Unique customers & gross transaction volume by age cohort"
        >
          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ageGroups} margin={{ top: 8, right: 14, left: -8, bottom: 4 }}>
                <CartesianGrid stroke={gridStroke} vertical={false} />
                <XAxis dataKey="group" tick={{ fill: axisTick, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: axisTick, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  content={
                    <CustomTooltip
                      valueFormatter={(val, name) =>
                        name.includes('Amount') ? formatCurrency(val) : formatNumber(val)
                      }
                    />
                  }
                />
                <Bar
                  dataKey="customers"
                  name="Unique Customers"
                  fill="#00D4FF"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={42}
                  isAnimationActive={!prefersReducedMotion}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          className="lg:col-span-5"
          title="Gender-Wise Spending"
          subtitle="Total spend, transaction count & average ticket"
        >
          <div className="flex h-[270px] flex-col justify-between">
            <div className="h-[160px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={genderStats}
                    dataKey="amount"
                    nameKey="gender"
                    innerRadius="58%"
                    outerRadius="84%"
                    paddingAngle={3}
                    stroke="none"
                    isAnimationActive={!prefersReducedMotion}
                  >
                    {genderStats.map((g, i) => (
                      <Cell key={g.gender} fill={i === 0 ? '#4263EB' : i === 1 ? '#00D4FF' : '#64748B'} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip valueFormatter={(v) => formatCurrency(v)} />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2 border-t border-slate-200/70 pt-3 dark:border-white/[0.06]">
              {genderStats.map((g, i) => (
                <div key={g.gender} className="flex items-center justify-between text-xs tabular-nums">
                  <span className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-200">
                    <span
                      className="h-2.5 w-2.5 rounded-sm"
                      style={{
                        backgroundColor: i === 0 ? '#4263EB' : i === 1 ? '#00D4FF' : '#64748B',
                      }}
                    />
                    {g.gender}
                    <span className="text-[11px] font-normal text-slate-500">
                      ({g.customers} custs)
                    </span>
                  </span>
                  <div className="font-mono text-right">
                    <span className="text-slate-900 dark:text-white">{formatCurrency(g.amount, 0)}</span>
                    <span className="ml-2 text-[11px] text-slate-500">
                      avg {formatCurrency(g.avgTxnAmount, 2)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </ChartCard>
      </div>

      {/* Row 2: Avg Transaction by Age Group, Frequency Histogram, Spending Segmentation */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <ChartCard
          className="lg:col-span-4"
          title="Avg Transaction by Age Group"
          subtitle="Mean ticket value per age bracket"
        >
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ageGroups} margin={{ top: 8, right: 8, left: -12, bottom: 4 }}>
                <CartesianGrid stroke={gridStroke} vertical={false} />
                <XAxis dataKey="group" tick={{ fill: axisTick, fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fill: axisTick, fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `$${v}`}
                />
                <Tooltip content={<CustomTooltip valueFormatter={(v) => formatCurrency(v)} />} />
                <Bar
                  dataKey="avgTxnAmount"
                  name="Avg Transaction"
                  fill="#9B5CFF"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={32}
                  isAnimationActive={!prefersReducedMotion}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          className="lg:col-span-4"
          title="Transaction Frequency"
          subtitle="Customers grouped by transaction count"
        >
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={freqDist} margin={{ top: 8, right: 8, left: -12, bottom: 4 }}>
                <CartesianGrid stroke={gridStroke} vertical={false} />
                <XAxis dataKey="label" tick={{ fill: axisTick, fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: axisTick, fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip
                  content={
                    <CustomTooltip
                      labelFormatter={(l) => `${l} transactions`}
                      valueFormatter={(v) => `${v} customers`}
                    />
                  }
                />
                <Bar
                  dataKey="count"
                  name="Customers"
                  fill="#20D6A2"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={32}
                  isAnimationActive={!prefersReducedMotion}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          className="lg:col-span-4"
          title="Spending Segmentation"
          subtitle="Dynamic percentile cohorts from active dataset"
        >
          <div className="space-y-3 pt-1">
            {segments.map((seg) => (
              <div key={seg.segment} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: seg.color }} />
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {seg.segment}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-slate-900 dark:text-slate-100 tabular-nums">
                    {seg.shareSpendPct}% share
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/70 dark:bg-white/[0.06]">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${Math.max(3, seg.shareSpendPct)}%`, backgroundColor: seg.color }}
                  />
                </div>
                <div className="flex justify-between text-[10px] text-slate-500 tabular-nums">
                  <span>
                    {seg.customers} customers · {seg.description}
                  </span>
                  <span>avg {formatCurrency(seg.avgSpend, 0)}</span>
                </div>
              </div>
            ))}
          </div>
        </ChartCard>
      </div>

      {/* Row 3: Top 10 Customers & City Distribution */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <ChartCard
          className="lg:col-span-7"
          title="Top 10 Customers by Total Spend"
          subtitle="Anonymized customer IDs ranked by cumulative amount"
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200/80 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:border-white/[0.07]">
                  <th className="py-2 pr-3">Rank</th>
                  <th className="py-2 px-2">Customer</th>
                  <th className="py-2 px-2">Location</th>
                  <th className="py-2 px-2">Age / Sex</th>
                  <th className="py-2 px-2 text-right">Txns</th>
                  <th className="py-2 px-2 text-right">Total Spend</th>
                  <th className="py-2 pl-2 text-right">Labelled Fraud</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60 dark:divide-white/[0.05] tabular-nums">
                {top10Customers.map((c, idx) => (
                  <tr key={c.customer_id} className="hover:bg-slate-100/60 dark:hover:bg-white/[0.025]">
                    <td className="py-2.5 pr-3 font-mono text-slate-400">
                      {String(idx + 1).padStart(2, '0')}
                    </td>
                    <td className="py-2.5 px-2 font-mono font-medium text-slate-900 dark:text-slate-100">
                      #{c.customer_id}
                    </td>
                    <td className="py-2.5 px-2 text-slate-600 dark:text-slate-400">
                      {c.city}, {c.state}
                    </td>
                    <td className="py-2.5 px-2 text-slate-600 dark:text-slate-400">
                      {c.age || '—'} · {c.gender}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono text-slate-700 dark:text-slate-300">
                      {c.total_transactions}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono font-semibold text-slate-900 dark:text-white">
                      {formatCurrency(c.total_spending, 2)}
                    </td>
                    <td className="py-2.5 pl-2 text-right font-mono">
                      {c.fraud_transactions > 0 ? (
                        <span className="rounded bg-[#F05252]/15 px-1.5 py-0.5 text-[11px] text-[#F87171]">
                          {c.fraud_transactions} ({formatPercent(c.fraud_rate, 0)})
                        </span>
                      ) : (
                        <span className="text-slate-500">0</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ChartCard>

        <ChartCard
          className="lg:col-span-5"
          title="Top Cities"
          subtitle="City-wise concentration in active selection"
          rightSlot={
            <div className="flex rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 dark:border-white/10 dark:bg-white/[0.03]">
              <button
                onClick={() => setCityMetric('spend')}
                className={`rounded-md px-2 py-1 text-[11px] font-medium ${
                  cityMetric === 'spend' ? 'bg-[#00D4FF]/15 text-[#00D4FF]' : 'text-slate-500'
                }`}
              >
                Spend
              </button>
              <button
                onClick={() => setCityMetric('customers')}
                className={`rounded-md px-2 py-1 text-[11px] font-medium ${
                  cityMetric === 'customers' ? 'bg-[#00D4FF]/15 text-[#00D4FF]' : 'text-slate-500'
                }`}
              >
                Count
              </button>
            </div>
          }
        >
          <div className="h-[320px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={cityStats}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 6, bottom: 4 }}
              >
                <CartesianGrid stroke={gridStroke} horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fill: axisTick, fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) =>
                    cityMetric === 'spend' ? `$${(v / 1000).toFixed(0)}k` : String(v)
                  }
                />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={118}
                  interval={0}
                  tick={{ fill: isDark ? '#cbd5e1' : '#334155', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  content={
                    <CustomTooltip
                      valueFormatter={(val) =>
                        cityMetric === 'spend' ? formatCurrency(val) : `${val} customers`
                      }
                    />
                  }
                />
                <Bar
                  dataKey={cityMetric}
                  name={cityMetric === 'spend' ? 'Total Spend' : 'Customers'}
                  fill={cityMetric === 'spend' ? '#4263EB' : '#00D4FF'}
                  radius={[0, 4, 4, 0]}
                  maxBarSize={16}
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
