"""python episodes/01-sahko/mix.py <out dir>   the sound: feet for the long word, a light switch, and a real spark. Nothing else, so the voice has room."""
import os, sys, subprocess, numpy as np
R, N = 48000, int(22.4 * 48000); S = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../lib/sounds/'); y = np.zeros(N + R)
def load(n): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', S + n + '.ogg', '-f', 'f32le', '-ac', '1', '-ar', str(R), '-'], stdout=-1).stdout, 'f4').astype('f8')
def lay(x, t, peak): x = x / (np.abs(x).max() + 1e-9) * peak; a = int(t * R); m = min(len(x), len(y) - a); y[a:a + m] += x[:m]
def cut(x, a, d): x = x[int(a * R):int((a + d) * R)].copy(); n = int(.004 * R); x[:n] *= np.linspace(0, 1, n); x[-3 * n:] *= np.linspace(1, 0, 3 * n); return x
sp = load('continuousspark'); L = len(sp) / R; steps = [load(f'step{i}') for i in range(4)]
for i in range(15): lay(steps[i % 4], 2.98 + i * .225, .16 + .04 * (i % 2))                                      # the old word walks past, a letter at a time
lay(load('switch'), 8.33, .5); lay(load('switch'), 16.03, .6)                                                     # off, and on
def fizz(d, k):   # the recording is a fifth of a second long: laid end to end, each piece a little higher or lower, with soft joins
    r = np.random.default_rng(k); o = np.zeros(int((d + .3) * R)); p = 0
    while p < d * R: q = r.uniform(.86, 1.16); z = np.interp(np.arange(0, len(sp) - 1, q), np.arange(len(sp)), sp) * r.uniform(.6, 1); n = int(.018 * R); z[:n] *= np.linspace(0, 1, n); z[-n:] *= np.linspace(1, 0, n); m = min(len(z), len(o) - p); o[p:p + m] += z[:m]; p += len(z) - n
    return cut(o, 0, d)
for k, (t, d, g) in enumerate([(12.35, .55, .34), (13.05, .32, .26), (14.2, .5, .34), (14.85, .45, .30), (16.07, .68, .40), (17.25, .25, .24)]): lay(fizz(d, k), t, g)
y = np.tanh(y[:N] * 1.7) * .8; y.astype('f4').tofile(sys.argv[1] + '/m.f32'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', sys.argv[1] + '/m.f32', '-ac', '2', sys.argv[1] + '/mix.wav']); os.remove(sys.argv[1] + '/m.f32')
