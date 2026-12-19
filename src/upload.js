import { randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { UPLOAD_DIR } from './db.js';
import { HttpError } from './http.js';

const ALLOWED = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const MAX_BYTES = 4 * 1024 * 1024;
// Serverless hosts (Vercel) have no persistent disk, so keep the already-compressed
// image inline in the database instead of writing a file that would vanish.
const INLINE_IMAGES = Boolean(process.env.VERCEL);

/** Saves a base64 data URL sent by the browser. Returns the public URL path. */
export function saveImage(dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!m) throw new HttpError(400, 'Please upload a JPG, PNG or WebP image.');
  const ext = ALLOWED[m[1]];
  const buffer = Buffer.from(m[2], 'base64');
  if (!buffer.length) throw new HttpError(400, 'That image appears to be empty.');
  if (buffer.length > MAX_BYTES) throw new HttpError(413, 'That image is too large. Please use one under 4 MB.');
  if (INLINE_IMAGES) return dataUrl;
  const name = `${Date.now().toString(36)}-${randomBytes(6).toString('hex')}.${ext}`;
  writeFileSync(path.join(UPLOAD_DIR, name), buffer);
  return `/uploads/${name}`;
}
