import { Router } from 'express';
import { tariffSettingsSchema } from '@powerpulse/shared';
import { requireAuth } from '../middleware/auth.js';
import { TariffSettings } from '../models/TariffSettings.js';
import { getUserTariffDTO } from '../services/consumptionService.js';
import { asyncHandler } from '../utils/errors.js';

export const tariffRouter = Router();
tariffRouter.use(requireAuth);

tariffRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const tariff = await getUserTariffDTO(req.user!.objectId);
    res.status(200).json({ tariff });
  })
);

tariffRouter.put(
  '/',
  asyncHandler(async (req, res) => {
    const parsed = tariffSettingsSchema.parse(req.body);

    const updated = await TariffSettings.findOneAndUpdate(
      { userId: req.user!.objectId },
      {
        $set: {
          currency: parsed.currency,
          pricePerKwh: parsed.pricePerKwh,
          fixedCharge: parsed.fixedCharge,
          isConfigured: true,
        },
      },
      { new: true, upsert: true, runValidators: true }
    );

    res.status(200).json({
      tariff: {
        currency: updated.currency,
        pricePerKwh: updated.pricePerKwh,
        fixedCharge: updated.fixedCharge,
        isConfigured: updated.isConfigured,
        updatedAt: updated.updatedAt.toISOString(),
      },
    });
  })
);
