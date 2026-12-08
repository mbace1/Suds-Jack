"""The GENERATORS kit (first used by All You Can Hear, 8 Dec). Per SOUND.md, "Sound per film": a bedroom at night next to
a yard of gas generators. There is no music and no beat: the DRONE is the bed, it starts in the first second and it
never stops — not under the captions, not under the punchline, not under the station's sign-off. Everything else in
the film is a small thing in the room being shaken by it.

    Generators        the series: 90 BPM (the cut grid only; nothing plays on it), no key, a small dry bedroom
    drone(d)          many gas engines at once: detuned firing fundamentals (55-90 Hz) with their harmonics up into the
                      range a phone speaker can play, half-order roughness, units beating slowly against each other,
                      exhaust rumble, cooling fans, a thin alternator whine
    glass_tremor(d)   a water glass ringing faintly against a wooden nightstand
    frame_buzz(d)     a picture frame buzzing against the wall
    count_tick(i)     the counter going along the rows of generators
    count_land()      the counter stopping on the last one: a tick with a low knock under it
    paper_slide(d)    a sheet sliding across a desk
    paper_drop()      a document dropped flat
    rubber_stamp()    a rubber stamp on paper on wood
    minute_turn()     a bedside clock's minute changing: a small relay click and the display's tick
    exhale(d)         somebody awake breathing out through the nose
"""
import numpy as np
from rfsound import SR, tv, soft, stamp, over
from sfx import _noise, _fade, _norm, _g


class Generators:
    BPM = 90
    KEY = 'none'
    B = 60 / 90
    VERB = dict(t60=0.7, lo=180, hi=5200, pre=0.008, g=0.14, seed=58)
    GLUE = dict(thresh=-17.0, ratio=1.8)
    EQ = dict(fc=2600.0, db=-0.5, hp=32.0)


def _engine(d, f0, g, rough=0.5):
    """one unit: a firing fundamental that wanders a little, harmonics falling off slowly, and the half-order lope of a
    four-stroke (every other firing is weaker)"""
    t = tv(d); n = len(t)
    wander = 1 + 0.004 * np.cumsum(soft(g.standard_normal(n), None, 0.7)) / np.sqrt(SR) + 0.003 * np.sin(2 * np.pi * (0.07 + 0.1 * g.random()) * t + g.random() * 6)
    ph = 2 * np.pi * np.cumsum(f0 * wander) / SR
    x = sum(np.sin(k * ph + g.random() * 6) * a for k, a in ((1, 1.0), (2, 0.8), (3, 0.62), (4, 0.5), (5, 0.36), (6, 0.3), (7, 0.2), (8, 0.16), (10, 0.1), (12, 0.07)))
    lope = 1 + rough * 0.5 * np.sign(np.sin(ph / 2)) * 0.5 + rough * 0.25 * np.sin(ph / 2 + 1.0)
    return np.tanh(x * lope * 0.5)


def drone(d, seed=0):
    g = _g('gendrone', seed); t = tv(d); n = len(t)
    units = [(55.0, 0.9), (58.3, 1.0), (61.7, 0.9), (66.1, 0.8), (73.4, 0.7), (82.6, 0.5), (87.9, 0.45)]
    x = np.zeros(n)
    for i, (f, a) in enumerate(units):
        swell = 1 + 0.12 * np.sin(2 * np.pi * (0.05 + 0.03 * i) * t + g.random() * 6)        # each unit comes and goes on the wind
        x += _engine(d, f, g, 0.4 + 0.3 * g.random())[:n] * a * swell
    x = soft(x, 38, 1500)
    rumble = soft(g.standard_normal(n), 28, 130) * 1.6 * (1 + 0.25 * np.sin(2 * np.pi * 0.21 * t))   # exhaust through the fence
    fans = _noise(d, g, 220, 2400)[:n] * 0.16 * (1 + 0.2 * np.sin(2 * np.pi * 0.13 * t + 1))          # radiator fans
    whine = (np.sin(2 * np.pi * 718 * t + 0.6 * np.sin(2 * np.pi * 0.4 * t)) * 0.022 + np.sin(2 * np.pi * 1436 * t) * 0.008) * (1 + 0.3 * np.sin(2 * np.pi * 0.09 * t))
    fans = np.pad(fans, (0, n - len(fans)))
    return _norm(x * 0.55 + rumble * 0.16 + fans + whine, 0.8)


def glass_tremor(d=1.6, seed=0):
    """thin glass ringing and chattering on wood: a high partial pair, gated by a fast rattle"""
    g = _g('glass', seed); t = tv(d); f = 2140 + 260 * g.random()
    ring = np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2.76 * t + 1) + 0.25 * np.sin(2 * np.pi * f * 5.4 * t)
    chat = np.clip(np.sin(2 * np.pi * (61.7 / 2) * t * 2) * 1.6, 0, 1) ** 3 * (0.6 + 0.4 * np.sin(2 * np.pi * 1.3 * t))
    ticks = _noise(d, g, 3500, 11000)[:len(t)]; ticks = np.pad(ticks, (0, len(t) - len(ticks))) * chat * 0.35
    return _fade(_norm(ring * chat * np.sin(np.pi * t / d) ** 0.7 + ticks, 0.3), 0.08, 0.25)


def frame_buzz(d=1.2, seed=0):
    """wood on plaster at the engines' rate: a dull buzz"""
    g = _g('frame', seed); t = tv(d)
    b = np.clip(np.sin(2 * np.pi * 58.3 * t), 0.55, 1) - 0.55
    x = soft(b * (_noise(d, g, 300, 2600)[:len(t)] if True else 0) * 6, 180, 2600) + np.sin(2 * np.pi * 233 * t) * b * 0.8
    return _fade(_norm(x * np.sin(np.pi * t / d) ** 0.6, 0.3), 0.06, 0.2)


def count_tick(i=0):
    g = _g('ctick', i % 3); t = tv(0.05); f = 2300 + 240 * (i % 3)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t * 140) * 0.6 + _noise(0.05, g, 3000, 11000) * np.exp(-t * 220) * 0.5
    return _fade(_norm(x, 0.3), 0.001, 0.015)


def count_land():
    g = _g('cland'); t = tv(0.4)
    x = np.sin(2 * np.pi * 1760 * t) * np.exp(-t * 40) * 0.5 + np.sin(2 * np.pi * (110 + 70 * np.exp(-t * 35)) * t) * np.exp(-t * 16) + _noise(0.4, g, 1500, 8000) * np.exp(-t * 90) * 0.4
    return _fade(_norm(x, 0.6), 0.002, 0.06)


def paper_slide(d=0.45, seed=0):
    g = _g('pslide', seed); t = tv(d)
    x = _noise(d, g, 1400, 8500)[:len(t)]; x = np.pad(x, (0, len(t) - len(x)))
    return _fade(_norm(x * np.sin(np.pi * t / d) ** 0.8 * (0.7 + 0.3 * np.sin(2 * np.pi * 11 * t)), 0.4), 0.03, 0.08)


def paper_drop(seed=0):
    g = _g('pdrop', seed); t = tv(0.4)
    x = _noise(0.4, g, 700, 7000) * np.exp(-t * 28) + np.sin(2 * np.pi * 120 * t) * np.exp(-t * 30) * 0.35
    return _fade(_norm(soft(x, 60, 8000), 0.6), 0.004, 0.05)


def rubber_stamp():
    g = _g('gstamp'); t = tv(0.35)
    x = over(stamp() * 0.8, _noise(0.35, g, 600, 4000) * np.exp(-t * 60) * 0.5 + np.sin(2 * np.pi * 180 * t) * np.exp(-t * 25) * 0.3)
    return _fade(_norm(soft(x, 50, 8000), 0.7), 0.004, 0.05)


def minute_turn():
    """the clock's minute: a small relay tick, then the segments settling"""
    g = _g('minute'); t = tv(0.3)
    a = np.sin(2 * np.pi * 1280 * t) * np.exp(-t * 90) * 0.7 + _noise(0.3, g, 2500, 9000) * np.exp(-t * 160) * 0.5
    b = np.zeros(len(t)); k = int(0.07 * SR); tt = tv(0.12); b[k:k + len(tt)] = np.sin(2 * np.pi * 860 * tt) * np.exp(-tt * 70) * 0.4
    lo = np.sin(2 * np.pi * 150 * t) * np.exp(-t * 30) * 0.5
    return _fade(_norm(a + b + lo, 0.6), 0.001, 0.05)


def exhale(d=1.3, seed=0):
    g = _g('exhale', seed); t = tv(d)
    x = _noise(d, g, 500, 2800)[:len(t)]; x = np.pad(x, (0, len(t) - len(x)))
    return _fade(_norm(soft(x, 300, 3000) * (t / d) ** 0.4 * (1 - t / d) ** 1.4, 0.3), 0.1, 0.3)
