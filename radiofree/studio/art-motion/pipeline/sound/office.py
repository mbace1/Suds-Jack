"""The OFFICE kit (first used by Unread, 1 Dec). Per SOUND.md, "Sound per film": a government office at night, and a state
fanfare that keeps getting ready to start and never does. No beat, no synth bed: the room is the rhythm.

    Office            the series: 60 BPM (the clock), D minor, a dry office room
    radiator(d)       a hot-water radiator ticking at uneven intervals: the pulse
    lamp_hum(d)       the desk lamp's mains buzz (50 Hz → 100 Hz), very quiet, stops when the lamp goes off
    tock(i)           the wall clock: tick and tock alternate
    plough(d)         a snowplough passing far below the windows
    folder_drop()     a thick folder landing on a wooden desk
    rubber_stamp()    a rubber stamp hitting paper on wood
    cal_page(k)       a wall-calendar page tearing away
    paper_land(k)     a folded newspaper slapping onto the desk
    trolley(d)        a cleaning trolley with one squeaking wheel
    lamp_click()      the lamp's switch
    strike()          the clock's soft half-hour strike
    page_turn()       one page lifting and settling
Score helpers: fanfare_try (timpani roll + low brass swelling, cut before the downbeat), chorale (a held pp brass chord)
"""
import numpy as np
from rfsound import SR, tv, hz, soft, noise, trombone, horn, timp_roll, stamp, click, over
from sfx import _noise, _fade, _norm, _g


class Office:
    BPM = 60
    KEY = 'D minor'
    B = 1.0
    VERB = dict(t60=1.1, lo=160, hi=6500, pre=0.012, g=0.16, seed=71)
    GLUE = dict(thresh=-18.0, ratio=2.0)
    EQ = dict(fc=2800.0, db=-0.5, hp=34.0)
    Dm, Bb, Gm, A = (38, (50, 53, 57)), (34, (50, 53, 58)), (31, (50, 55, 58)), (33, (49, 52, 57))
    CHORDS = [Dm, Bb, Gm, A]


def _ping(f, d, decay, g):
    t = tv(d); return sum(np.sin(2 * np.pi * f * r * t + g.random() * 6) * np.exp(-t * decay * (1 + 0.6 * i)) * a for i, (r, a) in enumerate(((1, 1), (1.53, 0.5), (2.37, 0.3))))


def radiator(d, seed=0):
    g = _g('radiator', seed); out = np.zeros(int(d * SR)); t = 0.2 + g.random() * 0.5
    while t < d - 0.2:
        p = _ping(1400 + 900 * g.random(), 0.12, 55, g) * (0.25 + 0.5 * g.random()) + _noise(0.12, g, 2500, 9000) * np.exp(-tv(0.12) * 160) * 0.4
        a = int(t * SR); out[a:a + len(p)] += p[:len(out) - a]; t += 0.45 + g.random() * 1.1
    return _fade(_norm(soft(out, 300, 9000), 0.5), 0.02, 0.05)


def lamp_hum(d):
    t = tv(d); x = sum(np.sin(2 * np.pi * 100 * k * t) / k ** 1.3 for k in range(1, 9)) + 0.15 * np.sign(np.sin(2 * np.pi * 100 * t))
    return _fade(_norm(soft(x * (1 + 0.04 * np.sin(2 * np.pi * 0.3 * t)), 90, 2400), 0.4), 0.3, 0.01)


def tock(i=0):
    g = _g('tock', i % 2); t = tv(0.06); f = 2100 if i % 2 == 0 else 1650
    x = np.sin(2 * np.pi * f * t) * np.exp(-t * 110) * 0.6 + _noise(0.06, g, 3000, 10000) * np.exp(-t * 200) * 0.5
    return _fade(_norm(x, 0.35), 0.002, 0.02)


def plough(d=3.0, seed=0):
    g = _g('plough', seed); t = tv(d); sw = np.sin(np.pi * t / d) ** 2
    x = soft(g.standard_normal(len(t)), 40, 260) * 1.0 + _noise(d, g, 900, 3500) * 0.25 * (0.6 + 0.4 * np.sin(2 * np.pi * 3.1 * t))
    return _fade(_norm(x * sw, 0.5), 0.2, 0.3)


def folder_drop():
    g = _g('folder'); t = tv(0.5)
    x = _noise(0.5, g, 400, 5000) * np.exp(-t * 35) * 0.7 + np.sin(2 * np.pi * (95 + 60 * np.exp(-t * 40)) * t) * np.exp(-t * 14)
    return _fade(_norm(soft(x, 50, 7000), 0.7), 0.004, 0.06)


def rubber_stamp():
    g = _g('rstamp'); t = tv(0.35)
    x = over(stamp() * 0.8, _noise(0.35, g, 600, 4000) * np.exp(-t * 60) * 0.5 + np.sin(2 * np.pi * 180 * t) * np.exp(-t * 25) * 0.3)
    return _fade(_norm(soft(x, 50, 8000), 0.7), 0.004, 0.05)


def cal_page(k=0):
    g = _g('calpage', k); d = 0.16; t = tv(d)
    x = _noise(d, g, 1800, 9000) * np.exp(-t * 26) * (0.5 + 0.5 * g.random()) * (1 + 0.6 * np.sin(2 * np.pi * (40 + 30 * g.random()) * t))
    return _fade(_norm(x, 0.4), 0.004, 0.03)


def paper_land(k=0):
    g = _g('paper', k); t = tv(0.4)
    x = _noise(0.4, g, 700, 7000) * np.exp(-t * 28) + np.sin(2 * np.pi * 120 * t) * np.exp(-t * 30) * 0.35
    return _fade(_norm(soft(x, 60, 8000), 0.6), 0.004, 0.05)


def trolley(d=1.4, seed=0):
    g = _g('trolley', seed); t = tv(d); sw = np.sin(np.pi * t / d)
    roll = soft(g.standard_normal(len(t)), 60, 400) * 0.6
    sq = np.sin(2 * np.pi * (1150 + 120 * np.sin(2 * np.pi * 3.3 * t)) * t) * np.clip(np.sin(2 * np.pi * 2.2 * t), 0, 1) ** 4 * 0.35
    return _fade(_norm((roll + sq) * sw, 0.5), 0.05, 0.1)


def lamp_click():
    g = _g('lampclick'); t = tv(0.12)
    x = _noise(0.12, g, 1500, 11000) * np.exp(-t * 140) + np.sin(2 * np.pi * 900 * t) * np.exp(-t * 90) * 0.4
    return _fade(_norm(x, 0.7), 0.0015, 0.03)


def strike():
    t = tv(1.6); x = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * dcy) * a for f, dcy, a in ((392, 2.2, 1), (784, 3.5, 0.35), (1176, 5, 0.15), (523, 2.6, 0.2)))
    return _fade(_norm(x, 0.45), 0.004, 0.2)


def page_turn():
    g = _g('pageturn'); d = 0.7; t = tv(d); sw = np.sin(np.pi * t / d) ** 1.5
    return _fade(_norm(_noise(d, g, 1200, 8000) * sw * (0.7 + 0.3 * np.sin(2 * np.pi * 9 * t)), 0.4), 0.03, 0.1)


def fanfare_try(s, t_cut, d=1.8, big=False, S=Office, name='the fanfare tries to start'):
    """a timpani roll and low brass swell toward a downbeat that never comes: cut 30 ms before it"""
    t0 = t_cut - d; L = d - 0.03
    roll = timp_roll(38, L, 0.08, 0.9 if big else 0.6, 15.0, seed=3 if big else 2)[:int(L * SR)]
    s.note(_fade(roll, 0.05, 0.012), t0, 0.5 if big else 0.36, 0.0, 0.25, stem='drums', name=name + ': timpani')
    for j, m in enumerate((50, 57, 62) if big else (50, 57)):
        b = trombone(m - 12 if j == 0 else m, L, dyn=0.5 if big else 0.35, a=L * 0.8, r=0.0)[:int(L * SR)]
        s.note(_fade(b, 0.05, 0.012), t0, (0.34 if big else 0.24) * (1.0, 0.7, 0.6)[j], (-0.25, 0.25, 0.0)[j], 0.25, stem='brass', name=name + ': brass')


def chorale(s, t0, d, chord, g=0.05, S=Office):
    """the waiting chord: low brass held pianissimo, so the room never drops to nothing"""
    root, tri = chord
    s.note(trombone(root + 12, d, dyn=0.2, a=0.6, r=0.6), t0, g * 1.2, 0.0, 0.3, stem='brass', name='chorale: root')
    for j, m in enumerate(tri): s.note(horn(m, d), t0, g * 0.55, (-0.3, 0.0, 0.3)[j], 0.35, stem='brass', name='chorale: horns')
