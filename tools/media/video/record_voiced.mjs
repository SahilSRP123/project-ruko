import fs from 'fs';
import { connect } from './cdp_lib.mjs';
const OUT = '/private/tmp/claude-501/s/891636484471/scratchpad/frames_v';
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT);
const C = await connect(); const { send, ev, on } = C; const onReconnect = C.onReconnect || (() => {});
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
await send('Page.enable');
for (const name of ['clipboard-read', 'clipboard-write']) {
  console.log(name, JSON.stringify((await send('Browser.setPermission', { permission: { name, allowWithoutSanitization: true }, setting: 'granted', origin: 'http://localhost:3199' })).error || 'granted'));
}
await send('Page.navigate', { url: 'http://localhost:3199/video/stage.html' }); await sleep(3000);
await ev(`localStorage.clear()`);

const frames = [];
on(async (m) => {
  if (m.method !== 'Page.screencastFrame') return;
  const i = frames.length; const f = `${OUT}/f${String(i).padStart(5, '0')}.jpg`;
  fs.writeFile(f, Buffer.from(m.params.data, 'base64'), () => {});
  frames.push({ f, t: m.params.metadata.timestamp });
  send('Page.screencastFrameAck', { sessionId: m.params.sessionId });
});

const IF = `document.getElementById('app').contentWindow`;
const helpers = `
window.D = () => ${IF}.document;
window.findEl = (q) => { const d = D(); if (q.startsWith('css:')) return d.querySelector(q.slice(4));
  const all = [...d.querySelectorAll('button,a,[role=button]')]; return all.find(e => e.innerText.trim() === q) || all.find(e => e.innerText.trim().startsWith(q)) || all.find(e => e.innerText.includes(q)); };
window.ripple = (el) => { const d = D(); const r = el.getBoundingClientRect(); const c = d.createElement('div');
  c.style.cssText = 'position:fixed;z-index:99999;pointer-events:none;width:64px;height:64px;border-radius:50%;background:rgba(198,40,40,.35);border:3px solid #c62828;left:' + (r.left + r.width/2 - 32) + 'px;top:' + (r.top + r.height/2 - 32) + 'px;transition:transform .5s,opacity .5s';
  d.body.appendChild(c); setTimeout(() => { c.style.transform = 'scale(1.8)'; c.style.opacity = '0' }, 60); setTimeout(() => c.remove(), 700); };
window.tapEl = async (q) => { const el = findEl(q); if (!el) return 'missing:' + q; el.scrollIntoView({ behavior: 'smooth', block: 'center' }); await new Promise(r => setTimeout(r, 700)); ripple(el); await new Promise(r => setTimeout(r, 350)); el.click(); return 'ok'; };
window.scrollToEl = async (q, block='center') => { const el = findEl(q); if (!el) return 'missing:' + q; el.scrollIntoView({ behavior: 'smooth', block }); return 'ok'; };
window.scrollBy2 = (y) => ${IF}.scrollBy({ top: y, behavior: 'smooth' });
window.typeText = (txt) => { const t = D().querySelector('textarea'); const set = Object.getOwnPropertyDescriptor(${IF}.HTMLTextAreaElement.prototype, 'value').set; set.call(t, txt); t.dispatchEvent(new ${IF}.Event('input', { bubbles: true })); return 'ok'; };
window.hasResult = () => !!D().querySelector('[data-testid=check-something-else-btn]');
`;
await ev(helpers);
const tap = async (q) => { const r = await ev(`tapEl(${JSON.stringify(q)})`); if (r !== 'ok') console.log('TAP', r); await sleep(500); };
const waitResult = async (max = 30000) => { const s = Date.now(); let ok = false; while (Date.now() - s < max) { if (await ev('hasResult()')) { ok = true; break; } await sleep(300); }
  if (!ok) { console.log('no result'); return false; }
  const e = Date.now(); while (Date.now() - e < 25000 && (await ev(`D().querySelector('[data-verdict]')?.dataset.explanationStatus`)) === 'loading') await sleep(250);
  return true; };
const N = 9; let step = 0;
// Voice sync: each section waits until the previous section's voice line has finished.
const VDIR = '/private/tmp/claude-501/s/891636484471/scratchpad/narration';
const SPEC = JSON.parse(fs.readFileSync(VDIR + '/spec.json', 'utf8')).beats;
const wavSec = (f) => { const b = fs.readFileSync(f); return b.readUInt32LE(40) / b.readUInt32LE(28); };
const VOICE = SPEC.map((x, i) => ({ id: x.id, dur: wavSec(`${VDIR}/voice/${String(i + 1).padStart(2, '0')}.wav`) }));
const marks = []; let seg = 0; let busyUntil = 0;
const gate = async (offset = 0) => { while (Date.now() / 1000 < busyUntil) await sleep(50);
  const v = VOICE[seg++]; const t = Date.now() / 1000 + offset; marks.push({ id: v.id, t, dur: v.dur }); busyUntil = t + v.dur + 0.7; };
const cap = async (k, h, b, chip) => { await gate(0.5); return ev(`caption(${JSON.stringify(k)},${JSON.stringify(h)},${JSON.stringify(b)},${JSON.stringify(chip)},${++step},${N})`); };
const slide = async (id, ms) => { await gate(id === 's-title' ? 2.4 : 0.5); await ev(`show('${id}')`); await sleep(ms); };

const SC = { format: 'jpeg', quality: 72, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 2 };
await send('Page.startScreencast', SC);
onReconnect(async () => { await send('Page.enable'); await send('Page.startScreencast', SC); });
await sleep(300);

await slide('s-title', 5000);
await slide('s-problem', 8500);
await slide('s-qr', 9500);
await slide('s-how', 8500);
await slide('s-agenda', 9500);

// DEMO
await ev(`document.getElementById('app').src = 'http://localhost:3199/?source=demo'`); await sleep(500);
await ev(`show('demo')`);
await sleep(2500); await ev(helpers);

await cap('Live demo', 'A "buyer" sends a QR "to receive" Rs 8,000', 'The chat says receive. The QR says pay. Watch the real app check it with Gemini.', 'Real app · real Gemini');
await sleep(2500);
await tap('Try an example'); await sleep(600);
await tap("Sofa buyer's QR");
await waitResult(); await sleep(1500);
await cap('Result', 'STOP — do not scan or pay', 'The scammer\u2019s exact words are shown as evidence, and the first button reports the message on Chakshu.', 'Rule 1 · STOP');
await sleep(2500); await ev('scrollBy2(420)'); await sleep(2600); await ev('scrollBy2(420)'); await sleep(2800);

await cap('Your language', 'Explained in हिंदी and मराठी', 'Gemini explains the same verdict in simple words. It can never change the result.', 'English · हिंदी · मराठी');
await ev(`${IF}.scrollTo({top:0,behavior:'smooth'})`); await sleep(900);
await tap('हिंदी'); await sleep(7000);
await tap('मराठी'); await sleep(7000);
await tap('English'); await sleep(1500);

await cap('QR X-ray', 'Every field of the QR, decoded in code', 'Who really gets the money, the amount, the note, and whether it is a person or a shop. No AI guessing.', 'jsQR · no AI');
await tap('css:[data-testid=see-details-toggle]'); await sleep(900);
await ev(`(() => { const el = D().querySelector('[data-testid=see-details-content]'); el && el.scrollIntoView({behavior:'smooth', block:'start'}); })()`); await sleep(3500);
await ev('scrollBy2(380)'); await sleep(2500);

await cap('A "refund" QR', 'The note says "Cashback received"', 'But the QR takes money from you. Ruko decides this in code in about a tenth of a second, without calling AI.', 'Q2 · STOP · no AI');
await tap('Check something else'); await sleep(1000);
{
  const r = await send('Runtime.evaluate', { expression: `D().querySelector('#upload-image-input')` });
  await send('DOM.setFileInputFiles', { files: ['/private/tmp/claude-501/s/891636484471/scratchpad/refund_qr.png'], objectId: r.result.result.objectId });
}
await sleep(1800);
await tap('Check before paying'); await waitResult(); await sleep(1200);
await ev(`${IF}.scrollTo({top:0,behavior:'smooth'})`); await sleep(3500); await ev('scrollBy2(400)'); await sleep(2500);

await cap('Scam messages', 'A fake KYC message', '"Your KYC has expired. Share the OTP." Gemini reads English, हिंदी, मराठी and Hinglish — the OTP rule says STOP.', 'Rule 3 · STOP');
await tap('Check something else'); await sleep(900);
await tap('Try an example'); await sleep(600);
await tap('Fake KYC message'); await waitResult(); await sleep(1200);
await ev(`${IF}.scrollTo({top:0,behavior:'smooth'})`); await sleep(3500); await ev('scrollBy2(400)'); await sleep(2500);

await cap('Genuine payments', 'A normal shop bill', 'NO WARNING SIGNS FOUND, in blue, never green. Ruko lists what it checked and never says "safe".', 'Rule 13 · 9 checks');
await tap('Check something else'); await sleep(800);
await tap('Try an example'); await sleep(600);
await tap('Shop bill'); await waitResult(); await sleep(1200);
await ev(`${IF}.scrollTo({top:0,behavior:'smooth'})`); await sleep(2500);
await ev(`D().querySelector('[data-testid=what-ruko-checked]').scrollIntoView({behavior:'smooth',block:'center'})`); await sleep(3500);

await cap('Already paid?', 'Call 1930, then the complaint is ready', 'Ruko reads the payment screenshot, fills amount, UTR and receiver, and writes the complaint. Your name, mobile and bank stay on your phone.', 'cybercrime.gov.in · bank · NPCI');
await tap('css:[data-testid=result-already-paid-link]'); await sleep(2500);
await ev('scrollBy2(450)'); await sleep(2500); await ev('scrollBy2(450)'); await sleep(2500);

await cap('Open by design', 'Every rule is visible', 'All 18 rules in plain words, in three languages, with the rules version. Nothing is a black box.', 'Rules v1.4');
await ev(`${IF}.scrollTo({top:0,behavior:'smooth'})`); await sleep(700);
{ const r = await ev(`(async () => { const d = D(); const b = d.querySelector('header button') || d.querySelector('button'); ripple(b); await new Promise(r => setTimeout(r, 300)); b.click(); return b.getAttribute('aria-label') || b.innerText; })()`); console.log('menu btn:', r); }
await sleep(900);
await tap('css:[data-screen-tab=rules]'); await sleep(2500);
await ev('scrollBy2(500)'); await sleep(2200); await ev('scrollBy2(500)'); await sleep(2200);

await cap('For payment apps', 'One API before the Pay button', 'Marketplaces and payment apps call /api/v1/qr with the decoded QR. Same rules as the app, under 1 ms.', 'POST /api/v1/qr');
await ev(`${IF}.scrollTo({top:0,behavior:'smooth'})`); await sleep(700);
await ev(`(() => { const d = D(); const b = d.querySelector('header button') || d.querySelector('button'); b.click(); })()`); await sleep(900);
await tap('css:[data-screen-tab=developers]'); await sleep(2000);
await tap('Call /api/v1/qr'); await sleep(1500);
await ev(`(() => { const pres = D().querySelectorAll('[data-screen=developers] pre'); pres[pres.length-1].scrollIntoView({behavior:'smooth', block:'center'}); })()`); await sleep(4000);

await slide('s-stats', 9000);
await slide('s-arch', 8000);
await slide('s-platform', 7500);
await slide('s-next', 8000);
await slide('s-end', 6000);

while (Date.now() / 1000 < busyUntil + 1.2) await sleep(50);   // let the last line finish, then hold
await send('Page.stopScreencast'); await sleep(500);
fs.writeFileSync(`${OUT}/list.json`, JSON.stringify(frames));
fs.writeFileSync(`${OUT}/marks.json`, JSON.stringify(marks));
console.log('sections', marks.length, 'of', VOICE.length);
console.log('frames', frames.length, 'seconds', (frames.at(-1).t - frames[0].t).toFixed(1));
process.exit(0);
