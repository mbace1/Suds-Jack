"""Chatterbox Turbo (Resemble AI, MIT) through ONNX Runtime, on the CPU. speak(text, ref, seed) -> 24 kHz audio."""
import numpy as np, onnxruntime as ort, os, soundfile as sf, librosa
from tokenizers import Tokenizer
D = os.environ.get('GUIDE_VOICE_MODEL', os.path.dirname(os.path.abspath(__file__))); o = ort.SessionOptions(); o.intra_op_num_threads = int(os.environ.get('CB_THREADS', '4'))
S = {n: ort.InferenceSession(f'{D}/onnx/{n}.onnx', o, providers=['CPUExecutionProvider']) for n in ('speech_encoder', 'embed_tokens', 'language_model', 'conditional_decoder')}; TOK = Tokenizer.from_file(f'{D}/tokenizer.json'); REF = {}
def ref(path):
    if path not in REF: a, _ = librosa.load(path, sr=24000); REF[path] = S['speech_encoder'].run(None, {'audio_values': a[None].astype('f4')})
    return REF[path]
def speak(text, voice, seed=0, temp=0.8, top_p=0.95, top_k=1000, pen=1.2, limit=1400):
    r = np.random.default_rng(seed); cond, ptok, emb, feat = ref(voice); ids = np.array([TOK.encode(text).ids], 'i8'); out = [6561]; lm = S['language_model']; past = None
    for i in range(limit):
        e = S['embed_tokens'].run(None, {'input_ids': ids})[0]
        if i == 0:
            e = np.concatenate((cond, e), 1); n = e.shape[1]; past = {k.name: np.zeros([1, 16, 0, 64], 'f4') for k in lm.get_inputs() if 'past_key_values' in k.name}; mask = np.ones((1, n), 'i8'); pos = np.arange(n, dtype='i8')[None]
        lo, *pres = lm.run(None, dict(inputs_embeds=e, attention_mask=mask, position_ids=pos, **past)); l = lo[0, -1].astype('f8'); u = np.unique(out); l[u] = np.where(l[u] < 0, l[u] * pen, l[u] / pen); l /= temp
        k = np.argpartition(l, -top_k)[-top_k:]; k = k[np.argsort(-l[k])]; p = np.exp(l[k] - l[k[0]]); p /= p.sum(); c = np.cumsum(p); m = max(1, int(np.searchsorted(c, top_p)) + 1); p = p[:m] / p[:m].sum(); t = int(r.choice(k[:m], p=p)); out.append(t)
        if t == 6562: break
        ids = np.array([[t]], 'i8'); mask = np.concatenate([mask, np.ones((1, 1), 'i8')], 1); pos = pos[:, -1:] + 1; past = dict(zip(past, pres))
    toks = np.concatenate([ptok, np.array([[t for t in out[1:] if t < 6561]], 'i8'), np.full((1, 3), 4299, 'i8')], 1); return S['conditional_decoder'].run(None, dict(speech_tokens=toks, speaker_embeddings=emb, speaker_features=feat))[0].squeeze()
