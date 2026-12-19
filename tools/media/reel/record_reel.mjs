// Records the 9:16 Ruko reel from reel.html (served by the app at /reel/reel.html).
// Each section is timed to its voice line (played at 1.05x, like the Insta reels).
import fs from 'fs';
import { connect } from '../video/cdp_lib.mjs';
const S = '/private/tmp/claude-501/s/891636484471/scratchpad';
const OUT = `${S}/frames_reel`;
const VDIR = `${S}/reel_narr`;
const RATE = 1.05, GAP = 0.35;
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT);

const { send, ev, on } = await connect();
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const SPEC = JSON.parse(fs.readFileSync(`${VDIR}/spec.json`, 'utf8')).beats;
const wavSec = (f) => { const b = fs.readFileSync(f); return b.readUInt32LE(40) / b.readUInt32LE(28); };
const VOICE = SPEC.map((x, i) => ({ id: x.id, dur: wavSec(`${VDIR}/voice/${String(i + 1).padStart(2, '0')}.wav`) / RATE }));

await send('Emulation.setDeviceMetricsOverride', { width: 1080, height: 1920, deviceScaleFactor: 1, mobile: false });
await send('Page.enable');
await send('Page.navigate', { url: 'http://localhost:3199/' }); await sleep(1500);
await ev(`localStorage.setItem('ruko_lang','en')`);
await send('Page.navigate', { url: 'http://localhost:3199/reel/reel.html?t=' + Date.now() }); await sleep(4500);

// Preload the real app: fa = home with examples open, fb = sofa result, fc = shop bill result.
const inF = (id, js) => ev(`(async () => { const w = F('${id}'); const d = w.document;
  const btn = (q) => [...d.querySelectorAll('button')].find(e => e.innerText.trim().startsWith(q)); ${js} })()`);
const waitDone = async (id) => { for (let i = 0; i < 160; i++) { const st = await ev(`F('${id}').document.querySelector('[data-verdict]')?.dataset.explanationStatus`);
  if (st && st !== 'loading') return true; await sleep(250); } console.log('not done', id); return false; };
await inF('fa', `btn('Try an example').click();`);
await inF('fb', `btn('Try an example').click(); await new Promise(r => setTimeout(r, 400)); btn("Sofa buyer's QR").click();`);
await inF('fc', `btn('Try an example').click(); await new Promise(r => setTimeout(r, 400)); btn('Shop bill').click();`);
await waitDone('fb'); await waitDone('fc');
// fd = the same sofa result in Hindi, explanation already loaded
await inF('fd', `d.querySelector('[data-lang-option=hi]').click(); await new Promise(r => setTimeout(r, 500)); btn('एक उदाहरण')?.click(); await new Promise(r => setTimeout(r, 400)); [...d.querySelectorAll('button')].find(e => e.innerText.includes('Sofa') || e.innerText.includes('सोफ़ा') || e.innerText.includes('सोफा'))?.click();`);
await waitDone('fd');
const scrollShop = () => inF('fc', `const el = d.querySelector('[data-testid=what-ruko-checked]'); w.scrollTo(0, el.getBoundingClientRect().top + w.scrollY - 150);`);
await scrollShop();
console.log('preloaded');

// Screencast
const frames = [];
on((m) => { if (m.method !== 'Page.screencastFrame') return;
  const f = `${OUT}/f${String(frames.length).padStart(5, '0')}.jpg`;
  fs.writeFile(f, Buffer.from(m.params.data, 'base64'), () => {});
  frames.push({ f, t: m.params.metadata.timestamp }); send('Page.screencastFrameAck', { sessionId: m.params.sessionId }); });
await send('Page.startScreencast', { format: 'jpeg', quality: 85, maxWidth: 1080, maxHeight: 1920, everyNthFrame: 1 });
await sleep(300);

const marks = []; let seg = 0; let busyUntil = 0;
const gate = async (offset) => { while (Date.now() / 1000 < busyUntil) await sleep(30);
  const v = VOICE[seg++]; const t = Date.now() / 1000 + offset; marks.push({ id: v.id, t, dur: v.dur }); busyUntil = t + v.dur + GAP; };
const total = VOICE.reduce((a, v) => a + v.dur + GAP, 0.6);
await ev(`bar(${total.toFixed(2)})`);

// 1. Hook: chat bubble + QR, then the STOP stamp when the voice says "Stop"
await ev(`showNow('hook')`); await gate(0.6);
await sleep(2980); await ev("stamp()");   // "Stop" at 2.62 s of line 1 = 2.50 s at 1.05x, after the 0.6 s lead-in
// 2. The rule
await gate(0.45); await ev(`show('rule')`); await sleep(260); await ev('ruleWords()');
// 3. Built at the sprint
await gate(0.45); await ev(`show('built')`);
// 4. Demo: tap the sofa example, cut to the real result
await gate(0.45); await ev(`show('demo')`); await sleep(260);
await ev(`cap('Real app · real Gemini', 'Gemini reads.<br>Fixed rules decide.')`); await ev('phoneIn()'); await sleep(900);
await ev(`tapAt('fa', [...F('fa').document.querySelectorAll('button')].find(e => e.innerText.trim().startsWith("Sofa buyer's QR")))`);
await sleep(450); await ev(`swap('fa','fb')`);
// 5. Languages: flip the same result to Hindi
await gate(0.2); await ev(`cap('Your language', 'English · <span class="dev">हिंदी · मराठी</span>')`);
await sleep(500); await ev(`tapAt('fb', F('fb').document.querySelector('[data-lang-option=hi]'))`); await sleep(250);
await ev(`swap('fb','fd')`);
// 6. Genuine bill: what Ruko checked
await inF('fc', `w.scrollTo(0, 0);`);
await gate(0.2); await ev(`cap('Genuine bill', 'Never says “safe”.<br>Shows what it checked.')`); await sleep(300); await ev(`swap('fd','fc')`);
await sleep(1300); await inF('fc', `const el = d.querySelector('[data-testid=what-ruko-checked]'); w.scrollTo({ top: el.getBoundingClientRect().top + w.scrollY - 40, behavior: 'smooth' });`);
// 7. End card
await gate(0.45); await ev(`show('end')`);
while (Date.now() / 1000 < busyUntil + 0.9) await sleep(30);

await send('Page.stopScreencast'); await sleep(600);
fs.writeFileSync(`${OUT}/list.json`, JSON.stringify(frames));
fs.writeFileSync(`${OUT}/marks.json`, JSON.stringify(marks));
console.log('frames', frames.length, 'seconds', (frames.at(-1).t - frames[0].t).toFixed(1), 'sections', marks.length);
process.exit(0);
