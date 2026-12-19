import { validateImagePayload, type ValidatedImagePayload } from './chatInput.ts';

const MAX_CHAT_TEXT_LENGTH = 4000;

export interface ExtractedReceipt {
  amount: string;
  date: string;
  time: string;
  upi_reference: string;
  receiver_upi_id: string;
  receiver_name: string;
  payer_app: string;
  scammer_exact_words: string[];
}

export interface ValidatedExtractReceiptRequest {
  paymentImage?: ValidatedImagePayload;
  chatImage?: ValidatedImagePayload;
  chatText?: string;
}

function cleanField(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

/**
 * UPI reference / UTR numbers are 12 digits.
 * Only keep if 12 digits are clearly present; never pad or guess.
 */
export function normalizeUpiReference(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const digitsOnly = raw.replace(/[\s-]/g, '');
  const exactTwelve = digitsOnly.match(/^\d{12}$/);
  if (exactTwelve) return exactTwelve[0];
  const embedded = raw.match(/\b(\d{12})\b/);
  return embedded ? embedded[1] : '';
}

export function validateExtractedReceipt(raw: unknown): ExtractedReceipt | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return null;
  }
  const obj = raw as Record<string, unknown>;

  const quotes: string[] = [];
  if (Array.isArray(obj.scammer_exact_words)) {
    for (const item of obj.scammer_exact_words) {
      if (typeof item === 'string') {
        const cleaned = item.replace(/\s+/g, ' ').trim().slice(0, 260);
        if (cleaned) quotes.push(cleaned);
      }
      if (quotes.length >= 6) break;
    }
  }

  return {
    amount: cleanField(obj.amount, 40),
    date: cleanField(obj.date, 40),
    time: cleanField(obj.time, 30),
    upi_reference: normalizeUpiReference(obj.upi_reference),
    receiver_upi_id: cleanField(obj.receiver_upi_id, 120),
    receiver_name: cleanField(obj.receiver_name, 120),
    payer_app: cleanField(obj.payer_app, 60),
    scammer_exact_words: quotes,
  };
}

export function validateExtractReceiptRequest(
  raw: unknown
): { ok: true; value: ValidatedExtractReceiptRequest } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Request body must be a JSON object.' };
  }

  const obj = raw as Record<string, unknown>;

  let paymentImage: ValidatedImagePayload | undefined;
  if (obj.paymentImage !== undefined && obj.paymentImage !== null) {
    const check = validateImagePayload(obj.paymentImage);
    if (!check.ok) {
      return { ok: false, error: `Payment screenshot invalid: ${check.error}` };
    }
    paymentImage = check.value;
  }

  let chatImage: ValidatedImagePayload | undefined;
  if (obj.chatImage !== undefined && obj.chatImage !== null) {
    const check = validateImagePayload(obj.chatImage);
    if (!check.ok) {
      return { ok: false, error: `Chat screenshot invalid: ${check.error}` };
    }
    chatImage = check.value;
  }

  let chatText: string | undefined;
  if (obj.chatText !== undefined && obj.chatText !== null) {
    if (typeof obj.chatText !== 'string') {
      return { ok: false, error: 'Chat text must be a string.' };
    }
    const trimmed = obj.chatText.trim();
    if (trimmed.length > MAX_CHAT_TEXT_LENGTH) {
      return {
        ok: false,
        error: `Please keep chat text under ${MAX_CHAT_TEXT_LENGTH} characters.`,
      };
    }
    if (trimmed) {
      chatText = trimmed;
    }
  }

  if (!paymentImage && !chatImage && !chatText) {
    return {
      ok: false,
      error: 'Upload a payment screenshot (or scam chat) to read details.',
    };
  }

  return {
    ok: true,
    value: { paymentImage, chatImage, chatText },
  };
}
