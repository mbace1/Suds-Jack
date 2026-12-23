# Word films (Finnish): the format

**State: draft, 23 Dec 2026. The owner has not approved it yet.** Written by Claude. The channel's own bot may know rules that are not here. If so, those win.

Finnish history told through the history of Finnish words: who made this word, when, and what did people say before?

**Less is more (owner, 23 Dec).** On the screen at one time: one flat colour, Toko's face, one word. Nothing else.
- **Toko is the original face and only that.** `lib/sana.js` fills the traced outlines from `toko/js/master.js`. No head, no body, no hands. It may blink, tilt a little and let the smile breathe (`toko/BRAND.md` 2c). It never gets a new shape.
- **The letters are drawn in the same hand:** round caps, one weight. They are paths in `lib/sana.js`, not a font. Missing letters: B, C, D, F, G, J, Q, W, X, Y, Z, Å and the numbers 0, 2, 3, 6.
- **One trick per word, and the trick is inside the word.** The dots of the Ä are a spark gap. The U of *puhelin* is the receiver. The O's of *tietokone* are tape reels.
- **One flat at a time** from the brand's carriers. The last screen is always magenta, Toko's own colour: *Keksi oma sana!*
- **Sound:** real recordings, few of them. The voice is the owner's. No guide voice has been made.
- About 20 to 25 seconds. The small line under the word is what the voice says.

`node lib/render.mjs episodes/01-sahko <out dir>` makes the film. Run the episode's `mix.py` first for the sound.
