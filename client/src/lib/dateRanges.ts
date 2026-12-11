import { getLocalTodayDateString } from '@powerpulse/shared';

export type DatePresetId = '30d' | '90d' | 'ytd' | 'all' | 'custom';

export interface DateRangeSelection {
  preset: DatePresetId;
  startDate: string;
  endDate: string;
}

function shiftLocalDays(daysAgo: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() - daysAgo);
  return getLocalTodayDateString(dt);
}

export function getRangeForPreset(preset: Exclude<DatePresetId, 'custom'>): DateRangeSelection {
  const today = getLocalTodayDateString();
  switch (preset) {
    case '30d':
      return { preset, startDate: shiftLocalDays(30), endDate: today };
    case '90d':
      return { preset, startDate: shiftLocalDays(90), endDate: today };
    case 'ytd': {
      const year = new Date().getFullYear();
      return { preset, startDate: `${year}-01-01`, endDate: today };
    }
    case 'all':
      return { preset, startDate: '', endDate: '' };
  }
}
