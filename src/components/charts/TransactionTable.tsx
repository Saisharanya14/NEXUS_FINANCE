import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Download, X } from 'lucide-react';
import type { TransactionRecord } from '../../types/data';
import { RiskBadge } from '../ui/RiskBadge';
import { downloadCsv } from '../../utils/export';
import { formatCategoryLabel, formatCurrency, formatDateShort } from '../../utils/format';

type SortKey = 'trans_date_trans_time' | 'amt' | 'category' | 'customer_id' | 'z_score' | 'is_fraud';

interface TransactionTableProps {
  transactions: TransactionRecord[];
  stripMerchantPrefix: boolean;
  anomalyZThreshold: number;
  currencyDecimals: 0 | 2;
  exportFileName?: string;
  title?: string;
}

export const TransactionTable: React.FC<TransactionTableProps> = ({
  transactions,
  stripMerchantPrefix,
  anomalyZThreshold,
  currencyDecimals,
  exportFileName = 'nexus_transactions_export.csv',
  title = 'Transaction Ledger',
}) => {
  const [sortKey, setSortKey] = useState<SortKey>('trans_date_trans_time');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [pageSize] = useState(12);
  const [selectedRow, setSelectedRow] = useState<TransactionRecord | null>(null);

  const sorted = useMemo(() => {
    const arr = [...transactions];
    arr.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'amt') cmp = a.amt - b.amt;
      else if (sortKey === 'z_score') cmp = (a.z_score ?? 0) - (b.z_score ?? 0);
      else if (sortKey === 'is_fraud') cmp = a.is_fraud - b.is_fraud;
      else if (sortKey === 'customer_id') cmp = Number(a.customer_id) - Number(b.customer_id);
      else cmp = String(a[sortKey]).localeCompare(String(b[sortKey]));
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return arr;
  }, [transactions, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const slice = sorted.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (k: SortKey) => {
    if (sortKey === k) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(k);
      setSortDir('desc');
    }
    setPage(1);
  };

  const handleExport = () => {
    const rows = sorted.map((t) => ({
      transaction_date: t.transaction_date,
      timestamp: t.trans_date_trans_time,
      customer_id: t.customer_id,
      merchant: stripMerchantPrefix ? t.merchant_clean : t.merchant,
      category: t.category,
      amount: t.amt.toFixed(2),
      city: t.city,
      state: t.state,
      gender: t.gender,
      age_group: t.age_group,
      is_fraud_label: t.is_fraud,
      fraud_status: t.fraud_status,
      z_score_indicator: t.z_score ?? 0,
      ...(t.masked_card ? { masked_card: t.masked_card } : {}),
    }));
    downloadCsv(exportFileName, rows);
  };

  const sortIcon = (k: SortKey) => {
    if (sortKey !== k) return null;
    return sortDir === 'asc' ? (
      <ArrowUp className="inline h-3 w-3 text-[#00D4FF]" />
    ) : (
      <ArrowDown className="inline h-3 w-3 text-[#00D4FF]" />
    );
  };

  const hasMaskedCard = useMemo(
    () => transactions.some((t) => Boolean(t.masked_card)),
    [transactions],
  );

  return (
    <div className="relative">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            {title}
          </h4>
          <p className="text-[11px] text-slate-500 tabular-nums">
            {sorted.length.toLocaleString()} matching records · Click a row for field breakdown
          </p>
        </div>
        <button
          onClick={handleExport}
          disabled={sorted.length === 0}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white/80 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-[#00D4FF]/40 hover:text-[#00D4FF] disabled:opacity-40 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-200"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </button>
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200/80 dark:border-white/[0.07]">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200/80 bg-slate-100/70 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:border-white/[0.07] dark:bg-white/[0.03] dark:text-slate-400">
              <th className="cursor-pointer whitespace-nowrap px-3 py-2.5" onClick={() => toggleSort('trans_date_trans_time')}>
                Timestamp {sortIcon('trans_date_trans_time')}
              </th>
              <th className="cursor-pointer whitespace-nowrap px-2.5 py-2.5" onClick={() => toggleSort('customer_id')}>
                Cust {sortIcon('customer_id')}
              </th>
              {hasMaskedCard && <th className="whitespace-nowrap px-2.5 py-2.5">Card</th>}
              <th className="px-2.5 py-2.5">Merchant</th>
              <th className="cursor-pointer whitespace-nowrap px-2.5 py-2.5" onClick={() => toggleSort('category')}>
                Category {sortIcon('category')}
              </th>
              <th className="px-2.5 py-2.5">Location</th>
              <th className="cursor-pointer whitespace-nowrap px-2.5 py-2.5 text-right" onClick={() => toggleSort('amt')}>
                Amount {sortIcon('amt')}
              </th>
              <th className="cursor-pointer whitespace-nowrap px-2.5 py-2.5 text-right" onClick={() => toggleSort('z_score')}>
                z {sortIcon('z_score')}
              </th>
              <th className="cursor-pointer whitespace-nowrap px-3 py-2.5" onClick={() => toggleSort('is_fraud')}>
                Status {sortIcon('is_fraud')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/60 dark:divide-white/[0.05]">
            {slice.length === 0 ? (
              <tr>
                <td colSpan={hasMaskedCard ? 9 : 8} className="px-4 py-10 text-center text-slate-500">
                  No transactions match the current filter criteria.
                </td>
              </tr>
            ) : (
              slice.map((t) => (
                <tr
                  key={t.id}
                  onClick={() => setSelectedRow(t)}
                  className="cursor-pointer transition-colors hover:bg-slate-100/70 dark:hover:bg-white/[0.03]"
                >
                  <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
                    {t.trans_date_trans_time.slice(2, 16)}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-2.5 font-mono text-[11px] text-slate-900 dark:text-slate-200">
                    #{t.customer_id}
                  </td>
                  {hasMaskedCard && (
                    <td className="whitespace-nowrap px-2.5 py-2.5 font-mono text-[11px] text-slate-500">
                      {t.masked_card ?? '—'}
                    </td>
                  )}
                  <td className="max-w-[165px] truncate px-2.5 py-2.5 text-slate-800 dark:text-slate-200" title={stripMerchantPrefix ? t.merchant_clean : t.merchant}>
                    {stripMerchantPrefix ? t.merchant_clean : t.merchant}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-2.5 text-slate-600 dark:text-slate-400">
                    {formatCategoryLabel(t.category)}
                  </td>
                  <td className="max-w-[130px] truncate whitespace-nowrap px-2.5 py-2.5 text-slate-600 dark:text-slate-400">
                    {t.city}, {t.state}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-2.5 text-right font-mono font-medium text-slate-900 dark:text-white tabular-nums">
                    {formatCurrency(t.amt, currencyDecimals)}
                  </td>
                  <td
                    className={`whitespace-nowrap px-2.5 py-2.5 text-right font-mono text-[11px] tabular-nums ${
                      (t.z_score ?? 0) >= anomalyZThreshold
                        ? 'font-semibold text-[#FFB84D]'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {(t.z_score ?? 0).toFixed(2)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5">
                    <RiskBadge
                      isFraud={t.is_fraud}
                      zScore={t.z_score}
                      threshold={anomalyZThreshold}
                    />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
        <span className="tabular-nums">
          Page {safePage} of {totalPages}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-100 disabled:opacity-35 dark:border-white/10 dark:hover:bg-white/5"
            aria-label="Previous page"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-100 disabled:opacity-35 dark:border-white/10 dark:hover:bg-white/5"
            aria-label="Next page"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Row Detail Modal rendered in portal so transforms never clip it */}
      {selectedRow &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
            onClick={() => setSelectedRow(null)}
            role="dialog"
            aria-modal="true"
            aria-label="Transaction record details"
          >
            <div
              className="nexus-panel w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl p-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-3 dark:border-white/10">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">
                    Transaction Record #{selectedRow.id}
                  </p>
                  <h4 className="mt-1 font-display text-lg font-semibold text-slate-900 dark:text-white">
                    {stripMerchantPrefix ? selectedRow.merchant_clean : selectedRow.merchant}
                  </h4>
                </div>
                <button
                  onClick={() => setSelectedRow(null)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-900 dark:hover:bg-white/10 dark:hover:text-white"
                  aria-label="Close transaction details"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 flex items-center justify-between">
                <span className="font-display text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
                  {formatCurrency(selectedRow.amt, 2)}
                </span>
                <RiskBadge
                  isFraud={selectedRow.is_fraud}
                  zScore={selectedRow.z_score}
                  threshold={anomalyZThreshold}
                />
              </div>

              <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 text-xs">
                <div>
                  <dt className="text-slate-500">Date &amp; Time</dt>
                  <dd className="mt-0.5 font-mono text-slate-800 dark:text-slate-200">
                    {formatDateShort(selectedRow.transaction_date)} ·{' '}
                    {selectedRow.trans_date_trans_time.slice(11)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Anonymized Customer</dt>
                  <dd className="mt-0.5 font-mono text-slate-800 dark:text-slate-200">
                    #{selectedRow.customer_id} ({selectedRow.gender}, Age{' '}
                    {selectedRow.customer_age || '—'})
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Category</dt>
                  <dd className="mt-0.5 text-slate-800 dark:text-slate-200">
                    {formatCategoryLabel(selectedRow.category)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Amount Tier</dt>
                  <dd className="mt-0.5 text-slate-800 dark:text-slate-200">
                    {selectedRow.amount_category}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Location</dt>
                  <dd className="mt-0.5 text-slate-800 dark:text-slate-200">
                    {selectedRow.city}, {selectedRow.state}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Dataset Ground Truth</dt>
                  <dd className="mt-0.5 font-mono text-slate-800 dark:text-slate-200">
                    is_fraud={selectedRow.is_fraud} ({selectedRow.fraud_status})
                  </dd>
                </div>
                {selectedRow.masked_card && (
                  <div>
                    <dt className="text-slate-500">Masked Card</dt>
                    <dd className="mt-0.5 font-mono text-slate-800 dark:text-slate-200">
                      {selectedRow.masked_card}
                    </dd>
                  </div>
                )}
                <div>
                  <dt className="text-slate-500">Category z-Score</dt>
                  <dd className="mt-0.5 font-mono text-slate-800 dark:text-slate-200">
                    {(selectedRow.z_score ?? 0).toFixed(2)} σ (threshold{' '}
                    {anomalyZThreshold.toFixed(1)})
                  </dd>
                </div>
              </dl>

              <p className="mt-5 rounded-lg border border-slate-200/80 bg-slate-100/70 p-3 text-[11px] leading-relaxed text-slate-600 dark:border-white/[0.06] dark:bg-white/[0.02] dark:text-slate-400">
                Statistical z-score measures how far this transaction deviates from the mean amount
                within the same merchant category. It is strictly an exploratory indicator — only{' '}
                <span className="font-mono">is_fraud=1</span> represents a confirmed fraud label in
                the uploaded CSV.
              </p>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
};
