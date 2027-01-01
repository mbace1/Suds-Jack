import { fieldGuide, bindActivation } from './field-guide.js?v=3';
// Boot, HUD, and the enemy-phase pacing loop. Everything spatial lives in
// combat.js/grid.js/ai.js (pure, tested in bare node — test/smoke.mjs);
// this file is the only place that touches the DOM.
import { PAL } from './palette.js?v=14';
import {
  createEncounterState, getUnit, canUnitAct, stepEnemyPhase, peekEnemyQueue, moveUnit, orderAttack, useAbility,
  AIMS, planAllIntents, skillOffer, learnSkill, incomingArrivals, pendingArrivals, incomingThreats,
  endPlayerTurn, awardXp, xpToNext, applyTrinkets,
} from './combat.js?v=28';
import { keyInto } from './signs.js?v=2';
import { computeLayout, render, toScreen, picturesIn, sampleFor, SPRITE_H } from './render.js?v=41';
import { createCamera } from './camera.js?v=13';
import { createInputHandler } from './input.js?v=34';
import { createAnimator } from './anim.js?v=20';
import { castBodies } from './bodies.js?v=5';
import { bridgeDue, brakeDue } from './floor.js?v=2';
import { PEOPLE, START, EXTRAS, trait, newRun, withCrew, extrasOf, afterFight, keepsakeOffer } from './people.js?v=3';
import { stopsOf, NIGHTS_IN_THEM, readHouse, roll, free, find, meet, fill, settle, nightOver, suggest, defsOf, startOf, canRaise, upbringing, standIns, CAN_RAISE } from './house.js?v=4';
import { armURL } from './arms.js?v=2';
import { momentumDamage, evasionOf } from './momentum.js?v=1';
import { magOf, needsReload, roundsLeft } from './ammo.js?v=3';
import { weaponSuits, findAbility } from './abilities.js?v=7';
import { autoTurn } from './autoplay.js?v=15';
import { layersFor } from './impact.js?v=2';
// What a PERSON did, as opposed to what a bot did — a reader like anim.js, and
// local-only. See the header in playlog.js for the four questions it answers.
import { createPlaylog, hubEmitter, summarise, reportLines, reportText } from './playlog.js?v=2';
import { createCrew, MODES } from './crew.js?v=5';
import { jacket, rail, brings, readWorn, nextFor, wear, ownSkills } from './jackets.js?v=1';
import { MAX_HABITS, habit, spot, offerFrom, teach, forget, readNotebook, nightOf, LAST_NIGHT } from './habits.js?v=5';
import { audio } from './audio.js?v=6';
import { rumble } from '../../hub/rumble.js?v=1';
import { watchPad } from '../../hub/pad.js?v=10';

const $ = id => document.getElementById(id);
const canvas = $('board'), stage = $('stage'), hud = $('hud'), offscreenEl = $('offscreen');
const turnEl = $('turnLabel'), roundEl = $('roundLabel'), toastEl = $('toast'), squadEl = $('squad'), cardsEl = $('cards');
const stripEl = $('strip'), stripText = $('stripText'), confirmBtn = $('confirmBtn'), detailsEl = $('details'), menuEl = $('menu');
const controls = { endTurn: $('endTurnBtn'), mute: $('muteBtn'), auto: $('autoBtn'), view: $('viewBtn'), menu: $('menuBtn'), mode: $('modeBtn') };
const titleEl = $('title'), titleStart = $('titleStart'), verEl = $('ver');
const resultEl = $('result'), resultTitle = $('resultTitle'), resultBody = $('resultBody'), resultAgain = $('resultAgain');
const levelUpsEl = $('levelUps'), lessonEl = $('lesson'), resultRepeat = $('resultRepeat'), titleNight = $('titleNight');
// A RELEASE PIN IS A NUMBER, SO IT LIVES IN ONE FILE. The title screen used to
// carry the version as a literal in index.html, and it had already drifted — the
// page said v42 while VERSIONS.md said v43, which is slaykallio's third-place-a-
// version-lives bug in a second project. It is read from here, written into the
// title at boot, and smoke.mjs fails if it disagrees with the log's top entry.
const VERSION = 'v67';
const reportEls = { result: $('resultReport'), title: $('titleReport') };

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

// Who everybody looks like in this fight. A new fight is a new grid object.
let cast = null, castFor = null;
function bodyOf(u) {
  if (!state) return null;
  if (castFor !== state.grid) { castFor = state.grid; cast = new Map(); }
  if (!cast.has(u.uid)) castBodies(state.units, DATA.encounters.find(e => e.id === state.encounterId), cast);
  return cast.get(u.uid) || null;
}
const headOf = u => (bodyOf(u) ? `art-src/sprites/heads/${bodyOf(u).replace('_', '-')}-head.png` : u.portrait);
const anim = createAnimator({
  bodyOf,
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
// NEW YORK, ONE NIGHT (v52): a rooftop, the last train, the sewer. The seven older
// blocks are a run of their own, from the title.
const NIGHT_RUN = stopsOf(0);
const OLD_BLOCKS = ['the-yard', 'backlot', 'loading-dock', 'warehouse', 'underpass', 'the-crossing', 'the-depot'];
let SEQUENCE = /[?&]run=old/.test(location.search) ? OLD_BLOCKS : NIGHT_RUN;
let seqIndex = 0;
const inNewYork = () => SEQUENCE === NIGHT_RUN;

// GDD.md §5's v1 list, the other half: "XP levels... unlocking small stat
// bumps." Scoped to ONE RUN — a run is the walk through SEQUENCE, same as
// GDD §3's "Run ends on squad wipe" framing — not a cross-session save file;
// that's the meta-roster/loot half of §5, explicitly roadmap, not this. Keyed
// by defId ('blade'/'niner'/'wrench'), which is stable across encounters
// even if a future encounter reorders playerSpawns; uid ('p0'..) is not.
let crewProgress = {};

// WHO LIVES IN THE HOUSE AND WHO WENT OUT TONIGHT (house.js, v65). A scar, a
// loss and a night behind them are for good; a keepsake, a level and what is in
// their hands last one night. KNOWN_KEY is what v60 to v64 kept: how many of the
// nine had been met.
const HOUSE_KEY = 'turf.house', KNOWN_KEY = 'turf.known', CREW_KEY = 'turf.crew';
const kept = (k, dflt) => { try { return JSON.parse(localStorage.getItem(k)) ?? dflt; } catch { return dflt; } };
const keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };
let house = readHouse(kept(HOUSE_KEY, null), Math.max(START, Math.min(PEOPLE.length, Number(kept(KNOWN_KEY, START)) || START)));
const lastCrew = () => { const c = kept(CREW_KEY, []); return Array.isArray(c) ? c : []; };
// Your own three stand if all of them can still go; otherwise the least hurt.
const pickedLast = () => { const c = lastCrew(), can = free(house).map(p => p.id); return c.length === START && new Set(c).size === START && c.every(id => can.includes(id)) ? c : suggest(house, c); };
let chosen = pickedLast(), doorNews = [];
let run = newRun(chosen, roll(house)), offer3 = [], runNews = [], met = null;
const unitDefs = () => [...DATA.units, ...defsOf(house)];
const nameOf = id => (find(house, id) || {}).name || (DATA.units.find(q => q.id === id) || {}).name || 'Somebody';
// Two skills somebody with this in their hands can really use.
function skillsFor(arm, pick) {
  const weapon = DATA.weapons.find(w => w.id === arm), pool = DATA.abilities.filter(a => a.line && a.id !== 'roll' && weaponSuits({ weapon }, a)).map(a => a.id), out = [];
  while (out.length < 2 && pool.length) out.push(pool.splice(Math.floor(pick() * pool.length), 1)[0]);
  return out;
}
// What somebody could teach, and who two of them would bring up.
const kitOf = id => { const p = find(house, id); return p.learned || p.skills || unitDefs().find(u => u.id === id).abilities; };
const suitsArm = (arm, s) => { const a = DATA.abilities.find(q => q.id === s); return !!a && !!a.line && a.id !== 'roll' && weaponSuits({ weapon: DATA.weapons.find(w => w.id === arm) }, a); };
const raisedBy = by => upbringing(house, by, kitOf, suitsArm, arm => DATA.abilities.filter(a => suitsArm(arm, a.id)).map(a => a.id));
const WORN_KEY = 'turf.worn'; let worn = readWorn(kept(WORN_KEY, {}), chosen, house.nights);
const newNight = () => { worn = readWorn(worn, chosen, house.nights); NIGHT_RUN.splice(0, NIGHT_RUN.length, ...stopsOf(house.nights)); run = newRun(chosen, roll(house)); run.worn = { ...worn }; crewProgress = Object.fromEntries(house.people.map(p => [p.id, startOf(p)]).filter(([id, s]) => s).map(([id, s]) => [id, { ...s, abilities: s.abilities || unitDefs().find(u => u.id === id).abilities }])); keep(CREW_KEY, chosen); };

function applyProgress(state) {
  for (const u of state.units) {
    if (u.faction !== 'player') continue;
    const p = crewProgress[u.defId];
    if (inNewYork()) {
      if (p) { const up = (p.level - 1) * 2; u.level = p.level; u.xp = p.xp; u.maxHp += up; u.hp += up; u.abilities = [...p.abilities]; u.slots = p.slots || 0; applyTrinkets(u, p.trinkets.filter(id => DATA.trinkets.some(t => t.id === id)), DATA.trinkets); }
      wear(u, jacket(run.worn && run.worn[u.defId]), s => suitsArm(u.weapon.id, s));
      applyTrinkets(u, extrasOf(run, u.defId), EXTRAS); planAllIntents(state); continue;
    }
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
  // The last fight pays out after the night has been written down (nightOver),
  // so a skill picked on that screen has to be written down again.
  if (state.nightOver) { for (const u of state.units) { const p = u.faction === 'player' && find(house, u.defId); if (p) p.learned = ownSkills(u); } keep(HOUSE_KEY, house); }
  for (const u of state.units) {
    if (u.faction !== 'player') continue;
    crewProgress[u.defId] = {
      level: u.level, xp: u.xp, maxHp: u.maxHp,
      trinkets: (u.trinkets || []).map(t => t.id),
      abilities: ownSkills(u),
      slots: u.slots || 0,
    };
  }
}

// ── what they learned from you (habits.js) ──────────────────────────
// Kept for good, by person: sentences, never bigger numbers. The Yard only,
// until it has been shown that watching your own crew is worth doing.
const HOME = 'the-yard', BOOK_KEY = 'turf.notebook', NIGHT_KEY = 'turf.night';
let notebook = readNotebook(kept(BOOK_KEY, {})), seen = {}, night = 1;
const atHome = () => SEQUENCE[seqIndex] === HOME;
// Where people learn from what you do, and can be left to it.
const learning = () => atHome() || inNewYork();
const farthest = () => Math.max(1, Math.min(LAST_NIGHT, Number(kept(NIGHT_KEY, 1)) || 1));
const crew = createCrew({
  state: () => state, input: () => input, defs: () => DATA.abilities, habits: id => notebook[id] || [],
  blocked: () => !titleEl.hidden || !resultEl.hidden || !menuEl.hidden,
  busy: () => anim.busyFor(), change: () => onChange(),
  mode: id => { viewFree = false; play.used(`mode:${id}`); },
});
// Something was done by hand. What it shows is read off the board as it stood.
function handGiven(p) {
  if (!learning()) return;
  const target = p.target && p.target.all ? p.target.all[0] : p.target, who = getUnit(state, p.uid).defId;
  for (const id of spot(state, { ...p, target }, DATA.abilities)) { seen[who] = seen[who] || {}; seen[who][id] = (seen[who][id] || 0) + 1; }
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


// ── the camera's orders ────────────────────────────────────────────
// camera.js knows how to look; this says at what. Close on whoever is being
// played, wide when nobody is, and wide the moment the plan in hand would be
// answered from outside the close picture.
const NEAR_KEY = 'turf.near';
let near = 1, viewLocked = false, viewHeld = false, viewFree = false;
try { const n = parseFloat(localStorage.getItem(NEAR_KEY)); if (n >= 0.7 && n <= 1.8) near = n; } catch { /* private mode */ }

// What lies on the glass, measured, so the camera composes in what is left.
function insets() {
  const w = stage.clientWidth, h = stage.clientHeight, narrow = w <= 700, flat = h <= 520;
  if (hud.hidden) return { top: 0, right: 0, bottom: 0, left: 0 };
  if (narrow) return { top: 126, right: 4, bottom: Math.min(h * 0.34, 214), left: 4 };
  if (flat) return { top: 44, right: 14, bottom: 58, left: 84 };
  const ui = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ui')) || 1;   // a television's glass is drawn bigger
  return { top: 58 * ui, right: 14, bottom: 104 * ui, left: 112 * ui };
}
function everybody() {
  const out = state.units.filter(u => u.hp > 0).map(u => ({ x: u.x, y: u.y }));
  for (const k of state.extract) { const [x, y] = k.split(',').map(Number); out.push({ x, y }); }
  return out;
}
function focusCamera(animate = true) {
  if (!camera || !state || !layout) return;
  const wide = () => camera.wide(everybody(), animate);
  if (viewLocked || viewHeld || state.result) return wide();
  if (state.turn === 'enemy' || state.actingUid) {
    const u = getUnit(state, state.actingUid); if (!u) return wide();
    const plan = state.enemyPlan && state.enemyPlan.get(u.uid), foe = plan && plan.targetUid && getUnit(state, plan.targetUid);
    const tiles = [u]; if (plan && plan.moveTo) tiles.push(plan.moveTo); if (foe) tiles.push(foe);
    return void camera.close(tiles, animate);
  }
  const sel = state.selected && getUnit(state, state.selected);
  if (!sel) return wide();
  const p = state.plan;
  // A hovering mouse must not move the ground it is hovering over.
  if (p && p.by === 'hover') return;
  if (viewFree && !p) return;
  if (!p) return void camera.close([sel], animate);
  const tiles = [p.ghost || sel, sel], foe = p.targetUid || (typeof p.target === 'string' && p.target);
  if (foe && getUnit(state, foe)) tiles.push(getUnit(state, foe));
  const hurt = p.after && p.after.threats.get(sel.uid);
  if (hurt) for (const t of hurt.sources) { const r = getUnit(state, t.uid); if (r && r.hp > 0) tiles.push(r); }
  camera.close(tiles, animate);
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
const EDGE_PAD = 20;
function updateOffscreen() {
  offscreenEl.replaceChildren();
  if (!state || !layout || !camera || state.result || hud.hidden) return;
  const w = stage.clientWidth, h = stage.clientHeight;
  const threats = state.turn === 'player' ? incomingThreats(state) : new Map();
  // Bucketed by edge cell so six rivals off the same side are one pip that
  // says "6", not six pips fighting for the same 18 pixels.
  const buckets = new Map();
  for (const u of state.units) {
    if (u.hp <= 0) continue;
    const p = toScreen(layout, u.x, u.y), at = camera.toStage(p.x, p.y);
    if (at.x >= -1 && at.x <= w + 1 && at.y >= -1 && at.y <= h + 1) continue;
    const cx = Math.max(EDGE_PAD, Math.min(w - EDGE_PAD, at.x)), cy = Math.max(EDGE_PAD, Math.min(h - EDGE_PAD, at.y));
    const key = `${u.faction}:${Math.round(cx / 40)}:${Math.round(cy / 40)}`;
    let b = buckets.get(key);
    if (!b) { b = { cx, cy, n: 0, faction: u.faction, danger: false }; buckets.set(key, b); }
    b.n++;
    if (threats.has(u.uid) || state.telegraph?.get(u.uid)?.type === 'attack') b.danger = true;
  }
  for (const b of buckets.values()) {
    const el = document.createElement('div');
    el.className = 'pip' + (b.danger ? ' danger' : '');
    el.style.left = `${b.cx}px`; el.style.top = `${b.cy}px`;
    el.style.color = b.faction === 'player' ? '#6fd0ee' : b.faction === 'objective' ? PAL.OBJECTIVE_EDGE : '#ff8a5c';
    el.textContent = String(b.n);
    offscreenEl.appendChild(el);
  }
}
if (typeof ResizeObserver === 'function') new ResizeObserver(() => { if (camera) { camera.refit(); updateOffscreen(); } }).observe(stage);

// The picture under a fight: a block of its own, or a place in New York with floors
// of different heights and, for some, water to stand in.
function frameOf(enc, st) {
  const l = computeLayout(st.grid, enc.picture, st.floor && st.floor.z);
  if (!enc.picture) l.block = enc.id;
  if (st.floor && st.floor.water) l.wet = st.floor.water.tiles;
  return l;
}
function boot(seed) {
  const laid = DATA.encounters.find(e => e.id === SEQUENCE[seqIndex]), encounter = atHome() ? nightOf(laid, night) : inNewYork() ? withCrew(laid, run) : laid;
  seen = {}; crew.stop();
  state = createEncounterState(encounter, unitDefs(), DATA.weapons, DATA.enemies, seed, DATA.hazards, DATA.trinkets);
  play.begin(encounter.id, seqIndex);
  offeredOnce.clear();
  applyProgress(state);
  state.moveTiles = new Map();
  state.attackTiles = [];
  state.cursor = null;
  state.rewarded = false;
  state.plan = null;
  layout = frameOf(encounter, state);
  $('backdrop').className = layout.place && layout.place.back ? 'on' : '';
  // Backing store at SUPERSAMPLE x the board's logical size; fitCanvas still
  // sets the CSS size from layout.width, so the board occupies the same space
  // and only gains real pixels.
  const ss = sampleFor(layout);
  canvas.width = layout.width * ss; canvas.height = layout.height * ss;
  if (input) input.destroy();
  if (camera) camera.destroy();
  anim.stop(); // a new encounter is a new log — drop any clip still playing from the last one
  hud.hidden = false; menuEl.hidden = true; detailsEl.hidden = true;
  viewLocked = viewHeld = viewFree = false; clearTimeout(nextTimer);
  camera = createCamera({
    stage, canvas, behind: $('backdrop'), layout, insets, near, onView: updateOffscreen,
    onZoom: n => { near = n; try { localStorage.setItem(NEAR_KEY, String(n)); } catch { /* private mode */ } },
  });
  input = createInputHandler({
    stage, camera, getState: () => state, getLayout: () => layout, getAbilities: () => DATA.abilities,
    on: {
      change: onChange, order: afterOrder, back: () => play.cancelled(), menu: () => showMenu(menuEl.hidden),
      blocked: () => !titleEl.hidden || !resultEl.hidden || !menuEl.hidden, auto: () => autoOn || crew.driving(), crew: () => crew, hand: handGiven, mode: () => crew.cycle(),
      device: d => { document.documentElement.dataset.device = d; labelControls(); },
      look: held => { viewHeld = held; focusCamera(); },
      point: t => { viewFree = false; if (!state.plan || state.plan.by === 'cursor') camera.keep(t); },
      pan: (dx, dy) => { viewFree = true; camera.pan(dx, dy); },
    },
  });
  resultEl.hidden = true;
  enemyPhaseRunning = false;
  lastArrivalCount = 0; narrated = 0;
  setToast((atHome() && night > 1 ? `Night ${night}. ` : '') + objectiveText(state));
  crew.allow(learning()); controls.mode.hidden = !learning(); controls.auto.hidden = learning(); if (learning() && autoOn) setAuto(false);
  onChange();
  camera.wide(everybody(), false);
  crew.begin();
  audio.music(encounter.picture || null); introOf(encounter);
}

let toastTimer = null;
function setToast(text) { toastEl.textContent = text; clearTimeout(toastTimer); toastTimer = setTimeout(() => { toastEl.textContent = ''; }, 2600); }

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
  if (state.floor) return { rooftops: 'Put them down, or off the roof.', 'end-of-the-line': 'He is too big to put off the train until he is at half.', 'high-steel': 'Keep off the orange row when the beam swings. Leave them on it.', 'last-train': 'Nobody rides on top when the low bridge comes.', sewer: 'The water carries whoever stands in it. Use that.' }[state.encounterId] || `Take out every rival.${backup}`;
  return `Take out every rival on the block.${backup}`;
}

const countPlayers = state => state.units.filter(u => u.faction === 'player').length;

// The topbar's running line. A deadline has to be counted DOWN in the place
// the round number already lives — an objective stated once at the start and
// a clock the player has to track in their head is not full information.
function roundText(state) {
  const w = state.win || { mode: 'eliminate' }, low = bridgeDue(state);
  if (brakeDue(state) === 0) return 'HE PULLS THE BRAKE when this round ends';
  if (low != null && state.floor.bridge.on) return low === 0 ? 'THE BEAM SWINGS when this round ends' : `The beam swings in ${low + 1} rounds`;
  if (low != null) return low === 0 ? 'LOW BRIDGE when this round ends' : `Low bridge in ${low + 1} rounds`;
  if (state.floor && state.floor.water) return `Round ${state.round} · the water pulls ${state.floor.water.by} tiles`;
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
// Two switches kept per browser: the band, and the tape it all plays on.
const flag = (k, dflt) => { try { return (localStorage.getItem(k) ?? dflt) === '1'; } catch { return dflt === '1'; } };
const setFlag = (k, v) => { try { localStorage.setItem(k, v ? '1' : '0'); } catch { /* private mode */ } };
let tape = flag('turf.tape', '1');
function labelSwitches() {
  document.documentElement.dataset.tape = tape ? 'on' : 'off';
  for (const [id, name, on] of [['musicBtn', 'Music', audio.musicOn()], ['tapeBtn', 'Video tape look', tape]]) { $(id).textContent = `${name}: ${on ? 'on' : 'off'}`; $(id).setAttribute('aria-pressed', String(on)); }
}
audio.setMusic(flag('turf.music', '1')); labelSwitches();
bindActivation($('musicBtn'), () => { audio.setMusic(!audio.musicOn()); setFlag('turf.music', audio.musicOn()); labelSwitches(); });
bindActivation($('tapeBtn'), () => { tape = !tape; setFlag('turf.tape', tape); labelSwitches(); });
// Each fight starts the way a rented tape did. It never holds anything up: the
// fight is already running underneath, and it takes no touches.
let introTimer = 0;
function introOf(encounter) {
  const el = $('intro'); clearTimeout(introTimer); el.className = ''; el.hidden = true;
  if (!inNewYork()) return;
  $('introTop').textContent = `Tape ${seqIndex + 1} of ${SEQUENCE.length}`; $('introName').textContent = encounter.name; el.hidden = false; audio.tape();
  introTimer = setTimeout(() => { el.className = 'out'; introTimer = setTimeout(() => { el.hidden = true; }, 340); }, 1050);
}
bindActivation(controls.mode, () => crew.cycle());
bindActivation(controls.auto, () => { play.used('auto'); setAuto(!autoOn); showMenu(false); });

// ── after an order ─────────────────────────────────────────────────
// Whoever just acted keeps the picture until the blow has landed; then, if
// they are finished, the next one who can act steps up on their own.
let nextTimer = null;
function afterOrder(kind, r) {
  viewFree = false; clearTimeout(nextTimer);
  if (kind === 'select' || crew.driving() || !r || !r.ok || state.turn !== 'player') { focusCamera(); return; }
  const was = state;
  nextTimer = setTimeout(() => {
    if (state !== was || state.turn !== 'player' || state.result || autoOn || crew.driving()) return;
    if (!state.selected && !input.nobodyLeft()) input.cycle(1); else focusCamera();
  }, anim.busyFor() + (kind === 'done' ? 60 : 320));
}

// Where the blow sends them, in two or three words.
function shoveWord(f) {
  const s = f.shove;
  if (!s) return '';
  if (s.crash) return { body: ' · into somebody', edge: ' · they catch the edge', wall: ' · into the wall' }[s.crash.into] || ' · into cover';
  return s.thrown ? ' · thrown over' : '';
}

// What a shove ran them into, and what became of it.
function slamText(state, slam) {
  const c = slam.into === 'body' && state.units.find(u => u.hp >= 0 && u.uid !== slam.uid && u.x === slam.x && u.y === slam.y);
  if (slam.into === 'edge') return ` Hanging off the edge, ${slam.damage} more${slam.killed ? ': down' : ''}.`;
  const what = slam.into === 'wall' ? 'the wall' : slam.into === 'body' ? (c ? c.name : 'somebody') : 'the cover';
  const after = slam.became === 'gone' ? ' It breaks.' : slam.became === 'rubble' ? ' It comes down.' : '';
  return ` Slammed into ${what} for ${slam.damage} more${slam.killed ? ': down' : ''}.${after}`;
}

// Who sends them on, in order.
const passWord = f => (f.passes ? ` · ${f.route.slice(1).map(l => (getUnit(state, l.by) || {}).name).join(', then ')} ${f.passes > 1 ? 'send them on' : 'sends them on'}${f.route.at(-1).over || f.over ? ', over the side' : ''}` : '');

// The whole cost of an attack: the blow and what the shove does on top.
const harm = f => (f.shots || 1) * f.damage + (f.extra || 0);

function attackText(state, attackerName, evt) {
  const target = getUnit(state, evt.targetUid);
  const who = target ? target.name : 'the target';
  if (!evt.hit) return evt.dodged ? `${who} slips past it.` : `${attackerName} misses ${who}.`;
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
      return !!u && u.faction === 'player' && !crew.driving();   // what they do by themselves is not what you did
    },
    threats: state.turn === 'player' ? incomingThreats(state) : null,
    hpOf: uid => { const u = getUnit(state, uid); return u ? u.hp : null; },
  });
  play.round(state.round);
  if (state.turn === 'player' && !state.result && !crew.driving()) {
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
  if (state.selected || state.turn !== 'player') focusCamera();
  else if (state.turn === 'player' && !anim.busyFor()) focusCamera();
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
  clearTimeout(nextTimer);
  if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; }
  let xpEvents = [];
  if (result === 'win' && !state.rewarded) {
    state.rewarded = true;
    xpEvents = awardXp(state);
    saveProgress(state);
  }
  runNews = []; offer3 = []; met = null; doorNews = [];
  if (inNewYork() && !state.told) {
    state.told = true;
    const over = result !== 'win' || seqIndex >= SEQUENCE.length - 1, place = DATA.encounters.find(e => e.id === state.encounterId).name;
    const went = [...run.crew]; let night0;
    runNews = afterFight(run, state.units, standIns(house), Math.random); settle(house, runNews, place);
    if (result === 'win') { met = meet(house); if (met) run.who[met] = find(house, met); if (!over) offer3 = keepsakeOffer(run, Math.random); }
    state.nightOver = over;
    const plan = house.raising;
    if (over) night0 = nightOver(house, went, Object.fromEntries(state.units.filter(u => u.faction === 'player')  .map(u => [u.defId, ownSkills(u)])));
    if (over) doorNews = [...night0.done.map(p => ({ done: p.id })), ...night0.mended.map(q => ({ mended: q.who, scar: q.scar })), ...(night0.raised ? [{ raised: night0.raised.id }] : plan ? [{ left: plan.by.filter(id => went.includes(id) || run.crew.includes(id)) }] : []), ...(rail(house.nights).length > rail(house.nights - 1).length ? [{ coat: rail(house.nights).at(-1).id }] : []), ...fill(house, Math.random, skillsFor).map(p => ({ knock: p.id }))];
    keep(HOUSE_KEY, house);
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
    for (const e of state.log.slice(narrated)) {
      if (e.type === 'carried') { const u = getUnit(state, e.uid); setToast(`${e.name} ${e.why === 'water' ? 'carries' : e.why === 'brake' ? 'throws' : 'hits'} ${u.name}${e.killed ? ': gone' : e.damage ? ` for ${e.damage}` : ''}.`); }
    }
    narrated = state.log.length;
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
      setToast(crew.mode() === 'watch' && learning() ? '' : 'Your move.'); onChange();
      if (autoOn) autoStep(); else crew.begin();
      return;
    }
    setTimeout(look, Math.max(ACT_MS, anim.busyFor() + 160));
  };
  setTimeout(look, Math.max(350, anim.busyFor() + 120));
}


const offeredOnce = new Set();
function offerOnce(key) { if (!offeredOnce.has(key)) { offeredOnce.add(key); play.offered(key); } }

// ── auto-battle ──────────────────────────────────────────────────────
// A switch, not a difficulty. It plays the PLAYER side with autoplay.js's
// tactical bot at the same pace a person would, through the same command
// functions a tap calls — so what you are watching is the real game, not a
// simulation of it, and anything that looks wrong on screen is wrong.
let autoOn = false, autoTimer = null;
// How many arrivals have already been narrated, so the toast fires once each.
let lastArrivalCount = 0, narrated = 0;

function setAuto(on) {
  autoOn = on;
  controls.auto.setAttribute('aria-pressed', on ? 'true' : 'false');
  controls.auto.textContent = `Auto: ${on ? 'on' : 'off'}`;
  if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; }
  if (on) {
    input && input.drop();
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
    autoTimer = setTimeout(() => { if (autoOn) { endPlayerTurn(state); onChange(); } }, AUTO_MS);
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

// ── the glass ──────────────────────────────────────────────────────
const SVG = (d, c) => `<svg viewBox="0 0 22 22" aria-hidden="true"><path d="${d}" fill="none" stroke="${c}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const FACE = [SVG('M6.5 6.5l9 9M15.5 6.5l-9 9', '#9db8f2'), SVG('M11 5.5a5.5 5.5 0 1 0 .01 0z', '#ff8f86'), SVG('M6.2 6.2h9.6v9.6H6.2z', '#f3a6d6'), SVG('M11 5.2l6 10.4H5z', '#7fe0bd')];
const byPad = () => document.documentElement.dataset.device === 'pad';
const glyph = (face, key) => `<span class="glyph">${byPad() ? (typeof face === 'number' ? FACE[face] : face) : key}</span>`;

function updateHud() {
  const focused = document.activeElement?.dataset?.control, mine = state.turn === 'player' && !state.result;
  updateOffscreen();
  turnEl.textContent = mine ? 'Your turn' : 'Their turn';
  turnEl.className = state.turn === 'enemy' ? 'enemy' : '';
  // The objective is shown, always. A goal the player cannot see is a hidden
  // win condition in a game whose whole premise is full information.
  roundEl.textContent = roundText(state);
  const left = state.units.filter(u => u.faction === 'player' && u.hp > 0 && canUnitAct(u)).length;
  controls.endTurn.disabled = !mine || crew.driving();
  const m = MODES.find(q => q.id === crew.mode());
  controls.mode.className = `chip mode ${m.id}`; controls.mode.innerHTML = `<span>${byPad() ? '<span class="glyph">≡</span> ' : ''}${m.name}</span><small>${m.sub}</small>`;
  controls.mode.setAttribute('aria-label', `${m.name}: ${m.sub}. Change who gives the orders`);
  controls.endTurn.className = 'chip' + (mine && !left ? ' ready' : '');
  controls.endTurn.innerHTML = `<span>${!left && mine && byPad() ? '<span class="glyph">R2</span> ' : ''}End turn</span><small>${!mine ? 'Wait' : crew.driving() ? 'They will' : left ? `${left} can still act` : 'Everybody is done'}</small>`;
  controls.view.setAttribute('aria-pressed', String(viewLocked));
  renderSquad(mine); renderCards(); renderStrip(mine);
  const sel = state.selected && getUnit(state, state.selected);
  if (!sel) detailsEl.hidden = true; else if (!detailsEl.hidden) detailsEl.innerHTML = detailText(sel);
  if (focused) document.querySelector(`[data-control="${CSS.escape(focused)}"]:not(:disabled)`)?.focus({ preventScroll: true });
}

function renderSquad(mine) {
  // With a plan in hand the portraits already show what it would cost.
  const after = mine && state.plan && state.plan.after, threats = after ? after.threats : mine ? incomingThreats(state) : new Map();
  squadEl.replaceChildren(...state.units.filter(u => u.faction === 'player').map(u => {
    const b = document.createElement('button'), up = u.hp > 0, t = up && threats.get(u.uid), frac = Math.max(0, u.hp / u.maxHp);
    b.className = 'chip unitBtn' + (up ? '' : ' dead') + (state.selected === u.uid ? ' selected' : '') + (up && !canUnitAct(u) ? ' done' : '');
    b.dataset.control = `unit-${u.uid}`; b.disabled = !up || !mine;
    b.setAttribute('aria-label', `${u.name}, ${Math.max(0, u.hp)} of ${u.maxHp} health${t ? `, ${t.total} coming${t.lethal ? ', enough to put them down' : ''}` : ''}`);
    b.innerHTML = `${headOf(u) ? `<img class="portrait" src="${headOf(u)}" alt="">` : '<span class="portrait"></span>'}<span class="nm">${u.name}</span>`
      + `<span class="hpRow"><span class="hpTrack"><span class="hpFill" style="width:${frac * 100}%;background:${frac > 0.5 ? '#62dcae' : frac > 0.25 ? '#ffcf5a' : '#ff6a5e'}"></span></span>${Math.max(0, u.hp)}</span>`
      + (u.jacket ? `<i class="coat" style="background:${jacket(u.jacket).ink}"></i>` : '')
      + (up ? `<span class="left"><i class="dot${u.actedMove ? '' : ' go'}"></i><i class="dot${u.actedAction ? '' : ' hit'}"></i></span>` : '')
      + (t ? `<span class="warn${t.lethal ? ' dead' : ''}">${t.lethal ? 'KO' : `-${t.total}`}</span>` : '');
    bindActivation(b, () => { if (state.selected === u.uid) { detailsEl.hidden = !detailsEl.hidden; updateHud(); } else input.select(u.uid); });
    return b;
  }));
}

function renderCards() {
  const list = input && !autoOn ? input.cards() : [];
  $('tray').classList.toggle('many', list.length > 5); // more than fits in the middle: share the whole width
  cardsEl.replaceChildren(...list.map((c, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip card' + (c.off ? ' off' : '') + (c.on ? ' on' : '') + (c.small ? ' small' : '') + (c.inert ? ' inert' : '');
    b.dataset.control = c.control; b.disabled = !!c.off; if (c.blurb) b.title = c.blurb;
    if (c.id !== 'back' && c.id !== 'done') offerOnce(c.id);
    const cost = c.cost ? `<span class="cost" aria-label="costs ${c.cost} momentum">${Array.from({ length: c.cost }, (_, k) => `<i class="${k < c.have ? 'on' : ''}"></i>`).join('')}</span>` : '';
    b.innerHTML = `<span class="nm">${c.face == null ? '' : glyph(c.face, i + 1)}${c.name}</span><span class="sub">${c.off || c.sub}</span>${cost}`;
    bindActivation(b, () => input.press(c.id));
    return b;
  }));
}

// One line: what happens, then what it costs you. Read off the plan's own dry
// run, so it cannot disagree with the board above it.
function renderStrip(mine) {
  const p = mine && !autoOn && state.plan;
  stripEl.hidden = !p;
  $('fieldGuide').textContent = p || autoOn ? '' : crew.asking() ? 'What do you shout?' : crew.driving() ? '' : fieldGuide(state, document.documentElement.dataset.device);
  if (!p) return;
  const u = getUnit(state, p.uid), hp = u ? u.hp : 0, f = p.forecast, foe = getUnit(state, p.targetUid || (typeof p.target === 'string' ? p.target : null));
  const pct = v => `${Math.round(v * 100)}%`;
  let head = '';
  if (p.type === 'move') head = `<b>Move ${u.name}</b>${p.after.effects.some(e => e.type === 'pickup') ? ' · picks something up' : ''}`;
  else if (p.type === 'done') head = `<b>${u.name} is done</b> for this turn`;
  else if (p.type === 'reload') head = '<b>Reload</b>';
  else if (foe && f) head = `<b>${p.type === 'ability' ? findAbility(DATA.abilities, p.id).name : 'Strike'} ${foe.name}</b> · ${f.dodge != null ? `${pct(f.chance)} hit` : pct(f.chance)} · ${f.lethal ? '<span class="kill">puts them down</span>' : `${f.shots > 1 ? `${f.shots} x ${f.damage}` : harm(f)} of ${foe.hp}`}${passWord(f)}${f.passes ? '' : shoveWord(f)}`;
  else head = `<b>${findAbility(DATA.abilities, p.id).name}</b>`;
  const tail = [];
  if (f && f.cover) tail.push('-30% their cover'); if (f && f.evade > 0) tail.push(`-${pct(f.evade)} they ran`); if (f && f.bonus > 0) tail.push(`+${f.bonus} your run`);
  if (f && f.hug) tail.push(`-${pct(f.hug === 'hard' ? 0.4 : 0.25)} they are tucked in`);
  if (f && f.dodge) tail.push(`${pct(f.dodge)} they slip it`);
  if (f && f.counter) tail.push(`<span class="pain">miss, and ${pct(f.counter)} they hit back</span>`);
  if (f && f.aim && f.aim !== 'body') tail.push(AIMS[f.aim].does.toLowerCase());
  const moved = p.after && p.after.turning && p.after.turning.find(t => t.uid === p.uid);
  if (moved) tail.unshift(`<span class="${moved.killed || moved.damage ? 'pain' : ''}">${moved.name.toLowerCase()} ${moved.killed ? 'takes you' : moved.damage ? `hits you for ${moved.damage}` : 'carries you'}</span>`);
  if (p.choices > 1 && !p.note && innerHeight > 480) tail.push('or choose another marked tile');
  const lost = p.after ? p.after.effects.filter(e => e.uid === p.uid && e.type === 'hazard').reduce((n, e) => n + e.damage, 0) : 0;
  const t = p.after ? p.after.threats.get(p.uid) : incomingThreats(state).get(p.uid), end = p.after && p.after.result;
  const cost = end === 'win' ? '<span class="kill">That wins it</span>'
    : `${lost ? `<span class="pain">Burns you for ${lost}.</span> ` : ''}${t ? `<span class="${t.lethal ? 'pain' : ''}">Then ${t.sources.map(q => q.name).join(', ')} can take ${t.total} of your ${hp - lost}${t.lethal ? ': down' : ''}</span>` : 'Then nobody can touch you'}`;
  if (p.note) head = `<span class="why${p.note.taught ? ' taught' : ''}">${u.name}, ${p.note.why}</span> ${head}`;
  stripText.innerHTML = `${head}<small>${[cost, ...tail].join(' · ')}</small>`;
  confirmBtn.hidden = false;
  const word = { move: 'Go', attack: 'Hit', ability: 'Do it', reload: 'Reload', done: 'Done' }[p.type];
  confirmBtn.innerHTML = `${glyph('R2', '⏎')}${crew.asking() ? 'Shout it' : crew.driving() ? 'Take over' : word}`;
}

function detailText(sel) {
  const carried = (sel.trinkets || []).map(t => t.name).join(', ');
  return `<b>${sel.name}</b> · level ${sel.level} (${sel.xp}/${xpToNext(sel.level)})<br>${sel.weapon.name}: ${sel.weapon.damage} damage, reach ${sel.weapon.range}`
    + ammoText(sel) + momentumText(sel) + incomingText(state, sel) + (carried ? `<br>Carrying: ${carried}` : '')
    + (inNewYork() ? extrasOf(run, sel.defId).map(trait).filter(Boolean).map(t => `<br><b>${t.name}</b>: ${t.blurb.toLowerCase()}`).join('') : '')
    + ((notebook[sel.defId] || []).length ? `<br><b>Taught</b>${notebook[sel.defId].map((h, i) => `<br>${i + 1}. ${habit(h).text}`).join('')}` : '');
}

// What the run this unit is carrying is currently worth, spelled out rather
// than left as a pip count to decode. Both halves are named because they are
// the same points spent two ways: attack now and the bonus lands but the
// evasion goes with it; hold fire and the evasion stands through the enemy
// phase. Silent on a unit that has not moved — a line reading "+0 / -0%" on
// every stationary operator is noise, not information.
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
  return `<br><b>Coming: ${t.total}${t.lethal ? ', enough to put them down' : ` of ${sel.hp}`}</b> (${who})`;
}

// Rounds left, and what to do about it. Silent for melee, because "ammo: —"
// on every knife is noise.
function ammoText(sel) {
  const mag = magOf(sel.weapon);
  if (mag == null) return '';
  if (needsReload(sel)) return `<br>Empty: reloading costs the action, not the move`;
  return `<br>Ammo ${roundsLeft(sel)} / ${mag}`;
}

function momentumText(sel) {
  const mo = sel.momentum || 0;
  if (!mo) return '';
  const bonus = momentumDamage(sel);
  const evade = Math.round(evasionOf(sel, { archetype: 'ranged' }) * 100);
  return `<br>Momentum ${mo}: +${bonus} on the next blow, or ${evade}% harder to shoot while it lasts`;
}

function xpSummaryText(events) {
  if (!events.length) return '';
  return events.map(e => {
    const lvl = e.levelsGained.length ? ` → Lv${e.levelsGained[e.levelsGained.length - 1]}!` : '';
    return `${e.name} +${e.gained} XP${lvl}`;
  }).join(' · ');
}

// Who got hurt, who came along, and what happened at home. Told after a lost
// night too: that is the night most of it happens.
function renderNews() {
  const line = html => { const p = document.createElement('p'); p.className = 'news'; p.innerHTML = html; levelUpsEl.appendChild(p); };
  for (const q of runNews) line(q.out ? `<b>${q.name}</b> did not get up. They are on the wall now.${q.next && state.result === 'win' ? ` ${nameOf(q.next)} steps in.` : ''}` : `<b>${q.name}</b> went down, and got up with ${q.scar.name.toLowerCase()}: ${q.scar.blurb.toLowerCase()}. Only a night in will mend it.`);
  if (met) line(`<b>${nameOf(met)}</b> wants in. They are at the house.`);
  for (const q of doorNews) line(q.done ? `<b>${nameOf(q.done)}</b> has done ${NIGHTS_IN_THEM} nights. That is enough for anybody: they stay in now.` : q.mended ? `A night in did <b>${nameOf(q.mended)}</b> good. ${trait(q.scar).name} has healed.` : q.left ? `${q.left.map(id => `<b>${nameOf(id)}</b>`).join(' and ')} had to go out tonight, so nobody was brought up.` : q.coat ? `There is a new one on the rail: <b>${jacket(q.coat).name}</b>.` : q.raised ? `<b>${nameOf(q.raised)}</b> is ready. ${find(house, q.raised).from.map(nameOf).join(' and ')} brought them up.` : `Somebody knocked. <b>${nameOf(q.knock)}</b> needs a place.`);
}

// The pick. Rebuilt on every change so a spent slot disappears and the next
// one (if any) draws its own three. Continue stays disabled while a slot is
// unspent: the pick is made before the next block, never during one, and a
// slot carried into a fight would be a decision the player forgot they had.
// Under AUTO the first card is taken, so an unattended run never stalls on a
// screen nobody is looking at.
function renderLevelUps() {
  levelUpsEl.innerHTML = '';
  if (!state || state.result !== 'win') { resultAgain.disabled = false; if (state && inNewYork()) renderNews(); return; }
  let pending = 0;
  for (const u of state.units.filter(x => x.faction === 'player' && x.hp > 0 && x.slots > 0)) {
    const offer = skillOffer(state, u, DATA.abilities);
    if (!offer.length) { u.slots = 0; continue; } // pool exhausted or kit full: the slot pays nothing
    pending++;
    if (autoOn) { learnSkill(state, u.uid, offer[0], DATA.abilities); saveProgress(state); pending--; continue; }
    const block = document.createElement('div');
    block.className = 'levelUp';
    block.innerHTML = `<h2>${u.name} · level ${u.level} <small>pick one${u.slots > 1 ? ` (${u.slots} to spend)` : ''}</small></h2>`;
    const row = document.createElement('div');
    row.className = 'offer';
    for (const id of offer) {
      const ab = DATA.abilities.find(a => a.id === id);
      const line = (DATA.lines.find(l => l.id === ab.line) || {}).name || '';
      const btn = document.createElement('button');
      btn.className = 'offerBtn' + (weaponSuits(u, ab) ? '' : ' inert');
      play.offered(`skill:${ab.id}`);
      btn.innerHTML = `<b>${ab.name}</b><em>${line}${ab.cost ? ` · ${ab.cost} momentum` : ''}</em><span>${ab.blurb}</span>`;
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
  if (inNewYork()) {
    renderNews();
    if (offer3.length) {
      pending++;
      const block = document.createElement('div'), row = document.createElement('div'); block.className = 'levelUp'; row.className = 'offer'; block.innerHTML = '<h2>Take one thing with you</h2>';
      for (const k of offer3) {
        const btn = document.createElement('button'); btn.className = 'offerBtn'; btn.innerHTML = `<b>${k.name}</b><em>For ${nameOf(k.who)}</em><span>${k.blurb}</span>`; play.offered(`keep:${k.id}`);
        bindActivation(btn, e => { (run.extras[k.who] = run.extras[k.who] || []).push(k.id); play.used(`keep:${k.id}`); offer3 = []; renderLevelUps(); if (e.type === 'click') (levelUpsEl.querySelector('button') || resultAgain).focus(); });
        row.appendChild(btn);
      }
      block.appendChild(row); levelUpsEl.appendChild(block);
    }
  }
  if (autoOn) saveProgress(state);
  resultAgain.disabled = pending > 0;
  // The label is REPLACED while picks are pending and RESTORED after, from a
  // copy taken when showResult set it. The first cut only ever overwrote it,
  // so an enabled button still read "Pick 1 skill first" after the pick.
  if (pending > 0) {
    if (!resultAgain.dataset.label) resultAgain.dataset.label = resultAgain.textContent;
    resultAgain.textContent = inNewYork() ? `${pending} to pick first` : `Pick ${pending} skill${pending > 1 ? 's' : ''} first`;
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

// AFTER THE FIGHT, ONE THING THEY SAW YOU DO. Never two: a lesson is a choice,
// not a list. Under it, everything they already know, in the order they try it.
let lessonDone = null;
function renderLesson() {
  lessonEl.replaceChildren(); if (!learning()) return;
  const names = Object.fromEntries(state.units.filter(u => u.faction === 'player').map(u => [u.defId, u])), offer = lessonDone ? null : offerFrom(seen, notebook);
  const add = (el, cls, html) => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; el.appendChild(d); return d; };
  const button = (el, cls, label, act, secondary) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.innerHTML = label; if (secondary) b.dataset.secondary = ''; bindActivation(b, act); el.appendChild(b); return b; };
  const write = next => { notebook = next; keep(BOOK_KEY, notebook); };
  const face = u => (headOf(u) ? `<img src="${headOf(u)}" alt="">` : '');
  if (offer) {
    const u = names[offer.who], h = habit(offer.id), full = (notebook[offer.who] || []).length >= MAX_HABITS;
    const box = add(lessonEl, 'lesson', `${face(u)}<div><p>${u.name} saw you ${h.saw}${offer.times > 1 ? `, ${offer.times} times` : ''}.</p><b>${h.text}</b>${full ? `<small>Their page is full. This goes on top and the last line goes: ${habit(notebook[offer.who][MAX_HABITS - 1]).text}</small>` : ''}</div>`);
    const row = add(box, 'row', '');
    button(row, 'bigBtn', `Teach ${u.name}`, () => { write(teach(notebook, offer.who, offer.id)); lessonDone = { ...offer, taught: true }; play.used(`teach:${offer.id}`); renderLesson(); resultAgain.focus(); });
    button(row, 'bigBtn plain', 'Not now', () => { lessonDone = offer; renderLesson(); resultAgain.focus(); });
  } else if (!lessonDone && crew.mode() !== 'play' && !Object.keys(seen).length) add(lessonEl, 'nothing', 'They did this one themselves. They only learn from what you do by hand.');
  const known = Object.values(names).filter(u => (notebook[u.defId] || []).length);
  if (!known.length) return;
  const book = add(lessonEl, 'book', '<h2>What they know</h2>');
  for (const u of known) {
    const who = u.defId, page = add(book, 'page', `${face(u)}<b>${u.name}</b>`), list = document.createElement('ol'); page.appendChild(list);
    notebook[who].forEach((id, i) => {
      const li = document.createElement('li'); li.innerHTML = `<span>${habit(id).text}</span>`; if (lessonDone && lessonDone.taught && lessonDone.who === who && lessonDone.id === id) li.className = 'new';
      if (i) button(li, 'mini', 'Sooner', () => { const p = [...notebook[who]]; [p[i - 1], p[i]] = [p[i], p[i - 1]]; write({ ...notebook, [who]: p }); renderLesson(); }, true);
      button(li, 'mini', 'Forget', () => { write(forget(notebook, who, id)); renderLesson(); }, true);
      list.appendChild(li);
    });
  }
}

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
    resultTitle.textContent = inNewYork() ? 'END OF THE LINE' : 'TURF SECURED';
    resultTitle.className = 'win';
    resultBody.textContent = inNewYork() ? 'The Conductor is off his own train. The city is yours until the sun comes up.' : "Every block on the list. The city doesn't get any nicer, but tonight it's yours."
      + (xpLine ? ` (${xpLine})` : '');
    resultAgain.textContent = inNewYork() ? 'Go home' : 'Run It Back';
  } else {
    resultTitle.textContent = 'CREW DOWN';
    resultTitle.className = 'lose';
    resultBody.textContent = inNewYork() ? 'The night ends here. Whoever can still walk goes home.' : 'Three operators, one block. Not this time.';
    resultAgain.textContent = inNewYork() ? 'Go home' : 'Run It Back';
  }
  resultRepeat.hidden = true; lessonDone = null;
  if (atHome()) {
    if (result === 'win') {
      if (night < LAST_NIGHT) keep(NIGHT_KEY, Math.max(farthest(), night + 1));
      if (night < LAST_NIGHT) { resultRepeat.hidden = false; resultRepeat.textContent = `Stay for night ${night + 1}`; resultRepeat.dataset.night = night + 1; }
      resultBody.textContent = (night < LAST_NIGHT ? `Move on, or stay: they come back with more people. Your crew starts fresh and keeps what you taught them.` : 'Every night there is. Nobody is coming for the Yard any more.') + (xpLine ? ` (${xpLine})` : '');
      if (night > 1) resultTitle.textContent = `NIGHT ${night} HELD`;
    } else if (night > 1) { resultBody.textContent = `They took the Yard on night ${night}.`; resultAgain.textContent = `Night ${night} again`; }
  }
  renderLevelUps(); renderLesson();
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
  titleEl.hidden = true; $('titleArt').width = 0; night = 1; if (inNewYork()) newNight(); else crewProgress = {}; // the old blocks do not know the house
  boot(Date.now());
});
// THE HOUSE. One wide picture: everybody on the left, the one you are on in full
// on the right. Looking is moving onto them; pressing sends them out tonight.
const peopleEl = $('people'), sheetOf = p => `art-src/sprites/bodies/${p.body}.webp`, headFor = p => `art-src/sprites/heads/${p.body.replace('_', '-')}-head.png`;
let looking = null, thenGo = false, teaching = house.raising ? [...house.raising.by] : [];
const nightsWord = p => (p.state === 'lost' ? `Lost on night ${p.on}${p.at ? `, ${p.at}` : ''}` : p.state === 'old' ? 'Done with going out' : p.nights >= NIGHTS_IN_THEM - 1 ? 'One night left in them' : `${NIGHTS_IN_THEM - p.nights} nights left in them`);
function look(id) {
  const p = find(house, id); if (!p) return; looking = id;
  const u = unitDefs().find(q => q.id === (p.id)), w = DATA.weapons.find(q => q.id === p.arm), fx = (t, cls) => `<li class="${cls}"><b>${t.name}</b> ${t.blurb.toLowerCase()}</li>`;
  const marks = [p.gift, p.problem, ...p.scars, ...(worn[id] ? [worn[id]] : [])], hp = u.hp + p.nights * 2 + marks.reduce((t, q) => t + (trait(q).effect.maxHp || 0), 0), move = u.move + marks.reduce((t, q) => t + (trait(q).effect.move || 0), 0);
  $('personCard').className = p.state;
  $('personCard').innerHTML = `<div class="stand" style="background-image:url(${sheetOf(p)})"></div><h2>${nameOf(id)}</h2><p class="when">${nightsWord(p)}</p><p class="stats"><span>${hp} health</span><span>${move} tiles</span><span><img src="${armURL(p.arm)}" alt="">${w.name}</span></p><ul>${fx(trait(p.gift), 'good')}${fx(trait(p.problem), 'bad')}${p.scars.map(q => fx(trait(q), 'scar')).join('')}</ul><p class="skills">${(p.learned || u.abilities).map(a => DATA.abilities.find(q => q.id === a).name).join(' · ')}</p>${p.from ? `<p class="from">Brought up by ${p.from.map(nameOf).join(' and ')}</p>` : ''}`;
  if (chosen.includes(id)) $('personCard').querySelector('ul').before(jacketButton(id, u));
  if (p.state !== 'lost') {
    const b = document.createElement('button'), can = canRaise(house, id, chosen), on = teaching.includes(id); b.type = 'button'; b.id = 'teachBtn'; b.className = 'chip'; b.disabled = !can; b.setAttribute('aria-pressed', String(on));
    b.textContent = (p.raised | 0) >= CAN_RAISE ? 'Has brought up two already' : !can ? 'Going out tonight' : on ? 'Teaching tonight' : 'Stay in and teach';
    bindActivation(b, () => { setTeach(id); $('teachBtn').focus({ preventScroll: true }); }); $('personCard').append(b);
  }
  for (const b of $('peopleList').querySelectorAll('.who')) b.classList.toggle('look', b.dataset.id === id);
}
// What they wear tonight: round the rail, one each.
function setJacket(id) {
  if (!chosen.includes(id)) return;
  worn = nextFor(readWorn(worn, chosen, house.nights), id, house.nights); keep(WORN_KEY, worn); renderPeople(); look(id);
}
function jacketButton(id, u) {
  const b = document.createElement('button'), j = jacket(worn[id]), kit = kitOf(id), arm = find(house, id).arm, skill = j && brings(j, kit, s => suitsArm(arm, s)), line = l => DATA.lines.find(q => q.id === l).name;
  b.type = 'button'; b.id = 'jacketBtn'; b.className = 'chip'; if (j) b.style.setProperty('--coat', j.ink);
  b.innerHTML = !j ? `<b>No jacket</b><span>${rail(house.nights).length} on the rail. One each, for a night.</span>`
    : `<b>${j.name}</b><span>${skill ? `Brings <em>${DATA.abilities.find(q => q.id === skill).name}</em>. ` : j.gun && !suitsArm(arm, j.first[0]) ? 'Half of it needs a gun. ' : 'They know all it brings. '}Learns ${line(j.lines[0])} and ${line(j.lines[1])}.</span><span>${j.blurb.split('. ').map((t, i) => `<em class="${i ? 'cost' : ''}">${t}</em>`).join('. ')}</span>`;
  bindActivation(b, () => { setJacket(id); $('jacketBtn').focus({ preventScroll: true }); }); return b;
}
function setTeach(id) {
  if (!canRaise(house, id, chosen)) return;
  teaching = teaching.includes(id) ? teaching.filter(q => q !== id) : [...teaching, id].slice(-2); renderPeople();
}
// Two who stay in, and exactly who they would bring up, before it is agreed to.
function renderRaising() {
  teaching = teaching.filter(id => canRaise(house, id, chosen)); delete house.raising;
  if (teaching.length === 2) house.raising = raisedBy(teaching);
  keep(HOUSE_KEY, house);
  const box = $('raising'), r = house.raising, able = house.people.filter(p => canRaise(house, p.id, chosen)).length; box.className = r ? 'set' : '';
  if (!r) { box.innerHTML = `<p>${teaching.length ? `<b>${nameOf(teaching[0])}</b> is staying in to teach. Pick one more.` : able > 1 ? '<b>Two who stay in can bring somebody up.</b> Look at one of them and say so.' : 'When two can stay in, they can bring somebody up.'}</p>`; return; }
  const [a, b] = r.by.map(nameOf), t = (id, who) => `<li><b>${trait(id).name}</b> from ${who}</li>`, skill = id => DATA.abilities.find(q => q.id === id).name;
  box.innerHTML = `<img class="face" src="${headFor(r)}" alt=""><div><p><b>Ready when you get home</b></p><ul class="fx">${t(r.gift, a).replace('<li', '<li class="good"')}${t(r.problem, b).replace('<li', '<li class="bad"')}<li><img src="${armURL(r.arm)}" alt=""> ${DATA.weapons.find(q => q.id === r.arm).name}</li><li>${r.skills.map(skill).join(' · ')}</li></ul></div>`;
  const swap = document.createElement('button'); swap.type = 'button'; swap.id = 'raiseSwap'; swap.className = 'chip'; swap.textContent = 'Swap who gives what';
  bindActivation(swap, () => { teaching.reverse(); renderPeople(); $('raiseSwap').focus({ preventScroll: true }); }); box.append(swap);
}
function renderPeople() {
  worn = readWorn(worn, chosen, house.nights); const box = $('peopleList'), had = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.id : null;
  const tile = p => {
    const b = document.createElement('button'), out = chosen.includes(p.id);
    b.type = 'button'; b.className = `chip who ${p.state}${out ? ' on' : ''}${teaching.includes(p.id) ? ' teach' : ''}`; b.dataset.id = p.id; if (p.state === 'home') b.setAttribute('aria-pressed', String(out)); else b.setAttribute('aria-disabled', 'true');
    b.innerHTML = `<img class="face" src="${headFor(p)}" alt="">${worn[p.id] ? `<i class="coat" style="background:${jacket(worn[p.id]).ink}"></i>` : ''}<b>${nameOf(p.id)}</b><span class="pips" aria-label="${nightsWord(p)}">${p.state === 'home' ? Array.from({ length: NIGHTS_IN_THEM }, (_, i) => `<i class="${i < p.nights ? 'gone' : ''}"></i>`).join('') : ''}${p.scars.map(() => '<u></u>').join('')}</span>`;
    b.addEventListener('focus', () => look(p.id)); b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') look(p.id); });
    bindActivation(b, () => { look(p.id); if (p.state === 'lost') return; if (p.state === 'old') { setTeach(p.id); box.querySelector(`[data-id="${p.id}"]`).focus({ preventScroll: true }); return; } chosen = chosen.includes(p.id) ? chosen.filter(q => q !== p.id) : [...chosen, p.id].slice(-START); renderPeople(); box.querySelector(`[data-id="${p.id}"]`).focus({ preventScroll: true }); });
    return b;
  };
  const head = t => { const h = document.createElement('h3'); h.textContent = t; return h; }, of = st => house.people.filter(p => p.state === st);
  const unmet = PEOPLE.slice(house.met).map(() => { const b = document.createElement('button'); b.type = 'button'; b.disabled = true; b.className = 'chip who'; b.innerHTML = '<span class="face">?</span><b>Somebody</b>'; b.title = 'Win a fight and they might come out'; return b; });
  box.replaceChildren(...of('home').map(tile), ...unmet, ...(of('old').length ? [head('Staying in'), ...of('old').map(tile)] : []), ...(of('lost').length ? [head('The wall'), ...of('lost').map(tile)] : []));
  renderRaising(); for (const b of box.querySelectorAll('.who')) b.classList.toggle('teach', teaching.includes(b.dataset.id));
  const short = START - chosen.length; $('peopleDone').disabled = short > 0; $('peopleDone').textContent = short > 0 ? `Pick ${short} more` : thenGo ? 'Go out' : 'These three';
  $('peopleTop').textContent = house.nights ? `${house.nights} ${house.nights === 1 ? 'night' : 'nights'} behind you` : 'The first night';
  $('titlePeople').textContent = `The house: ${chosen.map(nameOf).join(', ')}`;
  look(had && find(house, had) ? had : looking && find(house, looking) ? looking : chosen[0] || house.people[0].id);
}
function openHouse(go) { thenGo = go; teaching = house.raising ? [...house.raising.by] : []; peopleEl.hidden = false; renderPeople(); ($('peopleDone').disabled ? $('peopleList').querySelector('.who') : $('peopleDone')).focus({ preventScroll: true }); }
function shutHouse() { if (chosen.length < START) chosen = suggest(house, chosen); keep(CREW_KEY, chosen); renderPeople(); peopleEl.hidden = true; $('titlePeople').focus({ preventScroll: true }); }
// A night is over. Everybody walks back in through the title, and the house is open.
function goHome() {
  crew.stop(); resultEl.hidden = true; hud.hidden = true; titleEl.hidden = false; seqIndex = 0; crewProgress = {}; audio.music(null);
  chosen = suggest(house, run.crew); keep(CREW_KEY, chosen); paintTitle(); openHouse(true);
}
bindActivation($('titlePeople'), () => { if (!titleStart.disabled) openHouse(false); });
bindActivation($('peopleDone'), () => { if ($('peopleDone').disabled) return; const go = thenGo; shutHouse(); if (go) titleStart.click(); });
bindActivation($('titleOld'), () => {
  if (titleStart.disabled) return;
  audio.unlock(); applyMute(); SEQUENCE = OLD_BLOCKS; seqIndex = 0; crewProgress = {};
  titleEl.hidden = true; $('titleArt').width = 0; night = 1; boot(Date.now());
});
bindActivation(titleNight, () => {
  if (titleStart.disabled) return;
  audio.unlock(); applyMute();
  titleEl.hidden = true; $('titleArt').width = 0; SEQUENCE = OLD_BLOCKS; seqIndex = 0; night = farthest();
  boot(Date.now());
});
// The same block with more against you: nobody keeps a level, everybody keeps a habit.
bindActivation(resultRepeat, () => { night = Number(resultRepeat.dataset.night); crewProgress = {}; boot(Date.now()); });
bindActivation(resultAgain, e => {
  e.preventDefault();
  if (resultAgain.disabled) return;
  // Winning a non-final encounter advances the sequence; a final win or any
  // loss restarts the run from encounter 1 — see the SEQUENCE comment above.
  // A new run also clears crewProgress: XP/levels are scoped to one run,
  // same as the comment on crewProgress explains.
  const advancing = state.result === 'win' && seqIndex < SEQUENCE.length - 1;
  seqIndex = advancing ? seqIndex + 1 : 0;
  if (!advancing && inNewYork()) { goHome(); return; }
  if (!advancing) crewProgress = {};
  if (advancing) night = 1;
  boot(Date.now());
});
bindActivation(controls.endTurn, () => input && input.endTurn());
bindActivation(confirmBtn, () => input && input.confirm());
bindActivation(controls.view, () => { play.used('fit'); viewLocked = !viewLocked; viewFree = false; focusCamera(); updateHud(); });
bindActivation(controls.menu, () => showMenu(true));
function showMenu(open) {
  if (!state || !resultEl.hidden || !titleEl.hidden) return;
  menuEl.hidden = !open; labelControls(); if (open) keyInto($('signKey'));
  $('menuEnd').disabled = state.turn !== 'player' || !!state.result;
  if (open) $('menuResume').focus(); else document.activeElement?.blur?.();
}
bindActivation($('menuResume'), () => showMenu(false));
bindActivation($('menuEnd'), () => { showMenu(false); input && input.endTurn(); });
bindActivation($('menuRestart'), () => { if (autoOn) setAuto(false); boot(Date.now()); });
const CONTROLS = {
  pad: [['Left stick', 'Point'], ['R2', 'Do what is shown'], ['✕ □ △', 'Strike and skills, again for the next target'], ['○', 'Back, or finish with them'], ['L1 R1', 'Change person'], ['L2 held', 'See everybody'], ['Right stick', 'Look around'], ['Create', 'Play, Call or Watch'], ['Options', 'This menu']],
  keys: [['Arrows', 'Point'], ['Enter', 'Do what is shown'], ['1 to 5', 'The cards'], ['Tab', 'Change person'], ['Shift held', 'See everybody'], ['R', 'Reload'], ['E', 'End turn'], ['C', 'Play, Call or Watch'], ['Esc', 'Back, then this menu']],
  touch: [['Tap', 'Shows what would happen'], ['Tap again', 'Does it'], ['Drag', 'Look around'], ['Pinch', 'Closer or wider'], ['A portrait, twice', 'Their details']],
};
CONTROLS.mouse = [['Point', 'Shows what would happen'], ['Click', 'Does it'], ['Right click', 'Back'], ['Drag', 'Look around'], ['Wheel', 'Closer or wider'], ['A portrait, twice', 'Their details']];
function labelControls() {
  $('controls').innerHTML = (CONTROLS[document.documentElement.dataset.device] || CONTROLS.touch).map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
}

// The board reader starts after boot. Menus need their own path so a pad-only
// player can start, choose a skill, continue and retry without reaching for a mouse.
function menuButtons() {
  const menu = !peopleEl.hidden ? peopleEl : !titleEl.hidden ? titleEl : !resultEl.hidden ? resultEl : !menuEl.hidden ? menuEl : null;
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
/** The next button that way on a wide screen: straight on beats close by. */
function nearestTo(buttons, from, dx, dy) {
  if (!from) return buttons[0];
  const mid = b => { const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [x, y] = mid(from); let best = null, least = Infinity;
  for (const b of buttons) { if (b === from) continue; const [u, v] = mid(b), on = (u - x) * dx + (v - y) * dy, off = Math.abs((u - x) * dy) + Math.abs((v - y) * dx); if (on < 4) continue; if (on + off * 2.5 < least) { least = on + off * 2.5; best = b; } }
  return best;
}
watchPad({
  dir(dx, dy) {
    if (!dx && !dy) return;
    const buttons = menuButtons(); if (!buttons.length) return;
    document.documentElement.dataset.device = 'pad';
    const i = buttons.indexOf(document.activeElement);
    if (!peopleEl.hidden) { const to = nearestTo(buttons, buttons[i], dx, dy); if (to) { to.focus(); to.scrollIntoView({ block: 'nearest' }); } return; }
    buttons[(i + (dx || dy) + buttons.length) % buttons.length].focus();
  },
  press(i) {
    if (i === 1 && !menuEl.hidden) { showMenu(false); return; }
    if (!peopleEl.hidden && i === 1) { shutHouse(); return; }
    if (!peopleEl.hidden && i === 2) { const id = (document.activeElement.dataset || {}).id; if (id) { look(id); if (chosen.includes(id)) setJacket(id); else setTeach(id); $('peopleList').querySelector(`[data-id="${id}"]`).focus({ preventScroll: true }); } return; }
    if (!peopleEl.hidden && i === 3) { $('peopleDone').click(); return; }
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
  crew, notebook: () => notebook, house: () => house, seen: () => seen, night: () => night,
  teach: (who, id) => { notebook = teach(notebook, who, id); keep(BOOK_KEY, notebook); },
  boot,
  select: uid => input && input.select(uid),
  move: (uid, x, y) => { const r = moveUnit(state, uid, x, y); onChange(); return r; },
  attack: (uid, targetUid) => { const r = orderAttack(state, uid, targetUid); onChange(); return r; },
  // The ability flow, for the console and the smoke gate: arm() puts the
  // board in ability mode exactly as the button does, ability() resolves one
  // without going through a tap.
  arm: id => input && input.press(id),
  plan: () => state && state.plan,
  // Tap a TILE, through the real input path. Takes grid coordinates and
  // converts, so a caller never deals in pixels.
  at: (gx, gy) => { const p = toScreen(layout, gx, gy); return camera.toStage(p.x, p.y); },
  tap: (gx, gy) => {
    const p = toScreen(layout, gx, gy);
    input.tapBoard(p.x, p.y);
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
if (farthest() > 1) { titleNight.hidden = false; titleNight.textContent = `The Yard, night ${farthest()}`; }
// The title is the fight behind it, standing still: the first block of the run,
// drawn by the board's own renderer with nobody's health over their head.
function paintTitle() {
  const enc = DATA.encounters.find(e => e.id === SEQUENCE[seqIndex]), art = $('titleArt');
  const s = createEncounterState(enc, DATA.units, DATA.weapons, DATA.enemies, 7, DATA.hazards, DATA.trinkets);
  s.telegraph = new Map(); s.forecasts = new Map(); s.moveTiles = new Map(); s.attackTiles = []; s.units.forEach(u => { u.bare = true; });
  const l = frameOf(enc, s);
  const ss = sampleFor(l); art.width = l.width * ss; art.height = l.height * ss; art.style.aspectRatio = `${l.width} / ${l.height}`;
  render(art, s, l);
  // Shown once it is all there: placeholders are for a fight, not for a cover.
  const wait = setInterval(() => { if (!picturesIn()) return; clearInterval(wait); if (!titleEl.hidden) { render(art, s, l); art.style.opacity = 1; } }, 60);
}

loadData().then(data => {
  DATA = data;
  if (fill(house, Math.random, skillsFor).length) keep(HOUSE_KEY, house);
  chosen = pickedLast();
  titleStart.disabled = false;
  titleStart.textContent = 'Start';
  renderPeople();
  paintTitle();
  // The title screen is the ONLY place a quit can be read: a closed tab files
  // its record on the way out, and by the next visit there is no result screen
  // left to put it on.
  renderReport(reportEls.title);
}).catch(err => {
  titleStart.textContent = 'Failed to load — reload';
  console.error('TURF: failed to load data', err);
});

// Leaving with an encounter still open is not a loss, it is a STOP, and the
// difference is the whole point of recording it. pagehide rather than
// beforeunload because a phone backgrounds a tab instead of closing it.
addEventListener('pagehide', () => { if (play.live) play.abandon('pagehide'); });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden' && play.live) play.abandon('hidden');
});
