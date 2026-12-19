import type { Language } from './i18n';
import type {
  MessageAnalysis,
  MessageClaim,
  MessageTopic,
  ParsedQr,
  RuleResult,
  VerdictCode,
} from './types';

export const RULES_VERSION = '1.4';

const VALID_CLAIMS = new Set<MessageClaim>(['receive_money', 'pay_money', 'none']);
const VALID_TOPICS = new Set<MessageTopic>(['kyc', 'refund', 'prize', 'parcel', 'other']);
const FLAGGED_LINK_TOPICS = new Set<MessageTopic>(['kyc', 'refund', 'prize', 'parcel']);

// Q2: words in the QR note (tn) or name (pn) claiming the user receives money.
// Bare "credit" is left out on purpose: genuine merchant QRs say "Credit card bill".
const QR_RECEIVE_WORDS_LATIN =
  /\b(receive|received|receiving|refund|refunds|cashback|cash\s*back|prize|prizes|reward|rewards|credited|credit\s+(?:to|in|into)\s+(?:you|your)|verification|lottery|winner)\b/i;
// Hindi and Marathi words (no \b: word boundaries do not work for Devanagari).
const QR_RECEIVE_WORDS_INDIC =
  /(रिफंड|रिफ़ंड|कैशबैक|कॅशबॅक|इनाम|बक्षीस|लॉटरी|रिवॉर्ड|पैसे\s*मिल|पैसे\s*मिळ|प्राप्त|परतावा|जमा\s*होंगे|जमा\s*होतील|वेरिफ़िकेशन|वेरिफिकेशन|व्हेरिफिकेशन)/;
const QR_RECEIVE_KEYWORDS = {
  test: (text: string) => QR_RECEIVE_WORDS_LATIN.test(text) || QR_RECEIVE_WORDS_INDIC.test(text),
};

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

interface RuleEvalContext {
  qrProvided: boolean;
  qr: ParsedQr | null;
  qrUnreadable: boolean;
  qrFromChatOrLink: boolean;
  screenshotProvided: boolean;
  messageProvided: boolean;
  analysis: MessageAnalysis | null;
  analysisFailed: boolean;
  evidence: string[];
  qrStartsWithUpiPay: boolean;
}

interface RuleMatchPayload {
  headline: string;
  guidance: string;
  warningReasons: string[];
  evidence: string[];
}

export interface RuleDefinition {
  id: string;
  ruleNumber: number | null;
  group: 'qr' | 'message';
  verdict: VerdictCode;
  plainDescription: Record<Language, string>;
  evaluate: (ctx: RuleEvalContext) => RuleMatchPayload | null;
}

export const RULE_DEFINITIONS: ReadonlyArray<RuleDefinition> = [
  // =========================================================================
  // QR X-RAY RULES (Q1 - Q5): Checked strictly BEFORE the existing 13 rules
  // =========================================================================
  {
    id: 'Q1',
    ruleNumber: null,
    group: 'qr',
    verdict: 'STOP',
    plainDescription: {
      en: 'QR sets up AutoPay (recurring payments) from a chat, a link, or a person without a shop merchant code.',
      hi: 'चैट, लिंक या बिना मर्चेंट कोड वाले व्यक्ति से आया QR जो AutoPay (बार-बार पैसे कटने की अनुमति) शुरू करता है।',
      mr: 'चॅट, लिंक किंवा व्यापारी कोड नसलेल्या व्यक्तीकडून आलेला QR जो AutoPay (वारंवार पैसे कापण्याची परवानगी) सुरू करतो.',
    },
    evaluate: ({ qr, qrFromChatOrLink, messageProvided, analysis, evidence }) => {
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
          mandateReasons.push(
            'It has no merchant code (it belongs to a person, not a registered shop).'
          );
        }
        const mandateEvidence = [...evidence];
        if (qr.mandateName) mandateEvidence.push(`Mandate name: ${qr.mandateName}`);
        if (qr.recur) mandateEvidence.push(`Repeats: ${qr.recur}`);

        return {
          headline: 'This QR sets up AutoPay.',
          guidance:
            'Approving this QR code lets them take money from your account again and again. Do not scan it. Open AutoPay settings in your UPI app and delete any mandates you do not recognize.',
          warningReasons: mandateReasons,
          evidence: mandateEvidence,
        };
      }
      return null;
    },
  },
  {
    id: 'Q2',
    ruleNumber: null,
    group: 'qr',
    verdict: 'STOP',
    plainDescription: {
      en: 'Payment QR whose note or name says receive, refund, cashback, prize, reward, credited, or verification.',
      hi: 'भुगतान QR जिसके नोट या नाम में पैसे मिलने, रिफ़ंड, कैशबैक, इनाम, रिवॉर्ड, क्रेडिट या वेरिफ़िकेशन लिखा हो।',
      mr: 'पेमेंट QR ज्याच्या नोंदीत किंवा नावात पैसे मिळणे, रिफंड, कॅशबॅक, बक्षीस, रिवॉर्ड, क्रेडिट किंवा व्हेरिफिकेशन लिहिलेले असेल.',
    },
    evaluate: ({ qr, evidence }) => {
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
          headline: 'The note says you get money, but this QR takes money from you.',
          guidance:
            'No UPI QR can give you money. Paying this QR code (scan + UPI PIN) only sends money out of your account.',
          warningReasons: [
            'The QR code uses words about receiving money, refunds, cashback, rewards, or verification inside a payment QR.',
          ],
          evidence: [...qrMatches, ...evidence],
        };
      }
      return null;
    },
  },
  {
    id: 'Q3',
    ruleNumber: null,
    group: 'qr',
    verdict: 'BE CAREFUL',
    plainDescription: {
      en: 'Payment QR whose name looks like a bank, government, police, customer care, or big company, but has no merchant code (a personal UPI ID).',
      hi: 'भुगतान QR जिसका नाम बैंक, सरकार, पुलिस, कस्टमर केयर या बड़ी कंपनी जैसा है, लेकिन मर्चेंट कोड नहीं है (व्यक्तिगत UPI ID)।',
      mr: 'पेमेंट QR ज्याचे नाव बँक, सरकार, पोलीस, कस्टमर केअर किंवा मोठ्या कंपनीसारखे आहे, पण व्यापारी कोड नाही (वैयक्तिक UPI ID).',
    },
    evaluate: ({ qr, evidence }) => {
      if (qr?.kind === 'upi_pay' && qr.isPersonNotShop && looksLikeOfficialOrBrandName(qr.name)) {
        return {
          headline: 'This looks like a personal UPI ID, not an official merchant.',
          guidance:
            'The name in this QR looks like a bank, government office, police, customer care, or big company, but it has no merchant code. Anyone can type any display name on a personal UPI QR.',
          warningReasons: [
            `QR name "${qr.name}" looks official, but there is no merchant code (a person, not a shop).`,
          ],
          evidence: [`Name in QR (pn): ${qr.name}`, ...evidence],
        };
      }
      return null;
    },
  },
  {
    id: 'Q4',
    ruleNumber: null,
    group: 'qr',
    verdict: 'BE CAREFUL',
    plainDescription: {
      en: 'QR opens a website link instead of a UPI payment (never enter a PIN or OTP on a site opened from a QR).',
      hi: 'QR किसी UPI भुगतान के बजाय वेबसाइट लिंक खोलता है (QR से खुली वेबसाइट पर कभी PIN या OTP न डालें)।',
      mr: 'QR UPI पेमेंटऐवजी वेबसाइट लिंक उघडतो (QR मधून उघडलेल्या वेबसाइटवर कधीही PIN किंवा OTP टाकू नका).',
    },
    evaluate: ({ qr, evidence }) => {
      if (qr?.kind === 'website_link') {
        return {
          headline: 'Never enter a PIN or OTP on a website opened from a QR.',
          guidance:
            'This QR code opens a website instead of a UPI payment. Scammers use website QR codes to open fake bank, KYC, or refund forms.',
          warningReasons: ['This QR code contains a website link instead of a UPI payment request.'],
          evidence: [qr.raw, ...evidence],
        };
      }
      return null;
    },
  },
  {
    id: 'Q5',
    ruleNumber: null,
    group: 'qr',
    verdict: 'BE CAREFUL',
    plainDescription: {
      en: 'Screenshot shows a name or amount on screen that does not match the name or amount inside the QR code.',
      hi: 'स्क्रीनशॉट पर दिखने वाला नाम या राशि QR कोड के अंदर दर्ज नाम या राशि से मेल नहीं खाती।',
      mr: 'स्क्रीनशॉटवर दिसणारे नाव किंवा रक्कम QR कोडमधील नाव किंवा रकमेपेक्षा वेगळी आहे.',
    },
    evaluate: ({ screenshotProvided, qr, analysis, evidence }) => {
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
        if (
          screenAmount !== null &&
          qrAmount !== null &&
          Math.abs(screenAmount - qrAmount) > 0.01
        ) {
          mismatchReasons.push(
            `The screen mentions ${analysis.amount}, but the QR code is set for ₹${qr.amount}.`
          );
          mismatchEvidence.push(`On screen: ${analysis.amount}`, `In QR (am): ${qr.amount}`);
        }

        if (mismatchReasons.length > 0) {
          return {
            headline: 'The screen text does not match the QR code.',
            guidance:
              'What is shown around the QR code differs from what the QR code actually encodes. Double-check the payee name and amount inside your own UPI app before paying.',
            warningReasons: mismatchReasons,
            evidence: [...mismatchEvidence, ...evidence],
          };
        }
      }
      return null;
    },
  },

  // =========================================================================
  // EXISTING 13 RULES (UNCHANGED)
  // =========================================================================
  {
    id: '1',
    ruleNumber: 1,
    group: 'message',
    verdict: 'STOP',
    plainDescription: {
      en: 'Message claims you will receive money, while the QR is a UPI payment QR that sends money from you.',
      hi: 'संदेश कहता है कि आपको पैसे मिलेंगे, जबकि QR एक UPI भुगतान QR है जो आपके खाते से पैसे भेजता है।',
      mr: 'संदेश तुम्हाला पैसे मिळतील असे सांगतो, तर QR हा UPI पेमेंट QR आहे जो तुमच्या खात्यातून पैसे पाठवतो.',
    },
    evaluate: ({ analysis, qrStartsWithUpiPay, evidence }) => {
      if (analysis?.claim === 'receive_money' && qrStartsWithUpiPay) {
        return {
          headline: 'Do not scan or pay.',
          guidance:
            'The message says you will receive money, but this QR code takes money out of your account. You never need to scan a QR code to receive money.',
          warningReasons: [
            'The message promises you will receive money, while the QR code starts a payment from you.',
          ],
          evidence,
        };
      }
      return null;
    },
  },
  {
    id: '2',
    ruleNumber: 2,
    group: 'message',
    verdict: 'STOP',
    plainDescription: {
      en: 'Message tells you to enter a UPI PIN to receive money.',
      hi: 'संदेश पैसे पाने के लिए UPI PIN डालने को कहता है।',
      mr: 'संदेश पैसे मिळवण्यासाठी UPI PIN टाकायला सांगतो.',
    },
    evaluate: ({ analysis, evidence }) => {
      if (analysis?.asks_pin_to_receive) {
        return {
          headline: 'Do not enter your UPI PIN.',
          guidance:
            'You never need to enter your UPI PIN to receive money. Entering your PIN only sends money out of your account.',
          warningReasons: ['The message tells you to enter a UPI PIN to get money.'],
          evidence,
        };
      }
      return null;
    },
  },
  {
    id: '3',
    ruleNumber: 3,
    group: 'message',
    verdict: 'STOP',
    plainDescription: {
      en: 'Message asks you to share an OTP, PIN, CVV, or password.',
      hi: 'संदेश आपसे OTP, PIN, CVV या पासवर्ड बताने को कहता है।',
      mr: 'संदेश तुम्हाला OTP, PIN, CVV किंवा पासवर्ड सांगायला सांगतो.',
    },
    evaluate: ({ analysis, evidence }) => {
      if (analysis?.asks_to_share_secret) {
        return {
          headline: 'Do not share OTP, PIN, CVV or password.',
          guidance:
            'No bank, UPI app or buyer ever needs your OTP, PIN, CVV or password. Keep it private and end the conversation.',
          warningReasons: ['The message asks you to share a secret code or password.'],
          evidence,
        };
      }
      return null;
    },
  },
  {
    id: '4',
    ruleNumber: 4,
    group: 'message',
    verdict: 'STOP',
    plainDescription: {
      en: 'Message asks you to install a screen-sharing or remote-access app.',
      hi: 'संदेश आपसे कोई स्क्रीन-शेयरिंग या रिमोट-एक्सेस ऐप इंस्टॉल करने को कहता है।',
      mr: 'संदेश तुम्हाला स्क्रीन-शेअरिंग किंवा रिमोट-अ‍ॅक्सेस अ‍ॅप इन्स्टॉल करायला सांगतो.',
    },
    evaluate: ({ analysis, evidence }) => {
      if (analysis?.asks_to_install_app) {
        return {
          headline: 'Do not install the app.',
          guidance:
            'Screen-sharing apps let a stranger watch your phone and steal money or OTPs. Do not download apps a stranger sends you.',
          warningReasons: ['The message asks you to install a screen-sharing app.'],
          evidence,
        };
      }
      return null;
    },
  },
  {
    id: '5',
    ruleNumber: 5,
    group: 'message',
    verdict: 'STOP',
    plainDescription: {
      en: 'Message asks you to pay money first to get a job, loan, prize, or refund.',
      hi: 'संदेश नौकरी, लोन, इनाम या रिफ़ंड पाने के लिए पहले पैसे देने को कहता है।',
      mr: 'संदेश नोकरी, कर्ज, बक्षीस किंवा रिफंड मिळवण्यासाठी आधी पैसे द्यायला सांगतो.',
    },
    evaluate: ({ analysis, evidence }) => {
      if (analysis?.asks_to_pay_to_get_money) {
        return {
          headline: 'Do not pay money to get money.',
          guidance:
            'Real jobs, loans, prizes and refunds never ask you to pay a fee first. Stop talking to this sender.',
          warningReasons: [
            'The message asks you to pay first to receive a job, loan, prize or refund.',
          ],
          evidence,
        };
      }
      return null;
    },
  },
  {
    id: '6',
    ruleNumber: 6,
    group: 'message',
    verdict: 'BE CAREFUL',
    plainDescription: {
      en: 'Message threatens an account block, power cut, police case, or arrest and pushes you to pay, call, or click a link.',
      hi: 'संदेश खाता बंद करने, बिजली काटने, पुलिस केस या गिरफ़्तारी की धमकी देकर तुरंत पैसे देने, कॉल करने या लिंक खोलने को कहता है।',
      mr: 'संदेश खाते बंद करण्याची, वीज कापण्याची, पोलीस केसची किंवा अटकेची धमकी देऊन लगेच पैसे द्यायला, कॉल करायला किंवा लिंक उघडायला सांगतो.',
    },
    evaluate: ({ analysis, evidence }) => {
      if (analysis?.threatens_user && analysis?.wants_payment_call_or_click) {
        return {
          headline: 'Verify this directly before acting.',
          guidance:
            'Do not pay, call the number in the message, or tap its link. Check with your bank, electricity board or official helpline directly.',
          warningReasons: [
            'The message threatens you and pushes you to pay, call or click urgently.',
          ],
          evidence,
        };
      }
      return null;
    },
  },
  {
    id: '7',
    ruleNumber: 7,
    group: 'message',
    verdict: 'BE CAREFUL',
    plainDescription: {
      en: 'Message contains a link about KYC, a refund, a prize, or a parcel.',
      hi: 'संदेश में KYC, रिफ़ंड, इनाम या पार्सल से जुड़ा कोई लिंक है।',
      mr: 'संदेशात KYC, रिफंड, बक्षीस किंवा पार्सलशी संबंधित लिंक आहे.',
    },
    evaluate: ({ analysis, evidence }) => {
      if (analysis?.has_link && FLAGGED_LINK_TOPICS.has(analysis.topic)) {
        const topicLabel = analysis.topic === 'kyc' ? 'KYC' : analysis.topic;
        return {
          headline: 'Do not open this link.',
          guidance:
            'Scam messages often send fake links about KYC, refunds, prizes or parcels. Open your official bank or courier app yourself instead.',
          warningReasons: [`The message includes a link about a ${topicLabel} request.`],
          evidence,
        };
      }
      return null;
    },
  },
  {
    id: '8',
    ruleNumber: 8,
    group: 'message',
    verdict: 'BE CAREFUL',
    plainDescription: {
      en: 'Message says money was sent to you by mistake and asks you to send it back.',
      hi: 'संदेश कहता है कि पैसे गलती से भेज दिए गए हैं और उन्हें वापस भेजने को कहता है।',
      mr: 'संदेश चुकून पैसे पाठवल्याचे सांगतो आणि ते परत पाठवायला सांगतो.',
    },
    evaluate: ({ analysis, evidence }) => {
      if (analysis?.says_sent_by_mistake) {
        return {
          headline: 'Do not send money back right away.',
          guidance:
            'Open your own UPI app or bank statement to see if real money actually arrived. Even if it did, ask your bank to reverse it instead of sending to another number.',
          warningReasons: [
            'The message claims money was sent by mistake and asks you to return it.',
          ],
          evidence,
        };
      }
      return null;
    },
  },
  {
    id: '9',
    ruleNumber: 9,
    group: 'message',
    verdict: 'BE CAREFUL',
    plainDescription: {
      en: 'Other person says they already paid (or shows a payment screenshot) and asks you to hand over an item or send money now.',
      hi: 'सामने वाला कहता है कि उसने पहले ही भुगतान कर दिया है (या स्क्रीनशॉट दिखाता है) और तुरंत सामान देने या पैसे लौटाने को कहता है।',
      mr: 'समोरची व्यक्ती आधीच पैसे पाठवल्याचे सांगते (किंवा पेमेंटचा स्क्रीनशॉट दाखवते) आणि लगेच वस्तू द्यायला किंवा पैसे परत करायला सांगते.',
    },
    evaluate: ({ analysis, evidence }) => {
      if (analysis?.says_already_paid) {
        return {
          headline: 'Check your own UPI app or bank, never the screenshot.',
          guidance:
            'Payment screenshots can be faked easily. Check your own UPI app or bank account balance yourself before you hand over an item, send anything or return money.',
          warningReasons: [
            'The other person says they already paid and wants you to act now.',
          ],
          evidence,
        };
      }
      return null;
    },
  },
  {
    id: '10',
    ruleNumber: 10,
    group: 'message',
    verdict: 'BE CAREFUL',
    plainDescription: {
      en: 'Seller asks for a token, advance, delivery, or courier fee before you can see the item.',
      hi: 'विक्रेता सामान दिखाने से पहले टोकन, एडवांस, डिलीवरी या कूरियर शुल्क माँगता है।',
      mr: 'विक्रेता वस्तू दाखवण्यापूर्वी टोकन, अ‍ॅडव्हान्स, डिलिव्हरी किंवा कुरिअर शुल्क मागतो.',
    },
    evaluate: ({ analysis, evidence }) => {
      if (analysis?.asks_advance_before_seeing) {
        return {
          headline: 'Do not pay before you see the item.',
          guidance:
            'Strangers often ask for a token, advance, delivery or courier fee and then disappear. Only pay after you inspect what you are buying.',
          warningReasons: [
            'The seller asks for a token, advance, delivery or courier fee before you see the item.',
          ],
          evidence,
        };
      }
      return null;
    },
  },
  {
    id: '11',
    ruleNumber: 11,
    group: 'message',
    verdict: 'BE CAREFUL',
    plainDescription: {
      en: 'Message asks you to approve an unexpected AutoPay, mandate, or recurring payment.',
      hi: 'संदेश किसी अनजान AutoPay, मैंडेट या बार-बार कटने वाले भुगतान को मंज़ूर करने को कहता है।',
      mr: 'संदेश अनोळखी AutoPay, मँडेट किंवा वारंवार होणारे पेमेंट मंजूर करायला सांगतो.',
    },
    evaluate: ({ analysis, evidence }) => {
      if (analysis?.mandate_request) {
        return {
          headline: 'Do not approve an unexpected AutoPay request.',
          guidance:
            "Approving an AutoPay or mandate lets them take money from your account again and again. Open AutoPay settings in your UPI app and delete any you don't know.",
          warningReasons: [
            'The message asks you to approve an AutoPay, mandate or recurring payment.',
          ],
          evidence,
        };
      }
      return null;
    },
  },
  {
    id: '12',
    ruleNumber: 12,
    group: 'message',
    verdict: 'COULD NOT CHECK THIS',
    plainDescription: {
      en: 'The QR image or message text could not be read clearly, or the check could not finish.',
      hi: 'QR तस्वीर या संदेश का टेक्स्ट साफ पढ़ा नहीं जा सका, या जाँच पूरी नहीं हो सकी।',
      mr: 'QR फोटो किंवा संदेश स्पष्ट वाचता आला नाही, किंवा तपासणी पूर्ण होऊ शकली नाही.',
    },
    evaluate: ({ qrProvided, qr, qrUnreadable, messageProvided, analysis, analysisFailed, evidence }) => {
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
          headline: 'Do not pay just because Ruko could not read it.',
          guidance:
            'Try uploading a clearer QR photo or pasting the full message text. If a stranger is rushing you, pause and do not pay.',
          warningReasons: reasons,
          evidence,
        };
      }
      return null;
    },
  },
  {
    id: '13',
    ruleNumber: 13,
    group: 'message',
    verdict: 'NO WARNING SIGNS FOUND',
    plainDescription: {
      en: 'None of the warning rules above matched. This still does not guarantee a request is trustworthy—only pay people you know.',
      hi: 'ऊपर दिए किसी चेतावनी नियम से मिलान नहीं हुआ। फिर भी यह अनुरोध के भरोसेमंद होने की गारंटी नहीं है—सिर्फ़ जान-पहचान वालों को ही पैसे दें।',
      mr: 'वरील कोणत्याही धोक्याच्या नियमाशी जुळले नाही. तरीही ही विनंती नक्कीच विश्वासार्ह असल्याची हमी नाही—फक्त ओळखीच्या लोकांनाच पैसे द्या.',
    },
    evaluate: ({ qr, evidence }) => {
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
        headline: 'No common warning signs matched.',
        guidance: noteLines.join(' '),
        warningReasons: [],
        evidence,
      };
    },
  },
];

export function evaluateRequest(input: EvaluateInput): RuleResult {
  const ctx: RuleEvalContext = {
    qrProvided: input.qrProvided,
    qr: input.qr,
    qrUnreadable: input.qrUnreadable,
    qrFromChatOrLink: input.qrFromChatOrLink ?? false,
    screenshotProvided: input.screenshotProvided ?? false,
    messageProvided: input.messageProvided,
    analysis: input.analysis,
    analysisFailed: input.analysisFailed,
    evidence: input.analysis?.evidence ?? [],
    qrStartsWithUpiPay: Boolean(input.qr && input.qr.startsWithUpiPay),
  };

  // A STOP anywhere wins over an earlier BE CAREFUL: the user must always get the strongest warning.
  for (const rule of RULE_DEFINITIONS) {
    if (rule.verdict !== 'STOP') continue;
    const match = rule.evaluate(ctx);
    if (match) {
      return {
        ruleId: rule.id,
        ruleNumber: rule.ruleNumber,
        verdict: rule.verdict,
        ...match,
      };
    }
  }

  for (const rule of RULE_DEFINITIONS) {
    const match = rule.evaluate(ctx);
    if (match) {
      return {
        ruleId: rule.id,
        ruleNumber: rule.ruleNumber,
        verdict: rule.verdict,
        ...match,
      };
    }
  }

  // Unreachable because Rule 13 always matches, kept for type safety
  const fallbackRule = RULE_DEFINITIONS[RULE_DEFINITIONS.length - 1];
  const fallbackMatch = fallbackRule.evaluate(ctx)!;
  return {
    ruleId: fallbackRule.id,
    ruleNumber: fallbackRule.ruleNumber,
    verdict: fallbackRule.verdict,
    ...fallbackMatch,
  };
}
