import React, { useMemo, useState } from 'react';
import { geoAlbersUsa, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import usStatesAtlas from 'us-atlas/states-10m.json';
import type { StateStat } from '../../utils/analytics';
import { STATE_FIPS_TO_ABBR, formatCurrency, formatPercent } from '../../utils/format';

type MetricMode = 'amount' | 'txns' | 'fraudRate' | 'customers';

interface UsGeoMapProps {
  stateStats: StateStat[];
  isDark: boolean;
  selectedState: string;
  onSelectState: (abbr: string) => void;
}

export const UsGeoMap: React.FC<UsGeoMapProps> = ({
  stateStats,
  isDark,
  selectedState,
  onSelectState,
}) => {
  const [metric, setMetric] = useState<MetricMode>('amount');
  const [hovered, setHovered] = useState<{ stat: StateStat | null; abbr: string; x: number; y: number } | null>(null);

  const statByAbbr = useMemo(() => {
    const m = new Map<string, StateStat>();
    stateStats.forEach((s) => m.set(s.state, s));
    return m;
  }, [stateStats]);

  const paths = useMemo(() => {
    const topo = usStatesAtlas as unknown as Topology<{ states: GeometryCollection }>;
    const geo = feature(topo, topo.objects.states);
    const projection = geoAlbersUsa().fitSize([880, 500], geo);
    const pathGen = geoPath(projection);
    return geo.features
      .map((f) => {
        const fips = String(f.id ?? '').padStart(2, '0');
        const abbr = STATE_FIPS_TO_ABBR[fips];
        const d = pathGen(f);
        if (!abbr || !d) return null;
        return { abbr, d };
      })
      .filter((x): x is { abbr: string; d: string } => x !== null);
  }, []);

  const maxVal = useMemo(() => {
    if (stateStats.length === 0) return 1;
    return Math.max(
      ...stateStats.map((s) =>
        metric === 'amount'
          ? s.amount
          : metric === 'txns'
            ? s.txns
            : metric === 'fraudRate'
              ? s.fraudRate
              : s.customers,
      ),
      0.01,
    );
  }, [stateStats, metric]);

  const getFill = (stat: StateStat | undefined, abbr: string): string => {
    if (!stat) return isDark ? '#10182b' : '#e2e8f0';
    const raw =
      metric === 'amount'
        ? stat.amount
        : metric === 'txns'
          ? stat.txns
          : metric === 'fraudRate'
            ? stat.fraudRate
            : stat.customers;
    const ratio = Math.max(0, Math.min(1, raw / maxVal));

    if (selectedState === abbr) return metric === 'fraudRate' ? '#F05252' : '#00D4FF';

    if (metric === 'fraudRate') {
      if (stat.fraudCount === 0) return isDark ? '#131d32' : '#e2e8f0';
      const alpha = 0.28 + ratio * 0.72;
      return `rgba(240, 82, 82, ${alpha.toFixed(2)})`;
    }
    if (metric === 'customers') {
      const alpha = 0.2 + ratio * 0.78;
      return `rgba(66, 99, 235, ${alpha.toFixed(2)})`;
    }
    const alpha = 0.16 + ratio * 0.8;
    return `rgba(0, 212, 255, ${alpha.toFixed(2)})`;
  };

  const modes: { id: MetricMode; label: string }[] = [
    { id: 'amount', label: 'Spend ($)' },
    { id: 'txns', label: 'Volume' },
    { id: 'customers', label: 'Customers' },
    { id: 'fraudRate', label: 'Fraud Rate' },
  ];

  return (
    <div className="relative flex flex-col">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-slate-100/80 p-1 dark:border-white/10 dark:bg-white/[0.03]">
          {modes.map((m) => (
            <button
              key={m.id}
              onClick={() => setMetric(m.id)}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                metric === m.id
                  ? m.id === 'fraudRate'
                    ? 'bg-[#F05252]/20 text-[#F87171]'
                    : 'bg-[#00D4FF]/15 text-[#00D4FF]'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
        {selectedState !== 'all' && (
          <button
            onClick={() => onSelectState('all')}
            className="text-[11px] font-medium text-[#00D4FF] hover:underline"
          >
            Clear state ({selectedState})
          </button>
        )}
      </div>

      <div
        className="relative w-full overflow-hidden rounded-lg border border-slate-200/70 bg-slate-50/70 p-2 dark:border-white/[0.06] dark:bg-[#080d1a]/70"
        onMouseLeave={() => setHovered(null)}
      >
        <svg viewBox="0 0 880 500" className="h-auto w-full select-none" role="img" aria-label="US state transaction map">
          {paths.map(({ abbr, d }) => {
            const stat = statByAbbr.get(abbr);
            const isSel = selectedState === abbr;
            return (
              <path
                key={abbr}
                d={d}
                fill={getFill(stat, abbr)}
                stroke={
                  isSel
                    ? '#ffffff'
                    : isDark
                      ? 'rgba(7, 11, 24, 0.85)'
                      : 'rgba(255, 255, 255, 0.9)'
                }
                strokeWidth={isSel ? 1.8 : 0.8}
                className="cursor-pointer transition-opacity duration-150 hover:opacity-85"
                onClick={() => onSelectState(selectedState === abbr ? 'all' : abbr)}
                onMouseMove={(e) => {
                  const rect = e.currentTarget.ownerSVGElement?.getBoundingClientRect();
                  if (!rect) return;
                  setHovered({
                    stat: stat ?? null,
                    abbr,
                    x: e.clientX - rect.left,
                    y: e.clientY - rect.top,
                  });
                }}
              />
            );
          })}
        </svg>

        {hovered && (
          <div
            className="pointer-events-none absolute z-20 min-w-[180px] rounded-lg border border-slate-200 bg-white/95 px-3 py-2 text-xs shadow-xl backdrop-blur-md dark:border-slate-700/80 dark:bg-[#0B1224]/95"
            style={{
              left: Math.min(hovered.x + 14, 520),
              top: Math.max(8, hovered.y - 12),
            }}
          >
            <p className="font-semibold text-slate-900 dark:text-white">
              {hovered.stat?.stateName ?? hovered.abbr} ({hovered.abbr})
            </p>
            {hovered.stat ? (
              <div className="mt-1.5 space-y-0.5 text-[11px] tabular-nums">
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500">Spend</span>
                  <span className="font-mono text-slate-900 dark:text-slate-100">
                    {formatCurrency(hovered.stat.amount)}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500">Transactions</span>
                  <span className="font-mono text-slate-900 dark:text-slate-100">
                    {hovered.stat.txns.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500">Customers</span>
                  <span className="font-mono text-slate-900 dark:text-slate-100">
                    {hovered.stat.customers.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500">Labelled Fraud</span>
                  <span className="font-mono text-[#F87171]">
                    {hovered.stat.fraudCount} ({formatPercent(hovered.stat.fraudRate, 2)})
                  </span>
                </div>
              </div>
            ) : (
              <p className="mt-1 text-[11px] text-slate-500">No records in filter</p>
            )}
          </div>
        )}
      </div>

      <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
        Click any state to cross-filter all dashboard pages. Powered by official US Census boundaries (us-atlas).
      </p>
    </div>
  );
};
