# Vendored: the huashu-art-motion engine

The papercut films (and the default font path of every pipeline film) need the third-party engine
**huashu-art-motion** (github.com/alchaincyf/huashu-art-motion, MIT, see `代码工程/LICENSE-huashu-art-motion.txt`).
It used to be installed only on the session machine, so a fresh machine lost it (1 Dec 2026). It is now kept HERE,
in the repo, so nothing a film depends on lives outside git.

- Source commit: `9febcecee7e146cc2785beead188a5ae0e21eb65` (`scripts/engine/`), copied 1 Dec 2026.
- Left out: `demos/`, `reference_films/`, `examples/` (the upstream's own samples).
- Added: fonts the films use that the engine does not ship (`lib/fonts/`: NotoSansJP-800 and others), so
  `--fonts am/代码工程/lib/fonts` is the one font folder for everything.
- Our scenes stay in `../scenes/` and our eras in `../eras_*.js`; copy them in at render time (README.md).
- The optional TTS module calls a ByteDance API and is not used.
