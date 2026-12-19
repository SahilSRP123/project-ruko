import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { analyzeMessage } from './server/analyzeMessage';
import { explainResult } from './server/explainResult';
import { extractReceipt } from './server/extractReceipt';
import { validateImagePayload, type ValidatedImagePayload } from './src/lib/chatInput';
import { validateExplainRequest } from './src/lib/explainPayload';
import { validateExtractReceiptRequest } from './src/lib/receiptPayload';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MAX_MESSAGE_LENGTH = 4000;
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '8mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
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
