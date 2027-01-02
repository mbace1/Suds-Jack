"""say.py: Supertonic 3 (Supertone, OpenRAIL-M) through ONNX Runtime. speak(text, voice, speed, steps, seed) -> 44.1 kHz. A guide voice for review cuts, never published."""
import sys, os, json, numpy as np, onnxruntime as ort; D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D + '/src')
from supertonic.core import Supertonic, UnicodeProcessor, Style
M = D + '/m/'; o = ort.SessionOptions(); o.intra_op_num_threads = int(os.environ.get('CB_THREADS', '2')); g = lambda f: ort.InferenceSession(M + 'onnx/' + f + '.onnx', o, providers=['CPUExecutionProvider'])
T = Supertonic(json.load(open(M + 'onnx/tts.json')), UnicodeProcessor(M + 'onnx/unicode_indexer.json'), g('duration_predictor'), g('text_encoder'), g('vector_estimator'), g('vocoder')); ST = {}; SR = T.sample_rate
def style(v):
    if v not in ST: d = json.load(open(M + f'voice_styles/{v}.json')); a = lambda k: np.array(d[k]['data'], 'f4').reshape(d[k]['dims']); ST[v] = Style(a('style_ttl'), a('style_dp'))
    return ST[v]
def speak(text, voice='M1', speed=1., steps=12, seed=0): np.random.seed(seed); w, d = T([text], style(voice), steps, speed, 'fi'); return w[0][:int(d[0] * SR)]
if __name__ == '__main__':
    import soundfile as sf, time; L = {'q': 'Mutta kuka herätti herättäjän?', 'x': 'Hän raapusti kirjaimet terävällä puikolla. Mutta kesken läksyjen hän alkoi piirtää!'}; t = time.time()
    for v in sys.argv[1:]:
        for k, s in L.items(): sf.write(f'{D}/t_{v}_{k}.wav', speak(s, v), SR)
    print(round(time.time() - t, 1), 's')
