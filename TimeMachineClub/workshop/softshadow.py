"""softshadow.py <ep..> : Toko's shadow in a painting ran on to the edge of his own picture and stopped there in a straight cut. here it fades out before the edge. only the shadow (black, half see-through) is touched, never Toko. run after toedit.sh"""
import sys, glob, os, numpy as np; from PIL import Image; from concurrent.futures import ProcessPoolExecutor
P = '../studio/studio/public/'
def one(f):
    a = np.asarray(Image.open(f)).copy(); W = a.shape[1]; al = a[..., 3].astype(np.float32); dark = a[..., :3].max(-1) < 8
    side = 0
    for sgn, col in ((1, slice(W - 6, W)), (-1, slice(0, 6))):
        e = al[:, col] * dark[:, col]; e = e[(al[:, col] < 200)]
        if e.size == 0 or e.max() < 12: continue
        x = np.arange(W); k = np.clip((W * .985 - x) / (W * .22), 0, 1) if sgn > 0 else np.clip((x - W * .015) / (W * .22), 0, 1); k = k * k * (3 - 2 * k); m = dark & (al < 205); al = np.where(m, al * k, al); side += 1
    if side: a[..., 3] = al.astype(np.uint8); Image.fromarray(a).save(f + '.t', 'WEBP', quality=92, method=4); os.replace(f + '.t', f)
    return side
if __name__ == '__main__':
    for ep in sys.argv[1:]:
        for d in sorted(glob.glob(f'{P}ep{ep}s/*/')):
            F = sorted(glob.glob(d + '[0-9]*.webp'))
            if not F or os.path.exists(d + '.soft'): continue
            with ProcessPoolExecutor(2) as ex: n = sum(1 for q in ex.map(one, F) if q)
            open(d + '.soft', 'w').write(str(n)); print(d, len(F), n, flush=True)
