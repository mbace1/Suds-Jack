# Joins the shots, writes the music, adds the title.   python3 cut.py <shots dir> <out.mp4>
import sys, os, subprocess, numpy as np
from PIL import Image, ImageDraw, ImageFont
D, OUT = sys.argv[1:3]; SR = 48000; FPS = 30
CUT = [('hatch', 3), ('grow', 3), ('wild', 3), ('canyon', 2.5), ('stomp', 1.5), ('boss', 3), ('slide', 3.5), ('meadow', 2.5), ('clouds', 4), ('climb', 2.5), ('giant', 3), ('title', 3.5)]
at = {}; t = 0
for n, d in CUT: at[n] = t; t += d
LEN = t; mus = np.zeros(int((LEN + 1) * SR)); rng = np.random.default_rng(4)
def add(buf, start, s, g=1.0):
    i = int(start * SR); s = s[:max(0, len(buf) - i)]; buf[i:i + len(s)] += s * g
T = lambda d: np.arange(int(d * SR)) / SR
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def kick(): x = T(.35); return np.sin(2 * np.pi * (45 * x + 9 * (1 - np.exp(-x * 28)) / 1.6)) * np.exp(-x * 9)
def noise(d, k, hi=True): x = T(d); n = rng.standard_normal(len(x)); n = np.diff(n, prepend=0) if hi else np.convolve(n, np.ones(40) / 40, 'same') * 4; return n * np.exp(-x * k)
def clap(): return noise(.2, 22) * .5 + noise(.2, 30, False) * .4
def saw(f, d, bright=6, k=3.0, det=.004):
    x = T(d); s = 0
    for q in (1 - det, 1 + det):
        for h in range(1, bright + 1): s = s + np.sin(2 * np.pi * f * q * h * x + h) / h
    return s * .3 * np.exp(-x * k) * np.minimum(1, x * 200)
def pluck(f, d=.5): x = T(d); return (np.sin(2 * np.pi * f * x) + .35 * np.sin(4 * np.pi * f * x) * np.exp(-x * 14)) * np.exp(-x * 7) * np.minimum(1, x * 400)
def pad(ms, d, a=.6):
    x = T(d); s = sum(np.sin(2 * np.pi * hz(m) * (1 + e) * x + m + e * 900) for m in ms for e in (-.003, 0, .003)) / len(ms) / 3
    return s * np.minimum(1, x / a) * np.minimum(1, (d - x) / .5)
CH = [(50, [62, 65, 69, 74]), (46, [58, 65, 70, 74]), (53, [60, 65, 69, 77]), (48, [60, 64, 67, 76])]; chord = lambda s: CH[int(s // 2) % 4]
def groove(a, b, full):  # drums, bass and arpeggio
    global mus; keep = mus; mus = np.zeros_like(mus)
    n = int(round((b - a) * 8))
    for i in range(n):
        s = a + i / 8; beat = i % 4 == 0; root, ns = chord(s - a)
        if full and beat: add(mus, s, kick(), .85)
        if full and i % 8 == 4: add(mus, s, clap(), .32)
        if full: add(mus, s, noise(.05, 90), .07 if i % 2 else .04)
        if full and i % 2 == 0 and not beat or full and i % 16 == 0: add(mus, s, saw(hz(root - 12), .28, 7, 7), .42)
        add(mus, s, pluck(hz(ns[(i * 3) % 4] + (12 if i % 8 > 4 else 0))), .15)
    mus = keep + mus * (1.5 if full else 1.2)
# 1 white on black: a pulse. 2 every pill adds a voice. 3 everything. 4 air. 5 weight. 6 one chord.
for i in range(3): add(mus, i + .0, kick(), .5)
add(mus, 0, pad([38, 45], 3.4, .8), .22)
for i in range(12):
    s = at['grow'] + i * .5; root, ns = chord(i * .5); k = i / 12; add(mus, s, kick(), .5 + k * .3); add(mus, s, saw(hz(root - 12), .45, 3 + i // 2, 4), .28)
    for j in range(4):
        if j / 4 <= k + .1: add(mus, s + j / 8, pluck(hz(ns[(i * 4 + j) % 4] + (12 if i > 6 else 0))), .08 + k * .1)
x = T(1.5); add(mus, at['canyon'] - 1.5, np.diff(rng.standard_normal(len(x)), prepend=0) * (x / 1.5) ** 3, .16)
groove(at['canyon'], at['clouds'], True); add(mus, at['canyon'], noise(1.6, 2.6), .22); add(mus, at['slide'], noise(1.6, 2.6), .2)
for i in range(2): r, ns = CH[(i * 2 + 1) % 4]; add(mus, at['clouds'] + i * 2, pad([r, *ns, ns[0] + 12], 2.5, .3), .55)
groove(at['clouds'], at['climb'], False)
for i in range(3): add(mus, at['climb'] + i * 1.0, kick(), .9); add(mus, at['climb'] + i, saw(hz(26), .95, 9, 2.2), .55)
add(mus, at['climb'], pad([38, 50, 57, 62], 5.4, 1.5), .4); g = at['giant'] + .35; add(mus, g, saw(hz(26), 2.4, 14, .9, .012), .9); add(mus, g, kick(), 1.0); add(mus, g, noise(2, 2, False), .25)
add(mus, at['title'], kick(), .9); add(mus, at['title'], pad([38, 50, 57, 62, 69, 76], 3.5, .02) * np.exp(-T(3.5) * .7), .75)
for i, m in enumerate([74, 77, 81, 86]): add(mus, at['title'] + .5 + i * .125, pluck(hz(m), 1.5), .16)
ec = np.zeros_like(mus); d = int(.375 * SR)
for i in range(1, 4): ec[d * i:] += mus[:-d * i] * .22 ** i
mus = mus + ec
sfx = np.zeros_like(mus); LOUD = dict(grow=.8, wild=.42, canyon=1.5, stomp=1.6, boss=1.7, slide=2, clouds=1.6, giant=1.1)
for n, d in CUT:
    a = np.fromfile(f'{D}/{n}.f32', np.float32).astype(float)[:int((d + .4) * SR)]; f = int(.4 * SR); a[-f:] *= np.linspace(1, 0, f); add(sfx, at[n], np.tanh(a * 1.2), LOUD.get(n, 1.0))
mix = np.tanh((mus * .62 + sfx * .8) * .9)[:int(LEN * SR)]; f = int(.6 * SR); mix[-f:] *= np.linspace(1, 0, f); mix.astype(np.float32).tofile(f'{D}/mix.f32')
W, H = Image.open(f'{D}/title/0000.jpg').size; font = '/usr/share/fonts/opentype/inter/Inter-Light.otf'; F = ImageFont.truetype(font, int(W * .135)); im = Image.new('RGBA', (W, H), (255, 255, 255, 0)); dr = ImageDraw.Draw(im); X = W * .075
for ch in 'Roust': dr.text((X, H * .45), ch, font=F, fill=(255, 255, 255, 255), anchor='ls'); X += dr.textlength(ch, font=F) - F.size * .045
im.save(f'{D}/word.png')
i = 0; os.makedirs(f'{D}/all', exist_ok=True)
for q in os.listdir(f'{D}/all'): os.remove(f'{D}/all/{q}')
for n, d in CUT:
    for k in range(int(round(d * FPS))): os.link(f'{D}/{n}/{k:04d}.jpg', f'{D}/all/{i:05d}.jpg'); i += 1
ti = at['title']; subprocess.run(['ffmpeg', '-y', '-v', 'error', '-framerate', str(FPS), '-i', f'{D}/all/%05d.jpg', '-loop', '1', '-framerate', str(FPS), '-i', f'{D}/word.png', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', f'{D}/mix.f32',
  '-filter_complex', f"[1]format=rgba,fade=in:st={ti+.45}:d=0.5:alpha=1[w];[0][w]overlay=enable='gte(t,{ti+.4})',fade=in:st=0:d=0.35,fade=out:st={LEN-.5}:d=0.5,format=yuv420p[v];[2]loudnorm=I=-15:TP=-1.5,aresample=48000,pan=stereo|c0=c0|c1=c0[a]", '-map', '[v]', '-map', '[a]', '-t', str(LEN), '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', OUT], check=True)
