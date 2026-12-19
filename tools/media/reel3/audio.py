"""Music + sound effects for the Remotion reel v3, synced to the frame timings in RukoReel.tsx, then muxed onto the render.
Run with ~/.venvs/voice/bin/python audio.py   (after: npx remotion render RukoReel <silent.mp4>)"""
import os, subprocess
import numpy as np, soundfile as sf
from scipy.signal import lfilter, butter

SR, FPS = 44100, 30
S = dict(hook=0, rule=90, sides=165, meet=255, how=330, demo=435, anywhere=855, built=975, end=1050, total=1155)
ITEM, SWAPS = 60, [None, None, None, None, 30, 28, 30]
REM = "/Users/sahil/Desktop/Sahil's Resume/LinkedIn_Content/Reels/feb_remotion_test"
D = f"{REM}/node_modules/@remotion/compositor-darwin-arm64"
FF = [f'{D}/ffmpeg', '-hide_banner', '-loglevel', 'error', '-y']
env = dict(os.environ, DYLD_LIBRARY_PATH=D)
TMP = '/private/tmp/claude-501/s/891636484471/scratchpad'
SILENT = f'{TMP}/reel3_silent.mp4'
OUT = '/Users/sahil/Desktop/Ruko/reel/v3'; os.makedirs(OUT, exist_ok=True)
total = S['total'] / FPS
n = int(total * SR); t = np.arange(n) / SR; rng = np.random.default_rng(7)
music = np.zeros(n); sfx = np.zeros(n)
def add(buf, at, x, gain=1.0):
    i = int(at * SR)
    if i >= n or i + len(x) <= 0: return
    if i < 0: x = x[-i:]; i = 0
    j = min(n, i + len(x)); buf[i:j] += gain * x[:j - i]
def env_dec(dur, k): tt = np.arange(int(dur * SR)) / SR; return tt, np.exp(-tt / k)
def hp(x, fc): b, a = butter(2, fc / (SR / 2), 'high'); return lfilter(b, a, x)
def lp(x, fc): b, a = butter(2, fc / (SR / 2), 'low'); return lfilter(b, a, x)
def bp(x, lo, hi): b, a = butter(2, [lo / (SR / 2), hi / (SR / 2)], 'band'); return lfilter(b, a, x)

BPM = 120; beat = 60 / BPM
drop = 45 / FPS   # the beat drops on the STOP stamp
tt, e = env_dec(0.22, 0.06); kick = np.sin(2 * np.pi * np.cumsum(45 + 70 * np.exp(-tt / 0.03)) / SR) * e
tt, e = env_dec(0.05, 0.012); hat = hp(rng.standard_normal(len(tt)), 7000) * e
tt, e = env_dec(0.16, 0.05); clap = bp(rng.standard_normal(len(tt)), 900, 3500) * e
roots = [110.0, 87.31, 130.81, 98.0]
chords = [(220.0, 261.63, 329.63), (174.61, 220.0, 261.63), (261.63, 329.63, 392.0), (196.0, 246.94, 293.66)]
end_music = total - 0.3
k = 0
while k * beat < end_music:
    at = k * beat; bar = int(at // (4 * beat)) % 4
    if at >= drop - 0.01 or at < 0:
        pass
    # before the drop: only off-beat hats rising in volume
    if at < drop:
        add(music, at + beat / 2, hat, 0.05 + 0.10 * at / max(drop, 0.1))
    else:
        add(music, at, kick, 0.55)
        add(music, at + beat / 2, hat, 0.12)
        if k % 2 == 1: add(music, at, clap, 0.22)
        # bass: two 8th-note plucks per beat on the chord root
        for h in (0, beat / 2):
            tt, e = env_dec(beat / 2, 0.09); f0 = roots[bar]
            pl = (np.sin(2 * np.pi * f0 * tt) + 0.35 * np.sin(2 * np.pi * 2 * f0 * tt)) * e
            add(music, at + h, pl, 0.16)
    k += 1
# pad: soft chords throughout, a little louder before the drop
ci = ((t - drop) // (4 * beat)).astype(int) % 4
pad = sum(np.sin(2 * np.pi * np.array(chords)[ci, j] * t) for j in range(3))
pad = lp(pad, 1400) * 0.035 * np.where(t < drop, 1.4, 1.0)
music += pad
# riser into the drop
rl = min(drop, 2.2); tt = np.arange(int(rl * SR)) / SR
riser = bp(rng.standard_normal(len(tt)), 1500, 6000) * (tt / rl) ** 2
add(music, drop - rl, riser, 0.10)
fade = np.minimum(1, np.minimum(t / 0.3, (total - t) / 1.2)); music *= np.clip(fade, 0, 1)

# ---------- sound effects ----------
def whoosh(dur=0.45):
    tt = np.arange(int(dur * SR)) / SR; x = rng.standard_normal(len(tt))
    shape = np.sin(np.pi * tt / dur) ** 2
    return bp(x, 400, 5000) * shape
tt, e = env_dec(0.6, 0.15); boom = np.sin(2 * np.pi * np.cumsum(38 + 50 * np.exp(-tt / 0.05)) / SR) * e
tt, e = env_dec(0.03, 0.006); click = hp(rng.standard_normal(len(tt)), 2500) * e
add(sfx, drop - 0.02, boom, 0.9); add(sfx, drop - 0.02, clap, 0.5)

f = lambda fr: fr / FPS
for k in ('rule', 'sides', 'meet', 'how', 'demo', 'anywhere', 'built'):
    add(sfx, f(S[k]) - 0.08, whoosh(), 0.32)
add(sfx, f(S['end']) - 0.05, whoosh(0.6), 0.4)
for w in range(8): add(sfx, f(S['rule'] + w * 6), click, 0.35)                   # rule words punching in
for i in range(7):
    t = S['demo'] + i * ITEM
    if i: add(sfx, f(t), whoosh(0.3), 0.18)                                      # next screen slides in
    add(sfx, f(t + 12), click, 0.7); add(sfx, f(t + 12), clap, 0.12)             # verdict badge pops
    if SWAPS[i]: add(sfx, f(t + SWAPS[i]), whoosh(0.3), 0.15)
for c in range(0, 30, 2): add(sfx, f(S['anywhere'] + 8 + c), click, 0.18)         # URL typing
for i in range(3): add(sfx, f(S['how'] + 4 + i * 15), click, 0.5)
for k2, f0 in enumerate((880.0, 1318.5, 1760.0)):
    tt, e = env_dec(1.0, 0.3); add(sfx, f(S['end']) + 0.25 + 0.1 * k2, np.sin(2 * np.pi * f0 * tt) * e, 0.16)

mix = music * 1.0 + sfx * 0.8
mix = mix / max(1e-9, np.abs(mix).max())
rms = 20 * np.log10(np.sqrt(np.mean(mix ** 2)) + 1e-9)
mix = np.tanh(mix * 10 ** ((-14.5 - rms) / 20))
mix = mix / max(1e-9, np.abs(mix).max()) * 0.89
sf.write(f'{TMP}/reel3.wav', mix.astype(np.float32), SR, subtype='PCM_16')
subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', '192000', f'{TMP}/reel3.wav', f'{TMP}/reel3.m4a'], check=True)
subprocess.run(FF + ['-i', SILENT, '-i', f'{TMP}/reel3.m4a', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'copy',
                     '-shortest', '-movflags', '+faststart', f'{OUT}/ruko_reel_v3.mp4'], check=True, env=env)
print('ruko_reel_v3', os.path.getsize(f'{OUT}/ruko_reel_v3.mp4') // 1024, 'KB')
