# Toko Move — art request, after v3.18 (2026-11-08; the stop, the modules and the logo added 2026-11-09; the logo done, more modules and frames for animation 2026-11-11; the dark night set 2026-12-23)

The owner's direction on v3.17:

> *"The traveling on a tram visual is a great one and should be used more. The
> neck is a bit disconnected but the background looks great moving. Similar ones
> should for a longer loop of travel, animations and choices.*
> *The waiting on a stop visual is great but needs lots of improvement and
> polish. Making it a bit closer to the art of the other visuals.*
> *We need 3 options at every choice. 2 regular and 3rd can sometimes be special
> or very special."*

Three options and the lower-third menus shipped in code in v3.18. This request
is for the art those directions need. The game will not invent art in the
meantime. As before, it waits for approved art and puts each piece in at the
beat it draws.

## The look to match

The approved exterior packs are the reference: `toko-move/art/approved-exteriors/`
(`CONTACT-APPROVED.png`, `APPROVED-ART.json`), especially:
- `sunny-open-perspectives` (kiosk, doorway, cyclist, metro);
- `sunny-new-locations`;
- `encounters-weather-studies`;
- `choice-consequence-studies`.

The rules those packs settled, and the game relies on:

- **The courier** is the same person in every picture. Navy coat, brown
  shoulder bag, the parcel. Their head is Toko's face: the cyan disc with the
  white ring, read as a head **on the neck**. Keep the identity on its own
  registered layer, as `10-exact-courier-identity.png` does.
- **Sunny works, rain does not** (the owner). Day pictures are sunny. Snow is
  the one weather drawn, and only where a scene asks for it.
- **Real proportions.** Trams are long, people are small next to them, and
  places are recognisably Helsinki without claiming a measured reconstruction.
- **No text in the art.** Signs, the line number and place names are drawn by
  the game.

## Formats

- **Masters:** 1024 × 1024.
- **Crops:** 16:9 (1024 × 576) and 9:16 (576 × 1024), as real crops of the
  master. No repainting for the second format.
- **Scene layers:** PNG with transparency, each the full frame, so the game can
  stack and move them.
  - The stop is drawn at 1080 × 1920 and 1920 × 1080 today.
  - The tram's window tile is 1222 × 1920 and 1670 × 1080 today.
  - Matching those sizes lets a new layer replace an old one file for file.
- **Each pack:** a `CONTACT.png`, an approval record and source notes, like the
  packs in PR #632.

## 1 · THE STOP, in the illustration style — priority 1

The owner, 2026-11-09: *"The waiting for a tram art needs to be replaced with
better styles, but otherwise same layout works. Toko face get buried behind
map though. Ask for this and all modular elements."*

**Same layout, better style.** Keep today's composition: the shelter left of
centre, the street and rails running diagonally, the tram arriving along
them, the courier standing right of centre, the place's landmark behind. Redraw
it in the approved illustration style.

**Keep the courier's face clear of the corner map.** The game shows a small
map in the top-right corner (about a third of the screen's width, square,
just below the top bar).
- Keep the courier's face out of the top third of the picture, in both
  formats. Today it stands at about a third of the height, right of centre,
  which is exactly where the map sits on a phone.
- The game moves the map aside when they still meet (v3.22), but the
  composition should not need it.

**Every element as its own layer.** Full-frame transparent PNGs, at the stop's
sizes (1080 × 1920 and 1920 × 1080). The game composes them and moves some
(the tram drives in and out, people come and go):

| layer | how many | notes |
|---|---|---|
| `01-backdrop` | 1 generic, plus one each for Rautatientori, Kamppi, Lasipalatsi, Kauppatori, Hakaniemi, Kalasatama if possible | the city behind, sunny |
| `01b-land-<place>` | 23 (today's places) | the landmark behind the stop, its own layer, so one backdrop can serve many places |
| `02-street` | 1 | the road, rails and pavement |
| `03-tram-<model>` | 7: artic, nr2plus, vario, nr2, nr1, museum, metro | the arriving vehicle, alone, so it can drive in |
| `04-shelter` | 1 (+ a snow cap variant) | the shelter, bench, pole and timetable |
| `05-person-<n>` | 8–12 single waiting figures | **one person per layer**, so the game can choose who waits: a commuter, a student, a pensioner, a parent with a pram, a cyclist, a tourist… |
| `05b-wx-snow` | 1 | snow on the ground and in the air (no rain) |
| `06-courier` | 1 (+ a snow variant) | the courier with the parcel; the face on its own registered layer as before |
| `07-actor-<card>` | 16 | the story cards' people, standing at the stop |
| `08-night-<layer>` | the backdrop, street, shelter and people again | the night palette |

**Naming and placement:** the same names as today, so a new layer replaces an
old one file for file.

## 2 · THE RIDE, longer — priority 2

The tram interior works. The window band scrolls behind the car and the
courier. The owner wants more of it: a longer stretch of travel, with things
happening and choices made aboard.

- **The neck.** In `04-courier` (all variants: base, old, museum, rush),
  Toko's disc sat above the neck. v3.19 moved it down onto the collar in the
  game's copies. Please redraw it at the source, which replaces that fix.
- **Window views, seamless on the horizontal**, at the tile sizes above, for:
  1. the city centre;
  2. the harbour and the sea;
  3. a park (Töölönlahti, Kaisaniemi);
  4. a bridge over water (Pitkäsilta, the Kulosaari bridge, for the metro);
  5. Kallio's streets.

  The game picks one by where the ride goes.
- **The courier in three poses:** seated with the parcel, standing at a pole,
  and looking at the phone. The game alternates them on a long ride.
- **Passengers as separate layers,** two or three people each, so riders can
  board and leave at a stop.
- **The metro interior,** the same way: car, window tile, people, courier.
- **Snow and night** for the window tiles. The night window already exists
  and works.

How it is used: a ride holds on the interior for its whole length (v3.19), the
window band carries the travel, and aboard cards (the choir, the spruce, the
inspector…) are played in the car.

## 3 · THE NEW SPECIAL OPTIONS — priority 3

v3.18 gave every choice a third option, and two of them travel. Today they are
shown only on the map:

- **The taxi** (special): the courier in the back seat with the parcel, the
  city going by. One scene, both formats, sunny and snow.
- **The cargo-bike lift** (very special): the courier in a cargo bike's box,
  or riding behind its rider, along a Helsinki street. One scene, both
  formats, sunny.

## 4 · THE VERY SPECIAL MOMENTS — priority 4

The rare third options are the moments the city should remember, drawn like
the crossing and the wallet. One scene each, both formats, sunny unless noted:

1. The choir: the carriage singing Finlandia, and the courier singing too.
2. The cold plunge: steam, the ice hole by the public sauna.
3. The ice swimmer: the man in a towel and the courier at the ice hole (snow).
4. The reindeer on Mannerheimintie, eating the courier's pulla.
5. The ghost tram's driver turning to answer (night).
6. The wallet's owner, found in the library corner.
7. The two gulls escorting the courier along the quay.
8. Aino at her door, with the flowers and the coffee.

## 5 · MODULAR PEOPLE AND THINGS, for cards made from modules — priority 2

The owner wants *"100x content so it never feels stale … randomized from
modules"*. From v3.22 the game assembles story cards from parts: a person, what
they want, a twist, three options. For those cards to show who they are about,
the stop needs **people and things as cutouts**, in the stop's camera, standing
where an actor stands today:

- **People (30 or more):** a man in a Marimekko scarf, a woman with a dog, a
  student in overalls, a pensioner with a trolley, a tourist with a backpack,
  a cyclist, a busker with a guitar, a child in a snowsuit, a kiosk worker,
  a hockey fan in a jersey, a commuter with coffee, a jogger, a mother with a
  pram, a delivery robot, a man carrying a ladder, a woman with a cello case,
  twins in matching coats, a chef on a break, a priest, a grandfather with a
  grandson. From v3.25 also: a sailor on shore leave, a woman in a moose
  costume, a retired opera singer, a man walking three dachshunds, a climber
  with a crash pad, a bride, a pizza courier, a teenager on a kick scooter, a
  street sweeper, a postman, a nurse home from the night shift.
- **Things (20 or so), carried or set down:** a sofa, a spruce, a cello case, a
  birthday cake, a mattress, a fishing rod, a bag of cinnamon buns, a cat
  carrier, a bike with a flat tyre, a wedding dress bag, a lost glove, a
  shopping trolley, a stack of pizza boxes, a stroller, a rug; from v3.25 a
  paper map, a drone, a crossword, an ice cream cooler.
- One figure or thing per file, full frame, transparent, standing at the
  actor's mark; snow variants where clothes would change.

## 6 · THE LOGO — done (2026-11-09)

The owner pointed to the original on their Drive (`logo_tokomidari.png`,
2048 × 1024). It is in `toko/master/logo-original.png`, and its lettering is
traced into `toko/js/wordmark.js` (99.2% overlap with the file): every lockup,
the sting, the arcade header and the trailer's title card draw it. Nothing
more is asked here; a vector of the same lockup would still be welcome, to
replace the trace.

## 7 · FRAMES FOR ANIMATION — priority 2

The owner, 2026-11-11: *"Animations?"* The game moves every picture it has
(v3.28: the scenes sway and scroll, the tram drives in, the illustrations
drift, the cards and stars come in). What it cannot do is make a figure take
a step: that needs frames. Each set below is a short run of full-frame
transparent PNGs, same size and registration as the layer it replaces, named
`<layer>-f1`, `-f2`…; the game plays them in order and holds the last.

| what | frames | where it plays |
|---|---|---|
| the courier walking in and out of the stop | 6, a loop | arriving at a stop, leaving for a walk |
| the courier stepping onto the tram | 4 | boarding, as the tram stands |
| the courier sitting down, and standing up | 3 each | the start and the end of a ride |
| the courier looking up from the phone, and waving | 3 each | a card answered kindly; the end card |
| the tram's doors opening and closing | 3 | each model, at the stop |
| a rider stepping on, a rider stepping off | 4 each | the ride, stop by stop |
| the waiting people: a head turned, a foot shifted | 2 each | the stop, now and then |
| the gull: landing, a wing stretch | 4 | the stop and the quay |

Loops should close on their first frame. The courier's face stays on its own
registered layer in every frame, as in the stills.

## 8 · THE DARK NIGHT SET — priority 2, right after the stop

The owner, 2026-12-23: *"Piritori darker art can still be ordered and made
similar to how the new Toko Move 9:16 works."*

**Why.** The NIGHT run has no illustrations. Every approved scene is sunny, so
the game shows them by day only: at night a job is taken, a tram is boarded and
a parcel is handed over with no picture. This set fills those beats.

**The look: Toko Move's drawing, Piritori's darkness.**

- **The drawing** is the approved Toko Move one: flat shapes, clean edges, real
  proportions, one clear action, lots of empty space. Same courier, coat, bag
  and parcel.
- **The darkness** is Piritori's: near-black blue and brown, one or two pools of
  orange street light, a few lit windows, everything else falling away. The
  references are the two the owner shortlisted for Piritori's own night, in the
  public repo `mbace1/piritori-eden`, `design/concepts/c16-stylized/`:
  - **`03-lantern-noir.png` first:** clear painted planes, ink edges only where
    they help, one lantern doing the work;
  - **`06-ink-after-dark.png` second:** muted plaster and the same warm lamp.

  For single places, see `art-src/scenes/jade-lantern-front-v01.png` (a lit
  window in a dark street) and `art-library/locations/era1/`
  `location-kallio-service-yard-v01.png` (a back yard under one lamp).
- **Mood only.** All of it is new art. No Piritori character, place, prop or
  picture is copied: Toko Move ships with nothing of Piritori in it.
- **Readable on a phone outdoors.** The courier, the parcel and the other person
  stand in the light. The dark belongs to the background.
- **Toko's face stays as it is:** the exact flat cyan and white, not dimmed, not
  glowing, on its own registered layer. In a dark picture it is the first thing
  seen.
- **Dread, not gore.** No blood, bodies, weapons or drugs.
- **Dry nights, or snow.** The paving may be wet enough to mirror the lamps, as in
  both references. No falling rain.

**The format** is the one above: a 1024 × 1024 master, with 9:16 (576 × 1024) and
16:9 (1024 × 576) as real crops of it. **Compose for 9:16 first.** Keep faces and
the parcel out of the top third (the corner map) and the bottom third (the card's
panel).

### 8a · The job at night — 8 scenes, first batch

| scene | the picture | where it plays |
|---|---|---|
| `night-kiosk` | a lit kiosk hatch in a dark street, a hand passing the parcel out | taking a job |
| `night-doorway` | a stairwell lamp, a door open by a hand's width, someone's silhouette | taking a job, or a drop |
| `night-bench` | a bench under one street lamp, the parcel left on it, nobody there | taking a job |
| `night-quay` | the harbour, one lamp, black water, a figure waiting at the end | a job or a drop by the sea |
| `night-courtyard` | an inner yard, one lit window high up, the courier looking up at it | a drop |
| `night-stop` | the shelter as an island of light, the tram's headlight far off | boarding a tram |
| `night-metro` | the escalator going down, empty, very long | boarding the metro |
| `night-walk` | the courier between two street lamps, a longer shadow behind than there should be | walking |

### 8b · The night's cards — 8 scenes, second batch

These cards are in the game already.

| scene | the card |
|---|---|
| `night-longcoat` | *"A woman in a long coat knows your name. She offers €200 for the parcel."* |
| `night-moved` | *"The parcel moved. Just slightly. Just once."* The courier, holding it a little further away |
| `night-humming` | *"Someone at the back of the empty car is humming your ringtone."* |
| `night-flicker` | *"Every passenger is suddenly asleep, except one, who is looking at your parcel."* |
| `night-lastmetro` | *"The last metro is leaving. The doors are closing slowly. Very slowly."* |
| `night-kebab` | *"The kebab place is open. It is always open."* |
| `night-fog` | *"Fog off the sea. You can hear the harbour cranes but not see them."* |
| `night-karaoke` | *"A karaoke bar door opens. Someone is singing … directly at you."* The funny one: keep it warm |

The ghost tram's driver is already asked for in §4 (5). Please draw it in this
look.

### 8c · Night people, as cutouts — 8 figures

One per file, full frame, transparent, at the actor's mark, as in §5, lit from one
side by a street lamp:

- a woman in a long coat;
- a man holding an umbrella on a dry night;
- somebody facing the wrong way;
- a man with a picnic cool box;
- two people in matching raincoats;
- a taxi driver with no taxi;
- an old man in slippers;
- a figure far off who is always the same distance away.

### 8d · Held — do not draw yet

The Night story (what is in the parcels: hinted, then revealed, then worse) is
agreed as a direction in PR #646 but not yet written. Its scenes are ordered once
the owner has signed off the story, so that no art is made for a scene that
changes.

## Not asked for

- Rain scenes (the owner: sunny works, rain does not).
- Text, signage or real slogans in any picture.
- A free-roaming shop or storefront system (a new mechanic, not art).

## Where it goes

- The approved art goes to this PR while it is open.
- The game adds each piece at its beat, in its own version, and records it in
  `toko-move/VERSIONS.md`. Nothing ships as art-only without its use.
