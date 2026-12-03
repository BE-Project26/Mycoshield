import { Router } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { config } from '../config/env.js';
import { buildScreeningAssessment, CATEGORY_NAMES } from '../constants/categories.js';
import { requireAuth } from '../middleware/auth.js';
import { HttpError } from '../middleware/error.js';
import { discardFile, hasValidImageSignature, uploadImage } from '../middleware/upload.js';
import { Screening } from '../models/Screening.js';
import { ScreeningHistory } from '../models/ScreeningHistory.js';
import { runModelInference } from '../services/inferenceClient.js';

const router = Router();
router.use(requireAuth);

const createLimiter = rateLimit({
  windowMs: 60_000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many screening requests. Please wait a minute and try again.' }
});

const listQuerySchema = z.object({
  q: z.string().trim().max(60).optional(),
  status: z.enum(['healthy', 'attention', 'contaminated', 'uncertain']).optional(),
  category: z.enum(CATEGORY_NAMES).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  page: z.coerce.number().int().min(1).default(1)
});

const batchSchema = z.string().trim().max(40).optional();
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function canAccessScreening(user, doc) {
  return String(doc.user) === String(user._id) || user.role === 'admin';
}

router.get('/', async (req, res) => {
  const parsed = listQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid search or filter parameters.' });
  }

  const { q, status, category, limit, page } = parsed.data;
  const filter = { user: req.user._id };
  if (status) filter.healthStatus = status;
  if (category) filter.predictedClass = category;
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ code: rx }, { predictedClass: rx }, { batch: rx }];
  }

  const [items, total] = await Promise.all([
    Screening.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Screening.countDocuments(filter)
  ]);

  return res.json({
    items: items.map((s) => s.toDTO()),
    total,
    page,
    limit
  });
});

router.post('/', createLimiter, uploadImage.single('image'), async (req, res) => {
  const file = req.file;
  if (!file) {
    throw new HttpError(400, 'Please attach an oyster mushroom image to screen.');
  }

  try {
    const batchParsed = batchSchema.safeParse(req.body?.batch);
    if (!batchParsed.success) {
      throw new HttpError(400, 'Batch label must be 40 characters or fewer.');
    }

    const validImage = await hasValidImageSignature(file);
    if (!validImage) {
      throw new HttpError(400, 'The uploaded file does not appear to be a valid JPG, PNG, or WebP image.');
    }

    const inference = await runModelInference(file);
    const assessment = buildScreeningAssessment({
      predictedClass: inference.predictedClass,
      confidence: inference.confidence,
      lowConfidenceThreshold: config.lowConfidenceThreshold
    });

    const code = `MS-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const batch = batchParsed.data || 'General';

    const doc = await Screening.create({
      user: req.user._id,
      code,
      batch,
      imageFile: file.filename,
      originalFilename: file.originalname,
      mimeType: file.mimetype,
      fileSize: file.size,
      ...assessment,
      scores: inference.scores,
      modelVersion: inference.modelVersion || 'configured-model',
      screenedAt: new Date()
    });

    await ScreeningHistory.create({
      user: req.user._id,
      screening: doc._id,
      screeningCode: doc.code,
      action: 'screened',
      predictedClass: doc.predictedClass,
      confidence: doc.confidence,
      healthStatus: doc.healthStatus,
      batch: doc.batch
    });

    return res.status(201).json(doc.toDTO());
  } catch (err) {
    await discardFile(file);
    throw err;
  }
});

router.get('/:code', async (req, res) => {
  const doc = await Screening.findOne({ code: req.params.code });
  if (!doc) {
    throw new HttpError(404, 'Screening record not found.');
  }
  if (!canAccessScreening(req.user, doc)) {
    throw new HttpError(403, 'You do not have permission to view this screening.');
  }
  return res.json(doc.toDTO());
});

router.get('/:code/image', async (req, res) => {
  const doc = await Screening.findOne({ code: req.params.code });
  if (!doc) {
    throw new HttpError(404, 'Screening record not found.');
  }
  if (!canAccessScreening(req.user, doc)) {
    throw new HttpError(403, 'You do not have permission to view this image.');
  }

  res.set('Cache-Control', 'private, max-age=3600');
  return res.sendFile(doc.imageFile, { root: config.uploadDir }, (err) => {
    if (err && !res.headersSent) {
      res.status(404).json({ error: 'Stored image file could not be found.' });
    }
  });
});

router.delete('/:code', async (req, res) => {
  const doc = await Screening.findOne({ code: req.params.code });
  if (!doc) {
    throw new HttpError(404, 'Screening record not found.');
  }
  if (!canAccessScreening(req.user, doc)) {
    throw new HttpError(403, 'You do not have permission to delete this screening.');
  }

  await Screening.deleteOne({ _id: doc._id });
  await fs.rm(`${config.uploadDir}/${doc.imageFile}`, { force: true }).catch(() => {});

  await ScreeningHistory.create({
    user: req.user._id,
    screeningCode: doc.code,
    action: 'deleted',
    predictedClass: doc.predictedClass,
    confidence: doc.confidence,
    healthStatus: doc.healthStatus,
    batch: doc.batch
  });

  return res.status(204).end();
});

export default router;
