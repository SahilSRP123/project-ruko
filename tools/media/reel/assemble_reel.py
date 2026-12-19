"""Assemble the 9:16 Ruko reel in two versions from one take.
Run with ~/.venvs/voice/bin/python.  Outputs in ~/Desktop/Ruko/reel/:
  ruko_reel_voiced.mp4  voice-over (1.05x, like the Insta reels) + ducked music + sound effects
  ruko_reel_music.mp4   music + sound effects only (the on-screen text tells the story)
  cover.jpg             the STOP stamp frame"""
import json, os, subprocess, math
import numpy as np, soundfile as sf, librosa
from scipy.signal import lfilter, butter
from PIL import Image

S = '/private/tmp/claude-501/s/891636484471/scratchpad'
D = "/Users/sahil/Desktop/Sahil's Resume/LinkedIn_Content/Reels/feb_remotion_test/node_modules/@remotion/compositor-darwin-arm64"
FF = [f'{D}/ffmpeg', '-hide_banner', '-loglevel', 'error', '-y']
env = dict(os.environ, DYLD_LIBRARY_PATH=D)
OUT = '/Users/sahil/Desktop/Ruko/reel'; os.makedirs(OUT, exist_ok=True)
SR, RATE = 44100, 1.05

frames = json.load(open(f'{S}/frames_reel/list.json'))
marks = json.load(open(f'{S}/frames_reel/marks.json'))
M = {m['id']: m for m in marks}
t0 = marks[0]['t'] - 0.65                                   # the hook appears 0.6 s before its voice line
frames = [f for f in frames if f['t'] >= t0 - 0.02]
voice_end = max(m['t'] + m['dur'] for m in marks) - t0
hold = max(0.8, voice_end + 1.0 - (frames[-1]['t'] - t0))
with open(f'{S}/concat_reel.txt', 'w') as f:
    for a, b in zip(frames, frames[1:]):
        f.write(f"file '{a['f']}'\nduration {max(b['t'] - a['t'], 0.001):.4f}\n")
    f.write(f"file '{frames[-1]['f']}'\nduration {hold:.3f}\nfile '{frames[-1]['f']}'\n")
total = frames[-1]['t'] - t0 + hold
print('duration', round(total, 1))

subprocess.run(FF + ['-f', 'concat', '-safe', '0', '-i', f'{S}/concat_reel.txt', '-fps_mode', 'cfr', '-r', '30',
                     '-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', f'{S}/reel_video.mp4'],
               check=True, env=env)

# ---------- music ----------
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

BPM = 112; beat = 60 / BPM
drop = M['hook']['t'] - t0 + 2.50                         # the beat drops on "Stop"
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
for sid in ('rule', 'built', 'demo', 'end'):                 # red wipe transitions start 0.45 s before the voice
    add(sfx, M[sid]['t'] - t0 - 0.45, whoosh(), 0.35)
add(sfx, M['demo']['t'] - t0 + 0.75, click, 0.6)             # tap on the sofa example
add(sfx, M['demo']['t'] - t0 + 1.15, whoosh(0.3), 0.18)      # slide to the result
add(sfx, M['lang']['t'] - t0 + 0.35, click, 0.6)             # tap on हिंदी
add(sfx, M['lang']['t'] - t0 + 0.6, whoosh(0.3), 0.18)
add(sfx, M['genuine']['t'] - t0 + 0.1, whoosh(0.3), 0.18)

# ---------- voice ----------
voice = np.zeros(n)
for i, m in enumerate(marks, 1):
    a, sr = sf.read(f'{S}/reel_narr/voice/{i:02d}.wav', dtype='float32')
    a = librosa.resample(a, orig_sr=sr, target_sr=SR)
    a = librosa.effects.time_stretch(a, rate=RATE)
    a = a / (np.abs(a).max() + 1e-9) * 0.9
    add(voice, m['t'] - t0, a)
ve = np.convolve(np.abs(voice), np.ones(int(0.2 * SR)) / int(0.2 * SR), mode='same')
duck = 1 - 0.65 * np.clip(ve / 0.05, 0, 1)

def write(mix, name):
    mix = mix / max(1e-9, np.abs(mix).max())
    rms = 20 * np.log10(np.sqrt(np.mean(mix ** 2)) + 1e-9)
    mix = np.tanh(mix * 10 ** ((-14.5 - rms) / 20))          # same loudness for both versions, soft-limited peaks
    mix = mix / max(1e-9, np.abs(mix).max()) * 0.89          # peak about -1 dB
    sf.write(f'{S}/{name}.wav', mix.astype(np.float32), SR, subtype='PCM_16')
    subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', '192000', f'{S}/{name}.wav', f'{S}/{name}.m4a'], check=True)
    subprocess.run(FF + ['-i', f'{S}/reel_video.mp4', '-i', f'{S}/{name}.m4a', '-c:v', 'copy', '-c:a', 'copy',
                         '-shortest', '-movflags', '+faststart', f'{OUT}/{name}.mp4'], check=True, env=env)
    db = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
    print(name, os.path.getsize(f'{OUT}/{name}.mp4') // 1024, 'KB')
    return mix

write(voice * 1.0 + (music * 0.45 + sfx * 0.6) * duck, 'ruko_reel_voiced')
write(music * 1.0 + sfx * 0.8, 'ruko_reel_music')

# cover: the STOP stamp, just after it lands
cf = min(frames, key=lambda f: abs(f['t'] - t0 - (drop + 0.9)))['f']
Image.open(cf).convert('RGB').save(f'{OUT}/cover.jpg', quality=92)
print('cover from', round(drop + 0.9, 2), 's')
