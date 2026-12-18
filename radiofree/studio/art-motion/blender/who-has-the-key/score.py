"""Who Has the Key? (RFH) — the cue sheet. Its own kit: SHELTER (pipeline/sound/shelter.py).
v2 (18 Dec, owner: "Sounds and overlay text is a bit too AI"). The first sheet put a sound on every word; that is the
tell. This one is a room and five events, and nothing answers the captions.
  the room  ventilation behind a wall all the way (lower in the office), a tube's ballast, three drips
  s1  the blast door seats            s2  nothing but the room         s3  a page settles
  s4  the keys, once                  s5  one bare hook, then the room. No sting: the sign-off has its own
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

# the room
v = vent(END + 0.3, 1); n = len(v); tt = np.arange(n) / SR
v = v * np.where((tt > T['s3']) & (tt < T['s4']), 0.4, 1.0)
s.fx(v, 0.0, 0.26, -0.15, wet=0.12, name='the ventilation, behind a wall')
s.fx(tube(END - T['s2'] + 0.2, 2), T['s2'], 0.1, 0.2, wet=0.06, name="the tube's ballast")
for i, t in enumerate((T['s2'] + 3.4, T['s4'] + 4.1, T['s5'] + 3.6)): s.fx(drip(i), t, 0.26, 0.5 - 0.4 * i, wet=0.7, name='a drip, far down the room')
# five events
s.fx(blast_door(), T['s1'] + 0.3, 0.7, 0.0, wet=0.4, name='the blast door seats')
s.fx(page(1), T['s3'] + 0.4, 0.4, 0.1, wet=0.08, name='a page settles on the clipboard')
s.fx(keys(7, 3, 1.0), T['s4'] + 0.5, 0.42, 0.1, wet=0.25, name='the key cabinet: the keys, once')
s.fx(hook_tap(), T['s5'] + 0.9, 0.5, 0.0, wet=0.35, name='the empty hook')
s.render(OUT, ring_from=END - 0.45, tau=0.35, end=END, cues=[], exempt={}, quiet=[], stems_dir=STEMS, report=REP)
