# HISTORY OF TWIN-STICK: a mode (SHIPPED v198)

**Status: SHIPPED in v198, 25 Dec 2026, all fourteen stops** (`js/history/`, a row on the title). The open questions at the end
are still open. Asked for by Mikael: "Design and plan a history of
twin-stick mode, named history of twin-stick and go through different play scenarios. Showing different visuals and
gameplay for each homage segment. Robotron, Smash TV, Loaded, TK3, Nex Machina. Etc". (TK3 is Tapan Kaikki 3: Toko
1.x's cabinet KAIKKI IRTI 3 was its tribute.)

**Round 2 (24 Dec), after his answer:** "We need more examples and the styles need to be closer to the originals while
adding something from TD2.0. also TD2.0 is not on the list". So: 8 stops became 14, each redrawn towards its original,
each with one thing only 2.0 does, and the last stop is the real game under its own name.

**Direction, 24 Dec, Mikael:** "Yes, the games are real and this is an interactive homage reel". So **the real games are
named** (that question is closed), and the mode is a **reel you can take hold of**, not a graded run. Dropping the grades
and bests is our reading of that sentence, not his words.

**Direction, 25 Dec, Mikael:** "This is a short mode and a demo for td2 0". So the whole reel went in at once, and it ends in the
real game playing itself. "Some games still need better visuals and upgrades": eight stops were redrawn (1986, 1995, 1998, 2003,
2007, 2011, 2012, 2016) and every stop got something to pick up. "Stardust ref should [n]ot be as earth like, closer to orginal":
2007's sea, grass and clouds became a dark barren planet under a shield net.

## The idea

**The drop never changes; the rules and the picture do.** The hero is 2.0's own: white, two black eyes. The story is true
to the genre: the arcade had two sticks in 1982, the home had one way to point, and the genre came back when the second
stick did. So 1995 starts with ONE stick (you fire where you walk) and what you look for in its first big room is the second.

## The stops

| Year | Our name | After | The rule | How it is drawn | From 2.0 |
|---|---|---|---|---|---|
| 1982 | LAST FAMILY | Robotron: 2084 | All on screen from the first second; rescues pay 1,000 up to 5,000 | Few pixels on black, 8-way shots, bodies fly apart in strips | The green giant, unkillable in the original, is carved apart |
| 1985 | THE NESTS | Gauntlet | Nests hatch without end, health ticks away, food buys time | Orange brick maze, pale ghosts, black score panel | A nest shot through falls in two, and both halves hatch |
| 1986 | UPRIVER | Ikari Warriors | Only north; grenades (SPACE) and one tank | Upright screen, dirt path between palms | The tank is a jelly, bitten off you by their shots |
| 1990 | FOUR DOORS | Smash TV | They pour from the doors; prizes blink out | Steel room, ribbed gangways, blue digits | A giant carved in chunks, then cut at the waist |
| 1995 | CELL BLOCK | Loaded | One stick until you find the other; key; exit | Close camera, stone slabs, coloured light | Bodies come apart; spilled goo slows them, not you |
| 1998 | KAIKKI IRTI | Tapan Kaikki 3 | Clear the map; you see only where you look; one shop | Straight down, bevelled walls, blue brick, view cone | The shop sells CHEESE WIRE |
| 2003 | NO FLOOR LEFT | Crimsonland | Hundreds from every side; level up and choose | Muddy field that keeps every stain | The choice is CORKSCREW or RICOCHET; brutes are carved |
| 2005 | ELASTIC | Geometry Wars: Retro Evolved | The multiplier lives until you are hit; red wells pull | Bright lines on a bending grid | Wire jellies lose the piece you shot off |
| 2007 | SMALL WORLD | Super Stardust HD | A round world; three beams for rock, gold, ice (SPACE) | A dark, cratered 3D globe under a shield net that flares, red space | Asteroids are jelly and break where you broke them |
| 2011 | DOWNSTAIRS | The Binding of Isaac | Doors lock; four-way tears; an item, then a boss | Brown cellar, thick black pen | The item is CORKSCREW; the boss, cut at the waist, hops on |
| 2012 | ONE HIT | Hotline Miami | One hit downs them, and you | A swaying flat in restless colours | Every shot slices along its line |
| 2016 | TABLES | Enter the Gungeon | Slow bullet patterns; roll through (SPACE) | Purple stone, torchlight, fat red bullets | Cover is jelly; every bullet eats it |
| 2017 | STRAIGHT THROUGH | Nex Machina | The dash (SPACE) goes through bodies and beam | Cubes that break into cubes; a leap between platforms | The dash cuts giants in two |
| 2026 | TOKO DROP 2.0 | itself | THE DRIVEWAY's boss wave plays itself; anything pressed starts ARCADE | The real game | All of it |

Every gel is a real 2.0 gel photographed from the game, then redrawn with that year's pixels, colours and outline. Later,
if wanted: Alien Breed (1991), Total Carnage (1992), Dead Nation (2010).

**To pick up** (gone when the stop ends): 1982 three saved is TWIN FIRE; 1985 a potion that clears a crowd; 1986 TWIN SHOT, LONG
SHOT and the tank; 1990 5-WAY; 1995 the second stick, WIDE BORE; 1998 CHEESE WIRE; 2003 NUKE, FREEZE, FIRE SHOTS and a weapon on
levelling up; 2005 a gun that grows with the score; 2007 beam levels; 2011 CORKSCREW; 2012 SHOTGUN, MACHINE GUN; 2016 SPLASHER;
2017 SPREAD, RANGE, TRIPLE DASH.

## How the reel works

- **It plays by itself:** twelve seconds a year, opening on the good part. About three minutes for the whole reel.
- **Take hold and you are playing**, in place, no menu, no restart: a touch, a stick, a key.
- **Let go and it carries on:** six quiet seconds, then the drop plays itself again.
- **Hold on and you get the whole stop** (25 to 50 seconds), then the next year. End to end: about eight and a half minutes.
- **The card between years names the real game**, large, with the year; our scene name is the small line under it.
  Names only: no logos, characters, quotes, music or original art.
- A hit never ends anything. No grades, no bests, no unlocks, nothing written to ARCADE, TODAY or campaign scores.
- 2026 is the real game playing itself (`main.js` showDemo, `TUNING.history`): 24 seconds, no save written, nothing can hurt it.
- Old stops keep their old screen shape (4:3, upright in 1986). On a phone held upright each fills the width in that shape.
- The songs are 2.0's own, one a year; the shots and hits have a wave shape per stop. REDUCE MOTION: no shake, no sway, cuts for wipes.
- Weapons found in a stop are gone when it ends. No hitstop, no announcer.
- **The no-glow rule is bent in the reel:** 2005's lines have light round them (2007 and 2017 a little). Mikael's call.

## Measured (24 runs of a simple bot per stop, middle values; 2007 before its planet was redrawn, its rules unchanged)

| Year | Seconds | Hits |
|---|---|---|
| 1982 | 30 | 0 |
| 1985 | 38 | 0 |
| 1986 | 33 | 0 |
| 1990 | 42 | 5 |
| 1995 | 26 | 0 |
| 1998 | 36 | 1 |
| 2003 | 38 | 1 |
| 2005 | 36 | 0 |
| 2007 | 36 | 0 |
| 2011 | 60 | 8 |
| 2012 | 18 | 0 |
| 2016 | 32 | 2 |
| 2017 | 25 | 0 |

The thirteen homages take 7.5 minutes. The bot is no judge of fun; 1982, 1985, 1986, 1995, 2005 and 2012 look easy. Nobody has
played them by hand yet, on a phone or with a pad.

## Where it lives

`js/history/`, loaded only when its row is pressed: `reel.js` (the reel, the hands, the page), `core.js` (what stops share), one
`y<year>.js` a stop, `gels.js` (the gels' picture), `text.js` (en/fi/ja). ARCADE's sim is not touched and no save is read or
written. `test/history.cjs` plays all of it. 1.x's cabinets gave rules, not looks: they all shared one tilted board.

Not built: the title playing the reel by itself when nobody touches it.

## Open, for Mikael

1. **One stick in 1995:** thrilling or annoying?
2. **Neon in 2005** (a little in 2007 and 2017): fine inside the reel, or should the no-glow rule hold there too?

## How sure the history is

**Matched against real screenshots** (reference only, none used): Robotron, Gauntlet, Ikari Warriors, Smash TV, Loaded,
Hotline Miami. Against a relative: Tapan Kaikki 3 (Ultimate Tapan Kaikki), Geometry Wars (its third game), Super Stardust HD
(the 1994 one). **No picture found, from memory and descriptions:** Crimsonland, The Binding of Isaac, Enter the Gungeon,
Nex Machina. The rules come from search summaries (the pages could not be opened), so they are still to be checked by someone who has played them.
Tapan Kaikki 3 is dated 1998 or 1999.
