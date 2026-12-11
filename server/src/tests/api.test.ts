import test, { after, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import request from 'supertest';

// Provide required test environment variables before importing app/env modules
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-only-jwt-secret-with-sufficient-length-32';
process.env.COOKIE_SECURE = 'false';

const { connectDatabase, disconnectDatabase } = await import('../config/db.js');
const { createApp } = await import('../app.js');
const { User } = await import('../models/User.js');
const { MeterReading } = await import('../models/MeterReading.js');
const { TariffSettings } = await import('../models/TariffSettings.js');
const { UsageAlert } = await import('../models/UsageAlert.js');

const app = createApp();

let mongodProc: ChildProcess | null = null;
let tempDbDir: string | null = null;

function findFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      if (addr && typeof addr === 'object') {
        const port = addr.port;
        srv.close(() => resolve(port));
      } else {
        srv.close(() => reject(new Error('Unable to allocate free port')));
      }
    });
    srv.on('error', reject);
  });
}

function findMongodBinary(): string | null {
  const candidates = [
    'mongod',
    'C:\\Program Files\\MongoDB\\Server\\8.3\\bin\\mongod.exe',
    'C:\\Program Files\\MongoDB\\Server\\8.0\\bin\\mongod.exe',
    'C:\\Program Files\\MongoDB\\Server\\7.0\\bin\\mongod.exe',
  ];
  for (const candidate of candidates) {
    if (candidate === 'mongod') return candidate;
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

async function waitForPort(port: number, timeoutMs = 15000): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const connected = await new Promise<boolean>((resolve) => {
      const socket = net.createConnection({ host: '127.0.0.1', port });
      socket.once('connect', () => {
        socket.end();
        resolve(true);
      });
      socket.once('error', () => {
        socket.destroy();
        resolve(false);
      });
    });
    if (connected) return;
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Timed out waiting for mongod on port ${port}`);
}

before(async () => {
  let uri = process.env.TEST_MONGODB_URI;
  if (!uri) {
    const port = await findFreePort();
    tempDbDir = fs.mkdtempSync(path.join(os.tmpdir(), 'powerpulse-test-db-'));
    const bin = findMongodBinary();
    if (!bin) {
      throw new Error('Could not find mongod binary and TEST_MONGODB_URI is not set.');
    }
    mongodProc = spawn(
      bin,
      ['--dbpath', tempDbDir, '--port', String(port), '--bind_ip', '127.0.0.1'],
      { stdio: 'ignore' }
    );
    await waitForPort(port);
    uri = `mongodb://127.0.0.1:${port}/powerpulse_test`;
  }
  await connectDatabase(uri);
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    MeterReading.deleteMany({}),
    TariffSettings.deleteMany({}),
    UsageAlert.deleteMany({}),
  ]);
});

after(async () => {
  await disconnectDatabase();
  if (mongodProc) {
    const proc = mongodProc;
    mongodProc = null;
    await new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, 4000);
      proc.once('exit', () => {
        clearTimeout(timer);
        resolve();
      });
      proc.kill();
    });
  }
  if (tempDbDir && fs.existsSync(tempDbDir)) {
    try {
      fs.rmSync(tempDbDir, {
        recursive: true,
        force: true,
        maxRetries: 5,
        retryDelay: 200,
      });
    } catch {
      // Ignore transient Windows file lock during temp cleanup
    }
  }
});

test('auth, ownership isolation, reading validation, alerts, tariff, and CSV export flow', async () => {
  // Unauthenticated access is blocked
  const unauthRes = await request(app).get('/api/readings');
  assert.equal(unauthRes.status, 401);

  // Register User A
  const agentA = request.agent(app);
  const regA = await agentA.post('/api/auth/register').send({
    name: 'Alice',
    email: 'alice@example.com',
    password: 'StrongPassword123',
  });
  assert.equal(regA.status, 201);
  assert.equal(regA.body.user.email, 'alice@example.com');
  assert.equal(regA.body.user.passwordHash, undefined);

  // Register User B
  const agentB = request.agent(app);
  const regB = await agentB.post('/api/auth/register').send({
    name: 'Bob',
    email: 'bob@example.com',
    password: 'StrongPassword123',
  });
  assert.equal(regB.status, 201);

  // User A creates readings via CSV import (9 readings -> 8 intervals, 8th interval spikes)
  const validCsv = [
    'date,kwh,note',
    '2026-10-01,100,Start',
    '2026-10-02,110,Day 1',
    '2026-10-03,120,Day 2',
    '2026-10-04,130,Day 3',
    '2026-10-05,140,Day 4',
    '2026-10-06,150,Day 5',
    '2026-10-07,160,Day 6',
    '2026-10-08,170,Day 7',
    '2026-10-09,185,Spike day',
  ].join('\n');

  const previewRes = await agentA
    .post('/api/readings/import/preview')
    .send({ csvText: validCsv });
  assert.equal(previewRes.status, 200);
  assert.equal(previewRes.body.fileValid, true);
  assert.equal(previewRes.body.validRowsCount, 9);

  const importRes = await agentA
    .post('/api/readings/import')
    .send({ csvText: validCsv });
  assert.equal(importRes.status, 201);
  assert.equal(importRes.body.importedCount, 9);

  // Invalid CSV must be rejected without partial import
  const badCsv = [
    'date,kwh,note',
    '2026-10-10,195,Valid row',
    '2026-10-11,190,Invalid lower kwh',
  ].join('\n');
  const badImportRes = await agentA
    .post('/api/readings/import')
    .send({ csvText: badCsv });
  assert.equal(badImportRes.status, 400);

  // Confirm 2026-10-10 was NOT silently imported
  const listA = await agentA.get('/api/readings');
  assert.equal(listA.status, 200);
  assert.equal(listA.body.totalCount, 9);

  // Duplicate date & negative kWh rejected on single POST
  const dupRes = await agentA
    .post('/api/readings')
    .send({ date: '2026-10-09', kwh: 190, note: 'Duplicate' });
  assert.equal(dupRes.status, 400);

  const negRes = await agentA
    .post('/api/readings')
    .send({ date: '2026-10-10', kwh: -5, note: 'Negative' });
  assert.equal(negRes.status, 400);

  // Ownership check: User B cannot view, edit, or delete User A's readings
  const readingIdA = listA.body.readings[0].id as string;
  const listB = await agentB.get('/api/readings');
  assert.equal(listB.status, 200);
  assert.equal(listB.body.totalCount, 0);

  const patchB = await agentB
    .patch(`/api/readings/${readingIdA}`)
    .send({ date: '2026-10-09', kwh: 175, note: 'Hijack' });
  assert.equal(patchB.status, 404);

  const deleteB = await agentB.delete(`/api/readings/${readingIdA}`);
  assert.equal(deleteB.status, 404);

  // Tariff settings & Dashboard check for User A
  const tariffRes = await agentA.put('/api/tariff').send({
    currency: 'EUR',
    pricePerKwh: 0.25,
    fixedCharge: 10,
  });
  assert.equal(tariffRes.status, 200);
  assert.equal(tariffRes.body.tariff.currency, 'EUR');

  const dashRes = await agentA.get('/api/dashboard');
  assert.equal(dashRes.status, 200);
  assert.equal(dashRes.body.periodMetrics.totalConsumptionKwh, 85);
  assert.equal(dashRes.body.billEstimate.estimatedTotal, 31.25);
  assert.equal(dashRes.body.alerts.length, 1);
  assert.equal(dashRes.body.alerts[0].percentageDiff, 50);

  // Editing the spike reading down recalculates alerts automatically
  const spikeReading = listA.body.readings.find(
    (r: { date: string }) => r.date === '2026-10-09'
  );
  const patchA = await agentA
    .patch(`/api/readings/${spikeReading.id}`)
    .send({ date: '2026-10-09', kwh: 180, note: 'Corrected reading' });
  assert.equal(patchA.status, 200);

  const alertsAfterEdit = await agentA.get('/api/alerts');
  assert.equal(alertsAfterEdit.status, 200);
  // 10 kWh/day -> 10 kWh/day is +0%, so alert disappears
  assert.equal(alertsAfterEdit.body.alerts.length, 0);

  // CSV report export returns attachment CSV
  const exportRes = await agentA.get('/api/reports/export');
  assert.equal(exportRes.status, 200);
  assert.match(exportRes.headers['content-type'] ?? '', /text\/csv/);
  assert.match(exportRes.text, /PowerPulse Period Consumption Report/);
  assert.match(exportRes.text, /EUR 30\.00 \(Estimate\)/);
});
