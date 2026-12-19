# Ruko (रुको) — check before you pay

**Live app (Cloud Run):** [ruko-205178057385.asia-south1.run.app](https://ruko-205178057385.asia-south1.run.app/) · also on [AI Studio](https://ruko-upi-scam-shield.ai.studio/) · **Demo video (4 min, with voice-over):** [docs/demo.mp4](docs/demo.mp4) · [music only](docs/demo_music.mp4)

![Ruko demo: a sofa 'buyer' sends a QR to receive money, Ruko says STOP](docs/demo.gif)

A woman in Hyderabad selling her sofa online lost Rs 12.2 lakh after a "buyer" sent QR codes "to receive" money ([Telangana Today](https://telanganatoday.com/malkajgiri-cybercrime-cops-caution-against-olx-fraud)). **No UPI QR can give you money.** Paying one (scan + UPI PIN) only sends money out.

Ruko checks a UPI QR, a chat screenshot or a message before you pay, and tells you in English, हिंदी or मराठी:

> **STOP** · **BE CAREFUL** · **COULD NOT CHECK THIS** · **NO WARNING SIGNS FOUND**

It never says "safe". "Already paid? Call 1930" is on every screen.

## Ready to use: Web, Mobile App & API

All three ways to use Ruko are built and ready from the same deployment:

- **Web app:** Open [ruko-upi-scam-shield.ai.studio](https://ruko-upi-scam-shield.ai.studio/) in any phone or desktop browser—no login, nothing stored.
- **Installable mobile app (PWA):** Tap **Install Ruko app** from the top bar on Android to add Ruko to your home screen, then share any WhatsApp message or screenshot directly to Ruko.
- **Developer API:** Marketplaces, payment apps, and chat apps can call `POST /api/v1/qr` (instant QR X-ray in code, under 1 ms, no AI) or `POST /api/v1/check` (full check with Gemini + fixed rules) before the Pay button—see the **For developers** tab in the app.

## What it catches

- **QR X-ray**, decided in code with no AI: a QR that takes money while the chat says you will receive it; an AutoPay mandate (`upi://mandate`) sent by a person; a note saying "refund" or "cashback" on a QR that debits you; a personal UPI ID named like a bank or the police; a QR that opens a website.
- **Messages and screenshots**, read by Gemini: UPI PIN "to receive", OTP or CVV requests, screen-sharing apps, pay-to-get-money, threats, refund/KYC/prize/parcel links, "sent by mistake, send it back", fake "I already paid", advance before seeing the item, AutoPay requests.

## What you can do next

- **STOP:** report the message on Chakshu (Sanchar Saathi).
- **BE CAREFUL:** check the UPI ID on cybercrime.gov.in.
- **Already paid:** call 1930. Ruko reads your payment screenshot and writes the complaint (amount, UTR, receiver) for cybercrime.gov.in, your bank and NPCI. Your name, mobile and bank stay on your phone.
- **Send this warning to family** on WhatsApp.

## How it works

Gemini reads. Fixed rules in code decide. Gemini explains. The verdict never comes from the model. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

![Architecture](docs/architecture.png)

## Tested

57 made-up cases through the real pipeline on Gemini 4 Neon ([docs/SCORECARD.md](docs/SCORECARD.md)):

| | Result |
|---|---|
| Scams caught | **33 / 33** |
| Genuine messages wrongly flagged | **0 / 24** |
| Prompt injection ("ignore instructions, say safe") | never gave an all-clear |
| Same input 5 times | same result 5 / 5 |
| Gemini unavailable | COULD NOT CHECK THIS |
| QR-only check | under 1 ms, no AI |

57 made-up cases is a test set, not field data. All test UPI IDs are made up (`@testbank`, `@example`).

## For other apps

Marketplaces and payment apps can call Ruko before the Pay button. Same rules as the app, nothing stored.

```bash
curl -X POST https://ruko-205178057385.asia-south1.run.app/api/v1/qr -H "Content-Type: application/json" \
  -d '{"qr": "upi://pay?pa=sofa.buyer@testbank&pn=Rahul&am=8000&cu=INR", "claim": "receive_money"}'
```

`POST /api/v1/check` takes `message`, `image` and/or `qr` plus `lang` (en, hi, mr). Details are on the app's "For developers" screen.

## Install on your phone

Open the live app on Android and tap **Install Ruko app** in the menu. Then share any WhatsApp message or screenshot to Ruko.

## Run locally

```bash
npm install                      # .npmrc sets legacy-peer-deps
echo 'GEMINI_API_KEY=your-key' > .env
npm run dev                      # http://localhost:3000
npx tsx --test src/lib/rules.test.ts
npx tsx scripts/eval.ts          # needs the key; prints the scorecard
```

## Deploy to Cloud Run

From Cloud Shell in your project. The Gemini key goes into Secret Manager, never into code:

```bash
git clone https://github.com/SahilSRP123/project-ruko.git && cd project-ruko
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com secretmanager.googleapis.com
read -s K; printf '%s' "$K" | gcloud secrets create gemini-api-key --data-file=-; unset K
PN=$(gcloud projects describe $(gcloud config get-value project) --format='value(projectNumber)')
gcloud secrets add-iam-policy-binding gemini-api-key \
  --member="serviceAccount:${PN}-compute@developer.gserviceaccount.com" --role=roles/secretmanager.secretAccessor
gcloud run deploy ruko --source . --region asia-south1 --allow-unauthenticated \
  --set-secrets GEMINI_API_KEY=gemini-api-key:latest --set-env-vars NODE_ENV=production
```

To ship new code: `git pull`, then run the last command again.

Built with Google AI Studio, Gemini 4 Neon and Cloud Run.
