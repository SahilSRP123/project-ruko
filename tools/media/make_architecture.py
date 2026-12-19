import math
from PIL import Image, ImageDraw, ImageFont
W, H = 2400, 1420
im = Image.new("RGB", (W, H), "white"); d = ImageDraw.Draw(im)
F = "/System/Library/Fonts/Supplemental/Arial.ttf"; FB = "/System/Library/Fonts/Supplemental/Arial Bold.ttf"
f = lambda s, b=False: ImageFont.truetype(FB if b else F, s)
INK, MUTED, RED, AMBER, BLUE, GREEN = "#111111", "#555555", "#c62828", "#b26a00", "#1565c0", "#2e7d32"
BW, BH = 640, 400
COLS = [60, 880, 1700]; ROWS = [210, 720]

def box(c, r, title, where, lines, color):
    x, y = COLS[c], ROWS[r]
    d.rounded_rectangle([x, y, x + BW, y + BH], 18, fill="white", outline=color, width=5)
    d.text((x + 24, y + 18), title, font=f(32, True), fill=color)
    d.text((x + 24, y + 62), where, font=f(22, True), fill=MUTED)
    for i, ln in enumerate(lines):
        d.text((x + 24, y + 108 + i * 38), ln, font=f(25), fill=INK)

def arrow(p1, p2, label="", lx=0, ly=-36):
    (x1, y1), (x2, y2) = p1, p2
    d.line([x1, y1, x2, y2], fill=INK, width=5)
    a = math.atan2(y2 - y1, x2 - x1); L = 22
    d.polygon([(x2, y2), (x2 - L*math.cos(a-0.4), y2 - L*math.sin(a-0.4)), (x2 - L*math.cos(a+0.4), y2 - L*math.sin(a+0.4))], fill=INK)
    if label:
        for i, part in enumerate(label.split("\n")):
            d.text(((x1+x2)/2 + lx, (y1+y2)/2 + ly + i * 28), part, font=f(23, True), fill=MUTED)

d.text((70, 40), "Ruko — architecture", font=f(54, True), fill=INK)
d.text((70, 115), "Gemini reads.  Fixed rules in code decide.  Gemini explains.  The verdict never comes from the model.", font=f(30), fill=MUTED)

box(0, 0, "1. Input", "PHONE", ["Camera / Upload / Paste", "Share to Ruko (Android share sheet)", "Try an example", "Other apps: /api/v1/qr + /api/v1/check"], INK)
box(0, 1, "2. QR X-ray", "PHONE · jsQR, no AI", ["Decodes the QR on the phone", "Type: pay / AutoPay mandate / website", "Payee UPI, name, amount, note,", "merchant code, signature", "No UPI QR can give you money"], BLUE)
box(1, 0, "3. Gemini reads", "CLOUD RUN · /api/analyze-message", ["gemini-4-neon, structured JSON", "Facts only: claims receive or pay? asks", "PIN / OTP? threat? link? AutoPay?", "Message text treated as untrusted data", "15 s timeout -> gemini-3.5-flash-lite"], GREEN)
box(1, 1, "4. Fixed rules decide", "PHONE + API · src/lib/rules.ts v1.4", ["18 rules: Q1-Q5 (QR) + 1-13 (message)", "STOP rules checked first, always win", "Gemini failed -> COULD NOT CHECK THIS", "STOP / BE CAREFUL / COULD NOT", "CHECK THIS / NO WARNING SIGNS FOUND"], RED)
box(2, 0, "5. Gemini explains", "CLOUD RUN · /api/explain-result", ["2 short sentences in English,", "Hindi or Marathi", "Gets verdict + evidence only", "Cannot change the verdict", "'safe' wording filtered out"], GREEN)
box(2, 1, "6. Result + what to do now", "PHONE", ["STOP -> Report on Chakshu", "BE CAREFUL -> check UPI ID on","cybercrime.gov.in", "Already paid -> 1930 + complaint built", "on the phone; name/mobile/bank never sent"], AMBER)

cx = lambda c: COLS[c] + BW // 2
arrow((cx(0), ROWS[0] + BH), (cx(0), ROWS[1]), "QR image", 16, -18)
arrow((COLS[0] + BW, ROWS[0] + BH // 2), (COLS[1], ROWS[0] + BH // 2), "message /\nscreenshot", -60, -70)
arrow((cx(1), ROWS[0] + BH), (cx(1), ROWS[1]), "facts (JSON)", 16, -18)
arrow((COLS[0] + BW, ROWS[1] + BH // 2), (COLS[1], ROWS[1] + BH // 2), "QR fields", -55, -40)
arrow((COLS[1] + BW, ROWS[1] + BH // 2), (COLS[2], ROWS[1] + BH // 2), "verdict", -40, -40)
arrow((COLS[1] + BW, ROWS[1] + 60), (COLS[2], ROWS[0] + BH - 60), "verdict +\nevidence", 22, -20)
arrow((cx(2), ROWS[0] + BH), (cx(2), ROWS[1]), "explanation", 16, -18)

y = 1170
d.rounded_rectangle([70, y, 2340, y + 90], 16, fill="#fafafa", outline="#9e9e9e", width=3)
d.text((95, y + 12), "Quality gate: 25 rule unit tests + scripts/eval.ts (57 made-up cases through the real pipeline).", font=f(26, True), fill=INK)
d.text((95, y + 50), "Last run: 33/33 scams caught · 0/24 genuine flagged · prompt injection never gave an all-clear · same result 5/5", font=f(24), fill=INK)
d.text((70, 1290), "One Cloud Run service (Node + Express) serves the app and APIs · nothing stored · API key only on the server · 30 requests/min per IP", font=f(24), fill=MUTED)
d.text((70, 1330), "Built with Google AI Studio · Gemini 4 Neon · Cloud Run.  Ruko never says a payment is safe.  Already paid a scammer in India? Call 1930.", font=f(24, True), fill=RED)
im.save("/Users/sahil/Desktop/Ruko/app/docs/architecture.png"); print("ok")
