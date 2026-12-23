# The Toko plan

Written 2026-12-24, from reading every Toko project's log and plan, comparing
the live site with `main`, and running the builds. Each project keeps its own
plan. This file says what order they finish in, what "finished" means for each,
and what is missing between them.

## What the owner decided (24 December 2026)

1. **Toko Drop 2.0 ships first.** It already has a version on itch.io.
2. **The history of games is its own mode**, separate from the campaign. (This
   settles the open line in `TOKO_DROP_ROADMAP.md` from 26 September.)
3. **The two older Toko Drops tuck under 2.0**: one card in the arcade, the
   older ones playable from a small link, their best ideas moved into 2.0.
4. **Who plays:** the owner first, then the people on Sharez, then itch.io
   players once that page is public.

## Where everything is

| Project | Live | Last release | State |
|---|---|---|---|
| **Toko Drop 2.0** | v194 | 23 Dec | Nine worlds, 36 rooms, daily and weekly. 21 of 39 ship boxes ticked |
| **Toko Move** | v3.30 | 12 Nov | Playable to the end. A new plan, answered by the owner on 23 Dec; not yet released |
| **Toko Trip** | v22 | 23 Dec | One island. VR entry was broken on the Quest browser until v22, so nobody has sat in it |
| **Toko Drop (classic)** | v268 | 24 Sep | Finished in practice |
| **Toko Drop (Godot)** | v3.9 | 28 Sep | Paused, seven queued items behind classic |
| **Toko Live** | v48 | 26 Sep | Quiet. Its layout is broken on a phone |
| **Brand and counter** | v5 | 26 Sep | The original logo arrived in November and is in the game |

### Three things true of all of them

- **Bots have played them; people have not.** 2.0's last releases all say "not
  yet played by a person". Move's new numbers all come from bots. Nobody has
  sat in Trip.
- **2.0 cannot hear its players.** Inside the game there is no way to leave a
  note, and nothing records where people stop. The arcade page has a FEEDBACK
  button that already sends notes to the owner's Google Sheet, but Sharez and
  itch.io players never see that page. Opening itch.io without this would
  waste its first players.
- **`main` is not the source it claims to be.** The live arcade page, classic
  Drop (v268 live, v221 on `main`), Trip (v22, v11), Radio Free and Toko Live
  are all newer on the live site. Only 2.0 and Move match.

---

## 1 · Toko Drop 2.0, to a public itch.io page

**The idea to hold on to** (`toko-drop-2/DESIGN.md`, 22 Dec): *everything is
jelly, and the place decides how it breaks.* Each step below is judged by it.

### Step 1: ears. Before anyone new plays

- One optional question on the results screen, with SEND. Different each time,
  about what just happened: *"The GLOBBO got you. Fair?"*
- The play reader from classic v268, which 2.0 never got: where people stop,
  whether they press AGAIN, which weapons they leave on the floor, what kills
  them. It stays on the player's device. A short summary goes with a note only
  when the player presses SEND.
- Same Sheet the arcade uses, marked with the version and where it came from.

**Done when** a note sent from the arcade, from Sharez and from inside
itch.io's frame each arrive in the Sheet, correctly marked.

### Step 2: the four things the owner named on 23 December

**Weapons** (*"need more ideas and rebalancing"*). The cause: 2.0's five
weapons are classic's, number for number, and in classic BURST and RAPID
measured the same damage. They were also built before the big jellies existed.
*Proposal:* each weapon cuts jelly its own way, so the choice is about how you
carve and not about damage.

| Weapon | What it does to a big jelly |
|---|---|
| SPREAD | peppers a whole face with shallow holes; best on a crowd |
| BURST | digs one deep hole; the way to a soft centre |
| LASER | slices a straight cut, through everything behind it |
| RAPID | drags a trench where you sweep it |
| SHOTGUN | tears a chunk off, up close only |

**Enemies and waves** (*"aren't all working"*). There are over 40 kinds. Do not
add more. Use Step 1's data and the owner's play to name the five weakest, and
rework or cut them. Also open: big jellies die in about a second in ARCADE,
before their holes join up. Try twice the shots with fewer bodies, behind a
switch.

**Campaign** (*"cool but incomplete"*). It has no reward beyond a grade. The
missing piece is already designed and locked: **MODS**. Clear a room at C and
its rule unlocks for ARCADE, for more score. Every room then teaches something
you keep. DROPS (the level bar) can wait until after 1.0. ORBIT needs
something a better player can earn more from.

**Look.** Seen on a phone held sideways, v194:
- the white hero almost disappears on the ice;
- signs land on top of other things (DASH THROUGH! under the lives, BOUNTY
  over its own body);
- the challenge banner covers the middle of the floor as the wave starts.

Fix these before adding any new art. No rim on the hero: the owner said no.

**Done when** the owner has played each one and ticked it.

### Step 3: open the doors, in this order

1. **Sharez.** It already carries v194, so it only needs Step 1.
2. **itch.io.** Rebuild the one-file game (due by v197 anyway) and replace the
   old v155 upload **before** the page goes public. Final page text.
3. **The trailer.** The November cut was on hold until the owner's logo was in
   the game. It is now. Re-cut it with the new jelly.

### Step 4: 1.0

The 18 open boxes in `toko-drop-2/DESIGN.md` §8. Most are not code: they are a
person playing, a phone check, and the page text. Tag the version, and make the
game, the log and the arcade agree on the number.

## 2 · The history mode, after 1.0

**It is half built.** Classic Drop has six tributes and Rush, on hold since
July, with rules that were already tested:

| In classic | After | The one idea to keep |
|---|---|---|
| TOKOTRON | Robotron: 2084 (1982) | save people while everything closes in |
| GAUNDROP | Gauntlet (1985) | shut the doors the enemies come from |
| LOADOUT | Re-Loaded (1996) | pick your kit before you go in |
| KAIKKI IRTI 3 | Tapan Kaikki, I think. **Owner to confirm** | money, and a shop |
| THE BINDING OF TOKO | The Binding of Isaac (2011) | rooms, and a power you did not choose |
| NEX DEUS | the finale | all of them at once |
| RUSH | Blade Rush | the dash is the weapon |

*Proposal for its best form:*
- One stage per game, two to three minutes, in order of year.
- Each teaches the one idea that game gave the world, then lets you play it.
- All in 2.0's jelly. Tributes, never copies: own names, own art, as before.
- One plain line before each stage: the year, the game, what it changed.
- Start with three, let people play them, then build the rest.

**The owner's to choose:** which games, and in what order.

## 3 · Tucking the old Drops away

Order matters, because classic's newest source exists only on the live site:

1. Copy live classic (v268) into `main`. Nothing is moved or deleted before.
2. One Toko Drop card in the arcade. A small *earlier versions* link opens
   classic and Godot.
3. The folders and addresses stay, so old links and saved scores keep working.
4. Godot is paused, not deleted. Its queue stays as the record.

What moves into 2.0: the play reader (Step 1), the six tributes and Rush (the
history mode). The level editor waits; 2.0's rooms are made by scripts today.

## 4 · Toko Move, second

Its plan (`toko-move/ROADMAP.md`, 23 Dec) is good and stands: honest numbers
(v3.31), then **the detour** (v4.0): say yes to someone and a second pin lights
up on the real map, with the parcel's clock still running. That makes the
people and the trams one game.

Two changes from this plan:
- Its test with "five to ten people on phones" becomes the owner, then Sharez.
- It gets the same ears as 2.0 before that test.

Its first screen shows six locked rows to a new player. That is already step 3
of its own plan and is worth pulling forward, because it is the first thing a
Sharez player will see.

**Done when** the owner has finished a MEDIUM shift with a detour in it and
wants another. Then itch.io.

## 5 · Toko Trip, waiting for one thing

Its plan has the right rule: *you sit in it, and nothing is tuned before this.*
Ten minutes on the Quest with v22 decides everything after. Until then, no new
work.

## 6 · Small and shared

- **Toko Live:** on a phone the choices are cut off, half the screen is empty,
  and the HUB button covers its top line. Fix that and leave the rest. "Toko
  answers your notes" was turned down by the owner in October; `LEVELS.md`
  still lists it.
- **The older face** is still drawn in the logo animation and the arcade's
  masthead module. Swap in the real one when either is next touched.
- **`main` catches up with the live site**, one project at a time, starting
  with classic Drop and the arcade page. Until then, whoever works from `main`
  can delete live work by deploying.

## The order, in one line

2.0 gets ears → its four fixes → Sharez → itch.io public → 1.0 → the history
mode. Beside it: Move's detour. Waiting: Trip, for one sit.

---

## The owner's play list

Ten minutes each, on the phone, in any order. One question per sitting. Answers
can be a word.

| | Play | Then answer |
|---|---|---|
| 1 | CAMPAIGN rooms 1 to 6, phone upright | Which room was dull? |
| 2 | ARCADE from the start, twice | Do the big jellies die too fast? |
| 3 | ARCADE, START AT world 7 (the ice) | Did you lose yourself? |
| 4 | ARCADE, picking up every weapon you see | Which one would you never take again? |
| 5 | CAMPAIGN rooms 7 to 12, phone sideways | Better upright or sideways? |
| 6 | TODAY, both rows | Would you come back tomorrow for it? |
| 7 | Toko Move, EASY then MEDIUM | Which card made you smile? |
| 8 | Toko Trip on the Quest, v22 | Did you want to stay? |

START AT opens a world you have reached. To reach any world or room without
saving, add `?unlock=all` to the address.

## Still open

- Which games go in the history mode, and is KAIKKI IRTI 3 Tapan Kaikki?
- Do MODS come before 1.0? (Proposed: yes.)
- Does each weapon cutting jelly its own way feel right as the direction?
