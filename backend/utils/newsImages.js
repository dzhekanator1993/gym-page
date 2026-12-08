const { randomUUID } = require('node:crypto');

const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
const IMAGE_TYPES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

function createImageError(message, statusCode, code) {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
}

async function uploadNewsImage(imageUrl, { maxBytes = MAX_IMAGE_BYTES } = {}) {
  if (imageUrl === undefined || imageUrl === null || imageUrl === '') return imageUrl;
  if (typeof imageUrl !== 'string') {
    throw createImageError('Непідтримуваний формат зображення', 400, 'INVALID_IMAGE');
  }

  if (!imageUrl.startsWith('data:')) {
    try {
      if (new URL(imageUrl).protocol === 'https:') return imageUrl;
    } catch {
      // The URL is rejected below.
    }
    throw createImageError('Зображення має бути HTTPS-посиланням або JPEG, PNG чи WebP', 400, 'INVALID_IMAGE');
  }

  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(imageUrl);
  if (!match) {
    throw createImageError('Підтримуються лише JPEG, PNG та WebP', 400, 'INVALID_IMAGE');
  }

  const [, contentType, base64] = match;
  if (base64.length > Math.ceil(maxBytes / 3) * 4) {
    throw createImageError(`Зображення завелике (максимум ${Math.round(maxBytes / 1024 / 1024)} МБ)`, 413, 'IMAGE_TOO_LARGE');
  }

  const image = Buffer.from(base64, 'base64');
  if (image.length > maxBytes || image.toString('base64') !== base64) {
    throw createImageError('Некоректне або завелике зображення', 400, 'INVALID_IMAGE');
  }

  try {
    const { put } = await import('@vercel/blob');
    const blob = await put(`news/${randomUUID()}.${IMAGE_TYPES[contentType]}`, image, {
      access: 'public',
      addRandomSuffix: false,
      contentType,
    });
    return blob.url;
  } catch (cause) {
    const error = createImageError('Сховище зображень тимчасово недоступне', 503, 'BLOB_UPLOAD_FAILED');
    error.cause = cause;
    throw error;
  }
}

async function deleteNewsImage(imageUrl) {
  if (typeof imageUrl !== 'string') return;

  let hostname;
  try {
    hostname = new URL(imageUrl).hostname;
  } catch {
    return;
  }
  if (!hostname.endsWith('.blob.vercel-storage.com')) return;

  try {
    const { del } = await import('@vercel/blob');
    await del(imageUrl);
  } catch (cause) {
    const error = new Error('Failed to delete news image from Blob storage');
    error.code = 'BLOB_DELETE_FAILED';
    error.cause = cause;
    throw error;
  }
}

module.exports = { deleteNewsImage, uploadNewsImage };
