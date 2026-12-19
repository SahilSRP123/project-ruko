import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  ClipboardPaste,
  Menu,
  Phone,
  ShieldAlert,
  Upload,
  WifiOff,
  X,
} from 'lucide-react';
import { AboutScreen } from './components/AboutScreen';
import { AlreadyPaidScreen } from './components/AlreadyPaidScreen';
import { HowItWorksScreen } from './components/HowItWorksScreen';
import { OurRulesScreen } from './components/OurRulesScreen';
import {
  ResultPanel,
  type CheckProgressStage,
  type ExplanationStatus,
} from './components/ResultPanel';
import { TestedScreen } from './components/TestedScreen';
import { DevelopersScreen } from './components/DevelopersScreen';
import { ALREADY_PAID_COPY } from './lib/alreadyPaidCopy';
import { CALM_UI_COPY } from './lib/calmUiCopy';
import { resolveEffectiveInputs, type ValidatedImagePayload } from './lib/chatInput';
import { EXAMPLE_REQUESTS, type ExampleRequest } from './lib/examples';
import { buildExplainXrayPayload } from './lib/explainPayload';
import { getRuleCopy, LANGUAGES, UI_STRINGS, type Language } from './lib/i18n';
import { prepareScreenshotForApi } from './lib/imagePrep';
import { INFO_PAGES_COPY, type ScreenId } from './lib/infoPages';
import { decodeQrWithContext } from './lib/qrDecoder';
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

type ActiveView = ScreenId | 'already-paid';
type InputErrorCode = 'empty' | 'reading' | 'unreadable_image' | null;

const LANG_STORAGE_KEY = 'ruko_lang';
const SCREEN_TABS: ReadonlyArray<ScreenId> = [
  'check',
  'about',
  'how-it-works',
  'rules',
  'tested',
  'developers',
];

function readSavedLanguage(): Language {
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'en' || saved === 'hi' || saved === 'mr') {
      return saved;
    }
  } catch {
    // Ignore storage access errors in restricted frames
  }
  return 'en';
}

function saveLanguagePreference(lang: Language) {
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Ignore storage access errors
  }
}

export default function App() {
  const [language, setLanguage] = useState<Language>(readSavedLanguage);
  const [activeScreen, setActiveScreen] = useState<ActiveView>('check');
  const [menuOpen, setMenuOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<
    (Event & { prompt: () => Promise<void>; userChoice: Promise<unknown> }) | null
  >(null);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  // Unified Home input state
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [imageFileName, setImageFileName] = useState<string | null>(null);
  const [standaloneQr, setStandaloneQr] = useState<ParsedQr | null>(null);
  const [standaloneQrProvided, setStandaloneQrProvided] = useState(false);
  const [standaloneQrUnreadable, setStandaloneQrUnreadable] = useState(false);
  const [chatFile, setChatFile] = useState<File | null>(null);
  const [chatDetectedQr, setChatDetectedQr] = useState<ParsedQr | null>(null);
  const [isPreparingImage, setIsPreparingImage] = useState(false);

  const [showPasteBox, setShowPasteBox] = useState(false);
  const [messageText, setMessageText] = useState('');
  const [showExamples, setShowExamples] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [inputErrorCode, setInputErrorCode] = useState<InputErrorCode>(null);

  // Checking & Result state
  const [isChecking, setIsChecking] = useState(false);
  const [progressStage, setProgressStage] = useState<CheckProgressStage>('qr');
  const [tookLong, setTookLong] = useState(false);
  const [result, setResult] = useState<RuleResult | null>(null);
  const [explanation, setExplanation] = useState<string | null>(null);
  const [explanationStatus, setExplanationStatus] = useState<ExplanationStatus>('idle');
  const [modelUsed, setModelUsed] = useState<string | null>(null);
  const [durationSeconds, setDurationSeconds] = useState<number | null>(null);
  const [lastCheckedQr, setLastCheckedQr] = useState<ParsedQr | null>(null);
  const [lastCheckedQrUnreadable, setLastCheckedQrUnreadable] = useState(false);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const messageTextareaRef = useRef<HTMLTextAreaElement>(null);
  const previewUrlRef = useRef<string | null>(null);
  const checkRequestIdRef = useRef(0);
  const explainRequestIdRef = useRef(0);
  const languageRef = useRef<Language>(language);
  const slowTimerRef = useRef<number | null>(null);

  const t = UI_STRINGS[language];
  const calm = CALM_UI_COPY[language];
  const infoCopy = INFO_PAGES_COPY[language];
  const paidCopy = ALREADY_PAID_COPY[language];

  useEffect(() => {
    languageRef.current = language;
    document.documentElement.lang = language;
    saveLanguagePreference(language);
  }, [language]);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
      if (slowTimerRef.current) window.clearTimeout(slowTimerRef.current);
    };
  }, []);

  const stopSlowTimer = () => {
    if (slowTimerRef.current) {
      window.clearTimeout(slowTimerRef.current);
      slowTimerRef.current = null;
    }
    setTookLong(false);
  };

  const clearAttachedImage = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setImagePreviewUrl(null);
    setImageFileName(null);
    setStandaloneQr(null);
    setStandaloneQrProvided(false);
    setStandaloneQrUnreadable(false);
    setChatFile(null);
    setChatDetectedQr(null);
    setIsPreparingImage(false);
  };

  const clearResultState = () => {
    explainRequestIdRef.current += 1;
    setResult(null);
    setExplanation(null);
    setExplanationStatus('idle');
    setModelUsed(null);
    setDurationSeconds(null);
    setLastCheckedQr(null);
    setLastCheckedQrUnreadable(false);
  };

  const requestExplanation = async (
    evaluated: RuleResult,
    qr: ParsedQr | null,
    targetLang: Language
  ): Promise<{ text: string; status: ExplanationStatus }> => {
    const explainId = ++explainRequestIdRef.current;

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
        return {
          text: getRuleCopy(evaluated.ruleId, targetLang).fallbackExplanation,
          status: 'fallback',
        };
      }
      if (response.ok && data.ok && data.explanation) {
        return { text: data.explanation, status: 'gemini' };
      }
      return {
        text: getRuleCopy(evaluated.ruleId, targetLang).fallbackExplanation,
        status: 'fallback',
      };
    } catch {
      return {
        text: getRuleCopy(evaluated.ruleId, targetLang).fallbackExplanation,
        status: 'fallback',
      };
    }
  };

  const handleSelectLanguage = (nextLang: Language) => {
    if (nextLang === language) return;
    setLanguage(nextLang);
    languageRef.current = nextLang;
    if (result && !isChecking) {
      setExplanationStatus('loading');
      void requestExplanation(result, lastCheckedQr, nextLang).then((res) => {
        setExplanation(res.text);
        setExplanationStatus(res.status);
      });
    }
  };

  const handleSelectImageFile = async (file: File) => {
    setInputErrorCode(null);
    clearResultState();

    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
    }
    const nextUrl = URL.createObjectURL(file);
    previewUrlRef.current = nextUrl;
    setImagePreviewUrl(nextUrl);
    setImageFileName(file.name);
    setStandaloneQr(null);
    setStandaloneQrProvided(false);
    setStandaloneQrUnreadable(false);
    setChatFile(null);
    setChatDetectedQr(null);
    setIsPreparingImage(true);

    try {
      const decoded = await decodeQrWithContext(file);
      if (previewUrlRef.current !== nextUrl) return;

      if (decoded && !decoded.hasSurroundingScreen) {
        setStandaloneQr(decoded.qr);
        setStandaloneQrProvided(true);
        setChatFile(null);
        setChatDetectedQr(null);
      } else if (decoded && decoded.hasSurroundingScreen) {
        setStandaloneQr(null);
        setStandaloneQrProvided(false);
        setChatFile(file);
        setChatDetectedQr(decoded.qr);
      } else {
        // No QR found: treat as chat/SMS screenshot to be read by Gemini
        setStandaloneQr(null);
        setStandaloneQrProvided(false);
        setChatFile(file);
        setChatDetectedQr(null);
      }
    } catch {
      if (previewUrlRef.current !== nextUrl) return;
      setInputErrorCode('unreadable_image');
      setStandaloneQrUnreadable(true);
      setStandaloneQrProvided(true);
    } finally {
      if (previewUrlRef.current === nextUrl) {
        setIsPreparingImage(false);
      }
    }
  };

  // Installable app: register the service worker and offer "Install Ruko" when the browser allows it.
  useEffect(() => {
    if ('serviceWorker' in navigator && window.isSecureContext) {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as Event & { prompt: () => Promise<void>; userChoice: Promise<unknown> });
    };
    const onInstalled = () => setInstallPrompt(null);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  // Share to Ruko: open a shared message or screenshot straight in the check, then delete it from the device.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (!params.has('shared')) return;
    window.history.replaceState(null, '', '/');
    if (params.get('shared') !== '1' || !('caches' in window)) return;
    void (async () => {
      try {
        const inbox = await caches.open('ruko-share-inbox');
        const textRes = await inbox.match('/shared/text');
        const imageRes = await inbox.match('/shared/image');
        await caches.delete('ruko-share-inbox');
        if (imageRes) {
          const blob = await imageRes.blob();
          const name = decodeURIComponent(imageRes.headers.get('X-File-Name') || 'shared.png');
          await handleSelectImageFile(new File([blob], name, { type: blob.type || 'image/png' }));
        }
        if (textRes) {
          const text = (await textRes.text()).trim().slice(0, 4000);
          if (text) {
            setShowPasteBox(true);
            setMessageText(text);
          }
        }
      } catch {
        // Nothing shared could be read; the user can still paste or upload.
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleInstallClick = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice.catch(() => undefined);
    setInstallPrompt(null);
  };

  const handlePasteButtonClick = async () => {
    setShowPasteBox(true);
    setInputErrorCode(null);
    if (navigator.clipboard && typeof navigator.clipboard.readText === 'function') {
      try {
        const clip = await navigator.clipboard.readText();
        if (clip && clip.trim().length > 0) {
          setMessageText(clip.trim().slice(0, 4000));
        }
      } catch {
        // Clipboard permission denied or unavailable; focus textarea for manual paste
      }
    }
    window.setTimeout(() => {
      messageTextareaRef.current?.focus();
    }, 30);
  };

  const runCheck = async (params: {
    standaloneQrProvided: boolean;
    standaloneQr: ParsedQr | null;
    standaloneQrUnreadable: boolean;
    chatScreenshotFile: File | null;
    chatScreenshotQr: ParsedQr | null;
    message: string;
  }) => {
    const startMs = performance.now();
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
    setProgressStage('rules');
    clearResultState();
    stopSlowTimer();
    slowTimerRef.current = window.setTimeout(() => {
      setTookLong(true);
    }, 8000);

    let nextAnalysis: MessageAnalysis | null = null;
    let nextAnalysisFailed = false;
    let nextModel = 'rules-only';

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
          nextModel = data.model;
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

    // The verdict is final once the rules have run. Show it now and let the
    // plain-language explanation fill in when it arrives.
    stopSlowTimer();
    setLastCheckedQr(effective.qr);
    setLastCheckedQrUnreadable(
      effective.qrUnreadable ||
        (Boolean(params.chatScreenshotFile) && !nextAnalysis?.readable && !effective.qr)
    );
    setModelUsed(nextModel);
    setDurationSeconds((performance.now() - startMs) / 1000);
    setExplanation('');
    setExplanationStatus('loading');
    setResult(evaluated);
    setIsChecking(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    const explainPromise = requestExplanation(
      evaluated,
      effective.qr,
      languageRef.current
    );
    const explainId = explainRequestIdRef.current;
    const explainRes = await explainPromise;

    // A newer check, or a language switch, owns the explanation now.
    if (
      checkRequestIdRef.current !== requestId ||
      explainRequestIdRef.current !== explainId
    ) {
      return;
    }

    setExplanation(explainRes.text);
    setExplanationStatus(explainRes.status);
  };

  const handleSubmitCheck = async (event: React.FormEvent) => {
    event.preventDefault();
    setInputErrorCode(null);

    const trimmedMessage = messageText.trim();
    const hasInput =
      standaloneQrProvided || Boolean(chatFile) || trimmedMessage.length > 0;

    if (!hasInput) {
      setInputErrorCode('empty');
      return;
    }

    if (isPreparingImage) {
      setInputErrorCode('reading');
      return;
    }

    await runCheck({
      standaloneQrProvided,
      standaloneQr,
      standaloneQrUnreadable,
      chatScreenshotFile: chatFile,
      chatScreenshotQr: chatDetectedQr,
      message: trimmedMessage,
    });
  };

  const handleRunExample = async (example: ExampleRequest) => {
    if (isChecking || isPreparingImage) return;

    setInputErrorCode(null);
    clearResultState();
    clearAttachedImage();
    setMessageText(example.message);
    setShowPasteBox(true);

    setIsChecking(true);
    setProgressStage('qr');
    stopSlowTimer();
    slowTimerRef.current = window.setTimeout(() => {
      setTookLong(true);
    }, 8000);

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
        const decoded = await decodeQrWithContext(file);
        if (decoded) {
          nextQr = decoded.qr;
          setStandaloneQr(decoded.qr);
          setStandaloneQrProvided(true);
        } else {
          nextQrUnreadable = true;
        }
      } catch {
        nextQrUnreadable = true;
      }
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
    stopSlowTimer();
    clearAttachedImage();
    setMessageText('');
    setShowPasteBox(false);
    setShowExamples(false);
    setInputErrorCode(null);
    setIsChecking(false);
    clearResultState();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateToScreen = (screen: ActiveView) => {
    setActiveScreen(screen);
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const hasAnyInput =
    standaloneQrProvided || Boolean(chatFile) || messageText.trim().length > 0;

  const imageReadyLabel = standaloneQr
    ? calm.imageReadyQr
    : chatDetectedQr
      ? calm.imageReadyBoth
      : calm.imageReadyChat;

  const inputErrorText =
    inputErrorCode === 'empty'
      ? t.errorEmptyInput
      : inputErrorCode === 'reading'
        ? t.errorStillReading
        : inputErrorCode === 'unreadable_image'
          ? calm.imageUnreadableError
          : null;

  return (
    <div className="flex min-h-[100svh] flex-col bg-[#f7f8fa] text-neutral-950">
      {/* Compact sticky top bar: brand + menu on left, language switch top right (fits 360px cleanly) */}
      <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex min-h-[56px] max-w-3xl items-center justify-between gap-2 px-3 sm:px-5">
          <div className="flex items-center gap-1">
            <button
              type="button"
              data-testid="menu-toggle-btn"
              aria-expanded={menuOpen}
              aria-label={menuOpen ? calm.menuCloseLabel : calm.menuOpenLabel}
              onClick={() => setMenuOpen((prev) => !prev)}
              className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl text-neutral-800 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 shrink-0"
            >
              {menuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => navigateToScreen('check')}
              aria-label={t.brandName}
              className="flex min-h-[48px] items-center gap-1.5 px-1 text-lg font-extrabold tracking-tight text-neutral-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 whitespace-nowrap shrink-0"
            >
              <ShieldAlert className="h-5 w-5 text-red-700 shrink-0" aria-hidden="true" />
              <span>{t.brandName}</span>
            </button>
          </div>

          <nav
            aria-label={t.languageNavLabel}
            className="flex items-center gap-1 shrink-0"
          >
            {LANGUAGES.map((item) => {
              const active = language === item.code;
              return (
                <button
                  key={item.code}
                  type="button"
                  aria-pressed={active}
                  aria-label={item.label}
                  data-lang-option={item.code}
                  onClick={() => handleSelectLanguage(item.code)}
                  className={`inline-flex min-h-[48px] items-center justify-center rounded-xl px-2.5 text-[14px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 whitespace-nowrap shrink-0 ${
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

        {/* Collapsible menu drawer */}
        {menuOpen && (
          <nav
            aria-label={infoCopy.menuNavLabel}
            data-testid="top-menu-nav"
            className="border-t border-neutral-200 bg-white px-3 py-2 sm:px-5"
          >
            <div className="mx-auto flex max-w-3xl flex-wrap gap-1.5">
              {SCREEN_TABS.map((screenId) => {
                const isActive = activeScreen === screenId;
                return (
                  <button
                    key={screenId}
                    type="button"
                    data-screen-tab={screenId}
                    aria-current={isActive ? 'page' : undefined}
                    aria-label={infoCopy.navLabels[screenId]}
                    onClick={() => navigateToScreen(screenId)}
                    className={`inline-flex min-h-[48px] items-center rounded-xl px-4 text-base font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 whitespace-nowrap ${
                      isActive
                        ? 'bg-neutral-950 text-white'
                        : 'bg-neutral-100 text-neutral-800 hover:bg-neutral-200'
                    }`}
                  >
                    {infoCopy.navLabels[screenId]}
                  </button>
                );
              })}
              {installPrompt && (
                <button
                  type="button"
                  data-testid="install-ruko"
                  onClick={handleInstallClick}
                  className="inline-flex min-h-[48px] items-center rounded-xl bg-red-700 px-4 text-base font-semibold text-white hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 whitespace-nowrap"
                >
                  {language === 'hi' ? 'Ruko ऐप इंस्टॉल करें' : language === 'mr' ? 'Ruko अ‍ॅप इन्स्टॉल करा' : 'Install Ruko app'}
                </button>
              )}
            </div>
          </nav>
        )}
        {/* Always-visible 1930 helpline bar on every screen */}
        <div className="border-t border-red-200 bg-red-50">
          <div className="mx-auto flex max-w-3xl items-center justify-center px-4">
            <a
              href="tel:1930"
              data-testid="helpline-1930-bar"
              aria-label={t.helplineCta}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 text-base font-bold text-red-900 hover:text-red-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
            >
              <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t.helplineCta}</span>
            </a>
          </div>
        </div>
      </header>

      {/* Offline state banner */}
      {!isOnline && (
        <div
          role="status"
          data-testid="offline-banner"
          className="border-b border-amber-300 bg-amber-50 px-4 py-3 text-center text-base font-semibold text-amber-950"
        >
          <span className="inline-flex items-center gap-2">
            <WifiOff className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{calm.offlineBanner}</span>
          </span>
        </div>
      )}

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-6 sm:px-5 sm:py-8">
        {activeScreen === 'about' ? (
          <AboutScreen language={language} onBackToCheck={() => navigateToScreen('check')} />
        ) : activeScreen === 'how-it-works' ? (
          <HowItWorksScreen
            language={language}
            onBackToCheck={() => navigateToScreen('check')}
          />
        ) : activeScreen === 'rules' ? (
          <OurRulesScreen language={language} onBackToCheck={() => navigateToScreen('check')} />
        ) : activeScreen === 'tested' ? (
          <TestedScreen language={language} onBackToCheck={() => navigateToScreen('check')} />
        ) : activeScreen === 'developers' ? (
          <DevelopersScreen language={language} onBackToCheck={() => navigateToScreen('check')} />
        ) : activeScreen === 'already-paid' ? (
          <AlreadyPaidScreen
            language={language}
            initialScamChat={messageText}
            initialEvidence={result?.evidence ?? []}
            onBackToCheck={() => navigateToScreen('check')}
          />
        ) : (
          /* Single-column calm mobile-first Check journey */
          <div className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-between gap-6">
            {isChecking || result ? (
              <ResultPanel
                language={language}
                result={result}
                explanation={explanation}
                explanationStatus={explanationStatus}
                isChecking={isChecking}
                progressStage={progressStage}
                tookLong={tookLong}
                qrData={lastCheckedQr}
                qrUnreadable={lastCheckedQrUnreadable}
                modelUsed={modelUsed}
                durationSeconds={durationSeconds}
                onReset={handleReset}
                onAlreadyPaid={() => navigateToScreen('already-paid')}
              />
            ) : (
              <form
                onSubmit={handleSubmitCheck}
                className="flex flex-1 flex-col justify-between gap-6"
              >
                <div className="space-y-5">
                  <h1 className="text-[28px] font-extrabold leading-[1.2] tracking-tight text-neutral-950 text-balance sm:text-[32px]">
                    {calm.homeQuestion}
                  </h1>

                  {/* Hidden file pickers for Camera and Upload */}
                  <input
                    ref={cameraInputRef}
                    id="camera-image-input"
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    aria-hidden="true"
                    tabIndex={-1}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handleSelectImageFile(file);
                      e.target.value = '';
                    }}
                  />
                  <input
                    ref={uploadInputRef}
                    id="upload-image-input"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    aria-hidden="true"
                    tabIndex={-1}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handleSelectImageFile(file);
                      e.target.value = '';
                    }}
                  />

                  {/* One big calm drop zone */}
                  <div
                    data-testid="home-drop-zone"
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragging(false);
                      const file = e.dataTransfer.files?.[0];
                      if (file) void handleSelectImageFile(file);
                    }}
                    className={`rounded-3xl border-2 border-dashed p-4 sm:p-5 space-y-4 transition-colors ${
                      isDragging
                        ? 'border-neutral-950 bg-neutral-100'
                        : 'border-neutral-300 bg-white'
                    }`}
                  >
                    {/* Three large buttons: Camera, Upload, Paste */}
                    <div className="grid grid-cols-3 gap-2.5">
                      <button
                        type="button"
                        data-testid="btn-camera"
                        aria-label={calm.cameraAria}
                        onClick={() => cameraInputRef.current?.click()}
                        className="flex min-h-[82px] flex-col items-center justify-center gap-2 rounded-2xl border border-neutral-300 bg-neutral-50 px-2 py-3 text-center text-base font-bold text-neutral-950 transition-colors hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950"
                      >
                        <Camera className="h-6 w-6 shrink-0" aria-hidden="true" />
                        <span>{calm.cameraButton}</span>
                      </button>

                      <button
                        type="button"
                        data-testid="btn-upload"
                        aria-label={calm.uploadAria}
                        onClick={() => uploadInputRef.current?.click()}
                        className="flex min-h-[82px] flex-col items-center justify-center gap-2 rounded-2xl border border-neutral-300 bg-neutral-50 px-2 py-3 text-center text-base font-bold text-neutral-950 transition-colors hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950"
                      >
                        <Upload className="h-6 w-6 shrink-0" aria-hidden="true" />
                        <span>{calm.uploadButton}</span>
                      </button>

                      <button
                        type="button"
                        data-testid="btn-paste"
                        aria-label={calm.pasteAria}
                        onClick={() => void handlePasteButtonClick()}
                        className={`flex min-h-[82px] flex-col items-center justify-center gap-2 rounded-2xl border px-2 py-3 text-center text-base font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 ${
                          showPasteBox || messageText.length > 0
                            ? 'border-neutral-950 bg-neutral-950 text-white'
                            : 'border-neutral-300 bg-neutral-50 text-neutral-950 hover:bg-neutral-100'
                        }`}
                      >
                        <ClipboardPaste className="h-6 w-6 shrink-0" aria-hidden="true" />
                        <span>{calm.pasteButton}</span>
                      </button>
                    </div>

                    {/* Attached image preview (plain words only, no technical terms) */}
                    {imagePreviewUrl && (
                      <div className="flex items-center gap-3.5 rounded-2xl border border-neutral-200 bg-neutral-50 p-3">
                        <img
                          src={imagePreviewUrl}
                          alt={imageFileName ?? calm.uploadButton}
                          className="h-16 w-16 shrink-0 rounded-xl border border-neutral-200 bg-white object-contain"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-base font-bold text-neutral-950">
                            {isPreparingImage ? calm.stepReadingQr : imageReadyLabel}
                          </p>
                          {imageFileName && (
                            <p className="truncate text-sm text-neutral-600">{imageFileName}</p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={clearAttachedImage}
                          aria-label={t.removeQrAria}
                          className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl text-neutral-700 hover:bg-neutral-200 hover:text-red-800 shrink-0"
                        >
                          <X className="h-5 w-5" aria-hidden="true" />
                        </button>
                      </div>
                    )}

                    {/* Paste text area (shown when Paste is tapped or text exists) */}
                    {(showPasteBox || messageText.length > 0) && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor="message-input"
                            className="text-sm font-bold text-neutral-800"
                          >
                            {t.messageSectionLabel}
                          </label>
                          {messageText.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setMessageText('')}
                              aria-label={t.clearText}
                              className="inline-flex min-h-[48px] items-center px-2 text-sm font-semibold text-neutral-700 hover:text-neutral-950"
                            >
                              {t.clearText}
                            </button>
                          )}
                        </div>
                        <textarea
                          ref={messageTextareaRef}
                          id="message-input"
                          value={messageText}
                          onChange={(e) => {
                            setMessageText(e.target.value);
                            if (inputErrorCode) setInputErrorCode(null);
                          }}
                          rows={4}
                          maxLength={4000}
                          placeholder={t.messagePlaceholder}
                          className="w-full resize-y rounded-2xl border border-neutral-300 bg-white px-4 py-3 text-base leading-relaxed text-neutral-950 placeholder:text-neutral-500 focus:border-neutral-950 focus:outline-none focus:ring-2 focus:ring-neutral-900/10"
                        />
                      </div>
                    )}

                    {inputErrorText && (
                      <p
                        role="alert"
                        data-testid="input-error-alert"
                        className="rounded-xl bg-red-50 px-3.5 py-2.5 text-base font-semibold text-red-900"
                      >
                        {inputErrorText}
                      </p>
                    )}
                  </div>

                  {/* Under the drop zone, small calm note */}
                  <p className="text-center text-sm font-medium text-neutral-600">
                    {calm.noStoreNoLogin}
                  </p>
                </div>

                {/* Thumb zone at the bottom */}
                <div className="space-y-3 pt-2">
                  <button
                    type="submit"
                    disabled={isPreparingImage}
                    data-testid="check-submit-btn"
                    aria-label={calm.checkPrimaryButton}
                    className={`flex min-h-[56px] w-full items-center justify-center rounded-2xl px-6 py-3.5 text-lg font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 disabled:cursor-not-allowed disabled:opacity-60 ${
                      hasAnyInput
                        ? 'bg-neutral-950 text-white hover:bg-neutral-800'
                        : 'bg-neutral-900 text-white hover:bg-neutral-800'
                    }`}
                  >
                    {calm.checkPrimaryButton}
                  </button>

                  <button
                    type="button"
                    data-testid="home-already-paid-btn"
                    aria-label={paidCopy.entryButton}
                    onClick={() => navigateToScreen('already-paid')}
                    className="flex min-h-[52px] w-full items-center justify-center rounded-2xl border border-red-300 bg-red-50 px-5 py-3 text-base font-bold text-red-900 transition-colors hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
                  >
                    {paidCopy.entryButton}
                  </button>

                  {/* Small "Try an example" link */}
                  <div className="pt-1 text-center">
                    <button
                      type="button"
                      data-testid="try-example-toggle"
                      aria-expanded={showExamples}
                      aria-label={showExamples ? calm.hideExamplesLink : calm.tryExampleLink}
                      onClick={() => setShowExamples((prev) => !prev)}
                      className="inline-flex min-h-[48px] items-center justify-center gap-1.5 px-3 text-base font-semibold text-neutral-700 underline underline-offset-4 hover:text-neutral-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950"
                    >
                      <span>{showExamples ? calm.hideExamplesLink : calm.tryExampleLink}</span>
                      {showExamples ? (
                        <ChevronUp className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>

                    {showExamples && (
                      <div
                        data-testid="examples-drawer"
                        className="mt-2 grid grid-cols-1 gap-2.5 text-left"
                      >
                        {EXAMPLE_REQUESTS.map((example) => {
                          const label = t.examples[example.id] ?? example.label;
                          return (
                            <button
                              key={example.id}
                              type="button"
                              data-example-id={example.id}
                              aria-label={label}
                              onClick={() => void handleRunExample(example)}
                              className="flex min-h-[50px] w-full items-center justify-between rounded-2xl border border-neutral-300 bg-white px-4 py-3 text-left text-base font-semibold text-neutral-950 transition-colors hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950"
                            >
                              <span>{label}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </form>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
