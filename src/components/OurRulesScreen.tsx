import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { UI_STRINGS, type Language } from '../lib/i18n';
import { INFO_PAGES_COPY } from '../lib/infoPages';
import { RULE_DEFINITIONS, RULES_VERSION, type RuleDefinition } from '../lib/rules';
import type { VerdictCode } from '../lib/types';

interface OurRulesScreenProps {
  language: Language;
  onBackToCheck: () => void;
}

const VERDICT_TEXT_CLASS: Record<VerdictCode, string> = {
  STOP: 'text-red-800',
  'BE CAREFUL': 'text-amber-900',
  'COULD NOT CHECK THIS': 'text-slate-700',
  'NO WARNING SIGNS FOUND': 'text-slate-900',
};

function RuleListSection({
  heading,
  rules,
  language,
  rulePrefix,
}: {
  heading: string;
  rules: ReadonlyArray<RuleDefinition>;
  language: Language;
  rulePrefix: string;
}) {
  const t = UI_STRINGS[language];

  return (
    <section className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6">
      <h2 className="text-lg font-bold text-neutral-950">{heading}</h2>
      <ol className="mt-3 divide-y divide-neutral-100">
        {rules.map((rule) => {
          const displayId =
            rule.ruleNumber !== null ? `${rulePrefix} ${rule.ruleNumber}` : rule.id;
          return (
            <li
              key={rule.id}
              data-rule-item={rule.id}
              data-rule-verdict={rule.verdict}
              className="flex flex-col gap-1.5 py-3.5 first:pt-1 last:pb-0 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                  <span className="font-mono text-sm font-bold text-neutral-950 shrink-0">
                    {displayId}
                  </span>
                  <span
                    className={`text-sm font-extrabold tracking-tight sm:hidden ${VERDICT_TEXT_CLASS[rule.verdict]}`}
                  >
                    {t.verdicts[rule.verdict]}
                  </span>
                </div>
                <p className="text-base leading-relaxed text-neutral-700">
                  {rule.plainDescription[language]}
                </p>
              </div>
              <span
                className={`hidden shrink-0 text-right text-sm font-extrabold tracking-tight sm:inline ${VERDICT_TEXT_CLASS[rule.verdict]}`}
              >
                {t.verdicts[rule.verdict]}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function OurRulesScreen({ language, onBackToCheck }: OurRulesScreenProps) {
  const copy = INFO_PAGES_COPY[language];
  const rulesCopy = copy.rules;

  const qrRules = RULE_DEFINITIONS.filter((rule) => rule.group === 'qr');
  const messageRules = RULE_DEFINITIONS.filter((rule) => rule.group === 'message');

  return (
    <div data-screen="rules" className="mx-auto w-full max-w-3xl space-y-6">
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

        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-3xl font-extrabold tracking-tight text-neutral-950 text-balance sm:text-4xl">
            {rulesCopy.title}
          </h1>
          <p
            data-testid="rules-version"
            className="font-mono text-sm font-semibold text-neutral-600"
          >
            {rulesCopy.versionLabel}: v{RULES_VERSION}
          </p>
        </div>

        <p className="text-base leading-relaxed text-neutral-600 sm:text-lg">
          {rulesCopy.subtitle}
        </p>
      </div>

      <RuleListSection
        heading={rulesCopy.qrGroupHeading}
        rules={qrRules}
        language={language}
        rulePrefix={rulesCopy.rulePrefix}
      />

      <RuleListSection
        heading={rulesCopy.messageGroupHeading}
        rules={messageRules}
        language={language}
        rulePrefix={rulesCopy.rulePrefix}
      />
    </div>
  );
}
