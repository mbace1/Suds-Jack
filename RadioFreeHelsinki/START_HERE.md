# Radio Free Helsinki — start here

*An index for any bot or person. The work lives on branch `claude/radio-free-helsinki-pvtsw5`; paths below are from the repo root.*

## 1. What it is
A satire channel: short vertical films (25–40 s), one documented news story each, told through **one device** (one object or place the camera explores). English, US spelling. The joke is the record itself: nothing is invented.
There is also a daily text feed, the pirate news app in `radiofree/` (separate work; see `radiofree/AGENTS.md`).

**Accounts (public):** Instagram `radiofreehelsinki` · X `@radiofreehki` · YouTube `@RadioFreeHelsinki` (Shorts).

## 2. Reading order
| # | Read | Why |
|---|---|---|
| 1 | `radiofree/studio/art-motion/POSTED.md` | What went out, with the exact copy; the **NOW** block is what to post next |
| 2 | `radiofree/studio/art-motion/plan/RFH-NEXT.md` | Films waiting, and the twice-daily news check |
| 3 | `radiofree/studio/art-motion/plan/PRODUCTION-STANDARD.md` and `PLANNING.md` | The quality bar and how a film is planned |
| 4 | `radiofree/studio/art-motion/pipeline/README.md` | How a film is built and checked in one command |
| 5 | `radiofree/EDITORIAL.md` | The voice and the hard nos |
| 6 | `radiofree/studio/art-motion/plan/GLOBAL-SCOUT.md`, `HS-SCOUT.md` | Story candidates, global and Finnish |

## 3. The rules that matter most
- **Approval steps:** stills, then the finished film, then an explicit OK to post with the copy shown first. Posting cannot be undone.
- **Story first, one device, its own sound kit** for every film (`pipeline/sound/`). No shared music bed by default.
- **Sources:** every caption carries its source in the film's `copy.json`. Whistleblower and lawsuit claims are attributed allegations, shown with the company's response.
- **Satire aims at officials and procedures,** never at ordinary people.
- A film touching Anthropic carries the on-screen line "MADE WITH ANTHROPIC'S TOOLS".
- Never impersonate Yle. No real faces. No recreated games or brands.
- Sound: −14 LUFS, true peak at most −1 dB, every picture cue within 40 ms.
- Nothing a film depends on may live only on a session machine: it goes in the repo.

## 4. Who does what
- **The owner** picks stories, approves stills, films and posts.
- **Claude (this studio)** researches, builds and checks the films, and keeps `plan/`.
- **Grok Bot** posts approved films and records the links in `POSTED.md`.

## 5. Where things are (all under `radiofree/studio/art-motion/`)
| Thing | Path |
|---|---|
| Finished films, loop cuts, subtitles | `films/` |
| Preview copies | `previews/` |
| Film sources | `clay/<film>/`, `papercut/<film>/`, `blender/<film>/` |
| Per-film plans and records | `plan/films/NN-name.md` |
| Sound kits | `pipeline/sound/` |
| Photos and their licences | `footage/<story>/CREDITS.md` |

## 6. State, 18 Dec 2026
- **Approved, not yet posted:** Be Prepared (marked NOW since 2 Dec).
- **Waiting for approval:** Field Trip (Lavansaari), All You Can Hear, Not Yet Listed (Helsinki cut), Who Has the Key? (stills only).
- **On hold:** Unread, No Standing. **Scrapped:** Walking Backwards, Due 13 Nov.
