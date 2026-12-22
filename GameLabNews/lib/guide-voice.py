"""A guide voice for review cuts, so the picture can be timed before the owner records. NEVER PUBLISHED.
   python lib/guide-voice.py episodes/03-four-numbers <model dir> [voice] [speed]
Reads voice.json, writes voice/<id>.wav (ignored by git) and timing.json (seconds and loudness per line; committed, the film is timed by it).
Model: Kokoro-82M v1.0, Apache-2.0. <model dir> holds kokoro.onnx and voices/*.bin. Both come from npm:
  npm pack kokoro-q8-shards@1.0.0   -> cat package/kokoro-q8.part{0..5}.bin > kokoro.onnx   (sha256 fbae9257...8a1478)
  npm pack kokoro-js@1.2.1          -> package/voices/
Python: pip install kokoro-onnx soundfile numpy"""
import json, os, sys, numpy as np, onnxruntime as ort, soundfile as sf, kokoro_onnx
from kokoro_onnx.tokenizer import Tokenizer
ep, md = sys.argv[1], sys.argv[2]; voice = sys.argv[3] if len(sys.argv) > 3 else 'am_michael'; speed = float(sys.argv[4]) if len(sys.argv) > 4 else 1.0
vocab = json.load(open(os.path.join(os.path.dirname(kokoro_onnx.__file__), 'config.json')))['vocab']; tok = Tokenizer(); net = ort.InferenceSession(os.path.join(md, 'kokoro.onnx')); V = np.fromfile(os.path.join(md, 'voices', voice + '.bin'), 'f4').reshape(-1, 1, 256)
os.makedirs(os.path.join(ep, 'voice'), exist_ok=True); times = {}
for l in json.load(open(os.path.join(ep, 'voice.json'))):
    ids = [vocab[c] for c in tok.phonemize(l['say'], 'en-us') if c in vocab]; a = net.run(None, {'input_ids': np.array([[0, *ids, 0]], 'i8'), 'style': V[len(ids)], 'speed': np.array([speed], 'f4')})[0].squeeze()
    on = np.where(np.abs(a) > 0.012)[0]; a = a[max(0, on[0] - 480):on[-1] + 1900]; sf.write(os.path.join(ep, 'voice', l['id'] + '.wav'), a, 24000); env = [float(np.sqrt(np.mean(a[i:i + 800] ** 2))) for i in range(0, len(a), 800)]; times[l['id']] = {'d': round(len(a) / 24000, 3), 'env': env}
top = np.percentile([e for t in times.values() for e in t['env']], 96)
for t in times.values(): t['env'] = [round(min(1, e / top), 2) for e in t['env']]
json.dump(times, open(os.path.join(ep, 'timing.json'), 'w')); print(voice, round(sum(t['d'] for t in times.values()), 1), 's')
