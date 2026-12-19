import React, { useState } from 'react';
import { ArrowLeft, Code2, Play } from 'lucide-react';
import type { Language } from '../lib/i18n';
import { INFO_PAGES_COPY } from '../lib/infoPages';
import { RULES_VERSION } from '../lib/rules';

interface DevelopersScreenProps {
  language: Language;
  onBackToCheck: () => void;
}

const SOFA_QR = 'upi://pay?pa=sofa.buyer@testbank&pn=Rahul&am=8000&cu=INR';

const INTRO: Record<Language, string> = {
  en: 'Marketplaces, payment apps and chat apps can call Ruko before the user pays. Same rules as this app. Nothing is stored.',
  hi: 'मार्केटप्लेस, पेमेंट ऐप और चैट ऐप भुगतान से पहले Ruko को कॉल कर सकते हैं। इसी ऐप जैसे नियम। कुछ भी सेव नहीं होता।',
  mr: 'मार्केटप्लेस, पेमेंट अ‍ॅप आणि चॅट अ‍ॅप पैसे देण्याआधी Ruko ला कॉल करू शकतात. याच अ‍ॅपसारखे नियम. काहीही साठवले जात नाही.',
};

function CodeBlock({ code }: { code: string }) {
  return (
    <pre className="overflow-x-auto rounded-xl bg-neutral-950 p-4 text-sm leading-relaxed text-neutral-100">
      <code>{code}</code>
    </pre>
  );
}

export function DevelopersScreen({ language, onBackToCheck }: DevelopersScreenProps) {
  const copy = INFO_PAGES_COPY[language];
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const [qrInput, setQrInput] = useState(SOFA_QR);
  const [claim, setClaim] = useState<'receive_money' | 'none'>('receive_money');
  const [output, setOutput] = useState('');
  const [busy, setBusy] = useState(false);

  const tryIt = async () => {
    setBusy(true);
    setOutput('');
    try {
      const res = await fetch('/api/v1/qr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ qr: qrInput, claim }),
      });
      setOutput(JSON.stringify(await res.json(), null, 2));
    } catch {
      setOutput('{"result": "COULD NOT CHECK THIS", "reason": "Network error"}');
    } finally {
      setBusy(false);
    }
  };

  const qrCurl = `curl -X POST ${origin}/api/v1/qr \\
  -H "Content-Type: application/json" \\
  -d '{"qr": "${SOFA_QR}", "claim": "receive_money"}'`;
  const checkCurl = `curl -X POST ${origin}/api/v1/check \\
  -H "Content-Type: application/json" \\
  -d '{"message": "Scan this QR to receive Rs 8,000 for your sofa",
       "qr": "${SOFA_QR}", "lang": "hi"}'`;
  const fetchJs = `const res = await fetch("${origin}/api/v1/qr", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ qr: decodedQrText, claim: "receive_money" }),
});
const { result, reason } = await res.json();
if (result === "STOP") showWarningBeforePayButton(reason);`;
  const sample = `{
  "result": "STOP",
  "rule": "1",
  "rules_version": "${RULES_VERSION}",
  "reason": "Do not scan or pay.",
  "advice": "The message says you will receive money, but this QR code takes money out of your account. ...",
  "xray": { "type": "upi_pay", "payee_upi": "sofa.buyer@testbank", "payee_name": "Rahul",
            "amount": "8000", "note": "", "merchant_code": "", "person_not_shop": true,
            "signed": false, "autopay_repeats": "" },
  "already_paid": "Call 1930 or report at https://cybercrime.gov.in",
  "ms": 0.9
}`;

  return (
    <div data-screen="developers" className="mx-auto w-full max-w-3xl space-y-6">
      <div className="space-y-3">
        <button
          type="button"
          onClick={onBackToCheck}
          aria-label={copy.backToCheck}
          className="inline-flex min-h-[48px] items-center gap-1.5 text-base font-semibold text-neutral-700 hover:text-neutral-950"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{copy.backToCheck}</span>
        </button>
        <h1 className="flex items-center gap-2 text-3xl font-extrabold tracking-tight text-neutral-950">
          <Code2 className="h-7 w-7" aria-hidden="true" /> {copy.navLabels.developers}
        </h1>
        <p className="text-lg leading-relaxed text-neutral-700">{INTRO[language]}</p>
      </div>

      <section className="space-y-3 rounded-2xl border border-neutral-200 bg-white p-5">
        <h2 className="text-lg font-bold text-neutral-950">POST /api/v1/qr</h2>
        <p className="text-base text-neutral-700">
          QR X-ray only. Fixed rules in code, no AI call, answers in about a millisecond. Send the decoded QR
          text and, if you know it, what the chat claims (<code>receive_money</code>, <code>pay_money</code> or{' '}
          <code>none</code>).
        </p>
        <CodeBlock code={qrCurl} />
        <CodeBlock code={fetchJs} />
      </section>

      <section className="space-y-3 rounded-2xl border border-neutral-200 bg-white p-5">
        <h2 className="text-lg font-bold text-neutral-950">POST /api/v1/check</h2>
        <p className="text-base text-neutral-700">
          Full check: <code>message</code> text, a screenshot as <code>image</code>{' '}
          (<code>{'{"mimeType": "image/png", "base64Data": "..."}'}</code>, max 5 MB) and/or <code>qr</code>.
          Gemini reads the message; the same fixed rules decide; Gemini explains in <code>lang</code>{' '}
          (en, hi, mr) and can never change the result.
        </p>
        <CodeBlock code={checkCurl} />
      </section>

      <section className="space-y-3 rounded-2xl border border-neutral-200 bg-white p-5">
        <h2 className="text-lg font-bold text-neutral-950">Sample response</h2>
        <CodeBlock code={sample} />
        <ul className="list-disc space-y-1 pl-5 text-base text-neutral-700">
          <li>
            <code>result</code> is one of STOP, BE CAREFUL, COULD NOT CHECK THIS, NO WARNING SIGNS FOUND. It
            never says a payment is safe.
          </li>
          <li>Errors also return COULD NOT CHECK THIS with a reason. Limit: 30 requests a minute per IP.</li>
          <li>Inputs are checked in memory and never stored.</li>
        </ul>
      </section>

      <section className="space-y-3 rounded-2xl border-2 border-neutral-950 bg-white p-5">
        <h2 className="text-lg font-bold text-neutral-950">Try it live</h2>
        <label htmlFor="dev-qr" className="block text-sm font-semibold text-neutral-800">
          Decoded QR text
        </label>
        <textarea
          id="dev-qr"
          value={qrInput}
          onChange={(e) => setQrInput(e.target.value)}
          rows={2}
          className="w-full rounded-xl border border-neutral-300 p-3 font-mono text-sm"
        />
        <label className="flex min-h-[48px] items-center gap-2 text-base text-neutral-800">
          <input
            type="checkbox"
            checked={claim === 'receive_money'}
            onChange={(e) => setClaim(e.target.checked ? 'receive_money' : 'none')}
            className="h-5 w-5"
          />
          The chat says "you will receive money"
        </label>
        <button
          type="button"
          onClick={tryIt}
          disabled={busy || !qrInput.trim()}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-neutral-950 px-5 text-base font-semibold text-white disabled:opacity-50"
        >
          <Play className="h-4 w-4" aria-hidden="true" /> {busy ? 'Checking…' : 'Call /api/v1/qr'}
        </button>
        {output && <CodeBlock code={output} />}
      </section>
    </div>
  );
}
