# TURF: the plan to a complete game

> **NEWEST, 2026-12-30: `NEXT_SIX.md`** (the house and the people in it, v65 to
> v70). `NEXT_TEN.md` is what came before it.

> **2026-12-30: `NEXT_TEN.md`** (90s New York, v52 to v61). It takes over
> the order of the steps below; a full night (step two) is built without its map.

> **Waiting for the owner:** `CONCEPT.md` (2026-12-29) proposes habits, auto
> battle, cities and old crews as bosses, and a new order for the steps below.

> **NEWEST, 2026-12-28: TURF 2.0, "your block, your people".** It replaces the
> game in this folder; the old look lives in git. Four steps, each played before
> the next one starts:
>
> **v51: habits and Play / Call / Watch are in, The Yard only (`VERSIONS.md`). Landscape and the DualSense are the shape everything is designed for (owner); upright phones keep working.**
>
> 1. **One finished-looking fight** (v49, repainted in v50 after the owner's look at it): block of city, new screen,
>    camera, DualSense.
> 2. **One full night**: a map that forks, about half an hour, scars, and a
>    second fall that is final.
> 3. **The block**: a cutaway home whose rooms heal, train and start trouble.
>    Jackets are classes. A veteran retires and teaches a newcomer one skill and
>    one bad habit.
> 4. **More of it**: people, skills, districts, bosses a quarter of the board
>    across, and things that combine (wet, fire, electricity, oil, glass).
>
> The promise under all of it stays: you see what will happen before you commit.

Written 2026-12-23. **Proposed. The owner has not approved it.** The owner asked:
*"Investigate all latest progress with Turf as an A option to the Piritori
current C19 option ... Plan carefully how to make the complete part of Piritori
or a separate game like Metal Slug Tactics. It lives on Suds Jack hub for now
... Animation, look, feel is central."*

## The recommendation

**Make TURF its own game: a short, punchy pixel tactics run through one Kallio
night. Piritori keeps Night Shift (C) as its fight.** The two share a city, a
skeleton and a poses file, and later one door between them.

![TURF v45, Night Shift with the new people, and a Night Shift blow](design/turf-beside-c19.jpg)

*Left: TURF v45. Middle: Night Shift with the people on trial since today
(v4.105). Right: its close view of a blow. Same phone size.*

- **C has pulled ahead as Piritori's fight.** It has real bodies, a close
  camera on each blow, sound, the police, wounds that follow people home, and
  a Godot port checked over 61 recorded fights. Swapping TURF in would mean
  building all of that a second time.
- **TURF is better where C is thin.** It has shoves, stairwells and fire,
  rivals who arrive late, 12 skills, extraction and demolition jobs, and four
  rival behaviours. Those make a tactics *game*. Piritori only needs a fight.
- **TURF's weakness is the thing you care about most.** Everybody on its board
  is one still drawing that slides. That is now solvable (below).

## What happened to Option A

| When | What | Where it is now |
|---|---|---|
| 11 Sept | A (Turf) and C (3D) named as two ways to do Piritori's battle | `design/A_C_TACTICAL_DIRECTION.md` there |
| 13 Sept | Owner: *"it's Mewgenics meets Xcom"*, for both A and C | same |
| 23 Sept | Owner: *"C.19 is the main active ... A.1 should be started."* A.1 ran TURF's engine from Piritori's battle request | branch `feat/a1-turf-base`, **never merged** |
| 23 Sept | A.2 taught TURF Piritori's rules (TURF v43). Same board after all 1,054 test commands | branch `feat/a2-turf-rules`, **never merged**; TURF's half is on `main` here |
| 17-24 Oct | Owner: *"C19 is the best we have"*, *"You should be looking at C19"* | every Act I fight but the training one moved to C |
| 23 Dec | Owner: *"C19 looks awful"*, *"overhaul fights with good 3d"*. New people on trial the same day | live behind `?people=new` |
| 23 Dec | Piritori's new plan says TURF is *not* a form of that game | an **agent's proposal**, marked as unread by the owner |

So A was never lost on the merits and never formally closed. A proved the rules
could match exactly. It never got a playable page, so nobody could judge it by
eye. C won because it kept being built.

**Versions.** The hub plays TURF **v42**. `main` has v43. v44 (the session
report) and v45 (the Metal Slug look, no cardboard) are only on the branch
`claude/nano-banana-meshy-access-1vd01l`. The hub card's text still says v22.

## The three routes

| | What it takes | What you get | Verdict |
|---|---|---|---|
| **1. TURF replaces C in Piritori** | Redo police, rescue, wounds, saves and the Godot fight. Throw away today's 3D work | The same campaign with a flatter fight | No |
| **2. TURF is a mini-game inside Piritori** | Fit its saves, chapters and tone while Act I is about a quarter done | A second set of fight rules for a player to learn | Not now |
| **3. TURF is its own game, with a door later** | Animation, a boss, a run | Two games that sell each other. The same shape as Toko Move's door to Piritori | **Yes** |

Route 3 does not close route 2. The A.1/A.2 request format is the door, already
written. **Keep those two branches.**

## The animation answer

Until today the plan was hand-drawn frames, one character at a time. Two people
have a full set of poses. The other 30 have one drawing each.

Night Shift's new people run on **our own poses, written as numbers, on one
shared 24-joint skeleton**. I put four of those bodies through TURF's camera and
TURF's pixel cut:

![Frames from the probe](design/probe-frames.png)

![A blow, start to finish](design/probe-blow.gif)

- **31 frames a person**: idle, walk, swing or shot, hit, fall. The cut takes
  about a second each. No paid tool and no waiting for an artist.
- **Front and back views from the same source**, so nobody drifts between frames.
- **It can be exaggerated.** Heads and hands here are 40% bigger than the
  bodies. Metal Slug's snap comes from pushing poses, and here a pose is a
  number we can push.

What it does **not** solve yet, plainly:

- Faces are nearly blank at this size.
- Dark clothes lose their inside lines.
- The poses are realistic, not yet cartoon-strong. Feet float a little.
- **There are ten bodies and they are not your 26 characters.** This is the
  one real art decision; see question 2.

Codex or an artist then *finishes* frames (eyes, trims, highlights) instead of
inventing them. `CODEX_BRIEF.md` (done: `art-request/`) should be rewritten that way before anybody
starts on it.

Run it again: `turf/tools/body-probe/run.cjs`.

## The steps

Each step ends with you playing it on your phone. The next does not start
until you have.

**0. Put what exists on the hub.** v44 and v45, and a card that tells the truth.

**1. One fight that moves.** Only The Yard, only the people in it.
- Every action has a wind-up, a contact frame and a recovery. The hit-stop, the
  shake and the sound land *on the contact frame*; `impact.js` already has them.
- People run instead of slide, recoil the way they were shoved, and stay where
  they fell.
- Pushed poses: big anticipation, a smear on the swing, squash on landing.
- A short push-in on a kill. Never on every blow; a turn has many.
- The phone view opens with every rival in frame. Today some start off the
  right edge.
- A switch between old and new, so you can compare the same fight.
- **Done when you say it feels good. If it does not, stop here** and give
  TURF's rules to Piritori instead.

**2. The street breaks.** *(In since v48.)* Bins burst, benches splinter, cover wears out. A body
shoved into a thing breaks it. Weapons differ in *how they move people*, not
only in damage.

**3. A boss with a rule.** Somebody who changes the board each round, announced
a turn ahead like everything else in TURF.

**4. A night.** A map of blocks with forks, a pick after each fight, a boss at
the end, about half an hour. Lose and you start another night.

**5. The whole cast and the finish.** Every character moving, three districts,
music, a proper opening, Finnish and Japanese. Then the door to Piritori.

The order is deliberate: a map before the fight feels good is a menu in front
of the same fight.

**What makes it like Metal Slug Tactics:** chunky pixel people, movement that
pays (already in as momentum), many weak rivals, bosses, a branching run.
**What stays TURF's own:** you always see what rivals will do, and a shove into
a stairwell beats a gun. Sync attacks were built, measured and cut in v24; they
stay out.

## What Piritori gets either way

Its list already asks for these, and TURF has built and measured them:

| Piritori's list | From TURF |
|---|---|
| #24 rivals who arrive late | Splitting the same group over time made the hardest fight fairer (27% to 32% won). *Adding* late rivals took it to 0% |
| #25 push somebody, break cover | Shoves and deadly tiles work today. Breaking cover is in since v48 |
| #9 careful fighting should pay | Momentum pays for moving. It is a proposal in A.2, waiting for an answer |

## Questions for the owner

1. **Its own game, with Piritori keeping Night Shift?** Recommended: yes.
2. **Who is in it?** Your 26 characters, or Night Shift's ten bodies?
   Recommended: the ten for step 1, to judge the *movement*. Then your 26, built
   on the same skeleton.
3. **How far from real?** Realistic like Night Shift, or big heads and hands
   like Metal Slug? Recommended: Metal Slug, or the two games look alike.
4. **Put v44 and v45 on the hub now?**

A bit of history that would help: **what did you like most in TURF when you
played it?** No playthrough of it is written down anywhere.

## What was checked

- Read: Piritori's rulings, roadmap, to-do list and releases to v4.107; both
  Option A branches; TURF's own log and parity list.
- Played by script at phone size: TURF v45, and Night Shift with old and new
  people. Pictures above are from those runs.
- Not checked: how either feels on a real phone; frame rate; sound by ear.
- Quoted, not re-run today: the A.1/A.2 parity numbers, and TURF's win rates.
