"""No Standing (RFH, Helsinki 7 · Lapinlahti, Alapitkä), 2D v1 — the cue sheet. Its own kit: SNOWFIELD (pipeline/sound/snowfield.py).
The quietest film so far: a kantele line over the dusk wind; every doll is a small wooden knock when it stands and a soft
thud in the snow when it falls; the big stamp is the only drum. At the end the kantele plays one rolled chord for the permit.
    uv run --with numpy --with soundfile python clay/standing/score.py <events.json> <out.wav> [<report.json> <stems>]
"""
import sys, json
from pathlib import Path
import numpy as np
sys.path[:0] = [str(Path(__file__).resolve().parents[2] / "pipeline" / "sound")]
from mix import Session
from stems import sting
EV = json.load(open(sys.argv[1])); OUT = sys.argv[2]
REP = sys.argv[3] if len(sys.argv) > 3 else None; STEMS = sys.argv[4] if len(sys.argv) > 4 else None
T = {k: v for k, v in EV.items() if isinstance(v, (int, float))}
END = T["end"]
from rfsound import room
from snowfield import Snowfield as K, kantele, wind, peg_pop, snow_fall, big_stamp, sign_thud, banner_fall, kantele_line, kantele_chord
s = Session(END + 0.5, K); B = K.B; SC = K.SCALE
s.fx(room(END, 1.0), 0.0, 0.4, 0.0, wet=0.05, name='the field')
s.fx(wind(END, 0), 0.0, 0.42, -0.2, wet=0.1, name='the dusk wind')
s.fx(sign_thud(), T['granted'], 0.55, 0.0, wet=0.3, name='GRANTED')
for i, tu in enumerate(EV['ups']): s.fx(peg_pop(i), tu + 0.05, 0.22, -0.6 + 1.2 * ((i * 7) % 33) / 32, wet=0.25, name='a doll stands up')
s.fx(peg_pop(99), T['upEnd'], 0.3, 0.0, wet=0.3, name='the last one up')
for i in range(3): s.fx(big_stamp(), T[f'st{i}'], 0.75, (-0.4, 0.0, 0.4)[i], wet=0.35, name=f'NOT EXAMINED ({i + 1})')
for i, tf in enumerate(EV['falls']): s.fx(snow_fall(i), tf, 0.2, -0.6 + 1.2 * ((i * 7) % 33) / 32, wet=0.3, name='a doll falls into the snow')
s.fx(big_stamp(), T['ban'], 0.7, 0.2, wet=0.35, name='NO STANDING')
s.fx(banner_fall(), T['ban'] + 0.3, 0.45, 0.2, wet=0.3, name='the banner falls')
# the kantele: a slow line through the film; it stops under each stamp and comes back after
line = [SC[5], SC[3], SC[4], SC[2], SC[3], SC[1], SC[0], SC[2]]
kantele_line(s, 0.3, T['s3'] + 0.6, line, 2 * B, g=0.16, name='kantele: the line')
kantele_line(s, T['st2'] + 1.2, T['ban'] - 0.4, line[::-1], 2 * B, g=0.13, name='kantele: after the stamps')
kantele_line(s, T['ban'] + 1.4, T['glow'] - 0.3, line[:3], 2 * B, g=0.12, name='kantele: the field, flat')
kantele_chord(s, T['glow'], [SC[0], SC[3], SC[5], SC[7], SC[8]], g=0.17, name='kantele: still standing')
sting(s, END - 0.6)
cues = [(k, T[k]) for k in EV['cueNames']]
s.render(OUT, ring_from=END - 0.45, tau=0.35, end=END, cues=cues, exempt={}, quiet=[], stems_dir=STEMS, report=REP)
