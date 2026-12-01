"""The BACKWARDS kit (first used by Walking Backwards, 1 Dec). Per SOUND.md, "Sound per film": a winter night in Helsinki
and a diary that keeps time the wrong way. No synth bed, no drums. The pulse is a clock; under it, felt-piano chords
played BACKWARDS (they swell in and stop dead instead of ringing out); over it, a hummed fragment that never resolves.

    Backwards        the series: 84 BPM (the clock), E minor, a dry room with a long snowy tail
    clock(i)         the room clock, tick and tock
    clock_back(i)    the same clock, reversed: a suck-in that ends on the click
    scratch(n, d)    a fountain pen writing n letters across d seconds
    tram_pass(d)     a tram far down the street: wheels on rail, a rumble, the two-tone bell
    ping(k)          a reply arriving: a soft notification tick, pitched a little differently each time
    hang(k)          a card sign swinging up on its strings: a paper clap and a small chain shiver
    marker()         a felt marker drawing a circle
    rev_chord(notes) felt-piano chord, time-reversed: swells up and stops
    hum(notes, ...)  a hummed line on 'u', no words: a voice's shape only
Score helpers: rev_bar (a reversed chord on the bar), hum_line (the fragment, held on its last note, unresolved)
"""
import numpy as np
from rfsound import SR, tv, hz, soft, over, voice, felt_piano, tower_bell
from sfx import _noise, _fade, _norm, _g


class Backwards:
    BPM = 84
    KEY = 'E minor'
    B = 60 / 84
    VERB = dict(t60=2.0, lo=170, hi=6500, pre=0.016, g=0.22, seed=91)
    GLUE = dict(thresh=-19.0, ratio=1.9)
    EQ = dict(fc=3000.0, db=0.4, hp=36.0)
    Em, C, G, D, Bm = (40, (52, 55, 59, 64)), (36, (52, 55, 60, 64)), (43, (55, 59, 62, 67)), (38, (54, 57, 62, 66)), (35, (54, 59, 62, 66))
    CHORDS = [Em, C, G, D]


def clock(i=0):
    g = _g('wbclock', i % 2); t = tv(0.07); f = 1900 if i % 2 == 0 else 1450
    x = np.sin(2 * np.pi * f * t) * np.exp(-t * 95) * 0.6 + _noise(0.07, g, 2500, 9000) * np.exp(-t * 180) * 0.5 + np.sin(2 * np.pi * 420 * t) * np.exp(-t * 60) * 0.3
    return _fade(_norm(x, 0.35), 0.002, 0.02)


def clock_back(i=0):
    x = clock(i)[::-1].copy(); pre = np.zeros(int(0.12 * SR)); t = tv(0.12)
    pre += _noise(0.12, _g('wbback', i), 1800, 7000) * (t / 0.12) ** 3 * 0.25
    return _fade(_norm(np.concatenate([pre, x]), 0.35), 0.01, 0.004)


def scratch(n=20, d=1.0, seed=0):
    g = _g('scratch', seed); out = np.zeros(int(d * SR) + int(0.1 * SR))
    for k in range(n):
        a = int((k / n) * d * SR + g.random() * 0.02 * SR); L = 0.03 + g.random() * 0.05; t = tv(L)
        s = _noise(L, g, 2500, 8500) * np.sin(np.pi * t / L) * (0.5 + 0.5 * g.random())
        out[a:a + len(s)] += s
    return _fade(_norm(out, 0.35), 0.005, 0.03)


def tram_pass(d=5.0, seed=0):
    g = _g('tram', seed); t = tv(d); sw = np.sin(np.pi * t / d) ** 1.5
    rumble = soft(g.standard_normal(len(t)), 35, 220) * sw
    clack = np.zeros(len(t))
    for k in np.arange(0.4, d - 0.2, 0.62):
        a = int(k * SR); kk = tv(0.08); c = np.sin(2 * np.pi * 180 * kk) * np.exp(-kk * 60); clack[a:a + len(c)] += c * 0.4 * sw[a]
    bell = np.zeros(len(t))
    for j, (a, m) in enumerate(((0.9, 88), (1.15, 84))):
        b = tower_bell(m, 1.4, 0.5); s = int(a * SR); bell[s:s + len(b)] += b[:len(bell) - s] * 0.35
    return _fade(_norm(rumble + clack + bell, 0.55), 0.3, 0.4)


def ping(k=0):
    t = tv(0.22); f = hz(83 + (k * 5) % 7)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t * 22) + 0.3 * np.sin(2 * np.pi * f * 2 * t) * np.exp(-t * 35)
    return _fade(_norm(x, 0.35), 0.003, 0.04)


def hang(k=0):
    g = _g('hang', k); t = tv(0.5)
    clap = _noise(0.5, g, 600, 5000) * np.exp(-t * 40)
    chain = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * (10 + j * 4)) for j, f in enumerate((3100 + 300 * g.random(), 4200, 5300))) * 0.15 * (0.5 + 0.5 * np.sin(2 * np.pi * 16 * t))
    return _fade(_norm(clap + chain, 0.5), 0.003, 0.08)


def marker(d=0.8):
    g = _g('marker'); t = tv(d)
    x = _noise(d, g, 1500, 6000) * (0.6 + 0.4 * np.sin(2 * np.pi * 7 * t)) * np.sin(np.pi * t / d) ** 0.6
    return _fade(_norm(x, 0.4), 0.02, 0.06)


def rev_chord(notes, d=2.6, vel=0.5):
    x = over(*[felt_piano(m, d, vel) for m in notes])[::-1].copy()
    return _fade(x, 0.03, 0.006)


def hum(m, d=0.9):
    """one hummed note: a closed-mouth 'u', soft, a little breath"""
    x = soft(voice(hz(m), 'u', d), 90, 1800); n = len(x); t = np.arange(n) / SR
    br = _noise(d + 0.1, _g('breath', m), 500, 3000)[:n]; br = np.pad(br, (0, n - len(br)))
    return _fade(_norm(x + br * 0.04 * np.exp(-t * 3), 0.5), 0.08, 0.15)


def rev_bar(s, t0, chord, g=0.06, S=Backwards):
    """a reversed chord that peaks exactly on the next downbeat: it swells in across the bar and stops dead"""
    root, tri = chord; d = 4 * S.B
    x = rev_chord(tri, d, 0.45); s.note(x, t0, g, 0.0, 0.35, stem='keys', name='reversed felt piano')
    s.note(rev_chord((root + 12,), d, 0.5), t0, g * 0.9, 0.0, 0.3, stem='bass', name='reversed bass note')


def hum_line(s, t0, notes, step, g=0.12, hold=2.0, name='the hummed fragment'):
    """the line that never becomes a song: each note on the step, the last one held, and it stops before it resolves"""
    for i, m in enumerate(notes):
        d = hold if i == len(notes) - 1 else step * 0.95
        s.note(hum(m, d), t0 + i * step, g, 0.0, 0.35, stem='voice', name=name)
