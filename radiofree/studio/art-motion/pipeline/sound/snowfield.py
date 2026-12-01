"""The SNOWFIELD kit (first used by No Standing, 1 Dec). Per SOUND.md, "Sound per film": a field in Finnish dusk, folk toys,
a municipal stamp. The quietest RFH kit so far: a kantele, the wind, the snow, and one wooden stamp as the only drum.

    Snowfield        the series: 72 BPM, D minor pentatonic (the kantele's five strings: D E F A C), no beat
    kantele(m, d)    a plucked string, Karplus-Strong, bright attack, long ringing decay, a little buzz off the bridge
    wind(d)          a low dusk wind over open snow, slowly breathing
    peg_pop(k)       a wooden peg doll set down on snow: a small hollow knock
    snow_fall(k)     a doll falling flat into snow: a soft compressed thud and a hiss of powder
    big_stamp()      the big wooden stamp: a deep wooden thud with a paper slap on top
    sign_thud()      the permit's GRANTED stamp: a smaller, drier thud
    banner_fall()    the banner's poles knocking, then the cloth flopping into snow
Score helpers: kantele_line (a slow pentatonic line), kantele_chord (a rolled chord, for the end)
"""
import numpy as np
from rfsound import SR, tv, hz, soft, over, stamp
from sfx import _noise, _fade, _norm, _g


class Snowfield:
    BPM = 72
    KEY = 'D minor pentatonic'
    B = 60 / 72
    VERB = dict(t60=2.4, lo=180, hi=6000, pre=0.02, g=0.24, seed=83)
    GLUE = dict(thresh=-20.0, ratio=1.8)
    EQ = dict(fc=3200.0, db=0.5, hp=40.0)
    SCALE = [50, 52, 53, 57, 60, 62, 64, 65, 69, 72]   # D E F A C, two octaves


def kantele(m, d=2.4, vel=0.8, seed=0):
    """Karplus-Strong with a two-tap average (the decay) and a soft one-pole (the brightness)"""
    g = _g('kantele', m, seed); f = hz(m); N = max(2, int(SR / f)); n = int(d * SR)
    buf = (g.random(N) * 2 - 1) * vel; out = np.zeros(n); damp = 0.996 + 0.003 * min(1, 220 / f)
    for i in range(n):
        x = buf[i % N]; out[i] = x; buf[i % N] = damp * 0.5 * (x + buf[(i + 1) % N])
    t = tv(d); buzz = np.tanh(out * 3) * 0.08 * np.exp(-t * 3)
    return _fade(soft(out + buzz, 70, 7000), 0.001, 0.2)


def wind(d, seed=0):
    g = _g('wind', seed); t = tv(d); x = soft(g.standard_normal(len(t)), 120, 900)
    breath = 0.55 + 0.45 * np.sin(2 * np.pi * 0.11 * t + 1.3) * np.sin(2 * np.pi * 0.047 * t)
    return _fade(_norm(x * breath, 0.5), 0.8, 0.8)


def peg_pop(k=0):
    g = _g('peg', k); t = tv(0.18); f = 520 + 160 * g.random()
    x = np.sin(2 * np.pi * f * t) * np.exp(-t * 45) + np.sin(2 * np.pi * f * 2.3 * t) * np.exp(-t * 70) * 0.3 + _noise(0.18, g, 1500, 6000) * np.exp(-t * 120) * 0.3
    return _fade(_norm(x, 0.45), 0.002, 0.03)


def snow_fall(k=0):
    g = _g('snowfall', k); t = tv(0.5)
    x = np.sin(2 * np.pi * (70 + 30 * np.exp(-t * 25)) * t) * np.exp(-t * 18) * 0.7 + _noise(0.5, g, 2500, 9000) * np.exp(-t * 9) * (0.25 + 0.15 * g.random())
    return _fade(_norm(soft(x, 40, 9000), 0.5), 0.003, 0.08)


def big_stamp():
    g = _g('bigstamp'); t = tv(0.7)
    x = over(stamp() * 0.6, np.sin(2 * np.pi * (55 + 50 * np.exp(-t * 30)) * t) * np.exp(-t * 8) + _noise(0.7, g, 300, 3500) * np.exp(-t * 30) * 0.6)
    return _fade(_norm(soft(x, 35, 8000), 0.8), 0.003, 0.1)


def sign_thud():
    g = _g('signthud'); t = tv(0.3)
    x = over(stamp() * 0.6, _noise(0.3, g, 800, 5000) * np.exp(-t * 50) * 0.5 + np.sin(2 * np.pi * 160 * t) * np.exp(-t * 28) * 0.4)
    return _fade(_norm(soft(x, 60, 8000), 0.6), 0.003, 0.05)


def banner_fall():
    g = _g('banner'); d = 0.9; t = tv(d)
    knock = np.zeros(len(t))
    for a in (0.0, 0.11):
        s = int(a * SR); k = tv(0.15); kk = np.sin(2 * np.pi * 300 * k) * np.exp(-k * 50); knock[s:s + len(kk)] += kk
    flop = _noise(d, g, 200, 3000) * np.clip((t - 0.35) / 0.05, 0, 1) * np.exp(-np.clip(t - 0.35, 0, None) * 10)
    return _fade(_norm(knock * 0.6 + flop, 0.6), 0.003, 0.08)


def kantele_line(s, t0, t1, notes, step, g=0.16, pan=0.0, name='kantele'):
    t = t0; i = 0
    while t < t1 - 0.2:
        s.note(kantele(notes[i % len(notes)], 2.4, 0.75, seed=i), t, g, pan, 0.35, stem='keys', name=name); t += step; i += 1


def kantele_chord(s, t, notes, g=0.16, roll=0.07, name='kantele: rolled chord'):
    for j, m in enumerate(notes): s.note(kantele(m, 3.2, 0.8, seed=40 + j), t + j * roll, g, -0.4 + 0.8 * j / max(1, len(notes) - 1), 0.4, stem='keys', name=name)
