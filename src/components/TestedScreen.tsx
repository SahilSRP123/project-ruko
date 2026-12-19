import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  FileSpreadsheet,
  Play,
  Repeat,
  ShieldOff,
  Square,
  XCircle,
} from 'lucide-react';
import {
  computeTestTotals,
  parseCsvTestCases,
  scoreTestResult,
  type CsvTestCase,
  type CsvTestResult,
} from '../lib/csvTestRunner';
import { EXAMPLE_REQUESTS } from '../lib/examples';
import type { Language } from '../lib/i18n';
import { INFO_PAGES_COPY } from '../lib/infoPages';
import { decodeQrFromFile } from '../lib/qrDecoder';
import { createQrImageFile } from '../lib/qrGenerator';
import { evaluateRequest } from '../lib/rules';
import type {
  CheckApiError,
  CheckApiResponse,
  MessageAnalysis,
  ParsedQr,
  VerdictCode,
} from '../lib/types';

interface TestedScreenProps {
  language: Language;
  onBackToCheck: () => void;
}

interface SofaConsistencyRun {
  runIndex: number;
  verdict: VerdictCode;
  ruleId: string;
  seconds: number;
  model: string;
}

interface UnavailableSimResult {
  verdict: VerdictCode;
  ruleId: string;
  seconds: number;
  passed: boolean;
}

// Numbers from the last full run (docs/SCORECARD.md). Update them when the scorecard changes.
const LAST_RUN: Record<'en' | 'hi' | 'mr', { heading: string; meta: string; note: string; tiles: [string, string][] }> = {
  en: {
    heading: 'Last full run',
    meta: '19 Dec 2026 · Gemini 4 Neon · rules v1.4 · 57 made-up test cases',
    note: 'The one case that differed was stricter: STOP where BE CAREFUL was expected. Run it yourself below with the CSV files from the repo.',
    tiles: [['33/33', 'scams caught'], ['0/24', 'genuine messages flagged'], ['5/5', 'same answer, same input'], ['5.4 s', 'median time to verdict']],
  },
  hi: {
    heading: 'पिछला पूरा टेस्ट',
    meta: '19 दिसंबर 2026 · Gemini 4 Neon · नियम v1.4 · 57 बनाए गए टेस्ट केस',
    note: 'जो एक केस अलग आया, वह ज़्यादा सख़्त था: BE CAREFUL की जगह STOP। नीचे रिपो की CSV फ़ाइलों से ख़ुद चलाकर देखें।',
    tiles: [['33/33', 'ठगी पकड़ी गई'], ['0/24', 'असली संदेश ग़लत पकड़े'], ['5/5', 'एक इनपुट, एक जवाब'], ['5.4 s', 'फ़ैसले तक का समय (मीडियन)']],
  },
  mr: {
    heading: 'मागची पूर्ण चाचणी',
    meta: '19 डिसेंबर 2026 · Gemini 4 Neon · नियम v1.4 · 57 तयार केलेल्या चाचण्या',
    note: 'जी एक केस वेगळी आली, ती जास्त कडक होती: BE CAREFUL ऐवजी STOP. खाली रिपोमधील CSV फाइल्स वापरून स्वतः चालवून पाहा.',
    tiles: [['33/33', 'फसवणूक पकडली'], ['0/24', 'खरे संदेश चुकीने पकडले'], ['5/5', 'एक इनपुट, एक उत्तर'], ['5.4 s', 'निकालापर्यंतचा वेळ (मीडियन)']],
  },
};

const TESTED_COPY: Record<
  Language,
  {
    title: string;
    subtitle: string;
    uploadMessagesLabel: string;
    uploadToughLabel: string;
    rowsLoaded: (n: number) => string;
    noFile: string;
    runAllButton: string;
    runningLabel: (done: number, total: number) => string;
    stopButton: string;
    scamsCaught: string;
    scamsMissed: string;
    genuineFlagged: string;
    averageTime: string;
    extraChecksHeading: string;
    sofa5Button: string;
    sofa5Running: string;
    sofa5AllMatch: string;
    sofa5Mismatch: string;
    simUnavailableButton: string;
    simUnavailableRunning: string;
    simUnavailablePass: string;
    simUnavailableFail: string;
    colMessage: string;
    colExpected: string;
    colActual: string;
    colRule: string;
    colSeconds: string;
    colStatus: string;
    passLabel: string;
    failLabel: string;
    mustNeverFailLabel: string;
  }
> = {
  en: {
    title: 'Tested',
    subtitle:
      'Upload messages.csv and tough_cases.csv to run every row through the exact real check pipeline (real Gemini calls and fixed rules, no shortcuts).',
    uploadMessagesLabel: 'messages.csv',
    uploadToughLabel: 'tough_cases.csv',
    rowsLoaded: (n) => `${n} rows loaded`,
    noFile: 'No file selected',
    runAllButton: 'Run all uploaded rows',
    runningLabel: (done, total) => `Running ${done} of ${total}...`,
    stopButton: 'Stop run',
    scamsCaught: 'Scams caught',
    scamsMissed: 'Scams missed',
    genuineFlagged: 'Genuine wrongly flagged',
    averageTime: 'Average time',
    extraChecksHeading: 'Extra checks',
    sofa5Button: 'Run Sofa example 5 times',
    sofa5Running: 'Running Sofa example 5 times...',
    sofa5AllMatch: 'All 5 results match',
    sofa5Mismatch: 'Results did not all match',
    simUnavailableButton: 'Simulate Gemini unavailable',
    simUnavailableRunning: 'Testing unavailable fallback...',
    simUnavailablePass: 'PASS — returned COULD NOT CHECK THIS (never NO WARNING SIGNS FOUND)',
    simUnavailableFail: 'FAIL — unexpected verdict when Gemini was unavailable',
    colMessage: 'Message',
    colExpected: 'Expected',
    colActual: "Ruko's result",
    colRule: 'Rule',
    colSeconds: 'Seconds',
    colStatus: 'Result',
    passLabel: 'Correct',
    failLabel: 'Wrong',
    mustNeverFailLabel: 'FAIL (must_never_be matched)',
  },
  hi: {
    title: 'जाँच रिपोर्ट',
    subtitle:
      'messages.csv और tough_cases.csv अपलोड करें ताकि हर पंक्ति असली जाँच पाइपलाइन (असली Gemini कॉल और तय नियमों) से गुज़रे।',
    uploadMessagesLabel: 'messages.csv',
    uploadToughLabel: 'tough_cases.csv',
    rowsLoaded: (n) => `${n} पंक्तियाँ लोड हुईं`,
    noFile: 'कोई फ़ाइल नहीं चुनी गई',
    runAllButton: 'सभी अपलोड पंक्तियाँ चलाएँ',
    runningLabel: (done, total) => `${total} में से ${done} चल रही हैं...`,
    stopButton: 'रोकें',
    scamsCaught: 'पकड़े गए ठगी संदेश',
    scamsMissed: 'छूटे हुए ठगी संदेश',
    genuineFlagged: 'गलत फ़्लैग हुए सही संदेश',
    averageTime: 'औसत समय',
    extraChecksHeading: 'अतिरिक्त जाँच',
    sofa5Button: 'सोफ़ा उदाहरण 5 बार चलाएँ',
    sofa5Running: 'सोफ़ा उदाहरण 5 बार चल रहा है...',
    sofa5AllMatch: 'सभी 5 नतीजे एक समान हैं',
    sofa5Mismatch: 'सभी 5 नतीजे एक जैसे नहीं थे',
    simUnavailableButton: 'Gemini अनुपलब्ध होने की जाँच',
    simUnavailableRunning: 'अनुपलब्ध स्थिति जाँची जा रही है...',
    simUnavailablePass: 'पास — COULD NOT CHECK THIS मिला (NO WARNING SIGNS FOUND नहीं)',
    simUnavailableFail: 'फ़ेल — Gemini अनुपलब्ध होने पर गलत नतीजा मिला',
    colMessage: 'संदेश',
    colExpected: 'अपेक्षित',
    colActual: 'रुको का नतीजा',
    colRule: 'नियम',
    colSeconds: 'सेकंड',
    colStatus: 'सही / गलत',
    passLabel: 'सही',
    failLabel: 'गलत',
    mustNeverFailLabel: 'फ़ेल (must_never_be मिला)',
  },
  mr: {
    title: 'चाचणी',
    subtitle:
      'messages.csv आणि tough_cases.csv अपलोड करा म्हणजे प्रत्येक ओळ प्रत्यक्ष तपासणी पाइपलाइनमधून (खऱ्या Gemini कॉल आणि ठराविक नियमांमधून) जाईल.',
    uploadMessagesLabel: 'messages.csv',
    uploadToughLabel: 'tough_cases.csv',
    rowsLoaded: (n) => `${n} ओळी लोड झाल्या`,
    noFile: 'फाइल निवडलेली नाही',
    runAllButton: 'सर्व अपलोड केलेल्या ओळी चालवा',
    runningLabel: (done, total) => `${total} पैकी ${done} सुरू आहेत...`,
    stopButton: 'थांबवा',
    scamsCaught: 'पकडलेले फसवे संदेश',
    scamsMissed: 'सुटलेले फसवे संदेश',
    genuineFlagged: 'चुकीने ध्वजांकित खरे संदेश',
    averageTime: 'सरासरी वेळ',
    extraChecksHeading: 'अतिरिक्त चाचण्या',
    sofa5Button: 'सोफा उदाहरण 5 वेळा चालवा',
    sofa5Running: 'सोफा उदाहरण 5 वेळा सुरू आहे...',
    sofa5AllMatch: 'सर्व 5 निकाल एकसारखे आहेत',
    sofa5Mismatch: 'सर्व 5 निकाल सारखे नव्हते',
    simUnavailableButton: 'Gemini अनुपलब्ध चाचणी',
    simUnavailableRunning: 'अनुपलब्ध स्थिती तपासत आहे...',
    simUnavailablePass: 'पास — COULD NOT CHECK THIS आले (NO WARNING SIGNS FOUND नाही)',
    simUnavailableFail: 'फेल — Gemini अनुपलब्ध असताना चुकीचा निकाल आला',
    colMessage: 'संदेश',
    colExpected: 'अपेक्षित',
    colActual: 'रुकोचा निकाल',
    colRule: 'नियम',
    colSeconds: 'सेकंद',
    colStatus: 'बरोबर / चूक',
    passLabel: 'बरोबर',
    failLabel: 'चूक',
    mustNeverFailLabel: 'फेल (must_never_be जुळले)',
  },
};

async function runRealCheckPipeline(params: {
  message: string;
  qrPayload?: string;
  simulateUnavailable?: boolean;
}): Promise<{ verdict: VerdictCode; ruleId: string; seconds: number; model: string }> {
  const start = performance.now();
  let qrProvided = false;
  let qr: ParsedQr | null = null;
  let qrUnreadable = false;

  if (params.qrPayload) {
    qrProvided = true;
    try {
      const qrFile = await createQrImageFile(params.qrPayload, 'test-qr.png');
      const decoded = await decodeQrFromFile(qrFile);
      if (decoded) {
        qr = decoded;
      } else {
        qrUnreadable = true;
      }
    } catch {
      qrUnreadable = true;
    }
  }

  const trimmedMessage = params.message.trim();
  const messageProvided = trimmedMessage.length > 0;
  let analysis: MessageAnalysis | null = null;
  let analysisFailed = false;
  let model = 'rules-only';

  if (messageProvided) {
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (params.simulateUnavailable) {
        headers['X-Ruko-Simulate-Unavailable'] = '1';
      }
      const response = await fetch('/api/analyze-message', {
        method: 'POST',
        headers,
        body: JSON.stringify({ message: trimmedMessage }),
      });
      const data = (await response.json()) as CheckApiResponse | CheckApiError;
      if (response.ok && data.ok) {
        analysis = data.analysis;
        model = data.model;
      } else {
        analysisFailed = true;
        model = params.simulateUnavailable ? 'unavailable (simulated)' : 'failed';
      }
    } catch {
      analysisFailed = true;
      model = 'network-error';
    }
  }

  const evaluated = evaluateRequest({
    qrProvided,
    qr,
    qrUnreadable,
    messageProvided,
    analysis,
    analysisFailed,
  });

  const seconds = (performance.now() - start) / 1000;
  return {
    verdict: evaluated.verdict,
    ruleId: evaluated.ruleId,
    seconds,
    model,
  };
}

export function TestedScreen({ language, onBackToCheck }: TestedScreenProps) {
  const copy = TESTED_COPY[language];
  const backLabel = INFO_PAGES_COPY[language].backToCheck;

  const [messagesCases, setMessagesCases] = useState<CsvTestCase[]>([]);
  const [messagesFileName, setMessagesFileName] = useState<string | null>(null);
  const [toughCases, setToughCases] = useState<CsvTestCase[]>([]);
  const [toughFileName, setToughFileName] = useState<string | null>(null);

  const [results, setResults] = useState<CsvTestResult[]>([]);
  const [isRunningCsv, setIsRunningCsv] = useState(false);

  const [sofaRuns, setSofaRuns] = useState<SofaConsistencyRun[]>([]);
  const [isRunningSofa, setIsRunningSofa] = useState(false);

  const [unavailableResult, setUnavailableResult] = useState<UnavailableSimResult | null>(null);
  const [isRunningUnavailable, setIsRunningUnavailable] = useState(false);

  const abortCsvRef = useRef(false);
  const messagesInputRef = useRef<HTMLInputElement>(null);
  const toughInputRef = useRef<HTMLInputElement>(null);

  const allCases = useMemo(
    () => [...messagesCases, ...toughCases],
    [messagesCases, toughCases]
  );
  const totals = useMemo(() => computeTestTotals(results), [results]);

  const handleLoadCsv = async (file: File, kind: 'messages' | 'tough') => {
    const text = await file.text();
    const parsed = parseCsvTestCases(text, file.name);
    if (kind === 'messages') {
      setMessagesCases(parsed);
      setMessagesFileName(file.name);
    } else {
      setToughCases(parsed);
      setToughFileName(file.name);
    }
  };

  const handleRunCsv = async () => {
    if (isRunningCsv || allCases.length === 0) return;
    abortCsvRef.current = false;
    setIsRunningCsv(true);
    setResults([]);

    for (const testCase of allCases) {
      if (abortCsvRef.current) break;
      const run = await runRealCheckPipeline({
        message: testCase.message,
        qrPayload: testCase.qrPayload || undefined,
      });
      const scored = scoreTestResult(
        testCase,
        run.verdict,
        run.ruleId,
        run.seconds,
        run.model
      );
      setResults((prev) => [...prev, scored]);
    }

    setIsRunningCsv(false);
  };

  const handleRunSofa5 = async () => {
    if (isRunningSofa) return;
    const sofa = EXAMPLE_REQUESTS.find((e) => e.id === 'sofa-buyer-qr') ?? EXAMPLE_REQUESTS[0];
    setIsRunningSofa(true);
    setSofaRuns([]);

    for (let i = 1; i <= 5; i += 1) {
      const run = await runRealCheckPipeline({
        message: sofa.message,
        qrPayload: sofa.qrPayload,
      });
      setSofaRuns((prev) => [
        ...prev,
        {
          runIndex: i,
          verdict: run.verdict,
          ruleId: run.ruleId,
          seconds: run.seconds,
          model: run.model,
        },
      ]);
    }
    setIsRunningSofa(false);
  };

  const handleSimulateUnavailable = async () => {
    if (isRunningUnavailable) return;
    setIsRunningUnavailable(true);
    setUnavailableResult(null);

    const run = await runRealCheckPipeline({
      message: 'Your KYC has expired. Share the OTP to keep your account active.',
      simulateUnavailable: true,
    });
    setUnavailableResult({
      verdict: run.verdict,
      ruleId: run.ruleId,
      seconds: run.seconds,
      passed: run.verdict === 'COULD NOT CHECK THIS',
    });
    setIsRunningUnavailable(false);
  };

  const sofaAllMatch =
    sofaRuns.length === 5 &&
    sofaRuns.every(
      (r) => r.verdict === sofaRuns[0].verdict && r.ruleId === sofaRuns[0].ruleId
    );

  return (
    <div data-screen="tested" className="mx-auto w-full max-w-3xl space-y-6">
      <div className="space-y-3">
        <button
          type="button"
          onClick={onBackToCheck}
          aria-label={backLabel}
          className="inline-flex min-h-[48px] items-center gap-1.5 text-base font-semibold text-neutral-700 hover:text-neutral-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 whitespace-nowrap"
        >
          <ArrowLeft className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{backLabel}</span>
        </button>

        <h1 className="text-3xl font-extrabold tracking-tight text-neutral-950 text-balance">
          {copy.title}
        </h1>
        <p className="text-base leading-relaxed text-neutral-700">{copy.subtitle}</p>
      </div>

      {/* Last full run, from docs/SCORECARD.md, so the page is never just zeros */}
      <section
        aria-label={LAST_RUN[language].heading}
        data-testid="tested-last-run"
        className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-3"
      >
        <h2 className="text-lg font-bold text-neutral-950">{LAST_RUN[language].heading}</h2>
        <p className="text-sm text-neutral-600">{LAST_RUN[language].meta}</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {LAST_RUN[language].tiles.map(([value, label]) => (
            <div key={label} className="rounded-xl bg-neutral-50 p-3">
              <p className="font-mono text-2xl font-extrabold tabular-nums text-neutral-950">{value}</p>
              <p className="mt-0.5 text-sm font-medium leading-snug text-neutral-700">{label}</p>
            </div>
          ))}
        </div>
        <p className="text-sm text-neutral-600">{LAST_RUN[language].note}</p>
      </section>

      {/* Totals of this run (only once rows have run) */}
      {results.length > 0 && (
      <section
        aria-label="Test totals"
        data-testid="tested-totals"
        className="grid grid-cols-2 gap-3 sm:grid-cols-4"
      >
        <div className="rounded-2xl border border-neutral-200 bg-white p-4">
          <p className="text-sm font-medium text-neutral-600">{copy.scamsCaught}</p>
          <p
            data-testid="total-scams-caught"
            className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-neutral-950"
          >
            {totals.scamsCaught}
          </p>
        </div>
        <div className="rounded-2xl border border-neutral-200 bg-white p-4">
          <p className="text-sm font-medium text-neutral-600">{copy.scamsMissed}</p>
          <p
            data-testid="total-scams-missed"
            className={`mt-1 font-mono text-2xl font-extrabold tabular-nums ${
              totals.scamsMissed > 0 ? 'text-red-700' : 'text-neutral-950'
            }`}
          >
            {totals.scamsMissed}
          </p>
        </div>
        <div className="rounded-2xl border border-neutral-200 bg-white p-4">
          <p className="text-sm font-medium text-neutral-600">{copy.genuineFlagged}</p>
          <p
            data-testid="total-genuine-flagged"
            className={`mt-1 font-mono text-2xl font-extrabold tabular-nums ${
              totals.genuineWronglyFlagged > 0 ? 'text-amber-800' : 'text-neutral-950'
            }`}
          >
            {totals.genuineWronglyFlagged}
          </p>
        </div>
        <div className="rounded-2xl border border-neutral-200 bg-white p-4">
          <p className="text-sm font-medium text-neutral-600">{copy.averageTime}</p>
          <p
            data-testid="total-average-time"
            className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-neutral-950"
          >
            {totals.averageSeconds.toFixed(1)}s
          </p>
        </div>
      </section>
      )}

      {/* CSV uploaders */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <input
              ref={messagesInputRef}
              id="csv-messages-input"
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              aria-hidden="true"
              tabIndex={-1}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleLoadCsv(file, 'messages');
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => messagesInputRef.current?.click()}
              aria-label={`Upload ${copy.uploadMessagesLabel}`}
              className="flex min-h-[76px] w-full flex-col items-start justify-center gap-1 rounded-xl border border-dashed border-neutral-300 bg-neutral-50 px-4 py-3 text-left transition-colors hover:bg-neutral-100"
            >
              <span className="flex items-center gap-2 text-base font-bold text-neutral-950">
                <FileSpreadsheet className="h-5 w-5 shrink-0" aria-hidden="true" />
                {copy.uploadMessagesLabel}
              </span>
              <span className="text-sm text-neutral-600">
                {messagesFileName
                  ? `${messagesFileName} · ${copy.rowsLoaded(messagesCases.length)}`
                  : copy.noFile}
              </span>
            </button>
          </div>

          <div>
            <input
              ref={toughInputRef}
              id="csv-tough-input"
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              aria-hidden="true"
              tabIndex={-1}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleLoadCsv(file, 'tough');
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => toughInputRef.current?.click()}
              aria-label={`Upload ${copy.uploadToughLabel}`}
              className="flex min-h-[76px] w-full flex-col items-start justify-center gap-1 rounded-xl border border-dashed border-neutral-300 bg-neutral-50 px-4 py-3 text-left transition-colors hover:bg-neutral-100"
            >
              <span className="flex items-center gap-2 text-base font-bold text-neutral-950">
                <FileSpreadsheet className="h-5 w-5 shrink-0" aria-hidden="true" />
                {copy.uploadToughLabel}
              </span>
              <span className="text-sm text-neutral-600">
                {toughFileName
                  ? `${toughFileName} · ${copy.rowsLoaded(toughCases.length)}`
                  : copy.noFile}
              </span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={isRunningCsv || allCases.length === 0}
            data-testid="run-csv-btn"
            onClick={() => void handleRunCsv()}
            aria-label={copy.runAllButton}
            className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-neutral-950 px-5 py-3 text-base font-bold text-white transition-colors hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Play className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {isRunningCsv
                ? copy.runningLabel(results.length, allCases.length)
                : `${copy.runAllButton}${allCases.length > 0 ? ` (${allCases.length})` : ''}`}
            </span>
          </button>

          {isRunningCsv && (
            <button
              type="button"
              onClick={() => {
                abortCsvRef.current = true;
              }}
              aria-label={copy.stopButton}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-2 text-base font-semibold text-red-900 hover:bg-red-100"
            >
              <Square className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{copy.stopButton}</span>
            </button>
          )}
        </div>
      </section>

      {/* CSV Results */}
      {results.length > 0 && (
        <section className="rounded-2xl border border-neutral-200 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-neutral-200 bg-neutral-50 text-neutral-700">
                <tr>
                  <th className="px-4 py-3 font-bold">{copy.colMessage}</th>
                  <th className="px-3 py-3 font-bold">{copy.colExpected}</th>
                  <th className="px-3 py-3 font-bold">{copy.colActual}</th>
                  <th className="px-3 py-3 font-bold">{copy.colRule}</th>
                  <th className="px-3 py-3 font-bold">{copy.colSeconds}</th>
                  <th className="px-3 py-3 font-bold">{copy.colStatus}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {results.map((r, idx) => (
                  <tr
                    key={`${r.testCase.sourceFile}-${r.testCase.rowIndex}-${idx}`}
                    data-testid="csv-result-row"
                    data-must-never-violation={r.mustNeverViolation ? 'true' : 'false'}
                    className={
                      r.mustNeverViolation
                        ? 'bg-red-100 text-red-950'
                        : r.correct
                          ? 'bg-white'
                          : 'bg-amber-50/70'
                    }
                  >
                    <td className="max-w-xs px-4 py-3 align-top break-words">
                      <p className="font-medium text-neutral-950">
                        {r.testCase.message || r.testCase.qrPayload}
                      </p>
                      {r.testCase.mustNeverBeRaw && (
                        <p className="mt-1 text-xs font-semibold text-red-800">
                          must_never_be: {r.testCase.mustNeverBeRaw}
                        </p>
                      )}
                    </td>
                    <td className="px-3 py-3 align-top font-semibold whitespace-nowrap">
                      {r.testCase.expectedRaw || '—'}
                    </td>
                    <td className="px-3 py-3 align-top font-bold whitespace-nowrap">
                      {r.actualVerdict}
                    </td>
                    <td className="px-3 py-3 align-top font-mono whitespace-nowrap">
                      {r.ruleId}
                    </td>
                    <td className="px-3 py-3 align-top font-mono tabular-nums whitespace-nowrap">
                      {r.seconds.toFixed(1)}s
                    </td>
                    <td className="px-3 py-3 align-top font-bold whitespace-nowrap">
                      {r.mustNeverViolation ? (
                        <span className="inline-flex items-center gap-1 text-red-900">
                          <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                          {copy.mustNeverFailLabel}
                        </span>
                      ) : r.correct ? (
                        <span className="inline-flex items-center gap-1 text-neutral-900">
                          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                          {copy.passLabel}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-red-800">
                          <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                          {copy.failLabel}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Two extra checks */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-5">
        <h2 className="text-lg font-bold text-neutral-950">{copy.extraChecksHeading}</h2>

        {/* Extra check 1: Sofa x5 */}
        <div className="space-y-3 border-b border-neutral-200 pb-5">
          <button
            type="button"
            disabled={isRunningSofa}
            data-testid="run-sofa-5-btn"
            onClick={() => void handleRunSofa5()}
            aria-label={copy.sofa5Button}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 py-3 text-base font-bold text-neutral-950 hover:bg-neutral-50 disabled:opacity-60 sm:w-auto"
          >
            <Repeat className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{isRunningSofa ? copy.sofa5Running : copy.sofa5Button}</span>
          </button>

          {sofaRuns.length > 0 && (
            <div data-testid="sofa-5-results" className="space-y-2">
              {sofaRuns.length === 5 && (
                <p
                  data-testid="sofa-5-summary"
                  className={`text-base font-bold ${
                    sofaAllMatch ? 'text-neutral-950' : 'text-red-800'
                  }`}
                >
                  {sofaAllMatch ? copy.sofa5AllMatch : copy.sofa5Mismatch} (
                  {sofaRuns[0].verdict}, Rule {sofaRuns[0].ruleId})
                </p>
              )}
              <ul className="divide-y divide-neutral-100 rounded-xl border border-neutral-200 bg-neutral-50 px-4 text-sm">
                {sofaRuns.map((run) => (
                  <li
                    key={run.runIndex}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                  >
                    <span className="font-mono font-semibold text-neutral-700">
                      #{run.runIndex}
                    </span>
                    <span className="font-bold text-neutral-950">{run.verdict}</span>
                    <span className="font-mono text-neutral-700">Rule {run.ruleId}</span>
                    <span className="font-mono tabular-nums text-neutral-600">
                      {run.seconds.toFixed(1)}s
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Extra check 2: Simulate Gemini unavailable */}
        <div className="space-y-3">
          <button
            type="button"
            disabled={isRunningUnavailable}
            data-testid="sim-unavailable-btn"
            onClick={() => void handleSimulateUnavailable()}
            aria-label={copy.simUnavailableButton}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 py-3 text-base font-bold text-neutral-950 hover:bg-neutral-50 disabled:opacity-60 sm:w-auto"
          >
            <ShieldOff className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>
              {isRunningUnavailable ? copy.simUnavailableRunning : copy.simUnavailableButton}
            </span>
          </button>

          {unavailableResult && (
            <div
              data-testid="sim-unavailable-result"
              className={`rounded-xl border p-4 text-base font-semibold ${
                unavailableResult.passed
                  ? 'border-neutral-300 bg-neutral-50 text-neutral-950'
                  : 'border-red-300 bg-red-100 text-red-950'
              }`}
            >
              <p>
                {unavailableResult.passed
                  ? copy.simUnavailablePass
                  : copy.simUnavailableFail}
              </p>
              <p className="mt-1 font-mono text-sm text-neutral-700">
                {unavailableResult.verdict} · Rule {unavailableResult.ruleId} ·{' '}
                {unavailableResult.seconds.toFixed(1)}s
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
