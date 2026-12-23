"""ep_prep.py episodes/<id>.json -> public/<id>/ : placeholder TTS voice (edge-tts; review cut only), per-word timings (faster-whisper), timeline.json.
The published voice is Toko's own recording: put work/<id>/s<i>.mp3 per sentence and set "mode": "recording"."""
import json, sys, os, subprocess
import numpy as np
SR = 48000
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = json.load(open(sys.argv[1])); ID = S["id"]; L = S["lang"]
OUT = os.path.join(ROOT, "studio", "public", ID); os.makedirs(OUT, exist_ok=True); W = os.path.join(ROOT, "work", ID); os.makedirs(W, exist_ok=True)
TTS = os.environ.get("EDGE_TTS", "/workspace/kids-history/v2/bin/edge-tts")
AF = "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,highpass=f=70,afftdn=nf=-30,acompressor=threshold=-21dB:ratio=2.5:attack=8:release=140:makeup=2,equalizer=f=220:t=q:w=1:g=-1.5,equalizer=f=3400:t=q:w=1:g=1.8"
def rd(f, sr=SR): return np.frombuffer(subprocess.check_output(["ffmpeg", "-v", "error", "-i", f, "-f", "f32le", "-ac", "1", "-ar", str(sr), "-"]), np.float32)
clips = []
for i, s in enumerate(S["sentences"]):
    raw, wav = f"{W}/s{i}.mp3", f"{W}/s{i}.wav"
    if S.get("mode", "tts") == "tts" and not os.path.exists(raw):
        subprocess.run([TTS, "--voice", S["voice"], f"--rate={S['rate']}", "--text", s, "--write-media", raw], check=True, capture_output=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-af", AF, "-ar", str(SR), "-ac", "1", wav], check=True)
    clips.append(rd(wav))
NOW = os.environ.get("NOWHISPER") == "1"
if not NOW:
    from faster_whisper import WhisperModel
    m = WhisperModel(os.environ.get("WHISPER","small"), device="cpu", compute_type="int8")
GAP = float(S.get("gap", 0.42)); pos = float(S.get("lead", 0.9)); words = []; sent = []
for i, (s, y) in enumerate(zip(S["sentences"], clips)):
    d = len(y) / SR; sw = S["chunks"][i] if "chunks" in S else s.split(); heard = []
    if not NOW:
        segs, _ = m.transcribe(rd(f"{W}/s{i}.wav", 16000), language=L, word_timestamps=True, initial_prompt=s); heard = [(w.start, w.end) for sg in segs for w in sg.words]
    if len(heard) != len(sw):
        Ls = [len(w) + 1 for w in sw]; tot = sum(Ls); acc = 0.05; heard = []
        for l in Ls: dd = (d - 0.1) * l / tot; heard.append((acc, acc + dd)); acc += dd
        print("[info] proportional (character-weighted) word timing", ID, i)
    sent.append(dict(i=i, s=round(pos, 3), e=round(pos + d, 3), text=s))
    for w, (a, b) in zip(sw, heard): words.append(dict(w=w, s=round(pos + a, 3), e=round(pos + b, 3), sent=i, hl=w in S["highlight"]))
    pos += d + GAP
vend = pos - GAP; total = round(vend + 0.8 + 3.0, 2)
vo = np.zeros(int((total + 1) * SR), np.float32)
for st, y in zip(sent, clips): k = int(st["s"] * SR); vo[k:k + len(y)] += y
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", f"{W}/voice.wav"], input=vo.tobytes(), check=True)
tl = dict(id=ID, lang=L, sentences=sent, words=words, voice_end=round(vend, 3), end=round(vend + 0.8, 3), total=total, frames=int(total * 60))
json.dump(tl, open(f"{OUT}/timeline.json", "w"), ensure_ascii=False, indent=1)
print(ID, "total", total, "sentences", [round(x["s"], 2) for x in sent])
