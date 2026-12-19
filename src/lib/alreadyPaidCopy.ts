import type { Language } from './i18n';

export const REPORT_URLS = {
  cybercrime: 'https://cybercrime.gov.in',
  npci: 'https://npci.org.in/what-we-do/upi/dispute-redressal-mechanism',
  chakshu: 'https://sancharsaathi.gov.in',
} as const;

export interface AlreadyPaidCopy {
  entryButton: string;
  homeEntryHint: string;
  pageTitle: string;
  pageSubtitle: string;
  step1Heading: string;
  paymentUploadLabel: string;
  paymentUploadTitle: string;
  paymentUploadSubtitle: string;
  chatUploadLabel: string;
  chatUploadTitle: string;
  chatUploadSubtitle: string;
  chatTextLabel: string;
  chatTextPlaceholder: string;
  readReceiptButton: string;
  readingReceiptButton: string;
  readReceiptSuccess: string;
  readReceiptError: string;
  uploadFirstError: string;
  changeImage: string;
  remove: string;
  optional: string;
  receiptFieldsHeading: string;
  receiptFieldsNote: string;
  fieldAmount: string;
  fieldDate: string;
  fieldTime: string;
  fieldUpiRef: string;
  fieldReceiverUpi: string;
  fieldReceiverName: string;
  fieldPayerApp: string;
  fieldScammerWords: string;
  fieldScammerWordsPlaceholder: string;
  step2Heading: string;
  browserOnlyNote: string;
  fieldUserName: string;
  fieldUserMobile: string;
  fieldUserBank: string;
  step3Heading: string;
  step3Subtitle: string;
  copyComplaintButton: string;
  copiedLabel: string;
  step4Heading: string;
  step4Disclaimer: string;
  actionCall1930Title: string;
  actionCall1930Desc: string;
  actionCall1930Button: string;
  actionCybercrimeTitle: string;
  actionCybercrimeDesc: string;
  actionCybercrimeButton: string;
  actionEmailTitle: string;
  actionEmailDesc: string;
  actionEmailButton: string;
  actionNpciTitle: string;
  actionNpciDesc: string;
  actionNpciButton: string;
  actionChakshuTitle: string;
  actionChakshuDesc: string;
  actionChakshuButton: string;
  copiedAndOpeningNote: string;
}

export const ALREADY_PAID_COPY: Record<Language, AlreadyPaidCopy> = {
  en: {
    entryButton: 'I already paid',
    homeEntryHint: 'Already sent money to a stranger? Build a complaint and get the exact reporting steps.',
    pageTitle: 'I already paid',
    pageSubtitle: 'Act quickly. Add your payment screenshot to prepare a complaint, then follow the steps below.',
    step1Heading: '1. Payment screenshot (and optional scam chat)',
    paymentUploadLabel: 'Payment receipt screenshot',
    paymentUploadTitle: 'Upload payment screenshot',
    paymentUploadSubtitle: 'Reads amount, date, time, 12-digit UTR, receiver UPI ID, name, and app.',
    chatUploadLabel: 'Scam chat screenshot',
    chatUploadTitle: 'Upload scam chat screenshot',
    chatUploadSubtitle: 'Optional — helps quote the scammer’s exact words.',
    chatTextLabel: 'Or paste the scam chat text',
    chatTextPlaceholder: 'Optional — paste the scammer’s message here...',
    readReceiptButton: 'Read details from screenshot',
    readingReceiptButton: 'Reading screenshot...',
    readReceiptSuccess: 'Details read. Check every box below and fix anything missing or wrong.',
    readReceiptError: 'Could not read the screenshot right now. You can type the details directly below.',
    uploadFirstError: 'Add a payment screenshot or scam chat first, or type the details in the boxes below.',
    changeImage: 'Change image',
    remove: 'Remove',
    optional: 'Optional',
    receiptFieldsHeading: 'Check and edit transaction details',
    receiptFieldsNote: 'Any field that could not be read is left empty. Please check all 12 digits of the UPI reference number.',
    fieldAmount: 'Amount (Rs)',
    fieldDate: 'Date',
    fieldTime: 'Time',
    fieldUpiRef: 'UPI reference number (12 digits)',
    fieldReceiverUpi: 'Receiver UPI ID',
    fieldReceiverName: 'Receiver name',
    fieldPayerApp: 'Payer app (GPay, PhonePe, Paytm...)',
    fieldScammerWords: 'Scammer’s exact words (evidence)',
    fieldScammerWordsPlaceholder: 'e.g. Scan this QR code to receive Rs 8,000',
    step2Heading: '2. Your details (stays only in this browser)',
    browserOnlyNote: 'Your name, mobile number, and bank name never leave this browser tab and are never sent to our server or saved anywhere.',
    fieldUserName: 'Your full name',
    fieldUserMobile: 'Your mobile number',
    fieldUserBank: 'Your bank name',
    step3Heading: '3. Your complaint (ready to copy or email)',
    step3Subtitle: 'Review the text below before using it.',
    copyComplaintButton: 'Copy complaint text',
    copiedLabel: 'Copied',
    step4Heading: '4. Report now, in this order',
    step4Disclaimer: 'Ruko cannot promise that the money will come back, and Ruko never submits any form or sends any email for you. Nothing you add is stored.',
    actionCall1930Title: 'Step a — Call the cybercrime helpline right away',
    actionCall1930Desc: 'Keep your 12-digit UPI reference number (UTR) ready while calling.',
    actionCall1930Button: 'Call 1930 now',
    actionCybercrimeTitle: 'Step b — File the official online complaint',
    actionCybercrimeDesc: 'Copies your complaint text, then opens the National Cyber Crime Portal.',
    actionCybercrimeButton: 'Report on cybercrime.gov.in',
    actionEmailTitle: 'Step c — Notify your bank or UPI app in writing',
    actionEmailDesc: 'Opens your own email app with the subject and complaint filled in. You choose the recipient email and press send yourself. Ruko never sends email.',
    actionEmailButton: 'Email my bank or UPI app',
    actionNpciTitle: 'Step d — Escalate if your bank or app does not resolve it',
    actionNpciDesc: 'Copies your complaint text and opens the NPCI UPI Dispute Redressal page.',
    actionNpciButton: 'If not solved: NPCI',
    actionChakshuTitle: 'Step e — If no money was lost',
    actionChakshuDesc: 'Report the scam message, call, or WhatsApp number on Chakshu (Sanchar Saathi).',
    actionChakshuButton: 'Report the message on Chakshu',
    copiedAndOpeningNote: 'Complaint copied to clipboard.',
  },
  hi: {
    entryButton: 'मैं पैसे भेज चुका हूँ',
    homeEntryHint: 'क्या आपने पहले ही किसी अनजान को पैसे भेज दिए? शिकायत तैयार करें और सही कदम देखें।',
    pageTitle: 'मैं पैसे भेज चुका हूँ',
    pageSubtitle: 'जल्दी कार्रवाई करें। शिकायत तैयार करने के लिए भुगतान का स्क्रीनशॉट जोड़ें, फिर नीचे दिए कदम अपनाएँ।',
    step1Heading: '1. भुगतान का स्क्रीनशॉट (और वैकल्पिक ठगी की चैट)',
    paymentUploadLabel: 'भुगतान रसीद का स्क्रीनशॉट',
    paymentUploadTitle: 'भुगतान स्क्रीनशॉट अपलोड करें',
    paymentUploadSubtitle: 'राशि, तारीख, समय, 12 अंकों का UTR, प्राप्तकर्ता की UPI ID, नाम और ऐप पढ़ता है।',
    chatUploadLabel: 'ठगी की चैट का स्क्रीनशॉट',
    chatUploadTitle: 'ठगी की चैट का स्क्रीनशॉट अपलोड करें',
    chatUploadSubtitle: 'वैकल्पिक — ठग के सटीक शब्द जोड़ने में मदद करता है।',
    chatTextLabel: 'या ठगी का संदेश पेस्ट करें',
    chatTextPlaceholder: 'वैकल्पिक — ठग का संदेश यहाँ पेस्ट करें...',
    readReceiptButton: 'स्क्रीनशॉट से विवरण पढ़ें',
    readingReceiptButton: 'स्क्रीनशॉट पढ़ा जा रहा है...',
    readReceiptSuccess: 'विवरण पढ़ लिया गया है। नीचे हर बॉक्स जाँच लें और जो छूट गया हो या गलत हो उसे सुधारें।',
    readReceiptError: 'अभी स्क्रीनशॉट पढ़ा नहीं जा सका। आप नीचे सीधे विवरण लिख सकते हैं।',
    uploadFirstError: 'पहले भुगतान का स्क्रीनशॉट या चैट जोड़ें, या नीचे बॉक्स में खुद विवरण लिखें।',
    changeImage: 'तस्वीर बदलें',
    remove: 'हटाएँ',
    optional: 'वैकल्पिक',
    receiptFieldsHeading: 'लेन-देन का विवरण जाँचें और सुधारें',
    receiptFieldsNote: 'जो जानकारी पढ़ी नहीं जा सकी, वह खाली छोड़ी गई है। कृपया 12 अंकों की UPI संदर्भ संख्या ध्यान से जाँच लें।',
    fieldAmount: 'राशि (₹)',
    fieldDate: 'तारीख',
    fieldTime: 'समय',
    fieldUpiRef: 'UPI संदर्भ संख्या (12 अंक)',
    fieldReceiverUpi: 'प्राप्तकर्ता की UPI ID',
    fieldReceiverName: 'प्राप्तकर्ता का नाम',
    fieldPayerApp: 'भुगतान ऐप (GPay, PhonePe, Paytm...)',
    fieldScammerWords: 'ठग के सटीक शब्द (सबूत)',
    fieldScammerWordsPlaceholder: 'जैसे: Scan this QR code to receive Rs 8,000',
    step2Heading: '2. आपका विवरण (सिर्फ़ इसी ब्राउज़र में रहेगा)',
    browserOnlyNote: 'आपका नाम, मोबाइल नंबर और बैंक का नाम कभी हमारे सर्वर पर नहीं भेजा जाता और न ही कहीं सेव किया जाता है।',
    fieldUserName: 'आपका पूरा नाम',
    fieldUserMobile: 'आपका मोबाइल नंबर',
    fieldUserBank: 'आपके बैंक का नाम',
    step3Heading: '3. आपकी शिकायत (हिंदी + English)',
    step3Subtitle: 'उपयोग करने से पहले नीचे लिखी शिकायत पढ़ लें।',
    copyComplaintButton: 'शिकायत कॉपी करें',
    copiedLabel: 'कॉपी हो गई',
    step4Heading: '4. अब इसी क्रम में रिपोर्ट करें',
    step4Disclaimer: 'रुको पैसे वापस आने का वादा नहीं कर सकता और आपकी ओर से कोई फ़ॉर्म या ईमेल नहीं भेजता। आपकी कोई भी तस्वीर या जानकारी सेव नहीं होती।',
    actionCall1930Title: 'कदम a — तुरंत साइबर क्राइम हेल्पलाइन पर कॉल करें',
    actionCall1930Desc: 'कॉल करते समय अपनी 12 अंकों की UPI संदर्भ संख्या (UTR) तैयार रखें।',
    actionCall1930Button: 'अभी 1930 पर कॉल करें',
    actionCybercrimeTitle: 'कदम b — आधिकारिक ऑनलाइन शिकायत दर्ज करें',
    actionCybercrimeDesc: 'आपकी शिकायत कॉपी करता है और फिर cybercrime.gov.in खोलता है।',
    actionCybercrimeButton: 'cybercrime.gov.in पर रिपोर्ट करें',
    actionEmailTitle: 'कदम c — अपने बैंक या UPI ऐप को ईमेल भेजें',
    actionEmailDesc: 'विषय और शिकायत के साथ आपका खुद का ईमेल ऐप खोलता है। ईमेल पता आप चुनेंगे और खुद भेजेंगे। रुको कभी ईमेल नहीं भेजता।',
    actionEmailButton: 'अपने बैंक या UPI ऐप को ईमेल करें',
    actionNpciTitle: 'कदम d — हल न हो तो NPCI में शिकायत करें',
    actionNpciDesc: 'आपकी शिकायत कॉपी करता है और NPCI UPI विवाद निवारण पेज खोलता है।',
    actionNpciButton: 'हल न हो तो: NPCI',
    actionChakshuTitle: 'कदम e — अगर पैसे नहीं कटे हैं',
    actionChakshuDesc: 'ठगी के संदेश, कॉल या नंबर की रिपोर्ट Chakshu (Sanchar Saathi) पर करें।',
    actionChakshuButton: 'Chakshu पर संदेश रिपोर्ट करें',
    copiedAndOpeningNote: 'शिकायत क्लिपबोर्ड पर कॉपी हो गई है।',
  },
  mr: {
    entryButton: 'मी आधीच पैसे पाठवले आहेत',
    homeEntryHint: 'अनोळखी व्यक्तीला पैसे पाठवले आहेत का? तक्रार तयार करा आणि तक्रारीचे नेमके टप्पे पहा.',
    pageTitle: 'मी आधीच पैसे पाठवले आहेत',
    pageSubtitle: 'त्वरित कारवाई करा. तक्रार तयार करण्यासाठी पेमेंटचा स्क्रीनशॉट जोडा आणि खालील टप्पे पाळा.',
    step1Heading: '1. पेमेंटचा स्क्रीनशॉट (आणि पर्यायी फसवणुकीचे चॅट)',
    paymentUploadLabel: 'पेमेंट पावतीचा स्क्रीनशॉट',
    paymentUploadTitle: 'पेमेंट स्क्रीनशॉट अपलोड करा',
    paymentUploadSubtitle: 'रक्कम, तारीख, वेळ, 12 अंकी UTR, प्राप्तकर्त्याचा UPI ID, नाव आणि अ‍ॅप वाचतो.',
    chatUploadLabel: 'फसवणुकीच्या चॅटचा स्क्रीनशॉट',
    chatUploadTitle: 'चॅट स्क्रीनशॉट अपलोड करा',
    chatUploadSubtitle: 'पर्यायी — फसवणूक करणाऱ्याचे नेमके शब्द जोडायला मदत होते.',
    chatTextLabel: 'किंवा फसवणुकीचा संदेश पेस्ट करा',
    chatTextPlaceholder: 'पर्यायी — फसवणूक करणाऱ्याचा संदेश येथे पेस्ट करा...',
    readReceiptButton: 'स्क्रीनशॉटवरून तपशील वाचा',
    readingReceiptButton: 'स्क्रीनशॉट वाचत आहे...',
    readReceiptSuccess: 'तपशील वाचला आहे. खालील प्रत्येक रकाना तपासा आणि काही चुकले असल्यास सुधारा.',
    readReceiptError: 'आत्ता स्क्रीनशॉट वाचता आला नाही. तुम्ही खाली स्वतः तपशील लिहू शकता.',
    uploadFirstError: 'आधी पेमेंट स्क्रीनशॉट किंवा चॅट जोडा, किंवा खाली स्वतः तपशील लिहा.',
    changeImage: 'फोटो बदला',
    remove: 'काढा',
    optional: 'पर्यायी',
    receiptFieldsHeading: 'व्यवहाराचा तपशील तपासा आणि सुधारा',
    receiptFieldsNote: 'जी माहिती वाचता आली नाही ती रिकामी ठेवली आहे. कृपया 12 अंकी UPI संदर्भ क्रमांक नीट तपासा.',
    fieldAmount: 'रक्कम (₹)',
    fieldDate: 'तारीख',
    fieldTime: 'वेळ',
    fieldUpiRef: 'UPI संदर्भ क्रमांक (12 अंक)',
    fieldReceiverUpi: 'प्राप्तकर्त्याचा UPI ID',
    fieldReceiverName: 'प्राप्तकर्त्याचे नाव',
    fieldPayerApp: 'पेमेंट अ‍ॅप (GPay, PhonePe, Paytm...)',
    fieldScammerWords: 'फसवणूक करणाऱ्याचे नेमके शब्द (पुरावा)',
    fieldScammerWordsPlaceholder: 'उदा. Scan this QR code to receive Rs 8,000',
    step2Heading: '2. तुमचा तपशील (फक्त याच ब्राउझरमध्ये राहील)',
    browserOnlyNote: 'तुमचे नाव, मोबाइल नंबर आणि बँकेचे नाव कधीही सर्व्हरवर पाठवले जात नाही किंवा कुठेही सेव्ह केले जात नाही.',
    fieldUserName: 'तुमचे पूर्ण नाव',
    fieldUserMobile: 'तुमचा मोबाइल नंबर',
    fieldUserBank: 'तुमच्या बँकेचे नाव',
    step3Heading: '3. तुमची तक्रार (मराठी + English)',
    step3Subtitle: 'वापरण्यापूर्वी खालील तक्रार नीट वाचून घ्या.',
    copyComplaintButton: 'तक्रार कॉपी करा',
    copiedLabel: 'कॉपी झाली',
    step4Heading: '4. आता याच क्रमाने तक्रार नोंदवा',
    step4Disclaimer: 'पैसे परत येतील असे आश्वासन रुको देऊ शकत नाही आणि रुको तुमच्या वतीने कोणताही फॉर्म किंवा ईमेल पाठवत नाही. कोणताही फोटो किंवा मजकूर सेव्ह केला जात नाही.',
    actionCall1930Title: 'टप्पा a — तात्काळ सायबर क्राइम हेल्पलाइनवर कॉल करा',
    actionCall1930Desc: 'कॉल करताना तुमचा 12 अंकी UPI संदर्भ क्रमांक (UTR) तयार ठेवा.',
    actionCall1930Button: 'आत्ता 1930 वर कॉल करा',
    actionCybercrimeTitle: 'टप्पा b — अधिकृत ऑनलाइन तक्रार नोंदवा',
    actionCybercrimeDesc: 'तुमची तक्रार कॉपी करते आणि नंतर cybercrime.gov.in उघडते.',
    actionCybercrimeButton: 'cybercrime.gov.in वर तक्रार करा',
    actionEmailTitle: 'टप्पा c — तुमच्या बँकेला किंवा UPI अ‍ॅपला ईमेल पाठवा',
    actionEmailDesc: 'विषय आणि तक्रारीसह तुमचे स्वतःचे ईमेल अ‍ॅप उघडते. ईमेल पत्ता तुम्ही निवडाल आणि स्वतः पाठवाल. रुको कधीही ईमेल पाठवत नाही.',
    actionEmailButton: 'माझ्या बँकेला किंवा UPI अ‍ॅपला ईमेल करा',
    actionNpciTitle: 'टप्पा d — प्रश्न सुटला नाही तर NPCI कडे तक्रार करा',
    actionNpciDesc: 'तुमची तक्रार कॉपी करते आणि NPCI UPI तक्रार निवारण पान उघडते.',
    actionNpciButton: 'सुटले नाही तर: NPCI',
    actionChakshuTitle: 'टप्पा e — जर पैसे गेले नसतील तर',
    actionChakshuDesc: 'फसवा संदेश, कॉल किंवा नंबर Chakshu (Sanchar Saathi) वर रिपोर्ट करा.',
    actionChakshuButton: 'Chakshu वर संदेश रिपोर्ट करा',
    copiedAndOpeningNote: 'तक्रार क्लिपबोर्डवर कॉपी झाली आहे.',
  },
};
