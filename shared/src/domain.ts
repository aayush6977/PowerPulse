import type {
  AlertHistoryStatus,
  BillEstimateDTO,
  EnergyInsightDTO,
  IntervalConsumptionDTO,
  MeterReadingDTO,
  TariffSettingsDTO,
  UsageAlertDTO,
} from './types.js';
import { diffCalendarDays } from './validation.js';

export interface StoredReadingInput {
  id: string;
  date: string;
  kwh: number;
  note: string;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ComputedHistory {
  readings: MeterReadingDTO[];
  intervals: IntervalConsumptionDTO[];
  alerts: UsageAlertDTO[];
  alertHistoryStatus: AlertHistoryStatus;
}

export function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

/**
 * Computes chronological intervals and rule-based unusual usage alerts.
 * Rule: compare an interval's daily average against the previous 7 valid intervals.
 * Flag only when measured >= 30% above baseline AND >= 1 kWh/day higher.
 */
export function computeHistory(inputReadings: StoredReadingInput[]): ComputedHistory {
  const sorted = [...inputReadings].sort((a, b) => a.date.localeCompare(b.date));

  const intervals: IntervalConsumptionDTO[] = [];
  const alerts: UsageAlertDTO[] = [];
  const alertReadingIds = new Set<string>();

  for (let i = 1; i < sorted.length; i += 1) {
    const prev = sorted[i - 1];
    const curr = sorted[i];
    if (!prev || !curr) continue;

    const days = diffCalendarDays(prev.date, curr.date);
    if (days <= 0) continue;

    const rawConsumption = curr.kwh - prev.kwh;
    if (rawConsumption < 0) continue;

    const rawAvgDaily = rawConsumption / days;

    // Collect up to 7 preceding valid intervals
    const validPreceding = intervals.filter(
      (item) => item.days >= 1 && item.consumptionKwh >= 0
    );

    let baselineDailyKwh: number | null = null;
    let percentageDiff: number | null = null;
    let isAlert = false;

    if (validPreceding.length >= 7) {
      const prev7 = validPreceding.slice(-7);
      const rawBaseline =
        prev7.reduce((sum, item) => sum + item.consumptionKwh / item.days, 0) / 7;

      baselineDailyKwh = roundTo(rawBaseline, 2);

      if (rawBaseline > 0) {
        const rawDelta = rawAvgDaily - rawBaseline;
        const rawPct = (rawDelta / rawBaseline) * 100;
        percentageDiff = roundTo(rawPct, 1);

        if (rawPct >= 30 - 1e-9 && rawDelta >= 1 - 1e-9) {
          isAlert = true;
          alertReadingIds.add(curr.id);

          const measuredRounded = roundTo(rawAvgDaily, 2);
          const deltaRounded = roundTo(rawDelta, 2);

          alerts.push({
            id: `alert-${curr.id}`,
            readingId: curr.id,
            startDate: prev.date,
            endDate: curr.date,
            days,
            intervalConsumptionKwh: roundTo(rawConsumption, 2),
            measuredDailyKwh: measuredRounded,
            baselineDailyKwh,
            deltaDailyKwh: deltaRounded,
            percentageDiff: roundTo(rawPct, 1),
            explanation: `From ${prev.date} to ${curr.date} (${days} day${days === 1 ? '' : 's'}), average usage was ${measuredRounded.toFixed(2)} kWh/day, which is ${roundTo(rawPct, 1).toFixed(1)}% (+${deltaRounded.toFixed(2)} kWh/day) above your previous 7-interval baseline of ${baselineDailyKwh.toFixed(2)} kWh/day.`,
          });
        }
      }
    }

    intervals.push({
      readingId: curr.id,
      startDate: prev.date,
      endDate: curr.date,
      days,
      startKwh: prev.kwh,
      endKwh: curr.kwh,
      consumptionKwh: roundTo(rawConsumption, 2),
      avgDailyKwh: roundTo(rawAvgDaily, 2),
      baselineDailyKwh,
      percentageDiff,
      isAlert,
      isDemo: curr.isDemo,
    });
  }

  const intervalByReadingId = new Map<string, IntervalConsumptionDTO>();
  for (const interval of intervals) {
    intervalByReadingId.set(interval.readingId, interval);
  }

  const readings: MeterReadingDTO[] = sorted.map((r) => {
    const interval = intervalByReadingId.get(r.id);
    return {
      id: r.id,
      date: r.date,
      kwh: r.kwh,
      note: r.note,
      isDemo: r.isDemo,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
      intervalConsumptionKwh: interval ? interval.consumptionKwh : null,
      intervalDays: interval ? interval.days : null,
      avgDailyKwh: interval ? interval.avgDailyKwh : null,
      hasAlert: alertReadingIds.has(r.id),
    };
  });

  const requiredIntervals = 8; // 7 baseline intervals + 1 interval to evaluate
  const hasEnoughHistory = intervals.length >= requiredIntervals;
  const alertHistoryStatus: AlertHistoryStatus = hasEnoughHistory
    ? {
        hasEnoughHistory: true,
        intervalsAvailable: intervals.length,
        intervalsRequiredForAlert: requiredIntervals,
        message: `Evaluating intervals against a rolling 7-interval baseline (${intervals.length} intervals available).`,
      }
    : {
        hasEnoughHistory: false,
        intervalsAvailable: intervals.length,
        intervalsRequiredForAlert: requiredIntervals,
        message:
          intervals.length === 0
            ? 'Not enough history to detect unusual usage. Add at least 9 readings (8 intervals) so an interval can be compared against 7 prior intervals.'
            : `Not enough history to detect unusual usage yet (${intervals.length} of ${requiredIntervals} intervals available). Add ${requiredIntervals - intervals.length} more reading${requiredIntervals - intervals.length === 1 ? '' : 's'} to enable baseline comparison.`,
      };

  return {
    readings,
    intervals,
    alerts,
    alertHistoryStatus,
  };
}

export function estimateBill(
  consumptionKwh: number,
  tariff: TariffSettingsDTO
): BillEstimateDTO {
  const disclaimer =
    'This is an estimate calculated from your entered tariff settings, not an official utility bill.';

  if (!tariff.isConfigured || tariff.pricePerKwh <= 0) {
    return {
      isConfigured: false,
      currency: tariff.currency,
      consumptionKwh: roundTo(consumptionKwh, 2),
      pricePerKwh: 0,
      energyCharge: 0,
      fixedCharge: 0,
      estimatedTotal: 0,
      formulaText:
        'Tariff rate not configured. Set your currency and price per kWh in Tariff Settings to estimate bills.',
      disclaimer,
    };
  }

  const cleanKwh = Math.max(0, consumptionKwh);
  const energyCharge = roundTo(cleanKwh * tariff.pricePerKwh, 2);
  const fixedCharge = roundTo(tariff.fixedCharge, 2);
  const estimatedTotal = roundTo(energyCharge + fixedCharge, 2);

  const formulaText =
    fixedCharge > 0
      ? `(${cleanKwh.toFixed(2)} kWh × ${tariff.currency} ${tariff.pricePerKwh.toFixed(4)}/kWh) + ${tariff.currency} ${fixedCharge.toFixed(2)} fixed charge = ${tariff.currency} ${estimatedTotal.toFixed(2)} (Estimate)`
      : `${cleanKwh.toFixed(2)} kWh × ${tariff.currency} ${tariff.pricePerKwh.toFixed(4)}/kWh = ${tariff.currency} ${estimatedTotal.toFixed(2)} (Estimate)`;

  return {
    isConfigured: true,
    currency: tariff.currency,
    consumptionKwh: roundTo(cleanKwh, 2),
    pricePerKwh: tariff.pricePerKwh,
    energyCharge,
    fixedCharge,
    estimatedTotal,
    formulaText,
    disclaimer,
  };
}

/**
 * Generates deterministic, evidence-backed insights strictly from actual user readings.
 */
export function generateDeterministicInsights(
  periodIntervals: IntervalConsumptionDTO[],
  periodAlerts: UsageAlertDTO[],
  alertHistoryStatus: AlertHistoryStatus
): EnergyInsightDTO[] {
  if (periodIntervals.length === 0) {
    return [];
  }

  const insights: EnergyInsightDTO[] = [];

  // 1. Alert-backed insight
  if (periodAlerts.length > 0) {
    const topAlert = [...periodAlerts].sort(
      (a, b) => b.percentageDiff - a.percentageDiff
    )[0];
    if (topAlert) {
      insights.push({
        id: 'insight-top-alert',
        severity: 'warning',
        title: 'Largest unusual usage increase in selected period',
        description:
          'Review high-draw equipment (heating, cooling, water heating, or continuous loads) active during this interval, or verify the meter reading entry.',
        evidence: `${topAlert.startDate} to ${topAlert.endDate}: ${topAlert.measuredDailyKwh.toFixed(2)} kWh/day vs ${topAlert.baselineDailyKwh.toFixed(2)} kWh/day baseline (+${topAlert.percentageDiff.toFixed(1)}%).`,
      });
    }
  }

  // 2. Peak interval comparison when >= 3 intervals exist
  if (periodIntervals.length >= 3) {
    const sortedByDaily = [...periodIntervals].sort(
      (a, b) => a.avgDailyKwh - b.avgDailyKwh
    );
    const midIndex = Math.floor(sortedByDaily.length / 2);
    const medianInterval = sortedByDaily[midIndex];
    const peakInterval = sortedByDaily[sortedByDaily.length - 1];

    if (
      medianInterval &&
      peakInterval &&
      medianInterval.avgDailyKwh > 0 &&
      peakInterval.avgDailyKwh >= medianInterval.avgDailyKwh * 1.4 &&
      peakInterval.avgDailyKwh - medianInterval.avgDailyKwh >= 1.5
    ) {
      insights.push({
        id: 'insight-peak-interval',
        severity: 'info',
        title: 'Peak interval stood significantly above period median',
        description:
          'Shorter meter-reading intervals around major weather or schedule changes help isolate whether spikes came from a single event or an ongoing load shift.',
        evidence: `Peak interval ${peakInterval.startDate} to ${peakInterval.endDate} averaged ${peakInterval.avgDailyKwh.toFixed(2)} kWh/day compared with period median ${medianInterval.avgDailyKwh.toFixed(2)} kWh/day.`,
      });
    }
  }

  // 3. First-half vs second-half period trend when >= 4 intervals exist
  if (periodIntervals.length >= 4) {
    const split = Math.floor(periodIntervals.length / 2);
    const firstHalf = periodIntervals.slice(0, split);
    const secondHalf = periodIntervals.slice(split);

    const firstDays = firstHalf.reduce((s, item) => s + item.days, 0);
    const firstKwh = firstHalf.reduce((s, item) => s + item.consumptionKwh, 0);
    const secondDays = secondHalf.reduce((s, item) => s + item.days, 0);
    const secondKwh = secondHalf.reduce((s, item) => s + item.consumptionKwh, 0);

    if (firstDays > 0 && secondDays > 0) {
      const firstAvg = firstKwh / firstDays;
      const secondAvg = secondKwh / secondDays;
      if (firstAvg > 0) {
        const pctChange = ((secondAvg - firstAvg) / firstAvg) * 100;
        const delta = secondAvg - firstAvg;
        if (pctChange >= 15 && delta >= 0.5) {
          insights.push({
            id: 'insight-trend-up',
            severity: 'warning',
            title: 'Average daily consumption rose in the second half of this period',
            description:
              'Daily usage trended upward across the later readings. Compare thermostat schedules, occupancy, or seasonal changes against the earlier half.',
            evidence: `Earlier half (${firstHalf[0]?.startDate} to ${firstHalf[firstHalf.length - 1]?.endDate}): ${firstAvg.toFixed(2)} kWh/day; later half: ${secondAvg.toFixed(2)} kWh/day (+${pctChange.toFixed(1)}%).`,
          });
        } else if (pctChange <= -15 && delta <= -0.5) {
          insights.push({
            id: 'insight-trend-down',
            severity: 'positive',
            title: 'Average daily consumption decreased in the second half of this period',
            description:
              'Daily usage declined in your more recent readings compared with the start of this period.',
            evidence: `Earlier half: ${firstAvg.toFixed(2)} kWh/day; later half: ${secondAvg.toFixed(2)} kWh/day (${pctChange.toFixed(1)}%).`,
          });
        }
      }
    }
  }

  // 4. Steady usage confirmation if enough history and no alerts
  if (
    alertHistoryStatus.hasEnoughHistory &&
    periodAlerts.length === 0 &&
    insights.length === 0
  ) {
    const totalDays = periodIntervals.reduce((s, item) => s + item.days, 0);
    const totalKwh = periodIntervals.reduce((s, item) => s + item.consumptionKwh, 0);
    const avgDaily = totalDays > 0 ? totalKwh / totalDays : 0;
    insights.push({
      id: 'insight-steady',
      severity: 'positive',
      title: 'Consumption stayed within expected baseline range',
      description:
        'None of the intervals in this period exceeded the 30% and +1 kWh/day threshold relative to their prior 7-interval baseline.',
      evidence: `${periodIntervals.length} interval(s) totaling ${totalKwh.toFixed(2)} kWh over ${totalDays} days (${avgDaily.toFixed(2)} kWh/day average).`,
    });
  }

  return insights;
}

/**
 * Neutralizes CSV formula injection for spreadsheet applications and quotes special chars.
 */
export function escapeCsvCell(value: string | number): string {
  const str = String(value);
  const safe = /^[=+\-@\t\r]/.test(str) && typeof value === 'string' ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}
