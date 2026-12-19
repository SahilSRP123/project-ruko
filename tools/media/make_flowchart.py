"""Draws docs/flowchart.pdf: how Ruko works, before and after a payment."""
import os
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor as C
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
F = "/System/Library/Fonts/Supplemental/"
pdfmetrics.registerFont(TTFont("R", F + "Arial.ttf")); pdfmetrics.registerFont(TTFont("B", F + "Arial Bold.ttf"))
W, H = 1000, 1390
INK, MUTE, LINE = C("#1B1B1B"), C("#555B66"), C("#8A93A3")
out = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "docs", "flowchart.pdf")
c = canvas.Canvas(out, pagesize=(W, H)); c.setTitle("How Ruko works")
def Y(y): return H - y
def box(x, y, w, h, head, lines=(), fill="#FFFFFF", edge="#B9C0CC", col=INK):
    c.setFillColor(C(fill)); c.setStrokeColor(C(edge)); c.setLineWidth(2); c.roundRect(x, Y(y + h), w, h, 10, fill=1, stroke=1)
    ty = y + (h - (22 + 21 * len(lines))) / 2 + 18
    c.setFillColor(col); c.setFont("B", 20); c.drawCentredString(x + w / 2, Y(ty), head)
    c.setFillColor(MUTE); c.setFont("R", 16)
    for i, l in enumerate(lines): c.drawCentredString(x + w / 2, Y(ty + 24 + i * 21), l)
def path(*p):
    c.setStrokeColor(LINE); c.setFillColor(LINE); c.setLineWidth(2.4); q = c.beginPath(); q.moveTo(p[0][0], Y(p[0][1]))
    for x, y in p[1:]: q.lineTo(x, Y(y))
    c.drawPath(q); x, y = p[-1]; t = c.beginPath(); t.moveTo(x, Y(y)); t.lineTo(x - 7, Y(y - 12)); t.lineTo(x + 7, Y(y - 12)); t.close(); c.drawPath(t, fill=1, stroke=0)
def title(y, s, sub=None):
    c.setFillColor(INK); c.setFont("B", 26); c.drawString(50, Y(y), s)
    if sub: c.setFillColor(MUTE); c.setFont("R", 17); c.drawString(50, Y(y + 26), sub)
GEM, CODE = ("#EEF3FE", "#1A56C4"), ("#F3F4F6", "#6B7280")
c.setFillColor(C("#FFFFFF")); c.rect(0, 0, W, H, fill=1, stroke=0)
title(58, "Ruko: before you pay")
c.setFont("R", 16)
for x, (f, e), s in ((640, GEM, "Gemini does this"), (815, CODE, "Code does this")):
    c.setFillColor(C(f)); c.setStrokeColor(C(e)); c.roundRect(x, Y(60), 20, 20, 4, fill=1, stroke=1); c.setFillColor(INK); c.drawString(x + 28, Y(56), s)
path((500, 168), (500, 188), (270, 188), (270, 214)); path((500, 168), (500, 188), (730, 188), (730, 214))
box(300, 92, 400, 76, "Someone sends a payment request")
path((270, 278), (270, 314)); path((730, 278), (730, 314))
box(90, 214, 360, 64, "QR code"); box(550, 214, 360, 64, "Message or screenshot")
path((270, 408), (270, 432), (440, 432), (440, 462)); path((730, 408), (730, 432), (560, 432), (560, 462))
box(90, 314, 360, 94, "Decode the QR", ["Who gets paid, and how much"], *CODE); box(550, 314, 360, 94, "Read the message", ["What it claims, and what it asks for"], *GEM)
xs = [50, 280, 510, 740]
for x in xs: path((500, 556), (500, 582), (x + 105, 582), (x + 105, 612))
box(270, 462, 460, 94, "Compare with fixed rules", ["Example: message says receive, QR says pay"], *CODE)
for x in xs: path((x + 105, 752), (x + 105, 778), (500, 778), (500, 808))
for x, (h, l, f, e) in zip(xs, [("Stop", ["Message and QR don't", "match, or it asks for", "a PIN or OTP"], "#FDECEA", "#B3261E"), ("Be careful", ["Threats, links, fake", "payment proof, or", "advance fees"], "#FFF6E0", "#9A6700"),
    ("No warning signs", ["Nothing found.", "Ruko never says", "\"safe\""], "#EAF6EE", "#1B6E3C"), ("Could not check", ["The image isn't clear,", "or Gemini didn't", "reply"], "#F3F4F6", "#6B7280")]):
    box(x, 612, 210, 140, h, l, f, e, C(e))
path((500, 902), (500, 938)); box(270, 808, 460, 94, "Explain the result", ["English, Hindi or Marathi. Can't change the result."], *GEM)
box(270, 938, 460, 64, "You decide whether to pay")
c.setStrokeColor(C("#D5DAE2")); c.setLineWidth(1.5); c.line(50, Y(1040), W - 50, Y(1040))
title(1086, "Ruko: if you already paid", "Planned for Sunday, after the main check works")
bx = [50, 365, 680]
for x in bx[:2]:
    c.setStrokeColor(LINE); c.setFillColor(LINE); c.setLineWidth(2.4); c.line(x + 270, Y(1205), x + 305, Y(1205)); t = c.beginPath(); t.moveTo(x + 315, Y(1205)); t.lineTo(x + 303, Y(1198)); t.lineTo(x + 303, Y(1212)); t.close(); c.drawPath(t, fill=1, stroke=0)
box(bx[0], 1145, 270, 120, "Add payment screenshot", ["From your UPI app"]); box(bx[1], 1145, 270, 120, "Read the details", ["Amount, time, UPI ID and", "transaction number.", "You can correct them"], *GEM)
box(bx[2], 1145, 270, 120, "Report it", ["Copy the complaint text,", "call 1930, then go to", "cybercrime.gov.in"], "#FDECEA", "#B3261E", C("#B3261E"))
c.setFillColor(MUTE); c.setFont("R", 15); c.drawString(50, Y(1330), "Ruko can miss a scam. It doesn't store what you add, and it can't get money back.")
c.save(); print(out)
