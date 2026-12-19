import type { ParsedQr } from './types';

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
]);

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB decoded limit

export interface ValidatedImagePayload {
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp';
  base64Data: string;
}

const BASE64_PATTERN = /^[A-Za-z0-9+/]+={0,2}$/;

export function validateImagePayload(
  raw: unknown
): { ok: true; value: ValidatedImagePayload } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Invalid screenshot image format.' };
  }

  const obj = raw as Record<string, unknown>;
  const mimeType = typeof obj.mimeType === 'string' ? obj.mimeType.trim().toLowerCase() : '';
  if (!ALLOWED_IMAGE_MIME_TYPES.has(mimeType)) {
    return {
      ok: false,
      error: 'Screenshot must be a PNG, JPEG, or WebP image.',
    };
  }

  const rawData = typeof obj.base64Data === 'string' ? obj.base64Data.trim() : '';
  if (!rawData) {
    return { ok: false, error: 'Screenshot image data is empty.' };
  }

  // Strip accidental whitespace without mutating valid base64
  const cleaned = rawData.replace(/\s+/g, '');
  if (cleaned.length % 4 !== 0 || !BASE64_PATTERN.test(cleaned)) {
    return { ok: false, error: 'Screenshot image data is not valid base64.' };
  }

  const padding = cleaned.endsWith('==') ? 2 : cleaned.endsWith('=') ? 1 : 0;
  const decodedBytes = Math.floor((cleaned.length * 3) / 4) - padding;
  if (decodedBytes <= 0 || decodedBytes > MAX_IMAGE_BYTES) {
    return {
      ok: false,
      error: 'Screenshot image is too large. Please upload a smaller image.',
    };
  }

  return {
    ok: true,
    value: {
      mimeType: mimeType as ValidatedImagePayload['mimeType'],
      base64Data: cleaned,
    },
  };
}

export interface EffectiveInputState {
  qrProvided: boolean;
  qr: ParsedQr | null;
  qrUnreadable: boolean;
  messageProvided: boolean;
}

/**
 * Combines a standalone QR image, an optional chat/SMS screenshot (which may also
 * contain a QR code), and optional pasted text into the exact inputs expected by
 * the unchanged deterministic rules engine.
 */
export function resolveEffectiveInputs(params: {
  standaloneQrProvided: boolean;
  standaloneQr: ParsedQr | null;
  standaloneQrUnreadable: boolean;
  chatScreenshotProvided: boolean;
  chatScreenshotQr: ParsedQr | null;
  pastedMessage: string;
}): EffectiveInputState {
  const hasPastedMessage = params.pastedMessage.trim().length > 0;
  const messageProvided = hasPastedMessage || params.chatScreenshotProvided;

  if (params.standaloneQrProvided) {
    if (params.standaloneQr) {
      return {
        qrProvided: true,
        qr: params.standaloneQr,
        qrUnreadable: false,
        messageProvided,
      };
    }
    if (params.chatScreenshotQr) {
      return {
        qrProvided: true,
        qr: params.chatScreenshotQr,
        qrUnreadable: false,
        messageProvided,
      };
    }
    return {
      qrProvided: true,
      qr: null,
      qrUnreadable: params.standaloneQrUnreadable,
      messageProvided,
    };
  }

  if (params.chatScreenshotQr) {
    return {
      qrProvided: true,
      qr: params.chatScreenshotQr,
      qrUnreadable: false,
      messageProvided,
    };
  }

  return {
    qrProvided: false,
    qr: null,
    qrUnreadable: false,
    messageProvided,
  };
}
