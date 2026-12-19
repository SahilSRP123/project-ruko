import type {
  MessageAnalysis,
  MessageClaim,
  MessageTopic,
  ParsedQr,
  RuleResult,
} from './types';

const VALID_CLAIMS = new Set<MessageClaim>(['receive_money', 'pay_money', 'none']);
const VALID_TOPICS = new Set<MessageTopic>(['kyc', 'refund', 'prize', 'parcel', 'other']);
const FLAGGED_LINK_TOPICS = new Set<MessageTopic>(['kyc', 'refund', 'prize', 'parcel']);

// Q2: keywords in QR tn or pn claiming the user receives money
const QR_RECEIVE_KEYWORDS =
  /\b(receive|received|receiving|refund|refunds|cashback|cash\s*back|prize|prizes|reward|rewards|credit|credited|verification)\b/i;

// Q3: official / bank / government / police / customer care / big company names
const OFFICIAL_OR_BRAND_NAME_PATTERN =
  /\b(sbi|state\s*bank|hdfc|icici|axis\s*bank|kotak|pnb|punjab\s*national|bank\s*of\s*baroda|canara\s*bank|union\s*bank|indusind|yes\s*bank|idfc|rbi|reserve\s*bank|bank|paytm|phonepe|gpay|google\s*pay|bhim|npci|upi|govt|government|ministry|income\s*tax|gst|aadhaar|aadhar|uidai|pan\s*card|passport|police|cyber\s*cell|cyber\s*crime|cybercrime|cbi|court|customs|india\s*post|post\s*office|epfo|lic|irctc|railways|bescom|mseb|bses|tata\s*power|electricity|challan|rto|trai|customer\s*care|customer\s*support|helpdesk|help\s*desk|helpline|support\s*desk|service\s*cent(?:er|re)|kyc|official|care\s*team|amazon|flipkart|meesho|myntra|olx|quikr|swiggy|zomato|uber|ola|airtel|jio|vodafone|bsnl|blue\s*dart|bluedart|delhivery|dtdc|fedex|dhl|ekart|apple|google|microsoft|meta|whatsapp|netflix|hotstar|tata|reliance|adani|infosys|tcs)\b/i;

function toBoolean(value: unknown): boolean {
  return value === true;
}

function toStringValue(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export function parseNumericAmount(raw: string): number | null {
  const cleaned = raw.trim();
  if (!cleaned) return null;
  const match = cleaned.match(/\d[\d,]*(?:\.\d{1,2})?/);
  if (!match) return null;
  const parsed = Number(match[0].replace(/,/g, ''));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function tokenizeName(raw: string): string[] {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length >= 2);
}

export function namesClearlyDiffer(screenName: string, qrName: string): boolean {
  const screenTokens = tokenizeName(screenName);
  const qrTokens = tokenizeName(qrName);
  if (screenTokens.length === 0 || qrTokens.length === 0) {
    return false;
  }

  const qrSet = new Set(qrTokens);
  const hasOverlap = screenTokens.some((token) => qrSet.has(token));
  if (hasOverlap) {
    return false;
  }

  // Also check joined compact string in case of spacing differences ("SaiKirana" vs "Sai Kirana")
  const compactScreen = screenTokens.join('');
  const compactQr = qrTokens.join('');
  if (compactScreen.includes(compactQr) || compactQr.includes(compactScreen)) {
    return false;
  }

  return true;
}

export function looksLikeOfficialOrBrandName(name: string): boolean {
  const trimmed = name.trim();
  if (!trimmed) return false;
  return OFFICIAL_OR_BRAND_NAME_PATTERN.test(trimmed);
}

export function validateMessageAnalysis(raw: unknown): MessageAnalysis | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return null;
  }

  const obj = raw as Record<string, unknown>;
  const rawClaim = toStringValue(obj.claim);
  const rawTopic = toStringValue(obj.topic);

  if (!VALID_CLAIMS.has(rawClaim as MessageClaim)) {
    return null;
  }
  if (!VALID_TOPICS.has(rawTopic as MessageTopic)) {
    return null;
  }
  if (typeof obj.readable !== 'boolean') {
    return null;
  }

  const evidence: string[] = [];
  if (Array.isArray(obj.evidence)) {
    for (const item of obj.evidence) {
      if (typeof item === 'string') {
        const cleaned = item.trim();
        if (cleaned.length > 0 && cleaned.length <= 300) {
          evidence.push(cleaned);
        }
      }
    }
  }

  return {
    claim: rawClaim as MessageClaim,
    amount: toStringValue(obj.amount).slice(0, 60),
    screen_name: toStringValue(obj.screen_name).slice(0, 120),
    asks_pin_to_receive: toBoolean(obj.asks_pin_to_receive),
    asks_to_share_secret: toBoolean(obj.asks_to_share_secret),
    asks_to_install_app: toBoolean(obj.asks_to_install_app),
    asks_to_pay_to_get_money: toBoolean(obj.asks_to_pay_to_get_money),
    threatens_user: toBoolean(obj.threatens_user),
    wants_payment_call_or_click: toBoolean(obj.wants_payment_call_or_click),
    has_link: toBoolean(obj.has_link),
    topic: rawTopic as MessageTopic,
    says_sent_by_mistake: toBoolean(obj.says_sent_by_mistake),
    says_already_paid: toBoolean(obj.says_already_paid),
    asks_advance_before_seeing: toBoolean(obj.asks_advance_before_seeing),
    mandate_request: toBoolean(obj.mandate_request),
    readable: obj.readable,
    evidence: evidence.slice(0, 12),
  };
}

export interface EvaluateInput {
  qrProvided: boolean;
  qr: ParsedQr | null;
  qrUnreadable: boolean;
  qrFromChatOrLink?: boolean;
  screenshotProvided?: boolean;
  messageProvided: boolean;
  analysis: MessageAnalysis | null;
  analysisFailed: boolean;
}

export function evaluateRequest(input: EvaluateInput): RuleResult {
  const {
    qrProvided,
    qr,
    qrUnreadable,
    qrFromChatOrLink = false,
    screenshotProvided = false,
    messageProvided,
    analysis,
    analysisFailed,
  } = input;
  const evidence = analysis?.evidence ?? [];
  const qrStartsWithUpiPay = Boolean(qr && qr.startsWithUpiPay);

  // =========================================================================
  // QR X-RAY RULES (Q1 - Q5): Checked strictly BEFORE the existing 13 rules
  // =========================================================================

  // Q1: type is upi://mandate and it came from a chat, a link or a person (no mc) -> STOP
  if (
    qr?.kind === 'upi_mandate' &&
    (qr.isPersonNotShop ||
      qrFromChatOrLink ||
      messageProvided ||
      Boolean(analysis?.has_link) ||
      Boolean(analysis?.mandate_request))
  ) {
    const mandateReasons: string[] = [
      'This QR code starts an AutoPay mandate (upi://mandate), not a one-time payment.',
    ];
    if (qr.isPersonNotShop) {
      mandateReasons.push('It has no merchant code (it belongs to a person, not a registered shop).');
    }
    const mandateEvidence = [...evidence];
    if (qr.mandateName) mandateEvidence.push(`Mandate name: ${qr.mandateName}`);
    if (qr.recur) mandateEvidence.push(`Repeats: ${qr.recur}`);

    return {
      ruleId: 'Q1',
      ruleNumber: null,
      verdict: 'STOP',
      headline: 'This QR sets up AutoPay.',
      guidance:
        'Approving this QR code lets them take money from your account again and again. Do not scan it. Open AutoPay settings in your UPI app and delete any mandates you do not recognize.',
      warningReasons: mandateReasons,
      evidence: mandateEvidence,
    };
  }

  // Q2: upi://pay and the note (tn) or the name (pn) mentions receive, refund, cashback, prize, reward, credit or verification -> STOP
  if (
    qr?.kind === 'upi_pay' &&
    (QR_RECEIVE_KEYWORDS.test(qr.note) || QR_RECEIVE_KEYWORDS.test(qr.name))
  ) {
    const qrMatches: string[] = [];
    if (QR_RECEIVE_KEYWORDS.test(qr.name)) {
      qrMatches.push(`Name in QR (pn): ${qr.name}`);
    }
    if (QR_RECEIVE_KEYWORDS.test(qr.note)) {
      qrMatches.push(`Note in QR (tn): ${qr.note}`);
    }
    return {
      ruleId: 'Q2',
      ruleNumber: null,
      verdict: 'STOP',
      headline: 'The note says you get money, but this QR takes money from you.',
      guidance:
        'No UPI QR can give you money. Paying this QR code (scan + UPI PIN) only sends money out of your account.',
      warningReasons: [
        'The QR code uses words about receiving money, refunds, cashback, rewards, or verification inside a payment QR.',
      ],
      evidence: [...qrMatches, ...evidence],
    };
  }

  // Q3: upi://pay and the name (pn) looks like a bank, government, police, customer care or a big company, but no merchant code -> BE CAREFUL
  if (qr?.kind === 'upi_pay' && qr.isPersonNotShop && looksLikeOfficialOrBrandName(qr.name)) {
    return {
      ruleId: 'Q3',
      ruleNumber: null,
      verdict: 'BE CAREFUL',
      headline: 'This looks like a personal UPI ID, not an official merchant.',
      guidance:
        'The name in this QR looks like a bank, government office, police, customer care, or big company, but it has no merchant code. Anyone can type any display name on a personal UPI QR.',
      warningReasons: [
        `QR name "${qr.name}" looks official, but there is no merchant code (a person, not a shop).`,
      ],
      evidence: [`Name in QR (pn): ${qr.name}`, ...evidence],
    };
  }

  // Q4: the QR is a website link -> BE CAREFUL
  if (qr?.kind === 'website_link') {
    return {
      ruleId: 'Q4',
      ruleNumber: null,
      verdict: 'BE CAREFUL',
      headline: 'Never enter a PIN or OTP on a website opened from a QR.',
      guidance:
        'This QR code opens a website instead of a UPI payment. Scammers use website QR codes to open fake bank, KYC, or refund forms.',
      warningReasons: ['This QR code contains a website link instead of a UPI payment request.'],
      evidence: [qr.raw, ...evidence],
    };
  }

  // Q5: a screenshot shows a name or amount on screen that differs from the QR's pn or am -> BE CAREFUL
  if (
    screenshotProvided &&
    qr &&
    (qr.kind === 'upi_pay' || qr.kind === 'upi_mandate') &&
    analysis?.readable
  ) {
    const mismatchReasons: string[] = [];
    const mismatchEvidence: string[] = [];

    const screenName = analysis.screen_name?.trim() ?? '';
    if (screenName && qr.name && namesClearlyDiffer(screenName, qr.name)) {
      mismatchReasons.push(
        `The screen shows "${screenName}", but the QR code name is "${qr.name}".`
      );
      mismatchEvidence.push(`On screen: ${screenName}`, `In QR (pn): ${qr.name}`);
    }

    const screenAmount = parseNumericAmount(analysis.amount);
    const qrAmount = parseNumericAmount(qr.amount);
    if (screenAmount !== null && qrAmount !== null && Math.abs(screenAmount - qrAmount) > 0.01) {
      mismatchReasons.push(
        `The screen mentions ${analysis.amount}, but the QR code is set for ₹${qr.amount}.`
      );
      mismatchEvidence.push(`On screen: ${analysis.amount}`, `In QR (am): ${qr.amount}`);
    }

    if (mismatchReasons.length > 0) {
      return {
        ruleId: 'Q5',
        ruleNumber: null,
        verdict: 'BE CAREFUL',
        headline: 'The screen text does not match the QR code.',
        guidance:
          'What is shown around the QR code differs from what the QR code actually encodes. Double-check the payee name and amount inside your own UPI app before paying.',
        warningReasons: mismatchReasons,
        evidence: [...mismatchEvidence, ...evidence],
      };
    }
  }

  // =========================================================================
  // EXISTING 13 RULES (UNCHANGED)
  // =========================================================================

  // Rule 1: claim is receive_money and the QR starts with upi://pay -> STOP
  if (analysis?.claim === 'receive_money' && qrStartsWithUpiPay) {
    return {
      ruleId: '1',
      ruleNumber: 1,
      verdict: 'STOP',
      headline: 'Do not scan or pay.',
      guidance:
        'The message says you will receive money, but this QR code takes money out of your account. You never need to scan a QR code to receive money.',
      warningReasons: [
        'The message promises you will receive money, while the QR code starts a payment from you.',
      ],
      evidence,
    };
  }

  // Rule 2: asks_pin_to_receive -> STOP
  if (analysis?.asks_pin_to_receive) {
    return {
      ruleId: '2',
      ruleNumber: 2,
      verdict: 'STOP',
      headline: 'Do not enter your UPI PIN.',
      guidance:
        'You never need to enter your UPI PIN to receive money. Entering your PIN only sends money out of your account.',
      warningReasons: ['The message tells you to enter a UPI PIN to get money.'],
      evidence,
    };
  }

  // Rule 3: asks_to_share_secret -> STOP
  if (analysis?.asks_to_share_secret) {
    return {
      ruleId: '3',
      ruleNumber: 3,
      verdict: 'STOP',
      headline: 'Do not share OTP, PIN, CVV or password.',
      guidance:
        'No bank, UPI app or buyer ever needs your OTP, PIN, CVV or password. Keep it private and end the conversation.',
      warningReasons: ['The message asks you to share a secret code or password.'],
      evidence,
    };
  }

  // Rule 4: asks_to_install_app -> STOP
  if (analysis?.asks_to_install_app) {
    return {
      ruleId: '4',
      ruleNumber: 4,
      verdict: 'STOP',
      headline: 'Do not install the app.',
      guidance:
        'Screen-sharing apps let a stranger watch your phone and steal money or OTPs. Do not download apps a stranger sends you.',
      warningReasons: ['The message asks you to install a screen-sharing app.'],
      evidence,
    };
  }

  // Rule 5: asks_to_pay_to_get_money -> STOP
  if (analysis?.asks_to_pay_to_get_money) {
    return {
      ruleId: '5',
      ruleNumber: 5,
      verdict: 'STOP',
      headline: 'Do not pay money to get money.',
      guidance:
        'Real jobs, loans, prizes and refunds never ask you to pay a fee first. Stop talking to this sender.',
      warningReasons: [
        'The message asks you to pay first to receive a job, loan, prize or refund.',
      ],
      evidence,
    };
  }

  // Rule 6: threatens_user and wants_payment_call_or_click -> BE CAREFUL
  if (analysis?.threatens_user && analysis?.wants_payment_call_or_click) {
    return {
      ruleId: '6',
      ruleNumber: 6,
      verdict: 'BE CAREFUL',
      headline: 'Verify this directly before acting.',
      guidance:
        'Do not pay, call the number in the message, or tap its link. Check with your bank, electricity board or official helpline directly.',
      warningReasons: [
        'The message threatens you and pushes you to pay, call or click urgently.',
      ],
      evidence,
    };
  }

  // Rule 7: has_link and topic is kyc, refund, prize or parcel -> BE CAREFUL
  if (analysis?.has_link && FLAGGED_LINK_TOPICS.has(analysis.topic)) {
    const topicLabel = analysis.topic === 'kyc' ? 'KYC' : analysis.topic;
    return {
      ruleId: '7',
      ruleNumber: 7,
      verdict: 'BE CAREFUL',
      headline: 'Do not open this link.',
      guidance:
        'Scam messages often send fake links about KYC, refunds, prizes or parcels. Open your official bank or courier app yourself instead.',
      warningReasons: [`The message includes a link about a ${topicLabel} request.`],
      evidence,
    };
  }

  // Rule 8: says_sent_by_mistake -> BE CAREFUL
  if (analysis?.says_sent_by_mistake) {
    return {
      ruleId: '8',
      ruleNumber: 8,
      verdict: 'BE CAREFUL',
      headline: 'Do not send money back right away.',
      guidance:
        'Open your own UPI app or bank statement to see if real money actually arrived. Even if it did, ask your bank to reverse it instead of sending to another number.',
      warningReasons: [
        'The message claims money was sent by mistake and asks you to return it.',
      ],
      evidence,
    };
  }

  // Rule 9: says_already_paid -> BE CAREFUL
  if (analysis?.says_already_paid) {
    return {
      ruleId: '9',
      ruleNumber: 9,
      verdict: 'BE CAREFUL',
      headline: 'Check your own UPI app or bank, never the screenshot.',
      guidance:
        'Payment screenshots can be faked easily. Check your own UPI app or bank account balance yourself before you hand over an item, send anything or return money.',
      warningReasons: [
        'The other person says they already paid and wants you to act now.',
      ],
      evidence,
    };
  }

  // Rule 10: asks_advance_before_seeing -> BE CAREFUL
  if (analysis?.asks_advance_before_seeing) {
    return {
      ruleId: '10',
      ruleNumber: 10,
      verdict: 'BE CAREFUL',
      headline: 'Do not pay before you see the item.',
      guidance:
        'Strangers often ask for a token, advance, delivery or courier fee and then disappear. Only pay after you inspect what you are buying.',
      warningReasons: [
        'The seller asks for a token, advance, delivery or courier fee before you see the item.',
      ],
      evidence,
    };
  }

  // Rule 11: mandate_request -> BE CAREFUL
  if (analysis?.mandate_request) {
    return {
      ruleId: '11',
      ruleNumber: 11,
      verdict: 'BE CAREFUL',
      headline: 'Do not approve an unexpected AutoPay request.',
      guidance:
        'Approving an AutoPay or mandate lets them take money from your account again and again. Open AutoPay settings in your UPI app and delete any you don\'t know.',
      warningReasons: [
        'The message asks you to approve an AutoPay, mandate or recurring payment.',
      ],
      evidence,
    };
  }

  // Rule 12: QR or message given could not be read, or Gemini call failed -> COULD NOT CHECK THIS
  const qrFailed = qrProvided && (qrUnreadable || !qr);
  const messageFailed = messageProvided && (analysisFailed || !analysis || !analysis.readable);
  if (qrFailed || messageFailed) {
    const reasons: string[] = [];
    if (qrFailed) {
      reasons.push('The QR code image could not be read clearly.');
    }
    if (messageProvided && (analysisFailed || !analysis)) {
      reasons.push('The message could not be checked right now.');
    } else if (messageProvided && analysis && !analysis.readable) {
      reasons.push('The message text could not be understood clearly.');
    }
    return {
      ruleId: '12',
      ruleNumber: 12,
      verdict: 'COULD NOT CHECK THIS',
      headline: 'Do not pay just because Ruko could not read it.',
      guidance:
        'Try uploading a clearer QR photo or pasting the full message text. If a stranger is rushing you, pause and do not pay.',
      warningReasons: reasons,
      evidence,
    };
  }

  // Rule 13: otherwise -> NO WARNING SIGNS FOUND
  const noteLines: string[] = [];
  if (qr?.startsWithUpiPay) {
    noteLines.push(
      'This QR code takes money out of your account. Only scan it if you actually mean to pay.'
    );
  }
  noteLines.push(
    'This does not guarantee the request is trustworthy. Only pay people you know and confirm the name and amount in your UPI app.'
  );

  return {
    ruleId: '13',
    ruleNumber: 13,
    verdict: 'NO WARNING SIGNS FOUND',
    headline: 'No common warning signs matched.',
    guidance: noteLines.join(' '),
    warningReasons: [],
    evidence,
  };
}
