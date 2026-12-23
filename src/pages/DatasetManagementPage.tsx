import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  RotateCcw,
  ShieldCheck,
  UploadCloud,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { formatBytes } from '../utils/format';
import { downloadCsv } from '../utils/export';
import { GlassCard } from '../components/ui/GlassCard';
import type { DatasetValidationReport } from '../types/data';

const ReportCard: React.FC<{ title: string; report: DatasetValidationReport | null }> = ({
  title,
  report,
}) => {
  if (!report) {
    return (
      <GlassCard className="p-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</p>
        <p className="mt-3 text-xs text-slate-500">No dataset report available yet.</p>
      </GlassCard>
    );
  }

  return (
    <GlassCard className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            {title}
          </p>
          <h3 className="mt-1 truncate font-mono text-sm font-semibold text-slate-900 dark:text-white">
            {report.fileName}
          </h3>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Schema: <span className="font-mono text-slate-300">{report.schemaType}</span> ·{' '}
            {formatBytes(report.fileSizeBytes)} · Source: {report.source}
          </p>
        </div>
        {report.valid ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#20D6A2]/15 px-2 py-1 text-[11px] font-medium text-[#20D6A2]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Valid
          </span>
        ) : (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#F05252]/15 px-2 py-1 text-[11px] font-medium text-[#F87171]">
            <AlertTriangle className="h-3.5 w-3.5" />
            Invalid
          </span>
        )}
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3 rounded-lg border border-slate-200/70 bg-slate-100/60 p-3 text-xs dark:border-white/[0.06] dark:bg-white/[0.02] tabular-nums">
        <div>
          <p className="text-[10px] text-slate-500">Valid Rows</p>
          <p className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-white">
            {report.validRowCount.toLocaleString()}
          </p>
        </div>
        <div>
          <p className="text-[10px] text-slate-500">Dropped Rows</p>
          <p className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-white">
            {report.droppedRowCount.toLocaleString()}
          </p>
        </div>
        <div>
          <p className="text-[10px] text-slate-500">Columns</p>
          <p className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-white">
            {report.columnsFound.length}
          </p>
        </div>
      </div>

      {report.sensitiveColumnsMasked.length > 0 && (
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-[#20D6A2]/25 bg-[#20D6A2]/[0.06] p-2.5 text-[11px] text-[#20D6A2]">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            PII masked/removed on parse: {report.sensitiveColumnsMasked.join(', ')}
          </span>
        </div>
      )}

      {report.warnings.length > 0 && (
        <div className="mt-3 space-y-1.5">
          {report.warnings.map((w, i) => (
            <div
              key={i}
              className="flex items-start gap-2 rounded-lg border border-[#FFB84D]/25 bg-[#FFB84D]/[0.06] p-2.5 text-[11px] text-[#FFB84D]"
            >
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{w}</span>
            </div>
          ))}
        </div>
      )}

      {/* Missing values table */}
      <div className="mt-4">
        <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          Missing Value Audit
        </p>
        {report.missingFields.length === 0 ? (
          <p className="text-xs text-[#20D6A2]">Zero missing/null values detected across all columns.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-slate-200/70 dark:border-white/[0.06]">
            <table className="w-full text-left text-[11px]">
              <thead>
                <tr className="border-b border-slate-200/70 text-slate-500 dark:border-white/[0.06]">
                  <th className="px-2.5 py-1.5">Column</th>
                  <th className="px-2.5 py-1.5 text-right">Nulls</th>
                  <th className="px-2.5 py-1.5">Handling Strategy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/50 dark:divide-white/[0.04]">
                {report.missingFields.map((m) => (
                  <tr key={m.column}>
                    <td className="px-2.5 py-1.5 font-mono text-slate-800 dark:text-slate-200">
                      {m.column}
                    </td>
                    <td className="px-2.5 py-1.5 text-right font-mono tabular-nums text-[#FFB84D]">
                      {m.missingCount} ({m.missingPct.toFixed(1)}%)
                    </td>
                    <td className="px-2.5 py-1.5 text-slate-500">{m.filledStrategy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Columns chips */}
      <div className="mt-4">
        <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          Detected Columns
        </p>
        <div className="flex flex-wrap gap-1">
          {report.columnsFound.map((col) => (
            <span
              key={col}
              className="rounded border border-slate-200/80 bg-slate-100/70 px-1.5 py-0.5 font-mono text-[10px] text-slate-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300"
            >
              {col}
            </span>
          ))}
        </div>
      </div>
    </GlassCard>
  );
};

export const DatasetManagementPage: React.FC = () => {
  const {
    uploadCsvFile,
    restoreBundledDatasets,
    transactionReport,
    customerReport,
    transactions,
    settings,
    pushToast,
    loading,
  } = useData();
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    for (const file of Array.from(files)) {
      if (!file.name.toLowerCase().endsWith('.csv')) {
        pushToast('warning', 'Unsupported File', `${file.name} is not a .csv file.`);
        continue;
      }
      await uploadCsvFile(file);
    }
  };

  const handleExportClean = () => {
    downloadCsv(
      'nexus_sanitized_transactions.csv',
      transactions.map((t) => ({
        transaction_date: t.transaction_date,
        trans_date_trans_time: t.trans_date_trans_time,
        customer_id: t.customer_id,
        merchant: settings.stripMerchantPrefix ? t.merchant_clean : t.merchant,
        category: t.category,
        amt: t.amt.toFixed(2),
        city: t.city,
        state: t.state,
        gender: t.gender,
        customer_age: t.customer_age,
        age_group: t.age_group,
        amount_category: t.amount_category,
        hour: t.hour,
        day: t.day,
        month: t.month,
        month_number: t.month_number,
        year: t.year,
        is_fraud: t.is_fraud,
        fraud_status: t.fraud_status,
      })),
    );
    pushToast('success', 'Sanitized CSV Exported', 'Exported without sensitive PII.');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Dataset Management
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Upload, validate, and sanitize CSV datasets locally in your browser using PapaParse. No data leaves your device.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => void restoreBundledDatasets()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-40 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restore Default CSVs
          </button>
          <button
            onClick={handleExportClean}
            disabled={transactions.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#00D4FF] px-3 py-2 text-xs font-semibold text-[#070B18] transition-colors hover:bg-[#33DDFF] disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            Export Clean CSV
          </button>
        </div>
      </div>

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void handleFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        className={`nexus-panel flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-10 text-center transition-all ${
          dragging
            ? 'border-[#00D4FF] bg-[#00D4FF]/[0.06]'
            : 'border-slate-300/80 hover:border-[#00D4FF]/50 dark:border-white/15'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".csv"
          multiple
          className="hidden"
          onChange={(e) => void handleFiles(e.target.files)}
        />
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#00D4FF]/30 bg-[#00D4FF]/10 text-[#00D4FF]">
          <UploadCloud className="h-6 w-6" />
        </div>
        <h3 className="mt-4 font-display text-sm font-semibold text-slate-900 dark:text-white">
          Drop CSV files here or click to browse
        </h3>
        <p className="mt-1.5 max-w-lg text-xs leading-relaxed text-slate-500">
          Supports <span className="font-mono text-slate-300">final_dataset.csv</span>,{' '}
          <span className="font-mono text-slate-300">customer_summary.csv</span>, and raw Sparkov
          files (<span className="font-mono text-slate-300">fraudTrain.csv</span> /{' '}
          <span className="font-mono text-slate-300">fraudTest.csv</span>). Raw card numbers and
          personal identifiers are automatically masked/dropped on ingest.
        </p>
        <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-100/70 px-3 py-1 text-[10px] font-medium text-slate-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-400">
          <Database className="h-3 w-3 text-[#00D4FF]" />
          Client-side streaming cap: 120,000 rows per upload for browser stability
        </div>
      </div>

      {/* Validation Reports */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ReportCard title="Transaction Dataset Validation" report={transactionReport} />
        <ReportCard title="Customer Summary Validation" report={customerReport} />
      </div>
    </div>
  );
};
