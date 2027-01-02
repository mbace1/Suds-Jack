# The guide voice

**For review cuts only. It is never published:** the owner records the final narration.

1. `bash lib/voice/get.sh <model dir>` fetches the models (about 3.8 GB, all MIT). Keep the folder outside the repo.
2. `python lib/narrate.py episodes/<x> <model dir>` speaks `voice.json`, keeps the best take of each paragraph, and writes `timing.json`.

- `ref_host.ogg` and `ref_toko.ogg` are the two voices it follows. Both are synthetic, made with Kokoro-82M (Apache-2.0): the anchor is `am_puck`, Toko is half `af_sky` and half `am_puck`. **Nobody real was copied. Do not put a real person's voice here**, the owner's included, without the owner's OK.
- Write it as talk: short sentences, questions, one surprise per paragraph. Numbers as words.
- About 25 seconds of work per 10 seconds of speech, on four cores.

**With the owner's recording instead:** save each paragraph as `episodes/<x>/voice/recorded/<id>.wav` and run `python lib/narrate.py episodes/<x> <model dir> --recorded`. It listens to the recording, writes `timing.json`, and the whole film follows the owner's pace.
