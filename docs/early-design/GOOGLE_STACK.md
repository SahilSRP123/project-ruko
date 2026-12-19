# Built with Google: what each part of Ruko uses

Everything is built and run inside Google AI Studio and published to Google Cloud Run.

| Ruko part | Google tool | Access |
|---|---|---|
| The whole app (React screen + Node server), built from prompts | Google AI Studio Build | Free tier |
| Reading messages, chat screenshots, payment screenshots and bank SMS, in English, Hindi, Marathi and Hinglish | Gemini 4 Neon: image + text input | Free tier |
| Turning what Gemini reads into fixed fields the rules can check | Gemini structured output (JSON) | Free tier |
| Fast replies | Gemini thinking level set to low (sofa check: 6.4 s on Neon, 19 Dec) | Free tier |
| Backup when Gemini is slow | gemini-3.5-flash-lite, retried once after 15 s | Free tier |
| Explaining the result in the user's language | Gemini 4 Neon | Free tier |
| Voice notes and call recordings (extra) | Gemini 4 Neon: audio input | Free tier |
| "I already paid": reading the payment proof and writing the complaint | Gemini 4 Neon | Free tier |
| Keeping the API key secret | AI Studio server-side secret (GEMINI_API_KEY) | Free tier |
| Public link | Google Cloud Run, published from AI Studio | Paid access |
| Source code | AI Studio GitHub sync | Free tier |
| "What the web says" about a link or company name (never changes the result) | Gemini with Google Search grounding | Paid access |
| Reading the result aloud in Hindi or Marathi | Gemini speech output, if the Build app offers it | Paid access |
| "Share to Ruko" from WhatsApp on Android | Installable web app (PWA) on Cloud Run | Free tier |

The QR code is decoded by jsQR, an open-source library. The rules and checks are plain code, so the same facts always get the same answer.
