# PAJATSO — roadmap

Owner, 2026-09-26, after v1 (then called Pachi Pit) from the hub on a phone:
*"Boring, the mobile view should be much closer. Not told many features in the
game."* Then, choosing the Pajatso direction: *"make it Pajatso, change name.
Start with regular Pajatso, then add a roguelike mode and tons of Pachinko like
features."*

That is the order, and this file keeps it.

## The owner's answers, 2026-09-27

Eight short questions, eight answers — this file is ordered by them:

1. **Photos of a real one** — sent: a Finnish 1 mk machine (v3 is built on them).
2. **Kuoppa** — *"Kuoppa is roguelike."* It stays the roguelike mode.
3. **Language** — fi / en / ja (v3).
4. **Coins** — *"that or more"*: 30 mk a session (v3).
5. **Jackpot** — *"B, maybe C (different per mode)"*: bigger and rarer in the
   base game (v3: 7:00 plus the middle of the pot); possibly progressive in
   the roguelike.
6. **The run** — keep KUOPPA's debt-and-deadline shape.
7. **Pachinko parts** — *"all in order, but only the special mode, not base"*:
   the list in §3, in that order, and never on the base machine.
8. **Setting** — a Kallio bar (v3).

## 00. COIN SLAYER: "2.0", a run of five vaults, on the branch, NOT deployed

Owner, 2026-12-24: *"Pitch 2.0 where pajatso transforms into ultra cool pachinko
or a room like clover pit (not as sad) … multiple minigames … tons of interesting
jackpot games and flair"*, then *"Yes"*, *"And trailer"*, then *"Change the
name. No Finnish or bars needed. Coin slayer or something"*. It was KOKO BAARI
until that last line; only the storage keys (`pajatso.koko.*`) still say so.

**The look**: a vault under a dungeon: violet stone, alcoves of gold, chests and
skulls, neon SLAY / sword / skull-coin / Toko, two horns on the machine, and a
crowd holding up blades and won coins. The machine is still `classic/view.js`
painted by `classic/art.js`, both byte-identical to the live game: `reworded()`
in `js/slayer/art.js` swaps the painted words while they are being painted. The
page is English whatever the browser speaks.

**The idea under test: jackpots that set each other off.** `coinslayer.html`,
`js/slayer/`, about a minute end to end:

1. **Charge**: the bare old machine in the dark. A coin charges it one, a coin
   that pays charges it two, five wakes it.
2. **It opens**: blackout, the painted dome parts, nails punch out, the crown,
   wings and mirror ball arrive. The pot becomes the hopper.
3. **Fever**, 22 s: the lever steers a stream of balls. START in the middle
   raises the multiplier to x8; the flap on the right pays often.
4. **Pour**: what was won drops into a coin pusher. You slide the chute, bang the
   machine three times, and keep what goes over the edge.
5. **Toko's token** over the edge is the **avalanche**: everything comes down at
   the fever's multiplier, and tapping throws in more.

Measured by a bot: 55-57 s, not counting a person's thinking; aiming for START pays about
6,700 against 1,400 for leaning on the lever. The sweet spot is near 0.3 and is
narrow on purpose (0.1 never finds it).

`run.js` is pure rules; `SlayerView` subclasses the classic `View`; `sound.js` is
timed so the same kit plays live and renders offline; `show.js` is the one place
events become light and noise. **The trailer is the game**: `film.js` is an edit
list over one bot run, `test/film.cjs` renders it. Gates: `test/slayer.mjs` and
`test/slayer.cjs`.

**The run (2026-12-28, "Continue")**: five vaults, one machine in each
(`js/slayer/vault.js`, pure, saved as five numbers whenever a door is passed).
What a machine pays goes in the bank; the bank pays the door (2,000 / 8,000 /
18,000 / 36,000 / 90,000); what is left carries over; short means the run is
over. Each vault dyes the machine and opens into **its own pachinko board**
(below). Behind a door you take **one relic of three**, from twelve, and a relic
only ever changes a number the machine already had. After an avalanche
**Toko's wheel** comes down: a tap brakes it, the brake wanders by about a slice,
it multiplies the haul by 1 (a skull), 1.5, 2, 3 or 5 and never takes any away.
The HUD counts down what the door still wants while you win.

**The boards** (`js/slayer/boards.js`; owner, 2026-12-28: *"Yes, start on the
pachinko boards, not sure about keeping the wheel yet"*). The lever is the same,
the question is not, and the aim that opened the last door is wrong for the next:

| vault | board | the question |
|---|---|---|
| 1 | `old` | a soft pull finds START in the middle |
| 2 | `ribs` | START far right, the flap far left |
| 3 | `well` | START at the bottom of a well, the 20 on its far rim |
| 4 | `cart` | START rides a track: aim where it will be in two seconds |
| 5 | `hoard` | two STARTs (the left one rare), the 20 in the middle, coins double |

They keep the machine's rail, lane and thirteen columns and are otherwise their
own layouts, built without touching `js/classic`. `node pajatso/test/boards.mjs
[board]` sweeps the lever and names where coins stand still. Lessons: a slide
that stops short of the wall traps a coin behind it, so slides run THROUGH the
wall; a cup and a START closer than a coin is a jam; a stream held on the roof of
the cart's screen ran straight into the flap and out-earned following the cart,
until a post stood in the way; the cart rides at an even speed because a sine
dwells at its ends, where a parked stream could wait for it.

**The wheel is undecided**, so the pause menu has a switch (from the next new
run, kept in `pajatso.koko.wheel`). Without it doors ask 0.55 and its two relics
are not offered.

Prices are measured (`node pajatso/test/vaults.mjs sharp|casual|heavy|still
[runs] [free] [nowheel] [from=N]`): reading each board well opens all five 19
times in 20; a wandering aim 2 in 24 and mostly falls at door 4; holding vault
one's aim all the way 0 in 12. Without the wheel: 16 in 16, and 0 in 24.
`new Slayer({ seed })` with no rules is the machine as it
was, coin for coin, and the trailer depends on that.

**Three games and no others** (owner, 2026-12-28: *"No fruit machines mentioned
in the plans.. it was pachinko, pajatso, and coin game"*): Pajatso, pachinko, the
coin pusher. Variety between vaults comes from those three, never from a fourth
kind of machine.

Open: English only; whether the wheel stays; the Pajatso opening and the coin
pusher are still the same in every vault. Frame rate on a real phone is unmeasured: the page drops
sharpness, then the glow, when frames run long (`?q=low` / `?q=high` pin it).

## 0. VALOMERKKI: the first slice, on the branch, NOT deployed

Owner, 2026-12-24, asked how to make the best version of this: *"Clover pit"*,
then *"Show"*. So: CloverPit's run on the bare Pajatso, in one bar after closing.
`valomerkki.html`, `js/valo/` (`data` numbers, `run` rules, `view` the room,
`art` paint, `main` page). English only until the shape is agreed; nothing links
to it. The base machine, KUOPPA and the old pit are unchanged.

- **Money is the score.** A coin costs a markka; the TAB (45 / 80 / 140) is due
  after three rounds; the till pays 10% a round and never gives money back.
- **Every round opens on a choice**: 14 coins and 1 ticket, or 7 and 3 tickets.
- **The lever is a skill**: wobble 1.5 against the base machine's 5.
- **Every stack pays**: each belongs to the nearest paying window, with a tag
  saying what is under it. A miss feeds the next win.
- **Four walls**: till, machine, shelf (14 charms), door (locks, Toko's phone).
- **TOKO'S COIN** (owner: *"Yes, add the nasty surprise next"*): the house's 666.
  Some rounds (50 / 75 / 100% by lock) one coin of the hand is his, and shows
  itself only when it is next. In a paying window it takes what you won this
  round and have not banked; miss and he pays a ticket. The till shuts while it
  is in the slot, so banking (a coin of the hand, mid-round) has to come BEFORE.
  A tilt counts as caught. At this spring a random pull is caught 43% of the
  time, the worst spot 76%, the safest (about 95% power) 21%.

Bots (`test/valorun.mjs 200`), locks 1/2/3 opened: random 67/6/0%, aims without
charms 92/34/0, charms without aim 81/46/19, both 98/90/58, both but never
learned to miss his coin 97/72/29, both and banks mid-round 99/96/66.
Gates: `test/valo.mjs` (46), `test/valo.cjs` (16).

Open: is it tense for a PERSON; locks 4 to 8; fi / ja; the left R, which the
guide's tip covers, still never catches a coin.

## 1. Regular Pajatso — v3, SHIPPED

The base machine is `index.html` (`js/classic/`), and since v3 it is the
photograph's: a row of windows across the top (R · 1:00 · 1:50 · 7:00 …), the
pot stacked in columns behind the glass, the POTTI opening its middle three, a
teak case on an orange bar wall. 30 mk, one coin at a time, fi / en / ja.
**It gets no pachinko parts** (answer 7); what changes here is the machine
itself — the look, the numbers, the feel of the lever.

Open, in the owner's hands next:
- **Does it feel like the one in the photo?** The windows, the pot and the case
  are drawn from two pictures; anything that reads wrong is a picture away
  from being right.
- **Does 30 mk last?** The machine pays back ~0.97 a markka with the pot left
  to run; `node pajatso/test/face.mjs` is where to look before moving a number.

## 2. The roguelike mode — KUOPPA, v5: Balatro's shape on the Pajatso

A round is a hand scored CHIPS × MULT; the ante is ×10 a lock and falls due
on the third round, which carries a twist (CloverPit's deadline, Balatro's
boss blind); jokers bend the score, charms the machine, plates raise levels;
the parts arrive one per lock as their pachinko selves. `VERSIONS.md` v5.

Open, in the owner's hands next:
- **Is ×10 right?** A bot that buys well wins 6%; a person should do better.
  `ANTE_X` is one number in `js/kuoppa/data.js`.
- **More jokers that talk to the parts** — the strongest runs are the ones
  where a joker and a part meet (Tulip Painter on tulips, Fever Dream in
  大当たり). Every part could have two or three.
- **The old pit's systems not yet ported**: the phone's deals (with Toko on
  the line now), the bandit.

## 3. The pachinko parts — the roguelike only, in the owner's order — v5

Heso & LCD (yakumono, warp, stage) → tulips → attacker → windmills → 確変 &
the electric tulip → ×3. Next for the parts: REACH presentations with more
theatre (a 3D stage the coin rolls on, the screen reacting), a second
yakumono gimmick, a V-zone.

## Still true from the v1 list

- Teach on the first time it happens, not in a menu — v2 does this for the
  classic machine; KUOPPA still does not.
- KUOPPA's phone view is v1's: far away. It is not being tuned further, since
  the mode is being rebuilt on the Pajatso face.
