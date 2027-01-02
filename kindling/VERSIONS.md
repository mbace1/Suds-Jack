# Kindling — Version Log

<!-- Same rules as the other Suds-Jack projects: one `## vN` entry per release,
     newest first. `scripts/hub-finish.mjs` copies this file into the hub build,
     which is how the arcade's own `scripts/versions.mjs` learns the number —
     it reads each project's VERSIONS.md and nothing else. Keeping the log with
     the SOURCE is what stops the number and the build disagreeing. -->

## v33 — 2027-01-02
- Restored painted key-art fire using an 8-frame hand-cleaned painted flame loop (v33/fire-sheet.webp), crossfaded across 4 independent vertical tongue layers with vertical squash, integer wobble, alpha-flicker, 1.5x flare-ups, and feathered detaching painted tongues.
- Restored crisp painted key-art foreground ferns (v33/ferns-left.webp, v33/ferns-right.webp) and key-art scene brightness (v33/camp-clean.webp).
- Moved the right banner inward so both banners stay fully in frame at 390x844 with clearly readable pendulum sway.
- Redrew wider on-model Ember smile frames (v33/ember-tender-smile1.webp, smile2.webp) spanning between the eyes with big bright cheek-lifted eyes.
- Anchored the tail flame directly onto Ember's dark tail tip (tipX=107, tipY=109) with zero gap at rest and at swing extremes.
- Roughly doubled perceptible motion amplitudes across breathing (-3..+3 px integer rows), scarf ripple, tail wiggle, banner/fern sway, star twinkle, soft left-edge rim-light pulse, and bright glowing sparks.

## v32 — 2027-01-02

- Restored Ember's full deep key-art contrast by moving ambient firelight behind the companion and added a slow emissive molten glow pulse to Ember's lava cracks.
- Replaced Ember's smile with wider, higher-contrast hand-drawn expression frames (art/v32/ember-tender-smile1.webp and ember-tender-smile2.webp) with clearly squinted happy eyes, readable at 390x844 phone size.
- Replaced non-integer breathing scale-stretch with exact 1:1 integer-pixel chest-row breathing with clean overlap, eliminating stretched pixels while remaining seam-free.
- Rigidly anchored the tail flame to the dark tail tip pixel inside the same tail transform, upgraded fire to multi-layered organic turbulence with 9 detaching fading tongues, added organic noise-driven ground light and left-side rim light, smoothed spark and star fades with mostly 1px glowing cores, added wind-gust variation to banners, ferns and the independent scarf tail ripple, and removed the sky clip seam.

## v31 — 2027-01-02

- Matched the concept video's real-time animation energy across every camp region: 20–30 bright sparks rising from the hearth into the night sky and drifting right, lively fire tongues breaking off and flaring to 1.5× height, visibly pulsing ground firelight and directional left-side rim light, 2–3 px whole-body breathing, visible scarf ripple, wagging tail with a firmly attached flickering tail flame, swaying left and right banners, swaying blurred foreground ferns, and twinkling stars with drifting moonlit cloud wisps.
- Replaced Ember's procedural smile overlay with hand-drawn, symmetrical, on-model pixel expression frames (art/v31/ember-tender-smile1.webp and ember-tender-smile2.webp) and a clean 1–2 px whole-body lean toward the fire, eliminating the dark box/halo and pixel-sheared eyes. Removed the flat mouth box and heavy upper lids on the other species as well.

## v30 — 2027-01-02

- Localized the pulsing firelight around the campfire and reduced the broad orange glow across the camp, keeping the cool blue night and the orange rim light on the companions closer to the concept video.

## v29 — 2027-01-02

- Fixed the horizontal seams across companion bodies. Every species and growth stage now breathes as one complete sprite anchored at its feet, with blinking, hopping and idle motion following the same transform.
- Replaced the overlapping full-width sway strips with an anchored scarf animation limited to Ember's scarf. The continuous firelight gradient is applied to the complete sprite once per frame.
- Aligned blinks and visor effects with the actual eyes of every species and stage.
- Added a real-time, seamlessly looping camp animation inspired by the concept video: flickering fire with detached flames and flare-ups, rising sparks, pulsing firelight and orange rim light, scarf ripples, wagging tails with flickering flames, swaying banners, blurred foreground ferns and softly twinkling stars. The camera remains fixed.
- Companions now smile with narrowed eyes and lean toward the fire during an idle cycle and after completing a task.
- Restored the camp scene wrapper and accessibility labels changed in v28.
- Restored the Kindling source artwork, design documents and tools accidentally removed from the Suds-Jack deployment in v28, and restored the hub's version metadata format.

## v28 — 2027-01-02

Art Drop 1: full companion growth art at Ember's fidelity, Wet Pixels-style dynamic firelight and anchored sway, plus v27 polish leftovers.

- **Companions & growth stages**: Generated and pixel-cut all four species (`ember`, `mossling`, `ashling`, `mossknight`) across all six forms (`egg`, `spark`, `wisp`, `tender`, `keeper`, `elder`, 24 RGBA WebPs in `public/art/v28/`, 123 KB total, lazy-loaded outside the core precache). New companions start as hatchlings (`spark`). Rigged on canvas for split-body breathe, species-accurate blink/visor pulse, hop, and idle without video. Wired the same pixel key art into the Companion drawer portrait (fixing the dim SVG portrait), eggs, lineage, road, and combat.
- **Wet Pixels-style lighting & sway**: Dynamic firelight scaling from 0/5 to 5/5 on both the camp plate and the companion (`source-atop` directional left-side rim-light), subtle wet-stone reflections on the damp hearth cobblestones, and anchored pixel-strip sway for the hanging ruin banners, foreground ferns, and companion scarves/canopies (respecting `prefers-reduced-motion`).
- **v27 leftovers**: Blended the inpainted wall behind Ember seamlessly into the surrounding masonry and firelight; lifted small labels, `·` separators, and solid orange buttons to WCAG AA over the live art; raised the journey decision screen's see-through transparency to ~86% area-weighted over the live camp and road art.

## v27 — 2027-01-02
**Transparent overlays over the live camp, and Ember recut to his outline**
- made the UI a transparent overlay on every screen: drawers, settings, the goal editor, journey decisions, combat, homecoming and the Kindling event now float over the animated scene with light fills (about 32–34%), thin outlines and outlined text, with no solid sheets and no heavy backdrop blur
- recut Ember to a pixel-exact alpha mask along his dark outline, and filled the background plate behind him so the ground, stones and arches stay clean when he hops, breathes or is away
- kept the v1 save format, English canon wording, full FI/JA, and a first load under 1 MB

## v26 — 2027-01-02
**Concept-look layered pixel camp, transparent overlay UI, and full FI/JA**
- ported the key-art layered pixel scene full-screen: live fire bands 0–5 tied to care count, spreading firelight, sparks, twinkling stars, parallax, blinks, tap-to-greet hop, fire-paced breathing, and clean empty/other-species/Kindling states
- replaced the opaque header and 5-tab bar with transparent overlays over the scene: top fire beads, next two unfinished care goals on the main screen, and three translucent drawers (Care, Companion & camp, Road)
- moved morning hearth signs and arcade keepsakes into subtle scene markers and turned combat into a full-screen translucent overlay
- trimmed the UI-kit atlas from 308 KB to 20 KB and compressed/cropped the layered scene to 204 KB total; updated offline precache with versioned v26 asset names
- completed Finnish (FI) and Japanese (JA) translations across Care, Companion & camp, Road, combat, settings, and all 17 preset goals while keeping English canon wording and v1 save compatibility

## v25 — 2027-01-02
**Finnish & Japanese, lighter mobile load, morning hearth & arcade keepsakes**
- full Finnish (FI) and Japanese (JA) UI translation synced with the arcade hub language (`sudsJackHubLang`), plus an in-app language switch
- mobile load trimmed sharply: the hub build leaves out runtime art no screen loads (kept in this repo), UI atlas converted to WebP, companion/fire sheets optimized, secondary tabs lazy-loaded, and service worker precaches only the core shell
- gentle daily-return feature ("Morning at the fire"): remembers recent mornings and shows a quiet new hearth detail each day without adding any penalty for missed days
- arcade link ("Embers from the arcade"): other Suds-Jack games played on this device appear as small keepsakes beside the fire via shared `localStorage` score keys
- canonical two-missed-days Kindling rule unchanged

## v24 — 2026-09-10
**World beyond the Old Gate**
- opening the Gate unlocks Pale Reach immediately; Hollow Spire waits past that road
- both beyond-gate regions ship Journey cards, region memory, encounter archetypes, and named rival keepers (Silver Fenward · Unlit Spireward)
- clear travel beat: Approach Gate → ProgressionCelebration into Pale Reach → Walk the new world (interim plates)
- PRODUCT_PLAN: epic A shipped; C→B→A complete
- CANONICAL invariants unchanged (no wellness on loss; Kindle never clears world progress)

## v23 — 2026-09-10
**Living lineage — family on the road**
- egg hatch names a child with parent links and visible inherited ash traits (combat + Journey flavor); child becomes the active companion
- Keep Lineage is a firelit family tree (living pack, warming egg, Kindled names) — not a flat grayscale dump
- optional Walk with elder: when an elder is in the pack, Journey rests warm and ambushes soften (never wellness)
- combine fingertip + parents remain; egg warmth only gathers; Kindle still keeps the name without scolding
- PRODUCT_PLAN: epic B done; A (world beyond Gate) next

## v22 — 2026-09-10
**Named keepers — multi-phase rival duels on every road**
- one telegraphed keeper per major region (Birch Ruins, Drowned Courtyard, Bell Keep, Ashwood, Old Gate)
- multi-phase duels reuse Nerve + charge/feint + Bond skills; unique pressure skill check softens later phases
- defeat still means walk home — never touches wellness/care; no scolding copy
- Journey/Walk surfaces rival status (looming / challenged / bested) beside region memory
- PRODUCT_PLAN notes next epics: B living lineage, then A world beyond Gate

## v21 — 2026-09-10
**Deeper road memory, Old Gate opens a next world**
- per-region history keeps short durable beats (finds, rests, shortcuts, fight outcomes) on Journey cards and Walk — soft place-memory, never a streak counter
- missed care never erases or cools region memory (accumulates only; Kindle still does not touch world progress)
- Old Gate is a real approach beat after all four roads are known: interim copy + UI + gate logic; dedicated plate not required to ship
- opened gate celebrates through ProgressionCelebration — the world is the reward

## v20 — 2026-09-10
**Egg afterglow, road memory, camp that matters on the path**
- combine settle shows parents remaining; Keep/Pack share an egg warmth panel so accumulation is obvious (warmth only gathers; missed days never cool)
- Bond stage and combine afterglow celebrate through ProgressionCelebration alongside the existing game-feel bloom
- region echoes persist per road after fights (dismissible banner still clears); Journey cards surface the last echo
- built camp pieces appear as "Camp on the road" so Waymarker / Lens / Moss Bed / Story Stone / Ember Bowl read as consequential on Walk
- cheap combat coach: clearer Winding → Charging line; defeat still never touches wellness

## v19 — 2026-09-08
**Charge is a real two-turn wind-up**
- charge telegraphs on one exchange (soft poke window, no heavy yet), then lands or is interrupted on the next
- Strike still cuts the release short; Stone Patience still punishes the interrupt — never touches wellness
- Journey intent copy labels Winding vs Charging so the duel reads across turns
- PRODUCT_PLAN Phase 1–2 “blocked on R1” framing refreshed to match shipped Sep combat/combine work

## v18 — 2026-09-08
**Encounters feel like a short duel, not only labeled RPS**
- Nerve commitment: Skill spends Nerve, Guard restores it, spent Skill still lands thin — never touches wellness
- region archetypes add charge telegraphs and feints that reward reading (Strike interrupts wind-ups and catches feints)
- Bond/stage unlocks companion skills that meaningfully change the exchange (Hearth Focus, Spore Breath, Cinder Step, Toll Guard, …)
- victory and defeat leave a soft road echo and journal line for Journey — no scolding, no care progress loss
- `combat-balance.mjs` growth table realigned to runtime `companion-combat.ts`

## v17 — 2026-09-08
**Fights read clearer, and combining becomes a fingertip beat**
- combat now names each Strike / Guard / Skill, telegraphs the enemy move, and explains the counter in the same breath
- Bond-hardened companions enter the path with their grown Vitality and live stats, so combat growth actually changes the fight
- two tender-or-older companions combine by reaching fingertip to fingertip; fusion energy settles as an egg and neither parent is consumed
- Keep, Pack and Lineage copy treat combat and combine as one firelit game; warmth still only gathers

## v13 — 2026-09-02
**The road finally has its own visual identity**
- Drowned Courtyard, Bell Keep and Ashwood now use dedicated character-free environment plates instead of cropped shared art
- the shell, Journey cards, combat panels and progression panels share one darker firelit presentation language
- combat has stronger intent/counter emphasis, damage pop feedback, animated hit/victory states and a clearer latest-exchange readout
- Journey choices now visibly alter the scene: investigate reveals a glint, rest warms the road, and shortcuts add motion streaks
- companion animation now includes species-weighted movement plus hit and victory modes
- Bond growth immediately announces a new stage and the Keep screen shows the exact next combat-stat gains

## v12 — 2026-09-02
**Journeys read cleaner and the whole care list counts**
- Today now tracks every editable care task separately from the five-step Fire target, so the sixth task visibly counts and still rewards Flames/Bond
- Birch Ruins uses a clean environment-only plate and the runtime companion walks there like every other region
- temporary shared Journey art is cropped away from its baked character while dedicated region plates are rebuilt
- Journey progress no longer jumps backward when a decision adds travel time
- region investigation rewards are keyed by explicit find type instead of fragile array positions
- combat buttons now visibly identify the counter to the enemy's current intent

## v11 — 2026-09-01
**Companions start becoming a real system**
- mid-Journey choices now have region-specific time, reward and ambush consequences
- companion Journey traits improve with Bond and life stage, with the current rank visible on Keep
- companion combat growth now adds stage-based Vitality, pressure and live stat improvements
- combat exposes enemy intent plus live Strike / Guard / Skill values during encounters
- camp construction and companion traits now materially affect Journey outcomes
- the spend-Fire prompt no longer blocks an available progressive-care action

## v10 — 2026-08-30
**The rest of the pack moves**
- Mossling, Ashling and Moss Knight now share Ember's 8×2 runtime atlas:
  idle on the first row, walk on the second, rest in the last two cells
- camp, Journey (except Birch), Pack homecoming, Keep, and camp reaction
  cues all use the live atlas instead of a still portrait
- Ember's existing SVG atlas and sequences stay unchanged

## v9 — 2026-08-21
**The hub build becomes a cabinet**
- the HUB button: one import of the SITE's `hub/shell.js`, never a vendored
  copy. The header drops below it in hub builds — the button is fixed to the
  top-left corner and was sitting on the title.
- offline: `sw.js` is generated by walking `dist/client`, because vite hashes
  its filenames and a hand-kept precache list drifts. The cache name is a hash
  of that list, so a changed byte rolls the cache.
- no outbound requests. The webfont is gated on `VITE_HUB_STATIC` in
  `__root.tsx` — it cannot be stripped from the built HTML, because React
  hoists a `precedence` stylesheet and deleting a link the client still asks
  for is a hydration mismatch that renders an EMPTY page.
- `__grok/` (the add-to-homescreen onboarding) is left out of the hub build:
  `__root.tsx` already drops the links to it there, so it was 248 kB nothing
