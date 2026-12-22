# 03: Four numbers (98 s, with the host)

**Status: review cut with a guide voice and sound. Not for publishing.** Waiting for the owner's own voice, the choice of host, and the facts marked `NOT READ` in `sources.md`.

## To record (owner)
Read the lines below in order, in one take or many. Leave about a second between lines. Change any wording that does not sound like you: **the picture is timed by the voice**, so a longer or shorter line is fine. Send the file as it is, with no noise removal.

1. Four stories. Four numbers.
2. This was December, in games.
3. First number: one ninety-nine.
4. This is the Playdate. A little yellow handheld, with a crank on the side.
5. It used to cost two hundred and twenty-nine dollars. Now it's one ninety-nine.
6. How? Their friends at Teenage Engineering now build it, and ship it.
7. There's a catch. It came with twenty-four games. Now you get eight.
8. When it launched, its makers hoped to sell twenty thousand.
9. They've sold ninety-five thousand.
10. Second number: twenty-five.
11. The studio of PUBG's creator is bankrupt.
12. Its survival game didn't sell enough.
13. Twenty-five people lost their jobs.
14. The game is still there. It's free, and yours to keep.
15. And they left it open, so players can take it apart.
16. Third number: zero.
17. UFO fifty was made with a tool called GameMaker.
18. From January first, its new version won't charge you to sell your game.
19. But this month, GameMaker also laid people off.
20. How many? It hasn't said.
21. Last number: one hundred thousand.
22. This is Sandcastle. One developer. One beach.
23. You build it. The sea takes it.
24. It sold fifty thousand, in two days.
25. And a hundred thousand, in a week.
26. The developer wrote: just so grateful.
27. So. Which number should we dig into?

## What is on screen when
| Time | On screen | Guide voice |
|---|---|---|
| 0:00.0 | HOST. Four stories. / **Four numbers.** | Four stories. Four numbers. |
| 0:02.9 | HOST. This was December / **in games.** | This was December, in games. |
| 0:05.2 | HOST. The first one: / **199 dollars.** | First number: one ninety-nine. |
| 0:07.8 | This is the Playdate. / **It has a crank.** | This is the Playdate. A little yellow handheld, with a crank on the side. |
| 0:12.6 | It was $229. / **Now it’s $199.** | It used to cost two hundred and twenty-nine dollars. Now it's one ninety-nine. |
| 0:18.2 | Why? A friend now / **builds and ships it.** | How? Their friends at Teenage Engineering now build it, and ship it. |
| 0:22.6 | The catch: 24 games / **in the box are now 8.** | There's a catch. It came with twenty-four games. Now you get eight. |
| 0:27.1 | Panic once hoped / **to sell 20,000.** | When it launched, its makers hoped to sell twenty thousand. |
| 0:31.0 | It has sold / **95,000.** | They've sold ninety-five thousand. |
| 0:34.0 | HOST. The second one: / **25.** | Second number: twenty-five. |
| 0:36.5 | The PUBG creator’s / **studio is bankrupt.** | The studio of PUBG's creator is bankrupt. |
| 0:39.4 | Its survival game / **didn’t sell enough.** | Its survival game didn't sell enough. |
| 0:42.2 | 25 people / **lost their jobs.** | Twenty-five people lost their jobs. |
| 0:48.4 | The game is / **free to keep.** | The game is still there. It's free, and yours to keep. |
| 0:52.1 | And left open, so / **players can change it.** | And they left it open, so players can take it apart. |
| 0:55.5 | HOST. The third one: / **zero.** | Third number: zero. |
| 0:57.9 | UFO 50 was made / **in GameMaker.** | UFO fifty was made with a tool called GameMaker. |
| 1:01.9 | From 1 January, the fee / **to sell is zero.** | From January first, its new version won't charge you to sell your game. |
| 1:06.7 | But this month / **it laid people off.** | But this month, GameMaker also laid people off. |
| 1:10.4 | How many? / **It hasn’t said.** | How many? It hasn't said. |
| 1:12.9 | HOST. And the last one: / **100,000.** | Last number: one hundred thousand. |
| 1:15.8 | One developer. / **One beach.** | This is Sandcastle. One developer. One beach. |
| 1:19.2 | You build it. / **The sea takes it.** | You build it. The sea takes it. |
| 1:22.4 | Two days: / **50,000 sold.** | It sold fifty thousand, in two days. |
| 1:25.2 | One week: / **100,000.** | And a hundred thousand, in a week. |
| 1:28.0 | The developer? / **“just so grateful!”** | The developer wrote: just so grateful. |
| 1:31.6 | HOST. Which number should / **we dig into?** | So. Which number should we dig into? |
| 1:35.0 | End card | |

**The pictures, all to scale:** 95 handhelds of a thousand each, 25 desk lamps, a zero painted one pixel at a time, ten sandcastles of ten thousand.

## The host (two in test, 22 Dec)
| | Design | Command |
|---|---|---|
| **A** | `anchor2`: the owner's likeness, from the owner's two public speaker photos and at the owner's request. Large square-ish glasses (owner's note) | default |
| **B** | `mask`: Toko in the same suit. Talking opens the two mouth curves apart; nothing is added to the traced face | `--host mask` |
| | Also there: `ink` (A printed in one ink, halftone), `head` (A's head alone, very large), `anchor` (the first version) | `--host ink` |

The host now holds the number up in both hands. **Toko's face is always a smile.** Keep Toko off screen while a sad story is told, as this cut does.

## To build
```
node lib/footage.mjs episodes/03-four-numbers
python lib/guide-voice.py episodes/03-four-numbers <model dir>     # guide voice only; how to get the model is in the file
NODE_PATH=$(npm root -g) node lib/render.mjs episodes/03-four-numbers <out> --cues
python lib/mix.py episodes/03-four-numbers <out>                    # voice + real recorded sounds -> <out>/mix.wav
NODE_PATH=$(npm root -g) node lib/render.mjs episodes/03-four-numbers <out>
```

## Post copy (draft)
- **Title:** `December in games, in four numbers`
- **Text:** $199, 25, zero and 100,000. A cheaper handheld, a closed studio, a free tool and a very good week at the beach. Sources below.
