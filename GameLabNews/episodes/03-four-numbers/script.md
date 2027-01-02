# 03: Four numbers (87 s, with the anchor)

**Status: review cut with a guide voice and sound. Not for publishing. Waiting for the owner's OK, the owner's own voice, and the facts marked NOT READ in sources.md.**

## To record
Read the lines in order, in one take or many. Leave about a second between them, and change any wording that does not sound like you. **The film is cut to the voice, word by word**, so it follows your pace. If you change a line, say so: the pictures wait for certain words. Send one long file, or one file per line named as below. Whoever builds it puts them in `voice/recorded/` and runs `lib/narrate.py` with `--recorded`.

1. Four numbers explain December in games. One ninety-nine. Twenty-five. Zero. And, a hundred thousand.  `open.wav`
2. A hundred and ninety-nine dollars is what a Playdate costs now. You know, the tiny yellow one, with the crank. It was two twenty-nine! When did you last see a console get cheaper?  `price.wav`
3. Two things made that happen. Their friends at Teenage Engineering build it now. And you get fewer games in the box: eight, not twenty-four. Still, they once hoped to sell twenty thousand of these. They're at ninety-five.  `price2.wav`
4. Twenty-five is how many people were left at the studio of PUBG's creator, when it went bankrupt. Their survival game just didn't sell.  `studio.wav`
5. But before the lights went out, they did something kind. They made that game free, and they left the files open, so players can keep building it.  `studio2.wav`
6. Zero is what GameMaker will charge you to sell a game, starting January first. That's the tool behind UFO fifty. It's for the new version, and not for consoles, but still. Zero!  `engine.wav`
7. And, in the very same month, they laid people off. How many? They haven't said.  `engine2.wav`
8. And a hundred thousand is how many people bought a sandcastle. One developer. One beach. And a tide that wrecks everything you build.  `beach.wav`
9. Fifty thousand in two days. A hundred thousand in one week. And the developer's reaction? Quote: just so grateful.  `beach2.wav`
10. So. Which number do you want the whole story on?  `close.wav`

## When each line starts (guide voice)
| Time | Line |
|---|---|
| 0:00.1 | Four numbers explain December in games. One ninety-nine. Twenty-five. Zero. And, a hundred thousand. |
| 0:07.0 | A hundred and ninety-nine dollars is what a Playdate costs now. You know, the tiny yellow one, with the crank. It was two twenty-nine! When did you last see a console get cheaper? |
| 0:18.5 | Two things made that happen. Their friends at Teenage Engineering build it now. And you get fewer games in the box: eight, not twenty-four. Still, they once hoped to sell twenty thousand of these. They're at ninety-five. |
| 0:31.2 | Twenty-five is how many people were left at the studio of PUBG's creator, when it went bankrupt. Their survival game just didn't sell. |
| 0:40.0 | But before the lights went out, they did something kind. They made that game free, and they left the files open, so players can keep building it. |
| 0:48.1 | Zero is what GameMaker will charge you to sell a game, starting January first. That's the tool behind UFO fifty. It's for the new version, and not for consoles, but still. Zero! |
| 1:00.0 | And, in the very same month, they laid people off. How many? They haven't said. |
| 1:05.7 | And a hundred thousand is how many people bought a sandcastle. One developer. One beach. And a tide that wrecks everything you build. |
| 1:14.0 | Fifty thousand in two days. A hundred thousand in one week. And the developer's reaction? Quote: just so grateful. |
| 1:21.3 | So. Which number do you want the whole story on? |

## The picture
The anchor is printed in one ink, and the big square glasses are screens: the picture goes through a glass into each story. One object per story, built in 3D and printed: a handheld whose crank winds the price down, a tape measure pulled past the hope to 95,000, a desk lamp with the game playing in its light until somebody turns it off, a till that rings up nothing, an empty office chair, and a sandcastle of two equal storeys, 50,000 copies each. The tape and the castle are to scale.

## Post copy (draft)
- **Title:** `December in games, in four numbers`
- **Text:** $199, 25, zero and 100,000. A cheaper handheld, a closed studio, a free tool and a very good week at the beach. Sources below.

## To build
```
node lib/footage.mjs episodes/03-four-numbers
python lib/narrate.py episodes/03-four-numbers <model dir>                             # guide voice only
NODE_PATH=$(npm root -g) node lib/render.mjs episodes/03-four-numbers <out> --cues
python lib/mix.py episodes/03-four-numbers <out>                                       # voice + sounds
NODE_PATH=$(npm root -g) node lib/render.mjs episodes/03-four-numbers <out>
```
