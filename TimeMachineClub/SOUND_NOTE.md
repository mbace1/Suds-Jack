# Time Machine Club: what changed in the sound (round 3)

## Why the old sound read as generic
- A stock track (Kevin MacLeod, "Desert City") that anyone can put under any desert video.
- A stack of stock effects: whooshes, a portal swell, sparkles, cartoon pops. These are the sounds every AI-assembled explainer has, so they say nothing about *this* channel.
- Sound everywhere, all the time, so nothing stood out.

## What it is now
1. **Our own music, written as code.** `pipeline/compose.py` is a small sampler plus a score. It plays real recorded instruments (VSCO 2 Community Edition, CC0): harp, flute, frame/log/hand drums, claves, triangle. No stock loop, no synth preset.
2. **A signature motif (about 3 s).** D phrygian dominant, shaped like the name: "Time - Ma - chine - Club" rises on harp (D, F#, A), turns (Bb, A, F#) and lands home on D with a scooped ney-like flute, a log-drum "tok" and a triangle. "Tok" is also Toko's own hit: the log drum plays when she appears. The motif closes every episode on the end card.
3. **The time-jump is built from the motif.** A reversed harp swell, then the motif's rising cell (D F# A D F# A) played faster and faster, ending on a double "tok". It plays at the torn-paper wipe, and a smaller one at the temple reveal. It is the channel's own sound, not a swoosh.
4. **Era beds.** `ERAS["egypt"]`: frame-drum pulse, a harp ostinato that alternates the flat second (the Egyptian-leaning colour), flute phrases. `ERAS["iceage"]` is sketched with log drums, claves and breathy flute (marimba, wood and stone in the alternative motif B). Set `"era"` in the scene file.
5. **Fewer, tactile sounds tied to the picture.** Papyrus unrolling when the painting wipes in, soft sand steps when Toko lands, sand sifting on the salt shot, cloth for the curtain, stone and a jar set down on the reveal. The Day counter ticks like claves climbing the motif's notes as the number climbs. The recorded foley is layered with quiet paper rip and trimmed so it reads as one gesture, not a stock clip.
6. **Room and silence.** The bed thins out for the coffin shot and steps aside for the end-card motif. There are no risers, booms or whooshes. The narration leads: music is ducked about 9 dB under the voice, and the signature cues duck only about 4 dB.
7. **Mix.** Two-pass loudnorm (measured, then applied once in prep.py) to -14 LUFS, true peak at or below -1.5 dBTP (measured by ebur128 on the final mix).

## Known limits
- The sounds were checked by waveform, spectrogram and loudness measurement, not by ear. Toko's listening check is the real test.
- The Freesound foley is the 128 kbps preview; swap in the original WAVs before publishing.
- The narration is still the internal-only placeholder TTS.
