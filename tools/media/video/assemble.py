import json, subprocess, os, sys
S = '/private/tmp/claude-501/s/891636484471/scratchpad'
D = "/Users/sahil/Desktop/Sahil's Resume/LinkedIn_Content/Reels/feb_remotion_test/node_modules/@remotion/compositor-darwin-arm64"
FF = [f'{D}/ffmpeg', '-hide_banner', '-loglevel', 'error', '-y']
env = dict(os.environ, DYLD_LIBRARY_PATH=D)
OUT = '/Users/sahil/Desktop/Ruko/app/docs'
frames = json.load(open(f'{S}/frames/list.json'))
from PIL import Image, ImageStat
while frames and sum(ImageStat.Stat(Image.open(frames[0]['f']).convert('L').resize((64, 36))).mean) < 12:
    frames.pop(0)  # drop the black frame(s) before the first slide renders
# Splice the new three-language intro over the first 5 s of the main take.
entries = []
if os.path.exists(f'{S}/frames_title/list.json'):
    tf = json.load(open(f'{S}/frames_title/list.json'))
    for a, b in zip(tf, tf[1:]):
        entries.append((a['f'], max(b['t'] - a['t'], 0.001)))
    used = sum(d for _, d in entries)
    entries.append((tf[-1]['f'], max(5.0 - used, 0.04)))
    t0 = frames[0]['t']; frames = [x for x in frames if x['t'] - t0 >= 5.0]
for a, b in zip(frames, frames[1:]):
    entries.append((a['f'], max(b['t'] - a['t'], 0.001)))
entries.append((frames[-1]['f'], 1.5))
with open(f'{S}/concat.txt', 'w') as f:
    for fn, d in entries:
        f.write(f"file '{fn}'\nduration {d:.4f}\n")
    f.write(f"file '{entries[-1][0]}'\n")
total = sum(d for _, d in entries)
print('duration', round(total, 1))
if not os.path.exists(f'{S}/video_only.mp4'):
  pass
# 1) video, constant 30 fps (this ffmpeg build has no fps filter: use output rate)
subprocess.run(FF + ['-f', 'concat', '-safe', '0', '-i', f'{S}/concat.txt', '-fps_mode', 'cfr', '-r', '30', '-pix_fmt', 'yuv420p',
                     '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', f'{S}/video_only.mp4'], check=True, env=env)
# 2) soft ambient pad, synthesized in Python: Am - F - C - G, each chord swells over 4 s, gently low-passed
import wave, struct, math
sr = 44100; n = int(total * sr)
chords = [(220.0, 261.63, 329.63), (174.61, 220.0, 261.63), (261.63, 329.63, 392.0), (196.0, 246.94, 293.66)]
y = 0.0; alpha = 1 - math.exp(-2 * math.pi * 1500 / sr); out = bytearray()
for i in range(n):
    t = i / sr; c = chords[int(t // 4) % 4]; ph = (t % 4) / 4
    amp = math.sin(math.pi * ph) ** 1.5
    x = sum(math.sin(2 * math.pi * f * t) for f in c) + 0.6 * math.sin(math.pi * c[0] * t)
    x *= amp * 0.07 * min(1, t / 2, (total - t) / 3)
    y += alpha * (x - y)
    out += struct.pack('<h', int(max(-1, min(1, y)) * 32767))
with wave.open(f'{S}/pad.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(bytes(out))
subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', '160000', f'{S}/pad.wav', f'{S}/pad.m4a'], check=True)
# 3) mux
subprocess.run(FF + ['-i', f'{S}/video_only.mp4', '-i', f'{S}/pad.m4a', '-c:v', 'copy', '-c:a', 'copy', '-shortest',
                     '-movflags', '+faststart', f'{OUT}/demo.mp4'], check=True, env=env)
print('mp4', os.path.getsize(f'{OUT}/demo.mp4') // 1024, 'KB')
# 4) README GIF: the sofa scam moment (start, length passed as args)
start, length = (float(sys.argv[1]), float(sys.argv[2])) if len(sys.argv) > 2 else (31, 22)
subprocess.run(FF + ['-ss', str(start), '-t', str(length), '-i', f'{S}/video_only.mp4', '-r', '10', '-vf',
                     'scale=900:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle',
                     f'{OUT}/demo.gif'], check=True, env=env)
print('gif', os.path.getsize(f'{OUT}/demo.gif') // 1024, 'KB')
