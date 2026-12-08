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

## Build (8 Dec) — owner: "Do renders"
- `films/08-12-Coxon19-All-You-Can-Hear.mp4` — 37.67 s with the sign-off, −14.8 LUFS, −1.3 dBTP. The generator drone carries on under the sign-off (mixed in after the pipeline's sign-off step from `drone-tail.wav`) and fades with the last frame.
- `films/08-12-Coxon19-All-You-Can-Hear-loop.mp4` — 34.67 s, −14.1 LUFS, −1.3 dBTP (the pipeline master; delivered −14.3 LUFS before the re-encode).
- `films/08-12-Coxon19-All-You-Can-Hear.en.srt`; preview `previews/08-12-RFH-All-You-Can-Hear-en.mp4` (−14.9 LUFS, −1.8 dBTP).
- Pipeline report: **PASSED, 89 pass, 1 warn, 0 fail**. The warn was the copy's `argument` line at 39 words (limit 35); it is shortened to 32 in copy.json now, not re-run. Sound: 5/5 (loudness, true peak, silence, continuity, 6/6 cues within 40 ms), LRA 7.3.
- Sound: its own kit, GENERATORS (`pipeline/sound/generators.py`, row in SOUND.md). No music, no beat; the drone is the bed, dull through the wall indoors (bedroom, desk, nightstand) and full outdoors (yard, fence). The series sting still closes the body, over the drone.
- Picture changes since the stills: shot 1's sleeper now has a pyjama sleeve and a hand gripping the pillow; shot 4's complaint sheet is 12% smaller and higher so the three roofs show.
- Frames watched (12 across the film and the sign-off): no black frames, no caption overlap, the clock reads 3:48 after the turn.
- **Still unverified (unchanged):** no source page opened; "only temporary" paraphrases DataOne's reported position; the penalty card's and the complaint's headings are our labels; a second (Clean Air Act) suit could land from about 20 Dec. The mix was judged by measurements, not by ear.

### Socials copy (DRAFT — NOT approved; awaiting the owner)
**Instagram** (Reel, the loop master):
```
It's 3:47 AM in Vineland, New Jersey, and the neighbors are still awake. The AI data center next door runs on 62 gas generators. The state says none of them has an air permit and fined the operator $1.07 million; the operator disputes that. So three neighbors took Microsoft, Nebius and DataOne to court. DataOne's answer: the generators are only temporary.

#DataCenters #AI #NewJersey #Vineland
```
**X** (with the sign-off; the body alone, no hashtags).
**YouTube Shorts** title: `All You Can Hear: the data center next door | Radio Free Helsinki`; description = the body + hashtags.
