"""Not Yet Listed, the Helsinki cut (RFH · Helsinki 9) — the cue sheet, VERSION A: THE CITY PLAYS IT.
Its own kit: CITYTRAM (pipeline/sound/citytram.py). Owner, 10 Dec: "Try new sounds." No room tone, no music bed.
  pulse  a tram's wheels over the rail joints, slow and uneven, never on the cut grid; the rail singing faintly under it
  s1     a ferry far out, one gull; each pin is a struck steel bar, five rising notes — a tune that never gets its sixth
  s2     the price tag: a mechanical counter racks up and a coin lands; the hall wakes (a relay, the first of its hum);
         the two-tone tram bell closes the shot
  s3     "not heard" is literal: the tram stops, everything drops out, and what is left is the ringing in the ears
  s4     the hall's ventilation comes up from under the floor; a low bar for the neighbors
  s5     the hum stays; the card is a tiny shop-door bell, again on "yard shop"; the tram leaves; then the station's sting
    uv run --with numpy --with soundfile python clay/listed-hel/score.py <events.json> <out.wav> [<report.json> <stems>]
"""
import sys, json
from pathlib import Path
import numpy as np
sys.path[:0] = [str(Path(__file__).resolve().parents[2] / 'pipeline' / 'sound')]
from mix import Session
from stems import sting
from rfsound import SR, lamp_click
from citytram import CityTram as K, PIN_ROW, rail_joint, rail_sing, tram_bell, bar, ratchet, ear_ring, vent_hum, shop_bell, ferry_horn, gull
from sfx import _fade

EV = json.load(open(sys.argv[1])); OUT = sys.argv[2]
REP = sys.argv[3] if len(sys.argv) > 3 else None; STEMS = sys.argv[4] if len(sys.argv) > 4 else None
T = {k: v for k, v in EV.items() if isinstance(v, (int, float))}; END = T['end']
pop = lambda w: next(x['t'] for x in EV['words'] if x['pop'] and x['w'].lower().startswith(w))
s = Session(END + 0.5, K)

# the harbour, once
s.fx(ferry_horn(2.2), 0.12, 0.2, -0.55, wet=0.6, name='a ferry far out in the South Harbour')
s.fx(gull(1, 3), 1.05, 0.07, 0.5, wet=0.5, name='a gull'); s.fx(gull(2, 2), 4.1, 0.05, -0.3, wet=0.5, name='a gull, further off')

# the pulse: rail joints, uneven on purpose, until the tram stops for shot 3; again, leaving, in shot 5
def rails(t0, t1, g0, g1, seed):
    r = np.random.default_rng(seed); t = t0; i = 0
    while t < t1:
        k = (t - t0) / max(1e-6, t1 - t0); s.fx(rail_joint(seed * 100 + i, 1.0), t, g0 + (g1 - g0) * k, -0.25 + 0.5 * k, wet=0.22, name='rail joint'); t += 0.86 + 0.5 * r.random(); i += 1
rails(0.3, T['s3'] - 0.5, 0.3, 0.34, 3)
s.fx(_fade(rail_sing(T['s3'] - 0.1, 1), 0.6, 0.5), 0.0, 0.16, 0.0, wet=0.1, name='the rail singing under the tram')
# the tram brakes into the silence: the last joint slower and lower
s.fx(rail_joint(999, 1.0), T['s3'] - 0.42, 0.26, 0.2, wet=0.3, name='the last joint: the tram stops')

# s1: the pins — five notes of a six-note tune
for i in range(5): s.fx(bar(PIN_ROW[i], 2.6), T[f'pin{i + 1}'], 0.34, -0.4 + 0.2 * i, wet=0.35, name=f'pin {i + 1}: a struck steel bar')

# s2: the tag and the hall
s.fx(ratchet(11, 0.62), T['tag'], 0.5, 0.15, wet=0.15, name='the price tag: a counter racks up, a coin lands')
s.fx(lamp_click(), T['hall'], 0.5, -0.1, wet=0.2, name='the hall wakes: a relay')
s.fx(_fade(vent_hum(T['s3'] - T['hall'] - 0.3, 2), 0.8, 0.5), T['hall'] + 0.02, 0.1, -0.1, wet=0.1, name='the hall: the first of its hum')
s.fx(tram_bell(), T['s3'] - 1.45, 0.3, 0.3, wet=0.4, name='the tram bell: ding-dang')

# s3: nothing. The ringing in the ears, and it fades
s.fx(ear_ring(T['s4'] - T['tray'] - 0.3), T['tray'], 0.012, 0.0, wet=0.0, name='not heard: the ringing in the ears')

# s4: the hall comes up from under; the windows; the neighbors
hum = vent_hum(END - T['s4'] + 0.4, 5); n = len(hum); tt = np.arange(n) / SR
swell = np.minimum(1, 0.12 + 0.88 * (tt / 3.2)) * np.minimum(1, (END - T['s4'] + 0.4 - tt) / 1.2).clip(0, 1)
s.fx(hum * swell, T['s4'], 0.17, 0.0, wet=0.12, name="the hall's ventilation, up from under the floor")
s.fx(lamp_click(), T['windows'], 0.3, 0.2, wet=0.2, name='the windows: a light switch')
s.fx(bar(PIN_ROW[0] - 12, 3.0, 0.9), pop('neighbors'), 0.3, 0.0, wet=0.4, name='the neighbors: the first note, an octave down')

# s5: the shop bell, twice; the tram leaves
s.fx(shop_bell(1.0), T['card'], 0.42, 0.2, wet=0.3, name='the card: a shop-door bell')
s.fx(shop_bell(0.8), pop('yard'), 0.36, -0.1, wet=0.35, name='a yard shop: the bell again')
rails(T['s5'] + 1.0, END - 1.6, 0.2, 0.08, 7)
s.fx(tram_bell(), END - 2.3, 0.2, -0.4, wet=0.5, name='the tram bell, leaving')
sting(s, END - 0.6)
cues = [(k, T[k]) for k in EV['cueNames']]
s.render(OUT, ring_from=END - 0.45, tau=0.35, end=END, cues=cues, exempt={}, quiet=[(T['s3'] - 0.2, T['s4'])], stems_dir=STEMS, report=REP)
