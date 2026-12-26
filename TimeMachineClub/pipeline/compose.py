"""compose.py: the Time Machine Club sonic identity, written as code.
A small sampler plays real acoustic instrument recordings (VSCO 2 Community Edition, CC0) from a score: the signature motif, the
per-era bed, the time-jump sound and tactile tick/tok sounds. Nothing here is a synth patch or a stock loop.
Use: from compose import *; audio is stereo float32 at 48 kHz."""
import os, re, glob, subprocess, math
import numpy as np
SR = 48000
VS = os.environ.get("VSCO_DIR", os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "audio_src", "vsco"))
NOTE = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
def midi(name):  # "F#4" -> 66
    m = re.match(r"([A-G])([#b]?)(-?\d)", name); n = NOTE[m.group(1)] + (1 if m.group(2) == "#" else -1 if m.group(2) == "b" else 0)
    return 12 * (int(m.group(3)) + 1) + n
_cache = {}
def load(path):
    if path not in _cache:
        y = np.frombuffer(subprocess.check_output(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"]), np.float32).copy()
        _cache[path] = y / (np.abs(y).max() + 1e-9)
    return _cache[path]
def pitched(prefix, pat):
    """{midi: path} for files in VS whose names start with prefix; pat extracts the note name"""
    out = {}
    for f in glob.glob(os.path.join(VS, prefix + "*.wav")):
        m = re.search(pat, os.path.basename(f))
        if m: out.setdefault(midi(m.group(1)), f)
    return out
HARP = pitched("KSHarp", r"_([A-G][#b]?\d)_"); FLUTE = pitched("LDFlute_susNV", r"_([A-G][#b]?\d)_")
MARIMBA = pitched("Marimba_hit_Outrigger", r"_([A-G][#b]?\d)_"); GLOCK = pitched("glock_medium", r"_([A-G][#b]?\d)")
def nearest(bank, m):
    k = min(bank, key=lambda x: (abs(x - m), x)); return bank[k], k
def rate_play(y, ratio_t):
    """play y with a time-varying playback ratio (array per output sample) -> resampled signal"""
    pos = np.cumsum(ratio_t); pos = pos[pos < len(y) - 1]
    return np.interp(pos, np.arange(len(y)), y).astype(np.float32)
def env_ar(n, a, r_):
    e = np.ones(n, np.float32); na, nr = int(a * SR), int(r_ * SR)
    if na: e[:min(na, n)] = np.linspace(0, 1, min(na, n)) ** 1.5
    if nr and nr < n: e[-nr:] *= np.linspace(1, 0, nr) ** 2
    return e
def play_pitched(bank, m, dur, vel=1.0, scoop=0.0, release=0.35, skip=0.0, reverse=False):
    path, src = nearest(bank, m); y = load(path); r0 = 2 ** ((m - src) / 12)
    n = int((dur + release) * SR * r0) + 2
    y = y[int(skip * SR): int(skip * SR) + n]
    if reverse: y = y[::-1].copy()
    nout = int((dur + release) * SR)
    rt = np.full(nout, r0, np.float64)
    if scoop: rt *= 2 ** ((-scoop * np.exp(-np.arange(nout) / SR / 0.07)) / 12)
    z = rate_play(y, rt); z = z[:nout]
    return z * env_ar(len(z), 0.004 if not reverse else dur * 0.9, release) * vel
_hits = {}
ALIAS = {"Claves1_Hit": ("LogDrumHi_MedM", 1.55), "Quinto-Tap1": ("Tumba-HitN", 1.5), "Quinto-HitN": ("Tumba-HitN", 1.4), "Conga-Tap1": ("Tumba-HitN", 0.8)}      # these are not in our small set of samples: the log drum and the low skin, tuned, stand in for them
def hit(prefix, idx=0, vel=1.0, ratio=1.0, dur=None):
    fs = _hits.setdefault(prefix, sorted(glob.glob(os.path.join(VS, prefix + "*.wav"))))
    if not fs and prefix in ALIAS: return hit(ALIAS[prefix][0], idx, vel, ratio * ALIAS[prefix][1], dur)
    y = load(fs[idx % len(fs)])
    if ratio != 1.0: y = np.interp(np.arange(0, len(y) - 1, ratio), np.arange(len(y)), y).astype(np.float32)
    if dur: y = y[:int(dur * SR)] * env_ar(min(len(y), int(dur * SR)), 0, 0.1)
    return y * vel
class Score:
    def __init__(self, total):
        self.N = int(total * SR) + SR; self.L = np.zeros(self.N, np.float32); self.R = np.zeros(self.N, np.float32)
    def add(self, y, t, gain=1.0, pan=0.0):
        k = int(round(t * SR))
        if k < 0: y = y[-k:]; k = 0
        y = y[:max(0, self.N - k)]; l, r = math.cos((pan + 1) * math.pi / 4), math.sin((pan + 1) * math.pi / 4)
        self.L[k:k + len(y)] += y * gain * l * 1.414; self.R[k:k + len(y)] += y * gain * r * 1.414
    def out(self): return np.stack([self.L, self.R], 1)
# ---------------------------------------------------------------------------------------------------------------------
# The signature motif: D phrygian dominant (D Eb F# G A Bb C), "Time - Ma - chine - Club" rising then a little wiggle home.
# (offset seconds, midi, length): a bright rise D4 F#4 A4, a turn Bb4 A4 F#4, home on D4.
MOTIF = [(0.00, 62, 0.28), (0.30, 66, 0.28), (0.60, 69, 0.55), (1.25, 70, 0.20), (1.48, 69, 0.20), (1.72, 66, 0.20), (1.98, 62, 1.1)]
def motif(sc, t, gain=1.0, flute=True, tok=True, tri=True, speed=1.0):
    for o, m, d in MOTIF:
        sc.add(play_pitched(HARP, m, d / speed, 0.9, release=0.9), t + o / speed, 0.9 * gain, -0.15)
    if flute:  # the flute sings the last three notes, scooped like a ney
        for o, m, d in MOTIF[-3:]:
            sc.add(play_pitched(FLUTE, m + 12 if m > 66 else m, d / speed + (0.5 if o > 1.9 else 0), 0.55, scoop=0.7, release=0.3), t + o / speed, 0.55 * gain, 0.25)
    if tok:  # "tok": the log drum is Toko's name and the downbeat
        for o, ix in [(0.0, 0), (0.6, 3), (1.98, 1)]:
            sc.add(hit("LogDrumHi_MedM", ix, 1.0), t + o / speed, 0.7 * gain, 0.0)
        sc.add(hit("Tumba-HitN", 1), t + 1.98 / speed, 0.55 * gain, 0.0)
    if tri: sc.add(hit("Triangle6-Hit", 0, 0.8), t + 2.05 / speed, 0.30 * gain, 0.35)
def time_jump(sc, t, gain=1.0, big=True):
    """Built from the motif, not a swoosh: a reversed harp swell, the motif's rising cell (D F# A D F# A) played faster and faster, then a double tok."""
    sc.add(play_pitched(HARP, 74, 0.55, 0.8, release=0.05, reverse=True, skip=0.0), t, 0.55 * gain, 0.2)
    cell = [62, 66, 69, 74, 78, 81]; tt = 0.10
    for i, m in enumerate(cell):
        sc.add(play_pitched(HARP, m, 0.12, 0.8, release=0.5), t + tt, (0.5 + 0.08 * i) * gain, -0.4 + 0.16 * i); tt += 0.085 - i * 0.008
    tl = t + tt + 0.10
    sc.add(hit("LogDrumHi_MedM", 0), tl, 0.75 * gain, 0.0); sc.add(hit("LogDrumLo_MedM", 2), tl + 0.13, 0.7 * gain, 0.0)
    if big: sc.add(play_pitched(HARP, 62, 0.4, 0.9, release=1.2), tl + 0.13, 0.5 * gain, -0.1); sc.add(hit("Triangle6-Hit", 1, 0.8), tl + 0.15, 0.22 * gain, 0.4)
    return tl + 0.3
def tick(sc, t, step, gain=1.0):  # a counter tick: a clave tuned up the motif's notes
    ratios = [0.84, 0.94, 1.06, 1.19, 1.41]
    sc.add(hit("Claves1_Hit", step, 0.8, ratios[min(step, 4)]), t, 0.35 * gain, -0.3)
# ---------------------------------------------------------------------------------------------------------------------
ERAS = {
  "egypt": dict(bpm=88, drum=("Tumba-HitN", "Quinto-Tap1"), harp_bars=[[50, 57, 62, 66, 57, 62, 69, 66], [51, 58, 63, 66, 58, 62, 63, 62]],
                flute=[[(69, 1.5), (67, 0.4), (66, 0.4), (62, 1.6)], [(63, 0.5), (62, 0.5), (66, 1.2), (69, 1.8)]], extra="Claves1_Hit"),
  "iceage": dict(bpm=76, drum=("LogDrumLo_MedM", "LogDrumHi_MedM"), harp_bars=None, flute=[[(69, 1.4), (67, 0.5), (64, 1.6)], [(72, 0.6), (69, 0.6), (64, 1.8)]], extra="Claves1_Hit"),
}
def bed(sc, era, total, gain=1.0):
    E = ERAS[era]; beat = 60 / E["bpm"]; bar = 4 * beat; nb = int(total / bar) + 2
    for b in range(nb):
        t0 = b * bar
        # frame-drum pulse: low skin on 1, a tap on the 'and' of 3, a clave on 4 every other bar
        sc.add(hit(E["drum"][0], b, 0.8), t0, 0.40 * gain, 0.05)
        if b % 2 == 1: sc.add(hit(E["drum"][1], b), t0 + 2.5 * beat, 0.30 * gain, -0.1)
        if b % 2 == 0: sc.add(hit(E["extra"], b, 0.7, 1.0 if era == "egypt" else 0.8), t0 + 3 * beat, 0.16 * gain, 0.3)
        if E["harp_bars"]:
            pat = E["harp_bars"][b % 2]
            for i, m in enumerate(pat):
                sc.add(play_pitched(HARP, m, beat / 2, 0.6 + 0.15 * (i % 4 == 0), release=0.8), t0 + i * beat / 2, (0.32 if i % 4 == 0 else 0.22) * gain, -0.25 + 0.04 * i)
        if b % 2 == 1:
            tt = t0 + 0.3
            for m, d in E["flute"][(b // 2) % len(E["flute"])]:
                sc.add(play_pitched(FLUTE, m, d, 0.6, scoop=0.6, release=0.35), tt, 0.5 * gain, 0.3); tt += d

def reverb(x, rt=1.4, wet=0.22, seed=3, lp=0.55):
    """small algorithmic room: exponentially decaying noise convolved by FFT (x: n x 2)"""
    n = int(rt * 1.2 * SR); rng = np.random.default_rng(seed); t = np.arange(n) / SR
    out = np.zeros_like(x)
    for ch in range(2):
        ir = rng.standard_normal(n) * np.exp(-6.9 * t / rt); ir = np.convolve(ir, [1 - lp, lp][::-1] if False else np.ones(3) / 3, "same")  # tame the top
        ir[: int(0.012 * SR)] *= np.linspace(0, 1, int(0.012 * SR)); ir /= np.sqrt((ir ** 2).sum())
        L = len(x) + n; F = 1 << (L - 1).bit_length()
        out[:, ch] = np.fft.irfft(np.fft.rfft(x[:, ch], F) * np.fft.rfft(ir, F), F)[: len(x)]
    return x * (1 - wet * 0.5) + out * wet * 1.5
def to_wav(path, y, peak=0.89):
    y = y / (np.abs(y).max() + 1e-9) * peak
    p = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", path], stdin=subprocess.PIPE)
    p.communicate((y.astype(np.float32)).tobytes())
