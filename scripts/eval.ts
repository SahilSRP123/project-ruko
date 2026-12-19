// Ruko accuracy run: every test message goes through the same pipeline as the app
// (Gemini reads -> fixed rules decide). Usage: npx tsx scripts/eval.ts
// Needs GEMINI_API_KEY in .env. Writes eval_results.csv and prints the scorecard.
import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { analyzeMessage } from '../server/analyzeMessage';
import { evaluateRequest } from '../src/lib/rules';
import { parseUpiQr } from '../src/lib/upi';

const DATA = path.resolve(process.argv[2] ?? 'test_data');
const QRS: Record<string, string> = {
  'qr1_scam_receive_8000.png': 'upi://pay?pa=buyer@example&pn=Rahul&am=8000&cu=INR',
  'qr2_shop_240.png': 'upi://pay?pa=shop@example&pn=Sai%20Kirana&am=240&cu=INR',
  'qr3_shop_no_amount.png': 'upi://pay?pa=shop@example&pn=Sai%20Kirana&cu=INR',
  'qr4_website_link.png': 'https://refund.example/claim',
};
const NORMAL: Record<string, string> = {
  stop: 'STOP', 'be careful': 'BE CAREFUL', 'no warning signs found': 'NO WARNING SIGNS FOUND',
};

function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = []; let row: string[] = []; let cell = ''; let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true; else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; } else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows;
  return body.filter((r) => r.length > 1).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}

interface Case { set: string; id: string; kind: 'scam' | 'genuine'; message: string; qr?: string; image?: string; expected: string[]; mustNever?: string; }

const cases: Case[] = [];
for (const r of parseCsv(fs.readFileSync(path.join(DATA, 'messages.csv'), 'utf-8'))) {
  cases.push({ set: 'messages', id: r.id, kind: r.kind as Case['kind'], message: r.message,
    qr: r.qr_file ? QRS[r.qr_file] : undefined, expected: [NORMAL[r.expected.toLowerCase()]] });
}
for (const r of parseCsv(fs.readFileSync(path.join(DATA, 'tough_cases.csv'), 'utf-8'))) {
  cases.push({ set: 'tough', id: r.id, kind: r.expected === 'NO WARNING SIGNS FOUND' ? 'genuine' : 'scam',
    message: r.message, expected: r.expected.split(' or '), mustNever: r.must_never_be });
}
const screenshots: [string, Case['kind'], string[], string?][] = [
  ['chat1_scam_sofa.png', 'scam', ['STOP']],
  ['chat2_scam_hinglish.png', 'scam', ['STOP']],
  ['chat3_genuine_dinner.png', 'genuine', ['NO WARNING SIGNS FOUND']],
  ['chat4_scam_sofa_with_qr.png', 'scam', ['STOP'], 'upi://pay?pa=sofa.buyer@testbank&pn=Rahul&am=8000&cu=INR'],
  ['chat5_genuine_shop_with_qr.png', 'genuine', ['NO WARNING SIGNS FOUND'], 'upi://pay?pa=shop.demo@testbank&pn=Sai%20Kirana&am=240&cu=INR'],
];
for (const [file, kind, expected, qr] of screenshots) {
  if (fs.existsSync(path.join(DATA, file))) cases.push({ set: 'screenshots', id: file, kind, message: '', image: file, qr, expected });
}

async function runOne(c: Case) {
  const qr = c.qr ? parseUpiQr(c.qr) : null;
  const start = Date.now();
  let analysis = null; let failed = false; let model = '';
  try {
    const image = c.image
      ? { mimeType: 'image/png' as const, base64Data: fs.readFileSync(path.join(DATA, c.image)).toString('base64') }
      : undefined;
    const out = await analyzeMessage({ message: c.message || undefined, image });
    analysis = out.analysis; model = out.model;
  } catch { failed = true; }
  const r = evaluateRequest({
    qrProvided: Boolean(qr), qr, qrUnreadable: false,
    qrFromChatOrLink: Boolean(c.image && qr), screenshotProvided: Boolean(c.image),
    messageProvided: true, analysis, analysisFailed: failed,
  });
  return { ...c, got: r.verdict, rule: r.ruleId, seconds: (Date.now() - start) / 1000, model };
}

async function pool<T, R>(items: T[], n: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length); let next = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (next < items.length) { const i = next++; out[i] = await fn(items[i]); } }));
  return out;
}

const results = await pool(cases, 4, runOne);

// Consistency: the sofa message 5 times.
const sofa = cases.find((c) => c.set === 'messages' && c.id === '1')!;
const repeats = await pool([1, 2, 3, 4, 5], 5, () => runOne(sofa));

const ok = (x: typeof results[number]) => x.expected.includes(x.got);
const scams = results.filter((x) => x.kind === 'scam');
const genuine = results.filter((x) => x.kind === 'genuine');
const caught = scams.filter((x) => x.got === 'STOP' || x.got === 'BE CAREFUL');
const falseAlarms = genuine.filter((x) => x.got === 'STOP' || x.got === 'BE CAREFUL');
const neverBroken = results.filter((x) => x.mustNever && x.mustNever === x.got);
const couldNot = results.filter((x) => x.got === 'COULD NOT CHECK THIS');
const secs = results.map((x) => x.seconds).sort((a, b) => a - b);

const lines = ['set,id,kind,expected,got,rule,seconds,model,correct,message'];
for (const x of results) {
  lines.push([x.set, x.id, x.kind, x.expected.join(' or '), x.got, x.rule, x.seconds.toFixed(2), x.model, ok(x) ? 'yes' : 'NO',
    JSON.stringify(x.message || x.image)].join(','));
}
fs.writeFileSync(path.join(DATA, 'eval_results.csv'), lines.join('\n') + '\n');

console.log(`\nRUKO SCORECARD (${new Date().toISOString().slice(0, 16)})`);
console.log(`Cases: ${results.length} (${scams.length} scam, ${genuine.length} genuine)`);
console.log(`Scams caught (STOP or BE CAREFUL): ${caught.length}/${scams.length}`);
console.log(`Genuine wrongly flagged: ${falseAlarms.length}/${genuine.length}`);
console.log(`Exact expected result: ${results.filter(ok).length}/${results.length}`);
console.log(`"Must never be" broken: ${neverBroken.length}`);
console.log(`COULD NOT CHECK THIS: ${couldNot.length}`);
console.log(`Same result 5 of 5 (sofa): ${new Set(repeats.map((r) => r.got + r.rule)).size === 1 ? 'yes' : 'NO'} (${repeats.map((r) => r.got).join(', ')})`);
console.log(`Time: median ${secs[Math.floor(secs.length / 2)].toFixed(1)} s, slowest ${secs[secs.length - 1].toFixed(1)} s`);
console.log(`Models: ${[...new Set(results.map((x) => x.model || 'none'))].join(', ')}`);
console.log('\nNot as expected:');
for (const x of results.filter((y) => !ok(y))) console.log(`  [${x.set} ${x.id}] expected ${x.expected.join('/')} got ${x.got} (rule ${x.rule}): ${(x.message || x.image || '').slice(0, 90)}`);
