import Papa from 'papaparse';
import type {
  CustomerSummaryRecord,
  DatasetSchemaType,
  DatasetValidationReport,
  MissingFieldReport,
  TransactionRecord,
} from '../types/data';
import { cleanMerchantName, maskCardNumber } from './format';

const FINAL_REQUIRED_COLS = [
  'transaction_date',
  'trans_date_trans_time',
  'customer_id',
  'merchant',
  'category',
  'amt',
  'city',
  'state',
  'gender',
  'customer_age',
  'age_group',
  'amount_category',
  'hour',
  'day',
  'month',
  'month_number',
  'year',
  'is_fraud',
  'fraud_status',
];

const CUSTOMER_REQUIRED_COLS = [
  'customer_id',
  'total_spending',
  'total_transactions',
  'average_spending',
  'fraud_transactions',
  'age',
  'gender',
  'city',
  'state',
  'fraud_rate',
];

const SPARKOV_REQUIRED_COLS = [
  'trans_date_trans_time',
  'merchant',
  'category',
  'amt',
  'city',
  'state',
  'gender',
  'is_fraud',
];

const SENSITIVE_COLUMNS = [
  'cc_num',
  'card_number',
  'pan',
  'first',
  'last',
  'name',
  'street',
  'address',
  'email',
  'phone',
  'ssn',
  'dob',
  'zip',
  'trans_num',
];

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const DAY_NAMES = [
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday',
];

export function detectSchemaType(headers: string[]): DatasetSchemaType {
  const norm = new Set(headers.map((h) => h.trim().toLowerCase()));
  const finalMatches = FINAL_REQUIRED_COLS.filter((c) => norm.has(c)).length;
  const custMatches = CUSTOMER_REQUIRED_COLS.filter((c) => norm.has(c)).length;
  const rawMatches = SPARKOV_REQUIRED_COLS.filter((c) => norm.has(c)).length;

  if (finalMatches >= 12 && (norm.has('transaction_date') || norm.has('amount_category'))) {
    return 'final_dataset';
  }
  if (custMatches >= 7 && norm.has('total_spending') && norm.has('total_transactions')) {
    return 'customer_summary';
  }
  if (rawMatches >= 7 && (norm.has('cc_num') || norm.has('trans_num') || norm.has('dob'))) {
    return 'sparkov_raw';
  }
  if (finalMatches >= 8) {
    return 'final_dataset';
  }
  return 'unknown';
}

function isMissing(val: unknown): boolean {
  if (val === null || val === undefined) return true;
  const s = String(val).trim().toLowerCase();
  return s === '' || s === 'nan' || s === 'null' || s === 'none' || s === 'n/a';
}

function deriveAgeGroup(age: number): string {
  if (!Number.isFinite(age) || age <= 0) return 'Unknown';
  if (age < 18) return 'Under 18';
  if (age <= 25) return '18-25';
  if (age <= 35) return '26-35';
  if (age <= 45) return '36-45';
  if (age <= 55) return '46-55';
  return '56+';
}

function deriveAmountCategory(amt: number): string {
  if (amt < 100) return 'Low';
  if (amt < 500) return 'Medium';
  if (amt < 1000) return 'High';
  return 'Very High';
}

function parseTimestamp(rawTs: string, rawDate?: string): Date | null {
  const candidate = !isMissing(rawTs) ? rawTs.trim() : (rawDate ?? '').trim();
  if (!candidate) return null;
  const iso = candidate.includes(' ') ? candidate.replace(' ', 'T') : candidate;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d;
}

export interface ParsedTransactionResult {
  transactions: TransactionRecord[];
  derivedCustomerSummary: CustomerSummaryRecord[];
  report: DatasetValidationReport;
}

export interface ParsedCustomerResult {
  customers: CustomerSummaryRecord[];
  report: DatasetValidationReport;
}

function computeMissingReport(
  rows: Record<string, string>[],
  columns: string[],
  strategyMap: Record<string, string>,
): MissingFieldReport[] {
  const total = rows.length || 1;
  const reports: MissingFieldReport[] = [];
  for (const col of columns) {
    let missingCount = 0;
    for (let i = 0; i < rows.length; i++) {
      if (isMissing(rows[i][col])) missingCount++;
    }
    if (missingCount > 0) {
      reports.push({
        column: col,
        missingCount,
        missingPct: (missingCount / total) * 100,
        filledStrategy: strategyMap[col] ?? 'Replaced with "Unknown"',
      });
    }
  }
  return reports;
}

export function deriveCustomerSummaryFromTransactions(
  transactions: TransactionRecord[],
): CustomerSummaryRecord[] {
  const map = new Map<
    string,
    {
      customer_id: string;
      total_spending: number;
      total_transactions: number;
      fraud_transactions: number;
      age: number;
      gender: string;
      city: string;
      state: string;
    }
  >();

  for (let i = 0; i < transactions.length; i++) {
    const t = transactions[i];
    const existing = map.get(t.customer_id);
    if (!existing) {
      map.set(t.customer_id, {
        customer_id: t.customer_id,
        total_spending: t.amt,
        total_transactions: 1,
        fraud_transactions: t.is_fraud === 1 ? 1 : 0,
        age: t.customer_age,
        gender: t.gender,
        city: t.city,
        state: t.state,
      });
    } else {
      existing.total_spending += t.amt;
      existing.total_transactions += 1;
      if (t.is_fraud === 1) existing.fraud_transactions += 1;
    }
  }

  return Array.from(map.values()).map((c) => ({
    ...c,
    average_spending: c.total_transactions > 0 ? c.total_spending / c.total_transactions : 0,
    fraud_rate: c.total_transactions > 0 ? (c.fraud_transactions / c.total_transactions) * 100 : 0,
  }));
}

export function applyStatisticalZScores(
  transactions: TransactionRecord[],
): TransactionRecord[] {
  if (transactions.length === 0) return transactions;
  // Compute category-level mean and std dev (log1p reduces right-skew distortions on amounts)
  // Plus global mean/std dev fallback for small categories.
  const catStats = new Map<string, { count: number; sum: number; sumSq: number }>();
  let gSum = 0;
  let gSumSq = 0;
  for (let i = 0; i < transactions.length; i++) {
    const t = transactions[i];
    const v = t.amt;
    gSum += v;
    gSumSq += v * v;
    const entry = catStats.get(t.category);
    if (!entry) {
      catStats.set(t.category, { count: 1, sum: v, sumSq: v * v });
    } else {
      entry.count++;
      entry.sum += v;
      entry.sumSq += v * v;
    }
  }
  const gMean = gSum / transactions.length;
  const gVar = Math.max(0, gSumSq / transactions.length - gMean * gMean);
  const gStd = Math.sqrt(gVar) || 1;

  const stats = new Map<string, { mean: number; std: number }>();
  catStats.forEach((s, cat) => {
    const mean = s.sum / s.count;
    const variance = Math.max(0, s.sumSq / s.count - mean * mean);
    const std = s.count >= 15 ? Math.sqrt(variance) || gStd : gStd;
    stats.set(cat, { mean, std });
  });

  return transactions.map((t) => {
    const st = stats.get(t.category);
    const z = st ? (t.amt - st.mean) / st.std : (t.amt - gMean) / gStd;
    return { ...t, z_score: Number(z.toFixed(2)) };
  });
}

function processTransactionRows(
  rawRows: Record<string, string>[],
  headers: string[],
  schemaType: DatasetSchemaType,
  meta: { fileName: string; fileSizeBytes: number; source: 'bundled' | 'uploaded'; truncated?: boolean },
): ParsedTransactionResult {
  const normHeaders = headers.map((h) => h.trim());
  const normSet = new Set(normHeaders.map((h) => h.toLowerCase()));
  const required =
    schemaType === 'sparkov_raw' ? SPARKOV_REQUIRED_COLS : FINAL_REQUIRED_COLS;
  const requiredColumnsMissing = required.filter((c) => !normSet.has(c));
  const sensitiveColumnsMasked = normHeaders.filter((h) =>
    SENSITIVE_COLUMNS.includes(h.toLowerCase()),
  );

  const warnings: string[] = [];
  const errors: string[] = [];

  if (schemaType === 'unknown') {
    errors.push(
      'Unrecognized CSV schema. Upload final_dataset.csv, customer_summary.csv, or a compatible transaction CSV containing amt, category, merchant, trans_date_trans_time, and is_fraud.',
    );
    return {
      transactions: [],
      derivedCustomerSummary: [],
      report: {
        fileName: meta.fileName,
        fileSizeBytes: meta.fileSizeBytes,
        schemaType,
        valid: false,
        rowCount: rawRows.length,
        validRowCount: 0,
        droppedRowCount: rawRows.length,
        columnsFound: normHeaders,
        requiredColumnsMissing,
        sensitiveColumnsMasked,
        missingFields: [],
        warnings,
        errors,
        loadedAt: new Date().toISOString(),
        source: meta.source,
      },
    };
  }

  if (meta.truncated) {
    warnings.push(
      `Large file detected: loaded first ${rawRows.length.toLocaleString()} rows in browser memory to preserve stability.`,
    );
  }
  if (sensitiveColumnsMasked.length > 0) {
    warnings.push(
      `Sensitive columns detected and automatically masked/excluded: ${sensitiveColumnsMasked.join(', ')}.`,
    );
  }
  if (requiredColumnsMissing.length > 0 && schemaType === 'final_dataset') {
    warnings.push(
      `Optional derived columns missing (auto-computed): ${requiredColumnsMissing.join(', ')}.`,
    );
  }

  const cardToCustId = new Map<string, string>();
  let nextCustSeq = 1;
  const transactions: TransactionRecord[] = [];
  let droppedRowCount = 0;

  for (let i = 0; i < rawRows.length; i++) {
    const r = rawRows[i];
    const amtRaw = r.amt;
    const amt = parseFloat(String(amtRaw ?? '').replace(/[$,]/g, ''));
    if (!Number.isFinite(amt) || amt < 0) {
      droppedRowCount++;
      continue;
    }

    const dt = parseTimestamp(r.trans_date_trans_time ?? '', r.transaction_date ?? '');
    const transaction_date = !isMissing(r.transaction_date)
      ? r.transaction_date.trim().slice(0, 10)
      : dt
        ? `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
        : 'Unknown';

    const trans_date_trans_time = !isMissing(r.trans_date_trans_time)
      ? r.trans_date_trans_time.trim()
      : transaction_date;

    let customer_id = !isMissing(r.customer_id) ? String(r.customer_id).trim() : '';
    let masked_card: string | undefined;

    if (!isMissing(r.cc_num)) {
      const rawCard = String(r.cc_num).trim();
      masked_card = maskCardNumber(rawCard);
      if (!customer_id) {
        let mapped = cardToCustId.get(rawCard);
        if (!mapped) {
          mapped = String(nextCustSeq++);
          cardToCustId.set(rawCard, mapped);
        }
        customer_id = mapped;
      }
    }
    if (!customer_id) {
      customer_id = `ANON-${i + 1}`;
    }

    let age = !isMissing(r.customer_age) ? parseInt(r.customer_age, 10) : NaN;
    if (Number.isNaN(age) && !isMissing(r.dob) && dt) {
      const dob = new Date(r.dob.trim());
      if (!Number.isNaN(dob.getTime())) {
        age = Math.max(0, Math.floor((dt.getTime() - dob.getTime()) / (365.25 * 24 * 3600 * 1000)));
      }
    }
    if (!Number.isFinite(age) || age < 0 || age > 120) age = 0;

    const age_group = !isMissing(r.age_group) ? r.age_group.trim() : deriveAgeGroup(age);
    const amount_category = !isMissing(r.amount_category)
      ? r.amount_category.trim()
      : deriveAmountCategory(amt);

    const parsedHour = !isMissing(r.hour) ? parseInt(r.hour, 10) : dt ? dt.getHours() : 0;
    const hour = Number.isFinite(parsedHour) ? Math.min(23, Math.max(0, parsedHour)) : 0;

    const month_number = !isMissing(r.month_number)
      ? parseInt(r.month_number, 10)
      : dt
        ? dt.getMonth() + 1
        : 1;
    const month = !isMissing(r.month)
      ? r.month.trim()
      : MONTH_NAMES[Math.max(0, Math.min(11, month_number - 1))] ?? 'Unknown';
    const day = !isMissing(r.day)
      ? r.day.trim()
      : dt
        ? DAY_NAMES[dt.getDay()]
        : 'Unknown';
    const year = !isMissing(r.year)
      ? parseInt(r.year, 10)
      : dt
        ? dt.getFullYear()
        : 0;

    const rawFraud = String(r.is_fraud ?? '').trim().toLowerCase();
    const is_fraud =
      rawFraud === '1' || rawFraud === 'true' || rawFraud === 'fraud' || rawFraud === 'fraudulent'
        ? 1
        : 0;
    const fraud_status = !isMissing(r.fraud_status)
      ? r.fraud_status.trim()
      : is_fraud === 1
        ? 'Fraudulent'
        : 'Legitimate';

    const rawMerchant = !isMissing(r.merchant) ? r.merchant.trim() : 'Unknown Merchant';
    const merchant_clean = cleanMerchantName(rawMerchant, true);

    transactions.push({
      id: i + 1,
      transaction_date,
      trans_date_trans_time,
      customer_id,
      merchant: rawMerchant,
      merchant_clean,
      category: !isMissing(r.category) ? r.category.trim() : 'unknown',
      amt,
      city: !isMissing(r.city) ? r.city.trim() : 'Unknown',
      state: !isMissing(r.state) ? r.state.trim().toUpperCase() : 'NA',
      gender: !isMissing(r.gender) ? r.gender.trim().toUpperCase() : 'U',
      customer_age: age,
      age_group,
      amount_category,
      hour,
      day,
      month,
      month_number,
      year,
      is_fraud,
      fraud_status,
      ...(masked_card ? { masked_card } : {}),
    });
  }

  const withZ = applyStatisticalZScores(transactions);
  const missingFields = computeMissingReport(rawRows, normHeaders, {
    amt: 'Dropped row if invalid numeric',
    customer_age: 'Set to 0 / derived from DOB',
    age_group: 'Derived from age',
    amount_category: 'Derived from amount tier',
    gender: 'Set to "U" (Unknown)',
    category: 'Set to "unknown"',
    is_fraud: 'Defaulted to 0 (Legitimate)',
    fraud_status: 'Derived from is_fraud label',
  });

  if (withZ.length > 0) {
    const fraudPrefixed = withZ.filter((t) =>
      t.merchant.toLowerCase().startsWith('fraud_'),
    ).length;
    if (fraudPrefixed === withZ.length) {
      warnings.push(
        'All merchant strings carry the upstream synthetic prefix "fraud_". Toggle cleaning in Settings (enabled by default).',
      );
    }
  }

  return {
    transactions: withZ,
    derivedCustomerSummary: deriveCustomerSummaryFromTransactions(withZ),
    report: {
      fileName: meta.fileName,
      fileSizeBytes: meta.fileSizeBytes,
      schemaType,
      valid: withZ.length > 0,
      rowCount: rawRows.length,
      validRowCount: withZ.length,
      droppedRowCount,
      columnsFound: normHeaders,
      requiredColumnsMissing:
        schemaType === 'sparkov_raw' ? requiredColumnsMissing : requiredColumnsMissing,
      sensitiveColumnsMasked,
      missingFields,
      warnings,
      errors,
      loadedAt: new Date().toISOString(),
      source: meta.source,
    },
  };
}

function processCustomerRows(
  rawRows: Record<string, string>[],
  headers: string[],
  meta: { fileName: string; fileSizeBytes: number; source: 'bundled' | 'uploaded' },
): ParsedCustomerResult {
  const normHeaders = headers.map((h) => h.trim());
  const normSet = new Set(normHeaders.map((h) => h.toLowerCase()));
  const requiredColumnsMissing = CUSTOMER_REQUIRED_COLS.filter((c) => !normSet.has(c));
  const warnings: string[] = [];
  const errors: string[] = [];

  if (requiredColumnsMissing.length > 4) {
    errors.push(
      `Missing essential customer_summary columns: ${requiredColumnsMissing.join(', ')}.`,
    );
  }

  const maxRawRate = rawRows.reduce((max, r) => {
    const v = parseFloat(r.fraud_rate);
    return Number.isFinite(v) ? Math.max(max, v) : max;
  }, 0);
  const scaleTo100 = maxRawRate > 0 && maxRawRate <= 1;
  if (scaleTo100) {
    warnings.push('Detected fraud_rate on 0–1 scale; normalized to percentage (0–100%).');
  }

  const customers: CustomerSummaryRecord[] = [];
  let droppedRowCount = 0;

  for (let i = 0; i < rawRows.length; i++) {
    const r = rawRows[i];
    if (isMissing(r.customer_id)) {
      droppedRowCount++;
      continue;
    }
    const total_spending = parseFloat(r.total_spending) || 0;
    const total_transactions = parseInt(r.total_transactions, 10) || 0;
    const average_spending = !isMissing(r.average_spending)
      ? parseFloat(r.average_spending) || 0
      : total_transactions > 0
        ? total_spending / total_transactions
        : 0;
    const fraud_transactions = parseInt(r.fraud_transactions, 10) || 0;
    const rawRate = parseFloat(r.fraud_rate);
    const fraud_rate = Number.isFinite(rawRate)
      ? scaleTo100
        ? rawRate * 100
        : rawRate
      : total_transactions > 0
        ? (fraud_transactions / total_transactions) * 100
        : 0;

    customers.push({
      customer_id: String(r.customer_id).trim(),
      total_spending,
      total_transactions,
      average_spending,
      fraud_transactions,
      age: parseInt(r.age, 10) || 0,
      gender: !isMissing(r.gender) ? r.gender.trim().toUpperCase() : 'U',
      city: !isMissing(r.city) ? r.city.trim() : 'Unknown',
      state: !isMissing(r.state) ? r.state.trim().toUpperCase() : 'NA',
      fraud_rate,
    });
  }

  const missingFields = computeMissingReport(rawRows, normHeaders, {
    average_spending: 'Computed from total_spending / total_transactions',
    fraud_rate: 'Computed from fraud_transactions / total_transactions',
    city: 'Set to "Unknown"',
    gender: 'Set to "U"',
  });

  return {
    customers,
    report: {
      fileName: meta.fileName,
      fileSizeBytes: meta.fileSizeBytes,
      schemaType: 'customer_summary',
      valid: customers.length > 0 && errors.length === 0,
      rowCount: rawRows.length,
      validRowCount: customers.length,
      droppedRowCount,
      columnsFound: normHeaders,
      requiredColumnsMissing,
      sensitiveColumnsMasked: [],
      missingFields,
      warnings,
      errors,
      loadedAt: new Date().toISOString(),
      source: meta.source,
    },
  };
}

export function parseCsvText(
  text: string,
  meta: { fileName: string; fileSizeBytes: number; source: 'bundled' | 'uploaded' },
):
  | { kind: 'transactions'; result: ParsedTransactionResult }
  | { kind: 'customers'; result: ParsedCustomerResult }
  | { kind: 'error'; report: DatasetValidationReport } {
  const parsed = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });

  const headers = parsed.meta.fields ?? [];
  const schemaType = detectSchemaType(headers);

  if (schemaType === 'customer_summary') {
    return {
      kind: 'customers',
      result: processCustomerRows(parsed.data, headers, meta),
    };
  }

  if (schemaType === 'final_dataset' || schemaType === 'sparkov_raw') {
    return {
      kind: 'transactions',
      result: processTransactionRows(parsed.data, headers, schemaType, meta),
    };
  }

  return {
    kind: 'error',
    report: {
      fileName: meta.fileName,
      fileSizeBytes: meta.fileSizeBytes,
      schemaType: 'unknown',
      valid: false,
      rowCount: parsed.data.length,
      validRowCount: 0,
      droppedRowCount: parsed.data.length,
      columnsFound: headers,
      requiredColumnsMissing: [],
      sensitiveColumnsMasked: [],
      missingFields: [],
      warnings: [],
      errors: [
        'Unable to recognize CSV columns. Supported formats: final_dataset.csv, customer_summary.csv, or raw Sparkov fraudTrain/fraudTest CSV.',
      ],
      loadedAt: new Date().toISOString(),
      source: meta.source,
    },
  };
}

export function parseCsvFile(
  file: File,
  maxRows = 120_000,
): Promise<
  | { kind: 'transactions'; result: ParsedTransactionResult }
  | { kind: 'customers'; result: ParsedCustomerResult }
  | { kind: 'error'; report: DatasetValidationReport }
> {
  return new Promise((resolve, reject) => {
    const collectedRows: Record<string, string>[] = [];
    let headers: string[] = [];
    let truncated = false;

    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      worker: false,
      transformHeader: (h) => h.trim(),
      step: (row, parser) => {
        if (headers.length === 0 && row.meta.fields) {
          headers = row.meta.fields.map((h) => h.trim());
        }
        collectedRows.push(row.data);
        if (collectedRows.length >= maxRows) {
          truncated = true;
          parser.abort();
        }
      },
      complete: () => {
        const schemaType = detectSchemaType(headers);
        const meta = {
          fileName: file.name,
          fileSizeBytes: file.size,
          source: 'uploaded' as const,
          truncated,
        };
        if (schemaType === 'customer_summary') {
          resolve({ kind: 'customers', result: processCustomerRows(collectedRows, headers, meta) });
          return;
        }
        if (schemaType === 'final_dataset' || schemaType === 'sparkov_raw') {
          resolve({
            kind: 'transactions',
            result: processTransactionRows(collectedRows, headers, schemaType, meta),
          });
          return;
        }
        resolve({
          kind: 'error',
          report: {
            fileName: file.name,
            fileSizeBytes: file.size,
            schemaType: 'unknown',
            valid: false,
            rowCount: collectedRows.length,
            validRowCount: 0,
            droppedRowCount: collectedRows.length,
            columnsFound: headers,
            requiredColumnsMissing: [],
            sensitiveColumnsMasked: [],
            missingFields: [],
            warnings: [],
            errors: [
              'Unrecognized CSV structure. Please upload final_dataset.csv, customer_summary.csv, or a Sparkov-compatible transaction CSV.',
            ],
            loadedAt: new Date().toISOString(),
            source: 'uploaded',
          },
        });
      },
      error: (err) => reject(err),
    });
  });
}
