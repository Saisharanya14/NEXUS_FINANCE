import type { CustomerSummaryRecord, FilterState, TransactionRecord } from '../types/data';
import {
  AGE_GROUP_ORDER,
  AMOUNT_CATEGORY_ORDER,
  DAY_ORDER,
  STATE_NAMES,
  formatCategoryLabel,
  formatCurrency,
  formatDateShort,
  formatHourLabel,
  formatPercent,
} from './format';

export interface PeriodDelta {
  pct: number;
  label: string; // e.g., 'vs prior day' | 'MoM'
  direction: 'up' | 'down' | 'flat';
}

export interface KpiMetrics {
  totalTransactions: number;
  totalAmount: number;
  uniqueCustomers: number;
  averageAmount: number;
  fraudTransactions: number;
  fraudPercentage: number;
  fraudAmount: number;
  legitimateTransactions: number;
  legitimateAmount: number;
  legitimateAvgAmount: number;
  fraudAvgAmount: number;
  statisticalOutliers: number;
  nonLabelledOutliers: number;
  dateFrom: string;
  dateTo: string;
  distinctDays: number;
  distinctMonths: number;
  deltas: {
    txns: PeriodDelta | null;
    amount: PeriodDelta | null;
    customers: PeriodDelta | null;
    avgAmount: PeriodDelta | null;
    fraudCount: PeriodDelta | null;
    fraudPct: PeriodDelta | null;
  };
  sparklines: {
    txns: { label: string; value: number }[];
    amount: { label: string; value: number }[];
    customers: { label: string; value: number }[];
    avgAmount: { label: string; value: number }[];
    fraudCount: { label: string; value: number }[];
    fraudPct: { label: string; value: number }[];
  };
}

export function filterTransactions(
  transactions: TransactionRecord[],
  filters: FilterState,
  stripMerchantPrefix: boolean,
): TransactionRecord[] {
  const q = filters.search.trim().toLowerCase();
  return transactions.filter((t) => {
    if (filters.dateFrom && t.transaction_date < filters.dateFrom) return false;
    if (filters.dateTo && t.transaction_date > filters.dateTo) return false;
    if (filters.year !== 'all' && String(t.year) !== filters.year) return false;
    if (filters.month !== 'all' && t.month !== filters.month) return false;
    if (filters.category !== 'all' && t.category !== filters.category) return false;
    if (filters.gender !== 'all' && t.gender !== filters.gender) return false;
    if (filters.ageGroup !== 'all' && t.age_group !== filters.ageGroup) return false;
    if (filters.state !== 'all' && t.state !== filters.state) return false;
    if (filters.amountCategory !== 'all' && t.amount_category !== filters.amountCategory)
      return false;
    if (filters.fraudStatus === 'fraud' && t.is_fraud !== 1) return false;
    if (filters.fraudStatus === 'legit' && t.is_fraud !== 0) return false;
    if (q) {
      const mName = stripMerchantPrefix ? t.merchant_clean : t.merchant;
      const hay = `${t.customer_id} ${mName} ${t.category} ${t.city} ${t.state} ${t.fraud_status} ${t.transaction_date}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function calcDelta(current: number, previous: number, label: string): PeriodDelta | null {
  if (!Number.isFinite(previous) || previous === 0) return null;
  const pct = ((current - previous) / previous) * 100;
  return {
    pct,
    label,
    direction: pct > 0.05 ? 'up' : pct < -0.05 ? 'down' : 'flat',
  };
}

export interface TimeBucket {
  key: string;
  label: string;
  txns: number;
  amount: number;
  avgAmount: number;
  fraudCount: number;
  legitCount: number;
  fraudAmount: number;
  fraudRate: number;
  uniqueCustomers: number;
}

export function buildDailyTrend(transactions: TransactionRecord[]): TimeBucket[] {
  const map = new Map<
    string,
    {
      txns: number;
      amount: number;
      fraudCount: number;
      fraudAmount: number;
      custs: Set<string>;
    }
  >();
  for (let i = 0; i < transactions.length; i++) {
    const t = transactions[i];
    if (!t.transaction_date || t.transaction_date === 'Unknown') continue;
    let b = map.get(t.transaction_date);
    if (!b) {
      b = { txns: 0, amount: 0, fraudCount: 0, fraudAmount: 0, custs: new Set() };
      map.set(t.transaction_date, b);
    }
    b.txns++;
    b.amount += t.amt;
    if (t.is_fraud === 1) {
      b.fraudCount++;
      b.fraudAmount += t.amt;
    }
    b.custs.add(t.customer_id);
  }
  return Array.from(map.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([key, b]) => ({
      key,
      label: key.slice(5),
      txns: b.txns,
      amount: Number(b.amount.toFixed(2)),
      avgAmount: b.txns > 0 ? Number((b.amount / b.txns).toFixed(2)) : 0,
      fraudCount: b.fraudCount,
      legitCount: b.txns - b.fraudCount,
      fraudAmount: Number(b.fraudAmount.toFixed(2)),
      fraudRate: b.txns > 0 ? Number(((b.fraudCount / b.txns) * 100).toFixed(3)) : 0,
      uniqueCustomers: b.custs.size,
    }));
}

export function buildMonthlyTrend(transactions: TransactionRecord[]): TimeBucket[] {
  const map = new Map<
    string,
    {
      label: string;
      txns: number;
      amount: number;
      fraudCount: number;
      fraudAmount: number;
      custs: Set<string>;
    }
  >();
  for (let i = 0; i < transactions.length; i++) {
    const t = transactions[i];
    const key = `${t.year}-${String(t.month_number).padStart(2, '0')}`;
    let b = map.get(key);
    if (!b) {
      const mShort = t.month ? t.month.slice(0, 3) : String(t.month_number);
      b = {
        label: `${mShort} ${t.year}`,
        txns: 0,
        amount: 0,
        fraudCount: 0,
        fraudAmount: 0,
        custs: new Set(),
      };
      map.set(key, b);
    }
    b.txns++;
    b.amount += t.amt;
    if (t.is_fraud === 1) {
      b.fraudCount++;
      b.fraudAmount += t.amt;
    }
    b.custs.add(t.customer_id);
  }
  return Array.from(map.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([key, b]) => ({
      key,
      label: b.label,
      txns: b.txns,
      amount: Number(b.amount.toFixed(2)),
      avgAmount: b.txns > 0 ? Number((b.amount / b.txns).toFixed(2)) : 0,
      fraudCount: b.fraudCount,
      legitCount: b.txns - b.fraudCount,
      fraudAmount: Number(b.fraudAmount.toFixed(2)),
      fraudRate: b.txns > 0 ? Number(((b.fraudCount / b.txns) * 100).toFixed(3)) : 0,
      uniqueCustomers: b.custs.size,
    }));
}

export function computeKpis(
  transactions: TransactionRecord[],
  anomalyZThreshold: number,
): KpiMetrics {
  const totalTransactions = transactions.length;
  let totalAmount = 0;
  let fraudTransactions = 0;
  let fraudAmount = 0;
  let statisticalOutliers = 0;
  let nonLabelledOutliers = 0;
  const custs = new Set<string>();
  let dateFrom = '';
  let dateTo = '';

  for (let i = 0; i < totalTransactions; i++) {
    const t = transactions[i];
    totalAmount += t.amt;
    custs.add(t.customer_id);
    if (t.is_fraud === 1) {
      fraudTransactions++;
      fraudAmount += t.amt;
    }
    if ((t.z_score ?? 0) >= anomalyZThreshold) {
      statisticalOutliers++;
      if (t.is_fraud === 0) nonLabelledOutliers++;
    }
    if (t.transaction_date && t.transaction_date !== 'Unknown') {
      if (!dateFrom || t.transaction_date < dateFrom) dateFrom = t.transaction_date;
      if (!dateTo || t.transaction_date > dateTo) dateTo = t.transaction_date;
    }
  }

  const legitimateTransactions = totalTransactions - fraudTransactions;
  const legitimateAmount = totalAmount - fraudAmount;
  const monthly = buildMonthlyTrend(transactions);
  const daily = buildDailyTrend(transactions);
  const series = monthly.length >= 2 ? monthly : daily;
  const deltaLabel = monthly.length >= 2 ? 'vs prior month' : 'vs prior day';

  const hasDelta = series.length >= 2;
  const latest = hasDelta ? series[series.length - 1] : null;
  const prev = hasDelta ? series[series.length - 2] : null;

  return {
    totalTransactions,
    totalAmount,
    uniqueCustomers: custs.size,
    averageAmount: totalTransactions > 0 ? totalAmount / totalTransactions : 0,
    fraudTransactions,
    fraudPercentage: totalTransactions > 0 ? (fraudTransactions / totalTransactions) * 100 : 0,
    fraudAmount,
    legitimateTransactions,
    legitimateAmount,
    legitimateAvgAmount: legitimateTransactions > 0 ? legitimateAmount / legitimateTransactions : 0,
    fraudAvgAmount: fraudTransactions > 0 ? fraudAmount / fraudTransactions : 0,
    statisticalOutliers,
    nonLabelledOutliers,
    dateFrom,
    dateTo,
    distinctDays: daily.length,
    distinctMonths: monthly.length,
    deltas: {
      txns: latest && prev ? calcDelta(latest.txns, prev.txns, deltaLabel) : null,
      amount: latest && prev ? calcDelta(latest.amount, prev.amount, deltaLabel) : null,
      customers:
        latest && prev ? calcDelta(latest.uniqueCustomers, prev.uniqueCustomers, deltaLabel) : null,
      avgAmount: latest && prev ? calcDelta(latest.avgAmount, prev.avgAmount, deltaLabel) : null,
      fraudCount:
        latest && prev ? calcDelta(latest.fraudCount, prev.fraudCount, deltaLabel) : null,
      fraudPct:
        latest && prev ? calcDelta(latest.fraudRate, prev.fraudRate, deltaLabel) : null,
    },
    sparklines: {
      txns: series.map((s) => ({ label: s.label, value: s.txns })),
      amount: series.map((s) => ({ label: s.label, value: s.amount })),
      customers: series.map((s) => ({ label: s.label, value: s.uniqueCustomers })),
      avgAmount: series.map((s) => ({ label: s.label, value: s.avgAmount })),
      fraudCount: series.map((s) => ({ label: s.label, value: s.fraudCount })),
      fraudPct: series.map((s) => ({ label: s.label, value: s.fraudRate })),
    },
  };
}

export interface CategoryStat {
  category: string;
  label: string;
  txns: number;
  amount: number;
  avgAmount: number;
  sharePct: number;
  fraudCount: number;
  legitCount: number;
  fraudAmount: number;
  fraudRate: number;
}

export function buildCategoryStats(transactions: TransactionRecord[]): CategoryStat[] {
  const totalAmt = transactions.reduce((s, t) => s + t.amt, 0) || 1;
  const map = new Map<
    string,
    { txns: number; amount: number; fraudCount: number; fraudAmount: number }
  >();
  for (let i = 0; i < transactions.length; i++) {
    const t = transactions[i];
    const b = map.get(t.category) ?? { txns: 0, amount: 0, fraudCount: 0, fraudAmount: 0 };
    b.txns++;
    b.amount += t.amt;
    if (t.is_fraud === 1) {
      b.fraudCount++;
      b.fraudAmount += t.amt;
    }
    map.set(t.category, b);
  }
  return Array.from(map.entries())
    .map(([category, b]) => ({
      category,
      label: formatCategoryLabel(category),
      txns: b.txns,
      amount: Number(b.amount.toFixed(2)),
      avgAmount: b.txns > 0 ? Number((b.amount / b.txns).toFixed(2)) : 0,
      sharePct: Number(((b.amount / totalAmt) * 100).toFixed(2)),
      fraudCount: b.fraudCount,
      legitCount: b.txns - b.fraudCount,
      fraudAmount: Number(b.fraudAmount.toFixed(2)),
      fraudRate: b.txns > 0 ? Number(((b.fraudCount / b.txns) * 100).toFixed(2)) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);
}

export interface MerchantStat {
  merchant: string;
  txns: number;
  amount: number;
  avgAmount: number;
  fraudCount: number;
  category: string;
}

export function buildMerchantStats(
  transactions: TransactionRecord[],
  stripPrefix: boolean,
  sortBy: 'amount' | 'txns' = 'amount',
  limit = 10,
): MerchantStat[] {
  const map = new Map<
    string,
    { txns: number; amount: number; fraudCount: number; category: string }
  >();
  for (let i = 0; i < transactions.length; i++) {
    const t = transactions[i];
    const name = stripPrefix ? t.merchant_clean : t.merchant;
    const b = map.get(name) ?? { txns: 0, amount: 0, fraudCount: 0, category: t.category };
    b.txns++;
    b.amount += t.amt;
    if (t.is_fraud === 1) b.fraudCount++;
    map.set(name, b);
  }
  return Array.from(map.entries())
    .map(([merchant, b]) => ({
      merchant,
      txns: b.txns,
      amount: Number(b.amount.toFixed(2)),
      avgAmount: b.txns > 0 ? Number((b.amount / b.txns).toFixed(2)) : 0,
      fraudCount: b.fraudCount,
      category: formatCategoryLabel(b.category),
    }))
    .sort((a, b) => (sortBy === 'amount' ? b.amount - a.amount : b.txns - a.txns))
    .slice(0, limit);
}

export interface HourlyStat {
  hour: number;
  label: string;
  txns: number;
  amount: number;
  avgAmount: number;
  fraudCount: number;
  legitCount: number;
  fraudRate: number;
}

export function buildHourlyStats(transactions: TransactionRecord[]): HourlyStat[] {
  const buckets = Array.from({ length: 24 }, (_, h) => ({
    hour: h,
    label: formatHourLabel(h),
    txns: 0,
    amount: 0,
    fraudCount: 0,
  }));
  for (let i = 0; i < transactions.length; i++) {
    const t = transactions[i];
    const h = Math.max(0, Math.min(23, Math.floor(t.hour)));
    buckets[h].txns++;
    buckets[h].amount += t.amt;
    if (t.is_fraud === 1) buckets[h].fraudCount++;
  }
  return buckets.map((b) => ({
    ...b,
    amount: Number(b.amount.toFixed(2)),
    avgAmount: b.txns > 0 ? Number((b.amount / b.txns).toFixed(2)) : 0,
    legitCount: b.txns - b.fraudCount,
    fraudRate: b.txns > 0 ? Number(((b.fraudCount / b.txns) * 100).toFixed(2)) : 0,
  }));
}

export function buildDayOfWeekStats(transactions: TransactionRecord[]) {
  const map = new Map<string, { txns: number; amount: number; fraudCount: number }>();
  DAY_ORDER.forEach((d) => map.set(d, { txns: 0, amount: 0, fraudCount: 0 }));
  for (let i = 0; i < transactions.length; i++) {
    const t = transactions[i];
    const b = map.get(t.day);
    if (b) {
      b.txns++;
      b.amount += t.amt;
      if (t.is_fraud === 1) b.fraudCount++;
    }
  }
  return DAY_ORDER.map((day) => {
    const b = map.get(day)!;
    return {
      day: day.slice(0, 3),
      fullDay: day,
      txns: b.txns,
      amount: Number(b.amount.toFixed(2)),
      fraudCount: b.fraudCount,
    };
  });
}

export function buildAmountDistribution(transactions: TransactionRecord[]) {
  const bins = [
    { label: '$0–25', min: 0, max: 25, txns: 0, fraudCount: 0, amount: 0 },
    { label: '$25–50', min: 25, max: 50, txns: 0, fraudCount: 0, amount: 0 },
    { label: '$50–100', min: 50, max: 100, txns: 0, fraudCount: 0, amount: 0 },
    { label: '$100–250', min: 100, max: 250, txns: 0, fraudCount: 0, amount: 0 },
    { label: '$250–500', min: 250, max: 500, txns: 0, fraudCount: 0, amount: 0 },
    { label: '$500–1K', min: 500, max: 1000, txns: 0, fraudCount: 0, amount: 0 },
    { label: '$1K+', min: 1000, max: Infinity, txns: 0, fraudCount: 0, amount: 0 },
  ];
  for (let i = 0; i < transactions.length; i++) {
    const t = transactions[i];
    const bin = bins.find((b) => t.amt >= b.min && t.amt < b.max) ?? bins[bins.length - 1];
    bin.txns++;
    bin.amount += t.amt;
    if (t.is_fraud === 1) bin.fraudCount++;
  }
  return bins.map((b) => ({
    label: b.label,
    txns: b.txns,
    fraudCount: b.fraudCount,
    legitCount: b.txns - b.fraudCount,
    amount: Number(b.amount.toFixed(2)),
    fraudRate: b.txns > 0 ? Number(((b.fraudCount / b.txns) * 100).toFixed(2)) : 0,
  }));
}

export function buildAmountCategoryStats(transactions: TransactionRecord[]) {
  const map = new Map<string, { txns: number; amount: number; fraudCount: number }>();
  for (let i = 0; i < transactions.length; i++) {
    const t = transactions[i];
    const k = t.amount_category || 'Unknown';
    const b = map.get(k) ?? { txns: 0, amount: 0, fraudCount: 0 };
    b.txns++;
    b.amount += t.amt;
    if (t.is_fraud === 1) b.fraudCount++;
    map.set(k, b);
  }
  const ordered = [
    ...AMOUNT_CATEGORY_ORDER.filter((k) => map.has(k)),
    ...Array.from(map.keys()).filter((k) => !AMOUNT_CATEGORY_ORDER.includes(k)),
  ];
  return ordered.map((tier) => {
    const b = map.get(tier)!;
    return {
      tier,
      txns: b.txns,
      amount: Number(b.amount.toFixed(2)),
      fraudCount: b.fraudCount,
      legitCount: b.txns - b.fraudCount,
      fraudRate: b.txns > 0 ? Number(((b.fraudCount / b.txns) * 100).toFixed(2)) : 0,
    };
  });
}

export function buildAgeGroupStats(
  transactions: TransactionRecord[],
  customers: CustomerSummaryRecord[],
) {
  const custCounts = new Map<string, Set<string>>();
  const map = new Map<string, { txns: number; amount: number; fraudCount: number }>();
  for (let i = 0; i < transactions.length; i++) {
    const t = transactions[i];
    const g = t.age_group || 'Unknown';
    const b = map.get(g) ?? { txns: 0, amount: 0, fraudCount: 0 };
    b.txns++;
    b.amount += t.amt;
    if (t.is_fraud === 1) b.fraudCount++;
    map.set(g, b);
    const set = custCounts.get(g) ?? new Set<string>();
    set.add(t.customer_id);
    custCounts.set(g, set);
  }
  // Fallback when only customer summary is loaded
  if (transactions.length === 0 && customers.length > 0) {
    for (const c of customers) {
      const g =
        c.age < 18
          ? 'Under 18'
          : c.age <= 25
            ? '18-25'
            : c.age <= 35
              ? '26-35'
              : c.age <= 45
                ? '36-45'
                : c.age <= 55
                  ? '46-55'
                  : '56+';
      const b = map.get(g) ?? { txns: 0, amount: 0, fraudCount: 0 };
      b.txns += c.total_transactions;
      b.amount += c.total_spending;
      b.fraudCount += c.fraud_transactions;
      map.set(g, b);
      const set = custCounts.get(g) ?? new Set<string>();
      set.add(c.customer_id);
      custCounts.set(g, set);
    }
  }
  const ordered = [
    ...AGE_GROUP_ORDER.filter((k) => map.has(k)),
    ...Array.from(map.keys()).filter((k) => !AGE_GROUP_ORDER.includes(k)),
  ];
  return ordered.map((group) => {
    const b = map.get(group)!;
    const custCount = custCounts.get(group)?.size ?? 0;
    return {
      group,
      customers: custCount,
      txns: b.txns,
      amount: Number(b.amount.toFixed(2)),
      avgTxnAmount: b.txns > 0 ? Number((b.amount / b.txns).toFixed(2)) : 0,
      avgSpendPerCustomer: custCount > 0 ? Number((b.amount / custCount).toFixed(2)) : 0,
      fraudCount: b.fraudCount,
    };
  });
}

export function buildGenderStats(transactions: TransactionRecord[]) {
  const map = new Map<
    string,
    { txns: number; amount: number; fraudCount: number; custs: Set<string> }
  >();
  for (let i = 0; i < transactions.length; i++) {
    const t = transactions[i];
    const g = t.gender === 'F' ? 'Female' : t.gender === 'M' ? 'Male' : t.gender || 'Unknown';
    const b = map.get(g) ?? { txns: 0, amount: 0, fraudCount: 0, custs: new Set() };
    b.txns++;
    b.amount += t.amt;
    if (t.is_fraud === 1) b.fraudCount++;
    b.custs.add(t.customer_id);
    map.set(g, b);
  }
  return Array.from(map.entries())
    .map(([gender, b]) => ({
      gender,
      txns: b.txns,
      amount: Number(b.amount.toFixed(2)),
      customers: b.custs.size,
      avgTxnAmount: b.txns > 0 ? Number((b.amount / b.txns).toFixed(2)) : 0,
      fraudCount: b.fraudCount,
      fraudRate: b.txns > 0 ? Number(((b.fraudCount / b.txns) * 100).toFixed(2)) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);
}

export interface StateStat {
  state: string;
  stateName: string;
  txns: number;
  amount: number;
  customers: number;
  fraudCount: number;
  fraudAmount: number;
  fraudRate: number;
  avgAmount: number;
}

export function buildStateStats(transactions: TransactionRecord[]): StateStat[] {
  const map = new Map<
    string,
    {
      txns: number;
      amount: number;
      fraudCount: number;
      fraudAmount: number;
      custs: Set<string>;
    }
  >();
  for (let i = 0; i < transactions.length; i++) {
    const t = transactions[i];
    const st = t.state || 'NA';
    const b = map.get(st) ?? {
      txns: 0,
      amount: 0,
      fraudCount: 0,
      fraudAmount: 0,
      custs: new Set(),
    };
    b.txns++;
    b.amount += t.amt;
    if (t.is_fraud === 1) {
      b.fraudCount++;
      b.fraudAmount += t.amt;
    }
    b.custs.add(t.customer_id);
    map.set(st, b);
  }
  return Array.from(map.entries())
    .map(([state, b]) => ({
      state,
      stateName: STATE_NAMES[state] ?? state,
      txns: b.txns,
      amount: Number(b.amount.toFixed(2)),
      customers: b.custs.size,
      fraudCount: b.fraudCount,
      fraudAmount: Number(b.fraudAmount.toFixed(2)),
      fraudRate: b.txns > 0 ? Number(((b.fraudCount / b.txns) * 100).toFixed(2)) : 0,
      avgAmount: b.txns > 0 ? Number((b.amount / b.txns).toFixed(2)) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);
}

export function buildCityStats(
  customers: CustomerSummaryRecord[],
  transactions: TransactionRecord[],
  limit = 12,
) {
  const map = new Map<
    string,
    { city: string; state: string; customers: number; spend: number; txns: number; fraudCount: number }
  >();
  if (transactions.length > 0) {
    const custSets = new Map<string, Set<string>>();
    for (let i = 0; i < transactions.length; i++) {
      const t = transactions[i];
      const key = `${t.city}, ${t.state}`;
      const b = map.get(key) ?? {
        city: t.city,
        state: t.state,
        customers: 0,
        spend: 0,
        txns: 0,
        fraudCount: 0,
      };
      b.spend += t.amt;
      b.txns++;
      if (t.is_fraud === 1) b.fraudCount++;
      map.set(key, b);
      const s = custSets.get(key) ?? new Set();
      s.add(t.customer_id);
      custSets.set(key, s);
    }
    custSets.forEach((s, key) => {
      const b = map.get(key);
      if (b) b.customers = s.size;
    });
  } else {
    for (const c of customers) {
      const key = `${c.city}, ${c.state}`;
      const b = map.get(key) ?? {
        city: c.city,
        state: c.state,
        customers: 0,
        spend: 0,
        txns: 0,
        fraudCount: 0,
      };
      b.customers++;
      b.spend += c.total_spending;
      b.txns += c.total_transactions;
      b.fraudCount += c.fraud_transactions;
      map.set(key, b);
    }
  }
  return Array.from(map.entries())
    .map(([label, b]) => ({
      label,
      city: b.city,
      state: b.state,
      customers: b.customers,
      spend: Number(b.spend.toFixed(2)),
      txns: b.txns,
      fraudCount: b.fraudCount,
    }))
    .sort((a, b) => b.spend - a.spend)
    .slice(0, limit);
}

export function buildCustomerFrequencyDistribution(customers: CustomerSummaryRecord[]) {
  const bins = [
    { label: '1–5', min: 1, max: 5, count: 0 },
    { label: '6–10', min: 6, max: 10, count: 0 },
    { label: '11–15', min: 11, max: 15, count: 0 },
    { label: '16–20', min: 16, max: 20, count: 0 },
    { label: '21–30', min: 21, max: 30, count: 0 },
    { label: '31+', min: 31, max: Infinity, count: 0 },
  ];
  for (const c of customers) {
    const bin =
      bins.find((b) => c.total_transactions >= b.min && c.total_transactions <= b.max) ??
      bins[bins.length - 1];
    bin.count++;
  }
  return bins;
}

export interface CustomerSegment {
  segment: string;
  description: string;
  customers: number;
  totalSpend: number;
  avgSpend: number;
  shareSpendPct: number;
  fraudCount: number;
  color: string;
}

export function buildCustomerSegments(customers: CustomerSummaryRecord[]): CustomerSegment[] {
  if (customers.length === 0) return [];
  const sorted = [...customers].sort((a, b) => a.total_spending - b.total_spending);
  const q25 = sorted[Math.floor(sorted.length * 0.25)].total_spending;
  const q50 = sorted[Math.floor(sorted.length * 0.5)].total_spending;
  const q75 = sorted[Math.floor(sorted.length * 0.75)].total_spending;
  const q90 = sorted[Math.floor(sorted.length * 0.9)].total_spending;
  const totalPortfolio = sorted.reduce((s, c) => s + c.total_spending, 0) || 1;

  const tiers = [
    {
      segment: 'Core (< P25)',
      description: `Spend ≤ ${formatCurrency(q25, 0)}`,
      customers: 0,
      totalSpend: 0,
      fraudCount: 0,
      color: '#475569',
    },
    {
      segment: 'Standard (P25–P50)',
      description: `${formatCurrency(q25, 0)} – ${formatCurrency(q50, 0)}`,
      customers: 0,
      totalSpend: 0,
      fraudCount: 0,
      color: '#4263EB',
    },
    {
      segment: 'Growth (P50–P75)',
      description: `${formatCurrency(q50, 0)} – ${formatCurrency(q75, 0)}`,
      customers: 0,
      totalSpend: 0,
      fraudCount: 0,
      color: '#00D4FF',
    },
    {
      segment: 'Affluent (P75–P90)',
      description: `${formatCurrency(q75, 0)} – ${formatCurrency(q90, 0)}`,
      customers: 0,
      totalSpend: 0,
      fraudCount: 0,
      color: '#9B5CFF',
    },
    {
      segment: 'Premier (Top 10%)',
      description: `Spend > ${formatCurrency(q90, 0)}`,
      customers: 0,
      totalSpend: 0,
      fraudCount: 0,
      color: '#20D6A2',
    },
  ];

  for (const c of customers) {
    const idx =
      c.total_spending <= q25
        ? 0
        : c.total_spending <= q50
          ? 1
          : c.total_spending <= q75
            ? 2
            : c.total_spending <= q90
              ? 3
              : 4;
    tiers[idx].customers++;
    tiers[idx].totalSpend += c.total_spending;
    tiers[idx].fraudCount += c.fraud_transactions;
  }

  return tiers.map((t) => ({
    ...t,
    totalSpend: Number(t.totalSpend.toFixed(2)),
    avgSpend: t.customers > 0 ? Number((t.totalSpend / t.customers).toFixed(2)) : 0,
    shareSpendPct: Number(((t.totalSpend / totalPortfolio) * 100).toFixed(1)),
  }));
}

export interface GeneratedInsight {
  id: string;
  category: 'Volume' | 'Customer' | 'Merchant' | 'Fraud Label' | 'Anomaly' | 'Geography' | 'Temporal';
  severity: 'neutral' | 'positive' | 'warning' | 'critical';
  title: string;
  metric: string;
  detail: string;
}

export function generateInsights(
  transactions: TransactionRecord[],
  customers: CustomerSummaryRecord[],
  stripMerchantPrefix: boolean,
  anomalyZThreshold: number,
): GeneratedInsight[] {
  if (transactions.length === 0) return [];
  const kpis = computeKpis(transactions, anomalyZThreshold);
  const categories = buildCategoryStats(transactions);
  const merchantsByVol = buildMerchantStats(transactions, stripMerchantPrefix, 'txns', 5);
  const merchantsByAmt = buildMerchantStats(transactions, stripMerchantPrefix, 'amount', 5);
  const hourly = buildHourlyStats(transactions);
  const monthly = buildMonthlyTrend(transactions);
  const daily = buildDailyTrend(transactions);
  const states = buildStateStats(transactions);
  const amtTiers = buildAmountCategoryStats(transactions);
  const topCust = [...customers].sort((a, b) => b.total_spending - a.total_spending)[0];
  const topLegitCust = [...customers]
    .filter((c) => c.fraud_transactions === 0)
    .sort((a, b) => b.total_spending - a.total_spending)[0];

  const insights: GeneratedInsight[] = [];

  if (categories[0]) {
    insights.push({
      id: 'top-category',
      category: 'Volume',
      severity: 'neutral',
      title: 'Highest Spending Category',
      metric: categories[0].label,
      detail: `${categories[0].label} accounts for ${formatCurrency(categories[0].amount)} (${formatPercent(categories[0].sharePct, 1)} of total volume) across ${categories[0].txns.toLocaleString()} transactions.`,
    });
  }

  if (monthly.length >= 2) {
    const peakMonth = [...monthly].sort((a, b) => b.amount - a.amount)[0];
    insights.push({
      id: 'peak-month',
      category: 'Temporal',
      severity: 'neutral',
      title: 'Highest Spending Month',
      metric: peakMonth.label,
      detail: `${peakMonth.label} recorded ${formatCurrency(peakMonth.amount)} across ${peakMonth.txns.toLocaleString()} transactions (${formatPercent(peakMonth.fraudRate, 2)} labelled fraud).`,
    });
  } else if (daily.length > 0) {
    const peakDay = [...daily].sort((a, b) => b.amount - a.amount)[0];
    insights.push({
      id: 'peak-day',
      category: 'Temporal',
      severity: 'neutral',
      title: 'Highest Spending Day (Single-Month Dataset)',
      metric: formatDateShort(peakDay.key),
      detail: `The active dataset covers ${monthly[0]?.label ?? '1 month'} (${daily.length} day${daily.length > 1 ? 's' : ''}). Peak daily volume occurred on ${formatDateShort(peakDay.key)} at ${formatCurrency(peakDay.amount)} (${peakDay.txns.toLocaleString()} transactions).`,
    });
  }

  if (topCust) {
    insights.push({
      id: 'top-customer',
      category: 'Customer',
      severity: topCust.fraud_transactions > 0 ? 'warning' : 'positive',
      title: 'Top Spending Customer Profile',
      metric: `Customer #${topCust.customer_id}`,
      detail: `${formatCurrency(topCust.total_spending)} across ${topCust.total_transactions} transactions (${topCust.city}, ${topCust.state}). ${
        topCust.fraud_transactions > 0
          ? `Contains ${topCust.fraud_transactions} dataset-labelled fraud records (${formatPercent(topCust.fraud_rate, 1)} rate)${topLegitCust ? `; highest non-fraud customer is #${topLegitCust.customer_id} at ${formatCurrency(topLegitCust.total_spending)}.` : '.'}`
          : 'Zero dataset-labelled fraud records.'
      }`,
    });
  }

  if (merchantsByVol[0]) {
    const topAmt = merchantsByAmt[0];
    insights.push({
      id: 'top-merchant',
      category: 'Merchant',
      severity: 'neutral',
      title: 'Most Frequently Used Merchant',
      metric: merchantsByVol[0].merchant,
      detail: `${merchantsByVol[0].txns} transactions totaling ${formatCurrency(merchantsByVol[0].amount)} (${merchantsByVol[0].category}).${
        topAmt && topAmt.merchant !== merchantsByVol[0].merchant
          ? ` Highest dollar-value merchant is ${topAmt.merchant} at ${formatCurrency(topAmt.amount)}.`
          : ''
      }`,
    });
  }

  const fraudCat = [...categories].sort((a, b) => b.fraudCount - a.fraudCount)[0];
  if (fraudCat && fraudCat.fraudCount > 0) {
    const ratio =
      kpis.legitimateAvgAmount > 0 ? kpis.fraudAvgAmount / kpis.legitimateAvgAmount : 0;
    insights.push({
      id: 'top-fraud-cat',
      category: 'Fraud Label',
      severity: 'critical',
      title: 'Highest Labelled Fraud Category',
      metric: fraudCat.label,
      detail: `${fraudCat.fraudCount} labelled fraudulent transactions (${formatPercent(fraudCat.fraudRate, 2)} rate, ${formatCurrency(fraudCat.fraudAmount)}). Across the dataset, average labelled fraud ticket (${formatCurrency(kpis.fraudAvgAmount)}) is ${ratio.toFixed(1)}× the legitimate average (${formatCurrency(kpis.legitimateAvgAmount)}).`,
    });
  }

  const peakFraudHour = [...hourly].sort((a, b) => b.fraudCount - a.fraudCount)[0];
  const peakVolHour = [...hourly].sort((a, b) => b.txns - a.txns)[0];
  if (peakFraudHour && peakVolHour) {
    insights.push({
      id: 'hourly-pattern',
      category: 'Temporal',
      severity: peakFraudHour.fraudCount > 0 ? 'warning' : 'neutral',
      title: 'Hourly Concentration',
      metric: peakFraudHour.fraudCount > 0 ? peakFraudHour.label : peakVolHour.label,
      detail: `Overall transaction activity peaks at ${peakVolHour.label} (${peakVolHour.txns.toLocaleString()} transactions).${
        peakFraudHour.fraudCount > 0
          ? ` Labelled fraud incidents peak at ${peakFraudHour.label} with ${peakFraudHour.fraudCount} events (${formatPercent(peakFraudHour.fraudRate, 2)} hourly rate).`
          : ''
      }`,
    });
  }

  const highTier = [...amtTiers].sort((a, b) => b.fraudRate - a.fraudRate)[0];
  if (highTier && highTier.fraudCount > 0) {
    insights.push({
      id: 'amount-tier-risk',
      category: 'Fraud Label',
      severity: 'warning',
      title: 'Highest Labelled Fraud Rate by Amount Tier',
      metric: `${highTier.tier} (${formatPercent(highTier.fraudRate, 1)})`,
      detail: `${highTier.fraudCount} of ${highTier.txns.toLocaleString()} transactions in the "${highTier.tier}" tier carry a labelled fraud flag.`,
    });
  }

  if (states[0]) {
    insights.push({
      id: 'geo-leader',
      category: 'Geography',
      severity: 'neutral',
      title: 'Top State by Transaction Value',
      metric: `${states[0].stateName} (${states[0].state})`,
      detail: `${formatCurrency(states[0].amount)} across ${states[0].txns.toLocaleString()} transactions and ${states[0].customers} unique customers (${states.length} states represented).`,
    });
  }

  insights.push({
    id: 'stat-outliers',
    category: 'Anomaly',
    severity: 'neutral',
    title: 'Statistical Amount Outliers (Separate from Ground Truth)',
    metric: `${kpis.statisticalOutliers.toLocaleString()} records`,
    detail: `Using a category-normalized z-score ≥ ${anomalyZThreshold.toFixed(1)}, ${kpis.statisticalOutliers} transactions exceed normal spending dispersion — including ${kpis.nonLabelledOutliers} labelled as Legitimate in the dataset. Statistical outliers are exploratory indicators only, not confirmed fraud.`,
  });

  return insights;
}
