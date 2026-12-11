import mongoose from 'mongoose';
import {
  computeHistory,
  estimateBill,
  escapeCsvCell,
  generateDeterministicInsights,
  roundTo,
  type ComputedHistory,
  type DashboardSummaryDTO,
  type StoredReadingInput,
  type TariffSettingsDTO,
  type UsageAlertDTO,
} from '@powerpulse/shared';
import { MeterReading } from '../models/MeterReading.js';
import { TariffSettings } from '../models/TariffSettings.js';
import { UsageAlert } from '../models/UsageAlert.js';

export async function loadUserReadingInputs(
  userId: mongoose.Types.ObjectId
): Promise<StoredReadingInput[]> {
  const docs = await MeterReading.find({ userId }).sort({ date: 1 }).lean();
  return docs.map((d) => ({
    id: d._id.toString(),
    date: d.date,
    kwh: d.kwh,
    note: d.note,
    isDemo: Boolean(d.isDemo),
    createdAt: d.createdAt.toISOString(),
    updatedAt: d.updatedAt.toISOString(),
  }));
}

export async function recalculateAndSyncUserAlerts(
  userId: mongoose.Types.ObjectId
): Promise<ComputedHistory> {
  const readingInputs = await loadUserReadingInputs(userId);
  const computed = computeHistory(readingInputs);

  await UsageAlert.deleteMany({ userId });

  if (computed.alerts.length > 0) {
    await UsageAlert.insertMany(
      computed.alerts.map((a) => ({
        userId,
        readingId: new mongoose.Types.ObjectId(a.readingId),
        startDate: a.startDate,
        endDate: a.endDate,
        days: a.days,
        intervalConsumptionKwh: a.intervalConsumptionKwh,
        measuredDailyKwh: a.measuredDailyKwh,
        baselineDailyKwh: a.baselineDailyKwh,
        deltaDailyKwh: a.deltaDailyKwh,
        percentageDiff: a.percentageDiff,
        explanation: a.explanation,
      }))
    );
  }

  return computed;
}

export async function getUserTariffDTO(
  userId: mongoose.Types.ObjectId
): Promise<TariffSettingsDTO> {
  const doc = await TariffSettings.findOne({ userId }).lean();
  if (!doc) {
    return {
      currency: 'USD',
      pricePerKwh: 0,
      fixedCharge: 0,
      isConfigured: false,
      updatedAt: null,
    };
  }
  return {
    currency: doc.currency,
    pricePerKwh: doc.pricePerKwh,
    fixedCharge: doc.fixedCharge,
    isConfigured: doc.isConfigured && doc.pricePerKwh > 0,
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export async function getStoredUserAlerts(
  userId: mongoose.Types.ObjectId,
  startDate?: string,
  endDate?: string
): Promise<UsageAlertDTO[]> {
  const query: Record<string, unknown> = { userId };
  if (startDate || endDate) {
    const dateFilter: Record<string, string> = {};
    if (startDate) dateFilter.$gte = startDate;
    if (endDate) dateFilter.$lte = endDate;
    query.endDate = dateFilter;
  }

  const docs = await UsageAlert.find(query).sort({ endDate: -1 }).lean();
  return docs.map((d) => ({
    id: d._id.toString(),
    readingId: d.readingId.toString(),
    startDate: d.startDate,
    endDate: d.endDate,
    days: d.days,
    intervalConsumptionKwh: d.intervalConsumptionKwh,
    measuredDailyKwh: d.measuredDailyKwh,
    baselineDailyKwh: d.baselineDailyKwh,
    deltaDailyKwh: d.deltaDailyKwh,
    percentageDiff: d.percentageDiff,
    explanation: d.explanation,
  }));
}

export async function buildDashboardSummary(
  userId: mongoose.Types.ObjectId,
  startDate?: string,
  endDate?: string
): Promise<DashboardSummaryDTO> {
  const readingInputs = await loadUserReadingInputs(userId);
  const computed = computeHistory(readingInputs);
  const tariff = await getUserTariffDTO(userId);

  const inRange = (date: string): boolean => {
    if (startDate && date < startDate) return false;
    if (endDate && date > endDate) return false;
    return true;
  };

  const periodReadings = computed.readings.filter((r) => inRange(r.date));
  const periodIntervals = computed.intervals.filter((interval) =>
    inRange(interval.endDate)
  );

  // Read persisted alerts from MongoDB filtered by user & selected period
  const storedAlerts = await getStoredUserAlerts(userId, startDate, endDate);

  const totalConsumptionKwh = roundTo(
    periodIntervals.reduce((sum, item) => sum + item.consumptionKwh, 0),
    2
  );
  const totalDays = periodIntervals.reduce((sum, item) => sum + item.days, 0);
  const avgDailyKwh =
    totalDays > 0 ? roundTo(totalConsumptionKwh / totalDays, 2) : null;

  const billEstimate = estimateBill(totalConsumptionKwh, tariff);
  const insights = generateDeterministicInsights(
    periodIntervals,
    storedAlerts,
    computed.alertHistoryStatus
  );

  const latestReading =
    computed.readings.length > 0
      ? (computed.readings[computed.readings.length - 1] ?? null)
      : null;

  const recentReadings = [...periodReadings].reverse().slice(0, 8);
  const hasDemoData = computed.readings.some((r) => r.isDemo);

  return {
    dateRange: {
      startDate: startDate ?? null,
      endDate: endDate ?? null,
    },
    totalReadingsCount: computed.readings.length,
    hasDemoData,
    latestReading,
    periodMetrics: {
      readingCountInPeriod: periodReadings.length,
      intervalCountInPeriod: periodIntervals.length,
      totalConsumptionKwh,
      totalDays,
      avgDailyKwh,
    },
    billEstimate,
    intervals: periodIntervals,
    recentReadings,
    alerts: storedAlerts,
    alertHistoryStatus: computed.alertHistoryStatus,
    insights,
  };
}

export async function buildPeriodCsvReport(
  userId: mongoose.Types.ObjectId,
  startDate?: string,
  endDate?: string
): Promise<string> {
  const summary = await buildDashboardSummary(userId, startDate, endDate);

  const lines: string[] = [];
  lines.push('PowerPulse Period Consumption Report');
  lines.push(
    ['Period Start', 'Period End', 'Total Consumption (kWh)', 'Total Days', 'Avg Daily (kWh/day)', 'Estimated Bill', 'Calculation Basis'].map(escapeCsvCell).join(',')
  );
  lines.push(
    [
      summary.dateRange.startDate ?? 'All available',
      summary.dateRange.endDate ?? 'All available',
      summary.periodMetrics.totalConsumptionKwh.toFixed(2),
      summary.periodMetrics.totalDays,
      summary.periodMetrics.avgDailyKwh !== null
        ? summary.periodMetrics.avgDailyKwh.toFixed(2)
        : 'N/A',
      summary.billEstimate.isConfigured
        ? `${summary.billEstimate.currency} ${summary.billEstimate.estimatedTotal.toFixed(2)} (Estimate)`
        : 'Tariff not configured',
      summary.billEstimate.formulaText,
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  lines.push('');
  lines.push('Consumption Intervals');
  lines.push(
    [
      'Start Date',
      'End Date',
      'Days',
      'Start Meter (kWh)',
      'End Meter (kWh)',
      'Consumption (kWh)',
      'Avg Daily (kWh/day)',
      'Baseline 7-Interval (kWh/day)',
      'Variance (%)',
      'Unusual Usage Alert',
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  for (const item of summary.intervals) {
    lines.push(
      [
        item.startDate,
        item.endDate,
        item.days,
        item.startKwh,
        item.endKwh,
        item.consumptionKwh.toFixed(2),
        item.avgDailyKwh.toFixed(2),
        item.baselineDailyKwh !== null ? item.baselineDailyKwh.toFixed(2) : 'Insufficient history',
        item.percentageDiff !== null ? `${item.percentageDiff.toFixed(1)}%` : 'N/A',
        item.isAlert ? 'YES' : 'NO',
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  lines.push('');
  lines.push('Unusual Usage Alerts');
  lines.push(
    [
      'Interval Start',
      'Interval End',
      'Measured (kWh/day)',
      '7-Interval Baseline (kWh/day)',
      'Difference (%)',
      'Explanation',
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  if (summary.alerts.length === 0) {
    lines.push(
      escapeCsvCell(
        summary.alertHistoryStatus.hasEnoughHistory
          ? 'No unusual usage alerts in this period.'
          : summary.alertHistoryStatus.message
      )
    );
  } else {
    for (const alert of summary.alerts) {
      lines.push(
        [
          alert.startDate,
          alert.endDate,
          alert.measuredDailyKwh.toFixed(2),
          alert.baselineDailyKwh.toFixed(2),
          `${alert.percentageDiff.toFixed(1)}%`,
          alert.explanation,
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    }
  }

  return lines.join('\r\n');
}

export function buildDemoReadingsSeed(): Array<{
  date: string;
  kwh: number;
  note: string;
  isDemo: boolean;
}> {
  const today = new Date();
  const formatOffsetDate = (daysAgo: number): string => {
    const dt = new Date(
      Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - daysAgo)
    );
    const y = dt.getUTCFullYear();
    const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
    const d = String(dt.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  // 11 readings = 10 intervals over the past ~26 days, with normal ~11-12.5 kWh/day
  // and one pronounced spike (~21 kWh/day) so the rule-based detector demonstrates a real alert.
  const entries: Array<{ daysAgo: number; deltaKwh: number; note: string }> = [
    { daysAgo: 28, deltaKwh: 0, note: 'Demo baseline meter reading' },
    { daysAgo: 25, deltaKwh: 34.5, note: 'Demo reading - normal household load' },
    { daysAgo: 22, deltaKwh: 36.0, note: 'Demo reading - regular week' },
    { daysAgo: 19, deltaKwh: 33.0, note: 'Demo reading' },
    { daysAgo: 16, deltaKwh: 35.4, note: 'Demo reading' },
    { daysAgo: 13, deltaKwh: 36.6, note: 'Demo reading - laundry & weekend cooking' },
    { daysAgo: 10, deltaKwh: 34.2, note: 'Demo reading' },
    { daysAgo: 7, deltaKwh: 35.1, note: 'Demo reading' },
    { daysAgo: 4, deltaKwh: 63.0, note: 'Demo reading - electric space heater left on' },
    { daysAgo: 2, deltaKwh: 23.6, note: 'Demo reading - back to normal schedule' },
    { daysAgo: 0, deltaKwh: 22.8, note: 'Demo reading - latest entry' },
  ];

  let cumulative = 14200;
  return entries.map((entry) => {
    cumulative = roundTo(cumulative + entry.deltaKwh, 2);
    return {
      date: formatOffsetDate(entry.daysAgo),
      kwh: cumulative,
      note: entry.note,
      isDemo: true,
    };
  });
}
