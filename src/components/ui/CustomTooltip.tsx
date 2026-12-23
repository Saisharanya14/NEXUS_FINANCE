import React from 'react';

interface TooltipPayloadEntry {
  name?: string;
  value?: number | string;
  color?: string;
  dataKey?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadEntry[];
  label?: string;
  valueFormatter?: (value: number, name: string) => string;
  labelFormatter?: (label: string) => string;
}

export const CustomTooltip: React.FC<CustomTooltipProps> = ({
  active,
  payload,
  label,
  valueFormatter,
  labelFormatter,
}) => {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-lg border border-slate-200 bg-white/95 px-3 py-2 text-xs shadow-xl backdrop-blur-md dark:border-slate-700/80 dark:bg-[#0B1224]/95">
      {label !== undefined && (
        <p className="mb-1.5 border-b border-slate-200 pb-1 font-medium text-slate-800 dark:border-white/10 dark:text-slate-200">
          {labelFormatter ? labelFormatter(String(label)) : String(label)}
        </p>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => {
          const val = Number(entry.value ?? 0);
          const name = String(entry.name ?? entry.dataKey ?? '');
          return (
            <div key={idx} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: entry.color || '#00D4FF' }}
                />
                {name}
              </span>
              <span className="font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                {valueFormatter ? valueFormatter(val, name) : val.toLocaleString()}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
