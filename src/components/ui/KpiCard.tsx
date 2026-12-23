import React, { useEffect, useRef, useState } from 'react';
import { Area, AreaChart, ResponsiveContainer } from 'recharts';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { GlassCard } from './GlassCard';
import type { PeriodDelta } from '../../utils/analytics';

interface KpiCardProps {
  title: string;
  value: number;
  formatter: (val: number) => string;
  subtitle?: string;
  icon: React.ReactNode;
  accentColor: string;
  glowColor?: 'cyan' | 'blue' | 'violet' | 'emerald' | 'amber' | 'crimson';
  delta?: PeriodDelta | null;
  deltaInvertGood?: boolean;
  sparkline?: { label: string; value: number }[];
  reducedMotion?: boolean;
}

export const KpiCard: React.FC<KpiCardProps> = ({
  title,
  value,
  formatter,
  subtitle,
  icon,
  accentColor,
  glowColor = 'cyan',
  delta,
  deltaInvertGood = false,
  sparkline = [],
  reducedMotion = false,
}) => {
  const [displayValue, setDisplayValue] = useState(value);
  const prevRef = useRef(0);

  useEffect(() => {
    if (reducedMotion) {
      setDisplayValue(value);
      prevRef.current = value;
      return;
    }
    const start = prevRef.current;
    const end = value;
    const duration = 680;
    const startTime = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const elapsed = Math.max(0, now - startTime);
      const progress = Math.max(0, Math.min(1, elapsed / duration));
      // Cubic ease-out clamped strictly within [0, 1]
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(start + (end - start) * eased);
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        prevRef.current = end;
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, reducedMotion]);

  const gradientId = `spark-${title.replace(/[^a-zA-Z0-9]/g, '')}`;

  const deltaColor = !delta
    ? ''
    : delta.direction === 'flat'
      ? 'text-slate-400 bg-slate-500/10'
      : (delta.direction === 'up') !== deltaInvertGood
        ? 'text-[#20D6A2] bg-[#20D6A2]/10'
        : 'text-[#F05252] bg-[#F05252]/10';

  return (
    <GlassCard
      tilt={!reducedMotion}
      maxTilt={3.8}
      glowColor={glowColor}
      className="flex h-full flex-col justify-between p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-medium uppercase tracking-[0.09em] text-slate-500 dark:text-slate-400">
            {title}
          </p>
          <p className="mt-2 font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-white tabular-nums xl:text-[26px]">
            {formatter(displayValue)}
          </p>
        </div>
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200/80 dark:border-white/10"
          style={{
            color: accentColor,
            backgroundColor: `${accentColor}14`,
          }}
        >
          {icon}
        </div>
      </div>

      <div className="mt-4 flex items-end justify-between gap-2">
        <div className="min-w-0 space-y-1">
          {delta ? (
            <span
              className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[11px] font-medium tabular-nums ${deltaColor}`}
            >
              {delta.direction === 'up' && <ArrowUpRight className="h-3 w-3" />}
              {delta.direction === 'down' && <ArrowDownRight className="h-3 w-3" />}
              {delta.direction === 'flat' && <Minus className="h-3 w-3" />}
              {delta.pct > 0 ? '+' : ''}
              {delta.pct.toFixed(1)}%
              <span className="ml-1 font-normal opacity-80">{delta.label}</span>
            </span>
          ) : (
            <span className="inline-block text-[11px] text-slate-500 dark:text-slate-500">
              {subtitle ?? 'Active selection'}
            </span>
          )}
          {delta && subtitle && (
            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{subtitle}</p>
          )}
        </div>

        {sparkline.length >= 2 && (
          <div className="h-9 w-20 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sparkline} margin={{ top: 2, right: 0, left: 0, bottom: 2 }}>
                <defs>
                  <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={accentColor} stopOpacity={0.32} />
                    <stop offset="100%" stopColor={accentColor} stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke={accentColor}
                  strokeWidth={1.6}
                  fill={`url(#${gradientId})`}
                  isAnimationActive={!reducedMotion}
                  dot={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </GlassCard>
  );
};
