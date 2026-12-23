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
S = [x["s"] for x in tl["sentences"]]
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
put(vo, v, 0.0)
era = {"ep01": "egypt", "ep02": "iceage"}.get(EP, "suomi")
bed = cp.Score(TOTAL + 1)
if era != "suomi": cp.bed(bed, era, tl["end"] + 0.3)
else:  # Finland: our own tune on the harp, kept to the five notes of the old five-string kantele (D E F# G A) and to the 5/4 time of rune singing:
    # eight short notes and two long ones to a line. While Elias is ill only the low string is left. It comes back when he gets well.
    q = 60 / 88; LN = [([62, 62, 64, 66, 67, 66, 64, 66], [69, 69]), ([69, 67, 66, 64, 66, 64, 62, 64], [62, 62]), ([66, 66, 67, 69, 67, 66, 64, 62], [64, 66]), ([67, 66, 64, 62, 64, 66, 64, 64], [62, 62])]
    t, n = 0.0, 0; bar = 5 * q
    while t < tl["end"] - 0.5:
        ill = S[4] - 0.6 < t + bar * 0.5 < S[6] - 0.2; dark = S[8] - 0.4 < t + 0.4 < S[9] + 0.6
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
def react(t0, jump=True):  # the brief kid beats: land, (jump), leave
    put(fx, step(), t0 - 0.5, 0.6); put(fx, step(), t0 - 0.42, 0.5)
    if jump: sig.add(cp.hit("LogDrumLo_MedM", 1), t0 + 0.5, 0.45); put(fx, step(), t0 + 0.5, 0.7)
    put(fx, step(), t0 + 1.3, 0.35, 0.5)
if EP == "ep01":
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
    dead, meas = wt(5, "kuollut"), wt(12, "mittaat"); react(dead + 0.1); react(meas + 0.1)
    hot, swap = wt(8, "kuuma") - 0.35, wt(9, "kuume") - 0.12
    for i, m in enumerate([62, 64, 66, 67, 69]): sig.add(cp.play_pitched(cp.HARP, m, 0.16, 0.7, release=0.7), hot + i * 0.07, 0.5, -0.2 + 0.1 * i)          # five letters land
    sig.add(cp.hit("LogDrumLo_MedM", 1), swap + 0.05, 0.7); sig.add(cp.play_pitched(cp.HARP, 74, 0.5, 0.9, release=1.2), swap + 0.2, 0.7, 0.2)                 # the last one is swapped
    for i, m in enumerate([62, 66, 69, 74, 78, 81]): sig.add(cp.play_pitched(cp.HARP, m, 0.12, 0.6, release=0.6), swap + 0.5 + i * 0.1, 0.34, 0.1)           # the thermometer climbs
    for i, k in enumerate(["laskimo", "valtimo", "muste"]): sig.add(cp.hit("LogDrumHi_MedM", i), wt(10, k) - 0.02, 0.5); sig.add(cp.play_pitched(cp.HARP, [69, 66, 50][i], 0.3, 0.8, release=0.9), wt(10, k), 0.45)
    c = wt(12, "sanatkin") - 0.45; put(fx, np.frombuffer(subprocess.check_output(["ffmpeg", "-v", "error", "-i", os.environ["SWITCH"], "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"]), np.float32), c + 0.5, 0.9)   # the lamp: a real switch (CC0)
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
mix = vo + mus + sg + fx; k = int(TOTAL * SR); fo = np.ones(N, np.float32); fo[k - int(0.6 * SR):k] = np.linspace(1, 0, int(0.6 * SR)); fo[k:] = 0; mix = (mix * fo[:, None])[:k]
raw, lim, fin = f"{W}/mix_raw.wav", f"{W}/mix_lim.wav", f"{PUB}/mix.wav"
subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", raw], input=np.clip(mix, -1, 1).astype(np.float32).tobytes(), check=True)
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", raw, "-af", "acompressor=threshold=-18dB:ratio=2.2:attack=15:release=250,alimiter=limit=0.85:level=false", lim], check=True)
mj = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", lim, "-af", "loudnorm=I=-14:TP=-1.5:LRA=9:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr; mj = json.loads(mj[mj.rindex("{"):mj.rindex("}") + 1])
gain = -14.0 - float(mj["input_i"])
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", lim, "-af", f"volume={gain:.2f}dB,alimiter=limit=0.82:level=false:attack=3:release=50", "-ar", str(SR), fin], check=True)
o = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", fin, "-af", "loudnorm=print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr; o = json.loads(o[o.rindex("{"):o.rindex("}") + 1])
print(ID, "mix", o["input_i"], "LUFS", o["input_tp"], "dBTP", "total", TOTAL)
