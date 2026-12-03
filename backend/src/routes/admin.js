import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { CATEGORY_NAMES } from '../constants/categories.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { HttpError } from '../middleware/error.js';
import { Screening } from '../models/Screening.js';
import { User } from '../models/User.js';

const router = Router();
router.use(requireAuth, requireAdmin);

const updateUserSchema = z
  .object({
    role: z.enum(['user', 'admin']).optional(),
    isActive: z.boolean().optional()
  })
  .refine((d) => d.role !== undefined || d.isActive !== undefined, {
    message: 'Provide role or isActive to update.'
  });

router.get('/stats', async (_req, res) => {
  const [totalUsers, activeUsers, adminCount, statusAgg, categoryAgg] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ isActive: true }),
    User.countDocuments({ role: 'admin' }),
    Screening.aggregate([{ $group: { _id: '$healthStatus', count: { $sum: 1 } } }]),
    Screening.aggregate([{ $group: { _id: '$predictedClass', count: { $sum: 1 } } }])
  ]);

  const statusMap = Object.fromEntries(statusAgg.map((x) => [x._id, x.count]));
  const healthyCount = statusMap.healthy || 0;
  const contaminationCount = statusMap.contaminated || 0;
  const attentionCount = (statusMap.attention || 0) + (statusMap.uncertain || 0);
  const totalScreenings = healthyCount + contaminationCount + attentionCount;

  const categoryMap = Object.fromEntries(categoryAgg.map((x) => [x._id, x.count]));
  const categoryBreakdown = CATEGORY_NAMES.map((name) => ({
    category: name,
    count: categoryMap[name] || 0
  }));

  return res.json({
    totalUsers,
    activeUsers,
    adminCount,
    totalScreenings,
    healthyCount,
    contaminationCount,
    attentionCount,
    categoryBreakdown
  });
});

router.get('/users', async (_req, res) => {
  const [users, counts] = await Promise.all([
    User.find().sort({ createdAt: -1 }),
    Screening.aggregate([{ $group: { _id: '$user', count: { $sum: 1 } } }])
  ]);

  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
  return res.json({
    users: users.map((u) => ({
      ...u.toPublicJSON(),
      screeningCount: countMap.get(String(u._id)) || 0
    }))
  });
});

router.patch('/users/:id', async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    throw new HttpError(400, 'Invalid user ID.');
  }

  const parsed = updateUserSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }

  if (String(req.user._id) === req.params.id) {
    if (parsed.data.role === 'user' || parsed.data.isActive === false) {
      throw new HttpError(400, 'You cannot remove your own admin privileges or deactivate your own account.');
    }
  }

  const target = await User.findById(req.params.id);
  if (!target) {
    throw new HttpError(404, 'User not found.');
  }

  if (parsed.data.role !== undefined) target.role = parsed.data.role;
  if (parsed.data.isActive !== undefined) target.isActive = parsed.data.isActive;
  await target.save();

  return res.json({ user: target.toPublicJSON() });
});

router.get('/screenings', async (req, res) => {
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 30));
  const items = await Screening.find()
    .populate('user', 'name email farm')
    .sort({ createdAt: -1 })
    .limit(limit);

  return res.json({
    items: items.map((s) => ({
      ...s.toDTO(),
      user: s.user
        ? {
            id: String(s.user._id),
            name: s.user.name,
            email: s.user.email,
            farm: s.user.farm || undefined
          }
        : null
    }))
  });
});

export default router;
