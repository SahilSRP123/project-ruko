// Records the 9:16 Ruko reel v2 (music + sound only) from reel.html, served by the app at /reel2/reel.html.
// node record.mjs probe  -> preload the real app screens and save one picture of each (no recording)
// node record.mjs        -> record the reel frames + marks for assemble.py
import fs from 'fs';
import { connect } from '../video/cdp_lib.mjs';
const S = '/private/tmp/claude-501/s/891636484471/scratchpad';
const OUT = `${S}/frames_reel2`;
const TD = '/Users/sahil/Desktop/Ruko/test_data';
const PROBE = process.argv[2] === 'probe';

const { send, ev, on } = await connect();
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
await send('Emulation.setDeviceMetricsOverride', { width: 1080, height: 1920, deviceScaleFactor: 1, mobile: false });
await send('Page.enable'); await send('DOM.enable');
await send('Page.navigate', { url: 'http://localhost:3199/' }); await sleep(1500);
await ev(`localStorage.setItem('ruko_lang','en')`);
await send('Page.navigate', { url: 'http://localhost:3199/reel2/reel.html?t=' + Date.now() }); await sleep(5000);

// ---------- preload the real app in each phone screen ----------
const inF = (id, js) => ev(`(async () => { const w = F('${id}'); const d = w.document; const wait = (ms) => new Promise(r => setTimeout(r, ms));
  const btn = (q) => [...d.querySelectorAll('button')].find(e => e.innerText.trim().startsWith(q)); ${js} })()`);
const waitDone = async (id) => { for (let i = 0; i < 200; i++) { const st = await ev(`F('${id}').document.querySelector('[data-verdict]')?.dataset.explanationStatus`);
  if (st && st !== 'loading') return true; await sleep(250); } console.log('not done', id); return false; };
const setFile = async (id, sel, file) => { const r = await send('Runtime.evaluate', { expression: `F('${id}').document.querySelector('${sel}')` });
  await send('DOM.setFileInputFiles', { files: [file], objectId: r.result.result.objectId }); };
const example = (id, label) => inF(id, `btn('Try an example').click(); await wait(400); btn(${JSON.stringify(label)}).click();`);
const lang = (id, l) => inF(id, `d.querySelector('[data-lang-option=${l}]').click(); await wait(500);`);
const verdict = (id) => ev(`F('${id}').document.querySelector('[data-verdict]')?.dataset.verdict`);

await inF('fa', `btn('Try an example').click();`);
await example('fb', "Sofa buyer's QR");
await setFile('fe', '#upload-image-input', `${TD}/chat2_scam_hinglish.png`); await sleep(1500);
await inF('fe', `btn('Check before paying').click();`);
await example('ff', 'Fake KYC message');
await setFile('fg', '#upload-image-input', `${TD}/payments/pay2_pending.png`); await sleep(1500);
await inF('fg', `btn('Check before paying').click();`);
await example('fc', 'Shop bill');
for (const id of ['fb', 'fe', 'ff', 'fg', 'fc']) await waitDone(id);
// the same sofa result in Hindi and in Marathi
for (const [id, l] of [['fd', 'hi'], ['fm', 'mr']]) {
  await lang(id, l);
  await inF(id, `const ex = d.querySelector('[data-testid=examples-toggle]') || [...d.querySelectorAll('button')].find(e => /उदाहरण/.test(e.innerText)); ex?.click(); await wait(500);
    [...d.querySelectorAll('button')].find(e => /सोफ/.test(e.innerText) || e.innerText.includes('Sofa'))?.click();`);
}
await waitDone('fd'); await waitDone('fm');
// already paid: read the payment screenshot and fill the complaint
await inF('fp', `btn('I already paid').click(); await wait(800);`);
await setFile('fp', '#payment-receipt-input', `${TD}/payments/pay1_wrong_receiver.png`); await sleep(1200);
await inF('fp', `d.querySelector('[data-testid=read-receipt-btn]').click();`);
for (let i = 0; i < 160; i++) { if (await ev(`F('fp').document.querySelector('#receipt-amount')?.value`)) break; await sleep(250); }
{ const v = {}; for (const id of ['fb', 'fe', 'ff', 'fg', 'fd', 'fm', 'fc']) v[id] = await verdict(id); console.log('verdicts', JSON.stringify(v)); }
console.log('receipt amount', await ev(`F('fp').document.querySelector('#receipt-amount')?.value`));
const top = (id, sel, off) => inF(id, `const el = d.querySelector('${sel}'); if (el) w.scrollTo(0, el.getBoundingClientRect().top + w.scrollY - ${off});`);
await top('fp', '#receipt-amount', 260);

if (PROBE) {
  fs.mkdirSync(`${S}/probe2`, { recursive: true });
  await ev(`showNow('demo'); phoneIn()`); await sleep(900);
  let prev = 'fa';
  for (const id of ['fa', 'fb', 'fe', 'ff', 'fg', 'fd', 'fm', 'fc', 'fp']) {
    if (id !== prev) { await ev(`swap('${prev}','${id}')`); prev = id; }
    await sleep(700);
    const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 80, clip: { x: 180, y: 560, width: 720, height: 1130, scale: 0.5 } });
    fs.writeFileSync(`${S}/probe2/${id}.jpg`, Buffer.from(r.result.data, 'base64'));
  }
  console.log('probe saved'); process.exit(0);
}

// ---------- record ----------
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT);
for (const id of ['fe', 'ff', 'fg', 'fc']) await inF(id, `w.scrollTo(0, 0);`);
const frames = [];
on((m) => { if (m.method !== 'Page.screencastFrame') return;
  const f = `${OUT}/f${String(frames.length).padStart(5, '0')}.jpg`;
  fs.writeFile(f, Buffer.from(m.params.data, 'base64'), () => {});
  frames.push({ f, t: m.params.metadata.timestamp }); send('Page.screencastFrameAck', { sessionId: m.params.sessionId }); });
await send('Page.startScreencast', { format: 'jpeg', quality: 85, maxWidth: 1080, maxHeight: 1920, everyNthFrame: 1 });
await sleep(300);

const marks = []; const mark = (id, kind) => marks.push({ id, kind, t: Date.now() / 1000 });
const tapEl = (id, js) => ev(`tapAt('${id}', (() => { const d = F('${id}').document; return ${js}; })())`);
const cue = async (k, h) => { mark('cap', 'swap'); await ev(`cap(${JSON.stringify(k)}, ${JSON.stringify(h)})`); };
const go = async (from, to) => { mark(to, 'swap'); await ev(`swap('${from}','${to}')`); };
const smooth = (id, sel, off) => inF(id, `const el = d.querySelector('${sel}'); el && w.scrollTo({ top: el.getBoundingClientRect().top + w.scrollY - ${off}, behavior: 'smooth' });`);
const TOTAL = 43.6;
await ev(`bar(${TOTAL})`);

// 1. Hook: the "receive money" QR, then the STOP stamp on the beat drop
mark('hook', 'start'); await ev(`showNow('hook')`); await sleep(1500);
mark('stamp', 'stamp'); await ev('stamp()'); await sleep(2300);
// 2. Both sides
mark('sides', 'wipe'); await ev(`show('sides')`); await sleep(3600);
mark('how', 'wipe'); await ev(`show('how')`); await sleep(3900);
// 3. Real app, one scam after another
mark('demo', 'wipe'); await ev(`show('demo')`); await sleep(260);
await ev(`cap('Scam QR', 'It makes you pay.')`); await ev('phoneIn()'); await sleep(900);
mark('tap', 'tap'); await tapEl('fa', `[...d.querySelectorAll('button')].find(e => e.innerText.trim().startsWith("Sofa buyer's QR"))`);
await sleep(400); await go('fa', 'fb'); await sleep(2300);
await cue('Chat screenshot', 'Even Hinglish.'); await sleep(250); await go('fb', 'fe'); await sleep(1300);
await inF('fe', `w.scrollTo({ top: 120, behavior: 'smooth' });`); await sleep(1500);
await cue('Fake KYC SMS', 'Asks for OTP.'); await sleep(250); await go('fe', 'ff'); await sleep(2600);
await cue('When you get paid', 'Fake “paid” screenshot.'); await sleep(250); await go('ff', 'fg'); await sleep(1300);
await inF('fg', `w.scrollTo({ top: 170, behavior: 'smooth' });`); await sleep(1700);
await cue('Your language', 'English · <span class="dev">हिंदी · मराठी</span>'); await sleep(200); await go('fg', 'fb'); await sleep(700);
mark('tap', 'tap'); await tapEl('fb', `d.querySelector('[data-lang-option=hi]')`); await sleep(250); await go('fb', 'fd'); await sleep(1000);
mark('tap', 'tap'); await tapEl('fd', `d.querySelector('[data-lang-option=mr]')`); await sleep(250); await go('fd', 'fm'); await sleep(1100);
await cue('Genuine bill', 'Shows what it checked.'); await sleep(250); await go('fm', 'fc'); await sleep(1100);
await smooth('fc', '[data-testid=what-ruko-checked]', 40); await sleep(1900);
await top('fp', '#receipt-amount', 330);
await cue('Already paid?', 'Complaint, ready.'); await sleep(250); await go('fc', 'fp'); await sleep(1500);
await smooth('fp', '[data-testid=complaint-text]', 60); await sleep(1900);
// 4. Where it runs
mark('anywhere', 'wipe'); await ev(`show('anywhere')`); await sleep(3600);
// 5. Built at the sprint
mark('built', 'wipe'); await ev(`show('built')`); await sleep(2700);
// 6. End card
mark('end', 'wipe'); await ev(`show('end')`); await sleep(3600);

await send('Page.stopScreencast'); await sleep(600);
fs.writeFileSync(`${OUT}/list.json`, JSON.stringify(frames));
fs.writeFileSync(`${OUT}/marks.json`, JSON.stringify(marks));
console.log('frames', frames.length, 'seconds', (frames.at(-1).t - frames[0].t).toFixed(1));
process.exit(0);
