# Rules

The result comes from these fixed rules, not from Gemini. They are checked in this order, and the first match wins.

| # | If | Result |
|---|---|---|
| 1 | Message says you will receive money, and the QR starts with `upi://pay` | Stop |
| 2 | Message says to enter a UPI PIN to receive money | Stop |
| 3 | Message asks you to share an OTP, PIN, CVV or password | Stop |
| 4 | Message asks you to install a screen sharing app | Stop |
| 5 | Message asks you to pay first to get a job, loan, prize or refund | Stop |
| 6 | Message threatens you (account blocked, power cut, arrest) and wants a payment, call or click | Be careful |
| 7 | Message has a link about KYC, a refund, a prize or a parcel | Be careful |
| 8 | Message says money was sent by mistake and asks for it back | Be careful |
| 9 | The other person says they've paid, or shows a screenshot, and wants the item or money now | Be careful: check your own app, not the screenshot |
| 10 | A seller wants a token, advance or delivery fee before you see the item | Be careful |
| 11 | Asks you to approve an AutoPay, mandate or "recurring" payment that came by chat, SMS or link, or for something you'd pay once | Be careful: approving lets them debit again and again; check AutoPay settings |
| 12 | QR or message can't be read, or Gemini fails | Could not check this |
| 13 | None of the above | No warning signs found |

Never show the word "safe" as a result.

## "Did they really pay?" checks (for a seller or shop shown a payment screenshot)

Your details (UPI ID, the name people see when they pay you, last 4 digits of your account) are saved on your phone only. Checked in this order, first match wins:

| # | Check | Result |
|---|---|---|
| 1 | The screenshot doesn't show a completed payment (pending, failed) | Stop |
| 2 | Paid to a UPI ID that isn't yours | Stop |
| 3 | Your "bank SMS" came from a 10-digit mobile number | Stop |
| 4 | You gave your bank proof, and the payment isn't in it | Stop |
| 5 | Amount differs from what you agreed | Be careful |
| 6 | The name it was paid to isn't yours | Be careful |
| 7 | Your "bank SMS" is for a different account number | Be careful |
| 8 | The screenshot isn't from today | Be careful |
| 9 | UPI reference number missing or not 12 digits | Be careful |
| 10 | They say "server slow", "glitch" or "will come later" | Be careful |
| 11 | Same reference number and amount are in your bank proof | Matches your bank |
| 12 | Otherwise | Not confirmed yet: check your own app |

Ruko never says a screenshot is genuine. Edited screenshots can look perfect, so only your own bank or UPI app counts.
