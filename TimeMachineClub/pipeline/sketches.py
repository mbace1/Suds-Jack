"""Three alternative signature motifs for Time Machine Club (A = chosen, B = ice age, C = playful). Renders WAV + MP3 to the output dir."""
import sys, os, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from compose import *
out = sys.argv[1] if len(sys.argv) > 1 else "."
os.makedirs(out, exist_ok=True)
def finish(name, sc, tail=0.0):
    y = reverb(sc.out(), 1.6, 0.25); y = y[: int(4.6 * SR)]
    y[-int(0.7 * SR):] *= np.linspace(1, 0, int(0.7 * SR))[:, None]
    to_wav(f"{out}/{name}.wav", y); subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", f"{out}/{name}.wav", "-b:a", "192k", f"{out}/{name}.mp3"])
# A - Egypt (the chosen one): harp + ney-like flute + log drum "tok" + triangle
sc = Score(5); motif(sc, 0.15); finish("motif_A_egypt_harp_flute_tok", sc)
# B - Ice Age: A minor pentatonic on marimba (wood) answered by flute breath; log drums, claves and a slate knock; no strings at all
sc = Score(5); t = 0.15
for o, m, d, ix in [(0.0, 57, .3, 0), (0.32, 60, .3, 1), (0.64, 64, .5, 2), (1.25, 67, .2, 3), (1.48, 64, .2, 0), (1.72, 60, .2, 1), (1.98, 57, 1.0, 2)]:
    sc.add(play_pitched(MARIMBA, m + 12, d, 1.0, release=0.6), t + o, 0.8, -0.2)
for o, m, d in [(1.98, 69, 1.4), (1.25, 72, 0.7)]: sc.add(play_pitched(FLUTE, m, d, 0.6, scoop=0.9, release=0.4, skip=0.0), t + o, 0.45, 0.3)
for o, ix in [(0.0, 1), (0.64, 2), (1.98, 0)]: sc.add(hit("LogDrumLo_MedM", ix), t + o, 0.7, 0.0)
for o in [0.32, 0.96, 1.5]: sc.add(hit("Claves1_Hit", int(o * 10), 0.8, 0.9), t + o, 0.28, 0.3)
sc.add(hit("Conga-Tap1", 0), t + 2.05, 0.4, -0.2)
finish("motif_B_iceage_marimba_flute_logdrum", sc)
# C - Playful: D major, glockenspiel + marimba bounce + harp glissando up, hand-drum tap and tambourine
sc = Score(5); t = 0.15
for o, m, d in [(0, 62, .15), (0.2, 66, .15), (0.4, 69, .15), (0.6, 74, .4), (1.1, 71, .2), (1.3, 69, .2), (1.5, 66, .2), (1.75, 62, 1.0)]:
    sc.add(play_pitched(MARIMBA, m, d, 1.0, release=0.5), t + o, 0.7, -0.3)
    sc.add(play_pitched(GLOCK, m + 12, d, 0.8, release=0.8), t + o + 0.01, 0.3, 0.3)
for i, m in enumerate([50, 54, 57, 62, 66, 69, 74]): sc.add(play_pitched(HARP, m, 0.1, 0.7, release=0.8), t + 0.0 + i * 0.06, 0.35, -0.5 + 0.15 * i)
for o in [0.0, 0.6, 1.75]: sc.add(hit("Tumba-HitN", 1), t + o, 0.55, 0.0)
sc.add(hit("Tamb1-Hit", 0), t + 1.75, 0.35, 0.3); sc.add(hit("Tamb1-Shake", 0), t + 0.55, 0.2, 0.3)
finish("motif_C_playful_marimba_glock_harp", sc)
