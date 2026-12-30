#!/usr/bin/env python3
"""A picture that came back from the art request -> checked, cut, and ready for pack.py.

  python3 turf/tools/clips/intake.py                    everything waiting in art-request/delivered/
  python3 turf/tools/clips/intake.py reed               one person
  python3 turf/tools/clips/intake.py --check a.png walk front knife     look only, write nothing
  python3 turf/tools/clips/intake.py --self-test

A picture holds four figures in quarters. A pass is cut into
art-src/sprites/cast/drawn/<id>/ with where its feet belong, which comes off the
pose guide it was drawn from: measuring the feet off the drawing itself makes a
walk bob and an attack slide. A fail names the quarter and the reason, in words
that can be pasted back. It cannot judge a face or a likeness: that is a look.
"""
import json, os, sys
from functools import lru_cache
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import dummy as D
TURF = os.path.join(HERE, '../..'); INBOX = TURF + '/art-request/delivered'; DRAWN = TURF + '/art-src/sprites/cast/drawn'
WHERE = ['top left', 'top right', 'bottom left', 'bottom right']
FRAMES = {'walk': ['run1', 'run2', 'run3', 'run4'], 'strike': ['windup', 'contact', 'follow', 'recover'], 'fall': ['impact', 'recoil', 'buckle', 'down']}
ROW = {'front': 'front', 'back': 'rear'}
ROSTER_H = 276                              # how tall the casting-sheet people are
G = 128                                     # silhouettes are compared at this many px a quarter

def grow(m):
    p = np.pad(m, 1); return p[1:-1, 1:-1] | p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]

def blobs(m):
    """Label touching ink, small grids only. -> labels, {label: size}"""
    lab = np.zeros(m.shape, int); size = {}; n = 0
    for y, x in zip(*np.nonzero(m)):
        if lab[y, x]: continue
        n += 1; st = [(y, x)]; lab[y, x] = n; c = 0
        while st:
            j, i = st.pop(); c += 1
            for b in range(max(0, j - 1), min(m.shape[0], j + 2)):
                for a in range(max(0, i - 1), min(m.shape[1], i + 2)):
                    if m[b, a] and not lab[b, a]: lab[b, a] = n; st.append((b, a))
        size[n] = c
    return lab, size

def key_out(im):
    """-> rgb, figure mask, shadow mask. The key is whatever the corners are."""
    a = np.asarray(im.convert('RGB')).astype(int); h, w = a.shape[:2]; c = max(4, h // 60)
    key = np.median(np.concatenate([a[:c, :c], a[:c, -c:], a[-c:, :c], a[-c:, -c:]]).reshape(-1, 3), 0)
    if not (key[0] > 170 and key[2] > 150 and key[1] < 90): return a, None, None
    ink = abs(a - key).sum(2) > 110
    t = (a @ key) / (key @ key); dark = ink & (t > .3) & (t < .93) & (abs(a - t[..., None] * key).sum(2) < 50)
    for _ in range(max(2, h // 400)): dark &= ~grow(~dark)          # a shadow is an area; a blended edge is a thread
    for _ in range(3):                      # the ring where the outline is blended with the key
        edge = ink & grow(~ink); ink &= ~(edge & (np.minimum(a[..., 0], a[..., 2]) - a[..., 1] > 45))
    return a, ink, dark

def small(m, box):
    """A quarter's silhouette on the G grid, from a mask and the quarter's top-left and size."""
    x, y, s = box; g = np.zeros((G, G), bool); e = np.linspace(0, s, G + 1)
    yy = np.clip((y + (e[:-1] + e[1:]) / 2).astype(int), 0, m.shape[0] - 1); xx = np.clip((x + (e[:-1] + e[1:]) / 2).astype(int), 0, m.shape[1] - 1)
    g[:] = m[np.ix_(yy, xx)]; return g

def seat(g):
    """Slide a silhouette so its middle and its lowest point sit in one place."""
    ys, xs = np.nonzero(g)
    if not len(ys): return g
    o = np.zeros_like(g); y = ys - ys.max() + G - 8; x = xs - round(xs.mean()) + G // 2; k = (y >= 0) & (x >= 0) & (x < G); o[y[k], x[k]] = True; return o
def iou(a, b):
    """How alike two silhouettes are, 0..1, at the best sideways fit: a copy is still a copy one pixel over."""
    return max((a & c).sum() / max(1, (a | c).sum()) for c in (np.roll(b, d, 1) for d in range(-3, 4)))

@lru_cache(None)
def guide(clip, row, arm):
    """What each quarter should measure: ink box, and the feet's origin relative to that ink."""
    out = []
    for c in D.quarters(clip, ROW[row], arm):
        m = np.asarray(c)[..., 3] > 0; ys, xs = np.nonzero(m)
        out.append(dict(g=seat(small(m, (0, 0, D.CELL))), h=ys.max() + 1 - ys.min(), w=xs.max() + 1 - xs.min(), dx=D.OX - xs.mean(), dy=D.OY - ys.max() - 1))
    return out

def read(path_or_im, clip, row, arm):
    """-> problems, warnings, cut figures. Problems: [(quarter or None, words)]"""
    im = path_or_im if isinstance(path_or_im, Image.Image) else Image.open(path_or_im)
    if im.width != im.height: return [(None, f'the picture must be square, this one is {im.width} x {im.height}')], [], []
    if im.width < 900: return [(None, f'too small: {im.width} pixels wide, 1024 wanted')], [], []
    a, ink, dark = key_out(im); N = im.width; q = N / 2; bad, warn, cut = [], [], []
    if ink is None: return [(None, 'the background is not flat magenta')], [], []
    st = max(1, N // 256); lo = ink[:N // st * st, :N // st * st].reshape(N // st, st, N // st, st).mean((1, 3)) > .3
    lab, _ = blobs(grow(lo)); lab = lab * lo; size = dict(zip(*(x.tolist() for x in np.unique(lab[lo], return_counts=True))))    # a thin wrist still joins its hand
    big = sorted(size, key=size.get, reverse=True); need = size[big[0]] * .3 if big else 0
    mains = [b for b in big if size[b] > need]; at = {}
    for b in mains:
        ys, xs = np.nonzero(lab == b); c = int(ys.mean() * 2 / lo.shape[0]) * 2 + int(xs.mean() * 2 / lo.shape[1]); at.setdefault(c, []).append(b)
    if len(mains) != 4 or len(at) != 4: return [(None, f'there must be four separate figures, one in each quarter; {len(mains)} found' + ('' if len(mains) != 4 else ', two in one quarter'))], [], []
    full = np.kron(lab, np.ones((st, st), int)); full = np.pad(full, ((0, N - full.shape[0]), (0, N - full.shape[1])))
    G4 = guide(clip, row, arm); shapes = []; ratio = []
    for i in range(4):
        me = at[i][0]; near = {me}; ys, xs = np.nonzero(lab == me); box = (xs.min(), ys.min(), xs.max(), ys.max())
        for b, n in size.items():           # specks and stray marks
            if b in mains: continue
            y, x = np.nonzero(lab == b)
            if int(y.mean() * 2 / lo.shape[0]) * 2 + int(x.mean() * 2 / lo.shape[1]) != i: continue
            if n < size[me] * .004: continue
            bad.append((i, 'something loose beside the figure: a number, a word, a shadow or a dropped object'))
        m = ink & (full == me); m = m | (ink & grow(grow(m)) & (full == 0)); ys, xs = np.nonzero(m)
        x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
        if x0 <= 1 or y0 <= 1 or x1 >= N - 1 or y1 >= N - 1: bad.append((i, 'the figure is cut off by the edge of the picture'))
        band = dark[int(y1 - (y1 - y0) * .16):min(N, y1 + int(q * .05)), max(0, x0 - int(q * .05)):x1 + int(q * .05)]
        if band.sum() > m.sum() * .02: bad.append((i, 'there is a shadow under the feet'))
        s = seat(small(m, ((x0 + x1) / 2 - q / 2, y1 - q * .97, q))); shapes.append(s); ratio.append((y1 - y0) / q / (G4[i]['h'] / D.CELL)); cut.append((m, xs.mean(), y1))
    # One scale for the whole picture: the four are one person.
    k = float(np.median(ratio[:3] if clip == 'fall' else ratio))
    for i, r in enumerate(ratio):
        if not .78 < r / k < 1.25 and not (clip == 'fall' and i == 3): bad.append((i, f'this figure is {"bigger" if r > k else "smaller"} than the others, or not in the pose shown'))
    if clip == 'fall' and shapes[3].any():
        ys, xs = np.nonzero(shapes[3])
        if xs.max() - xs.min() < (ys.max() - ys.min()) * 1.15: bad.append((3, 'the figure must be lying down: clearly wider than it is tall'))
    leg = lambda s: s[int(G - 8 - G * .24):]
    for i in range(4):
        for j in range(i + 1, 4):
            p, q2 = (leg(shapes[i]), leg(shapes[j])) if clip == 'walk' else (shapes[i], shapes[j])
            u, w2 = (leg(G4[i]['g']), leg(G4[j]['g'])) if clip == 'walk' else (G4[i]['g'], G4[j]['g'])
            if iou(p, q2) > max(.8 if clip == 'walk' else .88, iou(u, w2) + .03): bad.append((j, f'the {"legs are" if clip == "walk" else "pose is"} the same as in the {WHERE[i]}'))
            elif clip == 'walk' and iou(p, q2[:, ::-1]) > .86: bad.append((j, f'this is the {WHERE[i]} figure flipped over, not a new step'))
    def scale(s):                           # to the guide's size
        ys, xs = np.nonzero(s); o = np.zeros_like(s); n = np.asarray(Image.fromarray(s[ys.min():ys.max() + 1, xs.min():xs.max() + 1]).resize((max(1, round((xs.max() + 1 - xs.min()) / k)), max(1, round((ys.max() + 1 - ys.min()) / k))), 0))[:G, :G]
        o[:n.shape[0], :n.shape[1]] = n; return seat(o)
    same = np.mean([iou(scale(s), g['g']) for s, g in zip(shapes, G4)]); flip = np.mean([iou(scale(s)[:, ::-1], g['g']) for s, g in zip(shapes, G4)])
    if flip > same + .06: bad.append((None, 'the figures face the left of the picture; they must face the right, as in the guide'))
    elif same < .42: warn.append(f'the poses are some way from the guide ({same:.2f}); look at them')
    stand = D.STAND / D.CELL * q * k; out = []
    for i, (m, cx, foot) in enumerate(cut):
        u = q / D.CELL * k; out.append(dict(m=m, h=stand, x=cx + G4[i]['dx'] * u, y=foot + G4[i]['dy'] * u))
    return bad, warn, [dict(o, a=a) for o in out]

def save(id, clip, row, cuts):
    os.makedirs(f'{DRAWN}/{id}', exist_ok=True); book = f'{DRAWN}/{id}/drawn.json'; J = json.load(open(book)) if os.path.exists(book) else {}
    for n, c in zip(FRAMES[clip], cuts):
        ys, xs = np.nonzero(c['m']); x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
        px = np.dstack([c['a'], c['m'] * 255]).astype('uint8'); px[~c['m']] = 0; f = f'{ROW[row]}-{n}.png'
        Image.fromarray(np.pad(px[y0:y1, x0:x1], ((4, 4), (4, 4), (0, 0)))).save(f'{DRAWN}/{id}/{f}', optimize=True)
        J[f'{ROW[row]}/{n}'] = dict(src=f'drawn/{id}/{f}', h=round(c['h'], 1), at=[round(float(c['x'] - x0) + 4, 1), round(float(c['y'] - y0) + 4, 1)])
    json.dump(dict(sorted(J.items())), open(book, 'w'), indent=1); open(book, 'a').write('\n')

def person(path, id):
    """A new person's first picture: front on the left, back on the right -> the roster, at the roster's size."""
    im = Image.open(path); a, ink, dark = key_out(im)
    if ink is None: return [(None, 'the background is not flat magenta')]
    out = []; H = im.width // 2
    for i, x in enumerate((0, H)):
        m = ink[:, x:x + H]; ys, xs = np.nonzero(m); side = ('left', 'right')[i]
        if len(ys) < H * H * .04: return [(None, f'there is no figure on the {side}')]
        x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
        if y0 <= 1 or y1 >= im.height - 1 or x0 <= 1 or x1 >= H - 1: return [(None, f'the {side} figure is cut off, or crosses the middle')]
        if dark[int(y1 - (y1 - y0) * .1):, x:x + H].sum() > m.sum() * .02: return [(None, f'there is a shadow under the {side} figure')]
        out.append(np.dstack([a[:, x:x + H], m * 255]).astype('uint8')[y0:y1, x0:x1])
    if not .9 < out[0].shape[0] / out[1].shape[0] < 1.12: return [(None, 'the two figures are not the same height')]
    for o, sub in zip(out, ('', 'rear/')):
        o[o[..., 3] == 0] = 0; h = ROSTER_H; im = Image.fromarray(o).resize((round(o.shape[1] * h / o.shape[0]), h), Image.Resampling.NEAREST)
        cell = Image.new('RGBA', (im.width + 16, h + 16)); cell.paste(im, (8, 8)); cell.save(f'{TURF}/art-src/sprites/cast/roster/{sub}{id}.png', optimize=True)   # clear air all round: spritecheck reads ink on the border as cut off
    return []

def report(name, bad, warn):
    print(('REDO  ' if bad else 'OK    ') + name)
    for i, t in bad: print('        ' + (f'{WHERE[i]}: ' if i is not None else '') + t)
    for t in warn: print('        look: ' + t)
    quarters = sorted({i for i, _ in bad if i is not None})
    if quarters and all(i is not None for i, _ in bad) and len(quarters) < 4:
        print('        paste back: "Keep the picture exactly as it is, and redraw only the figure at the ' + ' and the '.join(WHERE[i] for i in quarters) + ', in the pose the guide shows there. '
              + ' '.join(dict.fromkeys(f'At the {WHERE[i]}, {t}.' for i, t in bad)) + '"')

def self_test():
    ok = []; t = lambda n, c: (ok.append(bool(c)), print(('ok   ' if c else 'FAIL ') + n))
    for clip in FRAMES:
        for row in ROW:
            for arm in D.STRIKE: 
                b, w, c = read(D.sheet(clip, ROW[row], arm), clip, row, arm); t(f'the guide passes its own check: {arm} {clip} {row}', not b and not w and len(c) == 4 and all(abs(x['h'] - D.STAND) < 4 for x in c) and all(abs(x['x'] - (D.OX + i % 2 * 512)) < 4 for i, x in enumerate(c)))
    W = D.sheet('walk', 'front'); says = lambda im, word, clip='walk', row='front': any(word in x for _, x in read(im, clip, row, 'knife')[0])
    t('facing left is caught', says(Image.fromarray(np.concatenate([np.asarray(W)[:, :512][:, ::-1], np.asarray(W)[:, 512:][:, ::-1]], 1)), 'face the left'))
    d = W.copy(); d.paste(W.crop((0, 0, 512, 512)), (512, 512)); t('a repeated step is caught', says(d, 'the same as'))
    d = W.copy(); d.paste(W.crop((0, 0, 512, 512)).transpose(0), (0, 512)); t('a flipped step is caught', says(d, 'flipped'))
    from PIL import ImageDraw
    d = W.copy(); ImageDraw.Draw(d).text((60, 40), '1', fill='white', font_size=60); t('a number is caught', says(d, 'something loose'))
    d = Image.new('RGB', W.size, D.KEY); ImageDraw.Draw(d).ellipse((150, 400, 380, 440), fill=(150, 0, 150)); a, b = np.asarray(d).copy(), np.asarray(W); m = (b != D.KEY).any(2); a[m] = b[m]; t('a floor shadow is caught', says(Image.fromarray(a), 'shadow'))
    d = W.copy(); d.paste(D.KEY, (512, 512, 1024, 1024)); t('a missing figure is caught', says(d, 'four separate'))
    d = D.sheet('fall', 'front'); d.paste(D.KEY, (512, 512, 1024, 1024)); d.paste(W.crop((0, 0, 512, 512)), (512, 512)); t('a fall that never lands is caught', says(d, 'lying down', 'fall'))
    t('a white background is caught', says(Image.new('RGB', (1024, 1024), 'white'), 'magenta')); t('a wide picture is caught', says(Image.new('RGB', (1536, 1024), D.KEY), 'square'))
    print(f'{sum(ok)} of {len(ok)} passed'); return all(ok)

if __name__ == '__main__':
    args = sys.argv[1:]
    if args[:1] == ['--self-test']: sys.exit(not self_test())
    if args[:1] == ['--check']:
        b, w, _ = read(args[1], *args[2:5]); report(args[1], b, w); sys.exit(bool(b))
    import request
    ids = args or sorted(d for d in os.listdir(INBOX) if os.path.isdir(f'{INBOX}/{d}')); failed = 0; done = []
    for id in ids:
        for f in sorted(os.listdir(f'{INBOX}/{id}')):
            if f == 'sheet.png' and id in request.NEW:
                b = person(f'{INBOX}/{id}/{f}', id); report(f'{id}/{f}', b, []); failed += bool(b)
                if not b: request.main()
                continue
            stem, ext = os.path.splitext(f); clip, _, row = stem.partition('-')
            if ext.lower() not in ('.png', '.webp') or clip not in FRAMES or row not in ROW: print(f'SKIP  {id}/{f}: the name must be like walk-front.png'); failed += 1; continue
            b, w, cuts = read(f'{INBOX}/{id}/{f}', clip, row, request.PEOPLE[id]['arm']); report(f'{id}/{f}', b, w); failed += bool(b)
            if not b: save(id, clip, row, cuts); done.append(id)
    if done: print('next: python3 turf/tools/clips/pack.py ' + ' '.join(dict.fromkeys(done)) + ' --check look.png, and LOOK at it')
    sys.exit(bool(failed))
