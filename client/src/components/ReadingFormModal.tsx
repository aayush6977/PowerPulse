import React, { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import {
  createMeterReadingSchema,
  diffCalendarDays,
  getLocalTodayDateString,
  validateReadingAgainstExisting,
  type MeterReadingDTO,
} from '@powerpulse/shared';
import { ApiClientError } from '../lib/api';

interface ReadingFormModalProps {
  open: boolean;
  editingReading: MeterReadingDTO | null;
  existingReadings: MeterReadingDTO[];
  onClose: () => void;
  onSubmit: (payload: { date: string; kwh: number; note: string }) => Promise<void>;
}

export function ReadingFormModal({
  open,
  editingReading,
  existingReadings,
  onClose,
  onSubmit,
}: ReadingFormModalProps) {
  const [date, setDate] = useState(getLocalTodayDateString());
  const [kwh, setKwh] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingReading) {
      setDate(editingReading.date);
      setKwh(String(editingReading.kwh));
      setNote(editingReading.note);
    } else {
      setDate(getLocalTodayDateString());
      setKwh('');
      setNote('');
    }
    setError(null);
  }, [open, editingReading]);

  const intervalPreview = useMemo(() => {
    const parsedKwh = Number(kwh);
    if (!date || kwh === '' || !Number.isFinite(parsedKwh) || parsedKwh < 0) {
      return null;
    }
    const others = existingReadings
      .filter((r) => r.id !== editingReading?.id)
      .sort((a, b) => a.date.localeCompare(b.date));
    let prev: MeterReadingDTO | undefined;
    for (const r of others) {
      if (r.date < date) prev = r;
    }
    if (!prev || parsedKwh < prev.kwh) return null;
    const days = diffCalendarDays(prev.date, date);
    if (days <= 0) return null;
    const used = parsedKwh - prev.kwh;
    return {
      prevDate: prev.date,
      days,
      used,
      avgDaily: used / days,
    };
  }, [date, kwh, existingReadings, editingReading]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const schema = createMeterReadingSchema(getLocalTodayDateString());
    const parsed = schema.safeParse({ date, kwh, note });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid meter reading.');
      return;
    }

    const monotonicErrors = validateReadingAgainstExisting(
      {
        id: editingReading?.id,
        date: parsed.data.date,
        kwh: parsed.data.kwh,
      },
      existingReadings.map((r) => ({ id: r.id, date: r.date, kwh: r.kwh }))
    );

    if (monotonicErrors.length > 0) {
      setError(monotonicErrors[0]!);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(parsed.data);
      onClose();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Unable to save meter reading. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-sage-950/55 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reading-modal-title"
    >
      <div className="w-full max-w-md rounded-3xl bg-ivory-100 border border-white/80 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 sage-showcase-panel text-ivory-50">
          <div className="flex items-center gap-2.5">
            <span className="tactile-pin" />
            <h2 id="reading-modal-title" className="text-base font-semibold">
              {editingReading ? 'Edit Meter Reading' : 'Add Meter Reading'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1.5 rounded-xl text-sage-200 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta-300"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-5 space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
            >
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="modal-reading-date"
              className="block text-sm font-medium text-sage-800 mb-1"
            >
              Reading date
            </label>
            <input
              id="modal-reading-date"
              type="date"
              required
              max={getLocalTodayDateString()}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-xl border border-sage-200 bg-ivory-50 px-3.5 py-2 font-mono text-sm text-sage-950 tabular-nums focus:bg-white focus:border-sage-500 focus:outline-none focus:ring-2 focus:ring-sage-500/20"
            />
          </div>

          <div>
            <label
              htmlFor="modal-reading-kwh"
              className="block text-sm font-medium text-sage-800 mb-1"
            >
              Cumulative meter value (kWh)
            </label>
            <input
              id="modal-reading-kwh"
              type="number"
              step="any"
              min="0"
              required
              placeholder="e.g. 14520.5"
              value={kwh}
              onChange={(e) => setKwh(e.target.value)}
              className="w-full rounded-xl border border-sage-200 bg-ivory-50 px-3.5 py-2 font-mono text-sm text-sage-950 tabular-nums focus:bg-white focus:border-sage-500 focus:outline-none focus:ring-2 focus:ring-sage-500/20"
            />
            <p className="mt-1 text-xs text-sage-600">
              Enter the cumulative kWh shown on your electricity meter. Must not be lower than earlier readings.
            </p>
          </div>

          {intervalPreview && (
            <div className="rounded-2xl border border-sage-300 bg-sage-100/80 px-3.5 py-2.5 text-xs text-sage-900 space-y-0.5">
              <p className="font-semibold">Calculated interval preview</p>
              <p className="font-mono tabular-nums">
                +{intervalPreview.used.toFixed(2)} kWh over {intervalPreview.days} day
                {intervalPreview.days === 1 ? '' : 's'} since {intervalPreview.prevDate} (
                {intervalPreview.avgDaily.toFixed(2)} kWh/day)
              </p>
            </div>
          )}

          <div>
            <label
              htmlFor="modal-reading-note"
              className="block text-sm font-medium text-sage-800 mb-1"
            >
              Note (optional)
            </label>
            <input
              id="modal-reading-note"
              type="text"
              maxLength={280}
              placeholder="e.g. Monthly bill check or new AC installed"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full rounded-xl border border-sage-200 bg-ivory-50 px-3.5 py-2 text-sm text-sage-950 focus:bg-white focus:border-sage-500 focus:outline-none focus:ring-2 focus:ring-sage-500/20"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-sage-300 bg-ivory-50 px-4 py-2 text-sm font-medium text-sage-900 shadow-pill hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-sage-950 px-5 py-2 text-sm font-semibold text-ivory-50 shadow-pill hover:bg-sage-900 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-900"
            >
              {submitting
                ? 'Saving...'
                : editingReading
                ? 'Save Changes'
                : 'Add Reading'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
