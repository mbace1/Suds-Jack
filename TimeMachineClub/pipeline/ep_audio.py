"""ep_audio.py <id>: the episode mix. Voice (work/<id>/voice.wav) + original score from compose.py (VSCO 2 CE, CC0): per-era bed, the time-jump
with motif A as the signature, counter ticks, and on-screen foley only. The foley is our own: synthesised from noise (steps, salt, linen, stone,
splash) or played on VSCO 2 CE percussion (taps, thuds). No downloaded preview files. Writes public/<id>/mix.wav at -14 LUFS, TP <= -1.5 dBTP."""
import json, os, sys, subprocess, math
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import compose as cp
SR = 48000; ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ID = sys.argv[1]; EP = ID[:4]; PUB = os.path.join(ROOT, "studio", "public", ID); W = os.path.join(ROOT, "work", ID)
tl = json.load(open(f"{PUB}/timeline.json")); FI = tl["lang"] == "fi"; JA = tl["lang"] == "ja"; TOTAL = tl["total"]; N = int((TOTAL + 1) * SR)
S = [x["s"] for x in tl["sentences"]] + [tl["end"]] * 8
def wt(sent, st):
    for w in tl["words"]:
        if w["sent"] == sent and w["w"].lower().startswith(st.lower()): return w["s"]
    return S[sent] + 0.5
rng = np.random.default_rng(7)
def db(x): return 10 ** (x / 20)
def put(buf, y, t, g=1.0, pan=0.0):
    k = int(t * SR); y = y[:max(0, N - k)]
    if y.ndim == 1: y = np.stack([y * (1 - max(0, pan)), y * (1 + min(0, pan))], 1)
    buf[k:k + len(y)] += y * g
def bp(x, lo, hi):  # FFT band-pass
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X[(f < lo) | (f > hi)] = 0; return np.fft.irfft(X, len(x)).astype(np.float32)
def env(n, a, d): t = np.arange(n) / SR; return (np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)).astype(np.float32)
def step(): n = int(0.16 * SR); return bp(rng.standard_normal(n).astype(np.float32), 300, 3500) * env(n, 0.004, 0.035) * 0.5   # sandy footstep
def grains(dur, lo=2500, hi=9000, dens=900):  # salt / sand trickle: many tiny clicks
    n = int(dur * SR); y = np.zeros(n, np.float32); idx = rng.integers(0, n - 200, int(dens * dur))
    for i in idx: y[i:i + 120] += rng.standard_normal(120).astype(np.float32) * np.exp(-np.arange(120) / 25) * rng.uniform(0.2, 1)
    y = bp(y, lo, hi); y *= np.minimum(1, np.minimum(np.arange(n), n - np.arange(n)) / (0.15 * SR)); return y * 0.25
def rustle(dur):  # linen strip being pulled
    n = int(dur * SR); y = bp(rng.standard_normal(n).astype(np.float32), 800, 6000); m = 0.5 + 0.5 * np.sin(np.arange(n) / SR * 2 * np.pi * 7) ** 2
    return y * m * np.sin(np.linspace(0, np.pi, n)) * 0.18
def scrape(dur):  # stone on stone (coffin rising)
    n = int(dur * SR); y = bp(rng.standard_normal(n).astype(np.float32), 90, 900); g = 0.6 + 0.4 * np.abs(np.sin(np.arange(n) / SR * 2 * np.pi * 13))
    return y * g * np.sin(np.linspace(0, np.pi, n)) ** 0.5 * 0.5
def splash():  # water: noisy burst + falling bubble chirps
    n = int(0.7 * SR); y = bp(rng.standard_normal(n).astype(np.float32), 400, 7000) * env(n, 0.003, 0.12) * 0.6
    for k in range(9):
        t0 = rng.uniform(0.02, 0.4); f0 = rng.uniform(600, 1600); m = int(0.06 * SR); tt = np.arange(m) / SR
        put_ = np.sin(2 * np.pi * (f0 * tt + 3000 * tt * tt)) * np.exp(-tt / 0.02) * 0.18; a = int(t0 * SR); y[a:a + m] += put_[:max(0, n - a)].astype(np.float32)
    return y
vo = np.zeros((N, 2), np.float32); v = np.frombuffer(subprocess.check_output(["ffmpeg", "-v", "error", "-i", f"{W}/voice.wav", "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"]), np.float32)
if EP in ("ep12", "ep13", "ep14"):      # any voice, any microphone: brought to the same strength before the music comes in
    fr_ = v[:len(v) // 960 * 960].reshape(-1, 960); r_ = np.sqrt((fr_ ** 2).mean(1)); act = r_[r_ > r_.max() * db(-26)]; v = v * (db(-15.0) / np.sqrt((act ** 2).mean())); v = np.tanh(v * 0.9) / 0.9
put(vo, v, 0.0)
era = {"ep01": "egypt", "ep02": "iceage", "ep05": "antiikki", "ep06": "kiina", "ep07": "antiikki", "ep09": "rooma", "ep10": "egypti2", "ep11": "kupari", "ep12": "kello", "ep13": "tuohi", "ep14": "almanakka"}.get(EP, "suomi")
bed = cp.Score(TOTAL + 1)
if era in ("egypt", "iceage"): cp.bed(bed, era, tl["end"] + 0.3)
elif era == "antiikki":  # the old Mediterranean: D Dorian, a slow lyre pattern in 7/8 (2+2+3), a flute that answers now and then
    e8 = 60 / 104 / 2 * (1.35 if EP == "ep05" else 1.18); LY = [[50, 57, 62, 64, 65, 62, 57], [48, 55, 60, 64, 67, 64, 60], [50, 57, 62, 65, 69, 65, 62], [45, 52, 57, 60, 64, 60, 57]]; FL = [[(74, 2), (72, 1), (69, 4)], [(69, 1), (71, 1), (72, 2), (69, 3)]]
    t, n = 0.0, 0; bar = 7 * e8; quiet = {"ep05": [(S[2] - 0.4, S[3] - 0.2), (S[6] - 0.3, S[7] - 0.4)], "ep07": [(S[1] - 0.3, S[2] + 0.4), (S[4] - 0.3, S[5] - 0.3), (S[7] - 0.3, S[8] - 0.3)]}.get(EP, [])
    while t < tl["end"] - 0.4:
        q_ = any(a < t + bar * 0.5 < b for a, b in quiet)
        for i, m in enumerate(LY[(n // 2) % 4]):
            if not q_ or i == 0: bed.add(cp.play_pitched(cp.HARP, m, e8, 0.66 if i in (0, 2, 4) else 0.5, release=1.0), t + i * e8, 0.32, -0.3 + 0.09 * i)
        if not q_: bed.add(cp.hit("Tumba-HitN", n, 0.6), t, 0.26, 0.05); bed.add(cp.hit("Tumba-HitN", n + 1, 0.4), t + 4 * e8, 0.12, 0.1)
        if n % 6 == 4 and not q_:
            u = t
            for m, d in FL[(n // 6) % 2]: bed.add(cp.play_pitched(cp.FLUTE, m, d * e8, 0.5, scoop=0.4, release=0.4), u, 0.34, 0.35); u += d * e8
        t += bar; n += 1
elif era == "kiina":  # Han China: five notes (D E G A B), the harp plucked like a zither with a fast grace note, a slow flute, a bell on the first beat of every other line
    q = 60 / 76; LN = [[(74, 1), (76, .5), (74, .5), (71, 1), (69, 1)], [(67, 1), (69, .5), (71, .5), (74, 2)], [(76, 1), (79, .5), (76, .5), (74, 1), (71, 1)], [(69, .5), (71, .5), (69, .5), (67, .5), (62, 2)]]; LO = [50, 55, 52, 50]
    t, n = 0.0, 0; quiet = [(S[5] - 0.5, S[7] - 0.2), (S[8] - 0.3, S[9] - 0.3)]
    while t < tl["end"] - 0.5:
        q_ = any(a < t + 2 * q < b for a, b in quiet)
        bed.add(cp.play_pitched(cp.HARP, LO[n % 4], 3 * q, 0.75, release=1.8), t, 0.42, -0.1); bed.add(cp.play_pitched(cp.HARP, LO[n % 4] + 12, q, 0.45, release=1.2), t + 2 * q, 0.2, 0.15)
        if n % 2 == 0: bed.add(cp.hit("Triangle6-Hit", 0, 0.5, 0.25), t, 0.10, 0.2)
        if not q_:
            u = t; bed.add(cp.hit("Tumba-HitN", n, 0.5), t, 0.2, 0.0)
            for m, d in LN[n % 4]:
                bed.add(cp.play_pitched(cp.HARP, m - 12 + (2 if m % 12 in (2, 9) else 3 if m % 12 in (4, 11) else 2), 0.05, 0.35, release=0.12), u - 0.055 if u > 0.06 else u, 0.16, 0.2)
                bed.add(cp.play_pitched(cp.HARP, m - 12, d * q, 0.66, release=1.1), u, 0.33, 0.22); u += d * q
            if n % 4 == 3: bed.add(cp.play_pitched(cp.FLUTE, 74, 1.6 * q, 0.45, scoop=0.6, release=0.5), t + 2 * q, 0.26, -0.35)
        t += 4 * q; n += 1
elif era == "rooma":  # Rome: a slow march in four, the harp low and square, the flute answers like a small horn, D with a flat seventh
    q = 60 / 92; HB = [[50, 57, 62, 57], [48, 55, 60, 55], [55, 62, 67, 62], [50, 57, 62, 66]]; FL = [[(74, 1), (74, .5), (76, .5), (78, 2)], [(76, 1), (74, .5), (72, .5), (74, 2)]]
    t, n = 0.0, 0; quiet = [(S[2] - 0.3, S[4] - 0.2), (S[7] - 0.3, S[8] - 0.2)]
    while t < tl["end"] - 0.4:
        q_ = any(a < t + 2 * q < b for a, b in quiet)
        for i, m in enumerate(HB[n % 4]):
            if not q_ or i == 0: bed.add(cp.play_pitched(cp.HARP, m, q, 0.72 if i % 2 == 0 else 0.52, release=0.9), t + i * q, 0.36, -0.15 + 0.1 * i)
        if not q_:
            for i, g in enumerate((0.34, 0.0, 0.20, 0.12)):
                if g: bed.add(cp.hit("Tumba-HitN", n + i, 0.7), t + i * q, g, 0.05)
            bed.add(cp.hit("Tumba-HitN", n, 0.4), t + 3.5 * q, 0.10, 0.1)
            if n % 4 in (2, 3):
                u = t
                for m, d in FL[n % 2]: bed.add(cp.play_pitched(cp.FLUTE, m, d * q * 0.9, 0.5, release=0.25), u, 0.28, 0.3); u += d * q
        t += 4 * q; n += 1
elif era == "egypti2":  # Egypt at night: the harp alone in D phrygian with a major third, a drop of water for a drum
    q = 60 / 66; LN = [[50, 57, 62, 63, 66, 63, 62, 57], [48, 55, 60, 63, 67, 63, 60, 55], [50, 58, 62, 66, 69, 66, 62, 58], [45, 57, 61, 64, 69, 64, 61, 57]]; FL = [[(74, 1.5), (75, .5), (74, 1), (70, 1)], [(69, 1), (70, .5), (69, .5), (66, 2)]]
    t, n = 0.0, 0
    while t < tl["end"] - 0.4:
        for i, m in enumerate(LN[n % 4]): bed.add(cp.play_pitched(cp.HARP, m, q / 2, 0.62 if i % 4 == 0 else 0.46, release=1.3), t + i * q / 2, 0.30, -0.3 + 0.08 * i)
        bed.add(cp.hit("Tumba-HitN", n, 0.4), t, 0.16, 0.0)
        if n % 4 in (2, 3):
            u = t
            for m, d in FL[n % 2]: bed.add(cp.play_pitched(cp.FLUTE, m, d * q, 0.42, scoop=0.5, release=0.6), u, 0.26, 0.3); u += d * q
        t += 4 * q; n += 1
elif era == "kupari":  # the Alps, the copper age: two wooden drums walking, a bone-like flute with three notes, a low string
    q = 60 / 84; FL = [[(69, 1), (72, .5), (74, 1.5)], [(74, .5), (72, .5), (69, 2)], [(67, 1), (69, 2)], [(72, .5), (69, .5), (67, .5), (62, 1.5)]]
    t, n = 0.0, 0; quiet = [(S[1] - 0.3, S[2] - 0.2)]
    while t < tl["end"] - 0.4:
        q_ = any(a < t + 1.5 * q < b for a, b in quiet)
        bed.add(cp.play_pitched(cp.HARP, [50, 50, 48, 45][n % 4], 2.6 * q, 0.7, release=1.5), t, 0.36, -0.1); bed.add(cp.play_pitched(cp.HARP, [57, 57, 55, 57][n % 4], q, 0.5, release=1.0), t + 2 * q, 0.2, 0.15)
        if not q_:
            for i, (d, g, h_) in enumerate(((0, .34, "Lo"), (1, .16, "Hi"), (1.5, .12, "Hi"), (2, .22, "Lo"), (2.5, .10, "Hi"))): bed.add(cp.hit(f"LogDrum{h_}_MedM", n + i, 0.6), t + d * q, g, 0.2 if h_ == "Hi" else -0.1)
            if n % 2 == 1:
                u = t
                for m, d in FL[(n // 2) % 4]: bed.add(cp.play_pitched(cp.FLUTE, m, d * q, 0.5, scoop=0.7, release=0.4), u, 0.30, 0.3); u += d * q
        t += 3 * q; n += 1
elif era == "kello":  # the knocker-up: the town is a clock. two wooden ticks a beat, a small tune for harp in three that never quite wakes. when he sleeps the ticking stops
    q = 60 / 92; LN = [[65, 69, 72, 74, 72, 69], [64, 67, 72, 76, 72, 67], [62, 65, 69, 74, 69, 65], [64, 67, 70, 72, 70, 67]]; BS = [41, 48, 50, 48]; FL = [[(77, 1), (76, .5), (74, 1.5)], [(72, 1), (74, .5), (72, 1.5)], [(69, 1), (72, 2)], [(70, 1), (69, .5), (67, 1.5)]]
    t, n = 0.0, 0
    while t < tl["end"] - 0.4:
        asleep = S[7] - 0.5 < t + q < S[8] - 0.4; day = S[8] - 0.4 <= t + q < S[9] - 0.4; hush = S[6] - 0.3 < t + q < S[7] - 0.4
        bed.add(cp.play_pitched(cp.HARP, BS[n % 4], 2.6 * q, 0.7, release=1.6), t, 0.40, -0.1)
        if not hush:
            for i, m in enumerate(LN[n % 4]): bed.add(cp.play_pitched(cp.HARP, m - (0 if not asleep else 12), q / 2, 0.60 if i % 2 == 0 else 0.44, release=1.2 if asleep else 0.8), t + i * q / 2 * (1.0), 0.28, -0.25 + 0.1 * i)
        if not asleep:
            for i in range(6): bed.add(cp.hit("LogDrumHi_MedM", n * 6 + i, 0.5, 2.05 if i % 2 == 0 else 1.62, 0.07), t + i * q / 2, 0.17 if i % 2 == 0 else 0.11, 0.35)
        if day or (n % 4 in (2, 3) and not asleep and not hush) or (asleep and n % 2 == 0):
            u = t
            for m, d in FL[n % 4]: bed.add(cp.play_pitched(cp.FLUTE, m - (12 if asleep else 0), d * q, 0.45, scoop=0.3, release=0.4), u, 0.24, 0.3); u += d * q
        t += 3 * q; n += 1
elif era == "tuohi":  # Onfim's town: a small lyre with five strings, wooden drums like someone playing on a table, a pipe that wanders off in the middle of the exercise
    q = 60 / 100; EX = [62, 64, 65, 67, 69, 67, 65, 64]; PL = [[(74, .5), (72, .5), (69, 1), (72, .5), (74, .5), (77, 1)], [(76, .5), (74, .5), (72, .5), (69, .5), (67, 1), (69, 1)], [(69, .5), (72, .5), (74, .5), (72, .5), (74, 1), (81, 1)], [(79, .5), (77, .5), (74, 1), (72, .5), (69, .5), (62, 1)]]
    t, n = 0.0, 0; free = S[4] + 0.6; earth = (S[8] - 0.3, S[9] - 0.4)
    while t < tl["end"] - 0.4:
        dark = earth[0] < t + q < earth[1]; bed.add(cp.play_pitched(cp.HARP, [50, 48, 45, 50][n % 4], 3.4 * q, 0.7, release=1.6), t, 0.40, -0.1)
        if not dark:
            ex = [m + [0, -2, 0, 0][n % 4] for m in EX]
            for i, m in enumerate(ex): bed.add(cp.play_pitched(cp.HARP, m, q / 2, 0.58 if i % 2 == 0 else 0.42, release=0.7), t + i * q / 2, 0.24 if t < free else 0.17, -0.3 + 0.05 * i)
            if t >= free or t < S[1] - 0.6:
                for i, (d, g, h_) in enumerate(((0, .32, "Lo"), (.75, .14, "Hi"), (1.5, .20, "Hi"), (2, .28, "Lo"), (2.75, .13, "Hi"), (3, .18, "Hi"), (3.5, .12, "Hi"))): bed.add(cp.hit(f"LogDrum{h_}_MedM", n + i, 0.6), t + d * q, g, 0.2 if h_ == "Hi" else -0.1)
                u = t
                for m, d in PL[n % 4]: bed.add(cp.play_pitched(cp.FLUTE, m, d * q * .9, 0.5, scoop=0.4, release=0.25), u, 0.26, 0.3); u += d * q
        elif n % 2 == 0: bed.add(cp.play_pitched(cp.FLUTE, 57, 3 * q, 0.35, scoop=0.6, release=0.8), t, 0.20, 0.2)
        t += 4 * q; n += 1
elif era == "almanakka":  # a calendar out of step: harp and wood count four against three, and only agree when the thirtieth day has been added
    q = 60 / 88; HB = [[50, 57, 62, 66], [47, 54, 62, 66], [43, 50, 59, 62], [45, 52, 61, 64]]; FL = [[(74, 1.5), (73, .5), (74, 1), (78, 1)], [(76, 1), (74, 1), (69, 2)], [(71, 1.5), (73, .5), (74, 2)], [(73, 1), (71, .5), (69, 2.5)]]
    t, n = 0.0, 0; off = (S[2] + 0.4, S[7] + 0.3)
    while t < tl["end"] - 0.4:
        wrong = off[0] < t + q < off[1]
        for i, m in enumerate(HB[n % 4]): bed.add(cp.play_pitched(cp.HARP, m, q * 1.4, 0.66 if i == 0 else 0.5, release=1.4), t + i * q, 0.34, -0.2 + 0.1 * i); bed.add(cp.play_pitched(cp.HARP, m + 12, q / 2, 0.4, release=0.9), t + (i + .5) * q, 0.18, 0.2)
        k_ = 3 if wrong else 4
        for i in range(k_): bed.add(cp.hit("LogDrumLo_MedM" if i == 0 else "LogDrumHi_MedM", n * 4 + i, 0.6, 1.0 if i == 0 else 1.5, 0.12), t + i * 4 * q / k_, 0.30 if i == 0 else 0.18, 0.25)
        if not wrong or n % 2 == 1:
            u = t
            for m, d in FL[n % 4]: bed.add(cp.play_pitched(cp.FLUTE, m - (1 if wrong and m in (74, 78) else 0), d * q * .95, 0.45, scoop=0.3, release=0.4), u, 0.25, 0.3); u += d * q
        t += 4 * q; n += 1
else:  # Finland: our own tune on the harp, kept to the five notes of the old five-string kantele (D E F# G A) and to the 5/4 time of rune singing:
    # eight short notes and two long ones to a line. While Elias is ill only the low string is left. It comes back when he gets well.
    q = 60 / {'ep03': 88, 'ep08': 96}.get(EP, 80); LN = [([62, 62, 64, 66, 67, 66, 64, 66], [69, 69]), ([69, 67, 66, 64, 66, 64, 62, 64], [62, 62]), ([66, 66, 67, 69, 67, 66, 64, 62], [64, 66]), ([67, 66, 64, 62, 64, 66, 64, 64], [62, 62])]
    if EP != 'ep03': LN = [([{66: 65}.get(m, m) for m in a], [{66: 65}.get(m, m) for m in b]) for a, b in LN]      # older than words: the third string is lower
    t, n = 0.0, 0; bar = 5 * q
    while t < tl["end"] - 0.5:
        quiet = {'ep03': [(S[4] - 0.6, S[6] - 0.2)], 'ep04': [(S[6] - 0.4, S[7] + 0.6), (S[9] - 0.3, S[10] - 0.4)], 'ep08': [(S[3] - 0.3, S[4] - 0.2), (S[7] - 0.3, S[8] - 0.3)]}.get(EP, []); hush = {'ep03': [(S[8] - 0.4, S[9] + 0.6)], 'ep04': [(S[4] - 0.4, S[5] - 0.2)]}.get(EP, [])
        ill = any(a < t + bar * 0.5 < b for a, b in quiet); dark = any(a < t + 0.4 < b for a, b in hush)
        bed.add(cp.play_pitched(cp.HARP, 50, bar * 0.8, 0.7, release=1.6), t, 0.42, -0.1)
        if not ill: bed.add(cp.play_pitched(cp.HARP, 57, 1.0, 0.5, release=1.4), t + 2 * q, 0.24, 0.12); bed.add(cp.hit("Tumba-HitN", n, 0.6), t, 0.22, 0.05)
        if not ill and not dark:
            a, b = LN[n % 4]
            for i, m in enumerate(a): bed.add(cp.play_pitched(cp.HARP, m, q / 2, 0.62 + 0.14 * (i % 2 == 0), release=0.9), t + i * q / 2, 0.30, -0.25 + 0.05 * i)
            for i, m in enumerate(b): bed.add(cp.play_pitched(cp.HARP, m, q, 0.72, release=1.3), t + (4 + i * 0.5) * q, 0.32, 0.18)
        t += bar; n += 1
if era == "iceage":  # EP02's own score: marimba-free, airy flute calls answered by low log drums and a harp shimmer (no Egypt harp ostinato)
    for b, t in enumerate(np.arange(0.0, tl["end"], 60 / 76 * 8)):
        for i, m in enumerate([57, 64, 69, 71, 69, 64]): bed.add(cp.play_pitched(cp.HARP, m, 0.5, 0.5, release=1.0), t + i * 0.39, 0.16, -0.3 + 0.1 * i)
mus = cp.reverb(bed.out(), 1.6, 0.25)[:N]; mus = np.pad(mus, ((0, N - len(mus)), (0, 0)))
a_ = np.abs(mus).max(1) > 1e-4; mus = mus * (db(-24) / np.sqrt(np.mean(mus[a_] ** 2)))
sig = cp.Score(TOTAL + 1); fx = np.zeros((N, 2), np.float32)
ARR = 0.6
cp.time_jump(sig, ARR + 0.15, 1.0, True)                     # signature: Toko arrives through the time-slit on the time-jump (motif A)
sig.add(cp.hit("LogDrumHi_MedM", 0), ARR + 1.35, 0.6); put(fx, step(), ARR + 1.36, 0.8); put(fx, step(), ARR + 2.5, 0.4, 0.6)
def deep(t0, d, g=0.5): n_ = int(d * SR); x = bp(rng.standard_normal(n_).astype(np.float32), 60, 420); put(fx, x * np.minimum(1, np.minimum(np.arange(n_), n_ - np.arange(n_)) / (0.5 * SR)), t0, g)      # under water: a low, dull hush
def rumble(t0, d, p0, p1, g=1.0, a=0.3):      # the ground: very low, with loose gravel on top, walking from p0 to p1
    n_ = int(d * SR); x = bp(rng.standard_normal(n_).astype(np.float32), 32, 150) * 3.2 + bp(rng.standard_normal(n_).astype(np.float32), 900, 3200) * 0.10 * (rng.random(n_) > .5); x *= np.minimum(1, np.arange(n_) / (a * SR)) * np.minimum(1, (n_ - np.arange(n_)) / (0.5 * SR)); p = np.linspace(p0, p1, n_)
    put(fx, np.stack([x * (1 - np.maximum(0, p)), x * (1 + np.minimum(0, p))], 1).astype(np.float32), t0, g)
def hiss(t0, d, g=0.3, lo=1800, hi=9000, mod=None, a=0.2, r=0.4):      # steam: filtered noise, nothing else
    n_ = int(d * SR); x = bp(rng.standard_normal(n_).astype(np.float32), lo, hi) * np.minimum(1, np.arange(n_) / (a * SR)) * np.minimum(1, (n_ - np.arange(n_)) / (r * SR)); put(fx, (x * mod(np.arange(n_) / SR + t0) if mod else x).astype(np.float32), t0, g)
def boil(t0, d, g=0.5):
    for t in np.arange(t0, t0 + d, 0.055): m = int(0.07 * SR); tt = np.arange(m) / SR; f0 = rng.uniform(170, 520); put(fx, (np.sin(2 * np.pi * (f0 * tt + 1500 * tt * tt)) * np.exp(-tt / 0.018)).astype(np.float32), t + rng.uniform(0, 0.05), g * rng.uniform(0.15, 0.6), rng.uniform(-0.4, 0.4))
def fire(t0, d, g=0.5): put(fx, grains(d, 900, 6000, 60), t0, g * 1.6); n_ = int(d * SR); put(fx, bp(rng.standard_normal(n_).astype(np.float32), 60, 300) * np.sin(np.linspace(0, np.pi, n_)) ** 0.5, t0, g * 0.5)
# what a rendered shot says about itself: cues.json, written by workshop/g*.py
def cue(shot, key):
    d = f"{ROOT}/studio/public/{EP}s/{shot}"; j = json.load(open(d + "/cues.json")) if os.path.exists(d + "/cues.json") else {}; t0 = json.load(open(d + "/shot.json"))["t0"] if j else 0; v_ = j.get(key, []); v_ = v_ if isinstance(v_, list) else [v_]
    return [(t0 + x[0], t0 + x[1]) if isinstance(x, list) else t0 + x for x in v_]
def harp(ms, t0, gap=0.09, g=0.44, d=0.25, rel=1.2, pan=0.0): [sig.add(cp.play_pitched(cp.HARP, m, d, 0.75, release=rel), t0 + i * gap, g, pan + 0.08 * i) for i, m in enumerate(ms)]
def flute(ms, t0, gap=0.12, g=0.30, d=0.17, pan=0.2): [sig.add(cp.play_pitched(cp.FLUTE, m, d, 0.5, release=0.25), t0 + i * gap, g, pan) for i, m in enumerate(ms)]
def wood(t0, g=0.5, r=1.0, pan=0.0): sig.add(cp.hit("LogDrumLo_MedM", int(t0 * 7), 0.8, r, 0.12), t0, g, pan)
def thump(t0, g=0.42): sig.add(cp.hit("Tumba-HitN", int(t0 * 5), 0.5, 0.85), t0, g); put(fx, step(), t0, g * 0.9)      # rubber boots land
def scratch(ab, g=0.5, pan=0.05):      # one stroke of bone on bark, as long as the stroke is
    for a_, b_ in ab:
        n_ = max(600, int((b_ - a_) * SR)); x = bp(rng.standard_normal(n_).astype(np.float32), 850 + 500 * rng.random(), 4200 + 1500 * rng.random()); u_ = np.linspace(0, 1, n_); m_ = 0.72 + 0.28 * np.interp(u_, np.linspace(0, 1, 9), rng.random(9)); put(fx, (x * m_ * np.minimum(1, np.minimum(u_, 1 - u_) * (b_ - a_) / 0.018)).astype(np.float32), a_, g * (0.55 + 0.45 * rng.random()) * min(1, 0.55 + (b_ - a_)), pan)
def paper(t0, d=0.22, g=0.8, pan=0.2):      # a leaf is torn: a rip, then air
    n_ = int(d * SR); x = bp(rng.standard_normal(n_).astype(np.float32), 1400, 8500) * (rng.random(n_) > 0.35) * np.linspace(0.5, 1, n_) ** 2 * np.minimum(1, (n_ - np.arange(n_)) / (0.02 * SR)); put(fx, x.astype(np.float32), t0, g, pan); hiss(t0 + d, 0.30, g * 0.35, 500, 3200, a=0.05, r=0.22)
def crack_():      # every film with old pictures opens like this: a tear in time, and out he comes
    for t in cue("rako", "whirl"): hiss(t - 0.25, 0.95, 0.42, 300, 2600, mod=lambda x: 0.6 + 0.4 * np.sin(x * 11), a=0.35, r=0.25); harp((86, 81, 78, 74, 69, 66), t - 0.1, 0.09, 0.34, 0.2, 0.9, 0.2)
    for t in cue("rako", "thud"): thump(t, 0.6); wood(t, 0.6, 0.85)
def steps_(shot, g=0.42, pan=0.3): [put(fx, step(), t, g, pan - 0.12 * i) for i, t in enumerate(cue(shot, "step"))]
def tada_(shot, ms=(62, 66, 69, 74), key="tada"): [harp(ms, t, 0.08, 0.44, 0.3, 1.2, -0.1) for t in cue(shot, key)]
def dig_(t0, g=0.9, pan=0.1): put(fx, grains(0.26, 500, 4200, 1500), t0 - 0.03, g * 1.6, pan); hiss(t0 - 0.02, 0.16, g * 0.5, 250, 2200, a=0.01, r=0.14)      # a spade goes into earth
def stroke_(t0, g=0.4, pan=0.0): hiss(t0, 0.55, g, 160, 1300, a=0.2, r=0.3)      # an arm through water
def react(t0, jump=True):  # the brief kid beats: land, (jump), leave
    put(fx, step(), t0 - 0.5, 0.6); put(fx, step(), t0 - 0.42, 0.5)
    if jump: sig.add(cp.hit("LogDrumLo_MedM", 1), t0 + 0.5, 0.45); put(fx, step(), t0 + 0.5, 0.7)
    put(fx, step(), t0 + 1.3, 0.35, 0.5)
def tap_(t0, g=0.25, r=1.8, pan=0.1): sig.add(cp.hit("LogDrumHi_MedM", int(t0 * 9), 0.5, r, 0.06), t0, g, pan)
if EP == "ep01" and cue("kaare", "spin"):      # Muumiot as it was remade in December 2026
    crack_(); steps_("rako"); tada_("rako", (74, 77, 81))
    for a_, b_ in cue("suola", "pour"): put(fx, grains(b_ - a_ + 0.5, 2200, 9000, 1000), a_, 0.8)      # natron
    for t in cue("suola", "whoosh"): hiss(t, 0.40, 0.40, 350, 3000, a=0.12, r=0.22)
    for t in cue("suola", "crash"): [wood(t + d, g_, r_, -0.7) for d, g_, r_ in ((0, 0.42, 1.3), (0.13, 0.28, 1.5), (0.23, 0.18, 1.7), (0.31, 0.10, 1.8))]      # the bowl, somewhere behind him
    f_ = wt(3, "40") - 0.1
    for i in range(12): tap_(f_ + 1.5 * math.acos(1 - 2 * (i + 0.5) / 12) / math.pi, 0.24, 1.6, 0.3 * (-1) ** i)      # the days
    harp((62, 69, 74), f_ + 1.52, 0.10, 0.42, 0.4, 1.4)
    steps_("purkki", 0.42, 0.4); [wood(t, 0.5, 1.45 + 0.08 * i, -0.15) for i, t in enumerate(cue("purkki", "knock"))]; [(flute((77, 70), t - 0.34, 0.16, 0.30, 0.2), thump(t, 0.45)) for t in cue("purkki", "hop")]
    steps_("sydan", 0.4, -0.4); [(sig.add(cp.hit("Conga-Tap1", 0), t, 0.55), sig.add(cp.hit("Conga-Tap1", 1), t + 0.17, 0.36)) for t in cue("sydan", "heart")]; [tap_(t, 0.22, 2.1, 0.2) for t in cue("sydan", "tap")]
    s0, s1 = cue("kaare", "spin"); d_ = s1 - s0; put(fx, rustle(d_ + 0.3) * 1.5, s0 - 0.1, 0.8, -0.2)      # the linen runs, and he goes round
    for i in range(18): u_ = i / 17; sig.add(cp.play_pitched(cp.HARP, [50, 53, 57, 58, 62, 65, 69, 70, 74][i // 2] + (12 if i % 2 else 0), 0.14, 0.5, release=0.4), s0 + 0.3 + (d_ - 0.4) * u_, 0.22 + 0.10 * u_, 0.25 * math.sin(i))
    flute((74, 73, 70), s1 + 0.05, 0.10, 0.28, 0.12); [thump(t, 0.6) for t in cue("kaare", "hop")]
    for t in cue("kaare", "pop"): wood(t, 0.4, 1.9, 0.2); put(fx, rustle(0.35), t - 0.1, 0.7, -0.2)
    tada_("kaare", (69, 74, 78, 81)); harp((57, 62, 65, 69), wt(8, "Horuksen") - 0.05, 0.14, 0.40, 0.5, 1.8); sig.add(cp.hit("Triangle6-Hit", 1, 0.7), wt(8, "Horuksen") + 0.4, 0.20)
    steps_("arkku", 0.4, 0.5); [(tap_(t + 0.02, 0.42, 1.2, -0.1), tap_(t + 0.12, 0.34, 1.5, -0.1), flute((81,), t + 0.10, 0.1, 0.26, 0.2)) for t in cue("arkku", "wink")]; [thump(t, 0.45) for t in cue("arkku", "hop")]; tada_("arkku", (66, 69, 74))
elif EP == "ep02" and cue("jalki", "step"):      # Jääkauden jalanjäljet as it was remade in December 2026
    for i, t in enumerate(cue("jalki", "step")): put(fx, step(), t, 0.7, 0.3 - 0.06 * i); sig.add(cp.play_pitched(cp.HARP, [69, 72, 74, 76, 79, 76, 81, 84][i % 8], 0.12, 0.6, release=0.6), t, 0.34, 0.3 - 0.06 * i)      # hop, hop: every print has its own note
    tada_("jalki", (69, 74, 77, 81))
    for sh_, pan_ in (("latakko", -0.4), ("hyppy", 0.4)):
        for i, t in enumerate(cue(sh_, "step")): put(fx, step(), t, 0.5, pan_ * (1 - i / 6)); hiss(t, 0.10, 0.22 if sh_ == "latakko" else 0.10, 200, 1400, a=0.01, r=0.07)
        for i, t in enumerate(cue(sh_, "splash")): put(fx, splash(), t, 1.0 if i == 0 else 0.75, 0.05 * (-1) ** i); sig.add(cp.hit("LogDrumLo_MedM", i, 0.7), t, 0.34)
    deep(S[3] - 0.3, S[4] - S[3], 0.30); [sig.add(cp.hit("LogDrumLo_MedM", i, 0.7, 0.55), wt(3, "tallustivat") + 0.62 * i, 0.55, -0.2 + 0.15 * i) for i in range(4)]      # something heavy walks
    for i, t in enumerate(np.arange(S[6] + 0.1, S[7] - 0.6, 0.52)): put(fx, step(), t, 0.42, 0.2 * (-1) ** i)
    [put(fx, grains(0.24, 900, 5200, 900), t - 0.03, 0.9, 0.15) for t in cue("siemen", "dig")]; tada_("siemen", (74, 77, 81)); [(tap_(t - 0.18, 0.18, 2.4, 0.3), tap_(t, 0.26, 2.1, 0.1)) for t in cue("itse", "tick")]
    harp((57, 62, 69, 74), wt(8, "ikä") - 0.05, 0.10, 0.42, 0.4, 1.4); steps_("epaily", 0.4, 0.4); tada_("epaily", (69, 74, 78)); [thump(t, 0.45) for t in cue("epaily", "hop")]; tada_("hyppy", (69, 74, 77, 81, 86))
elif EP == "ep01":
    aft = wt(1, "tuonpuoleise" if FI else "あの世" if JA else "afterlife"); forty = wt(4, "neljäkymmentä" if FI else "40日間" if JA else "forty"); jars = wt(7, "purkkeihin" if FI else "つぼ" if JA else "jars")
    put(fx, step(), aft - 0.75, 0.6); put(fx, step(), aft + 1.2, 0.35, 0.5)
    for i, m in enumerate([69, 74]): sig.add(cp.play_pitched(cp.HARP, m, 0.2, 0.8, release=0.8), aft + 0.05 + i * 0.12, 0.5)
    put(fx, grains(S[5] - S[3], 2500, 9000, 700), S[3] - 0.2, 0.7)                  # salt pouring on screen
    c0 = S[4] - 0.2
    for i, th in enumerate([10, 20, 30, 36, 40]):
        for q in np.arange(c0, forty + 0.6, 0.01):
            x = min(1, max(0, (q - c0) / (forty + 0.3 - c0))); d = max(1, round(40 * (1 if x >= 1 else 1 - 2 ** (-10 * x))))
            if d >= th: cp.tick(sig, q, i); break
    react(forty + 0.1)
    sig.add(cp.hit("Conga-Tap1", 0), S[6] + 0.3, 0.35); sig.add(cp.hit("Conga-Tap1", 1), S[6] + 0.62, 0.25)   # heart beat on screen
    cJar = jars - 2.5
    for t in (cJar + 0.45, cJar + 1.1): sig.add(cp.hit("LogDrumHi_MedM", 2), t, 0.35)
    put(fx, step(), jars - 0.45, 0.6); sig.add(cp.hit("Claves1_Hit", 1, 0.7, 0.6), jars - 0.18, 0.5); sig.add(cp.hit("Claves1_Hit", 2, 0.6, 0.62), jars - 0.04, 0.4)   # tap-tap on the jar
    for i in range(14): put(fx, rustle(0.5), S[9] - 0.3 + i * 0.22, 0.5, -0.3 + 0.05 * i)   # linen strips on screen
    for i in range(3): sig.add(cp.hit("Triangle6-Hit", i, 0.6), S[10] - 0.3 + 0.4 + i * 0.35, 0.18)   # amulets appear
    sig.add(cp.hit("Triangle6-Hit", 2, 0.6), S[11] + 0.9, 0.2)   # wedjat eye charm
    cC = S[14] - 0.3; put(fx, scrape(0.5), cC + 0.4, 0.8); sig.add(cp.hit("Tumba-HitN", 0), cC + 0.78, 0.8); sig.add(cp.hit("LogDrumLo_MedM", 0), cC + 0.78, 0.6)
    sig.add(cp.hit("Quinto-HitN", 2), cC + 0.95, 0.4); put(fx, step(), cC + 1.25, 0.6); put(fx, step(), cC + 3.2, 0.3, -0.6)
elif EP == "ep03":
    crack_()
    [harp((74, 78), t, 0.10, 0.36, 0.2, 0.9) for t in cue("rako", "hop")]
    sig.add(cp.play_pitched(cp.HARP, 50, 0.9, 0.9, release=1.6), wt(5, "kuollut"), 0.6); [(thump(t, 0.55), put(fx, step(), t + 0.02, 0.5)) for t in cue("kivi", "hop")]
    [put(fx, step(), t, 0.42, 0.5 - 0.15 * i) for i, t in enumerate(cue("sana", "step"))]; [wood(t, 0.34, 1.5, 0.35) for t in [cue("sana", "whoosh")[0] - 0.30] if cue("sana", "whoosh")]
    for t in cue("sana", "whoosh"): hiss(t, 0.45, 0.45, 350, 3000, a=0.12, r=0.25)
    for t in cue("sana", "crash"): [wood(t + d, g_, r_, 0.8) for d, g_, r_ in ((0, 0.55, 0.75), (0.16, 0.34, 0.9), (0.27, 0.2, 1.05))]      # it lands somewhere out of the picture
    for t in cue("sana", "thud"): wood(t, 0.9, 0.7, 0.35); sig.add(cp.hit("Tumba-HitN", 0, 0.8, 0.7), t, 0.6, 0.3); sig.add(cp.play_pitched(cp.HARP, 74, 0.5, 0.9, release=1.2), t + 0.12, 0.6, 0.2)
    for t in cue("sana", "sizzle"): hiss(t, TOTAL * 0 + 1.9, 0.26, 2600, 9000, mod=lambda x: 0.7 + 0.3 * np.sin(x * 23), a=0.8, r=0.6); harp((62, 66, 69, 74, 78, 81), wt(9, "kuume") - 0.05, 0.09, 0.40, 0.14, 0.7)      # hot iron, and the thermometer climbs
    [thump(t, 0.5) for t in cue("sana", "hop")]; [hiss(t - 0.03, 0.10, 0.5, 900, 5000, a=0.03, r=0.06) for t in cue("mitta", "step")]      # the mercury is shaken down
    for i, k in enumerate(["laskimo", "valtimo", "muste"]): sig.add(cp.hit("LogDrumHi_MedM", i), wt(10, k) - 0.02, 0.5); sig.add(cp.play_pitched(cp.HARP, [69, 66, 50][i], 0.3, 0.8, release=0.9), wt(10, k), 0.45)
    c = wt(12, "sanatkin") - 0.45; put(fx, np.frombuffer(subprocess.check_output(["ffmpeg", "-v", "error", "-i", os.environ["SWITCH"], "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"]), np.float32), c + 0.5, 0.9)   # the lamp: a real switch (CC0)
elif EP == "ep04":
    crack_(); steps_("rako"); [wood(t, 0.5, 1.6, 0.1) for t in cue("rako", "catch")]; [dig_(t, 0.5) for t in cue("rako", "dig")]
    [dig_(t) for t in cue("lapio", "dig")]; [(hiss(t, 0.35, 0.35, 300, 2600, a=0.1, r=0.2), put(fx, grains(0.35, 600, 4500, 900), t + 0.45, 0.9, -0.4)) for t in cue("lapio", "throw")]
    for t in cue("lapio", "clang"): dig_(t, 0.5); sig.add(cp.hit("Triangle6-HitM", 0, 0.9, 0.42), t, 0.34, 0.1); sig.add(cp.hit("LogDrumHi_MedM", 0, 1.0, 1.5), t, 0.8, 0.1); sig.add(cp.hit("Tumba-HitN", 0), t, 0.6)          # the spade hits something
    put(fx, grains(0.5, 500, 4000, 900), wt(1, "osui") + 0.65, 1.2, 0.1); tada_("lapio"); steps_("ihme"); [wood(t, 0.42, 1.25 + 0.1 * i, -0.2) for i, t in enumerate(cue("ihme", "knock"))]
    [put(fx, splash(), t, 0.5) for t in cue("uinti", "splash")]; [stroke_(t, 0.42) for t in cue("uinti", "stroke")]; [wood(t, 0.16, 0.55, 0.5 * (-1) ** i) for i, t in enumerate(cue("riippu", "creak"))]; tada_("riippu", (69, 74, 77, 81))
    for k, n in (("kolmekym", 6), ("kahdeksan", 4)):
        for i in range(n): sig.add(cp.hit("LogDrumHi_MedM", i, 0.7), wt(3, k) + i * 0.115, 0.34, -0.2 + 0.1 * i)                                                    # counting
    for i in range(4): sig.add(cp.play_pitched(cp.HARP, [74, 77, 81, 86][i], 0.1, 0.6, release=0.5), wt(3, "reikä") + i * 0.09, 0.32)                             # a hole in every one
    a, p, w_, e = S[6] - 0.3 + 0.35, wt(6, "pyramidit"), wt(6, "pyörä"), wt(7, "pajusta") - 0.1
    for t0, t1, hi, lo in ((a, p, 81, 65), (p + 0.1, w_, 65, 60), (w_ + 0.35, e - 0.62, 60, 38)):                                                               # down through time, lower and lower
        sc_ = [m for m in range(hi, lo - 1, -1) if m % 12 in (2, 4, 5, 7, 9)]
        for i, m in enumerate(sc_): sig.add(cp.play_pitched(cp.HARP, m, 0.2, 0.6, release=0.9), t0 + (t1 - t0) * (0.5 - 0.5 * math.cos(math.pi * i / max(1, len(sc_) - 1))), 0.34, 0.2 * math.sin(i))
    for t0, g in ((p, 0.5), (w_, 0.5), (e - 0.62, 1.0)): sig.add(cp.hit("LogDrumLo_MedM", 1), t0, 0.6 * g + 0.2); sig.add(cp.hit("Tumba-HitN", 1), t0, 0.7 * g)
    r0, r1 = wt(7, "pajusta") + 0.1, S[8] - 0.6; pent = [50, 53, 57, 60, 62, 65, 69, 72, 74, 77, 81, 84, 86]
    for i in range(13): sig.add(cp.play_pitched(cp.HARP, pent[i], 0.14, 0.55, release=0.5), r0 + (r1 - r0) * i / 12, 0.26, -0.3 + 0.05 * i)                      # a row of knots, a string
    u = wt(9, "silloin") - 0.2; b_ = wt(9, "ehkä") - 0.3; n_ = int((b_ - u + 0.8) * SR); wv = bp(rng.standard_normal(n_).astype(np.float32), 180, 1500); put(fx, wv * np.sin(np.linspace(0, np.pi, n_)) ** 0.7 * (0.75 + 0.25 * np.sin(np.arange(n_) / SR * 5.1)) * 0.8, u, 0.55)      # water coming in
    put(fx, splash(), wt(9, "kaatui"), 0.9)
elif EP == "ep05":
    n_ = int((S[1] + 0.2) * SR); x = bp(rng.standard_normal(n_).astype(np.float32), 220, 2600); put(fx, x * (0.55 + 0.45 * np.sin(np.arange(n_) / SR * 1.9 - 1) ** 3) * np.minimum(1, (n_ - np.arange(n_)) / (0.8 * SR)), 0.0, 0.19)      # the storm outside
    crack_(); [put(fx, splash(), t, 0.8) for t in cue("rako", "splash")]; [wood(t, 0.24, 1.0 + 0.12 * (i % 3), 0.1 * (-1) ** i) for i, t in enumerate(cue("rako", "step"))]; [hiss(t, 1.7, 0.40, 160, 1500, a=0.7, r=0.7) for t in cue("rako", "wave")]
    steps_("moykky"); [flute((69, 66), t, 0.24, 0.30, 0.3) for t in cue("moykky", "shrug")]; [(wood(t, 0.3, 0.8, 0.4), wood(t + 0.36, 0.2, 1.1, 0.4)) for t in cue("kampi", "crank")]
    [harp((74, 81), t, 0.16, 0.5, 0.4, 1.4, -0.3) for t in cue("kopio", "tada")]
    put(fx, splash(), wt(1, "hylyn") - 0.35, 0.7); deep(wt(1, "hylyn") - 0.2, S[2] - wt(1, "hylyn") + 0.3); deep(S[10] - 0.3, tl["end"] - S[10] + 0.3, 0.4)
    h = wt(3, "hammasratas"); sig.add(cp.hit("Triangle6-Hit", 1, 0.8), h, 0.3)
    for i, m in enumerate([62, 65, 69, 74]): sig.add(cp.play_pitched(cp.HARP, m, 0.2, 0.7, release=0.9), h + i * 0.1, 0.42)
    def tick_(t0, t1, step_, g=0.30):      # the gears: small wooden clicks, close together
        for i, t in enumerate(np.arange(t0, t1, step_)): sig.add(cp.hit("LogDrumHi_MedM", i, 0.5, 2.6 if i % 2 else 2.9, 0.06), t, g * (1.0 if i % 2 == 0 else 0.7), 0.25 * (-1) ** i)
    tick_(S[4] - 0.3, S[5] - 0.2, 1 / 2.6 / 2); tick_(S[5] + 0.1, S[6] - 0.4, 0.18, 0.24); tick_(S[9] - 0.3, S[10] - 0.4, 1 / 2.6 / 2)
    for k, m in (("auringon", 81), ("kuun", 74)): sig.add(cp.hit("Triangle6-Hit", 0, 0.6), wt(5, k) + 0.25, 0.22); sig.add(cp.play_pitched(cp.HARP, m, 0.4, 0.8, release=1.2), wt(5, k) + 0.25, 0.5)
    p_ = wt(6, "pimenee") + 0.25; sig.add(cp.play_pitched(cp.HARP, 38, 1.5, 1.0, release=2.0), p_, 0.9); sig.add(cp.hit("Tumba-HitN", 0), p_, 0.8); sig.add(cp.play_pitched(cp.FLUTE, 81, 1.4, 0.5, scoop=0.3, release=0.8), p_ + 0.1, 0.3, 0.3)      # it goes dark
elif EP == "ep06":
    def clang(t0, g=1.0, r=1.0):      # a bronze ball in a bronze mouth
        sig.add(cp.hit("Triangle6-Hit", 0, 0.9, 0.36 * r), t0, 0.55 * g); sig.add(cp.hit("Triangle6-Hit", 1, 0.7, 0.23 * r), t0 + 0.005, 0.5 * g); sig.add(cp.hit("LogDrumLo_MedM", 0), t0, 0.7 * g); sig.add(cp.hit("Triangle6-Hit", 2, 0.4, 0.37 * r), t0 + 0.13, 0.16 * g)
    def croak(t0, g=0.5):
        for i in range(5): sig.add(cp.hit("LogDrumLo_MedM", i, 0.6, 0.62 + 0.03 * i, 0.05), t0 + i * 0.035, g * (0.5 + 0.12 * i), 0.2)
    crack_(); tada_("rako", (74, 77, 81))
    o = wt(0, "kummallisen") - 0.25; put(fx, scrape(0.6), o, 0.7); sig.add(cp.hit("Triangle6-Hit", 0, 0.8, 0.2), o + 0.45, 0.4); sig.add(cp.hit("Tumba-HitN", 0), o + 0.45, 0.7)
    for i, m in enumerate([62, 64, 67, 69, 71, 74, 76, 79]): sig.add(cp.play_pitched(cp.HARP, m, 0.12, 0.65, release=0.6), wt(1, "kahdeksan") + i * 0.09, 0.36, -0.35 + 0.1 * i)
    croak(wt(2, "auki") + 0.45, 0.42); croak(wt(2, "auki") + 0.80, 0.28)
    q0, q1 = wt(3, "järisi") - 0.1, wt(3, "pudotti") + 0.1; rumble(q0, q1 - q0 + 0.7, -0.8, 0.5, 0.8); clang(q1 + 0.40, 0.45, 1.5)
    g_ = wt(4, "suunnasta"); sig.add(cp.play_pitched(cp.HARP, 50, 0.6, 0.9, release=1.4), g_, 0.6, -0.5); sig.add(cp.play_pitched(cp.HARP, 62, 0.4, 0.8, release=1.2), g_ + 0.14, 0.5, -0.6)
    clang(wt(5, "klonk") + 0.28, 1.25); [thump(t, 0.45) for t in cue("klonk", "hop")]; [(put(fx, step(), t, 0.5), wood(t, 0.16, 0.7)) for t in cue("klonk", "pat")]; [flute((69, 66), t, 0.24, 0.30, 0.3) for t in cue("klonk", "shrug")]
    for i in range(5): sig.add(cp.hit("Tumba-HitN", i, 0.5), S[6] - 0.3 + 0.3 + i * math.pi / 5.2, 0.32, 0.3 * (-1) ** i)      # it rocks
    far = wt(7, "kaukana") - 0.3; h0, k_ = S[7] - 0.25, 0
    while h0 < far - 0.1:      # hooves: three beats and a breath
        for j, (d, g) in enumerate(((0, .5), (.095, .42), (.20, .72))): sig.add(cp.hit("LogDrumLo_MedM", k_ + j, 0.6, 1.25 - 0.1 * j, 0.09), h0 + d, g * 0.6, -0.5 + 1.0 * (h0 - S[7]) / max(1, far - S[7]))
        h0 += 0.43; k_ += 1
    rumble(far + 0.1, S[8] - far - 0.5, -0.5, -0.3, 0.9, 0.15)
    i_ = wt(8, "sitä") - 0.25; sig.add(cp.play_pitched(cp.FLUTE, 71, 0.5, 0.5, scoop=0.6, release=0.3), i_, 0.34, 0.2); sig.add(cp.play_pitched(cp.FLUTE, 69, 1.0, 0.5, release=0.6), i_ + 0.5, 0.32, 0.2)
    j_ = wt(9, "järistyksen"); n_ = int((S[10] - 0.4 - j_) * SR); tt = np.arange(n_) / SR; put(fx, (np.sign(np.sin(2 * np.pi * 88 * tt)) * 0.05 + bp(rng.standard_normal(n_).astype(np.float32), 60, 400) * 0.5).astype(np.float32) * (0.5 + 0.5 * np.sin(tt * 31)) * (1 - np.exp(-tt * 6)) * np.exp(-np.maximum(0, tt - 0.9) * 0.62), j_, 0.5)      # the phone hums as the ground moves
    l_ = wt(10, "sammakko") + 0.15; clang(l_ + 0.45, 0.8, 1.2); croak(l_ + 0.75, 0.6); [(croak(t - 0.42, 0.32), thump(t, 0.42)) for t in cue("sammakko", "hop")]
elif EP == "ep07":
    go, jet = wt(2, "pyöriä") - 0.35, wt(1, "suihkusi") - 0.1
    def turn(t): u = np.maximum(0, t - go); return np.where(u < 1.6, 0.42 * u * u, 0.42 * 2.56 + (u - 1.6) * 1.344)
    sp = lambda t: 0.35 + 0.65 * (0.5 + 0.5 * np.cos(4 * np.pi * turn(t))) ** 2      # two jets: two puffs to a turn
    fire(S[1] - 0.3, jet - S[1] + 0.6, 0.6); boil(S[1] + 0.1, jet - S[1] + 0.5, 0.6); hiss(jet, S[2] - 0.2 - jet, 0.34, a=0.5); hiss(S[2] - 0.3, S[3] - S[2], 0.17, mod=sp); hiss(S[4] - 0.3, S[5] - S[4], 0.17, mod=sp); hiss(S[7] - 0.3, S[8] - S[7], 0.10, mod=sp); hiss(S[10] - 0.3, tl["end"] - S[10], 0.08, mod=sp)
    crack_(); [thump(t, 0.4) for t in cue("rako", "land")]; [flute((74, 69), t, 0.24, 0.30, 0.3) for t in cue("ihme", "shrug")]; steps_("lataus", 0.4, -0.4); [thump(t, 0.45) for t in cue("lataus", "hop")]; tada_("raha")
    for t in cue("ihme", "clap"): n_ = int(0.09 * SR); put(fx, bp(rng.standard_normal(n_).astype(np.float32), 500, 2600) * env(n_, 0.002, 0.018), t, 0.7)      # mittens clap
    f_, o_ = wt(5, "temppelin") - 0.1, wt(5, "aukesivat") - 0.1; fire(f_, S[6] - 0.4 - f_, 0.55); put(fx, scrape(1.15), o_, 1.1); sig.add(cp.hit("Tumba-HitN", 0), o_ + 1.05, 0.8)
    for i, m in enumerate([62, 65, 69, 74, 77]): sig.add(cp.play_pitched(cp.HARP, m, 0.2, 0.7, release=1.0), o_ + 0.75 + i * 0.09, 0.42, -0.2 + 0.1 * i)
    c_ = wt(6, "kolikko") - 0.25 + 0.42
    for i, (d, g) in enumerate(((0, .5), (.11, .28), (.19, .16), (.24, .09))): sig.add(cp.hit("Triangle6-Hit", 3 + i % 2, 0.7, 1.35 + 0.04 * i, 0.22), c_ + d, g)      # a coin on a plate
    sig.add(cp.hit("LogDrumHi_MedM", 1), c_ + 0.12, 0.5); w0, w1 = wt(6, "antoi"), wt(6, "antoi") + 1.5; hiss(w0, w1 - w0, 0.20, 500, 4200, a=0.08, r=0.25); boil(w0, w1 - w0, 0.45); sig.add(cp.hit("LogDrumHi_MedM", 3), w1 + 0.05, 0.45); sig.add(cp.hit("LogDrumLo_MedM", 0), w1 + 0.42, 0.4)
    y0, y1 = S[7] + 0.05, wt(7, "myöhemmin") + 0.2
    for i in range(26): sig.add(cp.hit("LogDrumHi_MedM", i, 0.5, 1.6, 0.06), y0 + (y1 - y0) * math.acos(1 - 2 * (i + 0.5) / 26) / math.pi, 0.22, 0.3 * (-1) ** i)      # years
    sig.add(cp.play_pitched(cp.HARP, 50, 1.0, 0.9, release=1.5), y1, 0.6); sig.add(cp.hit("Tumba-HitN", 1), y1, 0.7)
    tr = wt(8, "sitten") - 0.25
    for i, t in enumerate(np.arange(S[8] - 0.2, tr - 0.2, 0.75)): sig.add(cp.hit("LogDrumLo_MedM", i, 0.8, 0.6), t, 0.5); hiss(t + 0.12, 0.42, 0.24, 700, 5200, a=0.03, r=0.3)      # the beam engine
    t, k_ = tr, 0
    while t < S[9] - 0.35: hiss(t, 0.16, 0.55 if k_ % 4 == 0 else 0.36, 350, 4200, a=0.012, r=0.12); sig.add(cp.hit("LogDrumLo_MedM", k_, 0.5, 0.8, 0.08), t, 0.3, -0.4 + 0.8 * (t - tr) / max(0.1, S[9] - tr)); t += max(0.12, 0.26 - 0.018 * k_); k_ += 1      # the train
    n_ = int((S[10] - 0.3 - S[9] + 0.3) * SR); tt = np.arange(n_) / SR; x = bp(rng.standard_normal(n_).astype(np.float32), 200, 2600); put(fx, (x * (0.3 + 0.7 * tt / tt[-1]) * (0.7 + 0.3 * np.sin(2 * np.pi * (2 * tt + 2.2 * tt * tt))) * np.minimum(1, (n_ - np.arange(n_)) / (0.3 * SR))).astype(np.float32), S[9] - 0.3, 0.42)      # the wheel gathers speed
    l_ = wt(9, "sähköä")
    for i, m in enumerate([62, 69, 74, 77, 81]): sig.add(cp.play_pitched(cp.HARP, m, 0.3, 0.8, release=1.2), l_ + i * 0.06, 0.46)
    sig.add(cp.hit("Triangle6-Hit", 0, 0.6), l_, 0.18)
    for i, m in enumerate([74, 81]): sig.add(cp.play_pitched(cp.HARP, m, 0.2, 0.8, release=0.9), S[10] + 0.1 + i * 0.12, 0.42)
elif EP == "ep08":
    def slide(t0, d, v0=1.0, g=0.5):      # bone on ice: a dry, high hush that dies with the speed
        n_ = int(d * SR); tt = np.arange(n_) / SR; e_ = v0 * np.exp(-1.05 * tt); x = bp(rng.standard_normal(n_).astype(np.float32), 700, 5200) * e_ ** 1.3 + bp(rng.standard_normal(n_).astype(np.float32), 120, 420) * 1.2 * e_; put(fx, (x * np.minimum(1, tt / 0.03) * np.minimum(1, (n_ - np.arange(n_)) / (0.12 * SR))).astype(np.float32), t0, g)
    def pole(t0): put(fx, grains(0.10, 1800, 7000, 2600), t0 - 0.01, 1.6); sig.add(cp.hit("LogDrumHi_MedM", 2, 0.8, 1.5, 0.08), t0, 0.5)
    def crack(t0, g=0.6):      # the lake talks: a long falling note through the ice
        n_ = int(0.9 * SR); tt = np.arange(n_) / SR; f_ = 95 + 900 * np.exp(-tt / 0.05); put(fx, (np.sin(2 * np.pi * np.cumsum(f_) / SR) * np.exp(-tt / 0.22) * 0.5).astype(np.float32), t0, g, 0.4)
    crack(0.35, 0.5); crack(S[7] + 0.2, 0.35); u = wt(1, "luut") - 0.12
    for i in (0, 1): put(fx, step(), S[1] - 0.3 + 0.35 + 0.42 * i, 1.5, -0.3 + 0.6 * i); v_ = wt(1, "sidon") + 0.15 + 0.3 * i; slide(v_, 0.6, 1.0, 0.8); sig.add(cp.hit("LogDrumLo_MedM", i, 0.9, 1.2), v_ + 0.45, 0.7); sig.add(cp.hit("Tumba-HitN", i), v_ + 0.45, 0.4); put(fx, rustle(0.5), u + 0.15 * i, 1.0)
    crack_(); [slide(t, 0.35, 1.0, 0.7) for t in cue("rako", "slip")]; [(thump(t, 0.6), slide(t, 0.7, 1.0, 0.6)) for t in cue("rako", "land")]; [flute((69, 66), t, 0.24, 0.28, 0.3) for t in cue("rako", "shrug")]
    for i, t in enumerate(cue("potku", "slip")): put(fx, scrape(0.22) * 0.6, t - 0.02, 0.7); slide(t, 0.5, 1.0, 0.75)
    q = wt(3, "lipesi") - 0.05; sig.add(cp.play_pitched(cp.FLUTE, 74, 0.5, 0.6, scoop=-5, release=0.3), q - 0.1, 0.4); [(thump(t, 0.85), wood(t, 0.4, 0.8)) for t in cue("potku", "land")]
    p1 = wt(4, "työnnä") + 0.1
    for t_, d in cue("sauva", "glide"): slide(t_, max(0.4, d - t_), 1.0, 0.85)
    [pole(t) for t in cue("sauva", "push")]
    r0, r1 = wt(5, "tutkijat") - 0.2, S[6] - 0.1; rr = r0 + (r1 - r0) * 0.62
    for i, t in enumerate(np.arange(r0, r1, 0.21)): put(fx, step(), t, 0.42, -0.5)      # one walks
    for k in (0, 0.18, 0.36, 0.54, 0.72): slide(r0 + (rr - r0) * k, (rr - r0) * 0.18, 0.8, 0.5)      # one slides
    for i, m in enumerate([62, 65, 69, 74]): sig.add(cp.play_pitched(cp.HARP, m, 0.2, 0.8, release=1.0), rr + i * 0.08, 0.46)
    steps_("tyhja"); [sig.add(cp.play_pitched(cp.FLUTE, 88, 0.12, 0.35, scoop=1.5, release=0.1), t, 0.16, 0.3) for t in cue("tyhja", "squeak")]; [flute((69, 66), t, 0.24, 0.30, 0.3) for t in cue("tyhja", "shrug")]
    [slide(a_, b_ - a_, 1.0, 0.9) for a_, b_ in cue("yli", "glide")]; tada_("yli", (69, 74, 78, 81))
    b_ = wt(8, "metallinen") + 0.1; sig.add(cp.hit("Triangle6-Hit", 1, 0.8, 1.2), b_, 0.28)
    for i, t in enumerate(np.arange(wt(8, "silloin"), S[9] - 0.4, 0.42)): slide(t, 0.42, 1.0, 0.55)      # strokes with an edge
    i0 = wt(9, "suorinta") - 0.3; crack(i0 + 0.1, 0.5)
    for i, m in enumerate([74, 77, 81, 86, 89]): sig.add(cp.play_pitched(cp.HARP, m, 0.2, 0.55, release=1.4), i0 + 0.15 + i * 0.13, 0.34, 0.3 * (-1) ** i)
elif EP == "ep09":
    for i, m in enumerate([50, 57, 62, 69, 74, 78]): sig.add(cp.play_pitched(cp.HARP, m, 0.3, 0.6, release=1.8), 2.2 + i * 0.28, 0.34, -0.3 + 0.12 * i)      # up to the hole in the roof
    r_ = wt(1, "rautaa"); [sig.add(cp.hit("Triangle6-Hit", i, 0.7, 0.8 + 0.1 * i, 0.3), r_ - 0.4 + i * 0.06, 0.3) for i in range(3)]; sig.add(cp.hit("LogDrumLo_MedM", 0), r_ + 0.38, 0.8); sig.add(cp.hit("Tumba-HitN", 0), r_ + 0.38, 0.7)
    crack_(); steps_("rako", 0.3); [thump(t, 0.5) for t in cue("rako", "land")]; steps_("salaisuus"); [wood(t, 0.42, 1.0 + 0.12 * i, 0.2) for i, t in enumerate(cue("salaisuus", "knock"))]; [thump(t, 0.4) for t in cue("salaisuus", "hop")]; steps_("seina"); tada_("seina", (69, 74, 77))
    [stroke_(t, 0.22, 0.2 * (-1) ** i) for i, t in enumerate(cue("sekoitus", "stir"))]; steps_("tomistus", 0.34); [thump(t, 0.8) for t in cue("tomistus", "stomp") + cue("tomistus", "hop")]
    rumble(S[3] - 0.35, S[4] - S[3] + 0.6, -0.2, 0.2, 1.5, 0.05); fire(S[3] - 0.3, S[4] - S[3] + 0.4, 0.6); sig.add(cp.hit("LogDrumLo_MedM", 0, 1.0, 0.45), S[3] - 0.25, 1.0); sig.add(cp.hit("Tumba-HitN", 0, 1.0, 0.6), S[3] - 0.25, 1.0)
    a, b, d, e_ = wt(4, "kalkkia") - 0.2, wt(4, "vettä") - 0.2, wt(4, "kiviä") - 0.2, wt(4, "tulivuoren") - 0.1
    put(fx, grains(0.9, 1200, 6000, 1500), a + 0.25, 0.75); hiss(b + 0.2, 0.9, 0.22, 400, 3800, a=0.08, r=0.3); boil(b + 0.2, 0.9, 0.4)
    for i in range(11): sig.add(cp.hit("LogDrumLo_MedM", i, 0.6, float(rng.uniform(1.0, 1.7)), 0.09), d + 0.3 + i * 0.06, 0.42, float(rng.uniform(-0.4, 0.4)))
    put(fx, grains(1.0, 500, 3000, 2200), e_ + 0.25, 0.65); put(fx, scrape(0.8), wt(4, "tuhkaa") + 0.25, 0.9)
    m_ = wt(5, "kovettui") - 0.1; put(fx, splash(), m_, 0.6); deep(m_, S[6] - 0.4 - m_, 0.5)
    for i in range(5): sig.add(cp.play_pitched(cp.HARP, [74, 78, 81, 86, 90][i], 0.1, 0.5, release=0.8), wt(6, "valkoisia") + i * 0.11, 0.26, 0.3 * (-1) ** i)
    cr, ra, li = wt(7, "halkeaa") - 0.3, wt(7, "sade") - 0.2, wt(7, "täyttää") - 0.6
    for i, t in enumerate((0, .07, .11, .2, .27, .38, .5)): n_ = int(0.05 * SR); put(fx, bp(rng.standard_normal(n_).astype(np.float32), 500, 6500) * env(n_, 0.001, 0.010), cr + t, 2.2 * (1 - 0.09 * i), 0.4 - 0.12 * i)      # it cracks
    put(fx, scrape(0.55), cr, 1.0); sig.add(cp.hit("LogDrumLo_MedM", 0, 1.0, 0.6), cr, 0.8); hiss(ra, S[8] + 0.5 - ra, 0.24, 900, 7800, a=0.5, r=0.8); put(fx, grains(S[8] - ra, 1500, 6000, 90), ra, 1.0)
    pent = [50, 57, 62, 64, 66, 69, 74, 76, 78, 81]
    for i, m in enumerate(pent): sig.add(cp.play_pitched(cp.HARP, m, 0.2, 0.62, release=1.2), li + (S[8] + 0.7 - li) * i / 9, 0.40, 0.3 - 0.06 * i)      # and closes
    s_ = wt(10, "millä") - 0.25
    for i in (0, 1): put(fx, step(), s_ + 0.12 + 0.16 * i, 1.5, -0.3 + 0.6 * i); sig.add(cp.hit("LogDrumLo_MedM", i, 0.8, 1.1), s_ + 0.12 + 0.16 * i, 0.5, -0.3 + 0.6 * i)
elif EP == "ep10":
    def drop(t0, g=0.6, hi=1.0):      # one drop into a full bowl
        m = int(0.16 * SR); tt = np.arange(m) / SR; put(fx, (np.sin(2 * np.pi * (620 * hi * tt + 3800 * tt * tt)) * np.exp(-tt / 0.034) * np.minimum(1, tt / 0.002)).astype(np.float32), t0, g, 0.1); put(fx, bp(rng.standard_normal(m).astype(np.float32), 2500, 8000) * env(m, 0.001, 0.008), t0, g * 0.5)
    d0 = wt(3, "valuu") - 0.2; tf_ = 0.16 + math.sqrt(2 * (1700 - 1236) / 3400)
    for i in range(3): drop(wt(1, "tippua") - 0.95 + 0.62 + i * 0.5, 0.5, 1 + 0.12 * i)
    for i, t in enumerate(np.arange(d0 + tf_, S[7] - 0.35, 0.42)): drop(t, 0.42, 1 + 0.10 * math.sin(i * 1.9))
    dk = wt(0, "mutta") - 0.2
    for i, m in enumerate([86, 81, 78, 74, 69, 66, 62]): sig.add(cp.play_pitched(cp.HARP, m, 0.3, 0.5, release=1.6), dk + i * 0.16, 0.30, 0.3 - 0.1 * i)      # night falls
    v_ = wt(4, "viivoja") - 0.25
    for i in range(12): sig.add(cp.hit("LogDrumHi_MedM", i, 0.6, 1.5 + 0.04 * i, 0.07), v_ + i * 0.07, 0.26)
    for t_ in (wt(4, "viivalta"), wt(4, "kulunut") + 0.35): sig.add(cp.hit("Triangle6-Hit", 0, 0.7, 0.5), t_, 0.30); sig.add(cp.play_pitched(cp.HARP, 74, 0.6, 0.8, release=1.4), t_, 0.50)
    a, b = wt(5, "talvella"), wt(5, "joten")
    for i, m in enumerate([62, 63, 66, 69, 70, 74]): sig.add(cp.play_pitched(cp.FLUTE, m, 0.22, 0.4, release=0.3), a + (b - a) * i / 6, 0.22, 0.3)
    for m_ in (1, 2):
        for i in range(4): sig.add(cp.hit("LogDrumHi_MedM", i + m_, 0.6, 1.2 + 0.1 * i, 0.07), wt(6, "jokaisella") + (m_ - 1) * 0.18 + i * 0.06, 0.28, 0.3 * (-1) ** i)
    st = wt(8, "vesivaras") - 0.45; put(fx, splash(), st, 0.7)
    for i in range(9): sig.add(cp.hit("LogDrumLo_MedM", i, 0.6, 1.5, 0.06), st + 0.62 + i * 0.105, 0.34, min(1, -0.1 + 0.12 * i))      # and away
    tw = wt(9, "kaksitoista") - 0.1
    for i in range(12): sig.add(cp.play_pitched(cp.HARP, [62, 63, 66, 67, 69, 70, 72, 74, 75, 78, 79, 81][i], 0.1, 0.6, release=0.9), tw + i * 0.075, 0.34, -0.3 + 0.05 * i)
    crack_(); [sig.add(cp.hit("LogDrumHi_MedM", i, 0.5, 2.4, 0.06), t, 0.26) for i, t in enumerate(cue("rako", "tick"))]; tada_("kylpy", (69, 74, 77)); [wood(t, 0.15, 0.55, 0.4 * (-1) ** i) for i, t in enumerate(cue("viisari", "creak"))]; tada_("viisari", (69, 74, 77, 81))
elif EP in ("ep12", "ep13", "ep14"):      # the puppet films: every shot says itself when something sounds (cues.json, written by workshop/g12..g14.py)
    if EP == "ep12":
        def glass(t0, g=0.6, pan=0.3): sig.add(cp.hit("LogDrumHi_MedM", int(t0 * 7), 0.8, 2.3, 0.05), t0, g, pan); sig.add(cp.hit("Triangle6-HitM", int(t0 * 5), 0.4, 1.9, 0.05), t0, g * 0.22, pan); n_ = int(0.03 * SR); put(fx, bp(rng.standard_normal(n_).astype(np.float32), 1500, 7000) * env(n_, 0.0005, 0.006), t0, g * 1.2, pan)      # a wooden knob on a pane
        lamp = lambda t0: harp((69, 74, 77), t0)
        def cobble(t0, g=0.5, pan=0.0): put(fx, step(), t0, g, pan); sig.add(cp.hit("LogDrumLo_MedM", int(t0 * 3), 0.5, 1.7, 0.05), t0, g * 0.35, pan)
        def clink(t0, k=0, g=0.5):
            for d, q_ in ((0, 1.), (.07, .45), (.12, .22)): sig.add(cp.hit("Triangle6-Hit", k + int(d * 30), 0.7, 1.42 + 0.07 * k, 0.16), t0 + d, g * q_)
        for sh, g_ in (("koputus", 0.5), ("kulku", 0.40), ("ikkuna", 0.72), ("tv", 0.40)): [glass(t, g_) for t in cue(sh, "tap")]
        for sh in ("koputus", "kulku", "ikkuna", "herneikkuna"): [lamp(t) for t in cue(sh, "lamp")]
        for sh in ("koputus", "loppu"): [thump(t) for t in cue(sh, "hop")]
        for sh, g0, g1 in (("ammatti", 0.22, 0.60), ("kulku", 0.20, 0.55), ("loppu", 0.40, 0.45)): st_ = cue(sh, "step"); [cobble(t, g0 + (g1 - g0) * i / max(1, len(st_) - 1), 0.15 * (-1) ** i) for i, t in enumerate(st_)]
        [(wood(t, 0.7, 1.5), sig.add(cp.hit("LogDrumHi_MedM", 1, 0.7, 1.2, 0.06), t, 0.4)) for t in cue("ammatti", "tok")]; [harp((65, 69, 72), t, 0.11, 0.46) for t in cue("ammatti", "salute")]
        [clink(t, i) for i, t in enumerate(cue("kolikot", "coin"))]; [hiss(t, 0.20, 0.25, 600, 3200, a=0.03, r=0.14) for t in cue("kolikot", "toss")]
        [hiss(t, 0.16, 0.9, 700, 5200, a=0.01, r=0.10) for t in cue("putki", "blow")]; [glass(t, 0.42, 0.2 - 0.1 * i) for i, t in enumerate(cue("herneikkuna", "pea"))]; [(flute((72, 76, 79), t + 0.05), thump(t + 0.42)) for t in cue("putki2", "show")]
        for i, t in enumerate(cue("kuka", "head")): sig.add(cp.hit("LogDrumLo_MedM", i, 0.9, 1.15, 0.12), t, 0.75); sig.add(cp.hit("Tumba-HitN", i, 0.7), t, 0.4)      # on his head
        for t in cue("uni", "breath"): hiss(t, 0.9, 0.30, 250, 1100, a=0.5, r=0.35); hiss(t + 0.9, 0.85, 0.22, 180, 700, a=0.25, r=0.6)      # he sleeps: only breath
        [harp((74, 78), t, 0.14, 0.30) for t in cue("uni", "sun")]
        for i, t in enumerate(cue("tv", "disco")):      # 1970: four to the floor on a hand drum, a triangle in between
            sig.add(cp.hit("Tumba-HitN", i, 0.9, 0.78), t, 0.62); sig.add(cp.hit("Triangle6-HitM", i, 0.6, 1.3, 0.05), t + 0.20, 0.16, 0.2); sig.add(cp.play_pitched(cp.HARP, (57, 64, 60, 64, 62, 69, 65, 69)[i % 8], 0.10, 0.8, release=0.2), t + 0.10, 0.42, -0.1); sig.add(cp.play_pitched(cp.HARP, (69, 72, 69, 72, 74, 77, 74, 77)[i % 8], 0.08, 0.7, release=0.18), t + 0.30, 0.30, 0.2)
        def buzz(t0, d=0.36):      # a telephone on a wooden stool
            n_ = int(d * SR); x_ = np.arange(n_) / SR; y = (np.sin(2 * np.pi * 152 * x_) + 0.45 * np.sin(2 * np.pi * 304 * x_ + 1) + 0.25 * np.sin(2 * np.pi * 608 * x_)) * (0.8 + 0.2 * rng.random(n_)); y = bp(y.astype(np.float32), 120, 1800) * np.minimum(1, np.minimum(np.arange(n_), n_ - np.arange(n_)) / (0.02 * SR)); put(fx, y.astype(np.float32), t0, 0.16, 0.35)
        [buzz(t) for t in cue("puhelin", "ring")]; [(wood(t, 0.5, 1.7), flute((81, 76), t, 0.10)) for t in cue("puhelin", "wake")]
    elif EP == "ep13":
        def twig(t0, g=0.4, r=1.0, pan=0.0): sig.add(cp.hit("LogDrumLo_MedM" if int(t0 * 11) % 3 else "LogDrumHi_MedM", int(t0 * 7), 0.6, r * (1.2 + 0.25 * math.sin(t0 * 9)), 0.10), t0, g, pan); put(fx, grains(0.07, 900, 5200, 1500), t0, g * 1.1, pan)      # a willow twig knocks on wood
        for ab in cue("jatti", "grow")[:1] and [cue("jatti", "grow")]: [twig(t, 0.24 + 0.015 * i, 1.0 - 0.02 * i, 0.4 * (-1) ** i) for i, t in enumerate(np.arange(ab[0] + 0.1, ab[1], 0.24))]
        [harp((57, 64, 69, 72), t, 0.10, 0.42, 0.4, 1.6) for t in cue("jatti", "eyes")]
        for sh, g_ in (("nimi", 0.40), ("kirjaimet", 0.52), ("puikko", 0.52), ("karkaa", 0.30), ("oma", 0.42), ("peto", 0.0)): scratch(cue(sh, "scratch"), g_) if g_ else [scratch([(a_ + 0.17 * i, a_ + 0.17 * i + 0.12) for i in range(int((b_ - a_) / 0.17))], 0.45) for a_, b_ in cue(sh, "scratch")]
        for sh in ("jatti", "peto", "loppu"): [thump(t) for t in cue(sh, "hop")]
        [sig.add(cp.play_pitched(cp.HARP, m, 0.2, 0.75, release=0.8), t, 0.44) for m, t in ((74, wt(1, "kuusi")), (77, wt(1, "seitsemän")))]
        nv = wt(2, "novgorodissa"); sig.add(cp.play_pitched(cp.HARP, 50, 1.6, 0.8, release=2.0), nv, 0.42); sig.add(cp.play_pitched(cp.HARP, 62, 1.2, 0.6, release=1.8), nv + 0.12, 0.34); [(wood(t, 0.26, 1.25, 0.15 * (-1) ** i), put(fx, step(), t, 0.25)) for i, t in enumerate(cue("novgorod", "step"))]
        flute((74, 77, 81), wt(4, "piirtää"), 0.11)
        for i, t in enumerate(cue("hevonen", "hoof")): [sig.add(cp.hit("LogDrumLo_MedM", i + q, 0.7, 1.3 - 0.15 * q, 0.09), t + d, 0.42) for q, d in enumerate((0.0, 0.10, 0.24))]
        for t in cue("peto", "land"): sig.add(cp.hit("Tumba-HitN", 1, 0.9, 0.8), t, 0.85); rumble(t, 0.7, 0, 0, 0.7, a=0.01); [twig(t + d, 0.4, 0.8, 0.3) for d in (0.02, 0.09, 0.25)]
        [(harp((50, 57, 62, 65), t, 0.05, 0.46, 0.3, 0.9), wood(t, 0.5, 0.7)) for t in cue("peto", "roar")]
        [put(fx, step(), t, 0.35) for t in cue("kirje", "step")]; [harp((69, 72, 74, 77), t - 0.35, 0.12, 0.36, 0.2, 0.9, -0.3) for t in cue("kirje", "give")]; [(thump(t, 0.32), twig(t + 0.02, 0.30, 1.1, 0.4), flute((77, 81), t, 0.11, 0.26)) for t in cue("kirje", "hop")]
        for i, t0 in enumerate(cue("maa", "slap")):      # wet clay falls on wet clay
            sig.add(cp.hit("Tumba-HitN", i, 0.8, 0.62 + 0.03 * i), t0, 0.8); n_ = int(0.35 * SR); put(fx, bp(rng.standard_normal(n_).astype(np.float32), 90, 900) * env(n_, 0.004, 0.07), t0, 1.7); put(fx, bp(rng.standard_normal(n_).astype(np.float32), 700, 2600) * env(n_, 0.02, 0.05), t0 + 0.05, 0.35)
        [put(fx, step(), t, 0.4) for t in cue("maa", "hop")]; [harp((74, 77), t, 0.09, 0.34, 0.2, 0.8) for sh in ("nimi",) for t in cue(sh, "tada")]; [harp((62, 65, 69, 74, 77), t, 0.09, 0.46, 0.3, 1.4, -0.2) for t in cue("oma", "tada")]
    else:
        kn = cue("ovi", "knock"); [wood(t, 0.34 + 0.07 * i, 1.35, -0.2) for i, t in enumerate(kn)]      # something wants out
        for d0 in cue("ovi", "burst"): wood(d0, 0.8, 0.8, -0.2); hiss(d0, 2.2, 0.55, 260, 2400, a=0.06, r=1.2); harp((62, 66, 69, 74, 78, 81), d0 + 0.05, 0.07, 0.42, 0.4, 1.6, -0.3)
        for sh in ("ovi", "sota", "katoaa", "lisaa", "loppu"): [thump(t, 0.34) for t in cue(sh, "hop")]
        sig.add(cp.play_pitched(cp.HARP, 50, 1.0, 0.8, release=1.6), wt(1, "1712"), 0.45); n_ = int(0.75 * SR); [put(fx, (bp(rng.standard_normal(n_).astype(np.float32), 500, 3000) * np.sin(np.linspace(0, np.pi, n_))).astype(np.float32), t, 0.28) for t in cue("sivu", "ring")]      # wool drawn round the number
        for t in cue("sekaisin", "whirl"): [paper(t + 0.25 * i, 0.10, 0.40, 0.5 * (-1) ** i) for i in range(int((S[3] - 0.4 - t) / 0.25))]; hiss(t, max(0.6, S[3] - 0.4 - t), 0.30, 300, 2200, mod=lambda x: 0.6 + 0.4 * np.sin(x * 7), a=0.4, r=0.6)
        [wood(t, 0.26, 1.8) for t in cue("sekaisin", "grab")]; [paper(t, 0.24, 0.9) for t in cue("v1700", "rip")]
        for b0 in cue("sota", "boom"): sig.add(cp.hit("Tumba-HitN", 0, 1.0, 0.5), b0, 1.0); rumble(b0, 1.4, 0.2, -0.1, 1.5, a=0.005); hiss(b0 + 0.05, 1.8, 0.45, 180, 1500, a=0.03, r=1.4)
        for i, t in enumerate(cue("kolme", "thud")): wood(t, 0.6, 1.1 + 0.15 * i, -0.4 + 0.4 * i); sig.add(cp.play_pitched(cp.HARP, (62, 66, 73)[i], 0.3, 0.7, release=0.8), t, 0.36, -0.4 + 0.4 * i)
        [wood(t, 0.7, 0.75, 0.1) for t in cue("kuningas", "thud")]; [sig.add(cp.play_pitched(cp.FLUTE, m, d, 0.6, release=0.3), q + t, 0.34, 0.1) for q in cue("kuningas", "bow") for m, t, d in ((69, 0, .22), (69, .24, .12), (74, .38, .5))]
        [(paper(t, 0.12, 0.35), hiss(t, 0.35, 0.35, 400, 2600, a=0.1, r=0.2)) for t in cue("lisaa", "whoosh")]; [(wood(t, 0.75, 1.0, 0.1), harp((62, 66, 69, 74), t, 0.08, 0.46, 0.4, 1.6, -0.2)) for t in cue("lisaa", "slap")]
        for nt in cue("katoaa", "night"): harp((74, 69, 66, 62), nt, 0.13, 0.32, 0.3, 1.4, 0.3); hiss(nt + 0.4, 1.6, 0.50, 220, 1900, mod=lambda x: 0.55 + 0.45 * np.sin(x * 5.1), a=0.5, r=0.5)
        for j, t in enumerate(cue("katoaa", "leaves")): paper(t, 0.08, 0.60, 0.5 * (-1) ** j); sig.add(cp.play_pitched(cp.HARP, (86, 85, 83, 81, 79, 78, 76, 74, 73, 71, 69, 66)[j], 0.12, 0.6, release=0.5), t, 0.30, 0.4 * (-1) ** j)
        for t in cue("katoaa", "morning"): sig.add(cp.hit("Triangle6-Hit", 0, 0.8), t, 0.26); sig.add(cp.play_pitched(cp.HARP, 62, 0.8, 0.9, release=1.6), t, 0.5)
        for i, t in enumerate(cue("kakku", "beat")): n_ = int(0.09 * SR); put(fx, bp(rng.standard_normal(n_).astype(np.float32), 500, 2600) * env(n_, 0.002, 0.018), t, 0.75); sig.add(cp.play_pitched(cp.FLUTE, (74, 74, 76, 74, 79, 78, 74, 76, 74, 81, 79)[i % 11], 0.24, 0.5, release=0.2), t, 0.24, 0.2)      # mittens clap
        [flute((78, 81), t, 0.24, 0.30, 0.3) for t in cue("kakku", "shrug")]
elif EP == "ep11":
    n_ = int((S[2] - S[1] + 0.6) * SR); tt = np.arange(n_) / SR; x = bp(rng.standard_normal(n_).astype(np.float32), 260, 1500); put(fx, (x * (0.45 + 0.55 * np.sin(tt * 1.3) ** 2) * np.minimum(1, tt / 0.6) * np.minimum(1, (n_ - np.arange(n_)) / (0.6 * SR))).astype(np.float32), S[1] - 0.4, 0.34)      # wind
    for i in range(6): put(fx, grains(0.22, 1500, 6500, 1500), S[1] + 0.2 + i * 0.62, 0.8, 0.3 * (-1) ** i)      # steps in snow
    k = wt(3, "kuparikirves") + 0.25; sig.add(cp.hit("Triangle6-Hit", 0, 0.9, 0.62), k, 0.42); sig.add(cp.hit("LogDrumLo_MedM", 0), k, 0.8); sig.add(cp.hit("Tumba-HitN", 0), k, 0.5)
    f_ = wt(4, "toisessa") - 0.2; fire(f_, S[5] - 0.4 - f_, 0.7)
    h_ = wt(5, "heinää") - 0.1; put(fx, rustle(0.7), h_, 1.6); put(fx, rustle(0.6), h_ + 0.7, 1.2, 0.2)
    a_ = wt(6, "neljätoista")
    for i in range(14): sig.add(cp.hit("LogDrumHi_MedM", i, 0.6, 1.9 + 0.05 * (i % 4), 0.06), a_ + i * 0.055, 0.32, -0.4 + 0.06 * i)
    for i in (0, 1): sig.add(cp.play_pitched(cp.HARP, [69, 74][i], 0.3, 0.8, release=1.0), wt(6, "kaksi") + i * 0.16, 0.46)
    for i in (0, 1): sig.add(cp.hit("Tumba-HitN", i, 0.7), wt(7, "kaksi") + i * 0.18, 0.5)
    for t_, m in ((wt(8, "puukehys"), 0), (wt(8, "lumikenkä"), 1)): sig.add(cp.hit("LogDrumLo_MedM", m, 0.8, 1.0 + 0.2 * m), t_, 0.7); put(fx, grains(0.25, 1500, 6000, 1400), t_ + 0.05, 1.0 * m)
    for i, w_ in enumerate(("kirves", "tuli", "lämpimät", "lääkkeet")): sig.add(cp.hit("LogDrumHi_MedM", i, 0.8, 1.1), wt(9, w_), 0.5); sig.add(cp.play_pitched(cp.HARP, [62, 67, 69, 74][i], 0.3, 0.8, release=0.9), wt(9, w_), 0.45)
    crack_(); [(thump(t, 0.4), put(fx, rustle(0.4), t, 1.0)) for t in cue("rako", "catch")]; [flute((69, 66), t, 0.24, 0.28, 0.3) for t in cue("rako", "shrug")]; [put(fx, grains(0.3, 1500, 6500, 1200), t, 0.5, 0.1 * (-1) ** i) for i, t in enumerate(cue("lumi", "brush"))]
    [wood(t, 0.5, 1.2) for t in cue("kehys", "thud")]; [put(fx, grains(0.22, 1500, 6500, 1500), t, 0.6, 0.2 * (-1) ** i) for i, t in enumerate(cue("kehys", "step"))]; [(put(fx, rustle(0.5), t, 1.6), thump(t, 0.4)) for t in cue("reppu", "dive")]; [put(fx, rustle(0.2), t, 0.9, 0.2 * (-1) ** i) for i, t in enumerate(cue("reppu", "rummage"))]; [(put(fx, rustle(0.4), t, 1.4), harp((62, 66, 69, 74, 78), t + 0.05, 0.07, 0.44, 0.3, 1.3, -0.2)) for t in cue("reppu", "pop")]
else:
    pud = wt(5, "lätäk" if FI else "水たまり" if JA else "puddles"); yrs = wt(9, "約2万1千" if JA else "21"); earl = wt(11, "aiemmin" if FI else "早く" if JA else "earlier"); jump = wt(12, "hyppäät" if FI else "ジャンプ" if JA else "jump")
    react(pud); put(fx, splash(), pud + 0.5, 0.9)
    react(S[7] + 0.6, jump=False)
    for i, w in enumerate(["siemen" if FI else "種" if JA else "seeds", "siitepöly" if FI else "花粉" if JA else "pollen", "mutaa" if FI else "どろ" if JA else "mud"]): sig.add(cp.play_pitched(cp.HARP, [69, 73, 76][i], 0.2, 0.7, release=0.7), wt(8, w) + 0.05, 0.4)
    react(yrs + 0.2)
    react(earl, jump=False); sig.add(cp.hit("Triangle6-Hit", 0, 0.7), earl + 0.05, 0.2)
    react(jump + 0.1); put(fx, splash(), jump + 0.6, 0.6)
cp.motif(sig, tl["end"] + 0.05, 1.0)                         # signature motif A on the end card
sg = cp.reverb(sig.out(), 1.3, 0.2)[:N]; sg = np.pad(sg, ((0, N - len(sg)), (0, 0))) * db(-17)
fx = cp.reverb(fx, 0.8, 0.12)[:N] * db(-6)
e = np.sqrt(np.convolve(vo[:, 0] ** 2, np.ones(SR // 50) / (SR // 50), "same")); lev = np.clip((20 * np.log10(e + 1e-6) + 48) / 20, 0, 1)
dec = 48; levd = lev[::dec]; gd = np.zeros(len(levd)); cur = 0.0; a1, r1 = 1 - math.exp(-dec / (SR * 0.03)), 1 - math.exp(-dec / (SR * 0.45))
for j, x in enumerate(levd): cur += (x - cur) * (a1 if x > cur else r1); gd[j] = cur
g = np.interp(np.arange(N), np.arange(len(gd)) * dec, gd); mus *= db(-9 * g)[:, None]; sg *= db(-4 * g)[:, None]
mus *= db(-2 * g)[:, None]; sg *= db(-4 * g)[:, None]; fx *= db(-8 * g)[:, None]      # scratching and knocking go under the voice, not over it
mix = vo + mus + sg + fx; k = int(TOTAL * SR); fo = np.ones(N, np.float32); fo[k - int(0.6 * SR):k] = np.linspace(1, 0, int(0.6 * SR)); fo[k:] = 0; mix = (mix * fo[:, None])[:k]
raw, lim, fin = f"{W}/mix_raw.wav", f"{W}/mix_lim.wav", f"{PUB}/mix.wav"
subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", raw], input=np.clip(mix, -1, 1).astype(np.float32).tobytes(), check=True)
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", raw, "-af", "acompressor=threshold=-18dB:ratio=2.2:attack=15:release=250,alimiter=limit=0.85:level=false", lim], check=True)
mj = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", lim, "-af", "loudnorm=I=-14:TP=-1.5:LRA=9:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr; mj = json.loads(mj[mj.rindex("{"):mj.rindex("}") + 1])
gain = -14.0 - float(mj["input_i"])
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", lim, "-af", f"volume={gain:.2f}dB,aresample=192000,alimiter=limit=0.82:level=false:attack=3:release=50", "-ar", str(SR), fin], check=True)
o = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", fin, "-af", "loudnorm=print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr; o = json.loads(o[o.rindex("{"):o.rindex("}") + 1])
print(ID, "mix", o["input_i"], "LUFS", o["input_tp"], "dBTP", "total", TOTAL)
