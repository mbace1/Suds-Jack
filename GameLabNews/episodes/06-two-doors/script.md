# 06: Two doors (55 s, the anchor and Toko together, two stories)

**Status: review cut with a guide voice and sound. Not for publishing. Waiting for the owner's OK, the owner's own voice, and the facts marked NOT READ in sources.md.**

## To record
Read the lines in order, in one take or many. Leave about a second between them, and change any wording that does not sound like you. **The film is cut to the voice, word by word**, so it follows your pace. If you change a line, say so: the pictures wait for certain words. Send one long file, or one file per line named as below. Whoever builds it puts them in `voice/recorded/` and runs `lib/narrate.py` with `--recorded`.

1. **ANCHOR:** Steam shut a door. In February, tiny games were going to show their demos to the whole world. And now? Cancelled.  `shut.wav`
2. **TOKO:** Slam!  `slam.wav`
3. **ANCHOR:** Too many games, says Valve. It can't check them all in time.  `many.wav`
4. **TOKO:** So, who opened one?  `who.wav`
5. **ANCHOR:** Itch did. One day later! That's the little shop where anybody can put up a game. Now it gets its own festival, the same month.  `itch.wav`
6. **TOKO:** The rules? Bring something new. And if you used AI, you say so!  `rules.wav`
7. **ANCHOR:** Now, a heavier door. In July, Microsoft cut people at the studio that makes Doom. Reports say, a hundred and thirty-six.  `cut.wav`
8. **ANCHOR:** About twenty of them started over, together. And this time, they own the place. All of them. In equal shares.  `own.wav`
9. **TOKO:** Twenty keys! All the same. I counted! Roughly.  `keys.wav`
10. **ANCHOR:** And their first game? It's about a deadly game show.  `game.wav`
11. **TOKO:** Of course it is.  `sure.wav`
12. **ANCHOR:** So. What do you do, when somebody shuts a door?  `so.wav`
13. **TOKO:** Go make your own!  `make.wav`

## When each line starts (guide voice)
| Time | Line |
|---|---|
| 0:00.1 | Steam shut a door. In February, tiny games were going to show their demos to the whole world. And now? Cancelled. |
| 0:07.2 | Slam! |
| 0:08.3 | Too many games, says Valve. It can't check them all in time. |
| 0:11.9 | So, who opened one? |
| 0:13.4 | Itch did. One day later! That's the little shop where anybody can put up a game. Now it gets its own festival, the same month. |
| 0:20.7 | The rules? Bring something new. And if you used AI, you say so! |
| 0:24.6 | Now, a heavier door. In July, Microsoft cut people at the studio that makes Doom. Reports say, a hundred and thirty-six. |
| 0:32.1 | About twenty of them started over, together. And this time, they own the place. All of them. In equal shares. |
| 0:38.8 | Twenty keys! All the same. I counted! Roughly. |
| 0:42.1 | And their first game? It's about a deadly game show. |
| 0:45.5 | Of course it is. |
| 0:46.8 | So. What do you do, when somebody shuts a door? |
| 0:50.5 | Go make your own! |

## The picture
Doors. Steam shuts a very big one on a very small game; itch.io opens one exactly its size. Microsoft shuts one: a staff badge stops working while the reader counts to 136. Then the badge is cut into a key, and the key opens a door of their own. At the end Toko draws a door in the air and it opens. No footage.

## Post copy (draft)
- **Title:** `What do you do when somebody shuts the door?`
- **Text:** Steam cancelled February's demo festival. One day later, itch.io announced its own. And about twenty people laid off from id Software now own their studio together. Sources below.

## To build
```
# no footage: everything is drawn
python lib/narrate.py episodes/06-two-doors <model dir>                             # guide voice only
NODE_PATH=$(npm root -g) node lib/render.mjs episodes/06-two-doors <out> --cues
python lib/mix.py episodes/06-two-doors <out>                                       # voice + sounds
NODE_PATH=$(npm root -g) node lib/render.mjs episodes/06-two-doors <out>
```
