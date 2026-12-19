# Ruko

**Check a UPI payment request before you pay.**

Someone selling a sofa gets a QR code. The "buyer" says, "Scan this to receive Rs 8,000." They scan it, enter their PIN, and lose Rs 8,000.

Ruko reads the message and the QR code. When the message says **receive** and the QR says **pay**, it tells you to stop, in English, Hindi or Marathi.

**Live app:** TODO

## Try it

Open the app and tap one of the example buttons. Each one runs a real check.

## How it works

See [ARCHITECTURE.md](ARCHITECTURE.md) and [RULES.md](RULES.md).

## Test results

Tested on 38 made-up messages, 20 scam and 18 genuine. The messages are in `test_data/messages.csv`.

| | Count |
|---|---|
| Scams shown as "No warning signs found" (missed) | TODO of 15 |
| Genuine messages shown as "Stop" (false alarm) | TODO of 15 |

## Limits

Ruko can't prove that a payee is honest. If it finds nothing, it says "No warning signs found". It never says "safe". If you have already paid a scammer in India, call 1930.

## Built with

Gemini API, Google AI Studio and Cloud Run, at the Gemini 4 Sprint in Pune, December 2026.

TODO: list any other tools that helped, so this is honest.

## What comes next

See [docs/ROADMAP.md](ROADMAP.md): one-tap reporting, learning from reports, a WhatsApp bot for buyers and sellers.
