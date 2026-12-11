import { Calendar } from 'lucide-react';
import type { DatePresetId, DateRangeSelection } from '../lib/dateRanges';
import { getRangeForPreset } from '../lib/dateRanges';

interface DateRangeSelectorProps {
  value: DateRangeSelection;
  onChange: (next: DateRangeSelection) => void;
}

const PRESETS: Array<{ id: Exclude<DatePresetId, 'custom'>; label: string }> = [
  { id: '30d', label: 'Last 30 days' },
  { id: '90d', label: 'Last 90 days' },
  { id: 'ytd', label: 'Year to date' },
  { id: 'all', label: 'All readings' },
];

export function DateRangeSelector({ value, onChange }: DateRangeSelectorProps) {
  const invalidCustomOrder =
    Boolean(value.startDate && value.endDate && value.startDate > value.endDate);

  return (
    <div className="bento-card rounded-3xl p-3.5 sm:p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Date range presets">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-sage-600 mr-1">
          <Calendar className="h-3.5 w-3.5 text-terracotta-500" />
          Period
        </span>
        <div className="inline-flex flex-wrap gap-1.5 rounded-2xl bg-sage-100/80 p-1">
          {PRESETS.map((preset) => {
            const active = value.preset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onChange(getRangeForPreset(preset.id))}
                aria-pressed={active}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-600 ${
                  active
                    ? 'bg-sage-950 text-ivory-50 shadow-sm'
                    : 'text-sage-700 hover:text-sage-950 hover:bg-ivory-50/80'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
        <div className="flex items-center gap-1.5">
          <label htmlFor="range-start-date" className="text-xs font-medium text-sage-700">
            From
          </label>
          <input
            id="range-start-date"
            type="date"
            value={value.startDate}
            onChange={(e) =>
              onChange({
                preset: 'custom',
                startDate: e.target.value,
                endDate: value.endDate,
              })
            }
            className="rounded-xl border border-sage-200 bg-ivory-50 px-2.5 py-1.5 font-mono text-xs text-sage-950 tabular-nums focus:bg-white focus:border-sage-500 focus:outline-none focus:ring-2 focus:ring-sage-500/20"
          />
        </div>

        <div className="flex items-center gap-1.5">
          <label htmlFor="range-end-date" className="text-xs font-medium text-sage-700">
            To
          </label>
          <input
            id="range-end-date"
            type="date"
            value={value.endDate}
            onChange={(e) =>
              onChange({
                preset: 'custom',
                startDate: value.startDate,
                endDate: e.target.value,
              })
            }
            className="rounded-xl border border-sage-200 bg-ivory-50 px-2.5 py-1.5 font-mono text-xs text-sage-950 tabular-nums focus:bg-white focus:border-sage-500 focus:outline-none focus:ring-2 focus:ring-sage-500/20"
          />
        </div>

        {invalidCustomOrder && (
          <p className="text-xs text-rose-600 font-medium" role="alert">
            Start date must be before end date.
          </p>
        )}
      </div>
    </div>
  );
}
