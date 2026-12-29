# Flash Prince — versions

## v72 — 2026-12-29

**You can feel it**

The hits, landings and pickups you hear are now also felt in a controller (`hub/rumble.js`, shared by the arcade). On by default, one switch on the character screen that every game remembers, or a click on a DualSense touchpad. Keyboard and touch play never buzz. Tested with a simulated pad, not a real one.

## v71 — 2026-09-27

**Toko hears how far you got.** The table seam now carries a `recap()`: the
room you are in out of how many, your health, how many you have put down
and how many tapes you have found. The arcade logs it when you leave, and
the next time you open Toko he starts there. `main.js` 70 -> 71.

## v70 — 2026-09-26

**It starts again.** Since v68's merge (2026-08-28) a tape-drawing branch
from the pickup painter had been sitting inside the rock painter's
*organic* branch, where there is no `p`. Every room that is not built
stone threw a ReferenceError on its first paint, and because the loop
asks for its next frame last, one throw stopped the game: pressing Enter
froze the screen. The eight stray lines are gone; the tape is still drawn
where it always was, by the pickup painter. `level.js` 68 -> 69, `main.js`
69 -> 70.

## v69 — 2026-09-23

**Toko at the table.** The signature in the corner opens the counter over this
game instead of navigating away to the arcade, so the run you want to say
something about is still there when you get back. Esc or BACK returns you to
it, and a note filed here lands under this cabinet through the arcade's own
transport. The fixed-step accumulator is reset on the way back, or the whole conversation runs as steps at once.

Everything but the two lines below lives in `toko/js/table.js`, which works out
which game it is standing in from the path and keeps its own input off the
window — the game never sees a tap, a touch or a key that happened at the
table. `window.__tokoTable` is this game's half: how to stop the clock, and
what he should already know when he opens.

## v68 — 2026-09-08

**The post-crown rooms are now a complete traversal route.** The wildlife
canal leads into a security-locked archive, a vertical service lift, an
electrified spillway with safe upper ferries and a final city transmitter.
Moving-platform edges can be caught, fractional grounded positions normalise
before low climbs, and vertical lifts carry the player without animation
jitter. Two checkpoints now remember route progress, collected items, the
hybrid and wildlife choices, facility power and defeated enemies across deaths
and browser reloads; the character menu can reset the saved route. No player
frame, animation timing, run data or character palette changed.

## v67 — 2026-09-07

**The facility now has an ecology, not a row of reskinned guards.** Glass
grazers flee unless the player chooses to shoot first, then answer with a
telegraphed leap. Survey drones fire along the floor, making a jump, shield
block or reflection distinct responses. Armoured rush wardens reject frontal
pistol fire until their charge meets the shield and exposes the core; reflected
energy also breaches them. Fallen machines leave useful retro salvage and
grazers leave living seeds, both collected with the authored pickup action.
Two new playable screens continue beyond the facility crown. No player frame,
animation, movement value, character palette or locked run changed.

## v66 — 2026-09-02

**The bio-facility now ends in a meaningful hybrid encounter.** The released
cultivation keeper answers a sustained, front-facing shield signal and grants
a living seed that accelerates shield recovery. Shooting it instead begins a
telegraphed three-hit fight whose slow spores can be blocked or reflected.
Either remembered outcome opens the facility crown and completes the mission.
Two new screens add the hybrid sanctum and the city-facing crown, taking the
route to twenty screens. No player sprite, animation, anchor, timing, movement
value, character palette or locked run changed.

## v65 — 2026-09-02

**Machine loot now changes the route.** A recovered relay core can be inserted
into the bio-facility's transit heart with the existing committed pickup
animation. Powering it refills the shield, opens the route onward and wakes a
real collision platform that carries the player across the cultivation shaft.
The new chamber contains a peaceful hybrid garden subject, moving life-support
lights and another archive tape. No character frame, palette, animation timing,
movement value or locked run changed.

## v64 — 2026-09-01

The v63 display option now starts safely in private and embedded browsers that
do not expose persistent storage. This is a cache-safe boot fix only; gameplay,
art, character frames and both locked runs are unchanged from v63.

## v63 — 2026-09-01

**The flooded-city route now reaches the bio-organic facility.** Two new
playable screens cross the fused transport gate and enter a cultivated machine
chamber, with rain, moving service hardware, drifting seed lights, living
cores, VHS tapes and collectible retro machine parts. A newly raised shield
reflects a sentry bolt; holding it remains the reliable energy-costing block.
The character menu now switches between classic full-screen fitting and an
exact integer 4× presentation using the same source frames. No character
frame, palette, anchor, animation timing, movement value or locked run changed.

## v62 — 2026-09-01

**Low actions meet the floor cleanly.** Crouch, rise, pickup and low-climb now
anchor on Conrad row 17's actual final pixel instead of drawing the shoes one
pixel through the ground. The character-aware gallery is integrated into the
main renderer and now includes every sword state for direct Courier inspection.
No source frame, run frame, movement value or animation timing changed.

## v61 — 2026-09-01

**The gallery respects the selected character.** Courier inspection no longer
falls back to the default character sheet. The V18 run remains separately
selectable and immutable.

## v60 — 2026-09-01

**The Courier remains one character with a weapon drawn.** His complete Conrad
body sheet was already separate; sword states now use a matching warm-jacket
weapon sheet instead of borrowing the default hero's colours. A routing check
guards body, weapon, foe and immutable v18-run separation. No Conrad frame,
anchor, timing, movement value, palette or locked-run data changed.

## v59 — 2026-09-01

**The flooded city now works around you.** Tiny transit craft cross three
distant lanes and disappear behind the grand facility, a maintenance carriage
patrols the station gantry while lowering its hoist, and the iris, signals and
moving carriage cast separate broken reflections into the flood. Luminous
swimmers now leave sparse bubble trails. Character frames, palettes and both
locked runs remain unchanged.

## v58 — 2026-09-01

**Jump and ledge transitions finish their authored poses.** Holding a direction
through a landing no longer skips the final Conrad landing cell, and pulling
up now preserves the exact hanging cell for its four-frame brace before the
mantle begins. No source frames, palettes, run timing or locked run data
changed.

## v57 — 2026-09-01

**The missing low actions are animated.** A one-tile climb no longer floats a
standing sprite onto the block, and collecting a floor item no longer freezes
him upright: both now reuse the already approved Conrad row-17 crouch/rise
family with action-specific pacing. No new source frames were introduced. The
flooded city also gains a breathing facility iris, independently changing
distant windows, rain crowns on the water and two small luminous swimmers.
Both locked runs remain unchanged.

## v56 — 2026-08-29

**Traversal now finishes cleanly.** Fractional jump landings snap to the exact
tile edge, removing the visible foot jitter that could corrupt the next low
step or climb. Low climbs and full mantles now restore the selected pistol
stance instead of briefly switching to the unarmed idle pose. Regression
checks cover exact landings and armed traversal. No animation frames, timing,
palette data or locked run data changed.

## v55 — 2026-08-29

**The shield has an opponent.** A two-hit retro security sentry now guards the
flooded hub. Its lens tracks, charges for a readable warning, fires one fast
energy bolt, then cools. Standing takes the shot, crouching passes beneath it,
and the directional pistol shield catches it at an energy cost. The pistol can
destroy the sentry. New combat checks lock the telegraph, shot height, crouch
dodge and shield interception. No character animation or locked run data
changed.

## v54 — 2026-08-29

The second menu character has a complete warm-jacket Conrad sheet for every
state instead of changing model outside its run. The exact v18 run remains
immutable as a separate archive choice. Low steps, climb-downs and mantles land
on exact tile coordinates, and jumping preserves the selected pistol. The
pistol gained a visible tracer and rechargeable energy shield. The flooded hub
gained platform signage, rails, cables, windows and live signal lights.

## v53 — 2026-08-28

**The city has memory.** The flooded hub now contains its first retro archive
tape, picked up by crouching in the Flashback tradition, with a brief readable
title and persistent VHS count. Wading produces a wider wake while moving, and
light now travels slowly between the bio-machine facility's living nodes. No
character frames, mappings, timing or locked run data changed.

## v52 — 2026-08-28

**The flooded city begins.** A fifteenth playable room adds the drowned
transport hub and the grand bio-organic facility beyond it: changing rain and
light, moving machine life, shallow traversable water, reflections and a dense
three-depth city composition. The exact v51 character split and the immutable
v18 legacy run are unchanged. Open `#flooded-city` to test the room directly.

## v51 — 2026-08-27

**The character split.** The default Flash Prince now uses his complete Conrad
sheet set, including Conrad's twenty-frame row-4 run and twelve-frame row-5
wind-up. The exact v18 runner is preserved unchanged as the secondary legacy
character. A new character menu appears at boot and on Escape/Start, with
keyboard, gamepad and touch selection.

## v50 — 2026-08-26

**One character again.** The locked v18 run remains byte-for-byte untouched.
Idle, jumps, landings, falls, climbing, damage and weapon actions now keep
Conrad's exact authored frames but use the run's seven-colour outfit and
one-pixel dark contour. The hero no longer changes from blue trousers and a
light shirt into the rejected brown-trouser/dark-jacket character when the run
ends.

## v49 — 2026-08-26

**The v48 module graph is cache-safe.** The first deployment loaded the new
entrypoint against a cached v47 sprite module and stopped before boot. Every
changed dependency now has the same v49 token, including the swordsman's sprite
import. No animation data or timing changed from v48.

## v48 — 2026-08-26

**Animation lock restored and the action chain polished.**

The exact approved v18 run is back in the live game: its original twenty raster
frames, per-frame holds, first six acceleration frames, left-facing source
orientation and 1.22px root speed. A runtime signature now stops the game
immediately if any part of that bundle changes, and the repository lock files
are restored so future animation work cannot silently replace it again.

Standing jump, running jump, fall, landing and hard landing still use the
Conrad sheet rows identified in the census. Their frame exposure is now
authored per frame rather than divided uniformly, keeping the gather brief,
holding the readable airborne extension and giving impact/settle frames their
proper weight. No run pixels were touched.

The Prince-of-Persia sword set is holstered again because it remains the one
animation family that changes the character build. Keyboard Z and gamepad
right-stick up/press now trigger jump alongside the existing controls.

The public release number. The `?v=N` token in `index.html` is a separate
thing: it tracks every module-graph change so a browser cannot serve half of
one build and half of another. Bump both when shipping.

## v47 — 2026-08-09

**Ragged edges and mottle** — the first two points of `ART.md`, and the biggest
return available for no new data.

**The edges are not the grid any more.** Nothing in the reference meets air
along a straight line, and a tile-shaped edge is the loudest thing a picture can
say about how it was made. An exposed face is now a line that wanders two or
three pixels either side of the tile boundary, and a mass is filled as a
POLYGON rather than a rect — which is what lets the wander cut *inward* as well
as out. A bump that only bulges outward reads as a blob stuck on; the bites are
what read as weathering.

The wander is a hash of the **world** coordinate, not the tile, so two tiles
sharing an edge agree about it and the line runs on through the corner instead
of stepping at every boundary. One value every four pixels: per-pixel is fizz,
four is a plate. Buried tiles skip it — they have no edge to chew.

**The mottle** is a scatter of two adjacent tones through the body of every
mass, clustered into blotches a few pixels across. A single rect reads as a
brick; two or three overlapping read as a stain. Kept off the top four pixels
where the lit plane and its turn-under already do their own job, and off the
loose tiles, which have to stay legible as a warning.

Also: the moving reference the owner picked is recorded at the top of `ART.md`
along with how to actually study it from in here, since the build environment
cannot reach video.

**Known:** two swordsmen in one room can spawn on top of each other. Placement,
not art — next pass.

## v46 — 2026-08-09

**A room editor, and a study of what a room should look like.**

The editor is a third mode on the same button — play it, look at one animation,
build a room. A room has always been twenty by twelve characters of ASCII,
which makes it the rare data format that is *already* an editor's document:
nothing to serialise, nothing to parse back, and a room you build here can be
pasted into `rooms.js` by hand.

Paint with the mouse, held down, because laying a floor one click at a time is
how an editor stops being used. Right button erases. Nineteen brushes in a
strip along the bottom. SHIFT commits and drops you straight into the room to
walk it; E prints it as the exact array literal `rooms.js` wants; H throws the
edit away and puts the original back. Everything lives in one localStorage key
as a LAYER over `rooms.js` — an edit never rewrites the original, which is what
makes reverting free.

It is a **plain** editor on purpose. No layers, no undo tree, no biome preview.
You lay out the shape of a screen; the thematics are applied afterwards by
whichever biome it sits in. Dressing a room while you build it is how a level
ends up designed around its own decoration.

**`ART.md`** is the other half: nine points on how a screen of this kind is
built, taken off real Flashback screens — three layers and only three, near
masses outlined and mottled rather than flat, ragged edges instead of tile
edges, the screen framed left and right, slabs on visible supports, bolted-on
man-made furniture, light that is rare and saturated, storeys crossed by
ladders rather than by jumping, and enemies in a hue the palette reserves for
them. It ends with what each one asks of the code and the order to do it in.
That is the next four jobs.

## v45 — 2026-08-09

**The world is back.** `rooms.js`, `level.js`, `scenery.js` and `fx.js` came
back off the shelf v26 put them on, unchanged. Fourteen screens, twenty by
twelve tiles each, laid side by side with a hard cut — walk off the edge and
the next one is simply THERE, no scrolling and no camera, because a screen you
learn and die on is a composition you remember.

What changed is who is standing in them. The bench spent eighteen versions
getting every frame of him measured, mapped, anchored and sounded, and that is
the whole reason the rooms could have him back: he is the same blitted figure
on a tile grid now instead of on a flat floor. **Nothing is drawn from the
polygon figure.**

The palette walks with the rooms — `paletteAt(room.t)` from 0 to 5 — so the
jungle turns into the tomb turns into the reactor turns into the palace and no
screen announces the change. The drone retunes to the same number.

Everything the rooms carry works: spikes, ceiling slabs, tiles that will not
hold, plate-and-gate, force fields, the pickups, the door. **Traps hurt him
now** — one call, `world.lethal`, and it does not say which of them it was.

**Honest gap:** only the swordsman exists. The maps mark beasts, sentries and
drones as well, and those markers are read and skipped rather than silently
dropped — rooms 9 and 11 have their swordsmen; the rest of the roster is the
next job. The gallery is still on G, still every animation, still its own flat
palette.

## v44 — 2026-08-09

**Sound is back.** `audio.js` came off the shelf where v26 left it, unchanged —
one held drone and one envelope per event, the Another World mix, nothing
looping a tune under the action.

The wiring is new and it lives in its own file on purpose. **Nothing announces
itself**: `sound.js` looks at what the man is doing now against what he was
doing last frame and fires on the CHANGE. A state machine already knows when
something happened; it does not need to be told twice, and the moment you hang
cues off the move table you have two reasons to edit it. The run is the one
exception — it is a cycle, not a change — so it gets a footfall every twelve
frames, which is the stride.

Most states are silent, which is the point: a game that makes a noise for
everything is a game you turn the sound off on. The other man gets only the two
that matter — the wind-up you are meant to hear coming, and the moment it lands
on him.

WebAudio needs a gesture, so the first press of anything brings the drone up
over three seconds. **M** mutes.

## v43 — 2026-08-09

**The duel has stakes.** Three things it was missing.

The **pistol reaches him**, and it is a straight line at chest height that
stops at the FIRST thing it meets — which is the only reason standing behind
the post is a decision rather than scenery. No bullet in flight: at this range
it arrives on the frame it is fired and the muzzle flash is the whole of the
telling. Shooting a swordsman is the Flashback moment and it should be
available.

His **blade costs a mark**. The H key's demo hit still costs nothing, or you
could not sit and watch the stagger.

And **two rows of marks** top right, his and the other man's, because a duel
you cannot keep score of is a sparring session.

One real bug found doing it: a blade sweeps a SPAN, from the man to the point,
and both hit tests were checking the TIP alone. Standing chest to chest, a
strike passed straight through you.

## v42 — 2026-08-09

**Someone to fence with.** A post tells you the sword's reach. It cannot tell
you anything about the parry, and the parry is the reason the sword is built
the way it is.

So there is a swordsman on the right of the bench, and he runs the **hero's own
move table** — the same twenty frames to advance, the same thirty to strike,
the edge landing on the same frame eleven, the same four-frame guard window
either side of it. A duel with two different clocks in it is not a duel. His
only advantage is that he does not have to think; his only disadvantage is that
he decides once per MOVE rather than once per frame, which is what makes him
readable and what makes stepping out of his reach a real answer.

Strike into his raised blade and it rings off — he goes to `clang` and so do
you. Strike him clean and he staggers; twice and he goes down, and gets back
up after two and a half seconds, because a bench you have to reload is a worse
bench.

**He is the same eighteen colours, permuted** (`ref/pop-foe.png`): brown
leather over a grey shirt, dark trousers, black boots, black hair — the exact
inverse of Jimbo's navy over white with tan trousers, which is why you can tell
them apart across a 320px screen while both are doing the same eight moves.
That is not thrift, it is the framebuffer's rule: the quantiser keeps a fixed
list of colours, and a list of thirty-two fixed points is not a sixteen-colour
framebuffer any more.

## v41 — 2026-08-09

**One jacket.** The sword frames had grey sleeves and the walk had dark ones,
because the Prince is bare-armed and hands his arms over for free while
Conrad's four browns are shading laid across the whole garment. Two versions of
carrying that mismatch is enough: drawing the blade should not change his coat.
The sleeve is the jacket's own lit tone now — a shade lighter than the torso,
which is all the grey was ever for, since with the sword out the arm IS the
pose and dark-on-dark reads as a blob.

Real grey sleeves would need Conrad's thirty-three most-seen frames masked by
hand. Written up in `ref/README.md`, including the way in if it is ever worth
doing: `figure.js` holds a thirteen-angle pose for each of those frames, traced
off these very cells, so its near arm rasterised as a polygon is a per-frame
mask fitted to the art rather than guessed at.

## v40 — 2026-08-09

**The sword is in.** It has been holstered since v33 for two good reasons and
neither holds any more: it reads as the same man since the repaint, and there
is now something to swing it at.

The grammar was already in `hero.js` and has never been reachable — forward
advances, back retreats, jump strikes, Shift parries, down sheathes, every one
of them committed. The weapon button cycles nothing → pistol → sword now.

**A post**, waist-high, at the middle of the bench. Wooden, and it rocks when
you hit it. The sword's whole design is that the edge lands on ONE frame in the
middle of the swing (`hitAt`) — six frames of wind-up before it is anywhere,
which is the window a parry has to live in — and none of that is a thing you
can feel swinging at air. The pistol reaches it too.

## v39 — 2026-08-09

**He can be hit now, and it shows.** Being hurt was drawn as one frozen frame
of the skid. Row 7 is the stagger — knocked backwards, arms flailing for
balance, then a lean forward as he gets his feet under him — and ten of its
fourteen frames are the move (the last four run him off into a stride, which is
someone else's job). Twenty-eight frames instead of twenty-two, because losing
and regaining your balance wants the room.

Row 45 is the other kind, and it is not a stagger: the whole body seizes, arms
flung wide and then straight above his head. That is what this sheet does for
an energy hit, so `strike(…, 'shock')` plays it and carries **no knockback at
all** — the difference between the two is whether it moves you.

Nothing on the bench can hurt him, so **H** does, from behind so the knockback
carries the right way; **SHIFT+H** is the energy hit. Both are in the gallery.

## v38 — 2026-08-09

**The jump, and then the whole sheet written down.**

Row 13 is not the jump. It is floor-registered from end to end — his feet are
on cell row 47 in all seventeen frames — because it is the crouch, the arm
swing, the rise onto his toes and the landing: what he does ON the ground
either side of a jump. Four of its frames were being hung off the hip as the
flight, so a jump was a man standing still and reaching, floated up the screen
by the engine. The flight is row 14, seven frames of him actually off the
ground. And it was paced at f/3, which ran out of drawing after twelve of the
jump's thirty-six frames and then held one frame for the whole descent — two
thirds of a jump on a freeze-frame. Now f/5, so the arc gets all of it.

**Falling had no animation of its own.** It was three frames borrowed out of
the middle of a running jump, so walking off a ledge played a man mid-leap with
his knees tucked. Row 16 is the fall: arms up, legs together, coming down. And
`landHard` — the one that hurts — was playing the ordinary landing; it is the
tail of row 32 now, the eight frames of sliding out flat.

Also: the running gather hovered three pixels for one of its two frames,
because its two frames have two different floors.

**And the census.** All sixty-one rows identified and written into
`ref/README.md` with what each one is and what uses it. Twenty-five were
mapped; five of those twenty-five were the wrong move, which is the whole
argument for the table. It names the twenty-nine rows nothing uses yet — a
second turn, a pistol-whip, an electrocution, four different ways to end up on
the floor — and the two rules that were being broken: registration is per row,
not per sheet, and a row is not a move.

## v37 — 2026-08-09

**The turn was Conrad's all along, and it was hiding under the standing
frames.** Row 0 was mapped as a three-frame breathing idle. It is not an idle —
it is the ABOUT-FACE: ten frames of him rotating side-on, through front-on with
both arms showing, round to side-on the other way. Only its first three were
being used, and looped, so his idle was a man rocking his shoulders round and
back every ninety frames while the actual turn came off the Prince of Persia
sheet. Now `stand` is one still frame, the way Conrad stands, and the turn is
twenty frames of his own rotation. The Prince's turn is gone.

The facing flips on the way OUT of the move rather than part-way through. The
ten drawn frames already carry the whole rotation, so flipping mid-move hands
the engine's mirror to a clip that is already mirroring itself and he turns
back the way he came; flipping on the last frame draws that frame backwards for
one frame.

**Going up a storey was a winch.** The mantle was playing row 39 — a hanging
man SWINGING HIS LEGS — so he rose twenty-four pixels without his body ever
doing anything about it. The move is on two rows: 27 is the hang with his hands
above the cell, 26 is the fold, his head held still while his knees come up to
his chest and then unfold into standing. Played hang → fold → stand with the
anchor walking from his hands at the lip to his feet on it, that is a man
getting onto a roof. Climbing down is the same run backwards.

A move that spans two rows needed a fourth way of laying one out — `cells`,
`[row, col]` per frame — alongside `n`, `cols` and `rects`.

## v36 — 2026-08-09

**Everything he can do, measured against the floor.** After the run turned out
to be anchored wrong, the same question got asked of all thirty-one
animations: draw each frame on a bare canvas and see where its lowest pixel
lands relative to the floor line it claims. Six were wrong, and two of them
badly.

The cause is that this rip is not registered the same way row to row. Most
rows are drawn against a common floor line, so one `ground` for the row is
right. Some are cropped to the TOP of their cells instead — and a prone man is
seven pixels tall, so `wake`, the very first thing the game plays, had him
**lying in mid-air thirty-one pixels up**, and `dead` floated thirty-eight. Both
carry a floor per frame now (`grounds`, the vertical twin of v35's `axs`), and
the death gets a hand-made arc on top so he is thrown off his feet and comes
back down, which the rip cannot say by itself.

The pistol had three of its own:
- **Aiming floated four pixels** and stood eight pixels forward of where he
  stands, and firing slid the whole eight back and forth. Both anchors per
  frame.
- **Crouched fire was the wrong row entirely.** Row 30 is a man *standing* with
  the arm out and his knees flexed; take him to the floor and tell him to
  shoot and that is what you got. Row 21 is the one where he is actually down —
  pistol up by the ear, then extended level along the ground. Crouched aim and
  crouched fire are both off row 21 now.

What is left is deliberate: the run, the wind-up and the running gather leave
the ground because a running stride does.

## v35 — 2026-08-09

**The run was shuddering, and the stop was the wrong animation.**

The run's twenty frames all shared one anchor column. Measured off the sheet
his belt sits anywhere from x=10.5 to x=19.5 and it zigzags four to six pixels
between *adjacent* frames, so on top of the 1.94px he really travels he was
lurching forward and then back half a body-width — seven frames in twenty had
his pelvis moving BACKWARDS. Every frame is now pinned by its own belt, and the
engine's constant speed does the moving, which is what a run is. The whole
locomotion chain got the same treatment — stand, both halves of the walk, the
wind-up, the run, the halt — so nothing pops sideways handing over to anything
else.

And the stop was playing the wrong row. Row 5 starts him stood still with his
feet together and winds him *forward* into full running posture; row 6 starts
him leaning back with his arms flung out and straightens him up. Letting go of
the stick was playing row 5 — winding him up rather than down, which is why it
never settled. So:

- **`skid` is row 6 now**, the real halt, given **thirty frames and twenty-four
  pixels** of slide instead of seventeen and twelve. A stop that is over in a
  quarter of a second reads as a cut, not as a man stopping.
- **Row 5 becomes `windUp`**, a new state between the walk and the run. A step
  used to hand straight over to a 1.62px/frame cycle, which is a man at a
  standstill teleporting into a sprint. Twenty-two frames now, speed ramped
  across them, and at the end it hands over to the cycle already up to speed —
  or to the halt, if you let go halfway up.

Both are in the gallery as RUN · winding up and RUN · coming to a halt.

## v34 — 2026-08-09

**Jimbo, fitted onto the Prince's animation.** The instruction was not to
repalette the Prince and it was not to change Jimbo — it was to make the frames
off the other sheet be the same man as the walk. Three things do that, and all
three come from the Prince being *naked*: he is bare-armed and barefoot, so the
skin on him is already a region of its own. Sort it into blobs — the top one
cut five rows down is the face, the ones sitting on the bottom of the body are
the boots, the rest are arms — and Jimbo gets **white shoes** and, at last,
**grey sleeves**, which Conrad's sheet can never give because its four browns
are shading laid across the whole garment rather than body versus arm. A
**white tee** goes on the front two columns of the upper chest, because the
open jacket over a white shirt is the loudest thing on him at this size, and
without it a sword frame is a man in a plain dark top.

Every colour it paints is one of his own eighteen. That matters: the
framebuffer quantiser only leaves alone what it has been told to keep, so the
sword frames were snapping to the room palette while the walk did not.

**The turn had a silver stripe down it.** The blade is found by being one or
two pixels through, and a man seen face-on mid-turn is one or two pixels
through as well — so the one animation off that sheet that plays in ordinary
play was being handed a sword. Blade detection is now limited to the four bands
that have a sword in them.

Also: the gallery counted frames by reading `n`, which the hand-laid sword
frames do not have, so it showed `1 / NaN` and never advanced; and it hung the
ledge moves off `lip`, a field renamed to `ledge` when the mantle stopped
clipping. Both fixed, and the eight sword animations are back in the reel —
to be LOOKED at. The sword stays holstered in play.

## v33 — 2026-08-09

**The weapon button gets a buffer.** It was only answered from a standing
frame, so a press made while he was landing, stepping or turning went in the
bin. On a pad that is most of the presses — you reach for the button as you
arrive somewhere, not after. Twenty-two frames, the same reasoning as the jump
buffer, which has been there since the beginning for exactly this.

Found by driving the on-screen pad with real touches on a phone viewport, in
both orientations. Everything else there was already right: a tap is one step,
a hold becomes a run, jump jumps once, MODE toggles once.

## v33 — 2026-08-09

**The sword is holstered.** It is the one thing here that changes what Jimbo
looks like mid-move — the Prince is a different build, 40px to Conrad's 38 and
a different shape — and swapping the character model to get a weapon is the
wrong trade. The frames and the eight states stay in the code. When it comes
back it will be by fitting the Conrad LOOK onto the Prince's animation, not by
letting the Prince's body walk on.

**The pistol instead, and all of it is Conrad's own.** Row 18 is the draw, row
33 the aim and the shot standing, rows 20 and 30 the same crouched. Same build
throughout, so nothing changes shape. E draws it, X fires, down crouches with
it in his hand rather than doubling him over, and two frames of light at the
muzzle make a shot read on a bench with nothing to hit. FIRE and the mode
toggle are separate buttons now — one button cannot both shoot and change what
the whole screen is doing.

**The clipping on the ledge moves.** The lip is the fixed thing in a mantle and
what RESTS on it moves: his hands at the start, his feet at the end. Anchoring
the cell's top to the ledge pins his head there for the whole second half and
he never gets up; anchoring the hip puts it where his feet would be if he were
standing, which mid-mantle he is not. The support point is walked from the
cell's top to its bottom across the move now.

And the bench's ledge is 64px up rather than 48. His hands reach 46 above his
feet, so off a one-storey lip his boots were two pixels off the floor and it
read as a man stretching, not hanging. The catch window went from ten pixels
to fourteen to match, or a 64px lip is a single frame at the apex of a jump.

**The weapon button gets a buffer** — twenty-two frames, same as jump. It was
only answered from a standing frame, so a press made while landing, stepping or
turning went in the bin, which on a pad is most of them.

## v32 — 2026-08-09

**The controls.** Three bugs, and the first one is the whole complaint.

- **The one-shot presses were never cleared.** `input.flush()` exists and the
  rewritten `main.js` never called it, so `jumpPress`, `firePress`, `gunPress`
  and `carefulPress` latched ON permanently after the first press. He jumped at
  every opening he got, the sword drew and sheathed itself, and one press of
  the mode button flipped the mode sixty times a second. It is called from a
  `finally` now, so it happens whatever else does.
- **Taps were being dropped.** A key pressed and released between two polls
  never happened at all — at sixty frames a second a frame is 16ms and a brisk
  tap is shorter. Jump and fire had edges; the HOLDS (left, right, up, down,
  Shift) had nothing. Every key and every on-screen button now keeps counting
  for four frames after it comes up, which is what makes a tap mean one step,
  one turn, one climb. Four is well under the sixteen a hold needs to become a
  run, so a tap is still exactly one step.
- **A tapped up would not pull him up off a ledge.** `input.up` is a held
  state; hanging read it on the frame and missed the tap. It honours the jump
  buffer now, the way standing already did.

And the gap is further right, so there is a hundred and forty pixels of floor
to get up to speed on. With it near the start the first thing anyone did was
walk into the hole.

## v31 — 2026-08-09

**A real turn**, at last. Conrad's sheet has none — that was checked row by
row — but the Prince's does: six frames whose chest goes eight pixels wide to
eighteen and back, which is a man rotating through front-on and the only shape
that is. It plays reversed with the facing flipped on frame one, so the mirror
the engine already applies runs it the right way round.

He changes build for those fourteen frames. The two sheets are two different
men — 40px against 38, slimmer, a different jacket — and bracketed by Conrad's
standing frames the swap is visible. The alternative is no turn at all, which
is what v28 had.

**The navy trousers are fixed.** The belt-finder was measuring against the
FRAME, and a raised sword stretches the frame fifteen pixels of empty air at
the top, which put the waist in his chest. It measures against the body now,
and only accepts a red run between 35% and 70% down him — a second run of hair
is not a belt.

## v30 — 2026-08-09

**The sword.** Flashback has none in it, so these are the Prince of Persia
frames, repainted the same way and standing next to Conrad's without scaling —
his figure is 40px to Conrad's 38.

Eight states, all his own pixels: drawing, en garde, advance, retreat, the
overhead strike, the parry, the clang, sheathing. Press **E** on the bench (or
SWORD on the pad) and the stance takes over: forward advances, back retreats,
up strikes, Shift parries, down puts it away.

That rip is hand-laid rather than a grid, so every frame carries its own source
rect and its own anchor — the REAR foot, because in a lunge that is the planted
one and anchoring on the body's centre drags him backwards as he reaches. The
sheet also faces the opposite way from Conrad's, so the flip is inverted for it.

**Repainting it needed a different trick.** His outfit there is one flat white
with nothing to look up — but the red is his hair AND his belt, in two separate
blobs, and the lower one says where the trousers start. That is what finally
gives Jimbo baggy brown trousers, which no repaint of Conrad's sheet could. The
blade is found by thickness: the only thing on him one or two pixels through.

Sleeves were attempted twice there and dropped both times; see `ref/README.md`.

## v29 — 2026-08-09

**He is Jimbo now.** The sheet is repainted: brown trousers, a white t-shirt, a
dark letterman jacket. `ref/recolour.py` builds `ref/jimbo.png` out of
`ref/conrad.png`, and that is what the game loads.

Most of it is one lookup, the sheet being indexed art. Two things are not:

- **Hair shares a colour with the jacket** (`#633100` is both), so it is split
  by REGION — inside the top eight rows of a frame that colour is hair and
  stays brown, below it is jacket and goes dark.
- **Sleeves cannot be split.** The four browns are shading — lit side, shade
  side, fold, edge — laid across the whole garment rather than body versus
  sleeve. There is no set of pixels that means "sleeve", so grey sleeves need
  hand-painting frame by frame. Not done.

And baggier trousers are a silhouette, which no repaint reaches.

Also in: `ref/pop.png`, the Prince of Persia sheet. His figure is 40px against
Conrad's 38, so the two mix without scaling — that is where the sword comes
from next.

## v28 — 2026-08-09

**There is no turn on the sheet.** Row 18 was mapped as one and it is him
DRAWING THE PISTOL — profile, then something happening across the chest, which
is a gun coming up and not a man rotating. Every wide-chested frame on the
sheet was checked: all of them are arms flung out, being shot or throwing.
Flashback turns Conrad instantly, so this does too — the turn is eight frames
of holding still and flipping rather than eighteen, because eighteen frames of
a still man reads as the game hanging. The gun draw is kept in the gallery
under its own name.

**Two strides corrected**, both measured rather than chosen:

- The walk carries fourteen pixels, not twelve. The single frame of his walk
  with BOTH feet on the ground has them 13.9px apart, and that is the stride.
- The run's cycle is twenty-four frames rather than twenty-two, so a step
  carries 19.4px against the 19.7px his feet are apart at full split.

Carry less than the stride and the planted foot slides backwards under him.
Two pixels a step is a skate.

## v27 — 2026-08-09

**A gap and a ledge**, so the moves that need geometry have geometry. You
cannot judge a running jump on flat ground and you cannot judge a hang at all
without a lip to catch — but it is still a bench, not a level: nothing to
reach, nothing to kill you.

- `bench.js` is a twenty-by-twelve grid with a two-tile gap in the floor and
  one storey-high ledge. The tile queries are the old level's own, minus rooms,
  traps and doors.
- **His reach is forty-six pixels, not twenty-six.** Hanging, Conrad's hands
  are on the lip and his boots are forty-six under it — measured off the sheet.
  The drawn figure's was twenty-six and every ledge in the old level was cut
  for that number, which is exactly why the hang could not take his frames
  until the level went away and the ledges became mine to place.
- So the hang, the mantle and the climb-down are his now. They anchor on the
  LIP — cell top on the ledge line — because that is what the sheet draws them
  against: the whole vertical of a mantle is in the frames themselves, and only
  the horizontal is cancelled out so the move's own carry is not doubled. The
  climb-down is the mantle run backwards, which is what Flashback does too.
- Twenty-one animations in the gallery now.

## v26 — 2026-08-09

**Stripped to the character.** The levels are gone — no rooms, no scenery, no
traps, no sentries, no duel. One flat floor, one man, and every frame he has,
because the animation is the work and everything else was in front of it.

- `level.js`, `rooms.js`, `scenery.js`, `enemy.js`, `fx.js` and `audio.js` are
  removed from the build. They are in git history and on `main` if the world
  comes back.
- Two modes. FREE drives him about on the floor — the only way to judge whether
  a move reads at the speed it actually plays. GALLERY walks through the
  eighteen animations one at a time, looping, with the name and the frame count
  on screen.
- **The drawn figure can no longer appear.** Every state reachable here maps to
  a row of the sheet: the turn, pulling up out of a run, the gather, the drive,
  the landing, the running jump's whole flight, and falling all went in with it.
- Airborne frames anchor on the HIP, frame by frame, rather than on the floor.
  A jump's cell carries its own rise, and pinning it to the floor would add that
  rise to the engine's ballistic one and send him up twice.

## v25 — 2026-08-09

**Conrad's own pixels.** The hero is no longer drawn — he is blitted, cut
straight out of the SNES sprite sheet (`ref/conrad.png`, LuigiBlood's rip).
Polygons from thirteen joint angles get his pose, his proportions and his
timing; they will never get his pixels, so for the hero they step aside.

The number jumps from 5 because this cabinet's public sequence ran to v24 under
a different build of Flash Prince, which this replaces. The log below v5 is
this build's own history.

- Frames are cut on the sheet's 32×48 grid and drawn at whole pixels with no
  scaling. Black is never one of his fourteen colours, so black is the cell
  background and keys out with nothing to lose.
- He survives the sixteen-colour framebuffer because the quantise pass is
  handed his fourteen colours as fixed points: it still snaps the world to the
  room's palette and leaves him alone, so he stays in the draw order — behind
  the foreground, in front of the wall.
- **A cache that had never once hit.** The nearest-colour table was an
  `Int32Array` tested with `< 0`, and a packed ABGR value has its top bit set,
  so every cached answer read back negative and every pixel recomputed sixteen
  distance tests every frame. It is a `Uint32Array` now, zero meaning "not
  worked out yet".
- Mapped so far: stand, walk, the twenty-frame run, crouch, standing up, the
  forward roll, getting up off the floor, and dying. The jumps, the fall, the
  ledge, the turn and the pistol still draw the polygon figure — a jump's cell
  carries its own rise and needs a per-frame anchor off the hip, or he goes up
  twice; the ledge moves hang from the HANDS, where Conrad's hand-to-foot is
  about forty pixels against the twenty-six this game's ledges are cut for.
  The sword has no frames at all: Flashback has no sword in it.
- He no longer fades with the biome. He carries his own colours now.

## v5 — 2026-07-28

The second pass at the references — the two things v4 was still short of, plus
two the pictures do that I had not noticed the first time.

- **Planting has depth now.** A BANK of ferns receding along the horizon, not
  one row: the references never show a single line of plants, and it is the
  mass behind that makes the few near ones read as near. Creeper coming down
  out of the canopy at two depths, and epiphytes clinging to the trunks
  themselves — a bare trunk appears nowhere in either picture.
- **Carved relief.** Recessed panels cut into the interior stone with a lit
  head and a shadowed sill and a motif inside them, and the meander running
  along the fronts of the steps. (On EVERY step front first, which turned the
  floor into a zip fastener — it is one tile in four now.)
- **Light that glows.** `halo()`: a wide soft ring the quantiser lands on
  whatever is nearest, a solid ring of the light's own colour, a hot core.
  With sixteen flat colours there is no bloom to reach for, so glow has to be
  painted the way a 1991 artist would have painted it. On the door and the
  bioluminescence.
- **The man touches the floor.** One flat contact shadow. Without it he is a
  cut-out laid on the picture instead of someone standing in it, and that is
  true of every figure in both references.

## v4 — 2026-07-28

Art built to the owner's reference sheets (two Another World tribute
illustrations, 2026-07). What they demanded that the build was not doing:

- **Every material is a RAMP, not a fill.** A rock face in the reference is a
  lit top plane, a mid face, a shadow side and a dark crevice line — four
  values on one shape — and every mass here was being painted with exactly
  one. The sixteen-colour rule was never the obstacle; the eleven world slots
  were just being spent flat. Every surface now carries EDGE / NEAR / SOLID /
  DARK across it.
- **Foliage is clustered blades, not a frond on a stick.** New `leaves()`:
  broad leaves over a NARROW fan, widest about halfway along, on a filled base,
  drawn dark and then lighter and smaller over the top. The first cut used thin
  triangles over a 270° fan and every cluster came out a black starburst.
- **Growth over every lip** — moss and creeper hanging off each exposed
  surface, LIGHTER than the stone it hangs from. The other way round it reads
  as damage rather than as life, which is the tell in both references.
- **Ruins became architecture**: base, tapered shaft with a lit edge and
  flutes, capital, lintel, and a carved meander. Palace arches got a keystone,
  an impost course and a dark void behind them.
- **The machine became a machine**: dark armoured plate with cyan light strips,
  hot orange vents and slack cable runs, instead of one flat wheel.
- **Warm against cool.** Both references live on it — teal jungle against
  orange machine light, cyan crystal against red rock — and each biome was
  sitting in a single temperature. The reactor's LUX2 is now a hot orange.
- **A sky with things in it**: stars, and three bodies rather than two.
- Foreground **bioluminescence** — glowing caps and crystals clustered along
  the bottom of the frame — and **petroglyphs** cut into the rock where the
  stone starts and the jungle ends.

One thing that had to be walked back: the first atmosphere pass stacked three
haze veils all the way down to the floor, which added to about half an alpha
over everything the player stands on and turned the whole picture pale.
Recession has to happen BEHIND the action, not on it — it is two bands in the
middle distance and one veil at the foot now.

## v3 — 2026-07-28

Prince of Persia's move set, properly; a real control panel on a phone; and
the rock stops being one poured shape.

**The move set.** What was here was Flashback's half — commit, run, hang,
mantle. This is the rest of PoP's vocabulary, and every one of them exists
because the original had it and the game is worse without it:

- **The careful step** (Shift + a direction). Five pixels instead of twelve
  and twenty-six frames instead of twenty-two: more time to travel less
  ground, which is exactly the trade you want when the floor runs out in nine
  pixels. Held, it never promotes to a run. It is the most useful button in
  Prince of Persia and it was missing.
- **Climbing down** (down, at a lip). He kneels, gets his hands on the edge
  and lowers himself over it — twenty-six pixels of descent for free, and the
  difference between a two-storey drop and a survivable one. The button that
  did it is still held when he arrives, so letting go needs a fresh press;
  without that he dropped into the thing he had just carefully avoided.
- **Stepping up** onto anything a foot high, rather than hanging off it. A
  move set that dangles you from a kerb is comic.
- **The run-turn** — plant, pivot, go back the other way in twenty-two frames
  instead of skidding to a halt and then turning in thirty-four.
- **The wall bump.** Running into stone stops you and takes a moment back for
  it. And he will not sprint at a wall he is already standing against, which
  is what turned the first cut into a bump-step-bump oscillation.
- **The flask** now needs a crouch over it, as PoP's potions do — a beat of
  vulnerability in exchange for the heal.
- **A buffered jump.** 26 frames, just longer than a step. A committed move
  set has to forgive a button pressed while you are locked out of the world,
  or it reads as unresponsive when it is only committed.

**The sword.** Found in the tomb, and once it is out he is in a stance rather
than walking: forward advances, back retreats, up strikes, Shift parries, down
puts it away. The **swordsman** runs the same grammar with the same wind-ups,
so a fight is two people reading each other. A strike lands on ONE frame in
the middle of the swing; the parry window is four frames either side of it.
Parry and the blades ring and nobody is hurt. Stand there and you lose a
flask.

**The controls, on a phone.** Held upright, the pad is now a real panel UNDER
the picture — a thumb on a portrait phone covers the bottom third of the
glass, and in a game where the thing that kills you is at your feet that is
the third you most need to see. Landscape keeps the overlay, pushed into the
corners and kept faint. Both are drawn in display pixels rather than into the
sixteen-colour buffer, and both only appear on a touchscreen.

**Art.** Coursed masonry on everything built and bedding planes on everything
natural; alcoves cut into the back walls; grass tufts on soil and chipped
edges on stone; sconces that wash the wall behind them.

## v2 — 2026-07-28

The first act stops being one long screen.

Laid out side by side, screens 0–4 were the same composition five times: palms
at the edges, two suns, a ridge. Every screen was distinct in LAYOUT — which is
what you die on — but not one of them was somewhere you could name afterwards,
and five identical pictures is the fastest way to make a hand-authored world
feel generated.

- **`scene`** — a new optional field on a room. The biome still decides the
  sixteen colours and which shapes are allowed; `scene` decides where in that
  biome you are standing, and hangs one thing in the frame you remember the
  room by. It changes the trunks (count, height, girth, lean) and adds that
  screen's own furniture.
- `pod` — the capsule that put him here, half-buried at the end of the furrow
  it cut, hatch blown off, still venting
- `chasm` — no far side: mist all the way down with something lit at the
  bottom of it, which is the only reason you can tell it is far
- `understory` — down among it, a ceiling of leaves overhead and undergrowth
  at your feet, the sky only a rumour
- `canopy` — above it, the mist now a sea below you with the tops of the trees
  coming up through it
- `firstStone` — the first thing anybody built, seen through the last trees
- `colonnade` — two near columns in black across screen 9, which is what tells
  it apart from screen 8: both are cut block with glyphs, and at a glance they
  were the same picture

## v1 — 2026-07-27

First build. A cinematic platformer in the Another World idiom: filled
polygons quantised to sixteen colours, rotoscoped skeletal animation, fixed
screens with a hard cut between them.

- **Movement is committed.** Every grounded move is a scripted length — a step
  is 22 frames and carries 12px, a turn is 18, a mantle is 40 — and the stick
  is not connected to anything until the move declares itself open. Tap a
  direction for one step, hold it and the step runs on into a run.
- **The ledge.** Walk off an edge and he catches it rather than falls; hold
  toward a lip in the air and he grabs it; up mantles him over. A standing jump
  rises 27px, so his hands reach a lip 53px up, so a 48px storey is climbable —
  every distance in the level is measured off those numbers.
- **Falls.** One storey free, two hurt, three kill. Prince of Persia's ladder.
- **The duel.** A sentry takes 68 frames from seeing you to firing (spot 26,
  draw 26, aim 16) and so do you — drawing the pistol costs 21. Crouch and his
  shot goes over your head; roll and you go under it.
- **Fourteen screens**, jungle → dig → tomb → reactor → palace → overgrown,
  with the sixteen-colour palette walking continuously across the whole run so
  no two adjacent screens are the same colour and no screen announces a change.
- Traps: proximity-free spike cycles, ceiling slabs, tiles that will not hold,
  a plate-and-gate on a timer, pulsing force fields.
- Beast, sentry and drone; three health cells; a run clock with a best time in
  `localStorage` under `flashPrinceBest`.
- Keyboard, gamepad and an on-screen pad on touch. The arcade shell for the way
  back to the hub.
## v54 — 2026-08-29

The second menu character now has a complete warm-jacket Conrad sheet for
every state instead of changing model outside its run. The exact v18 run stays
immutable as a separate archive choice. Low steps, climb-downs and mantles now
interpolate to exact tile coordinates, and jumping no longer discards the
selected pistol. The pistol has a visible tracer and a rechargeable energy
shield on Careful/Shift, with the same control available on touch and gamepad.
The flooded hub gains platform signage, rails, cables, windows and live signal
lights.
