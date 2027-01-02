# Status

*Newest at the top. Say who wrote it and when.*

## 24 Dec 2026, late evening (Claude)
**The owner on the three puppet films:** "Narration and Finnish language needs some checks … narration is too monotone … Otherwise videos are ok. The toko animation needs much improvement. It's static and hands mostly weird … If you don't change the outfit every time you can do more animations. Also 2d was fine. Especially the hand writing was too stiff animations."
**Done about it:**
- **One Toko in every film**, with a skeleton and mittens (`workshop/rig.py`), moving like the flat one: springs, squash and stretch, hands that lag. 24 pictures a second instead of 12. All shots of ep12, 13 and 14 animated again; handwriting has its own file, `workshop/pen.py`.
- **Finnish read through**, ep01 to ep14. Changed lines in ep02, 03, 04, 08, 09, 11, 12, 13, 14. How each number is said aloud is written in the recording scripts (`750 vuotta` = *seitsemänsataaviisikymmentä vuotta*); the line with *750 vuoden päästä* is gone.
- **Guide voice:** Supertonic 3 instead of Piper (`pipeline/voice/`): twice the melody, cleaner Finnish. `pipeline/pick_takes.py` makes several takes of a line and keeps the clearest; `pipeline/hearline.py` checks that every line can be heard in the finished mix. Still only for review. The recording scripts of ep12 to 14 say how to read each line.
- ep04 to ep11 have the old words in their captions until the owner's voice comes and they are rendered again.

## 24 Dec 2026, evening (Claude)
**The owner on the pitch:** "All in order". So all three films were made, in the order of the pitch, each with its own Toko. Review cuts with the guide voice; nothing posted.

| Ep | Film | Toko | Length |
|---|---|---|---|
| ep12 | Herättäjä | wool jumper | 44 s |
| ep13 | Onfim, poika joka piirsi läksyihin | clay | 50 s |
| ep14 | 30. helmikuuta | time diver | 54 s |

**How they are made:** `workshop/README.md`. The set is photographed once, then only what moves, 12 pictures a second. About 40 to 75 minutes of rendering per film on four processor cores. The edit is `studio/src/episodes/{Herattaja,Onfim,Helmikuu}.tsx` on top of `puppet.tsx`; `patch.sh` puts a repaired part into a finished film.
**No flat Toko in these three:** the time slit at the start is gone too, because it carries the old one.
**Waiting for the owner:** which of the films to change; the owner's own voice; a yes to open museum and newspaper pages from the session, so that search-summary facts (all of ep12's) can be read at the source.

## 24 Dec 2026, afternoon (Claude)
**The owner on the eight films:** "These are a good start. The Toni character needs to be better. Also visuals in general could be upgraded. Pitch higher quality new ideas."
**Answer, waiting for the owner:** `pitch/2026-12-24/PITCH.md`. Toko as a puppet inside a miniature set (three to choose from), and three new films: *Herättäjä*, *Poika, joka piirsi läksyihin*, *30. helmikuuta*. The puppets and sets are code in `workshop/`. Nothing posted.

## 24 Dec 2026 (Claude)
**The owner: "Start working on that list."** The eight films of `ideas/2026-12-23-muinaiset-keksinnot.md`, in the look of the narrated episodes, Finnish, with a guide voice. **Nothing posted. Each one waits for the owner's word, the owner's own voice, and the checks at the end of its `CREDITS.md`.**

| Episode | Film | 3D scene | Length |
|---|---|---|---|
| ep04 | Verkko | a float of pine bark | 57 s |
| ep05 | Tietokone meren pohjassa | bronze gears; a gear from the sea | 53 s |
| ep06 | Lohikäärmehälytin | a bronze ball | 57 s |
| ep07 | Turha höyrykone | a copper pot and its steam ball | 57 s |
| ep08 | Luuluistimet | black ice | 53 s |
| ep09 | Tulivuoribetoni | a concrete wall that cracks and heals | 51 s |
| ep10 | Vesikello | an alabaster clock | 52 s |
| ep11 | Ötzin reppu | everything he carried, on a hide | 58 s |

**Two pictures need a name in the post and have it on the end card:** Logg Tandy (ep05) and Tiia Monto (ep09), both CC BY 4.0. Everything else is public domain, CC0, without known restrictions, or ours.
**Facts:** most were read in fi.wikipedia; ep04 in the two research articles. Museum and university pages could not be opened from this session, so some facts come from search summaries only. Each `CREDITS.md` says which.

**How a film is made now** (all from this folder): spec in `episodes/specs/` → `pipeline/guide_voice.py` → `pipeline/ep_prep.py` → `pipeline/ep_audio.py` → `tools/fetch_pictures.py ep06` → `scenes3d/scene.py` → `./stills.sh ep06-fi 2 5 8` (look first) → `./full.sh ep06-fi ep06_fi name` → `./qa.sh name`. A small change: `./seg.sh`, then `./splice.sh`.

## 23 Dec 2026, night (Claude)
**The owner has chosen:** "These are cool but keep resting look at the original narrated ones. All historical videos and pics and art are up for use." So the look of episodes 1 and 2 is the base: real pictures full screen, torn-paper wipes, two-word captions, Toko in a few short beats. The new looks (word, lamp, metal type) are accents of a few seconds.

**Episode 3, *Kuume*, is made that way** (`episodes/ep03/`, `studio/src/episodes/Kuume.tsx`): 54 s, guide voice, waiting for the owner. Nothing posted. Next: the owner's voice, then a licence check of each picture. The 1923 film clip could not be fetched (Wikimedia said no three times); a painting is there instead (`FILM = false` in `Kuume.tsx`).

**Next series, planned:** ancient inventions, `ideas/2026-12-23-muinaiset-keksinnot.md`. First: *Verkko*.

## 23 Dec 2026, later (Claude)
**The channel moved here.** The owner: "Let's aim to keep these in suds jack in the future." The channel guide, branding, episodes 1 and 2 and the studio code were copied from `mbace1/Sharez` (`kids/time-machine-club`, `228f759`). The Sharez copy was left as it is.

**A pitch is waiting for the owner:** four looks and six new words, `pitch/2026-12-23/PITCH.md`. The *Sähkö* draft moved to `sanat/01-sahko/` and has to be brought into line with the guide (list at the end of `FORMAT.md`). Nothing posted.

## 23 Dec 2026 (Claude)
The owner asked for the Finnish history films to continue, with a simpler Toko than GameLabNews has. Draft made: *Sähkö*, 22 s, sounds but no voice (`sanat/01-sahko/`). Style frames: *Puhelin*, *Tietokone*. The look is written down in `FORMAT.md`. Waiting for the owner. Nothing posted.

## 22 Dec 2026 (Claude)
Folder made. No channel details yet. Waiting for the bot that runs the channels.

## Channels (public names only, no emails or logins)
| Platform | Time Machine Club (English) | Aikakoneklubi (Finnish) | State |
|---|---|---|---|
| YouTube | `@TimeMachineClub` | `@Aikakoneklubi` | Live, per `README.md`. Japanese: `@TimeMachineClubJP` |
| Instagram | | | |
| TikTok | | | |

## Posted
| Date | Title | Language | Link |
|---|---|---|---|

## Next
-
