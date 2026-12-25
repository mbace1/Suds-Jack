"""g00.py loppu <out> <pct> <samples> [first last step]: the goodbye of every film with old pictures. walks in, turns, waves, hops, waves with both"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cameo import *
S, OUT, PCT, SAMP, AR = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), sys.argv[5:]; start(1080, 1920, PCT, SAMP, int(os.environ.get('TH', '4'))); k = .9
X = Cameo('ep03', OUT, PCT, SAMP, 0, 3.1); T = X.T; area((-3.2, -3.6, 4.6), (0, 0, .6), 620, 1.2, (1, .93, .82)); area((3, -4, 2.2), (0, 0, .7), 130, 2, (.80, .88, 1)); world((.66, .62, .54), .6)
W_ = Go(lambda t: (lerp(1.55, 0, outc(seg(t, 0, 1.0)) * .4 + io(seg(t, 0, 1.0)) * .6), 0), 5., k, .30, .13, 0, rest=lambda t: (-10, 0)); note(OUT, step=[q for q in W_.steps if q < 1.0], hop=[2.02])
def f(t):
    P = W_.at(t); P = over(P, wave(t, .98, 1.50)) if .98 < t < 2.0 else P
    if t > 1.48: P = over({a: v for a, v in P.items() if a not in ('hL', 'hR', 'dL', 'dR', 'eL', 'eR', 'cL', 'cR')} if t > 1.80 else P, {a: v for a, v in jump(t, 1.50, .24, .42).items() if t > 1.80 or a not in HO})
    if t > 2.0: v = spring(t - 2.0, .45, 13); w_ = math.sin((t - 2.0) * 12); P = bl(P, dict(hL=(-.225 - .04 * w_, -.10, .25), hR=(.225 - .04 * w_, -.10, .25), dL=(-.2 - .35 * w_, -.1, 1), dR=(.2 - .35 * w_, -.1, 1), cL=.03, cR=.03, eL=(-.9, .35, -.8), eR=(.9, .35, -.8)), min(1.08, v)); P['bend'] = P.get('bend', 0) - .05 * w_
    P['ex2'], P['ek'] = 'laughing', io(seg(t, 1.5, 1.65)); P['blink'] = blink(t, [1.0, 2.6]); return clean(P)
X.run(lambda i, t: (T.act(f, t, s_=k), X.shot(i, ground=(1.2, .6, 0), pad=.07)), AR)
