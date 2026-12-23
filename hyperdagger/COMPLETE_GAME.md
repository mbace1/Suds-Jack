# Hyper Dagger: the plan for the complete game

Written 23 December 2026. This is a plan. Nothing in it is built, except where it says so.
Work items get their `HD-NNN` blocks in `QUEUE.md` when #644 and #645 are in, because both edit that file.

## Decided by Mikael, 23 December 2026

1. **SDF is the look and the play.** It becomes the default look, and rules use it: shots carve, bodies split and merge, bosses melt and reshape. Classic stays as the fallback for slow devices.
2. **Three seasons: the original, the island, the truck.** Refine these first. Season 4 is only a look ahead. No extra modes, minigames or store build now.
3. **Season 1 is the small open disc.** About half today's radius, no obstacles, one skull type first, then spider, squid, brute and flying centipede. About 49 s is average, 90 s is great, 300 s is nearly impossible.
4. **Season 2 is an island in the sea.** The wave sweeps over it and you jump it. The sea eats the shore during the run. Shots and waves carve one shared surface.

Everything else below is a proposal. Numbers marked *start* are starting values to tune in play. Numbers marked *sim* come from bots in a headless simulation. No person has tested them, and no real phone or iPad has been measured.

## One language for all three seasons

- The big number is always **time survived**, counting up.
- **Hits left** are the same marks in the same place in every season. Proposal: three in Seasons 1 and 2, one in Season 3.
- The kill counter stays visible under the clock (HD-008).
- Hold fires, a short press jumps (HD-001). There is no burst.
- A goal card names the goal in the buttons of the device in hand.

## Season 1: the small disc

**Place.** Bare disc, radius 13 (today 26). The rim holds you and glows. The floor is brighter than today, because about 97% of it is near black in a still.

**Script.** The same every run, so it can be learned.

| Time | What arrives |
|---|---|
| 0:02 | One skull, in front of you |
| 0:28 | Spider, with a gem already glowing inside it |
| 0:37 | Squid |
| 0:49 | Brute |
| 1:20 | Flying centipede, the season's boss |
| 1:36 on | Laps of all of them, 26 s apart shrinking to 14 s |

One dial, `T.s1.pace`, scales the times from 0:06 on. *Start* at 0.75 with at most 20 skulls alive from the first second. That gave medians of 38, 56, 70 and 85 s for poor, average, good and expert bots (*sim*, on ball-shaped bodies). Run it again on the real sculpts before trusting it.

**SDF in play.**
- Squid and brute have a heart inside. Shots dig towards it. Proposal: only the heart kills, and shell shots do no damage.
- The centipede is cut in two when a middle segment dies. Pieces shorter than three segments die.
- Gems at 6, 30 and 90 level the hand.

**Faults this must not repeat.**
- In the first simulation, a player who never fired lasted as long as the 49 s target. Gate: a body that never fires is dead by 40 s at the median, at every skill level.
- Standing still beat moving for expert bots. Gate: the standing median is below the moving median, at every skill level.
- "In front of you" is empty air when you face out at the rim. Open at the nearest point inside the disc.

**Ending.** 300 s is a crown. Grades: D under 25 s, C 25, B 49, A 90, S 180.

## Season 2: the island

**Place.** A stepped temple about 19 u from the middle to the shore, four levels, stairs on four sides. The ground is one height per point, so nobody can fall through it. Steps are walked up without jumping.

**First version.** Keep it to what Mikael asked for: jump the wave, shoot the skulls, on an island that shrinks.

| Time | What changes |
|---|---|
| 0:08 | First crest, always from the sun, then about one every 7.5 s |
| 0:30 | Crests come from other sides, with a sound from that side |
| 0:55 | The sea climbs one step (0.3, *start*) |
| 2:20 | The sea climbs again (0.9, *start*) |
| 3:00 | The sea runs out and shows a drowned city |
| 3:20 | The great wave comes back |
| 3:32 | The sea climbs again (1.5, *start*). The last stone |
| 5:00 | The sea lies flat. Run complete |

**SDF in play.** The island, its craters, the eaten shore and the water are one function. The same function gives the floor under the feet, where a shot lands, what it removes, and how high the water is when it hits.

**Why the sea has to climb.** In the simulation the summit was still 91 of its 91 square units at 3:00, so a player climbs up at 0:05 and never leaves. Without the climb, carving is decoration: 4,000 shots at your own feet cost one frame of jump time.

**Merging lives here.** Proposal: two skulls that touch become one big slow skull that takes 6 hits (*start*) and can be cut in two again. At most two at once.

**Look.** The wave keeps aquamarine. Skulls lead with gold and dark jade and a dark outline, so enemy and hazard never share a colour. New Aztec skull bodies in aquamarine, green and yellow were asked for and nobody owns them yet.

**The great wave must be fair.** Every dry spot must leave at least 300 ms to jump it: standing, running at it and running away. The first numbers failed this (0 to 217 ms when moving). Lower it, slow it or shorten it until it passes.

**Taken out.** The calm ebbs and the seven finale steps. Mikael approved both in September. They switch off the wave, so removing them needs a yes.

**Held for a playtest.** Undertow, crests in pairs, gems on the sea floor, a second great wave, the stone gate.

## Season 3: the convoy

Built from what Mikael already said yes to: landspeeders (HD-014), trucks that crash on their own (HD-016), one hand-built road on some days (HD-017), missiles from looking.

**The idea.** No truck is safe for long. Your legs keep you alive and your eyes do the killing.

**The fault today.** With skulls off, a body that never moves finished 19 of 20 runs (*sim*). The road never gets harder between 0:00 and 3:14.

**First ten seconds.** You stand on a wide, slow speeder in the middle of the pack. At 0:03 the next deck drifts close and the card says JUMP. At 0:06 one skull comes from ahead. A ring fills around it while you look, and a missile leaves.

| Time | Act | What the road does |
|---|---|---|
| 0:00 | THE CONVOY | Close decks, no crashes |
| 0:35 | LOCK ON | Full skull rate. The first truck crashes by itself, ahead of you |
| 1:20 | OPEN ROAD | Wide gaps that need the second jump. The truck under you can crash now |
| 2:10 | HEADWIND | Rows of trucks brake together. More lane changes |
| 3:00 | THE PILE-UP | Your truck stops as well. Cross the wrecks on foot to a truck that is leaving |
| 3:20 | FAST LANE | Speed 20 to 24, decks lean up to 10 degrees (today about 7). All of it at once |
| 5:00 | RUN COMPLETE | The road opens and the convoy lets you go |

**Crashes are fair.** A crash of the truck under you warns for at least 1.5 s: it flashes red, sags and screams, and another deck is in jump reach the whole time. Test 200 crashes.

**Looking.** Full lock at about 0.7 s and range about 34 (*start*; today 1.2 s and 24, and a skull passes in about 1.0 s). The look locks skulls only. You don't shoot trucks and you don't save crates (HD-018).

**SDF in play.** Proposal: a crash bites holes in its own deck and bends it, so the wreck you must cross is a carved shape. Skulls carve as in the other seasons. The glow under the speeders is a distance field in the road, wide enough to see from the deck. Today's glow changes 1 to 4.5% of the pixels.

**The hand-built road.** One road, on some days. Which day is Mikael's to say.

**Seeding first.** Trucks, crates and skulls all use `Math.random`, so a daily run shares no road today. Give the season its own stream. Never patch `Math.random`, because three.js draws its ids from it.

**Gates.** Skulls off, a body that never moves is dead by 45 s at the median and 90 s in every seed. A normal head-on pass gives at least 0.5 s at full lock. Skulls that are well behind you are removed.

## The matter module (SDF)

**How it works.** Each enemy kind gets one small block of distances, baked from Mikael's sculpt. The processor reads it to decide what a shot hit. The graphics card reads the same block to draw the hole. The picture never decides a rule.

- An unhurt body is drawn as the sculpt's own mesh and costs nothing extra. Only a pixel over a hole is marched.
- Bake what the seasons use: skull family, spider, squid, brute, centipede. Park the rest.
- **Hits stay as generous as today.** Keep the old sphere test. If the sphere is hit but the ray misses the sculpt, carve at the nearest surface point. Gate: at least 95% of v64's hits, for every kind.
- **One table of hearts and bites** in `kinds.js`. Seat each heart at the deepest point the bake finds. *Start* at heart 0.30 to 0.42 and bite 0.26 to 0.34. The larger numbers in the first design were tuned on balls and do not fit the sculpts: the brute is 1.88 x 3.48 x 3.54 and the squid 1.29 x 3.96 x 1.40.
- **Classic plays by the same rules.** It keeps the sculpt while a body is unhurt and shows cubes only where it is hurt. Draw a cube when at least half of its original cells are left. Gate: at most 5% of heart hits hidden behind a cube.
- **Heat at the wound** replaces today's full white flash.
- **Default.** Start in SDF, step down by itself, and end in Classic only when the device cannot hold it.
- **One frame budget** for island, bodies and effects together, in one file.
- **Melting** is for the centipede's end. The first melt picture is the weakest on the sheet, so it ships only when it looks right.
- **Known fault to fix:** in SDF, a skull that overlaps the camera fills the whole screen with flat grey.

## The releases

One release answers one question Mikael can judge in five minutes of play. One open pull request may touch `main.js` at a time.

| Release | The question | What is in it | Size |
|---|---|---|---|
| **v64** It fires | Does the controller shoot, and does the sky look right? | #644 and #645. Built and tested, waiting for a yes | S |
| **v65** The small disc | Do I want one more run at 40 seconds? | Season 1's disc, script and three hits, on today's bodies. The spawn director moves out of `main.js` first. New rules get a new record. TEST THIS DEVICE | L |
| **v66** The road bites | Did the road make me jump? | One new landspeeder pull request, the seeded road, trucks that crash on their own | L |
| **v67** Your sculpts, carved | Did my shot dig into it? | The matter module on brute, squid and spider. SDF by default | XL |
| **v68** The island | Is this a place I want to stand on? | A real ground mover, then the island with one wave. Rough art | XL |
| **v69** Season 1 finished | Did I see the boss, and lose fairly? | The centipede, its sound and its end. The board opens | L |
| **v70** The sea takes it back | Did I have to move because ground was gone? | The climbing sea, the eaten shore, carving, waves from all sides | L |
| **v71** Season 2 finished | Did the last wave feel like an ending? | The drain and the return, new skulls, merging, final art | L |
| **v72** Season 3 finished | Did I cross the pile-up on foot? | The acts, the pile-up, torn wrecks, the hand-built road | XL |
| **v73** Finished | Can a stranger start, understand and lose? | The checklist below | M |

v67 and v68 are built side by side. They share only `main.js` and the frame budget. The ground mover comes before island art, because today's body jolts 0.6 u in one frame on steps and loses a jump when it walks off one.

**Records.** Every run is named by season, rules number, mode and challenge, such as `ember.r2.hyper.core`. New rules mean a new number and an empty best. The old best stays on screen as "old rules" and is never deleted.

## Finished means

1. Every season starts from the menu with mouse, controller and touch.
2. A new player can say the goal after ten seconds.
3. You always see what hurt you.
4. Season 1: about 49 s is average, 90 s is great, 300 s is nearly impossible, measured on people.
5. Season 2: the island visibly shrinks, and every wave can be jumped while moving.
6. Season 3: standing still never wins.
7. Each season has its own climax and its own ending.
8. SDF is the default on Mikael's iPad and holds its frame rate for five minutes.
9. Shots leave holes you can see and use.
10. Classic plays by the same rules.
11. Each season's board shows a real run.
12. Old bests are still there.
13. Any act can be practised, unranked.
14. It plays offline and reads correctly in English, Finnish and Japanese.
15. All tests are green and run automatically. Today none of the Hyper Dagger tests run in CI.

## Before Season 4

- All 15 lines hold.
- Mikael has played each season once without finding a fault that needs a new release.
- A dummy season made of one file and one import line boots, plays, scores and shows its goal with no change to `main.js`.

A season is one place, one verb, one threat that forces the verb, and at most three enemy ideas. Play it ugly first. Prove the verb with a bot. Then make pictures, a climax and sound. Then freeze the rules and open the board.

## Questions for Mikael

Asked two at a time, when their release starts. Each has a recommendation and none is assumed.

| For | Question | Recommendation |
|---|---|---|
| v65 | Three hits in Seasons 1 and 2, one in Season 3, and time always counts up? | Yes |
| v65 | On a controller, should the trigger shoot at once? Jump has its own button. | Yes |
| v66 | Must you cross the pile-up on foot? | Yes |
| v66 | Hover glow in cyan or amber? | Cyan. Amber disappears into the sunset |
| v67 | Your sculpt stays a clean mesh until it is hurt. Is that still the SDF look you mean? | Yes. It keeps the teeth sharp |
| v67 | Tough enemies die only through the heart? | Yes |
| v67 | Ordinary deaths: solid pieces, or today's liquid? | Pieces |
| v68 | Season 2 sky: golden sunset, or whiter with a blue horizon? | Judge from two pictures |
| v68 | Take out the calm ebbs and the finale steps you approved in September? | Yes. They switch off the wave |
| v71 | Two skulls that touch become one big one, in Season 2 only? | Yes |
| v71 | Who makes the Aztec skulls: you, or shaped from your existing skull? | Yours, if you have time |
| v72 | Which day has the hand-built road? | One fixed weekday |
| Any | Park the Blender pipeline you asked for (#601) until a season needs a hard-surface model? | Yes |

## Old pull requests

Nothing here is closed without Mikael's word.

- **#582**: take the bare disc from it, not its clock. In simulation that clock ended nearly every run at about 60 s, whatever the skill.
- **#598, #599, #600, #602, #603, #607, #613**: replaced by one new landspeeder pull request. `convoy.js` merges into v64 with no conflicts.
- **#625**: superseded. **#642**: fold into the v64 record. **#646**: rebuild on this plan. **#601**: see the question above.

## Not known yet

- Frame rate on any real phone, iPad or graphics card.
- How long real people last. Every survival number above comes from bots.
- Whether the plan's shaders look the same on Apple hardware.
