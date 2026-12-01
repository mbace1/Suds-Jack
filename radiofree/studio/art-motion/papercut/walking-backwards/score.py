"""Walking Backwards (RFH, Helsinki 8) — the cue sheet. Its own kit: BACKWARDS (pipeline/sound/backwards.py).
No speech, no drums, no bed. The room clock keeps time through the diary, the street and the calendar; while he walks
backwards down the street the clock runs BACKWARDS; in January it ticks forward again, slower. Under it, felt-piano
chords played in reverse swell into each bar and stop dead. A hummed fragment appears with The Song and comes back at
the end, held on its last note, never resolving. The last seconds are almost dry, so the circled date lands.
    uv run --with numpy --with soundfile python papercut/walking-backwards/score.py <events.json> <out.wav> [<report.json> <stems>]
"""
import sys, json
from pathlib import Path
import numpy as np
sys.path[:0] = [str(Path(__file__).resolve().parents[2] / 'pipeline' / 'sound')]
from mix import Session
from stems import sting
EV = json.load(open(sys.argv[1])); OUT = sys.argv[2]
REP = sys.argv[3] if len(sys.argv) > 3 else None; STEMS = sys.argv[4] if len(sys.argv) > 4 else None
END = EV['end']; Q = EV['cues']; c = lambda k: Q[k]
S = [EV[f's{i}'] for i in range(1, 7)]
from rfsound import room
from office import rubber_stamp, paper_land
from rfsound import page_flutter
from backwards import Backwards as K, clock, clock_back, scratch, tram_pass, ping, hang, marker, rev_bar, hum_line
s = Session(END + 0.5, K); B = K.B
s.fx(room(END, 1.3), 0.0, 0.5, 0.0, wet=0.05, name='the night: room tone')
# the clock: forward through the first four shots, BACKWARDS while he walks, forward and slower in January
t, i = 0.35, 0
while t < END - 0.9:
    if S[4] <= t < S[5]: s.fx(clock_back(i), t - 0.12, 0.24, -0.15, wet=0.14, at=t, name='the clock, running backwards')
    else: s.fx(clock(i), t, 0.22 if t < S[5] else 0.18, -0.15, wet=0.12, name='the clock')
    i += 1; t += B if t < S[5] else B * 1.5
# shot 1: the date stamps, the first line writes itself
s.fx(rubber_stamp(), c('wb_room.date'), 0.4, 0.1, wet=0.25, name='21 JULY 2026')
s.fx(scratch(25, 1.25, 0), c('wb_room.write'), 0.32, 0.05, wet=0.2, name='the pen: the first line')
# shot 2: the second line; the later dates flicker; The Song and the first hum
s.fx(scratch(31, 1.4, 1), c('wb_page.tweet'), 0.32, 0.05, wet=0.2, name='the pen: the proof fits in a tweet')
for j in range(4): s.fx(ping(10 + j), c('wb_page.dates') + j * 0.4, 0.16, -0.3 + 0.2 * j, wet=0.3, name='a later date flickers')
hum_line(s, c('wb_page.dates') + 1.9, [64, 67, 66], B, g=0.1, hold=1.4, name='The Song: a hummed fragment')
# shot 3: the tram far down the street; the brick falls and lands
s.fx(tram_pass(5.6, 0), c('wb_street.tram'), 0.4, 0.2, wet=0.25, name='the tram down the street, its bell')
s.fx(page_flutter(0.35, 3), c('wb_street.brick'), 0.6, 0.15, wet=0.2, name='the paper falling')
s.fx(paper_land(5), c('wb_street.brick') + 0.3, 0.7, 0.15, wet=0.3, name='17 000 000 LINES lands on the counter')
# shot 4: CLAIM pencilled, VERIFIED stamped, the replies arrive
s.fx(marker(0.5), c('wb_cal.claim'), 0.26, -0.1, wet=0.2, name='CLAIM, pencilled')
s.fx(rubber_stamp(), c('wb_cal.stamp'), 0.62, 0.1, wet=0.3, name='VERIFIED')
for j in range(4): s.fx(ping(j), c('wb_cal.replies') + j * 0.5, 0.26, (-0.4, 0.4, -0.2, 0.2)[j], wet=0.25, name='a reply')
# shot 5: his words hang on the posts as he passes, while the clock runs backwards
for j in range(4): s.fx(hang(j), c(f'wb_walk.w{j + 1}'), 0.4, (-0.4, 0.4, -0.25, 0.25)[j], wet=0.3, name='his words, hung on a post')
# shot 6: the circle, the cut letters, the hum again, unresolved
s.fx(marker(0.8), c('wb_next.circle'), 0.34, 0.25, wet=0.25, name='22 January, circled')
s.fx(paper_land(9), c('wb_next.score'), 0.4, 0.0, wet=0.3, name="WHO'S KEEPING SCORE?")
hum_line(s, c('wb_next.circle') + 0.6, [64, 67, 66, 62], B * 1.2, g=0.11, hold=2.2, name='the fragment again: it stops before it resolves')
# the reversed chords: into every bar until the last few seconds, which stay almost dry
k = 0
while k * 4 * B < END - 3.2:
    rev_bar(s, k * 4 * B, K.CHORDS[k % 4], g=0.055 if k * 4 * B < S[5] else 0.04); k += 1
sting(s, END - 0.6)
cues = sorted(Q.items(), key=lambda kv: kv[1])
s.render(OUT, ring_from=END - 0.45, tau=0.35, end=END, cues=cues, exempt={}, quiet=[], stems_dir=STEMS, report=REP)
