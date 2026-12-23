# Pitch, 23 Dec 2026: looks and ideas for Aikakoneklubi

**Answered by the owner, 23 Dec:** "These are cool but keep resting look at the original narrated ones. All historical videos and pics and art are up for use." The narrated episodes stay the base; these looks are short accents. *Kuume* was made first: `episodes/ep03/`.

## Looks
| | Look | One line | Still |
|---|---|---|---|
| A | **Sana** | One colour, one word, one trick inside the word | `look-a-sana.jpg` |
| B | **Esine** | One real old thing, cut out, on one flat colour. Toko peeks from behind it | `look-b-esine.jpg` |
| C | **Sivu** | The camera moves inside one real old page. Toko hides in it | `look-c-sivu.jpg` |
| D | **Aine** | Toko's exact face, made of what each age wrote with: birch bark, printer's type, light | `look-d-1250.jpg`, `look-d-1543.jpg`, `look-d-1845.jpg` |

Recommended: **D opens every film** (three seconds, one per age), then A or B tells the story.

A, B and C: `node lib/render.mjs pitch/2026-12-23/flat.html <out> --stills 0,1,2`. D: `python tex.py`, then `uv run --with bpy python scene.py bark|type|light <out.png> 28 100` (Blender, about five minutes for all three at once), then `python post.py <folder>` for the glow and the year.

## Ideas
| Word | Hook | Read in |
|---|---|---|
| **Kuume** | A doctor, Elias Lönnrot, had to invent words before he could write a home doctor's book in Finnish. *Kuume*, *laskimo* and *valtimo* are his | fi.wikipedia, *Elias Lönnrot* |
| **Norsu** | The word used to mean a walrus. Agricola's *norsunluu* was walrus tusk | fi.wiktionary, *norsu* (cites the etymological dictionary) |
| **Jumalan nuoli** | About 1250 somebody scratched a line into birch bark. It is the oldest known text in any language of the Finnish family, and often read as a spell about thunder | fi.wikipedia, *Tuohikirje 292* |
| **ABC** | The first book in Finnish, 1543, had 16 pages. Not one whole copy is left | fi.wikipedia, *Abckiria* |
| **Å** | The letter that is in the Finnish alphabet and in almost no Finnish word | fi.wikipedia, *Å* |
| **Mainos** | A word that won a competition in the 1930s | fi.wikipedia, *Uudissana* |

Already researched: *Sähkö*, *Puhelin*, *Tietokone* (`sanat/`, `ideas/`).

**Careful with:** the birch bark letter is in a language *related to* Finnish, not in Finnish, and researchers disagree about its meaning. All of the above is from one encyclopedia each: find a second source before a script.

## And more
- **Kumpi?** (10 s): two words, one was really suggested. *Sähkö* or *lieke*? Both were: Lönnrot offered *lieke* in 1837.
- **Kantele:** one plucked string instrument under the Finnish films, playing the channel's own motif.
- **Same film, three channels:** D has no text in the picture, so the English and Japanese channels can use the same shots.

## Pictures used
| Picture | From | Licence |
|---|---|---|
| `machine.png`: a small plate electrical machine, described as apparatus used by Galvani | Wellcome Collection L0011370, through Wikimedia Commons | Wellcome's pictures are normally CC BY 4.0. **NOT READ on the page itself. Check, and credit, before publishing** |
| `abckiria.jpg`: title page of Agricola's *Abckiria* | Wikimedia Commons, `Abckiria.jpg` | The work is from 1543. **The scan's own licence is NOT READ. Check before publishing** |
| `fraktur.ttf`: UnifrakturMaguntia; Poppins in `lib/` | Fontsource | SIL Open Font Licence 1.1 |
