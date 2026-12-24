# The Game of Life 2.0: the plan

Written 2026-12-24 from the owner's answers the same day. It replaces the
Roadmap section of `README.md`. `EXPERIENCES.md` is still the bar for one piece.

## What the owner decided

| question | answer |
|---|---|
| What does "complete" mean? | **Endless and quiet.** One offering at a time, no ending. Complete means every piece is polished and new ones can always arrive. |
| The 11 tap-through stories | **One real action each**, and shorter texts. |
| Returning to a finished piece | **Yes, in an almanac** that holds only what you have finished. |
| The look | **Refine it, a 2.0 take.** Not a straight return to July, and not today's look as it is. |

## Where it stands

- Live release v40, module token 42. No game work since 2026-07-28. `main` and
  the live site hold the same game.
- 28 pieces: 17 stories, 7 games, 4 wisdom, all in Finnish, English and Japanese.
- Checked 2026-12-24 on current `main`: 167 smoke, 7 offline and both static gates pass.

### What is wrong

1. **The HUB button covers the game.** On a 390 px phone it sits over the first
   word of the title and the top left corner of every scene. Live now.
2. **Bright scenes burn out.** The curved screen pushes pale colours to white:
   the skies in `hanami`, `berry` and `forest`, and the heart of the cherry crown.
3. **The bottom third of a phone is empty** in a scene, while the picture sits
   at the very top. The owner asked in July for it just above the middle.
4. **Two art levels side by side.** Early scenes are flat blocks (`tern`,
   `hanami`, `maple`, `forest`), later ones are finely dithered (`whale`, `eel`,
   `ice`, `seam`).
5. **11 stories have no play in them.** In four (`dots`, `ice`, `whale`, `eel`)
   the closing choice also leads to the same text whichever you pick.
6. **Finished pieces come round again too early.** The draw only avoids what you
   played today, so tomorrow it can repeat one while others are still unseen.
7. **No CI job runs this game's gates.** They pass only because someone ran them.
8. **No sign of a player's reaction.** Notes are posted to the Sheet, but the
   browser cannot confirm that they arrive, and nobody has reported reading one.

## The work, in order

### Step 1. Repairs
*Built 2026-12-24 as v41 on the development branch. Not live until it is deployed.*
Move the HUB button clear of the title and the picture. Stop the bright scenes
burning out. Run the three gates in CI. Correct `CLAUDE.md`, which describes the
curved screen and the accent colour in two conflicting ways.
**Done when** the live phone view shows a clear title and scene, and CI is green.

> **2026-12-24: the owner approved the 2.0 look** ("This trailer and look upgrade is
> great. Keep old visuals and stories as reference or usable items but start working
> on 2.0"). Steps 2 to 5 below are replaced by [`ROADMAP_2.0.md`](ROADMAP_2.0.md).
> The 28 pieces of 1.0 stay as they are and are reached from the 2.0 almanac.

### Step 2. Choose the look
Three working studies of the same screens (front page, `hanami`, `whale`) on a phone:

- **A. Calmer terminal.** Today's idea, refined: gentler glass, true colours,
  green as the default, the picture just above the middle.
- **B. Window.** The picture runs edge to edge and much larger. The terminal
  survives only in the lettering and the one-line status.
- **C. Field notebook.** Dark paper, ink and one plant green. The furthest from today.

A is the recommendation: it refines what exists, as asked.

*2026-12-24: all three were built and shown. The owner answered "Show in a trailer.
Really make it 2.0". So B was taken further, as a proposal (`gameoflife/next/`):
five places redrawn to fill a tall phone screen (180x320), joined into one world,
each with its one real action. `next/index.html` plays it; `render.cjs` and
`sound.mjs` make the trailer from the same code. Nothing links to it yet, and the
28 pieces are unchanged. Open: the owner's yes, taller phones, and whether every
piece gets a full redraw.*
**Done when** the owner has picked one, or a mix.

### Step 3. Apply the look everywhere
Front page, scene, invitation, notes and almanac share one layout. Set-once
switches fold behind one quiet word. The flat early scenes are redrawn up to the
later level. `plate` keeps its original art, as the owner asked in July.
**Done when** all 28 opening screens sit side by side and look like one set.

### Step 4. One real action each
Build `tern` and `ice` first. The owner plays them on a phone before the rest follow.

| piece | the action | what the hand learns |
|---|---|---|
| `tern` | steer to stay in the wind; flapping against it tires the bird | distance is saved, not forced |
| `ice` | hold to drill, let go to read a layer | time has thickness |
| `hanami` | catch a petal, or let it go by | it matters because it falls |
| `berry` | pick berries, and choose when to stop | everyone's forest works because people stop |
| `maple` | drag through the year and watch one twig | nothing in the tree is ever idle |
| `plate` | hold still while the plate exposes; moving wipes the street away | only what stays is kept |
| `dots` | mark the four dots each night, then see your own marks as orbits | you find it by writing it down |
| `cloud` | step from hummock to hummock across the mire | the ground decides the route |
| `tether` | feed the fire and wet the sponge to hold height | flying is keeping a balance |
| `whale` | sink with the body and light what comes to feed | an ending feeds others |
| `eel` | follow the eel by touch until it leaves your reach | some things stay unknown |

Each opening text comes down to about 40 words. The four false choices either
lead somewhere different or go away.
**Done when** all 28 can be finished by hand on a phone and by keyboard.

### Step 5. Almanac and offering
- The almanac opens from one word on the front page, and only after the first
  finish. It holds a small picture and name of each finished piece, plus the
  invitations accepted. No totals, no gaps, no locks.
- The offering prefers pieces never met, then those met longest ago. It leans
  toward the season and hour: starlings at winter dusk, blueberries in July.

**Done when** nothing repeats before all 28 are met, and any finished piece is
two taps away.

### Step 6. Depth
- More invitations and poems. There are 11 outdoor prompts and two evening ones,
  so a regular visitor meets repeats within weeks.
- A quiet sound of its own for each place.
- A fact check of every text. Known suspects: Freud leaving marine biology "for
  good" after the eels (`eel`), and how firmly Hooper's rule is stated (`hedge`).
- A native read of the Finnish (owner) and the Japanese (reader found, for later).

### Step 7. People
Five people play for a week without help. Fix what they trip over, then release 2.0.

### After 2.0
New pieces arrive one at a time, action first. Waiting ideas: a tide and moon
toy, a mycelium maze.

## Rules that hold throughout
- One offering, no scores, no streaks, no nagging.
- It always ends by sending you outside, to something small and real.
- It works with no signal, in three languages, with a thumb.
- Unsigned by Toko, as `CLAUDE.md` records.

## Open for the owner
1. Is there a Sheet with notes from this game, and has anyone written one?
   *Owner, 2026-12-24: not known. Worth opening the Sheet once to look.*
2. Who can read the Japanese? *A reader exists; that read comes later (Step 6).*
