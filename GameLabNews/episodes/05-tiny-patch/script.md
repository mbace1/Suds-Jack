# 05: Tiny patch, huge download (40 s, the anchor and Toko together)

**Status: review cut with a guide voice and sound. Not for publishing. Waiting for the owner's OK, the owner's own voice, and the facts marked NOT READ in sources.md.**

## To record
Read the lines in order, in one take or many. Leave about a second between them, and change any wording that does not sound like you. **The film is cut to the voice, word by word**, so it follows your pace. If you change a line, say so: the pictures wait for certain words. Send one long file, or one file per line named as below. Whoever builds it puts them in `voice/recorded/` and runs `lib/narrate.py` with `--recorded`.

1. **ANCHOR:** Why does a tiny fix make you download half the game again?  `why.wav`
2. **TOKO:** Ooh! I can show you! Give me a game.  `ooh.wav`
3. **ANCHOR:** Steam cuts a game into small pieces. When something changes, it only sends you the pieces that changed.  `cut.wav`
4. **TOKO:** One piece. Tiny patch. Boring!  `one.wav`
5. **ANCHOR:** But some studios encrypt their files, so nobody can peek inside.  `hide.wav`
6. **TOKO:** Secrets! Scramble, scramble, scramble!  `scr.wav`
7. **ANCHOR:** And now one small change can make every piece look new. So Steam sends you everything. Again.  `all.wav`
8. **TOKO:** Oops.  `oops.wav`
9. **ANCHOR:** So Valve asks developers, in writing: please, don't encrypt your game.  `valve.wav`
10. **TOKO:** So, unscramble?  `un.wav`
11. **ANCHOR:** Unscramble.  `yes.wav`
12. **TOKO:** Tiny patch. Boring! I love it.  `love.wav`

## When each line starts (guide voice)
| Time | Line |
|---|---|
| 0:00.1 | Why does a tiny fix make you download half the game again? |
| 0:03.2 | Ooh! I can show you! Give me a game. |
| 0:06.0 | Steam cuts a game into small pieces. When something changes, it only sends you the pieces that changed. |
| 0:12.3 | One piece. Tiny patch. Boring! |
| 0:15.1 | But some studios encrypt their files, so nobody can peek inside. |
| 0:18.6 | Secrets! Scramble, scramble, scramble! |
| 0:21.5 | And now one small change can make every piece look new. So Steam sends you everything. Again. |
| 0:26.6 | Oops. |
| 0:27.4 | So Valve asks developers, in writing: please, don't encrypt your game. |
| 0:31.5 | So, unscramble? |
| 0:32.8 | Unscramble. |
| 0:33.8 | Tiny patch. Boring! I love it. |

## The picture
The game is a cake. Cut it, change one slice, and one slice travels. Encrypting is the blender: put one drop in, and the whole jug is different. The anchor explains; Toko does it to the cake. No footage.

## Post copy (draft)
- **Title:** `Why a tiny patch can be a huge download`
- **Text:** Steam only sends you the pieces that changed. Unless somebody scrambled them. Sources below.

## To build
```
# no footage: everything is drawn
python lib/narrate.py episodes/05-tiny-patch <model dir>                             # guide voice only
NODE_PATH=$(npm root -g) node lib/render.mjs episodes/05-tiny-patch <out> --cues
python lib/mix.py episodes/05-tiny-patch <out>                                       # voice + sounds
NODE_PATH=$(npm root -g) node lib/render.mjs episodes/05-tiny-patch <out>
```
