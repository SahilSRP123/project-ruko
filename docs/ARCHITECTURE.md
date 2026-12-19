# Architecture

![Ruko architecture](architecture.png)

**Gemini reads. Fixed rules in code decide. Gemini explains.** The verdict never comes from the model.

| Step | Where | What happens |
|---|---|---|
| 1. Input | Phone | Camera, upload, paste, Share to Ruko (Android share sheet), examples. Other apps call `/api/v1/qr` or `/api/v1/check`. |
| 2. QR X-ray | Phone | `jsQR` decodes the QR on the phone, no AI. `src/lib/upi.ts` reads every field: `upi://pay` vs `upi://mandate` (AutoPay) vs website, payee (`pa`), name (`pn`), amount (`am`), note (`tn`), merchant code (`mc`), order ref (`tr`), signature (`sign`), AutoPay repeat (`recur`). |
| 3. Gemini reads | Cloud Run, `/api/analyze-message` | `gemini-4-neon` with structured JSON output returns facts only: does the message claim you will receive money, ask for a PIN or OTP, threaten, push a link, ask for AutoPay, say "already paid", plus exact quotes. Message text is wrapped as untrusted data. 15 s timeout, then one try on `gemini-3.5-flash-lite`. |
| 4. Fixed rules decide | Phone and API, `src/lib/rules.ts` | 18 versioned rules (v1.4): Q1–Q5 for the QR, 1–13 for the message. STOP rules are checked first and always win. If Gemini failed, the result is COULD NOT CHECK THIS, never NO WARNING SIGNS FOUND. Same input, same result. |
| 5. Gemini explains | Cloud Run, `/api/explain-result` | Two short sentences in English, Hindi or Marathi. It gets the verdict and evidence only, cannot change the verdict, and "safe" wording is filtered out. If it fails, a fixed sentence is shown. |
| 6. Result | Phone | STOP → Report on Chakshu (Sanchar Saathi). BE CAREFUL → check the UPI ID on cybercrime.gov.in. Already paid → call 1930, and a complaint is built on the phone (name, mobile and bank are never sent). Send the warning to family. |

## Results

`STOP` · `BE CAREFUL` · `COULD NOT CHECK THIS` · `NO WARNING SIGNS FOUND`. Ruko never says a payment is safe.

## Ready-to-use surfaces (Web, App & API)

One Cloud Run service serves all three channels with the exact same rule engine (`src/lib/rules.ts`, v1.4) and zero data storage:

- **Web app:** Responsive 360 px+ React interface in English, हिंदी, and मराठी with camera, upload, paste, QR X-ray, and the "I already paid" complaint helper.
- **Installable mobile app (PWA):** Web App Manifest (`public/manifest.webmanifest`), app-shell service worker (`public/sw.js`), and Android Web Share Target (`POST /share-target`) so WhatsApp messages and screenshots open straight inside Ruko.
- **Developer API:** Public JSON endpoints (`POST /api/v1/qr` for sub-millisecond code-only QR checks and `POST /api/v1/check` for full message/screenshot + QR checks), documented with a live tester on the **For developers** screen.

## Hosting and safety

- One Cloud Run service (Node + Express) serves the React app and the APIs.
- Nothing is stored: uploads are checked in memory, responses are `no-store`.
- The Gemini key lives only on the server (AI Studio secret).
- 30 requests a minute per IP on `/api`.
- Installable app: a service worker caches only the app shell, never results or uploads. A shared item is kept on the phone only until Ruko opens it, then deleted.

## Quality gate

- `npx tsx --test src/lib/rules.test.ts`: 25 rule tests.
- `npx tsx scripts/eval.ts`: 57 made-up cases through the real pipeline. See [SCORECARD.md](SCORECARD.md).
