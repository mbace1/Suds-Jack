# The Game of Life 2.0: roadmap

Written 2026-12-24 after the owner approved the look, and after reading all 28
pieces of 1.0, the July idea document, its four reference pictures, the poems,
the invitations and the version log. 2.0 lives in `next/`.

## What 2.0 is
A walk through three places, each filling the screen and each with one real thing
to do with your thumb. Then one true line. Then an invitation outside. The
almanac keeps the places you have met, and files the older stories beside them.

**Built:** blossoms, wind, whale, stars, cairn, mist, blueberries, ice, starlings, city lights, frog pond, first snow, and since 2026-12-28 the goose, one tree,
the storm, the eel, the gold seam, the tide, the balloon, the beetle, the fireflies,
the sauna, the web, the moss, four moons and the letter. Twenty-six.

## What the old content taught
**Keep**
- One true fact, told straight, is the strongest thing here. The eel, the whale
  and the single aspen are the best three ideas in the set.
- Every piece ends in something small and real to do outside.
- The best pieces make the hand learn it: pouring past full (`cup`), leaving the
  stone alone (`lichen`), waiting for mist (`wait`).

**Missing**
- **The hand.** Most pieces are tapped through. Eleven had no other action at all.
- **The ear.** In no piece is listening the thing you do.
- **Weather.** One storm. No quiet rain, no falling snow to stand in.
- **The very small.** Nearly everything is a landscape.
- **The city**, where many players are. Only old Paris and a Philadelphia roof.
- **A laugh.** Not one piece is funny.
- **Company.** Everything is done alone.
- **The rest of the world.** Mostly Europe, North America and Japan.

## What the first play taught (owner, 2026-12-25)
- *"Bird and whale part was awesome."* In both, the thumb **is** something (a
  wing, a lamp) and the whole picture answers at once. Aim new places there.
- *"Couldn't catch a petal."* It asked for a still finger, and no finger is still.
  `test/thumbs.mjs` now plays every place with shaking, wandering and tapping hands.
- *"Audio started to glitch."* Cause not proven: neither engine clicks in a throttled
  desktop browser. The suspect was live voices and a live echo on a phone. The sounds are
  now made once, ahead of time (`next/music.js`), and only played back.

## Offline (built 2026-12-25)
- The whole game is saved after one visit (`next/sw.js`, `next/pocket.js`), and the
  28 older stories with it. **After any change run `node gameoflife/next/pack.mjs`**
  or nobody with a saved copy gets it; the gate fails if it was forgotten.
- A new version is saved whole or not at all, and waits for the next visit.
- Trailers: `node next/render.cjs <dir> twelve`, `six` (the newest), or one place's id for a short clip.
  Then `next/sound.mjs`. Add `fi` or `ja` for the others.
- **Live since 2026-12-25, listed since 2026-12-29** at `/Suds-Jack/gameoflife/next/` (twenty-two places and a cabinet in the arcade since 2026-12-29). The live 1.0
  is v42, this branch is v43. To update: copy `next/` onto `gh-pages` without
  `render.cjs`, `sound.mjs`, `review.*` and `trailer.*`, change `?v=43` in `main.js` to the token
  the live 1.0 uses, run `pack.mjs` *there*, then delete it. Fingerprints made here
  would not match there, and nothing would be saved.
- Toko Drop, Hyper Dagger, Kindling and Radio Free delete *every* saved copy on the
  site when they update. 2.0 mends itself on its next visit with a signal, but until
  then it will not open offline. Their fix is one line each: delete only your own.

## Next places
Each needs a verb no other place has. *From* names the old piece it grows out of.

### First: the three that add most
| place | what the thumb does | the true thing | fills |
|---|---|---|---|
| **City lights** (built 2026-12-25) | put out windows and street lamps one at a time; the Milky Way comes up over the roofs | the stars were there all along | the city |
| **Frog pond** (built) | you are a lily pad: move and the frogs fall silent; keep still and they start again, one voice at a time, until it is a choir | you hear more when you stop | the ear, night |
| **First snow** (built) | hold out a mitten; catch one flake and look closer, and closer | it grew on its way down | weather, the small |

## The world gets in (built 2026-12-28, `next/living.js`)
- **Hour:** daytime places take your own dawn, dusk and night, by the season's day length.
  `?hour=22` shows another hour.
- **Weather:** rain, snow or fog passes through on about two days in five, the same all day. `?air=rain` forces it.
- **Memory** (`keep()` in a scene, `gol2Places` on the device): your cairns stand behind the new one,
  berries you left have seeded, some city lights stay off, a frog waits for you, goslings have grown,
  the last bowl you mended is on the shelf. Nothing is counted.
- **Music** gains a voice for each invitation accepted: a bass, an echo, a bow, a bird, a second hand.

### Then: old stories worth a full place
| place | what the thumb does | from |
|---|---|---|
| **One tree** (built) | press the ground and feel along the root; trunk after trunk answers | `pando` |
| **The storm** (built) | hold the shutter open in the dark, then count to the thunder | `lightning` |
| **The eel** (built) | follow it by touch through brown water until it leaves your reach. There is no ending, because nobody knows one | `eel` |
| **The balloon** (built) | feed the fire, then let go: Versailles 1783, and it flies on what it was given | `tether` |
| **Water's way** | draw a channel in wet sand and the stream takes it, or doesn't | `aqueduct`, `downhill` |
| **The gold seam** (built) | bring the shards together, then trace the break in gold | `seam`, `cup` |
| **One twig, one year** | drag the sun across and watch a single bud | `maple`, `seed` |

### And new ones, to keep it varied
| place | what the thumb does | fills |
|---|---|---|
| **The goose** (built) | it will not let you past. Rush and it hisses; bow, and wait, and it may | a laugh |
| **Sauna** (built) | throw the water, breathe with the steam, then the lake | breath, home |
| **The beetle** (built) | pull the night sky round until the Milky Way is straight ahead; then it rolls | the unlikely hero |
| **Fireflies** (built) | tap a slow beat and the whole wood takes it up. Left alone it finds one by itself | rhythm |
| **The tide** (built) | you are the Moon; drag the sea off the rocks and see who lives in the pools | scale |
| **The dunes** | your breath is the wind; draw the ridges and watch them walk | a desert |
| **Two cranes** | two thumbs, two people, one dance | company |
| **The swell** | steer at night by the rock of the boat alone, as Pacific navigators do. Only with someone who knows the tradition | the world, touch |

### The next round (planned 2026-12-29), best first
Built the same day: the web, four moons, the moss and the letter (`scenes-small.js`,
`scenes-far.js`). What is left, and what to look at before each:
Chosen for a verb nobody has yet, and so that a laugh, a wonder and a rest take turns.
| place | what the thumb does | the turn in the story | to check first |
|---|---|---|---|
| **The dunes** | your breath draws the ridges | you stop, and the sand sings by itself | which dunes sing, and why |
| **Two cranes** | two thumbs, two people, one dance | if only one dances, the other waits | how a pair answers each other |
| **The night train** | wipe the window clear; it mists over again | everyone asleep, and one other hand on the glass across the platform | nothing |

## Ideas that change the whole
Built: the hour, the weather, memory, growing music, clips from the same code, and
- **A place of your own** (built 2026-12-28, `next/own.js`). Say yes to an outdoor
  invitation, stay away ten minutes, and it asks once what you saw. Pick up to three
  of eighteen things; they become a living place in your season and hour, with a line
  of your own if you like. Each is a page at the end of the almanac (`gol2Own`, on the
  device only). Also opened by hand from there. Adding a thing: a name in `THINGS`,
  a spot, and a drawing.

## Order of work
1. **Now:** twelve places, the walk, the almanac, live music. The owner plays it.
2. ~~City lights, Frog pond, First snow.~~ Done 2026-12-25.
3. **Finish 2.0:** the hour and season, offline, the app icon, a read of the
   Finnish and the Japanese, a check of every fact, five people playing for a week.
4. **Release 2.0** as the front page. 1.0 stays whole behind the almanac.
5. **Then one place at a time**, alternating an old story and a new idea.

## Facts (checked 2026-12-25)
| place | verdict |
|---|---|
| blossoms | Holds: full bloom to falling is about 3 to 7 days (japan-guide, Tokyo Cheapo). |
| wind | Was "from pole to pole". Tracked terns go Greenland to the Antarctic and back (Egevang 2010, PMC2836663), so it says that. |
| whale | Holds: decades. "Fifty years" is an estimate for a large whale; one carcass has been watched for 21. |
| north | Was "enough to cross oceans". It never was alone: sun, quadrant and compass too. Now "guided ships for centuries". |
| blueberries | Holds: redwings and fieldfares, both thrushes, eat them and spread the seed (Jyvaskyla thesis). |
| ice, 1815 | Was "ash". Tambora is a strong *sulphate* trace; no visible ash found. Now "the trace of", and drawn fainter. |
| ice, 20,000 and 100,000 | Holds: dust 10 to 100 times today's at the last glacial maximum (PMC6776541); NorthGRIP reaches 123,000 years. |
| starlings | Six to seven neighbours (Ballerini 2008, PMC2234121). Finnish said "a couple". Now the number itself. |
| pond | Holds: survey manuals wait 2 to 5 silent minutes for the frogs. |
| snow | Was "all the way down". It grows inside the cloud and can wear away below it. Now "as it fell". |
| one tree | 47,000 stems is the usual estimate (USU). Its age is disputed (9,000 to 80,000 years), so no age is given. |
| storm | Three seconds a kilometre (NOAA). |
| the eel | Nobody has seen European eels spawn at sea. One tagged adult reached the area in 2022 (PMC9562336). |
| the tide | Twice a day on *most* shores; the Baltic has hardly any. |
| goose | Ganders guard goslings and hiss. Bowing back is the joke, not a fact; the line does not claim it. |
| the balloon | 19 September 1783, sheep, duck and rooster, about 8 minutes, all alive (Guinness, Smithsonian). The fire stayed on the ground. |
| the beetle | Dacke 2013: orients by the Milky Way. It does climb its ball and turn in circles first. One species is shown; the line speaks of the one you meet. |
| fireflies | *Photinus carolinus* sync with no leader (PMC8262802). That each follows its nearest neighbours is the leading explanation, not settled. |
| sauna | Löyly, cognate with Hungarian *lélek*, soul (Wiktionary; an ordinary reference, worth a native check). |
| `web` | Many orb weavers take the web down, eat the silk and spin again, daily or every other day; not every species (Discover Wildlife; Reed College). So the line says "many". |
| `moons` | 7 January 1610: Io and Europa stood so close that he drew one; on the 8th he missed Callisto (Longhin 2025, arXiv 2503.12543, read in a search summary only). The five nights are computed from the moons' orbits and agree with both. |
| `moss` | Water bears from Antarctic moss, kept frozen for 30 years, were revived (Cryobiology 2016); 9 years for dry eggs at room temperature. Getting up takes far longer than it does here: hours, not seconds. |
| `letter` | Thrown from the barque *Paula* 12 June 1886, found on Wedge Island in January 2018: 131 years and 223 days (Western Australian Museum; NPR, Smithsonian). |
| `eel` | Holds: about 400 eels, nothing certain found (Bernfeld 1949). |
| `hedge` | Not settled: no good source found on how rough Hooper's rule is. The story names it as a rule, not a fact. |

## For the owner
1. Twenty-six places are built. Finish and release 2.0 now, or grow it first?
2. Which of the others would you miss most if it never came?
