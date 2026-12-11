export interface UserDTO {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface MeterReadingDTO {
  id: string;
  date: string; // YYYY-MM-DD
  kwh: number;
  note: string;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
  // Computed relative to chronological previous reading
  intervalConsumptionKwh: number | null;
  intervalDays: number | null;
  avgDailyKwh: number | null;
  hasAlert: boolean;
}

export interface IntervalConsumptionDTO {
  readingId: string;
  startDate: string;
  endDate: string;
  days: number;
  startKwh: number;
  endKwh: number;
  consumptionKwh: number;
  avgDailyKwh: number;
  baselineDailyKwh: number | null;
  percentageDiff: number | null;
  isAlert: boolean;
  isDemo: boolean;
}

export interface UsageAlertDTO {
  id: string;
  readingId: string;
  startDate: string;
  endDate: string;
  days: number;
  intervalConsumptionKwh: number;
  measuredDailyKwh: number;
  baselineDailyKwh: number;
  deltaDailyKwh: number;
  percentageDiff: number;
  explanation: string;
}

export interface AlertHistoryStatus {
  hasEnoughHistory: boolean;
  intervalsAvailable: number;
  intervalsRequiredForAlert: number;
  message: string;
}

export interface TariffSettingsDTO {
  currency: string;
  pricePerKwh: number;
  fixedCharge: number;
  isConfigured: boolean;
  updatedAt: string | null;
}

export interface BillEstimateDTO {
  isConfigured: boolean;
  currency: string;
  consumptionKwh: number;
  pricePerKwh: number;
  energyCharge: number;
  fixedCharge: number;
  estimatedTotal: number;
  formulaText: string;
  disclaimer: string;
}

export interface EnergyInsightDTO {
  id: string;
  severity: 'info' | 'warning' | 'positive';
  title: string;
  description: string;
  evidence: string;
}

export interface DateRangeFilter {
  startDate?: string;
  endDate?: string;
}

export interface DashboardSummaryDTO {
  dateRange: {
    startDate: string | null;
    endDate: string | null;
  };
  totalReadingsCount: number;
  hasDemoData: boolean;
  latestReading: MeterReadingDTO | null;
  periodMetrics: {
    readingCountInPeriod: number;
    intervalCountInPeriod: number;
    totalConsumptionKwh: number;
    totalDays: number;
    avgDailyKwh: number | null;
  };
  billEstimate: BillEstimateDTO;
  intervals: IntervalConsumptionDTO[];
  recentReadings: MeterReadingDTO[];
  alerts: UsageAlertDTO[];
  alertHistoryStatus: AlertHistoryStatus;
  insights: EnergyInsightDTO[];
}

export interface CsvPreviewRow {
  rowNumber: number;
  date: string;
  rawKwh: string;
  kwh: number | null;
  note: string;
  status: 'valid' | 'error';
  errors: string[];
}

export interface CsvImportPreviewDTO {
  fileValid: boolean;
  headerError: string | null;
  totalRows: number;
  validRowsCount: number;
  invalidRowsCount: number;
  rows: CsvPreviewRow[];
}

export interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    details?: Record<string, string[] | string>;
  };
}
