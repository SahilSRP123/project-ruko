import React from 'react';
import { ArrowLeft, Code2, ExternalLink, Globe, ShieldAlert, Smartphone } from 'lucide-react';
import type { Language } from '../lib/i18n';
import { INFO_PAGES_COPY, OLX_REPORT_URL } from '../lib/infoPages';

interface AboutScreenProps {
  language: Language;
  onBackToCheck: () => void;
}

export function AboutScreen({ language, onBackToCheck }: AboutScreenProps) {
  const copy = INFO_PAGES_COPY[language];
  const about = copy.about;

  return (
    <div data-screen="about" className="mx-auto w-full max-w-3xl space-y-6">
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
          {about.title}
        </h1>
        <p className="text-lg leading-relaxed text-neutral-700">{about.intro}</p>
      </div>

      {/* Who it is for */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6">
        <h2 className="text-lg font-bold text-neutral-950">{about.whoHeading}</h2>
        <ul className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {about.whoItems.map((item) => (
            <li
              key={item}
              className="rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-base font-medium text-neutral-900"
            >
              {item}
            </li>
          ))}
        </ul>
      </section>

      {/* Why we built it */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6 space-y-3">
        <h2 className="text-lg font-bold text-neutral-950">{about.whyHeading}</h2>
        <p className="text-base leading-relaxed text-neutral-700 sm:text-[17px]">
          {about.whyBodyBeforeLink}
          <a
            href={OLX_REPORT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-baseline gap-1 font-semibold text-neutral-950 underline underline-offset-4 hover:text-red-800"
          >
            <span>{about.whySourceLabel}</span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0 self-center" aria-hidden="true" />
          </a>
          {about.whyBodyAfterLink}
        </p>
      </section>

      {/* Ready on Web, App & API */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6 space-y-3">
        <h2 className="text-lg font-bold text-neutral-950">{about.waysHeading}</h2>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {about.waysItems.map((way) => {
            const Icon = way.id === 'web' ? Globe : way.id === 'app' ? Smartphone : Code2;
            return (
              <li
                key={way.id}
                className="flex flex-col gap-2 rounded-xl border border-neutral-200 bg-neutral-50 p-4"
              >
                <div className="flex items-center gap-2 text-neutral-950">
                  <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span className="text-base font-bold">{way.title}</span>
                </div>
                <p className="text-sm leading-relaxed text-neutral-700">{way.detail}</p>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Police advice */}
      <section className="rounded-2xl border border-red-200 bg-red-50 p-5 sm:p-6">
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-700 text-white">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h2 className="text-sm font-bold uppercase tracking-wide text-red-900">
              {about.policeHeading}
            </h2>
            <blockquote className="text-lg font-bold leading-snug text-red-950 sm:text-xl">
              &ldquo;{about.policeQuote}&rdquo;
            </blockquote>
          </div>
        </div>
      </section>
    </div>
  );
}
