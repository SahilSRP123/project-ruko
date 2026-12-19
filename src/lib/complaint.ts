import type { Language } from './i18n';
import { formatRupees } from './upi';

export interface ComplaintFormState {
  amount: string;
  date: string;
  time: string;
  upiReference: string;
  receiverUpiId: string;
  receiverName: string;
  payerApp: string;
  scammerWords: string;
  userName: string;
  userMobile: string;
  userBank: string;
}

export const EMPTY_COMPLAINT_FORM: ComplaintFormState = {
  amount: '',
  date: '',
  time: '',
  upiReference: '',
  receiverUpiId: '',
  receiverName: '',
  payerApp: '',
  scammerWords: '',
  userName: '',
  userMobile: '',
  userBank: '',
};

function clean(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function formatAmountDisplay(raw: string): string {
  const cleaned = clean(raw);
  if (!cleaned) return '';
  return formatRupees(cleaned);
}

function formatEvidenceQuotes(raw: string): string {
  const lines = raw
    .split(/\r?\n/)
    .map((line) => line.replace(/^["'“”]+|["'“”]+$/g, '').trim())
    .filter(Boolean);
  if (lines.length === 0) return '';
  return lines.map((line) => `"${line}"`).join('; ');
}

function buildEnglishSection(form: ComplaintFormState): string {
  const amount = formatAmountDisplay(form.amount);
  const date = clean(form.date);
  const time = clean(form.time);
  const utr = clean(form.upiReference);
  const receiverUpi = clean(form.receiverUpiId);
  const receiverName = clean(form.receiverName);
  const payerApp = clean(form.payerApp);
  const quotes = formatEvidenceQuotes(form.scammerWords);
  const userName = clean(form.userName);
  const userMobile = clean(form.userMobile);
  const userBank = clean(form.userBank);

  const receiverLabel =
    receiverName && receiverUpi
      ? `${receiverName} (${receiverUpi})`
      : receiverName || receiverUpi || 'an unknown receiver';
  const whenPart =
    date && time ? ` on ${date} at ${time}` : date ? ` on ${date}` : time ? ` at ${time}` : '';
  const appPart = payerApp ? ` via ${payerApp}` : '';
  const amountLabel = amount || 'a disputed amount';

  const whatHappenedParts = [
    `I am reporting a fraudulent UPI payment of ${amountLabel} sent${whenPart}${appPart} to ${receiverLabel}.`,
  ];
  if (quotes) {
    whatHappenedParts.push(
      `The fraudster deceived me using the exact words: ${quotes}.`
    );
  } else {
    whatHappenedParts.push(
      'I was misled into authorising this UPI transfer under false pretences.'
    );
  }

  const lines: string[] = [
    'WHAT HAPPENED',
    whatHappenedParts.join(' '),
    '',
    'TRANSACTION DETAILS',
    `- Amount: ${amount || 'Not provided'}`,
    `- Date: ${date || 'Not provided'}`,
    `- Time: ${time || 'Not provided'}`,
    `- UPI Reference Number (12-digit UTR): ${utr || 'Not provided'}`,
    `- Receiver Name: ${receiverName || 'Not provided'}`,
    `- Receiver UPI ID: ${receiverUpi || 'Not provided'}`,
    `- Payer App: ${payerApp || 'Not provided'}`,
    `- Complainant Name: ${userName || 'Not provided'}`,
    `- Mobile Number: ${userMobile || 'Not provided'}`,
    `- Bank Name: ${userBank || 'Not provided'}`,
    '',
    'REQUEST',
    `Please register this UPI fraud complaint immediately, place a lien/block on the receiver's account (${receiverUpi || receiverName || 'mentioned above'}) to prevent further withdrawal, and assist in reversing and returning ${amount || 'the disputed amount'} to my bank account as per applicable cybercrime and banking guidelines.`,
  ];

  return lines.join('\n');
}

function buildHindiSection(form: ComplaintFormState): string {
  const amount = formatAmountDisplay(form.amount);
  const date = clean(form.date);
  const time = clean(form.time);
  const utr = clean(form.upiReference);
  const receiverUpi = clean(form.receiverUpiId);
  const receiverName = clean(form.receiverName);
  const payerApp = clean(form.payerApp);
  const quotes = formatEvidenceQuotes(form.scammerWords);
  const userName = clean(form.userName);
  const userMobile = clean(form.userMobile);
  const userBank = clean(form.userBank);

  const receiverLabel =
    receiverName && receiverUpi
      ? `${receiverName} (${receiverUpi})`
      : receiverName || receiverUpi || 'एक अनजान प्राप्तकर्ता';
  const whenPart =
    date && time
      ? ` ${date} को ${time} बजे`
      : date
        ? ` ${date} को`
        : time
          ? ` ${time} बजे`
          : '';
  const appPart = payerApp ? ` ${payerApp} के माध्यम से` : '';
  const amountLabel = amount || 'विवादित राशि';

  const whatHappenedParts = [
    `मैं${whenPart}${appPart} ${receiverLabel} को भेजे गए ${amountLabel} के धोखाधड़ी वाले UPI भुगतान की शिकायत दर्ज कर रहा/रही हूँ।`,
  ];
  if (quotes) {
    whatHappenedParts.push(
      `ठग ने मुझे धोखा देने के लिए ये सटीक शब्द कहे: ${quotes}।`
    );
  } else {
    whatHappenedParts.push(
      'मुझे झांसा देकर यह UPI भुगतान करवाया गया।'
    );
  }

  const lines: string[] = [
    'क्या हुआ',
    whatHappenedParts.join(' '),
    '',
    'लेन-देन का विवरण',
    `- राशि: ${amount || 'दर्ज नहीं'}`,
    `- तारीख: ${date || 'दर्ज नहीं'}`,
    `- समय: ${time || 'दर्ज नहीं'}`,
    `- UPI संदर्भ संख्या (12 अंकों का UTR): ${utr || 'दर्ज नहीं'}`,
    `- प्राप्तकर्ता का नाम: ${receiverName || 'दर्ज नहीं'}`,
    `- प्राप्तकर्ता की UPI ID: ${receiverUpi || 'दर्ज नहीं'}`,
    `- भुगतान ऐप: ${payerApp || 'दर्ज नहीं'}`,
    `- शिकायतकर्ता का नाम: ${userName || 'दर्ज नहीं'}`,
    `- मोबाइल नंबर: ${userMobile || 'दर्ज नहीं'}`,
    `- बैंक का नाम: ${userBank || 'दर्ज नहीं'}`,
    '',
    'अनुरोध',
    `कृपया इस UPI धोखाधड़ी की शिकायत तुरंत दर्ज करें, प्राप्तकर्ता के खाते (${receiverUpi || receiverName || 'ऊपर दर्ज'}) को ब्लॉक/फ़्रीज़ करें ताकि आगे निकासी न हो सके, और लागू साइबर क्राइम व बैंकिंग नियमों के अनुसार ${amount || 'विवादित राशि'} मेरे बैंक खाते में वापस दिलाने की कार्यवाही करें।`,
  ];

  return lines.join('\n');
}

function buildMarathiSection(form: ComplaintFormState): string {
  const amount = formatAmountDisplay(form.amount);
  const date = clean(form.date);
  const time = clean(form.time);
  const utr = clean(form.upiReference);
  const receiverUpi = clean(form.receiverUpiId);
  const receiverName = clean(form.receiverName);
  const payerApp = clean(form.payerApp);
  const quotes = formatEvidenceQuotes(form.scammerWords);
  const userName = clean(form.userName);
  const userMobile = clean(form.userMobile);
  const userBank = clean(form.userBank);

  const receiverLabel =
    receiverName && receiverUpi
      ? `${receiverName} (${receiverUpi})`
      : receiverName || receiverUpi || 'एका अनोळखी प्राप्तकर्त्याला';
  const whenPart =
    date && time
      ? ` ${date} रोजी ${time} वाजता`
      : date
        ? ` ${date} रोजी`
        : time
          ? ` ${time} वाजता`
          : '';
  const appPart = payerApp ? ` ${payerApp} द्वारे` : '';
  const amountLabel = amount || 'वादग्रस्त रक्कम';

  const whatHappenedParts = [
    `मी${whenPart}${appPart} ${receiverLabel} यांना पाठवलेल्या ${amountLabel} च्या फसव्या UPI पेमेंटची तक्रार नोंदवत आहे.`,
  ];
  if (quotes) {
    whatHappenedParts.push(
      `फसवणूक करणाऱ्याने मला फसवण्यासाठी हे नेमके शब्द वापरले: ${quotes}.`
    );
  } else {
    whatHappenedParts.push(
      'मला फसवून हे UPI पेमेंट करायला भाग पाडले गेले.'
    );
  }

  const lines: string[] = [
    'काय घडले',
    whatHappenedParts.join(' '),
    '',
    'व्यवहाराचा तपशील',
    `- रक्कम: ${amount || 'नमूद नाही'}`,
    `- तारीख: ${date || 'नमूद नाही'}`,
    `- वेळ: ${time || 'नमूद नाही'}`,
    `- UPI संदर्भ क्रमांक (12 अंकी UTR): ${utr || 'नमूद नाही'}`,
    `- प्राप्तकर्त्याचे नाव: ${receiverName || 'नमूद नाही'}`,
    `- प्राप्तकर्त्याचा UPI ID: ${receiverUpi || 'नमूद नाही'}`,
    `- पेमेंट अ‍ॅप: ${payerApp || 'नमूद नाही'}`,
    `- तक्रारदाराचे नाव: ${userName || 'नमूद नाही'}`,
    `- मोबाइल क्रमांक: ${userMobile || 'नमूद नाही'}`,
    `- बँकेचे नाव: ${userBank || 'नमूद नाही'}`,
    '',
    'विनंती',
    `कृपया ही UPI फसवणुकीची तक्रार तात्काळ नोंदवा, पुढील पैसे काढणे थांबवण्यासाठी प्राप्तकर्त्याचे खाते (${receiverUpi || receiverName || 'वर नमूद केलेले'}) ब्लॉक/फ्रीझ करा आणि लागू सायबर क्राइम व बँकिंग नियमांनुसार ${amount || 'वादग्रस्त रक्कम'} माझ्या बँक खात्यात परत मिळवून देण्यासाठी कार्यवाही करा.`,
  ];

  return lines.join('\n');
}

export function buildComplaintSubject(form: ComplaintFormState, language: Language): string {
  const amount = formatAmountDisplay(form.amount);
  const utr = clean(form.upiReference);
  const parts: string[] = [];
  if (amount) parts.push(amount);
  if (utr) parts.push(`UTR ${utr}`);
  const suffix = parts.length > 0 ? ` — ${parts.join(' | ')}` : '';

  if (language === 'hi') {
    return `तत्काल UPI धोखाधड़ी शिकायत / Urgent UPI Fraud Complaint${suffix}`;
  }
  if (language === 'mr') {
    return `तात्काळ UPI फसवणूक तक्रार / Urgent UPI Fraud Complaint${suffix}`;
  }
  return `Urgent UPI Fraud Complaint${suffix}`;
}

/**
 * Builds the complaint strictly on the client in the chosen language plus English.
 * Never sends complainant personal details to any server.
 */
export function buildComplaintText(form: ComplaintFormState, language: Language): string {
  const english = buildEnglishSection(form);
  if (language === 'hi') {
    return `${buildHindiSection(form)}\n\n--- English Version ---\n\n${english}`;
  }
  if (language === 'mr') {
    return `${buildMarathiSection(form)}\n\n--- English Version ---\n\n${english}`;
  }
  return english;
}

export function buildMailtoHref(subject: string, body: string): string {
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
