import React from 'react';
import {
  CircleHelp,
  Info,
  OctagonX,
  RotateCcw,
  TriangleAlert,
} from 'lucide-react';
import {
  getLocalizedWarningReasons,
  getRuleCopy,
  UI_STRINGS,
  type Language,
  type UiStrings,
} from '../lib/i18n';
import { formatRupees } from '../lib/upi';
import type { MessageAnalysis, ParsedQr, RuleResult, VerdictCode } from '../lib/types';
import { QrXrayCard } from './QrXrayCard';

export type ExplanationStatus = 'idle' | 'loading' | 'gemini' | 'fallback';

interface ResultPanelProps {
  language: Language;
  result: RuleResult | null;
  explanation: string | null;
  explanationStatus: ExplanationStatus;
  isChecking: boolean;
  qrProvided: boolean;
  qrData: ParsedQr | null;
  qrUnreadable: boolean;
  messageProvided: boolean;
  analysis: MessageAnalysis | null;
  analysisFailed: boolean;
  onReset: () => void;
}

interface VerdictTheme {
  bannerBg: string;
  bannerBorder: string;
  verdictText: string;
  headlineText: string;
  guidanceText: string;
  iconBg: string;
  Icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}

const VERDICT_THEMES: Record<VerdictCode, VerdictTheme> = {
  STOP: {
    bannerBg: 'bg-red-50',
    bannerBorder: 'border-red-200',
    verdictText: 'text-red-800',
    headlineText: 'text-red-950',
    guidanceText: 'text-red-900',
    iconBg: 'bg-red-700 text-white',
    Icon: OctagonX,
  },
  'BE CAREFUL': {
    bannerBg: 'bg-amber-50',
    bannerBorder: 'border-amber-200',
    verdictText: 'text-amber-900',
    headlineText: 'text-amber-950',
    guidanceText: 'text-amber-900',
    iconBg: 'bg-amber-700 text-white',
    Icon: TriangleAlert,
  },
  'COULD NOT CHECK THIS': {
    bannerBg: 'bg-slate-100',
    bannerBorder: 'border-slate-300',
    verdictText: 'text-slate-800',
    headlineText: 'text-slate-950',
    guidanceText: 'text-slate-800',
    iconBg: 'bg-slate-700 text-white',
    Icon: CircleHelp,
  },
  'NO WARNING SIGNS FOUND': {
    bannerBg: 'bg-slate-50',
    bannerBorder: 'border-slate-300',
    verdictText: 'text-slate-900',
    headlineText: 'text-slate-950',
    guidanceText: 'text-slate-700',
    iconBg: 'bg-slate-800 text-white',
    Icon: Info,
  },
};

function describeMessageAction(
  t: UiStrings,
  messageProvided: boolean,
  analysis: MessageAnalysis | null,
  analysisFailed: boolean
): { primary: string; detail: string } {
  if (!messageProvided) {
    return {
      primary: t.noMessageAdded,
      detail: t.noMessageAddedDetail,
    };
  }
  if (analysisFailed || !analysis) {
    return {
      primary: t.couldNotReadMessage,
      detail: t.couldNotReadMessageDetail,
    };
  }
  if (!analysis.readable) {
    return {
      primary: t.unclearText,
      detail: t.unclearTextDetail,
    };
  }

  const amountText = analysis.amount ? formatRupees(analysis.amount) : '';
  if (analysis.claim === 'receive_money') {
    return {
      primary: t.msgReceive(amountText),
      detail: t.msgReceiveDetail,
    };
  }
  if (analysis.claim === 'pay_money') {
    return {
      primary: t.msgPay(amountText),
      detail: t.msgPayDetail,
    };
  }
  if (analysis.mandate_request) {
    return {
      primary: t.msgAutoPay(amountText),
      detail: t.msgAutoPayDetail,
    };
  }
  if (analysis.says_already_paid) {
    return {
      primary: t.msgAlreadyPaid(amountText),
      detail: t.msgAlreadyPaidDetail,
    };
  }
  if (analysis.says_sent_by_mistake) {
    return {
      primary: t.msgSentByMistake(amountText),
      detail: t.msgSentByMistakeDetail,
    };
  }
  if (amountText) {
    return {
      primary: t.msgMentionsAmount(amountText),
      detail: t.msgMentionsAmountDetail,
    };
  }
  return {
    primary: t.msgNoPaymentClaim,
    detail: t.msgNoPaymentClaimDetail,
  };
}

function describeQrAction(
  t: UiStrings,
  qrProvided: boolean,
  qrData: ParsedQr | null,
  qrUnreadable: boolean
): { primary: string; detailLines: Array<{ label: string; value: string; mono?: boolean }> } {
  if (!qrProvided) {
    return {
      primary: t.noQrAdded,
      detailLines: [{ label: t.labelNote, value: t.noQrAddedDetail }],
    };
  }
  if (qrUnreadable || !qrData) {
    return {
      primary: t.couldNotReadQr,
      detailLines: [{ label: t.labelNote, value: t.couldNotReadQrDetail }],
    };
  }

  const detailLines: Array<{ label: string; value: string; mono?: boolean }> = [];
  if (qrData.name) {
    detailLines.push({ label: t.labelName, value: qrData.name });
  }
  if (qrData.payee) {
    detailLines.push({ label: t.labelPayee, value: qrData.payee, mono: true });
  }
  if (qrData.amount) {
    detailLines.push({ label: t.labelAmount, value: formatRupees(qrData.amount), mono: true });
  }

  const amountText = qrData.amount ? formatRupees(qrData.amount) : '';
  if (qrData.startsWithUpiPay) {
    return {
      primary: t.qrTakesFromYou(amountText),
      detailLines:
        detailLines.length > 0
          ? detailLines
          : [{ label: t.labelType, value: t.xrayTypes.upi_pay }],
    };
  }
  if (qrData.kind === 'upi_mandate') {
    return {
      primary: t.qrAutoPayMandate(amountText),
      detailLines:
        detailLines.length > 0
          ? detailLines
          : [{ label: t.labelType, value: t.xrayTypes.upi_mandate }],
    };
  }
  if (qrData.kind === 'website_link') {
    return {
      primary: t.qrOpensWebsite,
      detailLines: [
        {
          label: t.labelLink,
          value: qrData.raw.length > 80 ? `${qrData.raw.slice(0, 80)}...` : qrData.raw,
          mono: true,
        },
      ],
    };
  }
  return {
    primary: t.qrNotUpiPayment,
    detailLines: [
      {
        label: t.labelContent,
        value: qrData.raw.length > 80 ? `${qrData.raw.slice(0, 80)}...` : qrData.raw,
        mono: true,
      },
    ],
  };
}

export function ResultPanel({
  language,
  result,
  explanation,
  explanationStatus,
  isChecking,
  qrProvided,
  qrData,
  qrUnreadable,
  messageProvided,
  analysis,
  analysisFailed,
  onReset,
}: ResultPanelProps) {
  const t = UI_STRINGS[language];

  if (isChecking) {
    return (
      <div className="space-y-4">
        <section
          aria-live="polite"
          className="rounded-3xl border border-neutral-200 bg-white p-6 sm:p-8"
        >
          <div className="space-y-3">
            <p className="text-2xl font-bold tracking-tight text-neutral-900">
              {t.checkingTitle}
            </p>
            <p className="text-base leading-relaxed text-neutral-600">
              {t.checkingSubtitle}
            </p>
          </div>
        </section>
        {qrData && <QrXrayCard language={language} qr={qrData} />}
      </div>
    );
  }

  if (!result) {
    return (
      <div className="space-y-4">
        {qrData ? (
          <QrXrayCard language={language} qr={qrData} />
        ) : (
          <section
            aria-label={t.idleTitle}
            className="rounded-3xl border border-neutral-200 bg-white p-6 sm:p-8"
          >
            <div className="space-y-3">
              <h2 className="text-xl font-bold tracking-tight text-neutral-900">
                {t.idleTitle}
              </h2>
              <p className="text-base leading-relaxed text-neutral-600">
                {t.idleBody}
              </p>
              <div className="border-t border-neutral-100 pt-4 text-sm leading-relaxed text-neutral-600">
                {t.neverGiveMoneyWarning}
              </div>
            </div>
          </section>
        )}
      </div>
    );
  }

  const theme = VERDICT_THEMES[result.verdict];
  const VerdictIcon = theme.Icon;
  const ruleCopy = getRuleCopy(result.ruleId, language);
  const localizedReasons = getLocalizedWarningReasons(
    result.ruleId,
    language,
    result.warningReasons
  );
  const msgSummary = describeMessageAction(t, messageProvided, analysis, analysisFailed);
  const qrSummary = describeQrAction(t, qrProvided, qrData, qrUnreadable);
  const hasDangerQrHighlight =
    result.ruleId === '1' || result.ruleId === 'Q1' || result.ruleId === 'Q2';
  const showWarningCard =
    result.verdict !== 'NO WARNING SIGNS FOUND' &&
    (localizedReasons.length > 0 || result.evidence.length > 0);

  const displayExplanation =
    explanationStatus === 'loading'
      ? null
      : explanation || ruleCopy.fallbackExplanation;

  return (
    <section
      aria-live="polite"
      data-verdict={result.verdict}
      data-rule={result.ruleId}
      data-lang={language}
      data-explanation-status={explanationStatus}
      className="space-y-4"
    >
      {/* Primary large verdict */}
      <div
        className={`rounded-3xl border p-5 sm:p-6 ${theme.bannerBg} ${theme.bannerBorder}`}
      >
        <div className="flex items-start gap-4">
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${theme.iconBg}`}
          >
            <VerdictIcon className="h-6 w-6" aria-hidden={true} />
          </div>
          <div className="min-w-0 space-y-1.5">
            <h2
              data-testid="verdict-label"
              className={`text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl ${theme.verdictText}`}
            >
              {t.verdicts[result.verdict]}
            </h2>
            <p
              data-testid="verdict-headline"
              className={`text-lg font-semibold leading-snug ${theme.headlineText}`}
            >
              {ruleCopy.headline}
            </p>
          </div>
        </div>

        <p
          data-testid="verdict-explanation"
          className={`mt-4 text-base leading-relaxed sm:text-[17px] ${theme.guidanceText}`}
        >
          {explanationStatus === 'loading' ? t.explainingText : displayExplanation}
        </p>
      </div>

      {/* Side-by-side comparison: The message says vs The QR says */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <div className="flex flex-col rounded-2xl border border-neutral-200 bg-white p-4 sm:p-5">
          <h3 className="text-sm font-semibold text-neutral-500">{t.messageSaysHeading}</h3>
          <p className="mt-1.5 text-lg font-bold leading-snug text-neutral-900 tabular-nums text-balance sm:text-xl">
            {msgSummary.primary}
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-neutral-600">
            {msgSummary.detail}
          </p>
        </div>

        <div
          className={`flex flex-col rounded-2xl border p-4 sm:p-5 ${
            hasDangerQrHighlight
              ? 'border-red-300 bg-red-50/40'
              : 'border-neutral-200 bg-white'
          }`}
        >
          <h3 className="text-sm font-semibold text-neutral-500">{t.qrSaysHeading}</h3>
          <p
            className={`mt-1.5 text-lg font-bold leading-snug tabular-nums text-balance sm:text-xl ${
              hasDangerQrHighlight ? 'text-red-800' : 'text-neutral-900'
            }`}
          >
            {qrSummary.primary}
          </p>
          <dl className="mt-2 space-y-1 text-sm">
            {qrSummary.detailLines.map((line) => (
              <div key={line.label} className="break-all">
                <dt className="inline text-neutral-500">{line.label}: </dt>
                <dd
                  className={`inline text-neutral-800 ${
                    line.mono ? 'font-mono text-[13px]' : 'font-medium'
                  }`}
                >
                  {line.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {/* QR X-ray card whenever a QR was decoded */}
      {qrData && <QrXrayCard language={language} qr={qrData} />}

      {/* Words that caused the warning */}
      {showWarningCard && (
        <div className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6">
          <h3 className="text-base font-bold text-neutral-900">
            {result.verdict === 'COULD NOT CHECK THIS'
              ? t.couldNotCheckHeading
              : t.warningWordsHeading}
          </h3>

          {localizedReasons.length > 0 && (
            <ul className="mt-2.5 space-y-1.5 text-base leading-relaxed text-neutral-700">
              {localizedReasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          )}

          {result.evidence.length > 0 && (
            <ul className="mt-4 space-y-2 border-t border-neutral-100 pt-4">
              {result.evidence.map((quote, idx) => (
                <li
                  key={`${quote}-${idx}`}
                  className="text-base font-medium leading-relaxed text-neutral-900"
                >
                  &ldquo;{quote}&rdquo;
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Reminder & reset */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-neutral-200 pt-4">
        <p className="text-sm leading-relaxed text-neutral-600">
          {t.trustReminder}
        </p>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 py-2 text-sm font-semibold text-neutral-900 transition-colors hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          {t.checkAnother}
        </button>
      </div>
    </section>
  );
}
