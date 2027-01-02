"""retouch.py : ep02 only. the still sets of three shots had small faults (a seam where two pieces of ground meet, a gap under a dune). the set picture is mended once, and every picture of the shot gets the same mending where the set shows. run after toedit.sh"""
import glob, os, sys, numpy as np; from PIL import Image; from scipy.fft import dctn, idctn; from scipy.ndimage import gaussian_filter as gf, binary_dilation as bd
from concurrent.futures import ProcessPoolExecutor
H, W = 1382, 777; Y, X = np.mgrid[0:H, 0:W]; OUT = '../studio/studio/public/ep02s/'
def poisson(P, band):      # the picture again from its slopes, with no step inside the band
    o = np.empty_like(P); wy, wx = 2 * np.cos(np.pi * np.arange(H) / H) - 2, 2 * np.cos(np.pi * np.arange(W) / W) - 2; den = wy[:, None] + wx[None]; den[0, 0] = 1
    for c in range(3):
        L = np.log(np.clip(P[..., c], .004, 1)); gx, gy = np.diff(L, axis=1), np.diff(L, axis=0); gx[band[:, 1:] | band[:, :-1]] = 0; gy[band[1:] | band[:-1]] = 0
        d = np.zeros((H, W)); d[:, :-1] += gx; d[:, 1:] -= gx; d[:-1] += gy; d[1:] -= gy; q = dctn(d, norm='ortho') / den; q[0, 0] = dctn(L, norm='ortho')[0, 0]; o[..., c] = np.exp(idctn(q, norm='ortho'))
    return np.clip(o, 0, 1)
def line(x0, y0, x1, y1, r): dx, dy = x1 - x0, y1 - y0; u = np.clip(((X - x0) * dx + (Y - y0) * dy) / (dx * dx + dy * dy), 0, 1); return np.hypot(X - x0 - u * dx, Y - y0 - u * dy) < r
def under(P, x0, y0, y1):      # the dune goes on down to the ground
    Q = P.copy(); hard = np.zeros((H, W), bool); near = P[y0 + 4:y0 + 16, x0 - 16:x0 - 6].mean((0, 1))
    for x in range(x0, W):
        col = P[y0:y1, x]; g = np.where((col[:, 0] - col[:, 2] > .045) & (col.mean(1) > .3) & (np.arange(y1 - y0) > (y1 - y0) * .42))[0]; yg = y0 + (g[0] if len(g) else y1 - y0); Q[y0:yg, x] = P[y0 - 6:y0 - 2, max(x0, x - 3):x + 4].mean((0, 1)); hard[y0:yg, x] = True; e = np.clip(np.arange(y0, yg) - (y0 - 1 + (x - x0) * .42), 0, 2)[:, None] / 2; Q[y0:yg, x] = Q[y0:yg, x] * (1 - e) + e * near      # the near dune's own slope
    return Q, hard
def mend(s, P):
    hard = np.zeros((H, W), bool)
    if s == 'jalki': P, hard = under(P, 484, 94, 136); P = poisson(P, line(93, 464, 722, 464, 4) | line(93, 464, -10, 800, 5) | line(722, 464, 800, 700, 5) | (np.abs(Y - 1357) < 7))
    if s == 'siemen': P, hard = under(P, 470, 408, 432); P = poisson(P, (np.abs(Y - 1104) < 8) | (np.abs(Y - 856) < 6))
    if s == 'latakko':
        a, b = P[205].copy(), P[338].copy(); k = np.clip((Y - 205) / 133, 0, 1)[..., None] ** 1.3; m = (Y > 205) & (Y < 338); P[m] = (a[None] * (1 - k) + b[None] * k)[m]; hard |= m
        z = (Y > 1322) & (Y < 1352) & (X > 395) & (X < 680); P[z] = P[np.clip(Y - 260, 0, H - 1), X][z]; hard |= z; e = z & ~((Y > 1326) & (Y < 1348) & (X > 399) & (X < 676)); P = poisson(P, e | (np.abs(Y - 1311) < 9))
    return P, hard
def one(a):
    f, s, P, Q, hard = a; F = np.asarray(Image.open(f).convert('RGB'), np.float32) / 255; same = np.abs(F - P).max(-1); sh = lambda V: V[..., 2] / (V.sum(-1) + 1e-3); toko = gf((np.abs(sh(F) - sh(P)) > .07).astype(np.float32), 1.2); R = np.clip(Q / np.clip(P, .02, 1), .6, 1.6); G = F * (R * (1 - toko[..., None]) + toko[..., None])
    h = gf(hard.astype(np.float32), .8)[..., None]; near = np.clip((.16 - gf(same, 1.)) / .06, 0, 1)[..., None]; art = bd(hard & (P.max(-1) < .45), iterations=4) & ~bd(toko > .3, iterations=10); near = np.maximum(near, art[..., None]); h = np.maximum(h, art[..., None]); G = np.where(hard[..., None] | (h > .02), G * (1 - h) + h * (near * Q + (1 - near) * F), G); Image.fromarray((np.clip(G, 0, 1) * 255 + .5).astype(np.uint8)).save(OUT + s + '/' + os.path.basename(f), quality=94)
if __name__ == '__main__':
    for s in sys.argv[1:] or ('jalki', 'siemen', 'latakko'):
        P = np.asarray(Image.open(f'out/f02_v3/{s}/plate_a.png').convert('RGB'), np.float32) / 255; Q, hard = mend(s, P.copy()); Q = Q.astype(np.float32); Image.fromarray((np.clip(Q, 0, 1) * 255).astype(np.uint8)).save(f't_fp/{s}_set.png')
        if os.environ.get('SET'): continue
        with ProcessPoolExecutor(3) as ex: print(s, len(list(ex.map(one, [(f, s, P, Q, hard) for f in sorted(glob.glob(f'out/f02_v3/{s}/[0-9]*.jpg'))]))))
