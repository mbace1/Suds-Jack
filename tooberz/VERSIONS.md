# TOOBERZ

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

Gates: `node tooberz/test/core.mjs` (bare node — whole bot runs on three
seeds) and `NODE_PATH=$(npm root -g) node tooberz/test/smoke.cjs` (a browser).

**Found on the way.** A tube is the same both ways up, so an empty one floats
upside down quite happily — and a swimmer who climbed into it was flipped out
again on the next step. 146 dunks in one bot run were this loop; a tube found
inverted is turned over as it is mounted. And the first beans were the same
colour as their tubes and faced downstream, so from a camera that looks
downstream they were invisible: they wear a white swim cap now.

**Not in yet, on purpose.** Touch controls (this is a couch game first), more
than one river, weapons other than the slingshot, and any tuning from real
people on a real couch — every number here was set against bots.
