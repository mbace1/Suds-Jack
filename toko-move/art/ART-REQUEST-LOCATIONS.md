# Toko Move: art order, locations and boxes (2026-12-27)

The owner, on v5.2:

> *"The art and screens look great, so does the UI. There was meant to be a location screen that
> shows a generic tramstop with a visible landmark from that location to show that you're in a
> different spot."*
>
> *"It's a mystery box delivery, parcels if you will."* · *"It's also a lot about what can happen
> while traveling the city, sometimes the recipients give things or tell you more."*

Work in this order. Part 1 matters most, and each finished picture can go in on its own.

## The look

Match the approved tram picture: `art/sunny-new-locations/masters/tram-master.png`, and
`art/approved-exteriors/CONTACT-APPROVED.png` for the rest.

- Flat graphic shapes with fine detail, thin dark window lines, soft edges on trees. Cream, navy,
  ochre, sage and brick red. No outlines round everything, no 3D look, no photo texture.
- Sunny day, light from the upper left. No rain.
- **No text, numbers or logos anywhere.** The game draws the signs.
- Only the courier has the cyan Toko face. Nobody else ever does.
- Helsinki should be recognisable. Look at real photos, but don't copy one.

## Part 1: 23 landmarks (first)

One tram stop for the whole city, and the place's landmark standing big behind it. **The stop is
done. Only paint the landmark.**

- `location-request/template/GUIDE.png` shows where it goes, `PLACEMENT-TODAY.png` shows all 23
  with the simple stand-ins the game uses until yours arrive.
- To check a picture, stack three layers: `stop-behind-day.png`, your landmark, `stop-front-day.png`.

**Each file:** `location-request/landmarks/<id>.png`, 1024 × 1024, transparent, already in position.

- Everything stays inside the box **x 150–600, y 20–446**, and nothing is cut off at the top or sides.
- It stands on the line **y 436**. The wall hides its foot, so the lowest part can be plain.
- Seen from the same raised three-quarter angle as the street.
- One clear shape you know at a glance on a phone, where it is about 4 cm wide. A few trees or
  small houses at its foot are fine. No sky, no people, no trams.

| id | what stands there |
|---|---|
| `rautatientori` | the Central Station: granite, the clock tower with its green top, the big arched door |
| `senaatintori` | the white cathedral, green domes, the wide steps |
| `kallionkirkko` | Kallio Church: one tall grey granite tower |
| `hakaniemi` | the red-brick market hall |
| `kamppi` | the Chapel of Silence: a round, curved wooden bowl |
| `lasipalatsi` | the low white functionalist Lasipalatsi, its tall chimney, the round Amos Rex skylight domes |
| `ooppera` | the white Opera House, with the bay's reeds at its foot |
| `kauppatori` | the market square: orange tents, pale Empire-style facades, a bit of quay |
| `katajanokka` | Uspenski Cathedral: red brick, green roofs, gold onion domes, on its rock |
| `olympiaterminaali` | the pale 1950s harbour terminal and a white ferry |
| `lansiterminaali` | the modern West Harbour terminal and a very tall white cruise ferry |
| `eira` | Jugend villas: a round turret, steep roofs, soft pastel walls |
| `hietalahti` | the shipyard cranes over a ship's hull |
| `ruoholahti` | the Cable Factory: a long pale brick factory, its chimney, the canal |
| `sornainen` | the Suvilahti gasometers: a round brick one and an open steel frame |
| `kalasatama` | the very tall Redi towers over the metro bridge |
| `pasila` | the dark towers and glass front by Pasila station |
| `messukeskus` | the exhibition hall and its row of plain coloured flags |
| `meilahti` | the white hospital towers among trees |
| `kapyla` | Puu-Käpylä: wooden houses in red, ochre and green, with apple trees |
| `arabia` | the red-brick Arabia factory and its chimney |
| `kruunuvuori` | the long new bridge with its one tall pylon and its cables, over water |
| `laajasalo` | pines on grey rock by the sea, low flats behind |

**Then the same 23 at night**, as `<id>-night.png`: a dark blue shape against the dark sky, with a
few warm lit windows, street light from below left. Check them with the `-night` templates.

## Part 2: people who open the door (12)

Every delivery ends with somebody taking the box. They open it, and give you something or tell you
something. `location-request/people/<id>.png`, 1024 × 1024, transparent, one person from the knees
up, facing left, holding a plain brown box. Then the same person as `<id>-open.png`: the box is
open, and they react.

`pensioner` (woman, 70s, cardigan) · `docker` · `student` · `new-parent` (baby in a sling) ·
`shopkeeper` (apron) · `nurse` · `musician` (accordion on the back) · `office` (tie, no shoes) ·
`grandfather` (sauna towel, hat) · `teenager` · `artist` (paint on the hands) · `twins` (two people, one box)

Ordinary Helsinki people of different ages, sizes and backgrounds.

## Part 3: the boxes (8)

What you choose between. `location-request/boxes/<id>.png`, 512 × 512, transparent, seen from the
same raised angle. You should guess something about each one, but never see inside.

`flat` · `small` (too much tape) · `heavy` (sagging corners, rope) · `fragile` (plain red bands,
one dent) · `long` · `round` (a hat box) · `airholes` · `night` (black tape, a dark damp corner)

## Part 4: things that happen on the way (8)

Full pictures, 1024 × 1024, with the important part inside the middle 576 px so both phone and
wide screens work. `location-request/city/<id>.png`. The courier is in each, with the box.

`choir` (a men's choir fills the tram) · `gull` (a gull on the box) · `dog-seat` (a big dog has your
seat) · `inspectors` (two ticket inspectors at the door) · `shortcut` (somebody points through a
courtyard) · `accordion` (a busker outside the market hall) · `stairs` (helping carry a pram) ·
`swap` (someone else holding exactly the same box)

## Not wanted

- Food deliveries. Those belong to another mode, later.
- Painted rain, or dark versions of the sunny pictures.

## Handing in

Commit to this pull request. For each part add a `CONTACT.png` showing everything, and for Part 1
show each landmark **in the template**, not on white. The owner approves here, and then the game
takes the files by name.
