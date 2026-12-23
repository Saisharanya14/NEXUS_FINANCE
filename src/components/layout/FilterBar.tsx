import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { RotateCcw, SlidersHorizontal, ChevronDown } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { formatCategoryLabel } from '../../utils/format';

export const FilterBar: React.FC = () => {
  const {
    filters,
    setFilter,
    resetFilters,
    activeFilterCount,
    filterOptions,
    filteredTransactions,
    transactions,
  } = useData();
  const [expanded, setExpanded] = useState(false);

  const selectClass =
    'rounded-lg border border-slate-200 bg-white/80 px-2.5 py-1.5 text-xs text-slate-800 focus:border-[#00D4FF]/50 focus:outline-none dark:border-white/10 dark:bg-[#0D1426] dark:text-slate-200';

  return (
    <div className="no-print mb-5 rounded-xl border border-slate-200/80 bg-white/60 px-4 py-2.5 backdrop-blur-md dark:border-white/[0.07] dark:bg-[#0D1426]/65">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-100/80 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-[#00D4FF]/40 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-200"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#00D4FF]" />
            Filters
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-[#00D4FF]/20 px-1.5 py-0.2 text-[10px] font-semibold text-[#00D4FF]">
                {activeFilterCount}
              </span>
            )}
            <ChevronDown
              className={`h-3.5 w-3.5 text-slate-400 transition-transform ${
                expanded ? 'rotate-180' : ''
              }`}
            />
          </button>

          {/* Quick High-Value Filters Always Visible */}
          <select
            value={filters.fraudStatus}
            onChange={(e) =>
              setFilter('fraudStatus', e.target.value as 'all' | 'fraud' | 'legit')
            }
            className={selectClass}
            aria-label="Filter by fraud label"
          >
            <option value="all">All Labels</option>
            <option value="fraud">Labelled Fraud Only</option>
            <option value="legit">Legitimate Only</option>
          </select>

          <select
            value={filters.category}
            onChange={(e) => setFilter('category', e.target.value)}
            className={selectClass}
            aria-label="Filter by category"
          >
            <option value="all">All Categories</option>
            {filterOptions.categories.map((c) => (
              <option key={c} value={c}>
                {formatCategoryLabel(c)}
              </option>
            ))}
          </select>

          {activeFilterCount > 0 && (
            <button
              onClick={resetFilters}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-[#00D4FF] transition-colors hover:bg-[#00D4FF]/10"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          )}
        </div>

        <p className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
          Showing{' '}
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {filteredTransactions.length.toLocaleString()}
          </span>{' '}
          of {transactions.length.toLocaleString()} transactions
        </p>
      </div>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden"
          >
            <div className="mt-3 grid grid-cols-2 gap-3 border-t border-slate-200/80 pt-3 dark:border-white/[0.07] sm:grid-cols-3 lg:grid-cols-6">
              <label className="flex flex-col gap-1 text-[10px] font-medium uppercase tracking-wider text-slate-500">
                Date From
                <input
                  type="date"
                  value={filters.dateFrom}
                  min={filterOptions.minDate}
                  max={filterOptions.maxDate}
                  onChange={(e) => setFilter('dateFrom', e.target.value)}
                  className={selectClass}
                />
              </label>

              <label className="flex flex-col gap-1 text-[10px] font-medium uppercase tracking-wider text-slate-500">
                Date To
                <input
                  type="date"
                  value={filters.dateTo}
                  min={filterOptions.minDate}
                  max={filterOptions.maxDate}
                  onChange={(e) => setFilter('dateTo', e.target.value)}
                  className={selectClass}
                />
              </label>

              <label className="flex flex-col gap-1 text-[10px] font-medium uppercase tracking-wider text-slate-500">
                Gender
                <select
                  value={filters.gender}
                  onChange={(e) => setFilter('gender', e.target.value)}
                  className={selectClass}
                >
                  <option value="all">All</option>
                  {filterOptions.genders.map((g) => (
                    <option key={g} value={g}>
                      {g === 'F' ? 'Female (F)' : g === 'M' ? 'Male (M)' : g}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1 text-[10px] font-medium uppercase tracking-wider text-slate-500">
                Age Group
                <select
                  value={filters.ageGroup}
                  onChange={(e) => setFilter('ageGroup', e.target.value)}
                  className={selectClass}
                >
                  <option value="all">All Ages</option>
                  {filterOptions.ageGroups.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1 text-[10px] font-medium uppercase tracking-wider text-slate-500">
                State
                <select
                  value={filters.state}
                  onChange={(e) => setFilter('state', e.target.value)}
                  className={selectClass}
                >
                  <option value="all">All States</option>
                  {filterOptions.states.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1 text-[10px] font-medium uppercase tracking-wider text-slate-500">
                Amount Tier
                <select
                  value={filters.amountCategory}
                  onChange={(e) => setFilter('amountCategory', e.target.value)}
                  className={selectClass}
                >
                  <option value="all">All Tiers</option>
                  {filterOptions.amountCategories.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
