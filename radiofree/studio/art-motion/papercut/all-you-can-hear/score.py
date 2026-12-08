"""All You Can Hear (RFH, Coxon 19) — the cue sheet. Its own kit: GENERATORS (pipeline/sound/generators.py).
The sound is the story. There is no music and no beat: a yard of gas generators drones from the first second to the
last and through the station's sign-off. Indoors (the bedroom, the state's desk, the nightstand) it comes through the
wall, low and dull; outdoors (the yard, the fence) it is all there. Everything else is a small thing being shaken by it
— a water glass, a picture frame — and the few dry sounds of paper: a counter running along the rows to 62, the
penalty sliding in and its stamp, the complaint dropping and FILED, and the bedside clock turning one more minute.
    uv run --with numpy --with soundfile python papercut/all-you-can-hear/score.py <events.json> <out.wav> [<report.json> <stems>]
Also writes <out dir>/drone-tail.wav: the same drone carrying on past the end, at the master's level, for the sign-off.
"""
import sys, json
from pathlib import Path
import numpy as np, soundfile as sf
sys.path[:0] = [str(Path(__file__).resolve().parents[2] / 'pipeline' / 'sound')]
from mix import Session
from stems import sting
EV = json.load(open(sys.argv[1])); OUT = sys.argv[2]
REP = sys.argv[3] if len(sys.argv) > 3 else None; STEMS = sys.argv[4] if len(sys.argv) > 4 else None
END = EV['end']; Q = EV['cues']; c = lambda k: Q[k]
S = [EV[f's{i}'] for i in range(1, 6)]
from rfsound import SR, soft
from generators import Generators as K, drone, glass_tremor, frame_buzz, count_tick, count_land, paper_slide, paper_drop, rubber_stamp, minute_turn, exhale
TAIL = 3.6                                                # how far past the end the drone is drawn, for the sign-off
s = Session(END + 0.5, K)

# the drone: one take for the whole film and beyond. Indoors it is the wall's version of it; outdoors, all of it.
raw = drone(END + TAIL + 0.5, 0); n = len(raw); t = np.arange(n) / SR
inside = soft(raw, 30, 520) * 1.15; outside = raw * 1.5
out_w = np.zeros(n)                                       # 1 where the shot is outdoors (the yard, the fence), 60 ms crossfades on the cuts
for a, b in ((S[1], S[2]), (S[3], S[4])): out_w += np.clip((t - a) / 0.06, 0, 1) * np.clip((b - t) / 0.06, 0, 1)
bed = inside * (1 - out_w) + outside * out_w
bed *= np.clip((t - 0.12) / 0.7, 0, 1)                    # it is there within the first second
body = bed[:int((END + 0.5) * SR)]
s.fx(body, 0.0, 0.07, 0.0, wet=0.04, at=0.15, name='the generators: the drone that never stops')

# shot 1, the bedroom at 3:47: the glass and the frame, and somebody awake
for k, (at, g) in enumerate(((1.1, 1.05), (3.5, 0.9), (5.3, 0.8))): s.fx(glass_tremor(1.5, k), at, g, -0.35, wet=0.2, name='the water glass, ringing')
for k, (at, g) in enumerate(((2.3, 0.95), (4.6, 0.8))): s.fx(frame_buzz(1.1, k), at, g, 0.4, wet=0.2, name='the picture frame, buzzing on the wall')
s.fx(exhale(1.3, 0), 5.2, 0.5, -0.1, wet=0.25, name='somebody awake, breathing out')
# shot 2, the yard: the count runs along the rows and stops on 62
t0, t1 = S[1] + 0.35, c('ayh_yard.count'); N = 14
for i in range(N):
    at = t0 + (t1 - 0.12 - t0) * (i / (N - 1)) ** 0.8
    s.fx(count_tick(i), at, 0.4 + 0.3 * i / N, -0.5 + i / N, wet=0.1, name='the count, along the rows')
s.fx(count_land(), c('ayh_yard.count'), 0.95, 0.3, wet=0.2, name='62')
# shot 3, the state's desk: the penalty slides in, and its date is stamped
s.fx(paper_slide(0.45, 0), c('ayh_desk.fine') - 0.08, 0.85, 0.1, wet=0.15, at=c('ayh_desk.fine'), name='the penalty slides in: $1,070,000')
s.fx(rubber_stamp(), c('ayh_desk.stamp'), 1.0, 0.2, wet=0.22, name='22 SEP 2026, stamped')
# shot 4, the fence: the complaint comes down, FILED
s.fx(paper_drop(1), c('ayh_suit.paper'), 1.3, 0.0, wet=0.2, name='the complaint comes down')
s.fx(rubber_stamp(), c('ayh_suit.filed'), 1.0, 0.25, wet=0.22, name='FILED 2 DEC 2026')
# shot 5, the nightstand: the glass again, and the minute turns
for k, (at, g) in enumerate(((S[4] + 0.6, 1.0), (S[4] + 3.6, 0.85), (S[4] + 5.6, 0.8))): s.fx(glass_tremor(1.5, 5 + k), at, g, 0.3, wet=0.2, name='the water glass, ringing')
s.fx(minute_turn(), c('ayh_clock.turn'), 1.5, -0.2, wet=0.18, name='3:48')
s.fx(exhale(1.4, 1), c('ayh_clock.turn') + 1.0, 0.5, 0.1, wet=0.25, name='breathing out')
sting(s, END - 0.6)
cues = sorted(Q.items(), key=lambda kv: kv[1])
s.render(OUT, ring_from=END - 0.3, tau=0.6, end=END, cues=cues, exempt={}, quiet=[], stems_dir=STEMS, report=REP)

# the tail for the sign-off: the same take carrying on, matched to the level the drone has in the finished master
y, _ = sf.read(OUT); mono = y.mean(1) if y.ndim > 1 else y
a, b = int((S[4] + 1.6) * SR), int((S[4] + 3.4) * SR)                         # a stretch of the last shot with little else in it
lo = lambda x: soft(x, 40, 500)
k = float(np.sqrt((lo(mono[a:b]) ** 2).mean()) / max(1e-9, np.sqrt((lo(bed[a:b]) ** 2).mean())))
i0 = int((END - 0.9) * SR); tail = bed[i0:i0 + int((0.9 + TAIL) * SR)] * k
tt = np.arange(len(tail)) / SR; tail *= np.clip(tt / 0.6, 0, 1) * np.clip((tt[-1] - tt) / 0.9, 0, 1)   # in under the body's fade, out at the very end
sf.write(Path(OUT).parent / 'drone-tail.wav', np.stack([tail, tail], 1), SR)
json.dump({'tail_from': END - 0.9, 'gain': k}, open(Path(OUT).parent / 'drone-tail.json', 'w'))
