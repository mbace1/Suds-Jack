# 58 · All You Can Hear (US series) — STILLS, 8 Dec
Pitch A of `57-pitches-5-dec.md`; owner chose "A n B" for stills (6 Dec). Stills only: no score, no film render yet.
Contact sheet: `previews/all-you-can-hear-stills.png` (single shots: `previews/all-you-can-hear-still-1..5.png`).
Built on the papercut engine in clean light: `scenes/ayh_*.js`, `papercut/all-you-can-hear/{film,copy}.json`.

## Message
An AI data center in Vineland, New Jersey runs on 62 gas generators the state says have no air permits. Three
neighbors are suing Microsoft, Nebius and DataOne. DataOne says the generators are temporary.

## Device
One bedroom at night, and what is outside its window. The room is blue; the only warm colour is the sodium amber of
the generator yard, and it is the noise made visible: it comes through the window, lies across the bed and crosses
every Vineland shot as cut rings. Everything in the room trembles, all the time. In the film the generator drone
starts in the first second and never stops, through the punchline and the sign-off.

## Shots and captions (34.7 s at 90 BPM; '/' breaks a line, [word] pops)
| # | scene | picture | caption | tag |
|---|---|---|---|---|
| 1 | `ayh_room` | the bedroom, 3:47 AM; the yard in the window; a pillow held over a head; askew picture; rings in the glass | Vineland, / New Jersey: / an AI data center / is [next door]. | VINELAND, NEW JERSEY · 3:47 AM |
| 2 | `ayh_yard` | the hall and three rows of numbered generators; the last one, 62, is circled | Its power: / [62] gas / generators. | GAS GENERATORS, NEXT TO HOMES |
| 3 | `ayh_desk` | an empty tray marked AIR PERMITS; the state penalty slides in: $1,070,000, 62 generators, no permits; date stamp | Air permits, / says the state: / [none]. | STATE PENALTY, 22 SEP 2026 · DATAONE DISPUTES IT |
| 4 | `ayh_suit` | three paper houses at the fence, one lit bedroom window each; the complaint comes down naming the three companies | Three neighbors / are suing / Microsoft, Nebius / and [DataOne]. | ALLEGATIONS IN A LAWSUIT · NOT YET TESTED IN COURT |
| 5 | `ayh_clock` | the nightstand, close: clock, glass, earplugs; on the pop word the minute turns to 3:48 | DataOne says / the generators are / [temporary]. | MICROSOFT: SUPPLIERS MUST MEET THE LAW / NEBIUS, DATAONE: NO COMMENT ON THE CASE |

Roles: setup, three evidence, punchline. All five lines measure under 800 px and inside the safe area.

## Sources (as logged by the daily checks; none re-opened on the build machine)
- Philadelphia Inquirer, 2 Dec 2026; New Jersey Monitor, 3 Dec 2026; WHYY: the suit, the court, the defendants, the responses.
- NJ DEP penalty of 22 Sep 2026, $1.07M, 62 generators without permits; DataOne disputes it (RFH-NEXT, 6 Dec 07:16).

## Not verified / kept out
- Plaintiff names (private people): "three neighbors" only.
- "10,000+ class members" (lawyers' estimate), "about 140 tons of NOx", "state case survived a motion to dismiss": out.
- The penalty card and the complaint sheet are GRAPHICS, not facsimiles: "PENALTY · AIR POLLUTION CONTROL" and
  "PROPOSED CLASS ACTION" are our labels, not the documents' titles. Read the DEP order and the complaint before the
  film build and correct the labels if they mislead.
- "Temporary" is a paraphrase of DataOne's position (pending fuel cells); read its statement before the caption locks.
- DataOne's "has added noise mitigation" is in the copy source but not on screen; consider a third tag.
- The Clean Air Act notice (21 Oct) allows a second suit from about 20 Dec: re-check before building.

## Still to do for the film
- Sound kit (new, per SOUND.md): the generator drone as the bed (no music bed, no drums), the tremor of glass and
  frame, the clock, a paper slide and stamp for shots 3-4, the minute turning; drone continues under the sign-off.
- `score.py`, cue timings checked against the plan (count, fine, stamp, paper, filed, turn).
- Picture: the sleeper reads as two pillows more than a person; the bedroom's lower third is plain blanket.

## Rewrite for communication (owner, 8 Dec: "Rewrite for communication")
The captions now tell it as one plain story, each line following from the last (it is night; why; is it allowed; so what; the answer):
1. It's 3:47 AM / in Vineland, / New Jersey. / Still [awake].
2. Next door, an / AI data center / runs on [62] / gas generators.
3. State air permits? / [None], / says the state.
4. So three neighbors / took Microsoft, / Nebius and / [DataOne] to court.
5. DataOne says: / the generators / are only / [temporary].
Shot 2's tag now reads RUNNING DAY AND NIGHT, THE LAWSUIT SAYS (the noise is the allegation; it was missing from the words). Pop words kept (62, none, DataOne, temporary) so the cues still land.
"Still awake" describes the picture's sleeper, not a reported fact about named people.
