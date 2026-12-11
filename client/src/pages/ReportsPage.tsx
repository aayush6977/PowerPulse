import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Download, Info } from 'lucide-react';
import type { DashboardSummaryDTO } from '@powerpulse/shared';
import { api, ApiClientError } from '../lib/api';
import { getRangeForPreset, type DateRangeSelection } from '../lib/dateRanges';
import { DateRangeSelector } from '../components/DateRangeSelector';

export function ReportsPage() {
  const [range, setRange] = useState<DateRangeSelection>(() =>
    getRangeForPreset('30d')
  );
  const [summary, setSummary] = useState<DashboardSummaryDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadReport = useCallback(async () => {
    if (range.startDate && range.endDate && range.startDate > range.endDate) {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api.dashboard.getSummary(
        range.startDate || undefined,
        range.endDate || undefined
      );
      setSummary(res);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Failed to load period report.'
      );
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  const exportUrl = api.dashboard.getExportUrl(
    range.startDate || undefined,
    range.endDate || undefined
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-ivory-100 border border-white px-3 py-1 text-[11px] font-semibold text-sage-800 shadow-sm mb-2">
            <span className="tactile-pin" />
            Export &amp; Analysis
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-sage-950 tracking-tight">
            Reports &amp; Insights
          </h1>
          <p className="text-sm text-sage-700 mt-0.5">
            Period summary, bill calculation breakdown, alerts, and deterministic insights from your readings.
          </p>
        </div>

        <a
          href={exportUrl}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sage-950 px-5 py-2.5 text-sm font-semibold text-ivory-50 shadow-pill hover:bg-sage-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-900"
        >
          <Download className="h-4 w-4 text-terracotta-300" />
          <span>Download Period CSV</span>
        </a>
      </div>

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
        <div className="bento-card rounded-3xl p-8 text-center text-sm text-sage-600">
          Loading period report...
        </div>
      ) : summary ? (
        <>
          {/* Period Summary Card */}
          <section className="bento-card rounded-3xl p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2">
              <span className="tactile-pin" />
              <h2 className="text-base font-bold text-sage-950">
                Period Summary
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl bento-card-sage p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-sage-600">
                  Total Consumption
                </p>
                <p className="mt-1.5 font-mono text-xl font-bold text-sage-950 tabular-nums">
                  {summary.periodMetrics.totalConsumptionKwh.toFixed(2)} kWh
                </p>
                <p className="mt-1 text-xs text-sage-700 tabular-nums">
                  {summary.periodMetrics.intervalCountInPeriod} interval(s),{' '}
                  {summary.periodMetrics.totalDays} day(s)
                </p>
              </div>

              <div className="rounded-2xl bg-ivory-50 border border-sage-200 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-sage-600">
                  Average Daily Usage
                </p>
                <p className="mt-1.5 font-mono text-xl font-bold text-sage-950 tabular-nums">
                  {summary.periodMetrics.avgDailyKwh !== null
                    ? `${summary.periodMetrics.avgDailyKwh.toFixed(2)} kWh/d`
                    : 'N/A'}
                </p>
              </div>

              <div className="rounded-2xl bg-ivory-50 border border-sage-200 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-sage-600">
                  Estimated Bill (Estimate)
                </p>
                <p className="mt-1.5 font-mono text-xl font-bold text-sage-950 tabular-nums">
                  {summary.billEstimate.isConfigured
                    ? `${summary.billEstimate.currency} ${summary.billEstimate.estimatedTotal.toFixed(2)}`
                    : 'Not configured'}
                </p>
              </div>

              <div className="rounded-2xl bento-card-sage p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-sage-600">
                  Alerts in Period
                </p>
                <p className="mt-1.5 font-mono text-xl font-bold text-sage-950 tabular-nums">
                  {summary.alertHistoryStatus.hasEnoughHistory
                    ? summary.alerts.length
                    : 'Insufficient history'}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-sage-200 bg-ivory-50 p-4 text-xs text-sage-800 space-y-1.5">
              <p className="font-bold text-sage-950">
                Bill Estimate Calculation
              </p>
              <p className="font-mono tabular-nums text-sage-900">
                {summary.billEstimate.formulaText}
              </p>
              <p className="text-sage-600">
                {summary.billEstimate.disclaimer}{' '}
                {!summary.billEstimate.isConfigured && (
                  <Link
                    to="/settings/tariff"
                    className="text-terracotta-600 font-semibold hover:underline"
                  >
                    Set tariff rates
                  </Link>
                )}
              </p>
            </div>
          </section>

          {/* Deterministic Insights */}
          <section className="bento-card-sage rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2">
              <span className="tactile-pin" />
              <h2 className="text-base font-bold text-sage-950">
                Data-Backed Insights
              </h2>
            </div>
            {summary.insights.length === 0 ? (
              <p className="text-sm text-sage-700">
                No insights can be computed for this period yet because there are no consumption intervals in the selected date range.
              </p>
            ) : (
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {summary.insights.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-2xl border border-white/80 bg-ivory-50/90 p-4 space-y-1.5 shadow-sm"
                  >
                    <p className="text-sm font-semibold text-sage-950">
                      {item.title}
                    </p>
                    <p className="text-xs text-sage-700 leading-relaxed">
                      {item.description}
                    </p>
                    <p className="font-mono text-[11px] font-medium text-sage-800 pt-1 tabular-nums">
                      Evidence: {item.evidence}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Alerts Breakdown */}
          <section className="bento-card rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2">
              <span className="tactile-pin" />
              <h2 className="text-base font-bold text-sage-950">
                Unusual Usage Alerts in Period
              </h2>
            </div>
            {!summary.alertHistoryStatus.hasEnoughHistory ? (
              <div className="rounded-2xl border border-sage-200 bg-ivory-50 p-4 text-sm text-sage-800 flex items-start gap-2.5">
                <Info className="h-4 w-4 text-sage-600 shrink-0 mt-0.5" />
                <p>{summary.alertHistoryStatus.message}</p>
              </div>
            ) : summary.alerts.length === 0 ? (
              <div className="rounded-2xl border border-sage-200 bg-sage-100/70 p-4 text-sm text-sage-900 flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-sage-600 shrink-0 mt-0.5" />
                <p>No unusual usage alerts were triggered during this period.</p>
              </div>
            ) : (
              <ul className="space-y-3">
                {summary.alerts.map((alert) => (
                  <li
                    key={alert.id}
                    className="rounded-2xl border border-terracotta-300 bg-terracotta-100/75 p-4 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-mono text-sm font-semibold text-sage-950 tabular-nums">
                        <AlertTriangle className="h-4 w-4 text-terracotta-600" />
                        {alert.startDate} &rarr; {alert.endDate}
                      </span>
                      <span className="rounded-full bg-terracotta-300/70 px-2.5 py-0.5 font-mono text-xs font-bold text-sage-950 tabular-nums">
                        +{alert.percentageDiff.toFixed(1)}% above baseline
                      </span>
                    </div>
                    <p className="text-xs text-sage-800 leading-relaxed">
                      {alert.explanation}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}
