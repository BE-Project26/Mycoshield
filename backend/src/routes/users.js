import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { User } from '../models/User.js';

const router = Router();
router.use(requireAuth);

const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(80),
  farm: z.string().trim().max(120).optional()
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password.').max(128),
  newPassword: z.string().min(8, 'New password must be at least 8 characters.').max(128)
});

router.patch('/me', async (req, res) => {
  const parsed = updateProfileSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }

  req.user.name = parsed.data.name;
  req.user.farm = parsed.data.farm || undefined;
  await req.user.save();

  return res.json({ user: req.user.toPublicJSON() });
});

router.post('/change-password', async (req, res) => {
  const parsed = changePasswordSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }

  const userWithHash = await User.findById(req.user._id).select('+passwordHash');
  if (!userWithHash) {
    return res.status(404).json({ error: 'User not found.' });
  }

  const matches = await bcrypt.compare(parsed.data.currentPassword, userWithHash.passwordHash);
  if (!matches) {
    return res.status(400).json({ error: 'Current password is incorrect.' });
  }

  userWithHash.passwordHash = await bcrypt.hash(parsed.data.newPassword, 12);
  await userWithHash.save();

  return res.json({ message: 'Password updated successfully.' });
});

export default router;
