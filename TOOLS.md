# Outside tools — what was tested, and what it found

Open-source tools that could join the workshop, checked against the house rules
(vanilla ES modules, no build step, three.js, sound synthesised in code,
nothing leaves the browser). The list came from a 2026-11 roundup the owner
shared; the owner picked Ink first (2026-12-01: *"start with Ink for dead air.
Test the good ones when you can and add notes to the relevant .MD"*).

A verdict here is what a **test** showed, not what the README claims. Where
something could not be tested in a cloud session, that is said.

| Tool | Verdict | Where it goes | Tested |
|---|---|---|---|
| **Ink** (inkle) + inkjs 2.3.2 | **In use** | Radio Free dead air: the handler | Yes: shipped with a gate |
| **jsfxr** 1.4.1 | **Use, with three cautions** | any game's sound design | Yes: in Chromium |
| **Godot MCP** 0.1.1 | **Use on your PC** | Piritori, Toko Drop Godot, Eeri port | Yes: driven end to end |
| **Jolt** (inside Godot 4.4+) | **Switch it on** in the Godot ports | Toko Drop Godot (physics is its lane) | Yes: stacking test vs GodotPhysics |
| **Blockbench** | **Try it** for low-poly props | CONCRETE, Eeri's toy machines | **No**: it is a GUI app, no CLI |
| **Mesh2Motion** (moves and models CC0) | **Use** | Toko Trip, Piritori, the Game of Life 2.0 | Yes: 18 clips in three.js |
| **Depth Anything 3**, small (Apache-2.0) | **Use** to give paintings depth | Toko Move, Slay Kallio, Piritori | Yes: on our own pictures |
| **Blender Skills** (EL4CTEO, MIT) | **Use** its mesh check | Eeri, Toko Trip, Piritori, any `.glb` | Yes: on a Sharez model |

Skipped on purpose: Phaser / Bevy / Babylon.js (three.js already holds a dozen
games), Rapier (the games' physics is hand-written and tuned by measurement),
Howler.js (no sound files to manage), Colyseus / Nakama (servers and accounts
break *nothing leaves the browser*). Maybes, untested: Matter.js for Pajatso if
its ball physics is hand-rolled, LDtk for Flash Prince's rooms, Pixelorama for
hand-touching sprites.

---

## Ink — in use (radiofree v74)

Full notes: `radiofree/DEAD_AIR.md` § *Ink* (on `claude/rfh-dead-air`, not yet
on `gh-pages`). In one paragraph: sources `radiofree/ink/handler.{en,fi,ja}.ink`,
compiled by `radiofree/tools/ink.mjs` with a vendored compiler (never shipped)
into ES modules played by the vendored 128 KB runtime, loaded only on the
dead-air stop. `radiofree/test/ink.mjs` walks every choice path in every
language under every combination of dug secrets, and fails if fi or ja stop
offering the same choices as en. Write Ink in **Inky** (inkle's free editor,
live preview), then run the compile tool.

Worth knowing before reaching for it elsewhere: Ink has no built-in
translation, so a story in three languages is three files kept in lockstep by
a gate. The Game of Life's branching stories and Piritori's are the next
natural homes; Toko's counter (`toko/js/chat.js`) is not, since its parser and
topic tree already do what it needs.

## jsfxr — use, with three cautions

Tested in headless Chromium: all eleven presets generate in 1–50 ms
(`blipSelect` 0.7 ms, `random` 51 ms) and `sfxr.toWebAudio(def, ctx)` returns
an **unconnected** `AudioBufferSourceNode`, so it routes through a game's one
master gain like every other voice here. It fits the *synthesised, never
sampled* rule: a sound is a ~120-character base58 string (`sfxr.b58encode`)
that lives in the code.

1. **Load `sfxr.js` as a classic `<script>`** (after `riffwave.js`), not as a
   module. The npm package's ES-module wrapper `sfxr.mjs` fails in a browser
   with no build step: *"The requested module './riffwave.js' does not provide
   an export named 'default'"* (it imports CommonJS files). The classic script
   puts `jsfxr` and a top-level `sfxr` on `window`, so a game must not declare
   its own `sfxr` at the top level.
2. **`generate(name, { seed })` ignores the seed**: two calls give two
   different sounds. Pick a sound once (in the jsfxr web page or a script),
   store its b58 string, and play that, or a sound changes every load.
3. **Clamp the output.** `pickupCoin` peaks at 1.10 and `explosion` at 1.14, so
   both clip at unity gain. The `tone` preset produced one `NaN` sample in
   44,104. Put a gain below 1 in front of the master, and sanitise a buffer
   before reuse.

## Godot MCP — use it on your PC

`github.com/Coding-Solo/godot-mcp` (MIT): an MCP server that lets Claude launch
the editor, run a project, read its debug output, stop it, and create or edit
scenes. Tested in a cloud session against Godot 4.5.1, driven through an MCP
client exactly as Claude Code would:

- **Works:** `get_godot_version`, `get_project_info`, `create_scene`,
  `add_node` (headless, no display needed); `run_project` → `get_debug_output`
  → `stop_project` captured the running game's log and errors.
- **`run_project` opens a real window.** With no display it dies at once and
  `get_debug_output` says *"No active Godot process"*. On a desktop that is
  fine; in a cloud session it needs `xvfb-run` around the MCP server.
- **Output is gone once the game quits on its own.** A test scene that prints
  and calls `quit()` reports nothing through the server. For print-and-exit
  checks run Godot directly: `godot --headless --path <project>`. The server is
  for watching a game while it runs.

Setup on the PC: install Godot 4.4+, clone and build (`npm ci && npm run
build`), then add it to Claude Code with `GODOT_PATH` pointing at the Godot
executable. Projects it would serve: `piritori-*`, `mbace1/toko-drop-godot`,
the Eeri port.

## Jolt — switch it on in the Godot ports

Godot 4.4+ ships Jolt as a built-in option: Project Settings →
`physics/3d/physics_engine = "Jolt Physics"`. No plugin. Test: Godot 4.5.1
headless, unit boxes stacked in a perfect tower on a floor, 600 physics frames,
both engines at default settings:

| Tower | Jolt (top box · boxes still in line) | GodotPhysics3D |
|---|---|---|
| 12 | 11.48 m · 12/12 | 11.39 m · 12/12 |
| 14 | 13.45 m · **12/14** | 13.31 m · 3/14 |
| 18 | partly standing (top at 11.5 m) | **collapsed** (0.81 m) |
| 20+ | collapsed | collapsed |

So Jolt sinks less and keeps a stack straighter, and gives out a few boxes
later. It is not magic: both fall at 20 at default solver settings. This is
the cheap first step for the Toko Drop Godot build, whose stated lane is
pushing physics. It needs a regression pass there, since contact feel changes.

## Blockbench — try it; not testable here

Low-poly modelling and animation (`blockbench.net`, free, GPL). It is a
desktop/web GUI with no command-line mode, so a cloud session cannot test it.
Why it is on the list anyway: the owner's Blender and Meshy work has been hard
going, and box-and-plane modelling is exactly CONCRETE's PS1 register and
Eeri's toy machines. It exports glTF (`.glb`), which `GLTFLoader` already
loads everywhere. Before relying on it, export one prop, load it through the
target game's asset seam, and check scale (Blockbench works in 1/16-block
pixels) and facing. See `ART_PIPELINE.md` § *Blockbench*.

---

## The 3D list of 2026-12-29

Twenty projects from the owner: *"Check if these can be helpful for any project,
distribute."* The Sharez games have the same list in `TOOLS.md` in that repository.

**Depth Anything 3 (small), tested on our own pictures.** It turns one picture into a
map of near and far. On Toko Move's painted Kauppatori it put the courier, the
customer, the stalls, the boat and the city hall in the right order, with clean edges;
on Slay Kallio's bear park it separated the near tree and the lawn from the back. A
quarter of a second a picture on an ordinary processor, so it runs once, offline, and
the game ships only a small grey picture. A cut-out on an empty background gives
nonsense: use whole scenes. **What it buys:** a painting that shifts as you tilt the
phone or as the tram moves, or rain and light that go behind the right things. Use the
*Small* or *Base* model only: Large and Giant are for non-commercial use.

**Mesh2Motion, tested.** 249 ready human clips and rigged animals (bird with a gull,
fox, horse, snake, spider, shark, dragon, kaiju), small `.glb` files that need
`setMeshoptDecoder`. Unreal's bone names, 65 bones and a root. Not yet done: moving a
clip onto one of our own bodies. *Toko Trip*: a gull that flies and lands, people
sitting, fishing or swimming. *Piritori*: people walking, waiting, texting, arguing,
a drunk walk. *Game of Life 2.0*: a fox, a horse, birds.

**Blender Skills, tested** with the `bpy` module, no window. `qa_check` names flickering
faces, hidden faces, loose parts and bad texture maps in a `.glb`. On a 40,090-triangle
character it found 77 overlapping pairs and 31 hidden ones in seconds.

| Tool | For | Verdict |
|---|---|---|
| **Three Geospatial** (MIT) | Toko Trip, Powder, Flowsnow | A real sky with haze, **tested** without React. Beautiful at low sun; a frame cost twice a plain one in software, first set-up is heavy, and it works in whole-Earth coordinates. Look to it for colours first: too much for a headset, and Powder's and Flowsnow's skies are painted on purpose. |
| **Spark** (MIT) | Toko Trip, one day | Shows a scanned real place inside three.js r180 or newer. **Tested** with 60,000 points. Good for one real Finnish shore as a postcard; two eyes in a headset is the open question. |
| **Blosm** (GPL) | Piritori, Toko Move | Real Kallio blocks and heights from OpenStreetMap into Blender, on your PC. Shapes only, no textures; credit OpenStreetMap. |
| **MeshLab** (GPL-3) | raw scans | **Tested**: 44,104 to 15,436 triangles in 0.4 s, but it could not open an Eeri model with packed textures. Blender is safer for our own. |
| **Blender MCP** (GPL-3) | your PC | Claude working in an open Blender. It runs whatever it is sent: save first. |
| **TripoSG** (MIT, 8 GB card), **TRELLIS.2** (MIT, 24 GB card) | props from one picture | On a PC with an NVIDIA card. TripoSG first. |
| **Kimodo** (NVIDIA licence, 17 GB card) | moves from a sentence | Mesh2Motion covers today's needs. |
| **Poly Haven add-on** (GPL-3, assets CC0) | your PC | Handy when working by hand in Blender. |

**Skip:** HunyuanWorld (its licence does not apply in the European Union), VGGT,
Infinigen, MoonRay, Filament, Babylon.js, Dream Textures. Open 3D Skills (Moh4696) is
for animated web pages, not games.
