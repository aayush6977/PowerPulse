import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import {
  computeHistory,
  createMeterReadingSchema,
  dateRangeQuerySchema,
  getMaxAllowedServerDateString,
  parseAndValidateCsv,
  validateReadingAgainstExisting,
} from '@powerpulse/shared';
import { requireAuth } from '../middleware/auth.js';
import { MeterReading } from '../models/MeterReading.js';
import {
  buildDemoReadingsSeed,
  loadUserReadingInputs,
  recalculateAndSyncUserAlerts,
} from '../services/consumptionService.js';
import { AppError, asyncHandler } from '../utils/errors.js';

export const readingRouter = Router();
readingRouter.use(requireAuth);

const csvImportPayloadSchema = z.object({
  csvText: z
    .string({ required_error: 'CSV content is required.' })
    .min(1, 'CSV content cannot be empty.')
    .max(2 * 1024 * 1024, 'CSV file exceeds the 2 MB upload limit.'),
});

function assertValidObjectId(
  id: string | string[] | undefined
): mongoose.Types.ObjectId {
  if (typeof id !== 'string' || !mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid meter reading identifier.');
  }
  return new mongoose.Types.ObjectId(id);
}

readingRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const range = dateRangeQuerySchema.parse(req.query);
    const inputs = await loadUserReadingInputs(req.user!.objectId);
    const computed = computeHistory(inputs);

    const filtered = computed.readings.filter((r) => {
      if (range.startDate && r.date < range.startDate) return false;
      if (range.endDate && r.date > range.endDate) return false;
      return true;
    });

    res.status(200).json({
      readings: [...filtered].reverse(),
      totalCount: computed.readings.length,
      hasDemoData: computed.readings.some((r) => r.isDemo),
      alertHistoryStatus: computed.alertHistoryStatus,
    });
  })
);

readingRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    const schema = createMeterReadingSchema(getMaxAllowedServerDateString());
    const parsed = schema.parse(req.body);

    const existing = await loadUserReadingInputs(req.user!.objectId);
    const validationErrors = validateReadingAgainstExisting(
      { date: parsed.date, kwh: parsed.kwh },
      existing.map((r) => ({ id: r.id, date: r.date, kwh: r.kwh }))
    );

    if (validationErrors.length > 0) {
      throw new AppError(400, 'READING_VALIDATION_ERROR', validationErrors[0]!, {
        reading: validationErrors,
      });
    }

    const created = await MeterReading.create({
      userId: req.user!.objectId,
      date: parsed.date,
      kwh: parsed.kwh,
      note: parsed.note,
      isDemo: false,
    });

    const computed = await recalculateAndSyncUserAlerts(req.user!.objectId);
    const readingDto = computed.readings.find((r) => r.id === created._id.toString());

    res.status(201).json({
      reading: readingDto,
      alertHistoryStatus: computed.alertHistoryStatus,
    });
  })
);

readingRouter.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const readingObjectId = assertValidObjectId(req.params.id);
    const existingDoc = await MeterReading.findOne({
      _id: readingObjectId,
      userId: req.user!.objectId,
    });

    if (!existingDoc) {
      throw new AppError(404, 'READING_NOT_FOUND', 'Meter reading not found.');
    }

    const schema = createMeterReadingSchema(getMaxAllowedServerDateString());
    const parsed = schema.parse(req.body);

    const existing = await loadUserReadingInputs(req.user!.objectId);
    const validationErrors = validateReadingAgainstExisting(
      { id: readingObjectId.toString(), date: parsed.date, kwh: parsed.kwh },
      existing.map((r) => ({ id: r.id, date: r.date, kwh: r.kwh }))
    );

    if (validationErrors.length > 0) {
      throw new AppError(400, 'READING_VALIDATION_ERROR', validationErrors[0]!, {
        reading: validationErrors,
      });
    }

    existingDoc.date = parsed.date;
    existingDoc.kwh = parsed.kwh;
    existingDoc.note = parsed.note;
    await existingDoc.save();

    const computed = await recalculateAndSyncUserAlerts(req.user!.objectId);
    const readingDto = computed.readings.find(
      (r) => r.id === readingObjectId.toString()
    );

    res.status(200).json({
      reading: readingDto,
      alertHistoryStatus: computed.alertHistoryStatus,
    });
  })
);

readingRouter.delete(
  '/demo',
  asyncHandler(async (req, res) => {
    const result = await MeterReading.deleteMany({
      userId: req.user!.objectId,
      isDemo: true,
    });

    const computed = await recalculateAndSyncUserAlerts(req.user!.objectId);

    res.status(200).json({
      deletedCount: result.deletedCount ?? 0,
      alertHistoryStatus: computed.alertHistoryStatus,
    });
  })
);

readingRouter.post(
  '/demo',
  asyncHandler(async (req, res) => {
    const count = await MeterReading.countDocuments({ userId: req.user!.objectId });
    if (count > 0) {
      throw new AppError(
        409,
        'DEMO_REQUIRES_EMPTY_ACCOUNT',
        'Demo data can only be loaded when you have no existing readings.'
      );
    }

    const seed = buildDemoReadingsSeed();
    await MeterReading.insertMany(
      seed.map((item) => ({
        userId: req.user!.objectId,
        date: item.date,
        kwh: item.kwh,
        note: item.note,
        isDemo: true,
      }))
    );

    const computed = await recalculateAndSyncUserAlerts(req.user!.objectId);

    res.status(201).json({
      importedCount: seed.length,
      alertHistoryStatus: computed.alertHistoryStatus,
    });
  })
);

readingRouter.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const readingObjectId = assertValidObjectId(req.params.id);

    const deleted = await MeterReading.findOneAndDelete({
      _id: readingObjectId,
      userId: req.user!.objectId,
    });

    if (!deleted) {
      throw new AppError(404, 'READING_NOT_FOUND', 'Meter reading not found.');
    }

    const computed = await recalculateAndSyncUserAlerts(req.user!.objectId);

    res.status(200).json({
      deletedId: readingObjectId.toString(),
      alertHistoryStatus: computed.alertHistoryStatus,
    });
  })
);

readingRouter.post(
  '/import/preview',
  asyncHandler(async (req, res) => {
    const parsed = csvImportPayloadSchema.parse(req.body);
    const existing = await loadUserReadingInputs(req.user!.objectId);

    const preview = parseAndValidateCsv(
      parsed.csvText,
      existing.map((r) => ({ id: r.id, date: r.date, kwh: r.kwh })),
      getMaxAllowedServerDateString()
    );

    res.status(200).json(preview);
  })
);

readingRouter.post(
  '/import',
  asyncHandler(async (req, res) => {
    const parsed = csvImportPayloadSchema.parse(req.body);
    const existing = await loadUserReadingInputs(req.user!.objectId);

    const preview = parseAndValidateCsv(
      parsed.csvText,
      existing.map((r) => ({ id: r.id, date: r.date, kwh: r.kwh })),
      getMaxAllowedServerDateString()
    );

    if (!preview.fileValid || preview.invalidRowsCount > 0 || preview.totalRows === 0) {
      throw new AppError(
        400,
        'CSV_VALIDATION_FAILED',
        preview.headerError ??
          `Cannot import CSV because ${preview.invalidRowsCount} row(s) contain validation errors. Fix the file and try again.`,
        {
          invalidRowsCount: String(preview.invalidRowsCount),
        }
      );
    }

    const docsToInsert = preview.rows.map((row) => ({
      userId: req.user!.objectId,
      date: row.date,
      kwh: row.kwh as number,
      note: row.note,
      isDemo: false,
    }));

    await MeterReading.insertMany(docsToInsert);
    const computed = await recalculateAndSyncUserAlerts(req.user!.objectId);

    res.status(201).json({
      importedCount: docsToInsert.length,
      alertHistoryStatus: computed.alertHistoryStatus,
    });
  })
);
