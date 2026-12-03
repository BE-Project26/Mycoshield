import mongoose from 'mongoose';

const { Schema } = mongoose;

const screeningHistorySchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    screening: { type: Schema.Types.ObjectId, ref: 'Screening' },
    screeningCode: { type: String, required: true, index: true },
    action: { type: String, enum: ['screened', 'deleted'], required: true },
    predictedClass: { type: String, required: true },
    confidence: { type: Number, required: true },
    healthStatus: { type: String, required: true },
    batch: { type: String, default: 'General' },
    notes: { type: String }
  },
  { timestamps: true }
);

screeningHistorySchema.index({ user: 1, createdAt: -1 });

export const ScreeningHistory = mongoose.model('ScreeningHistory', screeningHistorySchema);
