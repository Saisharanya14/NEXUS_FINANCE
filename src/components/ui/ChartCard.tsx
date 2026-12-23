import React from 'react';
import { GlassCard } from './GlassCard';

interface ChartCardProps {
  title: string;
  subtitle?: string;
  rightSlot?: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

export const ChartCard: React.FC<ChartCardProps> = ({
  title,
  subtitle,
  rightSlot,
  footer,
  className = '',
  children,
}) => {
  return (
    <GlassCard className={`flex h-full flex-col p-5 ${className}`}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display text-[15px] font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {title}
          </h3>
          {subtitle && (
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
          )}
        </div>
        {rightSlot && <div className="flex shrink-0 items-center gap-2">{rightSlot}</div>}
      </div>
      <div className="min-h-0 flex-1">{children}</div>
      {footer && (
        <div className="mt-3 border-t border-slate-200/70 pt-2.5 text-[11px] text-slate-500 dark:border-white/5 dark:text-slate-400">
          {footer}
        </div>
      )}
    </GlassCard>
  );
};
