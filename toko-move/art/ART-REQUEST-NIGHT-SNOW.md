# Toko Move: the same places at night, then in the snow (2026-12-28)

**48 pictures: 24 at night first, then 24 in the snow.** They are the 23 places and the walk, all of them
in the game already by day (`location-request/DAY-MASTERS.jpg` shows them, numbered).

Why: at night and in the snow the game still shows one shared street for every place. So at night the
Senate Square, the station and Lasipalatsi look the same.

## The one rule: start from the day picture, and move nothing

Take the finished day picture and change **the light** (night) or **the ground and the weather** (snow).
Same camera, same buildings, same people in the same poses, same size: 1024 × 1024.
The clothes stay too, except what the snow part adds. The
game already knows where the courier's face is in each one, and it will use the same numbers.

- **Don't just darken it.** That was tried and refused. Paint the light again: where the lamps are, what
  they reach, and what they don't.
- The courier's cyan face stays exactly as it is by day: same colour, not dimmed, not glowing.
- No new text, numbers or logos. No rain and no falling snow: the game draws those on top.

The day pictures: `location-request/places/<id>.png` and `location-request/walk.png`. Three are older:
`rautatientori`, `ruoholahti` and `kalasatama` are `sunny-city-arrivals/masters/station-master.png`,
`canal-master.png` and `kalasatama-master.png`.

---

# First: NIGHT (24 pictures)

Save as `location-request/night/<id>.png`. The look to match is `location-request/NIGHT-LOOK.jpg`, the
game's own night title picture.

- After eleven, and dark: deep blue sky, dark buildings, only a few windows lit.
- **One or two pools of warm lamp light.** The courier, the box and the person at the door stand in one.
- The landmark must still be easy to recognise, by its shape against the sky or by its own lights. Look
  at real night photos of the place, and add them to `location-request/SOURCES.md`.
- The day's crowds are gone. Market stalls and parasols are packed away.
- The ground is dry, or just damp enough to mirror a lamp.

**One small odd thing in each picture.** The night is about secrets: a bit creepy, a bit funny, always
believable. It is small and in the background, so you might only see it the second time. Never blood,
weapons, drugs, police or a body. If one doesn't work in the picture, leave it out and say so.

Paint in this order: it is how often each one comes up at night. The first three are done and
approved (2026-12-28), and they are in the game. **Go on with the other 21, all of them.**

| | id | where the light comes from | the odd thing |
|---|---|---|---|
| 1 | `rautatientori` | the round lamps the stone men hold, and the doors | one of the lamps is out |
| 2 | `ruoholahti` | Riikka's open shop door, mirrored in the black canal | the water mirrors one lit window more than the house has |
| 3 | `senaatintori` | the lamps round the statue, and the cathedral lit softly from below | a gull stands on the statue's head, looking straight at you |
| | ***approved by the owner, 2026-12-28.** Go on with 4 to 24* | | |
| 4 | `walk` | two street lamps, with the courier between them | the courier has two shadows, and one is a bit too long |
| 5 | `lasipalatsi` | the round skylights glow from underneath, like eyes | somebody's shadow inside one of them |
| 6 | `kamppi` | one lamp, and a thin line of light round the chapel's door | the door is open by a hand's width |
| 7 | `sornainen` | one work lamp at the foot of the steel frame | Urho is steaming, straight from a sauna. There is no sauna |
| 8 | `kallionkirkko` | street lamps up the hill, the tower a dark shape | one small lit window, very high up in the tower |
| 9 | `arabia` | a lamp on the brick wall, and one lit factory window | cups on that window sill, all with their handles the same way except one |
| 10 | `hakaniemi` | the street lamp, and the lit tram | the tram has one passenger, fast asleep |
| 11 | `hietalahti` | one lamp over the empty square | a fur coat still hanging on its rail, all alone |
| 12 | `kapyla` | a porch lamp and one kitchen window | a curtain held aside |
| 13 | `kruunuvuori` | the bridge's own lamps, in a long line out over the sea | one lamp is out, and somebody stands under it |
| 14 | `olympiaterminaali` | the ship's rows of lit windows, and a quay lamp | one suitcase, standing by itself |
| 15 | `laajasalo` | the lamps along the tram line | a hare on the path, watching |
| 16 | `kauppatori` | the quay lamps and the boat's cabin | a picnic cool box on the quay, and nobody near it |
| 17 | `kalasatama` | the train's headlights, the signal and one platform lamp | the man still has his back to you |
| 18 | `eira` | a wall lamp, and one window in the tower | the car's lights are on, and nobody is in it |
| 19 | `ooppera` | the opera's glow across the water, and the path's lamp | a red theatre seat on the grass, facing the water |
| 20 | `messukeskus` | the big round hall, lit and empty | a shop dummy behind the glass, waving |
| 21 | `katajanokka` | the path's lamps, a little gold on the domes | a cat on the bench, sitting like a person |
| 22 | `pasila` | the lights under the white roofs | the lit office windows are all on one floor |
| 23 | `lansiterminaali` | the lit, empty terminal hall | a box just like yours, alone in the middle of the hall |
| 24 | `meilahti` | the hospital's cold lit windows, and one warm lamp | an empty wheelchair under the lamp |

---

# Then: SNOW (24 pictures), by day

Start these when the owner has said yes to the whole night set. Save as `location-request/snow/<id>.png`. Match only
the colours of `location-request/SNOW-LOOK.jpg`, the game's own street in the snow. Its trees and its
snow are a quick recolour: yours are painted properly.

- A quiet winter day: pale sky, soft light, hardly any shadows. Everything a little cooler, but the
  landmark keeps its own colour.
- Snow on the ground, the roofs, the railings and the statues. Trodden paths where people walk, and
  the rails swept clean.
- No leaves and no flowers: bare branches with snow on them, and empty planters with a white cap.
- Ice along the edges of the sea, the bay and the canal.
- The courier stays the same. Everybody else is dressed for it: the same person and the same clothes,
  with a hat, a scarf or gloves. Jari's baby gets a warm hat. Kaarlo puts a coat on over the apron.
  Seppo still has no shoes, only thicker socks. **Urho is still in his towel**, steaming, and perfectly
  happy.

Order, by how often they come up: `kamppi`, `rautatientori`, `hakaniemi`, **then stop for the owner's
yes.** Then `walk`, `senaatintori`, `sornainen`, `kalasatama`, `kallionkirkko`, `kruunuvuori`,
`ruoholahti`, `kapyla`, `lasipalatsi`, `laajasalo`, `hietalahti`, `eira`, `arabia`, `katajanokka`,
`ooppera`, `kauppatori`, `olympiaterminaali`, `messukeskus`, `lansiterminaali`, `pasila`, `meilahti`.

---

# Any time: TWO HEADS

The game now shows a small round face beside the words when somebody speaks (`js/play.js`). Ten of the twelve
are cut from `location-request/PEOPLE.png`. Two have none, and show a letter instead:

- `location-request/heads/shopkeeper.png`: **Riikka**, who sells flowers. The same woman as in the canal
  doorway: brown hair tied back, blue shirt, green apron. Pleased with herself.
- `location-request/heads/teenager.png`: **Nella**, sixteen, headphones round her neck, looking at your phone
  over your shoulder. Not impressed yet.

Each 1024 × 1024, one person, head and shoulders, the same drawing, light and flat cream background as
`PEOPLE.png`, looking a little to the side. The whole head sits inside a circle in the middle, and it still
reads at 56 px. No words, no logo.

---

## Check each picture before you hand it in

1. Lay it over the day picture. The courier's face, the box and the person have not moved.
2. Shrink it to 200 px wide. You can still see the courier, the box, the person and which place it is.
3. Cut out the middle 576 px, as a phone does, and cover the bottom third, as the card does. It still
   works. Two are cut further right, so that the person is in it: `rautatientori` from x 340 and
   `ruoholahti` from x 400.

## Handing in

Commit to this pull request, with `CONTACT-NIGHT.png` and later `CONTACT-SNOW.png`: every picture as a
phone crop, beside its day version. The owner approves here, and then the game takes the files by name.

*The older night request (`ART-REQUEST-v3.18.md` §8, pull request #633) is for other scenes. This one
comes first.*
