import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  DollarSign,
  Info,
  Percent,
  ShieldAlert,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useData } from '../context/DataContext';
import {
  buildAmountCategoryStats,
  buildAmountDistribution,
  buildCategoryStats,
  buildDailyTrend,
  buildHourlyStats,
  buildMonthlyTrend,
  computeKpis,
} from '../utils/analytics';
import { formatCurrency, formatDateAxis, formatNumber, formatPercent } from '../utils/format';
import { KpiCard } from '../components/ui/KpiCard';
import { ChartCard } from '../components/ui/ChartCard';
import { CustomTooltip } from '../components/ui/CustomTooltip';
import { TransactionTable } from '../components/charts/TransactionTable';
import { DashboardSkeleton } from '../components/ui/Skeleton';

export const FraudIntelligencePage: React.FC = () => {
  const { filteredTransactions, loading, settings, prefersReducedMotion } = useData();
  const isDark = settings.theme === 'dark';
  const gridStroke = isDark ? 'rgba(148,163,184,0.08)' : 'rgba(15,23,42,0.08)';
  const axisTick = isDark ? '#64748b' : '#475569';

  const [catMetric, setCatMetric] = useState<'fraudCount' | 'fraudRate'>('fraudCount');
  const [tableScope, setTableScope] = useState<'fraud' | 'outliers' | 'all'>('fraud');

  const kpis = useMemo(
    () => computeKpis(filteredTransactions, settings.anomalyZThreshold),
    [filteredTransactions, settings.anomalyZThreshold],
  );
  const categories = useMemo(
    () =>
      buildCategoryStats(filteredTransactions)
        .filter((c) => c.fraudCount > 0 || catMetric === 'fraudRate')
        .sort((a, b) =>
          catMetric === 'fraudCount' ? b.fraudCount - a.fraudCount : b.fraudRate - a.fraudRate,
        )
        .slice(0, 10),
    [filteredTransactions, catMetric],
  );
  const hourly = useMemo(() => buildHourlyStats(filteredTransactions), [filteredTransactions]);
  const amtTiers = useMemo(
    () => buildAmountCategoryStats(filteredTransactions),
    [filteredTransactions],
  );
  const amtBins = useMemo(
    () => buildAmountDistribution(filteredTransactions),
    [filteredTransactions],
  );
  const monthly = useMemo(() => buildMonthlyTrend(filteredTransactions), [filteredTransactions]);
  const daily = useMemo(() => buildDailyTrend(filteredTransactions), [filteredTransactions]);
  const trendData = monthly.length >= 2 ? monthly : daily;
  const isDailyTrend = monthly.length < 2;

  const splitData = [
    { name: 'Legitimate (is_fraud = 0)', value: kpis.legitimateTransactions, color: '#20D6A2' },
    { name: 'Labelled Fraud (is_fraud = 1)', value: kpis.fraudTransactions, color: '#F05252' },
  ];

  const scopedRecords = useMemo(() => {
    if (tableScope === 'fraud') return filteredTransactions.filter((t) => t.is_fraud === 1);
    if (tableScope === 'outliers') {
      return filteredTransactions.filter(
        (t) => t.is_fraud === 0 && (t.z_score ?? 0) >= settings.anomalyZThreshold,
      );
    }
    return filteredTransactions;
  }, [filteredTransactions, tableScope, settings.anomalyZThreshold]);

  if (loading) return <DashboardSkeleton />;

  return (
    <div className="space-y-5">
      {/* Header + Methodological Disclosure */}
      <div className="flex flex-col gap-3">
        <div>
          <h1 className="font-display text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Fraud Intelligence
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Retrospective audit of historical <span className="font-mono">is_fraud</span> dataset
            labels alongside separate exploratory statistical outlier indicators.
          </p>
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-[#FFB84D]/25 bg-[#FFB84D]/[0.06] px-4 py-3 text-xs text-slate-700 dark:text-slate-300">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#FFB84D]" />
          <p className="leading-relaxed">
            <strong className="font-semibold text-[#FFB84D]">Analytical Disclosure:</strong> This
            module analyzes static historical CSV labels — it does <strong>not</strong> perform
            real-time fraud detection or issue live banking alerts.{' '}
            <span className="rounded bg-[#F05252]/15 px-1.5 py-0.5 font-mono text-[10px] text-[#F87171]">
              Labelled Fraud
            </span>{' '}
            reflects confirmed dataset ground truth (<span className="font-mono">is_fraud = 1</span>
            ), whereas{' '}
            <span className="rounded bg-[#FFB84D]/15 px-1.5 py-0.5 font-mono text-[10px] text-[#FFB84D]">
              Outlier (z ≥ {settings.anomalyZThreshold.toFixed(1)})
            </span>{' '}
            identifies statistically extreme amounts within a category for exploratory review only.
          </p>
        </div>
      </div>

      {/* Security KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Labelled Fraud Transactions"
          value={kpis.fraudTransactions}
          formatter={(v) => formatNumber(Math.round(v))}
          subtitle="Ground truth is_fraud = 1"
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
          formatter={(v) => formatPercent(v, 3)}
          subtitle={`Out of ${kpis.totalTransactions.toLocaleString()} records`}
          icon={<Percent className="h-4 w-4" />}
          accentColor="#FFB84D"
          glowColor="amber"
          delta={kpis.deltas.fraudPct}
          deltaInvertGood
          sparkline={kpis.sparklines.fraudPct}
          reducedMotion={prefersReducedMotion}
        />
        <KpiCard
          title="Labelled Fraud Amount"
          value={kpis.fraudAmount}
          formatter={(v) => formatCurrency(v, 2)}
          subtitle={`Avg fraud ticket: ${formatCurrency(kpis.fraudAvgAmount, 2)}`}
          icon={<DollarSign className="h-4 w-4" />}
          accentColor="#F97316"
          glowColor="amber"
          reducedMotion={prefersReducedMotion}
        />
        <KpiCard
          title="Unlabelled Amount Outliers"
          value={kpis.nonLabelledOutliers}
          formatter={(v) => formatNumber(Math.round(v))}
          subtitle={`Legit rows with z ≥ ${settings.anomalyZThreshold.toFixed(1)}`}
          icon={<Activity className="h-4 w-4" />}
          accentColor="#9B5CFF"
          glowColor="violet"
          reducedMotion={prefersReducedMotion}
        />
      </div>

      {/* Row 1: Distribution + Fraud Trend Over Time */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <ChartCard
          className="lg:col-span-4"
          title="Fraud vs Legitimate Split"
          subtitle="Confirmed dataset label distribution"
        >
          <div className="flex h-[260px] flex-col justify-between">
            <div className="h-[175px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={splitData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius="62%"
                    outerRadius="86%"
                    stroke="none"
                    isAnimationActive={!prefersReducedMotion}
                  >
                    {splitData.map((d) => (
                      <Cell key={d.name} fill={d.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip valueFormatter={(v) => `${formatNumber(v)} txns`} />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2 border-t border-slate-200/70 pt-3 text-xs dark:border-white/[0.06]">
              <div className="flex justify-between tabular-nums">
                <span className="text-slate-500">Legitimate avg ticket</span>
                <span className="font-mono text-[#20D6A2]">
                  {formatCurrency(kpis.legitimateAvgAmount, 2)}
                </span>
              </div>
              <div className="flex justify-between tabular-nums">
                <span className="text-slate-500">Labelled fraud avg ticket</span>
                <span className="font-mono text-[#F87171]">
                  {formatCurrency(kpis.fraudAvgAmount, 2)}
                </span>
              </div>
            </div>
          </div>
        </ChartCard>

        <ChartCard
          className="lg:col-span-8"
          title={isDailyTrend ? 'Labelled Fraud Trend (Daily)' : 'Labelled Fraud Trend (Monthly)'}
          subtitle="Incident count (bars) & fraud rate % (line) over active period"
        >
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={trendData} margin={{ top: 10, right: 16, left: -10, bottom: 4 }}>
                <CartesianGrid stroke={gridStroke} vertical={false} />
                <XAxis
                  dataKey={isDailyTrend ? 'key' : 'label'}
                  tickFormatter={(v) => (isDailyTrend ? formatDateAxis(v) : v)}
                  tick={{ fill: axisTick, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="left"
                  domain={[0, (dataMax: number) => Math.max(2, Math.ceil(dataMax * 1.2))]}
                  tick={{ fill: axisTick, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  domain={[0, (dataMax: number) => Math.max(1, Math.ceil(dataMax * 1.25))]}
                  tick={{ fill: '#FFB84D', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${v}%`}
                />
                <Tooltip
                  content={
                    <CustomTooltip
                      labelFormatter={(v) => (isDailyTrend ? formatDateAxis(v) : v)}
                      valueFormatter={(val, name) =>
                        name.includes('Rate') ? `${val.toFixed(2)}%` : `${val} records`
                      }
                    />
                  }
                />
                <Bar
                  yAxisId="left"
                  dataKey="fraudCount"
                  name="Fraud Count"
                  fill="#F05252"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={36}
                  isAnimationActive={!prefersReducedMotion}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="fraudRate"
                  name="Fraud Rate %"
                  stroke="#FFB84D"
                  strokeWidth={2}
                  dot={{ r: 3.5, fill: '#070B18', stroke: '#FFB84D', strokeWidth: 2 }}
                  isAnimationActive={!prefersReducedMotion}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Row 2: Fraud by Category + Fraud by Hour */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <ChartCard
          className="lg:col-span-6"
          title="Fraud by Transaction Category"
          subtitle="Categories ranked by labelled fraud count or rate"
          rightSlot={
            <div className="flex rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 dark:border-white/10 dark:bg-white/[0.03]">
              <button
                onClick={() => setCatMetric('fraudCount')}
                className={`rounded-md px-2 py-1 text-[11px] font-medium ${
                  catMetric === 'fraudCount' ? 'bg-[#F05252]/20 text-[#F87171]' : 'text-slate-500'
                }`}
              >
                Count
              </button>
              <button
                onClick={() => setCatMetric('fraudRate')}
                className={`rounded-md px-2 py-1 text-[11px] font-medium ${
                  catMetric === 'fraudRate' ? 'bg-[#F05252]/20 text-[#F87171]' : 'text-slate-500'
                }`}
              >
                Rate %
              </button>
            </div>
          }
        >
          <div className="h-[270px] w-full">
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
                  tickFormatter={(v) => (catMetric === 'fraudRate' ? `${v}%` : String(v))}
                />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={114}
                  interval={0}
                  tick={{ fill: isDark ? '#cbd5e1' : '#334155', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  content={
                    <CustomTooltip
                      valueFormatter={(v) =>
                        catMetric === 'fraudRate' ? `${v.toFixed(2)}%` : `${v} incidents`
                      }
                    />
                  }
                />
                <Bar
                  dataKey={catMetric}
                  name={catMetric === 'fraudRate' ? 'Fraud Rate' : 'Fraud Count'}
                  fill="#F05252"
                  radius={[0, 4, 4, 0]}
                  maxBarSize={18}
                  isAnimationActive={!prefersReducedMotion}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          className="lg:col-span-6"
          title="Fraud by Hour of Day"
          subtitle="Hourly distribution of labelled fraudulent transactions"
        >
          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={hourly} margin={{ top: 10, right: 14, left: -12, bottom: 4 }}>
                <CartesianGrid stroke={gridStroke} vertical={false} />
                <XAxis
                  dataKey="hour"
                  tick={{ fill: axisTick, fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  interval={1}
                  tickFormatter={(h) => `${h}`}
                />
                <YAxis yAxisId="l" tick={{ fill: axisTick, fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis
                  yAxisId="r"
                  orientation="right"
                  tick={{ fill: '#FFB84D', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${v}%`}
                />
                <Tooltip
                  content={
                    <CustomTooltip
                      labelFormatter={(h) => `${String(h).padStart(2, '0')}:00`}
                      valueFormatter={(v, name) =>
                        name.includes('Rate') ? `${v.toFixed(2)}%` : `${v} fraud`
                      }
                    />
                  }
                />
                <Bar
                  yAxisId="l"
                  dataKey="fraudCount"
                  name="Fraud Count"
                  fill="#F97316"
                  radius={[3, 3, 0, 0]}
                  isAnimationActive={!prefersReducedMotion}
                />
                <Line
                  yAxisId="r"
                  type="monotone"
                  dataKey="fraudRate"
                  name="Hourly Fraud Rate %"
                  stroke="#F05252"
                  strokeWidth={1.8}
                  dot={false}
                  isAnimationActive={!prefersReducedMotion}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Row 3: Fraud by Amount Tier + Dollar Range */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <ChartCard
          className="lg:col-span-5"
          title="Fraud by Dataset Amount Tier"
          subtitle="Observed fraud count & rate inside each tier"
        >
          <div className="space-y-3.5 pt-2">
            {amtTiers.map((t) => (
              <div key={t.tier} className="rounded-lg border border-slate-200/70 bg-slate-100/50 p-3 dark:border-white/[0.06] dark:bg-white/[0.02]">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">{t.tier}</span>
                  <span className="font-mono font-semibold text-[#F87171] tabular-nums">
                    {formatPercent(t.fraudRate, 2)} rate
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/[0.07]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#F97316] to-[#F05252]"
                    style={{ width: `${Math.min(100, Math.max(2, t.fraudRate * 3))}%` }}
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500 tabular-nums">
                  {t.fraudCount} labelled fraud out of {t.txns.toLocaleString()} transactions (
                  {formatCurrency(t.amount, 0)} tier spend)
                </p>
              </div>
            ))}
          </div>
        </ChartCard>

        <ChartCard
          className="lg:col-span-7"
          title="Fraud by Transaction Amount Range"
          subtitle="Labelled fraud count across fine-grained dollar brackets"
        >
          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={amtBins} margin={{ top: 20, right: 18, left: -10, bottom: 4 }}>
                <CartesianGrid stroke={gridStroke} vertical={false} />
                <XAxis dataKey="label" tick={{ fill: axisTick, fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis
                  yAxisId="l"
                  domain={[0, (dataMax: number) => Math.max(4, Math.ceil(dataMax * 1.22))]}
                  tick={{ fill: axisTick, fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="r"
                  orientation="right"
                  domain={[0, (dataMax: number) => Math.max(5, Math.ceil(dataMax * 1.25))]}
                  tick={{ fill: '#FFB84D', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${v}%`}
                />
                <Tooltip
                  content={
                    <CustomTooltip
                      valueFormatter={(v, name) =>
                        name.includes('Rate') ? `${v.toFixed(2)}%` : `${v} incidents`
                      }
                    />
                  }
                />
                <Bar
                  yAxisId="l"
                  dataKey="fraudCount"
                  name="Labelled Fraud"
                  fill="#F05252"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={42}
                  isAnimationActive={!prefersReducedMotion}
                />
                <Line
                  yAxisId="r"
                  type="monotone"
                  dataKey="fraudRate"
                  name="Fraud Rate %"
                  stroke="#FFB84D"
                  strokeWidth={2}
                  dot={{ r: 3.5, fill: '#070B18', stroke: '#FFB84D', strokeWidth: 2 }}
                  isAnimationActive={!prefersReducedMotion}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Row 4: Scoped Record Review Table */}
      <ChartCard
        title="Risk Review Table"
        subtitle="Toggle clearly between confirmed dataset fraud labels and statistical outliers"
        rightSlot={
          <div className="flex flex-wrap rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 dark:border-white/10 dark:bg-white/[0.03]">
            <button
              onClick={() => setTableScope('fraud')}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium ${
                tableScope === 'fraud' ? 'bg-[#F05252]/20 text-[#F87171]' : 'text-slate-500'
              }`}
            >
              Labelled Fraud ({kpis.fraudTransactions})
            </button>
            <button
              onClick={() => setTableScope('outliers')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium ${
                tableScope === 'outliers' ? 'bg-[#FFB84D]/20 text-[#FFB84D]' : 'text-slate-500'
              }`}
            >
              <AlertTriangle className="h-3 w-3" />
              Outliers Only ({kpis.nonLabelledOutliers})
            </button>
            <button
              onClick={() => setTableScope('all')}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium ${
                tableScope === 'all' ? 'bg-[#00D4FF]/15 text-[#00D4FF]' : 'text-slate-500'
              }`}
            >
              All ({kpis.totalTransactions})
            </button>
          </div>
        }
      >
        <TransactionTable
          transactions={scopedRecords}
          stripMerchantPrefix={settings.stripMerchantPrefix}
          anomalyZThreshold={settings.anomalyZThreshold}
          currencyDecimals={settings.currencyDecimals}
          exportFileName={`nexus_${tableScope}_records.csv`}
          title={
            tableScope === 'fraud'
              ? 'Confirmed Labelled Fraud Records (is_fraud = 1)'
              : tableScope === 'outliers'
                ? `Exploratory Statistical Outliers (Legitimate, z ≥ ${settings.anomalyZThreshold.toFixed(1)})`
                : 'All Active Transactions'
          }
        />
      </ChartCard>
    </div>
  );
};
