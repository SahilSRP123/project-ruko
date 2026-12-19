import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { analyzeMessage } from './server/analyzeMessage.ts';
import { explainResult } from './server/explainResult.ts';
import { extractReceipt } from './server/extractReceipt.ts';
import { validateImagePayload, type ValidatedImagePayload } from './src/lib/chatInput.ts';
import { validateExplainRequest } from './src/lib/explainPayload.ts';
import { validateExtractReceiptRequest } from './src/lib/receiptPayload.ts';
import { parseUpiQr } from './src/lib/upi.ts';
import { evaluateRequest, RULES_VERSION } from './src/lib/rules.ts';
import type { MessageAnalysis, MessageClaim, ParsedQr, RuleResult } from './src/lib/types.ts';
import { buildExplainXrayPayload } from './src/lib/explainPayload.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MAX_MESSAGE_LENGTH = 4000;
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', true);
  app.use(express.json({ limit: '8mb' }));

  // Simple per-IP limit so a public link cannot run up the Gemini bill.
  // In memory, per instance; nothing about the request is stored.
  const RATE_LIMIT_PER_MINUTE = 30;
  const hits = new Map<string, { count: number; windowStart: number }>();
  app.use('/api', (req, res, next) => {
    if (req.path === '/health') return next();
    const now = Date.now();
    const key = req.ip || 'unknown';
    const entry = hits.get(key);
    if (!entry || now - entry.windowStart > 60_000) {
      hits.set(key, { count: 1, windowStart: now });
      if (hits.size > 5000) hits.clear();
      return next();
    }
    entry.count += 1;
    if (entry.count > RATE_LIMIT_PER_MINUTE) {
      res.status(429).set('Cache-Control', 'no-store').json({
        ok: false,
        error: 'Too many checks in one minute. Please wait a moment and try again.',
      });
      return;
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Public API for other apps (marketplaces, payment apps). Same engine as the app.
  // POST /api/v1/qr: code only, no Gemini call, nothing stored.
  app.use('/api/v1', (req, res, next) => {
    res.set('Access-Control-Allow-Origin', '*');
    res.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.set('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
    next();
  });

  const xrayOf = (qr: ParsedQr | null) =>
    qr
      ? {
          type: qr.kind, payee_upi: qr.payee, payee_name: qr.name, amount: qr.amount,
          note: qr.note, merchant_code: qr.merchantCode, person_not_shop: qr.isPersonNotShop,
          signed: qr.hasSignature, autopay_repeats: qr.recur,
        }
      : null;
  const resultBody = (result: RuleResult, qr: ParsedQr | null) => ({
    result: result.verdict,
    rule: result.ruleId,
    rules_version: RULES_VERSION,
    reason: result.headline,
    advice: result.guidance,
    xray: xrayOf(qr),
    already_paid: 'Call 1930 or report at https://cybercrime.gov.in',
  });

  // POST /api/v1/check: full check (message text and/or screenshot and/or QR text).
  // Gemini reads the message; the same fixed rules decide; nothing is stored.
  app.post('/api/v1/check', async (req, res) => {
    const start = Date.now();
    res.set('Cache-Control', 'no-store');
    const body = (req.body ?? {}) as { message?: unknown; qr?: unknown; image?: unknown; lang?: unknown };
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const qrText = typeof body.qr === 'string' ? body.qr.trim() : '';
    const lang = body.lang === 'hi' || body.lang === 'mr' ? body.lang : 'en';
    if (message.length > MAX_MESSAGE_LENGTH || qrText.length > 2000) {
      res.status(400).json({ result: 'COULD NOT CHECK THIS', reason: 'Input too long.' });
      return;
    }
    let image: ValidatedImagePayload | undefined;
    if (body.image !== undefined && body.image !== null) {
      const check = validateImagePayload(body.image);
      if (!check.ok) {
        res.status(400).json({ result: 'COULD NOT CHECK THIS', reason: check.error });
        return;
      }
      image = check.value;
    }
    if (!message && !qrText && !image) {
      res.status(400).json({ result: 'COULD NOT CHECK THIS', reason: 'Send "message", "qr", "image" or a mix.' });
      return;
    }

    const qr = qrText ? parseUpiQr(qrText) : null;
    const needsGemini = Boolean(message || image);
    let analysis: MessageAnalysis | null = null;
    let analysisFailed = false;
    let model: string | null = null;
    if (needsGemini) {
      try {
        const out = await analyzeMessage({ message: message || undefined, image });
        analysis = out.analysis;
        model = out.model;
      } catch {
        analysisFailed = true;
      }
    }
    const result = evaluateRequest({
      qrProvided: Boolean(qr), qr, qrUnreadable: false,
      screenshotProvided: Boolean(image), qrFromChatOrLink: Boolean(qr && needsGemini),
      messageProvided: needsGemini, analysis, analysisFailed,
    });

    let explanation: string | null = null;
    if (needsGemini || qr) {
      try {
        const out = await explainResult({
          language: lang, verdict: result.verdict, ruleId: result.ruleId,
          evidence: result.evidence.slice(0, 8), xray: buildExplainXrayPayload(qr),
        });
        explanation = out.explanation;
      } catch {
        explanation = null; // The result stands without it.
      }
    }

    res.json({
      ...resultBody(result, qr),
      evidence: result.evidence,
      explanation,
      model,
      ms: Date.now() - start,
    });
  });

  app.post('/api/v1/qr', (req, res) => {
    const start = process.hrtime.bigint();
    const body = (req.body ?? {}) as { qr?: unknown; claim?: unknown };
    res.set('Cache-Control', 'no-store');
    if (typeof body.qr !== 'string' || !body.qr.trim() || body.qr.length > 2000) {
      res.status(400).json({ result: 'COULD NOT CHECK THIS', reason: 'Send {"qr": "<decoded QR text>"} (max 2000 characters).' });
      return;
    }
    const claim: MessageClaim =
      body.claim === 'receive_money' || body.claim === 'pay_money' ? body.claim : 'none';
    const qr = parseUpiQr(body.qr.trim());
    const claimAnalysis: MessageAnalysis | null =
      claim === 'none'
        ? null
        : {
            claim, amount: '', asks_pin_to_receive: false, asks_to_share_secret: false,
            asks_to_install_app: false, asks_to_pay_to_get_money: false, threatens_user: false,
            wants_payment_call_or_click: false, has_link: false, topic: 'other',
            says_sent_by_mistake: false, says_already_paid: false, asks_advance_before_seeing: false,
            mandate_request: false, readable: true, evidence: [],
          };
    const result = evaluateRequest({
      qrProvided: true, qr, qrUnreadable: false,
      messageProvided: claim !== 'none', analysis: claimAnalysis, analysisFailed: false,
    });
    res.json({ ...resultBody(result, qr), ms: Number(process.hrtime.bigint() - start) / 1e6 });
  });

  app.post('/api/analyze-message', async (req, res) => {
    const requestStart = Date.now();
    if (req.get('X-Ruko-Simulate-Unavailable') === '1') {
      res.status(503).set('Cache-Control', 'no-store').json({
        ok: false,
        error: 'Simulated Gemini unavailable.',
        durationMs: Date.now() - requestStart,
      });
      return;
    }

    const body = req.body as { message?: unknown; image?: unknown } | undefined;
    const rawMessage = body?.message;
    const rawImage = body?.image;

    let message = '';
    if (rawMessage !== undefined && rawMessage !== null) {
      if (typeof rawMessage !== 'string') {
        res.status(400).json({
          ok: false,
          error: 'Message text must be a string.',
          durationMs: Date.now() - requestStart,
        });
        return;
      }
      message = rawMessage.trim();
      if (message.length > MAX_MESSAGE_LENGTH) {
        res.status(400).json({
          ok: false,
          error: `Please keep the message under ${MAX_MESSAGE_LENGTH} characters.`,
          durationMs: Date.now() - requestStart,
        });
        return;
      }
    }

    let validatedImage: ValidatedImagePayload | undefined;
    if (rawImage !== undefined && rawImage !== null) {
      const check = validateImagePayload(rawImage);
      if (!check.ok) {
        res.status(400).json({
          ok: false,
          error: check.error,
          durationMs: Date.now() - requestStart,
        });
        return;
      }
      validatedImage = check.value;
    }

    if (!message && !validatedImage) {
      res.status(400).json({
        ok: false,
        error: 'Provide message text, a chat/SMS screenshot, or both.',
        durationMs: Date.now() - requestStart,
      });
      return;
    }

    try {
      const result = await analyzeMessage({
        message: message || undefined,
        image: validatedImage,
      });
      res.set('Cache-Control', 'no-store');
      res.json({
        ok: true,
        analysis: result.analysis,
        model: result.model,
        durationMs: result.durationMs,
        fallbackUsed: result.fallbackUsed,
      });
    } catch {
      res.status(502).set('Cache-Control', 'no-store').json({
        ok: false,
        error: 'Could not check the message right now.',
        durationMs: Date.now() - requestStart,
      });
    }
  });

  app.post('/api/explain-result', async (req, res) => {
    const requestStart = Date.now();
    const check = validateExplainRequest(req.body);
    if (!check.ok) {
      res.status(400).set('Cache-Control', 'no-store').json({
        ok: false,
        error: check.error,
        durationMs: Date.now() - requestStart,
      });
      return;
    }

    try {
      const result = await explainResult(check.value);
      res.set('Cache-Control', 'no-store');
      res.json({
        ok: true,
        explanation: result.explanation,
        model: result.model,
        durationMs: result.durationMs,
        fallbackUsed: result.fallbackUsed,
      });
    } catch {
      res.status(502).set('Cache-Control', 'no-store').json({
        ok: false,
        error: 'Could not write an explanation right now.',
        durationMs: Date.now() - requestStart,
      });
    }
  });

  app.post('/api/extract-receipt', async (req, res) => {
    const requestStart = Date.now();
    const check = validateExtractReceiptRequest(req.body);
    if (!check.ok) {
      res.status(400).set('Cache-Control', 'no-store').json({
        ok: false,
        error: check.error,
        durationMs: Date.now() - requestStart,
      });
      return;
    }

    try {
      const result = await extractReceipt(check.value);
      res.set('Cache-Control', 'no-store');
      res.json({
        ok: true,
        receipt: result.receipt,
        model: result.model,
        durationMs: result.durationMs,
        fallbackUsed: result.fallbackUsed,
      });
    } catch {
      res.status(502).set('Cache-Control', 'no-store').json({
        ok: false,
        error: 'Could not read the screenshot right now. You can still type the details below.',
        durationMs: Date.now() - requestStart,
      });
    }
  });

  // Share to Ruko lands here only if the service worker is not active yet.
  app.post('/share-target', (_req, res) => {
    res.redirect(303, '/?shared=0');
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.info(`Ruko server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Ruko server:', err instanceof Error ? err.message : err);
  process.exit(1);
});
