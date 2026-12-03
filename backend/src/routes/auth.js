import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { config } from '../config/env.js';
import { COOKIE, issueToken, requireAuth } from '../middleware/auth.js';
import { User } from '../models/User.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please try again in a few minutes.' }
});

const emailSchema = z.string().trim().toLowerCase().email('Enter a valid email address.').max(254);

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name (at least 2 characters).').max(80),
  farm: z.string().trim().max(120).optional(),
  email: emailSchema,
  password: z.string().min(8, 'Password must be at least 8 characters.').max(128)
});

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Enter your password.').max(128)
});

// Compared against when email does not exist to avoid timing user enumeration.
const DUMMY_HASH = bcrypt.hashSync('mycoshield-dummy-timing-password', 12);

router.post('/register', authLimiter, async (req, res) => {
  const parsed = registerSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }

  const { name, farm, email, password } = parsed.data;
  const role = config.adminEmails.includes(email) ? 'admin' : 'user';

  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      name,
      farm: farm || undefined,
      email,
      role,
      passwordHash
    });
    issueToken(res, user._id);
    return res.status(201).json({ user: user.toPublicJSON() });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ error: 'An account with that email already exists.' });
    }
    throw err;
  }
});

router.post('/login', authLimiter, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }

  const user = await User.findOne({ email: parsed.data.email }).select('+passwordHash');
  const passwordValid = await bcrypt.compare(parsed.data.password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !passwordValid) {
    return res.status(401).json({ error: 'Incorrect email or password.' });
  }
  if (!user.isActive) {
    return res.status(403).json({ error: 'Your account has been deactivated. Contact an administrator.' });
  }

  issueToken(res, user._id);
  return res.json({ user: user.toPublicJSON() });
});

router.post('/logout', (_req, res) => {
  res.clearCookie(COOKIE);
  return res.status(204).end();
});

router.get('/me', requireAuth, (req, res) => {
  return res.json({ user: req.user.toPublicJSON() });
});

export default router;
