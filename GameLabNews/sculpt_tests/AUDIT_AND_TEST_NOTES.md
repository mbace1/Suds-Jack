# Sculpted Toko newscaster: Suds-Jack audit + 9:16 test notes (Dec 18, 2026)

## Audit (read-only; nothing written to Suds-Jack)
Searched main, gh-pages, claude/radio-free-helsinki-pvtsw5, gamelabnews/launch-plan (PR #699), claude/toko-midori-brand-ifdpvz, plus branch/PR/commit lists.
No .blend/.obj/.fbx/.stl files anywhere. The only Toko 3D model file is piritori/art/v3/cast3d/toko-v01.glb (gh-pages).

| What | Where | Notes |
|---|---|---|
| GL NEWS Toko newscaster clips | rfh branch: radiofree/studio/art-motion/gl/tokoclips/ (README, clips.js, flat.js, out/) | Owner 5 Dec: clips to splice with gameplay. 3 layouts (desk, slot 16:9 hole, head PiP), clips open/idle/nod/wow/think/laugh/nope/throw/back/outro. First batch clay 3D magenta desk. 6 Dec owner: "It's not looking good. Maybe more 2d looking, more crt filter" -> flat 2D CRT, grey suit, orange mask ("4 orange is best"). |
| Head alternatives | flat.js ?head= | badge (default), pixel, poly (faceted badge), face = low-poly HUMAN head lofted from cross-sections, modelled on owner's public speaker photos ("Mikael Haveri as the model"), v3; host=float = giant head in a column of light. TOKO_HOST.md: no motion test yet; open whether to square the jaw or drop it. |
| GameLabNews host status | PR #699 GameLabNews/TOKO_HOST.md | Host TESTING, not launch. Rejected: clay 3D studio, tan 80s suit, light-blue-on-white mask. Re-render at #FB5416 next test. |
| RFH "Toko as the newscaster" | main radiofree/MOTION.md | Performance rules: mouth on syllables, head nods, blink before cutaways, TAKE reaction; v69 enamel 3D badge on the desk. |
| 3D Toko badge | main toko/js/toko3d.js | Enamel + clay finishes, traced master. |
| Canon head in 3D | main toko/BRAND.md 2c | Owner mock-up: smooth magenta EGG head, taller than wide, on a round neck into the collar; face in upper half; no human head showing. Reference, not an order. Clay is house style on film. |
| Clay sculpt kit | rfh branch clay/*/lib/sculpt.js, clay/README.md | three.js plasticine sculpting (lumps, sausages, lathes; Toko mask from master). |
| Blender sculpt test | rfh branch clay/blender/toko_bench_test.py + previews/25-10-Blender-test-side-by-side.png | 25 Oct Cycles vs three.js clay (bench scene, hooded Toko with disc head). |
| Sculta test | rfh branch tools/sculta/, previews/sculta-proof.png | Props only (mic, key...), no Toko. Sculta is GPL-3.0 -> not used by us. |
| Piritori 3D Toko | gh-pages piritori/art/v3/cast3d/toko-v01.glb | Rigged Blender-exported full body: grey-haired man in apron, yellow smiley mask, human eyes. Matches the noodle-shop keeper BRAND.md lists as generated art, "Not a reference". |

## Our 9:16 test
File: /workspace/gamelabnews/ue_roadmap_tests/toko_newscaster_sculpt_test.mp4 (1080x1920, 30 fps, 35.8 s, -14.5 LUFS).
Hook 0-3.6 s caster, sign-off 32.8-35.8 s caster = 6.6 s = 18.4%. UE footage 29.2 s = 81.6%.
Head variants rendered: A egg head (owner mock-up), B disc enamel, C clay. A used in the video.
Known issues: join between head and collar is a small separate pink stub (not a continuous neck); suit is a rounded blob with no shoulders/arms; partial in-footage sign letter at right edge of first UE shot (~6 s).
