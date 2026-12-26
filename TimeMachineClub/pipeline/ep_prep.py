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
    from faster_whisper.tokenizer import Tokenizer
    m = WhisperModel(os.environ.get("WHISPER","small"), device="cpu", compute_type="int8", cpu_threads=int(os.environ.get("CB_THREADS", "4"))); tk = Tokenizer(m.hf_tokenizer, True, task="transcribe", language=L)
    def forced(y16, words):      # where each word of OUR text is in the sound: the text is given, only the times are looked for
        for a, b in S.get("say", {}).items():      # a word that is read differently keeps its place: spoken words joined by a hard space
            A, B = a.split(), b.split()
            for k in range(len(words) - len(A) + 1):
                if all(x in w for x, w in zip(A, words[k:k + len(A)])): words = words[:k] + [w.replace(x, z) for w, x, z in zip(words[k:k + len(A)], A, B if len(B) == len(A) else [b.strip()] + [""] * (len(A) - 1))] + words[k + len(A):]
        f = m.feature_extractor(y16); n = min(f.shape[-1], 3000); from faster_whisper.audio import pad_or_trim; enc = m.encode(pad_or_trim(f)); txt = "".join(" " + w for w in words); al = m.find_alignment(tk, [tk.encode(txt)], enc, n)[0]; pos_, spans = 0, []
        for x in al: spans.append((pos_, pos_ + len(x["word"]), float(x["start"]), float(x["end"]), any(c.isalnum() for c in x["word"]))); pos_ += len(x["word"])
        out, p_ = [], 0
        for w in words:
            a, b = p_, p_ + len(w) + 1; p_ = b; hit = [x for x in spans if x[1] > a and x[0] < b and x[4]]; out.append((hit[0][2], hit[-1][3]) if hit else None)
        return out
OLD = json.load(open(f"{OUT}/timeline.json")) if os.environ.get("KEEP") else None      # KEEP=1: a better take of the same lines, at the places the pictures were made for
GAP = float(S.get("gap", 0.42)); pos = float(S.get("lead", 0.9)); words = []; sent = []
for i, (s, y) in enumerate(zip(S["sentences"], clips)):
    pos = OLD["sentences"][i]["s"] if OLD else pos; d = len(y) / SR; sw = S["chunks"][i] if "chunks" in S else s.split(); heard = []
    if not NOW:
        heard = forced(rd(f"{W}/s{i}.wav", 16000), list(sw)); heard = heard if all(heard) and all(a[0] <= b[0] for a, b in zip(heard, heard[1:])) else []
    if len(heard) != len(sw):
        Ls = [len(w) + 1 for w in sw]; tot = sum(Ls); acc = 0.05; heard = []
        for l in Ls: dd = (d - 0.1) * l / tot; heard.append((acc, acc + dd)); acc += dd
        print("[info] proportional (character-weighted) word timing", ID, i)
    sent.append(dict(i=i, s=round(pos, 3), e=round(pos + d, 3), text=s))
    for w, (a, b) in zip(sw, heard): words.append(dict(w=w, s=round(pos + a, 3), e=round(pos + b, 3), sent=i, hl=w in S["highlight"]))
    pos += d + GAP
vend = OLD["voice_end"] if OLD else pos - GAP; total = round(vend + 0.8 + 3.0, 2)
vo = np.zeros(int((total + 1) * SR), np.float32)
for st, y in zip(sent, clips): k = int(st["s"] * SR); vo[k:k + len(y)] += y
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", f"{W}/voice.wav"], input=vo.tobytes(), check=True)
i = 1      # "20 000" is one word on the screen
while i < len(words):
    if __import__("re").fullmatch(r"\d{3}\W?", words[i]["w"]) and __import__("re").fullmatch(r"[\d\u00a0]{1,7}", words[i - 1]["w"]) and words[i]["sent"] == words[i - 1]["sent"]: x = words.pop(i); words[i - 1].update(w=words[i - 1]["w"] + "\u00a0" + x["w"], e=x["e"], hl=words[i - 1]["hl"] or x["hl"])
    else: i += 1
tl = dict(id=ID, lang=L, sentences=sent, words=words, voice_end=round(vend, 3), end=round(vend + 0.8, 3), total=total, frames=int(total * 60))
json.dump(tl, open(f"{OUT}/timeline.json", "w"), ensure_ascii=False, indent=1)
print(ID, "total", total, "sentences", [round(x["s"], 2) for x in sent])
