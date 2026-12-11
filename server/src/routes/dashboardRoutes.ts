import { Router } from 'express';
import { computeHistory, dateRangeQuerySchema } from '@powerpulse/shared';
import { requireAuth } from '../middleware/auth.js';
import {
  buildDashboardSummary,
  buildPeriodCsvReport,
  getStoredUserAlerts,
  loadUserReadingInputs,
} from '../services/consumptionService.js';
import { asyncHandler } from '../utils/errors.js';

export const dashboardRouter = Router();
dashboardRouter.use(requireAuth);

dashboardRouter.get(
  '/dashboard',
  asyncHandler(async (req, res) => {
    const range = dateRangeQuerySchema.parse(req.query);
    const summary = await buildDashboardSummary(
      req.user!.objectId,
      range.startDate,
      range.endDate
    );
    res.status(200).json(summary);
  })
);

dashboardRouter.get(
  '/alerts',
  asyncHandler(async (req, res) => {
    const range = dateRangeQuerySchema.parse(req.query);
    const inputs = await loadUserReadingInputs(req.user!.objectId);
    const computed = computeHistory(inputs);
    const alerts = await getStoredUserAlerts(
      req.user!.objectId,
      range.startDate,
      range.endDate
    );

    res.status(200).json({
      alerts,
      alertHistoryStatus: computed.alertHistoryStatus,
    });
  })
);

dashboardRouter.get(
  '/reports/export',
  asyncHandler(async (req, res) => {
    const range = dateRangeQuerySchema.parse(req.query);
    const csv = await buildPeriodCsvReport(
      req.user!.objectId,
      range.startDate,
      range.endDate
    );

    const startTag = range.startDate ?? 'all';
    const endTag = range.endDate ?? 'latest';
    const filename = `powerpulse-report-${startTag}-to-${endTag}.csv`;

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.status(200).send(csv);
  })
);
