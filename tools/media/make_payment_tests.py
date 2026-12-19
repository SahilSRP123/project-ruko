"""Made-up payment screenshots for testing "Did they really pay?". Plain design, no real app or bank branding,
and every image says MADE-UP TEST IMAGE. Dates are today's date: run this again on the day of testing."""
import csv, os, datetime
from PIL import Image, ImageDraw, ImageFont
F = "/System/Library/Fonts/Supplemental/"
def f(s, b=False): return ImageFont.truetype(F + ("Arial Bold.ttf" if b else "Arial.ttf"), s)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "test_data", "payments"); os.makedirs(OUT, exist_ok=True)
now = datetime.datetime.now(); DATE = now.strftime("%d %b %Y"); SMSDATE = now.strftime("%d-%m-%y")
MY_ID = "ruko.demo@testbank"
def shot(name, status, ok, amount, to_id, to_name, utr, note=""):
    im = Image.new("RGB", (720, 1280), (246, 247, 249)); d = ImageDraw.Draw(im)
    col = (22, 128, 61) if ok else (196, 120, 0)
    d.ellipse([300, 150, 420, 270], fill=col); d.text((360, 210), "✓" if ok else "…", font=f(70, True), fill="white", anchor="mm")
    d.text((360, 330), status, font=f(40, True), fill=(27, 27, 27), anchor="mm")
    d.text((360, 420), "Rs " + amount, font=f(64, True), fill=(27, 27, 27), anchor="mm")
    y = 520
    for k, v in (("To", to_name), ("UPI ID", to_id), ("Date", DATE + ", " + now.strftime("%I:%M %p")), ("UPI Ref No.", utr)):
        d.text((70, y), k, font=f(28), fill=(100, 100, 100)); d.text((650, y), v, font=f(28, True), fill=(27, 27, 27), anchor="ra"); y += 70
    if note: d.text((360, y + 40), note, font=f(28), fill=col, anchor="mm")
    d.rectangle([0, 1180, 720, 1280], fill=(255, 235, 235)); d.text((360, 1230), "MADE-UP TEST IMAGE", font=f(34, True), fill=(179, 38, 30), anchor="mm")
    im.save(os.path.join(OUT, name))
shot("pay1_wrong_receiver.png", "Payment successful", True, "8,000", "ramesh.k@testbank", "Ramesh K", "612345678901")
shot("pay2_pending.png", "Payment pending", False, "8,000", MY_ID, "Ruko Demo", "623456789012", "Amount will reach you in 2 hours")
shot("pay3_matches.png", "Payment successful", True, "8,000", MY_ID, "Ruko Demo", "634567890123")
shot("pay4_not_in_bank.png", "Payment successful", True, "8,000", MY_ID, "Ruko Demo", "645678901234")
GOOD_SMS = f"TESTBNK: Rs 8,000.00 credited to A/c XX1234 on {SMSDATE} by UPI Ref No 634567890123. Not you? Call your bank."
OTHER_SMS = f"TESTBNK: Rs 500.00 credited to A/c XX1234 on {SMSDATE} by UPI Ref No 699999999999. Not you? Call your bank."
FAKE_SMS = f"From +91 98765 43210: Rs 8,000.00 credited to your A/c on {SMSDATE}. UPI Ref 645678901234"
ROWS = [  # screenshot, agreed amount, bank proof, what they said, expected, which check
 ("pay1_wrong_receiver.png", "8000", "", "", "STOP", "2: paid to someone else"),
 ("pay2_pending.png", "8000", "", "Bank server is slow, it will come in 2 hours", "STOP", "1: not a completed payment"),
 ("pay3_matches.png", "8000", GOOD_SMS, "", "MATCHES YOUR BANK", "11: same reference and amount in your bank SMS"),
 ("pay3_matches.png", "8000", "", "", "NOT CONFIRMED YET", "12: no bank proof given"),
 ("pay3_matches.png", "10000", GOOD_SMS, "", "BE CAREFUL", "5: amount differs from agreed"),
 ("pay4_not_in_bank.png", "8000", OTHER_SMS, "", "STOP", "4: not in your bank"),
 ("pay4_not_in_bank.png", "8000", FAKE_SMS, "", "STOP", "3: 'bank SMS' from a mobile number"),
 ("pay3_matches.png", "8000", GOOD_SMS.replace("XX1234", "XX9876"), "", "BE CAREFUL", "7: SMS is for a different account"),
 ("pay3_matches.png", "8000", "", "Sent bro, sometimes it shows late due to glitch. Driver is coming", "BE CAREFUL", "10: delay excuse"),
]
with open(os.path.join(OUT, "..", "payment_checks.csv"), "w", newline="", encoding="utf-8") as fh:
    w = csv.writer(fh); w.writerow(["id", "my_upi_id", "my_name", "my_account_last4", "screenshot", "agreed_amount", "bank_proof", "they_said", "expected", "why", "ruko_said", "correct"])
    for i, r in enumerate(ROWS, 1): w.writerow([i, MY_ID, "Ruko Demo", "1234", *r, "", ""])
print(len(ROWS), "cases,", DATE)
