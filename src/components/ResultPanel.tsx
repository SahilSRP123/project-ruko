import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  CircleHelp,
  Hand,
  Info,
  RotateCcw,
  Share2,
  TriangleAlert,
} from 'lucide-react';
import { CALM_UI_COPY } from '../lib/calmUiCopy';
import { getRuleCopy, UI_STRINGS, type Language } from '../lib/i18n';
import { RULES_VERSION } from '../lib/rules';
import type { ParsedQr, RuleResult, VerdictCode } from '../lib/types';
import { QrXrayCard } from './QrXrayCard';

export type ExplanationStatus = 'idle' | 'loading' | 'gemini' | 'fallback';
export type CheckProgressStage = 'qr' | 'rules' | 'explain';

interface ResultPanelProps {
  language: Language;
  result: RuleResult | null;
  explanation: string | null;
  explanationStatus: ExplanationStatus;
  isChecking: boolean;
  progressStage: CheckProgressStage;
  tookLong: boolean;
  qrData: ParsedQr | null;
  qrUnreadable: boolean;
  modelUsed: string | null;
  durationSeconds: number | null;
  onReset: () => void;
  onAlreadyPaid: () => void;
}

interface VerdictTheme {
  bannerBg: string;
  bannerBorder: string;
  verdictText: string;
  bodyText: string;
  iconBg: string;
  evidenceBg: string;
  evidenceBorder: string;
  Icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}

const REPORT_COPY: Record<Language, { chakshu: string; chakshuNote: string; checkUpi: string; checkUpiNote: string; alreadyPaidLink: string }> = {
  en: {
    chakshu: 'Report this on Chakshu',
    chakshuNote: "Don't pay. Block this person. Report the message to the government (Sanchar Saathi).",
    checkUpi: 'Check this UPI ID on cybercrime.gov.in',
    checkUpiNote: 'Opens the official "Report & Check Suspect" page. No match does not mean it is genuine.',
    alreadyPaidLink: 'Already paid? Get help now',
  },
  hi: {
    chakshu: 'चक्षु पर रिपोर्ट करें',
    chakshuNote: 'पैसे न भेजें। इस व्यक्ति को ब्लॉक करें। संदेश की शिकायत सरकार (संचार साथी) से करें।',
    checkUpi: 'यह UPI ID cybercrime.gov.in पर जाँचें',
    checkUpiNote: 'सरकारी "Report & Check Suspect" पेज खुलेगा। रिकॉर्ड न मिलना असली होने का सबूत नहीं है।',
    alreadyPaidLink: 'पैसे भेज दिए? अभी मदद लें',
  },
  mr: {
    chakshu: 'चक्षूवर तक्रार करा',
    chakshuNote: 'पैसे पाठवू नका. या व्यक्तीला ब्लॉक करा. मेसेजची तक्रार सरकारकडे (संचार साथी) करा.',
    checkUpi: 'हा UPI ID cybercrime.gov.in वर तपासा',
    checkUpiNote: 'सरकारी "Report & Check Suspect" पान उघडेल. नोंद न सापडणे म्हणजे खरे असल्याचा पुरावा नाही.',
    alreadyPaidLink: 'पैसे पाठवले? आता मदत घ्या',
  },
};

type CheckedCopy = {
  heading: string;
  note: string;
  qr: string[];
  shop: (code: string) => string;
  person: string;
  message: string[];
};

// Shown only on NO WARNING SIGNS FOUND: the rules that ran and did not match.
// It lists what was checked, never that the payment is safe.
const CHECKED_COPY: Record<Language, CheckedCopy> = {
  en: {
    heading: 'What Ruko checked',
    note: 'None of these warning signs were found. Still pay only people you know.',
    qr: [
      'A one-time payment, not AutoPay',
      'The note and name do not promise a refund, cashback or prize',
      'The name does not pose as a bank, police or company',
      'It opens a UPI payment, not a website',
    ],
    shop: (code) => `Paid to a shop (merchant code ${code})`,
    person: 'Paid to a person, not a shop',
    message: [
      'No request for an OTP, PIN, CVV or password',
      'No "you will receive money" trick',
      'No threat, pressure or pay-first offer',
      'No suspicious link and no screen-sharing app',
    ],
  },
  hi: {
    heading: 'Ruko ने क्या जाँचा',
    note: 'इनमें से कोई चेतावनी संकेत नहीं मिला। फिर भी सिर्फ़ जान-पहचान वालों को पैसे भेजें।',
    qr: [
      'एक बार का भुगतान, AutoPay नहीं',
      'नोट और नाम रिफंड, कैशबैक या इनाम का वादा नहीं करते',
      'नाम बैंक, पुलिस या कंपनी होने का दिखावा नहीं करता',
      'यह UPI भुगतान खोलता है, कोई वेबसाइट नहीं',
    ],
    shop: (code) => `दुकान को भुगतान (मर्चेंट कोड ${code})`,
    person: 'भुगतान किसी व्यक्ति को, दुकान को नहीं',
    message: [
      'OTP, PIN, CVV या पासवर्ड नहीं माँगा गया',
      '"आपको पैसे मिलेंगे" वाली चाल नहीं',
      'कोई धमकी, दबाव या पहले-पैसे-भेजो वाला ऑफ़र नहीं',
      'कोई संदिग्ध लिंक या स्क्रीन-शेयरिंग ऐप नहीं',
    ],
  },
  mr: {
    heading: 'Ruko ने काय तपासले',
    note: 'यापैकी कोणताही धोक्याचा संकेत सापडला नाही. तरीही फक्त ओळखीच्या लोकांनाच पैसे पाठवा.',
    qr: [
      'एकदाचे पेमेंट, AutoPay नाही',
      'नोट आणि नाव रिफंड, कॅशबॅक किंवा बक्षिसाचे वचन देत नाहीत',
      'नाव बँक, पोलीस किंवा कंपनी असल्याचे भासवत नाही',
      'हे UPI पेमेंट उघडते, वेबसाइट नाही',
    ],
    shop: (code) => `दुकानाला पेमेंट (मर्चंट कोड ${code})`,
    person: 'पेमेंट व्यक्तीला, दुकानाला नाही',
    message: [
      'OTP, PIN, CVV किंवा पासवर्ड मागितला नाही',
      '"तुम्हाला पैसे मिळतील" अशी युक्ती नाही',
      'कोणतीही धमकी, दबाव किंवा आधी-पैसे-पाठवा ऑफर नाही',
      'कोणतीही संशयास्पद लिंक किंवा स्क्रीन-शेअरिंग ॲप नाही',
    ],
  },
};

const VERDICT_THEMES: Record<VerdictCode, VerdictTheme> = {
  STOP: {
    bannerBg: 'bg-red-50',
    bannerBorder: 'border-red-300',
    verdictText: 'text-red-900',
    bodyText: 'text-red-950',
    iconBg: 'bg-red-700 text-white',
    evidenceBg: 'bg-red-50/70',
    evidenceBorder: 'border-red-600',
    Icon: Hand,
  },
  'BE CAREFUL': {
    bannerBg: 'bg-amber-50',
    bannerBorder: 'border-amber-300',
    verdictText: 'text-amber-950',
    bodyText: 'text-amber-950',
    iconBg: 'bg-amber-700 text-white',
    evidenceBg: 'bg-amber-50/80',
    evidenceBorder: 'border-amber-600',
    Icon: TriangleAlert,
  },
  'COULD NOT CHECK THIS': {
    bannerBg: 'bg-neutral-100',
    bannerBorder: 'border-neutral-300',
    verdictText: 'text-neutral-900',
    bodyText: 'text-neutral-900',
    iconBg: 'bg-neutral-700 text-white',
    evidenceBg: 'bg-neutral-100',
    evidenceBorder: 'border-neutral-500',
    Icon: CircleHelp,
  },
  // Blue + info icon (never green, never "safe")
  'NO WARNING SIGNS FOUND': {
    bannerBg: 'bg-blue-50',
    bannerBorder: 'border-blue-300',
    verdictText: 'text-blue-950',
    bodyText: 'text-blue-950',
    iconBg: 'bg-blue-700 text-white',
    evidenceBg: 'bg-blue-50/70',
    evidenceBorder: 'border-blue-600',
    Icon: Info,
  },
};

export function ResultPanel({
  language,
  result,
  explanation,
  explanationStatus,
  isChecking,
  progressStage,
  tookLong,
  qrData,
  qrUnreadable,
  modelUsed,
  durationSeconds,
  onReset,
  onAlreadyPaid,
}: ResultPanelProps) {
  const [detailsOpen, setDetailsOpen] = useState(false);

  const t = UI_STRINGS[language];
  const calm = CALM_UI_COPY[language];

  if (isChecking) {
    const steps: Array<{ key: CheckProgressStage; label: string }> = [
      { key: 'qr', label: calm.stepReadingQr },
      { key: 'rules', label: calm.stepCheckingRules },
      { key: 'explain', label: calm.stepExplaining },
    ];
    const activeIndex = steps.findIndex((s) => s.key === progressStage);

    return (
      <section
        aria-live="polite"
        aria-label={t.checkingTitle}
        data-testid="checking-progress"
        className="rounded-3xl border border-neutral-200 bg-white p-6 space-y-5"
      >
        <h2 className="text-[24px] font-extrabold leading-tight tracking-tight text-neutral-950">
          {t.checkingTitle}
        </h2>

        <ol className="space-y-3.5">
          {steps.map((step, idx) => {
            const isDone = idx < activeIndex;
            const isCurrent = idx === activeIndex;
            return (
              <li
                key={step.key}
                data-step-state={isDone ? 'done' : isCurrent ? 'active' : 'pending'}
                className="flex items-center gap-3.5"
              >
                <span
                  aria-hidden="true"
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                    isDone
                      ? 'bg-neutral-950 text-white'
                      : isCurrent
                        ? 'border-2 border-neutral-950 bg-white text-neutral-950'
                        : 'border border-neutral-300 bg-neutral-50 text-neutral-400'
                  }`}
                >
                  {isDone ? <Check className="h-4 w-4" /> : idx + 1}
                </span>
                <span
                  className={`text-base ${
                    isCurrent
                      ? 'font-bold text-neutral-950'
                      : isDone
                        ? 'font-medium text-neutral-600'
                        : 'text-neutral-400'
                  }`}
                >
                  {step.label}
                </span>
              </li>
            );
          })}
        </ol>

        {tookLong && (
          <p
            data-testid="still-checking-note"
            className="border-t border-neutral-200 pt-4 text-base font-semibold text-neutral-700"
          >
            {calm.stillCheckingNote}
          </p>
        )}
      </section>
    );
  }

  if (!result) {
    return null;
  }

  const theme = VERDICT_THEMES[result.verdict];
  const VerdictIcon = theme.Icon;
  const ruleCopy = getRuleCopy(result.ruleId, language);
  const verdictLabel = t.verdicts[result.verdict];

  const isUnreadableImageCase =
    result.ruleId === '12' && qrUnreadable && explanationStatus !== 'gemini';
  const plainReason =
    explanationStatus === 'loading'
      ? calm.stepExplaining
      : isUnreadableImageCase
        ? calm.imageUnreadableError
        : explanation || ruleCopy.fallbackExplanation;

  const shareMessage = calm.familyShareText(
    verdictLabel,
    explanation || ruleCopy.fallbackExplanation
  );
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(shareMessage)}`;

  const ruleDisplayLabel =
    result.ruleNumber !== null ? `Rule ${result.ruleNumber}` : result.ruleId;

  return (
    <section
      aria-live="polite"
      aria-label={calm.verdictAriaLabel(result.verdict)}
      data-verdict={result.verdict}
      data-rule={result.ruleId}
      data-lang={language}
      data-explanation-status={explanationStatus}
      className="space-y-5"
    >
      {/* 1. Verdict: big word + icon + colour (never colour alone) */}
      <div
        className={`rounded-3xl border-2 p-5 sm:p-6 space-y-4 ${theme.bannerBg} ${theme.bannerBorder}`}
      >
        <div className="flex items-start gap-4">
          <div
            className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${theme.iconBg}`}
          >
            <VerdictIcon className="h-8 w-8" aria-hidden={true} />
          </div>
          <div className="min-w-0 flex-1">
            <h1
              data-testid="verdict-label"
              className={`text-[28px] font-extrabold leading-[1.15] tracking-tight sm:text-[32px] ${theme.verdictText}`}
            >
              {verdictLabel}
            </h1>
          </div>
        </div>

        {/* 2. One plain sentence why */}
        <p
          data-testid="verdict-explanation"
          className={`text-lg font-semibold leading-relaxed ${theme.bodyText} ${
            explanationStatus === 'loading' ? 'animate-pulse opacity-70' : ''
          }`}
        >
          {plainReason}
          {explanationStatus === 'loading' ? '…' : ''}
        </p>

        {/* 3. Scammer's exact words highlighted as evidence */}
        {result.evidence.length > 0 && (
          <div
            data-testid="evidence-box"
            className={`rounded-2xl border-l-4 p-4 space-y-1.5 ${theme.evidenceBg} ${theme.evidenceBorder}`}
          >
            <p className="text-sm font-bold text-neutral-700">{calm.evidenceHeading}</p>
            <ul className="space-y-1.5">
              {result.evidence.map((quote, idx) => (
                <li
                  key={`${quote}-${idx}`}
                  className="text-base font-bold leading-relaxed text-neutral-950 break-words"
                >
                  &ldquo;{quote}&rdquo;
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* 4. On STOP only: calming breath reminder */}
      {result.verdict === 'STOP' && (
        <div
          data-testid="stop-breath-banner"
          className="rounded-2xl border border-neutral-200 bg-white px-5 py-4 text-base font-semibold leading-relaxed text-neutral-900"
        >
          {calm.stopTakeABreath}
        </div>
      )}

      {/* 4b. On NO WARNING SIGNS FOUND: show what was checked (never "safe") */}
      {result.verdict === 'NO WARNING SIGNS FOUND' && (() => {
        const c = CHECKED_COPY[language];
        const messageChecked = Boolean(modelUsed) && modelUsed !== 'rules-only';
        const qrChecked = Boolean(qrData) && qrData?.kind === 'upi_pay';
        const items = [
          ...(qrChecked ? c.qr : []),
          ...(messageChecked ? c.message : []),
        ];
        if (items.length === 0) return null;
        const shopLine = qrChecked
          ? qrData!.isPersonNotShop
            ? { text: c.person, ok: false }
            : { text: c.shop(qrData!.merchantCode), ok: true }
          : null;
        return (
          <div
            data-testid="what-ruko-checked"
            className="rounded-3xl border border-blue-200 bg-white p-5 space-y-3"
          >
            <h2 className="text-base font-bold text-neutral-900">
              {c.heading} · {items.length + (shopLine?.ok ? 1 : 0)}
            </h2>
            <ul className="space-y-2">
              {shopLine && (
                <li className="flex items-start gap-2.5 text-base leading-snug text-neutral-900">
                  {shopLine.ok ? (
                    <Check className="mt-0.5 h-5 w-5 shrink-0 text-blue-700" aria-hidden="true" />
                  ) : (
                    <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
                  )}
                  <span className="font-semibold">{shopLine.text}</span>
                </li>
              )}
              {items.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-base leading-snug text-neutral-900">
                  <Check className="mt-0.5 h-5 w-5 shrink-0 text-blue-700" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <p className="text-sm font-medium text-neutral-600">{c.note}</p>
          </div>
        );
      })()}

      {/* 5. What to do now (at most 3 big buttons in thumb zone, most important first) */}
      <div className="rounded-3xl border border-neutral-200 bg-white p-5 space-y-3">
        <h2 className="text-base font-bold text-neutral-900">{calm.whatToDoHeading}</h2>

        <div className="flex flex-col gap-3">
          {/* Action 1 depends on the verdict: before any money moves, report; after, get help */}
          {result.verdict === 'STOP' ? (
            <a
              href="https://sancharsaathi.gov.in/sfc/"
              target="_blank"
              rel="noopener noreferrer"
              data-testid="report-chakshu-btn"
              className="flex min-h-[54px] w-full flex-col items-center justify-center rounded-2xl bg-red-700 px-5 py-3 text-center text-base font-bold text-white transition-colors hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
            >
              <span>{REPORT_COPY[language].chakshu}</span>
              <span className="mt-0.5 text-sm font-medium text-red-50">{REPORT_COPY[language].chakshuNote}</span>
            </a>
          ) : result.verdict === 'BE CAREFUL' ? (
            <a
              href="https://cybercrime.gov.in/"
              target="_blank"
              rel="noopener noreferrer"
              data-testid="check-upi-btn"
              className="flex min-h-[54px] w-full flex-col items-center justify-center rounded-2xl bg-amber-600 px-5 py-3 text-center text-base font-bold text-white transition-colors hover:bg-amber-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
            >
              <span>{REPORT_COPY[language].checkUpi}</span>
              <span className="mt-0.5 text-sm font-medium text-amber-50">{REPORT_COPY[language].checkUpiNote}</span>
            </a>
          ) : null}

          {/* Action 2: Send this warning to family (WhatsApp share), only when there is a warning */}
          {(result.verdict === 'STOP' || result.verdict === 'BE CAREFUL') && (
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="share-family-btn"
            aria-label={calm.sendToFamilyAria}
            className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl border border-neutral-300 bg-white px-5 py-3 text-base font-bold text-neutral-950 transition-colors hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950"
          >
            <Share2 className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{calm.sendToFamilyButton}</span>
          </a>
          )}

          {/* Action 3: Check something else */}
          <button
            type="button"
            data-testid="check-something-else-btn"
            aria-label={calm.checkSomethingElseButton}
            onClick={onReset}
            className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-neutral-950 px-5 py-3 text-base font-bold text-white transition-colors hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950"
          >
            <RotateCcw className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{calm.checkSomethingElseButton}</span>
          </button>
        </div>
        {(
          <button
            type="button"
            data-testid="result-already-paid-link"
            onClick={onAlreadyPaid}
            className="min-h-[48px] w-full text-center text-base font-semibold text-red-800 underline underline-offset-4"
          >
            {REPORT_COPY[language].alreadyPaidLink}
          </button>
        )}
      </div>

      {/* 6. See details (closed by default): QR X-ray, rule number, rules version, model, time */}
      <div className="rounded-2xl border border-neutral-200 bg-white overflow-hidden">
        <button
          type="button"
          data-testid="see-details-toggle"
          aria-expanded={detailsOpen}
          aria-label={detailsOpen ? calm.hideDetailsButton : calm.seeDetailsButton}
          onClick={() => setDetailsOpen((open) => !open)}
          className="flex min-h-[52px] w-full items-center justify-between px-5 py-3 text-left text-base font-bold text-neutral-900 hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950"
        >
          <span>{detailsOpen ? calm.hideDetailsButton : calm.seeDetailsButton}</span>
          {detailsOpen ? (
            <ChevronUp className="h-5 w-5 shrink-0 text-neutral-600" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-5 w-5 shrink-0 text-neutral-600" aria-hidden="true" />
          )}
        </button>

        {detailsOpen && (
          <div
            data-testid="see-details-content"
            className="border-t border-neutral-200 p-4 space-y-4 bg-neutral-50/50"
          >
            {qrData && <QrXrayCard language={language} qr={qrData} />}

            <dl className="divide-y divide-neutral-200 rounded-2xl border border-neutral-200 bg-white px-4 text-sm">
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-neutral-600">{calm.detailsRuleLabel}</dt>
                <dd className="font-mono font-bold text-neutral-950">{ruleDisplayLabel}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-neutral-600">{calm.detailsVersionLabel}</dt>
                <dd className="font-mono font-semibold text-neutral-950">v{RULES_VERSION}</dd>
              </div>
              {modelUsed && (
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="text-neutral-600">{calm.detailsModelLabel}</dt>
                  <dd className="font-mono font-semibold text-neutral-950">{modelUsed}</dd>
                </div>
              )}
              {durationSeconds !== null && (
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="text-neutral-600">{calm.detailsTimeLabel}</dt>
                  <dd className="font-mono font-semibold tabular-nums text-neutral-950">
                    {durationSeconds.toFixed(1)}s
                  </dd>
                </div>
              )}
            </dl>
          </div>
        )}
      </div>
    </section>
  );
}
