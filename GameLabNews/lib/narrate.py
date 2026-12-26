"""The voice, and the timing the film is cut to.
   python lib/narrate.py <episode dir> <model dir> [takes]        a guide voice for review cuts. NEVER PUBLISHED: the owner records the real one
   python lib/narrate.py <episode dir> <model dir> --recorded     the owner's own recording, one file per paragraph in voice/recorded/<id>.wav (only the silence at the ends is cut)
Reads voice.json: [{ id, who, say, gap }]. Guide voice: each paragraph is spoken whole, several times; Whisper writes down what it hears, and the take
that says the right words, with the most life in it, wins. Writes voice/<id>.wav (ignored by git), and timing.json: every word with its start and end,
and the loudness for the mouth. The film is cut to those words, so any recording of the same script re-times the picture. Models: lib/voice/README.md."""
import difflib, json, os, re, sys, numpy as np, soundfile as sf, librosa
rec = '--recorded' in sys.argv; av = [x for x in sys.argv[1:] if not x.startswith('--')]; ep, md = av[0], av[1]; takes = 1 if rec else int(av[2]) if len(av) > 2 else 3; VO = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'voice'); os.environ['GUIDE_VOICE_MODEL'] = os.path.abspath(md); sys.path.insert(0, VO)
from faster_whisper import WhisperModel
W = WhisperModel(f'{md}/wh', device='cpu', compute_type='int8'); L = json.load(open(f'{ep}/voice.json')); os.makedirs(f'{ep}/voice', exist_ok=True); cache = f'{ep}/voice/_takes'; os.makedirs(cache, exist_ok=True)
PITCH = {'toko': 1.10}   # Toko a little higher and quicker
NUM = {'136': 'a hundred and thirty six', '1.99': 'one ninety nine', '199': 'one ninety nine', '$199': 'one ninety nine dollars', '229': 'two twenty nine', '$229': 'two twenty nine', '2.29': 'two twenty nine', '25': 'twenty five', '0': 'zero', '100,000': 'a hundred thousand', '200,000': 'two hundred thousand', '5': 'five', '10th': 'tenth', '3': 'three', '20,000': 'twenty thousand', '95': 'ninety five', '24': 'twenty four', '8': 'eight', '9': 'nine', '50': 'fifty', '50,000': 'fifty thousand', '300,000': 'three hundred thousand', '500,000': 'five hundred thousand', '200': 'two hundred', '99%': 'ninety nine percent', '$80,000': 'eighty thousand dollars', '12th': 'twelfth', '1st': 'first', '10': 'ten', '20': 'twenty', '11': 'eleven', '1': 'one', '2': 'two', '3': 'three', '5': 'five', '6': 'six', '$5': 'five', '80,000': 'eighty thousand'}
def norm(w): w = w.strip().strip('.,!?:;"“”\'').lower().replace('-', ' ') if w.strip()[:1] not in '$0123456789' else w.strip().strip('.,!?:;"“”\'').lower(); return re.sub(r"[^a-z0-9$%' ]", ' ', NUM.get(w, w)).split()
def hear(a):
    s, _ = W.transcribe(librosa.resample(a, orig_sr=24000, target_sr=16000), language='en', word_timestamps=True, beam_size=3); out = []
    class J: pass
    for q in s:
        W2 = []
        for w in q.words:   # Whisper splits "100,000" in two: a piece without a space in front belongs to the word before
            if W2 and not w.word.startswith(' '): W2[-1].word += w.word; W2[-1].end = w.end
            else: j = J(); j.word, j.start, j.end = w.word, w.start, w.end; W2.append(j)
        for w in W2:
            n = norm(w.word) or ['']; d = (w.end - w.start) / len(n); out += [(x, w.start + i * d, w.start + (i + 1) * d) for i, x in enumerate(n)]
    return out
def fit(say, H, dur):   # each scripted word gets a time; words Whisper heard differently are spread between their neighbours
    words = say.split(); toks = [(re.sub(r"[^a-z0-9']", '', p), i) for i, w in enumerate(words) for p in w.lower().replace('-', ' ').split()]; toks = [(t, i) for t, i in toks if t]; sm = difflib.SequenceMatcher(None, [t for t, _ in toks], [h[0] for h in H], False); T = [None] * len(toks)
    for a, b, n in sm.get_matching_blocks():
        for k in range(n): T[a + k] = (H[b + k][1], H[b + k][2])
    known = [-1] + [i for i, t in enumerate(T) if t] + [len(T)]
    for x, y in zip(known, known[1:]):
        lo = T[x][1] if x >= 0 else 0.02; hi = T[y][0] if y < len(T) else dur - 0.05; n = y - x - 1
        for k in range(n): T[x + 1 + k] = (lo + (hi - lo) * k / n, lo + (hi - lo) * (k + 1) / n)
    out = []
    for i, w in enumerate(words): q = [T[k] for k, (_, j) in enumerate(toks) if j == i]; out.append([w, round(q[0][0], 3), round(q[-1][1], 3)] if q else [w, out[-1][2], out[-1][2]])
    return out, sm.ratio()
def trim(a): on = np.where(np.abs(a) > 0.012)[0]; return a[max(0, on[0] - 600):on[-1] + 2600]
R = {}
for l in L:
    best = None
    for k in range(takes):
        p = f"{cache}/{l['id']}-{k}.wav"; tag = f"{p}.txt"
        if rec: a, sr = sf.read(f"{ep}/voice/recorded/{l['id']}.wav", always_2d=True); a = trim(librosa.resample(a.mean(1).astype('f4'), orig_sr=sr, target_sr=24000)); p = f"{cache}/{l['id']}-recorded.wav"; sf.write(p, a, 24000)
        elif not (os.path.exists(p) and os.path.exists(tag) and open(tag).read() == l['say']): from cb import speak; a = trim(speak(l['say'], f"{VO}/ref_{l['who']}.ogg", 100 + k)); a = librosa.resample(a, orig_sr=int(24000 * PITCH.get(l['who'], 1)), target_sr=24000); sf.write(p, a, 24000); open(tag, 'w').write(l['say'])
        a, _ = sf.read(p); H = hear(a.astype('f4')); w, ok = fit(l['say'], H, len(a) / 24000); f, _, _ = librosa.pyin(librosa.resample(a, orig_sr=24000, target_sr=16000), fmin=60, fmax=450, sr=16000); f = f[~np.isnan(f)]; life = float(np.std(12 * np.log2(f / np.median(f)))) if len(f) > 9 else 0; rate = len(l['say'].split()) / (len(a) / 24000)
        gap = max([y[1] - x[2] for x, y in zip(w, w[1:])] + [0]); score = ok * 10 + min(life, 6) * 0.35 + min(rate, 3.4) * 0.5 - max(0, gap - 0.9) * 2; print(f"{l['id']}-{k} right {ok:.2f} life {life:.1f} words/s {rate:.2f} longest gap {gap:.2f} score {score:.2f} | {' '.join(h[0] for h in H)[:150]}", flush=True)
        if best is None or score > best[0]: best = (score, a, w, k)
    a = best[1]; sf.write(f"{ep}/voice/{l['id']}.wav", a, 24000); e = [float(np.sqrt(np.mean(a[i:i + 800] ** 2))) for i in range(0, len(a), 800)]; R[l['id']] = {'who': l['who'], 'd': round(len(a) / 24000, 3), 'gap': l.get('gap', 0.3), 'words': best[2], 'env': e}; print('->', l['id'], 'take', best[3], flush=True)
for who in {r['who'] for r in R.values()}: top = np.percentile([x for r in R.values() if r['who'] == who for x in r['env']], 95); [r.update(env=[round(min(1, x / top), 2) for x in r['env']]) for r in R.values() if r['who'] == who]
json.dump(R, open(f'{ep}/timing.json', 'w')); print(ep, round(sum(r['d'] + r['gap'] for r in R.values()), 1), 's')
