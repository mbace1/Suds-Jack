# GL NEWS · Toko newscaster clips (for splicing with gameplay)

Owner, 5 Dec: "plan and make clips that Grok Bot can use to splice in with gameplay. Focus on innovative indie
content for now." These are **language-free** clips of the clay Toko at a 3D news desk. Grok Bot cuts them between
(or over) real gameplay; the words come from the edit's own captions.

## The three kinds
| folder | what | format | use |
|---|---|---|---|
| `desk/<color>/` | Toko at the desk, full frame | 1080×1920 mp4, 30 fps, silent | cut between gameplay shots |
| `slot/<color>/` | the desk with an empty **16:9 slot** for gameplay | `-alpha.webm` (transparent hole) and `-green.mp4` (pure green hole) | put gameplay BEHIND it: the slot is at **x 60, y 250, 960×540** |
| `head/<color>/` | Toko alone | 720×720 `-alpha.webm` and `-green.mp4` | corner picture-in-picture over full-screen gameplay |

## The clips
| clip | seconds | what he does | where it goes |
|---|---|---|---|
| `open` | 3.0 | lights strike, he pops up behind the desk | first shot |
| `idle` | 4.0, loops | talks (mouth moves), small nods, one blink | under any caption |
| `nod` | 2.0 | two nods, pleased | "yes, this is good" |
| `wow` | 2.4 | eyes shut, pop wide, leans back | the surprising fact |
| `think` | 2.6 | head tilt, eyes half closed | "hmm", a question |
| `laugh` | 2.4 | bounces, big grin | the funny bit |
| `nope` | 2.2 | shakes his head | bad news, a delay |
| `throw` | 1.6 | looks up at the screens, camera whips up, flash of his colour | **cut to gameplay on the last frame** |
| `back` | 1.4 | flash of his colour, camera drops back to him | **cut from gameplay to this** |
| `outro` | 3.0 | grin, a wink, lights down | last shot |
`slot` and `head` have: idle, nod, wow, think, laugh, nope.

## Colours (the nine carrier colours; the mapping is a proposal for the owner)
PINK host / default · LIME indie find · YELLOW release · SKY update or patch · ORANGE sale or event · RED delay or
bad news · PURPLE strange and experimental · GREEN Finnish game · BLUE industry news.
First batch: **PINK** and **LIME** (indie). The rest render on request with the same command.

## A 30-second indie item, as a recipe
`open` (3 s) → `throw` (1.6) → gameplay full frame (6–8 s) → `back` (1.4) → `wow` or `nod` → `slot idle` with
gameplay in the slot (6–8 s) → `laugh`/`think`/`nope` as the verdict → `outro`.

## Render more
`NODE_PATH=$(npm root -g) node gl/tokoclips/render.mjs <outdir> --colors LIME,YELLOW --layouts desk,slot,head [--clips wow,nod]`
About 2 s a frame for desk and slot on the cloud machine (45 min for one colour's full set); head clips are fast.

## 6 Dec: the look changed (owner)
The clips in `out/` are now the **flat 2D anchor through a CRT** (`?style=flat`, `flat.js`): grey suit, orange mask
(owner: "4 orange is best"). Same clip names, same slot (x 60, y 250, 960×540), same formats; the folder is
`out/<layout>/orange/`. The earlier clay magenta set is gone from `out/`; `clips.js` still renders it.
Render another combo: `node gl/tokoclips/render.mjs <out> --colors ORANGE --layouts desk,slot,head --query "style=flat&accent=f07d12&suit=8a8d93&disc=f07d12&ink=f1eee6"`
(`accent` lights/tie, `suit`, `disc` mask ground, `ink` face; `head=pixel|poly` swaps the head; `crt=0` drops the tube).
`sample/gl-sample-orange.mp4` is a worked 28 s item cut by `sample.sh` from these clips and `sample/gameplay-sudsjack.webm`
(the repo's own Suds Jack, recorded by script). Silent: sound is not made yet.
