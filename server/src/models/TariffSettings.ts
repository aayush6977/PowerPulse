import mongoose, { type Document, type Model } from 'mongoose';

export interface ITariffSettings extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  currency: string;
  pricePerKwh: number;
  fixedCharge: number;
  isConfigured: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const tariffSettingsSchema = new mongoose.Schema<ITariffSettings>(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    currency: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      minlength: 3,
      maxlength: 3,
    },
    pricePerKwh: {
      type: Number,
      required: true,
      min: 0,
    },
    fixedCharge: {
      type: Number,
      default: 0,
      min: 0,
    },
    isConfigured: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

export const TariffSettings: Model<ITariffSettings> =
  (mongoose.models.TariffSettings as Model<ITariffSettings> | undefined) ??
  mongoose.model<ITariffSettings>('TariffSettings', tariffSettingsSchema);
