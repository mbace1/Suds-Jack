"""reel_audio_v2.py: timeline + sound for the kid Toko animation test reel v2 (round 5: Toko in brief beats only; 3D staging) (round 3 sound: motif A, tok, time-jump, CC0 foley, placeholder EN voice).
Writes studio public/reel/timeline.json (beats the animation is timed to) and public/reel/mix.wav at -14 LUFS, TP <= -1.5 dBTP."""
import json, os, sys, subprocess, math
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import compose as cp
SR = 48000
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUB = os.path.join(ROOT, "hh-video", "public"); OUT = os.path.join(PUB, "reel"); os.makedirs(OUT, exist_ok=True)
AUD = os.path.join(ROOT, "audio_src"); W = os.path.join(ROOT, "work", "en")
D = json.load(open(os.path.join(PUB, "en", "data.json")))
ARR = 0.6  # the time-slit opens at 0.6 s
S = dict(giza=0.0, glyph=8.4, mummy=14.6, temple=17.9, end=22.5)
EMO = []; EB = 1.4
TOTAL = S["end"] + 3.0
V = {0: 3.6, 1: S["glyph"] + 0.8, 3: S["temple"] + 0.9}
words = []
for w in D["words"]:
    if w["sent"] in V:
        s0 = D["sentences"][w["sent"]]["s"]; words.append(dict(w=w["w"], s=round(V[w["sent"]] + w["s"] - s0, 3), e=round(V[w["sent"]] + w["e"] - s0, 3), hl=w["hl"]))
def at(word): return next(x["s"] for x in words if x["w"].lower().startswith(word))
B = dict(forty=at("forty"), why=at("why"), afterlife=at("afterlife"), believed=at("believed"), jars=at("jars"), this=at("this"), parts=at("parts"))
tl = dict(sections=S, emo=EMO, emo_beat=EB, total=TOTAL, frames=int(math.ceil(TOTAL * 60)), words=words, beats=B, voice=V)
json.dump(tl, open(os.path.join(OUT, "timeline_v2.json"), "w"), indent=1)
N = int((TOTAL + 1) * SR)
def rd(path, ss=0.0, dur=None, af=None):
    c = ["ffmpeg", "-v", "error", "-ss", str(ss)] + (["-t", str(dur)] if dur else []) + ["-i", path] + (["-af", af] if af else []) + ["-f", "f32le", "-ac", "2", "-ar", str(SR), "-"]
    return np.frombuffer(subprocess.check_output(c), np.float32).reshape(-1, 2).copy()
def db(x): return 10 ** (x / 20)
def put(buf, y, t, g):
    k = int(t * SR); y = y[:max(0, N - k)]; buf[k:k + len(y)] += y * g
def fade(y, fi=0.01, fo=0.2):
    n = len(y); e = np.ones(n, np.float32); a, b = int(fi * SR), int(fo * SR)
    if a: e[:a] = np.linspace(0, 1, a)
    if b and b < n: e[-b:] *= np.linspace(1, 0, b)
    return y * e[:, None]
def pk(y, p): return y * (db(p) / (np.abs(y).max() + 1e-9))
vo = np.zeros((N, 2), np.float32)
for k, t in V.items(): put(vo, rd(f"{W}/s{k}.wav"), t, 1.0)
# music bed: Egypt era bed, thinned; signature cues on their own bus
bed = cp.Score(TOTAL + 1); cp.bed(bed, "egypt", TOTAL + 0.5)
mus = cp.reverb(bed.out(), 1.4, 0.22)[:N]; mus = np.pad(mus, ((0, N - len(mus)), (0, 0)))
a_ = np.abs(mus).max(1) > 1e-4; mus = mus * (db(-24) / np.sqrt(np.mean(mus[a_] ** 2)))
sig = cp.Score(TOTAL + 1)
cp.time_jump(sig, ARR + 0.15, 1.0, True)                                 # he arrives through the tear on the time-jump
sig.add(cp.hit("LogDrumHi_MedM", 0), ARR + 1.35, 0.7)                    # landing tok
sig.add(cp.hit("LogDrumHi_MedM", 2), ARR + 2.45, 0.3)                    # exit hop lands off-screen
for i, th in enumerate([10, 20, 30, 36, 40]):                              # counter ticks (same rule as the episode)
    fa = B["forty"]; c0 = V[0]
    for q in np.arange(c0 + 0.4, fa + 0.6, 0.01):
        x = min(1, max(0, (q - c0 - 0.4) / (fa + 0.3 - c0 - 0.4))); day = max(1, round(40 * (1 if x >= 1 else 1 - 2 ** (-10 * x))))
        if day >= th: cp.tick(sig, q, i); break
sig.add(cp.hit("LogDrumLo_MedM", 1), B["forty"] + 0.25, 0.6)              # the counter lands on forty
sig.add(cp.hit("LogDrumHi_MedM", 1), B["afterlife"] - 0.75, 0.4)         # he lands beside the painting
for i, m in enumerate([69, 74]): sig.add(cp.play_pitched(cp.HARP, m, 0.2, 0.8, release=0.8), B["afterlife"] + 0.05 + i * 0.12, 0.5)  # glyph lights up
sig.add(cp.hit("Triangle6-Hit", 0, 0.8), B["afterlife"] + 0.1, 0.25)
sig.add(cp.hit("Tumba-HitN", 0), S["mummy"] + 0.78, 0.8); sig.add(cp.hit("LogDrumLo_MedM", 0), S["mummy"] + 0.78, 0.7)   # coffin lands
sig.add(cp.hit("Quinto-HitN", 2), S["mummy"] + 0.95, 0.45)                 # startle hop
sig.add(cp.hit("LogDrumHi_MedM", 3), S["mummy"] + 2.1, 0.3)                # the laugh
for t in (S["temple"] + 0.45, S["temple"] + 1.1): sig.add(cp.hit("LogDrumHi_MedM", 2), t, 0.45)   # each peek: a soft tok
sig.add(cp.hit("Quinto-Tap1", 0), S["temple"] + 0.8, 0.35)                 # quick duck
sig.add(cp.hit("LogDrumHi_MedM", 1), B["jars"], 0.6); sig.add(cp.hit("LogDrumHi_MedM", 3), B["jars"] + 0.14, 0.4)   # tap-tap on the jar
cp.motif(sig, S["end"] + 0.05, 1.0)
sg = cp.reverb(sig.out(), 1.3, 0.2)[:N]; sg = np.pad(sg, ((0, N - len(sg)), (0, 0))) * db(-17)
# foley tied to picture
fx = np.zeros((N, 2), np.float32)
put(fx, fade(pk(rd(f"{AUD}/parchment.mp3", 17.3, 1.4, "highpass=f=180"), -12)), ARR + 0.35, 1)       # tear opens
put(fx, fade(pk(rd(f"{AUD}/sandy_steps.mp3", 3.0, 0.45, "highpass=f=120"), -14)), ARR + 1.36, 1)
put(fx, fade(pk(rd(f"{AUD}/sandy_steps.mp3", 1.5, 0.4, "highpass=f=120"), -16)), B["afterlife"] - 0.74, 1)
put(fx, fade(pk(rd(f"{AUD}/stone_sarc.mp3", 0.05, 1.0, "highpass=f=60"), -14), 0.02, 0.5), S["mummy"] + 0.45, 1)  # coffin slides up
put(fx, fade(pk(rd(f"{AUD}/sandy_steps.mp3", 3.0, 0.45, "highpass=f=120"), -17)), S["temple"] + 1.7, 1)
put(fx, fade(pk(rd(f"{AUD}/jar_set.mp3", 1.7, 0.8, "highpass=f=70"), -16)), B["jars"] + 0.05, 1)
put(fx, fade(pk(rd(f"{AUD}/curtain.mp3", 0.3, 1.2, "highpass=f=100"), -18), 0.05, 0.5), S["temple"] - 0.2, 1)
fx *= db(-4)
# duck under the voice
e = np.sqrt(np.convolve(vo[:, 0] ** 2, np.ones(SR // 50) / (SR // 50), "same")); lev = np.clip((20 * np.log10(e + 1e-6) + 48) / 20, 0, 1)
g = np.zeros(N); cur = 0.0; a1, r1 = 1 - math.exp(-1 / (SR * 0.03)), 1 - math.exp(-1 / (SR * 0.45))
dec = 48; levd = lev[::dec]; gd = np.zeros(len(levd)); a1, r1 = 1 - math.exp(-dec / (SR * 0.03)), 1 - math.exp(-dec / (SR * 0.45))
for j, v in enumerate(levd): cur += (v - cur) * (a1 if v > cur else r1); gd[j] = cur
g = np.interp(np.arange(N), np.arange(len(gd)) * dec, gd)
mus *= db(-9 * g)[:, None]; sg *= db(-4 * g)[:, None]
mix = vo + mus + sg + fx
fo = np.ones(N, np.float32); k = int(TOTAL * SR); fo[k - int(0.6 * SR):k] = np.linspace(1, 0, int(0.6 * SR)); fo[k:] = 0
mix = (mix * fo[:, None])[:k]
raw = os.path.join(OUT, "mix_raw2.wav"); lim = os.path.join(OUT, "mix_lim2.wav"); fin = os.path.join(OUT, "mix_v2.wav")
p = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", raw], stdin=subprocess.PIPE); p.communicate(np.clip(mix, -1, 1).astype(np.float32).tobytes())
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", raw, "-af", "acompressor=threshold=-18dB:ratio=2.2:attack=15:release=250,alimiter=limit=0.85:level=false", lim], check=True)
mj = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", lim, "-af", "loudnorm=I=-14:TP=-1.5:LRA=9:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
mj = json.loads(mj[mj.rindex("{"):mj.rindex("}") + 1])
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", lim, "-af", f"loudnorm=I=-14:TP=-1.5:LRA=9:measured_I={mj['input_i']}:measured_TP={mj['input_tp']}:measured_LRA={mj['input_lra']}:measured_thresh={mj['input_thresh']}:offset={mj['target_offset']}:linear=true", "-ar", "48000", fin], check=True)
os.remove(raw); os.remove(lim)
print(json.dumps(dict(total=TOTAL, beats=B)))
