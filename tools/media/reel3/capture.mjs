// Captures sharp phone-size screenshots of the real Ruko app (real Gemini results) for the Remotion reel v3.
// Needs the local app on :3199 and headless Chrome on :9333. Output: Remotion public/ruko/*.jpg
import fs from 'fs';
import { connect } from '../video/cdp_lib.mjs';
const OUT = "/Users/sahil/Desktop/Sahil's Resume/LinkedIn_Content/Reels/feb_remotion_test/public/ruko";
const TD = '/Users/sahil/Desktop/Ruko/test_data';
fs.mkdirSync(OUT, { recursive: true });
const { send, ev } = await connect();
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2.5, mobile: true });
await send('Page.enable'); await send('DOM.enable');

const open = async (lang = 'en') => {
  await send('Page.navigate', { url: 'http://localhost:3199/' }); await sleep(1200);
  await ev(`localStorage.setItem('ruko_lang','${lang}')`);
  await send('Page.navigate', { url: 'http://localhost:3199/?t=' + Date.now() }); await sleep(2500);
};
const btn = (q) => `[...document.querySelectorAll('button')].find(e => e.innerText.trim().startsWith(${JSON.stringify(q)}))`;
const click = (expr) => ev(`(() => { const b = ${expr}; b && b.click(); return !!b; })()`);
const waitDone = async () => { for (let i = 0; i < 200; i++) { const st = await ev(`document.querySelector('[data-verdict]')?.dataset.explanationStatus`);
  if (st && st !== 'loading') return true; await sleep(250); } console.log('not done'); return false; };
const setFile = async (sel, file) => { const r = await send('Runtime.evaluate', { expression: `document.querySelector('${sel}')` });
  await send('DOM.setFileInputFiles', { files: [file], objectId: r.result.result.objectId }); };
const scrollTo = (sel, off) => ev(`(() => { const el = document.querySelector('${sel}'); if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - ${off}); })()`);
const shot = async (name) => { await sleep(500); const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 92 });
  fs.writeFileSync(`${OUT}/${name}.jpg`, Buffer.from(r.result.data, 'base64')); console.log('saved', name); };
const example = async (label) => { await click(btn('Try an example')); await sleep(500); await click(btn(label)); await waitDone(); await ev('window.scrollTo(0,0)'); };

await open(); await click(btn('Try an example')); await sleep(600); await shot('home');
await open(); await example("Sofa buyer's QR"); await shot('sofa');
await open(); await setFile('#upload-image-input', `${TD}/chat2_scam_hinglish.png`); await sleep(1500); await click(btn('Check before paying')); await waitDone(); await ev('window.scrollTo(0,0)'); await shot('chat');
await open(); await example('Fake KYC message'); await shot('kyc');
await open(); await setFile('#upload-image-input', `${TD}/payments/pay2_pending.png`); await sleep(1500); await click(btn('Check before paying')); await waitDone(); await ev('window.scrollTo(0,0)'); await shot('paid');
for (const [lang, name] of [['hi', 'sofa_hi'], ['mr', 'sofa_mr']]) {
  await open(lang); await click(`[...document.querySelectorAll('button')].find(e => /उदाहरण/.test(e.innerText))`); await sleep(500);
  await click(`[...document.querySelectorAll('button')].find(e => /सोफ/.test(e.innerText))`); await waitDone(); await ev('window.scrollTo(0,0)'); await shot(name);
}
await open(); await example('Shop bill'); await shot('shop'); await scrollTo('[data-testid=what-ruko-checked]', 120); await shot('shop_checks');
await open(); await click(btn('I already paid')); await sleep(800);
await setFile('#payment-receipt-input', `${TD}/payments/pay1_wrong_receiver.png`); await sleep(1200);
await click(`document.querySelector('[data-testid=read-receipt-btn]')`);
for (let i = 0; i < 160; i++) { if (await ev(`document.querySelector('#receipt-amount')?.value`)) break; await sleep(250); }
await scrollTo('#receipt-amount', 160); await shot('paid_fields'); await scrollTo('[data-testid=complaint-text]', 100); await shot('complaint');
await open(); await click(`document.querySelector('header button')`); await sleep(700); await click(`document.querySelector('[data-screen-tab=developers]')`); await sleep(1500); await shot('api');
await send('Emulation.clearDeviceMetricsOverride');
process.exit(0);
