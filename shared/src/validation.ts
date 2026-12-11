import { z } from 'zod';
import type { CsvImportPreviewDTO, CsvPreviewRow } from './types.js';

export const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Validates that a string is a real YYYY-MM-DD calendar date.
 */
export function isValidCalendarDate(value: string): boolean {
  if (!DATE_REGEX.test(value)) return false;
  const [yStr, mStr, dStr] = value.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return false;
  }
  if (year < 1970 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

/**
 * Returns today's date as YYYY-MM-DD in local time (client) or UTC+14 max bound (server).
 */
export function getLocalTodayDateString(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getMaxAllowedServerDateString(now: Date = new Date()): string {
  // Allow up to UTC+14 so users in eastern timezones entering "today" are never rejected.
  const shifted = new Date(now.getTime() + 14 * 60 * 60 * 1000);
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const day = String(shifted.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isNotFutureDate(value: string, maxDate: string): boolean {
  return value <= maxDate;
}

export function diffCalendarDays(startDate: string, endDate: string): number {
  const [sy, sm, sd] = startDate.split('-').map(Number);
  const [ey, em, ed] = endDate.split('-').map(Number);
  const startUtc = Date.UTC(sy ?? 0, (sm ?? 1) - 1, sd ?? 1);
  const endUtc = Date.UTC(ey ?? 0, (em ?? 1) - 1, ed ?? 1);
  return Math.round((endUtc - startUtc) / (24 * 60 * 60 * 1000));
}

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters.')
    .max(80, 'Name must be 80 characters or fewer.'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Enter a valid email address.')
    .max(254, 'Email is too long.'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(128, 'Password must be 128 characters or fewer.'),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
});

export function createMeterReadingSchema(maxDate: string) {
  return z.object({
    date: z
      .string()
      .trim()
      .refine(isValidCalendarDate, 'Enter a valid date in YYYY-MM-DD format.')
      .refine(
        (d) => isNotFutureDate(d, maxDate),
        `Reading date cannot be in the future (after ${maxDate}).`
      ),
    kwh: z.coerce
      .number({ invalid_type_error: 'Meter reading must be a valid number.' })
      .finite('Meter reading must be a finite number.')
      .min(0, 'Meter reading cannot be negative.')
      .max(1_000_000_000, 'Meter reading exceeds the maximum supported value.'),
    note: z
      .string()
      .trim()
      .max(280, 'Note must be 280 characters or fewer.')
      .optional()
      .default(''),
  });
}

export const tariffSettingsSchema = z.object({
  currency: z
    .string()
    .trim()
    .toUpperCase()
    .regex(
      /^[A-Z]{3}$/,
      'Currency must be a 3-letter ISO code (for example, INR, NPR, USD, EUR, GBP).'
    ),
  pricePerKwh: z.coerce
    .number({ invalid_type_error: 'Price per kWh must be a valid number.' })
    .finite('Price per kWh must be a finite number.')
    .positive('Price per kWh must be greater than 0.')
    .max(100_000, 'Price per kWh is unrealistically large.'),
  fixedCharge: z.coerce
    .number({ invalid_type_error: 'Fixed charge must be a valid number.' })
    .finite('Fixed charge must be a finite number.')
    .min(0, 'Fixed charge cannot be negative.')
    .max(1_000_000, 'Fixed charge is unrealistically large.')
    .optional()
    .default(0),
});

export const dateRangeQuerySchema = z
  .object({
    startDate: z
      .string()
      .trim()
      .optional()
      .refine((v) => !v || isValidCalendarDate(v), 'Invalid startDate (expected YYYY-MM-DD).'),
    endDate: z
      .string()
      .trim()
      .optional()
      .refine((v) => !v || isValidCalendarDate(v), 'Invalid endDate (expected YYYY-MM-DD).'),
  })
  .refine(
    (data) => !(data.startDate && data.endDate && data.startDate > data.endDate),
    { message: 'Start date cannot be after end date.', path: ['startDate'] }
  );

export interface ExistingReadingPoint {
  id: string;
  date: string;
  kwh: number;
}

/**
 * Validates duplicate date and chronological monotonicity for a single reading create/update.
 */
export function validateReadingAgainstExisting(
  candidate: { id?: string; date: string; kwh: number },
  existingReadings: ExistingReadingPoint[]
): string[] {
  const errors: string[] = [];
  const others = existingReadings
    .filter((r) => r.id !== candidate.id)
    .sort((a, b) => a.date.localeCompare(b.date));

  const duplicate = others.find((r) => r.date === candidate.date);
  if (duplicate) {
    errors.push(`A reading already exists for ${candidate.date} (${duplicate.kwh} kWh).`);
    return errors;
  }

  let prev: ExistingReadingPoint | undefined;
  let next: ExistingReadingPoint | undefined;

  for (const r of others) {
    if (r.date < candidate.date) {
      prev = r;
    } else if (r.date > candidate.date && !next) {
      next = r;
    }
  }

  if (prev && candidate.kwh < prev.kwh) {
    errors.push(
      `Cumulative reading (${candidate.kwh} kWh) cannot be lower than the previous reading on ${prev.date} (${prev.kwh} kWh).`
    );
  }

  if (next && candidate.kwh > next.kwh) {
    errors.push(
      `Cumulative reading (${candidate.kwh} kWh) cannot be higher than the next reading on ${next.date} (${next.kwh} kWh).`
    );
  }

  return errors;
}

/**
 * Parses a single RFC-4180-compatible CSV line into fields.
 */
function parseCsvLine(line: string): { fields: string[]; error?: string } {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (i + 1 < line.length && line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      if (current.length > 0) {
        return { fields, error: 'Unexpected quote inside unquoted field.' };
      }
      inQuotes = true;
    } else if (ch === ',') {
      fields.push(current);
      current = '';
    } else {
      current += ch;
    }
  }

  if (inQuotes) {
    return { fields, error: 'Unclosed quoted field.' };
  }

  fields.push(current);
  return { fields };
}

/**
 * Parses and validates CSV text (`date,kwh,note`) without silently skipping any invalid row.
 */
export function parseAndValidateCsv(
  csvText: string,
  existingReadings: ExistingReadingPoint[],
  maxDate: string
): CsvImportPreviewDTO {
  const cleaned = csvText.replace(/^\uFEFF/, '');
  const rawLines = cleaned.split(/\r\n|\n|\r/);

  // Trim trailing completely empty lines
  while (rawLines.length > 0 && (rawLines[rawLines.length - 1] ?? '').trim() === '') {
    rawLines.pop();
  }

  if (rawLines.length === 0) {
    return {
      fileValid: false,
      headerError: 'The CSV file is empty. Expected header: date,kwh,note',
      totalRows: 0,
      validRowsCount: 0,
      invalidRowsCount: 0,
      rows: [],
    };
  }

  const headerLine = rawLines[0] ?? '';
  const parsedHeader = parseCsvLine(headerLine);
  if (parsedHeader.error) {
    return {
      fileValid: false,
      headerError: `Invalid CSV header: ${parsedHeader.error}`,
      totalRows: 0,
      validRowsCount: 0,
      invalidRowsCount: 0,
      rows: [],
    };
  }

  const headerCols = parsedHeader.fields.map((col) => col.trim().toLowerCase());
  if (
    headerCols.length !== 3 ||
    headerCols[0] !== 'date' ||
    headerCols[1] !== 'kwh' ||
    headerCols[2] !== 'note'
  ) {
    return {
      fileValid: false,
      headerError: 'CSV header must be exactly: date,kwh,note',
      totalRows: 0,
      validRowsCount: 0,
      invalidRowsCount: 0,
      rows: [],
    };
  }

  if (rawLines.length === 1) {
    return {
      fileValid: false,
      headerError: 'The CSV file contains a header but no data rows.',
      totalRows: 0,
      validRowsCount: 0,
      invalidRowsCount: 0,
      rows: [],
    };
  }

  const existingByDate = new Map<string, ExistingReadingPoint>();
  for (const r of existingReadings) {
    existingByDate.set(r.date, r);
  }

  const seenCsvDates = new Map<string, number[]>();
  const rows: CsvPreviewRow[] = [];

  for (let i = 1; i < rawLines.length; i += 1) {
    const rowNumber = i + 1; // 1-based file line number
    const line = rawLines[i] ?? '';

    if (line.trim() === '') {
      rows.push({
        rowNumber,
        date: '',
        rawKwh: '',
        kwh: null,
        note: '',
        status: 'error',
        errors: ['Blank row inside CSV. Remove empty lines or fill in the reading.'],
      });
      continue;
    }

    const parsedLine = parseCsvLine(line);
    if (parsedLine.error) {
      rows.push({
        rowNumber,
        date: '',
        rawKwh: '',
        kwh: null,
        note: '',
        status: 'error',
        errors: [`Malformed CSV row: ${parsedLine.error}`],
      });
      continue;
    }

    if (parsedLine.fields.length !== 3) {
      rows.push({
        rowNumber,
        date: (parsedLine.fields[0] ?? '').trim(),
        rawKwh: (parsedLine.fields[1] ?? '').trim(),
        kwh: null,
        note: (parsedLine.fields[2] ?? '').trim(),
        status: 'error',
        errors: [
          `Expected 3 columns (date,kwh,note) but found ${parsedLine.fields.length}.`,
        ],
      });
      continue;
    }

    const dateStr = (parsedLine.fields[0] ?? '').trim();
    const rawKwh = (parsedLine.fields[1] ?? '').trim();
    const note = (parsedLine.fields[2] ?? '').trim();
    const rowErrors: string[] = [];

    const dateValid = isValidCalendarDate(dateStr);
    if (!dateValid) {
      rowErrors.push('Invalid date. Expected YYYY-MM-DD.');
    } else if (!isNotFutureDate(dateStr, maxDate)) {
      rowErrors.push(`Date ${dateStr} cannot be in the future.`);
    }

    if (rawKwh === '') {
      rowErrors.push('kwh value is required.');
    }
    const parsedKwh = rawKwh === '' ? NaN : Number(rawKwh);
    const kwhValid = Number.isFinite(parsedKwh) && parsedKwh >= 0 && parsedKwh <= 1_000_000_000;
    if (rawKwh !== '' && !Number.isFinite(parsedKwh)) {
      rowErrors.push(`Invalid kwh value "${rawKwh}".`);
    } else if (Number.isFinite(parsedKwh) && parsedKwh < 0) {
      rowErrors.push('Meter reading cannot be negative.');
    } else if (Number.isFinite(parsedKwh) && parsedKwh > 1_000_000_000) {
      rowErrors.push('Meter reading exceeds maximum supported value.');
    }

    if (note.length > 280) {
      rowErrors.push('Note exceeds 280 characters.');
    }

    if (dateValid) {
      const existingDup = existingByDate.get(dateStr);
      if (existingDup) {
        rowErrors.push(
          `Duplicate date: your account already has a reading on ${dateStr} (${existingDup.kwh} kWh).`
        );
      }
      const list = seenCsvDates.get(dateStr) ?? [];
      list.push(rowNumber);
      seenCsvDates.set(dateStr, list);
    }

    rows.push({
      rowNumber,
      date: dateStr,
      rawKwh,
      kwh: kwhValid ? parsedKwh : null,
      note,
      status: rowErrors.length > 0 ? 'error' : 'valid',
      errors: rowErrors,
    });
  }

  // Flag intra-CSV duplicate dates on every offending row
  for (const [dateStr, rowNums] of seenCsvDates.entries()) {
    if (rowNums.length > 1) {
      for (const row of rows) {
        if (row.date === dateStr) {
          row.errors.push(
            `Duplicate date ${dateStr} appears multiple times in this CSV (rows ${rowNums.join(', ')}).`
          );
          row.status = 'error';
        }
      }
    }
  }

  // Check monotonic cumulative ordering across existing readings + valid candidate rows
  type TimelineNode = {
    source: 'existing' | 'csv';
    rowNumber?: number;
    date: string;
    kwh: number;
  };

  const timeline: TimelineNode[] = [
    ...existingReadings.map((r) => ({ source: 'existing' as const, date: r.date, kwh: r.kwh })),
    ...rows
      .filter((r) => r.kwh !== null && isValidCalendarDate(r.date) && (seenCsvDates.get(r.date)?.length ?? 0) === 1 && !existingByDate.has(r.date))
      .map((r) => ({
        source: 'csv' as const,
        rowNumber: r.rowNumber,
        date: r.date,
        kwh: r.kwh as number,
      })),
  ].sort((a, b) => a.date.localeCompare(b.date));

  for (let i = 1; i < timeline.length; i += 1) {
    const prev = timeline[i - 1];
    const curr = timeline[i];
    if (!prev || !curr) continue;
    if (curr.kwh < prev.kwh) {
      if (curr.source === 'csv') {
        const target = rows.find((r) => r.rowNumber === curr.rowNumber);
        if (target) {
          target.errors.push(
            `Cumulative reading (${curr.kwh} kWh on ${curr.date}) is lower than the preceding reading (${prev.kwh} kWh on ${prev.date}).`
          );
          target.status = 'error';
        }
      } else if (prev.source === 'csv') {
        const target = rows.find((r) => r.rowNumber === prev.rowNumber);
        if (target) {
          target.errors.push(
            `Cumulative reading (${prev.kwh} kWh on ${prev.date}) is higher than your existing reading on ${curr.date} (${curr.kwh} kWh).`
          );
          target.status = 'error';
        }
      }
    }
  }

  const invalidRowsCount = rows.filter((r) => r.status === 'error').length;
  const validRowsCount = rows.length - invalidRowsCount;

  return {
    fileValid: invalidRowsCount === 0 && rows.length > 0,
    headerError: null,
    totalRows: rows.length,
    validRowsCount,
    invalidRowsCount,
    rows,
  };
}
