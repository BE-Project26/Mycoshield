import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { User } from '../models/User.js';

export const COOKIE = 'mycoshield_token';
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export function issueToken(res, userId) {
  const token = jwt.sign({ sub: String(userId) }, config.jwtSecret, {
    algorithm: 'HS256',
    expiresIn: '7d'
  });
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.isProd,
    maxAge: WEEK_MS
  });
}

export async function requireAuth(req, res, next) {
  const token = req.cookies?.[COOKIE];
  if (!token) return res.status(401).json({ error: 'Please sign in to continue.' });

  try {
    const { sub } = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
    const user = await User.findById(sub);
    if (!user) {
      res.clearCookie(COOKIE);
      return res.status(401).json({ error: 'Session expired. Please sign in again.' });
    }
    if (!user.isActive) {
      res.clearCookie(COOKIE);
      return res.status(403).json({ error: 'Your account has been deactivated. Contact an administrator.' });
    }
    req.user = user;
    next();
  } catch {
    res.clearCookie(COOKIE);
    return res.status(401).json({ error: 'Please sign in to continue.' });
  }
}

export function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Administrator privileges are required for this action.' });
  }
  next();
}
