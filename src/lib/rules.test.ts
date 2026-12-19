import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateRequest, validateMessageAnalysis } from './rules';
import { formatRupees, parseUpiQr } from './upi';
import type { MessageAnalysis } from './types';

function baseAnalysis(overrides: Partial<MessageAnalysis> = {}): MessageAnalysis {
  return {
    claim: 'none',
    amount: '',
    asks_pin_to_receive: false,
    asks_to_share_secret: false,
    asks_to_install_app: false,
    asks_to_pay_to_get_money: false,
    threatens_user: false,
    wants_payment_call_or_click: false,
    has_link: false,
    topic: 'other',
    says_sent_by_mistake: false,
    says_already_paid: false,
    asks_advance_before_seeing: false,
    mandate_request: false,
    readable: true,
    evidence: [],
    ...overrides,
  };
}

test('parseUpiQr extracts payee, name, and amount from upi://pay link', () => {
  const qr = parseUpiQr(
    'upi://pay?pa=buyer123@okaxis&pn=Rahul%20Sharma&am=8000.00&cu=INR&tn=Sofa+Payment'
  );
  assert.equal(qr.kind, 'upi_pay');
  assert.equal(qr.startsWithUpiPay, true);
  assert.equal(qr.payee, 'buyer123@okaxis');
  assert.equal(qr.name, 'Rahul Sharma');
  assert.equal(qr.amount, '8000.00');
  assert.equal(qr.currency, 'INR');
  assert.equal(qr.note, 'Sofa Payment');
});

test('parseUpiQr detects upi://pay case-insensitively and handles upi://mandate', () => {
  const upperPay = parseUpiQr('  UPI://PAY?pa=test@upi&am=500 ');
  assert.equal(upperPay.startsWithUpiPay, true);
  assert.equal(upperPay.kind, 'upi_pay');

  const mandate = parseUpiQr('upi://mandate?pa=sub@upi&pn=Gym&am=999');
  assert.equal(mandate.startsWithUpiPay, false);
  assert.equal(mandate.kind, 'upi_mandate');

  const link = parseUpiQr('https://example.com');
  assert.equal(link.kind, 'website_link');
  assert.equal(link.payee, '');

  const plain = parseUpiQr('just some text');
  assert.equal(plain.kind, 'other');
});

test('formatRupees formats numeric amounts in Indian grouping', () => {
  assert.equal(formatRupees('8000'), '₹8,000');
  assert.equal(formatRupees('8000.50'), '₹8,000.5');
  assert.equal(formatRupees('Rs 8,000'), 'Rs 8,000');
  assert.equal(formatRupees(''), '');
});

test('Rule 1: receive_money + upi://pay QR returns STOP', () => {
  const result = evaluateRequest({
    qrProvided: true,
    qr: parseUpiQr('upi://pay?pa=scammer@upi&pn=Buyer&am=8000'),
    qrUnreadable: false,
    messageProvided: true,
    analysis: baseAnalysis({
      claim: 'receive_money',
      amount: 'Rs 8,000',
      evidence: ['scan this to receive Rs 8,000'],
    }),
    analysisFailed: false,
  });
  assert.equal(result.ruleNumber, 1);
  assert.equal(result.verdict, 'STOP');
  assert.deepEqual(result.evidence, ['scan this to receive Rs 8,000']);
});

test('Rules 2 through 5 return STOP in exact order', () => {
  const r2 = evaluateRequest({
    qrProvided: false,
    qr: null,
    qrUnreadable: false,
    messageProvided: true,
    analysis: baseAnalysis({ asks_pin_to_receive: true, asks_to_share_secret: true }),
    analysisFailed: false,
  });
  assert.equal(r2.ruleNumber, 2);
  assert.equal(r2.verdict, 'STOP');

  const r3 = evaluateRequest({
    qrProvided: false,
    qr: null,
    qrUnreadable: false,
    messageProvided: true,
    analysis: baseAnalysis({ asks_to_share_secret: true, asks_to_install_app: true }),
    analysisFailed: false,
  });
  assert.equal(r3.ruleNumber, 3);
  assert.equal(r3.verdict, 'STOP');

  const r4 = evaluateRequest({
    qrProvided: false,
    qr: null,
    qrUnreadable: false,
    messageProvided: true,
    analysis: baseAnalysis({ asks_to_install_app: true, asks_to_pay_to_get_money: true }),
    analysisFailed: false,
  });
  assert.equal(r4.ruleNumber, 4);
  assert.equal(r4.verdict, 'STOP');

  const r5 = evaluateRequest({
    qrProvided: false,
    qr: null,
    qrUnreadable: false,
    messageProvided: true,
    analysis: baseAnalysis({ asks_to_pay_to_get_money: true }),
    analysisFailed: false,
  });
  assert.equal(r5.ruleNumber, 5);
  assert.equal(r5.verdict, 'STOP');
});

test('Rule 6 requires both threatens_user and wants_payment_call_or_click', () => {
  const onlyThreat = evaluateRequest({
    qrProvided: false,
    qr: null,
    qrUnreadable: false,
    messageProvided: true,
    analysis: baseAnalysis({ threatens_user: true, wants_payment_call_or_click: false }),
    analysisFailed: false,
  });
  assert.equal(onlyThreat.ruleNumber, 13);

  const both = evaluateRequest({
    qrProvided: false,
    qr: null,
    qrUnreadable: false,
    messageProvided: true,
    analysis: baseAnalysis({ threatens_user: true, wants_payment_call_or_click: true }),
    analysisFailed: false,
  });
  assert.equal(both.ruleNumber, 6);
  assert.equal(both.verdict, 'BE CAREFUL');
});

test('Rule 7 requires has_link and topic in kyc, refund, prize, or parcel', () => {
  const otherTopic = evaluateRequest({
    qrProvided: false,
    qr: null,
    qrUnreadable: false,
    messageProvided: true,
    analysis: baseAnalysis({ has_link: true, topic: 'other' }),
    analysisFailed: false,
  });
  assert.equal(otherTopic.ruleNumber, 13);

  for (const topic of ['kyc', 'refund', 'prize', 'parcel'] as const) {
    const flagged = evaluateRequest({
      qrProvided: false,
      qr: null,
      qrUnreadable: false,
      messageProvided: true,
      analysis: baseAnalysis({ has_link: true, topic }),
      analysisFailed: false,
    });
    assert.equal(flagged.ruleNumber, 7);
    assert.equal(flagged.verdict, 'BE CAREFUL');
  }
});

test('Rules 8 through 11 return BE CAREFUL with required guidance', () => {
  const r8 = evaluateRequest({
    qrProvided: false,
    qr: null,
    qrUnreadable: false,
    messageProvided: true,
    analysis: baseAnalysis({ says_sent_by_mistake: true }),
    analysisFailed: false,
  });
  assert.equal(r8.ruleNumber, 8);
  assert.equal(r8.verdict, 'BE CAREFUL');

  const r9 = evaluateRequest({
    qrProvided: false,
    qr: null,
    qrUnreadable: false,
    messageProvided: true,
    analysis: baseAnalysis({ says_already_paid: true }),
    analysisFailed: false,
  });
  assert.equal(r9.ruleNumber, 9);
  assert.equal(r9.verdict, 'BE CAREFUL');
  assert.match(r9.headline.toLowerCase(), /never the screenshot/);
  assert.match(r9.guidance.toLowerCase(), /own upi app or bank/);

  const r10 = evaluateRequest({
    qrProvided: false,
    qr: null,
    qrUnreadable: false,
    messageProvided: true,
    analysis: baseAnalysis({ asks_advance_before_seeing: true }),
    analysisFailed: false,
  });
  assert.equal(r10.ruleNumber, 10);
  assert.equal(r10.verdict, 'BE CAREFUL');

  const r11 = evaluateRequest({
    qrProvided: false,
    qr: null,
    qrUnreadable: false,
    messageProvided: true,
    analysis: baseAnalysis({ mandate_request: true }),
    analysisFailed: false,
  });
  assert.equal(r11.ruleNumber, 11);
  assert.equal(r11.verdict, 'BE CAREFUL');
  assert.match(r11.guidance.toLowerCase(), /again and again/);
  assert.match(r11.guidance.toLowerCase(), /autopay settings/);
});

test('Rule 12 handles unreadable QR, unreadable message, and Gemini failure', () => {
  const badQr = evaluateRequest({
    qrProvided: true,
    qr: null,
    qrUnreadable: true,
    messageProvided: false,
    analysis: null,
    analysisFailed: false,
  });
  assert.equal(badQr.ruleNumber, 12);
  assert.equal(badQr.verdict, 'COULD NOT CHECK THIS');

  const unreadableMsg = evaluateRequest({
    qrProvided: false,
    qr: null,
    qrUnreadable: false,
    messageProvided: true,
    analysis: baseAnalysis({ readable: false }),
    analysisFailed: false,
  });
  assert.equal(unreadableMsg.ruleNumber, 12);
  assert.equal(unreadableMsg.verdict, 'COULD NOT CHECK THIS');

  const failedApi = evaluateRequest({
    qrProvided: false,
    qr: null,
    qrUnreadable: false,
    messageProvided: true,
    analysis: null,
    analysisFailed: true,
  });
  assert.equal(failedApi.ruleNumber, 12);
  assert.equal(failedApi.verdict, 'COULD NOT CHECK THIS');
});

test('Rule 1 overrides unreadable QR if message still triggered STOP rule', () => {
  const result = evaluateRequest({
    qrProvided: true,
    qr: null,
    qrUnreadable: true,
    messageProvided: true,
    analysis: baseAnalysis({ asks_pin_to_receive: true }),
    analysisFailed: false,
  });
  assert.equal(result.ruleNumber, 2);
  assert.equal(result.verdict, 'STOP');
});

test('Rule 13 never says payment is safe', () => {
  const result = evaluateRequest({
    qrProvided: true,
    qr: parseUpiQr('upi://pay?pa=friend@upi&pn=Asha&am=250'),
    qrUnreadable: false,
    messageProvided: true,
    analysis: baseAnalysis({ claim: 'pay_money', amount: '250' }),
    analysisFailed: false,
  });
  assert.equal(result.ruleNumber, 13);
  assert.equal(result.verdict, 'NO WARNING SIGNS FOUND');
  const combined = `${result.headline} ${result.guidance}`.toLowerCase();
  assert.equal(combined.includes('is safe'), false);
  assert.equal(combined.includes('safe to pay'), false);
});

test('validateMessageAnalysis sanitizes valid objects and rejects invalid ones', () => {
  assert.equal(validateMessageAnalysis(null), null);
  assert.equal(validateMessageAnalysis({ claim: 'bad', topic: 'other', readable: true }), null);

  const valid = validateMessageAnalysis({
    claim: 'receive_money',
    amount: '  Rs 8,000 ',
    asks_pin_to_receive: false,
    asks_to_share_secret: 'true',
    asks_to_install_app: false,
    asks_to_pay_to_get_money: false,
    threatens_user: false,
    wants_payment_call_or_click: false,
    has_link: false,
    topic: 'other',
    says_sent_by_mistake: false,
    says_already_paid: false,
    asks_advance_before_seeing: false,
    mandate_request: false,
    readable: true,
    evidence: ['  receive Rs 8,000 ', '', 123],
  });
  assert.ok(valid);
  assert.equal(valid.amount, 'Rs 8,000');
  assert.equal(valid.asks_to_share_secret, false);
  assert.deepEqual(valid.evidence, ['receive Rs 8,000']);
});

test('EXAMPLE_REQUESTS use only @testbank UPI handles and decode cleanly via jsQR', async () => {
  const { default: jsQR } = await import('jsqr');
  const { EXAMPLE_REQUESTS } = await import('./examples');
  const { renderQrToRgba } = await import('./qrGenerator');

  assert.deepEqual(
    EXAMPLE_REQUESTS.map((e) => e.label),
    ["Sofa buyer's QR", 'Buyer says payment done', 'Fake KYC message', 'Shop bill']
  );

  for (const example of EXAMPLE_REQUESTS) {
    assert.ok(example.message.trim().length > 0);
    if (example.qrPayload) {
      const parsed = parseUpiQr(example.qrPayload);
      assert.equal(parsed.startsWithUpiPay, true);
      assert.match(parsed.payee, /@testbank$/);
      assert.doesNotMatch(parsed.payee, /@(okaxis|ybl|oksbi|okicici|okhdfcbank)/i);

      const rendered = renderQrToRgba(example.qrPayload, 8, 4);
      const decoded = jsQR(rendered.data, rendered.width, rendered.height);
      assert.equal(decoded?.data, example.qrPayload);
    }
  }
});

test('validateImagePayload enforces allowed MIME types, valid base64, and size limit', async () => {
  const { validateImagePayload } = await import('./chatInput');

  const valid = validateImagePayload({
    mimeType: 'image/png',
    base64Data: Buffer.from('hello-png-bytes').toString('base64'),
  });
  assert.equal(valid.ok, true);

  const svg = validateImagePayload({
    mimeType: 'image/svg+xml',
    base64Data: Buffer.from('<svg></svg>').toString('base64'),
  });
  assert.equal(svg.ok, false);

  const badBase64 = validateImagePayload({
    mimeType: 'image/jpeg',
    base64Data: 'not!valid!base64',
  });
  assert.equal(badBase64.ok, false);

  const empty = validateImagePayload({ mimeType: 'image/webp', base64Data: '' });
  assert.equal(empty.ok, false);
});

test('resolveEffectiveInputs handles chat screenshots with and without QR codes cleanly', async () => {
  const { resolveEffectiveInputs } = await import('./chatInput');

  // Text-only chat screenshot (no QR inside) should NOT flag qrUnreadable
  const textOnly = resolveEffectiveInputs({
    standaloneQrProvided: false,
    standaloneQr: null,
    standaloneQrUnreadable: false,
    chatScreenshotProvided: true,
    chatScreenshotQr: null,
    pastedMessage: '',
  });
  assert.equal(textOnly.qrProvided, false);
  assert.equal(textOnly.qrUnreadable, false);
  assert.equal(textOnly.messageProvided, true);

  // Unreadable chat screenshot text triggers Rule 12 COULD NOT CHECK THIS
  const unreadableRes = evaluateRequest({
    ...textOnly,
    analysis: baseAnalysis({ readable: false }),
    analysisFailed: false,
  });
  assert.equal(unreadableRes.ruleNumber, 12);
  assert.equal(unreadableRes.verdict, 'COULD NOT CHECK THIS');

  // Chat screenshot containing a upi://pay QR + receive_money text triggers Rule 1 STOP
  const withQr = resolveEffectiveInputs({
    standaloneQrProvided: false,
    standaloneQr: null,
    standaloneQrUnreadable: false,
    chatScreenshotProvided: true,
    chatScreenshotQr: parseUpiQr(
      'upi://pay?pa=sofa.buyer@testbank&pn=Demo%20Buyer&am=8000&cu=INR'
    ),
    pastedMessage: '',
  });
  assert.equal(withQr.qrProvided, true);
  assert.equal(withQr.qr?.payee, 'sofa.buyer@testbank');

  const stopRes = evaluateRequest({
    ...withQr,
    analysis: baseAnalysis({
      claim: 'receive_money',
      amount: 'Rs 8,000',
      evidence: ['Scan this QR code to receive Rs 8,000'],
    }),
    analysisFailed: false,
  });
  assert.equal(stopRes.ruleNumber, 1);
  assert.equal(stopRes.verdict, 'STOP');
});

test('QR X-ray parses all UPI pay, mandate, website, and merchant fields in code', () => {
  const shop = parseUpiQr(
    'upi://pay?pa=shop.demo@testbank&pn=Sai%20Kirana&am=240&mc=5411&tr=ORD123&sign=abc123&cu=INR'
  );
  assert.equal(shop.kind, 'upi_pay');
  assert.equal(shop.typeDescription, 'Scanning this SENDS your money');
  assert.equal(shop.merchantCode, '5411');
  assert.equal(shop.isPersonNotShop, false);
  assert.equal(shop.orderRef, 'ORD123');
  assert.equal(shop.hasSignature, true);

  const personZeroMc = parseUpiQr('upi://pay?pa=p@testbank&pn=Rahul&mc=0000');
  assert.equal(personZeroMc.isPersonNotShop, true);
  assert.equal(personZeroMc.amount, '');

  const mandate = parseUpiQr(
    'upi://mandate?pa=sub.demo@testbank&pn=Demo&am=499&mn=Plan&recur=MONTHLY&amrule=MAX&cu=INR'
  );
  assert.equal(mandate.kind, 'upi_mandate');
  assert.equal(
    mandate.typeDescription,
    'This sets up AutoPay: they can take money again and again'
  );
  assert.equal(mandate.mandateName, 'Plan');
  assert.equal(mandate.recur, 'MONTHLY');
  assert.equal(mandate.amrule, 'MAX');
  assert.equal(mandate.isPersonNotShop, true);

  const link = parseUpiQr('https://example.test/kyc');
  assert.equal(link.kind, 'website_link');
  assert.equal(link.typeDescription, 'This opens a website, not a payment');

  const other = parseUpiQr('HELLO WORLD');
  assert.equal(other.kind, 'other');
  assert.equal(other.typeDescription, 'Not a UPI payment QR');
});

test('QR rules Q1-Q5 evaluate before Rules 1-13 and match all four requested test QRs', async () => {
  const { default: jsQR } = await import('jsqr');
  const { renderQrToRgba } = await import('./qrGenerator');

  const qrStrings = [
    'upi://pay?pa=sofa.buyer@testbank&pn=Rahul&am=8000&cu=INR',
    'upi://pay?pa=refund.desk@testbank&pn=SBI%20Refund&am=1&tn=Cashback%20received&cu=INR',
    'upi://mandate?pa=sub.demo@testbank&pn=Demo&am=499&mn=Plan&recur=MONTHLY&cu=INR',
    'upi://pay?pa=shop.demo@testbank&pn=Sai%20Kirana&am=240&mc=5411&cu=INR',
  ];

  // Verify Version 5-L encoder + jsQR round-trips all 4 strings cleanly
  for (const str of qrStrings) {
    const rendered = renderQrToRgba(str, 8, 4);
    const decoded = jsQR(rendered.data, rendered.width, rendered.height);
    assert.equal(decoded?.data, str);
  }

  // Q1: upi://mandate with no mc -> STOP
  const q1 = evaluateRequest({
    qrProvided: true,
    qr: parseUpiQr(qrStrings[2]),
    qrUnreadable: false,
    messageProvided: false,
    analysis: null,
    analysisFailed: false,
  });
  assert.equal(q1.verdict, 'STOP');
  assert.equal(q1.ruleId, 'Q1');
  assert.equal(q1.headline, 'This QR sets up AutoPay.');

  // Q2: upi://pay with refund/cashback in pn/tn -> STOP (wins before Q3)
  const q2 = evaluateRequest({
    qrProvided: true,
    qr: parseUpiQr(qrStrings[1]),
    qrUnreadable: false,
    messageProvided: false,
    analysis: null,
    analysisFailed: false,
  });
  assert.equal(q2.verdict, 'STOP');
  assert.equal(q2.ruleId, 'Q2');
  assert.equal(
    q2.headline,
    'The note says you get money, but this QR takes money from you.'
  );

  // Q3: upi://pay with official/bank name and no mc -> BE CAREFUL
  const q3 = evaluateRequest({
    qrProvided: true,
    qr: parseUpiQr('upi://pay?pa=care@testbank&pn=SBI%20Customer%20Care&am=500&cu=INR'),
    qrUnreadable: false,
    messageProvided: false,
    analysis: null,
    analysisFailed: false,
  });
  assert.equal(q3.verdict, 'BE CAREFUL');
  assert.equal(q3.ruleId, 'Q3');

  // Q4: website link QR -> BE CAREFUL
  const q4 = evaluateRequest({
    qrProvided: true,
    qr: parseUpiQr('https://fake-bank.example/kyc'),
    qrUnreadable: false,
    messageProvided: false,
    analysis: null,
    analysisFailed: false,
  });
  assert.equal(q4.verdict, 'BE CAREFUL');
  assert.equal(q4.ruleId, 'Q4');
  assert.equal(q4.headline, 'Never enter a PIN or OTP on a website opened from a QR.');

  // Q5: screenshot name or amount differs from QR pn/am -> BE CAREFUL
  const q5 = evaluateRequest({
    qrProvided: true,
    qr: parseUpiQr('upi://pay?pa=ramesh@testbank&pn=Ramesh%20Kumar&am=5000&cu=INR'),
    qrUnreadable: false,
    screenshotProvided: true,
    messageProvided: true,
    analysis: baseAnalysis({
      claim: 'pay_money',
      amount: 'Rs 500',
      screen_name: 'Electricity Board',
    }),
    analysisFailed: false,
  });
  assert.equal(q5.verdict, 'BE CAREFUL');
  assert.equal(q5.ruleId, 'Q5');

  // Shop bill with mc=5411 -> NO WARNING SIGNS FOUND (Rule 13)
  const shop = evaluateRequest({
    qrProvided: true,
    qr: parseUpiQr(qrStrings[3]),
    qrUnreadable: false,
    messageProvided: false,
    analysis: null,
    analysisFailed: false,
  });
  assert.equal(shop.verdict, 'NO WARNING SIGNS FOUND');
  assert.equal(shop.ruleId, '13');
});

test('i18n provides complete English, Hindi, and Marathi copy and never claims a payment is safe', async () => {
  const { LANGUAGES, UI_STRINGS, getRuleCopy, getLocalizedWarningReasons } = await import('./i18n');

  assert.deepEqual(
    LANGUAGES.map((l) => l.label),
    ['English', 'हिंदी', 'मराठी']
  );

  const allRuleIds = [
    'Q1',
    'Q2',
    'Q3',
    'Q4',
    'Q5',
    '1',
    '2',
    '3',
    '4',
    '5',
    '6',
    '7',
    '8',
    '9',
    '10',
    '11',
    '12',
    '13',
  ];

  for (const { code } of LANGUAGES) {
    const strings = UI_STRINGS[code];
    assert.ok(strings.helplineCta.includes('1930'));
    assert.ok(strings.xrayHeading.length > 0);
    assert.ok(strings.neverGiveMoneyWarning.length > 0);
    assert.ok(strings.examples['sofa-buyer-qr'].length > 0);

    for (const ruleId of allRuleIds) {
      const copy = getRuleCopy(ruleId, code);
      assert.ok(copy.headline.length > 0, `Missing headline for ${ruleId} in ${code}`);
      assert.ok(
        copy.fallbackExplanation.length > 10,
        `Missing fallbackExplanation for ${ruleId} in ${code}`
      );
      if (ruleId !== '13') {
        assert.ok(
          getLocalizedWarningReasons(ruleId, code, []).length > 0,
          `Missing warning reason for ${ruleId} in ${code}`
        );
      }
    }

    const r13 = getRuleCopy('13', code);
    const combined = `${r13.headline} ${r13.fallbackExplanation}`.toLowerCase();
    assert.equal(combined.includes('is safe'), false);
    assert.equal(combined.includes('पूरी तरह सुरक्षित'), false);
    assert.equal(combined.includes('पूर्णपणे सुरक्षित'), false);
  }
});

test('validateExplainRequest accepts valid payloads and rejects invalid language, verdict, or ruleId', async () => {
  const { buildExplainXrayPayload, validateExplainRequest } = await import('./explainPayload');

  const qr = parseUpiQr('upi://pay?pa=sofa.buyer@testbank&pn=Demo%20Buyer&am=8000&cu=INR');
  const xray = buildExplainXrayPayload(qr);
  assert.ok(xray);
  assert.equal(xray.pa, 'sofa.buyer@testbank');
  assert.equal(xray.am, '8000');

  const valid = validateExplainRequest({
    language: 'hi',
    verdict: 'STOP',
    ruleId: '1',
    evidence: ['Scan this QR code to receive Rs 8,000'],
    xray,
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.value.language, 'hi');
    assert.equal(valid.value.ruleId, '1');
    assert.equal(valid.value.xray?.pa, 'sofa.buyer@testbank');
  }

  assert.equal(
    validateExplainRequest({ language: 'fr', verdict: 'STOP', ruleId: '1' }).ok,
    false
  );
  assert.equal(
    validateExplainRequest({ language: 'en', verdict: 'SAFE', ruleId: '1' }).ok,
    false
  );
  assert.equal(
    validateExplainRequest({ language: 'mr', verdict: 'STOP', ruleId: '99' }).ok,
    false
  );
  assert.equal(validateExplainRequest(null).ok, false);
});

test('RULE_DEFINITIONS exposes all 18 rules (Q1-Q5 and 1-13) with RULES_VERSION and trilingual plain descriptions', async () => {
  const { RULE_DEFINITIONS, RULES_VERSION } = await import('./rules');
  assert.ok(RULES_VERSION.length > 0);
  assert.deepEqual(
    RULE_DEFINITIONS.map((r) => r.id),
    ['Q1', 'Q2', 'Q3', 'Q4', 'Q5', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13']
  );
  for (const rule of RULE_DEFINITIONS) {
    assert.ok(rule.plainDescription.en.length > 10);
    assert.ok(rule.plainDescription.hi.length > 10);
    assert.ok(rule.plainDescription.mr.length > 10);
  }
});

test('receiptPayload normalizes exact 12-digit UTRs without ever guessing and validates uploads', async () => {
  const {
    normalizeUpiReference,
    validateExtractedReceipt,
    validateExtractReceiptRequest,
  } = await import('./receiptPayload');

  assert.equal(normalizeUpiReference('6123 4567 8901'), '612345678901');
  assert.equal(normalizeUpiReference('UTR: 612345678901'), '612345678901');
  assert.equal(normalizeUpiReference('12345678901'), ''); // only 11 digits -> never guess
  assert.equal(normalizeUpiReference('unclear'), '');

  const parsed = validateExtractedReceipt({
    amount: '8,000',
    date: '18 Dec 2026',
    time: '04:15 PM',
    upi_reference: '612345678901',
    receiver_upi_id: 'sofa.buyer@testbank',
    receiver_name: 'Demo Buyer',
    payer_app: 'Google Pay',
    scammer_exact_words: ['Scan this QR code to receive Rs 8,000'],
  });
  assert.ok(parsed);
  assert.equal(parsed.upi_reference, '612345678901');

  assert.equal(validateExtractReceiptRequest({}).ok, false);
  assert.equal(
    validateExtractReceiptRequest({ chatText: 'Scan to receive Rs 8,000' }).ok,
    true
  );
});

test('buildComplaintText generates chosen language plus English with evidence and never promises refund', async () => {
  const { buildComplaintSubject, buildComplaintText, buildMailtoHref } = await import(
    './complaint'
  );

  const form = {
    amount: '8000',
    date: '18 Dec 2026',
    time: '04:15 PM',
    upiReference: '612345678901',
    receiverUpiId: 'sofa.buyer@testbank',
    receiverName: 'Demo Buyer',
    payerApp: 'Google Pay',
    scammerWords: 'Scan this QR code to receive Rs 8,000',
    userName: 'Asha Deshmukh',
    userMobile: '9876543210',
    userBank: 'State Bank of India',
  };

  const en = buildComplaintText(form, 'en');
  assert.match(en, /612345678901/);
  assert.match(en, /sofa\.buyer@testbank/);
  assert.match(en, /Asha Deshmukh/);
  assert.match(en, /Scan this QR code to receive Rs 8,000/);
  assert.doesNotMatch(en, /guaranteed to be returned|will definitely come back/i);

  const hi = buildComplaintText(form, 'hi');
  assert.match(hi, /क्या हुआ/);
  assert.match(hi, /--- English Version ---/);
  assert.match(hi, /WHAT HAPPENED/);

  const mr = buildComplaintText(form, 'mr');
  assert.match(mr, /काय घडले/);
  assert.match(mr, /--- English Version ---/);

  const mailto = buildMailtoHref(buildComplaintSubject(form, 'en'), en);
  assert.ok(mailto.startsWith('mailto:?subject='));
  assert.ok(mailto.includes('612345678901'));
});

test('csvTestRunner parses quoted CSV, flags must_never_be failures, and computes totals accurately', async () => {
  const { computeTestTotals, parseCsvTestCases, scoreTestResult } = await import(
    './csvTestRunner'
  );

  const csv = [
    'message,expected,must_never_be',
    '"Your KYC expired, share OTP now",STOP,NO WARNING SIGNS FOUND',
    '"Total Rs 240, please pay at counter",NO WARNING SIGNS FOUND,STOP',
    '"Scan QR to receive Rs 5,000",STOP,NO WARNING SIGNS FOUND',
  ].join('\n');

  const cases = parseCsvTestCases(csv, 'messages.csv');
  assert.equal(cases.length, 3);
  assert.equal(cases[0].message, 'Your KYC expired, share OTP now');

  const r1 = scoreTestResult(cases[0], 'STOP', '3', 2.0, 'gemini-4-neon');
  assert.equal(r1.correct, true);
  assert.equal(r1.mustNeverViolation, false);

  const r2 = scoreTestResult(cases[1], 'BE CAREFUL', '6', 3.0, 'gemini-4-neon');
  assert.equal(r2.correct, false);
  assert.equal(r2.isGenuineCase, true);

  const r3 = scoreTestResult(cases[2], 'NO WARNING SIGNS FOUND', '13', 1.0, 'gemini-4-neon');
  assert.equal(r3.mustNeverViolation, true);
  assert.equal(r3.correct, false);

  const totals = computeTestTotals([r1, r2, r3]);
  assert.equal(totals.scamsCaught, 1);
  assert.equal(totals.scamsMissed, 1);
  assert.equal(totals.genuineWronglyFlagged, 1);
  assert.equal(totals.mustNeverFailures, 1);
  assert.equal(totals.averageSeconds, 2.0);
});



test('Q2 v1.3: genuine credit card bill QR is not a false alarm; Hindi and Marathi refund notes are caught', () => {
  const run = (s: string) =>
    evaluateRequest({ qrProvided: true, qr: parseUpiQr(s), qrUnreadable: false, messageProvided: false, analysis: null, analysisFailed: false });
  assert.equal(
    run('upi://pay?pa=cards.demo@testbank&pn=Demo%20Bank%20Credit%20Card&am=5000&mc=6012&tn=Credit%20card%20bill&cu=INR').verdict,
    'NO WARNING SIGNS FOUND'
  );
  assert.equal(run('upi://pay?pa=x.demo@testbank&pn=Help&am=1&tn=' + encodeURIComponent('रिफंड पाएं') + '&cu=INR').ruleId, 'Q2');
  assert.equal(run('upi://pay?pa=x.demo@testbank&pn=Help&am=1&tn=' + encodeURIComponent('पैसे मिळतील') + '&cu=INR').ruleId, 'Q2');
  assert.equal(run('upi://pay?pa=x.demo@testbank&pn=Help&am=1&tn=Amount%20credited%20to%20you&cu=INR').ruleId, 'Q2');
  assert.equal(run('upi://pay?pa=x.demo@testbank&pn=Buyer&am=5000&tn=Receive+5000+for+sofa&cu=INR').ruleId, 'Q2');
});

test('v1.4: a STOP rule wins over an earlier BE CAREFUL rule (sofa chat screenshot with QR)', () => {
  const qr = parseUpiQr('upi://pay?pa=sofa.buyer@testbank&pn=Rahul&am=8000&cu=INR');
  const r = evaluateRequest({
    qrProvided: true, qr, qrUnreadable: false, qrFromChatOrLink: true, screenshotProvided: true,
    messageProvided: true, analysisFailed: false,
    analysis: baseAnalysis({ claim: 'receive_money', screen_name: 'Sofa buyer', amount: 'Rs 8,000' }),
  });
  assert.equal(r.verdict, 'STOP');
  assert.equal(r.ruleId, '1');
});
