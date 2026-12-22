# 03: Four numbers (91 s, with the host)

**Status: review cut, silent. Not for publishing.** A test of a longer bulletin: four stories, four colours, one number each. The host is on screen for 20 of 91 seconds (22%).

| Time | On screen | Voice (Toko records this) |
|---|---|---|
| 0:00 | HOST. Four stories. / **Four numbers.** | Four stories. Four numbers. |
| 0:03.0 | HOST. This was December / **in games.** | This was December in games. |
| 0:05.6 | HOST, $199 | The first one: a hundred and ninety-nine dollars. |
| 0:08.0 | This is the Playdate. / **It has a crank.** | This is the Playdate. Yes, that's a crank. |
| 0:11.2 | It was $229. / **Now it's $199.** | It cost 229 dollars. Now it's 199. |
| 0:15.4 | Why? A friend now / **builds and ships it.** | Why? Their friends at Teenage Engineering now build it and ship it. |
| 0:18.6 | The catch: 24 games / **in the box are now 8.** | The catch: it used to come with twenty-four games. Now it's eight. |
| 0:22.4 | Panic once hoped / **to sell 20,000.** | Panic once hoped to sell twenty thousand. |
| 0:24.8 | It has sold / **95,000.** | It's sold ninety-five. |
| 0:27.4 | HOST, 25 | The second one: twenty-five. |
| 0:29.8 | The PUBG creator's / **studio is bankrupt.** | The studio of PUBG's creator is bankrupt. |
| 0:33.2 | Its survival game / **didn't sell enough.** | Its survival game didn't sell enough. |
| 0:36.6 | 25 people / **lost their jobs.** | Twenty-five people lost their jobs. |
| 0:41.2 | The game is / **free to keep.** | They left the game free, for anyone to keep. |
| 0:43.8 | And left open, so / **players can change it.** | And open, so players can take it apart. |
| 0:46.8 | HOST, 0 | The third one: zero. |
| 0:49.2 | UFO 50 was made / **in GameMaker.** | UFO 50 was made in GameMaker. |
| 0:52.6 | From 1 January, the fee / **to sell is zero.** | From January first, with its new version, you pay nothing to sell your game. |
| 0:56.8 | But this month / **it laid people off.** | But this month, it laid people off. |
| 1:00.4 | How many? / **It hasn't said.** | How many? It hasn't said. |
| 1:03.8 | HOST, 100,000 | And the last one: a hundred thousand. |
| 1:06.2 | One developer. / **One beach.** | One developer. One beach. |
| 1:09.6 | You build it. / **The sea takes it.** | You build it. The sea takes it. |
| 1:12.8 | Two days: / **50,000 sold.** | Two days: fifty thousand sold. |
| 1:15.8 | One week: / **100,000.** | One week: a hundred thousand. |
| 1:19.0 | The developer? / **"just so grateful!"** | The developer? "just so grateful!" |
| 1:23.2 | HOST. Which number should / **we dig into?** | Which number should we dig into? |
| 1:28.0 | End card | |

**The pictures, all to scale:** 95 handhelds of a thousand each, 25 desk lamps, a zero painted one pixel at a time, ten sandcastles of ten thousand.

## The host
`lib/host.js` is the GameLabNews bot's **Faceted Anchor** (`sculpt_tests/anchor_c_scene.js`), rebuilt for the printed look: flat light, a lighter suit, an ink outline, no studio. The mouth runs on a syllable clock (`mouth()`). When the owner's recording exists, feed it the loudness of the voice instead.

## Post copy (draft)
- **Title:** `December in games, in four numbers`
- **Text:** $199, 25, zero and 100,000. A cheaper handheld, a closed studio, a free tool and a very good week at the beach. Sources below.

## To render
`node lib/footage.mjs episodes/03-four-numbers`, then `NODE_PATH=$(npm root -g) node lib/render.mjs episodes/03-four-numbers <out folder>`
