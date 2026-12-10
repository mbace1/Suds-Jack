"""The MUNICIPAL kit (first used by Not Yet Listed, the Helsinki cut, version B, 10 Dec). Owner, 10 Dec: "Try new sounds."
SPEAK-AND-SPELL MUNICIPAL: a city office that scores its own film. Everything is a synthesised voice or an office
machine. No drums, no instruments but the toy-shop jingle at the end.

    Municipal         the series: 96 BPM (the typing's grid), D suspended, a carpeted office with a long corridor behind
    choir_pad(d)      a formant choir on "ooh" holding ONE suspended chord (D G A, never resolving)
    type_key(i)       one teletype key: the hammer, the platen, a little frame ring
    type_word(n)      n keys at a typist's uneven pace
    carriage()        the carriage return and its bell
    date_stamp(i)     a rubber date stamp: the spring, the pad, the thud on paper
    pa_chime()        the public-address chime: three falling notes through a ceiling speaker
    pa_voice(d)       an announcement through the same speaker, two rooms away: a voice's shape, NO words (formant
                      babble; not speech synthesis)
    dial_tone(d)      a 425 Hz dial tone; the score cuts it off dead
    line_drop()       the click of the line going
    adding(d)         an adding machine printing a total
    toy_jingle()      a toy shop's door jingle: six bright notes that are far too cheerful
"""
import numpy as np
from rfsound import SR, tv, hz, soft, over, pad, voice, tinny, printer, music_box
from sfx import _noise, _fade, _norm, _g


class Municipal:
    BPM = 96
    KEY = 'D suspended'
    B = 60 / 96
    VERB = dict(t60=0.9, lo=200, hi=5200, pre=0.012, g=0.16, seed=31)
    GLUE = dict(thresh=-18.0, ratio=1.9)
    EQ = dict(fc=2800.0, db=0.3, hp=40.0)
    SUS = (50, 55, 57, 62, 64)            # D3 G3 A3 D4 E4: a fourth and a second, no third


def choir_pad(d, notes=Municipal.SUS, seed=0):
    g = _g('choir', seed); n = int(d * SR); out = np.zeros(n + int(0.1 * SR))
    for i, m in enumerate(notes):
        for k in range(3):                                                           # three singers a note, a few cents apart
            f = hz(m) * 2 ** ((g.random() - 0.5) * 0.14 / 12 * 4)
            seg = []; left = d
            while left > 0:                                                          # breaths: each singer re-enters at their own moment
                L = max(0.4, min(left, 2.6 + 1.6 * g.random())); seg.append(_fade(voice(f, 'u' if (i + k) % 3 else 'o', L), min(0.5, L * 0.3), min(0.6, L * 0.3))); left -= L * 0.8
            x = np.zeros(n + int(0.1 * SR)); a = 0
            for sgm in seg:
                e = min(len(x), a + len(sgm)); x[a:e] += sgm[:e - a]; a += int(len(sgm) * 0.8)
            out += x * (0.5 if i else 0.7)
    return _norm(soft(out[:n], 110, 2400), 0.7)


def type_key(i=0, v=1.0):
    g = _g('typekey', i); t = tv(0.07)
    ham = _noise(0.07, g, 1800, 9000) * np.exp(-t * 130) * 0.8 + np.sin(2 * np.pi * (2300 + 600 * g.random()) * t) * np.exp(-t * 160) * 0.3
    plat = np.sin(2 * np.pi * (170 + 30 * g.random()) * t) * np.exp(-t * 60) * 0.7
    ring = np.sin(2 * np.pi * 3900 * t) * np.exp(-t * 90) * 0.08
    return _fade((ham + plat + ring) * v * (0.75 + 0.25 * g.random()), 0.0005, 0.01)


def type_word(n, seed=0, rate=13.0):
    g = _g('typeword', seed, n); out = np.zeros(int((n / rate + 0.2) * SR)); a = 0.0
    for k in range(n):
        c = type_key(seed * 31 + k); i = int(a * SR); out[i:i + len(c)] += c[:len(out) - i]; a += (1 / rate) * (0.7 + 0.6 * g.random())
    return out


def carriage():
    g = _g('carriage'); t = tv(0.3); zip_ = _noise(0.3, g, 900, 5000) * np.sin(np.pi * t / 0.3) * (1 + 0.6 * np.sin(2 * np.pi * 42 * t)) * 0.3
    tb = tv(0.9); bell = sum(a * np.sin(2 * np.pi * f * tb + i) * np.exp(-tb * dk) for i, (f, a, dk) in enumerate(((2350, 1, 5), (5640, 0.4, 8), (8900, 0.15, 14)))) * 0.2
    tk = tv(0.1); stop = np.sin(2 * np.pi * (140 + 60 * np.exp(-tk * 60)) * tk) * np.exp(-tk * 35) * 0.6
    return _fade(over(bell, pad(zip_, 0.05), pad(stop, 0.34)), 0.001, 0.1)


def date_stamp(i=0, v=1.0):
    g = _g('datestamp', i); t = tv(0.3)
    spring = np.sin(2 * np.pi * (1900 + 300 * g.random()) * t + 6 * np.sin(2 * np.pi * 70 * t)) * np.exp(-t * 45) * 0.12
    thud = np.sin(2 * np.pi * (105 + 75 * np.exp(-t * 55)) * t) * np.exp(-t * 26) * 0.9 + _noise(0.3, g, 250, 2600) * np.exp(-t * 70) * 0.5
    lift = pad(_noise(0.05, g, 1200, 6000) * np.exp(-tv(0.05) * 60) * 0.18, 0.16)   # the rubber coming off the ink
    return _fade(over(thud, spring, lift) * v, 0.001, 0.05)


def _speaker(x): return soft(tinny(x, 500, 3200, 6, 3), 450, 3000)                   # a ceiling speaker in a corridor


def pa_chime():
    notes = (79, 76, 72)                                                             # G5 E5 C5: bing, bong, bing — every station, every town hall
    def n(m): t = tv(1.1); return (np.sin(2 * np.pi * hz(m) * t) + 0.3 * np.sin(2 * np.pi * hz(m) * 3 * t) * np.exp(-t * 6)) * np.exp(-t * 3.2) * np.minimum(1, t / 0.004)
    return _fade(_norm(_speaker(over(n(notes[0]), pad(n(notes[1]), 0.36), pad(n(notes[2]), 0.72))), 0.5), 0.002, 0.2)


def pa_voice(d, seed=0):
    """formant syllables with a speaking contour and no content: the shape of an announcement nobody can make out"""
    g = _g('pavoice', seed); out = np.zeros(int((d + 0.4) * SR)); a = 0.0; f0 = 118.0
    while a < d - 0.2:
        phrase = 3 + int(g.random() * 5)
        for k in range(phrase):
            L = 0.09 + 0.12 * g.random(); f = f0 * (1.18 - 0.22 * k / phrase) * (1 + 0.06 * (g.random() - 0.5))
            sy = voice(f, 'aeiou'[int(g.random() * 5)], L) * (0.6 + 0.4 * g.random()); i = int(a * SR); e = min(len(out), i + len(sy)); out[i:e] += sy[:e - i]; a += L * 0.92
            if a >= d - 0.2: break
        a += 0.18 + 0.3 * g.random()
    return _fade(_norm(soft(_speaker(out[:int(d * SR)]), 300, 1500), 0.5), 0.05, 0.15)   # two rooms away: no consonants left


def dial_tone(d):
    t = tv(d); return (np.sin(2 * np.pi * 425 * t) + 0.08 * np.sin(2 * np.pi * 850 * t)) * np.minimum(1, t / 0.01) * 0.5   # no fade out: the score cuts it


def line_drop():
    g = _g('linedrop'); t = tv(0.06); return _fade((_noise(0.06, g, 600, 5000) * np.exp(-t * 120) + np.sin(2 * np.pi * 240 * t) * np.exp(-t * 80)) * 0.6, 0.0003, 0.01)


def adding(d=0.7):
    g = _g('adding'); t = tv(0.16); lever = np.sin(2 * np.pi * (130 + 50 * np.exp(-t * 40)) * t) * np.exp(-t * 25) * 0.7 + _noise(0.16, g, 500, 4000) * np.exp(-t * 60) * 0.4
    return _fade(over(printer(d, 46, 9) * 0.9, pad(lever, d + 0.02)), 0.002, 0.05)


def toy_jingle():
    notes = ((84, 0.0), (88, 0.11), (91, 0.22), (96, 0.33), (91, 0.47), (96, 0.58))  # C E G C' G C': a door that is glad to see you
    return _fade(over(*[pad(music_box(m) * 0.9, t0) for m, t0 in notes]), 0.001, 0.3)
