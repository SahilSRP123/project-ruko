# Ruko: what we build now, and where it goes next

## Now (built at the Gemini Sprint)

- **What it checks:** a UPI QR, a chat screenshot or a pasted message.
- **Who it helps:** both sides of a deal.
  - **Sellers:** a QR sent "to receive" money.
  - **Buyers and shops:** a seller asking for an advance before you see the item.
  - **Sellers and shops shown a payment screenshot:** "Did they really pay?" checks it against your own UPI ID (saved on your phone only), the agreed amount, the date, the reference number and your own bank SMS. It shows which checks passed. The best result is "Matches your bank", never "genuine".
  - **Anyone:** an AutoPay or "recurring" request sent by chat, SMS or link.
- **How it decides:**
  - Gemini reads the input and fills in fixed fields: who is asking, how much, whether it says to enter a PIN to receive, whether it's a mandate, and so on.
  - 13 fixed rules in code pick the result: STOP, BE CAREFUL, COULD NOT CHECK THIS, or NO WARNING SIGNS FOUND.
  - Gemini explains the result in English, Hindi or Marathi. It can't change the result.
- **Why rules decide today:**
  - The same facts always get the same answer.
  - Every rule can be tested.
  - A judge, a bank or the police can see exactly why Ruko said STOP.
- **Its limits:**
  - It never says "safe".
  - It always shows "Already paid? Call 1930."

## Next: let data and AI improve the decision

Rules stay as the final check. AI and data make the rules better and add more signals.

1. **Report in one tap.** Ruko reads the payment screenshot and writes the complaint text for 1930 and cybercrime.gov.in.
2. **Learn from what people check.**
   - With the user's OK, Ruko saves only the fields and the result, never names, numbers or chat text.
   - Users can mark a result "this was a scam" or "this was wrong".
3. **AI suggests rules, people approve them.**
   - Gemini groups new reports and suggests a new rule or field. For example: "many reports this week say 'approve AutoPay to get cashback'".
   - A person reviews the suggestion.
   - The new rule runs against the test messages first. It goes live only if it doesn't wrongly stop genuine messages.
4. **A risk signal from real reports.**
   - With enough labelled data, Ruko can add a line such as "this UPI ID was reported 12 times this week".
   - The decision stays explainable, because it says where the signal came from.
5. **Check a payment at the source.** Only companies regulated by RBI, SEBI, IRDAI or PFRDA can pull bank data through an Account Aggregator (such as Anumati). With a regulated bank partner and the user's consent, Ruko could confirm the credit directly instead of reading an SMS.
6. **Reports for police and cyber cells.** Ruko can show which scam types are rising, by city and week, using totals only.

## Where people use it

| When | Where | How |
|---|---|---|
| Now | Web app | Paste a message or add a screenshot |
| Next | WhatsApp bot | Forward the message or QR. This works for a buyer or a seller. |
| Later | "Share to Ruko" on Android | Share from any chat app |
| Long term | Inside UPI apps | Only banks or NPCI can do this, so it needs a partnership |

## What Ruko will not do

- Say a payment is safe.
- Block a payment itself. You decide.
- Keep chat text, names or phone numbers without asking.
