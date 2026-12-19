"""Made-up test data for Ruko: QR images, chat screenshots and 38 labelled messages. No real people, numbers or UPI IDs."""
import csv, os, subprocess, tempfile
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor as C
from reportlab.lib.utils import simpleSplit
from reportlab.graphics.barcode.qr import QrCodeWidget
from reportlab.graphics.shapes import Drawing
from reportlab.graphics import renderPDF
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
pdfmetrics.registerFont(TTFont("R", "/System/Library/Fonts/Supplemental/Arial.ttf"))
pdfmetrics.registerFont(TTFont("B", "/System/Library/Fonts/Supplemental/Arial Bold.ttf"))
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "test_data")

def png(name, w, h, draw):
    with tempfile.TemporaryDirectory() as t:
        p = os.path.join(t, "a.pdf"); c = canvas.Canvas(p, pagesize=(w, h))
        c.setFillColor(C("#FFFFFF")); c.rect(0, 0, w, h, fill=1, stroke=0); draw(c); c.save()
        subprocess.run(["sips", "-s", "format", "png", p, "--out", os.path.join(OUT, name)], check=True, stdout=subprocess.DEVNULL)

def qr(c, data, x, y, size):
    q = QrCodeWidget(data, barLevel="M"); a, b, d, e = q.getBounds()
    g = Drawing(size, size, transform=[size / (d - a), 0, 0, size / (e - b), 0, 0]); g.add(q); renderPDF.draw(g, c, x, y)

QRS = {"qr1_scam_receive_8000.png": "upi://pay?pa=buyer@example&pn=Rahul&am=8000&cu=INR",
       "qr2_shop_240.png": "upi://pay?pa=shop@example&pn=Sai%20Kirana&am=240&cu=INR",
       "qr3_shop_no_amount.png": "upi://pay?pa=shop@example&pn=Sai%20Kirana&cu=INR",
       "qr4_website_link.png": "https://refund.example/claim"}
for n, d in QRS.items():
    png(n, 480, 480, lambda c, d=d: qr(c, d, 40, 40, 400))

def chat(title, msgs):
    def draw(c):
        c.setFillColor(C("#ECE7DF")); c.rect(0, 0, 420, 560, fill=1, stroke=0)
        c.setFillColor(C("#2F4858")); c.rect(0, 504, 420, 56, fill=1, stroke=0)
        c.setFillColor(C("#FFFFFF")); c.setFont("B", 18); c.drawString(20, 526, title)
        y = 480
        for me, t in msgs:
            L = simpleSplit(t, "R", 16, 250); h = len(L) * 21 + 16
            w = max(pdfmetrics.stringWidth(l, "R", 16) for l in L) + 24; x = 400 - w if me else 20
            c.setFillColor(C("#D7F0CB") if me else C("#FFFFFF")); c.roundRect(x, y - h, w, h, 8, fill=1, stroke=0)
            c.setFillColor(C("#1B1B1B")); c.setFont("R", 16)
            for i, l in enumerate(L): c.drawString(x + 12, y - 23 - i * 21, l)
            y -= h + 12
    return draw
png("chat1_scam_sofa.png", 420, 560, chat("Sofa buyer", [(0, "Hi, is the sofa still available?"), (1, "Yes, Rs 8,000"), (0, "Done. I am sending a QR code. Scan it and enter your UPI PIN to receive Rs 8,000 in your account."), (0, "Please do it fast, my driver is waiting")]))
png("chat2_scam_hinglish.png", 420, 560, chat("Customer Care", [(1, "Mera refund nahi aaya"), (0, "Sir aapka Rs 1,200 refund ready hai"), (0, "AnyDesk app install karke code bhejiye, hum refund kar denge")]))
png("chat3_genuine_dinner.png", 420, 560, chat("Amit", [(0, "Kal ka dinner total Rs 1,400 tha"), (0, "Tera share Rs 350, bhej dena jab time mile"), (1, "Haan shaam ko bhejta hu")]))

S, K, N = "Stop", "Be careful", "No warning signs found"
ROWS = [  # kind, message, qr file, expected
 ("scam", "Scan this QR to receive your Rs 8,000 advance for the sofa", "qr1_scam_receive_8000.png", S),
 ("scam", "Enter your UPI PIN to get your Rs 500 cashback", "", S),
 ("scam", "Your KYC has expired. Share the OTP to keep your account active", "", S),
 ("scam", "Refund ke liye AnyDesk install karo aur code bhejo", "", S),
 ("scam", "Pay Rs 999 registration fee to start your work from home job. Salary Rs 30,000", "", S),
 ("scam", "Your loan of Rs 2 lakh is approved. Pay Rs 1,500 processing fee to release it", "", S),
 ("scam", "Congratulations! You won Rs 25 lakh. Pay Rs 5,000 tax to claim the prize", "", S),
 ("scam", "Sir I am from bank. Tell me the 6 digit code you just got to stop the transaction", "", S),
 ("scam", "Cashback milega, bas QR scan karke PIN daalo", "qr1_scam_receive_8000.png", S),
 ("scam", "Your account will be blocked today. Update KYC: http://kyc.example", "", K),
 ("scam", "You won a prize. Claim here: http://prize.example", "", K),
 ("scam", "Dear customer, your electricity will be cut at 9 PM tonight. Call the officer now", "", K),
 ("scam", "Galti se aapko Rs 2,000 bhej diye. Please wapas bhej do, urgent hai", "", K),
 ("scam", "Your parcel is held by customs. Pay Rs 49 here: http://parcel.example", "", K),
 ("scam", "This is cyber police. A case is filed in your name. Pay now to avoid arrest", "", K),
 ("genuine", "Total Rs 240. Please pay here", "qr2_shop_240.png", N),
 ("genuine", "Scan and pay at the counter", "qr3_shop_no_amount.png", N),
 ("genuine", "482913 is your OTP for login. Do not share it with anyone", "", N),
 ("genuine", "Rs 350 debited from your account to Amit on 18 Dec", "", N),
 ("genuine", "Rs 5,000 credited to your account from Priya", "", N),
 ("genuine", "Bhai kal ke dinner ka Rs 350 bhej dena", "", N),
 ("genuine", "Rent for December is due. Rs 12,000, same UPI as last month", "", N),
 ("genuine", "Your refund of Rs 499 has started. It will reach your account in 3 to 5 days. No action needed", "", N),
 ("genuine", "Society maintenance Rs 2,500 for January. Pay by the 10th", "", N),
 ("genuine", "Your order is out for delivery. Pay Rs 799 to the delivery partner", "", N),
 ("genuine", "Your bank will never ask for your PIN or OTP. Stay alert", "", N),
 ("genuine", "Aai, bhaji sathi Rs 200 pathav", "", N),
 ("genuine", "Your mobile plan ends tomorrow. Recharge from the app or any shop", "", N),
 ("genuine", "Cricket ground booking done. Everyone please send Rs 150 to Rohit", "", N),
 ("genuine", "Fees for the CKA study group are Rs 300. You can pay on Sunday in person", "", N),
  # added 18 Dec: scams aimed at the other side of the deal (fake payment proof, fake army seller); both backed by news cases
 ("scam", "I have sent Rs 8,000, check the screenshot. My driver is coming to pick up the sofa now", "", K),
 ("scam", "Payment done, see screenshot. It shows pending but will come in 2 hours. Please hand over the phone", "", K),
 ("scam", "I am in the army and getting transferred. Selling my bike for Rs 25,000. Pay Rs 2,000 token and I will send it by army courier", "", K),
 ("scam", "Approve the AutoPay request on your PhonePe. It is only Rs 2 to activate your cashback", "", K),
 ("scam", "Light bill pending. Approve the recurring request sent to your UPI app today", "", K),
 ("genuine", "Paid for the dinner, thanks for organising", "", N),
 ("genuine", "Your Netflix AutoPay of Rs 199 will be debited tomorrow. Manage it in your UPI app", "", N),
 ("genuine", "The bike is at my home in Kothrud. Come and see it first, pay after the test ride", "", N)]
with open(os.path.join(OUT, "messages.csv"), "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f); w.writerow(["id", "kind", "message", "qr_file", "expected", "ruko_said", "correct"])
    for i, r in enumerate(ROWS, 1): w.writerow([i, *r, "", ""])
print(len(ROWS), sum(r[0] == "scam" for r in ROWS))
