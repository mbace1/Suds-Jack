# 01: So they dug (49.6 s)

**Status: review cut, silent. Not for publishing.** Waiting for the owner's OK on the picture and script, for a voice, and for the sources to be read.

| Time | On screen | Voice (105 words) |
|---|---|---|
| 0:00 | Six years. $5 million. / **One shot.** | Six years. Five million dollars. One shot. |
| 0:03.6 | The Shovel Knight team / **starts digging.** | Yacht Club Games made Shovel Knight. Then they bet the studio on a mouse with a whip. |
| 0:07.4 | Fans put in / **$1.2 million.** | Twenty-one thousand fans chipped in. |
| 0:11.6 | The studio splits / **into two teams.** | The studio split in two, to make two games at once. |
| 0:14.6 | In 2024, one game / **has to stop.** | It didn't work. One game was paused. People were let go. |
| 0:17.1 | "It's make-or-break / **for sure."** | The boss, Sean Velasco, said it out loud: make or break. |
| 0:21.5 | Then he says / **what's enough.** | A hundred thousand sales? Not so good. Two hundred? Great. Five hundred? Golden. |
| 0:25.0 | 29 May 2026. / **It's out.** | In May, it came out. |
| 0:27.5 | Three days: / **300,000.** | Three days: three hundred thousand. |
| 0:32.3 | Eleven days: / **500,000.** | Eleven days: golden. |
| 0:36.4 | 10 December: / **Best Independent Game.** | This month, it won best independent game of the year. |
| 0:42.0 | His own goal? / **One million.** | His own goal? A million. Keep digging. |
| 0:46.6 | End card | |

"A mouse with a whip" is the game's hero, Mina. The store page confirms the whip and the burrowing.

## Pictures (v2, 22 Dec)
The digging is drawn; the game is real footage from the studio's official Steam trailers. It fills the picture at 0:00, 0:03.6, 0:07.4, 0:25.0 and 0:36.4, and shows inside the hole from 0:27.5 and again from 0:43.9. "FOOTAGE: YACHT CLUB GAMES" is on screen whenever it is.

The footage is not in this folder, because the repo is public. Fetch it, then render:

```
node lib/footage.mjs episodes/01-so-they-dug
NODE_PATH=$(npm root -g) node lib/render.mjs episodes/01-so-they-dug <out folder>
```

**The review cut is not here either.** It has the footage in it, so it goes straight to the owner.

## Post copy (draft)
- **Title:** `The Shovel Knight studio had one shot left`
- **Text:** Six years, $5 million, one paused game. Sean Velasco said 500,000 sales of Mina the Hollower would be "golden". It took eleven days, and this month it won Best Independent Game. Sources in the description.

## To change the timing for a voice
Move the times in `SAY` (words), `REEL` (footage) and `DIG` (strikes) in `film.js` together. The camera's look ahead (21.5), step back (36.4) and jump (42) are in `camera`.
