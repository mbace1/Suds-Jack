"""The FIELDTRIP kit (first used by Field Trip, the Lavansaari film, 17 Dec). THE TRIP'S OWN SLIDE SHOW.
No music bed, no drums. The film is played as a slide lecture given at the water's edge: a projector's fan and its
carousel are the room, the Gulf is under it, and a bell buoy is the only pitched thing until the helipad lights.

    FieldTrip          the series: 72 BPM (the cut grid only), E minor (the buoy's two partial bells)
    fan(d)             the projector's fan: a low even whirr with a faint whistle in it
    carousel()         one slide advancing: a solenoid clack, the tray turning a notch, the slide dropping
    sea(d)             slow water on stones: long washes, never rhythmic
    buoy(v)            a bell buoy, one swing: an iron bell with a dull beat in it
    shutter()          a camera's leaf shutter and its wind-on
    pencil(d)          a pencil drawing a line on a chart
    thud()             a rubber stamp coming down on a desk, and the ink's small kiss as it lifts
    felling(d, seed)   small trees coming down: dry cracks in a spreading rustle
    block(m)           a wooden model piece set down: a pitched knock
    beacon(m)          a helipad light, heard: a soft sine pip with a slow tail
    foghorn(d)         a horn a long way off, two notes low
"""
import numpy as np
from rfsound import SR, tv, hz, soft, over, pad
from sfx import _noise, _fade, _norm, _g


class FieldTrip:
    BPM = 72
    KEY = 'E minor'
    B = 60 / 72
    VERB = dict(t60=1.9, lo=140, hi=5200, pre=0.03, g=0.22, seed=61)    # a boathouse: wood, water under the floor
    GLUE = dict(thresh=-18.0, ratio=1.8)
    EQ = dict(fc=2600.0, db=0.5, hp=32.0)


def fan(d, seed=0):
    g = _g('fan', seed); t = tv(d); n = len(t)
    low = soft(g.standard_normal(n), 60, 420) * (1 + 0.06 * np.sin(2 * np.pi * 11.5 * t))
    air = _noise(d, g, 900, 3800)[:n] * 0.16
    whistle = np.sin(2 * np.pi * 1180 * t + 1.4 * np.sin(2 * np.pi * 0.4 * t)) * 0.01
    hum = np.sin(2 * np.pi * 100 * t) * 0.05 + np.sin(2 * np.pi * 200 * t) * 0.02
    return _fade(_norm(low + np.pad(air, (0, n - len(air))) + whistle + hum, 0.6), 0.5, 0.5)


def carousel(i=0, v=1.0):
    g = _g('carousel', i)
    def clack(f, dk, lv): t = tv(0.12); return (np.sin(2 * np.pi * (f + 90 * np.exp(-t * 70)) * t) * np.exp(-t * dk) + _noise(0.12, g, 700, 6000) * np.exp(-t * 90) * 0.7) * lv
    notch = _noise(0.16, g, 1500, 7000) * np.exp(-tv(0.16) * 16) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 46 * tv(0.16)))) * 0.25
    return _fade(_norm(over(clack(150, 38, 1.0), pad(notch, 0.07), pad(clack(210, 48, 0.75), 0.26), pad(clack(118, 30, 0.55), 0.33)), 0.75 * v), 0.001, 0.04)


def sea(d, seed=0):
    g = _g('sea', seed); t = tv(d); n = len(t)
    body = soft(g.standard_normal(n), 120, 1500); hiss = _noise(d, g, 1800, 6500)[:n]; hiss = np.pad(hiss, (0, n - len(hiss)))
    sw = 0.45 + 0.55 * np.clip(0.5 + 0.5 * np.sin(2 * np.pi * t / 5.3 + 0.6) + 0.3 * np.sin(2 * np.pi * t / 3.1 + 2.0), 0, 1.3)
    sw2 = np.clip(np.sin(2 * np.pi * t / 5.3 + 0.6 - 0.9), 0, 1) ** 2
    return _fade(_norm(body * sw + hiss * sw2 * 0.5, 0.6), 0.6, 0.8)


def buoy(v=1.0, seed=0, m=52):
    t = tv(3.2); f = hz(m)
    s = sum(a * np.sin(2 * np.pi * f * r * t + i) * np.exp(-t * dk) for i, (r, a, dk) in enumerate(((1, 1.0, 1.6), (1.006, 0.6, 1.7), (2.41, 0.5, 2.6), (3.93, 0.3, 4.2), (5.6, 0.16, 7.0))))
    hit = _noise(0.03, _g('buoy', seed), 900, 5000) * np.exp(-tv(0.03) * 160) * 0.5
    return _fade(_norm(over(s * np.minimum(1, t / 0.002), hit), 0.7 * v), 0.001, 0.4)


def shutter(i=0):
    g = _g('shutter', i)
    def snip(d, lo, hi, dk, lv): return _noise(d, g, lo, hi) * np.exp(-tv(d) * dk) * lv
    wind = _noise(0.22, g, 2000, 8000) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 70 * tv(0.22)))) * np.sin(np.pi * tv(0.22) / 0.22) * 0.22
    return _fade(_norm(over(snip(0.02, 1500, 9000, 260, 1.0), pad(snip(0.03, 600, 5000, 160, 0.8), 0.045), pad(wind, 0.14)), 0.7), 0.0005, 0.02)


def pencil(d=0.6, seed=0):
    g = _g('pencil', seed); t = tv(d); n = len(t); x = _noise(d, g, 2200, 7500)[:n]; x = np.pad(x, (0, n - len(x)))
    return _fade(_norm(x * (0.6 + 0.4 * np.sin(2 * np.pi * 23 * t)) * np.sin(np.pi * t / d) ** 0.6, 0.5), 0.02, 0.05)


def thud():
    t = tv(0.5); g = _g('stampthud', 0)
    body = np.sin(2 * np.pi * (58 + 70 * np.exp(-t * 38)) * t) * np.exp(-t * 13) + 0.5 * np.sin(2 * np.pi * 131 * t) * np.exp(-t * 22)
    slap = _noise(0.06, g, 300, 4000) * np.exp(-tv(0.06) * 70) * 0.8
    kiss = _noise(0.05, g, 2500, 9000) * np.sin(np.pi * tv(0.05) / 0.05) * 0.18
    return _fade(_norm(over(body, slap, pad(kiss, 0.24)), 0.9), 0.0005, 0.1)


def felling(d=1.4, seed=0):
    g = _g('felling', seed); t = tv(d); n = len(t); rus = _noise(d, g, 1200, 7000)[:n]; rus = np.pad(rus, (0, n - len(rus))) * np.sin(np.pi * t / d) ** 1.5 * 0.5
    out = [rus]
    for k in range(11):
        c = tv(0.05); f = 700 + 1500 * g.random(); out.append(pad((np.sin(2 * np.pi * f * c) * np.exp(-c * 120) + _noise(0.05, g, 1500, 8000) * np.exp(-c * 150)) * (0.4 + 0.6 * g.random()), 0.05 + (d - 0.3) * (k / 11) ** 0.8 + 0.04 * g.random()))
    return _fade(_norm(over(*out), 0.7), 0.01, 0.2)


def block(m=60, v=1.0):
    t = tv(0.35); f = hz(m)
    s = np.sin(2 * np.pi * f * t) * np.exp(-t * 24) + 0.45 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 46) + 0.2 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 80)
    return _fade(_norm(over(s, _noise(0.02, _g('block', m), 800, 6000) * np.exp(-tv(0.02) * 220) * 0.6), 0.8 * v), 0.0005, 0.05)


def beacon(m=76, d=1.1, v=1.0):
    t = tv(d); f = hz(m)
    return _fade((np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 2 * f * t)) * np.minimum(1, t / 0.006) * np.exp(-t * 4.2) * 0.5 * v, 0.001, 0.2)


def foghorn(d=2.4, m=38):
    t = tv(d); n = len(t); out = np.zeros(n)
    for f, a in ((hz(m), 1.0), (hz(m + 7), 0.5)):
        out += a * sum(np.sin(2 * np.pi * f * h * t + h) / h for h in (1, 2, 3, 4, 5))
    return _fade(soft(out, 40, 700) * np.minimum(1, t / 0.3) * np.minimum(1, (d - t) / 0.7), 0.05, 0.3) * 0.2
