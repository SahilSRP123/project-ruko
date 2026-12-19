"""Build the voiced demo from the voice-synced take.
Run with ~/.venvs/voice/bin/python (numpy, soundfile, librosa).
Outputs in app/docs: demo.mp4 (voice + soft music), demo_music.mp4 (music only), demo.gif (sofa moment)."""
import json, subprocess, os, math
import numpy as np, soundfile as sf, librosa
from PIL import Image, ImageStat

S = '/private/tmp/claude-501/s/891636484471/scratchpad'
D = "/Users/sahil/Desktop/Sahil's Resume/LinkedIn_Content/Reels/feb_remotion_test/node_modules/@remotion/compositor-darwin-arm64"
FF = [f'{D}/ffmpeg', '-hide_banner', '-loglevel', 'error', '-y']
env = dict(os.environ, DYLD_LIBRARY_PATH=D)
OUT = '/Users/sahil/Desktop/Ruko/app/docs'
SR = 44100

frames = json.load(open(f'{S}/frames_v/list.json'))
marks = json.load(open(f'{S}/frames_v/marks.json'))
while frames and sum(ImageStat.Stat(Image.open(frames[0]['f']).convert('L').resize((64, 36))).mean) < 12:
    frames.pop(0)                                   # black frames before the first slide renders
t0 = frames[0]['t']

# Hold the last frame until the last voice line has ended, plus a beat (static slides send no new frames).
voice_end = max(m['t'] + m['dur'] for m in marks) - t0
hold = max(1.0, voice_end + 1.8 - (frames[-1]['t'] - t0))
with open(f'{S}/concat_v.txt', 'w') as f:
    for a, b in zip(frames, frames[1:]):
        f.write(f"file '{a['f']}'\nduration {max(b['t'] - a['t'], 0.001):.4f}\n")
    f.write(f"file '{frames[-1]['f']}'\nduration {hold:.3f}\nfile '{frames[-1]['f']}'\n")
total = frames[-1]['t'] - t0 + hold
print('duration', round(total, 1))

# 1) video at a constant 30 fps
subprocess.run(FF + ['-f', 'concat', '-safe', '0', '-i', f'{S}/concat_v.txt', '-fps_mode', 'cfr', '-r', '30',
                     '-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', f'{S}/video_v.mp4'],
               check=True, env=env)

# 2) soft pad: Am - F - C - G, each chord swells over 4 s, one-pole low-pass
n = int(total * SR); t = np.arange(n) / SR
chords = np.array([(220.0, 261.63, 329.63), (174.61, 220.0, 261.63), (261.63, 329.63, 392.0), (196.0, 246.94, 293.66)])
idx = (t // 4).astype(int) % 4; ph = (t % 4) / 4
x = sum(np.sin(2 * np.pi * chords[idx, k] * t) for k in range(3)) + 0.6 * np.sin(np.pi * chords[idx, 0] * t)
x *= np.sin(np.pi * ph) ** 1.5 * 0.07 * np.minimum(1, np.minimum(t / 2, (total - t) / 3))
alpha = 1 - math.exp(-2 * math.pi * 1500 / SR)
from scipy.signal import lfilter
pad = lfilter([alpha], [1, -(1 - alpha)], x).astype(np.float32)     # one-pole low-pass

# Lines that name the verdict should start when the verdict is on screen, not while it is still checking.
def result_on_screen(mid, colour):
    nxt = marks[[x['id'] for x in marks].index(mid) + 1]['t']; t_mark = next(x['t'] for x in marks if x['id'] == mid)
    for x in frames:
        if not (t_mark + 1.0 <= x['t'] < nxt): continue
        a = np.asarray(Image.open(x['f']).convert('RGB').crop((1310, 150, 1710, 700))).astype(int)
        r, g, b = a[..., 0], a[..., 1], a[..., 2]
        hit = ((r > 170) & (g < 70) & (b < 70)).sum() if colour == 'red' else ((b > 170) & (r < 80) & (g < 140)).sum()
        if hit > 1500: return x['t'] + 0.3
    return None
for mid, colour in (('c-kyc', 'red'), ('c-shop', 'blue')):
    t_res = result_on_screen(mid, colour); m = next(x for x in marks if x['id'] == mid)
    nxt = marks[marks.index(m) + 1]['t']
    if t_res and t_res + m['dur'] < nxt - 0.4: m['t'] = t_res
    print(f'  {mid}: voice starts at {m["t"] - t0:.1f}s')

# 3) voice track: each line starts at its section mark
voice = np.zeros(n, dtype=np.float32)
for i, m in enumerate(marks, 1):
    a, sr = sf.read(f'{S}/narration/voice/{i:02d}.wav', dtype='float32')
    if a.ndim > 1: a = a.mean(axis=1)
    a = librosa.resample(a, orig_sr=sr, target_sr=SR)
    a = a / (np.abs(a).max() + 1e-9) * 0.85
    start = int((m['t'] - t0) * SR)
    if start < 0: a = a[-start:]; start = 0
    end = min(n, start + len(a)); voice[start:end] += a[:end - start]
    print(f"  {i:02d} {m['id']:10s} at {m['t'] - t0:6.1f}s  ({len(a)/SR:.1f}s)")

# duck the pad under the voice (smooth envelope), then mix
env_v = np.convolve(np.abs(voice), np.ones(int(0.25 * SR)) / int(0.25 * SR), mode='same')
duck = 1 - 0.6 * np.clip(env_v / 0.05, 0, 1)
mix = voice + pad * 0.5 * duck
mix = mix / max(1.0, np.abs(mix).max() / 0.95)
sf.write(f'{S}/mix_v.wav', mix, SR, subtype='PCM_16')
sf.write(f'{S}/pad_v.wav', pad, SR, subtype='PCM_16')
for name in ('mix_v', 'pad_v'):
    subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', '192000', f'{S}/{name}.wav', f'{S}/{name}.m4a'], check=True)

# 4) mux both versions
for audio, out in (('mix_v', 'demo.mp4'), ('pad_v', 'demo_music.mp4')):
    subprocess.run(FF + ['-i', f'{S}/video_v.mp4', '-i', f'{S}/{audio}.m4a', '-c:v', 'copy', '-c:a', 'copy',
                         '-shortest', '-movflags', '+faststart', f'{OUT}/{out}'], check=True, env=env)
    print(out, os.path.getsize(f'{OUT}/{out}') // 1024, 'KB')

# 5) README GIF: the sofa demo, from its caption to the STOP result
m = {x['id']: x['t'] - t0 for x in marks}
start = m['c-demo']; length = min(24.0, m['c-lang'] - start)
subprocess.run(FF + ['-ss', f'{start:.2f}', '-t', f'{length:.2f}', '-i', f'{S}/video_v.mp4', '-r', '10', '-vf',
                     'scale=900:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle',
                     f'{OUT}/demo.gif'], check=True, env=env)
print('gif', os.path.getsize(f'{OUT}/demo.gif') // 1024, 'KB', f'({start:.1f}s + {length:.1f}s)')
