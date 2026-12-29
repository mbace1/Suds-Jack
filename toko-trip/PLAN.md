# Toko Trip — the plan for the whole thing

Written 2026-12-23, order brought up to date 2026-12-28. `VERSIONS.md` says what shipped; this says where it goes.
Lines marked **OPEN** are the owner's to answer.

## What it is

A place to sit. You put your real chair in it, and wind, water, sand and light
do the rest. A visit is 10–15 minutes, and there is nothing to win.

It has been this since 2020. The first pitch reads: *"a few small nooks"*,
*"swaying with the wind and ripples on water are the focus"*, *"no need for
excess exploration, just sit and relax"*. An Unreal version ran on Quest from
November 2020 to February 2021, with a beach, mountains, a wetland and a cave,
and hot-air balloons as the third milestone. The browser island has rebuilt
the beach and the cave. The rest of that list is still the right list.

| 2020–21 idea | today |
|---|---|
| Beach, jungle, boulders | live (cove, v24) |
| Cave | live, its own card (v24); its neon is back (v26) |
| Day and night | live, 14 minutes (v17) |
| Teleport and walking, hands, spatial sound | live; hands only point so far |
| Weather, stars | rain in the lake (v27), stars in the ridge and the lake |
| Mountains with balloons | built as the ridge (v25) |
| Wetland | its rain is in the lake (v27); reeds and a hide not built |
| LED-lit park, a Helsinki wood (photos, Nov 2020), skyscraper, stream, train | not built |
| Music in layers by AriTunes | openly licensed music for now (owner, 2026-12-23); today two public-domain 78s and a synth bed |
| Lying back and looking up; sound with no picture | not built |
| Free, with one place a day; more places paid | not built |

## Where v21 was

Kept for the record. By v37 the sky, the props at arm's reach, the wind and the
touch (points 1 to 4) are all done; point 5 is only partly answered.

Good: the sunset, the sun's path on the water, the tide as the island's clock,
glowing surf, sound that comes from where things are, a chair that is yours.

Weak, from looking at it in all three moods:

1. **The sky.** A flat gradient, a few identical oval clouds, and no stars.
   It is half of every view.
2. **Arm's reach.** Chair, radio and table are boxes, and a seated person
   looks at them for ten minutes.
3. **Wind** shows in the palm crowns, the reeds and nowhere else.
4. **Nothing answers a touch** except the glow at dusk. Water has no wake and
   sand keeps no footprint.
5. **Nobody has sat in it.** v21 could not enter VR on a browser with WebGPU
   on, which the Quest browser reportedly has by default. Fixed in v22.

## The idea that makes it one game: four elements, one of each

The island works because every system asks one `groundHeight()`. The same rule
now goes to the elements. Each is one shared thing that everything reads, so
one improvement shows up in every place we ever build.

**AIR: one wind.** `wind(x, z, t)`: direction, strength, and gusts that TRAVEL,
so you see one cross the bay before it reaches you. Read by palms, grass,
reeds, cat's-paws on the water, blowing sand, smoke, rain, snow, clouds and
the sound. Today's gust is a single number for the whole island.

**WATER: a surface that remembers.** A real wave simulation on the near cove.
Hands, feet, stones, rain and driftwood disturb it; rings spread, cross and
come back off the jetty posts. The bed's light is bent by those same waves.
The solver already exists in this repo and ships in Toko Drop 2
(`js/render/water.js`). The v19 ripple stays as the far sea.

**SAND: a surface that keeps.** Footprints, and lines drawn with a finger, a
stick or a rake. Wind softens them and the tide takes them. Wet sand darkens
where the water just was. The same solver has a trail mode that does this for
snow. **This is the signature**: a zen garden that the sea resets for you.

**LIGHT: a sky worth lying under.** Colour from the sun's height instead of a
painted gradient, clouds with a lit side, stars and a moon, haze, a few cheap
shafts through the palms, fire that lights the sand around it.

**Particles** belong to the four, never to themselves: spray, blown sand,
embers, fireflies, rain, snow, leaves. One pool, moved by the one wind.

**Things you can hold**, few and slow: a stone to skip, a shell to listen to,
a paper lantern to set on the water, a rake, a stick for the fire.

## The places

Every place is one nook, one chair, one element in the lead.

| | place | leads with | what you remember |
|---|---|---|---|
| 1 | **Cove** (live) | water, sand | drawing in the sand, and the tide taking it |
| 2 | **The wood** — Helsinki, a low November sun; lantern night in snow as a second look | light, snow | sun through pine trunks; or coloured lights, falling snow, footprints filling in |
| 3 | **Balloon ridge** (live, v25) | air | cloud below you, balloons drifting on the wind you feel |
| 4 | **The lake** (built, v27; was *Wetland in rain*) | water, sound | rain walking towards you across a green lake in Thailand, and then on your roof |
| 5 | **Night train** | light, sound | drops running on the glass, a valley going by |
| 6 | **Cave** (live, v24; neon and halogens v26) | water, light | a line of neon where the rock meets the water; glow-worms when you switch it off |
| 7 | **The singing dunes** (built, v37) | sand, wind | sand smoking off a crest at last light, and the dune humming when it slides |
| 8 | **The ice** (built, v43) | light, sound | the lights over a frozen lake and under your feet, and a stone that sings |
| – | **A real walk** (to be tested) | your own footage | a place you have actually stood in |

**Place 2 is the wood itself**, as the owner's November 2020 photographs show
it (their call, 2026-12-23: *"the photos are great, work as is"*). The lantern
night is our version of the same place: one switch, one wood. The photographs
are private references and never go in this repo.

**Music** is CC0 or public domain first, CC-BY if credited in the world, each
file with its provenance row (`audio/README.md`). A dead composer frees the
tune, not the recording: both are checked, per track.

**The fourth card: two pitches** (2026-12-24). The owner picked the first; it is
`toko-trip/ridge/`, gate `test/ridge.cjs`. The second is kept for later.

*Above the clouds* (place 3). A wooden terrace on a ridge at dawn. The cloud is
a sea below you that breaks slowly over the lower ridges and pours through a
gap. Balloons rise out of it, lit by their own burners. Wind leads: it moves
the cloud, the grass, the prayer-flag line and the balloons, and you hear it
arrive first. By your hand: a paper glider the same wind carries off. Second
look: night, stars above, valley towns glowing up through the cloud. Hard part:
a cloud sea that holds up in stereo without filling the Quest's screen with
transparent layers, and a height that is calm, so a railing and no edge at your feet.

*Rain on the wetland* (place 4). A roofed bird hide on stilts among reeds. A
shower walks towards you over the water, drums on the roof, and passes. Water
leads: rings from every drop, runnels off the eaves, wet boards, mist after.
By your hand: hold it out under the eaves; a paper boat. Second look: the same
place at night, still, with a far storm lighting the clouds from inside and
frogs starting up again. Hard part: rain that reads as rain at two metres and
at two hundred, and sound that changes with where the shower is.

**The singing dunes** (place 7, built in v37, `toko-trip/dunes/`, gate `test/dunes.cjs`).
A rug on the shoulder of a dune, an oasis below, last light and then every star.
The wind shows in three layers (ripples, streamers over the ground, smoke off the
crests), a steep face slides and hums when you point at it, and camels walk the
skyline. How it was done is in the files' own notes. Left out, for later:
- **Pouring sand** from your hand at the rug's edge. The cove's drawing surface
  (`cove/js/touch.js`) is under your feet there already, so it has somewhere to land.
- A small fox at the pool, if you sit still.

**The ice** (place 8, built in v43, `toko-trip/ice/`, gate `test/ice.cjs`). A frozen lake
under the northern lights: a hole in the ice, black ice you can see down into, a sauna,
and the ice's falling calls. Left out, for later: a fox crossing far off, and pike under you.

You travel by **postcard** (owner's call, 2026-12-23). Toko Trip is a set of
cards, not one connected world: no map, no journey between places, no order.
The card on the table becomes a small rack, and choosing one takes you there.
The night train is a card like the others, not the way to get around.

**Each card may have its own look** (owner's call, same day). The cove can stay
painterly, the wood can follow its photographs, a real walk can be real
footage. What every card shares is what makes it Toko Trip: the chair, how you
move, one wind, the sound, and leaving by postcard. The four elements are
shared as *behaviour*; each card draws them its own way.

**A card changes between visits** (owner's call, 2026-12-24: *"changes are
ok, I'm sure older designs mention these"*). They do. The 2020 deck promises
"dawn, dusk, and more", a day and night cycle you can scroll, moving clouds to
lie under, seasonal content, and weather and stars later. So a card follows the
real hour and season where it is, and you can always turn the day yourself.

**Signs of life, and friends** (owner's call, same day). Signs of life first: a
far skier, a lit window, a train going by, always at a distance and never
needing anything from you. Friends after that: one or two people in the next
chairs, sharing the same sky, sand and weather. The older designs found so far
do not mention friends, so how it works is new ground. It needs a small server
or a direct link between headsets, which is the first online part of the game,
so it is a release of its own and the solitary place must work without it.
The skier in the wood is off (owner, 2026-12-24: *"no need"*).

A card changes without dropping you out of VR (v28): the cove lends its session
to the place. Shown on an emulated Quest; the owner's own headset is the real answer.

## Real walks (idea, owner, 2026-12-23)

This was in the first design too. The 2020 document asks for captured footage
beside the built places: an hour of it, looped, standing for one part of the
day in one location, and it names a Norwegian train as better filmed than built.

Helsinki filmed while walking, extended into something you can be inside.
Three ways, from cheapest to best:

1. **Window.** The clip plays on a soft-edged surface that stays still in the
   world, and the rendered place carries on past its edges: same light, same
   wind, snow falling across both. Phone video works as it is.
2. **Depth.** The clip gets a depth map, so near trunks slide past far ones
   when you lean. Good for small head movements, breaks on large ones.
3. **Scanned spot.** One place filmed slowly in an arc becomes a real 3D scan
   you can sit in. The most real. It is frozen, so our wind, snow, light and
   sound are what bring it to life.

**The shape to try: stepping stones.** A walk is five or six scanned spots to
sit in, joined by short window clips. You are never carried along by someone
else's head movement, which is what makes walking video sickening in a headset.

First test: the 2020 wood. It exists as photographs, as video, and as our
rendered place, so all three can be compared on one spot.
Rules: footage of places, not people; nobody recognisable, no number plates;
nothing published before the owner has seen that exact clip approved.
Unknown: how large a scan a Quest 3 browser holds at 72 Hz. Measure first.

## The forms

One world in several shapes. Only the first is a headset.

- **Sit** — VR, seated, in your real chair. The reference; everything is tuned here.
- **Lie back** — the same places, recentred for looking up.
- **Window** — phone or desktop left open on a desk. A slow camera, no controls.
- **Eyes closed** — sound only, screen dark, with a sleep timer.
- **In your room** — Quest passthrough: the cove on your own floor. Later; an experiment.
- **On the shelf** — an installed app, then the Horizon Store.

## The order

Each release does one thing you can feel, and each puts a postcard in the rack
that asks *more of this / not this*.

**First: make the sit real**
- **v22** VR entry fixed, and an emulated headset in the tests. *Live 2026-12-23.*
- **You sit in it.** Two numbers decide the rest: the frame time on the slate,
  and whether you wanted to stay. Nothing below is tuned before this.
- **v23** three.js r188, the wood as a second card, and the cove drawn again to
  stand beside it (owner, 2026-12-24: *"woods look great. Can the beach receive
  a similar visual overhaul?"*). How the cove looks moved out of the one big
  file into `cove/js/`: light, sky, shore, plants, solid.
- **v24** the cave as a third card, a jungle and boulders for the beach, and
  `place/`, the frame every new card starts from.
- **v25** the ridge as a fourth card, and a shelf for the cards to stand on.
  Its wind (`ridge/js/field.js`: gusts that travel, one formula for the shader
  and the sound) is what the cove gets when *One wind* comes round.

- **v26** the cave's line of neon and halogen floods, with a switch
  (owner, 2026-12-24: *"cave was supposed to have neon or halogen lights"*).
- **v27** a raft house on Cheow Lan Lake, Thailand, a fifth card (owner,
  2026-12-24). Its shower (`lake/js/field.js`: one moving band that the shader,
  the boards and the sound all ask) is what the cove gets when *Weather* comes round.
- **v28** travel between cards inside one VR session, and clean edges in the
  forest (owner, from the headset: *"anti aliasing looks weird in forest"*,
  *"can't get back from post cards to cove"*).
- **v29 to v31, v33** polish: the places looked at the way a headset sees them,
  and the lake regrown.
- **v32** Dustwake, another whole game, as a card.

**Then: the four elements, in the cove**
- **v34** the cove up close: leaves, foam, a book with a cover.
- **v35 Sand keeps, water answers.** Drawing, footprints, the waves' erase; rings
  that bend back off the shore. Not built: a rake, skipping stones.
- **v36 One wind.** Breezes that cross the bay before they reach you.
- **v37** the singing dunes, a seventh place.
- **v42** midday in the dunes and on the ridge. **v43** the ice, an eighth place. **v44** lying back, and the real stars. **v45** eyes closed, and the window. **v46** it all works with no signal.
- **v39 Weather** in the cove: a shower, a rainbow, a far storm, a fire.
- **v40 Bounced light**, baked, in the cave and round the cove's seat.
- **v41 The real hour and season** (`place/now.js`), with the day still yours to turn.

**Next, in this order unless the owner says otherwise**
1. **You sit in it.** Nothing since v28 has been confirmed on a real headset, and
   nobody has read the frame time there. This decides everything below.
2. **The frozen lake**, or a second spot in Thailand.
3. **Lie back**, **Window** and **Eyes closed**: the first three other forms.
4. Installable and offline; the three hero props as real models; a real walk, if
   its test holds; friends, as a release of its own.

**1.0** is five places, the first four forms, installable and offline.
After that: a place of the day, seasons, passthrough, the store.

## Nine techniques, and what each is worth here

Looked into in December. All must hold two eyes at 72 Hz in the Quest browser.
"Baked" means worked out ahead of time and only read back while you sit.

| | technique | verdict | how |
|---|---|---|---|
| 1 | High-poly geometry | **Yes, near you only** | the chair, radio and table within two metres; far things stay cheap |
| 2 | PBR materials | **Partly there** | roughness and wet shine on wood, rock and cloth; add scanned open textures to the hero props |
| 3 | FFT ocean | **Baked, later** | a looping set of wave pictures made ahead; the cove is sheltered, so an open-sea place gains more |
| 4 | Global illumination | **Done, v40** | our own bake into a small grid of cells (`tools/bakecave.cjs`, `tools/bakecove.cjs`), not a light map: each lamp is kept apart, so a switch, the hour and rain still work |
| 5 | Ray-traced water | **No** | the sea already reflects the sky by formula; add the jetty and rocks as one mirrored strip |
| 6 | Procedural generation | **Already the method** | EZ-Tree (MIT) is worth a trial for the wood's near trees |
| 7 | Ray-marched clouds | **Baked only** | march them ahead into the sky picture, one per hour of the day |
| 8 | Fluid simulation | **Small and local** | the ring solver exists (v35); next, fire smoke and rings round the jetty posts |
| 9 | Volumetric lighting | **Faked** | soft strips along the sun, as in the wood; the real one needs a second pass over the picture |

Why not live: `GodraysNode` and the volume-light example both read a depth picture
of the scene first, which is the post-processing this project does without.
`@takram/three-clouds` needs a post-processing chain, does not run on our renderer,
and its own table gives an iPhone 13 36 to 53 frames a second for one eye, on Low.
The bounced light is two picture reads a pixel in the cove and one in the cave; no
difference could be measured here, and a Quest has not been asked.

## What limits it

- **Quest 3 at 72 Hz is 13.9 ms for everything**, and nobody has measured this
  island on one. The rule for every element: a budget first, a cheaper version
  behind a switch, and it stays off by default until it holds 72 on the
  headset. Working limit for all four elements together: 3 ms. That is a
  target, not a measurement.
- **WebGPU in VR is close, not here.** three.js supports it from r185. An
  independent project had it on a Quest 3 in October (browser 154), but only
  with experimental flags on. So everything ships on WebGL2, with simulations
  written as texture passes, which run on both. Compute particles wait.
- **No post-processing** still stands. Light comes from the scene.
- **Nothing here proves comfort.** The emulator shows the island starts and
  draws. Only a head can say the rest.
- **Biggest risk:** simulation passes during a VR session. The cove's sand and
  rings (v35) run on the processor and send small squares to the card instead.
- **The store:** a web app there is reported to be free-only, with paid
  add-ons. That fits the 2020 model. It also needs a domain check that a
  sub-folder of the arcade probably cannot pass, so it waits for its own address.

## Housekeeping

- `main` carries v11. The current source is on `claude/toko-trip-vr-zen-0gdqei`.
- Gates, all in `test/`: `smoke.cjs` (the cove, in parts), `xr.cjs`, `travel.cjs`, `guest.cjs`,
  and one per place. Each takes a list of parts, so they can run side by side.
