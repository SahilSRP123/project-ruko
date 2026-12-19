import type { QrKind, VerdictCode } from './types';

export type Language = 'en' | 'hi' | 'mr';

export const LANGUAGES: ReadonlyArray<{ code: Language; label: string }> = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिंदी' },
  { code: 'mr', label: 'मराठी' },
];

export interface UiStrings {
  brandName: string;
  helplineCta: string;
  languageNavLabel: string;
  pageTitle: string;
  pageSubtitle: string;
  optional: string;
  qrSectionLabel: string;
  qrUploadTitle: string;
  qrUploadSubtitle: string;
  qrReading: string;
  qrTypePayRead: string;
  qrTypeMandateRead: string;
  qrTypeWebsiteRead: string;
  qrTypeOtherRead: string;
  qrUnreadableTitle: string;
  qrUnreadableSubtitle: string;
  qrChangeImage: string;
  remove: string;
  removeQrAria: string;
  chatSectionLabel: string;
  chatUploadTitle: string;
  chatUploadSubtitle: string;
  chatScanning: string;
  chatReadyWithQr: string;
  chatReady: string;
  chatReadyHint: string;
  chatChangeScreenshot: string;
  removeChatAria: string;
  messageSectionLabel: string;
  clearText: string;
  messagePlaceholder: string;
  errorEmptyInput: string;
  errorStillReading: string;
  checkButton: string;
  checkingButton: string;
  privacyNote: string;
  examplesHeading: string;
  examples: Record<string, string>;
  checkingTitle: string;
  checkingSubtitle: string;
  idleTitle: string;
  idleBody: string;
  neverGiveMoneyWarning: string;
  verdicts: Record<VerdictCode, string>;
  explainingText: string;
  messageSaysHeading: string;
  qrSaysHeading: string;
  noMessageAdded: string;
  noMessageAddedDetail: string;
  couldNotReadMessage: string;
  couldNotReadMessageDetail: string;
  unclearText: string;
  unclearTextDetail: string;
  msgReceive: (amount: string) => string;
  msgReceiveDetail: string;
  msgPay: (amount: string) => string;
  msgPayDetail: string;
  msgAutoPay: (amount: string) => string;
  msgAutoPayDetail: string;
  msgAlreadyPaid: (amount: string) => string;
  msgAlreadyPaidDetail: string;
  msgSentByMistake: (amount: string) => string;
  msgSentByMistakeDetail: string;
  msgMentionsAmount: (amount: string) => string;
  msgMentionsAmountDetail: string;
  msgNoPaymentClaim: string;
  msgNoPaymentClaimDetail: string;
  noQrAdded: string;
  noQrAddedDetail: string;
  couldNotReadQr: string;
  couldNotReadQrDetail: string;
  qrTakesFromYou: (amount: string) => string;
  qrAutoPayMandate: (amount: string) => string;
  qrOpensWebsite: string;
  qrNotUpiPayment: string;
  labelName: string;
  labelPayee: string;
  labelAmount: string;
  labelNote: string;
  labelType: string;
  labelLink: string;
  labelContent: string;
  xrayHeading: string;
  xrayTypeLabel: string;
  xrayTypes: Record<QrKind, string>;
  xrayWhoGetsMoney: string;
  xrayNameShown: string;
  xrayAmount: string;
  xrayYouTypeAmount: string;
  xrayNote: string;
  xrayMerchantCode: string;
  xrayPersonNotShop: string;
  xrayRegisteredShop: (mc: string) => string;
  xrayOrderRef: string;
  xraySignature: string;
  xraySignedMerchant: string;
  xrayMandateName: string;
  xrayRepeats: string;
  xrayAmountRule: string;
  xrayWebsiteAddress: string;
  xrayContent: string;
  notListed: string;
  warningWordsHeading: string;
  couldNotCheckHeading: string;
  trustReminder: string;
  checkAnother: string;
  footerPinTip: string;
}

export const UI_STRINGS: Record<Language, UiStrings> = {
  en: {
    brandName: 'Ruko',
    helplineCta: 'Already paid? Call 1930 now',
    languageNavLabel: 'Choose language',
    pageTitle: 'Check before you pay',
    pageSubtitle: 'Add a QR code image, a chat or SMS screenshot, or paste the message.',
    optional: 'Optional',
    qrSectionLabel: 'QR code image',
    qrUploadTitle: 'Upload QR screenshot',
    qrUploadSubtitle: 'Read directly on your device.',
    qrReading: 'Reading QR code...',
    qrTypePayRead: 'UPI payment QR read',
    qrTypeMandateRead: 'UPI AutoPay QR read',
    qrTypeWebsiteRead: 'Website link QR read',
    qrTypeOtherRead: 'QR code read',
    qrUnreadableTitle: 'Could not read a QR code',
    qrUnreadableSubtitle: 'Try a sharper screenshot with the full square visible.',
    qrChangeImage: 'Change image',
    remove: 'Remove',
    removeQrAria: 'Remove QR image',
    chatSectionLabel: 'Chat or SMS screenshot',
    chatUploadTitle: 'Upload chat or SMS screenshot',
    chatUploadSubtitle: 'Also reads any QR code inside it.',
    chatScanning: 'Checking screenshot...',
    chatReadyWithQr: 'Screenshot ready · QR code found',
    chatReady: 'Screenshot ready',
    chatReadyHint: 'Tap Check this request to read the message.',
    chatChangeScreenshot: 'Change screenshot',
    removeChatAria: 'Remove chat screenshot',
    messageSectionLabel: 'Pasted message',
    clearText: 'Clear text',
    messagePlaceholder: 'Paste the SMS, WhatsApp or chat message here...',
    errorEmptyInput: 'Add a QR code image, a chat/SMS screenshot, or pasted message text.',
    errorStillReading: 'Still reading the image. Please wait a moment.',
    checkButton: 'Check this request',
    checkingButton: 'Checking...',
    privacyNote: 'Nothing you add is saved.',
    examplesHeading: 'Or try an example',
    examples: {
      'sofa-buyer-qr': "Sofa buyer's QR",
      'buyer-payment-done': 'Buyer says payment done',
      'fake-kyc-message': 'Fake KYC message',
      'shop-bill': 'Shop bill',
    },
    checkingTitle: 'Checking your request...',
    checkingSubtitle: 'Reading the message details and comparing them with the QR code.',
    idleTitle: 'What Ruko checks',
    idleBody:
      'If someone asks you to scan a QR code to receive money, enter a UPI PIN, share an OTP, install a screen-sharing app, or approve AutoPay, Ruko warns you before you act.',
    neverGiveMoneyWarning: 'No UPI QR can give you money. Paying one (scan + PIN) only sends money.',
    verdicts: {
      STOP: 'STOP',
      'BE CAREFUL': 'BE CAREFUL',
      'COULD NOT CHECK THIS': 'COULD NOT CHECK THIS',
      'NO WARNING SIGNS FOUND': 'NO WARNING SIGNS FOUND',
    },
    explainingText: 'Writing simple explanation...',
    messageSaysHeading: 'The message says',
    qrSaysHeading: 'The QR says',
    noMessageAdded: 'No message added',
    noMessageAddedDetail: 'Add the chat or SMS for a fuller check.',
    couldNotReadMessage: 'Could not read',
    couldNotReadMessageDetail: 'The message could not be checked right now.',
    unclearText: 'Unclear text',
    unclearTextDetail: 'The message could not be understood clearly.',
    msgReceive: (amount) => (amount ? `Receive ${amount}` : 'Receive money'),
    msgReceiveDetail: 'The message says money will come to you.',
    msgPay: (amount) => (amount ? `Pay ${amount}` : 'Pay money'),
    msgPayDetail: 'The message asks you to send money.',
    msgAutoPay: (amount) => (amount ? `AutoPay ${amount}` : 'AutoPay'),
    msgAutoPayDetail: 'Asks you to approve a recurring payment.',
    msgAlreadyPaid: (amount) => (amount ? `Says already paid ${amount}` : 'Says already paid'),
    msgAlreadyPaidDetail: 'Claims payment is already done.',
    msgSentByMistake: (amount) => (amount ? `Sent by mistake ${amount}` : 'Sent by mistake'),
    msgSentByMistakeDetail: 'Asks you to return money.',
    msgMentionsAmount: (amount) => `Mentions ${amount}`,
    msgMentionsAmountDetail: 'No clear claim to receive or pay.',
    msgNoPaymentClaim: 'No payment claim',
    msgNoPaymentClaimDetail: 'Did not clearly say pay or receive.',
    noQrAdded: 'No QR added',
    noQrAddedDetail: 'Add a QR screenshot to compare both.',
    couldNotReadQr: 'Could not read QR',
    couldNotReadQrDetail: 'Upload a clearer image of the square QR code.',
    qrTakesFromYou: (amount) => (amount ? `Takes ${amount} from you` : 'Takes money from you'),
    qrAutoPayMandate: (amount) => (amount ? `AutoPay mandate ${amount}` : 'AutoPay mandate'),
    qrOpensWebsite: 'Opens a website',
    qrNotUpiPayment: 'Not a UPI payment QR',
    labelName: 'Name',
    labelPayee: 'Payee',
    labelAmount: 'Amount',
    labelNote: 'Note',
    labelType: 'Type',
    labelLink: 'Link',
    labelContent: 'Content',
    xrayHeading: 'QR X-ray',
    xrayTypeLabel: 'Type',
    xrayTypes: {
      upi_pay: 'Scanning this SENDS your money',
      upi_mandate: 'This sets up AutoPay: they can take money again and again',
      website_link: 'This opens a website, not a payment',
      other_upi: 'Not a UPI payment QR',
      other: 'Not a UPI payment QR',
    },
    xrayWhoGetsMoney: 'Who gets the money',
    xrayNameShown: 'Name shown',
    xrayAmount: 'Amount',
    xrayYouTypeAmount: 'you type the amount',
    xrayNote: 'Note',
    xrayMerchantCode: 'Merchant code',
    xrayPersonNotShop: 'a person, not a shop',
    xrayRegisteredShop: (mc) => `${mc} (registered shop)`,
    xrayOrderRef: 'Order reference',
    xraySignature: 'Signature',
    xraySignedMerchant: 'signed merchant QR',
    xrayMandateName: 'Mandate name',
    xrayRepeats: 'Repeats',
    xrayAmountRule: 'Amount rule',
    xrayWebsiteAddress: 'Website address',
    xrayContent: 'QR content',
    notListed: 'Not listed',
    warningWordsHeading: 'Words that caused the warning',
    couldNotCheckHeading: 'Why Ruko could not check this',
    trustReminder: 'Ruko cannot guarantee who sent a request. Only pay people you trust.',
    checkAnother: 'Check another',
    footerPinTip: 'Never enter your UPI PIN to receive money.',
  },
  hi: {
    brandName: 'रुको',
    helplineCta: 'पैसे कट गए? अभी 1930 पर कॉल करें',
    languageNavLabel: 'भाषा चुनें',
    pageTitle: 'भुगतान करने से पहले जाँचें',
    pageSubtitle: 'QR कोड की तस्वीर, चैट या SMS का स्क्रीनशॉट जोड़ें, या संदेश पेस्ट करें।',
    optional: 'वैकल्पिक',
    qrSectionLabel: 'QR कोड की तस्वीर',
    qrUploadTitle: 'QR स्क्रीनशॉट अपलोड करें',
    qrUploadSubtitle: 'यह सीधे आपके फ़ोन पर पढ़ा जाता है।',
    qrReading: 'QR कोड पढ़ा जा रहा है...',
    qrTypePayRead: 'UPI भुगतान QR पढ़ा गया',
    qrTypeMandateRead: 'UPI AutoPay QR पढ़ा गया',
    qrTypeWebsiteRead: 'वेबसाइट लिंक QR पढ़ा गया',
    qrTypeOtherRead: 'QR कोड पढ़ा गया',
    qrUnreadableTitle: 'QR कोड पढ़ा नहीं जा सका',
    qrUnreadableSubtitle: 'पूरा चौकोर QR साफ दिखने वाला स्क्रीनशॉट डालें।',
    qrChangeImage: 'तस्वीर बदलें',
    remove: 'हटाएँ',
    removeQrAria: 'QR तस्वीर हटाएँ',
    chatSectionLabel: 'चैट या SMS का स्क्रीनशॉट',
    chatUploadTitle: 'चैट या SMS स्क्रीनशॉट अपलोड करें',
    chatUploadSubtitle: 'अंदर मौजूद कोई भी QR कोड भी पढ़ लिया जाएगा।',
    chatScanning: 'स्क्रीनशॉट जाँचा जा रहा है...',
    chatReadyWithQr: 'स्क्रीनशॉट तैयार · QR कोड मिला',
    chatReady: 'स्क्रीनशॉट तैयार है',
    chatReadyHint: 'संदेश पढ़ने के लिए "इस अनुरोध की जाँच करें" दबाएँ।',
    chatChangeScreenshot: 'स्क्रीनशॉट बदलें',
    removeChatAria: 'चैट स्क्रीनशॉट हटाएँ',
    messageSectionLabel: 'पेस्ट किया गया संदेश',
    clearText: 'टेक्स्ट हटाएँ',
    messagePlaceholder: 'SMS, WhatsApp या चैट का संदेश यहाँ पेस्ट करें...',
    errorEmptyInput: 'कृपया QR तस्वीर, चैट/SMS स्क्रीनशॉट या संदेश का टेक्स्ट जोड़ें।',
    errorStillReading: 'तस्वीर पढ़ी जा रही है। कृपया एक पल रुकें।',
    checkButton: 'इस अनुरोध की जाँच करें',
    checkingButton: 'जाँच हो रही है...',
    privacyNote: 'आप जो भी डालते हैं, वह कहीं सेव नहीं होता।',
    examplesHeading: 'या एक उदाहरण आज़माएँ',
    examples: {
      'sofa-buyer-qr': 'सोफ़ा खरीदार का QR',
      'buyer-payment-done': 'खरीदार कहता है पैसे भेज दिए',
      'fake-kyc-message': 'नकली KYC संदेश',
      'shop-bill': 'दुकान का बिल',
    },
    checkingTitle: 'आपके अनुरोध की जाँच हो रही है...',
    checkingSubtitle: 'संदेश पढ़ा जा रहा है और QR कोड से मिलाया जा रहा है।',
    idleTitle: 'रुको क्या जाँचता है',
    idleBody:
      'अगर कोई पैसे पाने के लिए QR स्कैन करने, UPI PIN डालने, OTP बताने, स्क्रीन-शेयरिंग ऐप डालने या AutoPay मंज़ूर करने को कहे, तो रुको आपको पहले ही सावधान कर देता है।',
    neverGiveMoneyWarning:
      'कोई भी UPI QR आपको पैसे नहीं दे सकता। इस पर भुगतान (स्कैन + UPI PIN) करने से सिर्फ़ पैसे जाते हैं।',
    verdicts: {
      STOP: 'रुकिए',
      'BE CAREFUL': 'सावधान रहें',
      'COULD NOT CHECK THIS': 'इसकी जाँच नहीं हो सकी',
      'NO WARNING SIGNS FOUND': 'कोई चेतावनी संकेत नहीं मिला',
    },
    explainingText: 'सरल शब्दों में कारण लिखा जा रहा है...',
    messageSaysHeading: 'संदेश कहता है',
    qrSaysHeading: 'QR कहता है',
    noMessageAdded: 'कोई संदेश नहीं जोड़ा गया',
    noMessageAddedDetail: 'पूरी जाँच के लिए चैट या SMS जोड़ें।',
    couldNotReadMessage: 'पढ़ा नहीं जा सका',
    couldNotReadMessageDetail: 'अभी इस संदेश की जाँच नहीं हो सकी।',
    unclearText: 'अस्पष्ट टेक्स्ट',
    unclearTextDetail: 'संदेश साफ समझ नहीं आया।',
    msgReceive: (amount) => (amount ? `${amount} मिलेंगे` : 'पैसे मिलेंगे'),
    msgReceiveDetail: 'संदेश कहता है कि आपके खाते में पैसे आएँगे।',
    msgPay: (amount) => (amount ? `${amount} भेजने को कहा` : 'पैसे भेजने को कहा'),
    msgPayDetail: 'संदेश आपसे पैसे भेजने को कहता है।',
    msgAutoPay: (amount) => (amount ? `AutoPay ${amount}` : 'AutoPay'),
    msgAutoPayDetail: 'बार-बार पैसे कटने की मंज़ूरी माँग रहा है।',
    msgAlreadyPaid: (amount) => (amount ? `${amount} भेज देने का दावा` : 'भुगतान हो जाने का दावा'),
    msgAlreadyPaidDetail: 'दावा करता है कि पैसे पहले ही भेजे जा चुके हैं।',
    msgSentByMistake: (amount) => (amount ? `गलती से ${amount} भेजे` : 'गलती से पैसे भेजे'),
    msgSentByMistakeDetail: 'पैसे वापस भेजने को कह रहा है।',
    msgMentionsAmount: (amount) => `${amount} का ज़िक्र`,
    msgMentionsAmountDetail: 'पैसे लेने या देने की बात साफ नहीं है।',
    msgNoPaymentClaim: 'भुगतान का स्पष्ट दावा नहीं',
    msgNoPaymentClaimDetail: 'पैसे लेने या भेजने का साफ ज़िक्र नहीं है।',
    noQrAdded: 'कोई QR नहीं जोड़ा गया',
    noQrAddedDetail: 'तुलना के लिए QR का स्क्रीनशॉट जोड़ें।',
    couldNotReadQr: 'QR पढ़ा नहीं जा सका',
    couldNotReadQrDetail: 'चौकोर QR कोड की ज़्यादा साफ तस्वीर अपलोड करें।',
    qrTakesFromYou: (amount) =>
      amount ? `आपसे ${amount} काटता है` : 'आपके खाते से पैसे काटता है',
    qrAutoPayMandate: (amount) =>
      amount ? `AutoPay मैंडेट ${amount}` : 'AutoPay मैंडेट',
    qrOpensWebsite: 'वेबसाइट खोलता है',
    qrNotUpiPayment: 'UPI भुगतान QR नहीं है',
    labelName: 'नाम',
    labelPayee: 'प्राप्तकर्ता',
    labelAmount: 'राशि',
    labelNote: 'नोट',
    labelType: 'प्रकार',
    labelLink: 'लिंक',
    labelContent: 'विवरण',
    xrayHeading: 'QR एक्स-रे',
    xrayTypeLabel: 'प्रकार',
    xrayTypes: {
      upi_pay: 'इसे स्कैन करने से आपके पैसे जाते हैं',
      upi_mandate: 'इससे AutoPay चालू होता है: वे बार-बार पैसे काट सकते हैं',
      website_link: 'यह एक वेबसाइट खोलता है, भुगतान नहीं',
      other_upi: 'यह UPI भुगतान QR नहीं है',
      other: 'यह UPI भुगतान QR नहीं है',
    },
    xrayWhoGetsMoney: 'पैसे किसे मिलेंगे',
    xrayNameShown: 'दिखाया गया नाम',
    xrayAmount: 'राशि',
    xrayYouTypeAmount: 'राशि आप खुद भरेंगे',
    xrayNote: 'नोट',
    xrayMerchantCode: 'मर्चेंट कोड',
    xrayPersonNotShop: 'यह कोई व्यक्ति है, दुकान नहीं',
    xrayRegisteredShop: (mc) => `${mc} (पंजीकृत दुकान)`,
    xrayOrderRef: 'ऑर्डर संदर्भ',
    xraySignature: 'हस्ताक्षर',
    xraySignedMerchant: 'सत्यापित मर्चेंट QR',
    xrayMandateName: 'मैंडेट का नाम',
    xrayRepeats: 'दोहराव',
    xrayAmountRule: 'राशि नियम',
    xrayWebsiteAddress: 'वेबसाइट का पता',
    xrayContent: 'QR का विवरण',
    notListed: 'दर्ज नहीं',
    warningWordsHeading: 'चेतावनी के मुख्य शब्द',
    couldNotCheckHeading: 'जाँच क्यों नहीं हो सकी',
    trustReminder:
      'रुको यह गारंटी नहीं दे सकता कि अनुरोध किसने भेजा है। केवल भरोसेमंद लोगों को ही पैसे दें।',
    checkAnother: 'दूसरा जाँचें',
    footerPinTip: 'पैसे पाने के लिए कभी भी अपना UPI PIN न डालें।',
  },
  mr: {
    brandName: 'रुको',
    helplineCta: 'पैसे गेले? आत्ता 1930 वर कॉल करा',
    languageNavLabel: 'भाषा निवडा',
    pageTitle: 'पेमेंट करण्यापूर्वी तपासा',
    pageSubtitle: 'QR कोडचा फोटो, चॅट किंवा SMS चा स्क्रीनशॉट जोडा, किंवा संदेश पेस्ट करा.',
    optional: 'पर्यायी',
    qrSectionLabel: 'QR कोडचा फोटो',
    qrUploadTitle: 'QR स्क्रीनशॉट अपलोड करा',
    qrUploadSubtitle: 'हा थेट तुमच्या फोनवर वाचला जातो.',
    qrReading: 'QR कोड वाचत आहे...',
    qrTypePayRead: 'UPI पेमेंट QR वाचला गेला',
    qrTypeMandateRead: 'UPI AutoPay QR वाचला गेला',
    qrTypeWebsiteRead: 'वेबसाइट लिंक QR वाचला गेला',
    qrTypeOtherRead: 'QR कोड वाचला गेला',
    qrUnreadableTitle: 'QR कोड वाचता आला नाही',
    qrUnreadableSubtitle: 'संपूर्ण चौकोनी QR स्पष्ट दिसणारा स्क्रीनशॉट अपलोड करा.',
    qrChangeImage: 'फोटो बदला',
    remove: 'काढा',
    removeQrAria: 'QR फोटो काढा',
    chatSectionLabel: 'चॅट किंवा SMS स्क्रीनशॉट',
    chatUploadTitle: 'चॅट किंवा SMS स्क्रीनशॉट अपलोड करा',
    chatUploadSubtitle: 'आतील कोणताही QR कोडही वाचला जाईल.',
    chatScanning: 'स्क्रीनशॉट तपासत आहे...',
    chatReadyWithQr: 'स्क्रीनशॉट तयार · QR कोड सापडला',
    chatReady: 'स्क्रीनशॉट तयार आहे',
    chatReadyHint: 'संदेश वाचण्यासाठी "ही विनंती तपासा" दाबा.',
    chatChangeScreenshot: 'स्क्रीनशॉट बदला',
    removeChatAria: 'चॅट स्क्रीनशॉट काढा',
    messageSectionLabel: 'पेस्ट केलेला संदेश',
    clearText: 'मजकूर काढा',
    messagePlaceholder: 'SMS, WhatsApp किंवा चॅटचा संदेश येथे पेस्ट करा...',
    errorEmptyInput: 'कृपया QR फोटो, चॅट/SMS स्क्रीनशॉट किंवा संदेश जोडा.',
    errorStillReading: 'फोटो वाचत आहे. कृपया एक क्षण थांबा.',
    checkButton: 'ही विनंती तपासा',
    checkingButton: 'तपासत आहे...',
    privacyNote: 'तुम्ही जोडलेली कोणतीही माहिती सेव्ह केली जात नाही.',
    examplesHeading: 'किंवा एक उदाहरण पहा',
    examples: {
      'sofa-buyer-qr': 'सोफा खरेदीदाराचा QR',
      'buyer-payment-done': 'खरेदीदार म्हणतो पैसे पाठवले',
      'fake-kyc-message': 'बनावट KYC संदेश',
      'shop-bill': 'दुकानाचे बिल',
    },
    checkingTitle: 'तुमची विनंती तपासत आहे...',
    checkingSubtitle: 'संदेश वाचला जात आहे आणि QR कोडशी तुलना केली जात आहे.',
    idleTitle: 'रुको काय तपासतो',
    idleBody:
      'कोणी पैसे मिळवण्यासाठी QR स्कॅन करायला, UPI PIN टाकायला, OTP सांगायला, स्क्रीन-शेअरिंग अ‍ॅप इन्स्टॉल करायला किंवा AutoPay मंजूर करायला सांगितले तर रुको तुम्हाला आधीच सावध करतो.',
    neverGiveMoneyWarning:
      'कोणताही UPI QR तुम्हाला पैसे देऊ शकत नाही. यावर पेमेंट (स्कॅन + UPI PIN) केल्यास फक्त पैसे जातात.',
    verdicts: {
      STOP: 'थांबा',
      'BE CAREFUL': 'सावध रहा',
      'COULD NOT CHECK THIS': 'याची तपासणी होऊ शकली नाही',
      'NO WARNING SIGNS FOUND': 'कोणतेही धोक्याचे संकेत आढळले नाहीत',
    },
    explainingText: 'सोप्या शब्दांत स्पष्टीकरण लिहित आहे...',
    messageSaysHeading: 'संदेश म्हणतो',
    qrSaysHeading: 'QR म्हणतो',
    noMessageAdded: 'संदेश जोडलेला नाही',
    noMessageAddedDetail: 'पूर्ण तपासणीसाठी चॅट किंवा SMS जोडा.',
    couldNotReadMessage: 'वाचता आले नाही',
    couldNotReadMessageDetail: 'आत्ता हा संदेश तपासता आला नाही.',
    unclearText: 'अस्पष्ट मजकूर',
    unclearTextDetail: 'संदेश स्पष्ट समजला नाही.',
    msgReceive: (amount) => (amount ? `${amount} मिळतील` : 'पैसे मिळतील'),
    msgReceiveDetail: 'संदेश म्हणतो की तुमच्या खात्यात पैसे येतील.',
    msgPay: (amount) => (amount ? `${amount} पाठवायला सांगितले` : 'पैसे पाठवायला सांगितले'),
    msgPayDetail: 'संदेश तुम्हाला पैसे पाठवायला सांगतो.',
    msgAutoPay: (amount) => (amount ? `AutoPay ${amount}` : 'AutoPay'),
    msgAutoPayDetail: 'वारंवार पैसे कापण्याची परवानगी मागत आहे.',
    msgAlreadyPaid: (amount) => (amount ? `${amount} पाठवल्याचा दावा` : 'पैसे पाठवल्याचा दावा'),
    msgAlreadyPaidDetail: 'पेमेंट आधीच झाल्याचा दावा करतो.',
    msgSentByMistake: (amount) => (amount ? `चुकून ${amount} पाठवले` : 'चुकून पैसे पाठवले'),
    msgSentByMistakeDetail: 'पैसे परत पाठवायला सांगत आहे.',
    msgMentionsAmount: (amount) => `${amount} चा उल्लेख`,
    msgMentionsAmountDetail: 'पैसे घेणे की देणे हे स्पष्ट नाही.',
    msgNoPaymentClaim: 'पेमेंटचा स्पष्ट दावा नाही',
    msgNoPaymentClaimDetail: 'पैसे घेणे किंवा देणे स्पष्ट लिहिलेले नाही.',
    noQrAdded: 'QR जोडलेला नाही',
    noQrAddedDetail: 'तुलनेसाठी QR स्क्रीनशॉट जोडा.',
    couldNotReadQr: 'QR वाचता आला नाही',
    couldNotReadQrDetail: 'चौकोनी QR कोडचा अधिक स्पष्ट फोटो अपलोड करा.',
    qrTakesFromYou: (amount) =>
      amount ? `तुमच्याकडून ${amount} कापतो` : 'तुमच्या खात्यातून पैसे कापतो',
    qrAutoPayMandate: (amount) =>
      amount ? `AutoPay मँडेट ${amount}` : 'AutoPay मँडेट',
    qrOpensWebsite: 'वेबसाइट उघडतो',
    qrNotUpiPayment: 'UPI पेमेंट QR नाही',
    labelName: 'नाव',
    labelPayee: 'प्राप्तकर्ता',
    labelAmount: 'रक्कम',
    labelNote: 'नोंद',
    labelType: 'प्रकार',
    labelLink: 'लिंक',
    labelContent: 'मजकूर',
    xrayHeading: 'QR एक्स-रे',
    xrayTypeLabel: 'प्रकार',
    xrayTypes: {
      upi_pay: 'हे स्कॅन केल्यास तुमचे पैसे जातात',
      upi_mandate: 'यामुळे AutoPay सुरू होते: ते वारंवार पैसे कापू शकतात',
      website_link: 'हे एक वेबसाइट उघडते, पेमेंट नाही',
      other_upi: 'हा UPI पेमेंट QR नाही',
      other: 'हा UPI पेमेंट QR नाही',
    },
    xrayWhoGetsMoney: 'पैसे कोणाला मिळतील',
    xrayNameShown: 'दिसणारे नाव',
    xrayAmount: 'रक्कम',
    xrayYouTypeAmount: 'रक्कम तुम्ही स्वतः टाकाल',
    xrayNote: 'नोंद',
    xrayMerchantCode: 'व्यापारी कोड',
    xrayPersonNotShop: 'ही एक व्यक्ती आहे, दुकान नाही',
    xrayRegisteredShop: (mc) => `${mc} (नोंदणीकृत दुकान)`,
    xrayOrderRef: 'ऑर्डर संदर्भ',
    xraySignature: 'स्वाक्षरी',
    xraySignedMerchant: 'प्रमाणित व्यापारी QR',
    xrayMandateName: 'मँडेटचे नाव',
    xrayRepeats: 'पुनरावृत्ती',
    xrayAmountRule: 'रक्कम नियम',
    xrayWebsiteAddress: 'वेबसाइट पत्ता',
    xrayContent: 'QR मजकूर',
    notListed: 'नमूद नाही',
    warningWordsHeading: 'धोक्याचे मुख्य शब्द',
    couldNotCheckHeading: 'तपासणी का होऊ शकली नाही',
    trustReminder:
      'रुको ही विनंती कोणी पाठवली याची हमी देऊ शकत नाही. फक्त विश्वासू लोकांनाच पैसे द्या.',
    checkAnother: 'दुसरे तपासा',
    footerPinTip: 'पैसे मिळवण्यासाठी कधीही तुमचा UPI PIN टाकू नका.',
  },
};

export interface LocalizedRuleCopy {
  headline: string;
  fallbackExplanation: string;
}

const RULE_COPY: Record<string, Record<Language, LocalizedRuleCopy>> = {
  Q1: {
    en: {
      headline: 'This QR sets up AutoPay.',
      fallbackExplanation:
        'Approving this QR sets up AutoPay so they can take money again and again. Open AutoPay settings in your UPI app and delete any you do not know.',
    },
    hi: {
      headline: 'यह QR AutoPay चालू करता है।',
      fallbackExplanation:
        'इसे मंज़ूर करने पर आपके खाते से बार-बार पैसे कट सकते हैं। अपने UPI ऐप की AutoPay सेटिंग में जाकर अनजान मैंडेट हटा दें।',
    },
    mr: {
      headline: 'हा QR AutoPay सुरू करतो.',
      fallbackExplanation:
        'हे मंजूर केल्यास तुमच्या खात्यातून वारंवार पैसे कापले जाऊ शकतात. तुमच्या UPI अ‍ॅपमधील AutoPay सेटिंगमध्ये जाऊन अनोळखी मँडेट हटवा.',
    },
  },
  Q2: {
    en: {
      headline: 'The note says you get money, but this QR takes money from you.',
      fallbackExplanation:
        'No UPI QR can give you money. If you scan this QR and enter your UPI PIN, money goes out of your account instead.',
    },
    hi: {
      headline: 'नोट में पैसे मिलने की बात है, लेकिन यह QR आपसे पैसे काटता है।',
      fallbackExplanation:
        'कोई भी UPI QR आपको पैसे नहीं दे सकता। इसे स्कैन करके UPI PIN डालने पर आपके खाते से पैसे चले जाएंगे।',
    },
    mr: {
      headline: 'नोंदीत पैसे मिळतील असे म्हटले आहे, पण हा QR तुमच्याकडून पैसे कापतो.',
      fallbackExplanation:
        'कोणताही UPI QR तुम्हाला पैसे देऊ शकत नाही. हा QR स्कॅन करून UPI PIN टाकल्यास तुमच्या खात्यातून पैसे जातील.',
    },
  },
  Q3: {
    en: {
      headline: 'This looks like a personal UPI ID, not an official merchant.',
      fallbackExplanation:
        'The name looks official, but this QR has no merchant code. Anyone can type any name on a personal UPI QR.',
    },
    hi: {
      headline: 'यह किसी व्यक्ति की UPI ID लगती है, आधिकारिक दुकान नहीं।',
      fallbackExplanation:
        'नाम किसी बैंक या कंपनी जैसा दिखता है, लेकिन इसमें मर्चेंट कोड नहीं है। कोई भी व्यक्ति अपने QR में ऐसा नाम लिख सकता है।',
    },
    mr: {
      headline: 'हा अधिकृत व्यापारी नाही, तर वैयक्तिक UPI ID वाटतो.',
      fallbackExplanation:
        'नाव बँक किंवा कंपनीसारखे दिसते, पण यात व्यापारी कोड नाही. कोणीही वैयक्तिक UPI QR वर असे नाव टाकू शकते.',
    },
  },
  Q4: {
    en: {
      headline: 'Never enter a PIN or OTP on a website opened from a QR.',
      fallbackExplanation:
        'This QR opens a website instead of a UPI payment. Scammers use QR links to open fake bank or KYC pages.',
    },
    hi: {
      headline: 'QR से खुली किसी भी वेबसाइट पर PIN या OTP न डालें।',
      fallbackExplanation:
        'यह QR भुगतान के बजाय एक वेबसाइट खोलता है। ठग ऐसे लिंक से नकली बैंक या KYC पेज खोलते हैं।',
    },
    mr: {
      headline: 'QR मधून उघडलेल्या कोणत्याही वेबसाइटवर PIN किंवा OTP टाकू नका.',
      fallbackExplanation:
        'हा QR पेमेंटऐवजी एक वेबसाइट उघडतो. फसवणूक करणारे अशा लिंकद्वारे बनावट बँक किंवा KYC पाने उघडतात.',
    },
  },
  Q5: {
    en: {
      headline: 'The screen text does not match the QR code.',
      fallbackExplanation:
        'The name or amount shown on screen differs from what is inside the QR code. Check carefully in your own UPI app before paying.',
    },
    hi: {
      headline: 'स्क्रीन पर लिखा नाम या राशि QR कोड से मेल नहीं खाती।',
      fallbackExplanation:
        'स्क्रीन पर जो दिख रहा है और QR कोड के अंदर जो है, उसमें फ़र्क है। भुगतान से पहले अपने UPI ऐप में नाम और राशि ध्यान से जाँचें।',
    },
    mr: {
      headline: 'स्क्रीनवरील नाव किंवा रक्कम QR कोडशी जुळत नाही.',
      fallbackExplanation:
        'स्क्रीनवर दिसणारी माहिती आणि QR कोडमधील माहिती वेगळी आहे. पेमेंट करण्यापूर्वी तुमच्या UPI अ‍ॅपमध्ये नाव आणि रक्कम नीट तपासा.',
    },
  },
  '1': {
    en: {
      headline: 'Do not scan or pay.',
      fallbackExplanation:
        'The message claims you will receive money, but if you scan this and enter your UPI PIN, money will go out of your account. You never need to scan a QR code or enter your UPI PIN to receive money.',
    },
    hi: {
      headline: 'स्कैन न करें और पैसे न भेजें।',
      fallbackExplanation:
        'संदेश कहता है कि आपको पैसे मिलेंगे, लेकिन इसे स्कैन करके UPI PIN डालने पर पैसे आपके खाते से चले जाएंगे। पैसे पाने के लिए कभी भी QR स्कैन या UPI PIN नहीं डालना पड़ता।',
    },
    mr: {
      headline: 'स्कॅन करू नका आणि पैसे पाठवू नका.',
      fallbackExplanation:
        'संदेशात तुम्हाला पैसे मिळतील असे म्हटले आहे, पण हा QR स्कॅन करून UPI PIN टाकल्यास तुमच्या खात्यातून पैसे जातील. पैसे मिळवण्यासाठी कधीही QR स्कॅन किंवा UPI PIN टाकावा लागत नाही.',
    },
  },
  '2': {
    en: {
      headline: 'Do not enter your UPI PIN.',
      fallbackExplanation:
        'You never need to enter a UPI PIN to receive money. Entering your PIN only sends money out of your account.',
    },
    hi: {
      headline: 'अपना UPI PIN न डालें।',
      fallbackExplanation:
        'पैसे पाने के लिए कभी भी UPI PIN नहीं डालना होता। PIN डालने से पैसे आपके खाते से कटते हैं।',
    },
    mr: {
      headline: 'तुमचा UPI PIN टाकू नका.',
      fallbackExplanation:
        'पैसे मिळवण्यासाठी कधीही UPI PIN टाकावा लागत नाही. PIN टाकल्यास पैसे तुमच्या खात्यातून जातात.',
    },
  },
  '3': {
    en: {
      headline: 'Do not share OTP, PIN, CVV or password.',
      fallbackExplanation:
        'No bank, UPI app, or buyer ever needs your OTP, PIN, CVV, or password. Keep it private and stop talking to this sender.',
    },
    hi: {
      headline: 'OTP, PIN, CVV या पासवर्ड किसी को न बताएँ।',
      fallbackExplanation:
        'कोई भी बैंक, UPI ऐप या खरीदार आपसे OTP, PIN, CVV या पासवर्ड नहीं माँगता। इसे गुप्त रखें और बात बंद करें।',
    },
    mr: {
      headline: 'OTP, PIN, CVV किंवा पासवर्ड कोणालाही सांगू नका.',
      fallbackExplanation:
        'कोणतीही बँक, UPI अ‍ॅप किंवा खरेदीदार तुमचा OTP, PIN, CVV किंवा पासवर्ड मागत नाही. तो गुप्त ठेवा आणि बोलणे थांबवा.',
    },
  },
  '4': {
    en: {
      headline: 'Do not install the app.',
      fallbackExplanation:
        'Screen-sharing apps let a stranger see your phone and steal OTPs or money. Do not install any app a stranger sends you.',
    },
    hi: {
      headline: 'यह ऐप इंस्टॉल न करें।',
      fallbackExplanation:
        'स्क्रीन-शेयरिंग ऐप से अनजान व्यक्ति आपका फ़ोन देखकर पैसे या OTP चुरा सकता है। किसी अनजान के कहने पर कोई ऐप न डालें।',
    },
    mr: {
      headline: 'हे अ‍ॅप इन्स्टॉल करू नका.',
      fallbackExplanation:
        'स्क्रीन-शेअरिंग अ‍ॅपमुळे अनोळखी व्यक्ती तुमचा फोन पाहून OTP किंवा पैसे चोरू शकते. अनोळखी व्यक्तीने सांगितलेले कोणतेही अ‍ॅप डाउनलोड करू नका.',
    },
  },
  '5': {
    en: {
      headline: 'Do not pay money to get money.',
      fallbackExplanation:
        'Real jobs, loans, prizes, and refunds never ask you to pay first. Stop responding to this sender.',
    },
    hi: {
      headline: 'पैसे पाने के लिए पहले पैसे न दें।',
      fallbackExplanation:
        'असली नौकरी, लोन, इनाम या रिफ़ंड के लिए पहले पैसे नहीं माँगे जाते। इस व्यक्ति से बात करना बंद करें।',
    },
    mr: {
      headline: 'पैसे मिळवण्यासाठी आधी पैसे देऊ नका.',
      fallbackExplanation:
        'खऱ्या नोकरी, कर्ज, बक्षीस किंवा रिफंडसाठी आधी पैसे मागितले जात नाहीत. या व्यक्तीला प्रतिसाद देणे थांबवा.',
    },
  },
  '6': {
    en: {
      headline: 'Verify this directly before acting.',
      fallbackExplanation:
        'Do not pay, call the number in the message, or tap its link. Check directly with your bank or the official helpline.',
    },
    hi: {
      headline: 'कुछ भी करने से पहले सीधे पुष्टि करें।',
      fallbackExplanation:
        'पैसे न दें, संदेश वाले नंबर पर कॉल न करें और लिंक न खोलें। सीधे अपने बैंक या आधिकारिक हेल्पलाइन से जाँच करें।',
    },
    mr: {
      headline: 'काहीही करण्यापूर्वी थेट खात्री करा.',
      fallbackExplanation:
        'पैसे देऊ नका, संदेशातील नंबरवर कॉल करू नका आणि लिंक उघडू नका. थेट तुमच्या बँकेशी किंवा अधिकृत हेल्पलाइनशी संपर्क साधा.',
    },
  },
  '7': {
    en: {
      headline: 'Do not open this link.',
      fallbackExplanation:
        'Scam messages often send fake links about KYC, refunds, prizes, or parcels. Open your official bank or courier app yourself instead.',
    },
    hi: {
      headline: 'यह लिंक न खोलें।',
      fallbackExplanation:
        'KYC, रिफ़ंड, इनाम या पार्सल के नाम पर अक्सर नकली लिंक भेजे जाते हैं। खुद अपना आधिकारिक बैंक या कूरियर ऐप खोलें।',
    },
    mr: {
      headline: 'ही लिंक उघडू नका.',
      fallbackExplanation:
        'KYC, रिफंड, बक्षीस किंवा पार्सलच्या नावाखाली बनावट लिंक पाठवल्या जातात. त्याऐवजी स्वतः तुमचे अधिकृत बँक किंवा कुरिअर अ‍ॅप उघडा.',
    },
  },
  '8': {
    en: {
      headline: 'Do not send money back right away.',
      fallbackExplanation:
        'Check your own UPI app or bank statement to see if real money arrived. If it did, ask your bank to reverse it instead of sending to another number.',
    },
    hi: {
      headline: 'तुरंत पैसे वापस न भेजें।',
      fallbackExplanation:
        'पहले अपने UPI ऐप या बैंक स्टेटमेंट में देखें कि सच में पैसे आए हैं या नहीं। पैसे आए हों तो दूसरे नंबर पर भेजने के बजाय बैंक से वापस करवाएँ।',
    },
    mr: {
      headline: 'लगेच पैसे परत पाठवू नका.',
      fallbackExplanation:
        'खरोखर पैसे आले आहेत का ते स्वतःच्या UPI अ‍ॅप किंवा बँक स्टेटमेंटमध्ये तपासा. पैसे आले असल्यास दुसऱ्या नंबरवर पाठवण्याऐवजी बँकेला परत करायला सांगा.',
    },
  },
  '9': {
    en: {
      headline: 'Check your own UPI app or bank, never the screenshot.',
      fallbackExplanation:
        'Payment screenshots can be faked easily. Check your own UPI app or bank account balance yourself before handing over an item or returning money.',
    },
    hi: {
      headline: 'हमेशा अपना UPI ऐप या बैंक देखें, स्क्रीनशॉट पर भरोसा न करें।',
      fallbackExplanation:
        'भुगतान का स्क्रीनशॉट आसानी से नकली बनाया जा सकता है। सामान देने या पैसे लौटाने से पहले अपने UPI ऐप या बैंक बैलेंस में खुद जाँच करें।',
    },
    mr: {
      headline: 'नेहमी स्वतःचे UPI अ‍ॅप किंवा बँक तपासा, स्क्रीनशॉटवर विश्वास ठेवू नका.',
      fallbackExplanation:
        'पेमेंटचा स्क्रीनशॉट सहज बनावट बनवता येतो. वस्तू देण्यापूर्वी किंवा पैसे परत करण्यापूर्वी तुमच्या UPI अ‍ॅप किंवा बँक खात्यात स्वतः खात्री करा.',
    },
  },
  '10': {
    en: {
      headline: 'Do not pay before you see the item.',
      fallbackExplanation:
        'Strangers often ask for a token, advance, or delivery fee and disappear. Pay only after you inspect the item yourself.',
    },
    hi: {
      headline: 'सामान देखे बिना पहले पैसे न दें।',
      fallbackExplanation:
        'अनजान लोग टोकन, एडवांस या डिलीवरी शुल्क लेकर गायब हो जाते हैं। सामान खुद देखने के बाद ही भुगतान करें।',
    },
    mr: {
      headline: 'वस्तू पाहण्यापूर्वी पैसे देऊ नका.',
      fallbackExplanation:
        'अनोळखी लोक टोकन, अ‍ॅडव्हान्स किंवा डिलिव्हरी शुल्क घेऊन गायब होतात. वस्तू स्वतः पाहिल्यानंतरच पैसे द्या.',
    },
  },
  '11': {
    en: {
      headline: 'Do not approve an unexpected AutoPay request.',
      fallbackExplanation:
        'Approving AutoPay lets them take money from your account again and again. Open AutoPay settings in your UPI app and delete any you do not know.',
    },
    hi: {
      headline: 'अनजान AutoPay अनुरोध मंज़ूर न करें।',
      fallbackExplanation:
        'इसे मंज़ूर करने पर वे आपके खाते से बार-बार पैसे काट सकते हैं। अपने UPI ऐप की AutoPay सेटिंग खोलें और जो आप नहीं जानते उन्हें हटा दें।',
    },
    mr: {
      headline: 'अनोळखी AutoPay विनंती मंजूर करू नका.',
      fallbackExplanation:
        'AutoPay मंजूर केल्यास ते तुमच्या खात्यातून वारंवार पैसे कापू शकतात. तुमच्या UPI अ‍ॅपमधील AutoPay सेटिंग उघडा आणि अनोळखी मँडेट हटवा.',
    },
  },
  '12': {
    en: {
      headline: 'Do not pay just because Ruko could not read it.',
      fallbackExplanation:
        'Try uploading a clearer image or pasting the full message text. If a stranger is rushing you, pause and do not pay.',
    },
    hi: {
      headline: 'रुको इसे पढ़ नहीं सका, इसलिए जल्दबाज़ी में पैसे न दें।',
      fallbackExplanation:
        'ज़्यादा साफ तस्वीर अपलोड करें या पूरा संदेश पेस्ट करें। अगर कोई अनजान जल्दी कर रहा है, तो रुक जाएँ और पैसे न दें।',
    },
    mr: {
      headline: 'रुको हे वाचू शकला नाही, म्हणून घाईने पैसे देऊ नका.',
      fallbackExplanation:
        'अधिक स्पष्ट फोटो अपलोड करा किंवा संपूर्ण संदेश पेस्ट करा. कोणी अनोळखी घाई करत असल्यास थांबा आणि पैसे देऊ नका.',
    },
  },
  '13': {
    en: {
      headline: 'No common warning signs matched.',
      fallbackExplanation:
        'This does not guarantee the request is trustworthy. Only pay people you know and confirm the name and amount in your UPI app.',
    },
    hi: {
      headline: 'कोई आम चेतावनी संकेत नहीं मिला।',
      fallbackExplanation:
        'इसका मतलब यह नहीं है कि अनुरोध पूरी तरह भरोसेमंद है। केवल जान-पहचान वालों को ही पैसे दें और अपने UPI ऐप में नाम व राशि जाँच लें।',
    },
    mr: {
      headline: 'कोणतेही नेहमीचे धोक्याचे संकेत आढळले नाहीत.',
      fallbackExplanation:
        'याचा अर्थ ही विनंती नक्कीच विश्वासार्ह आहे असा नाही. फक्त ओळखीच्या लोकांनाच पैसे द्या आणि तुमच्या UPI अ‍ॅपमध्ये नाव व रक्कम तपासा.',
    },
  },
};

export function getRuleCopy(ruleId: string, lang: Language): LocalizedRuleCopy {
  return RULE_COPY[ruleId]?.[lang] ?? RULE_COPY['12'][lang];
}

const RULE_WARNING_REASONS: Record<string, Record<Language, string>> = {
  Q1: {
    en: 'This QR code starts an AutoPay mandate (upi://mandate), not a one-time payment.',
    hi: 'यह QR कोड एक बार के भुगतान के बजाय AutoPay मैंडेट (upi://mandate) शुरू करता है।',
    mr: 'हा QR कोड एकदाच पेमेंट करण्याऐवजी AutoPay मँडेट (upi://mandate) सुरू करतो.',
  },
  Q2: {
    en: 'The QR code uses words about receiving money, refunds, cashback, rewards, or verification inside a payment QR.',
    hi: 'इस भुगतान QR के अंदर पैसे मिलने, रिफ़ंड, कैशबैक, इनाम या वेरिफ़िकेशन जैसे शब्द लिखे हैं।',
    mr: 'या पेमेंट QR मध्ये पैसे मिळणे, रिफंड, कॅशबॅक, बक्षीस किंवा व्हेरिफिकेशन असे शब्द वापरले आहेत.',
  },
  Q3: {
    en: 'The QR name looks official, but there is no merchant code (a person, not a shop).',
    hi: 'QR का नाम आधिकारिक लगता है, लेकिन इसमें मर्चेंट कोड नहीं है (यह किसी व्यक्ति का है, दुकान का नहीं)।',
    mr: 'QR चे नाव अधिकृत वाटते, पण त्यात व्यापारी कोड नाही (ही व्यक्ती आहे, दुकान नाही).',
  },
  Q4: {
    en: 'This QR code contains a website link instead of a UPI payment request.',
    hi: 'इस QR कोड में UPI भुगतान के बजाय एक वेबसाइट लिंक है।',
    mr: 'या QR कोडमध्ये UPI पेमेंटऐवजी एका वेबसाइटची लिंक आहे.',
  },
  Q5: {
    en: 'The name or amount shown on screen differs from what is inside the QR code.',
    hi: 'स्क्रीन पर दिखाया गया नाम या राशि QR कोड के अंदर की जानकारी से अलग है।',
    mr: 'स्क्रीनवर दाखवलेले नाव किंवा रक्कम QR कोडमधील माहितीपेक्षा वेगळी आहे.',
  },
  '1': {
    en: 'The message promises you will receive money, while the QR code starts a payment from you.',
    hi: 'संदेश पैसे मिलने का दावा करता है, जबकि QR कोड आपके खाते से भुगतान शुरू करता है।',
    mr: 'संदेश तुम्हाला पैसे मिळतील असे सांगतो, तर QR कोड तुमच्या खात्यातून पेमेंट सुरू करतो.',
  },
  '2': {
    en: 'The message tells you to enter a UPI PIN to get money.',
    hi: 'संदेश पैसे पाने के लिए UPI PIN डालने को कहता है।',
    mr: 'संदेश पैसे मिळवण्यासाठी UPI PIN टाकायला सांगतो.',
  },
  '3': {
    en: 'The message asks you to share a secret code or password.',
    hi: 'संदेश आपसे OTP, PIN, CVV या पासवर्ड बताने को कहता है।',
    mr: 'संदेश तुम्हाला OTP, PIN, CVV किंवा पासवर्ड सांगायला सांगतो.',
  },
  '4': {
    en: 'The message asks you to install a screen-sharing app.',
    hi: 'संदेश स्क्रीन-शेयरिंग ऐप इंस्टॉल करने को कहता है।',
    mr: 'संदेश स्क्रीन-शेअरिंग अ‍ॅप इन्स्टॉल करायला सांगतो.',
  },
  '5': {
    en: 'The message asks you to pay first to receive a job, loan, prize or refund.',
    hi: 'संदेश नौकरी, लोन, इनाम या रिफ़ंड पाने के लिए पहले पैसे देने को कहता है।',
    mr: 'संदेश नोकरी, कर्ज, बक्षीस किंवा रिफंड मिळवण्यासाठी आधी पैसे द्यायला सांगतो.',
  },
  '6': {
    en: 'The message threatens you and pushes you to pay, call or click urgently.',
    hi: 'संदेश आपको डराकर तुरंत पैसे देने, कॉल करने या लिंक खोलने का दबाव डालता है।',
    mr: 'संदेश तुम्हाला घाबरवून लगेच पैसे द्यायला, कॉल करायला किंवा लिंक उघडायला सांगतो.',
  },
  '7': {
    en: 'The message includes a link about KYC, a refund, a prize, or a parcel.',
    hi: 'संदेश में KYC, रिफ़ंड, इनाम या पार्सल से जुड़ा लिंक है।',
    mr: 'संदेशात KYC, रिफंड, बक्षीस किंवा पार्सलशी संबंधित लिंक आहे.',
  },
  '8': {
    en: 'The message claims money was sent by mistake and asks you to return it.',
    hi: 'संदेश दावा करता है कि पैसे गलती से भेजे गए हैं और वापस माँगता है।',
    mr: 'संदेश चुकून पैसे पाठवल्याचा दावा करतो आणि ते परत मागतो.',
  },
  '9': {
    en: 'The other person says they already paid and wants you to act now.',
    hi: 'सामने वाला कहता है कि उसने पहले ही पैसे भेज दिए हैं और तुरंत कार्रवाई करने को कह रहा है।',
    mr: 'समोरची व्यक्ती आधीच पैसे पाठवल्याचे सांगून लगेच पुढील कृती करायला सांगत आहे.',
  },
  '10': {
    en: 'The seller asks for a token, advance, delivery or courier fee before you see the item.',
    hi: 'विक्रेता सामान दिखाने से पहले टोकन, एडवांस या डिलीवरी शुल्क माँग रहा है।',
    mr: 'विक्रेता वस्तू दाखवण्यापूर्वी टोकन, अ‍ॅडव्हान्स किंवा डिलिव्हरी शुल्क मागत आहे.',
  },
  '11': {
    en: 'The message asks you to approve an AutoPay, mandate or recurring payment.',
    hi: 'संदेश AutoPay, मैंडेट या बार-बार कटने वाले भुगतान को मंज़ूर करने को कहता है।',
    mr: 'संदेश AutoPay, मँडेट किंवा वारंवार होणारे पेमेंट मंजूर करायला सांगतो.',
  },
  '12': {
    en: 'The QR code or message could not be read clearly.',
    hi: 'QR कोड या संदेश साफ पढ़ा नहीं जा सका।',
    mr: 'QR कोड किंवा संदेश स्पष्ट वाचता आला नाही.',
  },
};

export function getLocalizedWarningReasons(
  ruleId: string,
  lang: Language,
  fallbackEnglishReasons: string[]
): string[] {
  if (lang === 'en' && fallbackEnglishReasons.length > 0) {
    return fallbackEnglishReasons;
  }
  const translated = RULE_WARNING_REASONS[ruleId]?.[lang];
  return translated ? [translated] : [];
}

