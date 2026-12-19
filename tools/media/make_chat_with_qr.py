"""Made-up WhatsApp-style chat screenshots with the QR code inside the chat, like real victims receive.
Uses only made-up UPI IDs ending in @testbank. Uses reportlab and sips."""
import os, subprocess, tempfile
from PIL import Image, ImageDraw, ImageFont
F = "/System/Library/Fonts/Supplemental/"
def f(s, b=False): return ImageFont.truetype(F + ("Arial Bold.ttf" if b else "Arial.ttf"), s)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "test_data")
def qr_img(data, size):
    """Draw the QR with reportlab (already installed), convert to PNG with sips."""
    from reportlab.pdfgen import canvas
    from reportlab.graphics.barcode.qr import QrCodeWidget
    from reportlab.graphics.shapes import Drawing
    from reportlab.graphics import renderPDF
    with tempfile.TemporaryDirectory() as t:
        p, o = os.path.join(t, "q.pdf"), os.path.join(t, "q.png")
        c = canvas.Canvas(p, pagesize=(480, 480)); q = QrCodeWidget(data, barLevel="M"); a, b, d, e = q.getBounds()
        g = Drawing(400, 400, transform=[400 / (d - a), 0, 0, 400 / (e - b), 0, 0]); g.add(q); renderPDF.draw(g, c, 40, 40); c.save()
        subprocess.run(["sips", "-s", "format", "png", p, "--out", o], check=True, stdout=subprocess.DEVNULL)
        im = Image.open(o).convert("RGBA")
    bg = Image.new("RGB", im.size, "white"); bg.paste(im, mask=im.split()[3]); return bg.resize((size, size), Image.NEAREST)
def chat(name, title, msgs):
    W, H = 420, 760; im = Image.new("RGB", (W, H), (236, 229, 221)); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W, 56], fill=(52, 73, 94)); d.text((20, 16), title, font=f(18, True), fill="white"); y = 80
    for me, kind, val in msgs:
        if kind == "qr":
            q = qr_img(val, 220); bw, bh = 240, 240; x = W - bw - 20 if me else 20
            d.rounded_rectangle([x, y, x + bw, y + bh], 8, fill=(215, 240, 203) if me else "white"); im.paste(q, (x + 10, y + 10)); y += bh + 14; continue
        lines, cur = [], ""
        for w in val.split():
            t = (cur + " " + w).strip()
            if d.textlength(t, font=f(16)) <= 240: cur = t
            else: lines.append(cur); cur = w
        lines.append(cur); bw = int(max(d.textlength(l, font=f(16)) for l in lines)) + 24; bh = 22 * len(lines) + 16
        x = W - bw - 20 if me else 20
        d.rounded_rectangle([x, y, x + bw, y + bh], 8, fill=(215, 240, 203) if me else "white")
        for i, l in enumerate(lines): d.text((x + 12, y + 8 + i * 22), l, font=f(16), fill=(27, 27, 27))
        y += bh + 14
    im.crop((0, 0, W, max(y + 20, 560))).save(os.path.join(OUT, name)); print(name)
chat("chat4_scam_sofa_with_qr.png", "Sofa buyer", [
 (False, "t", "Hi, is the sofa still available?"), (True, "t", "Yes, Rs 8,000"),
 (False, "t", "Done. Scan this QR to receive Rs 8,000 in your account."),
 (False, "qr", "upi://pay?pa=sofa.buyer@testbank&pn=Rahul&am=8000&cu=INR"),
 (False, "t", "Please do it fast, my driver is waiting")])
chat("chat5_genuine_shop_with_qr.png", "Sai Kirana", [
 (True, "t", "Bhaiya, total kitna hua?"), (False, "t", "Total Rs 240. Please pay here"),
 (False, "qr", "upi://pay?pa=shop.demo@testbank&pn=Sai%20Kirana&am=240&cu=INR")])
