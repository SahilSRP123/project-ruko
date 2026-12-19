"""Printable A4 demo cards for the Ruko pitch. Usage: python3 scripts/make_demo_cards.py [LIVE_URL]
All QR codes use made-up @testbank UPI IDs."""
import sys
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas
from reportlab.graphics.barcode.qr import QrCodeWidget
from reportlab.graphics.shapes import Drawing
from reportlab.graphics import renderPDF

URL = sys.argv[1] if len(sys.argv) > 1 else ""
OUT = "/Users/sahil/Desktop/Ruko/private/DEMO_CARDS.pdf"
W, H = A4
c = canvas.Canvas(OUT, pagesize=A4)

def qr(data, x, y, size):
    w = QrCodeWidget(data); b = w.getBounds()
    d = Drawing(size, size, transform=[size / (b[2] - b[0]), 0, 0, size / (b[3] - b[1]), 0, 0]); d.add(w)
    renderPDF.draw(d, c, x, y)

c.setFont("Helvetica-Bold", 22); c.drawString(15 * mm, H - 20 * mm, "Ruko demo cards")
c.setFont("Helvetica", 10)
c.drawString(15 * mm, H - 27 * mm, "Open Ruko, tap Camera (or Upload) and point at a card.")
c.drawString(15 * mm, H - 32 * mm, "All UPI IDs are made up (@testbank). Do not pay any of these.")
if URL:
    c.setFont("Helvetica", 9); c.drawString(15 * mm, H - 38 * mm, "Scan the QR on the right to open Ruko: " + URL)
if URL:
    qr(URL, W - 45 * mm, H - 42 * mm, 30 * mm)
    c.setFont("Helvetica-Bold", 9); c.drawCentredString(W - 30 * mm, H - 46 * mm, "Open Ruko")

cards = [
    ("1. Sofa buyer's chat", "image", "/Users/sahil/Desktop/Ruko/test_data/chat4_scam_sofa_with_qr.png",
     "Expect: STOP (rule 1)", "Chat says 'receive Rs 8,000'; the QR takes Rs 8,000."),
    ("2. 'Refund desk' QR", "qr", "upi://pay?pa=refund.desk@testbank&pn=Bank%20Refund%20Desk&am=1&tn=Cashback%20received&cu=INR",
     "Expect: STOP (Q2), no AI, ~0.1 s", "Note says 'Cashback received' on a QR that debits you."),
    ("3. AutoPay QR", "qr", "upi://mandate?pa=sub.demo@testbank&pn=Demo%20Plan&am=499&mn=Plan&recur=MONTHLY&cu=INR",
     "Expect: STOP (Q1), no AI", "One scan sets up Rs 499 every month, from a person."),
    ("4. Kirana shop QR", "qr", "upi://pay?pa=shop.demo@testbank&pn=Sai%20Kirana&am=240&mc=5411&cu=INR",
     "Expect: NO WARNING SIGNS FOUND", "Merchant code 5411, Rs 240. Never says 'safe'."),
]
cw, ch = 88 * mm, 112 * mm
pos = [(15 * mm, H - 55 * mm - ch), (W - 15 * mm - cw, H - 55 * mm - ch),
       (15 * mm, H - 60 * mm - 2 * ch), (W - 15 * mm - cw, H - 60 * mm - 2 * ch)]
for (title, kind, data, expect, why), (x, y) in zip(cards, pos):
    c.setLineWidth(1.2); c.roundRect(x, y, cw, ch, 4 * mm)
    c.setFont("Helvetica-Bold", 14); c.drawString(x + 5 * mm, y + ch - 9 * mm, title)
    if kind == "qr":
        qr(data, x + (cw - 62 * mm) / 2, y + 24 * mm, 62 * mm)
    else:
        ih = 76 * mm; iw = ih * 420 / 560
        c.drawImage(data, x + (cw - iw) / 2, y + 22 * mm, iw, ih)
    c.setFont("Helvetica-Bold", 10.5); c.drawString(x + 5 * mm, y + 14 * mm, expect)
    c.setFont("Helvetica", 9); c.drawString(x + 5 * mm, y + 8.5 * mm, why)
    c.setFont("Helvetica-Oblique", 7.5); c.drawString(x + 5 * mm, y + 3.5 * mm, "DEMO · made-up test QR · do not pay")
c.showPage(); c.save(); print(OUT)
