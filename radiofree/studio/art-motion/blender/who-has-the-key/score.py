"""Who Has the Key? (RFH) — the cue sheet. Its own kit: SHELTER (pipeline/sound/shelter.py).
The room under the building plays it. No music: the ventilation, a tube that will not settle, water in a pipe, and a
ring of keys that is heard in every shot but the last.
  s1  the blast door seats; the room answers; keys on a belt, somewhere
  s2  the long room: the tube catches bay by bay; a drip far down
  s3  the office: no room, only the tube; a pen clicks; the form turns
  s4  the key cabinet: the keys, close, counted off
  s5  the bare hook is flicked. No keys. The vent, the drip, and the station's sting
    uv run --with numpy --with soundfile python blender/who-has-the-key/score.py <events.json> <out.wav> [<report.json> <stems>]
"""
import sys, json
from pathlib import Path
import numpy as np
sys.path[:0] = [str(Path(__file__).resolve().parents[2] / 'pipeline' / 'sound')]
from mix import Session
from stems import sting
from rfsound import SR
from shelter import Shelter as K, vent, tube, tube_ping, blast_door, drip, keys, key_one, pen_click, page, hook_tap

EV = json.load(open(sys.argv[1])); OUT = sys.argv[2]
REP = sys.argv[3] if len(sys.argv) > 3 else None; STEMS = sys.argv[4] if len(sys.argv) > 4 else None
T = {k: v for k, v in EV.items() if isinstance(v, (int, float))}; END = T['end']
pop = lambda w: next(x['t'] for x in EV['words'] if x['pop'] and x['w'].lower().startswith(w))
s = Session(END + 0.5, K)

# the room: the vent all the way (pulled down in the office), the tube from the long room on
v = vent(END + 0.3, 1); n = len(v); tt = np.arange(n) / SR
v = v * np.where((tt > T['s3']) & (tt < T['s4']), 0.35, 1.0)
s.fx(v, 0.0, 0.22, -0.15, wet=0.12, name='the ventilation, behind a wall')
s.fx(tube(END - T['s2'] + 0.2, 2), T['s2'], 0.12, 0.2, wet=0.06, name="the tube's ballast")
for i, t in enumerate((T['s1'] + 3.1, T['s2'] + 2.6, T['s2'] + 5.2, T['s4'] + 3.9, T['s5'] + 2.2, T['s5'] + 4.6)): s.fx(drip(i), t, 0.3, 0.6 - 0.25 * i, wet=0.7, name='a drip, far down the room')

# s1
s.fx(blast_door(), T['s1'] + 0.25, 0.8, 0.0, wet=0.4, name='the blast door seats')
s.fx(keys(4, 1, 0.7), T['s1'] + 3.6, 0.22, 0.4, wet=0.5, name='keys on a belt, somewhere')
s.fx(key_one(81), pop('shelter'), 0.22, 0.0, wet=0.5, name='shelter: one key')
# s2
for i in range(5): s.fx(tube_ping(i), T['s2'] + 0.3 + i * 0.42, 0.34 - 0.04 * i, -0.5 + 0.25 * i, wet=0.35 + 0.08 * i, name='a tube catches, a bay further off')
s.fx(key_one(76), pop('50'), 0.24, 0.0, wet=0.5, name='50,500: one key, lower')
s.fx(keys(3, 2, 0.6), T['s2'] + 5.0, 0.16, -0.4, wet=0.6, name='the keys, further off')
# s3
s.fx(page(1), T['s3'] + 0.3, 0.45, 0.1, wet=0.08, name='the form on its clipboard')
s.fx(pen_click(), T['s3'] + 1.5, 0.5, 0.2, wet=0.06, name='a pen, clicked')
s.fx(pen_click(), pop('responsible'), 0.42, 0.2, wet=0.06, name='responsible: the pen again, and nothing written')
# s4
s.fx(keys(9, 3, 1.0), T['s4'] + 0.35, 0.5, 0.1, wet=0.25, name='the key cabinet: the keys, close')
s.fx(keys(4, 4, 0.8), T['s4'] + 2.4, 0.32, -0.2, wet=0.3, name='counted off')
s.fx(hook_tap(), pop('nobody'), 0.5, 0.0, wet=0.3, name='nobody: a bare hook')
# s5
s.fx(hook_tap(), T['s5'] + 0.6, 0.55, 0.0, wet=0.35, name='the empty hook, flicked')
s.fx(tube_ping(9), T['s5'] + 2.9, 0.2, 0.3, wet=0.5, name='the tube, once')
s.fx(hook_tap(), pop('key'), 0.5, 0.0, wet=0.4, name='the key: the hook, with nothing on it')
sting(s, END - 0.6)
s.render(OUT, ring_from=END - 0.45, tau=0.35, end=END, cues=[], exempt={}, quiet=[], stems_dir=STEMS, report=REP)
