import jsQR from 'jsqr';
import { parseUpiQr } from './upi';
import type { ParsedQr } from './types';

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
      reject(new Error('Could not load image file.'));
    };
    img.src = url;
  });
}

interface RawQrHit {
  data: string;
  qrAreaRatio: number;
}

function tryDecodeCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  drawnW: number,
  drawnH: number
): RawQrHit | null {
  const imageData = ctx.getImageData(0, 0, width, height);
  const code = jsQR(imageData.data, imageData.width, imageData.height, {
    inversionAttempts: 'attemptBoth',
  });
  const text = code?.data?.trim();
  if (!code || !text) return null;

  const loc = code.location;
  const xs = [
    loc.topLeftCorner.x,
    loc.topRightCorner.x,
    loc.bottomRightCorner.x,
    loc.bottomLeftCorner.x,
  ];
  const ys = [
    loc.topLeftCorner.y,
    loc.topRightCorner.y,
    loc.bottomRightCorner.y,
    loc.bottomLeftCorner.y,
  ];
  const qrW = Math.max(1, Math.max(...xs) - Math.min(...xs));
  const qrH = Math.max(1, Math.max(...ys) - Math.min(...ys));
  const qrAreaRatio = (qrW * qrH) / Math.max(1, drawnW * drawnH);

  return { data: text, qrAreaRatio };
}

interface CropRegion {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

function drawRegionWithPadding(
  img: HTMLImageElement,
  region: CropRegion,
  maxSide: number,
  padding: number,
  thresholdContrast: boolean
): RawQrHit | null {
  if (region.sw <= 0 || region.sh <= 0) return null;

  const scale = Math.min(1, maxSide / Math.max(region.sw, region.sh));
  const drawW = Math.max(1, Math.round(region.sw * scale));
  const drawH = Math.max(1, Math.round(region.sh * scale));

  const canvas = document.createElement('canvas');
  canvas.width = drawW + padding * 2;
  canvas.height = drawH + padding * 2;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(
    img,
    region.sx,
    region.sy,
    region.sw,
    region.sh,
    padding,
    padding,
    drawW,
    drawH
  );

  if (thresholdContrast) {
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    for (let i = 0; i < data.length; i += 4) {
      const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      const val = lum > 140 ? 255 : 0;
      data[i] = val;
      data[i + 1] = val;
      data[i + 2] = val;
    }
    ctx.putImageData(imageData, 0, 0);
  }

  return tryDecodeCanvas(ctx, canvas.width, canvas.height, drawW, drawH);
}

export interface DecodedQrWithContext {
  qr: ParsedQr;
  hasSurroundingScreen: boolean;
}

export async function decodeQrWithContext(
  file: File
): Promise<DecodedQrWithContext | null> {
  if (!file.type.startsWith('image/')) {
    return null;
  }

  const img = await loadImage(file);
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  if (!w || !h) return null;

  const isTallScreenshot = h / w > 1.35 || w / h > 1.45;
  const full: CropRegion = { sx: 0, sy: 0, sw: w, sh: h };

  const fullAttempts: Array<{ maxSide: number; padding: number; threshold: boolean }> = [
    { maxSide: 1400, padding: 24, threshold: false },
    { maxSide: 900, padding: 32, threshold: false },
    { maxSide: 1800, padding: 24, threshold: false },
    { maxSide: 1400, padding: 32, threshold: true },
  ];

  for (const attempt of fullAttempts) {
    const hit = drawRegionWithPadding(
      img,
      full,
      attempt.maxSide,
      attempt.padding,
      attempt.threshold
    );
    if (hit) {
      return {
        qr: parseUpiQr(hit.data),
        hasSurroundingScreen: isTallScreenshot || hit.qrAreaRatio < 0.45,
      };
    }
  }

  // Fallback crop regions for full phone chat screenshots containing a smaller QR code
  const regions: CropRegion[] = [
    { sx: 0, sy: Math.round(h * 0.2), sw: w, sh: Math.round(h * 0.65) },
    { sx: 0, sy: Math.round(h * 0.35), sw: w, sh: Math.round(h * 0.65) },
    { sx: 0, sy: 0, sw: w, sh: Math.round(h * 0.65) },
  ];

  for (const region of regions) {
    const hit = drawRegionWithPadding(img, region, 1200, 24, false);
    if (hit) {
      return {
        qr: parseUpiQr(hit.data),
        hasSurroundingScreen: true,
      };
    }
  }

  return null;
}

export async function decodeQrFromFile(file: File): Promise<ParsedQr | null> {
  const result = await decodeQrWithContext(file);
  return result?.qr ?? null;
}
