import mongoose, { type Document, type Model } from 'mongoose';

export interface IUsageAlert extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  readingId: mongoose.Types.ObjectId;
  startDate: string;
  endDate: string;
  days: number;
  intervalConsumptionKwh: number;
  measuredDailyKwh: number;
  baselineDailyKwh: number;
  deltaDailyKwh: number;
  percentageDiff: number;
  explanation: string;
  createdAt: Date;
  updatedAt: Date;
}

const usageAlertSchema = new mongoose.Schema<IUsageAlert>(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    readingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MeterReading',
      required: true,
    },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    days: { type: Number, required: true },
    intervalConsumptionKwh: { type: Number, required: true },
    measuredDailyKwh: { type: Number, required: true },
    baselineDailyKwh: { type: Number, required: true },
    deltaDailyKwh: { type: Number, required: true },
    percentageDiff: { type: Number, required: true },
    explanation: { type: String, required: true },
  },
  {
    timestamps: true,
  }
);

usageAlertSchema.index({ userId: 1, endDate: -1 });

export const UsageAlert: Model<IUsageAlert> =
  (mongoose.models.UsageAlert as Model<IUsageAlert> | undefined) ??
  mongoose.model<IUsageAlert>('UsageAlert', usageAlertSchema);
