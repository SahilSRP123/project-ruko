import type { Language } from './i18n';

export type ScreenId = 'check' | 'about' | 'how-it-works' | 'rules' | 'developers';

export const OLX_REPORT_URL =
  'https://telanganatoday.com/malkajgiri-cybercrime-cops-caution-against-olx-fraud';

export interface InfoPagesCopy {
  menuNavLabel: string;
  navLabels: Record<ScreenId, string>;
  backToCheck: string;
  about: {
    title: string;
    intro: string;
    whoHeading: string;
    whoItems: string[];
    whyHeading: string;
    whyBodyBeforeLink: string;
    whySourceLabel: string;
    whyBodyAfterLink: string;
    waysHeading: string;
    waysItems: Array<{
      id: 'web' | 'app' | 'api';
      title: string;
      detail: string;
    }>;
    policeHeading: string;
    policeQuote: string;
  };
  howItWorks: {
    title: string;
    subtitle: string;
    steps: Array<{
      stepLabel: string;
      title: string;
      detail: string;
    }>;
    neverDoesHeading: string;
    neverDoesItems: string[];
    builtWithHeading: string;
    builtWithItems: string[];
  };
  rules: {
    title: string;
    subtitle: string;
    versionLabel: string;
    qrGroupHeading: string;
    messageGroupHeading: string;
    rulePrefix: string;
  };
}

export const INFO_PAGES_COPY: Record<Language, InfoPagesCopy> = {
  en: {
    menuNavLabel: 'Pages',
    navLabels: {
      check: 'Check',
      about: 'About Ruko',
      'how-it-works': 'How it works',
      rules: 'Our rules',
      developers: 'For developers',
    },
    backToCheck: 'Back to check',
    about: {
      title: 'About Ruko',
      intro: 'Ruko (रुको, "stop") checks a UPI QR, a chat or a message before you pay.',
      whoHeading: 'Who it is for',
      whoItems: [
        'People selling online',
        'Parents',
        'First-time UPI users',
        'Small shops',
      ],
      whyHeading: 'Why we built it',
      whyBodyBeforeLink:
        'A woman in Hyderabad selling her sofa on OLX lost Rs 12.2 lakh after a "buyer" sent QR codes "to receive" money (',
      whySourceLabel: 'Telangana Today, 25 Nov 2026',
      whyBodyAfterLink: ').',
      waysHeading: 'Ready to use on Web, App & API',
      waysItems: [
        {
          id: 'web',
          title: 'Web app',
          detail: 'Open Ruko in any phone or computer browser. No login, nothing stored.',
        },
        {
          id: 'app',
          title: 'Mobile app (PWA)',
          detail: 'Install Ruko on your phone from the top bar and share any WhatsApp chat or screenshot directly to Ruko.',
        },
        {
          id: 'api',
          title: 'Developer API',
          detail: 'Marketplaces, payment apps, and chat apps can call POST /api/v1/qr (under 1 ms) and POST /api/v1/check using the same fixed rules.',
        },
      ],
      policeHeading: 'Police advice',
      policeQuote: 'Never scan a QR code or enter a UPI PIN to receive money.',
    },
    howItWorks: {
      title: 'How it works',
      subtitle: 'Three quick steps before you scan or send money.',
      steps: [
        {
          stepLabel: 'Step 1',
          title: 'Add the QR, chat or message.',
          detail: 'Upload a QR screenshot, a chat/SMS screenshot, or paste the message text.',
        },
        {
          stepLabel: 'Step 2',
          title: 'Gemini reads it; fixed rules in code decide the result.',
          detail: 'So the same input always gets the same answer.',
        },
        {
          stepLabel: 'Step 3',
          title: 'Ruko explains why in your language.',
          detail: 'Read a short, clear reason in English, हिंदी, or मराठी before you act.',
        },
      ],
      neverDoesHeading: 'What Ruko never does',
      neverDoesItems: [
        'Never asks for your PIN or OTP',
        'Never says a payment is safe',
        'Never stores what you upload',
      ],
      builtWithHeading: 'Built with Google',
      builtWithItems: ['Gemini 4 Neon', 'Google AI Studio', 'Cloud Run'],
    },
    rules: {
      title: 'Our rules',
      subtitle:
        'Every check runs these rules in order from top to bottom. The first rule that matches chooses the result.',
      versionLabel: 'Rules version',
      qrGroupHeading: 'QR X-ray rules (checked first)',
      messageGroupHeading: 'Message and combined rules',
      rulePrefix: 'Rule',
    },
  },
  hi: {
    menuNavLabel: 'पेज चुनें',
    navLabels: {
      check: 'जाँचें',
      about: 'रुको के बारे में',
      'how-it-works': 'यह कैसे काम करता है',
      rules: 'हमारे नियम',
      developers: 'डेवलपर्स के लिए',
    },
    backToCheck: 'जाँच पर वापस जाएँ',
    about: {
      title: 'रुको के बारे में',
      intro: 'रुको ("रुकना") पैसे भेजने से पहले UPI QR, चैट या संदेश की जाँच करता है।',
      whoHeading: 'यह किसके लिए है',
      whoItems: [
        'ऑनलाइन सामान बेचने वाले लोग',
        'माता-पिता',
        'पहली बार UPI इस्तेमाल करने वाले लोग',
        'छोटी दुकानें',
      ],
      whyHeading: 'हमने इसे क्यों बनाया',
      whyBodyBeforeLink:
        'हैदराबाद में OLX पर अपना सोफ़ा बेच रही एक महिला ने ₹12.2 लाख गँवा दिए, जब एक "खरीदार" ने पैसे "पाने के लिए" QR कोड भेजे (',
      whySourceLabel: 'Telangana Today, 25 नवम्बर 2026',
      whyBodyAfterLink: ')।',
      waysHeading: 'वेब, मोबाइल ऐप और API — तीनों तैयार हैं',
      waysItems: [
        {
          id: 'web',
          title: 'वेब ऐप',
          detail: 'किसी भी फोन या कंप्यूटर ब्राउज़र में तुरंत इस्तेमाल करें। कोई लॉगिन नहीं, कुछ भी सेव नहीं होता।',
        },
        {
          id: 'app',
          title: 'मोबाइल ऐप (PWA)',
          detail: 'फोन में Ruko ऐप इंस्टॉल करें और कोई भी WhatsApp संदेश या स्क्रीनशॉट सीधे Ruko पर शेयर करें।',
        },
        {
          id: 'api',
          title: 'डेवलपर API',
          detail: 'मार्केटप्लेस, पेमेंट ऐप और चैट ऐप इन्हीं तय नियमों के साथ POST /api/v1/qr और POST /api/v1/check कॉल कर सकते हैं।',
        },
      ],
      policeHeading: 'पुलिस की सलाह',
      policeQuote: 'पैसे पाने के लिए कभी भी QR कोड स्कैन न करें और न ही UPI PIN डालें।',
    },
    howItWorks: {
      title: 'यह कैसे काम करता है',
      subtitle: 'स्कैन करने या पैसे भेजने से पहले तीन आसान चरण।',
      steps: [
        {
          stepLabel: 'चरण 1',
          title: 'QR, चैट या संदेश जोड़ें।',
          detail: 'QR का स्क्रीनशॉट, चैट/SMS स्क्रीनशॉट अपलोड करें या संदेश पेस्ट करें।',
        },
        {
          stepLabel: 'चरण 2',
          title: 'Gemini इसे पढ़ता है; कोड में तय नियम नतीजा चुनते हैं।',
          detail: 'इसलिए एक ही जानकारी पर हमेशा एक जैसा नतीजा मिलता है।',
        },
        {
          stepLabel: 'चरण 3',
          title: 'रुको आपकी भाषा में कारण समझाता है।',
          detail: 'आगे बढ़ने से पहले English, हिंदी या मराठी में सरल शब्दों में कारण पढ़ें।',
        },
      ],
      neverDoesHeading: 'रुको कभी क्या नहीं करता',
      neverDoesItems: [
        'कभी आपका PIN या OTP नहीं माँगता',
        'कभी यह नहीं कहता कि भुगतान सुरक्षित है',
        'आप जो भी अपलोड करते हैं, उसे कभी सेव नहीं करता',
      ],
      builtWithHeading: 'Built with Google',
      builtWithItems: ['Gemini 4 Neon', 'Google AI Studio', 'Cloud Run'],
    },
    rules: {
      title: 'हमारे नियम',
      subtitle:
        'हर जाँच इन नियमों को ऊपर से नीचे इसी क्रम में देखती है। जो नियम सबसे पहले मेल खाता है, वही नतीजा तय करता है।',
      versionLabel: 'नियम संस्करण',
      qrGroupHeading: 'QR एक्स-रे नियम (सबसे पहले जाँचे जाते हैं)',
      messageGroupHeading: 'संदेश और संयुक्त नियम',
      rulePrefix: 'नियम',
    },
  },
  mr: {
    menuNavLabel: 'पाने निवडा',
    navLabels: {
      check: 'तपासा',
      about: 'रुको बद्दल',
      'how-it-works': 'हे कसे काम करते',
      rules: 'आमचे नियम',
      developers: 'डेव्हलपर्ससाठी',
    },
    backToCheck: 'तपासणीवर परत जा',
    about: {
      title: 'रुको बद्दल',
      intro: 'रुको ("थांबा") पैसे पाठवण्यापूर्वी UPI QR, चॅट किंवा संदेशाची तपासणी करतो.',
      whoHeading: 'हे कोणासाठी आहे',
      whoItems: [
        'ऑनलाइन वस्तू विकणारे लोक',
        'आई-वडील',
        'पहिल्यांदाच UPI वापरणारे लोक',
        'लहान दुकाने',
      ],
      whyHeading: 'आम्ही हे का बनवले',
      whyBodyBeforeLink:
        'हैदराबादमध्ये OLX वर आपला सोफा विकणाऱ्या एका महिलेचे ₹12.2 लाख गेले, जेव्हा एका "खरेदीदाराने" पैसे "मिळण्यासाठी" QR कोड पाठवले (',
      whySourceLabel: 'Telangana Today, 25 नोव्हेंबर 2026',
      whyBodyAfterLink: ').',
      waysHeading: 'वेब, मोबाइल अ‍ॅप आणि API — तिन्ही तयार आहेत',
      waysItems: [
        {
          id: 'web',
          title: 'वेब अ‍ॅप',
          detail: 'कोणत्याही फोन किंवा कॉम्प्युटर ब्राउझरमध्ये लगेच वापरा. लॉगिन नाही, काहीही सेव्ह होत नाही.',
        },
        {
          id: 'app',
          title: 'मोबाइल अ‍ॅप (PWA)',
          detail: 'फोनवर Ruko अ‍ॅप इन्स्टॉल करा आणि कोणताही WhatsApp संदेश किंवा स्क्रीनशॉट थेट Ruko वर शेअर करा.',
        },
        {
          id: 'api',
          title: 'डेव्हलपर API',
          detail: 'मार्केटप्लेस, पेमेंट अ‍ॅप आणि चॅट अ‍ॅप याच ठराविक नियमांसह POST /api/v1/qr आणि POST /api/v1/check वापरू शकतात.',
        },
      ],
      policeHeading: 'पोलिसांचा सल्ला',
      policeQuote: 'पैसे मिळवण्यासाठी कधीही QR कोड स्कॅन करू नका किंवा UPI PIN टाकू नका.',
    },
    howItWorks: {
      title: 'हे कसे काम करते',
      subtitle: 'स्कॅन करण्यापूर्वी किंवा पैसे पाठवण्यापूर्वी तीन सोपे टप्पे.',
      steps: [
        {
          stepLabel: 'टप्पा 1',
          title: 'QR, चॅट किंवा संदेश जोडा.',
          detail: 'QR स्क्रीनशॉट, चॅट/SMS स्क्रीनशॉट अपलोड करा किंवा संदेश पेस्ट करा.',
        },
        {
          stepLabel: 'टप्पा 2',
          title: 'Gemini ते वाचतो; कोडमधील ठराविक नियम निकाल ठरवतात.',
          detail: 'त्यामुळे एकाच माहितीसाठी नेहमी एकसारखाच निकाल मिळतो.',
        },
        {
          stepLabel: 'टप्पा 3',
          title: 'रुको तुमच्या भाषेत कारण समजावून सांगतो.',
          detail: 'पुढे जाण्यापूर्वी English, हिंदी किंवा मराठीत सोप्या शब्दांत कारण वाचा.',
        },
      ],
      neverDoesHeading: 'रुको कधीही काय करत नाही',
      neverDoesItems: [
        'तुमचा PIN किंवा OTP कधीही विचारत नाही',
        'पेमेंट सुरक्षित आहे असे कधीही म्हणत नाही',
        'तुम्ही अपलोड केलेली माहिती कधीही सेव्ह करत नाही',
      ],
      builtWithHeading: 'Built with Google',
      builtWithItems: ['Gemini 4 Neon', 'Google AI Studio', 'Cloud Run'],
    },
    rules: {
      title: 'आमचे नियम',
      subtitle:
        'प्रत्येक तपासणी हे नियम वरून खाली याच क्रमाने पाहते. जो नियम आधी जुळतो, तोच निकाल ठरवतो.',
      versionLabel: 'नियम आवृत्ती',
      qrGroupHeading: 'QR एक्स-रे नियम (आधी तपासले जातात)',
      messageGroupHeading: 'संदेश आणि एकत्रित नियम',
      rulePrefix: 'नियम',
    },
  },
};
