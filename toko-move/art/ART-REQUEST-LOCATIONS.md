# Toko Move: art order, one picture per location (2026-12-28)

**One complete picture for each place, with its real landmark in it.** 23 places, 3 are done, so
20 to paint. No layers, no templates, no cut-out landmarks.

*This replaces the first version of this order, which asked for landmarks to paste behind one shared
street. The owner on that: "these make zero sense".*

## What each picture is

The courier has just arrived, with a plain box. Behind them is the thing you know the place by. You
should know where you are before you read the name.

- **Match `location-request/MATCH-THESE.png`**: the approved station, canal and Kalasatama pictures.
  Same style, same finish, everything in one light and from one angle.
- **The landmark belongs to the street.** It stands on the ground, at its real size, at the end of a
  street or across a square, with its real surroundings.
- The courier: navy coat, brown bag, plain box, the cyan Toko face. Seen whole, fairly small. Other
  people are fine. They never get the Toko face.
- Sunny day. No rain, no night versions, no text, numbers or logos. The game adds the name.
- Trams are the green and yellow Helsinki ones, only where trams really run. An empty track is fine.

**Each file:** `location-request/places/<id>.png`, 1024 × 1024.

- Phones show the middle 576 px, from top to bottom, and a card covers the bottom third. Wide
  screens show y 200 to 776. So the landmark and the courier's face go inside **x 240–784, y 200–620**.
  A tall tower may go on up above that.

## Use the real place

Look at current photos of the real spot before painting, from where the stop is. Don't copy one
photo. List what you looked at in `location-request/SOURCES.md`, one link or more for each place.

**The metro is underground** at Ruoholahti, Kamppi, the Central Station, Hakaniemi and Sörnäinen.
Never show a train or a platform there. At most show the stairs down. Only Kalasatama has its
platform in the open air, and that picture is done.

## The 20

Paint the first three, then stop for the owner's yes.

| id | the place | what you see |
|---|---|---|
| `senaatintori` | Senate Square | the white cathedral with green domes on top of its wide steps, the square in front |
| `kallionkirkko` | Kallio Church | the tall grey granite church, closing the view up the street |
| `hakaniemi` | Hakaniemi | the red-brick market hall and its open square |
| `kamppi` | Narinkka square | the Chapel of Silence: a round, curved wooden wall with no windows, between big plain buildings |
| `lasipalatsi` | Lasipalatsi | the low, pale 1930s building with long glass fronts, and the round domes of Amos Rex swelling out of the square |
| `ooppera` | the Opera | the white opera house by the park and the bay |
| `kauppatori` | Market Square | market tents on the cobbles, the quay and boats, the pale old facades along the harbour |
| `katajanokka` | Katajanokka | Uspenski Cathedral: red brick, green roofs, gold domes, up on its rock |
| `olympiaterminaali` | Olympia Terminal | the pale 1952 harbour terminal, with a big white Stockholm ferry behind it |
| `lansiterminaali` | West Harbour | the new terminal of curved aluminium and glass, with a very large white ferry |
| `eira` | Eira | Eira Hospital (Lars Sonck, 1905): it looks like a villa, with steep roofs and a granite base |
| `hietalahti` | Hietalahti | the old brick market hall and its square, at the end of Bulevardi |
| `ruoholahti` | Ruoholahti | *done: the canal* |
| `sornainen` | Sörnäinen | Suvilahti: the round brick gasometer, and the open steel frame of the other one |
| `kalasatama` | Kalasatama | *done: the metro on its bridge* |
| `rautatientori` | Central Station | *done: the arch* |
| `pasila` | Pasila | the new station and the big Tripla block above it |
| `messukeskus` | the Fair Centre | the exhibition halls and the entrance square |
| `meilahti` | Meilahti | the 17-floor Tower Hospital, over the trees |
| `kapyla` | Käpylä | Puu-Käpylä: 1920s wooden houses in red and yellow, gardens, tram 1's street |
| `arabia` | Arabia | the old porcelain factory and its chimney |
| `kruunuvuori` | Kruunuvuori | the new long bridge over the sea with its one tall pylon and cables. Trams, bikes and walkers, no cars |
| `laajasalo` | Laajasalo (Yliskylä) | low suburban blocks, pines and bare rock near the tram stop |

Take most care with `lasipalatsi`, `pasila`, `messukeskus`, `hietalahti` and `laajasalo`: their
descriptions here have not been checked against photos taken from the stop. If a photo disagrees with
this table, the photo wins.

## Handing in

Commit to this pull request, with a `CONTACT.png` that shows every picture cropped to a phone. The
owner approves here, and then the game takes the files by name.
