# TURF — Version Log

<!-- Same rules as toko-drop/VERSIONS.md:
  - Add a new ## vN entry at the top for every commit that touches game files.
  - Stage this file alongside your changes.
  - The number here is the public release number; the ?v=N token in index.html
    is a separate counter that tracks module-graph changes.
  - scripts/versions.mjs reads the top entry to show the version on the arcade.
-->

> **Renumbered, and this is the FOURTH collision in this log.** These three were
> written as v35-v37 on `claude/nano-banana-meshy-access-1vd01l`, which forked at
> v34. `main` had meanwhile taken v35 (the briefing), v36 (the control pass) and
> v37 (the owner's twenty-six cast plates) from another lane, so they are v38-v40
> here. The two lineages never touched the same FEATURE — that one is UI and art,
> this one is engine and rendering, and the merge was three conflicts, one of them
> only because `index.html` had gone CRLF. But both wrote the same headings. Eeri's
> rule, again: **fetch and read the other lineage's log before writing a heading**,
> and "the other lineage" includes the deployed tree.

## v67 — jackets, and forty floors up

**A new place: the top of a half-built skyscraper.** Two open holes with one
girder across each, no rail on one side, and a steel beam on a crane that swings
along the front row every second round. It is the second stop on a night, taking
turns with the sewer.

- **The beam says so first.** The bar counts it down, its row lights up the round
  it is due, and what it would do to your people is in their numbers. It takes its
  row and nobody else, three tiles along, and the row ends in the open air.
- **Jackets.** One each, off the rail in the house, for one night. A jacket brings
  one skill, decides which two lines they learn from, and is good for one thing and
  bad for another. Three to start with, one more for every night, six in all. What
  they learn is theirs; the jacket's own skill goes back on the rail.
- On a pad, **square** on the house screen: a jacket for somebody going out, as
  before teaching for somebody staying in.

Mended on the way:

- **The landing shown could be wrong** when the step to your spot picked up another
  weapon: the board drew the push of the one you had been holding.
- **Auto never used a skill in New York.** It weighs them against a plain blow now.
  With that the bot wins the last train 92% of the time where it won 47%, so every
  difficulty number for New York up to v66 was measured by somebody ignoring half
  of their kit. The fights were not made harder here; v70 is the balance pass.
- **The row of cards ran off both edges** of a phone or a tablet held sideways once
  somebody had four skills.

Measured (20 houses, 8 nights, fights won a night, first half / second half):
nobody in a jacket 2.8 / 3.0, jackets handed out blindly 2.5 / 3.1. The first draft
had only prices and read 1.7 / 2.2, a trap rather than a choice. Patched denim is
still the weakest (2.3 / 2.2). High steel: the bot wins it about as often as the
sewer. Not played on a real DualSense.

## v66 — bringing somebody up

Two people who stay in for the night bring up a newcomer, who is ready when the
others get home. The first gives their gift and what they hold, the second their
problem, and each the last skill they learned that those hands can use.

- **You see exactly who you will get before you go out**, and one button swaps
  who gives what. The game keeps to it, down to the face.
- **People who are done with going out have something to do.** A good fighter's
  three nights end; what they learned does not.
- Everybody can bring up two people, ever, so one lucky pair is not the answer.
- On the pad, square on a face says "stay in and teach".
- **Fixed:** after a lost night the screen never said who was hurt, who was lost,
  who had healed or who had knocked. It does now.

Measured over 30 houses of 8 nights: in v65 a house faded, 1.92 fights won a night
in the first half and 1.55 in the second. With somebody being brought up every
night it holds, 1.91 and 1.93, and strangers at the door fall from 5.8 to 2.6. The
first two nights are identical either way, as they must be. Night five is no
longer the pit it was (7% won, now 17%). `node test/house.mjs --nobody-teaches`
is the other column.

## v65 — the house

First of six versions about the people rather than the fight (`NEXT_SIX.md`).
Between nights you are home, on one wide screen: everybody's face on the left,
the one you are on in full on the right. The stick walks the faces, cross sends
somebody out or keeps them in, triangle goes, circle goes back.

- **Three nights in anybody.** After that they stay in.
- **What a night taught them, they keep**: their skills, and two more health for
  each night behind them. Your best fighter is always close to their last night.
- **A scar comes home with them**, and only a night in mends one. So the choice
  is who rests.
- **Going down twice in one night is the end of somebody.** Their face goes on
  the wall, with where it happened.
- **Fewer than three to send, and somebody knocks**: a new name, a drawn body
  nobody at home is wearing, a gift, a problem and two skills they can use.
- Whoever you had met before this lives in the house already.
- Found in review before it went out: the old blocks started with a crew that
  could not stand after a New York night, a skill picked after the last fight was
  forgotten, and somebody met that night did not keep their scar.

Measured (`node turf/test/house.mjs --houses 40`, a bot playing eight nights in a
row). With scars that never healed, a house won 2.2 fights on its first night and
0.8 by its fourth, and stayed there. With both rules above it holds: 1.9 fights a
night over the first four nights, 1.7 over the next four. A bot, so a person
should do better. Open: night five dips, because the second three regulars are
weaker than the first. The old blocks and Piritori know nothing about any of it.

## v64 — the Conductor has a body

The boss of the last train was Cleaver drawn bigger. They are their own person
now: cap, long torn coat, red scarf, and 24 drawings of walking, striking and
falling, seen from the front and from behind. The owner chose a railway hammer
over the fire axe, so they carry one. It hits exactly as the axe did, so the
fight is no harder and no easier. The axe is still in the game (Beard has it).

- Their health bar, marks and the place you tap now sit where a big person's
  head is. They were placed for a normal one, and the bar covered their face.
- The navy coat is lifted (`LIFT` in `tools/clips/pack.py`) so it holds at night.

## v63 — what the review found in v62

- **Roll works.** Choosing it threw an error before its preview was drawn.
- **A rival's weapon does what it says.** An Uzi in a rival's hands fired once and
  nunchucks hit once; yours did four and two. Both sides now share `resolveBlows`,
  and the red numbers count all of it.
- **Three rivals are easier to put down for it.** Milo 13 to 9 and Sable 7 to 5 in
  the sewer, Tanner 7 to 5 on the last train out. Bot wins over 60 seeds, before
  and after: sewer 80 and 87%, last train 43 and 47%, the Conductor 42 and 45%.
  Without that change the sewer fell to 43% and the Conductor to 30%.
- **Nobody swings on after a counter has put them down** (Cleave).
- **The route drawn is one they could walk.** `walkPath` knew cover and people but
  not gaps, heights and ladders, so it drew people across the drop.
- The browser test ends the round with the real button.

## v62 — the board says it plainly

Owner: *"The yellow dotted lines don't work, create a much more robust visual
layer for communication."* Every dashed line and hairline on the board is gone.
`js/signs.js` draws what replaced them, and `js/render.js` no longer draws a mark
of its own.

- **A colour means one thing.** Blue is where yours can stand, gold is what you
  are about to do, red is what a rival is about to do, white is what the place is
  about to do (water, low bridge, moving cover), green is the way out.
- **Three places.** On the ground, solid tiles and a wide band along the route
  somebody will really walk. In the air, one fat arrow for a blow or a shove.
  Over the head, a label with a tail: the odds, the damage, KO, a rival's weapon.
- **Labels never cover each other.** `settle` puts them down in order of how much
  they matter and moves the later one, and keeps off other people's health bars.
- **The picture steps back.** The city outside the floor is darkened, the floor a
  little, the people not at all.
- Picking somebody up brings what is aimed at them forward and lets the rest fade;
  holding a plan fades the rest further. Nothing is hidden.
- The menu has a key, drawn by the same code as the board.
- No rule moved.

## v61 — end of the line

The last of the ten in `NEXT_TEN.md`. v52 to v61 were built together and ship
together; each has its own entry because each is its own thing to like or cut.

- **The Conductor**, the first boss, on the last train: 44 health, a head taller
  than anybody. He cannot be put off his own train while he is above half health,
  and every third round he pulls the brake and everybody on a roof slides.
- Win rates with the bot, each fight cold: rooftops 100%, sewer 78%, last train
  43%, the Conductor 48%. A whole night, with gifts, scars and keepsakes, about
  28%. The bot does not aim or roll. No person has played it yet.
- Fixed on the way: cover that slid left the old lines of sight behind for a
  moment, so a warning could name the wrong tile; nunchucks threw people away
  before their second hit; the picture's edge could show under a board.
- Gates: `test/newyork.mjs` (23 checks, every fight, forty whole nights) and
  `test/newyork.cjs` (a stubbed DualSense, and a finger on a phone held sideways).
  The seven old fights read exactly what they read before.

## v60 — who they are

- Nine people, each with **one gift, one problem and a weapon of their own**. Pick
  three before the night. You start with three; the rest turn up as you win.
- **Going down leaves a scar** for the rest of the night. Going down twice puts
  you out of it, and somebody else you know steps in.
- After each fight you take **one keepsake** out of three, for the person it suits.
- What somebody is holding when a fight ends, they still hold in the next.

## v59 — the night is the run, and the crew can do it too

- The run is four fights in New York. The seven old blocks are behind a button on
  the title (`?run=old`).
- **Habits know passing.** Do it by hand and you can teach it.

## v58 — off a tape

- Words land with the blows and get louder down a chain. Bodies spin, fall and are
  gone over the edge.
- An optional tape look (scanlines, colour bleed, tracking) and a tape label
  before each fight. Both in the menu.
- Music for the first time: a small synth band, one tune a place, made in code.

## v57 — cover that does something

- Stand against something and a gun has less of you: half behind low things, most
  behind tall ones, nothing from the side. Blue shields show which.
- **Cover that moves**: a mover shifts one step at the end of every round and shows
  the next step. Rafts in the sewer, freight on the train.

## v56 — the armoury, and the duel

- Twelve new weapons beside the bat, shotgun and bottle that were here: sword,
  machete, fire axe, crowbar, nunchucks, chain, throwing stars, throwing knives,
  revolver, Uzi, sawn-off and crossbow. Each is good at one thing. They lie about to be picked up,
  and you see what everybody holds.
- **Chances, out loud.** They can slip a blow (8%) and hit back when you miss (30%).
  The panel says both before you commit.
- **Aim** (triangle): body, legs (slower), hands (they drop it), head (double, much
  harder). **Roll**: two tiles past anybody instead of a blow, and very hard to hit.

## v55 — the sewer

- Green water that carries whoever is in it three tiles a round, off the end.

## v54 — the last train

- The roof of an elevated train with the city going past. **A low bridge every
  third round**, counted down: be off the high roofs or be hit by it. Ladders.

## v53 — pass him on

- **Knock a rival into one of yours and they hit them on, for free, harder each
  time.** The whole route, each hit and where they end up is drawn before you
  commit; square changes the way they go.

## v52 — rooftops

- Owner: *"some turtles and streets of rage retro videos with cool look"*. The mood
  of that, with nobody else's characters or names. 90s New York at night.
- Heights, gaps, planks and edges. One blow leaves a rival hanging on; a second
  hit, or a pass, sends them over. Eleven floors.

## v51 — your crew learns from you

Step one of `CONCEPT.md`, in The Yard only. Owner: *"Yes, start on habits and
auto battle in The Yard"*, and *"Design for landscape view with dual sense
support"*.

- **Habits** (`js/habits.js`, pure). Six sentences, *when this, do that*: shove
  them into it, save a friend, get out alive, let them come, take a run, finish
  it. Each is recognised in what the player does BY HAND. After the fight one is
  offered to the person who did it; three to a page, newest first, the first that
  applies is what they do. Pages are kept for good (`turf.notebook`).
- **Play, Call, Watch** (`js/crew.js`), one button over End turn, a short press of
  Create, or C. Call asks for one shout a round: Push, Hold, Get out, That one.
  Watch needs nothing. Every order they give is first shown as a plan like the
  player's own, with its reason and its cost, then done; a touch on the board, R2
  or a portrait takes over mid-turn and leaves that plan in your hands.
- **More nights.** Measured first, and the finding shaped the version: a crew
  with an EMPTY page wins The Yard 100% of the time once it steps up before it
  swings, so nothing taught could show there. So a win offers the same block
  again with two more rivals a night, up to six. Over the starts round the start,
  nights 2, 3 and 4: nobody taught 65/50/22%; wait, hurt and run 100/100/89%;
  wait, shove and finish 100/67/50%. Night 6 is 11% for the best of them.
  Levels start over each night; pages do not.
- **Cut on the numbers**: *hit whoever is already hurt* (72/20/4%, WORSE than an
  empty page: they walk past a kill to reach somebody wounded) and *strike from
  cover* (83/50/9%). A lesson the player gives in good faith must not be a trap.
- **Landscape and the pad first**: the result screen is one screen in landscape
  (what they know on the left, what you choose on the right), and on a television
  everything on the glass is drawn 1.4 times bigger.
- **Everybody on the casting sheets walks, strikes and falls** with drawings of
  their own: seventeen people drawn since v50. Runt, Cleaver, Barfly and Sledge
  also got new walks, because the old ones repeated a leg.
- Not touched: a rule of the fight. `balance.mjs` reads the same.
- Gates: `test/habits.mjs` (bare node: seen, taught, followed, worth it) and
  `test/crew.cjs` (a browser: shown first, taken over mid-turn, kept, the pad).
- **Open**: whether watching is fun. Only a person can answer that.
- **You can feel it.** The arcade's controller rumble (`hub/rumble.js`), which
  went onto the live site as its own "v49" while this was being built and was
  only ever there. Same mapping, brought here so publishing v51 keeps it.

## v50 — sharp people, a real street

Owner, on v49: *"The colorful levels look awful and the characters are not
sharp and not good looking"*. Both were right, and both were ours.

- **People and props are drawn at the size they were painted.** Every drawing is
  about 276 pixels tall; the packer kept 58 and the board blew that up again, so
  on a tablet a face was a smudge. The sheets now keep 232 (`FINE` in
  `js/bodies.js`), props come straight from their paintings, and the board's own
  store is 8 pixels to the unit on a tablet (6 on a phone). The pixel re-cut
  (`mstcut.js`) is off; it is still there under the `mst` look.
- **The streets are rendered, not painted in code.** `tools/city/build.py` builds
  each block in 3D (Blender, headless) and photographs it from the board's exact
  camera, so the paving lies on the tiles by construction: wet asphalt, cobbles,
  lit windows, a street lamp where the game stands one, inked at the edges like
  the people. Muted, so the people are the brightest thing on it. The teal, the
  red and the violet are gone, from the menus as well.
- Fire, broken glass, impact stars and dust are drawn smooth to match.
- The six stock fighters (Blade, Niner, Wrench, Blunt, Shooter, Close) were one
  man with six weapons. They now wear people who are drawn and move, nobody
  twice in a fight. Looks only.
- The coloured light round each body is gone. The ring at the feet says whose
  side somebody is on.
- No rule of a fight moved.

**Kept from it:** v45 measured the pixel grid against a contact sheet at 1x and
picked 58. Nobody looked at it on the screen it ships to, five times larger.

## v49 — TURF 2.0, step one: the new look

Owner, 2026-12-28: *"closer to Metal Slug tactics visually and closer to
Mewgenics with everything else"*, with *"UI refresh, slightly close ipad M2
optimized camera and dual sense focus"*, then *"Actually 2.0 replaces current
now"*. This is the first of four steps: the look, the screen, the camera and
the pad. The rules of a fight have not moved: `balance.mjs` reads the same to
the point (25/78/53/29/50/23/36).

- **Every fight stands on its own block of city**, cut out of the ground and
  floating on the evening sky. Seven of them, painted from the board's own grid
  (`js/slab.js`), so the ground cannot disagree with the tiles. The photographs
  are gone, and with them `plates.js`, `platecut.js` and `flattenImage`.
- **Brighter people and things**, with a thicker line round them.
- **The board fills the screen.** Portraits down the side, four cards at the
  bottom, one line that says what is about to happen. Zoom buttons, the text
  panel and the target list are gone.
- **Everything shows before it goes.** Point at a tile or a rival and the board
  shows the walk, the blow and who could answer it; the line says it in words
  (*Then Duffy can take 2 of your 11*). A finger's first tap shows and the
  second goes, so a mis-tap costs nothing.
- **The camera sits closer and follows.** Close on whoever you are playing, wide
  for the rivals' plans, and wide by itself when the answer to your plan would
  come from outside the picture. It never moves under a mouse that is pointing.
- **A DualSense plays the whole game**: left stick points, R2 does what is
  shown, the four buttons are the four cards, L1/R1 change person, L2 held shows
  everybody, right stick looks around, Options is the menu. Browsers on iPad
  offer no trigger resistance and no vibration, so nothing depends on either.
- **A strike you can make from where you stand no longer walks you anywhere.**
- **One tap on Continue is one tap.** On a slow phone the next fight took longer
  to paint than the double-tap guard lasted, and the tap counted twice and
  threw the run back to the first fight.
- The bicycle rack is set aside (`props.json`, `setAside`) until it is redrawn:
  at this size it reads as a dark tangle.

Tests: the photograph checks went with the photographs. In their place, ground
under every tile of every fight, the same street twice from one seed, and
`test/dualsense.cjs`, where a stubbed pad plays and the press that only shows a
thing is held to showing it.

**Not in this step**: the block you live on, scars, lasting death, skills people
teach each other. Those are steps two to four in `COMPLETE_PLAN.md`.

## v48 — the street breaks

**Cover does not last, and a shove runs people into things.**

- **Run somebody into something solid** and it costs them 1 on top of the blow.
  A skip or a crate takes two of those and comes down to low rubble. A bench or
  a bin goes at once, with them on top of it. Run them into somebody else and
  both are hurt, your own people included.
- **A shot that cover spoils wears that cover out.** Two and it is gone; a
  shotgun does it in one.
- **Weapons move people differently.** A pipe shoves two tiles. A hammer brings
  hard cover down in one crash. A flail throws them over to your far side.
- **Wallop does what it says.** "Hurts whatever it collides with, for 3" has been
  on the card since v29 and nothing ever did it.
- **You see it first.** An arrow shows where they will lie and what they will
  hit, the badge reads `90% · 3+1`, KILL means dead at the end of all of it, and
  the warning over your own people counts what a rival's shove does to them.
  **Picking a skill now shows its odds**, which it never did.

**The picture.** A line of light round everybody, cool for yours and warm for
theirs. Fire that burns, stairs that go down, glass that catches the light.
Cover breaks into pieces of its own drawing (`js/street.js`), when the blow
lands and not before. Props are on the same pixels as the people again: they had
been drawn soft since v46, when the moving look became the default.

**The numbers.** The balance gate read The Yard at 68%, and that was one lucky
layout: move the crew one tile and the same bot won 3%. There is almost no dice
in that fight, so it plays out one way. The gate now judges every fight over the
starts around its start as well. The Yard was far too hard by that measure, so
Reed, Vex and Knuckle have 3 more health, and Spike and Chain have 1 less: it
reads 50%. No other fight needed a change.

## v47 — The Yard first

The Yard opens the run. It is the fight where everybody walks, strikes and falls
on their own drawings, and it used to be fifth, behind four that mostly do not.
A loss starts the run again there too.

Nothing else moves. Reed, Vex and Knuckle are in no other fight and progress is
kept per person, so they arrive exactly as they did before, and every other crew
still meets its fights in the same order.

## v46 — everybody in The Yard moves

Walking, striking, flinching and falling are drawings now, on the board's own
diagonals, and a fight opens with all of it in view.

- **Every rival is on screen when a fight opens**, on a phone either way up, a
  tablet and a desktop. A phone used to open on the crew with up to five rivals
  off the edge. A zoom the player has set is still theirs.
- **People open facing whoever they are there to fight**, not the camera.
- **A phone held sideways has its controls beside the board.** Under it they left
  the board a third of the screen.

**The drawings.** Twenty-six people have a
sheet of fifteen drawings, front and back (`js/bodies.js`,
`art-src/sprites/bodies/`). Vex has every drawing made. Reed, Knuckle, Smoke,
Milo, Duffy, Spike and Chain have their walk, strike and fall from
`art-request/`, so everybody in The Yard moves on drawings of their own. Six
more have some. The other twelve stand well and are tipped about their
feet for everything else. The request is 131 pictures, Reed's six among them.

- "Thrown backwards" is one drawing used twice: the flinch and the second beat
  of a death. `pack.py` had been tipping the first drawing for the second use.
- A body shoved to its death gets the kill's push and stop when it falls. The
  shove had given them up and the fall never took them.
- Knuckle, Smoke and Duffy look left on the casting sheet and were packed as if
  they looked right, so they stood with their backs to the fight.
- **No bounce** (owner). A drawn stride crouches and a passing step stands tall,
  so heads travelled up to fifteen pixels on a body of fifty-eight. `pack.py`
  holds every walking head level: the head keeps its shape and the body under it
  takes up the difference. `smoke.mjs` fails on a head that moves two rows.
- A step follows its path at a walking pace, a blow gathers before it lands, and
  the number, the sound and the shove wait for the contact (`js/stage.js`).
- Only a kill moves the camera in now, and toward the body that fell. The gate
  reads the size of that push off `js/impact.js`; it used to carry a copy.
- **The seven finished walks are not good enough to copy.** Each has two steps
  that are nearly one drawing or legs that swap sides. So the pose guides come
  from a jointed dummy posed in code (`tools/clips/dummy.py`), right limbs orange
  and left limbs blue, on the board's own diagonals.
- `tools/clips/intake.py` checks a picture that comes back and cuts it. Where the
  feet belong comes from the guide, not the drawing: measured off the ink, a walk
  bobs and an attack slides.

Still to do before this is a release: the crew stand facing away from the rivals
when a fight opens, and the phone's opening view should hold every rival.

## v45 — 2026-09-29

**THE CARDBOARD IS GONE, AND THE BOARD IS DRAWN IN METAL SLUG TACTICS'
TECHNIQUE.** Owner: *"Let's get rid of the cardboard part of the player
characters. Also let's aim to make a huge leap into the visuals, more Metal Slug
Tactics look that was in the art bible."* The bible is ART_REQUEST.md §2, and it
names the technique in three measurable parts: a hard dark outline carrying the
whole silhouette, flat fills with no soft edges, a real pixel grid.

**The cardboard.** v38's standee drew a kraft-coloured extrusion behind every
figure and rested it at 0.42 rad, so the cut edge always showed; moving swept
the card through 1.3 rad like a Paper Mario turn. All of it is off: yaw is zero
at rest, mid-stride, mid-swing and mid-fall, and render.js asks the standee for
zero thickness. A figure faces the camera and flips by mirroring, as an MST
sprite does. Hop, lean, lunge, recoil and the death fall stay — those are
motion, not cardboard. Two v38 checks asserted the cardboard itself and are
inverted rather than deleted.

**The figures** (`js/mstcut.js`, pure, bare-node gated). Every plate is re-cut
at load onto a 58-pixel figure grid: median-sampled (a mean smears the plates'
own line art into every fill — the first draft was mud), hard alpha, flattened
to 18 bands per sprite by k-means seeded MAXIMIN (quantile seeds put every
centre in the mid-tones and ate the trainers, stripes and eyes), a gentle value
stretch, a 4-neighbour cleanup and a closed 1px outline. **The height was chosen
off a contact sheet**, not guessed (`tools/mst-sheet.html`): 29px is the board's
own grid and collapses a face (ART_REQUEST §2.4's "messy and low detail",
again), 87px is the plate with an outline, 58px is the first height at which a
face, a weapon and a pair of trainers are all still a decision. **Three drafts
were discarded on the way** and each is named in `mstcut.js`.

**The props go through the same cut at the same density** (2 cut pixels per
board pixel), because a painted bin beside a pixel man is two art languages on
one board — slaykallio v29's lesson. Thin structure (a bicycle's frame and
spokes) never reaches half a cut pixel and vanished into a smudge, so props cut
at 28% coverage.

**The board.** The plate carried a **55-85% black scrim** over the whole
photograph — most of why the yard read as murk — and every tile had a 55%
near-black outline. The scrim is 18-42% now and the grid a light hairline, so
the courtyard is finally visible: buildings, railings, paving, kerb. The plate
itself is **cut too** (`flattenImage`): median-denoised, snapped to 28 bands
fitted to itself, lifted, and cleaned by two 3x3 majority passes — the first
cut was a single-pixel speckle at a phone's zoom, and a majority filter alone
could not touch it (no band held five of nine). It runs in a **module Worker**
(`platecut.js`): ~1.2s on a desktop, several seconds on a phone, which on the
main thread would freeze the board at the start of every encounter. The
photograph stays up until the cut arrives, and for good if a Worker cannot
start. Figures stand on a hard drop shadow again (with the card's thickness
gone their footprint had shrunk to a sliver).

**The nameplate.** The role glyph used to be drawn at `topY + 8` — across every
figure's face or chest. It lives on a plate over the head now: dark frame,
faction-coloured cap holding the glyph, HP ticked once per point so damage
reads as a count.

**A switch, not a replacement** — `Look: pixel (MST) / painted` on the title,
`?figures=painted` for a link, persisted under `turf.figures` — because a style
toggle is a comparison. The default is the MST look.

**The ceiling is named, and the seam for going past it is built.** An algorithm
cannot decide that an eye is one dark pixel. `js/mstart.js` maps a plate to a
hand-authored sprite; listed, the board draws it and skips the cut. Proven end
to end with a tinted stand-in before this shipped. `CODEX_BRIEF.md` is the work
order for filling it: `node tools/mst-export.mjs` writes every cut as a
native-size scaffold, `--check` runs the art-bible check (`mstProblems`, the one
definition the gate uses too) on a delivery.

Gates: `smoke.mjs` holds all 32 plates to the bible — a closed outline with no
figure pixel touching empty space, alpha 0 or 255 only, ≤18 bands, the 58px
grid, determinism — and asserts **the highlights survive against the draft
that lost them** (every plate keeps ≥0.92 of its source's 99th-percentile
brightness; the discarded settings fail that on most plates, so the check can
tell a good cut from the rejected one). The plate filter is checked against its
own disabled control, and `mstProblems` passes every cut and fails a painted
plate. `test/png.mjs` is a 40-line PNG reader so all of this runs on the real
art in bare node. Balance is untouched and reads identical.

## v44 — 2026-09-26

**THE READING IS ON THE SCREEN NOW, AND THE VERSION LIVES IN ONE FILE.**

v41 built the instrument that answers GDD §9's exit criterion — the one question
no bot can be asked, because a bot has no clock, never hesitates, never misreads
a telegraph and never closes the tab. Then it put the answer behind
`__turf.play.report()` in a **console**, and this game is played on a phone. A
reading nobody can reach is a reading that does not exist: "open the devtools" is
the step that ended the loop v41 exists to close, and it went unnoticed for two
versions because the console works perfectly on the machine the code was written
on.

- **`reportLines` / `reportText` (playlog.js) are PURE**, like everything else
  this project trusts: no DOM, no clock, so `smoke.mjs` asserts the WORDING in
  bare node exactly as it already asserted the numbers. That is not ceremony —
  two of the lines are written so they cannot be read as a score, and a report
  that blames the player for the board is a worse instrument than none. *Moves
  into fire* says closing distance under fire is usually correct; *offered and
  never used* says a declined skill may be a weak skill rather than a bad
  decision. Both notes are gated, because both are the point.
- **The card is CLOSED by default and one line tall.** The result screen already
  gates Continue behind the skill pick, and pushing that button below the fold to
  make room for a report about legibility would be its own joke. The toggle is a
  real `<button>`, so it joins `menuButtons()` and a pad-only player reaches it
  like everything else here.
- **It is on the TITLE screen too, and that is where the loudest signal lives.**
  A quit files its record on `pagehide`; by the next visit there is no result
  screen left to put it on, so the only place a stopped block can ever be read is
  the screen you come back to.
- **One folding of the records** (`sessionSummary`), shared by the card and the
  console hook, so the panel and `__turf.play.report()` cannot give two answers
  about one session. `__turf.play.text()` and `.card()` are the seams a harness
  uses.
- **`summarise()` was left alone.** Its headline says "too few plays" under three
  and that is right for an instrument with a sample — but on the card it is the
  first thing a player sees after their FIRST block, and it reads as a shrug at
  what they just did. The card substitutes *"one block in — the numbers below are
  real, the pattern is not yet"*, which is the same claim without the shrug, and
  the gate asserts the instrument's own wording is unchanged.
- **Copy, then paste.** The card's whole reason to exist is the loop *play →
  copy → paste*: one session on a sofa becoming something readable by someone who
  was not holding the phone. Clipboard access is gated in plenty of contexts, so
  a refusal falls back to a selected `<textarea>` and says so — a dead button
  would be worse than no button.

**And a bug the work walked into: the title screen said `v42` while this log said
`v43`.** A release pin is a number, so it lives in ONE file — slaykallio paid for
this exact lesson twice (v34 shipped with three files giving three answers) and
TURF had quietly started down the same road. `VERSION` is one constant in
`main.js`, written into the title at boot, and two gates now hold it: one fails
when it disagrees with this log's top entry, one fails if a literal version
appears in the title markup again. Nothing caught the drift before, because
nothing was looking.

Nothing is uploaded, there is no leaderboard, and the card says so in its own
footer. The engine is untouched — `balance.mjs` reads bit-identical, which is the
only claim worth making about a change that adds a panel.

## v43 — 2026-09-23
**RULE PROFILES: Piritori's C.11 rules, played on this engine.**

TURF is Option A in piritori-eden: "Turf as the first implementation base for
the shared battle mechanic" (its DESIGN_AUTHORITY.md, 2026-09-10). A.1 there
ran this engine, pinned, from Piritori's battle request and measured the
distance to Piritori's own resolver on the same 200 boards: reach 91.9%,
odds 80.6%, hp lost 0%, sight 65.9% (design/A1_TURF_BASE.md). The owner said
yes to closing it on this side. So `js/rules.js` holds **profiles**, and an
encounter opts in with a `rules` field; TURF's own game is the default
profile and is **unchanged**.

`'piritori-c11'` switches, each read at the one place its rule forks:
**armour** that absorbs a blow before hp (a weapon's `pierce` ignores that
much); a **brace** verb (+2 armour, cap 4) and an **item** verb (a +2
bandage), both spending the action and never the move, both through
`resolve` like everything else; **edge cover** — a low wall on ONE face of
its tile, `[x, y, 'north']`, walked around rather than through, protecting
only a gun firing in through that face (-25 rather than -30); **supercover
sight** in which bodies block a shot and no line threads between two walls
touching at a corner; **no momentum, no drops**; Piritori's **LCG dice**,
compared in whole percentage points exactly as it does, so a seed rolls the
same hit in both engines; and **frozen plans** — shown once at the top of the
round, and a plan the board has broken is cancelled WHOLE, no step and no
swing, rather than walking somewhere to find nothing to hit.

What it does NOT switch is the rival brain. Which plan a rival picks is the
candidate's own; the rules it is held to are shared.

**The promise, and how it is kept.** With no `rules` on an encounter, no
profile field exists anywhere in the state and every code path is the old
one: `balance.mjs` reads **bit-identical** (53/82/65/32/68/45/12) under all
four `--los` modes, smoke 177/177, and the four browser gates pass. The new
`test/rules.mjs` (40 checks) asserts both halves: that a TURF board carries
no trace of a profile and refuses the new verbs, and that each switch does
what Piritori's resolver does, with Piritori's numbers. It was checked
against its own failure: breaking the cover penalty, body-blocking, frozen
plans or armour in the profile is each caught.

Tokens: `rules.js?v=1` new; `grid.js` 6→7 and `combat.js` 22→23 for their
bytes, and the importers that moved with them — `abilities` 4→5, `autoplay`
9→10, `input` 21→22, `render` 29→30, `main` 43→44. One token per module.

## v42 — 2026-09-20
**IMPACT (`MST_PARITY` §2.7): a blow says how hard it was.**

Through v41 a hit was a white flash and a number. Both say a hit HAPPENED;
neither says how hard. `js/impact.js` is the spec for the difference — pure,
no DOM and no clock, so every tier, curve and sound layer is asserted in bare
node the way `momentum.js` and `abilities.js` are. `anim.js` (the only rAF
loop) drives it and `camera.js` applies it; neither decides anything.

**A TIER IS A SHARE, NOT A NUMBER.** Four damage to a four-HP grunt is a body
hitting the ground; four to a sixteen-HP operator is a scratch. Tiering on raw
damage ranks those the same and goes stale the moment a weapon changes, so the
tier is `damage / maxHp` — which is also the number the player reads off the HP
bar, so what they see and what they feel agree. Four tiers (graze / solid /
heavy / kill) each carry a trauma, a punch and a hitstop; a kill is not a share
and outranks everything; a miss is its own row, lighter than a landed graze,
because the swing still happened.

- **Shake.** Trauma accumulates and is capped at 1 — two rivals landing in one
  phase should feel worse than one, but this roster is weaker-but-numerous by
  design and a swarm must not shake the board apart. The offset is **quadratic**
  in trauma, which is the whole reason trauma is stored rather than an
  amplitude: linear wobbles the screen on every scratch. Deterministic (three
  incommensurate sines), never `Math.random()` — a shake you cannot reproduce
  cannot be tested or read off a bug report.
- **Punch.** A transient scale that returns to EXACTLY 1. v34 made the zoom the
  player's and persisted it; a punch leaving a residue would quietly edit a
  setting that belongs to them.
- **Hitstop.** The animator's clock is held for 45ms on a heavy blow and 110ms
  on a kill, so every clip, tween, flash and floater holds mid-pose. The GAME is
  not paused — no input is swallowed and no turn is delayed, because the phase
  pacing runs on its own timers. Time spent frozen is subtracted rather than
  skipped, so a clip resumes where it stopped instead of jumping. A second kill
  inside a hitstop EXTENDS it rather than restarting it, or a chain of kills
  could hold the board still indefinitely. The shake keeps running on the real
  clock underneath, which is the effect.
- **Layered SFX.** The mix is tiered by the same number the shake is, so what
  you feel and what you hear cannot disagree. A new `thud` voice sits under
  `hit`/`down` and only a heavy blow or a kill earns it. Cause then effect: the
  swing at 0ms, the impact at 70, the body at 95, a knockback at 110.
- **`prefers-reduced-motion` takes all three to zero** and leaves the flash, the
  floater and the sound doing the whole job — which is what they did through
  v41, so nothing is lost, only the movement.

**THREE BUGS, AND ALL THREE CAME OFF MEASURED MOTION RATHER THAN A GREEN
SUITE** — Toko Drop's rule (judge feel against captured motion, not stills)
applied to a tactics board:

1. **The shake was dead at 0.00px while the punch worked.** The decay clock is
   read per frame, and the rAF loop stops itself whenever nothing is animating,
   so after an idle player turn `traumaAt` was seconds stale and the very first
   frame after a hit decayed a fresh shake to nothing. The decay clock now
   starts when the trauma does.
2. **A kill moved the board 1.6px**, about half of one percent of a body. The
   spec was written in BOARD pixels (the unit `SPRITE_H` 29 and `TILE_W` 32 are
   in) and written straight into a CSS transform. `camera.js` scales by the live
   CSS scale now, where that scale already lives, and a kill reads 4.3px at the
   default zoom — sizing against the tile being this project's own rule for
   everything else on the board.
3. **THE PUNCH SLID THE YARD OUT FROM UNDER THE GRID**, which is the one thing
   v33 exists to prevent. The board and the plate are different elements whose
   centres sit ~126px apart even though the plate's floor quad is seated exactly
   on the board's diamond, so a common `scale()` about each element's own centre
   displaces them by `(s-1)` times that separation — measured, **3.78px** at the
   kill tier. The plate is given the BOARD's centre as its transform-origin, in
   its own local coordinates, and they scale as one object again.

That third one also cost a wrong ruler, twice (Kindling's lesson: *the page was
right and the ruler was wrong*). The first metric compared the two ELEMENT
centres — which are supposed to diverge once the origin is fixed — so it
reported the correct fix as a 3.8px failure. What has to be compared is the
viewport transform each element applies: for the same viewport point, where does
the board put it and where does the plate. That reads 0.000px with the fix and
3.781px without.

- `js/impact.js` (new): `TIERS`, `tierFor`, `addTrauma`, `decayTrauma`,
  `shakeAt`, `punchAt`, `layersFor`. All pure.
- `js/anim.js`: the hitstop clock, the trauma and punch state, `impact()`.
- `js/camera.js`: composes the impact into the ONE `--cam` transform (two
  writers of that property is the class of bug this repo keeps paying for) and
  sets the plate's origin under a punch.
- `js/audio.js`: the `thud` voice. `js/main.js`: reduced-motion detection, the
  per-frame feed to the camera, tiered layered sound, `__turf.camera`.
- `test/smoke.mjs` 164 → 177 (the spec, in bare node).
- `test/impact.cjs` (new, 11 checks, wired into CI): the half a browser is
  needed for — registration **measured against a control that reads non-zero**,
  because "0px" means nothing on its own; the impact returning to exactly
  nothing; the hitstop landing and releasing; reduced motion silent.
- Tokens: anim 9, camera 4, audio 2, impact 1, main v43. Visible build v42.

Balance is untouched and reads identically (53/82/65/32/68/45/12), which is the
point: impact changes what a blow FEELS like and nothing about what it does.

One trap the gate itself paid for: the first cut swung a PISTOL at 85% and a
miss read as a peak shake of 0.03px — the miss tier behaving perfectly and a
gate failing for a reason that had nothing to do with impact. It swings a knife
now, where hit chance is 1.

## v41 — 2026-09-20
**Reading a human instead of a bot.**

Every number this project has ever quoted came from a bot. `balance.mjs` says
whether an encounter is winnable by a player who ignores every system;
`smoke.mjs` says the rules are obeyed. Neither can answer GDD §9's exit
criterion — that the fight is "fun/tense to play through repeatedly" — because
a bot has no clock, never hesitates, never misreads a telegraph and never
closes the tab. `js/playlog.js` reads those four things off a real session.

It is a READER, exactly like `anim.js`: the engine is untouched and does not
know it exists. It hangs off the animator's `onEvent`, the ONE cursor over
`state.log`, because anim.js's own header says why a second walk is a bug.

**Local only, and that is not a footnote.** It writes through the site's own
`hub/playlog.js`, whose contract already reads "Local-only by design ...
nothing is uploaded" and whose header invites exactly this ("Games can report
richer events"). Using the house store rather than a second one is also what
lets Toko's counter read a TURF session back later without learning anything
about TURF. The import is DYNAMIC and swallowed on failure, the same rule the
Toko sting follows: a reader is a nicety, and a nicety may never be the reason
a game does not open.

**The four questions, and how each is actually measured:**

- **Where did they hesitate.** A clock opens when the board becomes theirs and
  the next command closes it. An enemy phase is not a decision of theirs, so
  the thirty seconds the rivals take is thrown away rather than averaged in.
- **What did they never use.** An affordance is counted when it is OFFERED and
  again when it is TAKEN, once per encounter rather than once per repaint.
  `neverUsed` deliberately lists what was offered and declined and never what
  was absent: a skill the run never put on screen was not refused, it was
  missing, and calling those the same thing blames the player for the roster.
- **Did the telegraph land.** The incoming total on an operator is read before
  a move and after it. A move that ends HIGHER is a step into danger, which is
  usually correct play. A move that ends at or above that operator's own HP is
  the case the telegraph exists to prevent, and is counted separately. Lethal
  is measured on the TOTAL, the same way the board's own badge measures it.
- **Where did they stop.** A closed tab mid-encounter is the loudest signal
  this game gets and has been invisible since Milestone 1. `pagehide` and
  `visibilitychange` both file a STOP, which is not a loss, and firing both
  still files one record.

`summarise()` is PURE and takes plain records, which is what lets the gate
assert exact numbers over a scripted session in bare node. Its `headline`
ranks quitting above losing on purpose: a loss is the game working, and a quit
is the game losing them. `__turf.play.report()` folds this session together
with whatever the shared store has kept and prints that line first.

**A live session found a bug no pure test could have.** Driven through a real
browser, the reader counted THREE moves for one tap and reported a median
decision time a fifth of the truth: `onChange` runs several times per action,
so asking "what is the freshest log entry" counts the same move again on every
repaint. The cursor now lives in `playlog.js` — where a bare-node gate can
hold it — rather than in `main.js`. A second one was caught the same way: the
enemy phase appends its own `attack` entries while `onChange` is running, so
every rival swing was being filed as a decision of the player's. Whose command
an entry is comes from the ACTOR in the entry, because `state.turn` has
already flipped by the time some of them land.

- `js/playlog.js` (new): `createPlaylog`, `observe` (the cursor), `summarise`
  (pure), `hubEmitter` (the dynamic, failure-swallowed transport).
- `js/main.js`: the reader hangs off the one `onEvent` and the one `onChange`,
  never off the five command handlers — a reader wired per handler is a reader
  that misses the sixth one somebody adds later. Plus `__turf.play`.
- `test/smoke.mjs` 150 → 164, fourteen of them over a scripted session.
- Modules: main v42. Visible build v41.

Not built, on purpose: no upload, no consent prompt and no dashboard. The
report is one console call, because the question this answers is the owner's
and it is answered by reading it.

## v40 — 2026-09-19
**Owner: "Take rot.js FOV only. Skip PathFinding.js." Then: "go ahead with the
FOV swap, measure the deltas."**

**Line of sight is recursive shadowcasting now** (rot.js's
`RecursiveShadowcasting`, ported into `grid.js` — the house rule is no
dependency, and the algorithm is forty lines). `hasLOS` casts the eight
octants from the shooter and asks whether the target's tile is lit; the
v1–v39 rule (walk Bresenham's stepped line and stop at full cover) is kept
as `lineLOS`, the control column. **The shipped rule is MUTUAL**: A sees B
only if B also sees A. Raw shadowcasting is not symmetric, and neither was
the old line — see the census — and a pair where one side can shoot and the
other cannot shoot back is hidden information by geometry, in a game whose
one invariant is that you see every consequence.

**The census** (every non-adjacent pair of passable tiles on every board,
81,810 pairs; a scratch script, not a gate):

| rule | pairs that see | vs line: +sight | −sight | asymmetric pairs |
|---|---|---|---|---|
| line (v1–v39) | 71.2% | — | — | 2,290 |
| fov (raw) | 79.5% | +7,458 | −715 | 4,887 |
| **mutual** | **73.5%** | **+3,058** | **−1,202** | **0** |
| either | 85.4% | | | 0 |

Shadowcasting is more permissive than a stepped line — a shot past the
corner of a wall is lit where Bresenham's line walked through the wall —
and it loses a few pairs the line allowed: a target dead on the wall's own
diagonal, where the line stepped *around* the tile and the cone does not.
The 2,290 asymmetric pairs under the OLD rule are worth a sentence: nobody
knew `lineTiles(a, b)` and `lineTiles(b, a)` disagreed, so for six
versions there were pairs where a rival could shoot you from a tile you
could not shoot back at.

**The rates**, 200 seeds, the balance bot, same seeds per column:

| encounter | line | fov | **mutual** | either |
|---|---|---|---|---|
| backlot | 65 | 65 | **65** | 65 |
| loading-dock | 86 | 85 | **86** | 79 |
| warehouse | 70 | 73 | **70** | 73 |
| underpass | 26 | 11 | **26** | 11 |
| the-yard | 68 | 68 | **68** | 68 |
| the-crossing | 22 | 54 | **54** | 54 |
| the-depot | 20 | 20 | **20** | 20 |

Mutual leaves six of seven encounters bit-identical to the old rule and
moves one. Raw and `either` both take `underpass` from 26 to 11 — right at
the floor — because that board is corners, and an asymmetric peek pays the
side holding them, which is the rivals. **`the-crossing` 22→54 is a holder
behaving.** Traced seed by seed: under the line rule Sable at (5,1) had no
shot at the crew from her own tile and stepped *onto extraction pad (5,0)*
to get one, and stood there; under shadowcasting she sees past the corner
of the wall at (6,2), fires from where she is, and the pad stays open. The
encounter's own note tuned it at 46% — the line rule had been drifting it
down toward a pad-blocking accident, not a decision. 63 of 200 seeds
diverge; every one is that shape.

**The trap that ate the first measurement.** The first four columns came
back *bit-identical*, which read as "no effect" and was in fact no switch:
`balance.mjs` imports `../js/grid.js` bare while every engine module
imports `./grid.js?v=6`, and to the module loader those are two modules —
the flag flipped a copy nobody plays on. Eeri's VERSIONS.md has the same
lesson ("one token per module or the browser instantiates it twice"); here
it was Node and a test. The switch is re-exported from `combat.js`, the
tests reach it there, and a gate asserts a flip through combat.js changes
what the engine will let a rival shoot.

- `js/grid.js`: `LOS_MODES`, `setLOSMode`/`getLOSMode` (a module-level
  seam, not a per-state option — a board where two units disagree about the
  rule of sight is not a board), `lineLOS`, `fovSees`, `fovFrom` (lit sets
  cached per board on the `fullCover` Set, which game code never mutates
  within an encounter — Barricade adds *partial* cover), `computeFov`,
  `castLight`. A state with no grid is treated as open (the unit tests).
  `coverSoftens` stays on the stepped line: partial cover is about the
  shot's path, not about what is visible.
- `test/balance.mjs --los line|fov|mutual|either`.
- `test/smoke.mjs` 147 → 150: symmetry over every pair of every board, the
  corner peek pinned against `lineLOS`, the switch reaching the engine.
- Tokens: grid 5→6, abilities 3→4, autoplay 8→9, combat 21→22, input
  20→21, render 28→29, main 39→40.

Not touched: BFS movement (`moveRange`) — "skip PathFinding.js" — and the
UI draws nothing new; the rule changed under the same badges, which is what
the invariant is for.

## v39 — 2026-09-19
**Owner: "rewrite ai.js + combat.js as one system in a single pass. State the
invariant up front: the player sees every consequence before committing."**

**THE INVARIANT, as a rule the code is held to.** Every change to the board
is produced by one function, `resolve`, which writes what it did to
`state.log` as it does it — the log IS the effect list, the same list anim.js
animates. A **preview** is `resolve` run on a copy of the state with an oracle
in place of the dice; it returns the copy's log. The **telegraph** is that
preview, run for every rival's chosen plan, and the warning badge is read off
the rival's own preview rather than recomputed. The **enemy phase** executes
the frozen plan through the same `resolve`, and where the board has moved
under a plan the rival HOLDS and the log names why (`blocked`, `died`,
`displaced`, `target-gone`, `out-of-position`) — a divergence is never silent.
`ai.js` is gone; the brain sits beside the resolver in `combat.js` so a plan
can carry its own preview. `previewCommand(state, cmd)` is the export: two
branches for a command with a roll (yours all land / all miss), each with the
effects, the telegraph the board would show AFTER, the incoming warnings on it,
and the result if it ends the encounter.

**It found two live lies the old gate certified.** (1) `grunt_runt` and
`grunt_milo` have move 4; `MOVE_CAP` 4 × `DAMAGE_PER` 0.25 floors to **+1**
after a four-tile step. Execution banked the step then struck; the badge was
forecast from plan-time momentum and said one less than what landed. The v34
gate compared the badge to the same mis-timed forecast and passed. (2) The
mirror image: during the player's turn a rival still holds the pool it banked
LAST phase, which `endPlayerTurn` wipes before it acts — a naive preview adds
the coming step to a pool that will not exist. A rival's plan is previewed
from the top of the phase (momentum and Cripple cleared), which is the state
it will actually start in. The player's own forecast had the first fault too
when stepping four tiles into a shot; `firingOptions`/`previewAttack` now run
the step through the resolver.

**Faithful by measurement.** The rng is asked through one seam (`state.roll`)
in the old order, the brain's scoring is untouched, and `balance.mjs` reads
**53/82/65/32/68/18/12 — bit-identical** before and after. `smoke.mjs` 147
checks: 141 unchanged, one replaced (the certifier), six new — a preview's
effects equal the committed log and the telegraph after it; a plan's odds and
damage equal the phase's when the target was not shoved; the four-tile close
lands the badge's number; your own forecast counts your step; every
divergence is named; the badge is the previews' sum. One catch on the way:
the new state literal dropped `result: null` — falsy either way, so nothing
but a strict-equal gate could see it.

**Two directives recorded, not acted on** (MST_PARITY §4): *take rot.js FOV
only, skip PathFinding.js* — LOS stays grid.js's Bresenham for now, since
shadowcasting changes what sees what and so is a balance change to measure,
not a rewrite side-effect; the BFS in grid.js is the pathfinder and no
library is coming in. *Render the art-src/ cast to iso facings in Blender
before the move to the Piritori repo* — no Blender in this environment; the
camera is 45° yaw / 30° elevation orthographic, `tools/render-frames.mjs`
already states it.

Modules: `combat` v21 (absorbs ai.js), `grid` v5, `ammo` v3, `abilities` v3,
`autoplay` v8, `render` v28, `input` v20, `main` v39.

## v38 — 2026-09-06
**Owner: "can the TURF asset pipeline just make a standing cardboard
character, that is then just moved to animate?" — then, on the first cut:
"we are trying to make actual Paper Mario looking puppets, those would give
this a bit more dimension rather than moving sprites."**

The first cut leaned and squashed the plate in the picture plane, which is a
moving sprite wearing a costume. This is the second: `js/standee.js` draws a
character as a **card standing in the world** with three properties a sprite
has not got.

**THICKNESS.** The plate is extruded along the turn, so the card shows its cut
edge. The edge is drawn from the plate's own silhouette (cached per image,
filled flat) and — this is the whole tell — it is **pale**, not dark: a dark
edge reads as the sprite's own shadow and the figure stays a drawing, while a
pale one reads as the paper core you can only see because the board has been
cut through. It is exaggerated about tenfold (3.0 board px on a 29px figure),
for the same reason the art already exaggerates its own outline: a true 3mm
standee is a twentieth of a pixel here.

**YAW.** The card turns about its own vertical axis, and this is exact rather
than faked because the board's camera is **orthographic** — a 2:1 iso
projection has no vanishing point, so a yawed flat card foreshortens to
`cos(yaw)` horizontally and not at all vertically. One horizontal scale. No
perspective warp, no column slicing, no pre-rendered turn frames. A standee
also never rests square to the camera (`REST_YAW` 0.42), because a card seen
dead-on is indistinguishable from a drawing pinned to the screen.

**PITCH.** It falls over about its feet, to 70° rather than 90° — a card taken
all the way flat foreshortens to nothing and reads as a smear, and stopping
short leaves a body that is still legibly a body with its top edge showing.

**And the turn is the signature move.** A card does not mirror-flip; setting
off sweeps the yaw through 1.3 rad and back, so the standee swings round and
goes briefly edge-on, which is what Paper Mario does whenever a character
changes which way it is looking.

The shadow is the card's **footprint** now rather than a fixed blob: a standee
on its feet throws a sliver the width of the card, one lying down throws its
whole length. That is most of what sells the thing as an object on a surface.

**What it costs in art: nothing.** Twelve of the fourteen operators have a
single static plate and no prospect of a second one here (no `GEMINI_API_KEY`,
no `MESHY_API_KEY`, and the PixelLab MCP server will not connect from this
environment). All fourteen now turn, hop, lunge, recoil and topple.

Gates: `test/smoke.mjs` 142 checks — five of them new and asserting the motion
directly, which is the first time anything in this game's animation has been
testable in bare node at all, because the previous answer to "how does a unit
move" was a filename.

**NOT YET RECONCILED with `CUTOUT_BRIEF.md`.** That brief (another lane,
`origin/claude/slay-kallio-project-3lv3l9`) specifies the same idea as a pure
picture-plane transform — `{dx, dy, rot, sx, sy, skew}` in `js/cutout.js` —
which is the version this release's second cut replaced, and it has no
thickness and no yaw. Its bounds table, its three renderer traps (do not
mirror twice; UI must not inherit the transform; the hit flash must share it)
and its gate list are all right and are all honoured here. The two need
merging deliberately, not by whoever pushes last.

Modules: `standee` v2 (new), `anim` v8, `render` v27, `palette` v14,
`main` v38.

## v37 — 2026-09-10
**The owner's own 26 characters, cut out of the sheets at last**
_Numbered v35 on `claude/slay-kallio-project-3lv3l9`; `main` had already taken v35 and v36
from another lane by the time this merged, so it is v37 here — the third collision in this
log. Fetch and read the other lineage's log before writing a heading._


> **Numbered 35, not 34, and the near-miss is worth recording.** This entry was
> written as v34 because v33 was the top of the log *on this branch*. It is not
> the top of the log on `gh-pages`: a **different v34** (2026-09-05, the zoom
> pass) shipped from another lane and never came back here, and the collision
> only surfaced while hand-deploying something else and reading the site's own
> `VERSIONS.md`. Eeri's rule generalises — **never write a version heading
> without reading the other lineage's log first**, and "the other lineage"
> includes the deployed tree, because a release can exist there and nowhere
> else. This branch is still missing that v34; bringing it back is its own job
> and not this one's.

No game code changed. `art-src/sprites/cast/roster/` is new and holds
twenty-six 192×288 transparent plates — **every character on both casting
sheets**, front-facing, cut from the owner's own pixels with no model in the
loop.

**Why it had never been done.** The thirty `*-plate.png` files are *new*
characters generated in the sheets' technique — `turfGrim` says in as many
words to copy the technique and never the reference's specific character — so
"we have 32 characters" was true and "we have the owner's roster" was not. His
own twenty-six lived here as two magenta PNGs. Two of them (`gunner`,
`leopard`) had been cropped by hand and carried through a whole pose table; the
other twenty-four had never been cut out at all. `cast/README.md` already said
Idle needs no generation — *"the highest-fidelity Idle this pipeline can
produce, and a free one"* — so this is that, for all of them, in one pass.

**`tools/sheet-cut.mjs`**, and three things it gets right that a nominal grid
does not:

- **Cells are found by PROJECTION.** `cast/README.md` records that the sheets'
  rows and columns "bleed slightly past their nominal boundary", and that a
  nominal crop put a sliver of a neighbouring character into `gunner-idle`
  twice. Asking where the ink stops cannot make that mistake.
- **Each figure's own top is tightened out of its row band.** A band is as tall
  as its tallest member, so a short character cut to the band stands in the air.
- **A PROP CAN BRIDGE TWO CELLS.** `sledge` holds his hammer across his body
  and the handle reaches into his own back view, merging two figures into one
  300px run and silently shifting every name after it in that row. Any run much
  wider than the row's own median is split at its thinnest interior column,
  which is where the two bodies very nearly stop touching.

**The key is two-stage, and that is the whole difference between a cut-out and
a sticker.** The sheets are antialiased **against magenta**, so the pixel ring
where a figure meets the background is the figure's colour *blended with the
key* — nowhere near the key, kept by any distance threshold, and every
character comes out wearing a magenta rim. Stage two recognises contamination
rather than proximity (magenta has no green in it, so it reads as R and B both
well above G) and tests **edge pixels only** — otherwise `mohawk-green`'s
purple trousers get eaten out of the middle of him. Two passes, ~2px of
erosion. Residual: single specks on thin shapes fully enclosed by antialiasing
(a blade held clear of the body, a bandaged hand), two figures of twenty-six.
Left rather than chased, because the fix is a stronger colour test and a
stronger colour test starts eating purple.

**Fronts by default, `--all` for both.** The board here is isometric and does
need both facings; a game that mirrors its row in code does not, and that is
who asked for this.

**What it unlocks.** A pose set for any of the twenty-six is now **12
generations against a local reference crop** — the budget `cast/README.md`
measured — rather than a re-derivation of the recipe. Nothing here needed an
API key. That step does, and this environment has none.

## (spec only, no code) — 2026-09-07
**The cutout direction: move the OBJECT, not the frames**
Owner: *"can the Turf asset pipeline just make a standing cardboard character,
that is then just moved to animate, while only the art frame changes when it's
an already approved concept like 'attack with knife'... similar to Paper Mario"*,
plus a second roster under a swappable "style B".

No game files moved, so this takes no version number and no `?v=` bump. What
landed is `ART_REQUEST.md` §12 (the request, and what a plate must deliver to
be MOVEABLE) and `CUTOUT_BRIEF.md` (the implementation contract, written to be
handed to another agent whole).

The counting that decides it: **30 character plates, 2 characters with a pose
set**, and `scripts/assets.mjs doctor` reports no `GEMINI_API_KEY` and no
`MESHY_API_KEY` — so 28 of 30 characters cannot get a second frame here at all,
and today they slide between tiles and flash red. §6's budget is 12 generations
per character; covering the roster that way is 336. A transform layer costs
zero art and lands on all thirty at once. With motion carrying idle, move and
death, the only pose still worth generating is attack-release — **1–2
generations per character rather than 12.**

One correction to the direction, recorded because it is the part that does not
work as asked: a pose plate cannot be shared between characters the way a prop
can, because the whole body is in the picture. "Attack with knife" is an
approved PROMPT (§8's `turfCastPose` block, reference image attached), never an
approved file.

The topple is the strongest single case and is already solved in this repo —
`slaykallio/js/puppet.js` tips a cutout about its feet on an axis between the
camera's x and the depth axis, because a flat cutout rotating *in* the picture
plane reads as a sprite spinning. It retires four of the pilot's 28 frames.

**Two fixes from review, on this same version.** The cell namer divided `col`
by 1 under `--all`, which gave each half of a front/back pair its own cell
number (`r1c1f`, `r1c2b`) and broke the `f`/`b` pairing exactly where it is
needed, since TURF is the caller that asks for both facings. `col` is the index
of the run on the SHEET and the fronts-only filter drops odd ones without
renumbering, so the divisor is 2 in both modes. And `index.html` still showed
`v36` while `VERSIONS.md` and `hub/versions.json` said v37 — the same
number-in-one-file-disagreeing-with-another class this repo keeps paying for.

## v36 — 2026-09-11
Playable-control pass: explicit 44px attack/ability target buttons use the same
decision path as board taps, including choosing a firing position. Reload,
abilities, skill choices and utility controls accept touch fallback and native
keyboard activation. Focused buttons no longer have Enter/Space intercepted by
the board, and crew/ability focus survives HUD refreshes. Controller A can start,
choose a skill, continue and retry from overlays; stick/d-pad navigates choices.

Armed-ability guidance describes the actual targeting mode. Extended operator
details are collapsible and the control panel is capped to preserve board space.
Combat rules, encounter data and character art remain unchanged.

Modules: main v35, input v20, field-guide v2. Visible build v36.

## v35 — 2026-09-10
Short opening briefing and a contextual field guide on the real encounter board.
Prompts follow selection, movement, firing-position choice, spent actions, enemy
turns and results. Start, retry, crew selection, cancel and End Turn accept touch,
pointer and keyboard activation without double firing.

Validation: 137 core checks, seven-encounter balance sweep, and browser checks
on desktop and emulated touch through start, selection, real board movement,
cancel and enemy-turn resolution. Character art and combat rules are unchanged.
Modules: main v34; field-guide v1. Visible build: v35.

## v34 — 2026-09-05
**Owner: "should be zoomed in more. readability and comprehension in general
is hard."** Asked which of those bit hardest, they named two: *what is about
to happen*, and *what I can do right now*.

**The zoom is the player's now.** v25 made the fit a FLOOR rather than a
ceiling (`MIN_TILE_W`) so a phone could overflow the stage instead of
delivering a 32px tile as a 32px tile; that was the right shape and the wrong
amount, and picking a better single number is guesswork — how big a tile has
to be depends on the screen, the distance it is held at, and the eyes reading
it, none of which this code can measure. A persisted multiplier now sits on
top of whatever the fit chose (**default 1.35**, range 0.7–2.6), driven by
pinch, wheel, `+`/`-`/`0`, and a control on the board's own corner. It rides
`localStorage`, because a zoom you have to set again every encounter is a
setting you stop using.

**And FIT, because zooming in is not free.** A zoom deep enough to read a face
is deep enough to push half the board off screen, and this game's contract is
that every rival's plan is visible before it happens. So: one tap puts the
whole board back, and anything living that falls outside the viewport gets an
edge **pip** in its faction colour carrying how many are stacked behind it and
a ring when one of them is telegraphing an attack. The pips are DOM on the
stage, never paint on the canvas — a pan translates the canvas via the
compositor without repainting, so a marker drawn into the board would slide
away with the very thing it points at.

**What is about to happen, as a number.** `incomingThreats` in combat.js runs
every telegraphed attack through **`forecastAttack`** — the one place odds are
worked out — from the tile the rival will actually shoot FROM, and totals it
per target. The board draws that total over the operator's head: `-4`, or
**LETHAL**. Lethal is measured against the TOTAL, not the worst single hit:
two rivals each taking half your health off is the case that kills you and
exactly the one a per-attack marker hides. `test/smoke.mjs` asserts the badge
quotes the same chance and damage `resolveAttack` will roll against, because
in a full-information game a warning that does not match the roll is worse
than no warning.

**And FOCUS.** With five rivals telegraphing at once the board carried five
paths, five rings and five glyphs, all one colour at one weight — every frame
correct and the whole unreadable. Selecting an operator now brings forward the
threats aimed at THEM and drops the rest back to a quarter weight. Nothing is
hidden and nothing is added; only the weight changes, which is the one edit
that cannot cost information.

**Outline the region, do not paint every tile in it.** Move range was a
0.48-alpha wash on each of twenty tiles, each with its own 2px border — the
loudest thing on screen, and it was covering the *cover*: the props a player
moves toward were being obscured by the overlay saying they could move there.
Now a faint fill inside and a hard edge drawn only where the region STOPS.
Same information, a fifth of the ink.

**What I can do right now, in words.** Two lines under the selected operator:
`can hit:` ranks every reachable target best-first off `state.forecasts` (the
same map the board badges are drawn from, so the two cannot disagree), calling
a kill a kill rather than leaving a number to compare against a health bar
somewhere else on screen; and `incoming:` names who it is coming from, which
is the half a badge cannot hold and the half that says whether moving helps.

Modules: `combat` v20 (`incomingThreats`), `render` v24, `camera` v3
(pinch/wheel gesture, `viewRect`), `palette` v12, `input` v19, `main` v33.

## v33 — 2026-09-03
**Owner, on the v32 screenshot: "characters are way too big now. also there
should be new props available. use them sparingly."** Two separate faults
with one cause: everything on the board was sized against how much detail
its plate carried, never against the tile it stands on.

**A sprite is a body standing on a square.** `SPRITE_H` was 46 against a
32-wide tile, so an operator was 1.4 tiles across and nearly three
tile-heights tall — the unit covered the square it occupied, a rival one row
back was hidden behind the one in front, and the grid the whole game is
played on was barely visible. **29** puts a head at one tile width. Nothing
else changed: layout headroom (`computeLayout`) and the tap hit-box
(`input.js`'s `unitAtPoint`) already read that one constant, which is why
the sprites shrank and the touch targets stayed honest.

**Every prop plate is padded to the same 240px height by the cutter**, which
is right for storage and wrong for drawing. Fed one target height per cover
KIND (40 full / 24 partial), a rubbish bin came out as tall as the bear
statue and the statue came out taller than the people beside it. `PROP_H`
gives each prop its own height in board units against a standing person: a
jersey barrier is waist-high, a bin is chest-high, a tram-stop panel is over
your head. Width still follows the plate's own aspect, so nothing stretches.

**"Sparingly" is rarity, not spacing.** `assignPropArt`'s greedy pass keeps
repeats APART, and apart is not the same as rare — `backlot` was drawing the
bear statue twice, four tiles from itself. `RARE_PROPS` caps the statue and
the tram-stop panel at one each per board: they are landmarks, and one reads
as a place while two reads as a prop shop. The workaday props carry the
rest, and a cover tile still always gets art, because a tile the rules call
cover and the board draws bare is a lie about the board.

**And there ARE new props — sixteen of them, landed on `main` from another
lane while this was being written**, which is what the owner was remembering.
The street set (dumpster, cabinet, skip, cylinders, pipes, tank, carwreck,
hydrant, tyres, brazier, trolley, fence, sandbags, blocks, generator, lamp)
takes the pools from 4/4 to **11/12**, and it arrived with
`art-src/props/props.json` declaring each object's **real height in metres** —
the right answer to the sizing problem above, written down and **not wired to
anything**: `drawProp` was still using `tall ? 40 : 24`. So this release keeps
that manifest as the single source and makes the renderer read it. `PROP_H` is
derived as `SPRITE_H x heightM / 1.8`, mirrored into render.js rather than
fetched (render() is synchronous; a load arriving a frame late would draw the
whole street at the wrong size first) with a gate asserting the mirror and the
manifest agree, and a second gate asserting the pools match each prop's
declared cover class. The original eight now carry `heightM` too, so there is
one table rather than two conventions.

**A prop's height comes from its INK, never from its file.** The street plates
are padded to a fixed 192x288 cell and the objects fill wildly different
fractions of it — the burnt-out car's ink is **44%** of its frame, the
hydrant's is **96%** — so scaling by `naturalHeight` would have drawn the car
at less than half the size the manifest says it is while the hydrant came out
right. `scanInkBounds` already answered this for character plates and now
returns horizontal bounds as well, so a prop is also CENTRED on its ink: several
street cells are drawn off-centre and centring the frame stands the object
beside its own tile.

`ART_REQUEST.md` §11 records the sizing rule, the rationing rule, and the floor
quad a new background plate must declare.

**And the sprites came down again.** The owner's second look at the 32 build:
"still slightly too big characters in that pics (10% too big)." **29**, with
`PROP_H` rescaled by the same 0.9 so the props stay in proportion to the
people rather than growing relative to them.

**The plate is seated on the board now, not centred in the stage.** Owner,
with two blue lines drawn across a phone screenshot of `backlot` marking the
courtyard's near corner: *"blue lines show where the grid should start."* The
grid ended a long way above them, and the cause was not the grid: the photo
was `background: cover center` on `#stage` and the canvas was flex-centred in
the same box, so **both were centred and neither was placed against the
other** — and the courtyard's paving is not in the middle of its own picture
(its centre is at 54%/68%, because the plate is mostly building). Two
independent centrings cannot align two things.

`js/plates.js` gives each plate its **floor quad** — the flat ground a fight
happens on — as fractions measured off the picture, and `fitPlate()` in
main.js scales the picture so the floor's half-height equals the board
diamond's half-height and puts the two centres together. The grid's near
vertex lands on the paving's near vertex, which is where the lines were
drawn. A `#plate` element carries it, because a scrim left on `#stage` paints
*behind* a child rather than over it, and both it and the canvas read one
`--cam` custom property so a pan moves the yard and the grid as one object
instead of sliding one across the other. Seating it means it no longer covers
the viewport, so it closes into the stage colour with a vignette — a
photograph that simply stops draws a hard horizontal seam.

**More columns cannot make the grid fill the yard, and the reason is
arithmetic.** A board's bounding diamond is **always 2:1** — a tile is 32x16,
so the box is `(cols+rows-2)*16` by `(cols+rows-2)*8` whatever the
dimensions. The courtyard's paving is 2.78:1 and the schoolyard's asphalt
1.92:1. Matching the height is what puts the near corner where it was asked
for; the leftover is a strip of paving either side, which is how a yard looks.
Measured both ways anyway: **+2 columns with the layout left alone moves
nothing** — all seven win rates identical to the point (53/82/65/32/68/18/12),
because the new columns are empty asphalt on the right that no unit has a
reason to enter — and **+2 columns with every x stretched across the wider
board destroys the set**: backlot, the-yard and the-crossing to 0%, warehouse,
underpass and the-depot to 98-100%. Lateral distance is as load-bearing as
approach distance (v32 §10.5 found the same about rows). A genuinely wider
board is a per-encounter re-tune, not a bigger number.

Modules: `render` v23 (sprite height, `PROP_H` off the manifest, ink-boxed
props, `RARE_PROPS`), `input` v19, `camera` v2 (one `--cam` for board and
plate), `plates` v1 (new), `main` v31.

## v32 — 2026-09-03
**Owner, on a screenshot of `underpass`: "that background doesn't fit the
grid directions."** Correct, and it is a geometry problem with an exact
answer rather than a matter of taste.

**The board is a 2:1 isometric grid** (`TILE_W` 32, `TILE_H` 16), so a tile
edge runs at `atan(0.5)` = **26.57°** from horizontal — which is an
orthographic camera at **45° yaw, 30° elevation**, the same camera
`tools/render-frames.mjs` already cuts sprite frames from. A background has
to be rendered from that camera or its ground lines cross the tiles at every
angle but the right one, and the board floats on a photograph of a place
instead of standing in it.

**Judged, one by one.** `courtyard.jpg` and `schoolyard.jpg` are true iso
renders — building corners, fence runs and the floor diamond all on the
grid's own axes. **`dockyard.jpg` is a one-point PERSPECTIVE plate**: its
rails and paving seams run near-horizontal toward a vanishing point off
frame. It was carrying three of the seven encounters (`loading-dock`,
`underpass`, `the-crossing`); those move to the two that fit. It stays in
the repo — it is a good picture, and it would serve as a title card, where
nothing has to line up with it.

**The cost of that fix is honest and worth stating: two backgrounds now
carry seven encounters**, which is repetition a player notices by the third
block. `ART_REQUEST.md` §10 is the new section — the camera spec, a
ten-second test (lay the grid over the plate; ground lines parallel to tile
edges or they are not), the verdict table above, and a shopping list of six
more subjects in the right camera with frame requirements that can be
checked before delivery.

**A gate, so this cannot come back.** `smoke.mjs` now refuses any encounter
pointing at a known perspective plate, or at an unknown one, and pins the
26.57° derivation next to it — change `TILE_W`/`TILE_H` and every background
in the repo needs re-judging, so that fact lives in the suite rather than in
prose somebody has to remember to read.

**BIGGER BOARDS — and the owner had to correct me once: "I didn't mean
bigger characters, I meant more squares."** That was what I measured, but I
stopped at "it breaks balance" instead of growing the board properly, which
was the wrong place to stop.

**Growing a board means moving what is anchored to its edges.** Different
things are pinned to different edges: the crew spawns with its back to the
bottom **and that edge is cover**, rivals and reinforcements enter from the
top, extraction pads sit on the far edge, and props belong in the middle.
Shift everything uniformly and the crew ends up in open ground; shift
nothing and the new squares are dead margin.

**COLUMNS are the safe axis, and that is a measured result rather than a
preference.** Growing ROWS lengthens the crew's approach, which is the most
load-bearing number on every map: +2 rows reads **0% on all three deadline
missions** because the crew can no longer cross in time, while the survive
maps get *easier* (warehouse to 100%) because rivals take longer to arrive.
Growing COLUMNS leaves approach distance alone and only adds lateral room:
at **+2 columns, six of seven encounters do not move at all**. Every board
is 2 wider now — 13x9 and 11x10, about 20% more squares.

`loading-dock` is the one that moved, 67% to **82%**, and the reason is that
it is the narrowest map (9 columns) so +2 is a 22% width increase and the
crew gains real room to spread. Still inside the band, and recorded here
rather than tuned away.

**+4 and +6 columns were also measured and rejected**: +4 takes the depot to
0%, +6 takes warehouse to 100%.

**A REAL BUG, found by a throwaway script's sanity assertion and not by the
suite.** Growing the boards meant checking nothing collided afterwards, and
that check failed immediately on the CURRENT data: **`the-depot` had been
spawning its shotgun grunt and its cache on the same tile (5,2) since v26** —
two stacked units, live on gh-pages through v31. Every depot number from v26
onward was measured on that board. Unstacking it moved the map from 13% to
**0%**, because the stack had effectively neutralised the grunt; re-tuned
with the cache at 4 HP and the grunt screening from (5,4), it reads **12%**.

`smoke.mjs` now asserts what that script asserted: no two things spawn on
one tile, nothing spawns inside full cover, and no spawn, arrival point or
extraction pad sits off the board.

- `test/smoke.mjs` is 130 checks (was 127).
- `test/balance.mjs` green on all seven: 53 / 82 / 65 / 32 / 68 / 18 / 12.
  The background swap moves nothing, which is the point; the two that did
  move are `loading-dock` (the wider board) and `the-depot` (the unstacked
  spawn), both explained above.
- No module changed, so no tokens moved; `encounters.json`, the suite and
  the docs are the whole diff.

## v31 — 2026-09-03
**Reinforcements** — `MST_PARITY.md` §2.4, and the owner's note when it was
first listed: *"that's great for later.. it will make longer survive rounds
work."* It does, and the reason is the problem it fixes: on a survive map,
wiping the opening roster meant coasting for three rounds with an empty
board while the objective still said HOLD. The countdown was the whole
encounter once the fight was over.

**An arrival is announced before it lands.** `ARRIVAL_NOTICE` is one round:
the tile is marked, the rival is named on it (`Track · NEXT ROUND`), and it
appears there on the round it said. A spawn nobody could see coming would
break the promise every other system in this game keeps, and there is no
version of "surprise reinforcements" that survives a full-information
contract.

**They land at the TOP of the player's turn**, not mid-enemy-phase. A rival
that materialised during the phase would act on the turn it appeared, which
is a spawn nobody could have played around even having seen it.

**An arrival never lands on top of somebody.** Its declared tile if free,
otherwise the nearest free one, ties broken on tile key so it is
deterministic. A rival that quietly failed to show because an operator was
standing on its square would be a promise the board made and did not keep.

**Clearing the board is no longer automatically a win.** With rivals still
due, an empty board is a lull rather than a victory — handing the win out
there lets the player skip the half of the encounter the schedule exists to
provide. `eliminate` and the "killing them all also wins" shortcut both now
require the schedule to be empty too.

**THE INTERESTING RESULT IS ON `underpass`.** Bolting two extra rivals onto
its existing five took it from 27% to **0%** — the hardest map in the game
does not have room for more bodies. So the roster was SPLIT instead: the
same five, three at round one and two arriving at rounds 3 and 5. That reads
**32%**, so staging the pressure made the hardest map slightly *fairer*
without making it emptier, which is the mechanic doing exactly what it is
for. `backlot` keeps its full opening roster and gains two arrivals on top:
57% to 53%, still comfortably in band.

**Arrival timing is a curve to measure, not to nudge by eye.** Moving both
of `underpass`'s arrivals one round later reads **87%** — a 55-point swing
for two rounds of delay. The numbers are in the encounter's own
`_reinforceNote`.

**A sweep of mine clobbered the roster and I caught it in the output.** The
first `underpass` sweep invented five enemies and five positions rather than
reading the encounter's own, so every cell measured a map that does not
exist. Restored from git and re-run against the real spawns — the lesson
being the one this log keeps relearning: tune against the gate, and against
the real data.

- `test/smoke.mjs` is 127 checks (was 121): the schedule surviving a boot
  with nothing landed, an arrival marked a round early, landing on the round
  it promised and into the player turn, never landing on an occupied tile,
  an empty board with arrivals pending not being a win, and an unknown enemy
  id being consumed rather than crashing or retrying forever.
- `test/balance.mjs` green on all seven: 53 / 67 / 65 / 32 / 68 / 18 / 13.
- Tokens: `combat` v19, `input` v18, `render` v22, `palette` v11, `main` v29.

## v30 — 2026-09-03
**The level-up pick — where the Mewgenics loop actually lands.** `awardXp`
had levelled operators since v20 and paid HP for it, and that was all a
level was: a stat curve. GDD §5.1 says *"every level-up spends a skill slot
on any line"*, and until now there was nothing to spend it on.

**A level grants a SLOT; a slot buys ONE of THREE.** The slot is granted in
`awardXp` and spent by `learnSkill`, deliberately in two places: the pick is
a decision the player makes on the result screen, and an engine that picked
for them would be the class box coming back in through the side door. The
three are drawn from the whole pool, any line, minus what the operator
already holds — **including skills the current weapon cannot use**, because
§5.1's payoff is a build that is inert now and goes live when a gun drops,
and an offer that only ever showed what works today could never make that
build. Such a card is dashed and says *inert with this weapon*.

**Offers come from the encounter's own rng**, so the same seed always shows
the same three: a replayable offer is a testable one, and a player who
reloads to reroll is a player the design has already lost. An offer is
stable across re-renders and a fresh three is drawn only once a slot is
spent.

**The pick is made BEFORE the next block, never during one.** Continue is
disabled while a slot is unspent and says how many are left; a slot carried
into a fight would be a decision the player forgot they had. Under AUTO the
first card is taken automatically, so an unattended run never stalls on a
screen nobody is looking at. Progress persists per run in `crewProgress`
(kit plus unspent slots), and the saved kit REPLACES the def's starting
loadout on restore rather than adding to it — the starting two are already
the first two entries of what was saved.

**The kit is capped at four.** Beyond that the phone's action row wraps and
the kit stops being readable at a glance; a level past the cap still pays
HP. `learnSkill` refuses anything not on the offer: the three on screen are
the rule, not a suggestion, and a crafted call reaching past them would make
them one.

**Pace, honestly.** `xpToNext` is 20 + 15 per level and a win pays 10 + 8
per kill, so an operator with a kill or two levels after the first or second
block and reaches three or four skills by the end of the seven — two or
three picks per run. Whether that is the right pace is a playtest question.

**One bug caught in the browser check, not by a gate**: after the pick,
Continue was enabled but still read "Pick 1 skill first" — the label was
only ever overwritten, never restored. It is copied before being replaced
now and put back when nothing is pending.

**Layout note.** Three cards across a 390px phone wrap their blurbs into
tall narrow columns. It fits without scrolling and every word is readable,
but stacking them on the narrowest screens is worth a look once someone has
picked a few for real.

- `test/smoke.mjs` is 121 checks (was 114): a level grants a slot without
  the engine spending it, an offer is three-from-anywhere-not-held and
  stable, the same seed offers the same three, learning spends the slot and
  keeps the starting kit and draws fresh next time, no slot / duplicate /
  off-offer all refuse without spending, the cap holds and a level past it
  still pays, and a knife carrier is offered a gun skill.
- `test/balance.mjs` unchanged and green on all seven — the pick happens
  between encounters and the gate plays them singly.
- Tokens: `combat` v18, `input` v17, `autoplay` v6, `main` v28.

## v29 — 2026-09-03
**Owner: "I never said that only one type of skills class is available to 1
unit. treat them like categories."** Correct, and `GDD.md` §5.1 already said
so — *"No fixed class archetypes... class is the label a particular
combination produces, never a box a unit is locked into"*. v25-v28 keyed the
kit on `role`, which is precisely the archetype §5.1 rejects: every melee
operator had the identical Cleave + Takedown, every gunner the identical
Snap Shot + Overwatch. My fault for building the cheap version without
reading §5.1 first.

**Skills are now LINES — categories a loadout draws from.** Six, from §5.1's
own table: Slasher (aggression), Shiv (positioning), Marksman (precision),
Enforcer (control), Bruiser (impact), Anchor (zone). Twelve skills across
them, and **every one of the fourteen operators has a kit that crosses two
lines** — a roster where each unit was a pure line would be the class box
wearing new names, and the gate asserts the crossing rather than trusting it.

Six are new: **Backstab** and **Openings** (Shiv), **Steady** (Marksman),
**Cripple** (Enforcer), **Wallop** (Bruiser), **Planted** (Anchor).

**Backstab is the flanking skill and this engine has no facing** — sprites
mirror, units do not turn — so a true back-attack would mean adding one.
"Flanked" is instead *the rival is adjacent to one of your OTHER operators*,
which is the tactics-genre reading of the same idea and is the better version
on a three-operator crew: it rewards the PAIR rather than one unit's
footwork. `abilityTargets` only offers flanked rivals, so the board never
invites a swing it would then refuse, and the bot gets the rule for free
instead of reimplementing it.

**The flank bonus is resolved PER TARGET.** A single options object computed
once would have paid Cleave's bonus on every body in the swing regardless of
who was actually engaged.

**A skill the weapon cannot use stays on screen and says why.** §5.1 is
explicit that a build going inert-then-live when a weapon drops is the
payoff, and a skill the player never saw is a payoff they will not notice
arriving. Verified end to end: Blade holding a knife shows SNAP SHOT /
MARKSMAN dashed and dimmed; hand him a pistol and it goes live, with a
RELOAD button appearing beside it.

**Cripple takes tiles off the move budget in `moveRange` and nowhere else**,
so every reader — the highlight, the telegraph, `approachTile`, both bots —
sees the shortened reach without learning the rule. Floored at 1: a unit
pinned to zero can be farmed from range with nothing it can do, which is a
different game.

**Planted is read off the BOARD, not stored on each ally**, so it starts and
stops working the moment somebody moves. A test caught me measuring it
wrong — moving the protected mate also changed whose cover it stood behind,
so the assertion was reading two rules at once.

**One regression, caught by measurement.** AUTO on `the-crossing` fell from
27% to 8%, and the cause was v28 rather than the skills: the free swing on
the way to an extraction pad now walked the operator to the BEST firing tile,
which drags them off the route to go and find cover. On an objective run the
swing may not move you — 27% restored.

**Barricade finally has a bot rule**, closing the gap `MST_PARITY.md` §3 has
carried since v25 (never used, therefore never measured). Across 420 runs the
auto-bot now uses ten of the twelve skills — Snap Shot 543, Shove 178,
Overwatch 100, Steady 88, Cripple 79, Backstab 61, Takedown 60, Cleave 16,
Barricade 2, Wallop 1. **Openings and Planted are still unused**, recorded
here rather than quietly omitted.

- `test/smoke.mjs` is 114 checks (was 107): every loadout crossing two lines,
  two operators of one role having different kits, the weapon gate refusing
  and explaining, Backstab offering nothing when nobody is engaged, the flank
  bonus landing per target, Cripple shortening move range but never to zero,
  and Planted lifting only while the anchor stands next to you.
- `test/balance.mjs` green on all seven, unchanged: 57 / 67 / 65 / 27 / 68 /
  18 / 13.
- Tokens: `abilities` v2, `grid` v4, `combat` v17, `input` v16, `autoplay`
  v5, `main` v27. One token per module — `abilities.js` was left importing
  `grid.js?v=2` while everything else had moved to v4, which is the
  instantiate-it-twice bug this repo has paid for before.

## v28 — 2026-09-03
**"Do they still automatically bump into others?"** — owner, and the answer
was yes, in the worst possible way.

**A tap on a rival ran the operator to the CHEAPEST tile that could reach
it.** `approachTile` had scored on move cost alone since Milestone 1, which
was fine when cost was the only thing a tile had. By v27 it was not: v6 gave
tiles cover, v18 gave them hazards, and v24 made the DISTANCE travelled into
momentum — damage on the swing, evasion until you spend it. Measured over
400 one-tap attacks where a real choice of firing tile existed, the old
default **banked less momentum than an available alternative 80% of the
time** and **stopped in the open when cover was on offer 20% of the time**.
The single most common input in the game was systematically fighting the
systems built around it, and the forecast badge added in v26 was dutifully
quoting the odds from a tile the player never chose.

**`firingTileScore` replaces "cheapest" with "best"** — cover against the
target, exposure to everyone else, hazards priced in HP, and distance as a
small positive so a tie goes to the longer run. Same 400 cases afterwards:
cover 20% to **0%**, momentum 80% to **30%** — and that residual 30% is
correct rather than remaining error, since those are the boards where the
longest run costs cover and the scorer rightly refuses it.

**And the player picks.** A tap that can already fire from where the
operator stands still fires immediately, and so does one where there is only
one place to shoot from — no extra taps where there was nothing to decide.
A tap that WOULD MOVE YOU now offers the firing positions instead, each
labelled with the odds and damage it would give, the best one marked; tap a
tile to take it, or tap the rival again to accept the default. That is the
difference between a game that moves you and a game you move.

**Aiming replaces the ordinary overlays outright** rather than layering on
top of them: move range plus attack targets plus firing positions is three
meanings in one colour field and the player cannot tell which tap does what.
The other rivals' forecast badges are suppressed for the same reason — the
board is asking one question and their odds answer a different one.

**The labels are painted OVER the bodies, the tile markings under them.** A
screenshot caught the second option's label sitting behind the very operator
being asked to move, which is the one thing a position chooser must not
hide.

**`window.__turf.tap(gx, gy)`** is new: a tap in grid coordinates down the
real input path. The browser check for this feature first synthesised
pointer events at guessed pixel offsets, missed the sprite by a few pixels
and silently reported "no targets" — a test that exercises the input path
should not have to guess where the input path is.

- `test/smoke.mjs` is 107 checks (was 101): the default preferring cover, a
  hazard never being the default, options coming back best-first each with
  its own forecast, firing from a tile you chose rather than the one scored
  best, a tile that is not on offer being refused without eating the turn,
  and an empty gun offering no positions at all.
- `test/balance.mjs` is unchanged on all seven, and that is expected rather
  than suspicious: its bot calls `attack` directly and never takes the
  one-tap path, so this change is invisible to it. The 400-case measurement
  above is the evidence, not the gate.
- Tokens: `grid` v3, `combat` v16, `input` v15, `render` v21, `palette` v10,
  `main` v25.

## v27 — 2026-09-03
**`MST_PARITY.md` §2.3, and the owner's direction that bosses come after
mechanics.** Through v26 every weapon fired every turn, forever, which is
why a turn in TURF asked roughly one question: who do I shoot.

**MAGAZINES.** `js/ammo.js`. A ranged weapon holds `mag` rounds, firing
spends one, and **reloading is your action and never your move** — so an
empty turn is still a turn you spend going somewhere. That is the whole
design: it hands the movement economy (v24) and the ability kit (v25) the
empty turns they were previously competing with a free attack for. Melee
has no magazine at all: a knife does not run out, and that reliability is
precisely what melee trades its range for.

The round is spent inside `resolveAttack` and nowhere else, so every firing
path pays for it — an ordinary swing, an ability, and an overwatch reaction
all funnel through one function rather than three call sites remembering.

**Enemies reload on the same rule and TELEGRAPH it** (`ai.js` returns a
`reload` intent, drawn as an open bracket rather than the attack marker). A
rival standing still because it has nothing chambered would otherwise read
as a bug rather than a beat — and the window it opens is only worth having
if the player can see it. It backs OFF while reloading, since a unit with
nothing to fire wants distance rather than a knife fight.

**`ammo.js` is its own leaf module for a structural reason**: combat.js,
ai.js, autoplay.js and render.js all need to ask "is this empty", and ai.js
CANNOT import combat.js — combat.js imports ai.js, so the pair is circular
(the same constraint that put `recomputeWeapon`'s result on `unit.weapon`
rather than behind a getter). A predicate copied into four files is the
third-copy bug this codebase has paid for twice.

**An ABSENT round count means full, not empty**, and that is load-bearing
rather than defensive: any path that puts a weapon on a unit without seeding
the count — a direct assignment, a future pickup, a test poking at
internals — would otherwise hand back a gun that is silently out of rounds.
Only a real zero, arrived at by firing, is empty. A test caught this by
swapping a weapon the way no shipping code does yet.

**THE BALANCE CONSEQUENCE IS THE HEADLINE, and it is not a bug.** The rule's
effect scales with how RANGED each side is, and the encounters were tuned
when ammo was infinite. Measured across all seven: `warehouse` (crew 0/3
ranged, foes 2/6) went 65% to 98% because the crew lost nothing and the
rivals lost a third of their shooting; `underpass` (crew 2/3, foes 1/5) went
17% to 0% for the mirror reason; and `the-yard` (0/3 against 0/5) did not
move by a single point, which is what confirms the mechanism rather than
leaving it a story. Magazine size was swept at 3/3/2, 4/4/3, 5/5/3 and
6/6/4: at 5 and above the bots essentially never run dry in a 5-9 round
encounter and the rule is inert, at 3 it distorts every rate by 20-30
points, and **4/4/3 is the only setting that leaves all seven near their
pre-ammo numbers**.

**`the-depot` had to be re-tuned and is bimodal.** Its rivals are 2/3
ranged, so magazines cost THEM more and it flipped from 25% to 100%.
Restoring the fourth enemy put it at 0%, and it stays at 0% at every cover
layout, roster and cache position tried — the mission is a race, so enemy
count is a cliff there. Cache HP turned out to be the one lever with fine
grain (6 → 100%, 10 → 13%), which my scratch harness had reported as having
no effect at all: the gate is what gets tuned against, not a side script.
Cache position is worth a warning in its own right — it is **non-monotonic**
(y=1 → 100%, y=2 → 0%, y=3 → 98%) because y=2 is the chokepoint between two
dumpsters, so it must not be "fixed" by nudging.

**Reload sits with the ABILITIES, not with Cancel and End Turn**, because it
is the same currency — what you spend your action on instead of a swing or a
kit move. Putting it in the utility row first pushed the phone panel to five
rows and wrapped AUTO onto its own line, costing real board height. Its cost
badge doubles as the ammo readout (`RELOAD 0/4`).

Ammo draws as a pip row UNDER the HP bar, with spent rounds kept as dark
slots — momentum's pips are above it and warm, ammo's below and cool, so the
two resources cannot be read as one strip, and "one of three" and "one" are
different facts that only a row keeping its empty slots can tell apart.

- `R` on the keyboard and X on the pad reload; never Start, which is the
  arcade shell's hold-for-home.
- Both bots reload. That is not a system the balance bot is meant to ignore:
  it is the only way an empty gun ever fires again, and a bot that never
  reloaded would report the mechanic as a difficulty spike rather than a
  rhythm.
- `test/smoke.mjs` is 101 checks (was 92): melee carrying no magazine, the
  absent-means-full rule, the round being spent whichever path fired, an
  empty gun not being offered a shot the board would then refuse, the
  action-not-move cost, a full gun and a knife both refusing, the enemy
  telegraph, and an enemy actually reloading after telegraphing it.
- `test/balance.mjs` green on all seven: 57 / 67 / 65 / 27 / 68 / 18 / 13.
- Tokens: `ammo` v2 (new), `combat` v15, `ai` v6, `input` v13, `render` v19,
  `palette` v9, `autoplay` v4, `main` v23.

## v26 — 2026-09-03
**`MST_PARITY.md` §2.1 and §2.2, in order.** Two items off the roadmap
written yesterday, and both turned out to be about the same thing: a
promise this game makes and had stopped keeping.

**THE FORECAST.** v24 added a rule that silently modified a hit chance the
board never showed, which in a game whose whole contract is full
information is the one unforgivable kind of change. `forecastAttack` is now
the ONE place the odds are worked out and `resolveAttack` calls it — so the
number quoted and the number rolled against are the same code, not two
copies that drift. The gate asserts that equality directly.

It draws as a badge over every target the selected operator can reach —
`70% · 4`, or `70% KILL` when it finishes them — rather than as a hover
tooltip: touch has no hover, and a number you have to go and ask for is a
weaker promise than one that is simply there. The keyboard/pad cursor also
gets the REASON in the HUD (`-30% their cover · -18% they ran · +1 your
run · 2 tiles to close`), because a number a player does not trust is not
information.

**A forecast is taken from the tile you would SHOOT FROM, not the one you
are standing on.** `orderAttack` steps you into range first and cover is a
property of where you end up, so a forecast from the current tile would
confidently quote the wrong number on exactly the shots that need a step.

**TWO NEW MISSION TYPES, and the game's first clock.** `extract` (get N of
the crew onto the pads) and `destroy` (break the cache), plus `deadline` on
either. Before this the game had exactly ONE way to lose — a crew wipe —
and now it has three: the deadline, and falling below an extraction's
`need`. `state.win` was already data (GDD §3), so each mode is a clause in
`checkWinLoss` plus encounter JSON.

A cache is a **third faction** rather than a new entity type, because "a
thing on a tile with hp that can be attacked" is what a unit already is:
`attackableTargets` filters on `faction !== mine`, and `livingEnemies` and
`ai.js` both filter on the names 'enemy' and 'player', so an objective is
attackable by both sides and invisible to the win check and the enemy brain
without either learning anything. The gate asserts the rivals never target
it — otherwise they would spend the encounter beating up a crate.

**`need` IS ABSOLUTE, and clamping it to the living was a real fault.** With
`Math.min(need, alive)` a crew that lost somebody needed fewer bodies on the
pads, so losing an operator made the mission EASIER and the cheapest way to
pass a 3-of-3 extraction was to let one die. Falling below `need` is a loss
now.

**BOTH NEW ENCOUNTERS WERE TUNED BY MEASUREMENT, AND BOTH ARE CLIFFS.**
`the-crossing` with open pads was 0% at four rounds and 100% at five — an
uncontested extraction is arithmetic, not a fight — so a holder and a
control grunt stand ON the approach, which is what makes it 18%.
`the-depot` measured 0% at every cache-HP, deadline and roster combination
tried, and the cause was not the encounter: the gate's bot targets the
NEAREST thing that is not its own, which always answers "an enemy", so it
never attacked a cache once. Two caches at opposite ends is still 0% at
every setting (it asks the crew to cross the board twice); one cache between
two dumpsters is 25%. The third-versus-fourth enemy is another cliff, 20% to
0%. Every number is recorded in the encounters' own `_note` fields.

**The gate's bot had to learn the objective**, and that is a principle
rather than a fix: it is meant to ignore every SYSTEM — cover, hazards,
knockback, the kit — because that is what makes its rate a floor, but a bot
that ignores the GOAL reports 0% on an extraction map, which is a fact about
the bot and not about the encounter. It was also walking past five armed
rivals without ever swinging back and being wiped in 34 of 40 runs; taking
the free swing on the way out is not cleverness, it is not being suicidal.

**Two readability faults, both found on a screenshot rather than by a
gate.** The cache fell through to the humanoid fallback and drew as a third
gang member standing very still; it is a strapped crate now, with a reticle
above it, because this board is full of crates as cover. And the extraction
pads opened OFF SCREEN on the very frame the player is told to go and stand
on them — the opening shot now frames the crew and the mission together.

**One crash, caught by asking the question the browser test could not.** AUTO
had been verified in a browser on encounter ONE, and widening its target
filter to everything-not-mine (so a cache is a target like any other) also
let a WEAPONLESS crate into its threat model — `f.weapon.range` on a cache
crashed the switch outright on the destroy map. The gate now drives AUTO
through every encounter, which is the coverage that was missing: a bot that
throws is worse than a bot that loses.

- `test/smoke.mjs` is 92 checks (was 78): the forecast equalling the roll,
  the from-tile rule, no forecast for a shot that is not on, both new loss
  conditions, a cache being a target like any other, the enemy brain never
  aiming at one, and AUTO reaching a result on all seven encounters.
- `test/balance.mjs` green on all seven: 53 / 67 / 65 / 17 / 68 / 18 / 25.
- AUTO across the seven: 60 / 100 / 100 / 93 / 100 / 27 / 100.
- Tokens: `combat` v13, `input` v11, `render` v17, `palette` v7, `main` v20,
  `autoplay` v3.

## v25 — 2026-09-03
**Owner, on the v24 build: "zoom in a bit on mobile, things are hard to see
now. there are no actions at all, fighters just bump into each other and I
can't see who is going where. we might want an auto-battler switch."** Four
complaints; the first two were blocking any judgement of the rest.

**THE BOARD MAY BE BIGGER THAN THE SCREEN NOW.** `js/camera.js`. Fitting the
whole board and making it legible are different requests, and on a phone they
disagree: an 11-tile grid in portrait fits at ~1.0-1.3x, which delivers a 32px
tile as a 32px tile. The fit is a FLOOR now (`MIN_TILE_W` 46), the board
overflows, and the camera gives it somewhere to look — drag to pan, plus a
follow that centres the selected operator and the acting enemy. **No second
rAF**: `anim.js` owns the only loop in this game, so the follow is a CSS
transition and a camera sitting still costs nothing. A drag is never also an
order — camera.js recognises it in the capture phase and `input.js` swallows
that pointerup.

**Filling the leftover height was tried and rejected ON THE SCREENSHOT.** An
isometric 11x9 board is wide and short (320x222) and a phone is tall and
narrow, so zooming until the height is full crops nearly half the width — and
a game whose contract is that you can see every enemy's plan cannot show you
half the enemies. The vertical letterbox is geometry, not waste. What WAS
waste: `computeLayout` reserved three tiles of bottom margin, invisible while
the board always fitted, a band of dead screen once it could be scaled up.

**A real bug found by measuring rather than assuming.** The board was scaled
for a viewport that no longer existed — 644px of board in a 620px stage —
because the bottom bar grows a row when a selected operator carries momentum,
and shrinking `#stage` fires no window resize event. A `ResizeObserver` on the
element is the only thing that catches it.

**"I can't see who is going where."** The enemy phase has TWO beats per enemy
now instead of one: LOOK (name it, spotlight it, point the camera at it, hold
340ms) then ACT. Resolving both in one frame is exactly why it read as
bumping — the unit that moved and the unit that hit you were only ever seen
after the fact, in their new positions, with nothing tying either to a name.
Plus `drawIntentPath`: a dashed line with an arrowhead from each enemy's own
feet to where it is going. A diamond on a destination tile says WHERE; with
four enemies telegraphing at once it does not say WHO.

**"There are no actions at all."** True, and it was the compromise v24 made
knowingly: momentum bought a flat +1 damage because there was nothing else to
spend it on. `data/abilities.json` + `js/abilities.js` close the loop —
**you move to afford the thing you then do**, which is the Metal Slug Tactics
engine this game keeps citing. Six, by role, so the 14-strong cast is covered
without hand-authoring 28:

- **Cleave** (melee, 2) — weapon damage to every adjacent rival.
- **Takedown** (melee, 3) — +3 and a two-tile shove. The full-move finisher.
- **Snap Shot** (ranged, 2) — two shots, each -15%.
- **Overwatch** (ranged, 2) — hold fire; the first rival to move into range
  during their turn takes a shot. **The only reaction in the game**, and the
  answer to a board where crossing open ground was free.
- **Shove** (control, 1) — 1 damage, 3 tiles, never misses. Pure positioning.
- **Barricade** (control, 2) — low cover on an empty tile beside you.

An ability IS your action, never an extra one, and it charges its own cost
rather than emptying the pool. `resolveAttack` grew an options argument so an
ability bends one attack instead of this codebase growing a second damage
pipeline — the third-copy bug the hazard work already paid for once.

**Enemies deliberately have no kit.** Their variety is `behaviour` (ai.js),
expressed entirely through where they choose to stand, which the telegraph can
draw. A kit would have to telegraph "and then it will Cleave", and six of
those on one board is a wall of text, not full information. Same reasoning as
v24's sync cut.

**Two bugs the gate caught that a playtest would have missed.** Enemies got
the whole player kit, because `role` is shared and `abilitiesFor` matched on
it alone. And Snap Shot's `-0.15` was read as an ABSOLUTE hit chance rather
than a modifier, turning a 70% ability into a 5% one — `accuracy` (replaces)
and `accuracyMod` (shifts) are separate fields now for exactly that reason.

**The auto-battler** (`js/autoplay.js`, the AUTO switch). Not a new bot: it is
the tactical bot from v24's experiment, the one that scored cover and exposure,
won 92% against the naive bot's 57%, and proved the first negative momentum
result was the heuristic's fault rather than the design's. The strongest
measured player-side behaviour is the only honest thing to put behind that
switch. It plays through the same command functions a tap calls, one operator
per tick at a watchable pace, so what you are seeing is the real game.
Measured over 300 runs: **91% wins, 1344 abilities used** (snapshot 833,
takedown 225, overwatch 155, shove 117, cleave 14).

**Honest limit: the bot never uses Barricade** — it has no rule for it. That is
a gap in the bot, not evidence about the ability, and it does mean nothing has
yet measured whether Barricade earns its cost. Recorded in `MST_PARITY.md` §3
rather than quietly left out.

**`MST_PARITY.md`** is new: what parity does and does not mean, what v24-v25
closed, and the ordered rest — including the sequencing trap, that a branching
run map before more objective types is a menu in front of the same fight.

- `test/smoke.mjs` is 78 checks (was 68): a kit per role and none for the
  enemies, the momentum price, that a refused ability neither half-happens nor
  eats the turn, cleave's one-cost-many-hits, that no second barrel is fired
  into a body, shove's flat damage, and that overwatch fires once and never
  survives its phase.
- `test/balance.mjs` unchanged and green: 53 / 67 / 65 / 17 / 68.
- Tokens: `combat` v11, `input` v10, `render` v14, `palette` v5, `main` v17,
  `camera` / `abilities` / `autoplay` v1 (new).

## v24 — 2026-09-02
**The movement economy.** Through v23 there was no reason to move once a
unit was in range: moving cost nothing and bought nothing, so standing
still and shooting was dominant and every board knotted into a scrum by
round one. Metal Slug Tactics — half this game's stated brief — is built
on the opposite. This is that engine, cut down to what survived
measurement.

**`js/momentum.js`, two rules and one pool.** A unit banks one point per
tile it moves under its own power (`MOVE_CAP` 4 — a knockback is not
momentum, being shoved is not running). Unspent, each point is `-6%` to
be *shot* — never stabbed, since a knife at one tile does not miss
because you jogged, and capped below partial cover's `-30%` so cover
stays a decision. Spent on a swing, four points are `+1` damage. **The
swing spends the pool**, so the same points are damage *or* evasion,
never both, and running-then-holding-fire is a real play.

**Visible, because this game promises full information.** Momentum draws
as pips over the HP bar on every unit, friend or enemy; the selected
operator's HUD line spells out what its run is worth both ways; the
damage floater reads `5 (+1)` rather than an unexplained 5; and
`ai.js` folds a target's evasion into its focus scoring, so the
telegraph never promises a shot it is unlikely to land.

**THE SPEND RULE IS NOT A FLOURISH — it is the fix for a measured
failure.** With momentum permanent, evasion systematically favoured
whoever was chasing, and the AI chases every single turn while an
operator holding a firing line banks nothing. Measured against a
positional bot, the skill gap *narrowed* — +46 points to +19 — which is
the exact opposite of the intent. Spending it on the attack means an
enemy that runs in and hits you is stationary by the time you shoot back.

**A third rule was designed, built, measured three ways, and CUT.** Sync
— attacking a target an ally also covers adds a follow-up from that ally
— is straight out of MST and does not survive contact with this game.
Free, one follow-up per covering ally: `the-yard` went from 68% winnable
to **0% on that rule alone**, because anything multiplied by "allies in
range" pays the side with more bodies and this roster is "weaker but
numerous" by design (GDD §10) — the player is never that side. Capped at
one partner: same collapse, the enemies always had one. Gated on the
partner still carrying momentum (so it costs holding that ally's fire):
symmetric, safe, and **inert** — a bot built to set syncs up deliberately
scored 72% against 92% for the same bot ignoring them, because half of
one ally's weapon never repays that ally's whole attack, and raising the
share until it did would just be "attack twice". The finding is written
into `momentum.js`'s header rather than deleted, because it is the
obvious next idea and someone will have it again.

**How any of this was known.** Four bots against all five encounters,
120 seeds each, with a checkout of v23 as the control column: the naive
bot from `balance.mjs`, a *runner* that always repositioned to the
furthest tile it could still hit from, a *tactical* bot scoring cover and
exposure, and a *sync-seeker*. The runner's first numbers were the whole
reason this was not shipped a day earlier — it lost 23 to 52 points on
four of five encounters — and the tactical bot is what proved that was
the heuristic's fault and not the design's. The control column reproduces
v23's win rates exactly (37/39/64/24/68), which is what makes every other
column mean something.

**Honest limits.** Evasion barely moves the needle in bot play (±1 point
across a 2.25x range of `EVADE_PER`) because bots always attack and so
always spend it; it exists for the human play the bots cannot find.
`DAMAGE_PER` is quantised by `Math.floor` over a range of four, so it is
a cliff rather than a dial — 0.25 and 0.34 are 23 points apart in the
naive floor. Both are noted here so the next person tuning them knows
which one is a knob.

- `test/smoke.mjs` is 68 checks (was 61): the cap, melee exemption,
  the logged momentum the animator reads, the spend-on-attack interlock,
  the reported `base`/`bonus`/`evade` breakdown, and that momentum never
  survives its own turn on either side.
- `test/balance.mjs` still green on all five: 53 / 67 / 65 / 17 / 68.
- Tokens: `combat` v10, `ai` v5, `render` v13, `anim` v5, `input` v9,
  `palette` v4, `main` v16, `momentum` v1 (new).

## v23 — 2026-09-02
**"The characters looked very pixelated" — they were, and the cause was
the board throwing the art away twice.** Owner, on a phone screenshot of
v22.

- The character plates are **288px illustrations** (9-12k colours;
  `art-src/sprites/README.md` is explicit that they were cut for
  illustration fidelity, not retro pixel art). The board rendered at its
  logical size — about 320px wide — so `drawUnitSprite` nearest-neighbour
  downscaled a plate **6.3x** to `SPRITE_H`, sampling roughly every sixth
  pixel and discarding ~97% of it. CSS then magnified that loss back up
  ~3x on a phone. Detail destroyed once, then enlarged.
- **Fixed by supersampling**: the canvas backing store is now
  `SUPERSAMPLE` (3) times the board's logical size, and `render()` scales
  the context by the factor it reads back off the canvas. Every draw call
  keeps working in plain board units and knows nothing about it — no
  coordinate maths moved. `image-rendering: pixelated` came off `#board`,
  since forcing nearest-neighbour on top of a supersampled buffer throws
  away exactly what the supersample exists to keep.
- **A simpler fix was tried first and rejected on the evidence.** Doing a
  high-quality resample (LANCZOS-equivalent) at the old resolution rings
  against the plates' hard alpha edge and speckles red/green/blue along
  the silhouette — visibly worse than the nearest-neighbour it replaced.
  Checked as an image before it went near the game. Smoothing is only
  enabled now because at SS=3 a plate lands at ~138px instead of 46, where
  averaging reads as detail rather than as fringing.
- **This broke tapping, and would have shipped silently.** `input.js`
  scaled a click by `canvas.width / rect.width` — which is now 3x the
  logical width, putting every tap a third of the board away from where
  the player pointed. It scales off `layout` instead now; everything
  downstream (`screenToGrid`, `unitAtPoint`, `TILE_W`, `SPRITE_H`) is in
  board units. Verified by dispatching a real pointer event at a unit's
  drawn position and asserting that unit gets selected, at DPR 3.
- No change to the game, the board layout, or how large anything appears —
  only how many real pixels carry it.
- Tokens: `render.js` v11->v12, `input.js` v7->v8, `main.js` v14->v15.

## v22 — 2026-09-02
**The game was not winnable, and the goal was the reason.** Measured over
300 bot runs across the five encounters: **zero wins**. Not close — on
backlot you died with 5.7 of 6 rivals still standing.

- **The damage race was never survivable.** Three operators against six or
  seven, with the rivals out-damaging them 2-4x:

  ```
                 you kill them in   they kill you in
    backlot            4.2 rounds        1.9 rounds
    loading-dock       4.9              1.6
    warehouse          2.8              1.6
    underpass          4.3              1.1
    the-yard           2.6              1.6
  ```

- **The numbers were not the mistake — elimination was.** This game shows
  full enemy intent, which is Into the Breach's model, and ITB never asks
  you to kill everything: three units, perfect information, a turn count to
  outlast. Full information plus a losing damage race is not tension, it is
  a legible defeat. Change what winning means and the same numbers become
  correct, because cover, hazards and knockback are all tools for DENYING
  damage rather than trading it.
- **`win` is now a per-encounter field** (`{mode:'survive',rounds:N}` or
  `{mode:'eliminate'}`), decided in `checkWinLoss` — still the only place a
  fight is settled. Killing everything always wins regardless of mode, so
  finishing early is never punished. Defaults to eliminate, so an encounter
  without the field behaves exactly as before.
- **Values were swept, not guessed.** 60 seeds per encounter per candidate
  N. The cliffs are sharp — the signature of a lopsided damage race — and
  underpass and the-yard had NO value of N inside the playable band at
  their original rosters, so both lost enemies too. Final:

  ```
    backlot        survive 6   38% win   1.0 survivors
    loading-dock   survive 5   38%       1.0
    warehouse      survive 5   68%       1.1
    underpass      survive 7   37%       1.0   (7 -> 5 rivals)
    the-yard       eliminate   68%       1.0   (6 -> 5 rivals)
  ```

  the-yard keeps elimination deliberately: it is the least lopsided fight,
  so the sequence ends on a real clear-out instead of another hold.
- **`turf/test/balance.mjs` is a new gate**, separate from `smoke.mjs` on
  purpose. Smoke asserts a playthrough TERMINATES; every line of it said
  "lose in 6 rounds" and was read as green for five releases. Terminating
  and winnable are different questions, and conflating them is how the
  first one passing came to imply the second. It fails an encounter that is
  unwinnable **or** trivially winnable: its bot ignores cover, hazards and
  knockback on purpose, so its win rate is a FLOOR, and the gap between
  that floor and a competent human is the game.
- **The objective is shown, always** — a hidden win condition in a game
  built on full information is a contradiction. The topbar reads
  `Round 3 / 6 — hold`, the encounter opens by saying it in words, and a
  survive win is titled **BLOCK HELD** rather than CLEARED, since "cleared"
  over a board still holding six rivals reads as a bug. The title screen
  said "clear a block to move on to the next", which was true of one
  encounter out of five.
- Verified in a browser on both paths: passing every turn loses in round 5;
  holding to the count wins with all six rivals alive and XP paid.
- Tokens: `combat.js` v8->v9, `main.js` v13->v14.

## v21 — 2026-09-02
**Trinkets — GDD §5's v1 progression list is now complete.** Weapon swaps
shipped in v7 and XP levels in v6; "a handful of passive trinkets (flat
stat bonuses — found gear, no equip complexity)" was the last line left.

- Five, in `data/trinkets.json`, all flat: +2 max HP, +1 move, +0.1 hit,
  +1 damage, +1 range. Deliberately small — a trinket should tilt a fight,
  never decide one, because the interesting decisions in this game are on
  the board rather than in a stat screen.
- **No equip complexity**, which is the load-bearing phrase in §5: no
  inventory, no slots, no equip action. A unit walks over one and keeps
  it, exactly like a weapon, and they stack.
- Same drop roll as weapons, not a second economy — a body leaves ONE
  thing, sometimes its gun and sometimes what was in its pockets
  (`TRINKET_SHARE` 0.4, kept under half because the weapon swap is the
  decision with real texture: it changes range and knockback, i.e. how the
  unit plays).
- **`unit.weapon` is now the weapon as it actually fires** (base plus every
  trinket's weapon-field bonus) with `unit.baseWeapon` holding what was
  picked up. Recomputing into `unit.weapon` rather than exposing an
  `effectiveWeapon(unit)` getter is deliberate: `grid.js` and `ai.js` both
  read weapon range and NEITHER can import from `combat.js` — combat.js
  imports them, so it would be circular. This way every existing read stays
  correct with no new import and there is no second code path to forget.
  A trinket therefore keeps working after a weapon swap instead of being
  silently attached to the gun it was found with; a test asserts exactly
  that.
- A +2 max HP also heals by 2 on pickup — a max bump you cannot feel is a
  promise rather than a pickup, the same reasoning `awardXp`'s level bump
  already uses.
- Carried across the run in `crewProgress` like XP, re-applied through the
  engine rather than assigned, so the bonuses land on each encounter's
  freshly-built weapon instead of being restored as inert data.
- **An existing test was silently changed by this and is fixed properly.**
  The loot tests drove a constant `rng = () => 0`, which now wins the new
  weapon-or-trinket roll too and quietly turned a weapon test into a
  trinket test. Replaced with a scripted rng whose values are named per
  roll (hit / drop / weapon-or-trinket), so each test says which branch it
  actually exercises.
- Gate: 55 -> **61 checks**. Verified in a browser: a Knuckle wrap pickup
  takes the unit's damage 4 -> 5, appears in the selection panel's
  "carrying" line, zero page errors.
- Tokens: `combat.js` v7->v8, `render.js` v10->v11, `main.js` v12->v13.

## v20 — 2026-09-02
**One lineage for the cast attack art — and a direction defect recorded
rather than shipped quietly.**

The version half. `claude/turf-cast-attack-fix` carried its own **v13**
while this branch had independently created a different v13 and built
v14-v19 on top. Two lineages reaching the same number is the exact trap
`CLAUDE.md` documents for Eeri ("never reuse a version number"). Resolved
by bringing that branch's commit here and renumbering it, so there is one
history instead of two claims on one integer; the original branch is
superseded by this entry and needs no separate merge.

The art half, stated accurately:

- Its own claim is **true**: v12's windup and release described the same
  end pose with only tension wording differing, and the rewrite gives two
  genuinely different drawings. Measured with this branch's
  `tools/spritecheck.py pairs` — origin-normalised silhouette IoU between
  windup and release:

  ```
              windup <-> release      legs only
    gunner    0.812  ->  0.419       0.723  ->  0.344
    leopard   0.600  ->  0.532       0.578  ->  0.564
  ```

- **But the new frames are drawn in near-PROFILE**, and Sprite Bible §5
  forbids that outright: the authored views are front diagonal (down-right)
  and rear diagonal (up-left), with "No profile side-scroller pose" and "No
  cardinal straight-front" both listed as rules. The idle frames — direct
  casting-sheet crops — are correctly diagonal, so the set now drifts
  within one character. Failure codes **D1** (wrong direction) and **D2**
  (perspective/facing drift). The old frames were also off (roughly
  straight-front with arms out), so this is a worse violation, not a new
  one: the regeneration traded a mild §5 breach for the one §5 names.

- **This also confounds the number above, and the earlier read of it was
  over-claimed.** Part of that IoU drop is the body ROTATING toward
  profile, which changes a silhouette a great deal without being the
  two-beat mechanical difference that was wanted. A geometric similarity
  score cannot tell a pose change from a camera change — the repo's own
  standing lesson that "a gate that certifies *works* cannot see *looks*",
  earned here again.

- **Not regenerated**, because there is no `GEMINI_API_KEY` in this
  environment. What a fix needs is recorded instead: the same two
  geometrically-opposite silhouettes, re-prompted with the direction
  pinned to the front diagonal the idle already establishes, and checked
  against the idle rather than only against each other.

- Nothing plays these frames yet — `anim.js`'s attack clip only runs for
  gunner/leopard, and neither is in the default squad — so the defect is
  latent rather than live. It should not reach the board before §5 is met.

- **A renderer bug this art surfaced, and fixed here.** `drawUnitSprite`
  scaled every frame to `SPRITE_H` using *that frame's own* ink height,
  which divides the pose out: a deep attack crouch is genuinely shorter
  than full extension, and normalising each frame independently scales the
  crouch back up to standing height — erasing the body-height rhythm Bible
  §7.4 calls the easiest way to spot a broken cycle, and making a character
  swell and shrink between frames. Gunner's windup and release differ
  **36.7%** in ink height, so this was not a rounding concern. Frames now
  scale off the character's own idle frame, one scale per character; units
  with a single static plate are unaffected (verified: the default squad
  resolves no cast frame and takes the unchanged path).

- Tokens: `render.js` v9->v10, `anim.js` v3->v4, `main.js` v11->v12.

## v19 — 2026-09-02
**Enemy behaviours — GDD §10's other open question ("enemy archetypes and
how 'weaker but numerous' translates to actual stat design").** Eighteen
enemies had shipped, and every one of them ran the same plan: close on the
nearest operator and swing. They differed only in how much damage they did.
In a game whose whole design is the telegraph, that means the roster was one
enemy with eighteen portraits — two enemies that both say "I will hit Blade"
are not two enemies.

- **Four behaviours**, naming how an enemy wants to STAND when it attacks.
  `charger` goes straight at you. `skirmisher` keeps the range its gun gives
  it and pays a real penalty for ending up in anyone's melee reach — which
  is what turns a handgun grunt from "a knife that shoots" into something
  you have to close on. `holder` prefers tiles where the target's shot back
  would be softened by cover. `flanker` refuses to shoot into cover,
  preferring the angle where the target's own cover does not help — which is
  what stops a player parking in partial cover and treating it as a wall.
- **Two focuses**, naming who it wants dead. `nearest`, or `weakest` — the
  one that makes a pack dangerous, because it finishes the operator you were
  about to pull out instead of letting it walk away.
- **Behaviour follows the weapon**, so what an enemy does matches what it
  holds and a player can guess the intent from the sprite before reading the
  telegraph. Three individuals deliberately break their weapon's default
  (both move-4 grunts flank; Sable is a shooter who stays put), so the roster
  is not fully predictable from the kit alone.
- **`approachTile` was left alone.** It answers "the cheapest tile to attack
  from", which is exactly the question a behaviour needs to disagree with —
  and input.js's click-to-attack depends on it meaning what it means. ai.js
  enumerates its own candidates instead.
- **Ties break on uid everywhere**, because the telegraph is recomputed after
  every player action and an intent that flickers between two equally good
  tiles is unreadable even though each frame is individually correct. A test
  asserts replanning an unchanged board gives an identical plan.
- **No new board marker.** `drawTelegraph` already shows where each enemy
  will stand and who it hits — that IS the behaviour made visible, and a
  fifth icon on top of it would be icon soup, not information. The archetype
  is named in the turn narration instead ("Shooter keeps its distance",
  "Blunt closes in"), which teaches the vocabulary through play rather than
  through a legend nobody reads.
- Data-driven per GDD §3: an unknown behaviour or focus falls back to
  charger/nearest, so a typo in content is a dull enemy, never a crash.
- Gate: 50 -> **55 checks**. The behaviour test proves a skirmisher actually
  stands further off than a charger from the same tile, rather than just
  asserting the field exists — a data field nothing can distinguish is not a
  feature.
- Tokens: `ai.js` v3->v4, `combat.js` v6->v7, `main.js` v10->v11.

## v18 — 2026-09-02
**Hazards — GDD §10's open question ("obstacles, cover, elevation, hazards
... Nordic-specific set dressing with mechanical teeth") answered, and with
it the thing that finally makes knockback a weapon.** The pipe has shipped
since v1 pushing bodies two tiles for no particular reason; there was
nothing on the board to push them INTO. Into the Breach — this game's
stated telegraphing north star — is built almost entirely on that verb.

- **Three kinds, in `data/hazards.json`** (data-driven per GDD §3; the
  engine reads ids and knows nothing about fire as a concept). Den fire:
  2 on entry AND 2 again at the end of the round if you are still standing
  in it, so crossing is a toll and stopping is a mistake — the only hazard
  that pushes units around the board rather than around one tile. Broken
  glass: 1 on entry, no linger, a cheap price on a shortcut. Open
  stairwell: lethal, ignores HP entirely.
- **A hazard never blocks movement.** That is what cover is for. A hazard
  makes a tile cost something, so the board asks a question instead of
  drawing a wall — and every one applies to BOTH factions, because an
  asymmetric hazard is a trap the player learns to ignore, and the symmetry
  is what lets a player set one up on purpose.
- **One entry point, not three.** A player move, a knockback and an enemy's
  own step all route through `enterHazard`, because the third copy is
  always the one that forgets to check. It runs `checkWinLoss` itself: a
  fire killing the last operator has to end the encounter exactly like a
  killing blow.
- **A lethal hazard CATCHES what is shoved across it** — found by the new
  test, and a real bug rather than a test artifact. The pipe's knockback is
  2, so a body shoved at a stairwell sailed clean over it and landed on the
  far side; worse, it made the HEAVIEST knockback weapons the worst at
  using a pit, the exact opposite of the intent. `applyKnockback` now stops
  on a lethal tile. Non-lethal hazards do not stop momentum — you only pay
  for the tile you come to rest on. A shove-kill credits the shover.
- **The AI understands them, or the telegraph lies.** `ai.js` scores a
  candidate tile's hazard cost in HP (a lethal tile costs the enemy's whole
  bar, so it is never chosen but the comparison stays arithmetic), takes a
  firing position unless standing there would kill it outright, and
  otherwise trades 1 HP against 1.5 tiles of approach — enough to route a
  healthy enemy around a fire, not enough to refuse a scratch for a
  shortcut. A full-information game cannot show a plan its own actor would
  regret; a test asserts no telegraphed move steps into a lethal tile.
- **Read by shape, not just colour.** Fire fills the tile and flickers
  upward, glass is a scatter of hard shards, the stairwell is a hole — the
  only one that reads as an absence, because it is the only one that is not
  survivable. Fire is deliberately RED-orange: `PAL.TELEGRAPH` is amber, and
  "this tile burns" must never sit in the same colour band as "an enemy will
  hit this tile" — one is a standing property of the board, the other a
  promise about next turn. Drawn into the floor, under the move/attack
  highlights, since "can I reach it" and "what does it cost" are asked in
  that order.
- Placement escalates across the sequence: backlot teaches with glass alone
  (nothing lethal in the tutorial fight), fire arrives at loading-dock, the
  first stairwell at warehouse once the player has met both. A test asserts
  no hazard overlaps cover or a spawn.
- Hazard damage gets its own floating number and flash, or a unit loses
  health with nothing on screen accounting for it; a lethal tile floats its
  name instead of a number. The attack toast names the hazard when a shove
  ends in one, since a shove-kill otherwise reads as a kill with no damage
  behind it.
- Gate: 41 -> **50 checks**.
- Tokens: `combat.js` v5->v6, `ai.js` v2->v3, `render.js` v8->v9,
  `anim.js` v2->v3, `main.js` v9->v10 in `index.html`.

## v17 — 2026-09-02
**The feel layer: units walk instead of teleporting, hits are visible and
audible, and TURF gets sound at all.** No new art — every one of these
works off the assets already in the tree, including for the twelve
characters that are still a single static plate.

- **Movement tweening.** `combat.js` teleports a unit to its destination
  the instant an order resolves, which is correct for the model and
  reads as a piece blinking across the board. `anim.js` now carries the
  VISUAL back to where the unit started and lets it catch up
  (`glideFrom`), 85ms/tile with a 130ms floor. The offset is returned in
  fractional TILES rather than screen pixels: `toScreen()` is linear in
  (gx, gy), so interpolating tiles and projecting once is identical to
  interpolating screen space — and it keeps `anim.js` free of layout.
  A knockback is the same motion with a different origin and clock,
  reconstructed from the attack event's own `{moved, dx, dy}`.
  The unit's TRUE tile still owns the selection ring; only the body lags,
  so the board never lies about where anything is.
- **Hit feedback.** A white flash and a floating damage number on every
  landed blow, `MISS` on a whiffed one — a miss needs its own feedback or
  it is indistinguishable from an input that never registered. The flash
  is the sprite REDRAWN in `lighter` composite rather than a white
  `fillRect`: drawing the same image additively brightens exactly the
  silhouette's own pixels and leaves the transparent surround alone,
  where a rect paints a glowing box around the character. Numbers draw
  last, above every unit, with an ink halo so they stay legible over any
  tile.
- **Audio — the first in this game.** `js/audio.js`, synthesised, no
  files, following the house rule every other cabinet here uses: every
  voice routes through ONE master gain rather than `ctx.destination`, so
  the mute switch actually mutes, and any sound added later inherits it.
  Register is dry and low to match the setting — a scrape, a crack, a
  thud, nothing sparkles. A weapon's `archetype` picks the attack voice,
  so a knife and a pistol are told apart by ear; the impact is staggered
  70ms behind the swing so the two read as cause and effect. Persisted
  Sound button in the bottom bar (`turfMuted`), and the context is
  unlocked from the title's real click because a browser allows it from
  nowhere else.
- **One log cursor, not two.** Audio hangs off a new `onEvent` callback
  on the animator rather than walking `state.log` itself. Two independent
  cursors over one append-only list is two chances to double-fire or skip,
  and they drift the moment one is reset and the other is not.
- `window.__turf` now exposes `anim` and `audio`: a tween that exists for
  200ms cannot be verified from a screenshot taken afterwards, and this
  round was checked by sampling `offsetFor()` across a real move
  (-0.97 -> -0.40 -> -0.08 -> settled) rather than by eye.
- Tokens: `render.js` v7->v8 (+ both importers), `anim.js` v1->v2,
  `audio.js` v1 new, `main.js` v8->v9 in `index.html`.

## v16 — 2026-09-01
**Two rendering bugs in v15's sprite/prop work, both caught by the owner
rather than by v15's own verification: feet floating off the tile, and
cover props clustering into visible duplicates.**

- **Feet floating ~1m over the grid.** Owner: "characters are floating 1m
  over the grid." `drawUnitSprite` anchored a sprite's draw position to
  its full source-image `naturalHeight`, but the casting pipeline's `fit`
  step centres every plate into a fixed 192×288 canvas with wildly
  inconsistent transparent padding below the feet (measured 7–64px across
  different plates) — the height used for anchoring and the height of the
  actual figure were never the same number. Fixed with a one-time
  `scanInkBounds` pixel scan per loaded image (an offscreen canvas +
  `getImageData`, run once in the image's `onload` alongside the existing
  cache) that finds the real ink top/bottom; `drawUnitSprite` now anchors
  to `inkBottom` instead of `naturalHeight`, and scales off the ink
  content height rather than the full canvas height. Checked the 8 prop
  images against the same question first — they only carry 3–6px of
  padding from being cropped tight in v15, not this bug, so `drawProp`
  didn't need the same fix.
- **Cover props clustering.** Owner: "the examples look ok, but have too
  many of the same objects... the screenshots look messy?" v15's fix for
  too few pool choices (2/6 → 4/4) introduced a new problem: the
  distribution hash `(gx*7+gy*13)%pool.length` collapsed 5 of backlot's 6
  full-cover tiles onto the same pool index, so a screenshot showed
  several identical notice-board panels in a row. Replaced the hash with
  `assignPropArt` — a deterministic greedy pass that, per tile in a fixed
  order, picks whichever pool item appears least often among tiles
  already assigned within Manhattan distance ≤4. Still fully
  deterministic (no per-frame flicker, same map paints the same props
  every render) but spatially aware, so a cluster of full-cover tiles no
  longer converges on one prop.
- Verified in a real browser at 4x zoom on `backlot`, `warehouse` and
  `the-yard`: feet now sit directly on the tile's faction-ring marker with
  no visible gap, and cover props show genuine variety (crate, statue,
  bike rack, bin, bench, barrier all distinct, no adjacent duplicates).
  `warehouse`/`the-yard` reusing `backlot`'s cover-tile layout deterministically
  reuse its prop assignment too — expected, since the goal was eliminating
  within-board clustering, not cross-encounter variety.
- `render.js` ?v=7 — `input.js` ?v=7 and `main.js` ?v=8 both already
  imported it at their current tokens and only their `render.js?v=` string
  needed bumping; neither module's own bytes changed this round.
- `node turf/test/smoke.mjs` — 41/41, unchanged (pure rendering fix, no
  game-logic changes).

## v15 — 2026-08-31
**Real character sprites and real cover props on the board itself, a
transparent grid over the background photo, plus a headshot audit —
the render.js rewrite v14's backgrounds were building toward.**

- **Headshot audit.** Owner: "some of those character head crops weren't
  done well. check them again and fix the ones that need fixing." A
  systematic pass (a script scanning all 32 for disconnected bleed gaps
  and sudden width jumps near the crop's bottom edge, plus a full visual
  review at 4x size) found two real defects, both a raised weapon
  confusing the crop heuristic: `grunt-blunt`'s raised bat was mistaken
  for the head/shoulder line, cropping mostly bat with a tiny face;
  `niner`'s crop caught the tip of his raised, extended pistol arm as a
  disconnected-looking fragment. Both re-cropped. The other 30 checked
  clean.
- **The grid is transparent over the background now.** Owner: "the grid
  should be transparently laid on the backgrounds so that the players are
  in the courtyard." `drawFloor` went from an opaque per-tile fill to a
  translucent tint + outline, and `render()` no longer paints an opaque
  `PAL.VOID` rect over the whole canvas first — a canvas is transparent by
  default once nothing paints over it, which is what lets v14's
  `--encounter-bg` CSS photo show through.
- **Real character sprites on the board.** Owner: "start replacing player
  characters with character model sprites." Every unit/enemy gets a new
  `sprite` field (the full-body plate — separate from `portrait`, the
  headshot the squad-row/selection UI uses; a body reads fine at real
  board size, it read as a blob shrunk to a 34px UI icon, which is why
  that one is a head crop instead) drawn via a small image cache in
  `render.js` (`getImage` — `render()` is called synchronously and often
  with no `await` anywhere in the file, so a not-yet-decoded image just
  isn't drawn that one call; its `onload` re-invokes `render()` with the
  last known args once ready). `computeLayout`'s headroom and
  `input.js`'s tap hit-box both now key off a new `SPRITE_H` (46px, the
  real drawn height) instead of the old, shorter `UNIT_H` silhouette —
  otherwise a full-height sprite in row 0 clips off the top of the canvas,
  and tapping a unit's actual head misses. The original procedural
  silhouette survives as `drawUnitFallback`, used only for a unit with no
  `sprite` yet or for the one render call before an image loads.
  **Found and fixed along the way**: a real sprite carries its own colours
  (a jacket, not a faction paint job), so the cold-operator/warm-rival
  read the flat silhouette gave for free was silently gone once sprites
  replaced it — added a small faction-tinted ring at each unit's feet
  (`PAL.PLAYER`/`PAL.ENEMY`, the same two house colours everywhere else)
  so the two sides stay glanceable regardless of which sprite is drawn
  above it.
- **Real cover props.** Owner: "start adding assets to the playfield for
  cover" (attached an 8-object isometric prop sheet — barrier, bollard,
  litter bin, bike rack, notice board, bench, crate-on-pallet, park
  statue). Cropped all 8 the same way as every other casting-sheet batch
  this session (background-colour masking, `key`/`fit --no-quantise`,
  natural aspect kept rather than forced to 192×288 since these aren't
  humanoid). `drawProp` now draws the real image, picked deterministically
  off the tile's own `(gx,gy)` so the same map paints every render (no
  per-frame flicker) — split 4 dense/tall props (crate, statue, bike
  rack, notice board) for full cover, 4 shorter ones (barrier, bollard,
  bin, bench) for partial. **First pass split this 2/6** — with only 2
  choices for full cover, a 5-6-tile encounter repeated the same prop
  three times over ("the examples look ok, but have too many of the same
  objects"). Rebalanced to 4/4, real variety. `drawPropFallback` keeps the
  original procedural box for the same one-frame-while-loading case as
  units.
- **A 5th uploaded reference** (a painted Darkest-Dungeon-style combat HUD
  — headshot portrait, Guard/Nerve bars, front/middle/back row
  positioning) was saved as `art-src/reference/ui/goal-hud-reference.png`
  in v14 and stays forward direction only, not built this round — a
  different combat model (row-based formation, not a grid), not a
  same-session follow-up.
- Verified in a real browser: all 5 encounters render sprites + props +
  background correctly; tapping a unit's real sprite body (not just the
  old, shorter hit-box) selects it; faction rings visible; 44px+ touch
  targets hold; no horizontal overflow; zero console/network errors.
- `render.js` ?v=6, `input.js` ?v=7, `combat.js` ?v=5, `main.js` ?v=8 —
  every module in the changed import chain bumped together.
- `node turf/test/smoke.mjs` — 41/41, unchanged (pure game logic, this
  round is entirely rendering + data). `test/assets-smoke.cjs` unaffected.

## v14 — 2026-08-31
**Second roster batch + headshot icons + encounter backgrounds — three
owner-driven follow-ups on v13's roster work, same session.**

- **Headshots, not full-body icons.** Owner's call: "on the actual field
  too, they don't do much in the icons side, so no value there. maybe a
  head shot" — a 192×288 full-body plate read as an indistinct blob at
  26×39 icon size; a face reads. Wrote a head-crop finder that locates the
  actual head (not the topmost ink pixel, which is wrong whenever a
  character holds a weapon raised above their head — `grunt_blunt`'s bat,
  `sledge`'s hammer, `leopard`'s knife, `knuckle`'s flail all do): scan
  down from the ink top for the first row where width is head-sized and
  stays that way for 6 rows running (skips past a thin raised weapon
  silhouette), then find the shoulder-broadening point below it. Every
  `portrait` field (v13's 18 plus the original 6) now points at
  `art-src/sprites/heads/<id>-head.png` instead of the full plate.
  Squad-row and selected-unit icons resized from a 2:3 body crop to a
  roughly-square face crop (`object-position: 50% 15%` keeps the face
  centred when `cover` trims the sides).
- **Found and fixed a real bug while building the heads**: `leopard-idle`
  (and `-back`) carried the exact top-edge crop-bleed v12 fixed for
  `gunner-idle` — never applied to leopard at the time. Same fix: tighter
  crop off `casting-sheet-full.png`'s row/column bounds, `_ref-leopard*`
  replaced too so future generations off it start clean.
- **6 more characters** from a second casting sheet the owner posted
  (`turf/references/casting-sheet-3.png`, 3×2 pairs): Reed, Vex, Knuckle
  (new players) and Smoke, Milo, Duffy (new enemies). Knuckle carries a
  new weapon, `flail` (melee, dmg 3, knockback 1, hitChance 0.9) — read
  off what he's actually holding in the sheet, a ball-and-chain. Player
  pool 11→14, enemy pool 15→18. A fifth encounter, `the-yard` (backlot's
  proven grid+cover again), added to `SEQUENCE` so the new squad is
  actually reachable through play.
- **Per-encounter background photos.** Owner posted 5 isometric Nordic
  night-scene renders and asked to try some as backgrounds. Downscaled to
  1100px wide, re-encoded as JPEG (2-2.8MB PNG → 66-100KB each — this is a
  phone-first game, the SIDE_MARGIN comment in `render.js` says so
  directly). Matched by fiction: `dockyard.jpg` → loading-dock/underpass,
  `courtyard.jpg` (tenement) → backlot/warehouse, `schoolyard.jpg` →
  the-yard (it's a literal schoolyard court). New `background` field per
  encounter in `encounters.json`; `main.js`'s `boot()` sets it as a CSS
  custom property (`--encounter-bg`) on `#stage`, layered under a dark
  scrim so it only shows in the slack space around the canvas board — the
  board itself is opaque and untouched, so this is zero risk to gameplay
  readability, pure atmosphere. The 5th uploaded reference (a painted
  Darkest-Dungeon-style combat HUD with headshot portrait, Guard/Nerve
  bars, front/middle/back row positioning) was saved as
  `art-src/reference/ui/goal-hud-reference.png` and logged as forward
  direction — NOT implemented this round, it's a different combat model
  (row-based formation, not a grid) and a full HUD rebuild, not a
  same-session follow-up.
- Verified in a real browser: all 5 encounters load with correct rosters,
  headshots and backgrounds; zero console/network errors; 44px+ touch
  targets hold; no horizontal overflow at phone width.
- `node turf/test/smoke.mjs` — 41/41 (was 39; +2 for the-yard's
  playthrough checks). `test/assets-smoke.cjs` unaffected, still green.

## v13 — 2026-08-31
**Roster expansion: 18 new characters cropped from the owner's casting
sheets as static portraits (no animation, no generation — free, local crops),
wired into real playable data and two new encounters. "Get the actual
gameplay working" with the wider cast, not more art polishing.**

- **18 new portrait plates**, cropped directly from
  `turf/references/casting-sheet-full.png` — same technique as the
  gunner-idle crop-bleed fix (v12): background-colour masking finds each
  character's true ink bounds (rows/columns bleed past the nominal grid,
  and one pair — the hammer guy — had its front+back columns merged and
  needed a local-minimum split), then the same `key`/`fit 192x288
  --no-quantise` pipeline. Zero API calls; this is crop-and-cut, not
  generation, so it needed no `GEMINI_API_KEY`.
- **units.json**: 8 new player-recruitable operators (Deuce, Otter,
  Sledge, Cleaver, Denny, Rook, plus Gunner and Leopard — the v12 cast
  pilots, now with real stats and their `-idle.png` art as portraits — not
  previously playable units at all). Player pool: 3 → 11.
- **enemies.json**: 12 new rival-crew grunts (Curt, Sable, Spike, Alfie,
  Ragged, Runt, Tanner, Barfly, Chain, Hollow, Beard, Track). Enemy pool:
  3 → 15.
- **weapons.json**: two new weapon ids read off what each character is
  actually holding in the sheet — `hammer` (melee, dmg 5, knockback 2, the
  heaviest hitter in the game) and `bottle` (melee, dmg 2, no knockback,
  the scrappiest). Existing weapons untouched.
- **Two new encounters** (`warehouse`, `underpass`) reusing backlot's and
  loading-dock's already-proven grid+cover layouts with new squads —
  Sledge/Cleaver/Rook and Gunner/Leopard/Denny — so the wider roster is
  exercised in real fights, not just sitting as inert data. Added to
  `main.js`'s `SEQUENCE`, so a run is now four encounters and actually
  reaches them (they were previously unreachable through play even where
  data existed).
- **`portrait` field** threaded through `combat.js`'s `makeUnit` (one
  line) and rendered in the DOM squad-select row and the selected-unit
  info panel (`index.html`/`main.js`) — the canvas board itself is
  untouched, still the code-drawn placeholder silhouettes `render.js`
  already draws (a 192×288 portrait has no sensible path down to a 9px
  board sprite; that's a separate, much larger problem). All six existing
  archetypes got portraits too, for free, from their already-generated
  `-plate.png`/`-idle.png` files.
- **`turf/test/smoke.mjs`'s end-to-end playthrough gate was hardcoded to
  two named encounters** (`playthrough(BACKLOT, 42); playthrough(LOADING_DOCK,
  42);`) rather than looping `ENCOUNTERS` generically like every other
  check in the file — silently exempting any new encounter from ever being
  proven winnable by the bot. Fixed to `for (const enc of ENCOUNTERS)
  playthrough(enc, 42)`, which is what caught nothing wrong here (all four
  encounters resolve to a bot loss in 5-6 rounds, consistent with the
  existing two) but would have caught a real stalemate.
- Verified in a real browser (Playwright), not just the bare-node gate:
  portraits load (`naturalWidth`/`naturalHeight` both 192×288) in the
  squad row and selection panel on backlot, warehouse and underpass;
  44px+ touch targets hold; no horizontal overflow at phone width; zero
  console or network errors.
- `node turf/test/smoke.mjs` — 39/39 (was 35; +4 for the two new
  encounters' playthrough checks). `test/assets-smoke.cjs` unaffected,
  still green. No `index.html` import-graph change (portraits are plain
  `<img>` tags, not modules), so no cache-token bump.

## v12 — 2026-08-31
**Reconciled a parallel art-pipeline branch, not an engine change: real
generated art lands (six archetype plates + a two-character, 28-frame,
front+back animation pilot), plus one locally-fixable rough edge fixed.**

- Merged `claude/turf-art-request` (a separate Claude Code session working
  the art pipeline with `GEMINI_API_KEY`, per the owner's split: "the art
  pipeline is the separate instance through the art request") into this
  branch's v10/v11 doc work, both independently diverged from the same
  point on `main`. Resolved by judging each conflicting section on which
  side was backed by real, validated generation/testing rather than by
  which branch was newer — `assets/manifest.mjs`'s `turfGrim`/
  `turfCastPose` style blocks and the six archetype-plate prompts took the
  other branch's version wholesale (proven against real shipped art at
  192×288/`--no-quantise`, correcting this branch's untested 32×40/palette
  assumption); this branch's GDD §5.1 hybrid-classes rewrite and its
  `ART_REQUEST.md` §2.5/§2.6 content had no equivalent on the other side
  and carried over untouched; `ART_REQUEST.md` §6/§8/§9 were hand-merged,
  since both sides had real, non-overlapping findings to keep — including
  documenting honestly that the "MST-real animation cycles" ambition this
  branch's v11 asked for was NOT what the pilot delivered (single static
  Idle/Move poses, not cycles), rather than papering over the gap.
- Real art now in the tree: `turf/art-src/sprites/*-plate.png` (six
  archetypes, illustration-fidelity, `check --illustration` clean) and
  `turf/art-src/sprites/cast/*.png` (gunner + leopard, Idle/Move/
  Attack×2/Hit/Death×2, front AND back facing — 28 files, 28/28 checked).
  `scripts/gen-with-ref.mjs` is new: attaches an arbitrary local reference
  image to a manifest prompt via `nano-banana.mjs`, closing the gap
  `assets.mjs`'s own `ref` field left (it only chains to other
  manifest-generated assets, not an arbitrary local file).
- **Fixed**, no generation needed: `gunner-idle` (and `-back`) carried a
  sliver of a neighbouring casting-sheet character at the crop edges — the
  reference crop wasn't trimmed tightly enough before keying. Re-cropped
  `_ref-gunner.png`/`_ref-gunner-back.png` tightly off
  `casting-sheet-full.png` (found by masking the sheet's own background
  colour to get the character's true ink bounds, since rows/columns bleed
  slightly past the nominal grid) and re-ran through the same `key`/
  `fit 192x288 --no-quantise` pipeline. Two other known rough edges
  (attack windup/release reading similar; death-fall reading as an action
  pose rather than "losing balance") are left open — both need a new
  generation, which this session cannot do without `GEMINI_API_KEY`.
- `node turf/test/smoke.mjs` (35/35) and
  `NODE_PATH=$(npm root -g) node test/assets-smoke.cjs` (all pipeline
  checks) both still pass; no `index.html` import-graph change, so no
  cache-token bump this round.

## v11 — 2026-08-31
**Design capture + production planning, not an engine change: classes
retired in favour of skill lines, and the art request restructured around
one character reaching 100% before any of the other five start. Nothing in
`index.html`'s live import graph changed, so no cache-token bump this
round.**

- `GDD.md` §5.1 rewritten: **no fixed class archetypes.**
  `blade`/`niner`/`wrench` are starting kits (opening weapon + stats), not
  permanent boxes; a unit's actual identity comes from which skill lines it
  picks up at level-ups (any line, regardless of starting kit) plus
  whichever weapon it's currently holding. Named the real payoff: v7's
  weapon-swap loot drops already let a `wrench`-kit unit end a fight holding
  a handgun, so a unit that invested in Marksman-line skills despite
  starting as `wrench` goes from inert to live the moment the right weapon
  drops — a hook the engine already had, unused, before this revision named
  it. The six illustrative skills survive as **skill lines** rather than
  subclass boxes; two lines from two different starting kits is the
  intended shape (a hybrid), not an edge case. **A reversal, made explicit
  rather than left silent:** the old "class reads as a secondary accent
  colour" plan is retired — a build spanning two skill lines doesn't reduce
  to one accent honestly, so the sprite carries faction colour only (cold
  operator / warm rival) and a build's actual skills read from the UI, not
  a paint job. Nothing shipped or requested in `ART_REQUEST.md` had
  implemented the old accent plan, so this is a clean reversal, not rework.
  `class`/`subclass` terminology corrected to `kit`/`skills` everywhere it
  appeared (§5.2 crew naming, §9 roadmap, §10 open questions) for
  consistency with the new system.
- `ART_REQUEST.md` §2.4 (new) translates the GDD change for art: §4's six
  prompts still describe *starting kit* (a stable, real silhouette to
  generate against) but must not bake in anything that reads as a
  permanent, exclusive role, since the same body may end a run playing a
  hybrid build the plate never depicted. No new colour system requested —
  faction-only accent already covers it.
- `ART_REQUEST.md` restructured around a **staged production plan** (owner
  direction: "one example animated to 100% feature complete... later colour
  variations and different models"), added as new §8/§9:
  - **§8 — Stage 0:** one pilot character (recommended `blade`, reusing
    §2.2's own tested knife-melee precedent and avoiding ranged-weapon VFX
    as a first unknown) taken through a concrete 7-point "100% feature
    complete" checklist ending in the character actually animating in a
    real encounter, not just existing as checked plates. Stage 1: colour
    variants reusing a proven body where the build genuinely matches
    (`grunt-blunt`'s "rangy" build flagged as the first candidate against
    `blade`, to verify once Stage 0 exists). Stage 2: the remaining models,
    each through the same checklist, costed off Stage 0's actual iteration
    count rather than guessed fresh.
  - **§9 — six concrete gaps found and named, not just art:** (1) verified
    directly in `render.js`/`combat.js` — **units currently snap between
    tiles with no interpolation**, so a move-cycle sprite has nothing to
    visibly play across without a real engine change first; (2)
    `combat.js`'s existing typed `state.log` (`move`/`attack`/`pickup`/
    `enemy-turn`) is the hook to drive animation state from, rather than
    inventing a second event system; (3) facing (mirror vs. distinct
    per-direction art) is an open question to resolve empirically during
    Stage 0, not decided here; (4) a per-character proportion/turnaround
    reference is needed before hand-extending Aseprite frames, or frames
    drift off-model; (5) a finished animated character is a *set* of files,
    not one hashed image — proposed `turf/art-src/sprites/<id>/manifest.json`
    to track a bundle's staleness the way `scripts/assets.mjs status`
    tracks one image; (6) budget real iteration count (redos from failed
    "look" checks and irregular sheet pitch, both measured problems per
    §2.2/§2.3) rather than the nominal five-generation headline count.
  - §7's runtime-integration deferral narrowed: still not requested for
    five of six archetypes, but now explicitly requested for the Stage 0
    pilot.
- `node turf/test/smoke.mjs` (35/35) and
  `NODE_PATH=$(npm root -g) node test/assets-smoke.cjs` (46/46) — both
  unaffected by this round (doc-only) and run to confirm nothing broke.

## v10 — 2026-08-31
**Art-pipeline design capture, not an engine change: the owner delivered two
real casting sheets and asked for their style — and MST-real animation — to
become the actual request. Nothing in `index.html`'s live import graph
changed, so no cache-token bump this round.**

- Two full casting sheets (6 characters, then 20 — every figure a front+back
  turnaround pair, on the same flat magenta this pipeline keys on) committed
  at `turf/art-src/reference/casting-sheet-1.png` / `-2.png`. Checked against
  the real pipeline, not just eyeballed: six figures cropped from them, one
  per §4 archetype, went through the actual `key → fit --palette
  turf/art-src/palette.json → check` this session — **6/6 came back real
  cuttable pixel art** (binary alpha, 17–24 colours each, comfortably inside
  the 32-colour palette). Two real gaps that same test found: neither sheet
  demonstrates the cold-cyan/warm-rust faction trim (has to be stated in the
  prompt regardless of the reference), and three of the six crops dragged a
  neighbour's boot or weapon tip in from a frame edge — a crop problem, not
  a keying one.
- `ART_REQUEST.md` §2.3 (new) records this and formally **retires the
  two-shade-step flat-fill rule** for the six archetype plates — superseded
  on purpose by the richer register both sheets show (real
  highlight/midtone/shadow modelling, strand-level hair), while keeping the
  hard silhouette-edge outline that still has to carry the read at the
  game's actual on-board scale. §4's six prompts and `assets/manifest.mjs`'s
  `turfGrim` style block + all six `turf/*-plate` prompts rewritten to
  match, each restating the faction trim colour explicitly (the reference
  doesn't carry it) and a new "ALONE IN FRAME, nothing entering from any
  edge" instruction (the crop-bleed problem found in testing).
- `ART_REQUEST.md` §6 (animation guide) rewritten for **"animations like in
  MST"** (owner direction): idle and move rise from one held pose each to
  real 2–3 and 3–4 frame cycles respectively, generated as actual sheets —
  §2.2's own earlier test already proved idle/move sheets come back usable,
  so this isn't a new risk, it's finishing what was already measured.
  Attack/hit/death stay single-pose generations hand-extended in Aseprite
  (§2.2's two failure reasons — baked FX defeating the key, irregular frame
  pitch — are about what those rows draw, not how many poses are asked for
  at once); attack and death each raised by one frame over the original
  minimum (hit stays at 1, already the right ask). Total per archetype:
  10–12 frames, up from the original 4–7. Idle/move raise the *ask* only —
  `assets/manifest.mjs` doesn't yet carry the twelve sheet specs (2 rows ×
  6 archetypes) that would make `gen --only turf` actually produce them;
  writing those is its own real authoring task, flagged in §6 as a
  follow-up rather than done this round.
- `node scripts/assets.mjs gen --dry --only turf` and
  `NODE_PATH=$(npm root -g) node test/assets-smoke.cjs` (46 checks) both
  pass against the rewritten manifest — the six prompts hash to new values,
  as expected from editing their text, and nothing else in the pipeline's
  wiring is disturbed.

## v9 — 2026-08-29
**Second round from a real annotated phone screenshot of the live v8 deploy:
"the top is unused, but could be background graphics. the grid could be
slightly bigger in the middle. bottom buttons could come up more. no actions
visible. no movement indicators, or enemy telegraphs visible. touch
placement is hard on such a small grid without any visual indicators."**
v8 was a real, measured improvement and still wasn't enough — this round
splits into two separate problems v8 never actually addressed.

- **The board still sat in empty space, gap to the panel included.**
  `#stage` centred the board vertically (`align-items: center`), which on a
  width-bound board (see v8) leaves slack in the *other* dimension split
  evenly above and below — exactly what "bottom buttons could come up more"
  is describing. Changed to `align-items: flex-end` with a 4px
  `padding-bottom`: the board now sits directly against the control panel a
  thumb is already on, and every pixel of unused space is pushed to the top
  (the "unused, could be background graphics" area — noted for a future
  pass, not built this round). `SIDE_MARGIN` (`render.js`) trimmed again,
  24px → 16px (was 32px in v7), and `fitCanvas`'s (`main.js`) outer padding
  subtraction reduced 16px → 8px — both freed more of the width budget a
  width-bound board actually uses. Checked empirically at 412×892 (closest
  match to the reported screenshot): board-to-panel gap dropped from ~220px
  to 4px, with no clipping at any edge tile on either encounter.
- **The interaction affordances were nearly invisible at real device
  scale — a rendering-contrast bug v8 never touched.** v8 was purely a
  sizing/layout pass; the move-tile/attack-tile highlight fills, the
  telegraph markers, and the selection ring were unchanged since first
  ship, tuned by eye on a desktop screenshot at a much larger effective
  size. That's the direct cause of "no movement indicators, or enemy
  telegraphs visible... touch placement is hard... without any visual
  indicators": the highlights were technically rendering, just too faint
  to read at the board's actual on-device size. `palette.js`'s
  `MOVE_HI`/`ATTACK_HI` fill alpha raised 0.30 → 0.48 and their edge
  colours brightened to 0.95 alpha; `render.js`'s `pen()` helper gained an
  optional line-width parameter (default 1, unchanged elsewhere) and the
  move/attack highlight outlines, the telegraph line and target diamond,
  and the selection ring now all draw at 2px instead of 1px. Verified with
  a unit actually selected (not just the idle board): move tiles, the
  attack-highlighted enemy, the gold telegraph diamonds and dashed lines,
  and the selection ring are all now clearly legible in a screenshot at
  412×892.
- Not addressed this round, both flagged rather than silently dropped: the
  now-larger empty area at the top of the board (the owner's own suggestion
  was background graphics — a follow-up, not built here) and the touch
  hit-test tolerance in `input.js`'s `unitAtPoint` (considered, left as-is —
  the legibility fix may make placement easier without it).

## v8 — 2026-08-29
**Portrait/mobile polish, from owner playtest feedback on the live v7 deploy:
"it's playable but needs work — the vertical view needs slight zooming and
more controls on the lower third panel."**

- **Zoom.** `fitCanvas` (`main.js`) used to snap any scale ≥1 down to a whole
  integer, which sounds like a small rounding rule but wasn't: backlot's
  board (11 tiles across) is width-bound on a phone in portrait, where the
  natural fit is rarely more than ~1.0–1.3x to begin with — so on every
  phone width actually measured (360–430px), that snap rounded the real
  scale straight back down to a flat 1x, and the board rendered at roughly a
  third of the available stage area with the rest black void. Two changes,
  together: `render.js`'s `computeLayout` had a full `TILE_W` (32px) of side
  margin per edge, well past what anything actually draws past a tile's own
  bounds (the widest bulge is the 14px HP bar/cursor ring, ~7px past tile
  centre) — trimmed to a `SIDE_MARGIN` of 24px, freeing real width budget;
  and `fitCanvas`'s snap grid moved from whole steps to tenths, since at
  these near-1x scale factors a whole/half-step snap was throwing away
  exactly the headroom the margin trim just freed. Verified empirically
  (not just computed) across four phone widths (360/390/414/430px) plus
  loading-dock's narrower grid: no prop, unit, HP bar, or cursor ring clips
  at any edge tile, and the board now visibly fills more of the screen at
  every width tested. This is a real, bounded improvement, not a full fix —
  an 11-wide board simply doesn't have much more headroom than this on a
  phone-width viewport without changing the projection itself.
- **The lower-third panel.** `#bottombar` was a single wrapping row: three
  small squad-select buttons plus two lines of status text — no dedicated
  action controls at all, and End Turn lived in the *top* bar, an awkward
  reach for one-handed portrait play. Restructured into three rows: squad
  select, then a real action row (End Turn plus a new Cancel button, both
  48px+ touch targets spanning the width), then status text. Cancel exposes
  `input.js`'s existing `cancelSelection` (previously only reachable via
  Esc/gamepad B) with a new `activateCursor` param defaulting to true for
  the keyboard/pad path but passed `false` from the on-screen button — a
  touch player tapping Cancel never asked for the keyboard/pad reticle to
  appear, same "a cursor nobody asked for is noise" rule input.js's cursor
  code already follows elsewhere.
- **Fixed along the way, found while screenshotting the portrait view:** the
  hub shell's HOME button (`position: fixed`, ~81px wide including its own
  padding) was overlapping "Your Turn" in the top bar — `#topbar`'s
  `padding-left` had reserved only 60px, measured wrong. Bumped to 96px.
- Standard token cascade: `render.js?v=3` → `v=4` (own bytes changed),
  cascading to both importers (`main.js`, `input.js`); `input.js?v=4` →
  `v=5` (its own bytes also changed independently — the new
  `cancelSelection` export); `index.html`'s `main.js?v=5` → `v=6`.
- `node turf/test/smoke.mjs` — 35/35 (rendering/layout isn't covered by the
  bare-node gate; this round's verification was real-browser screenshots
  and hit-test checks instead, described above).

## v7 — 2026-08-29
**Simple weapon-swap loot drops — GDD.md §9's third Phase 2 item.**

- `js/combat.js`: on a killing blow, if the victim was an enemy, a
  `DROP_CHANCE` (0.5) roll leaves its weapon behind on its own tile
  (`state.drops`, `{x,y,weaponId}`). `moveUnit` checks the destination tile
  after every player move and auto-picks up a drop there — `pickUpDropAt`
  swaps `unit.weapon` and clears the drop, no separate pickup action needed.
  This rides the existing "a dead body never blocks movement" rule for free:
  the same tile a unit could already walk *through* is one it can walk
  *onto* to loot. `state.weaponDefs` (the full weapons list) is now carried
  on state so `moveUnit`/render can resolve a `weaponId` back to a def
  without threading `weaponDefs` through every call site.
- `js/render.js`: a small marker (the same `weaponGlyph` language
  `drawTelegraph` already uses for an enemy's planned attack type) on any
  tile with a live drop, depth-sorted into the existing floor/props/units
  paint order.
- `js/main.js`: a toast on pickup ("Blade picks up a Bat.") read off the
  freshest `state.log` entry rather than threaded through `onChange`'s
  argumentless callback signature; `attackText` also appends "Drops a ___."
  to a kill line when the kill rolled one.
- **Not persistent.** A picked-up weapon lives only for the current
  encounter — `boot()` rebuilds each unit's weapon from its own def, and
  `crewProgress` (v6) only carries level/XP/max HP forward, not equipment.
  That is a real scope line, not an oversight: the run-scoped inventory
  GDD §5's roadmap eventually wants is a bigger feature than "loot drops
  exist at all," and this ships the smaller, real half first.
- `test/smoke.mjs`: a fixed (non-seed-hunted) `state.rng` override proves
  the drop roll both ways (under/over `DROP_CHANCE`) and that picking one up
  swaps the weapon and clears the drop, plus a control case (an ordinary
  empty tile picks up nothing).
- Verified in a real browser: a real kill (via the actual `attack()` path)
  drops the correct weapon on the correct tile, walking onto it next turn
  (once the attacker's move is free again) swaps the weapon and fires the
  toast, zero console errors.
- Standard token cascade: `combat.js?v=3` → `v=4` and `render.js?v=2` →
  `v=3` (both changed), cascading to both importers (`main.js`, `input.js`),
  which in turn bumps `input.js`'s own reference (`main.js?v=3` → `v=4`) and
  `index.html`'s `main.js?v=4` → `v=5`.

## v6 — 2026-08-29
**Basic XP/leveling between fights — GDD.md §9's second Phase 2 item, after
encounter sequencing (v4).**

- `js/combat.js`: `resolveAttack` credits a killing blow's attacker with a
  kill (new `unit.kills` field). `awardXp(state)`, called once per won
  encounter: every *surviving* player unit is paid a flat clear bonus
  (`XP_BASE_CLEAR` 10) plus a per-kill bonus (`XP_PER_KILL` 8) — a dead unit
  earns nothing, a unit that never landed a kill still earns the clear bonus.
  Levels cost progressively more (`xpToNext(level) = 20 + (level-1)*15`) and
  buy `+HP_PER_LEVEL` (2) max HP, healed immediately rather than banked; a
  big enough haul rolls more than one level in the same award. No skill-slot
  unlock — GDD §5's "or a new active skill slot" half waits on §5.1's
  class/subclass system reaching the engine, which it does not yet.
- `js/main.js`: `crewProgress` (keyed by `defId`, not `uid` — stable even if
  a future encounter reorders spawns) carries level/XP/max HP across
  `SEQUENCE`. **Scoped to one run, not a cross-session save** — same "survive
  within a run" framing as GDD §3/§5 already use; resets when a new run
  starts (a loss, or continuing past the final encounter), which is also the
  first real use of that "advancing vs. new run" branch in the `resultAgain`
  handler v4 introduced. `finishEncounter()` wraps both `showResult` call
  sites (`onChange`'s and `runEnemyPhase`'s) so the award happens exactly
  once per encounter — `state.rewarded`, reset in `boot()`, is the guard
  against `checkWinLoss` being reachable from more than one call site.
  Result-screen text now reports what was earned; the squad HUD and the
  selected-unit line both show level (and XP-to-next for the selection).
- `test/smoke.mjs`: kill-crediting on a deterministic one-hit kill, and
  `awardXp`'s math (no-op on an unfinished encounter, survivor-only payout,
  a single level-up banking its remainder and healing the HP bump, a big
  haul rolling more than one level) — all against hand-built state literals,
  the same style the grid-primitive checks already use.
- Verified in a real browser: a real win via the actual `attack()` path
  (RNG and all, not a mocked result) pays kills correctly per unit,
  Continue carries the exact post-award level/XP/max HP/HP into
  `loading-dock`'s fresh boot, and the squad HUD renders the level tag.
- `js/combat.js?v=2` → `v=3` (its own bytes changed) → cascades to its two
  importers: `js/main.js?v=3` → `v=4` and `js/input.js`'s own reference
  `?v=2` → `v=3`; `js/input.js` itself is referenced from `main.js` at
  `?v=2` → `v=3`; `index.html`'s `js/main.js?v=3` → `v=4` (main.js's own
  bytes also changed independent of the combat.js bump).

## v5 — 2026-08-28
**Animation-sheet feedback, doc-only.** `ART_REQUEST.md` §2.2: three
owner-supplied candidate animation sheets run through the real `key`/`fit`/
`check` tools, not judged by eye. IDLE/MOVE rows are genuinely usable
(measured tight, consistent frame pitch; a cropped frame came back `1/1
usable` through the full pipeline). ATTACK/HIT/DIE rows fail on every sheet
tested, for two independently confirmed reasons: motion-trail/blood FX
rendered as translucent effects get eaten by `key`'s magenta-ratio test
(severity scales with how opaque the model drew them), and frame pitch on
those rows isn't uniform (measured 129–222px within a single sheet, DIE rows
consistently widening frame-to-frame) so a fixed-cell `slice` can't
auto-extract them. Going forward: never bake motion FX into a plate meant
for keying, on any sheet — engine-drawn FX only, per house convention.

## v4 — 2026-08-28
**Encounter #2: "The Loading Dock," and a real sequence between fights.**
GDD.md §9's first step — "expand to 3-5 encounters in sequence" — before the
XP/persistence half of that phase, per owner direction (encounter sequencing
first, progression after).

- `data/encounters.json`: a second fixed encounter, `loading-dock` — a
  tighter 9×10 grid (vs backlot's 11×9), asymmetric container/crate cover
  instead of backlot's mirrored layout, and 7 enemies (3 shotgun / 2 handgun
  / 2 blunt, vs backlot's 2/2/2) skewed toward close range for the narrower
  space. Same 3 archetypes — melee-sharp is still held back per v1's note.
- `js/main.js`: `boot()` now reads the encounter id off a `SEQUENCE` array
  and a `seqIndex` instead of hardcoding `'backlot'`. Winning a non-final
  encounter re-boots straight into the next one (fresh, full HP — no
  persistence yet, that's still queued after this); a final win or any loss
  resets `seqIndex` to 0. `showResult` picks title/body/button text off
  whether this is the last encounter ("Continue" vs "Run It Back"/"TURF
  SECURED"). `window.__turf` grew `sequence()`/`setSequenceIndex()` for
  testing the flow without fighting through a whole encounter.
- `test/smoke.mjs`: the data-integrity and bounds checks now loop over every
  encounter in `encounters.json` instead of hardcoding `BACKLOT`, and the
  bot-vs-bot playthrough runs once per encounter (both currently resolve in
  5 rounds against the naive bot — same difficulty character as backlot, not
  a regression).
- Verified in a real browser (Playwright): booting straight to `loading-dock`
  via `setSequenceIndex`, and a full real win on `backlot` through the actual
  `attack()` path (so `checkWinLoss` fires normally) — confirms the "Continue"
  button reads correctly and clicking it lands on `loading-dock` with a fresh
  squad. `js/main.js?v=2` → `v=3` (its own bytes changed; nothing imports it).
- Softened the title screen's tagline ("one backlot" → dropped, since that's
  no longer literally true) and its body copy ("clear the block to win" →
  "clear a block to move on to the next").

## v3 — 2026-08-28
**Design capture, not an engine change: classes/subclasses, crew naming, and
the first art-pipeline feedback loop. Nothing in `index.html`'s live import
graph changed, so no cache-token bump this round.**

- `ART_REQUEST.md` §2.1: the owner's first Nano Banana casting sheet (~20
  characters, generated outside this pipeline) validated the register but
  exposed a palette gap — hair colour, a second skin tone, denim, jewelry had
  nowhere to live in the original fourteen colours. `art-src/palette.json`
  doubled to 32, additive only (every original key keeps its value). Casting
  specific characters to specific archetypes stays deliberately unlocked —
  the class list below may still change, and it's loose by design (see next).
- `GDD.md` §5.1: **classes/subclasses with unique skills, likeness decoupled
  from class** (Mewgenics' own answer to "how do you read a class off a
  character" — colour, not the character). Reconciled against the game's
  existing warm-vs-cold faction read rather than replacing it: faction stays
  the primary hue family (operators cool, rivals warm), class is a secondary
  accent within that family. Illustrative split: Blade → Slasher/Shiv, Niner
  → Marksman/Enforcer, Wrench → Bruiser/Anchor — names and numbers not final,
  the shape is the point. Phase 2+ scope; no `data/*.json` change shipped.
- `GDD.md` §5.2 + `js/names.js` + `test/names.mjs`: a procedural crew-name
  generator — Finnish-majority first/last names with Sweden/Norway/Russia/
  Estonia (Finland's actual neighbours) mixed in at minority weight, plus a
  nickname layer that mostly draws a build-fitting name (Tank, Bear.../Tiny,
  Mouse...) but sometimes reaches for the mismatch on purpose — a big guy
  called Smalls — and a separate HANDLE register for the internet-username
  stereotype (catlady05, DialUp, GLHF99...), a different joke drawn
  independent of build. Seeded off the same `makeRng` every other random
  draw in this engine uses, so a name replays identically for a given seed.
  **A unit's identity is its name only** — `randomName()` has no notion of
  class, and per owner direction class is assigned to a unit in the game
  (squad-select/recruitment), never baked into its name. Not yet wired to
  the roster — `data/units.json` still has three fixed ids with no name
  field; that hookup is the same Phase 2 roster work as §5.1.

## v2 — 2026-08-28
**Keyboard and native gamepad, so the board is testable without a mouse.**

- `input.js` grew a cursor: arrows/WASD move it, Enter/Space confirms, Esc
  cancels, E ends the turn. A gamepad drives the same cursor through the
  site's one shared reader (`hub/pad.js` — the same module sudsjack,
  hyperdagger and dropcabal read natively): stick/d-pad move, A confirm, B
  cancel, Y end turn. Never Start — that's the arcade shell's hold-for-home,
  and colliding with it is a documented house mistake.
- All three input methods (tap, keyboard, pad) reduce to the same
  `handlePoint(hit, x, y)` a mouse click already used — nothing downstream
  (`combat.js`) knows or cares which one drove a given move or attack.
  Catalogue moved to `pad: 'native'`.
- The cursor only renders once a key or a pad button has actually been
  pressed (`render.js`'s `drawCursor`, gated on `input.js`'s `cursorActive`)
  — a reticle nobody asked for is noise for a mouse/touch player, the same
  call `gameoflife` makes with `:focus-visible`.
- Trap paid for: the first `confirmAtCursor()` draft revealed the cursor on
  its first press without acting on it (so a fresh player's first Enter/A
  looked like a dead button, needing a second press to actually select
  anything) — caught by a Playwright pass that pressed Enter once and
  asserted the unit was selected, not just that a cursor appeared.

## v1 — 2026-08-28
**Milestone 1: the single-encounter combat feel-test, from `composite-gdd.md`
§8 and `production-pipeline.md`'s Milestone 1 checklist.**

- Grid-tactics engine (`js/grid.js`, `js/combat.js`, `js/ai.js`) — pure data
  in/out, zero DOM, verified in bare node (`test/smoke.mjs`, 23 checks) the
  same way `eeri/test/rooms.mjs` verifies Eeri's rooms.
- 3 player operators (melee/ranged/control triangle — Blade's knife, Niner's
  pistol, Wrench's knockback pipe) vs 6 enemy grunts across 3 weapon-profile
  archetypes (blunt melee, handgun, shotgun) on an 11×9 board, "The Backlot".
- Move + act, either order, once each per unit (the XCOM/ITB standard the
  GDD calls for over MST's move-then-act lock).
- Two cover kinds with genuinely different mechanics: full cover blocks
  movement and line of sight outright; partial cover only softens a ranged
  hit (-30% to-hit) and never blocks anything. Only ranged attacks read
  cover — melee is always a guaranteed hit at hitChance 1, so cover is a
  reason to close distance rather than a wall you hide behind forever.
- Full ITB-style telegraph: every enemy's planned move-and-attack is visible
  before it happens, recomputed after every player action (not just once
  per round) so it never goes stale mid-turn.
- Knockback (the pipe's whole reason to exist): pushes along the dominant
  axis of the hit, stopping at the first blocked tile — a target shoved into
  a wall or another body just stops there rather than tunnelling through.
- Everything is data (`data/*.json`) per the pipeline doc's §3 — a new enemy
  archetype, a rebalanced weapon, or Phase 2's 3-5 encounter sequence is an
  edit to JSON, not a rebuild.

**Decisions made where the docs left a gap, recorded so they don't get
re-litigated:**
- **Plain canvas 2D isometric, not Three.js.** The pipeline doc says "Three.js
  or similar"; a tactics grid with move/attack-range overlays and telegraph
  icons is far easier to get right in 2D, and it matches the house
  convention every other 2D canvas game here already uses (dropcabal,
  flashprince, gameoflife). Rendered low-res and upscaled with
  `image-rendering: pixelated` — the same trick dropcabal uses.
- **Orthogonal (4-directional) grid, not 8-directional.** Keeps range and
  line-of-sight unambiguous (no "does a diagonal cut a corner" question),
  and it is what Into the Breach — one of the two named influences — itself
  uses.
- **3 enemy archetypes for Phase 1, not 4.** The pipeline's resolved
  assumptions list melee split blunt/sharp and ranged split handgun/shotgun
  (4 variants); Milestone 1's own checklist only asks for 2-3. Shipped
  blunt/handgun/shotgun and held melee-sharp back — it is a fourth JSON
  entry away, not a rebuild, when Phase 2 wants it.
- **HUD is DOM/CSS overlay, not canvas-painted** — the production doc's own
  §2.4 recommendation ("keep UI framework-driven... rather than hand-painted
  panels at prototype stage"), and it is what makes turn state, HP bars and
  the win/lose screen legible without hand-rolling text layout in canvas.
- Placeholder art is entirely code-drawn (flat silhouettes, Master-System-
  style hard outline, no image assets) — this repo's house convention, and
  also the only option available this session: no `GEMINI_API_KEY` /
  `MESHY_API_KEY` in this environment, confirmed via
  `node scripts/assets.mjs doctor`. A follow-up PR should request real
  Nano Banana concept art + Meshy meshes per the pipeline's Stage 1-2 once
  the owner wants to spend the credits on it.

**Traps paid for, worth knowing before editing this:**
- `createEncounterState`'s unit-uid numbering must be **per-faction**
  (`p0,p1,p2` / `e0..e5`), not a single shared counter across both spawn
  loops — a shared counter silently renumbers every enemy to `e3..e8` and
  every `getUnit(state, 'e0')` call returns `undefined`. Caught by the
  bare-node test suite before it ever reached a browser.
- `approachTile` (`grid.js`) is the one place "can this unit reach a tile
  that lets it hit that target" is answered — `ai.js`'s telegraph planning,
  `combat.js`'s `attackableTargets`, and `input.js`'s click-to-attack all
  call it. It was written three times in three files before being pulled
  out; a fourth copy is a bug waiting for someone to fix only one of them.
