import React from 'react';
import { ArrowLeft, Ban, Languages, Scale, Upload } from 'lucide-react';
import type { Language } from '../lib/i18n';
import { INFO_PAGES_COPY } from '../lib/infoPages';

interface HowItWorksScreenProps {
  language: Language;
  onBackToCheck: () => void;
}

const STEP_ICONS = [Upload, Scale, Languages] as const;

export function HowItWorksScreen({ language, onBackToCheck }: HowItWorksScreenProps) {
  const copy = INFO_PAGES_COPY[language];
  const how = copy.howItWorks;

  return (
    <div data-screen="how-it-works" className="mx-auto w-full max-w-3xl space-y-6">
      <div className="space-y-3">
        <button
          type="button"
          onClick={onBackToCheck}
          aria-label={copy.backToCheck}
          className="inline-flex min-h-[48px] items-center gap-1.5 text-base font-semibold text-neutral-700 hover:text-neutral-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 whitespace-nowrap"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{copy.backToCheck}</span>
        </button>

        <h1 className="text-3xl font-extrabold tracking-tight text-neutral-950 text-balance sm:text-4xl">
          {how.title}
        </h1>
        <p className="text-base leading-relaxed text-neutral-600 sm:text-lg">
          {how.subtitle}
        </p>
      </div>

      {/* 3 steps with simple icons */}
      <ol className="space-y-3">
        {how.steps.map((step, index) => {
          const Icon = STEP_ICONS[index] ?? Upload;
          return (
            <li
              key={step.stepLabel}
              className="flex items-start gap-4 rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-neutral-100 text-neutral-900">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-bold uppercase tracking-wide text-neutral-500">
                  {step.stepLabel}
                </p>
                <h2 className="text-lg font-bold leading-snug text-neutral-950">
                  {step.title}
                </h2>
                <p className="text-base leading-relaxed text-neutral-600">
                  {step.detail}
                </p>
              </div>
            </li>
          );
        })}
      </ol>

      {/* What Ruko never does */}
      <section className="rounded-2xl border border-red-200 bg-red-50/70 p-5 sm:p-6">
        <div className="flex items-center gap-2.5">
          <Ban className="h-5 w-5 shrink-0 text-red-800" aria-hidden="true" />
          <h2 className="text-lg font-bold text-red-950">{how.neverDoesHeading}</h2>
        </div>
        <ul className="mt-3 space-y-2 text-base font-medium leading-relaxed text-red-950">
          {how.neverDoesItems.map((item) => (
            <li key={item} className="flex items-start gap-2.5">
              <span
                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-red-700"
                aria-hidden="true"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Built with Google */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6">
        <h2 className="text-base font-bold text-neutral-950">{how.builtWithHeading}</h2>
        <ul className="mt-3 divide-y divide-neutral-100 text-base font-medium text-neutral-800">
          {how.builtWithItems.map((item) => (
            <li key={item} className="py-2.5 first:pt-0 last:pb-0">
              {item}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
