# Building Ruko with Antigravity (`agy`): Stage 1, what we pitched

Run `agy` inside `~/Desktop/Ruko`. Paste one prompt at a time. After each one, check the "Done when" line, then commit. Don't send the next prompt until the current one works.

The rules, fields and test data are already in this folder, so the prompts point to them instead of repeating them.

---

## A0. Skeleton and first deploy

```
Read docs/BUILD_MAP.md and docs/PROMPT.md first. Set up this folder as one app for Google Cloud Run: a React (Vite, TypeScript) screen and a Node (TypeScript, Express) server that serves the screen and an /api route. Use the @google/genai SDK on the server only. Read GEMINI_API_KEY from a .env file (it already exists and is gitignored; never print it, never commit it). Add .env.example with the variable name only. Add a Dockerfile and npm scripts: dev, build, start, test. Make a placeholder page that says "Ruko" and a GET /api/health route. Do not build any features yet. Tell me the exact commands to run it locally and to deploy it to Cloud Run with gcloud.
```

**Done when:** `npm run dev` shows the page and `/api/health` answers. Then commit.

## A1. Decision engine and tests (no AI yet)

```
Build the decision engine as a pure TypeScript function decide(facts, ruleset) in server/decide.ts. The rules are in docs/RULES.md and the field definitions in docs/PROMPT.md, Prompt 1. Put the rules in a versioned JSON file (rules/v1.json, version "1"). decide returns: result, the rule number that fired, the evidence and the ruleset version. First match wins. The result can never be "safe". Write unit tests (vitest) using hand-written facts for every rule, plus one genuine case per rule that must not fire. Do not call Gemini in this step.
```

**Done when:** `npm test` passes, with a test for every rule. Commit.

## A2. Gemini reader: message to facts

```
Add server/read.ts. It sends the message text (and later an image) to gemini-4-neon with structured output, using a JSON schema with exactly the fields in docs/PROMPT.md, Prompt 1. Use low thinking. Stop the call after 15 seconds and retry once with gemini-3.5-flash-lite. If both fail, decide must return COULD NOT CHECK THIS, never NO WARNING SIGNS FOUND. Log the model used and the time taken. Then add scripts/eval.ts: it runs every row of test_data/messages.csv through read + decide and prints a table, plus totals: scams caught, scams missed, genuine messages wrongly flagged. Gemini only fills in fields; decide makes the decision.
```

**Done when:** the eval runs and prints real numbers. Save the output. Commit.

## A3. QR check

```
Decode QR codes in the browser with jsQR. Send the decoded text to the server. If it starts with upi://pay, parse pa (UPI ID), pn (name) and am (amount). Feed this into decide, so rule 1 works: the message says you will receive money, but the QR is a payment request. Test with test_data/qr1_scam_receive_8000.png (must be STOP) and qr2_shop_240.png (must be NO WARNING SIGNS FOUND).
```

**Done when:** both QR tests give the expected result. Commit.

## A4. Check screen, then deploy

```
Build the check screen, mobile first, plain and large text: a box to paste the message, a button to add a QR or chat screenshot, and a Check button. The result card shows: the result in big text, one line on why, the exact words that caused it (evidence), and always "Already paid? Call 1930 now". Add example buttons as in docs/PROMPT.md, Prompt 2; they run the real check with a real Gemini call, never a saved answer. Never ask for a PIN or OTP. Never show the word "safe". Then deploy to Cloud Run.
```

**Done when:** the public link works on your phone, sofa gives STOP and shop gives NO WARNING SIGNS FOUND. **This is the minimum demo.** Commit.

## A5. Chat screenshots

```
Let the user add a chat or SMS screenshot. Send the image to Gemini with the same schema and the same rules as text. If the screenshot contains a QR code, decode it with jsQR too. Test with test_data/chat1_scam_sofa.png, chat2_scam_hinglish.png and chat3_genuine_dinner.png. Don't store any image.
```

**Done when:** the three screenshots give the expected results. Commit, then deploy.

## A6. Hindi and Marathi

```
Add a language choice: English, Hindi, Marathi. Translate all fixed text. After decide picks the result, ask Gemini to explain it in two short, simple sentences in the chosen language, using the evidence. Gemini must not change the result. If that call fails, show a fixed sentence in that language. Deploy.
```

**Done when:** the sofa case says STOP and explains why in all three languages. **Stage 1, what we pitched, is complete.** Run the eval again and keep the numbers for the pitch.

---

After A6, the extras follow in the order of docs/BUILD_MAP.md: Neon decision log, "Did they really pay?", Google Search.
