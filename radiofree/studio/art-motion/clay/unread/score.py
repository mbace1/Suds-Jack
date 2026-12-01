"""Unread (RFH, Helsinki 6 · the PM's AI report), 2D v1 — the cue sheet. Its own kit: OFFICE (pipeline/sound/office.py).
No beat and no bed: the radiator ticks, the lamp hums, the clock keeps time (and races through November), and a state
fanfare keeps getting ready to start, three times, and is cut before its downbeat every time. The last try is cut by
the lamp going off. Then one page turns, and stops.
    uv run --with numpy --with soundfile python clay/unread/score.py <events.json> <out.wav> [<report.json> <stems>]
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
from office import (Office as K, radiator, lamp_hum, tock, plough, folder_drop, rubber_stamp, cal_page, paper_land, trolley,
                    lamp_click, strike, page_turn, fanfare_try, chorale)
s = Session(END + 0.5, K); OFF = T['off']
s.fx(room(END, 1.4), 0.0, 0.5, 0.0, wet=0.05, name='the office at night')
s.fx(radiator(END, 1), 0.0, 0.32, -0.35, wet=0.15, name='the radiator ticking')
s.fx(lamp_hum(OFF), 0.0, 0.12, 0.25, wet=0.05, name='the desk lamp hums')
# the clock: once a second, then racing through November during the lapse, then once a second again
t, i = 0.5, 0
L0, L1 = T['lapse'], T['nov30']
while t < END - 0.8:
    s.fx(tock(i), t, 0.2, -0.15, wet=0.1, name='the wall clock'); i += 1
    if L0 <= t < L1: k = (t - L0) / (L1 - L0); t += 1.0 / (1 + 11 * np.sin(np.pi * k))
    else: t += 1.0
for j in range(30): s.fx(cal_page(j), L0 + (L1 - L0) * (j + 0.5) / 30, 0.18, 0.05, wet=0.12, name='a calendar page')
s.fx(strike(), L1, 0.3, 0.0, wet=0.3, name='30 NOV: the clock strikes')
s.fx(plough(3.0, 0), L0 + 0.2, 0.22, 0.4, wet=0.2, name='a snowplough below the windows')
s.fx(trolley(1.4, 0), T['trolley0'], 0.28, -0.4, wet=0.15, name='the cleaning trolley')
s.fx(trolley(1.4, 1), T['trolley1'], 0.24, 0.4, wet=0.15, name='the cleaning trolley again')
s.fx(folder_drop(), T['drop'], 0.6, 0.0, wet=0.25, name='the report lands on the desk')
s.fx(rubber_stamp(), T['stamp'], 0.6, 0.0, wet=0.25, name='RECEIVED')
for j in range(3): s.fx(paper_land(j), T[f'p{j}'], 0.5, (-0.3, 0.3, 0.0)[j], wet=0.2, name='a newspaper lands')
s.fx(lamp_click(), OFF, 0.6, 0.25, wet=0.3, name='the lamp goes off')
s.fx(page_turn(), T['flutter'], 0.35, 0.1, wet=0.3, name='one page lifts, and settles')
# the waiting chord, beat by beat, until the lamp goes off
beats = [T['s1'], T['s2'], T['s3'], T['s4'], T['s5'], OFF]
for j in range(5): chorale(s, beats[j] + 0.1, beats[j + 1] - beats[j] - 0.2, K.CHORDS[j % 4], g=0.05)
# the fanfare: three tries, each cut before its downbeat; the last one cut by the lamp
fanfare_try(s, T['s2'], 1.6)
fanfare_try(s, T['s4'], 1.8)
fanfare_try(s, OFF, 2.4, big=True, name='the fanfare tries once more')
sting(s, END - 0.6)
cues = [(k, T[k]) for k in EV['cueNames']]
s.render(OUT, ring_from=END - 0.45, tau=0.35, end=END, cues=cues, exempt={}, quiet=[[OFF + 0.2, END]], stems_dir=STEMS, report=REP)
