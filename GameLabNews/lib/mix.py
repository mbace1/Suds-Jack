"""Voice and sounds for an episode, from the cue list the film writes itself.
   node lib/render.mjs episodes/03-four-numbers <out> --cues      then
   python lib/mix.py episodes/03-four-numbers <out>               -> <out>/mix.wav (all), voice.wav, sounds.wav
Every sound is a real recording (lib/sounds, CC0, listed in lib/sounds/CREDITS.md). Nothing is synthesised, there is no drone and no whoosh.
The voice sits on top: sounds under it are turned down by 3.5 dB. Mastered to -14 LUFS, peaks below -3 dB: the video's AAC adds up to 2."""
import json, os, subprocess, sys, numpy as np, soundfile as sf
ep, out = sys.argv[1:3]; R = 48000; here = os.path.dirname(os.path.abspath(__file__)); J = json.load(open(f'{out}/cues.json')); N = int(J['dur'] * R) + R // 2; cache = {}
def load(p):
    if p not in cache: raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', p, '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout; cache[p] = np.frombuffer(raw, 'f4').astype('f8')
    return cache[p]
V, X = np.zeros(N), np.zeros((N, 2))
for t, s, db, pan, sp in J['cues']:
    i = int(max(0, t) * R)
    if s.startswith('voice:'):
        a = load(f'{ep}/voice/{s[6:]}.wav'); V[i:i + len(a)] += a[:N - i]; continue
    a = load(f'{here}/sounds/{s}.ogg'); a = np.interp(np.arange(0, len(a) - 1, sp), np.arange(len(a)), a) * 10 ** (db / 20); a = a[:max(0, N - i)]; th = (pan * 0.8 + 1) * np.pi / 4; X[i:i + len(a), 0] += a * np.cos(th) * 1.2; X[i:i + len(a), 1] += a * np.sin(th) * 1.2
def ff(a, name, af): sf.write(f'{out}/_t.wav', a, R, subtype='FLOAT'); subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', f'{out}/_t.wav', '-af', af, '-ar', str(R), '-c:a', 'pcm_f32le', f'{out}/{name}'], check=True); os.remove(f'{out}/_t.wav'); return sf.read(f'{out}/{name}')[0]
V = V / np.abs(V).max() * 0.6; v = ff(V, 'voice.wav', 'highpass=f=75,acompressor=threshold=0.12:ratio=2.5:attack=8:release=120:makeup=1.7')[:N]
e = np.sqrt(np.convolve(v ** 2, np.ones(4800) / 4800, 'same')); duck = 1 - 0.34 * np.convolve(np.clip(e / 0.05, 0, 1), np.ones(7200) / 7200, 'same'); X = X * duck[:len(X), None]; X = ff(X, 'sounds.wav', 'lowpass=f=13000,alimiter=limit=0.5:attack=1:release=30:level=false')[:N]   # sharp clicks overshoot when the video's sound is compressed
# a small room round everything, so the gaps between lines are not dead: 0.3 s of early reflections, 21 dB down
rng = np.random.default_rng(3); n = int(0.3 * R); room = rng.normal(size=(n, 2)) * np.exp(-np.arange(n) / R / 0.055)[:, None]; room = np.stack([np.convolve(room[:, c], np.ones(9) / 9, 'same') for c in (0, 1)], 1); room[:int(0.004 * R)] = 0; room /= np.sqrt((room ** 2).sum(0))
M = X.copy(); M += v[:len(X), None] * 0.95; F = 1 << int(np.ceil(np.log2(len(M) + n))); M += np.stack([np.fft.irfft(np.fft.rfft(M.mean(1), F) * np.fft.rfft(room[:, c], F), F)[:len(M)] for c in (0, 1)], 1) * 10 ** (-21 / 20); sf.write(f'{out}/pre.wav', M, R, subtype='FLOAT')
r = subprocess.run(['ffmpeg', '-hide_banner', '-i', f'{out}/pre.wav', '-af', 'alimiter=limit=0.7:level=false,loudnorm=I=-14:TP=-3:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr; L = json.loads(r[r.rindex('{'):])
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', f'{out}/pre.wav', '-af', f"alimiter=limit=0.7:level=false,loudnorm=I=-14:TP=-3:LRA=11:linear=true:measured_I={L['input_i']}:measured_TP={L['input_tp']}:measured_LRA={L['input_lra']}:measured_thresh={L['input_thresh']}:offset={L['target_offset']}", '-ar', str(R), f'{out}/mix.wav'], check=True); os.remove(f'{out}/pre.wav')
db = lambda a: 20 * np.log10(max(1e-9, np.sqrt(np.mean(a ** 2))))
for id, t0, d in J['scenes']: a, b = int(t0 * R), int((t0 + d) * R); print(f'{id:8} voice {db(v[a:b]):6.1f}  sounds {db(X[a:b]):6.1f}  sound peak {20 * np.log10(max(1e-9, np.abs(X[a:b]).max())):6.1f}')
print(subprocess.run(['ffmpeg', '-hide_banner', '-i', f'{out}/mix.wav', '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr.split('Summary:')[1])
