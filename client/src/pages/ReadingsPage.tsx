import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Edit2,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import type { AlertHistoryStatus, MeterReadingDTO } from '@powerpulse/shared';
import { api, ApiClientError } from '../lib/api';
import { ReadingFormModal } from '../components/ReadingFormModal';
import { DemoDataBanner } from '../components/DemoDataBanner';

export function ReadingsPage() {
  const [readings, setReadings] = useState<MeterReadingDTO[]>([]);
  const [hasDemoData, setHasDemoData] = useState(false);
  const [alertStatus, setAlertStatus] = useState<AlertHistoryStatus | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MeterReadingDTO | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [demoBusy, setDemoBusy] = useState(false);

  const loadReadings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.readings.list();
      setReadings(res.readings);
      setHasDemoData(res.hasDemoData);
      setAlertStatus(res.alertHistoryStatus);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Failed to load meter readings.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReadings();
  }, [loadReadings]);

  const filteredReadings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return readings;
    return readings.filter(
      (r) =>
        r.date.toLowerCase().includes(q) ||
        r.note.toLowerCase().includes(q) ||
        String(r.kwh).includes(q)
    );
  }, [readings, searchQuery]);

  const alertCount = useMemo(
    () => readings.filter((r) => r.hasAlert).length,
    [readings]
  );

  const handleSave = async (payload: { date: string; kwh: number; note: string }) => {
    if (editing) {
      await api.readings.update(editing.id, payload);
      setSuccess(`Updated reading for ${payload.date} and recalculated alerts.`);
    } else {
      await api.readings.create(payload);
      setSuccess(`Added reading for ${payload.date} and recalculated alerts.`);
    }
    await loadReadings();
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    setError(null);
    setSuccess(null);
    try {
      await api.readings.remove(id);
      setConfirmDeleteId(null);
      setSuccess('Reading deleted and alerts recalculated.');
      await loadReadings();
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Failed to delete reading.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleRemoveDemo = async () => {
    setDemoBusy(true);
    setError(null);
    try {
      await api.readings.clearDemo();
      setSuccess('Demo readings removed.');
      await loadReadings();
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to remove demo data.'
      );
    } finally {
      setDemoBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-ivory-100 border border-white px-3 py-1 text-[11px] font-semibold text-sage-800 shadow-sm mb-2">
            <span className="tactile-pin" />
            Meter Ledger
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-sage-950 tracking-tight">
            Meter Readings
          </h1>
          <p className="text-sm text-sage-700 mt-0.5">
            Cumulative kWh meter entries. Interval consumption and alerts recalculate automatically on every change.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/import"
            className="inline-flex items-center gap-1.5 rounded-xl border border-sage-300 bg-ivory-50 px-4 py-2.5 text-sm font-semibold text-sage-900 shadow-pill hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-600"
          >
            <Upload className="h-4 w-4 text-sage-600" />
            <span>Import CSV</span>
          </Link>
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sage-950 px-5 py-2.5 text-sm font-semibold text-ivory-50 shadow-pill hover:bg-sage-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-900"
          >
            <Plus className="h-4 w-4 text-terracotta-300" />
            <span>Add Reading</span>
          </button>
        </div>
      </div>

      {hasDemoData && (
        <DemoDataBanner busy={demoBusy} onRemoveDemo={handleRemoveDemo} />
      )}

      {success && (
        <div
          role="status"
          className="rounded-2xl border border-sage-300 bg-ivory-50 px-4 py-3 text-sm text-sage-900 flex items-center justify-between shadow-bento"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-sage-600" />
            <span>{success}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccess(null)}
            className="text-xs font-semibold text-sage-700 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {/* Filter & Status Bar */}
      <div className="bento-card rounded-3xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="h-4 w-4 text-sage-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <label htmlFor="readings-search" className="sr-only">
            Filter readings by date, kWh, or note
          </label>
          <input
            id="readings-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by date, kWh, or note..."
            className="w-full rounded-xl border border-sage-200 bg-ivory-50 pl-9 pr-3 py-2 text-sm text-sage-950 focus:bg-white focus:border-sage-500 focus:outline-none focus:ring-2 focus:ring-sage-500/20"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-xl bg-sage-100 border border-sage-200 px-3 py-1.5 font-mono font-semibold text-sage-900 tabular-nums">
            {readings.length} total reading{readings.length === 1 ? '' : 's'}
          </span>
          <span
            className={`rounded-xl px-3 py-1.5 font-mono font-semibold tabular-nums ${
              alertCount > 0
                ? 'bg-terracotta-200 text-sage-950'
                : 'bg-ivory-200 text-sage-700'
            }`}
          >
            {alertCount} alert{alertCount === 1 ? '' : 's'}
          </span>
        </div>
      </div>

      {alertStatus && (
        <div className="rounded-2xl bento-card-sage px-4 py-2.5 text-xs text-sage-800">
          {alertStatus.message}
        </div>
      )}

      <div className="bento-card rounded-3xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-sage-600">
            Loading meter readings...
          </div>
        ) : readings.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-base font-semibold text-sage-950">
              You have no meter readings yet.
            </p>
            <p className="text-xs text-sage-600 max-w-sm mx-auto">
              Add your first reading manually or import a CSV file (`date,kwh,note`).
            </p>
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sage-950 px-5 py-2.5 text-sm font-semibold text-ivory-50 hover:bg-sage-900"
            >
              <Plus className="h-4 w-4 text-terracotta-300" />
              <span>Add Reading</span>
            </button>
          </div>
        ) : filteredReadings.length === 0 ? (
          <div className="p-8 text-center text-sm text-sage-700">
            No readings match &ldquo;{searchQuery}&rdquo;.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-ivory-200/50 text-xs font-semibold uppercase tracking-wider text-sage-600 border-b border-sage-200/70">
                <tr>
                  <th className="px-5 py-3.5">Date</th>
                  <th className="px-5 py-3.5">Cumulative (kWh)</th>
                  <th className="px-5 py-3.5">Interval Consumption</th>
                  <th className="px-5 py-3.5">Avg Daily</th>
                  <th className="px-5 py-3.5">Note</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sage-200/60">
                {filteredReadings.map((reading) => (
                  <tr key={reading.id} className="hover:bg-ivory-50 transition-colors">
                    <td className="px-5 py-3.5 font-mono font-medium text-sage-950 tabular-nums whitespace-nowrap">
                      <span className="inline-flex items-center gap-2">
                        {reading.date}
                        {reading.isDemo && (
                          <span className="rounded-md bg-terracotta-100 px-1.5 py-0.5 font-sans text-[10px] font-semibold text-terracotta-600">
                            Demo
                          </span>
                        )}
                        {reading.hasAlert && (
                          <span
                            title="Unusual usage alert triggered"
                            className="inline-flex items-center gap-1 rounded-md bg-terracotta-200 px-1.5 py-0.5 font-sans text-[10px] font-bold text-sage-950"
                          >
                            <AlertTriangle className="h-3 w-3" />
                            Alert
                          </span>
                        )}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-sage-950 tabular-nums">
                      {reading.kwh.toLocaleString()} kWh
                    </td>
                    <td className="px-5 py-3.5 font-mono text-sage-700 tabular-nums">
                      {reading.intervalConsumptionKwh !== null
                        ? `${reading.intervalConsumptionKwh.toFixed(2)} kWh (${reading.intervalDays}d)`
                        : 'Initial baseline'}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-sage-700 tabular-nums">
                      {reading.avgDailyKwh !== null
                        ? `${reading.avgDailyKwh.toFixed(2)} kWh/d`
                        : '—'}
                    </td>
                    <td className="px-5 py-3.5 text-sage-700 max-w-xs truncate">
                      {reading.note || '—'}
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      {confirmDeleteId === reading.id ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            disabled={busyId === reading.id}
                            onClick={() => void handleDelete(reading.id)}
                            className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                          >
                            {busyId === reading.id ? 'Deleting...' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-lg border border-sage-300 bg-ivory-50 px-2.5 py-1 text-xs font-medium text-sage-800 hover:bg-white"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditing(reading);
                              setModalOpen(true);
                            }}
                            aria-label={`Edit reading on ${reading.date}`}
                            className="p-1.5 rounded-xl text-sage-600 hover:bg-sage-100 hover:text-sage-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-600"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(reading.id)}
                            aria-label={`Delete reading on ${reading.date}`}
                            className="p-1.5 rounded-xl text-sage-600 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ReadingFormModal
        open={modalOpen}
        editingReading={editing}
        existingReadings={readings}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSubmit={handleSave}
      />
    </div>
  );
}
