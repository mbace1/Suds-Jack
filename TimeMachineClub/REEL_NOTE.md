# Kid Toko animation test reel (round 4, 12 Dec 2026)

Toko's feedback: the animations must be much better made, with smoother transitions; maybe 3D; peeks from the side; more emotion tests with approved faces; deliberate interaction with the content.

## What changed
- **New rig (A, `src/reel/Kid2.tsx`).** Arms use two-bone IK toward hand targets, so he can actually reach, point, tap, brush and hold things. Squash and stretch are on the body only, with volume kept. The knees bend for crouches, and a yellow scarf trails his past positions (secondary motion). There is a soft contact shadow on the ground.
- **The face is never rotated or squashed.** The disc and face only ever move (translate). The old rig's whole-head tilt is removed (BRAND.md 7: never rotate the flat mark).
- **Motion (`src/reel/anim.ts`).**
  - Every channel is a closed-form damped spring or an eased curve, so moves overshoot and settle. There are no linear tweens or pops.
  - Hops follow arcs, with anticipation crouches before jumps and squash on landing.
  - Overlapping action: the hands follow the body about 55 ms late.
  - Expressions cross-blend over 0.12 s.
  - Motion blur (Remotion `CameraMotionBlur`, 6 samples) is applied only while he moves fast.
- **Transitions.** He arrives through a torn time-slit on the time-jump sound (from motif A) and leaves with an anticipation hop off frame. Scenes change with a torn-paper wipe, not fades.
- **Peeks.** From the frame edge (lean in, hold, quick duck), then from behind the jar (lean out, startled, duck back, second peek laughing), then he steps out.
- **Interactions, each timed to its narration word.**
  - Reacts to the Day counter and jumps on "forty".
  - Thinks on "Why?", walks over, and points on "afterlife": the painting answers with a gold ring.
  - Brushes sand off a block in three strokes to reveal a carved ankh.
  - Is startled by the coffin rising, cowers, peeks back and laughs it off.
  - Taps the jar on "jars" (it wobbles) and holds up a ruler on "this".
- **A vs B, side by side.** B (`src/reel/Reel3D.tsx`) is a toon-shaded 3D body in the CC0 temple set. Its face is a camera-facing flat billboard: the traced master paths as flat, unlit shapes on a Blue disc, so it is never shaded, rotated or put in perspective. B gets real depth, occlusion behind a column, a contact shadow and parallax from a slow camera move.
- **Emotion tests.** Eight beats of 1.4 s each, one continuous body, one approved face per beat. The emotion is carried by pose, timing and weight, not by new faces.
- **Sound.** The round-3 identity, made by `pipeline/reel_audio.py`: time-jump and motif A, a log-drum "tok" on every peek and landing, claves on the counter, harp notes when the painting lights up, and CC0 foley (parchment, sand steps, sand brush, stone, jar, cloth). The placeholder EN voice is internal only. Mixed to -14 LUFS with true peak at or below -1.5 dBTP.

## Approved faces used (no new faces drawn)
| Beat | Face | Source |
|---|---|---|
| Happy / rest | canon resting face (closed eyes, smile) + canon blink (0.17 / 0.12 / 0.36 s) + breathing smile | toko/master (traced master, tokoFace.ts), BRAND.md 2c, 5 |
| Curious | rig 'Curious' | model sheet kid_toko_model_sheet.jpg (approved) |
| Surprised | rig 'Surprised' | model sheet (approved) |
| Uh-oh / a bit scared | rig 'Surprised' face; cowering body | model sheet (approved) |
| Laughing | rig 'Laughing' | model sheet (approved) |
| Thinking | rig 'Thinking' (puzzled smile) | redesigned 11 Dec (approved) |
| Proud | rig 'Proud' (big grin) | redesigned 11 Dec (approved) |
| Delighted | rig 'Laughing' face; jump | model sheet (approved) |
None reads sad. Thinking and Proud are the positive redesigns.

## Recommendation
**A (the 2D rig) for episodes now. B for 3D reveal shots, held back until the body gets a proper design pass.**
- A matches the flat look of the channel (paper, cut-out paintings, burned-in captions). It renders fast, and it keeps the mark exactly as canon at any frame.
- B proves the billboard face works: the mark stays flat and upright while the body turns in depth. But the primitive body still looks like a placeholder next to the scanned museum objects, and every 3D shot adds software-WebGL render time (the whole 45.9 s reel, including the 7 s split, rendered in 205 s on this box).
- Use B where depth is the point (walking behind a real 3D artefact or a column), once the body has a proper design (Sculta or Blender) and a walk cycle.

## QA (12 Dec 2026)
- Render: 1080x1920, 60 fps, 45.9 s, H.264 + AAC. Loudness -14.0 LUFS integrated, -1.5 dBTP true peak.
- 4 fps contact sheets checked for the whole reel. The face never rotates or deforms, and there are no pops between sections (each section change is covered by a wipe). The kid stays inside the 48 px margins, apart from the intended edge peeks.
- Fixed (12 Dec 2026, 00:44 EET): the painting-scene word captions moved from y 1060 to y 1385, below his feet and inside the bottom safe line (1500), so they no longer cross his head. Re-checked at 4 fps.
- Known issues:
  - The emotion beats sit on a plain backdrop, and their poses could be pushed further.
  - The mix has been measured but nobody has listened to it.
- Rebuild: `python3 pipeline/reel_audio.py` writes `public/reel/` (timeline.json, mix.wav). `npx remotion still jar-cut public/reel/jar.png` makes the jar cut-out (crop it to its alpha). Then `npx remotion render kid-reel out.mp4 --gl=swangle --bundle-cache=false`.

# Round 5: v2 cut (12 Dec 2026), after Toko's feedback on the round 4 reel
Toko: "The yellow oval at the neck is not needed. 3d toko is ok, but the actual scene is great. These tests are good, but he is now everywhere, and we maybe need 1/4 of this much."

## What changed
1. **Yellow oval removed.** It was the start of the scarf (the yellow scarf tail in the 2D rig, a yellow torus in the 3D body). Both are gone; nothing else about the body or the face changed (circular Blue #1149A6 disc, white traced face, approved expressions only).
2. **3D staging is now the main approach.** Kid Toko is the 3D toon body everywhere (`Kid3D`), with the face as a flat disc billboard that always faces the camera. The coffin and jar beats play in the 3D temple set (CC0 sandstone, CMA scan, portrait framing, a slow camera move, real occlusion behind the column). In the Giza video and the painting he is the same 3D body in a transparent overlay (`KidOverlay`, near-orthographic camera, so the mark is flat to camera). The flat mark is also exempt from tone mapping, so the disc stays exactly #1149A6 on screen. The old 2D rig (`Kid2`) stays in the repo as a fallback.
3. **Much less Toko.** The scenes carry the video (Giza drone shot and Day counter, the tomb painting, the coffin, the real jar). He appears in four short beats only:
   - arrival through the time-slit (Giza), on the time-jump sound;
   - points at the painting on "afterlife", and the glyph lights up;
   - startled by the coffin rising, cowers, peeks, laughs it off (temple set);
   - one peek from behind the column, then taps the jar on "jars" and it wobbles.
   Dropped: the second frame-edge peek, the counter reaction, the brush/ankh scene, the A vs B split, the eight-beat emotion montage and his end-card appearance.
4. **Faces used in v2** (all approved): Curious, Surprised, Laughing, Proud, and the canon resting face (Happy) with the canon blink. Thinking is not used in this cut.
5. Captions stay clear of him (below his feet in the painting and jar scenes; the arrival happens before the voice starts).

## Files
`src/reel/ReelV2.tsx` (composition `kid-reel-v2`), `src/reel/Reel3D.tsx` (`KidOverlay`, `TempleScene`), `pipeline/reel_audio_v2.py` (timeline_v2.json and mix_v2.wav), `tools/screentime.py` (measures his screen time by counting frames where the Blue disc is visible).
Rebuild: `python3 pipeline/reel_audio_v2.py`, then `npx remotion render kid-reel-v2 out.mp4 --gl=swangle --bundle-cache=false`.

## Measured (12 Dec 2026)
- v2: 1080x1920, 60 fps, 25.5 s, -14.0 LUFS / -1.5 dBTP (`kid_reel_test_v2.mp4`).
- Kid Toko on screen (frames where the Blue disc is visible, 10 fps sampling, `tools/screentime.py`): **v1 43.3 s of 45.9 s (94%)**; **v2 8.8 s of 25.5 s (35%)**. In absolute terms v2 uses about 20% of the old amount (target: about 25%). The share of the runtime is higher than 25% because the cut itself is shorter; the scenes now hold about 17 s without him.
- v2 segments (s): 1.3-2.9 arrival, 11.9-14.0 painting point, 14.9-17.7 coffin, 18.3-21.2 column peek and jar tap.
- 4 fps contact sheets checked: no clipping through the column or coffin (he steps out sideways, then forward, and leaves the same way), captions below his feet, face never rotated.
