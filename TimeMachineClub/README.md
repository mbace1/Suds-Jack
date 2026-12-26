# Time Machine Club / Aikakoneklubi / タイムマシンクラブ: studio

Code-driven pipeline for the kids' history channel (ages 8-12): 9:16, 60 fps, English channel **Time Machine Club**, Finnish channel **Aikakoneklubi**, and Japanese channel **タイムマシンクラブ**, built from the same art, 3D and animation with separate voice and captions.

## Live YouTube Channels

- **Time Machine Club** (EN): `https://www.youtube.com/@TimeMachineClub` (Blue `#1149a6`, Made for Kids)
- **Aikakoneklubi** (FI): `https://www.youtube.com/@Aikakoneklubi` (Green `#12783a`, Made for Kids)
- **タイムマシンクラブ** (JP): `https://www.youtube.com/@TimeMachineClubJP` (Magenta `#f0027f`, Made for Kids)
The host, **kid Toko** (a time-travelling boy, he), appears only in short beats; the story is carried by real places, museum objects and paintings.

```
branding/         Kid Toko avatars, banners, and EN/FI/JP channel descriptions (`descriptions.json`)
episodes/         per-episode scripts (EN/FI/JP), posting copy, credits, specs, and QA contact sheets
scenes/*.json     one file per episode and language: script sentences, shot list, host beats, end card
pipeline/prep.py  voice (TTS or the narrator's WAV) -> word timings (faster-whisper) -> real music + recorded SFX mix (sidechain duck, EQ, scene reverb) at -14 LUFS, true peak <= -1 dBTP -> studio/public/<lang>/data.json
studio/           Remotion project (React): Toko rig, shots, captions, transitions, Three.js temple stage
props/            Sculta (npx sculta-3d) sources for props
tools/            fetch_assets.sh (CC0 / free media), fetch_audio.sh (music + CC0 SFX), cutout.py (rembg isnet); nothing downloaded is committed
render.sh         renders both languages and normalises loudness; prints per-step timings
CREDITS.md        every asset, URL and licence
```

## Run

```sh
cd studio && npm ci && cd ..
bash tools/fetch_assets.sh                      # Met, Cleveland, Poly Haven, Pexels (downloads only)
bash tools/fetch_audio.sh                       # Kevin MacLeod (CC BY 4.0) + Freesound CC0 SFX into audio_src/
python tools/cutout.py studio/public/art/544326.jpg studio/public/layers/coffin_cut.png
pip install faster-whisper numpy edge-tts rembg[cpu]
for l in en fi; do python pipeline/prep.py scenes/timemachine_$l.json; done
bash render.sh                                  # renders/tmc_proof_en.mp4, tmc_proof_fi.mp4
```

Software WebGL (`--gl=swangle`) renders about 6 frames a second on 8 CPU cores.

## Episode 3 onwards: Finnish word stories

`episodes/specs/ep03_fi.json` is the script. The order is: voice, picture, sound.

```sh
python tools/fetch_ep03.py                                             # the old pictures, slowly
python pipeline/guide_voice.py episodes/specs/ep03_fi.json <piper fi_FI-harri-medium.onnx>    # review only; or put the owner's s0.mp3, s1.mp3 ... in work/ep03_fi/
WHISPER=<faster-whisper model> python pipeline/ep_prep.py episodes/specs/ep03_fi.json         # words and times
VSCO_DIR=audio_src/vsco SWITCH=lib/sounds/switch.ogg python pipeline/ep_audio.py ep03_fi      # the mix
cd studio && npx remotion render ep03-fi ../renders/ep03_fi.mp4 --gl=swangle
```

## Voice

The proof uses a placeholder TTS voice, **internal only, not licensed for publishing**. The final narration is Toko's own recording: set `"voice": {"mode": "recording", "recording": "path/to/narration.wav", ...}` in the scene file; `prep.py` finds the words with Whisper and cuts the sentences. The host does not lip-sync.

## Host rig and brand rules

`studio/src/Toko.tsx` is a cut-out SVG rig: a **perfectly circular head** (the badge carrier, the face on a disc; owner, 2026-10-14: "the circle fits as well"), the white face from the owner's master artwork (`tokoFace.ts`), black hoodie, yellow vest (#FFCC00), Club Watch. The head is **one flat carrier colour** taken from the Toko guide (toko/master/README.md measured references, toko/js/palette.js): Sky #33B2D2 (default), Blue #1149A6, Purple #7C1D96, Green #12783A, or Magenta #F0027F (the original). Set `host_carrier` in the scene file.
The master face has no pupils, so it acts only by lifting, squashing and tilting the arches and breathing the smile. Blinks follow the canon tempo (close 0.17 s, dwell 0.12 s, open 0.36 s). Expressions: happy, curious, surprised, laughing, thinking (a curious, puzzled smile), proud (a confident big smile). Poses: idle, wave, point, curious, hips. `ModelSheet.tsx` renders the model sheet from the rig itself (`kid-sheet` still).

## Audio

**Sound.** The music is our own, written as code: `pipeline/compose.py` is a small sampler plus a score. It plays real recorded instruments from VSCO 2 Community Edition (CC0): harp, flute, frame/log/hand drums, claves, triangle. It holds (1) the 3-second Time Machine Club signature motif (D phrygian dominant, "Time-Ma-chine-Club", rising then home), (2) a per-era bed (`ERAS`: egypt now, iceage sketched; set `"era"` in the scene file), (3) the time-jump (the motif's rising cell sped up, ending on a double log-drum "tok") and (4) the counter ticks (claves tuned up the motif). `pipeline/sketches.py` renders alternative motifs. `prep.py` then adds tactile recorded foley tied to the picture (papyrus unrolling at the wipe, sand steps when Toko appears, cloth, stone, jar), leaves silence (the bed thins out in the quiet shot and steps aside for the end-card motif), ducks music under the voice, adds a small-room or stone-chamber reverb that follows the shot, and normalises to -14 LUFS with true peak at or below -1.5 dBTP (two-pass loudnorm, done once in prep.py). No trailer whooshes, risers or booms. Fetch the sources with `tools/fetch_audio.sh`. No audio files are committed.

## Not committed

Renders, TTS audio, downloaded media (see `.gitignore`). Remotion needs a company licence if the team grows beyond 3 people.
