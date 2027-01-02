# Word films (Finnish): the format

**Superseded as a film format, 23 Dec 2026, night:** the owner wants the narrated look of episodes 1 and 2 as the base. The word trick below is now one short scene inside a narrated episode (see `episodes/ep03`). The rules about letters, the face and comments still hold.

**State: draft, 23 Dec 2026. The owner said of the first draft and stills: "These are cool". Nothing is approved for posting.** The channel guide (`README.md`) wins wherever this file disagrees.

Finnish history told through the history of Finnish words: who made this word, when, and what did people say before?

**Less is more (owner, 23 Dec).** On the screen at one time: one flat colour, one word, one thing.
- **Toko is the original face and only that.** `lib/sana.js` fills the traced outlines from `toko/js/master.js`. It may blink and let the smile breathe. **It never tilts** (`REEL_NOTE.md`). It is there for short beats, not the whole film.
- **Aikakoneklubi's colour is green, `#12783a`**, with a white face. The first and last screens are green. Magenta belongs to the Japanese channel, blue to the English one.
- **The letters are drawn in the same hand as the face:** round caps, one weight. They are paths in `lib/sana.js`, not a font. Missing letters: B, C, D, F, G, J, Q, W, X, Y, Z, Å and the numbers 0, 2, 3, 6. Small text is Poppins, as in the banner.
- **One trick per word, and the trick is inside the word.** The dots of the Ä are a spark gap. The two U's of *kuume* are thermometers.
- **Sound:** the channel's own motif at the end, "tok" when Toko appears, a few real recordings. The voice is the owner's.
- **Do not ask for comments.** YouTube turns comments off on videos marked Made for Kids. *Keksi oma sana!* is something to do at home.
- About 20 to 25 seconds.

`node lib/render.mjs sanat/01-sahko <out dir>` makes the film. Run the film's `mix.py` first for the sound.

**`sanat/01-sahko` does not follow this yet:** it is yellow with a magenta end, Toko tilts once, Toko is on screen the whole time, and the motif is missing. Fix it when the owner has picked a look.
