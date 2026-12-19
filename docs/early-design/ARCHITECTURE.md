# Architecture

```
QR image ------> jsQR library ------> what the payment does --+
                                                              +--> fixed rules --> result --> Gemini explains it
Message or ----> Gemini 4 Neon -> what the message claims +                              (English, Hindi, Marathi)
screenshot       (returns JSON)
```

1. A QR library decodes the QR code. Gemini does not read it, so there is no guessing about the payee or amount.
2. Gemini reads the message or screenshot and returns what it claims and what it asks for, as JSON.
3. Fixed rules in code compare the two and choose the result. See RULES.md.
4. Gemini explains the result in simple words. It can't change the result.

- **Hosting:** Cloud Run, published from Google AI Studio.
- **If Gemini is slow or fails:** the call stops after 15 seconds and a backup model is tried once. If that fails too, Ruko says "Could not check this". It never says "No warning signs found" after an error.
- **Privacy:** uploads are not stored. The API key stays on the server.

- **What comes next:** see [ROADMAP.md](ROADMAP.md). Data and AI suggest new rules, and people approve and test them before they go live.

- **Google tools used:** see [GOOGLE_STACK.md](GOOGLE_STACK.md).
