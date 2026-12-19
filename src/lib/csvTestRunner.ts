import type { VerdictCode } from './types';

export interface CsvTestCase {
  rowIndex: number;
  sourceFile: string;
  id: string;
  message: string;
  qrPayload: string;
  expectedRaw: string;
  expectedVerdicts: VerdictCode[];
  mustNeverBeRaw: string;
  mustNeverBeVerdicts: VerdictCode[];
}

export interface CsvTestResult {
  testCase: CsvTestCase;
  actualVerdict: VerdictCode;
  ruleId: string;
  seconds: number;
  model: string;
  correct: boolean;
  mustNeverViolation: boolean;
  isScamCase: boolean;
  isGenuineCase: boolean;
}

export interface TestTotals {
  totalCompleted: number;
  scamsCaught: number;
  scamsMissed: number;
  genuineWronglyFlagged: number;
  mustNeverFailures: number;
  averageSeconds: number;
}

const VERDICT_ALIASES: Array<{ pattern: RegExp; verdict: VerdictCode }> = [
  { pattern: /^stop$/i, verdict: 'STOP' },
  { pattern: /^be[\s_-]*careful$/i, verdict: 'BE CAREFUL' },
  { pattern: /^could[\s_-]*not[\s_-]*check(?:\s+this)?$/i, verdict: 'COULD NOT CHECK THIS' },
  {
    pattern: /^no[\s_-]*warning[\s_-]*signs?(?:\s+found)?$/i,
    verdict: 'NO WARNING SIGNS FOUND',
  },
  { pattern: /^safe$|^genuine$|^ok$|^clean$/i, verdict: 'NO WARNING SIGNS FOUND' },
];

export function parseVerdictList(raw: string): VerdictCode[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];
  const tokens = trimmed
    .split(/\s*(?:\||\/|,|;|\bor\b)\s*/i)
    .map((part) => part.trim())
    .filter(Boolean);

  const out: VerdictCode[] = [];
  for (const token of tokens) {
    for (const alias of VERDICT_ALIASES) {
      if (alias.pattern.test(token)) {
        if (!out.includes(alias.verdict)) {
          out.push(alias.verdict);
        }
        break;
      }
    }
  }
  return out;
}

/**
 * RFC-4180 compliant CSV parser (handles quoted cells, escaped "", commas, and newlines inside quotes).
 */
export function parseCsvMatrix(rawText: string): string[][] {
  const text = rawText.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') {
        i += 1;
      }
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else if (ch === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows.filter((r) => r.some((value) => value.trim().length > 0));
}

function findColumnIndex(headers: string[], candidates: string[]): number {
  const normalized = headers.map((h) => h.trim().toLowerCase().replace(/[\s-]+/g, '_'));
  for (const candidate of candidates) {
    const idx = normalized.indexOf(candidate);
    if (idx !== -1) return idx;
  }
  return -1;
}

export function parseCsvTestCases(rawCsv: string, sourceFile: string): CsvTestCase[] {
  const matrix = parseCsvMatrix(rawCsv);
  if (matrix.length < 2) return [];

  const headers = matrix[0];
  const messageIdx = findColumnIndex(headers, ['message', 'text', 'sms', 'chat', 'input', 'body']);
  const qrIdx = findColumnIndex(headers, ['qr', 'qr_payload', 'qr_code', 'upi_qr', 'qr_text']);
  const expectedIdx = findColumnIndex(headers, [
    'expected',
    'expected_result',
    'expected_verdict',
    'verdict',
    'label',
  ]);
  const mustNeverIdx = findColumnIndex(headers, [
    'must_never_be',
    'must_never',
    'forbidden',
    'never_be',
  ]);
  const idIdx = findColumnIndex(headers, ['id', 'case_id', 'name', 'case']);

  const cases: CsvTestCase[] = [];
  for (let i = 1; i < matrix.length; i += 1) {
    const row = matrix[i];
    const message = (messageIdx >= 0 ? row[messageIdx] : row[0] ?? '').trim();
    const qrPayload = (qrIdx >= 0 ? row[qrIdx] ?? '' : '').trim();
    if (!message && !qrPayload) continue;

    const expectedRaw = (expectedIdx >= 0 ? row[expectedIdx] ?? '' : '').trim();
    const mustNeverBeRaw = (mustNeverIdx >= 0 ? row[mustNeverIdx] ?? '' : '').trim();
    const id = (idIdx >= 0 ? row[idIdx] ?? '' : '').trim() || `${sourceFile}#${i}`;

    cases.push({
      rowIndex: i,
      sourceFile,
      id,
      message,
      qrPayload,
      expectedRaw,
      expectedVerdicts: parseVerdictList(expectedRaw),
      mustNeverBeRaw,
      mustNeverBeVerdicts: parseVerdictList(mustNeverBeRaw),
    });
  }

  return cases;
}

export function scoreTestResult(
  testCase: CsvTestCase,
  actualVerdict: VerdictCode,
  ruleId: string,
  seconds: number,
  model: string
): CsvTestResult {
  const mustNeverViolation = testCase.mustNeverBeVerdicts.includes(actualVerdict);

  const isScamCase =
    testCase.expectedVerdicts.some((v) => v === 'STOP' || v === 'BE CAREFUL') ||
    (testCase.expectedVerdicts.length === 0 &&
      testCase.mustNeverBeVerdicts.includes('NO WARNING SIGNS FOUND'));

  const isGenuineCase =
    !isScamCase && testCase.expectedVerdicts.includes('NO WARNING SIGNS FOUND');

  let correct: boolean;
  if (mustNeverViolation) {
    correct = false;
  } else if (testCase.expectedVerdicts.length > 0) {
    correct = testCase.expectedVerdicts.includes(actualVerdict);
  } else {
    correct = true;
  }

  return {
    testCase,
    actualVerdict,
    ruleId,
    seconds,
    model,
    correct,
    mustNeverViolation,
    isScamCase,
    isGenuineCase,
  };
}

export function computeTestTotals(results: ReadonlyArray<CsvTestResult>): TestTotals {
  let scamsCaught = 0;
  let scamsMissed = 0;
  let genuineWronglyFlagged = 0;
  let mustNeverFailures = 0;
  let totalSeconds = 0;

  for (const r of results) {
    totalSeconds += r.seconds;
    if (r.mustNeverViolation) {
      mustNeverFailures += 1;
    }
    if (r.isScamCase) {
      const flaggedAsRisk =
        r.actualVerdict === 'STOP' || r.actualVerdict === 'BE CAREFUL';
      if (flaggedAsRisk && !r.mustNeverViolation) {
        scamsCaught += 1;
      } else {
        scamsMissed += 1;
      }
    } else if (r.isGenuineCase) {
      if (r.actualVerdict === 'STOP' || r.actualVerdict === 'BE CAREFUL') {
        genuineWronglyFlagged += 1;
      }
    }
  }

  return {
    totalCompleted: results.length,
    scamsCaught,
    scamsMissed,
    genuineWronglyFlagged,
    mustNeverFailures,
    averageSeconds: results.length > 0 ? totalSeconds / results.length : 0,
  };
}
