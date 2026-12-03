import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import multer from 'multer';
import { config } from '../config/env.js';
import { HttpError } from './error.js';

const MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp'
};

export const uploadImage = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, config.uploadDir),
    filename: (_req, file, cb) => cb(null, `${crypto.randomUUID()}${MIME_TO_EXT[file.mimetype] || '.bin'}`)
  }),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (MIME_TO_EXT[file.mimetype]) return cb(null, true);
    return cb(new HttpError(400, 'Unsupported file format. Please upload a JPG, PNG, or WebP image.'));
  }
});

/**
 * Inspect magic bytes so spoofed extensions or MIME headers are rejected.
 */
export async function hasValidImageSignature(file) {
  const fh = await fs.open(file.path, 'r');
  try {
    const { buffer } = await fh.read(Buffer.alloc(12), 0, 12, 0);
    if (file.mimetype === 'image/jpeg') {
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    }
    if (file.mimetype === 'image/png') {
      return buffer.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
    }
    return buffer.subarray(0, 4).toString() === 'RIFF' && buffer.subarray(8, 12).toString() === 'WEBP';
  } finally {
    await fh.close();
  }
}

export async function discardFile(file) {
  if (file?.path) {
    await fs.rm(file.path, { force: true }).catch(() => {});
  }
}
