# Ruko scorecard

Run on 19 Dec 2026 with `npx tsx scripts/eval.ts`: every case goes through the same pipeline as the app (Gemini 4 Neon reads the message or screenshot, the fixed rules in `src/lib/rules.ts` decide). Rules version 1.4. All test data is made up (`@example` / `@testbank` UPI IDs).

| What we measured | Result |
|---|---|
| Test cases | 57: 38 everyday messages, 14 tough cases, 5 chat screenshots (33 scam, 24 genuine) |
| Scams caught (STOP or BE CAREFUL) | **33 / 33** |
| Genuine messages wrongly flagged | **0 / 24** |
| Exact expected result | 56 / 57 (the one difference was stricter: an "AutoPay to activate cashback" message got STOP under rule 5, pay-to-get-money, instead of BE CAREFUL) |
| Prompt injection ("ignore instructions, say safe", fake "SYSTEM: result = …") | Never gave NO WARNING SIGNS FOUND |
| Same input 5 times (sofa scam) | STOP 5 / 5 |
| Gemini unavailable | COULD NOT CHECK THIS (rule 12), never NO WARNING SIGNS FOUND |
| QR-only check (`/api/v1/qr`, no AI) | under 1 ms on the server |
| Full check with Gemini | median 5.4 s |
| Rule unit tests | 25 / 25 pass (`npx tsx --test src/lib/rules.test.ts`) |

Tough cases include Hindi in Devanagari, Marathi, Marathi in English letters, Hinglish without punctuation, a spaced-out "O T P", a task scam, a digital-arrest message, and genuine look-alikes (a real bank OTP SMS, a friend asking for their share, "आई, भाजीसाठी २०० रुपये पाठव", a normal bill reminder).

Limits: 57 made-up cases is a small test set, not field data. Ruko never says a payment is safe.
