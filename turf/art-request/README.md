# TURF: the drawings that make the fighters move

**For GPT**, either in ChatGPT with somebody pasting, or as Codex in this
repository. You need nothing but this folder.

TURF is a tactics game in 2D pixel art. Everybody on the owner's casting sheets
is drawn. **What is on order now is one person: The Conductor, the boss.** Seven
pictures: first who they are, then, after a yes from the owner, them walking,
attacking and falling. [Start here](people/conductor.md).

**New since batch 2: the game shows every drawing about four times larger.** A
person used to be 58 pixels tall on the board and is now 232, close to the size
you draw them. Faces, hands and weapons can all be seen. A smudged face or a
half-drawn hand that used to pass now has to be drawn again.

**The Conductor is new**, so there is no picture of them to copy yet. Their first
picture makes one. Everything else on this page is the same as before.

Every picture after that is one person doing one thing, seen from one side, in four
drawings. For most people that is six pictures: **walking, attacking, falling**,
each from the **front** and from **behind**. The game flips them, and that
covers all four directions on the board.

<img src="people/reed.png" width="300"> <img src="guides/knife-strike-front.png" width="238"> <img src="guides/knife-strike-back.png" width="238">

*Left: who to draw. Right: what they do. The dummy gives the pose and the
direction; the person gives everything else.*

## How to do it in ChatGPT

1. Open the person's page from the list below, and start a new chat for them.
2. For each picture, attach the **person** first and the **pose guide** second.
3. Paste the words from the page. Do not shorten them.
4. Compare the result with the guide, using the list under "What to look for".
5. If one figure is wrong, do not start again. Reply: *"Keep the picture exactly
   as it is, and redraw only the figure at the bottom left, in the pose the
   guide shows there."*
6. Save it under the name shown on the page and upload it to this branch.

## How to do it in Codex

1. Work on this pull request's branch. Read a person's page in `people/`, and
   use the two images with an image tool that accepts reference images. Never
   work from words alone: that invents a new person.
2. Save to `turf/art-request/delivered/<person>/<name>.png`.
3. Check and cut: `python3 turf/tools/clips/intake.py <person>`. A `REDO` names
   the figure, the reason and the words to send back. Repeat until it says `OK`.
4. Put it in the game: `python3 turf/tools/clips/pack.py <person> --check look.png`.
   **Open `look.png` and look at it.** The checker cannot judge a face.
5. Delete that person's folder in `delivered/`: the cut drawings in
   `turf/art-src/sprites/cast/drawn/` are the ones to keep. Commit those and
   `turf/art-src/sprites/bodies/<person>.webp` and `bodies/heads.json`, one commit
   per person. Run `node turf/test/smoke.mjs` before each commit.

The tools need Python 3 with `numpy`, `scipy` and `Pillow`, nothing else.

## What to do, in order

<!-- list -->
### Batch 6: The Conductor, our boss (7 pictures)

They run the last train and are the last fight of the night. Today they are another fighter drawn bigger. **Do the first picture alone and wait for a yes from the owner**: the other six are copied from it.

| Person | Holds | Pictures |
|---|---|---|
| [The Conductor](people/conductor.md) | hammer | the person first, then all six |
<!-- /list -->

## Six concept pictures, whenever you like

[`concepts/README.md`](concepts/README.md) asks for six pictures of where the game
could go next: Kallio with its tram, Naples, Osaka, a crew that holds a city, a
job that is not a fight, and home. They wait for nothing and hold nothing up.

## What to look for

**The person**
- The same face, hair, clothes and colours in all four figures, and the same as
  the first picture.
- The weapon is in the hand in all four figures.

**The direction**
- Front pictures turn to the **lower right**. Back pictures turn to the
  **upper right**. These are the board's own diagonals.
- Never flat to the left or right, like a side-scrolling game.

**The movement**
- Walking: the **orange** leg leads in the top left, the **blue** leg leads in
  the bottom left. If the same leg leads twice, the person limps.
- Attacking: the top right is the hit. It should be the biggest and clearest
  pose of the four.
- Falling: the last figure lies flat and is wider than it is tall.

**The picture**
- 1024 x 1024, flat magenta, four separate figures at one size.
- No numbers, words, floor, shadow, blood, motion trails or flashes. The game
  adds its own shadow, sparks and flashes.

An earlier sheet shows what to avoid:
[`casting-sheet-run-cycle.png`](../references/casting-sheet-run-cycle.png). It
has numbers and floor shadows, and the first four steps are nearly the same
drawing.

## What we are aiming for

- **Metal Slug Tactics for the blows.** Hold the wind-up, land the hit in one
  strong drawing, come back slowly. The game does the timing; the drawing has to
  give it a wind-up and a hit that look nothing alike.
- **Final Fantasy Tactics for walking.** Four clear steps, two drawn sides, and
  the other two flipped.
- **TURF's own people and mood.** Worn clothes, muted colours, 1990s Nordic
  streets; the boss belongs to a 1990s New York night train. Borrow how those games move, never what they look like.

On the board a person is 232 pixels tall. The outline still comes first, and
after it the face, the hands and the weapon.

## Not in this request

Vex and batches 1 to 5 are finished, and Leopard has enough. Blade, Niner, Wrench, Blunt, Shooter and
Close are not on the owner's casting sheets, so nobody has decided how they look
from behind; in the game they wear other people's drawings. Weapons, new rivals and a second boss wait for the owner to play. Scenery comes later. Do not change the game's code, numbers or sizes.

*The lists, the pages in `people/` and the guides are written by
`turf/tools/clips/request.py`. Change a description there and run it again.*
