# 01: So they dug (46 s, no host, narration)

**Status: review cut with a guide voice and sound. Not for publishing. Waiting for the owner's OK, the owner's own voice, and the facts marked NOT READ in sources.md.**

## To record
Read the lines in order, in one take or many. Leave about a second between them, and change any wording that does not sound like you. **The film is cut to the voice, word by word**, so it follows your pace. If you change a line, say so: the pictures wait for certain words. Send one long file, or one file per line named as below. Whoever builds it puts them in `voice/recorded/` and runs `lib/narrate.py` with `--recorded`.

1. Yacht Club Games made Shovel Knight. And then they bet the studio on a mouse. Six years. Five million dollars. One shot.  `bet.wav`
2. Fans chipped in more than a million. The studio split in two, to make two games at once. And it didn't work. One game was paused, and people lost their jobs.  `fans.wav`
3. Before launch, Sean Velasco said out loud what would save them. A hundred thousand copies? Not so good. Two hundred? Really, really great. Five hundred thousand? Golden.  `line.wav`
4. In May, Mina the Hollower came out. Three days: three hundred thousand. Eleven days? Golden.  `launch.wav`
5. This month, it won best independent game of the year. And the next number is a million. So, they keep digging.  `end.wav`

## When each line starts (guide voice)
| Time | Line |
|---|---|
| 0:00.1 | Yacht Club Games made Shovel Knight. And then they bet the studio on a mouse. Six years. Five million dollars. One shot. |
| 0:08.0 | Fans chipped in more than a million. The studio split in two, to make two games at once. And it didn't work. One game was paused, and people lost their jobs. |
| 0:18.0 | Before launch, Sean Velasco said out loud what would save them. A hundred thousand copies? Not so good. Two hundred? Really, really great. Five hundred thousand? Golden. |
| 0:28.5 | In May, Mina the Hollower came out. Three days: three hundred thousand. Eleven days? Golden. |
| 0:35.7 | This month, it won best independent game of the year. And the next number is a million. So, they keep digging. |

## The picture
A shovel digs from the surface to 500,000 sales. Past the launch, depth is copies sold, to scale, and the game plays inside the hole.

## Post copy (draft)
- **Title:** `The Shovel Knight studio had one shot left`
- **Text:** Six years, $5 million, one paused game. Sean Velasco said 500,000 sales of Mina the Hollower would be "golden". It took eleven days, and this month it won Best Independent Game. Sources below.

## To build
```
node lib/footage.mjs episodes/01-so-they-dug
python lib/narrate.py episodes/01-so-they-dug <model dir>                             # guide voice only
NODE_PATH=$(npm root -g) node lib/render.mjs episodes/01-so-they-dug <out> --cues
python lib/mix.py episodes/01-so-they-dug <out>                                       # voice + sounds
NODE_PATH=$(npm root -g) node lib/render.mjs episodes/01-so-they-dug <out>
```
