import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeHistory,
  estimateBill,
  generateDeterministicInsights,
  parseAndValidateCsv,
  validateReadingAgainstExisting,
  isValidCalendarDate,
} from './index.js';

function makeReading(id: string, date: string, kwh: number, note = '') {
  return {
    id,
    date,
    kwh,
    note,
    isDemo: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

test('isValidCalendarDate rejects invalid dates', () => {
  assert.equal(isValidCalendarDate('2026-02-28'), true);
  assert.equal(isValidCalendarDate('2026-02-29'), false);
  assert.equal(isValidCalendarDate('2024-02-29'), true);
  assert.equal(isValidCalendarDate('2026-13-01'), false);
  assert.equal(isValidCalendarDate('01-02-2026'), false);
});

test('validateReadingAgainstExisting enforces duplicate date and monotonic cumulative kWh', () => {
  const existing = [
    { id: '1', date: '2026-10-01', kwh: 100 },
    { id: '2', date: '2026-10-10', kwh: 200 },
  ];

  assert.equal(
    validateReadingAgainstExisting({ date: '2026-10-01', kwh: 105 }, existing).length,
    1
  );
  assert.equal(
    validateReadingAgainstExisting({ id: '1', date: '2026-10-01', kwh: 110 }, existing).length,
    0
  );
  assert.equal(
    validateReadingAgainstExisting({ date: '2026-10-05', kwh: 90 }, existing).length,
    1
  );
  assert.equal(
    validateReadingAgainstExisting({ date: '2026-10-05', kwh: 210 }, existing).length,
    1
  );
  assert.equal(
    validateReadingAgainstExisting({ date: '2026-10-05', kwh: 150 }, existing).length,
    0
  );
});

test('computeHistory reports insufficient history before 8 intervals', () => {
  const readings = [
    makeReading('1', '2026-10-01', 100),
    makeReading('2', '2026-10-02', 110),
    makeReading('3', '2026-10-03', 130),
  ];
  const res = computeHistory(readings);
  assert.equal(res.intervals.length, 2);
  assert.equal(res.alerts.length, 0);
  assert.equal(res.alertHistoryStatus.hasEnoughHistory, false);
});

test('computeHistory flags interval >=30% above 7-interval baseline AND >=1 kWh/day higher', () => {
  // 7 baseline intervals at 10 kWh/day, then 1 interval at 14 kWh/day (+40%, +4 kWh/day)
  const readings = [
    makeReading('0', '2026-10-01', 100),
    makeReading('1', '2026-10-02', 110),
    makeReading('2', '2026-10-03', 120),
    makeReading('3', '2026-10-04', 130),
    makeReading('4', '2026-10-05', 140),
    makeReading('5', '2026-10-06', 150),
    makeReading('6', '2026-10-07', 160),
    makeReading('7', '2026-10-08', 170), // 7 intervals of 10 kWh/day
    makeReading('8', '2026-10-09', 184), // 14 kWh/day -> +40%, +4 kWh/day -> ALERT
  ];
  const res = computeHistory(readings);
  assert.equal(res.alertHistoryStatus.hasEnoughHistory, true);
  assert.equal(res.alerts.length, 1);
  assert.equal(res.alerts[0]?.measuredDailyKwh, 14);
  assert.equal(res.alerts[0]?.baselineDailyKwh, 10);
  assert.equal(res.alerts[0]?.percentageDiff, 40);
});

test('computeHistory does NOT flag >=30% spike if delta is < 1 kWh/day', () => {
  // 7 baseline intervals at 1 kWh/day, then 1 interval at 1.5 kWh/day (+50%, but only +0.5 kWh/day)
  const readings = [
    makeReading('0', '2026-10-01', 10),
    makeReading('1', '2026-10-02', 11),
    makeReading('2', '2026-10-03', 12),
    makeReading('3', '2026-10-04', 13),
    makeReading('4', '2026-10-05', 14),
    makeReading('5', '2026-10-06', 15),
    makeReading('6', '2026-10-07', 16),
    makeReading('7', '2026-10-08', 17),
    makeReading('8', '2026-10-09', 18.5),
  ];
  const res = computeHistory(readings);
  assert.equal(res.alerts.length, 0);
});

test('parseAndValidateCsv catches invalid rows and never marks partial file valid', () => {
  const csv = [
    'date,kwh,note',
    '2026-10-01,100,Initial',
    '2026-10-02,95,Lower than previous',
    '2026-10-02,110,Duplicate date',
  ].join('\n');

  const preview = parseAndValidateCsv(csv, [], '2026-12-31');
  assert.equal(preview.fileValid, false);
  assert.equal(preview.totalRows, 3);
  assert.equal(preview.invalidRowsCount > 0, true);
});

test('estimateBill labels estimate clearly and computes exact formula', () => {
  const bill = estimateBill(250, {
    currency: 'USD',
    pricePerKwh: 0.15,
    fixedCharge: 12,
    isConfigured: true,
    updatedAt: null,
  });
  assert.equal(bill.energyCharge, 37.5);
  assert.equal(bill.estimatedTotal, 49.5);
  assert.match(bill.formulaText, /Estimate/);
});

test('generateDeterministicInsights returns empty when no intervals exist', () => {
  const insights = generateDeterministicInsights([], [], {
    hasEnoughHistory: false,
    intervalsAvailable: 0,
    intervalsRequiredForAlert: 8,
    message: 'Not enough history',
  });
  assert.equal(insights.length, 0);
});
