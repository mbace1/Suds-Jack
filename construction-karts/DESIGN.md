# CONSTRUCTION KARTS — the plan

Pitch: `PITCH.md`. Distance to the reference: `PARITY.md`. What shipped: `VERSIONS.md`.

## 1. Pillars (when two ideas fight, the higher one wins)

1. **It feels good in the first corner.** Drift, spark, release, *whoosh*.
   Every other system only gives you more reasons to do that.
2. **The road is not finished.** Each track has pieces that arrive on a lap.
   They are announced, visible beforehand (hanging from a crane, behind tape),
   and open for everybody at once, on the LEADER's lap.
3. **You could reach in and touch it.** Card, felt, paint. If a surface has no
   material, it isn't done.
4. **A six-year-old finishes, a parent sweats.** Assists are per player.

## 2. What you do

| verb | input | pays |
|---|---|---|
| drift | hold DRIFT + steer | sparks: blue 1, orange 2, violet 3 → turbo on release |
| charge jump | hold DRIFT going straight | a jump that reaches rails and walls |
| grind | land on a rail (pipe, girder, cable) | speed, bolts, a trick off the end |
| wall ride | reach a chevron hoarding in the air | a lane nobody else is in |
| fly | cross any crest or painted lip fast enough | air, bolts on the flight line, a trick |
| trick | DRIFT at, or just after, a lip, crest, rail or wall | turbo on landing |
| draft | sit in somebody's wake | a pull past them |
| glide | big orange lips | tarp opens; steer the fall |
| float | water | the kart wades; crests are ramps |
| rewind | hold (solo only) | takes back your last few seconds, not theirs |

Two item slots. Holding a droppable item drags it behind as a shield.
Up to 20 bolts, each worth a little top speed; a hit costs three.

## 3. The tracks: one big thing each

**The rule (owner, 2026-12-30): Mario Kart courses, not karting circuits.**
A course is a place with one enormous thing in it that you can see from the
start line, and the road is whatever gets you round that thing. It coils, it
crosses over itself, it has edges you can fall off. No tarmac, no lane lines,
no kerbs, no barriers. If it could be a real kart track, it is wrong.

| track | the big thing | the road | what gets built |
|---|---|---|---|
| **Groundworks**, morning | a pit with a house-sized digger in it | spiral down the pit, out under the road you came in on, a half pipe, up a conveyor, leap | lap 2: a girder span over the half pipe |
| **Pipeworks**, noon | a water tower | a water slide under the start line, a lake, then a coil up the tower | lap 2: a pipe over the lake |
| **Grove**, golden hour | a tree with a road round its trunk | planks, one and a half turns up, out of the top, glide | lap 3: the rope bridge |
| **Night Shift**, night | the city from above | light tiles in the sky, down to the block streets under falling weights, back up round the crane | lap 3: over the containers |
| **The Long Haul**, dawn to night | all four worlds | 5 km, no laps | Clock Out only |

Building blocks in `tracks.js`: `skins` (what the road is made of), `bowls`
(half pipes), `SKY` (road that passes over other road), `belts`, `stomps`,
`bounces`, `bigs` (set pieces), on top of hills, ramps, rails, pads and vents.

## 4. The modes

- **THE CUP** — four races, points, a podium. 24 on the road.
- **CLOCK OUT** — the Long Haul. Gates along it; at each, the last four go
  home. 24 → 20 → 16 → 12 → 8 → 4.
- **TIME TRIAL** — you, three juice boxes, and your ghost.
- **SINGLE RACE** — any track, any class, 1 or 2 players (split screen).

Classes: Small Shift, Day Shift, Rush Shift, Mirror.

## 5. How it's built

- `js/track.js`, `js/tracks.js`, `js/sim.js`, `js/ai.js` are the **rules**:
  no DOM, no three.js, no clock, seeded, 60 Hz fixed. Same seed + same inputs
  = same race, and a gate holds it to that. It is what makes replays and
  ghosts cheap and what lets `test/sim.mjs` run whole cups in bare node.
- Everything else reads that state and draws it.
- A track is **ribbons**: a main spline plus branches. You are on the road if
  you are inside *any* open ribbon, so a branch cuts its own doorway through
  the wall and nobody has to author one.
- The hills are one height function cut into 2 m sheets, exactly as a card
  model is made.
- No build step. `tools/build-assets.mjs` is run by hand, offline, to make
  light copies of Eeri's models; `eeri/` itself is never changed.

## 6. The look, as rules

- **Everything is a material**: corrugated edge, felt top, painted card,
  painted balsa. Greyscale detail × palette colour (Eeri's rule).
- **Karts are satin, not matte.** A deliberate step away from Eeri's "no
  gloss": at 100 km/h the highlight is what makes a kart readable.
- **One hour per track.** Morning, noon, golden, night. The Long Haul walks
  through all four.
- **The road is the brightest calm thing on screen**, edges always striped, so
  the next corner reads at a glance.
- **Miniature lens**: near and far go soft, the road ahead never does.

## 7. After v1, in order

1. Free drive across the Long Haul with things to find.
2. Battle: a yard, balloons, bolts.
3. Online. It needs a server, so it needs an owner decision first.
4. More tracks. A track is one entry in `tracks.js`.
