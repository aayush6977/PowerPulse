import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FlaskConical,
  Gauge,
  Info,
  Plus,
  Receipt,
  ShieldCheck,
  TrendingUp,
  Upload,
} from 'lucide-react';
import type { DashboardSummaryDTO, MeterReadingDTO } from '@powerpulse/shared';
import { api, ApiClientError } from '../lib/api';
import { getRangeForPreset, type DateRangeSelection } from '../lib/dateRanges';
import { DateRangeSelector } from '../components/DateRangeSelector';
import { ConsumptionChart } from '../components/ConsumptionChart';
import { PeriodBreakdownChart } from '../components/PeriodBreakdownChart';
import { ReadingFormModal } from '../components/ReadingFormModal';
import { DemoDataBanner } from '../components/DemoDataBanner';

export function DashboardPage() {
  const [range, setRange] = useState<DateRangeSelection>(() =>
    getRangeForPreset('30d')
  );
  const [summary, setSummary] = useState<DashboardSummaryDTO | null>(null);
  const [allReadings, setAllReadings] = useState<MeterReadingDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [demoBusy, setDemoBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const fetchDashboard = useCallback(async () => {
    if (range.startDate && range.endDate && range.startDate > range.endDate) {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [dashRes, readingsRes] = await Promise.all([
        api.dashboard.getSummary(
          range.startDate || undefined,
          range.endDate || undefined
        ),
        api.readings.list(),
      ]);
      setSummary(dashRes);
      setAllReadings(readingsRes.readings);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to load dashboard data.'
      );
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    void fetchDashboard();
  }, [fetchDashboard]);

  const peakInterval = useMemo(() => {
    if (!summary || summary.intervals.length === 0) return null;
    return [...summary.intervals].sort((a, b) => b.avgDailyKwh - a.avgDailyKwh)[0] ?? null;
  }, [summary]);

  const handleAddReading = async (payload: {
    date: string;
    kwh: number;
    note: string;
  }) => {
    await api.readings.create(payload);
    setStatusMessage('Meter reading added and alerts recalculated.');
    await fetchDashboard();
  };

  const handleLoadDemo = async () => {
    setDemoBusy(true);
    setError(null);
    try {
      await api.readings.loadDemo();
      setStatusMessage(
        'Loaded labeled demo readings. You can remove them at any time from the banner above.'
      );
      await fetchDashboard();
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to load demo data.'
      );
    } finally {
      setDemoBusy(false);
    }
  };

  const handleRemoveDemo = async () => {
    setDemoBusy(true);
    setError(null);
    try {
      await api.readings.clearDemo();
      setStatusMessage('Demo readings removed.');
      await fetchDashboard();
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to remove demo data.'
      );
    } finally {
      setDemoBusy(false);
    }
  };

  const exportUrl = api.dashboard.getExportUrl(
    range.startDate || undefined,
    range.endDate || undefined
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-ivory-100 border border-white px-3 py-1 text-[11px] font-semibold text-sage-800 shadow-sm mb-2">
            <span className="tactile-pin" />
            Energy Overview
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-sage-950 tracking-tight">
            Consumption Dashboard
          </h1>
          <p className="text-sm text-sage-700 mt-0.5">
            Track cumulative meter readings, estimated bills, and rule-based usage alerts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/import"
            className="inline-flex items-center gap-1.5 rounded-xl border border-sage-300 bg-ivory-50 px-4 py-2.5 text-sm font-semibold text-sage-900 shadow-pill hover:bg-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-600"
          >
            <Upload className="h-4 w-4 text-sage-600" />
            <span>Import CSV</span>
          </Link>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sage-950 px-5 py-2.5 text-sm font-semibold text-ivory-50 shadow-pill hover:bg-sage-900 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-900"
          >
            <Plus className="h-4 w-4 text-terracotta-300" />
            <span>Add Reading</span>
          </button>
        </div>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="rounded-2xl border border-sage-300 bg-ivory-50 px-4 py-3 text-sm text-sage-900 flex items-center justify-between gap-2 shadow-bento"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-sage-600 shrink-0" />
            <span>{statusMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-xs font-semibold text-sage-700 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {summary?.hasDemoData && (
        <DemoDataBanner busy={demoBusy} onRemoveDemo={handleRemoveDemo} />
      )}

      <DateRangeSelector value={range} onChange={setRange} />

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {loading && !summary ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-32 rounded-3xl bento-card animate-pulse p-4"
            />
          ))}
        </div>
      ) : summary && summary.totalReadingsCount === 0 ? (
        <div className="rounded-3xl bento-card p-8 sm:p-10 text-center max-w-3xl mx-auto">
          <div className="mx-auto h-16 w-16 rounded-2xl sage-showcase-panel text-ivory-50 flex items-center justify-center shadow-glow mb-5">
            <Gauge className="h-8 w-8 text-terracotta-300" />
          </div>
          <h2 className="text-xl font-bold text-sage-950">
            Ready to track your electricity meter
          </h2>
          <p className="mt-2 text-sm text-sage-700 max-w-lg mx-auto leading-relaxed">
            Enter your first cumulative kWh reading manually or import a CSV history (`date,kwh,note`). PowerPulse calculates interval consumption, estimates bills using your own tariff, and evaluates unusual spikes once enough history is recorded.
          </p>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
            <div className="rounded-2xl bento-card-sage p-4">
              <div className="flex items-center gap-2 mb-1">
                <span className="tactile-pin" />
                <p className="font-mono text-[11px] font-semibold text-sage-700">STEP 01</p>
              </div>
              <p className="text-xs font-semibold text-sage-950">Record meter readings</p>
              <p className="text-[11px] text-sage-700 mt-0.5">Cumulative kWh with duplicate &amp; rollback protection.</p>
            </div>
            <div className="rounded-2xl bento-card-sage p-4">
              <div className="flex items-center gap-2 mb-1">
                <span className="tactile-pin" />
                <p className="font-mono text-[11px] font-semibold text-sage-700">STEP 02</p>
              </div>
              <p className="text-xs font-semibold text-sage-950">Configure your tariff</p>
              <p className="text-[11px] text-sage-700 mt-0.5">Supports INR, NPR, USD, EUR &amp; custom ISO currencies.</p>
            </div>
            <div className="rounded-2xl bento-card-sage p-4">
              <div className="flex items-center gap-2 mb-1">
                <span className="tactile-pin" />
                <p className="font-mono text-[11px] font-semibold text-sage-700">STEP 03</p>
              </div>
              <p className="text-xs font-semibold text-sage-950">Spot unusual increases</p>
              <p className="text-[11px] text-sage-700 mt-0.5">Transparent 7-interval baseline rule &amp; CSV reports.</p>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sage-950 px-5 py-2.5 text-sm font-semibold text-ivory-50 shadow-pill hover:bg-sage-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-900"
            >
              <Plus className="h-4 w-4 text-terracotta-300" />
              <span>Add First Reading</span>
            </button>
            <Link
              to="/import"
              className="inline-flex items-center gap-1.5 rounded-xl border border-sage-300 bg-ivory-50 px-4 py-2.5 text-sm font-semibold text-sage-900 shadow-pill hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-600"
            >
              <Upload className="h-4 w-4 text-sage-600" />
              <span>Import CSV File</span>
            </Link>
            <button
              type="button"
              disabled={demoBusy}
              onClick={() => void handleLoadDemo()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-terracotta-300 bg-terracotta-100 px-4 py-2.5 text-sm font-semibold text-sage-950 shadow-pill hover:bg-terracotta-200/70 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta-500"
            >
              <FlaskConical className="h-4 w-4 text-terracotta-600" />
              <span>{demoBusy ? 'Loading demo...' : 'Load Sample Demo Data'}</span>
            </button>
          </div>
        </div>
      ) : summary ? (
        <>
          {/* Sculpted Bento KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bento-card rounded-3xl p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sage-600">
                  <span className="tactile-pin" />
                  Latest Meter
                </span>
                <div className="h-8 w-8 rounded-xl bg-sage-100 text-sage-700 flex items-center justify-center">
                  <Gauge className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3">
                <p className="font-mono text-2xl font-bold text-sage-950 tabular-nums">
                  {summary.latestReading
                    ? `${summary.latestReading.kwh.toLocaleString()} kWh`
                    : '—'}
                </p>
                <p className="mt-1 text-xs text-sage-600 font-mono tabular-nums">
                  {summary.latestReading
                    ? `Recorded ${summary.latestReading.date}`
                    : 'No readings'}
                </p>
              </div>
            </div>

            <div className="bento-card-sage rounded-3xl p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sage-700">
                  <span className="tactile-pin" />
                  Period Usage
                </span>
                <div className="h-8 w-8 rounded-xl bg-ivory-100 text-sage-700 flex items-center justify-center shadow-sm">
                  <TrendingUp className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3">
                <p className="font-mono text-2xl font-bold text-sage-950 tabular-nums">
                  {summary.periodMetrics.totalConsumptionKwh.toFixed(2)} kWh
                </p>
                <p className="mt-1 text-xs text-sage-700 tabular-nums">
                  {summary.periodMetrics.avgDailyKwh !== null
                    ? `Avg ${summary.periodMetrics.avgDailyKwh.toFixed(2)} kWh/day (${summary.periodMetrics.totalDays}d)`
                    : 'Need ≥ 2 readings in period'}
                </p>
              </div>
            </div>

            <div className="bento-card rounded-3xl p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sage-600">
                  <span className="tactile-pin" />
                  Estimated Bill
                  <span className="rounded-full bg-sage-100 border border-sage-200 px-1.5 py-0.5 text-[10px] font-bold text-sage-800">
                    ESTIMATE
                  </span>
                </span>
                <div className="h-8 w-8 rounded-xl bg-terracotta-100 text-terracotta-600 flex items-center justify-center">
                  <Receipt className="h-4 w-4" />
                </div>
              </div>
              {summary.billEstimate.isConfigured ? (
                <div className="mt-3">
                  <p className="font-mono text-2xl font-bold text-sage-950 tabular-nums">
                    {summary.billEstimate.currency}{' '}
                    {summary.billEstimate.estimatedTotal.toFixed(2)}
                  </p>
                  <p className="mt-1 text-[11px] text-sage-600 leading-snug">
                    {summary.billEstimate.formulaText}
                  </p>
                </div>
              ) : (
                <div className="mt-3">
                  <p className="text-base font-bold text-sage-900">
                    Tariff not configured
                  </p>
                  <p className="mt-1 text-xs text-sage-600">
                    <Link
                      to="/settings/tariff"
                      className="text-terracotta-600 font-semibold hover:underline"
                    >
                      Configure your tariff rate
                    </Link>{' '}
                    to estimate bills.
                  </p>
                </div>
              )}
            </div>

            <div
              className={`rounded-3xl p-5 flex flex-col justify-between ${
                summary.alerts.length > 0
                  ? 'border border-terracotta-300 bg-terracotta-100/75 shadow-bento'
                  : 'bento-card-sage'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sage-700">
                  <span className="tactile-pin" />
                  Usage Alerts
                </span>
                <div
                  className={`h-8 w-8 rounded-xl flex items-center justify-center ${
                    summary.alerts.length > 0
                      ? 'bg-terracotta-300/60 text-terracotta-600'
                      : 'bg-ivory-100 text-sage-600'
                  }`}
                >
                  <AlertTriangle className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3">
                <p className="font-mono text-2xl font-bold text-sage-950 tabular-nums">
                  {summary.alertHistoryStatus.hasEnoughHistory
                    ? summary.alerts.length
                    : 'N/A'}
                </p>
                <p className="mt-1 text-xs text-sage-700">
                  {summary.alertHistoryStatus.hasEnoughHistory
                    ? summary.alerts.length > 0
                      ? 'Intervals ≥30% & ≥1 kWh/d above baseline'
                      : 'Within baseline range in period'
                    : `Need ${summary.alertHistoryStatus.intervalsRequiredForAlert} intervals (${summary.alertHistoryStatus.intervalsAvailable} recorded)`}
                </p>
              </div>
            </div>
          </div>

          {/* Bento Chart Row: Wave/Bar Chart (8 cols) + Donut Breakdown (4 cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <section className="lg:col-span-8 bento-card rounded-3xl p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="tactile-pin" />
                    <h2 className="text-base font-bold text-sage-950">
                      Daily Consumption &amp; 7-Interval Baseline
                    </h2>
                  </div>
                  <p className="text-xs text-sage-600 mt-0.5">
                    Sage bars &amp; wave show normal intervals (kWh/day); terracotta bars highlight unusual usage alerts.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {peakInterval && (
                    <div className="rounded-xl bg-ivory-50 border border-sage-200 px-3 py-1.5 text-xs text-sage-800 font-mono tabular-nums shadow-sm">
                      Peak:{' '}
                      <span className="font-semibold text-sage-950">
                        {peakInterval.avgDailyKwh.toFixed(2)} kWh/d
                      </span>{' '}
                      ({peakInterval.endDate})
                    </div>
                  )}
                  <a
                    href={exportUrl}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-sage-300 bg-ivory-50 px-3.5 py-2 text-xs font-semibold text-sage-900 shadow-pill hover:bg-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-600"
                  >
                    <Download className="h-3.5 w-3.5 text-terracotta-600" />
                    <span>Download Period CSV</span>
                  </a>
                </div>
              </div>

              <ConsumptionChart intervals={summary.intervals} />
            </section>

            <section className="lg:col-span-4 bento-card-sage rounded-3xl p-5 sm:p-6">
              <PeriodBreakdownChart
                intervals={summary.intervals}
                billEstimate={summary.billEstimate}
              />
            </section>
          </div>

          {/* Alerts + Deterministic Insights */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bento-card rounded-3xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="tactile-pin" />
                  <h2 className="text-base font-bold text-sage-950">
                    Unusual Usage Alerts
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-sage-100 border border-sage-200 px-2.5 py-0.5 text-[11px] font-semibold text-sage-800">
                  <ShieldCheck className="h-3.5 w-3.5 text-sage-600" />
                  Rule-based (&ge;30% &amp; +1 kWh/d)
                </span>
              </div>

              {!summary.alertHistoryStatus.hasEnoughHistory ? (
                <div className="rounded-2xl border border-sage-200 bg-ivory-50 p-4 text-sm text-sage-800 flex items-start gap-2.5">
                  <Info className="h-4 w-4 text-sage-600 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{summary.alertHistoryStatus.message}</p>
                </div>
              ) : summary.alerts.length === 0 ? (
                <div className="rounded-2xl border border-sage-200 bg-sage-100/70 p-4 text-sm text-sage-900 flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-sage-600 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    No unusual usage increases detected in this period. All evaluated intervals stayed below the +30% and +1 kWh/day threshold compared with their prior 7-interval baseline.
                  </p>
                </div>
              ) : (
                <ul className="space-y-3">
                  {summary.alerts.map((alert) => (
                    <li
                      key={alert.id}
                      className="rounded-2xl border border-terracotta-300 bg-terracotta-100/75 p-4 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-sm font-semibold text-sage-950 tabular-nums">
                          {alert.startDate} &rarr; {alert.endDate}
                        </span>
                        <span className="rounded-full bg-terracotta-300/70 px-2.5 py-0.5 font-mono text-xs font-bold text-sage-950 tabular-nums">
                          +{alert.percentageDiff.toFixed(1)}%
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs text-sage-900 font-mono tabular-nums">
                        <div className="rounded-xl bg-ivory-50/90 px-2.5 py-1.5 border border-terracotta-200">
                          Measured: <strong>{alert.measuredDailyKwh.toFixed(2)} kWh/d</strong>
                        </div>
                        <div className="rounded-xl bg-ivory-50/90 px-2.5 py-1.5 border border-terracotta-200">
                          Baseline: <strong>{alert.baselineDailyKwh.toFixed(2)} kWh/d</strong>
                        </div>
                      </div>
                      <p className="text-xs text-sage-800 leading-relaxed">
                        {alert.explanation}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="bento-card-sage rounded-3xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="tactile-pin" />
                  <h2 className="text-base font-bold text-sage-950">
                    Energy Insights
                  </h2>
                </div>
                <Link
                  to="/reports"
                  className="text-xs font-semibold text-sage-800 hover:underline"
                >
                  Full report &rarr;
                </Link>
              </div>

              {summary.insights.length === 0 ? (
                <div className="rounded-2xl border border-sage-200 bg-ivory-50 p-4 text-sm text-sage-700">
                  Add at least two readings in the selected date range to see data-backed insights from your actual consumption intervals.
                </div>
              ) : (
                <ul className="space-y-3">
                  {summary.insights.map((insight) => (
                    <li
                      key={insight.id}
                      className="rounded-2xl border border-white/80 bg-ivory-50/90 p-4 space-y-1.5 shadow-sm"
                    >
                      <p className="text-sm font-semibold text-sage-950">
                        {insight.title}
                      </p>
                      <p className="text-xs text-sage-700 leading-relaxed">
                        {insight.description}
                      </p>
                      <p className="font-mono text-[11px] font-medium text-sage-800 pt-1 tabular-nums">
                        Evidence: {insight.evidence}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* Recent Readings Ledger */}
          <section className="bento-card rounded-3xl overflow-hidden">
            <div className="px-5 py-4 border-b border-sage-200/70 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="tactile-pin" />
                <h2 className="text-base font-bold text-sage-950">
                  Recent Meter Readings
                </h2>
              </div>
              <Link
                to="/readings"
                className="text-xs font-semibold text-sage-700 hover:underline"
              >
                Manage all readings &rarr;
              </Link>
            </div>

            {summary.recentReadings.length === 0 ? (
              <div className="p-6 text-sm text-sage-700">
                No readings fall inside this date range. Try selecting &ldquo;All readings&rdquo; above.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-ivory-200/50 text-xs font-semibold uppercase tracking-wider text-sage-600 border-b border-sage-200/70">
                    <tr>
                      <th className="px-5 py-3">Date</th>
                      <th className="px-5 py-3">Cumulative (kWh)</th>
                      <th className="px-5 py-3">Interval Used</th>
                      <th className="px-5 py-3">Avg Daily</th>
                      <th className="px-5 py-3">Note</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sage-200/60">
                    {summary.recentReadings.map((r) => (
                      <tr key={r.id} className="hover:bg-ivory-50 transition-colors">
                        <td className="px-5 py-3.5 font-mono font-medium text-sage-950 tabular-nums whitespace-nowrap">
                          <span className="inline-flex items-center gap-2">
                            {r.date}
                            {r.isDemo && (
                              <span className="rounded-md bg-terracotta-100 px-1.5 py-0.5 font-sans text-[10px] font-semibold text-terracotta-600">
                                Demo
                              </span>
                            )}
                            {r.hasAlert && (
                              <span className="rounded-md bg-terracotta-200 px-1.5 py-0.5 font-sans text-[10px] font-bold text-sage-950">
                                Alert
                              </span>
                            )}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 font-mono text-sage-950 tabular-nums">
                          {r.kwh.toLocaleString()} kWh
                        </td>
                        <td className="px-5 py-3.5 font-mono text-sage-700 tabular-nums">
                          {r.intervalConsumptionKwh !== null
                            ? `${r.intervalConsumptionKwh.toFixed(2)} kWh (${r.intervalDays}d)`
                            : 'Initial reading'}
                        </td>
                        <td className="px-5 py-3.5 font-mono text-sage-700 tabular-nums">
                          {r.avgDailyKwh !== null
                            ? `${r.avgDailyKwh.toFixed(2)} kWh/d`
                            : '—'}
                        </td>
                        <td className="px-5 py-3.5 text-sage-700 max-w-xs truncate">
                          {r.note || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      ) : null}

      <ReadingFormModal
        open={modalOpen}
        editingReading={null}
        existingReadings={allReadings}
        onClose={() => setModalOpen(false)}
        onSubmit={handleAddReading}
      />
    </div>
  );
}
