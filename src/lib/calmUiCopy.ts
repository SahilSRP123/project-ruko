import type { Language } from './i18n';
import type { VerdictCode } from './types';

export interface CalmUiCopy {
  menuOpenLabel: string;
  menuCloseLabel: string;
  offlineBanner: string;
  homeQuestion: string;
  homeSubtext: string;
  cameraButton: string;
  cameraAria: string;
  uploadButton: string;
  uploadAria: string;
  pasteButton: string;
  pasteAria: string;
  dropHint: string;
  noStoreNoLogin: string;
  tryExampleLink: string;
  hideExamplesLink: string;
  imageReadyQr: string;
  imageReadyChat: string;
  imageReadyBoth: string;
  imageUnreadableError: string;
  checkPrimaryButton: string;
  stepReadingQr: string;
  stepCheckingRules: string;
  stepExplaining: string;
  stillCheckingNote: string;
  stopTakeABreath: string;
  evidenceHeading: string;
  whatToDoHeading: string;
  sendToFamilyButton: string;
  sendToFamilyAria: string;
  seeDetailsButton: string;
  hideDetailsButton: string;
  checkSomethingElseButton: string;
  detailsRuleLabel: string;
  detailsVersionLabel: string;
  detailsModelLabel: string;
  detailsTimeLabel: string;
  verdictAriaLabel: (verdict: VerdictCode) => string;
  familyShareText: (verdictLabel: string, reason: string) => string;
}

export const CALM_UI_COPY: Record<Language, CalmUiCopy> = {
  en: {
    menuOpenLabel: 'Open menu',
    menuCloseLabel: 'Close menu',
    offlineBanner:
      'You are offline. Connect to the internet to check messages. You can still call 1930.',
    homeQuestion: 'Got a QR, chat or message? Check it before you pay.',
    homeSubtext: 'Add one or more below.',
    cameraButton: 'Camera',
    cameraAria: 'Take a photo of a QR code or chat with your camera',
    uploadButton: 'Upload',
    uploadAria: 'Upload a QR code or chat screenshot from your phone',
    pasteButton: 'Paste',
    pasteAria: 'Paste an SMS, WhatsApp, or chat message',
    dropHint: 'Or drop a screenshot here',
    noStoreNoLogin: "We don't store anything. No login.",
    tryExampleLink: 'Try an example',
    hideExamplesLink: 'Hide examples',
    imageReadyQr: 'QR code ready to check',
    imageReadyChat: 'Screenshot ready to check',
    imageReadyBoth: 'Screenshot and QR code ready to check',
    imageUnreadableError:
      "Couldn't read this image. Try a clearer screenshot or paste the text",
    checkPrimaryButton: 'Check before paying',
    stepReadingQr: 'Reading the QR...',
    stepCheckingRules: 'Checking the rules...',
    stepExplaining: 'Explaining in your language',
    stillCheckingNote: 'Still checking, almost done',
    stopTakeABreath: 'Take a breath. A real buyer can wait two minutes.',
    evidenceHeading: 'Exact words from the message',
    whatToDoHeading: 'What to do now',
    sendToFamilyButton: 'Send this warning to family',
    sendToFamilyAria: 'Share this warning on WhatsApp with family',
    seeDetailsButton: 'See details',
    hideDetailsButton: 'Hide details',
    checkSomethingElseButton: 'Check something else',
    detailsRuleLabel: 'Rule',
    detailsVersionLabel: 'Rules version',
    detailsModelLabel: 'Model',
    detailsTimeLabel: 'Time',
    verdictAriaLabel: (verdict) => {
      switch (verdict) {
        case 'STOP':
          return 'Result: STOP. Do not pay.';
        case 'BE CAREFUL':
          return 'Result: BE CAREFUL. Pause and verify first.';
        case 'COULD NOT CHECK THIS':
          return 'Result: COULD NOT CHECK THIS. Do not pay in a hurry.';
        case 'NO WARNING SIGNS FOUND':
          return 'Result: NO WARNING SIGNS FOUND. Still verify before paying.';
      }
    },
    familyShareText: (verdictLabel, reason) =>
      `Ruko check: ${verdictLabel}. ${reason} Never scan a QR or enter a UPI PIN to receive money. Already paid? Call 1930.`,
  },
  hi: {
    menuOpenLabel: 'मेनू खोलें',
    menuCloseLabel: 'मेनू बंद करें',
    offlineBanner:
      'आप ऑफ़लाइन हैं। संदेश जाँचने के लिए इंटरनेट चालू करें। आप अभी भी 1930 पर कॉल कर सकते हैं।',
    homeQuestion: 'कोई QR, चैट या संदेश मिला है? पैसे देने से पहले जाँच लें।',
    homeSubtext: 'नीचे से कोई एक तरीका चुनें।',
    cameraButton: 'कैमरा',
    cameraAria: 'कैमरे से QR कोड या चैट की तस्वीर लें',
    uploadButton: 'अपलोड',
    uploadAria: 'फ़ोन से QR कोड या चैट का स्क्रीनशॉट अपलोड करें',
    pasteButton: 'पेस्ट',
    pasteAria: 'SMS, WhatsApp या चैट का संदेश पेस्ट करें',
    dropHint: 'या स्क्रीनशॉट यहाँ छोड़ें',
    noStoreNoLogin: 'हम कुछ भी सेव नहीं करते। कोई लॉगिन नहीं।',
    tryExampleLink: 'एक उदाहरण आज़माएँ',
    hideExamplesLink: 'उदाहरण छिपाएँ',
    imageReadyQr: 'QR कोड जाँच के लिए तैयार है',
    imageReadyChat: 'स्क्रीनशॉट जाँच के लिए तैयार है',
    imageReadyBoth: 'स्क्रीनशॉट और QR कोड जाँच के लिए तैयार हैं',
    imageUnreadableError:
      'यह तस्वीर पढ़ी नहीं जा सकी। ज़्यादा साफ स्क्रीनशॉट डालें या टेक्स्ट पेस्ट करें।',
    checkPrimaryButton: 'भुगतान से पहले जाँचें',
    stepReadingQr: 'QR पढ़ा जा रहा है...',
    stepCheckingRules: 'नियम जाँचे जा रहे हैं...',
    stepExplaining: 'आपकी भाषा में समझाया जा रहा है',
    stillCheckingNote: 'अभी जाँच जारी है, बस होने वाला है',
    stopTakeABreath: 'एक गहरी साँस लें। असली खरीदार दो मिनट इंतज़ार कर सकता है।',
    evidenceHeading: 'संदेश के सटीक शब्द',
    whatToDoHeading: 'अब क्या करें',
    sendToFamilyButton: 'यह चेतावनी परिवार को भेजें',
    sendToFamilyAria: 'यह चेतावनी WhatsApp पर परिवार को भेजें',
    seeDetailsButton: 'विवरण देखें',
    hideDetailsButton: 'विवरण छिपाएँ',
    checkSomethingElseButton: 'कुछ और जाँचें',
    detailsRuleLabel: 'नियम',
    detailsVersionLabel: 'नियम संस्करण',
    detailsModelLabel: 'मॉडल',
    detailsTimeLabel: 'समय',
    verdictAriaLabel: (verdict) => {
      switch (verdict) {
        case 'STOP':
          return 'नतीजा: रुकिए। पैसे न भेजें।';
        case 'BE CAREFUL':
          return 'नतीजा: सावधान रहें। पहले पुष्टि करें।';
        case 'COULD NOT CHECK THIS':
          return 'नतीजा: इसकी जाँच नहीं हो सकी। जल्दबाज़ी में पैसे न दें।';
        case 'NO WARNING SIGNS FOUND':
          return 'नतीजा: कोई चेतावनी संकेत नहीं मिला। फिर भी सावधानी से जाँचें।';
      }
    },
    familyShareText: (verdictLabel, reason) =>
      `रुको जाँच: ${verdictLabel}। ${reason} पैसे पाने के लिए कभी QR स्कैन या UPI PIN न डालें। पैसे कट गए? 1930 पर कॉल करें।`,
  },
  mr: {
    menuOpenLabel: 'मेनू उघडा',
    menuCloseLabel: 'मेनू बंद करा',
    offlineBanner:
      'तुम्ही ऑफलाइन आहात. संदेश तपासण्यासाठी इंटरनेट सुरू करा. तुम्ही अजूनही 1930 वर कॉल करू शकता.',
    homeQuestion: 'QR, चॅट किंवा संदेश आला आहे का? पैसे देण्यापूर्वी तपासा.',
    homeSubtext: 'खालीलपैकी एक पर्याय निवडा.',
    cameraButton: 'कॅमेरा',
    cameraAria: 'कॅमेऱ्याने QR कोड किंवा चॅटचा फोटो काढा',
    uploadButton: 'अपलोड',
    uploadAria: 'फोनमधून QR कोड किंवा चॅट स्क्रीनशॉट अपलोड करा',
    pasteButton: 'पेस्ट',
    pasteAria: 'SMS, WhatsApp किंवा चॅटचा संदेश पेस्ट करा',
    dropHint: 'किंवा स्क्रीनशॉट येथे सोडा',
    noStoreNoLogin: 'आम्ही काहीही सेव्ह करत नाही. लॉगिन नाही.',
    tryExampleLink: 'एक उदाहरण पहा',
    hideExamplesLink: 'उदाहरणे लपवा',
    imageReadyQr: 'QR कोड तपासणीसाठी तयार आहे',
    imageReadyChat: 'स्क्रीनशॉट तपासणीसाठी तयार आहे',
    imageReadyBoth: 'स्क्रीनशॉट आणि QR कोड तपासणीसाठी तयार आहेत',
    imageUnreadableError:
      'हा फोटो वाचता आला नाही. अधिक स्पष्ट स्क्रीनशॉट अपलोड करा किंवा मजकूर पेस्ट करा.',
    checkPrimaryButton: 'पेमेंट करण्यापूर्वी तपासा',
    stepReadingQr: 'QR वाचत आहे...',
    stepCheckingRules: 'नियम तपासत आहे...',
    stepExplaining: 'तुमच्या भाषेत समजावून सांगत आहे',
    stillCheckingNote: 'तपासणी सुरू आहे, जवळजवळ पूर्ण झाले',
    stopTakeABreath: 'एक दीर्घ श्वास घ्या. खरा खरेदीदार दोन मिनिटे थांबू शकतो.',
    evidenceHeading: 'संदेशातील नेमके शब्द',
    whatToDoHeading: 'आता काय करावे',
    sendToFamilyButton: 'हा इशारा कुटुंबाला पाठवा',
    sendToFamilyAria: 'हा इशारा WhatsApp वर कुटुंबाला पाठवा',
    seeDetailsButton: 'तपशील पहा',
    hideDetailsButton: 'तपशील लपवा',
    checkSomethingElseButton: 'दुसरे काही तपासा',
    detailsRuleLabel: 'नियम',
    detailsVersionLabel: 'नियम आवृत्ती',
    detailsModelLabel: 'मॉडेल',
    detailsTimeLabel: 'वेळ',
    verdictAriaLabel: (verdict) => {
      switch (verdict) {
        case 'STOP':
          return 'निकाल: थांबा. पैसे पाठवू नका.';
        case 'BE CAREFUL':
          return 'निकाल: सावध रहा. आधी खात्री करा.';
        case 'COULD NOT CHECK THIS':
          return 'निकाल: याची तपासणी होऊ शकली नाही. घाईने पैसे देऊ नका.';
        case 'NO WARNING SIGNS FOUND':
          return 'निकाल: कोणतेही धोक्याचे संकेत आढळले नाहीत. तरीही खात्री करूनच पैसे द्या.';
      }
    },
    familyShareText: (verdictLabel, reason) =>
      `रुको तपासणी: ${verdictLabel}. ${reason} पैसे मिळवण्यासाठी कधीही QR स्कॅन किंवा UPI PIN टाकू नका. पैसे गेले? 1930 वर कॉल करा.`,
  },
};
