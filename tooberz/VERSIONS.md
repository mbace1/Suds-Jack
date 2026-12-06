# TOOBERZ

## v5 — 2026-12-06

Owner: *"Wider river. More white water situations, rocks with flow pools,
different areas of water flow. More physics and 3d water. Physics showcase."*

**Wider, and not one current any more.** Half-width 11 → 15. The fast water
(`R.thal`, the thalweg) swings from bank to bank instead of running down the
middle: 1.35× the river's speed on it, half speed in the slack beside it.

**More white water situations**, all placed in `river.js`:
- twelve wave trains (was eight) and ten holes (was five);
- **ledges** (`LEDGES`) — a hole the whole width of the river with ONE gap,
  and the gap is a chute. Bots line up for it early;
- **boils** (`BOILS`) — a pulsing dome that shoves everything outward;
- **boulders** — a quarter of the rocks are big now (1.7–2.8 m), each with a
  taller pillow on its upstream face and a POOL behind it where the water
  creeps back up toward the rock. You can sit in one.

**Physics showcase.** Things that exist to show what the water is doing:
- **beach balls** — light, bouncy bodies all down the river; they ride the
  fast line, collect in pools, and get knocked about by tubes and blasts;
- **buoy lines** — six jointed buoys on a rope from a post, streaming in
  whatever the current is doing there;
- **wakes** — a tube moving THROUGH the water (not with it) throws ring waves
  that lift and nudge whatever they pass under.

**3D water.** The drawn surface is 47 across. Crests PINCH: each vertex leans
uphill and the tops are carried downstream, so a haystack stands up with a
steep face instead of lying there as a sine. Eddy lines — where fast water
runs beside slow — tear into foam; slack water and pools are deep and dark;
ledges are white bank to bank except the gap; boils carry foam out in a ring.
The pinch is drawn only: the sim still floats on `water.height()`.

Gates: 102 core, 39 smoke. One test fix: the river now shears two drifting
tubes apart in four seconds, so the duel is lined up again before the full
pull. Still tuned against bots only.

## v4 — 2026-12-06

Owner: *"Much more physical rapids and the cool water should be more central."*

**A rapid is features now, not noise.** `river.js` places them (`TRAINS`,
`HOLES`) and both the sim and the view read the same functions:

- **Wave trains** — standing haystacks up to about a metre, sharp-crested,
  down the fast water of each rapid and below every drop. The train is the
  FAST line and the rough one; the quiet water beside it is slower.
- **Holes** — a smooth hump over a ledge, a trough, then a foam pile whose
  surface runs back upstream. They surge, which is when they let go. Each is
  on one side of the river, so there is always a tongue past it; bots take it.
- **Laterals** — diagonal waves off both banks that meet in a V.
- The current boils: it pulses along the river and shoulders sideways.

**Two forces make them physical** (`_float`, `TUNE.slide`, `TUNE.heave`).
A floating thing slides DOWN a wave face (`water.grad`, the surface slope with
the river's own fall taken out, clamped), and water climbing a standing wave
is moving up, so it carries what sits in it — that is what throws a tube off
a crest. Logs, barrels and duck mines get the same two forces.

Rapids are steeper and faster (slope 0.05 → 0.075 per unit of rapid, speed cap
10 → 11), and the river is wider (half-width 7.6 → 11) with a real squeeze
where it is steep. The straggler airlift moved with the speed: 48 → 60 m.

**The water is the picture.** The camera sits low and close behind the pack
and frames from whoever is at the BACK — everyone ahead is already in shot,
further up the river — so the river fills the middle of the frame instead of
being a strip in a landscape. The drawn water is finer (0.85 m, 37 across),
crests go white where they break, hole piles are all foam and throw spray,
the tops of haystacks blow off, troughs are darker and crest shoulders green.
Trees stand back from the bank.

**The bug that mattered.** Bigger waves put everyone in the water — six flips
a racer a race. Raising the tube's self-righting spring made it WORSE
(118, 153, 187 flips as the spring went 16, 24, 34): the spring was
under-damped and was itself throwing tubes over in a wave train. Damping
1.5 → 4 (`TUNE.keelD`) took flips to about 1.6 a racer, nearly all at the big
drop. A rammed tube keeps the old damping for 0.6 s so a ram can still flip.

Measured, three bot races: 59 dunks (was 113 on the same waves before the
damping fix), races 93–117 s. A tube sent into the biggest hole at 2 / 5 /
8 m/s is held 1.4 / 1.2 / 0.9 s. Rescues now say why (`behind`, `swim`,
`dry`, `stall`, `lost`).

Still tuned against bots only. The stills script must tick the view long
enough after a big sim jump or it photographs a camera still catching up.

## v3 — 2026-12-05

Owner picked three: **game feel, waterfalls and water look, touch controls**.

**Feel.** The paddle and the noodle WIND UP for 0.13 s before they land
(`TUNE.windup`, a `windup` event, an arm pose and a sound), so a swing can be
seen coming. Riders are floppier: a softer upright spring, more lean into the
steer, and blasts and bumps now twist them as well as shove them. A big hit
holds the river still for a beat (hit-stop: 0.05–0.09 s, never twice inside
0.35 s), a blast flashes the screen, the camera's field of view kicks, riders
and tubes squash on impact, and pads rumble (phones vibrate) for whoever it
happened to. Overtaking pops your new place over your head. The first tuber
across gets slow motion and their name in their colour; when the race is done
the camera goes down to the water and looks at the winner under confetti
before the table comes up (3.2 s, was 1.8).

Hit-stop and slow motion are the LOOP's time in `main.js`, never the sim's:
the sim still steps at exactly 1/60 and a seed still replays identically.

**Water.** Each drop has a falling sheet now — a streaked, scrolling shader
on the face of the drop — with more mist at its foot. Spray is round (it was
boxes), and smaller to match.

**Touch.** A phone is a device like any other (`'touch'`): tap to take a seat,
a floating stick wherever the left thumb lands, USE (hold to charge) and HOP
on the right, a pause button, and every menu line is tappable. One touch
player per screen; the card moves up beside the timer so the thumbs do not
cover it. The CPU cards are hidden on a phone.

Traps: the real-time loop keeps running under a test's `waitForTimeout`, so a
held USE has already swung by the time the test looks — the wind-up is
asserted in `core.mjs`, and the phone check asserts the swing. And a stills
script that advances the sim without the view leaves the camera a hundred
metres upstream of the winner; tick the view in small batches.

Gates: 102 core, 39 smoke (ten of them on an emulated phone). Still tuned
against bots only; the touch layout has not been in a real hand.

## v2 — 2026-12-05

**A race now, not a co-op score run** (owner's answers, same day: rivals,
first across wins, a dunk costs time only, weapons only from crates).

- **The race.** Everyone for themselves; the order is who is furthest down the
  river; first across wins and the race closes 20 s later. Score, ducks-for-
  points and the team total are gone. The river record (best winning time) is
  kept under `tooberzBestTime`.
- **Crates.** Clusters of two or three `?` crates every ~40 m, the first right
  after the start. Everybody starts empty-handed; a crate hands over one weapon
  with a few uses, and comes back 7 s later for whoever is next.
- **Nine weapons** (`WEAPONS` in `sim.js`): slingshot (3), water balloon (2,
  the pull is the range), paddle (4, dunks at arm's length), squirt gun (a tank,
  shoves and eventually soaks you off), duck mine (2, dropped behind), pool
  noodle (3, long sweep, spins the tube and scrambles the paddle), air horn (2,
  shoves everyone near, dunks nobody), bubble wand (1, lifts a tuber off the
  river for three seconds), homing duck (1, swims after the tuber ahead).
- **Wild ducks are mines**, and rarer than crates. A pebble sets one off from
  a distance; a blast chains to the next.
- **Bumping.** A closing speed past 2.6 m/s wobbles the tube that was hit; past
  5 it can flip it, and the rammer gets the dunk.
- **Catch-up.** Mostly the crate: `odds: [leading, trailing]` — the leader
  never draws a homing duck or a bubble, last place often does. Plus up to 30%
  more current for whoever is at the back. The airlift is now for 48 m behind,
  and sets you down 30 m behind the leader, not beside them.
- **Water physics** (`js/water.js`, new — the sim floats on it and the view
  draws it). The current bends round rocks, piles up on their upstream face
  and goes slack in the eddy behind; under each drop the surface runs back
  upstream (a hole that holds a slow tube); and every splash, blast, bump and
  honk throws a ring wave that lifts and shoves whatever it passes under.
- **Graphics.** The water is a finer smooth-shaded sheet with a shader that
  carries foam and glints along the real flow field, plus a fresnel rim;
  foam flecks ride the current off tubes and rocks; mist stands at the foot of
  every drop; shock rings; pines, bushes, reeds, flowers, bank stones, snowy
  hills, clouds, bunting, warning signs; an environment reflection on the
  vinyl; neutral tone mapping. Weapons are modelled in the hand, with a
  stream, a swoosh, a bubble and dizzy stars.
- The camera frames the people on the couch; CPU tubers may leave the frame.

Traps paid for: moving ONE body of a jointed tuber by hand tears the joints and
the tube lands 30 m upstream (`sim.teleport` is the seam); a mine's trigger
radius must be wider than the contact distance or the tube just pushes it
along forever; `_give` holds fire for a quarter second, which is right for the
game and made every weapon test a no-op; and a tube is far stiffer in tilt
than its inertia suggests — buoyancy is the spring — so the bump torque was
measured, not guessed. Under SwiftShader a frame is now too slow for a
Playwright screenshot to find a quiet moment: stub rAF and tick it by hand.

Not done: touch controls, a second river, tuning against a real couch.

## v1 — 2026-12-05

**The first river.** Couch co-op tube rafting: up to four players (two halves
of one keyboard, four gamepads) plus CPU tubers, one 620 m river with three
rapids, three drops and two whirlpools, slingshots, ducks worth points, and
friends worth dunking.

- **It is a real physics game.** Rapier (vendored, `vendor/rapier.mjs`) runs
  the bodies. A tube is a ring of eight balls, each pushed up by how deep it
  sits and dragged by the current where it is — so tilting on a wave, spinning
  in a shear and being thrown off a drop are consequences rather than
  animations. A rider is a capsule on a ball joint with two jointed arms.
  Pebbles, ducks, barrels and logs are bodies.
- **The river is one set of pure functions** (`js/river.js`): surface height,
  waves, current, whirlpools, ground. The buoyancy, the terrain collider, the
  drawn terrain and the drawn water all ask it, and the collider and the drawn
  ground are the same grid.
- **The sling.** Hold to pull, let go to fire. A full pull unseats a rider on
  its own; two weaker hits inside 3.5 s do too. Every shot kicks your own tube
  back. A flat fast pebble skips.
- **Overboard is a state, not a death.** A dunked rider floats, swims, and
  climbs into ANY empty tube they reach. Hitting a rock at speed or flipping
  dunks you too. Nine seconds in the water, or falling 36 m behind the pack,
  and you are dropped back in from above.
- **Scoring** is shared and personal at once: ducks 100, golden ducks 500,
  a dunk 50, finishing 300/200/150/100. The team total is the best score kept.

Gates: `node test/core.mjs` (bare node — whole bot runs on three
seeds) and `NODE_PATH=$(npm root -g) node test/smoke.cjs` (a browser).

**Found on the way.** A tube is the same both ways up, so an empty one floats
upside down quite happily — and a swimmer who climbed into it was flipped out
again on the next step. 146 dunks in one bot run were this loop; a tube found
inverted is turned over as it is mounted. And the first beans were the same
colour as their tubes and faced downstream, so from a camera that looks
downstream they were invisible: they wear a white swim cap now.

**Not in yet, on purpose.** Touch controls (this is a couch game first), more
than one river, weapons other than the slingshot, and any tuning from real
people on a real couch — every number here was set against bots.
