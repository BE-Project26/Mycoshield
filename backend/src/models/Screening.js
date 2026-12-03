import mongoose from 'mongoose';
import { AI_DISCLAIMER, CATEGORY_NAMES } from '../constants/categories.js';

const { Schema } = mongoose;

const screeningSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    code: { type: String, required: true, unique: true },
    batch: { type: String, trim: true, maxlength: 40, default: 'General' },
    imageFile: { type: String, required: true },
    originalFilename: { type: String, trim: true, maxlength: 255 },
    mimeType: { type: String },
    fileSize: { type: Number },
    predictedClass: { type: String, required: true, enum: CATEGORY_NAMES },
    confidence: { type: Number, required: true, min: 0, max: 100 },
    healthStatus: { type: String, required: true, enum: ['healthy', 'attention', 'contaminated', 'uncertain'] },
    isLowConfidence: { type: Boolean, default: false },
    explanation: { type: String, required: true },
    recommendations: [{ type: String }],
    scores: [{ _id: false, label: String, value: Number }],
    modelVersion: { type: String, default: 'unknown' },
    screenedAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

screeningSchema.index({ user: 1, createdAt: -1 });
screeningSchema.index({ healthStatus: 1, createdAt: -1 });

screeningSchema.methods.toDTO = function toDTO() {
  return {
    id: this.code,
    code: this.code,
    batch: this.batch,
    imageUrl: `/api/screenings/${this.code}/image`,
    originalFilename: this.originalFilename,
    predictedClass: this.predictedClass,
    confidence: this.confidence,
    healthStatus: this.healthStatus,
    isLowConfidence: this.isLowConfidence,
    explanation: this.explanation,
    recommendations: this.recommendations,
    scores: this.scores,
    modelVersion: this.modelVersion,
    disclaimer: AI_DISCLAIMER,
    screenedAt: (this.screenedAt || this.createdAt).toISOString(),
    createdAt: this.createdAt.toISOString()
  };
};

export const Screening = mongoose.model('Screening', screeningSchema);
