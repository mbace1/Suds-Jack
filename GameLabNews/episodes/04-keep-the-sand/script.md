# 04: Keep the sand (39 s, hosted by Toko)

**Status: review cut with a guide voice and sound. Not for publishing. Waiting for the owner's OK, the owner's own voice, and the facts marked NOT READ in sources.md.**

## To record
Read the lines in order, in one take or many. Leave about a second between them, and change any wording that does not sound like you. **The film is cut to the voice, word by word**, so it follows your pace. If you change a line, say so: the pictures wait for certain words. Send one long file, or one file per line named as below. Whoever builds it puts them in `voice/recorded/` and runs `lib/narrate.py` with `--recorded`.

1. Stop scrolling! Somebody made a beach.  `stop.wav`
2. One person. Fabien Weibel. First, there was another game. A much, much bigger one! Eight, nine months of work.  `big.wav`
3. It got too big. So Fabien threw out the plan! All of it. Except, the sand.  `throw.wav`
4. Now, sand needs water. And nobody sells water that moves sand. So Fabien read science papers, and built it. By hand!  `water.wav`
5. You make a castle. The sea eats it. That's it! That's the game.  `game.wav`
6. One week later? A hundred thousand copies. Sold!  `sold.wav`
7. So, your big game. The one you never finish. What's the sand in it? Find it. Throw out the rest.  `you.wav`
8. Go make your own!  `cry.wav`

## When each line starts (guide voice)
| Time | Line |
|---|---|
| 0:00.1 | Stop scrolling! Somebody made a beach. |
| 0:02.8 | One person. Fabien Weibel. First, there was another game. A much, much bigger one! Eight, nine months of work. |
| 0:09.2 | It got too big. So Fabien threw out the plan! All of it. Except, the sand. |
| 0:14.0 | Now, sand needs water. And nobody sells water that moves sand. So Fabien read science papers, and built it. By hand! |
| 0:21.4 | You make a castle. The sea eats it. That's it! That's the game. |
| 0:25.2 | One week later? A hundred thousand copies. Sold! |
| 0:28.3 | So, your big game. The one you never finish. What's the sand in it? Find it. Throw out the rest. |
| 0:34.7 | Go make your own! |

## The picture
Toko's own page, not a news desk: manga panels, focus lines, and words that land as they are said. One object per idea: one drop on the sand, a box of water that admits on its side that it does not move sand, a science paper folded into a boat, and the number 100,000 built of sand. It ends on Toko's cry, GO MAKE YOUR OWN.

## Post copy (draft)
- **Title:** `They threw out the plan and kept the sand`
- **Text:** One developer, one beach, 100,000 copies in a week. What is the sand in your big game? Sources below.

## To build
```
node lib/footage.mjs episodes/04-keep-the-sand
python lib/narrate.py episodes/04-keep-the-sand <model dir>                             # guide voice only
NODE_PATH=$(npm root -g) node lib/render.mjs episodes/04-keep-the-sand <out> --cues
python lib/mix.py episodes/04-keep-the-sand <out>                                       # voice + sounds
NODE_PATH=$(npm root -g) node lib/render.mjs episodes/04-keep-the-sand <out>
```
