import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  AppSettings,
  CustomerSummaryRecord,
  DatasetValidationReport,
  FilterState,
  NotificationItem,
  PageId,
  ToastMessage,
  TransactionRecord,
} from '../types/data';
import {
  deriveCustomerSummaryFromTransactions,
  parseCsvFile,
  parseCsvText,
} from '../utils/csvProcessor';
import { filterTransactions } from '../utils/analytics';

const DEFAULT_FILTERS: FilterState = {
  search: '',
  dateFrom: '',
  dateTo: '',
  year: 'all',
  month: 'all',
  category: 'all',
  gender: 'all',
  ageGroup: 'all',
  state: 'all',
  amountCategory: 'all',
  fraudStatus: 'all',
};

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  enable3DAmbient: true,
  reducedMotionOverride: false,
  stripMerchantPrefix: true,
  currencyDecimals: 2,
  anomalyZThreshold: 3.0,
};

interface FilterOptions {
  years: string[];
  months: string[];
  categories: string[];
  genders: string[];
  ageGroups: string[];
  states: string[];
  amountCategories: string[];
  minDate: string;
  maxDate: string;
}

interface DataContextValue {
  // Navigation & UI
  showHero: boolean;
  setShowHero: (v: boolean) => void;
  activePage: PageId;
  setActivePage: (p: PageId) => void;
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
  prefersReducedMotion: boolean;
  // Data
  loading: boolean;
  loadError: string | null;
  transactions: TransactionRecord[];
  filteredTransactions: TransactionRecord[];
  customers: CustomerSummaryRecord[];
  filteredCustomers: CustomerSummaryRecord[];
  transactionReport: DatasetValidationReport | null;
  customerReport: DatasetValidationReport | null;
  // Filters
  filters: FilterState;
  setFilter: <K extends keyof FilterState>(key: K, value: FilterState[K]) => void;
  resetFilters: () => void;
  activeFilterCount: number;
  filterOptions: FilterOptions;
  // Dataset Actions
  uploadCsvFile: (file: File) => Promise<void>;
  restoreBundledDatasets: () => Promise<void>;
  // Notifications & Toasts
  notifications: NotificationItem[];
  markAllNotificationsRead: () => void;
  toasts: ToastMessage[];
  pushToast: (type: ToastMessage['type'], title: string, message?: string) => void;
  dismissToast: (id: string) => void;
}

const DataContext = createContext<DataContextValue | null>(null);

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [showHero, setShowHero] = useState(true);
  const [activePage, setActivePage] = useState<PageId>('overview');
  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const saved = localStorage.getItem('nexus-finance-settings');
      if (saved) return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
    } catch {
      // ignore storage errors
    }
    return DEFAULT_SETTINGS;
  });

  const [systemReducedMotion, setSystemReducedMotion] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setSystemReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setSystemReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const prefersReducedMotion = systemReducedMotion || settings.reducedMotionOverride;

  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem('nexus-finance-settings', JSON.stringify(settings));
    } catch {
      // ignore
    }
  }, [settings]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [rawCustomers, setRawCustomers] = useState<CustomerSummaryRecord[]>([]);
  const [transactionReport, setTransactionReport] = useState<DatasetValidationReport | null>(null);
  const [customerReport, setCustomerReport] = useState<DatasetValidationReport | null>(null);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (type: ToastMessage['type'], title: string, message?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, title, message }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    [],
  );

  const pushNotification = useCallback(
    (type: NotificationItem['type'], title: string, message: string) => {
      setNotifications((prev) => [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          type,
          title,
          message,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          read: false,
        },
        ...prev.slice(0, 14),
      ]);
    },
    [],
  );

  const restoreBundledDatasets = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [txnRes, custRes] = await Promise.all([
        fetch('/data/final_dataset.csv'),
        fetch('/data/customer_summary.csv'),
      ]);

      if (!txnRes.ok) {
        throw new Error(`Failed to fetch final_dataset.csv (HTTP ${txnRes.status})`);
      }
      const txnText = await txnRes.text();
      const parsedTxn = parseCsvText(txnText, {
        fileName: 'final_dataset.csv',
        fileSizeBytes: new Blob([txnText]).size,
        source: 'bundled',
      });
      if (parsedTxn.kind !== 'transactions' || !parsedTxn.result.report.valid) {
        throw new Error('Bundled final_dataset.csv failed schema validation.');
      }

      setTransactions(parsedTxn.result.transactions);
      setTransactionReport(parsedTxn.result.report);

      if (custRes.ok) {
        const custText = await custRes.text();
        const parsedCust = parseCsvText(custText, {
          fileName: 'customer_summary.csv',
          fileSizeBytes: new Blob([custText]).size,
          source: 'bundled',
        });
        if (parsedCust.kind === 'customers' && parsedCust.result.report.valid) {
          setRawCustomers(parsedCust.result.customers);
          setCustomerReport(parsedCust.result.report);
        } else {
          setRawCustomers(parsedTxn.result.derivedCustomerSummary);
        }
      } else {
        setRawCustomers(parsedTxn.result.derivedCustomerSummary);
      }

      setFilters(DEFAULT_FILTERS);
      pushNotification(
        'success',
        'Datasets Loaded',
        `Validated ${parsedTxn.result.transactions.length.toLocaleString()} transactions and ${parsedTxn.result.derivedCustomerSummary.length.toLocaleString()} customer profiles.`,
      );
      const fraudCount = parsedTxn.result.transactions.filter((t) => t.is_fraud === 1).length;
      pushNotification(
        'info',
        'Labelled Fraud Summary',
        `Dataset contains ${fraudCount} records labelled as Fraudulent (historical ground truth, not live bank alerts).`,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load bundled CSV files.';
      setLoadError(msg);
      pushToast('error', 'Dataset Load Error', msg);
    } finally {
      setLoading(false);
    }
  }, [pushNotification, pushToast]);

  useEffect(() => {
    void restoreBundledDatasets();
  }, [restoreBundledDatasets]);

  const uploadCsvFile = useCallback(
    async (file: File) => {
      setLoading(true);
      try {
        const parsed = await parseCsvFile(file);
        if (parsed.kind === 'error') {
          pushToast('error', 'Invalid CSV Schema', parsed.report.errors[0]);
          pushNotification('error', `Rejected: ${file.name}`, parsed.report.errors[0]);
          return;
        }
        if (parsed.kind === 'transactions') {
          if (!parsed.result.report.valid) {
            pushToast('error', 'Validation Failed', parsed.result.report.errors[0]);
            return;
          }
          setTransactions(parsed.result.transactions);
          setTransactionReport(parsed.result.report);
          setRawCustomers(parsed.result.derivedCustomerSummary);
          setCustomerReport({
            ...parsed.result.report,
            fileName: `Derived from ${file.name}`,
            schemaType: 'customer_summary',
            rowCount: parsed.result.derivedCustomerSummary.length,
            validRowCount: parsed.result.derivedCustomerSummary.length,
            droppedRowCount: 0,
            warnings: ['Customer summary recomputed dynamically from uploaded transactions.'],
          });
          setFilters(DEFAULT_FILTERS);
          pushToast(
            'success',
            'Transaction Dataset Imported',
            `${parsed.result.transactions.length.toLocaleString()} rows validated from ${file.name}.`,
          );
          pushNotification(
            'success',
            `Imported ${file.name}`,
            `Loaded ${parsed.result.transactions.length.toLocaleString()} transactions (${parsed.result.report.sensitiveColumnsMasked.length > 0 ? 'PII masked' : 'clean schema'}).`,
          );
        } else {
          if (!parsed.result.report.valid) {
            pushToast('error', 'Validation Failed', parsed.result.report.errors[0]);
            return;
          }
          setRawCustomers(parsed.result.customers);
          setCustomerReport(parsed.result.report);
          pushToast(
            'success',
            'Customer Summary Imported',
            `${parsed.result.customers.length.toLocaleString()} profiles loaded from ${file.name}.`,
          );
          pushNotification(
            'success',
            `Imported ${file.name}`,
            `Loaded ${parsed.result.customers.length.toLocaleString()} customer summary records.`,
          );
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to parse CSV file.';
        pushToast('error', 'CSV Parse Error', msg);
      } finally {
        setLoading(false);
      }
    },
    [pushNotification, pushToast],
  );

  const setFilter = useCallback(
    <K extends keyof FilterState>(key: K, value: FilterState[K]) => {
      setFilters((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
    pushToast('info', 'Filters Reset', 'Showing all records in the active dataset.');
  }, [pushToast]);

  const activeFilterCount = useMemo(() => {
    let c = 0;
    if (filters.search.trim()) c++;
    if (filters.dateFrom) c++;
    if (filters.dateTo) c++;
    if (filters.year !== 'all') c++;
    if (filters.month !== 'all') c++;
    if (filters.category !== 'all') c++;
    if (filters.gender !== 'all') c++;
    if (filters.ageGroup !== 'all') c++;
    if (filters.state !== 'all') c++;
    if (filters.amountCategory !== 'all') c++;
    if (filters.fraudStatus !== 'all') c++;
    return c;
  }, [filters]);

  const filterOptions = useMemo<FilterOptions>(() => {
    const years = new Set<string>();
    const months = new Set<string>();
    const categories = new Set<string>();
    const genders = new Set<string>();
    const ageGroups = new Set<string>();
    const states = new Set<string>();
    const amountCategories = new Set<string>();
    let minDate = '';
    let maxDate = '';

    for (let i = 0; i < transactions.length; i++) {
      const t = transactions[i];
      if (t.year) years.add(String(t.year));
      if (t.month) months.add(t.month);
      if (t.category) categories.add(t.category);
      if (t.gender) genders.add(t.gender);
      if (t.age_group) ageGroups.add(t.age_group);
      if (t.state) states.add(t.state);
      if (t.amount_category) amountCategories.add(t.amount_category);
      if (t.transaction_date && t.transaction_date !== 'Unknown') {
        if (!minDate || t.transaction_date < minDate) minDate = t.transaction_date;
        if (!maxDate || t.transaction_date > maxDate) maxDate = t.transaction_date;
      }
    }

    return {
      years: Array.from(years).sort(),
      months: Array.from(months),
      categories: Array.from(categories).sort(),
      genders: Array.from(genders).sort(),
      ageGroups: Array.from(ageGroups),
      states: Array.from(states).sort(),
      amountCategories: Array.from(amountCategories),
      minDate,
      maxDate,
    };
  }, [transactions]);

  const filteredTransactions = useMemo(
    () => filterTransactions(transactions, filters, settings.stripMerchantPrefix),
    [transactions, filters, settings.stripMerchantPrefix],
  );

  // When filters are active, recompute customer summaries dynamically so every chart reconciles 1:1.
  // When no filters are active, use the verified uploaded customer_summary.csv directly.
  const filteredCustomers = useMemo(() => {
    if (activeFilterCount === 0 && rawCustomers.length > 0) {
      return rawCustomers;
    }
    return deriveCustomerSummaryFromTransactions(filteredTransactions);
  }, [activeFilterCount, rawCustomers, filteredTransactions]);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const value = useMemo<DataContextValue>(
    () => ({
      showHero,
      setShowHero,
      activePage,
      setActivePage,
      settings,
      updateSettings,
      prefersReducedMotion,
      loading,
      loadError,
      transactions,
      filteredTransactions,
      customers: rawCustomers,
      filteredCustomers,
      transactionReport,
      customerReport,
      filters,
      setFilter,
      resetFilters,
      activeFilterCount,
      filterOptions,
      uploadCsvFile,
      restoreBundledDatasets,
      notifications,
      markAllNotificationsRead,
      toasts,
      pushToast,
      dismissToast,
    }),
    [
      showHero,
      activePage,
      settings,
      updateSettings,
      prefersReducedMotion,
      loading,
      loadError,
      transactions,
      filteredTransactions,
      rawCustomers,
      filteredCustomers,
      transactionReport,
      customerReport,
      filters,
      setFilter,
      resetFilters,
      activeFilterCount,
      filterOptions,
      uploadCsvFile,
      restoreBundledDatasets,
      notifications,
      markAllNotificationsRead,
      toasts,
      pushToast,
      dismissToast,
    ],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
};

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside DataProvider');
  return ctx;
}
