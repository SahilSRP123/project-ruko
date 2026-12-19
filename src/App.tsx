import React, { useEffect, useRef, useState } from 'react';
import { Phone, ShieldAlert } from 'lucide-react';
import { ChatScreenshotCard } from './components/ChatScreenshotCard';
import { QrInputCard } from './components/QrInputCard';
import { ResultPanel, type ExplanationStatus } from './components/ResultPanel';
import { resolveEffectiveInputs, type ValidatedImagePayload } from './lib/chatInput';
import { EXAMPLE_REQUESTS, type ExampleRequest } from './lib/examples';
import { buildExplainXrayPayload } from './lib/explainPayload';
import { getRuleCopy, LANGUAGES, UI_STRINGS, type Language } from './lib/i18n';
import { prepareScreenshotForApi } from './lib/imagePrep';
import { decodeQrFromFile } from './lib/qrDecoder';
import { createQrImageFile } from './lib/qrGenerator';
import { evaluateRequest } from './lib/rules';
import type {
  CheckApiError,
  CheckApiResponse,
  ExplainApiError,
  ExplainApiResponse,
  MessageAnalysis,
  ParsedQr,
  RuleResult,
} from './lib/types';

type InputErrorCode = 'empty' | 'reading' | null;

export default function App() {
  const [language, setLanguage] = useState<Language>('en');

  const [qrPreviewUrl, setQrPreviewUrl] = useState<string | null>(null);
  const [qrFileName, setQrFileName] = useState<string | null>(null);
  const [qrData, setQrData] = useState<ParsedQr | null>(null);
  const [qrUnreadable, setQrUnreadable] = useState(false);
  const [isDecodingQr, setIsDecodingQr] = useState(false);

  const [chatPreviewUrl, setChatPreviewUrl] = useState<string | null>(null);
  const [chatFileName, setChatFileName] = useState<string | null>(null);
  const [chatFile, setChatFile] = useState<File | null>(null);
  const [chatDetectedQr, setChatDetectedQr] = useState<ParsedQr | null>(null);
  const [isScanningChatQr, setIsScanningChatQr] = useState(false);

  const [messageText, setMessageText] = useState('');
  const [inputErrorCode, setInputErrorCode] = useState<InputErrorCode>(null);

  const [isChecking, setIsChecking] = useState(false);
  const [result, setResult] = useState<RuleResult | null>(null);
  const [explanation, setExplanation] = useState<string | null>(null);
  const [explanationStatus, setExplanationStatus] = useState<ExplanationStatus>('idle');
  const [analysis, setAnalysis] = useState<MessageAnalysis | null>(null);
  const [analysisFailed, setAnalysisFailed] = useState(false);
  const [lastCheckedSnapshot, setLastCheckedSnapshot] = useState<{
    qrProvided: boolean;
    qrData: ParsedQr | null;
    qrUnreadable: boolean;
    messageProvided: boolean;
  } | null>(null);

  const resultContainerRef = useRef<HTMLDivElement>(null);
  const previewUrlRef = useRef<string | null>(null);
  const chatPreviewUrlRef = useRef<string | null>(null);
  const checkRequestIdRef = useRef(0);
  const explainRequestIdRef = useRef(0);
  const languageRef = useRef<Language>(language);

  const t = UI_STRINGS[language];

  useEffect(() => {
    languageRef.current = language;
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
      if (chatPreviewUrlRef.current) {
        URL.revokeObjectURL(chatPreviewUrlRef.current);
      }
    };
  }, []);

  const clearResultState = () => {
    explainRequestIdRef.current += 1;
    setResult(null);
    setExplanation(null);
    setExplanationStatus('idle');
    setAnalysis(null);
    setAnalysisFailed(false);
  };

  const fetchExplanation = async (
    evaluated: RuleResult,
    qr: ParsedQr | null,
    targetLang: Language
  ) => {
    const explainId = ++explainRequestIdRef.current;
    setExplanation(null);
    setExplanationStatus('loading');

    try {
      const response = await fetch('/api/explain-result', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language: targetLang,
          verdict: evaluated.verdict,
          ruleId: evaluated.ruleId,
          evidence: evaluated.evidence,
          xray: buildExplainXrayPayload(qr),
        }),
      });
      const data = (await response.json()) as ExplainApiResponse | ExplainApiError;
      if (explainRequestIdRef.current !== explainId) {
        return;
      }
      if (response.ok && data.ok && data.explanation) {
        setExplanation(data.explanation);
        setExplanationStatus('gemini');
      } else {
        setExplanation(getRuleCopy(evaluated.ruleId, targetLang).fallbackExplanation);
        setExplanationStatus('fallback');
      }
    } catch {
      if (explainRequestIdRef.current !== explainId) {
        return;
      }
      setExplanation(getRuleCopy(evaluated.ruleId, targetLang).fallbackExplanation);
      setExplanationStatus('fallback');
    }
  };

  const handleSelectLanguage = (nextLang: Language) => {
    if (nextLang === language) return;
    setLanguage(nextLang);
    languageRef.current = nextLang;
    if (result && !isChecking) {
      void fetchExplanation(result, lastCheckedSnapshot?.qrData ?? null, nextLang);
    }
  };

  const clearQr = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setQrPreviewUrl(null);
    setQrFileName(null);
    setQrData(null);
    setQrUnreadable(false);
    setIsDecodingQr(false);
  };

  const clearChatScreenshot = () => {
    if (chatPreviewUrlRef.current) {
      URL.revokeObjectURL(chatPreviewUrlRef.current);
      chatPreviewUrlRef.current = null;
    }
    setChatPreviewUrl(null);
    setChatFileName(null);
    setChatFile(null);
    setChatDetectedQr(null);
    setIsScanningChatQr(false);
  };

  const loadAndDecodeQrFile = async (
    file: File
  ): Promise<{ qr: ParsedQr | null; unreadable: boolean; aborted: boolean }> => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
    }
    const nextUrl = URL.createObjectURL(file);
    previewUrlRef.current = nextUrl;
    setQrPreviewUrl(nextUrl);
    setQrFileName(file.name);
    setQrData(null);
    setQrUnreadable(false);
    setIsDecodingQr(true);

    try {
      const decoded = await decodeQrFromFile(file);
      if (previewUrlRef.current !== nextUrl) {
        return { qr: null, unreadable: false, aborted: true };
      }
      if (decoded) {
        setQrData(decoded);
        setQrUnreadable(false);
        return { qr: decoded, unreadable: false, aborted: false };
      }
      setQrData(null);
      setQrUnreadable(true);
      return { qr: null, unreadable: true, aborted: false };
    } catch {
      if (previewUrlRef.current !== nextUrl) {
        return { qr: null, unreadable: false, aborted: true };
      }
      setQrData(null);
      setQrUnreadable(true);
      return { qr: null, unreadable: true, aborted: false };
    } finally {
      if (previewUrlRef.current === nextUrl) {
        setIsDecodingQr(false);
      }
    }
  };

  const handleSelectQrFile = async (file: File) => {
    setInputErrorCode(null);
    clearResultState();
    await loadAndDecodeQrFile(file);
  };

  const handleSelectChatScreenshot = async (file: File) => {
    setInputErrorCode(null);
    clearResultState();

    if (chatPreviewUrlRef.current) {
      URL.revokeObjectURL(chatPreviewUrlRef.current);
    }
    const nextUrl = URL.createObjectURL(file);
    chatPreviewUrlRef.current = nextUrl;
    setChatPreviewUrl(nextUrl);
    setChatFileName(file.name);
    setChatFile(file);
    setChatDetectedQr(null);
    setIsScanningChatQr(true);

    try {
      const decoded = await decodeQrFromFile(file);
      if (chatPreviewUrlRef.current !== nextUrl) {
        return;
      }
      setChatDetectedQr(decoded);
    } catch {
      if (chatPreviewUrlRef.current !== nextUrl) {
        return;
      }
      setChatDetectedQr(null);
    } finally {
      if (chatPreviewUrlRef.current === nextUrl) {
        setIsScanningChatQr(false);
      }
    }
  };

  const runCheck = async (params: {
    standaloneQrProvided: boolean;
    standaloneQr: ParsedQr | null;
    standaloneQrUnreadable: boolean;
    chatScreenshotFile: File | null;
    chatScreenshotQr: ParsedQr | null;
    message: string;
  }) => {
    const effective = resolveEffectiveInputs({
      standaloneQrProvided: params.standaloneQrProvided,
      standaloneQr: params.standaloneQr,
      standaloneQrUnreadable: params.standaloneQrUnreadable,
      chatScreenshotProvided: Boolean(params.chatScreenshotFile),
      chatScreenshotQr: params.chatScreenshotQr,
      pastedMessage: params.message,
    });

    const trimmedMessage = params.message.trim();
    const requestId = ++checkRequestIdRef.current;

    setIsChecking(true);
    clearResultState();

    let nextAnalysis: MessageAnalysis | null = null;
    let nextAnalysisFailed = false;

    if (effective.messageProvided) {
      try {
        let preparedImage: ValidatedImagePayload | undefined;
        if (params.chatScreenshotFile) {
          preparedImage = await prepareScreenshotForApi(params.chatScreenshotFile);
        }

        const response = await fetch('/api/analyze-message', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: trimmedMessage || undefined,
            image: preparedImage,
          }),
        });
        const data = (await response.json()) as CheckApiResponse | CheckApiError;
        if (response.ok && data.ok) {
          nextAnalysis = data.analysis;
        } else {
          nextAnalysisFailed = true;
        }
      } catch {
        nextAnalysisFailed = true;
      }
    }

    if (checkRequestIdRef.current !== requestId) {
      return;
    }

    const evaluated = evaluateRequest({
      qrProvided: effective.qrProvided,
      qr: effective.qr,
      qrUnreadable: effective.qrUnreadable,
      qrFromChatOrLink: Boolean(params.chatScreenshotQr),
      screenshotProvided: Boolean(params.chatScreenshotFile),
      messageProvided: effective.messageProvided,
      analysis: nextAnalysis,
      analysisFailed: nextAnalysisFailed,
    });

    setAnalysis(nextAnalysis);
    setAnalysisFailed(nextAnalysisFailed);
    setLastCheckedSnapshot({
      qrProvided: effective.qrProvided,
      qrData: effective.qr,
      qrUnreadable: effective.qrUnreadable,
      messageProvided: effective.messageProvided,
    });
    setResult(evaluated);
    setIsChecking(false);

    if (window.innerWidth < 1024) {
      window.setTimeout(() => {
        resultContainerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 50);
    }

    await fetchExplanation(evaluated, effective.qr, languageRef.current);
  };

  const handleCheck = async (event: React.FormEvent) => {
    event.preventDefault();
    setInputErrorCode(null);

    const trimmedMessage = messageText.trim();
    const standaloneQrProvided = Boolean(qrPreviewUrl);
    const hasChatScreenshot = Boolean(chatFile);
    const hasPastedMessage = trimmedMessage.length > 0;

    if (!standaloneQrProvided && !hasChatScreenshot && !hasPastedMessage) {
      setInputErrorCode('empty');
      return;
    }

    if (isDecodingQr || isScanningChatQr) {
      setInputErrorCode('reading');
      return;
    }

    await runCheck({
      standaloneQrProvided,
      standaloneQr: qrData,
      standaloneQrUnreadable: qrUnreadable,
      chatScreenshotFile: chatFile,
      chatScreenshotQr: chatDetectedQr,
      message: trimmedMessage,
    });
  };

  const handleRunExample = async (example: ExampleRequest) => {
    if (isChecking || isDecodingQr || isScanningChatQr) return;

    setInputErrorCode(null);
    clearResultState();
    clearChatScreenshot();
    setMessageText(example.message);

    let nextQrProvided = false;
    let nextQr: ParsedQr | null = null;
    let nextQrUnreadable = false;

    if (example.qrPayload) {
      nextQrProvided = true;
      try {
        const file = await createQrImageFile(
          example.qrPayload,
          example.qrFileName ?? `${example.id}.png`
        );
        const decoded = await loadAndDecodeQrFile(file);
        if (decoded.aborted) {
          return;
        }
        nextQr = decoded.qr;
        nextQrUnreadable = decoded.unreadable;
      } catch {
        clearQr();
        nextQr = null;
        nextQrUnreadable = true;
      }
    } else {
      clearQr();
    }

    await runCheck({
      standaloneQrProvided: nextQrProvided,
      standaloneQr: nextQr,
      standaloneQrUnreadable: nextQrUnreadable,
      chatScreenshotFile: null,
      chatScreenshotQr: null,
      message: example.message,
    });
  };

  const handleReset = () => {
    checkRequestIdRef.current += 1;
    clearQr();
    clearChatScreenshot();
    setMessageText('');
    setInputErrorCode(null);
    setIsChecking(false);
    clearResultState();
    setLastCheckedSnapshot(null);
  };

  const effectivePreview = resolveEffectiveInputs({
    standaloneQrProvided: Boolean(qrPreviewUrl),
    standaloneQr: qrData,
    standaloneQrUnreadable: qrUnreadable,
    chatScreenshotProvided: Boolean(chatFile),
    chatScreenshotQr: chatDetectedQr,
    pastedMessage: messageText,
  });

  const isBusy = isChecking || isDecodingQr || isScanningChatQr;
  const inputErrorText =
    inputErrorCode === 'empty'
      ? t.errorEmptyInput
      : inputErrorCode === 'reading'
        ? t.errorStillReading
        : null;

  return (
    <div className="flex min-h-[100svh] flex-col bg-[#f7f8fa] text-neutral-900">
      {/* Compact sticky top bar (56px, well under 15% of mobile viewport) */}
      <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <a
            href="/"
            className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-neutral-950 whitespace-nowrap shrink-0"
          >
            <ShieldAlert className="h-5 w-5 text-red-700" aria-hidden="true" />
            <span>{t.brandName}</span>
          </a>

          <a
            href="tel:1930"
            className="inline-flex min-h-[40px] items-center gap-1.5 text-[13px] font-semibold text-red-800 hover:text-red-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 whitespace-nowrap shrink-0 sm:text-base"
          >
            <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.helplineCta}</span>
          </a>
        </div>
      </header>

      {/* Top language switcher bar */}
      <div className="border-b border-neutral-200 bg-white">
        <nav
          aria-label={t.languageNavLabel}
          className="mx-auto flex max-w-5xl items-center gap-2 px-4 py-2.5 sm:px-6"
        >
          {LANGUAGES.map((item) => {
            const active = language === item.code;
            return (
              <button
                key={item.code}
                type="button"
                aria-pressed={active}
                data-lang-option={item.code}
                onClick={() => handleSelectLanguage(item.code)}
                className={`inline-flex min-h-[40px] items-center justify-center rounded-xl px-4 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-neutral-950 text-white'
                    : 'bg-neutral-100 text-neutral-800 hover:bg-neutral-200'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-6 sm:px-6 sm:py-10">
        <div className="mb-6 max-w-2xl space-y-2 sm:mb-8">
          <h1 className="text-3xl font-extrabold tracking-tight text-neutral-950 text-balance sm:text-4xl">
            {t.pageTitle}
          </h1>
          <p className="text-base leading-relaxed text-neutral-600 sm:text-lg">
            {t.pageSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
          {/* Input column */}
          <form onSubmit={handleCheck} className="space-y-5 lg:col-span-6">
            <QrInputCard
              language={language}
              qrPreviewUrl={qrPreviewUrl}
              qrFileName={qrFileName}
              qrData={qrData}
              qrUnreadable={qrUnreadable}
              isDecoding={isDecodingQr}
              onSelectFile={handleSelectQrFile}
              onClear={clearQr}
            />

            <ChatScreenshotCard
              language={language}
              previewUrl={chatPreviewUrl}
              fileName={chatFileName}
              detectedQr={chatDetectedQr}
              isScanningQr={isScanningChatQr}
              onSelectFile={handleSelectChatScreenshot}
              onClear={clearChatScreenshot}
            />

            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="message-input"
                  className="text-base font-semibold text-neutral-900"
                >
                  {t.messageSectionLabel}
                </label>
                {messageText.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMessageText('');
                      clearResultState();
                    }}
                    className="min-h-[36px] text-sm font-medium text-neutral-600 hover:text-neutral-950 whitespace-nowrap shrink-0"
                  >
                    {t.clearText}
                  </button>
                ) : (
                  <span className="text-sm text-neutral-500">{t.optional}</span>
                )}
              </div>

              <textarea
                id="message-input"
                value={messageText}
                onChange={(e) => {
                  setMessageText(e.target.value);
                  if (inputErrorCode) setInputErrorCode(null);
                }}
                rows={4}
                maxLength={4000}
                placeholder={t.messagePlaceholder}
                className="w-full resize-y rounded-2xl border border-neutral-300 bg-white px-4 py-3.5 text-[17px] leading-relaxed text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none focus:ring-2 focus:ring-neutral-900/10"
              />
            </div>

            {inputErrorText && (
              <p role="alert" className="text-sm font-semibold text-red-700">
                {inputErrorText}
              </p>
            )}

            <div className="space-y-2.5 pt-1">
              <button
                type="submit"
                disabled={isBusy}
                className="flex min-h-[54px] w-full items-center justify-center rounded-2xl bg-neutral-950 px-6 py-3.5 text-lg font-bold text-white transition-transform active:scale-[0.99] hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {isChecking ? t.checkingButton : t.checkButton}
              </button>
              <p className="text-center text-sm text-neutral-500">
                {t.privacyNote}
              </p>
            </div>

            <div className="space-y-3 border-t border-neutral-200 pt-5">
              <p className="text-sm font-semibold text-neutral-600">{t.examplesHeading}</p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {EXAMPLE_REQUESTS.map((example) => (
                  <button
                    key={example.id}
                    type="button"
                    disabled={isBusy}
                    data-example-id={example.id}
                    onClick={() => handleRunExample(example)}
                    className="flex min-h-[46px] w-full items-center justify-between rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-left text-sm font-semibold text-neutral-900 transition-colors hover:border-neutral-500 hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
                  >
                    <span className="truncate">{t.examples[example.id] ?? example.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </form>

          {/* Result column */}
          <div ref={resultContainerRef} className="scroll-mt-20 lg:col-span-6">
            <ResultPanel
              language={language}
              result={result}
              explanation={explanation}
              explanationStatus={explanationStatus}
              isChecking={isChecking}
              qrProvided={lastCheckedSnapshot?.qrProvided ?? effectivePreview.qrProvided}
              qrData={lastCheckedSnapshot?.qrData ?? effectivePreview.qr}
              qrUnreadable={lastCheckedSnapshot?.qrUnreadable ?? effectivePreview.qrUnreadable}
              messageProvided={
                lastCheckedSnapshot?.messageProvided ?? effectivePreview.messageProvided
              }
              analysis={analysis}
              analysisFailed={analysisFailed}
              onReset={handleReset}
            />
          </div>
        </div>
      </main>

      <footer className="mt-auto border-t border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-sm text-neutral-600 sm:px-6">
          <span>{t.footerPinTip}</span>
          <a
            href="tel:1930"
            className="font-semibold text-red-800 underline underline-offset-4 hover:text-red-950 whitespace-nowrap shrink-0"
          >
            {t.helplineCta}
          </a>
        </div>
      </footer>
    </div>
  );
}
