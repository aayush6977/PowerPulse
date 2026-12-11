import mongoose, { type Document, type Model } from 'mongoose';

export interface IMeterReading extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  date: string; // YYYY-MM-DD
  kwh: number;
  note: string;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const meterReadingSchema = new mongoose.Schema<IMeterReading>(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    kwh: {
      type: Number,
      required: true,
      min: 0,
    },
    note: {
      type: String,
      default: '',
      trim: true,
      maxlength: 280,
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

meterReadingSchema.index({ userId: 1, date: 1 }, { unique: true });

export const MeterReading: Model<IMeterReading> =
  (mongoose.models.MeterReading as Model<IMeterReading> | undefined) ??
  mongoose.model<IMeterReading>('MeterReading', meterReadingSchema);
