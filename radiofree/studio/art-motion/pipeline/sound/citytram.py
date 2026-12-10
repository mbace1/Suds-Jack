"""The CITYTRAM kit (first used by Not Yet Listed, the Helsinki cut, version A, 10 Dec). Owner, 10 Dec: "Try new sounds."
THE CITY PLAYS IT. No room tone, no music bed, no drums: the film's pulse is a tram's wheels over the rail joints, a
slow uneven clack; the two-tone tram bell is the punctuation; and the things on screen are played by the city itself.

    CityTram          the series: 84 BPM (the cut grid only; the rail joints are deliberately NOT on it), D pentatonic
    rail_joint(i, v)  one bogie over a joint: da-DUM, two wheelsets, iron on iron over a wooden sleeper
    rail_sing(d)      the rail under a rolling tram: a low hum with a thin steel whine in it, almost nothing
    tram_bell()       the two-tone bell, struck twice: ding-dang
    bar(m)            a struck steel bar (a tuned length of rail): one note of the PIN ROW
    PIN_ROW           five rising notes, one per pin; the sixth note of the tune is never played
    ratchet(n)        a mechanical counter racking up: a pawl over n teeth, slowing, and a coin
    ear_ring(d)       the ringing in the ears when everything stops
    vent_hum(d)       a data hall's ventilation coming up from under the floor
    shop_bell()       a tiny shop-door bell on its spring
    ferry_horn(d)     a ferry far out in the South Harbour
    gull(seed)        one gull, a few falling cries
"""
import numpy as np
from rfsound import SR, tv, hz, soft, over, pad, coin_clink
from sfx import _noise, _fade, _norm, _g


class CityTram:
    BPM = 84
    KEY = 'D pentatonic'
    B = 60 / 84
    VERB = dict(t60=1.5, lo=160, hi=6500, pre=0.02, g=0.2, seed=77)   # a street between stone buildings
    GLUE = dict(thresh=-18.0, ratio=1.8)
    EQ = dict(fc=3000.0, db=0.5, hp=34.0)


PIN_ROW = (74, 76, 78, 81, 83)          # D5 E5 F#5 A5 B5 — and no D6


def _wheel(g, v=1.0, f=92.0):
    t = tv(0.32)
    thud = (np.sin(2 * np.pi * (f + 60 * np.exp(-t * 55)) * t) * np.exp(-t * 22) + 0.5 * np.sin(2 * np.pi * f * 2.02 * t) * np.exp(-t * 30))
    iron = sum(a * np.sin(2 * np.pi * fr * t + i) * np.exp(-t * dk) for i, (fr, a, dk) in enumerate(((1130, 0.5, 34), (1890, 0.35, 46), (2740, 0.22, 60), (640, 0.4, 26))))
    hit = _noise(0.03, g, 400, 5000) * np.exp(-tv(0.03) * 150)
    return over(thud * 0.9, iron * 0.22, hit * 0.5) * v


def rail_joint(i=0, v=1.0):
    g = _g('railjoint', i); gap = 0.105 + 0.02 * g.random()
    return _fade(_norm(over(_wheel(g, 0.75, 88 + 6 * g.random()), pad(_wheel(g, 1.0, 96 + 6 * g.random()), gap)), 0.7 * v), 0.001, 0.05)


def rail_sing(d, seed=0):
    g = _g('railsing', seed); t = tv(d); n = len(t)
    low = soft(g.standard_normal(n), 36, 140) * (1 + 0.3 * np.sin(2 * np.pi * 0.31 * t))
    mid = _noise(d, g, 180, 900)[:n] * 0.12 * (1 + 0.4 * np.sin(2 * np.pi * 0.17 * t + 1))
    whine = np.sin(2 * np.pi * 1460 * t + 2.0 * np.sin(2 * np.pi * 0.23 * t)) * 0.012 * (1 + 0.5 * np.sin(2 * np.pi * 0.11 * t))
    return _fade(_norm(low + np.pad(mid, (0, n - len(mid))) + whine, 0.6), 0.4, 0.4)


def _bell_note(f, d=1.6, v=1.0):
    t = tv(d)
    s = sum(a * np.sin(2 * np.pi * f * r * t + i) * np.exp(-t * dk) for i, (r, a, dk) in enumerate(((1, 1.0, 3.2), (2.0, 0.55, 4.5), (2.76, 0.4, 6.0), (4.07, 0.22, 9.0), (5.4, 0.12, 13.0))))
    return over(s * np.minimum(1, t / 0.001) * 0.3 * v, _noise(0.02, _g('bellhit', f), 2000, 9000) * np.exp(-tv(0.02) * 200) * 0.3 * v)


def tram_bell():
    """the two tones of a tram's foot gong: ding (high), dang (a fourth lower), close together"""
    return _fade(over(_bell_note(1318.5, 1.5), pad(_bell_note(987.8, 1.8, 0.9), 0.3)), 0.001, 0.2)


def bar(m, d=2.4, v=1.0):
    """a free steel bar struck with a hard mallet: the partials of a bar (1, 2.756, 5.404, 8.933), the high ones gone fast"""
    f = hz(m); t = tv(d)
    s = sum(a * np.sin(2 * np.pi * f * r * t + i) * np.exp(-t * dk) for i, (r, a, dk) in enumerate(((1, 1.0, 2.6), (2.756, 0.5, 6.5), (5.404, 0.28, 14.0), (8.933, 0.14, 30.0))) if f * r < 18000)
    hit = _noise(0.012, _g('barhit', m), 1500, 9000) * np.exp(-tv(0.012) * 300)
    return _fade(over(s * np.minimum(1, t / 0.0008) * 0.5 * v, hit * 0.35 * v), 0.0005, 0.3)


def ratchet(n=11, d=0.62):
    g = _g('ratchet', n); out = np.zeros(int((d + 0.5) * SR))
    for k in range(n):
        tk = d * (k / n) ** 1.6; t = tv(0.03)                                        # the teeth come slower as it winds up
        c = (np.sin(2 * np.pi * (2100 + 500 * g.random()) * t) * 0.5 + _noise(0.03, g, 1500, 8000) * 0.6) * np.exp(-t * 170) * (0.55 + 0.45 * k / n)
        a = int(tk * SR); out[a:a + len(c)] += c
    t = tv(0.12); clunk = np.sin(2 * np.pi * (150 + 70 * np.exp(-t * 60)) * t) * np.exp(-t * 30)
    a = int(d * SR); out[a:a + len(clunk)] += clunk * 0.8
    return _fade(_norm(over(out, pad(coin_clink(2900, 1.0), d + 0.06)), 0.7), 0.001, 0.05)


def ear_ring(d):
    t = tv(d); n = len(t)
    x = np.sin(2 * np.pi * 6150 * t) + 0.6 * np.sin(2 * np.pi * 6187 * t + 1) + 0.25 * np.sin(2 * np.pi * 9420 * t)
    e = np.minimum(1, t / 0.25) * np.exp(-t / (d * 0.9)) * np.minimum(1, (d - t) / 0.4)
    return x * e * 0.3


def vent_hum(d, seed=0):
    g = _g('venthum', seed); t = tv(d); n = len(t)
    hum = sum(a * np.sin(2 * np.pi * f * t + i) for i, (f, a) in enumerate(((50, 1.0), (100, 0.7), (150, 0.4), (200, 0.3), (300, 0.16), (400, 0.1))))
    air = _noise(d, g, 120, 1400)[:n] * 0.55 * (1 + 0.15 * np.sin(2 * np.pi * 0.19 * t))
    blade = np.sin(2 * np.pi * 287 * t + 0.4 * np.sin(2 * np.pi * 0.7 * t)) * 0.1 + np.sin(2 * np.pi * 574 * t) * 0.04
    return _norm(hum * 0.4 + np.pad(air, (0, n - len(air))) + blade, 0.7)


def shop_bell(v=1.0):
    """a small brass bell on a coiled spring above a door: it rings, bounces, rings smaller, bounces"""
    def one(f, g): t = tv(0.7); return sum(a * np.sin(2 * np.pi * f * r * t + r) * np.exp(-t * dk) for r, a, dk in ((1, 1, 7), (2.41, 0.5, 10), (3.9, 0.3, 15), (5.3, 0.15, 22))) * g
    return _fade(over(one(2890, 0.3), pad(one(2890, 0.2), 0.11), pad(one(2930, 0.13), 0.2), pad(one(2890, 0.08), 0.31), pad(one(2910, 0.045), 0.45)) * v, 0.0008, 0.2)


def ferry_horn(d=2.2):
    t = tv(d); f = 98.0 * (1 - 0.01 * np.exp(-t * 3))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = sum(a * np.sin(k * ph + k) for k, a in ((1, 1.0), (2, 0.8), (3, 0.6), (4, 0.35), (5, 0.25), (6, 0.12))) + 0.6 * sum(a * np.sin(k * ph * 1.26 + k) for k, a in ((1, 1.0), (2, 0.6), (3, 0.3)))
    e = np.minimum(1, t / 0.25) * np.minimum(1, (d - t) / 0.6)
    return soft(np.tanh(x * 0.5) * e, 60, 700) * 0.6                               # far away: the top of it is gone


def gull(seed=0, n=3):
    g = _g('gull', seed); out = np.zeros(int((n * 0.34 + 0.4) * SR))
    for k in range(n):
        d = 0.24 + 0.05 * g.random(); t = tv(d); f = (2500 - 500 * k * 0.3) * (1 - 0.34 * (t / d) ** 1.4) * (1 + 0.03 * np.sin(2 * np.pi * 38 * t))
        ph = 2 * np.pi * np.cumsum(f) / SR; c = (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.25 * np.sin(3 * ph)) * np.sin(np.pi * t / d) ** 0.7 * (1 - 0.18 * k)
        a = int(k * (0.3 + 0.04 * g.random()) * SR); out[a:a + len(c)] += c
    return _fade(_norm(soft(out, 900, 5500), 0.4), 0.005, 0.05)


def pin_tick(i=0, v=1.0):
    """one of the 145: a small pin tapped into card — a few milliseconds of bright metal, each a little different"""
    g = _g('pintick', i); d = 0.03; t = tv(d); f = 3400 + 2600 * g.random()
    x = np.sin(2 * np.pi * f * t) * np.exp(-t * 260) + 0.5 * _noise(d, g, 3000, 9000) * np.exp(-t * 420) + 0.25 * np.sin(2 * np.pi * 520 * t) * np.exp(-t * 180)
    return _fade(_norm(x, 0.3 * v), 0.0005, 0.008)
