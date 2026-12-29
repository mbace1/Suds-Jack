import { fieldGuide, bindActivation } from './field-guide.js?v=2';
// Boot, HUD, and the enemy-phase pacing loop. Everything spatial lives in
// combat.js/grid.js/ai.js (pure, tested in bare node — test/smoke.mjs);
// this file is the only place that touches the DOM.
import { PAL } from './palette.js?v=14';
import {
  createEncounterState, getUnit, canUnitAct, stepEnemyPhase, peekEnemyQueue, moveUnit, orderAttack, useAbility,
  skillOffer, learnSkill, incomingArrivals, pendingArrivals, incomingThreats,
  awardXp, xpToNext, applyTrinkets,
} from './combat.js?v=24';
import { computeLayout, render, toScreen, SUPERSAMPLE, TILE_W, TILE_H, SPRITE_H,
  setFigureLook, getFigureLook, FIGURE_LOOKS } from './render.js?v=33';
import { createCamera, MIN_TILE_W } from './camera.js?v=5';
import { createInputHandler } from './input.js?v=25';
import { createAnimator } from './anim.js?v=14';
import { BODY_SHEETS } from './bodies.js?v=1';
import { momentumDamage, evasionOf } from './momentum.js?v=1';
import { magOf, needsReload, roundsLeft } from './ammo.js?v=3';
import { abilitiesFor, canAfford, whyNot, weaponSuits } from './abilities.js?v=6';
import { autoTurn } from './autoplay.js?v=11';
import { PLATES } from './plates.js?v=1';
import { layersFor, tierFor } from './impact.js?v=2';
// What a PERSON did, as opposed to what a bot did — a reader like anim.js, and
// local-only. See the header in playlog.js for the four questions it answers.
import { createPlaylog, hubEmitter, summarise, reportLines, reportText } from './playlog.js?v=2';
import { audio } from './audio.js?v=4';
import { rumble } from '../../hub/rumble.js?v=1';
import { watchPad } from '../../hub/pad.js?v=10';

const $ = id => document.getElementById(id);
const canvas = $('board'), stage = $('stage'), plate = $('plate');
const zoomIn = $('zoomIn'), zoomOut = $('zoomOut'), zoomFit = $('zoomFit');
const offscreenEl = $('offscreen');
const topbar = { turn: $('turnLabel'), round: $('roundLabel') };
const controls = { endTurn: $('endTurnBtn'), cancel: $('cancelBtn'), mute: $('muteBtn') };
const abilitiesEl = $('abilities');
controls.auto = $('autoBtn');
const squadEl = $('squad'), selPortraitEl = $('selPortrait'), selTextEl = $('selText'), toastEl = $('toast');
const titleEl = $('title'), titleStart = $('titleStart'), verEl = $('ver');
const resultEl = $('result'), resultTitle = $('resultTitle'), resultBody = $('resultBody'), resultAgain = $('resultAgain');
const levelUpsEl = $('levelUps');
// A RELEASE PIN IS A NUMBER, SO IT LIVES IN ONE FILE. The title screen used to
// carry the version as a literal in index.html, and it had already drifted — the
// page said v42 while VERSIONS.md said v43, which is slaykallio's third-place-a-
// version-lives bug in a second project. It is read from here, written into the
// title at boot, and smoke.mjs fails if it disagrees with the log's top entry.
const VERSION = 'v49';
const reportEls = { result: $('resultReport'), title: $('titleReport') };

// The figures' look (render.js FIGURE_LOOKS). `?figures=painted` overrides for
// a link, a stored choice beats the default, and the default is the house
// answer. Stored like the zoom: a preference, wrapped because storage can
// throw in a private window.
{
  let pick = null;
  try { pick = new URLSearchParams(location.search).get('figures'); } catch {}
  if (!FIGURE_LOOKS.includes(pick)) { try { pick = localStorage.getItem('turf.figures.v46'); } catch {} }
  if (FIGURE_LOOKS.includes(pick)) setFigureLook(pick);
}

let DATA = null, state = null, layout = null, input = null, camera = null, enemyPhaseRunning = false;
// The animation layer. It reads state.log rather than being called by
// combat.js (which stays pure and bare-node tested), and owns the only rAF
// loop in this game — one that stops itself whenever nothing is mid-clip, so
// an idle player turn costs nothing. onFrame re-renders WITHOUT re-syncing:
// advancing a clip changes which frame is drawn, never the game state.
// Records in memory immediately and gains the site's shared local store as soon
// as the dynamic import lands. It may never fail loudly: the same rule the Toko
// sting follows, since a reader is a nicety and a nicety may not cost a run.
const play = createPlaylog();
hubEmitter().then(emit => { if (emit) play.setEmitter(emit); }).catch(() => {});

// prefers-reduced-motion takes the shake, the punch and the hitstop to zero
// and leaves the flash, the floater and the sound doing the whole job — which
// is exactly what they did through v41, so nothing is lost, only quieted.
const REDUCED = typeof matchMedia === 'function'
  && matchMedia('(prefers-reduced-motion: reduce)').matches;

const anim = createAnimator({
  bodyOf: u => (getFigureLook() === 'moving' && BODY_SHEETS.has(u.defId) ? u.defId : null),
  reduced: REDUCED,
  onFrame: () => {
    if (state && layout) render(canvas, state, layout, anim);
    // The board's offset is handed to the camera rather than written here:
    // camera.js composes it with the pan so --cam keeps one writer.
    if (camera) {
      const i = anim.impact();
      if (i.at && layout) { const p = toScreen(layout, i.at.x, i.at.y); i.at = { x: p.x, y: p.y - SPRITE_H / 2 }; }
      camera.setImpact(i);
    }
  },
  // TWO readers, ONE cursor. anim.js's header says why a second walk over
  // state.log is a bug, so the play log takes this one rather than opening
  // its own; the order is fixed and neither reader can skip what the other saw.
  onEvent: e => play.onEvent(e),
  // Sounds are told WHEN, not just that something happened (stage.js).
  onSound: soundFor,
});

// One log entry -> its sounds, called at the moment they are due. `what` is a
// voice, or for a blow the reading anim.js already took of it: the mix is
// tiered by the same number the shake is (impact.js), so what you feel and
// what you hear cannot disagree. The layers are written as delays from the
// swing; the contact is where the `hit` layer belongs, so that one is now.
//
// Through v45 attacks made NO sound: this took the state as a second argument,
// its caller never passed one, and the animator swallows a sound that throws.
function soundFor(e, what) {
  if (typeof what === 'string') { audio[what] && audio[what](); return; }
  for (const l of layersFor(what.tier, { ranged: what.ranged, knocked: what.shoved })) {
    const wait = Math.max(0, l.at - 70);
    if (!wait) audio[l.voice] && audio[l.voice]();
    else setTimeout(() => { audio[l.voice] && audio[l.voice](); }, wait);
  }
}

// GDD.md §9: "Expand to 3-5 encounters in sequence." Four now — warehouse and
// underpass (2026-08-31 roster expansion) field different squads than
// backlot/loading-dock on purpose, to actually exercise the wider roster in
// real play rather than leave it as unreachable data. crewProgress is keyed
// by defId, so a squad with no progress entry yet (sledge/cleaver/rook,
// gunner/leopard/denny) just starts fresh — no crash, no special-casing.
// THE YARD OPENS THE RUN (v47): it is the fight where everybody has their own
// drawings, and the first fight is the one everybody sees. Its crew is in no
// other fight and progress is per person, so the move changes no difficulty.
const SEQUENCE = ['the-yard', 'backlot', 'loading-dock', 'warehouse', 'underpass', 'the-crossing', 'the-depot'];
let seqIndex = 0;

// GDD.md §5's v1 list, the other half: "XP levels... unlocking small stat
// bumps." Scoped to ONE RUN — a run is the walk through SEQUENCE, same as
// GDD §3's "Run ends on squad wipe" framing — not a cross-session save file;
// that's the meta-roster/loot half of §5, explicitly roadmap, not this. Keyed
// by defId ('blade'/'niner'/'wrench'), which is stable across encounters
// even if a future encounter reorders playerSpawns; uid ('p0'..) is not.
let crewProgress = {};

function applyProgress(state) {
  for (const u of state.units) {
    if (u.faction !== 'player') continue;
    const p = crewProgress[u.defId];
    if (!p) continue;
    u.level = p.level; u.xp = p.xp; u.maxHp = p.maxHp; u.hp = p.maxHp;
    // The kit a run has built so far, and any slot not yet spent. The saved
    // list REPLACES the def's starting loadout rather than adding to it —
    // the starting kit is already the first two entries of what was saved.
    if (p.abilities) u.abilities = [...p.abilities];
    u.slots = p.slots || 0;
    // Trinkets are found gear and persist for the run, same as XP. Re-applied
    // through the engine rather than assigned, so their weapon-field bonuses
    // are folded into this encounter's freshly-built weapon.
    if (p.trinkets && p.trinkets.length) applyTrinkets(u, p.trinkets, DATA.trinkets);
  }
}
function saveProgress(state) {
  for (const u of state.units) {
    if (u.faction !== 'player') continue;
    crewProgress[u.defId] = {
      level: u.level, xp: u.xp, maxHp: u.maxHp,
      trinkets: (u.trinkets || []).map(t => t.id),
      abilities: [...(u.abilities || [])],
      slots: u.slots || 0,
    };
  }
}

async function loadData() {
  const [weapons, units, enemies, encounters, hazards, trinkets, abilities] = await Promise.all(
    ['weapons', 'units', 'enemies', 'encounters', 'hazards', 'trinkets', 'abilities'].map(f => fetch(`data/${f}.json`).then(r => r.json())),
  );
  return {
    weapons: weapons.weapons, units: units.units, enemies: enemies.enemies,
    encounters: encounters.encounters, hazards: hazards.hazards, trinkets: trinkets.trinkets,
    abilities: abilities.abilities,
    lines: abilities.lines,
  };
}


let plateSpec = null;
let plateWanted = null;

// The plate's background stack. Until v44 the middle layer was a 55-85%
// black scrim over the whole photograph, which is most of why the board read
// as murk: the yard the fight stands in was painted out before a single tile
// was drawn. v45 (the MST pass) lifts it to 18-42% — still darker toward the
// bottom, where the stage meets the HUD, and the vignette still closes the
// picture into the stage colour so a seated plate never ends in a seam.
function setPlateImage(url) {
  plateWanted = plateWanted && url.startsWith('data:') ? plateWanted : url;
  const scrim = getFigureLook() !== 'painted'
    ? 'linear-gradient(rgba(7,8,11,0.18), rgba(7,8,11,0.42))'
    : 'linear-gradient(rgba(7,8,11,0.55), rgba(7,8,11,0.85))';
  plate.style.backgroundImage =
    `radial-gradient(ellipse 78% 82% at 50% 58%, transparent 58%, #07080b 100%), ` +
    `${scrim}, ` +
    `radial-gradient(ellipse at 50% 30%, rgba(111,168,201,0.06), transparent 60%), ` +
    `url(${url})`;
  plate.classList.toggle('cut', url.startsWith('data:'));
}

// One cut per plate per session (mstcut.js flattenImage, in platecut.js's worker): the photograph
// snapped to bands fitted to itself and lifted, drawn nearest — the backdrop
// on the same grid as the figures standing in it. Swallowed on failure: a
// nicety may never be why the yard does not appear.
const plateCuts = new Map();
let plateWorker = null, plateJobs = 0;
function cutPlate(url) {
  if (plateCuts.has(url)) return plateCuts.get(url);
  const job = new Promise(resolve => {
    const img = new Image();
    img.onload = () => {
      try {
        if (!plateWorker) plateWorker = new Worker(new URL('./platecut.js?v=1', import.meta.url), { type: 'module' });
        const c = document.createElement('canvas');
        c.width = img.naturalWidth; c.height = img.naturalHeight;
        const cx = c.getContext('2d');
        cx.drawImage(img, 0, 0);
        const d = cx.getImageData(0, 0, c.width, c.height);
        const id = ++plateJobs;
        const onMsg = e => {
          if (e.data.id !== id) return;
          plateWorker.removeEventListener('message', onMsg);
          if (e.data.error) { resolve(null); return; }
          cx.putImageData(new ImageData(new Uint8ClampedArray(e.data.buf), e.data.w, e.data.h), 0, 0);
          resolve(c.toDataURL('image/png'));
        };
        plateWorker.addEventListener('message', onMsg);
        plateWorker.postMessage({ id, buf: d.data.buffer, w: c.width, h: c.height,
          opts: { colours: 28, lift: 0.3 } }, [d.data.buffer]);
      } catch { resolve(null); }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
  plateCuts.set(url, job);
  return job;
}

function fitPlate() {
  if (!plate) return;
  if (!plateSpec || !layout || !state) { plate.style.backgroundImage = 'none'; return; }
  const g = state.grid;
  const span = g.cols + g.rows - 2;               // the diamond, in tiles
  // The board diamond's centre and half-height, in BOARD units — the same
  // arithmetic render.js's toScreen does, done once for the whole shape.
  const cxBoard = layout.originX + ((g.cols - 1) - (g.rows - 1)) / 2 * (TILE_W / 2);
  const cyBoard = layout.originY + span * (TILE_H / 2) / 2;
  const halfHBoard = span * (TILE_H / 2) / 2;

  // offsetLeft/offsetTop are LAYOUT positions and ignore the camera's
  // transform, which is what we want: the plate is placed against the
  // board's untransformed box and then carries the same --cam as the canvas.
  const cxPx = canvas.offsetLeft + cxBoard * cssScale;
  const cyPx = canvas.offsetTop + cyBoard * cssScale;
  const halfHPx = halfHBoard * cssScale;

  const h = halfHPx / plateSpec.halfH;
  const w = h * (plateSpec.w / plateSpec.h);
  plate.style.width = `${Math.round(w)}px`;
  plate.style.height = `${Math.round(h)}px`;
  plate.style.left = `${Math.round(cxPx - plateSpec.cx * w)}px`;
  plate.style.top = `${Math.round(cyPx - plateSpec.cy * h)}px`;
}


// ── zoom ───────────────────────────────────────────────────────────
// Owner, 2026-09-05: "should be zoomed in more. readability and
// comprehension in general is hard."
//
// v25 made the FIT a floor rather than a ceiling (MIN_TILE_W) so a phone
// could overflow the stage instead of delivering a 32px tile as a 32px
// tile. That was the right shape and the wrong amount, and picking a
// better single number is guesswork: how big a tile needs to be depends on
// the screen, the distance it is held at, and the eyes reading it — none of
// which this code can measure. So the number is the PLAYER'S now.
//
// It multiplies whatever fitCanvas would otherwise have chosen, so 1.0 is
// still "as big as legibility demands, no bigger than the board needs", and
// every other value is a deliberate departure from it. Persisted, because a
// zoom you have to set again every encounter is a setting you stop using.
const ZOOM_KEY = 'turfZoom';
const ZOOM_MIN = 0.7, ZOOM_MAX = 2.6;
// The default is above 1 on purpose. Fitting the whole board is what this
// game's full-information promise wants and it is NOT what a phone can
// deliver legibly, and when those two disagree the owner has now said twice
// which way to go. Zoom out is one tap away and it remembers.
const ZOOM_DEFAULT = 1.35;
// How far the opening shot may back out to get everybody in. Below this a
// phone would be showing everyone and nobody could read them.
const ZOOM_OPENING = 0.8;
let userZoom = ZOOM_DEFAULT, zoomChosen = false;
try {
  const saved = parseFloat(localStorage.getItem(ZOOM_KEY));
  if (Number.isFinite(saved)) zoomChosen = true, userZoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, saved));
} catch { /* private mode: the default is fine */ }

function setZoom(z, animate = false) {
  const next = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z));
  if (Math.abs(next - userZoom) < 0.001) return;
  userZoom = next; zoomChosen = true;
  try { localStorage.setItem(ZOOM_KEY, String(userZoom)); } catch { /* ignore */ }
  fitCanvas();
  focusCamera(animate);
  updateZoomUi();
}
// The box around everybody standing, plus whatever the mission is about, in
// board pixels: heads and name plates above, feet and tile below.
function castBox() {
  const pts = state.units.filter(u => u.hp > 0).map(u => toScreen(layout, u.x, u.y));
  for (const k of state.extract) { const [x, y] = k.split(',').map(Number); pts.push(toScreen(layout, x, y)); }
  const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
  const x0 = Math.min(...xs) - TILE_W * 0.6, x1 = Math.max(...xs) + TILE_W * 0.6;
  const y0 = Math.min(...ys) - SPRITE_H - 10, y1 = Math.max(...ys) + TILE_H * 0.7;
  return { w: x1 - x0, h: y1 - y0, x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
}
// A fight opens with every rival on screen, as far as the figures stay
// readable. Not for a player who has set a zoom: that number is theirs.
// Answers whether everybody made it in.
function frameOpening() {
  const box = castBox();
  const fits = Math.min((stage.clientWidth - 12) / box.w, (stage.clientHeight - 12) / box.h);
  if (!zoomChosen) {
    const floored = Math.max(Math.min((stage.clientWidth - 8) / layout.width, (stage.clientHeight - 8) / layout.height), MIN_TILE_W / TILE_W);
    userZoom = Math.min(ZOOM_DEFAULT, Math.max(ZOOM_OPENING, fits / floored));
    fitCanvas(); updateZoomUi();
  }
  if (cssScale > fits + 0.05) return false;
  camera.centerOn(box.x, box.y, false);
  return true;
}
function updateZoomUi() {
  if (zoomOut) zoomOut.disabled = userZoom <= ZOOM_MIN + 0.001;
  if (zoomIn) zoomIn.disabled = userZoom >= ZOOM_MAX - 0.001;
  if (zoomFit) zoomFit.classList.toggle('on', Math.abs(userZoom - fitZoom()) < 0.02);
}

// The zoom at which the WHOLE board is on screen. fitCanvas takes the raw
// fit, raises it to the MIN_TILE_W legibility floor, and then multiplies by
// the player's zoom — so getting back to a true fit means dividing the floor
// back out, not setting the zoom to 1.
function fitZoom() {
  if (!layout || !stage.clientWidth) return 1;
  const raw = Math.min((stage.clientWidth - 8) / layout.width, (stage.clientHeight - 8) / layout.height);
  const floored = Math.max(raw, MIN_TILE_W / TILE_W);
  return Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, raw / floored));
}


// ── what the screen is not showing you ─────────────────────────────
// Zooming in far enough to read a face is zooming in far enough to push
// half the board off screen, and this game's whole contract is that every
// rival's plan is visible before it happens. So anything living that falls
// outside the viewport gets a pip on the edge nearest to it, in its own
// faction colour, carrying the number of units stacked behind that pip and
// a ring when one of them is telegraphing an attack.
//
// It is DOM on the stage rather than paint on the canvas on purpose: a pan
// translates the canvas via the compositor without repainting, so a marker
// drawn into the board would slide away with the very thing it points at.
const EDGE_PAD = 16;
function updateOffscreen() {
  if (!offscreenEl) return;
  if (!state || !layout || !camera || state.result) { offscreenEl.innerHTML = ''; return; }
  const view = camera.viewRect();
  if (!view) { offscreenEl.innerHTML = ''; return; }
  const w = stage.clientWidth, h = stage.clientHeight;
  const threats = state.turn === 'player' ? incomingThreats(state) : new Map();
  // Bucketed by edge cell so six rivals off the same side are one pip that
  // says "6", not six pips fighting for the same 18 pixels.
  const buckets = new Map();
  for (const u of state.units) {
    if (u.hp <= 0) continue;
    const p = toScreen(layout, u.x, u.y);
    const inside = p.x >= view.x0 && p.x <= view.x1 && p.y >= view.y0 && p.y <= view.y1;
    if (inside) continue;
    // Board point -> stage point, then clamped to the stage's own edge.
    const sx = (p.x - view.x0) / (view.x1 - view.x0) * w;
    const sy = (p.y - view.y0) / (view.y1 - view.y0) * h;
    const cx = Math.max(EDGE_PAD, Math.min(w - EDGE_PAD, sx));
    const cy = Math.max(EDGE_PAD, Math.min(h - EDGE_PAD, sy));
    const key = `${u.faction}:${Math.round(cx / 40)}:${Math.round(cy / 40)}`;
    let b = buckets.get(key);
    if (!b) { b = { cx, cy, n: 0, faction: u.faction, danger: false }; buckets.set(key, b); }
    b.n++;
    if (threats.has(u.uid) || (state.telegraph && state.telegraph.has(u.uid)
        && state.telegraph.get(u.uid).type === 'attack')) b.danger = true;
  }
  offscreenEl.innerHTML = '';
  for (const b of buckets.values()) {
    const el = document.createElement('div');
    el.className = 'pip' + (b.danger ? ' danger' : '');
    el.style.left = `${b.cx}px`;
    el.style.top = `${b.cy}px`;
    el.style.color = b.faction === 'player' ? PAL.PLAYER
      : b.faction === 'objective' ? PAL.OBJECTIVE_EDGE : PAL.ENEMY;
    el.textContent = String(b.n);
    offscreenEl.appendChild(el);
  }
}

function fitCanvas() {
  const availW = stage.clientWidth - 8, availH = stage.clientHeight - 8;
  if (!layout || availW <= 0 || availH <= 0) return;
  let scale = Math.min(availW / layout.width, availH / layout.height);
  // FITTING THE WHOLE BOARD AND MAKING IT LEGIBLE ARE DIFFERENT REQUESTS,
  // and on a phone they disagree: an 11-tile grid in portrait fits at about
  // 1.0-1.3x, which delivers a 32px tile as a 32px tile. v24 shipped that
  // and the owner's verdict was that things were hard to see. So the fit is
  // a FLOOR now, not a ceiling — below MIN_TILE_W the board is allowed to
  // overflow the stage and camera.js gives it somewhere to look and a way
  // to look elsewhere. On a desktop viewport the fit already clears the
  // floor and nothing about this changes.
  // MEASURED, NOT ASSUMED. Filling the leftover height was tried first and
  // rejected on the screenshot: an isometric 11x9 board is wide and short
  // (320x222) while a phone in portrait is tall and narrow, so zooming until
  // the height is full crops nearly half the width — and a game whose whole
  // contract is that you can see every enemy's plan cannot show you half the
  // enemies. The vertical letterbox is geometry, not waste; the encounter
  // photo shows through it.
  scale = Math.max(scale, MIN_TILE_W / TILE_W);
  // The player's own multiplier, on top of whatever the fit and the
  // legibility floor between them decided. Applied BEFORE the tenths
  // snapping below so a zoomed board is still snapped, not left on a
  // fractional scale that resamples the art.
  scale *= userZoom;
  // Snapped to the nearest TENTH, not a whole step: a wide grid (backlot is
  // 11 tiles across) is width-bound on a phone in portrait, where the fit
  // is rarely more than ~1.0-1.3x to begin with — whole/half-integer
  // snapping (tried first) rounded nearly all of that back down to a flat
  // 1x, throwing away real width headroom for the sake of a crispness
  // difference nobody would actually see at these scales. Tenths keep
  // enough of the "multiple of a whole pixel" idea to stay reasonably
  // crisp while using the screen — the render.js SIDE_MARGIN trim is the
  // other half of the same fix, freeing width headroom for this to round
  // into in the first place.
  if (scale >= 1) scale = Math.floor(scale * 10) / 10;
  scale = Math.max(scale, 0.5);
  canvas.style.width = `${Math.round(layout.width * scale)}px`;
  canvas.style.height = `${Math.round(layout.height * scale)}px`;
  cssScale = scale;
  fitPlate();
  if (camera) { camera.recenter(); focusCamera(); }
  updateOffscreen();
}
let cssScale = 1;
window.addEventListener('resize', fitCanvas);
// The stage does not only change size when the WINDOW does. The bottom bar
// grows a row when a selected operator is carrying momentum and shrinks
// again when it spends it, and the toast wraps to two lines on a phone —
// each of those takes height away from #stage with no resize event to
// notice it, leaving the board scaled for a viewport that no longer exists
// (measured: 644px of board in a 620px stage on desktop, clipped top and
// bottom). Observing the element itself is the only thing that catches it.
if (typeof ResizeObserver === 'function') new ResizeObserver(() => fitCanvas()).observe(stage);

// Where the camera should be looking right now, in board coordinates. One
// function, consulted after every state change, because "somewhere to look"
// is a property of the game state and not of whoever last called it: the
// operator you have selected, or — during the enemy phase — whichever enemy
// is currently acting, which is the whole answer to "I can't see who is
// going where".
function focusCamera(animate = true) {
  if (!camera || !state || !layout) return;
  const u = state.actingUid ? getUnit(state, state.actingUid)
    : state.selected ? getUnit(state, state.selected)
    : state.cursor ? state.cursor : null;
  if (!u) return;
  const p = toScreen(layout, u.x, u.y);
  camera.centerOn(p.x, p.y - SPRITE_H / 2, animate);
}

function boot(seed) {
  const encounter = DATA.encounters.find(e => e.id === SEQUENCE[seqIndex]);
  // The scrim rides in the plate's own background stack: a gradient left on
  // #stage would paint behind this child, not over it, and a busy photograph
  // under the HUD text is exactly what the scrim is for.
  const file = encounter.background ? encounter.background.split('/').pop() : null;
  const spec = file && PLATES[file];
  if (spec && plate) {
    // The plate's pixel size is DECLARED, not read off a loaded Image: the
    // placement has to be right on the first paint, and an onload that
    // arrives a frame later would show the yard in the wrong place first.
    plateSpec = spec;
    // Layer 1 is a vignette that closes the plate into the stage colour.
    // Seating the picture on the board means it no longer covers the whole
    // viewport — a phone in portrait leaves ~40px of stage above and below —
    // and a photograph that simply STOPS draws a hard horizontal seam. Fading
    // it out costs nothing and is what the dark edges of these plates already
    // do on their own.
    setPlateImage(encounter.background);
    // The cut plate (v45) replaces the photograph once it is ready. The
    // photograph goes up first so the yard is never missing for a frame.
    if (getFigureLook() !== 'painted') {
      const want = encounter.background;
      cutPlate(want).then(url => { if (url && plateWanted === want) setPlateImage(url); });
    }
  } else {
    plateSpec = null;
    if (plate) plate.style.backgroundImage = 'none';
  }
  state = createEncounterState(encounter, DATA.units, DATA.weapons, DATA.enemies, seed, DATA.hazards, DATA.trinkets);
  play.begin(encounter.id, seqIndex);
  offeredOnce.clear();
  applyProgress(state);
  state.moveTiles = new Map();
  state.attackTiles = [];
  state.cursor = null;
  state.rewarded = false;
  layout = computeLayout(state.grid);
  // Backing store at SUPERSAMPLE x the board's logical size; fitCanvas still
  // sets the CSS size from layout.width, so the board occupies the same space
  // and only gains real pixels.
  canvas.width = layout.width * SUPERSAMPLE;
  canvas.height = layout.height * SUPERSAMPLE;
  fitCanvas();
  if (input) input.destroy();
  if (camera) camera.destroy();
  anim.stop(); // a new encounter is a new log — drop any clip still playing from the last one
  camera = createCamera({
    stage, canvas, getLayout: () => layout, getScale: () => cssScale,
    // Pinch on touch and wheel on desktop both land here rather than in
    // camera.js: the camera owns pan, and the zoom is a property of the
    // FIT (fitCanvas), so the two have to stay in one place or a pinch and
    // the +/- buttons would drift apart.
    onZoom: mult => setZoom(userZoom * mult),
    onView: () => updateOffscreen(),
  });
  updateZoomUi();
  input = createInputHandler({
    canvas, getState: () => state, getLayout: () => layout, onChange,
    // A drag is a camera move, never an order. Without this, panning the
    // board at high zoom would also walk an operator to wherever the thumb
    // came to rest — the same class of bug as a tap handled twice.
    consumedDrag: () => camera.consumedDrag(),
    clearDrag: () => camera.clearDrag(),
    getAbilities: () => DATA.abilities,
  });
  resultEl.hidden = true;
  enemyPhaseRunning = false;
  lastArrivalCount = 0;
  setToast(objectiveText(state));
  onChange();
  // The opening shot frames the crew, not the top-left corner of the grid —
  // at a zoom where the board overflows, tile (0,0) is a wall and a bin.
  // ...AND whatever the mission is about: a screenshot of the extraction map
  // showed the pads sitting off the edge of the screen on the very frame the
  // player is told to go and stand on them.
  const crew = state.units.filter(u => u.faction === 'player');
  if (!frameOpening() && crew.length) {
    const pts = crew.map(u => ({ x: u.x, y: u.y }));
    for (const k of state.extract) {
      const [x, y] = k.split(',').map(Number);
      pts.push({ x, y });
    }
    for (const o of state.units) if (o.faction === 'objective') pts.push({ x: o.x, y: o.y });
    const mid = pts.reduce((a, q) => ({ x: a.x + q.x / pts.length, y: a.y + q.y / pts.length }), { x: 0, y: 0 });
    const p = toScreen(layout, mid.x, mid.y);
    camera.centerOn(p.x, p.y, false);
  }
}

function setToast(text) { toastEl.textContent = text; }

// Stated once, in words, when the encounter opens — the topbar carries the
// running count after that.
function objectiveText(state) {
  const w = state.win || { mode: 'eliminate' };
  const more = pendingArrivals(state).length;
  const backup = more ? ` ${more} more coming.` : '';
  const clock = w.deadline ? ` You have ${w.deadline} rounds.` : '';
  if (w.mode === 'survive') return `Hold ${w.rounds} rounds. Killing them all also wins.${backup}`;
  if (w.mode === 'extract') {
    return `Get ${w.need} of the crew onto the green tiles.${clock}`
      + ` Lose more than ${countPlayers(state) - w.need} and it's over.`;
  }
  if (w.mode === 'destroy') return `Break the cache.${clock} Killing them all also wins.`;
  return `Take out every rival on the block.${backup}`;
}

const countPlayers = state => state.units.filter(u => u.faction === 'player').length;

// The topbar's running line. A deadline has to be counted DOWN in the place
// the round number already lives — an objective stated once at the start and
// a clock the player has to track in their head is not full information.
function roundText(state) {
  const w = state.win || { mode: 'eliminate' };
  if (w.mode === 'survive') return `Round ${state.round} / ${w.rounds} — hold`;
  if (w.deadline) {
    const left = w.deadline - state.round + 1;
    return `Round ${state.round} / ${w.deadline} — ${left} left`;
  }
  return `Round ${state.round} — clear them out`;
}

// How an enemy describes its own approach, by behaviour. Teaches the roster's
// vocabulary through play instead of a legend nobody reads.
const MOVE_VERB = {
  charger: 'closes in',
  skirmisher: 'keeps its distance',
  holder: 'works the cover',
  flanker: 'circles around',
};
function moveVerb(state, uid) {
  const u = getUnit(state, uid);
  return (u && MOVE_VERB[u.behaviour]) || 'moves in';
}

// Sound preference, persisted per browser under the same one-key convention
// every other cabinet here uses. Read once at load so a muted player stays
// muted on their next visit rather than being greeted by the shot they
// turned off last time.
const MUTE_KEY = 'turfMuted';
function applyMute() {
  const m = audio.isMuted();
  controls.mute.textContent = m ? 'Sound off' : 'Sound';
  controls.mute.setAttribute('aria-pressed', String(!m));
}
try { audio.setMuted(localStorage.getItem(MUTE_KEY) === '1'); } catch { /* private mode */ }
bindActivation(controls.mute, () => {
  audio.setMuted(!audio.isMuted());
  try { localStorage.setItem(MUTE_KEY, audio.isMuted() ? '1' : '0'); } catch { /* private mode */ }
  applyMute();
});
applyMute();
rumble.button(controls.mute);
bindActivation(controls.auto, () => { play.used('auto'); setAuto(!autoOn); });

// The target button says where the blow sends them, in two or three words.
function shoveWord(f) {
  const s = f.shove;
  if (!s) return '';
  if (s.crash) return s.crash.into === 'body' ? ' · into somebody' : ' · into cover';
  return s.thrown ? ' · thrown over' : '';
}

// What a shove ran them into, and what became of it.
function slamText(state, slam) {
  const c = slam.into === 'body' && state.units.find(u => u.hp >= 0 && u.uid !== slam.uid && u.x === slam.x && u.y === slam.y);
  const what = slam.into === 'body' ? (c ? c.name : 'somebody') : 'the cover';
  const after = slam.became === 'gone' ? ' It breaks.' : slam.became === 'rubble' ? ' It comes down.' : '';
  return ` Slammed into ${what} for ${slam.damage} more${slam.killed ? ': down' : ''}.${after}`;
}

// The whole cost of an attack: the blow and what the shove does on top.
const harm = f => (f.shots || 1) * f.damage + (f.extra || 0);

function attackText(state, attackerName, evt) {
  const target = getUnit(state, evt.targetUid);
  const who = target ? target.name : 'the target';
  if (!evt.hit) return `${attackerName} misses ${who}.`;
  let s = `${attackerName} hits ${who} for ${evt.damage}.`;
  if (evt.killed) {
    s += ' Down.';
    if (evt.dropped) {
      const w = state.weaponDefs.find(x => x.id === evt.dropped.weaponId);
      if (w) s += ` Drops a ${w.name}.`;
    }
  } else if (evt.knockback && evt.knockback.thrown) s += ' Thrown over.';
  else if (evt.knockback && evt.knockback.moved && !evt.slam) s += ' Knocked back.';
  if (evt.slam) s += slamText(state, evt.slam);
  // A shove that ends in a stairwell reads as a kill with no damage behind
  // it, so the line has to say what actually did the killing.
  if (evt.hazard) s += ` Into the ${evt.hazard.name.toLowerCase()}.`;
  return s;
}

// The freshest log entry names what just happened; `watchedUid` is whoever was
// selected when the board was last handed back, so a move can be compared
// against the incoming total that operator was looking at before it.
let watchedUid = null;
function notePlay() {
  if (!state) return;
  // ONE CURSOR, kept by the reader. onChange runs several times per action, so
  // asking "what is the freshest log entry" counts the same move once per
  // repaint — measured, it reported three moves for one tap. playlog.js walks
  // from where it stopped instead, and a bare-node gate holds that.
  play.observe(state.log, {
    isPlayerActor: e => {
      const u = getUnit(state, e.uid || e.attackerUid);
      return !!u && u.faction === 'player';
    },
    threats: state.turn === 'player' ? incomingThreats(state) : null,
    hpOf: uid => { const u = getUnit(state, uid); return u ? u.hp : null; },
  });
  play.round(state.round);
  if (state.turn === 'player' && !state.result) {
    play.armed();
    watchedUid = state.selected || watchedUid;
    if (watchedUid) play.watch(incomingThreats(state), watchedUid);
  } else {
    play.disarmed();
  }
}

function onChange() {
  // THE CHOKE POINT, which is why the play log reads here and not in the five
  // command handlers: a reader wired per handler is a reader that misses the
  // sixth one somebody adds later. The kind of command is taken from the log's
  // own freshest entry, so this cannot disagree with what actually happened.
  notePlay();
  // sync BEFORE the render: it reads whatever combat.js appended to state.log
  // during the action that triggered this call, so the frame we are about to
  // paint is already the first frame of any clip that action started.
  anim.sync(state);
  render(canvas, state, layout, anim);
  updateHud();
  focusCamera();
  // A player picking up a drop is the freshest log entry right after a
  // move that landed on one (combat.js's pickUpDropAt) — attacks/enemy
  // turns get their own toast text elsewhere, so this only fires for the
  // one event nothing else already narrates.
  const lastLog = state.log[state.log.length - 1];
  if (lastLog && lastLog.type === 'pickup') {
    const u = getUnit(state, lastLog.uid);
    // The log entry carries its own name now, so this reads the same whether
    // a body left its gun or what was in its pockets.
    if (u && lastLog.name) setToast(`${u.name} picks up a ${lastLog.name}.`);
  }
  if (state.result) { finishEncounter(state.result); return; }
  if (state.turn === 'enemy' && !enemyPhaseRunning) runEnemyPhase();
}

// checkWinLoss (combat.js) can flip state.result from more than one call
// site in a single enemy phase's worth of ticks, so the reward has to be
// idempotent per encounter rather than tied to "the first time we noticed" —
// state.rewarded (set false in boot()) is the guard.
let resultTimer = null;
function finishEncounter(result) {
  // The last body is still falling. Let it land before the card covers it.
  const wait = anim.busyFor();
  if (wait > 0) {
    clearTimeout(resultTimer);
    const was = state;
    resultTimer = setTimeout(() => { if (state === was) finishEncounter(result); }, wait + 450);
    return;
  }
  play.finish(result);
  if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; }
  let xpEvents = [];
  if (result === 'win' && !state.rewarded) {
    state.rewarded = true;
    xpEvents = awardXp(state);
    saveProgress(state);
  }
  showResult(result, xpEvents);
}

// The enemy phase's two beats. LOOK_MS is the pause on "X is up" before it
// moves; ACT_MS is the pause after it has, to read what happened.
const LOOK_MS = 340, ACT_MS = 520;

function runEnemyPhase() {
  enemyPhaseRunning = true;
  audio.enemyTurn();
  setToast('Enemy turn…');
  // Two beats per enemy, not one. LOOK first — mark whoever is up, point the
  // camera at it, and hold — then ACT. Resolving both in the same frame is
  // what made this phase read as "fighters bump into each other": the unit
  // that moved and the unit that hit you were only ever seen after the fact,
  // in their new positions, with nothing on screen tying either to a name.
  const look = () => {
    const next = peekEnemyQueue(state);
    if (next) {
      state.actingUid = next;
      const u = getUnit(state, next);
      setToast(`${u.name} is up…`);
      render(canvas, state, layout, anim);
      focusCamera();
      setTimeout(tick, LOOK_MS);
    } else {
      tick();
    }
  };
  const tick = () => {
    const step = stepEnemyPhase(state);
    anim.sync(state); // enemy moves and attacks animate on the same path player ones do
    render(canvas, state, layout, anim);
    focusCamera();
    updateHud();
    // An arrival is the one thing that happens between rounds with nobody
    // acting, so it gets its own line rather than being noticed later.
    const arrived = state.log.filter(e => e.type === 'arrive');
    if (arrived.length > lastArrivalCount) {
      lastArrivalCount = arrived.length;
      setToast(`${arrived[arrived.length - 1].name} arrives.`);
    }
    if (step && !step.done) {
      // Name the archetype in the narration rather than adding a fifth
      // marker to the board: drawTelegraph already shows WHERE each enemy
      // will stand and WHO it hits, which is the behaviour made visible —
      // another icon on top of that is icon soup, not information.
      const line = step.attacked
        ? attackText(state, step.name, step.attacked)
        : (step.moved ? `${step.name} ${moveVerb(state, step.uid)}.` : `${step.name} holds.`);
      setToast(line);
    }
    if (state.result) { enemyPhaseRunning = false; finishEncounter(state.result); return; }
    if (step && step.done) {
      enemyPhaseRunning = false; state.actingUid = null;
      setToast('Your move.'); onChange();
      if (autoOn) autoStep();
      return;
    }
    setTimeout(look, Math.max(ACT_MS, anim.busyFor() + 160));
  };
  setTimeout(look, Math.max(350, anim.busyFor() + 120));
}


// The kit of whoever is selected. Rebuilt on every state change rather than
// toggled, because affordability moves under the player's feet — a unit that
// has just run can pay for something it could not a moment ago, and a stale
// button is worse than no button.
const offeredOnce = new Set();
function offerOnce(key) { if (!offeredOnce.has(key)) { offeredOnce.add(key); play.offered(key); } }

function renderAbilities() {
  abilitiesEl.innerHTML = '';
  const sel = state.selected ? getUnit(state, state.selected) : null;
  if (!sel || state.turn !== 'player' || state.result) { input && input.disarm(); return; }
  // Reload first, and only for something that carries a magazine. It is an
  // ability in every sense that matters here — it costs the action, it is
  // mutually exclusive with the rest, and it is the one the board should
  // offer loudest when the gun is dry.
  const mag = magOf(sel.weapon);
  if (mag != null) {
    const full = roundsLeft(sel) >= mag;
    const btn = document.createElement('button');
    btn.className = 'abilityBtn reload';
    btn.disabled = full || sel.actedAction;
    btn.title = full ? 'Already loaded' : 'Reload — costs your action, never your move';
    btn.innerHTML = `<span>Reload</span><span class="cost">${roundsLeft(sel)}/${mag}</span>`;
    btn.dataset.control = 'reload';
    offerOnce('reload');
    bindActivation(btn, () => input.reloadSelected());
    abilitiesEl.appendChild(btn);
  }
  for (const ab of abilitiesFor(sel, DATA.abilities)) {
    const ok = canAfford(sel, ab);
    const btn = document.createElement('button');
    btn.className = 'abilityBtn' + (input && input.armedAbility() === ab.id ? ' armed' : '');
    btn.disabled = !ok;
    // The reason it is unavailable goes in the tooltip AND the toast on tap:
    // "needs 3 momentum, has 1" is a instruction to go and run, which is the
    // behaviour this whole economy is trying to buy.
    // The LINE is on the button, because a skill's category is what tells the
    // player what a build IS — two Shiv skills on one operator is a
    // positioning crew, and that only reads if the lines are visible.
    // A skill the weapon cannot use stays on screen and says why: GDD §5.1's
    // payoff is a build coming alive when a weapon drops, and a skill the
    // player never saw is a payoff they will not notice arriving.
    const line = (DATA.lines.find(l => l.id === ab.line) || {}).name || '';
    btn.title = ok ? `${line} — ${ab.blurb}` : `${ab.name} — ${whyNot(sel, ab)}`;
    if (!weaponSuits(sel, ab)) btn.classList.add('inert');
    btn.innerHTML = `<span class="nm">${ab.name}<em>${line}</em></span><span class="cost">${ab.cost}</span>`;
    btn.dataset.control = `ability-${ab.id}`;
    offerOnce(ab.id);
    bindActivation(btn, () => {
      input.armAbility(ab.id);
    });
    abilitiesEl.appendChild(btn);
  }
}


// ── auto-battle ──────────────────────────────────────────────────────
// A switch, not a difficulty. It plays the PLAYER side with autoplay.js's
// tactical bot at the same pace a person would, through the same command
// functions a tap calls — so what you are watching is the real game, not a
// simulation of it, and anything that looks wrong on screen is wrong.
let autoOn = false, autoTimer = null;
// How many arrivals have already been narrated, so the toast fires once each.
let lastArrivalCount = 0;

function setAuto(on) {
  autoOn = on;
  controls.auto.setAttribute('aria-pressed', on ? 'true' : 'false');
  if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; }
  if (on) {
    input && input.disarm();
    autoStep();
  } else {
    setToast('Auto off — your move.');
  }
  onChange();
}

// One operator per tick. Stepping rather than looping is what makes it
// watchable: the camera follows each unit as it acts, which is the same
// LOOK-then-ACT rhythm the enemy phase got in this version.
function autoStep() {
  if (!autoOn || !state || state.result || state.turn !== 'player') return;
  const next = state.units.find(u => u.faction === 'player' && u.hp > 0 && canUnitAct(u));
  if (!next) {
    setToast('Auto — ending turn.');
    autoTimer = setTimeout(() => { if (autoOn) input.endTurn(); }, AUTO_MS);
    return;
  }
  state.actingUid = next.uid;
  setToast(`Auto — ${next.name}.`);
  onChange();
  autoTimer = setTimeout(() => {
    if (!autoOn) return;
    autoTurn(state, next, DATA.abilities);
    state.actingUid = null;
    input.refreshSelectionOverlay(state);
    onChange();
    autoTimer = setTimeout(autoStep, Math.max(AUTO_MS, anim.busyFor() + 120));
  }, AUTO_MS);
}

const AUTO_MS = 420;

function updateHud() {
  const focused = document.activeElement?.dataset?.control;
  $('fieldGuide').textContent = fieldGuide(state, DATA.abilities);
  updateOffscreen();
  topbar.turn.textContent = state.turn === 'player' ? 'Your Turn' : 'Enemy Turn';
  topbar.turn.className = state.turn === 'enemy' ? 'enemy' : '';
  // The objective is shown, always. A survive-N goal the player cannot see is
  // a hidden win condition in a game whose whole premise is full information —
  // they would play to eliminate, which on these rosters is how you lose.
  topbar.round.textContent = roundText(state);
  controls.endTurn.disabled = state.turn !== 'player' || !!state.result;
  controls.cancel.disabled = state.turn !== 'player' || !!state.result || !state.selected;


  squadEl.innerHTML = '';
  for (const u of state.units.filter(u => u.faction === 'player')) {
    const btn = document.createElement('button');
    btn.className = 'unitBtn' + (u.hp <= 0 ? ' dead' : '') + (state.selected === u.uid ? ' selected' : '') + (u.hp > 0 && !canUnitAct(u) ? ' done' : '');
    btn.dataset.control = `unit-${u.uid}`;
    btn.disabled = u.hp <= 0 || state.turn !== 'player';
    const frac = Math.max(0, u.hp / u.maxHp);
    const portrait = u.portrait ? `<img class="portrait" src="${u.portrait}" alt="">` : '';
    btn.innerHTML = `${portrait}<span class="info"><span class="nm">${u.name} · Lv${u.level}</span><span class="hpTrack"><span class="hpFill" style="width:${frac * 100}%;background:${frac > 0.5 ? PAL.HP_GOOD : frac > 0.25 ? PAL.HP_MID : PAL.HP_BAD}"></span></span></span>`;
    bindActivation(btn, () => input.selectByUid(u.uid));
    squadEl.appendChild(btn);
  }

  renderAbilities();
  renderTargets();

  const sel = state.selected ? getUnit(state, state.selected) : null;
  if (sel) {
    if (sel.portrait) { selPortraitEl.src = sel.portrait; selPortraitEl.hidden = false; }
    else selPortraitEl.hidden = true;
    // The weapon numbers shown here are the EFFECTIVE ones (sel.weapon is the
    // base plus trinkets — combat.js's recomputeWeapon), so a player reads the
    // range and damage the unit will actually fire with, not the catalogue
    // value. The trinket list is named separately so the bonus is attributable
    // rather than an unexplained number.
    const carried = (sel.trinkets || []).map(t => t.name).join(', ');
    selTextEl.innerHTML = `<b>${sel.name}</b> · Lv${sel.level} (${sel.xp}/${xpToNext(sel.level)} xp) · ${sel.weapon.name} (rng ${sel.weapon.range}, dmg ${sel.weapon.damage})<br>`
      + `move: ${sel.actedMove ? 'used' : 'ready'} · act: ${sel.actedAction ? 'used' : 'ready'}`
      + aimText(state)
      + ammoText(sel)
      + momentumText(sel)
      + canHitText(state, sel)
      + incomingText(state, sel)
      + forecastText(state)
      + (carried ? `<br>carrying: ${carried}` : '');
  } else {
    selPortraitEl.hidden = true;
    selTextEl.textContent = state.turn === 'player' ? 'Select an operator.' : '';
  }
  if (focused) {
    const replacement = document.querySelector(`[data-control="${CSS.escape(focused)}"]`);
    if (replacement && !replacement.disabled) replacement.focus({ preventScroll: true });
  }
}

// These use the same decision path as a board tap, including the firing-position
// choice. Large controls make overlapping sprites optional on a phone.
function renderTargets() {
  const row = $('targets'); row.replaceChildren();
  const sel = state.selected && getUnit(state, state.selected);
  if (!sel || state.turn !== 'player' || state.result || sel.actedAction) return;
  const ability = DATA.abilities.find(a => a.id === state.armedAbility);
  const self = ability && ['self', 'adjacent-all'].includes(ability.shape);
  const ids = ability
    ? self ? (state.abilityTiles?.length ? [sel.uid] : []) : (state.abilityTiles || []).map(t => t.uid).filter(Boolean)
    : (state.attackTiles || []);
  for (const uid of [...new Set(ids)]) {
    const target = getUnit(state, uid); if (!target || target.hp <= 0) continue;
    const btn = document.createElement('button');
    btn.className = 'targetBtn'; btn.dataset.control = `target-${uid}`;
    const forecast = state.forecasts?.get(uid);
    const verb = state.aimUid === uid ? 'Confirm suggested shot' : ability ? ability.name : 'Attack';
    btn.textContent = self ? `Use ${ability.name}` : `${verb}: ${target.name} · tile ${target.x + 1},${target.y + 1}`;
    if (!self && forecast) btn.textContent += ` · ${Math.round(forecast.chance * 100)}% · ${forecast.shots > 1 ? `${forecast.shots} x ${forecast.damage}` : harm(forecast)} dmg${shoveWord(forecast)}`;
    bindActivation(btn, () => input.targetByUid(uid));
    row.appendChild(btn);
  }
}

// What the run this unit is carrying is currently worth, spelled out rather
// than left as a pip count to decode. Both halves are named because they are
// the same points spent two ways: attack now and the bonus lands but the
// evasion goes with it; hold fire and the evasion stands through the enemy
// phase. Silent on a unit that has not moved — a line reading "+0 / -0%" on
// every stationary operator is noise, not information.
// The one target the cursor is on, spelled out. The board badge gives the
// odds; this gives the REASON — which is the difference between a number a
// player trusts and a number they suspect. Only for the keyboard/pad cursor,
// because a touch player has no way to point at something without acting on
// it, and the badge already covers them.

// WHAT I CAN DO RIGHT NOW, in words. Owner, 2026-09-05, asked for this
// alongside "what is about to happen": the board already draws a forecast
// badge over every reachable target, but reading five badges scattered
// across an isometric grid and ranking them is work, and at any zoom deep
// enough to be legible some of them are off screen entirely.
//
// state.forecasts is the same map the badges are drawn from — one source,
// so this line and the board can never disagree — sorted best first, with a
// kill called a kill rather than left as a number to compare against a
// health bar somewhere else on screen.
function canHitText(state, sel) {
  if (sel.actedAction || !state.forecasts || !state.forecasts.size) return '';
  const rows = [...state.forecasts.entries()]
    .map(([uid, f]) => ({ u: state.units.find(x => x.uid === uid), f }))
    .filter(r => r.u && r.u.hp > 0)
    .sort((a, b) => (b.f.lethal - a.f.lethal) || (b.f.chance * harm(b.f) - a.f.chance * harm(a.f)));
  if (!rows.length) return '';
  const shown = rows.slice(0, 3).map(r =>
    `${r.u.name} ${Math.round(r.f.chance * 100)}%${r.f.lethal ? ' KILL' : ` for ${harm(r.f)}`}`);
  const more = rows.length > shown.length ? ` (+${rows.length - shown.length} more)` : '';
  return `<br>can hit: ${shown.join(' · ')}${more}`;
}

// And what is coming back the other way, for the operator you are looking
// at. The board carries the same total as a badge over their head; this
// names WHO it is coming from, which is the half a badge cannot hold and
// the half that tells you whether moving would help.
function incomingText(state, sel) {
  if (state.turn !== 'player') return '';
  const t = incomingThreats(state).get(sel.uid);
  if (!t) return '';
  const who = t.sources
    .sort((a, b) => b.damage - a.damage)
    .map(sme => `${sme.name} ${Math.round(sme.chance * 100)}%/${sme.damage}`)
    .join(' · ');
  return `<br><b>incoming ${t.total}${t.lethal ? ' — LETHAL' : ` of ${sel.hp}`}</b>: ${who}`;
}

function forecastText(state) {
  if (!state.cursor || !state.forecasts || !state.forecasts.size) return '';
  const at = state.units.find(u =>
    u.hp > 0 && u.x === state.cursor.x && u.y === state.cursor.y && state.forecasts.has(u.uid));
  if (!at) return '';
  const f = state.forecasts.get(at.uid);
  const why = [];
  if (f.cover) why.push('-30% their cover');
  if (f.evade > 0) why.push(`-${Math.round(f.evade * 100)}% they ran`);
  if (f.bonus > 0) why.push(`+${f.bonus} your run`);
  if (f.extra > 0) why.push(`${f.extra} of it from the shove`);
  if (f.steps > 0) why.push(`${f.steps} tile${f.steps > 1 ? 's' : ''} to close`);
  return `<br>vs ${at.name}: ${Math.round(f.chance * 100)}% for ${harm(f)}`
    + (f.lethal ? ' — KILLS' : ` of ${f.targetHp}`)
    + (why.length ? ` · ${why.join(' · ')}` : '');
}

// What aiming means, in words, while it is happening. Without this the
// board changing under a tap reads as a glitch rather than as a question.
function aimText(state) {
  if (!state.aimUid || !state.aimTiles || !state.aimTiles.length) return '';
  const foe = getUnit(state, state.aimUid);
  const best = state.aimTiles[0];
  return `<br>Firing on ${foe ? foe.name : 'them'}: pick a position`
    + ` (${state.aimTiles.length} on offer, best is ${Math.round(best.forecast.chance * 100)}%)`
    + ` — tap ${foe ? foe.name : 'them'} again to take it`;
}

// Rounds left, and what to do about it. Silent for melee, because "ammo: —"
// on every knife is noise.
function ammoText(sel) {
  const mag = magOf(sel.weapon);
  if (mag == null) return '';
  if (needsReload(sel)) return `<br>EMPTY — reloading costs your action, not your move`;
  return `<br>ammo ${roundsLeft(sel)} / ${mag}`;
}

function momentumText(sel) {
  const mo = sel.momentum || 0;
  if (!mo) return '';
  const bonus = momentumDamage(sel);
  const evade = Math.round(evasionOf(sel, { archetype: 'ranged' }) * 100);
  return `<br>momentum ${mo} · +${bonus} dmg on your swing · -${evade}% to be shot until you use it`;
}

function xpSummaryText(events) {
  if (!events.length) return '';
  return events.map(e => {
    const lvl = e.levelsGained.length ? ` → Lv${e.levelsGained[e.levelsGained.length - 1]}!` : '';
    return `${e.name} +${e.gained} XP${lvl}`;
  }).join(' · ');
}

// The pick. Rebuilt on every change so a spent slot disappears and the next
// one (if any) draws its own three. Continue stays disabled while a slot is
// unspent: the pick is made before the next block, never during one, and a
// slot carried into a fight would be a decision the player forgot they had.
// Under AUTO the first card is taken, so an unattended run never stalls on a
// screen nobody is looking at.
function renderLevelUps() {
  levelUpsEl.innerHTML = '';
  if (!state || state.result !== 'win') { resultAgain.disabled = false; return; }
  let pending = 0;
  for (const u of state.units.filter(x => x.faction === 'player' && x.hp > 0 && x.slots > 0)) {
    const offer = skillOffer(state, u, DATA.abilities);
    if (!offer.length) { u.slots = 0; continue; } // pool exhausted or kit full: the slot pays nothing
    pending++;
    if (autoOn) { learnSkill(state, u.uid, offer[0], DATA.abilities); saveProgress(state); pending--; continue; }
    const block = document.createElement('div');
    block.className = 'levelUp';
    block.innerHTML = `<h2>${u.name} · Lv${u.level} <small>— pick one${u.slots > 1 ? ` (${u.slots} to spend)` : ''}</small></h2>`;
    const row = document.createElement('div');
    row.className = 'offer';
    for (const id of offer) {
      const ab = DATA.abilities.find(a => a.id === id);
      const line = (DATA.lines.find(l => l.id === ab.line) || {}).name || '';
      const btn = document.createElement('button');
      btn.className = 'offerBtn' + (weaponSuits(u, ab) ? '' : ' inert');
      play.offered(`skill:${ab.id}`);
      btn.innerHTML = `<b>${ab.name}</b><em>${line} · costs ${ab.cost}</em><span>${ab.blurb}</span>`;
      bindActivation(btn, e => {
        if (learnSkill(state, u.uid, id, DATA.abilities).ok) {
          play.used(`skill:${id}`);
          saveProgress(state); renderLevelUps();
          if (e.type === 'click') (levelUpsEl.querySelector('button') || resultAgain).focus();
        }
      });
      row.appendChild(btn);
    }
    block.appendChild(row);
    levelUpsEl.appendChild(block);
  }
  if (autoOn) saveProgress(state);
  resultAgain.disabled = pending > 0;
  // The label is REPLACED while picks are pending and RESTORED after, from a
  // copy taken when showResult set it. The first cut only ever overwrote it,
  // so an enabled button still read "Pick 1 skill first" after the pick.
  if (pending > 0) {
    if (!resultAgain.dataset.label) resultAgain.dataset.label = resultAgain.textContent;
    resultAgain.textContent = `Pick ${pending} skill${pending > 1 ? 's' : ''} first`;
  } else if (resultAgain.dataset.label) {
    resultAgain.textContent = resultAgain.dataset.label;
    delete resultAgain.dataset.label;
  }
}

// ---------------------------------------------------------------- the session card
//
// v41 built a reader for what a PERSON did, and through v42 the only way to see
// it was `__turf.play.report()` in a console. This game is played on a phone.
// A reading nobody can reach is a reading that does not exist, so the card is on
// the screen — on the RESULT screen, where a block just ended, and on the TITLE
// screen, which is the only place a QUIT can ever be read: a closed tab files
// its record on the way out and there is no result screen left to put it on.
//
// It is closed by default, one line tall, showing the headline alone. Opening it
// is one tap and the toggle is a real <button>, so it joins menuButtons() and a
// pad-only player reaches it like everything else here.

// One folding of the records, used by the card and by the console hook, because
// two copies of "which rows count" is how two answers start. The site's shared
// store keeps every cabinet's rows; only TURF's own encounter records carry the
// fields summarise() reads, and de-duplicating on the timestamp keeps a session
// that is BOTH in memory and on disk from being counted twice.
async function sessionSummary() {
  let stored = [];
  try {
    const mod = await import('../../hub/playlog.js');
    stored = mod.readPlayLog({ game: 'turf', limit: 400 });
  } catch { /* in-memory only; the reader is a nicety */ }
  // The current session is in memory AND (via the emitter) on disk, so one
  // folding has to drop the duplicates. The key carries the record's own
  // numbers as well as its timestamp: on `at|type|encounter` alone, two blocks
  // filed in the same millisecond collide and a real play is silently thrown
  // away — which is exactly what a seeded history made it do, twice.
  const seen = new Set();
  const rows = [...stored, ...play.records()].filter(r => {
    const k = `${r.at}|${r.type}|${r.encounter}|${r.commands}|${r.seconds}|${r.result || ''}`;
    if (seen.has(k)) return false; seen.add(k); return true;
  });
  return summarise(rows);
}

// The copy button is the point of the whole card: the loop is play → copy →
// paste, which is what turns one session on a sofa into something that can be
// read by somebody who was not holding the phone.
async function copyReport(button, out, summary) {
  const text = reportText(summary, { version: VERSION });
  out.value = text;
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = 'Copied';
  } catch {
    // Clipboard access is gated in plenty of contexts and refusing quietly
    // would look like a dead button. Show the text instead and say so — a
    // selectable textarea is a copy path on every browser there has ever been.
    out.hidden = false;
    out.focus(); out.select();
    button.textContent = 'Select all and copy';
  }
  setTimeout(() => { button.textContent = COPY_LABEL; }, 2600);
}

const COPY_LABEL = 'Copy this reading';

async function renderReport(host) {
  if (!host) return;
  const summary = await sessionSummary();
  const card = reportLines(summary);
  if (!card.ready) { host.hidden = true; return; }   // nothing to say: say nothing
  host.hidden = false;
  host.innerHTML = '';

  const body = document.createElement('div');
  body.className = 'reportBody';
  body.hidden = true;

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'reportToggle';
  toggle.setAttribute('aria-expanded', 'false');
  // Reachable by direction, never the pad's default A — see menuButtons().
  toggle.dataset.secondary = '';
  toggle.innerHTML = `<span><b>Your session</b> · ${escapeHtml(card.headline)}</span>`;
  bindActivation(toggle, e => {
    e.preventDefault();
    const open = body.hidden;
    body.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
  });
  // THE READER DOES NOT MEASURE THE READER. Counting the card as an affordance
  // put the string `report` into its own "offered and never used" list — the
  // card telling you, in the card, that you had not opened the card. anim.js's
  // rule about staying outside what it watches, applied to the instrument.

  const dl = document.createElement('dl');
  for (const line of card.lines) {
    const dt = document.createElement('dt'); dt.textContent = line.label;
    const dd = document.createElement('dd');
    // The only coloured value on the card. A lethal misread is the one reading
    // here that names a bug rather than a preference, so it is allowed to shout.
    dd.innerHTML = /LETHAL/.test(line.value)
      ? escapeHtml(line.value).replace('LETHAL', '<span class="lethal">LETHAL</span>')
      : escapeHtml(line.value);
    if (line.note) { const em = document.createElement('em'); em.textContent = line.note; dd.appendChild(em); }
    dl.append(dt, dd);
  }
  body.appendChild(dl);

  if (card.encounters.length) {
    const blocks = document.createElement('div');
    blocks.className = 'blocks';
    blocks.textContent = card.encounters
      .map(e => `${e.id} ×${e.played}${e.quit ? ` (${e.quit} stopped)` : ''}`)
      .join(' · ');
    body.appendChild(blocks);
  }

  const copy = document.createElement('button');
  copy.type = 'button'; copy.className = 'reportCopy'; copy.textContent = COPY_LABEL;
  copy.dataset.secondary = '';   // reachable, never the default action
  const out = document.createElement('textarea');
  out.className = 'reportOut'; out.readOnly = true; out.hidden = true;
  bindActivation(copy, e => { e.preventDefault(); copyReport(copy, out, summary); });
  body.append(copy, out);

  const foot = document.createElement('p');
  foot.className = 'foot';
  foot.textContent = 'Kept in this browser only. Nothing is uploaded, and there is no leaderboard.';
  body.appendChild(foot);

  host.append(toggle, body);
}

const escapeHtml = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const blocksLeft = n => `Quiet for now. ${n === 1 ? 'One more block' : `${n} more blocks`} to go.`;

function showResult(result, xpEvents = []) {
  resultEl.hidden = false;
  if (result === 'win') audio.win(); else audio.lose();
  const isLastEncounter = seqIndex >= SEQUENCE.length - 1;
  const xpLine = xpSummaryText(xpEvents);
  if (result === 'win' && !isLastEncounter) {
    // A held block and a cleared one are different outcomes and should not
    // share a word — "cleared" over a board still full of rivals reads as a bug.
    const held = state.win && state.win.mode === 'survive'
      && state.units.some(u => u.faction === 'enemy' && u.hp > 0);
    resultTitle.textContent = held ? 'BLOCK HELD' : 'BLOCK CLEARED';
    resultTitle.className = 'win';
    resultBody.textContent = (held ? 'You outlasted them. Move before they regroup.' : blocksLeft(SEQUENCE.length - 1 - seqIndex))
      + (xpLine ? ` (${xpLine})` : '');
    resultAgain.textContent = 'Continue';
  } else if (result === 'win') {
    resultTitle.textContent = 'TURF SECURED';
    resultTitle.className = 'win';
    resultBody.textContent = "Every block on the list. The city doesn't get any nicer, but tonight it's yours."
      + (xpLine ? ` (${xpLine})` : '');
    resultAgain.textContent = 'Run It Back';
  } else {
    resultTitle.textContent = 'CREW DOWN';
    resultTitle.className = 'lose';
    resultBody.textContent = 'Three operators, one block. Not this time.';
    resultAgain.textContent = 'Run It Back';
  }
  renderLevelUps();
  // Async and deliberately not awaited: the result screen must be up before the
  // store answers, and the card appearing a tick later is invisible next to a
  // result screen that waited for a dynamic import to resolve.
  renderReport(reportEls.result);
}

bindActivation(titleStart, e => {
  e.preventDefault();
  if (titleStart.disabled) return;
  audio.unlock(); // a browser only allows a context to start from a gesture
  applyMute();
  titleEl.hidden = true;
  boot(Date.now());
});
bindActivation(resultAgain, e => {
  e.preventDefault();
  if (resultAgain.disabled) return;
  // Winning a non-final encounter advances the sequence; a final win or any
  // loss restarts the run from encounter 1 — see the SEQUENCE comment above.
  // A new run also clears crewProgress: XP/levels are scoped to one run,
  // same as the comment on crewProgress explains.
  const advancing = state.result === 'win' && seqIndex < SEQUENCE.length - 1;
  seqIndex = advancing ? seqIndex + 1 : 0;
  if (!advancing) crewProgress = {};
  boot(Date.now());
});
bindActivation(controls.endTurn, e => { e.preventDefault(); input && input.endTurn(); });
// false: a mouse/touch player tapping Cancel never asked for the keyboard/
// pad reticle to appear — see the comment on cancelSelection in input.js.
bindActivation(controls.cancel, e => { e.preventDefault(); play.cancelled(); input && input.cancelSelection(false); });

// The board reader starts after boot. Menus need their own path so a pad-only
// player can start, choose a skill, continue and retry without reaching for a mouse.
function menuButtons() {
  const menu = !titleEl.hidden ? titleEl : !resultEl.hidden ? resultEl : null;
  if (!menu) return [];
  // A BUTTON INSIDE A CLOSED PANEL IS NOT ON THE MENU. `:not(:disabled)` says
  // nothing about whether a control is on screen, so the session card's Copy
  // button — enabled, and sitting in a collapsed body — became the pad's default
  // A press and a direction step onto nothing. getClientRects() is used rather
  // than offsetParent because these overlays are `position: fixed` and that
  // property is always null on a fixed element (kindling paid for that one).
  const all = [...menu.querySelectorAll('button:not(:disabled)')]
    .filter(b => b.getClientRects().length > 0);
  // A SECONDARY BUTTON IS NEVER THE DEFAULT A PRESS. The pad falls back to
  // buttons[0] when nothing on the menu holds focus, so adding the session
  // card's toggle above Continue silently made A *open the report* instead of
  // starting the next block — caught by pad-menu.cjs, and it would have been a
  // genuinely baffling controller bug. Direction still walks onto it; it just
  // sorts behind everything that advances the game. Reading order is unchanged:
  // this only moves it in the PAD's list.
  const secondary = all.filter(b => b.dataset.secondary !== undefined);
  return secondary.length ? [...all.filter(b => b.dataset.secondary === undefined), ...secondary] : all;
}
watchPad({
  dir(dx, dy) {
    if (!dx && !dy) return;
    const buttons = menuButtons(); if (!buttons.length) return;
    const i = buttons.indexOf(document.activeElement);
    buttons[(i + (dx || dy) + buttons.length) % buttons.length].focus();
  },
  press(i) {
    if (i !== 0) return;
    const buttons = menuButtons(); if (!buttons.length) return;
    const button = buttons.includes(document.activeElement) ? document.activeElement : buttons[0];
    button.click(); // native activation enters the same deduplicated handler
  },
});

// Console/test hook, same shape as every other game's (__hd, __dc, __sj):
// state for inspection, the commands a click ultimately calls, and boot()
// to start a fresh encounter without going through the title screen.
window.__turf = {
  // The figures' look, for the comparison and the gate: `__turf.figures('painted')`.
  figures: v => {
    if (v !== undefined) {
      setFigureLook(v);
      try { localStorage.setItem('turf.figures.v46', getFigureLook()); } catch {}
      if (state && layout) render(canvas, state, layout, anim);
    }
    return getFigureLook();
  },
  state: () => state,
  // WHAT A PERSON DID. `__turf.play.report()` folds this session together with
  // everything the site's shared local log has kept for this cabinet, and
  // prints the one line worth reading first. Local only; nothing is uploaded.
  play: {
    records: () => play.records(),
    summarise,
    // Same folding the on-screen card uses (sessionSummary), so the console and
    // the panel can never give two answers about one session.
    report: async () => {
      const out = await sessionSummary();
      console.log(reportText(out, { version: VERSION }));
      return out;
    },
    // The card's own text, for a gate that wants the words rather than a paint.
    text: async () => reportText(await sessionSummary(), { version: VERSION }),
    // Paint it where it lives, so a harness can open the card without winning.
    card: host => renderReport(host === 'title' ? reportEls.title : reportEls.result),
  },
  layout: () => layout,
  // A way to make the animator DRAW. `anim` itself is already exposed below;
  // what was missing is a repaint, and v35 is why it is worth having: the
  // motion is a TRANSFORM now (anim.js's postureFor), so a pose can be held
  // and photographed instead of caught mid-clip by a screenshot that happened
  // to land on the right millisecond.
  repaint: () => { if (state && layout) render(canvas, state, layout, anim); },
  boot,
  select: uid => input && input.selectByUid(uid),
  move: (uid, x, y) => { const r = moveUnit(state, uid, x, y); onChange(); return r; },
  attack: (uid, targetUid) => { const r = orderAttack(state, uid, targetUid); onChange(); return r; },
  // The ability flow, for the console and the smoke gate: arm() puts the
  // board in ability mode exactly as the button does, ability() resolves one
  // without going through a tap.
  arm: id => input && input.armAbility(id),
  // Tap a TILE, through the real input path. Takes grid coordinates and
  // converts, so a caller never deals in pixels.
  tap: (gx, gy) => {
    const p = toScreen(layout, gx, gy);
    input.tapBoard(p.x, p.y - 4);
  },
  ability: (uid, id, target) => {
    const r = useAbility(state, uid, id, target, DATA.abilities);
    input.refreshSelectionOverlay(state); onChange(); return r;
  },
  endTurn: () => input && input.endTurn(),
  sequence: () => ({ ids: SEQUENCE.slice(), index: seqIndex }),
  setSequenceIndex: i => { seqIndex = i; },
  crewProgress: () => ({ ...crewProgress }),
  learn: (uid, id) => { const r = learnSkill(state, uid, id, DATA.abilities); saveProgress(state); renderLevelUps(); return r; },
  offer: uid => skillOffer(state, getUnit(state, uid), DATA.abilities),
  finish: result => { state.result = result; finishEncounter(result); },
  // The feel layer, exposed for the same reason every other cabinet here
  // exposes its internals: a tween that only exists for 200ms cannot be
  // checked by looking at a screenshot after the fact.
  anim,
  // The camera, for the console and for a gate that has to hold the board
  // still at a known impact rather than catching one mid-blow.
  camera: () => camera,
  audio,
};

if (verEl) verEl.textContent = VERSION;
// The look switch on the title. Relabels itself, persists, and repaints; the
// plate follows on the next boot (it is cut once per encounter).
const lookToggle = $('lookToggle');
function labelLook() {
  if (!lookToggle) return;
  const name = { moving: 'animated', mst: 'still', painted: 'painted' }[getFigureLook()];
  lookToggle.innerHTML = `Look: <b>${name}</b> · tap to compare`;
}
if (lookToggle) {
  labelLook();
  bindActivation(lookToggle, e => {
    e.preventDefault();
    window.__turf.figures(FIGURE_LOOKS[(FIGURE_LOOKS.indexOf(getFigureLook()) + 1) % FIGURE_LOOKS.length]);
    labelLook();
  });
}

loadData().then(data => {
  DATA = data;
  titleStart.disabled = false;
  titleStart.textContent = 'Start';
  // The title screen is the ONLY place a quit can be read: a closed tab files
  // its record on the way out, and by the next visit there is no result screen
  // left to put it on.
  renderReport(reportEls.title);
}).catch(err => {
  titleStart.textContent = 'Failed to load — reload';
  console.error('TURF: failed to load data', err);
});

// The buttons are the discoverable path — a pinch is invisible and a wheel
// does not exist on a phone — and they carry the current percentage so the
// setting is legible rather than a pair of unlabelled arrows.
if (zoomIn) bindActivation(zoomIn, () => setZoom(userZoom * 1.2, true));
if (zoomFit) bindActivation(zoomFit, () => { play.used('fit'); setZoom(fitZoom(), true); });

// Leaving with an encounter still open is not a loss, it is a STOP, and the
// difference is the whole point of recording it. pagehide rather than
// beforeunload because a phone backgrounds a tab instead of closing it.
addEventListener('pagehide', () => { if (play.live) play.abandon('pagehide'); });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden' && play.live) play.abandon('hidden');
});
if (zoomOut) bindActivation(zoomOut, () => setZoom(userZoom / 1.2, true));
window.addEventListener('keydown', e => {
  if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
  if (e.key === '+' || e.key === '=') { setZoom(userZoom * 1.2, true); e.preventDefault(); }
  else if (e.key === '-' || e.key === '_') { setZoom(userZoom / 1.2, true); e.preventDefault(); }
  else if (e.key === '0') { setZoom(ZOOM_DEFAULT, true); e.preventDefault(); }
});
