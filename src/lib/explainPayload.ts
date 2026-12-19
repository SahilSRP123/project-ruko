import type { Language } from './i18n';
import type { ParsedQr, QrKind, VerdictCode } from './types';

const VALID_LANGUAGES = new Set<Language>(['en', 'hi', 'mr']);
const VALID_VERDICTS = new Set<VerdictCode>([
  'STOP',
  'BE CAREFUL',
  'COULD NOT CHECK THIS',
  'NO WARNING SIGNS FOUND',
]);
const VALID_RULE_IDS = new Set<string>([
  'Q1',
  'Q2',
  'Q3',
  'Q4',
  'Q5',
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  '11',
  '12',
  '13',
]);
const VALID_QR_KINDS = new Set<QrKind>([
  'upi_pay',
  'upi_mandate',
  'website_link',
  'other_upi',
  'other',
]);

export interface ExplainXrayPayload {
  kind?: QrKind;
  typeDescription?: string;
  pa?: string;
  pn?: string;
  am?: string;
  tn?: string;
  mc?: string;
  isPersonNotShop?: boolean;
  tr?: string;
  hasSignature?: boolean;
  mn?: string;
  recur?: string;
  amrule?: string;
  raw?: string;
}

export interface ValidatedExplainRequest {
  language: Language;
  verdict: VerdictCode;
  ruleId: string;
  evidence: string[];
  xray: ExplainXrayPayload | null;
}

function cleanString(value: unknown, maxLen: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, maxLen);
}

export function buildExplainXrayPayload(qr: ParsedQr | null): ExplainXrayPayload | null {
  if (!qr) return null;
  const payload: ExplainXrayPayload = {
    kind: qr.kind,
    typeDescription: qr.typeDescription.slice(0, 160),
    isPersonNotShop: qr.isPersonNotShop,
    hasSignature: qr.hasSignature,
  };
  if (qr.payee) payload.pa = qr.payee.slice(0, 160);
  if (qr.name) payload.pn = qr.name.slice(0, 160);
  if (qr.amount) payload.am = qr.amount.slice(0, 60);
  if (qr.note) payload.tn = qr.note.slice(0, 200);
  if (qr.merchantCode) payload.mc = qr.merchantCode.slice(0, 40);
  if (qr.orderRef) payload.tr = qr.orderRef.slice(0, 120);
  if (qr.mandateName) payload.mn = qr.mandateName.slice(0, 120);
  if (qr.recur) payload.recur = qr.recur.slice(0, 60);
  if (qr.amrule) payload.amrule = qr.amrule.slice(0, 60);
  if (qr.kind === 'website_link' || qr.kind === 'other' || qr.kind === 'other_upi') {
    payload.raw = qr.raw.slice(0, 200);
  }
  return payload;
}

export function validateExplainRequest(
  raw: unknown
): { ok: true; value: ValidatedExplainRequest } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Request body must be a JSON object.' };
  }

  const obj = raw as Record<string, unknown>;
  const language = typeof obj.language === 'string' ? obj.language.trim() : '';
  if (!VALID_LANGUAGES.has(language as Language)) {
    return { ok: false, error: 'Unsupported language. Use en, hi, or mr.' };
  }

  const verdict = typeof obj.verdict === 'string' ? obj.verdict.trim() : '';
  if (!VALID_VERDICTS.has(verdict as VerdictCode)) {
    return { ok: false, error: 'Invalid verdict value.' };
  }

  const ruleId = typeof obj.ruleId === 'string' ? obj.ruleId.trim() : '';
  if (!VALID_RULE_IDS.has(ruleId)) {
    return { ok: false, error: 'Invalid rule identifier.' };
  }

  const evidence: string[] = [];
  if (obj.evidence !== undefined && obj.evidence !== null) {
    if (!Array.isArray(obj.evidence)) {
      return { ok: false, error: 'Evidence must be an array of strings.' };
    }
    for (const item of obj.evidence) {
      if (typeof item === 'string') {
        const cleaned = item.trim();
        if (cleaned) {
          evidence.push(cleaned.slice(0, 300));
        }
      }
      if (evidence.length >= 12) break;
    }
  }

  let xray: ExplainXrayPayload | null = null;
  if (obj.xray !== undefined && obj.xray !== null) {
    if (typeof obj.xray !== 'object' || Array.isArray(obj.xray)) {
      return { ok: false, error: 'QR X-ray details must be an object.' };
    }
    const x = obj.xray as Record<string, unknown>;
    const parsedXray: ExplainXrayPayload = {};
    if (typeof x.kind === 'string' && VALID_QR_KINDS.has(x.kind as QrKind)) {
      parsedXray.kind = x.kind as QrKind;
    }
    const typeDescription = cleanString(x.typeDescription, 160);
    if (typeDescription) parsedXray.typeDescription = typeDescription;
    const pa = cleanString(x.pa, 160);
    if (pa) parsedXray.pa = pa;
    const pn = cleanString(x.pn, 160);
    if (pn) parsedXray.pn = pn;
    const am = cleanString(x.am, 60);
    if (am) parsedXray.am = am;
    const tn = cleanString(x.tn, 200);
    if (tn) parsedXray.tn = tn;
    const mc = cleanString(x.mc, 40);
    if (mc) parsedXray.mc = mc;
    if (typeof x.isPersonNotShop === 'boolean') {
      parsedXray.isPersonNotShop = x.isPersonNotShop;
    }
    const tr = cleanString(x.tr, 120);
    if (tr) parsedXray.tr = tr;
    if (typeof x.hasSignature === 'boolean') {
      parsedXray.hasSignature = x.hasSignature;
    }
    const mn = cleanString(x.mn, 120);
    if (mn) parsedXray.mn = mn;
    const recur = cleanString(x.recur, 60);
    if (recur) parsedXray.recur = recur;
    const amrule = cleanString(x.amrule, 60);
    if (amrule) parsedXray.amrule = amrule;
    const rawQr = cleanString(x.raw, 200);
    if (rawQr) parsedXray.raw = rawQr;

    xray = Object.keys(parsedXray).length > 0 ? parsedXray : null;
  }

  return {
    ok: true,
    value: {
      language: language as Language,
      verdict: verdict as VerdictCode,
      ruleId,
      evidence,
      xray,
    },
  };
}
