import React from 'react';
import { Eye, Moon, ShieldCheck, Sliders, Sun, Box } from 'lucide-react';
import { useData } from '../context/DataContext';
import { GlassCard } from '../components/ui/GlassCard';

export const SettingsPage: React.FC = () => {
  const { settings, updateSettings, pushToast } = useData();

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <h1 className="font-display text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
          Settings
        </h1>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Configure appearance, 3D rendering, data sanitization, and exploratory anomaly thresholds.
        </p>
      </div>

      {/* Appearance & 3D */}
      <GlassCard className="p-6">
        <div className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
          <Box className="h-3.5 w-3.5 text-[#00D4FF]" />
          Interface &amp; 3D Performance
        </div>

        <div className="divide-y divide-slate-200/70 dark:divide-white/[0.06]">
          <div className="flex flex-wrap items-center justify-between gap-4 py-4 first:pt-0">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">Color Theme</p>
              <p className="text-xs text-slate-500">
                Institutional midnight navy dark mode or crisp daylight analytical mode.
              </p>
            </div>
            <div className="flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-white/10 dark:bg-white/[0.04]">
              <button
                onClick={() => updateSettings({ theme: 'dark' })}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium ${
                  settings.theme === 'dark'
                    ? 'bg-[#00D4FF]/20 text-[#00D4FF]'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                Dark
              </button>
              <button
                onClick={() => updateSettings({ theme: 'light' })}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium ${
                  settings.theme === 'light'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                Light
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 py-4">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                3D Ambient Background Layer
              </p>
              <p className="text-xs text-slate-500">
                Subtle low-opacity Three.js architectural geometry behind dashboard pages.
              </p>
            </div>
            <button
              onClick={() => updateSettings({ enable3DAmbient: !settings.enable3DAmbient })}
              className={`relative h-6 w-11 rounded-full transition-colors ${
                settings.enable3DAmbient ? 'bg-[#00D4FF]' : 'bg-slate-600/50'
              }`}
              role="switch"
              aria-checked={settings.enable3DAmbient}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                  settings.enable3DAmbient ? 'left-[22px]' : 'left-0.5'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 py-4 last:pb-0">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                Force Reduced Motion
              </p>
              <p className="text-xs text-slate-500">
                Pauses 3D card oscillation, counter easing, and chart entry transitions.
              </p>
            </div>
            <button
              onClick={() =>
                updateSettings({ reducedMotionOverride: !settings.reducedMotionOverride })
              }
              className={`relative h-6 w-11 rounded-full transition-colors ${
                settings.reducedMotionOverride ? 'bg-[#00D4FF]' : 'bg-slate-600/50'
              }`}
              role="switch"
              aria-checked={settings.reducedMotionOverride}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                  settings.reducedMotionOverride ? 'left-[22px]' : 'left-0.5'
                }`}
              />
            </button>
          </div>
        </div>
      </GlassCard>

      {/* Analytical Display & Anomaly Threshold */}
      <GlassCard className="p-6">
        <div className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
          <Sliders className="h-3.5 w-3.5 text-[#00D4FF]" />
          Analytics &amp; Display Parameters
        </div>

        <div className="divide-y divide-slate-200/70 dark:divide-white/[0.06]">
          <div className="flex items-center justify-between gap-4 py-4 first:pt-0">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                Clean Sparkov <span className="font-mono text-xs text-[#FFB84D]">fraud_</span> Merchant Prefix
              </p>
              <p className="text-xs text-slate-500">
                All 693 merchants in <span className="font-mono">final_dataset.csv</span> begin with synthetic prefix <span className="font-mono">fraud_</span> regardless of label. Disable to inspect raw strings.
              </p>
            </div>
            <button
              onClick={() => {
                updateSettings({ stripMerchantPrefix: !settings.stripMerchantPrefix });
                pushToast(
                  'info',
                  'Merchant Display Updated',
                  !settings.stripMerchantPrefix
                    ? 'Stripping upstream "fraud_" prefix.'
                    : 'Showing raw CSV merchant strings.',
                );
              }}
              className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                settings.stripMerchantPrefix ? 'bg-[#00D4FF]' : 'bg-slate-600/50'
              }`}
              role="switch"
              aria-checked={settings.stripMerchantPrefix}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                  settings.stripMerchantPrefix ? 'left-[22px]' : 'left-0.5'
                }`}
              />
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 py-4">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                Currency Precision
              </p>
              <p className="text-xs text-slate-500">
                Decimal places shown on gross KPIs and transaction table amounts.
              </p>
            </div>
            <div className="flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-white/10 dark:bg-white/[0.04]">
              <button
                onClick={() => updateSettings({ currencyDecimals: 0 })}
                className={`rounded-md px-3 py-1 text-xs font-mono ${
                  settings.currencyDecimals === 0
                    ? 'bg-[#00D4FF]/20 text-[#00D4FF]'
                    : 'text-slate-500'
                }`}
              >
                $1,250
              </button>
              <button
                onClick={() => updateSettings({ currencyDecimals: 2 })}
                className={`rounded-md px-3 py-1 text-xs font-mono ${
                  settings.currencyDecimals === 2
                    ? 'bg-[#00D4FF]/20 text-[#00D4FF]'
                    : 'text-slate-500'
                }`}
              >
                $1,250.45
              </button>
            </div>
          </div>

          <div className="py-4 last:pb-0">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-white">
                  Statistical Outlier Threshold (z-score)
                </p>
                <p className="text-xs text-slate-500">
                  Adjusts exploratory outlier flagging only — does not alter dataset <span className="font-mono">is_fraud</span> ground truth labels.
                </p>
              </div>
              <span className="rounded-md bg-[#FFB84D]/15 px-2.5 py-1 font-mono text-sm font-semibold text-[#FFB84D] tabular-nums">
                {settings.anomalyZThreshold.toFixed(1)} σ
              </span>
            </div>
            <input
              type="range"
              min={2.0}
              max={5.0}
              step={0.5}
              value={settings.anomalyZThreshold}
              onChange={(e) =>
                updateSettings({ anomalyZThreshold: parseFloat(e.target.value) })
              }
              className="mt-3 h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-[#00D4FF] dark:bg-white/10"
            />
            <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-500">
              <span>2.0 σ (Sensitive)</span>
              <span>3.0 σ (Standard)</span>
              <span>5.0 σ (Extreme)</span>
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Privacy & Governance */}
      <GlassCard className="p-6">
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
          <ShieldCheck className="h-3.5 w-3.5 text-[#20D6A2]" />
          Privacy &amp; Analytical Governance
        </div>
        <div className="space-y-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
          <p className="flex items-start gap-2">
            <Eye className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
            All CSV processing happens exclusively inside your browser via PapaParse. No transaction data is uploaded to any external backend or third-party API.
          </p>
          <p>
            When raw transaction files containing <span className="font-mono">cc_num</span>, names, street addresses, or DOB fields are imported, sensitive columns are stripped or masked immediately during parsing.
          </p>
          <p>
            Confirmed fraud metrics reflect static historical CSV labels (<span className="font-mono">is_fraud</span>). Nexus Finance does not provide real-time payment authorization, fraud scoring APIs, or live bank alerting.
          </p>
        </div>
      </GlassCard>
    </div>
  );
};
