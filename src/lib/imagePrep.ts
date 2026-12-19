import type { ValidatedImagePayload } from './chatInput';

const MAX_DIMENSION = 1600;
const MAX_INLINE_RAW_BYTES = 1_200_000;

function readBlobAsBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      if (commaIdx === -1) {
        reject(new Error('Could not read image data.'));
        return;
      }
      resolve(result.slice(commaIdx + 1));
    };
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.readAsDataURL(blob);
  });
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not load image.'));
    };
    img.src = url;
  });
}

/**
 * Prepares an uploaded chat/SMS screenshot in memory as PNG/JPEG/WebP base64
 * without storing anything on disk or in browser storage.
 */
export async function prepareScreenshotForApi(file: File): Promise<ValidatedImagePayload> {
  const mime = file.type.toLowerCase();
  const isAllowedDirectly =
    mime === 'image/png' || mime === 'image/jpeg' || mime === 'image/webp';

  if (isAllowedDirectly && file.size > 0 && file.size <= MAX_INLINE_RAW_BYTES) {
    const base64Data = await readBlobAsBase64(file);
    return {
      mimeType: mime,
      base64Data,
    };
  }

  const img = await loadImage(file);
  const naturalW = img.naturalWidth || img.width;
  const naturalH = img.naturalHeight || img.height;
  if (!naturalW || !naturalH) {
    throw new Error('Could not read image dimensions.');
  }

  const scale = Math.min(1, MAX_DIMENSION / Math.max(naturalW, naturalH));
  const width = Math.max(1, Math.round(naturalW * scale));
  const height = Math.max(1, Math.round(naturalH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not prepare screenshot image.');
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) {
          resolve(result);
        } else {
          reject(new Error('Could not encode screenshot image.'));
        }
      },
      'image/jpeg',
      0.88
    );
  });

  const base64Data = await readBlobAsBase64(blob);
  return {
    mimeType: 'image/jpeg',
    base64Data,
  };
}
