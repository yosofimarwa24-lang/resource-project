/* Resizes and compresses a photo chosen on the device before it is uploaded for AI analysis. */

const MAX_DIM = 1100;
const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

function loadBitmap(file) {
  if ('createImageBitmap' in window) {
    return createImageBitmap(file).catch(() => loadViaImage(file));
  }
  return loadViaImage(file);
}

function loadViaImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('That image could not be opened. Please try another one.')); };
    img.src = url;
  });
}

export async function prepareImage(file) {
  if (!file) throw new Error('Please choose a photo first.');
  if (!/^image\/(jpeg|png|webp|gif|bmp)$/i.test(file.type) && !/\.(jpe?g|png|webp|gif|bmp)$/i.test(file.name || '')) {
    throw new Error('Please choose a JPG, PNG or WebP photo.');
  }
  if (file.size > MAX_UPLOAD_BYTES) throw new Error('That photo is very large. Please choose one under 15 MB.');

  const bitmap = await loadBitmap(file);
  const sw = bitmap.width || bitmap.naturalWidth;
  const sh = bitmap.height || bitmap.naturalHeight;
  if (!sw || !sh) throw new Error('That image could not be read. Please try another photo.');

  const scale = Math.min(1, MAX_DIM / Math.max(sw, sh));
  const w = Math.max(1, Math.round(sw * scale));
  const h = Math.max(1, Math.round(sh * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f3efe6';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bitmap, 0, 0, w, h);
  if (bitmap.close) bitmap.close();

  return { dataUrl: canvas.toDataURL('image/jpeg', 0.85), width: sw, height: sh, name: file.name || 'photo.jpg' };
}
