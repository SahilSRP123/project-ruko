"""Draws docs/stages_flowchart.png: Ruko's 3 build stages, which steps use Gemini and which are plain code."""
import os
from PIL import Image, ImageDraw, ImageFont
F = "/System/Library/Fonts/Supplemental/"
def f(s, b=False): return ImageFont.truetype(F + ("Arial Bold.ttf" if b else "Arial.ttf"), s)
PAD, CW, GAP = 70, 720, 60; W = PAD * 2 + CW * 3 + GAP * 2
INK, MUTE = (27, 27, 27), (95, 95, 95)
AI = ((238, 232, 251), (107, 79, 187)); CODE = ((241, 243, 245), (90, 100, 114)); IN = ((255, 255, 255), (150, 156, 165))
RES = {"STOP": (179, 38, 30), "BE CAREFUL": (176, 112, 0), "COULD NOT CHECK": (110, 110, 110), "NO WARNING SIGNS FOUND": (37, 99, 160),
       "NOT CONFIRMED YET": (110, 110, 110), "MATCHES YOUR BANK": (22, 120, 80)}
im = Image.new("RGB", (W, 2600), "white"); d = ImageDraw.Draw(im)
def wrap(t, font, w):
    out, cur = [], ""
    for word in t.split():
        x = (cur + " " + word).strip()
        if d.textlength(x, font=font) <= w or not cur: cur = x
        else: out.append(cur); cur = word
    return out + [cur]
def arrow(x, y1, y2):
    d.line([x, y1, x, y2 - 14], fill=MUTE, width=4); d.polygon([(x - 12, y2 - 16), (x + 12, y2 - 16), (x, y2)], fill=MUTE)
def box(x, y, w, text, kind, tag=None):
    fill, edge = kind; lines = wrap(text, f(28), w - 50); top = 22 + (40 if tag else 0); h = top + 38 * len(lines) + 20
    d.rounded_rectangle([x, y, x + w, y + h], 16, fill=fill, outline=edge, width=3)
    if tag: d.text((x + 24, y + 18), tag, font=f(24, True), fill=edge)
    for i, l in enumerate(lines): d.text((x + 24, y + top + i * 38), l, font=f(28), fill=INK)
    return y + h
def chips(x, y, w, names):
    cw = (w - 16) // 2; ys = y
    for i, n in enumerate(names):
        cx, cy = x + (i % 2) * (cw + 16), y + (i // 2) * 76
        d.rounded_rectangle([cx, cy, cx + cw, cy + 62], 12, fill=RES[n])
        t = n if d.textlength(n, font=f(24, True)) < cw - 20 else n.replace("NO WARNING SIGNS FOUND", "NO WARNING SIGNS")
        d.text((cx + cw // 2, cy + 31), t, font=f(24, True), fill="white", anchor="mm")
    return y + ((len(names) + 1) // 2) * 76 - 14
def note(x, y, w, text, bold=False):
    for l in wrap(text, f(26, bold), w): d.text((x, y), l, font=f(26, bold), fill=MUTE if not bold else INK); y += 36
    return y
y = PAD
d.text((PAD, y), "Ruko: how it works, in 3 stages", font=f(60, True), fill=INK); y += 84
d.text((PAD, y), "Build order on the day is the same as this order. Each stage starts only when the one before it works.", font=f(30), fill=MUTE); y += 60
lx = PAD
for kind, label in ((AI, "Gemini (AI): reads and explains"), (CODE, "Code: decides, same answer every time"), (IN, "What the user gives")):
    d.rounded_rectangle([lx, y, lx + 40, y + 40], 8, fill=kind[0], outline=kind[1], width=3); d.text((lx + 54, y + 4), label, font=f(28), fill=INK)
    lx += 70 + d.textlength(label, font=f(28)) + 40
y += 80; top = y; bottoms = []
STAGES = [
 ("STAGE 1", "Before you pay", "Saturday, live on Cloud Run by 2 PM"),
 ("STAGE 2", "Did they really pay?", "Saturday afternoon to night"),
 ("STAGE 3", "Help, reach, proof", "Sunday: submit by 6 PM"),
]
for i, (num, title, when) in enumerate(STAGES):
    x = PAD + i * (CW + GAP); yy = top
    d.rounded_rectangle([x, yy, x + CW, yy + 140], 18, fill=INK); d.text((x + 28, yy + 20), num, font=f(26, True), fill=(200, 200, 200))
    d.text((x + 28, yy + 52), title, font=f(42, True), fill="white"); d.text((x + 28, yy + 102), when, font=f(24), fill=(200, 200, 200)); yy += 140
    def step(text, kind, tag=None):
        global_y = yy + 18; arrow(x + CW // 2, yy, yy + 40); return box(x, yy + 40, CW, text, kind, tag)
    if i == 0:
        yy = step("A UPI QR, a chat screenshot or a pasted message", IN, "YOU GIVE")
        arrow(x + CW // 2, yy, yy + 40); yy += 40; hw = (CW - 20) // 2
        b1 = box(x, yy, hw, "Decode the QR (jsQR)", CODE, "CODE"); b2 = box(x + hw + 20, yy, hw, "Read the message: who asks, amount, PIN, OTP, link", AI, "GEMINI"); yy = max(b1, b2)
        yy = step("13 fixed rules: QR \"to receive\", PIN or OTP asked, \"payment done\" in chat, advance before seeing, AutoPay request, threats", CODE, "CODE")
        arrow(x + CW // 2, yy, yy + 40); yy = chips(x, yy + 40, CW, ["STOP", "BE CAREFUL", "COULD NOT CHECK", "NO WARNING SIGNS FOUND"])
        yy = step("Explain why in English, Hindi or Marathi. It cannot change the result.", AI, "GEMINI")
        yy = step("What the web says: scam reports about a link or company, with sources. Never changes the result.", AI, "GEMINI + GOOGLE SEARCH")
        yy = note(x, yy + 20, CW, "Never says \"safe\". Always shows: Already paid? Call 1930.", True)
    elif i == 1:
        yy = step("Saved once, on your phone only: your UPI ID, your name, last 4 digits of your account", IN, "YOUR DETAILS")
        yy = step("Their payment screenshot, plus your own bank SMS and what they said (both optional)", IN, "YOU GIVE")
        yy = step("Read the screenshot: status, amount, paid to (UPI ID and name), date, 12-digit reference. Read your bank SMS.", AI, "GEMINI")
        yy = step("12 checks: paid to you? completed? right amount? today? in your bank SMS? \"glitch, will come later\"?", CODE, "CODE")
        arrow(x + CW // 2, yy, yy + 40); yy = chips(x, yy + 40, CW, ["STOP", "BE CAREFUL", "NOT CONFIRMED YET", "MATCHES YOUR BANK"])
        yy = note(x, yy + 20, CW, "Shows \"5 of 6 checks passed\". Never says a screenshot is genuine: only your bank counts.", True)
    else:
        yy = step("Run 38 test messages and 9 payment cases. Count scams caught and genuine ones wrongly stopped.", CODE, "TEST")
        yy = step("\"I already paid\": Gemini reads your payment proof and writes the complaint. Call 1930, report at cybercrime.gov.in.", AI, "GEMINI")
        yy = step("Read the result aloud in Hindi or Marathi. Voice notes and call recordings as input.", AI, "GEMINI VOICE")
        yy = step("Share to Ruko: tap Share on a WhatsApp message or screenshot on Android, pick Ruko", IN, "INSTALLABLE APP")
        yy = step("Submit: live link, GitHub repo, architecture, real test numbers, 1-minute demo", CODE, "SUBMIT")
    bottoms.append(yy)
y = max(bottoms) + 60
d.rounded_rectangle([PAD, y, W - PAD, y + 260], 18, fill=(250, 250, 250), outline=(200, 204, 210), width=3, )
d.text((PAD + 32, y + 24), "NEXT: in the pitch only, not built at the sprint", font=f(30, True), fill=MUTE)
for j, t in enumerate(["WhatsApp bot: buyers and sellers just forward the message or screenshot.",
                       "AI suggests new rules from real reports. A person approves, tests run, then they go live.",
                       "With a regulated bank partner and your consent (Account Aggregator), confirm the credit directly instead of reading an SMS."]):
    d.text((PAD + 32, y + 78 + j * 56), "•  " + t, font=f(30), fill=INK)
y += 260 + PAD
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "docs", "stages_flowchart.png")
im.crop((0, 0, W, y)).save(out); print(os.path.abspath(out), W, y)
