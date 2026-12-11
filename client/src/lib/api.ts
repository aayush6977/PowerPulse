import type {
  AlertHistoryStatus,
  ApiErrorResponse,
  CsvImportPreviewDTO,
  DashboardSummaryDTO,
  MeterReadingDTO,
  TariffSettingsDTO,
  UsageAlertDTO,
  UserDTO,
} from '@powerpulse/shared';

const API_BASE =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ||
  '/api';

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: Record<string, string[] | string>;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: Record<string, string[] | string>
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    let parsed: ApiErrorResponse | null = null;
    try {
      parsed = (await response.json()) as ApiErrorResponse;
    } catch {
      // Ignore JSON parse error
    }
    throw new ApiClientError(
      response.status,
      parsed?.error?.code ?? 'REQUEST_FAILED',
      parsed?.error?.message ?? `Request failed with status ${response.status}.`,
      parsed?.error?.details
    );
  }

  return (await response.json()) as T;
}

function buildRangeQuery(startDate?: string, endDate?: string): string {
  const params = new URLSearchParams();
  if (startDate) params.set('startDate', startDate);
  if (endDate) params.set('endDate', endDate);
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export const api = {
  auth: {
    me: () => requestJson<{ user: UserDTO }>('/auth/me'),
    login: (payload: { email: string; password: string }) =>
      requestJson<{ user: UserDTO }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    register: (payload: { name: string; email: string; password: string }) =>
      requestJson<{ user: UserDTO }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    logout: () =>
      requestJson<{ ok: boolean }>('/auth/logout', {
        method: 'POST',
      }),
  },

  dashboard: {
    getSummary: (startDate?: string, endDate?: string) =>
      requestJson<DashboardSummaryDTO>(
        `/dashboard${buildRangeQuery(startDate, endDate)}`
      ),
    getAlerts: (startDate?: string, endDate?: string) =>
      requestJson<{
        alerts: UsageAlertDTO[];
        alertHistoryStatus: AlertHistoryStatus;
      }>(`/alerts${buildRangeQuery(startDate, endDate)}`),
    getExportUrl: (startDate?: string, endDate?: string) =>
      `${API_BASE}/reports/export${buildRangeQuery(startDate, endDate)}`,
  },

  readings: {
    list: (startDate?: string, endDate?: string) =>
      requestJson<{
        readings: MeterReadingDTO[];
        totalCount: number;
        hasDemoData: boolean;
        alertHistoryStatus: AlertHistoryStatus;
      }>(`/readings${buildRangeQuery(startDate, endDate)}`),
    create: (payload: { date: string; kwh: number; note?: string }) =>
      requestJson<{
        reading: MeterReadingDTO;
        alertHistoryStatus: AlertHistoryStatus;
      }>('/readings', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    update: (id: string, payload: { date: string; kwh: number; note?: string }) =>
      requestJson<{
        reading: MeterReadingDTO;
        alertHistoryStatus: AlertHistoryStatus;
      }>(`/readings/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    remove: (id: string) =>
      requestJson<{
        deletedId: string;
        alertHistoryStatus: AlertHistoryStatus;
      }>(`/readings/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      }),
    previewCsv: (csvText: string) =>
      requestJson<CsvImportPreviewDTO>('/readings/import/preview', {
        method: 'POST',
        body: JSON.stringify({ csvText }),
      }),
    importCsv: (csvText: string) =>
      requestJson<{
        importedCount: number;
        alertHistoryStatus: AlertHistoryStatus;
      }>('/readings/import', {
        method: 'POST',
        body: JSON.stringify({ csvText }),
      }),
    loadDemo: () =>
      requestJson<{
        importedCount: number;
        alertHistoryStatus: AlertHistoryStatus;
      }>('/readings/demo', {
        method: 'POST',
      }),
    clearDemo: () =>
      requestJson<{
        deletedCount: number;
        alertHistoryStatus: AlertHistoryStatus;
      }>('/readings/demo', {
        method: 'DELETE',
      }),
  },

  tariff: {
    get: () => requestJson<{ tariff: TariffSettingsDTO }>('/tariff'),
    update: (payload: {
      currency: string;
      pricePerKwh: number;
      fixedCharge: number;
    }) =>
      requestJson<{ tariff: TariffSettingsDTO }>('/tariff', {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
  },
};
