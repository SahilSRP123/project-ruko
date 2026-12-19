import type { ParsedQr, QrKind } from './types';

function safeDecode(value: string): string {
  const normalized = value.replace(/\+/g, ' ');
  try {
    return decodeURIComponent(normalized).trim();
  } catch {
    return normalized.trim();
  }
}

export function formatRupees(rawAmount: string): string {
  const cleaned = rawAmount.trim();
  if (!cleaned) return '';
  if (/^[₹$]|^rs\.?\s|^inr\s/i.test(cleaned)) {
    return cleaned;
  }
  const numeric = Number(cleaned.replace(/,/g, ''));
  if (Number.isFinite(numeric) && numeric >= 0) {
    return `₹${new Intl.NumberFormat('en-IN', {
      maximumFractionDigits: 2,
    }).format(numeric)}`;
  }
  return cleaned;
}

export function getQrTypeDescription(kind: QrKind): string {
  switch (kind) {
    case 'upi_pay':
      return 'Scanning this SENDS your money';
    case 'upi_mandate':
      return 'This sets up AutoPay: they can take money again and again';
    case 'website_link':
      return 'This opens a website, not a payment';
    default:
      return 'Not a UPI payment QR';
  }
}

export function parseUpiQr(rawInput: string): ParsedQr {
  const raw = rawInput.trim();
  const lower = raw.toLowerCase();

  const startsWithUpiPay = lower.startsWith('upi://pay');
  const isMandate = lower.startsWith('upi://mandate');
  const isOtherUpi = !startsWithUpiPay && !isMandate && lower.startsWith('upi://');
  const isWebsiteLink = lower.startsWith('https://') || lower.startsWith('http://');

  let kind: QrKind = 'other';
  if (startsWithUpiPay) {
    kind = 'upi_pay';
  } else if (isMandate) {
    kind = 'upi_mandate';
  } else if (isWebsiteLink) {
    kind = 'website_link';
  } else if (isOtherUpi) {
    kind = 'other_upi';
  }

  let payee = '';
  let name = '';
  let amount = '';
  let currency = '';
  let note = '';
  let merchantCode = '';
  let orderRef = '';
  let hasSignature = false;
  let mandateName = '';
  let recur = '';
  let amrule = '';

  const queryIndex = raw.indexOf('?');
  if ((startsWithUpiPay || isMandate || isOtherUpi) && queryIndex !== -1) {
    const queryString = raw.slice(queryIndex + 1).split('#')[0] ?? '';
    const params = new Map<string, string>();
    for (const pair of queryString.split('&')) {
      if (!pair) continue;
      const eqIndex = pair.indexOf('=');
      if (eqIndex === -1) continue;
      const key = safeDecode(pair.slice(0, eqIndex)).toLowerCase();
      const val = safeDecode(pair.slice(eqIndex + 1));
      if (!params.has(key) && val) {
        params.set(key, val);
      }
    }

    payee = params.get('pa') ?? '';
    name = params.get('pn') ?? '';
    amount = params.get('am') ?? '';
    currency = params.get('cu') ?? '';
    note = params.get('tn') ?? '';
    merchantCode = params.get('mc') ?? '';
    orderRef = params.get('tr') ?? '';
    hasSignature = Boolean(params.get('sign'));
    mandateName = params.get('mn') ?? '';
    recur = params.get('recur') ?? '';
    amrule = params.get('amrule') ?? '';
  }

  const normalizedMc = merchantCode.trim();
  const isPersonNotShop = !normalizedMc || /^0+$/.test(normalizedMc);

  return {
    raw,
    kind,
    typeDescription: getQrTypeDescription(kind),
    startsWithUpiPay,
    payee,
    name,
    amount,
    currency,
    note,
    merchantCode: normalizedMc,
    isPersonNotShop,
    orderRef,
    hasSignature,
    mandateName,
    recur,
    amrule,
  };
}
