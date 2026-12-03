import path from 'node:path';
import dotenv from 'dotenv';

const backendRoot = path.resolve(import.meta.dirname, '../..');
dotenv.config({
  path: path.join(backendRoot, '.env'),
  override: process.env.NODE_ENV !== 'production'
});

const requireEnv = (key) => {
  const value = process.env[key]?.trim();
  if (!value) {
    console.error(`Missing required environment variable ${key}. Check backend/.env.`);
    process.exit(1);
  }
  return value;
};

const rawUploadDir = process.env.UPLOAD_DIR?.trim() || 'uploads';
const uploadDir = path.isAbsolute(rawUploadDir)
  ? rawUploadDir
  : path.resolve(backendRoot, rawUploadDir);

const adminEmails = (process.env.ADMIN_EMAILS || '')
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

const threshold = Number(process.env.LOW_CONFIDENCE_THRESHOLD);

export const config = {
  backendRoot,
  port: Number(process.env.PORT) || 4000,
  mongoUri: requireEnv('MONGO_URI'),
  jwtSecret: requireEnv('JWT_SECRET'),
  isProd: process.env.NODE_ENV === 'production',
  uploadDir,
  inferenceUrl: process.env.INFERENCE_URL?.trim() || '',
  lowConfidenceThreshold: Number.isFinite(threshold) && threshold > 0 && threshold < 100 ? threshold : 65,
  adminEmails
};

if (config.jwtSecret.length < 32) {
  console.error('JWT_SECRET must be at least 32 characters.');
  process.exit(1);
}
