/**
 * Browser replacement for src/upload.js.
 * Photos are kept inline as data URLs inside the local database, exactly like
 * the Vercel demo mode of the server build.
 */
import { HttpError } from './http.js';

const ALLOWED = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const MAX_BYTES = 4 * 1024 * 1024;

export function saveImage(dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!m || !ALLOWED[m[1]]) throw new HttpError(400, 'Please upload a JPG, PNG or WebP image.');
  const b64 = m[2];
  const padding = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0;
  const bytes = Math.floor((b64.length * 3) / 4) - padding;
  if (!bytes) throw new HttpError(400, 'That image appears to be empty.');
  if (bytes > MAX_BYTES) throw new HttpError(413, 'That image is too large. Please use one under 4 MB.');
  return dataUrl;
}
