import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  ImagePlus,
  Lock,
  Mail,
  Phone,
  Upload,
  X,
} from 'lucide-react';
import { ALREADY_PAID_COPY, REPORT_URLS } from '../lib/alreadyPaidCopy';
import type { ValidatedImagePayload } from '../lib/chatInput';
import {
  buildComplaintSubject,
  buildComplaintText,
  buildMailtoHref,
  EMPTY_COMPLAINT_FORM,
  type ComplaintFormState,
} from '../lib/complaint';
import type { Language } from '../lib/i18n';
import { prepareScreenshotForApi } from '../lib/imagePrep';
import { INFO_PAGES_COPY } from '../lib/infoPages';
import type { ExtractedReceipt } from '../lib/receiptPayload';

interface AlreadyPaidScreenProps {
  language: Language;
  initialScamChat?: string;
  initialEvidence?: string[];
  onBackToCheck: () => void;
}

interface ExtractReceiptApiOk {
  ok: true;
  receipt: ExtractedReceipt;
  model: string;
  durationMs: number;
  fallbackUsed: boolean;
}

interface ExtractReceiptApiErr {
  ok: false;
  error: string;
  durationMs: number;
}

export function AlreadyPaidScreen({
  language,
  initialScamChat = '',
  initialEvidence = [],
  onBackToCheck,
}: AlreadyPaidScreenProps) {
  const copy = ALREADY_PAID_COPY[language];
  const backLabel = INFO_PAGES_COPY[language].backToCheck;

  const [paymentFile, setPaymentFile] = useState<File | null>(null);
  const [paymentPreviewUrl, setPaymentPreviewUrl] = useState<string | null>(null);

  const [chatFile, setChatFile] = useState<File | null>(null);
  const [chatPreviewUrl, setChatPreviewUrl] = useState<string | null>(null);
  const [chatText, setChatText] = useState<string>(initialScamChat);

  const [isReading, setIsReading] = useState(false);
  const [readStatus, setReadStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [readError, setReadError] = useState<string | null>(null);

  const [form, setForm] = useState<ComplaintFormState>(() => ({
    ...EMPTY_COMPLAINT_FORM,
    scammerWords: initialEvidence.join('\n') || initialScamChat.trim(),
  }));

  const [copiedNotice, setCopiedNotice] = useState<string | null>(null);

  const paymentInputRef = useRef<HTMLInputElement>(null);
  const chatInputRef = useRef<HTMLInputElement>(null);
  const paymentUrlRef = useRef<string | null>(null);
  const chatUrlRef = useRef<string | null>(null);
  const copiedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (paymentUrlRef.current) URL.revokeObjectURL(paymentUrlRef.current);
      if (chatUrlRef.current) URL.revokeObjectURL(chatUrlRef.current);
      if (copiedTimerRef.current) window.clearTimeout(copiedTimerRef.current);
    };
  }, []);

  const updateField = <K extends keyof ComplaintFormState>(
    field: K,
    value: ComplaintFormState[K]
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSelectPaymentFile = (file: File) => {
    if (paymentUrlRef.current) URL.revokeObjectURL(paymentUrlRef.current);
    const nextUrl = URL.createObjectURL(file);
    paymentUrlRef.current = nextUrl;
    setPaymentPreviewUrl(nextUrl);
    setPaymentFile(file);
    setReadStatus('idle');
    setReadError(null);
  };

  const clearPaymentFile = () => {
    if (paymentUrlRef.current) {
      URL.revokeObjectURL(paymentUrlRef.current);
      paymentUrlRef.current = null;
    }
    setPaymentPreviewUrl(null);
    setPaymentFile(null);
  };

  const handleSelectChatFile = (file: File) => {
    if (chatUrlRef.current) URL.revokeObjectURL(chatUrlRef.current);
    const nextUrl = URL.createObjectURL(file);
    chatUrlRef.current = nextUrl;
    setChatPreviewUrl(nextUrl);
    setChatFile(file);
    setReadStatus('idle');
    setReadError(null);
  };

  const clearChatFile = () => {
    if (chatUrlRef.current) {
      URL.revokeObjectURL(chatUrlRef.current);
      chatUrlRef.current = null;
    }
    setChatPreviewUrl(null);
    setChatFile(null);
  };

  const handleReadReceipt = async () => {
    setReadError(null);
    setReadStatus('idle');

    const trimmedChatText = chatText.trim();
    if (!paymentFile && !chatFile && !trimmedChatText) {
      setReadError(copy.uploadFirstError);
      return;
    }

    setIsReading(true);
    try {
      let paymentImage: ValidatedImagePayload | undefined;
      let chatImage: ValidatedImagePayload | undefined;

      if (paymentFile) {
        paymentImage = await prepareScreenshotForApi(paymentFile);
      }
      if (chatFile) {
        chatImage = await prepareScreenshotForApi(chatFile);
      }

      // Note: NEVER send userName, userMobile, or userBank to the server.
      const response = await fetch('/api/extract-receipt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentImage,
          chatImage,
          chatText: trimmedChatText || undefined,
        }),
      });

      const data = (await response.json()) as ExtractReceiptApiOk | ExtractReceiptApiErr;
      if (!response.ok || !data.ok) {
        setReadStatus('error');
        setReadError(copy.readReceiptError);
        return;
      }

      const r = data.receipt;
      setForm((prev) => ({
        ...prev,
        amount: r.amount,
        date: r.date,
        time: r.time,
        upiReference: r.upi_reference,
        receiverUpiId: r.receiver_upi_id,
        receiverName: r.receiver_name,
        payerApp: r.payer_app,
        scammerWords:
          r.scammer_exact_words.length > 0
            ? r.scammer_exact_words.join('\n')
            : prev.scammerWords,
      }));
      setReadStatus('success');
    } catch {
      setReadStatus('error');
      setReadError(copy.readReceiptError);
    } finally {
      setIsReading(false);
    }
  };

  const complaintText = useMemo(
    () => buildComplaintText(form, language),
    [form, language]
  );
  const complaintSubject = useMemo(
    () => buildComplaintSubject(form, language),
    [form, language]
  );
  const mailtoHref = useMemo(
    () => buildMailtoHref(complaintSubject, complaintText),
    [complaintSubject, complaintText]
  );

  const copyComplaintToClipboard = (sourceKey: string) => {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      void navigator.clipboard.writeText(complaintText).catch(() => {});
    }
    setCopiedNotice(sourceKey);
    if (copiedTimerRef.current) window.clearTimeout(copiedTimerRef.current);
    copiedTimerRef.current = window.setTimeout(() => {
      setCopiedNotice(null);
    }, 3000);
  };

  return (
    <div data-screen="already-paid" className="mx-auto w-full max-w-3xl space-y-6">
      <div className="space-y-3">
        <button
          type="button"
          onClick={onBackToCheck}
          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-neutral-600 hover:text-neutral-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 whitespace-nowrap"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{backLabel}</span>
        </button>

        <h1 className="text-3xl font-extrabold tracking-tight text-neutral-950 text-balance sm:text-4xl">
          {copy.pageTitle}
        </h1>
        <p className="text-base leading-relaxed text-neutral-600 sm:text-lg">
          {copy.pageSubtitle}
        </p>
      </div>

      {/* Section 1: Payment screenshot & optional scam chat */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6 space-y-5">
        <h2 className="text-lg font-bold text-neutral-950">{copy.step1Heading}</h2>

        {/* Payment screenshot upload */}
        <div className="space-y-2">
          <span className="block text-sm font-semibold text-neutral-900">
            {copy.paymentUploadLabel}
          </span>
          <input
            ref={paymentInputRef}
            id="payment-receipt-input"
            type="file"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleSelectPaymentFile(file);
              e.target.value = '';
            }}
            className="hidden"
            aria-hidden="true"
            tabIndex={-1}
          />
          {!paymentPreviewUrl ? (
            <button
              type="button"
              onClick={() => paymentInputRef.current?.click()}
              className="flex min-h-[104px] w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-neutral-300 bg-neutral-50/50 px-4 py-5 text-center transition-colors hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-neutral-100 text-neutral-800">
                <Upload className="h-5 w-5" aria-hidden="true" />
              </div>
              <span className="text-base font-semibold text-neutral-900">
                {copy.paymentUploadTitle}
              </span>
              <span className="text-sm text-neutral-600">{copy.paymentUploadSubtitle}</span>
            </button>
          ) : (
            <div className="flex items-start gap-4 rounded-2xl border border-neutral-200 bg-neutral-50/50 p-3.5">
              <img
                src={paymentPreviewUrl}
                alt={copy.paymentUploadLabel}
                className="h-20 w-20 shrink-0 rounded-xl border border-neutral-200 bg-white object-contain"
              />
              <div className="min-w-0 flex-1 space-y-2">
                <p className="truncate text-sm font-semibold text-neutral-900">
                  {paymentFile?.name ?? copy.paymentUploadLabel}
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => paymentInputRef.current?.click()}
                    className="inline-flex min-h-[38px] items-center text-sm font-medium text-neutral-700 underline underline-offset-4 hover:text-neutral-950 whitespace-nowrap"
                  >
                    {copy.changeImage}
                  </button>
                  <span className="text-neutral-300" aria-hidden="true">
                    ·
                  </span>
                  <button
                    type="button"
                    onClick={clearPaymentFile}
                    className="inline-flex min-h-[38px] items-center gap-1 text-sm font-medium text-neutral-700 hover:text-red-700 whitespace-nowrap"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                    {copy.remove}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Optional scam chat screenshot */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-neutral-900">
              {copy.chatUploadLabel}
            </span>
            <span className="text-xs text-neutral-500">{copy.optional}</span>
          </div>
          <input
            ref={chatInputRef}
            id="scam-chat-input"
            type="file"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleSelectChatFile(file);
              e.target.value = '';
            }}
            className="hidden"
            aria-hidden="true"
            tabIndex={-1}
          />
          {!chatPreviewUrl ? (
            <button
              type="button"
              onClick={() => chatInputRef.current?.click()}
              className="flex min-h-[84px] w-full flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-neutral-300 bg-white px-4 py-4 text-center transition-colors hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950"
            >
              <div className="flex items-center gap-2 text-base font-semibold text-neutral-900">
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
                <span>{copy.chatUploadTitle}</span>
              </div>
              <span className="text-sm text-neutral-600">{copy.chatUploadSubtitle}</span>
            </button>
          ) : (
            <div className="flex items-start gap-4 rounded-2xl border border-neutral-200 bg-neutral-50/50 p-3.5">
              <img
                src={chatPreviewUrl}
                alt={copy.chatUploadLabel}
                className="h-16 w-16 shrink-0 rounded-xl border border-neutral-200 bg-white object-cover"
              />
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="truncate text-sm font-semibold text-neutral-900">
                  {chatFile?.name ?? copy.chatUploadLabel}
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => chatInputRef.current?.click()}
                    className="inline-flex min-h-[36px] items-center text-sm font-medium text-neutral-700 underline underline-offset-4 hover:text-neutral-950 whitespace-nowrap"
                  >
                    {copy.changeImage}
                  </button>
                  <button
                    type="button"
                    onClick={clearChatFile}
                    className="inline-flex min-h-[36px] items-center gap-1 text-sm font-medium text-neutral-700 hover:text-red-700 whitespace-nowrap"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                    {copy.remove}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Optional pasted scam chat */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="already-paid-chat-text"
              className="text-sm font-semibold text-neutral-900"
            >
              {copy.chatTextLabel}
            </label>
            <span className="text-xs text-neutral-500">{copy.optional}</span>
          </div>
          <textarea
            id="already-paid-chat-text"
            value={chatText}
            onChange={(e) => setChatText(e.target.value)}
            rows={2}
            maxLength={4000}
            placeholder={copy.chatTextPlaceholder}
            className="w-full resize-y rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-base text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none focus:ring-2 focus:ring-neutral-900/10"
          />
        </div>

        <button
          type="button"
          disabled={isReading}
          data-testid="read-receipt-btn"
          onClick={handleReadReceipt}
          className="flex min-h-[50px] w-full items-center justify-center rounded-2xl bg-neutral-950 px-5 py-3 text-base font-bold text-white transition-colors hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isReading ? copy.readingReceiptButton : copy.readReceiptButton}
        </button>

        {readStatus === 'success' && (
          <p
            data-testid="receipt-read-status"
            className="text-sm font-semibold text-neutral-800"
          >
            {copy.readReceiptSuccess}
          </p>
        )}
        {readError && (
          <p role="alert" className="text-sm font-semibold text-red-700">
            {readError}
          </p>
        )}

        {/* Editable transaction form */}
        <div className="border-t border-neutral-200 pt-5 space-y-4">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-neutral-950">
              {copy.receiptFieldsHeading}
            </h3>
            <p className="text-sm text-neutral-600">{copy.receiptFieldsNote}</p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="receipt-amount" className="block text-sm font-semibold text-neutral-800">
                {copy.fieldAmount}
              </label>
              <input
                id="receipt-amount"
                type="text"
                value={form.amount}
                onChange={(e) => updateField('amount', e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-base font-mono tabular-nums text-neutral-950 focus:border-neutral-950 focus:outline-none focus:ring-2 focus:ring-neutral-900/10"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="receipt-utr" className="block text-sm font-semibold text-neutral-800">
                {copy.fieldUpiRef}
              </label>
              <input
                id="receipt-utr"
                type="text"
                inputMode="numeric"
                maxLength={20}
                value={form.upiReference}
                onChange={(e) => updateField('upiReference', e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-base font-mono tabular-nums text-neutral-950 focus:border-neutral-950 focus:outline-none focus:ring-2 focus:ring-neutral-900/10"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="receipt-date" className="block text-sm font-semibold text-neutral-800">
                {copy.fieldDate}
              </label>
              <input
                id="receipt-date"
                type="text"
                value={form.date}
                onChange={(e) => updateField('date', e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-base text-neutral-950 focus:border-neutral-950 focus:outline-none focus:ring-2 focus:ring-neutral-900/10"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="receipt-time" className="block text-sm font-semibold text-neutral-800">
                {copy.fieldTime}
              </label>
              <input
                id="receipt-time"
                type="text"
                value={form.time}
                onChange={(e) => updateField('time', e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-base text-neutral-950 focus:border-neutral-950 focus:outline-none focus:ring-2 focus:ring-neutral-900/10"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="receipt-receiver-upi"
                className="block text-sm font-semibold text-neutral-800"
              >
                {copy.fieldReceiverUpi}
              </label>
              <input
                id="receipt-receiver-upi"
                type="text"
                value={form.receiverUpiId}
                onChange={(e) => updateField('receiverUpiId', e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-base font-mono text-neutral-950 focus:border-neutral-950 focus:outline-none focus:ring-2 focus:ring-neutral-900/10"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="receipt-receiver-name"
                className="block text-sm font-semibold text-neutral-800"
              >
                {copy.fieldReceiverName}
              </label>
              <input
                id="receipt-receiver-name"
                type="text"
                value={form.receiverName}
                onChange={(e) => updateField('receiverName', e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-base text-neutral-950 focus:border-neutral-950 focus:outline-none focus:ring-2 focus:ring-neutral-900/10"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label
                htmlFor="receipt-payer-app"
                className="block text-sm font-semibold text-neutral-800"
              >
                {copy.fieldPayerApp}
              </label>
              <input
                id="receipt-payer-app"
                type="text"
                value={form.payerApp}
                onChange={(e) => updateField('payerApp', e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-base text-neutral-950 focus:border-neutral-950 focus:outline-none focus:ring-2 focus:ring-neutral-900/10"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label
                htmlFor="receipt-scammer-words"
                className="block text-sm font-semibold text-neutral-800"
              >
                {copy.fieldScammerWords}
              </label>
              <textarea
                id="receipt-scammer-words"
                rows={2}
                value={form.scammerWords}
                onChange={(e) => updateField('scammerWords', e.target.value)}
                placeholder={copy.fieldScammerWordsPlaceholder}
                className="w-full resize-y rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-base text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none focus:ring-2 focus:ring-neutral-900/10"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: User's own details (strictly browser-only) */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6 space-y-4">
        <div className="space-y-1.5">
          <h2 className="text-lg font-bold text-neutral-950">{copy.step2Heading}</h2>
          <p className="flex items-start gap-2 text-sm leading-relaxed text-neutral-600">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-neutral-500" aria-hidden="true" />
            <span>{copy.browserOnlyNote}</span>
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <label htmlFor="user-name" className="block text-sm font-semibold text-neutral-800">
              {copy.fieldUserName}
            </label>
            <input
              id="user-name"
              type="text"
              autoComplete="off"
              value={form.userName}
              onChange={(e) => updateField('userName', e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-base text-neutral-950 focus:border-neutral-950 focus:outline-none focus:ring-2 focus:ring-neutral-900/10"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="user-mobile" className="block text-sm font-semibold text-neutral-800">
              {copy.fieldUserMobile}
            </label>
            <input
              id="user-mobile"
              type="tel"
              autoComplete="off"
              value={form.userMobile}
              onChange={(e) => updateField('userMobile', e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-base font-mono tabular-nums text-neutral-950 focus:border-neutral-950 focus:outline-none focus:ring-2 focus:ring-neutral-900/10"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="user-bank" className="block text-sm font-semibold text-neutral-800">
              {copy.fieldUserBank}
            </label>
            <input
              id="user-bank"
              type="text"
              autoComplete="off"
              value={form.userBank}
              onChange={(e) => updateField('userBank', e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-base text-neutral-950 focus:border-neutral-950 focus:outline-none focus:ring-2 focus:ring-neutral-900/10"
            />
          </div>
        </div>
      </section>

      {/* Section 3: Generated Complaint */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="text-lg font-bold text-neutral-950">{copy.step3Heading}</h2>
            <p className="text-sm text-neutral-600">{copy.step3Subtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => copyComplaintToClipboard('preview')}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 py-2 text-sm font-semibold text-neutral-900 hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 whitespace-nowrap shrink-0"
          >
            {copiedNotice === 'preview' ? (
              <>
                <Check className="h-4 w-4 text-neutral-900" aria-hidden="true" />
                <span>{copy.copiedLabel}</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                <span>{copy.copyComplaintButton}</span>
              </>
            )}
          </button>
        </div>

        <pre
          data-testid="complaint-text"
          className="overflow-x-auto whitespace-pre-wrap break-words rounded-xl border border-neutral-200 bg-neutral-50 p-4 font-sans text-sm leading-relaxed text-neutral-900 sm:text-[15px]"
        >
          {complaintText}
        </pre>
      </section>

      {/* Section 4: Ordered action steps a -> e */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6 space-y-4">
        <div className="space-y-1.5">
          <h2 className="text-lg font-bold text-neutral-950">{copy.step4Heading}</h2>
          <p className="text-sm leading-relaxed text-neutral-600">{copy.step4Disclaimer}</p>
        </div>

        <ol className="divide-y divide-neutral-200">
          {/* a. Call 1930 now */}
          <li className="space-y-2.5 py-4 first:pt-1">
            <div className="space-y-0.5">
              <h3 className="text-base font-bold text-neutral-950">{copy.actionCall1930Title}</h3>
              <p className="text-sm text-neutral-600">{copy.actionCall1930Desc}</p>
            </div>
            <a
              href="tel:1930"
              data-testid="step-call-1930"
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-red-700 px-5 py-3 text-base font-bold text-white transition-colors hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 sm:w-auto"
            >
              <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{copy.actionCall1930Button}</span>
            </a>
          </li>

          {/* b. Report on cybercrime.gov.in */}
          <li className="space-y-2.5 py-4">
            <div className="space-y-0.5">
              <h3 className="text-base font-bold text-neutral-950">
                {copy.actionCybercrimeTitle}
              </h3>
              <p className="text-sm text-neutral-600">{copy.actionCybercrimeDesc}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <a
                href={REPORT_URLS.cybercrime}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="step-cybercrime"
                onClick={() => copyComplaintToClipboard('cybercrime')}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-neutral-950 px-5 py-3 text-base font-bold text-white transition-colors hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 sm:w-auto"
              >
                <span>{copy.actionCybercrimeButton}</span>
                <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>
              {copiedNotice === 'cybercrime' && (
                <span className="text-sm font-semibold text-neutral-700">
                  {copy.copiedAndOpeningNote}
                </span>
              )}
            </div>
          </li>

          {/* c. Email my bank or UPI app */}
          <li className="space-y-2.5 py-4">
            <div className="space-y-0.5">
              <h3 className="text-base font-bold text-neutral-950">{copy.actionEmailTitle}</h3>
              <p className="text-sm text-neutral-600">{copy.actionEmailDesc}</p>
            </div>
            <a
              href={mailtoHref}
              data-testid="step-email-bank"
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white px-5 py-3 text-base font-bold text-neutral-950 transition-colors hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 sm:w-auto"
            >
              <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{copy.actionEmailButton}</span>
            </a>
          </li>

          {/* d. If not solved: NPCI */}
          <li className="space-y-2.5 py-4">
            <div className="space-y-0.5">
              <h3 className="text-base font-bold text-neutral-950">{copy.actionNpciTitle}</h3>
              <p className="text-sm text-neutral-600">{copy.actionNpciDesc}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <a
                href={REPORT_URLS.npci}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="step-npci"
                onClick={() => copyComplaintToClipboard('npci')}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white px-5 py-3 text-base font-bold text-neutral-950 transition-colors hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 sm:w-auto"
              >
                <span>{copy.actionNpciButton}</span>
                <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>
              {copiedNotice === 'npci' && (
                <span className="text-sm font-semibold text-neutral-700">
                  {copy.copiedAndOpeningNote}
                </span>
              )}
            </div>
          </li>

          {/* e. If no money was lost: Chakshu */}
          <li className="space-y-2.5 pt-4">
            <div className="space-y-0.5">
              <h3 className="text-base font-bold text-neutral-950">{copy.actionChakshuTitle}</h3>
              <p className="text-sm text-neutral-600">{copy.actionChakshuDesc}</p>
            </div>
            <a
              href={REPORT_URLS.chakshu}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="step-chakshu"
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white px-5 py-3 text-base font-bold text-neutral-950 transition-colors hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 sm:w-auto"
            >
              <span>{copy.actionChakshuButton}</span>
              <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
            </a>
          </li>
        </ol>
      </section>
    </div>
  );
}
