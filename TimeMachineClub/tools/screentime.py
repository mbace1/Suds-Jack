"""Measure kid Toko's on-screen time: counts frames (sampled at 10 fps) where the Blue #1149A6 disc is visible (>= MINPX pixels within tolerance at 270x480)."""
import subprocess, sys, numpy as np
v = sys.argv[1]; MINPX = int(sys.argv[2]) if len(sys.argv) > 2 else 350
W, H, FPS = 270, 480, 10
p = subprocess.run(['ffmpeg', '-v', 'error', '-i', v, '-vf', f'fps={FPS},scale={W}:{H}:flags=area', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True)
a = np.frombuffer(p.stdout, np.uint8).reshape(-1, H, W, 3).astype(int)
d = np.abs(a - np.array([17, 73, 166])).max(3) <= 14
n = d.sum((1, 2)); vis = n >= MINPX
dur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', v]))
secs = vis.sum() / FPS
print(f'{v}: duration {dur:.2f}s  Toko visible {secs:.1f}s = {100*secs/dur:.0f}% of runtime')
runs = []; s = None
for i, x in enumerate(vis):
    if x and s is None: s = i
    if not x and s is not None: runs.append((s / FPS, i / FPS)); s = None
if s is not None: runs.append((s / FPS, len(vis) / FPS))
print('segments:', ', '.join(f'{x:.1f}-{y:.1f}' for x, y in runs))
print('min/med/max px when visible:', n[vis].min() if vis.any() else 0, int(np.median(n[vis])) if vis.any() else 0, n.max())
