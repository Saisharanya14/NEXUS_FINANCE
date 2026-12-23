export type PageId =
  | 'overview'
  | 'customers'
  | 'transactions'
  | 'fraud'
  | 'reports'
  | 'datasets'
  | 'settings';

export type ThemeMode = 'dark' | 'light';

export interface TransactionRecord {
  id: number;
  transaction_date: string;
  trans_date_trans_time: string;
  customer_id: string;
  merchant: string; // raw merchant string
  merchant_clean: string; // stripped Sparkov 'fraud_' prefix
  category: string;
  amt: number;
  city: string;
  state: string;
  gender: string;
  customer_age: number;
  age_group: string;
  amount_category: string;
  hour: number;
  day: string;
  month: string;
  month_number: number;
  year: number;
  is_fraud: number; // 0 or 1 (dataset label)
  fraud_status: string; // 'Legitimate' | 'Fraudulent'
  masked_card?: string; // only present when raw CSV contains cc_num (never raw)
  z_score?: number; // statistical anomaly indicator (never labelled confirmed fraud)
}

export interface CustomerSummaryRecord {
  customer_id: string;
  total_spending: number;
  total_transactions: number;
  average_spending: number;
  fraud_transactions: number;
  age: number;
  gender: string;
  city: string;
  state: string;
  fraud_rate: number; // 0 - 100 percentage
}

export type DatasetSchemaType =
  | 'final_dataset'
  | 'customer_summary'
  | 'sparkov_raw'
  | 'unknown';

export interface MissingFieldReport {
  column: string;
  missingCount: number;
  missingPct: number;
  filledStrategy: string;
}

export interface DatasetValidationReport {
  fileName: string;
  fileSizeBytes: number;
  schemaType: DatasetSchemaType;
  valid: boolean;
  rowCount: number;
  validRowCount: number;
  droppedRowCount: number;
  columnsFound: string[];
  requiredColumnsMissing: string[];
  sensitiveColumnsMasked: string[];
  missingFields: MissingFieldReport[];
  warnings: string[];
  errors: string[];
  loadedAt: string;
  source: 'bundled' | 'uploaded';
}

export interface FilterState {
  search: string;
  dateFrom: string;
  dateTo: string;
  year: string;
  month: string;
  category: string;
  gender: string;
  ageGroup: string;
  state: string;
  amountCategory: string;
  fraudStatus: 'all' | 'fraud' | 'legit';
}

export interface AppSettings {
  theme: ThemeMode;
  enable3DAmbient: boolean;
  reducedMotionOverride: boolean;
  stripMerchantPrefix: boolean;
  currencyDecimals: 0 | 2;
  anomalyZThreshold: number;
}

export interface NotificationItem {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
}

export interface ToastMessage {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message?: string;
}
