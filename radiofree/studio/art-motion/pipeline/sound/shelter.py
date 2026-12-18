"""The SHELTER kit (first used by Who Has the Key?, 18 Dec). THE ROOM UNDER THE BUILDING PLAYS IT.
No music bed, no drums. Everything is heard in a long concrete room: a ventilation fan somewhere behind a wall, a
fluorescent tube that will not quite settle, water in a pipe. The only pitched thing is a ring of keys.

    Shelter            the series: 84 BPM (the cut grid only), A minor (the keys' ring)
    vent(d)            a ventilation unit behind a wall: a slow low throb, air in a duct
    tube(d)            a fluorescent tube's ballast: mains hum with a thin buzz riding it
    tube_ping(i)       the tube catching: two or three glassy ticks
    blast_door()       a blast door's lever thrown and the door seating: iron, then the room answering
    drip(i)            one drop into standing water, far down the room
    keys(n, seed)      a ring of keys moved: n small bright strikes, never in time
    key_one(m)         one key set against steel: a single clear note
    pen_click()        a ballpoint clicked
    page(seed)         a form turned on a clipboard
    hook_tap()         a bare hook flicked: a small dull steel tick with nothing hanging from it
"""
import numpy as np
from rfsound import SR, tv, hz, soft, over, pad
from sfx import _noise, _fade, _norm, _g


class Shelter:
    BPM = 84
    KEY = 'A minor'
    B = 60 / 84
    VERB = dict(t60=2.6, lo=120, hi=4200, pre=0.045, g=0.26, seed=83)    # forty metres of painted concrete
    GLUE = dict(thresh=-18.0, ratio=1.8)
    EQ = dict(fc=2400.0, db=0.5, hp=30.0)


def vent(d, seed=0):
    g = _g('vent', seed); t = tv(d); n = len(t)
    low = soft(g.standard_normal(n), 38, 190) * (1 + 0.22 * np.sin(2 * np.pi * 1.9 * t) + 0.1 * np.sin(2 * np.pi * 0.23 * t))
    air = _noise(d, g, 300, 1800)[:n]; air = np.pad(air, (0, n - len(air))) * 0.2 * (1 + 0.2 * np.sin(2 * np.pi * 0.31 * t + 1))
    return _fade(_norm(low + air, 0.6), 0.6, 0.8)


def tube(d, seed=0):
    g = _g('tube', seed); t = tv(d); n = len(t)
    hum = np.sin(2 * np.pi * 100 * t) + 0.5 * np.sin(2 * np.pi * 200 * t + 0.4) + 0.3 * np.sin(2 * np.pi * 300 * t + 1.1)
    buzz = _noise(d, g, 2500, 7500)[:n]; buzz = np.pad(buzz, (0, n - len(buzz))) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 100 * t))) * 0.1
    return _fade(_norm(hum * 0.5 + buzz, 0.5) * (1 + 0.05 * np.sin(2 * np.pi * 0.7 * t)), 0.3, 0.4)


def tube_ping(i=0):
    g = _g('tubeping', i); out = []
    for k in range(2 + int(g.random() * 2)):
        t = tv(0.12); f = 2900 + 1400 * g.random()
        out.append(pad((np.sin(2 * np.pi * f * t) * np.exp(-t * 70) + _noise(0.12, g, 3000, 9000) * np.exp(-t * 160) * 0.5) * (0.5 + 0.5 * g.random()), 0.05 * k + 0.05 * g.random()))
    return _fade(_norm(over(*out), 0.6), 0.0005, 0.03)


def blast_door():
    g = _g('blastdoor', 0)
    def iron(f, d, dk, lv): t = tv(d); return (sum(a * np.sin(2 * np.pi * f * r * t + i) * np.exp(-t * dk * (1 + 0.4 * i)) for i, (r, a) in enumerate(((1, 1.0), (1.47, 0.6), (2.09, 0.45), (2.83, 0.3), (4.1, 0.18)))) + _noise(d, g, 200, 3000)[:len(t)] * np.exp(-t * 40) * 0.6) * lv
    lever = iron(310, 0.5, 14, 0.6); seat = iron(64, 1.8, 3.2, 1.0)
    grind = _noise(0.5, g, 150, 900) * np.sin(np.pi * tv(0.5) / 0.5) * 0.35
    return _fade(_norm(over(lever, pad(grind, 0.18), pad(seat, 0.62)), 0.9), 0.001, 0.3)


def drip(i=0):
    g = _g('drip', i); t = tv(0.35); f0 = 900 + 500 * g.random()
    return _fade(np.sin(2 * np.pi * (f0 + 900 * t / 0.35) * t) * np.exp(-t * 22) * np.minimum(1, t / 0.003) * 0.5, 0.001, 0.05)


def keys(n=5, seed=0, v=1.0):
    g = _g('keys', seed); out = []; at = 0.0
    for k in range(n):
        t = tv(0.5); f = hz(88 + int(g.random() * 9))
        s = sum(a * np.sin(2 * np.pi * f * r * t + i) * np.exp(-t * dk) for i, (r, a, dk) in enumerate(((1, 1.0, 16), (2.31, 0.6, 24), (3.87, 0.4, 34), (5.2, 0.25, 50))))
        out.append(pad((s + _noise(0.5, g, 4000, 11000)[:len(t)] * np.exp(-t * 180) * 0.4) * (0.4 + 0.6 * g.random()), at)); at += 0.035 + 0.09 * g.random()
    return _fade(_norm(over(*out), 0.7 * v), 0.0005, 0.1)


def key_one(m=81, v=1.0):
    t = tv(1.6); f = hz(m)
    s = sum(a * np.sin(2 * np.pi * f * r * t + i) * np.exp(-t * dk) for i, (r, a, dk) in enumerate(((1, 1.0, 3.5), (2.31, 0.45, 6), (3.87, 0.25, 10))))
    return _fade(_norm(over(s, _noise(0.02, _g('keyone', m), 3000, 10000) * np.exp(-tv(0.02) * 200) * 0.4), 0.7 * v), 0.0005, 0.3)


def pen_click():
    g = _g('penclick', 0)
    def c(f, lv): t = tv(0.04); return (np.sin(2 * np.pi * f * t) * np.exp(-t * 160) + _noise(0.04, g, 2000, 9000) * np.exp(-t * 220)) * lv
    return _fade(_norm(over(c(1900, 1.0), pad(c(1500, 0.7), 0.11)), 0.6), 0.0005, 0.01)


def page(seed=0):
    g = _g('page', seed); d = 0.38; t = tv(d); x = _noise(d, g, 900, 7000)[:len(t)]
    return _fade(_norm(x * np.sin(np.pi * t / d) ** 2 * (0.7 + 0.3 * np.sin(2 * np.pi * 14 * t)), 0.5), 0.01, 0.05)


def hook_tap():
    t = tv(0.25)
    return _fade(_norm((np.sin(2 * np.pi * 1240 * t) * np.exp(-t * 60) + 0.5 * np.sin(2 * np.pi * 2210 * t) * np.exp(-t * 90)) * np.minimum(1, t / 0.0005), 0.6), 0.0005, 0.05)
