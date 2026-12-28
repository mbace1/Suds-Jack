# Flowsnow 2.0 — "Bring the light down"

The design, written 2026-12-28 for the owner to approve, change or drop. The
slice at `two/`, 1,170 m and about a minute, now plays the whole story below once.
Nothing here is live.

## In one sentence

The village at the foot of the mountain is dark. You ride down through one
evening, the lanterns on the way follow you, and every one you bring home
lights a window.

## One string, three jobs

Everything hangs on the lanterns you carry, and you can see all of it without
reading a number:

- **Score.** Each one lights a window.
- **Sight.** After the sun goes, you see as far as the light you brought.
- **Life.** A fall shakes two loose; the avalanche takes them from the back.
  Lose them all and you ride on in the dark. There is no game over.

## The run, as a story

Gold (learn the rhythm), the split (choose your snow), the leap (take off at
sunset, land at night), **the slide (your landing sets the avalanche off)**, the
dark (ride by what you saved), home (the windows light). The slide and the dark
were built on 2026-12-28, after the owner said go.

## What was wrong with 1.0

Measured on v8, the live game, before anything was designed:

- **Hands off finishes in 107 s, a good line in 131 s.** The mountain rides
  itself, and playing well makes you slower.
- **Twelve airs in a run and one of them longer than half a second.** v9's trick
  names had nowhere to be used.
- **The same ground everywhere.** Five chapters change the numbers; there is
  never a choice between two ways down.
- **The ending is a scoreboard.** The lanterns climb into the sky and are gone.

## The five ideas

1. **Pump the mountain.** One new verb, and the only one: *press*. Press in a
   hollow and the legs drive you out of it; let go and they fold, so you stay
   low over the top. Right timing is speed, wrong timing is a brake. The first
   lanterns hang in the hollows, so taking a lantern *is* the timing lesson.
   Holding through a kicker is a bigger jump. In the air the same button is a
   grab. **Good hands must beat no hands**, and that is a test, not a hope.
2. **Three lines, one mountain.** The way down splits and rejoins. The lantern
   line is rhythm. The ridge is rollers and air. The deep line is powder. All
   three finish within a few seconds of each other, so the choice is taste, and
   each one can carry a full string of lanterns.
3. **Three jumps you remember.** Fixed places, over two seconds of air, seen
   from far off, with lanterns hung where you will fly. This is where tricks go.
4. **Arrive.** The last lantern you carry goes to a window. How many are lit is
   the score: you see it, you do not read it. It stays lit next time.
5. **The mountain lets go.** Landing the leap sets off an avalanche: you hear it,
   the trees ahead start to shake, and you stay in front with the rhythm the
   first hill taught you. It eats the string from the back, and lanterns hang off
   the fast line, so every one is a decision. Then it stops, and the dark begins.

## The look

- **Snow that moves.** The ground near the board is drawn from 15 cm up and the
  snow is really displaced: a trench, a thrown-up bank, lumps in it, lit as
  geometry. In 1.0 the ground is 2.4 m between points and the groove is a ribbon
  laid on top.
- **The light does the work.** A low red sun with long shadows of every tree and
  of the rider, turning over the run into a night lit only by what you carry.
  Lanterns light the snow, the trees and the rider.
- **A person.** Knees that bend with the press, a coat of real cloth, weight that
  arrives a moment late. The rider is how you read your own timing.
- **Weather by chapter** (full game): clear summit, ground blizzard on the
  glacier, red evening, lantern night.

## The sound

The ride is the instrument: a low drum when a press lands right, a note per
lantern in a scale that follows the light down, silence in the air, all of it
back on the landing.

## After the first run

A ghost of your best run, drawn as a string of light. One mountain a day, the
same for everybody. The village keeps its windows. And **send your light**: a run
packed into a link, so a friend can race your string with no account and no
server.

## Left out on purpose

Combo meters, currencies, unlock shops, online boards, a trick list to learn.

## The order

1. One Flowsnow (v10, done, on the branch).
2. The slice (`two/`, done): pumping, one split with two of the three lines, one
   big jump, the village, the new snow and light.
3. The owner plays it on a phone and says go, change or stop.
4. The slide and the dark (done, in the slice). Ridden well you keep about 28 of
   40 lanterns, ridden badly about 13, and nobody is left with none.
5. The whole mountain: all three lines, three jumps, the weather.
6. The ghost, the link and the daily mountain.

## What could sink it

- **Frame rate on a real phone.** The new snow is a grid drawn on the GPU. It is
  built to a budget and has a low setting, and no session here can measure a
  phone. This is the first thing the slice is for.
- **Whether pumping can be felt without being taught.** The tests can prove that
  timing pays. They cannot prove that a thumb finds it.

## Three ways it could look (2026-12-28), for the owner to choose between

The owner on the finished slice: *"Still looks like 1.0."* It did: same seat, same small
red coat, same cones, same orange-to-purple sky. So the look is up for a decision before
the whole mountain is built. Each candidate is the real game, ridden, behind a parameter;
without it not one pixel changes. `node flowsnow/two/test/looks.cjs` checks that they run.

- `?look=ink` - **paper and ink.** Five inks, no shading: the hill's shape is drawn with
  level lines, which gather where it steepens, so a hollow can be read before you reach it.
- `?look=vast` - **huge and lonely.** The seat is 37 m back. Stone lanterns 140 to 760 m
  tall stand in the valley, all out but one: a thing to light with what you carry.
- `?look=close` - **close and physical.** 1.75 m behind the board, on the clean side of the
  turn. Woven coat, pack, paper lanterns, lumps of snow, wet glass.

Known and not done, because these are for choosing: the slide's wall keeps its old paint
in all three; in `vast` a tree can stand between you and the seat, and the far end of the
valley is bare at night; `vast` and `close` draw more than twice the triangles of the
slice, and nobody has measured any of it on a phone.
