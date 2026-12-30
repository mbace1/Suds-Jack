#!/usr/bin/env python3
"""The finished animation frames in art-src/sprites/cast/ -> the sheets the game reads.

  python3 turf/tools/clips/pack.py [id ...] [--check out.png]

NOTHING HERE DRAWS ANYTHING. tools/spritekit already made these clips off the
owner's own casting sheet, from the board's camera, front and rear; for three
months no code read them. This lays them out at the size they were drawn.

One sheet per person: a column per drawing (NAMES, mirrored in js/bodies.js),
two rows. Row 0 faces DOWN-right, row 1 faces UP-right, the board's two tile
diagonals; mirrored, that is all four directions, which is how both Final
Fantasy Tactics and Metal Slug Tactics do it.

A drawing somebody does not have is made from one they do, by tipping it about
the feet. LEAN says which, so it can be read off and replaced.
"""
import json, os, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); SPR = os.path.join(HERE, '../../art-src/sprites'); CAST = SPR + '/cast'; OUT = SPR + '/bodies'
CW, CH, FX, FY, STAND, INK = 128, 104, 64, 84, 58, (17, 14, 20)
FINE = 4      # sheet pixels per cell unit (js/bodies.js FINE). The drawings are ~276 px tall; at 1 only 58 of them survived.
NAMES = ['idle', 'run1', 'run2', 'run3', 'run4', 'ready', 'windup', 'contact', 'follow', 'recover', 'impact', 'recoil', 'stagger', 'buckle', 'down']
RUN4 = ['01_contact-left', '02_pass-right', '03_contact-right', '04_pass-left']
MELEE = ['01_ready', '02_anticipation', '03_contact', '04_followthrough', '05_recover']
SHOT = ['01_ready', '02_raise', '03_aim', '04_fire', '05_recover']

def clip(folder, files, names, h, flip=()):
    """h: how many source pixels a STANDING person is in this clip. flip: frames drawn facing left."""
    return {n: dict(src=f'{folder}/{f}.png', h=h, flip=(flip is True or i in flip)) for i, (f, n) in enumerate(zip(files, names))}
def one(src, h, flip=False, turn=0): return dict(src=src + '.png', h=h, flip=flip, turn=turn)
def sheet(name):
    """The owner's casting sheet itself, front and back: the stance everybody has."""
    return one(f'roster/{name}', None), one(f'roster/rear/{name}', None)
RUN, STRIKE = NAMES[1:5], NAMES[5:10]

def pilot(id, h, he):
    """The first two people were drawn one pose at a time, before spritekit."""
    f = {}
    for row, b in (('front', ''), ('rear', '-back')):
        f[row] = {'windup': one(f'{id}-attack-windup{b}', h), 'contact': one(f'{id}-attack-release{b}', h), 'impact': one(f'{id}-hit{b}', h),
                  'stagger': one(f'{id}-death-fall{b}', h), 'down': one(f'{id}-death-down{b}', h, turn=he[row])}
    return f

TURN = dict(front=38, rear=30)   # both were drawn landing on their heads; laid along the tile instead
PEOPLE = {
  'vex': {
    'front': {'idle': one('blonde/idle/front/01', 276, True), **clip('blonde/move/front', RUN4, RUN, 276, True), **clip('blonde/melee/front', MELEE, STRIKE, 250),
              **clip('blonde/hit/front', ['01_impact', '02_recoil'], ['impact', 'recoil'], 276), **clip('blonde/ko/front', ['01_stagger', '02_buckle', '05_settled'], NAMES[12:], 232)},
    'rear': {'idle': sheet('blonde')[1], **clip('blonde/move/rear', RUN4, RUN, 276, (0, 1, 3)), **clip('blonde/melee/rear', MELEE, STRIKE, 276),
             **clip('blonde/hit/rear', ['01_impact', '02_recoil'], ['impact', 'recoil'], 276), **clip('blonde/ko/rear', ['01_stagger', '02_buckle', '05_settled'], NAMES[12:], 232)}},
  'leopard': {
    'front': {'idle': sheet('leopard')[0], **clip('leopard/move/front', RUN4, RUN, 262), **pilot('leopard', 236, TURN)['front']},
    'rear': {'idle': sheet('leopard')[1], **clip('leopard/move/rear', RUN4, RUN, 246), **pilot('leopard', 236, TURN)['rear']}},
  'gunner': {
    'front': {'idle': sheet('gunner')[0], 'run1': one('gunner-move', 262), **clip('gunner/ranged/front', SHOT, ['ready', 'windup', 'follow', 'contact', 'recover'], 276), **{k: v for k, v in pilot('gunner', 250, TURN)['front'].items() if k in ('impact', 'stagger', 'down')}},
    'rear': {'idle': sheet('gunner')[1], 'run1': one('gunner-move-back', 262), **clip('gunner/ranged/rear', SHOT, ['ready', 'windup', 'follow', 'contact', 'recover'], 244), **{k: v for k, v in pilot('gunner', 250, TURN)['rear'].items() if k in ('impact', 'stagger', 'down')}}},
  'grunt_runt': {
    'front': {'idle': sheet('hoodie')[0], **clip('hoodie/move/front', RUN4, RUN, 276), **clip('hoodie/melee/front', MELEE, STRIKE, 206)},
    'rear': {'idle': sheet('hoodie')[1], **clip('hoodie/move/rear', RUN4, RUN, 276)}},
  'cleaver': {
    'front': {'idle': sheet('cook-mask')[0], **clip('slomo/move/front', ['02', '03', '04', '05'], RUN, 232)},
    'rear': {'idle': sheet('cook-mask')[1], **clip('slomo/move/rear', ['02', '03', '04', '05'], RUN, 276)}},
  'grunt_barfly': {
    'front': {'idle': sheet('longcoat')[0], **clip('longcoat/move/front', RUN4, RUN, 262, (0, 1))},
    'rear': {'idle': sheet('longcoat')[1], **clip('longcoat/move/rear', RUN4, RUN, 276)}},
  'sledge': {
    'front': {'idle': sheet('sledge')[0], **clip('sledge/move/front', RUN4, RUN, 276)},
    'rear': {'idle': sheet('sledge')[1], **clip('sledge/move/rear', RUN4, RUN, 204)}},
}
# Everybody else on the casting sheets: a front, a back, and no clips yet. They
# face the right way and tip through a blow; nobody has drawn their legs moving.
for id, name in {'deuce': 'beanie-nine', 'otter': 'dread-brown', 'denny': 'flatcap-gold', 'rook': 'bar-black', 'reed': 'redhood-blue', 'knuckle': 'spike-vest',
                 'grunt_curt': 'crop-navy', 'grunt_sable': 'track-red', 'grunt_spike': 'mohawk-green', 'grunt_alfie': 'hardhat-yellow', 'grunt_ragged': 'rasta-bandaged',
                 'grunt_tanner': 'hood-brown', 'grunt_chain': 'fade-red', 'grunt_hollow': 'hood-grey', 'grunt_beard': 'beanie-beard', 'grunt_track': 'flatcap-blue',
                 'grunt_smoke': 'beanie-bottle', 'grunt_milo': 'hood-can', 'grunt_duffy': 'cap-sweater'}.items():
    f, b = sheet(name); PEOPLE[id] = {'front': {'idle': f}, 'rear': {'idle': b}}
if os.path.exists(f'{CAST}/roster/conductor.png'): PEOPLE['conductor'] = {'front': {'idle': sheet('conductor')[0]}, 'rear': {'idle': sheet('conductor')[1]}}   # on order
# Drawings that came back from art-request/ and passed intake.py: these win.
for id in PEOPLE:
    book = f'{CAST}/drawn/{id}/drawn.json'
    if os.path.exists(book):
        for k, d in json.load(open(book)).items(): row, n = k.split('/'); PEOPLE[id][row][n] = dict(d, flip=False)
        # "Thrown backwards" is one drawing with two uses: the flinch, and the second beat of a death.
        for row in ('front', 'rear'):
            if f'{row}/recoil' in json.load(open(book)): PEOPLE[id][row]['stagger'] = PEOPLE[id][row]['recoil']
# These three look LEFT on the casting sheet; everything here looks right. With
# their own strike drawn they stand as it ends, weapon in the right hand. Until
# then the sheet is mirrored, which puts it in the other one.
for id in ('knuckle', 'grunt_smoke', 'grunt_duffy'):
    if 'recover' in PEOPLE[id]['front'] and 'recover' in PEOPLE[id]['rear']:
        for row in ('front', 'rear'): PEOPLE[id][row]['idle'] = PEOPLE[id][row]['ready'] = PEOPLE[id][row]['recover']
    else: PEOPLE[id]['front']['idle']['flip'] = True
# drawing <- (nearest drawing they have, degrees tipped about the feet; + is forward)
LEAN = {'run1': ('idle', 9), 'run2': ('idle', 0), 'run3': ('run1', 0), 'run4': ('idle', 0), 'ready': ('idle', 0), 'windup': ('idle', -14), 'contact': ('run1', 16), 'follow': ('contact', 0), 'recover': ('idle', 0),
        'impact': ('idle', -10), 'recoil': ('impact', -8), 'stagger': ('impact', -16), 'buckle': ('stagger', -26), 'down': ('idle', -100)}

def biggest(m, keep=.004):
    """Drop specks and the odd white bar the generator left along an edge."""
    lab = np.zeros(m.shape, int); n = 0; size = {}
    for y, x in zip(*np.nonzero(m)):
        if lab[y, x]: continue
        n += 1; st = [(y, x)]; lab[y, x] = n; c = 0; xs = [x, x]; ys = [y, y]
        while st:
            j, i = st.pop(); c += 1; xs = [min(xs[0], i), max(xs[1], i)]; ys = [min(ys[0], j), max(ys[1], j)]
            for v, u in ((j-1, i), (j+1, i), (j, i-1), (j, i+1)):
                if 0 <= v < m.shape[0] and 0 <= u < m.shape[1] and m[v, u] and not lab[v, u]: lab[v, u] = n; st.append((v, u))
        bar = ys[1] - ys[0] < 9 and xs[1] - xs[0] > 60
        edge = ys[0] == 0 and ys[1] < 24
        size[n] = 0 if bar or edge else c
    big = max(size.values()); o = np.zeros_like(m)
    for k, c in size.items():
        if c > big * keep: o |= lab == k
    return o

def load(f, turn=0):
    im = Image.open(f"{CAST}/{f['src']}").convert('RGBA')
    if f['flip']: im = im.transpose(0)
    a = np.array(im); m = biggest(a[..., 3] > 127); a[..., 3] = m * 255
    # The drawings were made on magenta and their edge pixels kept some. Only the edge: Spike's trousers are purple.
    c = a[..., :3].astype(int); tint = m & (nd.distance_transform_edt(m) <= 5) & (c[..., 0] - c[..., 1] > 14) & (c[..., 2] - c[..., 1] > 14); a[tint, 0] = a[tint, 2] = a[tint, 1]
    turn = turn + f.get('turn', 0)
    if 'at' in f and not turn: return a, *f['at']     # its feet are known, off the pose guide
    ys, xs = np.nonzero(m); foot = ys.max() + 1; lower = xs[ys > foot - (foot - ys.min()) * .25]; cx = (lower.min() + lower.max()) / 2 if turn else xs.mean()
    if turn:
        big = Image.new('RGBA', (900, 900)); big.paste(Image.fromarray(a), (round(450 - cx), 450 - foot))
        a = np.array(big.rotate(-turn, Image.Resampling.NEAREST)); ys, xs = np.nonzero(a[..., 3] > 127); foot = ys.max() + 1; cx = xs.mean() if abs(turn) > 60 else 450
    return a, cx, foot

def tall(f):
    ys = np.nonzero(biggest(np.array(Image.open(f"{CAST}/{f['src']}").convert('RGBA'))[..., 3] > 127))[0]; return ys.max() + 1 - ys.min()

HEAD, LEVEL = 17, 56    # rows of head kept as drawn; how far above the feet's origin a walking head is held
def shrink(a, cx, foot, k, floor=None, level=LEVEL):
    """The drawing laid into its cell, FINE pixels to the unit, origin held: feet at FY, body over FX.
    With a floor (rows below FY for the lowest foot) the head is held LEVEL: no bounce. The head
    keeps its shape and the body under it takes up the difference."""
    m = a[..., 3] > 127; ys, xs = np.nonzero(m); top, low = (ys.min() - foot) * k, (ys.max() + 1 - foot) * k
    d = (np.arange(CH * FINE) + .5) / FINE - FY
    if floor is None: sy = foot + d / k
    else: q = d + level; sy = foot + (top + np.where(q <= HEAD, q, HEAD + (q - HEAD) * (low - top - HEAD) / (floor + level - HEAD))) / k
    sx = cx + ((np.arange(CW * FINE) + .5) / FINE - FX) / k
    g = np.meshgrid(sy - .5, sx - .5, indexing='ij'); al = m.astype(float)
    # colour spreads a little past the edge first, so the edge does not blend with what was behind it
    near = nd.distance_transform_edt(~m, return_distances=False, return_indices=True); full = a[..., :3][tuple(near)].astype(float)
    o = np.dstack([nd.map_coordinates(full[..., i], g, order=3, mode='nearest') for i in range(3)] + [nd.map_coordinates(al, g, order=1, cval=0) * 255])
    wide = (cx - xs.min()) * k > FX - 1 or (xs.max() - cx) * k > CW - FX - 1 or (foot - ys.min()) * k > FY - 1
    return np.clip(o, 0, 255), wide

LIFT = {'conductor': .68}    # navy coat, black cap, night train: they need more than the rest
def dress(o, lift=.86):
    """A touch of lift, so night clothes hold against night ground, and one dark line round the whole of them."""
    c, al = o[..., :3] / 255, o[..., 3:] / 255
    c = c ** lift; l = c.mean(2, keepdims=True); c = np.clip(l + (c - l) * 1.08, 0, 1)
    ring = nd.gaussian_filter((nd.distance_transform_edt(al[..., 0] < .5) <= 2.6).astype(float), .6)[..., None]
    A = al + ring * (1 - al); rgb = (c * al + np.array(INK) / 255 * ring * (1 - al)) / np.maximum(A, 1e-4)
    return (np.dstack([rgb, A]) * 255 + .5).astype('uint8')

# Tanner's walk from behind was delivered a shade redder than the rest of them: the brown cloth only, brought back.
TONE = {('grunt_tanner', 'rear', n): (.975, 1.01, .87) for n in RUN}

def make(id):
    got = {}; lost = []; leaned = 0
    for r, row in enumerate(('front', 'rear')):
        have = PEOPLE[id][row]
        def find(n, turn=0):
            if n in have: return have[n], turn
            to, t = LEAN[n]; return find(to, turn + t)
        for i, n in enumerate(NAMES):
            f, turn = find(n); leaned += n not in have
            a, cx, foot = load(f, turn)
            if (id, row, n) in TONE:
                c = a[..., :3].astype(float); warm = c[..., 0] - c[..., 2] > 25; c[warm] *= TONE[id, row, n]; a[..., :3] = c.clip(0, 255)
            # A stride's front foot lands lower on the screen than a standing pair, so a walk on the guides stands on row 2.
            own = 'at' in f; walk = n in RUN and 'run1' in have; stand = n in ('idle', 'ready') and own
            tipped = n in RUN and not walk     # a tipped standing pose drops the head: hold it where he stands
            got[r, i], wide = shrink(a, cx, foot, STAND / (f['h'] or tall(f)), (2 if own else 0) if walk or stand or tipped else None, 57 if stand else STAND if tipped else LEVEL)
            if wide: lost.append(f'{row}/{n}')
    sheet = Image.new('RGBA', (CW * FINE * len(NAMES), CH * FINE * 2))
    for (r, i), o in got.items(): sheet.paste(Image.fromarray(dress(o, LIFT.get(id, .86))), (i * CW * FINE, r * CH * FINE))
    os.makedirs(OUT, exist_ok=True); sheet.save(f'{OUT}/{id}.webp', quality=88, alpha_quality=92, method=5)
    print(f'{id}: {len(NAMES) * 2 - leaned} drawn, {leaned} leaned' + (f', CLIPPED {lost}' if lost else ''))
    # Where each walking head is, in cell units: js cannot read a webp in bare node, and the gate holds 'no bounce'.
    tops = [[round(float(np.argmax((got[r, i][..., 3] > 127).any(1))) / FINE, 2) for i in (1, 2, 3, 4)] for r in (0, 1)]
    return sheet, tops

if __name__ == '__main__':
    args = sys.argv[1:]; check = args.pop(args.index('--check') + 1) if '--check' in args else None
    ids = [a for a in args if a in PEOPLE] or list(PEOPLE); done = Pool().map(make, ids); sheets = [s for s, _ in done]
    book = f'{OUT}/heads.json'; B = json.load(open(book)) if os.path.exists(book) else {}; B.update({i: t for i, (_, t) in zip(ids, done)}); json.dump(dict(sorted(B.items())), open(book, 'w'))
    if check:
        z = 1; W = Image.new('RGB', (CW * 15, len(ids) * CH * 2), (96, 92, 88))
        for i, s in enumerate(sheets): s = s.resize((CW * 15, CH * 2), 1); W.paste(s, (0, i * CH * 2), s)
        W.save(check); print(check, W.size)
