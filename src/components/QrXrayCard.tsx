import React from 'react';
import { ScanSearch } from 'lucide-react';
import { UI_STRINGS, type Language, type UiStrings } from '../lib/i18n';
import { formatRupees } from '../lib/upi';
import type { ParsedQr } from '../lib/types';

interface QrXrayCardProps {
  language: Language;
  qr: ParsedQr;
}

interface XrayRow {
  label: string;
  code?: string;
  value: string;
  mono?: boolean;
  emphasis?: 'danger' | 'warn' | 'normal';
}

function buildXrayRows(qr: ParsedQr, t: UiStrings): XrayRow[] {
  if (qr.kind === 'upi_pay' || qr.kind === 'upi_mandate') {
    const rows: XrayRow[] = [
      {
        label: t.xrayWhoGetsMoney,
        code: 'pa',
        value: qr.payee || t.notListed,
        mono: Boolean(qr.payee),
      },
      {
        label: t.xrayNameShown,
        code: 'pn',
        value: qr.name || t.notListed,
      },
      {
        label: t.xrayAmount,
        code: 'am',
        value: qr.amount ? formatRupees(qr.amount) : t.xrayYouTypeAmount,
        mono: Boolean(qr.amount),
      },
    ];

    if (qr.note) {
      rows.push({
        label: t.xrayNote,
        code: 'tn',
        value: qr.note,
      });
    }

    rows.push({
      label: t.xrayMerchantCode,
      code: 'mc',
      value: qr.isPersonNotShop
        ? t.xrayPersonNotShop
        : t.xrayRegisteredShop(qr.merchantCode),
      mono: !qr.isPersonNotShop,
      emphasis: qr.isPersonNotShop ? 'warn' : 'normal',
    });

    if (qr.orderRef) {
      rows.push({
        label: t.xrayOrderRef,
        code: 'tr',
        value: qr.orderRef,
        mono: true,
      });
    }

    if (qr.hasSignature) {
      rows.push({
        label: t.xraySignature,
        code: 'sign',
        value: t.xraySignedMerchant,
      });
    }

    if (qr.kind === 'upi_mandate') {
      rows.push(
        {
          label: t.xrayMandateName,
          code: 'mn',
          value: qr.mandateName || t.notListed,
        },
        {
          label: t.xrayRepeats,
          code: 'recur',
          value: qr.recur || t.notListed,
          mono: Boolean(qr.recur),
        },
        {
          label: t.xrayAmountRule,
          code: 'amrule',
          value: qr.amrule || t.notListed,
          mono: Boolean(qr.amrule),
        }
      );
    }

    return rows;
  }

  if (qr.kind === 'website_link') {
    return [
      {
        label: t.xrayWebsiteAddress,
        value: qr.raw.length > 160 ? `${qr.raw.slice(0, 160)}...` : qr.raw,
        mono: true,
      },
    ];
  }

  return [
    {
      label: t.xrayContent,
      value: qr.raw.length > 160 ? `${qr.raw.slice(0, 160)}...` : qr.raw,
      mono: true,
    },
  ];
}

export function QrXrayCard({ language, qr }: QrXrayCardProps) {
  const t = UI_STRINGS[language];
  const rows = buildXrayRows(qr, t);
  const typeTone =
    qr.kind === 'upi_mandate'
      ? 'text-red-800'
      : qr.kind === 'website_link'
        ? 'text-amber-900'
        : 'text-neutral-950';

  return (
    <section
      aria-label={t.xrayHeading}
      data-testid="qr-xray-card"
      className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6"
    >
      <div className="flex items-center gap-2.5">
        <ScanSearch className="h-5 w-5 shrink-0 text-neutral-700" aria-hidden="true" />
        <h3 className="text-base font-bold text-neutral-950">{t.xrayHeading}</h3>
      </div>

      <div className="mt-3 border-b border-neutral-100 pb-3.5">
        <p className="text-xs font-medium text-neutral-500">{t.xrayTypeLabel}</p>
        <p className={`mt-1 text-lg font-bold leading-snug ${typeTone}`}>
          {t.xrayTypes[qr.kind]}
        </p>
      </div>

      <dl className="divide-y divide-neutral-100">
        {rows.map((row) => (
          <div
            key={`${row.label}-${row.code ?? ''}`}
            className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
          >
            <dt className="text-sm text-neutral-500 shrink-0">
              <span>{row.label}</span>
              {row.code && (
                <span className="ml-1.5 font-mono text-xs text-neutral-400">
                  ({row.code})
                </span>
              )}
            </dt>
            <dd
              className={`break-all text-sm font-medium sm:text-right ${
                row.mono ? 'font-mono text-[13px] tabular-nums' : ''
              } ${
                row.emphasis === 'warn'
                  ? 'text-amber-900'
                  : row.emphasis === 'danger'
                    ? 'text-red-800'
                    : 'text-neutral-900'
              }`}
            >
              {row.value}
            </dd>
          </div>
        ))}
      </dl>

      <p className="mt-3 border-t border-neutral-200 pt-3.5 text-sm font-semibold leading-relaxed text-neutral-900">
        {t.neverGiveMoneyWarning}
      </p>
    </section>
  );
}
