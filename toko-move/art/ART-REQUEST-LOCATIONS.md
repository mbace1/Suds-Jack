# Toko Move: the art the game needs (2026-12-28)

The game was planned first, and this list comes from it. **28 pictures in all.** See
`location-request/FLOW.png`: every box is the same four steps, and each step has its own picture.

| step | what the player sees | art |
|---|---|---|
| 1 Pick a box | three boxes side by side, with a hint about each | **6 boxes** |
| 2 Choose the way | the map, full screen | have it |
| 3 Something happens | inside the tram or metro, or on foot | tram and metro done, **1 walk** |
| 4 The place and the door | the real place, and the person who lives there | 3 done, **20 places** |

**1 more to draw first:** a sheet of the people, so each one looks the same in every picture.

*This replaces the first version, which asked for landmarks to paste behind one shared street. The
owner on that: "these make zero sense". No layers and no templates: every place is one whole picture.*

## The look

Match `location-request/MATCH-THESE.png`: the approved station, canal and Kalasatama pictures. Same
style, same finish, one light, one angle.

- Sunny day. No rain and no night versions. No text, numbers or logos: the game adds the words.
- The courier has a navy coat, a brown bag, a plain box and the cyan Toko face. Nobody else ever has
  that face.
- No food deliveries.

## First: the people (1 picture)

`location-request/PEOPLE.png`: nine people standing in a row, whole, on plain cream. Ordinary
Helsinki people of different ages, sizes and backgrounds.

**Mirja**, 50s, dock worker · **Oona**, student · **Jari**, with a baby in a sling · **Tuomas**, a
nurse after the night shift · **Viljo**, with an accordion on his back · **Seppo**, in a tie and
socks, no shoes · **Urho**, 70s, in a sauna towel · **Kaarlo**, with paint on both hands · **Aku and
Ilmari**, twins

Two are drawn already: **Anneli** is the woman in the station picture, and **Riikka** is the woman in
the canal picture. Copy them from there.

## Then: 20 places (20 pictures)

The courier has just arrived with the box. Behind them is the thing you know the place by. A few
steps away stands the person who lives there. They have noticed the courier. **They do not have the
box yet**, because the same picture is used for arriving and for the door.

- **The landmark belongs to the street.** It stands on the ground, at its real size, at the end of a
  street or across a square, with its real surroundings.
- Trams are the green and yellow Helsinki ones, only where trams really run.

**Each file:** `location-request/places/<id>.png`, 1024 × 1024. Phones show the middle 576 px, from top
to bottom, and a card covers the bottom third. Wide screens show y 200 to 776. So the landmark and
both faces go inside **x 240–784, y 200–620**. A tall tower may go on up above that.

**Use the real place.** Look at current photos of the real spot, from where the stop is. Don't copy
one photo. List what you looked at in `location-request/SOURCES.md`, one link or more for each place.

**The metro is underground** at Ruoholahti, Kamppi, the Central Station, Hakaniemi and Sörnäinen.
Never show a train or a platform there. At most show the stairs down. Only Kalasatama has its platform
in the open air, and that picture is done.

Paint the first three, then stop for the owner's yes.

| id | the place | what you see | who |
|---|---|---|---|
| `senaatintori` | Senate Square | the white cathedral with green domes on top of its wide steps, the square in front | Viljo |
| `kallionkirkko` | Kallio Church | the tall grey granite church, closing the view up the street | Tuomas |
| `hakaniemi` | Hakaniemi | the red-brick market hall and its open square | Seppo |
| `kamppi` | Narinkka square | the Chapel of Silence: a round, curved wooden wall, between big plain buildings | Oona |
| `lasipalatsi` | Lasipalatsi | the low, pale 1930s building with long glass fronts, and the round domes of Amos Rex swelling out of the square | Viljo |
| `ooppera` | the Opera | the white opera house by the park and the bay | the twins |
| `kauppatori` | Market Square | market tents on the cobbles, the quay and boats, the pale old facades along the harbour | Anneli |
| `katajanokka` | Katajanokka | Uspenski Cathedral: red brick, green roofs, gold domes, up on its rock | Anneli |
| `olympiaterminaali` | Olympia Terminal | the 1952 harbour terminal, with a big white Stockholm ferry behind it | Mirja |
| `lansiterminaali` | West Harbour | the new terminal of curved aluminium and glass, with a very large white ferry | Mirja |
| `eira` | Eira | Eira Hospital (Lars Sonck, 1905): it looks like a villa, on a granite base | Jari |
| `hietalahti` | Hietalahti | the old brick market hall and its square, at the end of Bulevardi | Kaarlo |
| `sornainen` | Sörnäinen | Suvilahti: the round brick gasometer, and the open steel frame of the other one | Urho |
| `pasila` | Pasila | the new station and the big Tripla block above it | Oona |
| `messukeskus` | the Fair Centre | the exhibition halls and the entrance square | Seppo |
| `meilahti` | Meilahti | the 17-floor Tower Hospital, over the trees | Tuomas |
| `kapyla` | Käpylä | Puu-Käpylä: 1920s wooden houses in red and yellow, gardens, tram 1's street | Jari |
| `arabia` | Arabia | the old porcelain factory and its chimney | Kaarlo |
| `kruunuvuori` | Kruunuvuori | the new long bridge over the sea with its tall pylon and cables. Trams, bikes and walkers, no cars | the twins |
| `laajasalo` | Laajasalo (Yliskylä) | low suburban blocks, pines and bare rock near the tram stop | Urho |

*Done:* `rautatientori` (the station, Anneli), `ruoholahti` (the canal, Riikka), `kalasatama` (the metro
on its bridge).

Take most care with `lasipalatsi`, `pasila`, `messukeskus`, `hietalahti` and `laajasalo`: their
descriptions here have not been checked against photos taken from the stop. If a photo disagrees with
this table, the photo wins.

## Then: 6 boxes (6 pictures)

`location-request/boxes/<id>.png`, 512 × 512, transparent, all seen from the same raised angle and in the
same light. You should guess something about each one, but never see inside. On a phone they are
about 2 cm wide, so the shape must tell them apart.

| id | |
|---|---|
| `flat` | wide and thin, a little bent |
| `rattling` | small and square, far too much tape |
| `fragile` | tall, plain red bands, one dent |
| `heavy` | big, sagging corners, rope round it |
| `urgent` | slim, one bright stripe, already a bit crushed from hurrying |
| `noaddress` | an ordinary box with an empty label and one round sticker |

## Last: the walk (1 picture)

`location-request/walk.png`, 1024 × 1024, same framing as the places. The courier on foot with the box, on an
ordinary Helsinki street between two stops. Nobody else close by: the game's text says who turns up.

## Handing in

Commit to this pull request, with a `CONTACT.png` that shows every picture cropped to a phone. The
owner approves here, and then the game takes the files by name.
