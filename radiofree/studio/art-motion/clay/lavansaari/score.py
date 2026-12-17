"""Field Trip (RFH · Lavansaari) — the cue sheet. Its own kit: FIELDTRIP (pipeline/sound/fieldtrip.py).
A slide lecture at the water's edge. No music bed: the projector's fan and the Gulf are the room, the carousel
advances on every cut, a bell buoy is the only pitched thing until the helipad lights answer it.
  s1  a horn far out; the ring is a pencil; the thread is a longer pencil; the 70 km flag is a tick of the buoy
  s2  the two photographs are two shutters; the magnifier slides in on paper
  s3  the fan holds its breath; the stamp
  s4  the trees come down; two wooden blocks, a lower one for the harbor, two more for the pads
  s5  the fan and the sea drop back; the pad lights are two soft pips, taking turns; the buoy; the station's sting
    uv run --with numpy --with soundfile python clay/lavansaari/score.py <events.json> <out.wav> [<report.json> <stems>]
"""
import sys, json
from pathlib import Path
import numpy as np
sys.path[:0] = [str(Path(__file__).resolve().parents[2] / 'pipeline' / 'sound')]
from mix import Session
from stems import sting
from rfsound import SR
from fieldtrip import FieldTrip as K, fan, carousel, sea, buoy, shutter, pencil, thud, felling, block, beacon, foghorn
from sfx import _fade, foley

EV = json.load(open(sys.argv[1])); OUT = sys.argv[2]
REP = sys.argv[3] if len(sys.argv) > 3 else None; STEMS = sys.argv[4] if len(sys.argv) > 4 else None
T = {k: v for k, v in EV.items() if isinstance(v, (int, float))}; END = T['end']
pop = lambda w: next(x['t'] for x in EV['words'] if x['pop'] and x['w'].lower().startswith(w))
s = Session(END + 0.5, K)

# the room: the sea all the way, the fan until the night
s.fx(sea(END + 0.3, 1), 0.0, 0.2, 0.0, wet=0.1, name='the Gulf on the stones')
f = fan(T['s5'] + 1.2, 2); n = len(f); tt = np.arange(n) / SR
f = f * np.where(tt > T['s5'], np.clip(1 - (tt - T['s5']) / 1.0, 0, 1), 1.0) * np.where((tt > T['stamp'] - 0.6) & (tt < T['stamp']), 0.45, 1.0)
s.fx(f, 0.0, 0.2, -0.2, wet=0.08, name="the projector's fan")
s.fx(foghorn(2.6), 0.15, 0.5, -0.5, wet=0.6, name='a horn far out')
for i, k in enumerate(('s2', 's3', 's4', 's5')): s.fx(carousel(i), T[k] - 0.02, 0.5, 0.25, wet=0.2, at=T[k], name=f'the carousel: next slide ({k})')
for i, t in enumerate((2.9, 8.3, 13.9, 19.3)): s.fx(buoy(0.7, i, 52 if i % 2 == 0 else 47), t, 0.16, 0.55 - 0.3 * i, wet=0.5, name='the bell buoy')

# s1
s.fx(pencil(0.5, 1), T['ring'], 0.4, 0.1, wet=0.1, name='the ring: a pencil')
s.fx(pencil(0.7, 2), T['thread'], 0.36, -0.2, wet=0.1, name='the thread, Kotka to the island')
s.fx(block(76, 0.7), T['km'], 0.34, 0.0, wet=0.25, name='the flag: 70 km')
# s2
s.fx(shutter(1), T['photo1'], 0.5, -0.25, wet=0.15, name='the 1914 postcard: a shutter')
s.fx(shutter(2), T['photo2'], 0.5, 0.25, wet=0.15, name='the memorial photograph: a shutter')
s.fx(foley('paper', 'slide', 0.8), T['glass'], 0.4, 0.3, wet=0.12, name='the magnifier, sliding in')
s.fx(block(64, 0.6), pop('military'), 0.2, 0.0, wet=0.3, name='military history: a knock')
# s3
s.fx(thud(), T['stamp'], 0.95, 0.0, wet=0.22, name='the stamp')
s.fx(buoy(0.5, 9, 40), pop('closed'), 0.2, 0.0, wet=0.5, name='closed off: the buoy, low')
# s4
s.fx(felling(1.5, 3), T['clear'], 0.5, 0.0, wet=0.15, name='the forest comes down')
for k, m, p in (('shed1', 62, -0.2), ('shed2', 64, 0.2), ('quay', 55, -0.4), ('pad1', 69, -0.15), ('pad2', 71, 0.3)): s.fx(block(m), T[k], 0.5, p, wet=0.2, name=f'{k}: a model piece set down')
# s5
s.fx(beacon(76, 1.2), T['lights'], 0.34, -0.3, wet=0.5, name='the pad lights come on')
t = T['lights'] + 1.2; i = 0
while t < END - 1.4: s.fx(beacon(76 if i % 2 == 0 else 71, 1.0, 0.7), t, 0.2, 0.3 if i % 2 == 0 else -0.3, wet=0.5, name='a pad light'); t += 1.2; i += 1
s.fx(buoy(0.9, 11, 52), pop('unknown'), 0.32, 0.0, wet=0.55, name='unknown: the buoy')
sting(s, END - 0.6)
cues = [(k, T[k]) for k in EV['cueNames']]
s.render(OUT, ring_from=END - 0.45, tau=0.35, end=END, cues=cues, exempt={}, quiet=[], stems_dir=STEMS, report=REP)
