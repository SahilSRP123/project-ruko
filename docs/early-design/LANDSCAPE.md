# What already exists, and what Ruko does differently

Checked 19 Dec 2026.

| Tool | What it does | What Ruko takes from it | Where Ruko is different |
|---|---|---|---|
| [Bitdefender Scamio](https://www.bitdefender.com/consumer/scamio) | AI chatbot. You paste text, links or QR codes, or upload screenshots, on the web, WhatsApp, Messenger or Discord. It compares them with rules and Bitdefender's scam database. Needs an account. | "Drop anything" input, and a chat-app channel later | Built for India: reads UPI QR fields (pay vs AutoPay, payee, amount, note), Hinglish and Marathi. Fixed, tested rules with published test numbers. No account needed. |
| [Chakshu on Sanchar Saathi (DoT)](https://services.india.gov.in/service/detail/chakshu-report-suspected-fraud-communication) | Report a **suspected** fraud call, SMS or WhatsApp, before any money is lost | A "Report it" step for messages that were flagged but where no money was lost | Ruko tells you *why* it looks like fraud first, then points you to Chakshu |
| Suspect Repository on [cybercrime.gov.in](https://cybercrime.gov.in) | Check if a phone number, email, bank account or UPI ID was reported. No match does not mean genuine. | A "Check this UPI ID" button that opens the official portal | Ruko never claims a UPI ID is clean |
| [Google Safe Browsing](https://developers.google.com/safe-browsing/v4/usage-limits) / Web Risk | Google's list of phishing and malware links. Safe Browsing is free for non-commercial use; Web Risk is the commercial version. | Link check for any URL in a message or QR | Shown as "Advisory provided by Google", never as certain |
| 1930 and cybercrime.gov.in | Report after money is lost | "Already paid? Call 1930" on every result, and "I already paid" writes the complaint | Ruko gets you there in one tap |
