import React, { useRef, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { UI_STRINGS, type Language } from '../lib/i18n';
import { formatRupees } from '../lib/upi';
import type { ParsedQr } from '../lib/types';

interface ChatScreenshotCardProps {
  language: Language;
  previewUrl: string | null;
  fileName: string | null;
  detectedQr: ParsedQr | null;
  isScanningQr: boolean;
  onSelectFile: (file: File) => void;
  onClear: () => void;
}

export function ChatScreenshotCard({
  language,
  previewUrl,
  fileName,
  detectedQr,
  isScanningQr,
  onSelectFile,
  onClear,
}: ChatScreenshotCardProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const t = UI_STRINGS[language];

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onSelectFile(file);
    }
    event.target.value = '';
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      onSelectFile(file);
    }
  };

  const hasImage = Boolean(previewUrl);

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-base font-semibold text-neutral-900">
          {t.chatSectionLabel}
        </span>
        <span className="text-sm text-neutral-500">{t.optional}</span>
      </div>

      <input
        ref={inputRef}
        id="chat-screenshot-input"
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
      />

      {!hasImage ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`rounded-2xl border border-dashed transition-colors ${
            isDragging
              ? 'border-neutral-900 bg-neutral-100'
              : 'border-neutral-300 bg-white'
          }`}
        >
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex min-h-[104px] w-full flex-col items-center justify-center gap-2 rounded-2xl px-5 py-5 text-center transition-colors hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-neutral-100 text-neutral-800">
              <ImagePlus className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="space-y-0.5">
              <span className="block text-base font-semibold text-neutral-900">
                {t.chatUploadTitle}
              </span>
              <span className="block text-sm text-neutral-600">
                {t.chatUploadSubtitle}
              </span>
            </div>
          </button>
        </div>
      ) : (
        <div className="rounded-2xl border border-neutral-200 bg-white p-4">
          <div className="flex items-start gap-4">
            <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50">
              {previewUrl && (
                <img
                  src={previewUrl}
                  alt={fileName ? `${t.chatSectionLabel}: ${fileName}` : t.chatSectionLabel}
                  className="h-full w-full object-cover"
                />
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-1.5">
              {isScanningQr ? (
                <p className="text-base font-semibold text-neutral-900">
                  {t.chatScanning}
                </p>
              ) : detectedQr ? (
                <>
                  <p className="text-base font-semibold text-neutral-900">
                    {t.chatReadyWithQr}
                  </p>
                  <div className="space-y-0.5 text-sm text-neutral-700">
                    {detectedQr.name && (
                      <p className="truncate">
                        <span className="text-neutral-500">{t.labelName}: </span>
                        <span className="font-medium text-neutral-900">{detectedQr.name}</span>
                      </p>
                    )}
                    {detectedQr.payee && (
                      <p className="break-all font-mono text-[13px] text-neutral-800">
                        <span className="font-sans text-neutral-500">{t.labelPayee}: </span>
                        {detectedQr.payee}
                      </p>
                    )}
                    {detectedQr.amount && (
                      <p className="tabular-nums">
                        <span className="text-neutral-500">{t.labelAmount}: </span>
                        <span className="font-mono font-semibold text-neutral-900">
                          {formatRupees(detectedQr.amount)}
                        </span>
                      </p>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <p className="text-base font-semibold text-neutral-900">
                    {t.chatReady}
                  </p>
                  <p className="text-sm text-neutral-600">
                    {t.chatReadyHint}
                  </p>
                </>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="inline-flex min-h-[40px] items-center text-sm font-medium text-neutral-700 underline underline-offset-4 hover:text-neutral-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 whitespace-nowrap shrink-0"
                >
                  {t.chatChangeScreenshot}
                </button>
                <span className="text-neutral-300" aria-hidden="true">
                  ·
                </span>
                <button
                  type="button"
                  onClick={onClear}
                  aria-label={t.removeChatAria}
                  className="inline-flex min-h-[40px] items-center gap-1 text-sm font-medium text-neutral-700 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 whitespace-nowrap shrink-0"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                  {t.remove}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
