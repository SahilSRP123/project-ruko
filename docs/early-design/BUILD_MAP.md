# Ruko build map: one feature at a time, production-ready

**How we work:** one feature at a time. Each one goes build → test → deploy → commit. Don't start the next feature until the current one is live.
**Goal:** finish today (Saturday). Sunday is buffer and polish.

## The setup

| Part | Choice | Why it scales |
|---|---|---|
| App | One Cloud Run service: React (Vite) screen + Node/TypeScript API | No state on the server, so it scales up automatically and down to zero when idle |
| AI | Gemini via the `@google/genai` SDK, structured output (JSON schema), 15 s timeout, flash-lite backup | Gemini only reads. It never decides. |
| Decision engine | A pure TypeScript `decide(facts, ruleset)` function. Rules live in a versioned JSON file. | Same facts give the same answer. Every rule is unit-tested. Every decision records which rule fired and which ruleset version was used, like a finance audit trail. |
| Database | Neon (serverless Postgres), using its serverless driver | Decision log, feedback and stats. It stores fields and results only: no message text, images, names or numbers. |
| Secrets | GEMINI_API_KEY and DATABASE_URL in a local .env (gitignored) and in Secret Manager on Cloud Run | Never in GitHub |
| Quality gate | Unit tests on the 38 messages and 9 payment cases (as facts), plus a script that runs real Gemini on test_data and reports the numbers | A rule change goes live only if the tests pass |

## First: what we pitched

The idea deck promised exactly this, and it ships before anything else:
- The seller gives the QR and the chat screenshot.
- Ruko compares what the message promises with what the QR really does.
- Ruko says STOP and explains why in Hindi, Marathi or English.
- It also catches fake KYC and OTP requests.
- It never asks for a PIN or OTP, and never says "safe".

That is steps 0 to 4 and 7 below. Steps 5, 6 and 8 are extras, built only after it.

## Build order (today)

| # | Feature | Done when |
|---|---|---|
| 0 | Skeleton: repo, "hello" page, first Cloud Run deploy | Public link loads on a phone |
| 1 | Decision engine + rules JSON + unit tests (no AI yet) | All 38 + 9 fixture cases pass |
| 2 | Gemini reader: message → facts (schema, timeout, backup model) | Eval script shows real results on test_data |
| 3 | QR path: jsQR in the browser, `upi://pay` parsed on the server | Sofa QR says STOP, shop QR says NO WARNING SIGNS FOUND |
| 4 | Check screen: input, result card, evidence, "Call 1930". Deploy. | **Minimum demo is live** |
| 5 | Neon: decision log, "was this right?" feedback, /stats page | Stats page shows real counts by result and rule |
| 6 | "Did they really pay?": payment-screenshot facts + 12 checks + tests. Deploy. | The 9 payment cases give the expected results |
| 7 | Hindi and Marathi explanations (pitched: build right after step 4) | Same result, explained in the chosen language |
| 8 | "What the web says" (Google Search grounding), only when there's a link or company name | Sources shown. The result never changes. |
| 9 | Hardening: rate limit, size limits, error states, mobile layout, README with real numbers, architecture diagram | Submitted |

## Sunday (buffer)

"I already paid" (complaint text), read aloud, Share to Ruko (installable app), 1-minute demo video, and fixing whatever the mentors said.
