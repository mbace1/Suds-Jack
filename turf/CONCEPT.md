# TURF: where the concept goes next

> **2026-12-30: the setting is now 90s New York and the hook is passing people
> on. See `NEXT_TEN.md`.** Habits and Play / Call / Watch below are built and stay.

**Proposed 2026-12-29. The owner has not approved it.** Asked for: *"expand on the
turf concept ... closer to another Tactics game ... re think the theme, could be
different cities globally, could be scifi ... unique hooks. Roguelike sessions and
fun. Some Perma progression. Easy of access and layers with auto battle"*.

## The pitch

**Your crew learns to fight by watching you. When you win a city, they stay and
hold it, and one day you have to beat them.**

A run is one night in one city, 20 to 30 minutes. You can let the crew fight on
their own, or stop them at any moment and take over. What you do by hand, they
can learn.

## Three hooks, and they are one loop

**1. They pick up your habits.** After a fight the game offers a habit it saw you
use: *"Reed saw you shove people down stairs. Teach it?"* A habit is one plain
sentence, **when this, do that**: "When a rival stands by a drop, shove them."
Each person holds three, in order, and the first that applies is what they do. No
machine learning: a fixed list of patterns the game knows how to spot.

**2. Take over whenever you like.** Three ways to play, switched with one button,
in the middle of a turn if you want:

| | You do | For |
|---|---|---|
| **Watch** | nothing: they follow their habits | easy blocks, new players, one hand on a bus |
| **Call** | one shout a round: push, hold, get out, get that one | most fights |
| **Play** | every move, as today | bosses, and fights going wrong |

TURF already shows every move before it happens, so watching is never a mystery:
you see what they are about to do and can stop it. Watching pays the same as
playing. It is only ever as good as what you taught.

**3. Your old crew is the boss.** Beat a city and that crew retires there, with
its habits. A later run meets them at the end of that city's night, fighting the
way you taught them. You know their weakness because you gave it to them. Later,
a crew can be a short code you send to a friend.

## The theme: one city a night, all over the world

The people stay who they are: the 26 street characters. The city changes, and
**each city has one big thing that moves**, announced a round ahead like
everything else. It is a place's streets and weather, never a joke about who
lives there.

| City | What moves | What it does to a fight |
|---|---|---|
| **Helsinki, Kallio** | the tram | crosses the board on its rails; do not be on them, or shove somebody onto them |
| **Naples** | washing lines and scooters | cover that drops, and a scooter that drags whoever it catches |
| **Osaka** | the crowd at a crossing | on green it fills the street and carries everybody along |
| **Rio** | the hill | every shove downhill goes further |
| **Venice** | the water | rises a row at a time; wet and electric do not mix |
| **Hong Kong** | roofs and signs | long drops, and signs that fall |

**Why not sci-fi:** all 26 people would have to be drawn again, and drawings are
the slowest thing we have. A new city is one more 3D street from
`tools/city/build.py`, plus one rule. Sci-fi fits later as the last stop: the same
streets after something has gone wrong with them.

## What comes from which game

| Game | Taken | Left behind |
|---|---|---|
| **Metal Slug Tactics** | short fights, moving pays, big bosses | sync attacks: built, measured and cut in v24 |
| **Final Fantasy Tactics** | jobs, as jackets anybody can wear | hours of grinding |
| **Ogre Battle** | crews that fight by themselves on your orders | armies to manage |
| **XCOM** | a home between nights, and people you can lose | missing a 95% shot: TURF shows the odds and the answer |
| **Mewgenics** | odd people, bad habits, wild combinations | |

It stays nearest to Metal Slug Tactics in a fight and Mewgenics around it. The
habits are what neither has.

## A run

1. Pick a city and three people.
2. A map with forks: five stops, then the boss. Fights, a doctor, somebody
   selling, somebody asking a favour.
3. After a fight, one of three: a habit, a jacket or a thing.
4. Going down leaves a scar. A second time the same night is final.
5. Win, and they hold the city. Lose, and whoever is left limps home.

## What you keep

**Choices, never bigger numbers.** A tenth run should be wider, not easier.

- **The notebook:** every habit you have ever taught, ready to teach again.
- **Jackets and cities**, opened by doing something in particular.
- **The block:** a home with a few rooms that open one at a time.
- **People:** survivors come back, with their scars. A retired one teaches a
  newcomer one good habit and one bad.

## The risks, and how each is tested

- **Watching could be boring, or win everything.** An untaught crew is the simple
  bot we already measure, which wins 23% to 78% of today's fights. A taught crew
  has to do clearly better, and a boss has to beat it unless you step in.
- **Teaching could be fiddly.** Three habits a person, one offered at a time, and
  never a screen full of rules.
- **Old crews need several wins before they appear.** The first city's boss is a
  crew we wrote, so the idea is met on night one.
- **Drawings are slow.** Steps 1 to 3 need no new people.

## The order

1. **Habits, in The Yard only.** Watch / Call / Play, six habits, one offered
   after the fight. *Stop here if watching your own crew is not fun.*
2. **One full night in Kallio**, with the tram, the map, scars and a boss.
3. **The old crew comes back** as that boss.
4. **A second city**, to prove one can be added cheaply.
5. **The block**, jackets, and more of everything.

This changes `COMPLETE_PLAN.md` in one way: habits go in before the full night.
