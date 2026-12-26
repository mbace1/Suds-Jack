# 02: The queue (52 s, no host, narration)

**Status: review cut with a guide voice and sound. Not for publishing. Waiting for the owner's OK, the owner's own voice, and the facts marked NOT READ in sources.md.**

## To record
Read the lines in order, in one take or many. Leave about a second between them, and change any wording that does not sound like you. **The film is cut to the voice, word by word**, so it follows your pace. If you change a line, say so: the pictures wait for certain words. Send one long file, or one file per line named as below. Whoever builds it puts them in `voice/recorded/` and runs `lib/narrate.py` with `--recorded`.

1. Four years. That's how long it took to make Food Devils. On October twelfth, the studio sent it to Steam, for a routine check. Three to five days, it says.  `four.wav`
2. Five days go by. Ten. Twenty. Launch day comes, and the game is still in the queue. The studio's guess? Steam is flooded with games made by AI.  `days.wav`
3. Three weeks late, it's finally out. And hardly anyone sees it. By the studio's own count, almost ninety-nine percent of its front page views were gone.  `out.wav`
4. Now they owe more than eighty thousand dollars. And the director wrote this: I'm now selling my house. To pay the team.  `debt.wav`
5. Has Valve answered? Not in public, as far as we can find. It did cancel its next demo festival. Too many games.  `valve.wav`
6. And the studio? Last Friday, they shipped the next update. And then, they took a little break.  `end.wav`

## When each line starts (guide voice)
| Time | Line |
|---|---|
| 0:00.1 | Four years. That's how long it took to make Food Devils. On October twelfth, the studio sent it to Steam, for a routine check. Three to five days, it says. |
| 0:09.7 | Five days go by. Ten. Twenty. Launch day comes, and the game is still in the queue. The studio's guess? Steam is flooded with games made by AI. |
| 0:20.0 | Three weeks late, it's finally out. And hardly anyone sees it. By the studio's own count, almost ninety-nine percent of its front page views were gone. |
| 0:29.3 | Now they owe more than eighty thousand dollars. And the director wrote this: I'm now selling my house. To pay the team. |
| 0:37.1 | Has Valve answered? Not in public, as far as we can find. It did cancel its next demo festival. Too many games. |
| 0:44.2 | And the studio? Last Friday, they shipped the next update. And then, they took a little break. |

## The picture
The game plays, and every day of waiting pins an order ticket over it, on a real calendar. Later 83 of 84 tiles go dark, which is 98.8% to scale.

## Post copy (draft)
- **Title:** `Steam said 5 days. It took over a month.`
- **Text:** Food Devils took four years to make. Then it sat in Steam's review queue past its own launch day. The studio says it is over $80,000 in debt. Sources below.

## To build
```
node lib/footage.mjs episodes/02-the-queue
python lib/narrate.py episodes/02-the-queue <model dir>                             # guide voice only
NODE_PATH=$(npm root -g) node lib/render.mjs episodes/02-the-queue <out> --cues
python lib/mix.py episodes/02-the-queue <out>                                       # voice + sounds
NODE_PATH=$(npm root -g) node lib/render.mjs episodes/02-the-queue <out>
```
