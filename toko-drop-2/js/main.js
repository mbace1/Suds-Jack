// main.js — boot, the loop, the states, and the wiring between them.
//
// One renderer path: WebGPURenderer, which falls back to WebGL 2 by itself
// when the device has no WebGPU. `?webgl` forces the fallback, so both paths
// can be checked on any device. The HUD label says which one is running.
//
// The rules live in sim/ and run on a fixed step; this file feeds them input,
// hands their events to the view and the sound, and draws in between steps.
import * as THREE from 'three/webgpu';
import { TUNING } from './tuning.js?v=206';
import { BOSS_PHASES } from './tuning/bossphases.js?v=206';
import { BOSS_KINDS } from './tuning/bosskinds.js?v=206';
import { kindOf } from './sim/species/bosskit.js?v=206';
import { buildFloor } from './render/floor.js?v=206';
import { fitCamera, screenToWorld, screenDown } from './render/view.js?v=206';
import * as worldsSim from './sim/worlds.js?v=206';
import { shapeAt as shiftShape } from './sim/floorshift.js?v=206';
import { closing, setUnder } from './render/closing.js?v=206';
import * as reshapeSim from './sim/reshape.js?v=206';
import { Scenery } from './render/scenery.js?v=206';
import { DRIFT, CALM } from './render/kit.js?v=206';
import { Transit } from './render/transit.js?v=206';
import { Splats } from './render/splats.js?v=206';
import { Actors } from './render/actors.js?v=206';
import { GEL_TIME, GEL_SUN, GEL_GLINT, GEL_CORE } from './render/gel.js?v=206';
import { studioEnvironment, skyEnvironment } from './render/env.js?v=206';
import { Specimen } from './render/specimen.js?v=206';
import { createWorld, step, api as simApi, runPhase } from './sim/world.js?v=206';
import { heroState } from './sim/hero.js?v=206';
import { stage as stagePk } from './sim/pickups.js?v=206';
import { Input } from './input.js?v=206';
import { UI, t, said, timeText, LANGS, getLang, setLang, goalText, twistText, bossName } from './ui.js?v=206';
import { Announcer } from './announcer.js?v=206';
import { ending as runEnding } from './ending.js?v=206';
import { rooms as campaignRooms, isOpen as roomOpen, better as betterGrade, keep as keepRooms, doorOpen, crowned } from './sim/director/campaign.js?v=206';
import { levelShape, levelMoves, slots as regionSlots } from './sim/shape.js?v=206';
import { clearNews } from './cleared.js?v=206';
import { Sound } from './audio.js?v=206';
import { Music, worldWant, cueFor, renderMusicWav } from './music.js?v=206';
import { Intro, CUES as INTRO } from './intro/intro.js?v=206';
import { scheduleIntroSfx, renderIntroSfxWav } from './intro/sfx.js?v=206';
import { Readout } from './readout.js?v=206';
import { Meter, device, Quality } from './meter.js?v=206';
import { setClearSteps } from './render/clear.js?v=206';
import * as record from './record.js?v=206';
import { dailySeed } from './sim/rng.js?v=206';
import { dailyLevel, dayEntry, TWISTS, weekStrip, roomLine } from './sim/daily.js?v=206';
import { weekOf, weekEnds, weekEntry, weekLevel, weekGrade } from './sim/weekly.js?v=206';
import { writeStamp, mergeStamp, monthOf, monthStep, monthPage, monthSpan } from './sim/stamps.js?v=206';
import { machine } from './fsm.js?v=206';

const T = TUNING;
const params = new URLSearchParams(location.search);
// v154: the bosses' three phases (tuning/bossphases.js) — ?bossphases=off is the v153 bosses (one rage at half
// health, their old health), for an A/B on the phone; ?bossphases=all puts the phases in the campaign's boss rooms too
if (params.get('bossphases') === 'off') BOSS_PHASES.on = false;
else if (params.get('bossphases') === 'all') BOSS_PHASES.campaign = true;
// v157: every boss ENDURANCE or STRATEGIC, by turns (tuning/bosskinds.js) — ?bosskinds=off is the v156 bosses
if (params.get('bosskinds') === 'off') BOSS_KINDS.on = false;
// v157: campaign bodies arrive clear of the hero and off its heading (sim/fairspawn.js); v158 arcade too — ?fair=off is v156
if (params.get('fair') === 'off') T.fairSpawn.on = false;
const stage = document.getElementById('stage');

// three reports its own failures (a shader that will not compile on this GPU,
// a validation error, a lost device) through console.error and carries on,
// so on a phone they would be a black or frozen screen with no message.
// Same output as three's default, plus the fault box.
THREE.setConsoleFunction((level, message, ...rest) => {
  const trace = rest[0];
  if (trace && trace.isStackTrace) console[level](trace.getError(message));
  else console[level](message, ...rest);
  if (level === 'error') window.__fault?.(message);
});

// The page's own near-black follows the tuned clear colour once we are up.
const voidHex = '#' + new THREE.Color(T.render.clearColor).getHexString();
document.documentElement.style.setProperty('--void', voidHex);
document.querySelector('meta[name="theme-color"]')?.setAttribute('content', voidHex);

// v165: a browser that can draw neither way (no WebGPU adapter, no WebGL 2 context) is told so in a sentence, in its
// own language, instead of meeting three's TypeError from inside the WebGL backend (DESIGN §8 E). WebGPU-less browsers
// with WebGL 2 are untouched: three falls back to it by itself
async function canDraw() {
  try { const c = document.createElement('canvas').getContext('webgl2'); if (c) { c.getExtension('WEBGL_lose_context')?.loseContext(); return true; } } catch {}
  if (params.has('webgl')) return false;
  try { return !!(await navigator.gpu?.requestAdapter()); } catch { return false; }
}
if (!(await canDraw())) { window.__fault?.(t('noGraphics')); await new Promise(() => {}); }
const renderer = new THREE.WebGPURenderer({ antialias: true, forceWebGL: params.has('webgl') });
renderer.setPixelRatio(Math.min(devicePixelRatio, T.render.maxPixelRatio));
// v182: THE GRAPHICS LOST — a browser may take the GPU from a page (a phone short of memory, a tab left in the
// background, a driver that fell over). three stops drawing and says so in the console's words; the sim went on
// unseen under a frozen picture, and the hero died there. Now the run pauses and stays paused, and the fault box says
// what happened in the language played in, with RELOAD under it (index.html), over three's own message
let graphicsLost = false;
const threeLost = renderer.onDeviceLost;
renderer.onDeviceLost = (info) => {
  graphicsLost = true;
  window.__fault?.(t('graphicsLost'), true);
  threeLost?.call(renderer, info);
};
// v86: AUTO QUALITY — the pixel ratio a step down on a phone that cannot keep
// up (js/meter.js Quality, TUNING.quality), the step remembered; `toko2.autoq`
// off holds the full picture whatever the frame times
const quality = new Quality(T.quality, 0);
const autoQ = () => store.str('toko2.autoq') !== 'off';
const applyQuality = () => { renderer.setPixelRatio(Math.min(devicePixelRatio, T.render.maxPixelRatio) * (autoQ() ? quality.share : 1)); setClearSteps(autoQ() ? quality.share : 1); };   // v194: and the big jellies' light in fewer steps
stage.appendChild(renderer.domElement);
await renderer.init();

const backend = renderer.backend.isWebGPUBackend ? 'webgpu' : 'webgl2';
document.getElementById('backend').textContent = ` · ${backend}`;

const scene = new THREE.Scene();
scene.background = new THREE.Color(T.render.clearColor);
// 1.x's light: white ambient and one sun. The gels are the only lit things.
const ambient = new THREE.AmbientLight(0xffffff, T.light.ambient);
scene.add(ambient);
const sun = new THREE.DirectionalLight(0xffffff, T.light.sun.intensity);
sun.position.set(...T.light.sun.position);
scene.add(sun);
// what the jelly reflects (render/env.js): 2.0's, 1.x had nothing to reflect
const studioEnv = T.env.on ? studioEnvironment() : null, skyEnvs = new Map();   // v128: a world with a sky reflects its own
if (T.env.on) { scene.environment = studioEnv; scene.environmentIntensity = T.env.intensity; }
// v75: each world lit in its own light (TUNING.worlds.light): the sun's colour, strength
// and place, the ambient's, and how much the jelly reflects. Set as a floor is built, which
// for a world change is under the dark
let litAs = null;
function applyLight(id) {
  ui.hudEl.dataset.look = id;   // v206: the score lines get a dark plate over the snow (index.html)
  const L = T.worlds.light[id] ?? T.worlds.light.grid; litAs = T.worlds.light[id] ? id : 'grid';
  sun.color.setHex(L.sun); sun.intensity = L.sunI; sun.position.set(...L.at);
  actors.light.setSun(...L.at);   // v76: the caustics slide away from it; v93: the bodies' shadows fall away from it
  actors.light.setWorldLight(L);   // v121: the hero's light, weaker in the sun (it washed out the floor round it); v123: the bullets', the bodies'
  actors.causticShape = L.caustic ?? null; actors.causticRing.value = L.caustic?.ring ?? 1; actors.causticSoft.value = L.caustic?.soft ?? 0;   // v128
  setSceneSun(...L.at);           // v93: the slab's and the lawn's curb shadows too (render/sun.js)
  GEL_SUN.value.set(...L.at).normalize();           // v128: every gel's translucency and glint from this world's sun
  GEL_GLINT.value.setRGB(...(L.glint ?? [0, 0, 0])); GEL_CORE.value = L.core ?? 1; actors.heroKey = L.heroKey ?? null;
  ambient.color.setHex(L.ambient); ambient.intensity = L.ambientI;
  actors.setClearLight(sun.color, sun.intensity, ambient.color, ambient.intensity);   // v194
  if (T.env.on) {
    // v128: an outdoor world's gels reflect its own sky, its sun a glint in every body (render/env.js); the rest the studio
    if (L.sky && !skyEnvs.has(litAs)) skyEnvs.set(litAs, skyEnvironment(L.sky, L.at));
    scene.environment = L.sky ? skyEnvs.get(litAs) : studioEnv;
    scene.environmentIntensity = T.env.intensity * L.env;
  }
}

const splats = new Splats(scene);
// v154: the TESTERS' UNLOCK. ?unlock=all opens every campaign room (HARD PAIN's too) and every arcade world to
// start from; ?room=N (the room's number on the grid, 1-36, or its id) goes straight into that room, and opens the
// rest as ?unlock=all does. Either way the page is a SANDBOX: nothing it does is written to this phone's saves
// (grades, bests, the furthest world, the kept run, the play record, the settings) — it reads them, and what it would
// have written lives in memory until the page is closed. A tag on the title says so
const ROOM_PARAM = params.get('room');
const UNLOCK_ALL = params.get('unlock') === 'all' || !!ROOM_PARAM;
const sandbox = UNLOCK_ALL ? new Map() : null;
// v189: a browser that will not keep a save (its storage blocked, as an embedded frame's may be, or full) keeps it for
// the visit, here. Before, a room cleared there opened nothing and no setting changed
const kept = sandbox ?? new Map();
let reel = null, demo = null;   // v198: HISTORY OF TWIN-STICK over the title, and its last stop: this game playing itself (nothing is saved then)
const store = {
  num(k) { if (kept.has(k)) return Number(kept.get(k)) || 0; try { return Number(localStorage.getItem(k)) || 0; } catch { return 0; } },
  off: false,   // v189: nothing can be saved here (storage blocked, as a browser may do to a game in a frame): the title says so
  str(k) { if (kept.has(k)) return kept.get(k) || ''; try { return localStorage.getItem(k) || ''; } catch { return ''; } },
  set(k, v) { if (demo) return; if (sandbox) { sandbox.set(k, String(v)); return; } try { localStorage.setItem(k, String(v)); kept.delete(k); } catch { kept.set(k, String(v)); } },
};
// the goo (render/goo.js) is on unless the title's SPLATTER switch says off
// (localStorage toko2.goo); ?goo=off|on overrides it for a link, as ?gels does
let urlGoo = ['on', 'off'].includes(params.get('goo')) ? params.get('goo') : null;
const gooOn = () => (urlGoo ?? store.str('toko2.goo')) !== 'off';
const actors = new Actors(scene, splats, { goo: gooOn() });
if (!sandbox) { try { localStorage.setItem('toko2.try', '1'); localStorage.removeItem('toko2.try'); } catch { store.off = true; } }
const scenery = new Scenery(scene, T);   // the curb and the lawn, the sewer's walls (render/scenery.js)
const camera = new THREE.PerspectiveCamera();
actors.camera = camera;   // v121: a label over the floor fades where it stands over the hero on screen (render/pickups.js)
const camRest = new THREE.Vector3();
// the ground the screen shows round the followed point (measureSeen)
const seen = { x0: 0, x1: 0, z0: 0, z1: 0, ok: false };
// one ray onto the floor, shared by measureSeen and the pointer
const _ray = new THREE.Raycaster(), _plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), _hit = new THREE.Vector3(), _ndc = new THREE.Vector2();
// the point a bigger world's camera follows (zero while the whole arena is
// on screen): the hero, eased, kept from showing more than T.camera.follow.edge
// past the floor's edge
const camAt = new THREE.Vector3(), _back = new THREE.Vector3();
let camBack = 0;   // v199: how far the campaign's ending has drawn the camera back, a share of its distance
let trauma = 0;
// 1.x's shake: trauma adds up to 1 and decays; the camera moves by its square
const shake = (amount) => { if (!reduceMotion()) trauma = Math.min(1, trauma + amount); };
actors.fx = { shake: (a) => shake(a), sound: (e) => sound.event(e) };   // v154: a big boss's death plays out over two seconds (render/actors.js _throe)
// REDUCE MOTION (1.x v81): OPTIONS' choice (toko2.motion), else the device's
const reduceMotion = () => { const m = store.str('toko2.motion'); return m ? m === 'on' : matchMedia('(prefers-reduced-motion: reduce)').matches; };
// (v151: and the floors' own pulses hear of it — kit.js CALM: set here, on the option, and when the device's setting changes)
const tellCalm = () => { CALM.value = reduceMotion() ? 1 : 0; document.documentElement.classList.toggle('calm', !!CALM.value); };   // v154: and CSS (the side card's slide)
tellCalm(); matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', tellCalm);
// v86: CONTROLS (OPTIONS) — LEFT-HANDED, the stick's size, the dead zone; applied to the input layer at once
const SIZES = ['small', 'normal', 'large'];
const handLeft = () => store.str('toko2.hand') === 'left';
const stickSize = () => (SIZES.includes(store.str('toko2.stick')) ? store.str('toko2.stick') : 'normal');
const deadSize = () => (SIZES.includes(store.str('toko2.dead')) ? store.str('toko2.dead') : 'normal');
function applyControls() {
  const C = T.controls;
  input.swap = handLeft(); input.stickRadius = C.stick[stickSize()];
  input.aimDead = C.dead[deadSize()]; input.padDead = C.padDead * (C.dead[deadSize()] / C.dead.normal);
  input.dashBy = tests().by;   // v124: LIFT (1.x) or FLICK
  input.follow = store.str('toko2.follow') !== 'off';   // v156: the sticks follow the thumb unless ?dev turned it off
}

// ── the arena: 1.x's size for the screen's shape, chosen at each run start
// (never mid-run), with the floor made to match ──────────────────────────
let arenaName = null, arena = null, floor = null;
let state = 'menu', mode = 'arcade', world = null, acc = 0, pendingDash = false, dyingT = 0;
// THE RUN'S FLOW, declared (v125; the state audit of 2026-11-09, docs/STATE.md): every state the game is in and the
// moves meant between them, and what entering or leaving one must do, done once, here — setState() is the only
// writer of `state` (its readers are many and unchanged). Input is live only in play; the HUD is up through play, a
// pause and the death beat; the intro film is put away on ANY way out of it (only go() did, so a quit mid-film left
// it in the scene); a dash pressed on a frame with no sim step does not outlive play (it fired after RESUME); and the
// title's return ends the run's own view (`runView`: the world change and the camera on the hero — a QUIT in the
// middle of a world change left the title frozen in the vortex or under the dark). A move the table lacks still
// happens and is recorded (`__toko.flow.violations`), and the smoke fails on one (js/fsm.js)
let runView = false;   // the run's own view, from start() until the title is back (the world change, the camera's follow)
let nav = 0;           // v125: a count of the screens asked for; one that finishes loading after another was asked is not drawn
const flow = machine('flow', {
  initial: 'menu',
  moves: {
    menu: ['intro', 'play'],                  // ARCADE / CONTINUE / DAILY (with the film, or not); a room's START
    intro: ['play', 'menu'],                  // the film ends or is skipped; left for the title
    play: ['paused', 'dying', 'menu', 'over'],   // a pause, a death, a quit; `over` only by __toko.finish() (no death beat)
    paused: ['play', 'menu', 'intro'],        // RESUME; QUIT; v156 RESTART (into play, or the film when it is asked for)
    dying: ['over', 'menu'],                  // the death beat ends; left
    over: ['menu', 'intro', 'play'],          // MENU / ROOMS; AGAIN (a room's straight, a DAILY's straight)
  },
  exit: {
    intro: () => { filmHold = 0; introSfx?.stop(); introSfx = null; intro.finish(); },
    play: () => { pendingDash = false; },
  },
  enter: {
    // the title's return ends the run's own view, and (v127) lets go of what the run drew: its bodies, goo, splats,
    // light and shake. The run's world is kept (the play record reads it), but it is not drawn under the title — the
    // title after a run showed that run's bodies frozen on world 1's floor
    menu: () => { runView = false; following = null; ending = null; camBack = 0; camAt.set(0, 0, 0); transit.reset(floor); actors.reset(); splats.clear(); trauma = 0; },
  },
});
function setState(to, why) {
  flow.go(to, why, performance.now() / 1000);
  state = flow.state;
  input.enabled = state === 'play';
  document.documentElement.dataset.state = state;   // v177: for the page's CSS — the mouse is a crosshair while a run is in play
  ui.setHud(state === 'play' || state === 'paused' || state === 'dying');
  ui.hudEl?.classList.toggle('dying', state === 'dying');   // the death beat: the HUD's MENU does nothing then, so it is not shown (v125)
}
const screenArena = () => (stage.clientWidth >= stage.clientHeight ? 'landscape' : 'portrait');
// The view's TURN (owner, 2026-10-23: "as long as the orientation is
// right"). 1.x picks the arena once a run, so a phone turned mid-run used to
// show its landscape arena as a thin strip across an upright screen. Now
// the world turns a quarter instead (render/view.js), so the arena lies along
// the screen's long side again. Which way: the way that keeps the world
// where it was on the glass, read off the screen's orientation angle as it
// was when the arena was picked (an unknown angle turns it clockwise). The
// sticks, the keys and the pad turn with it (toWorld), so up is still up.
let turn = 0, angle0 = 0;
const screenAngle = () => {
  try { const a = screen.orientation?.angle ?? window.orientation; return typeof a === 'number' ? a : 0; } catch { return 0; }
};
function useArena(name) {
  if (name === arenaName && viewWorld === 1 && !boundsFloor && !roomFloor) return;
  arenaName = name; arena = T.arena[name]; angle0 = screenAngle();
  useWorld(1, arena.hx, arena.hz);
}
// the floor of world n (sim/worlds.js), at its size: the view's half of a
// world change. A world past the first is bigger than the screen, and the
// camera follows (viewBox)
let viewWorld = 1, boundsFloor = false, roomFloor = false, shiftOpen = null;   // shiftOpen: a shift world's floor, whole (useWorld)   // roomFloor: a campaign room's floor is down (useRoom)
// world n's floor (render/floor.js), per the title's WORLDS look (v23):
// STREET is the driveway and the sewer with their lawn and walls; NEON is
// two abstract floors in the grid's own language, with 1.x's rail. The look
// is kept in toko2.worlds; ?worlds=street|neon overrides it for a link
const FLOOR_STYLE = { street: ['grid', 'concrete', 'sewer'], neon: ['grid', 'hex', 'tide'] };
// worlds 4-9 have one floor each, whichever look the first three wear (v28)
for (const L of Object.values(FLOOR_STYLE)) L.push('cistern', 'boiler', 'river', 'ice', 'deep', 'core');
const WORLD_LOOKS = ['street', 'neon'];
let urlWorlds = WORLD_LOOKS.includes(params.get('worlds')) ? params.get('worlds') : null;
const worldsLook = () => urlWorlds ?? (WORLD_LOOKS.includes(store.str('toko2.worlds')) ? store.str('toko2.worlds') : 'street');
function useWorld(n, hx, hz) {
  viewWorld = n; boundsFloor = false; roomFloor = false;
  if (floor) { scene.remove(floor.group); floor.dispose(); }
  actors.placeLook = null; actors.water.use(T.water[FLOOR_STYLE[worldsLook()][n - 1]]);   // v144: this world's water, if it stands in any (render/water.js)
  actors.setArena(hx, hz);
  const WD = T.worlds.list[n - 1];
  // a world whose walls close in for its challenge (v37, `squeeze`) is built with bounds, at its full size
  // a world whose floor moves for a wave (v44, sim/floorshift.js) is built able to take
  // the shift's shape — the shader fixes each part's kind — and opened out to the whole
  // floor until the shift is on (shiftOpen), so the floor never rebuilds mid-wave
  shiftOpen = WD?.shift ? { slots: [0, 1, 2, 3].map((i) => { const p = WD.shift.parts[i]; return !p ? [0, 0, 0, 0] : p.kind === 'rect' ? [1, hx, hz, 0] : [2, 0, 0, 1e4]; }), combine: WD.shift.combine === 'intersect' ? 1 : 0 } : null;
  floor = buildFloor(T, hx, hz, actors.light.texture, { style: FLOOR_STYLE[worldsLook()][n - 1] ?? 'grid', film: actors.gooKit.film, water: actors.water, bounds: !!WD?.squeeze,
    region: WD?.shift ? regionSlots(shiftShape({ hx, hz }, WD.shift, 0)) : null, regionRail: WD?.rail, moves: WD?.shift ? 'floor' : null });
  if (shiftOpen) floor.setRegion(shiftOpen);
  floorFull.hx = hx; floorFull.hz = hz;
  if (WD?.rail != null) floor.setRail(WD.rail);
  scene.add(floor.group);
  scene.background.copy(floor.reveal.void.value);   // the void past the floor: the night, or world 2's summer haze (v66)
  // STREET's driveway and sewer stand their lawn and walls; every other floor, NEON's too, a surround (v43)
  scenery.build(n, hx, hz, { look: worldsLook() });
  actors.water.sources = scenery.waterSources ?? [];   // v144: what never stops falling into this world's water (the cistern's fall)
  actors.posts.look = worldsLook();   // v138: what stands on the floor wears the look too (render/posts.js)
  applyLight(worldsLook() === 'street' || n > 3 ? WD?.id ?? 'grid' : 'grid');   // v75: NEON's abstract floors keep 1.x's light
  // (v74: the set's shaders are compiled on its first draw, which transit.js puts under the
  // dark of the world change — the one frame where a dozen new pipelines cost nothing to see)
  DRIFT.value.set(0, 0);   // a new place: the river's pads at rest (and the sum never grows past what a float holds)
  camAt.set(0, 0, 0);
  resize();
}
// SURVIVAL's floor (sim/reshape.js): the grid built at its biggest, with
// the walls wherever they are now (floor.js `bounds`), its light map as big
let survivalMax = null;
const floorFull = { hx: 0, hz: 0 };   // the floor's own size as it was built, which its walls close in from (squeezeFrame)
function useSurvival() {
  survivalMax = reshapeSim.maxSize(arenaName);
  const { hx, hz } = survivalMax;
  floorFull.hx = hx; floorFull.hz = hz;
  viewWorld = 1; boundsFloor = true; roomFloor = false; shiftOpen = null;
  applyLight('grid');
  if (floor) { scene.remove(floor.group); floor.dispose(); }
  actors.placeLook = null; actors.water.use(null);
  actors.setArena(hx, hz);
  floor = buildFloor(T, hx, hz, actors.light.texture, { style: 'grid', bounds: true, film: actors.gooKit.film });
  scene.add(floor.group);
  scene.background.copy(floor.reveal.void.value);
  scenery.build(1, hx, hz);
  camAt.set(0, 0, 0);
  resize();
}
// the walls as they are, where SURVIVAL's floor is bigger than them
function arenaBox() {
  if (!world || !boundsFloor) return floor.arena;
  return new THREE.Box3(new THREE.Vector3(-world.hx, 0, -world.hz), new THREE.Vector3(world.hx, T.floor.railHeight, world.hz));
}
let fitHx = 0, fitHz = 0;   // the walls the camera was last fitted to

// what the camera fits: the whole arena, or on a bigger world's floor, a
// box the size of the run's own 1.x arena, which it then carries round
// after the hero (camAt) — so the bodies are the size they were in world 1
// v104 (owner: "We need a slight zoom in"): the box is the run's arena × `camera.zoom`, so in play the
// camera sits a little closer everywhere and follows the hero over world 1's floor as over a bigger one
function viewBox() {
  const A = T.arena[arenaName], Z = T.camera.zoom ?? 1, zx = A.hx * Z, zz = A.hz * Z;
  if (!world || !runView || (world.hx <= zx + 1e-6 && world.hz <= zz + 1e-6)) return null;   // v125: the title never follows the last run's hero
  return new THREE.Box3(new THREE.Vector3(-zx, 0, -zz), new THREE.Vector3(zx, T.floor.railHeight, zz));
}

function resize() {
  const w = Math.max(1, stage.clientWidth), h = Math.max(1, stage.clientHeight);
  renderer.setSize(w, h, false);
  if (!floor) return;
  if (state === 'menu' && screenArena() !== arenaName) return useArena(screenArena());
  turn = 0;
  if (screenArena() !== arenaName) {
    const phi = (((angle0 - screenAngle()) % 360) + 360) % 360;
    turn = phi === 270 ? 3 : 1;
  }
  // a turned arena takes the tilt of the screen it is now on: it lies along
  // that screen's long side, as that screen's own arena would
  following = viewBox();
  fitCamera(camera, following ?? arenaBox(), w / h, { ...T.camera, tiltDeg: T.arena[screenArena()].tiltDeg }, turn, { w, h });
  fitHx = world?.hx ?? 0; fitHz = world?.hz ?? 0;
  camRest.copy(camera.position);
  measureSeen();
}
// how far the ground the screen shows reaches from the followed point, each
// way (v48): the middle of each screen edge cast onto the floor. The view box
// is fitted to the screen's narrow side, so on a phone held upright it does
// not reach the long side's edges, and a clamp that assumed it did let the
// camera show a quarter of a screen of void past the sewer's end
function measureSeen() {
  camera.updateMatrixWorld();
  seen.x0 = seen.z0 = Infinity; seen.x1 = seen.z1 = -Infinity; seen.ok = true;
  for (const [nx, ny] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    _ray.setFromCamera(_ndc.set(nx, ny), camera);
    if (!_ray.ray.intersectPlane(_plane, _hit)) { seen.ok = false; return; }
    seen.x0 = Math.min(seen.x0, _hit.x); seen.x1 = Math.max(seen.x1, _hit.x);
    seen.z0 = Math.min(seen.z0, _hit.z); seen.z1 = Math.max(seen.z1, _hit.z);
  }
}
let following = null;   // the box the camera carries when it follows; null when the whole arena is on screen

// the bodies a following camera has left off the screen, as arrows on its
// edge (ui.drawSticks): where the line from the middle of the screen to the
// body leaves it, `inset` px in, fainter the further off it is
const _pv = new THREE.Vector3(), _pips = [];
function offscreen() {
  const W = innerWidth, H = innerHeight, P = T.camera.pips, cx = W / 2, cy = H / 2;
  _pips.length = 0;
  for (const g of world.gels) {
    if (!g.alive || g.state !== 'active') continue;
    _pv.set(g.x, 0.5, g.z).project(camera);
    if (Math.abs(_pv.x) <= 1 && Math.abs(_pv.y) <= 1) continue;
    const sx = ((_pv.x + 1) / 2) * W, sy = ((1 - _pv.y) / 2) * H, dx = sx - cx, dy = sy - cy;
    const k = Math.min((W / 2 - P.inset) / Math.max(1e-6, Math.abs(dx)), (H / 2 - P.inset) / Math.max(1e-6, Math.abs(dy)));
    const off = Math.max(Math.abs(_pv.x), Math.abs(_pv.y)) - 1;
    _pips.push({ x: cx + dx * k, y: cy + dy * k, a: Math.atan2(dy, dx), hex: T.species[g.kind].color, big: g.isBoss || g.heavy || g.r > 0.9, alpha: Math.max(P.minAlpha, 1 - off * P.fade) });
    if (_pips.length >= P.max) break;
  }
  return _pips;
}

// v189: a card held until the big boss on the floor has finished dying
let later = null;
function tickLater() {
  if (!later || (later.of === world && actors.throes.length)) return;
  const { of, say } = later; later = null;
  if (of === world && state !== 'menu') say();
}

// the followed point this frame: the hero, eased, held so the view shows at
// most `edge` of what lies past the floor (the curb and the lawn beyond it)
let leanT = 0;
function follow(dt, a) {
  if (!following || !world) { camAt.set(0, 0, 0); return; }
  const F = T.camera.follow, A = T.arena[arenaName], h = world.hero;
  // the followed point may go only so far that the screen's bottom and sides
  // show no more than `edge` past the floor; its top looks out past the far
  // end in any perspective view, which is where the world's surround stands,
  // so that side keeps the old rule. A floor shorter than the screen that way
  // stays centred
  const Z = T.camera.zoom ?? 1, [dx, dz] = screenDown(turn), ox = world.hx - A.hx * Z + F.edge, oz = world.hz - A.hz * Z + F.edge;
  const side = (lo, hi, oLo, oHi, upLo, upHi) => { if (!seen.ok) return [oLo, oHi]; const a = upLo ? oLo : lo, b = upHi ? oHi : hi; return a > b ? [(a + b) / 2, (a + b) / 2] : [a, b]; };
  const [x0, x1] = side(-world.hx - F.edge - seen.x0, world.hx + F.edge - seen.x1, -ox, ox, dx === 1, dx === -1);
  const [z0, z1] = side(-world.hz - F.edge - seen.z0, world.hz + F.edge - seen.z1, -oz, oz, dz === 1, dz === -1);
  // v189: a world's boss playing out its death with the hero safe: the view leans its way, so the end of it is in the
  // picture (TUNING.camera.follow.throe; `max` m at most, so he stays in it too)
  const TH = F.throe, th = TH.k > 0 && h.grace > 0 ? actors.throes[0] : null;
  let hx = h.px + (h.x - h.px) * a, hz = h.pz + (h.z - h.pz) * a;
  if (th) { const lx = (th.x - hx) * TH.k, lz = (th.z - hz) * TH.k, q = Math.min(1, TH.max / Math.max(1e-6, Math.hypot(lx, lz))); hx += lx * q; hz += lz * q; }
  leanT = th ? TH.tau : Math.max(F.tau, leanT - dt * 0.4);   // and eases there and back, slower than it follows
  const tx = Math.max(x0, Math.min(x1, hx)), tz = Math.max(z0, Math.min(z1, hz));
  const k = 1 - Math.exp(-dt / leanT);
  camAt.x += (tx - camAt.x) * k; camAt.z += (tz - camAt.z) * k;
}

// ── state ──────────────────────────────────────────────────────────
// Every mode the sim runs, each with its best score. The title offers only
// ARCADE and HARDCADE for now (ui.js TITLE_MODES; owner, 2026-10-22: "forget
// survival for now"), but SURVIVAL still runs from here, as
// __toko.start('survival') does, and keeps its best.
const MODES = ['arcade', 'hardcade', 'survival', 'campaign'];
// v52: HEAT scores keep their own bests — 1.x's streak scores (`toko2.best.*`)
// were another scale, and stay in storage untouched, but are no longer shown
// v196 (owner, 23 Dec): the weapons and the waves changed strength, so ARCADE's and HARDCADE's bests start again beside
// the old ones, which RECORDS keeps, marked as from before
const ERA = { arcade: '.v196', hardcade: '.v196' }, bestKey = (m) => `toko2.heat.best.${m}${ERA[m] ?? ''}`, oldKey = (m) => `toko2.heat.best.${m}`;
const bests = () => Object.fromEntries(MODES.map((m) => [m, store.num(bestKey(m))]));
// v85 (the owner's second QoL pick): START AT A REACHED WORLD. The furthest
// world an ARCADE or HARDCADE run has reached on this phone is kept
// (`toko2.reached.<mode>`), and the title offers to start a run at any world
// up to it. A run started past world 1 keeps its scores APART from the real
// best — its own best per starting world (`bestFromKey`) — so the BEST on the
// title is always a run from the start. The choice is kept (`toko2.startAt`)
// and said on the ARCADE button, so nobody plays from world 4 by accident
const reachedKey = (m) => `toko2.reached.${m}`, startAtKey = (m) => `toko2.startAt.${m}`;
const bestFromKey = (m, n) => `${bestKey(m)}.from${n}`;
const reachedOf = (m) => UNLOCK_ALL ? T.worlds.list.length : Math.max(1, Math.min(T.worlds.list.length, store.num(reachedKey(m)) || 1));   // v154: ?unlock=all, every world
const startAtOf = (m) => Math.max(1, Math.min(reachedOf(m), store.num(startAtKey(m)) || 1));
let startedAt = 1;   // the world this run started at
// The title's two test switches (owner, 2026-10-22: "the pushing dash should
// be tested as it may be a better dynamic, allowing for more bullet sponge
// enemies", then "likely we want dashes that go through and do damage in the
// end"): the dash, PUSH (TUNING.hero.push) or CUT (TUNING.hero.cut), and
// every non-boss gel's hit points ×1, ×2 or ×3. PUSH was what the test began
// with, and what a first run got until v123 (owner, 2026-10-22: PUSH and CUT in
// the menu). v124 (owner, 2026-11-09: "The dash needs to be better, more like
// in v. 1.x"): 1.x's PASS is back on the switch and is the first run's — the
// sim's own dash, createWorld's default, what every bot measured the game
// with, the base 1.x's dash levels build on — and so is 1.x's LIFT (DASH BY:
// every let-go of the aim stick dashes, where you walk; FLICK is v18's).
// A dash saved before v124 (PUSH was the default then) is let go once, so a
// phone that played v123 meets 1.x's dash too; a choice made after it stays.
const DASHES = ['pass', 'push', 'cut'], DASH_BY = ['lift', 'flick'], HP_STEPS = [1, 2, 3];
if (!sandbox && store.str('toko2.dash124') !== '1') { try { localStorage.removeItem('toko2.dash'); } catch { /* private mode */ } store.set('toko2.dash124', '1'); }
const tests = () => {
  const hp = store.num('toko2.gelHp'), d = store.str('toko2.dash'), by = store.str('toko2.dashBy');
  return { dash: DASHES.includes(d) ? d : 'pass', hp: HP_STEPS.includes(hp) ? hp : 1, by: DASH_BY.includes(by) ? by : 'lift' };
};
const showTitle = (keep = false) => {
  ui.savesOff = store.off; nav++; ui.title(bests(), sound.on, input.source, tests(), keep); if (!keep) titleIntro();
  // v166: TODAY's line names the day's room once it has loaded: the title is drawn again then (once: a day with no
  // room resolves to null and draws nothing)
  if (!(todayRoom.day === dayOf() && todayRoom.room)) loadToday().then((r) => { if (r && state === 'menu' && ui.screen === 'title') showTitle(true); });
};
// a switch flipped: redraw the menu it is on (OPTIONS, or the title). v125: by the screen that IS up (ui.screen) —
// `inOptions` was a back-target being set, true on the rooms' grid and through a whole room, so an answer that came
// late (the play record's share sheet) could draw the title over a paused run
const refreshMenu = () => (ui.inOptions ? ui.openOptions() : ui.screen === 'title' ? showTitle(true) : null);
// PLAY RECORD (OPTIONS, v61): the record as text a person can paste into a
// message — the clipboard first, else the phone's share sheet, else a file
let lost = [], recordSaid = null;
// the copy command the clipboard API replaced: inside another site's frame the
// API is blocked unless that frame is allowed clipboard-write, and itch's frame
// is not (v64, measured in scripts/itch-check.mjs); this one needs only the tap
function copyByCommand(text) {
  const t = document.createElement('textarea');
  t.value = text; t.readOnly = true; t.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
  document.body.append(t); t.select(); t.setSelectionRange(0, text.length);
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { /* no copy command here */ }
  t.remove();
  return ok;
}
// text handed to a message: the clipboard first, else the phone's share sheet, else a file; what happened, as
// the string key the button says it with (null: the share sheet was closed)
async function handOver(text, title, file) {
  let copied = false;
  try { await navigator.clipboard.writeText(text); copied = true; } catch { copied = copyByCommand(text); }
  if (copied) return 'recordCopied';
  try { await navigator.share({ title, text }); return 'recordShared'; }
  catch (e) {
    if (e?.name === 'AbortError') return null;   // the share sheet was closed
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' })); a.download = file;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    return 'recordSaved';
  }
}
async function shareRecord() {
  const list = record.read(store);
  if (!list.length) { recordSaid = 'recordEmpty'; refreshMenu(); return; }
  recordSaid = await handOver(record.pack(list, new Date()), 'Toko Drop 2.0 · play record', 'toko-drop-play-record.txt');
  refreshMenu();
}
// how this attempt was played, for its entry: the input, which way up, and
// (v63, js/meter.js) how the phone ran it
const meter = new Meter();
const recordHow = () => ({
  input: input.source, screen: arenaName, date: new Date(), frames: meter.summary(), letGos: input.letGos, cont: continuedFrom, from: startedAt > 1 ? startedAt : 0, daily: daily?.day ?? null,
  device: device({ ua: navigator.userAgent, touchPoints: navigator.maxTouchPoints, width: renderer.domElement.width, height: renderer.domElement.height,
    ratio: renderer.getPixelRatio(), backend, gels: actors.gels, goo: gooOn(), q: autoQ() ? quality.share : 1 }),
});
// v80 (the owner's first QoL pick): CONTINUE A RUN. An ARCADE or HARDCADE run is saved
// at each world's door — the world, the score, the lives, the weapon and the dash
// level — and the title offers to take it up again from that door (a phone call
// no longer costs a twenty-minute run). It is cleared when the run ends, by a
// death or the win, and when a fresh run of that mode is started; a run left from
// the pause menu keeps it. The record marks a continued run with the world it took up
const CONT_KEY = 'toko2.continue';
let continuedFrom = 0;
const contSnap = () => { try { const s = JSON.parse(store.str(CONT_KEY) || 'null'); return s && s.world > 1 && MODES.includes(s.mode) ? s : null; } catch { return null; } };
function saveContinue() {
  if (!world || world.room || world.over || daily || !(mode === 'arcade' || mode === 'hardcade')) return;   // v118: a DAILY is never kept
  const h = world.hero;
  store.set(CONT_KEY, JSON.stringify({ mode, world: world.world, score: world.score, kills: world.kills, heat: world.heat || 0, lives: h.lives, weapon: h.weapon ? { ...h.weapon } : null, dashLevel: h.dashLevel || 0, from: startedAt, time: world.time, grazes: world.grazes || 0, when: Date.now(), v: T.version ?? null }));
}
const clearContinue = () => { if (sandbox) { sandbox.set(CONT_KEY, ''); return; } kept.delete(CONT_KEY); try { localStorage.removeItem(CONT_KEY); } catch { /* private mode */ } };
// v118: DAILY — the day's seed (sim/rng.js dailySeed: the UTC day) for everyone, ARCADE's rules (HARDCADE's with
// the title's HARD switch on), from world 1, every wave drawn from dice of its own so that how a player played
// cannot move what comes next (sim/director/arcade.js waveRng). Its best and tries are kept a day at a time
// (`toko2.daily.<mode>.<day>`, `T.daily.keep` days); a daily run is never kept at a world's door (CONTINUE) and
// never clears the run that is — it is played through or not at all, as often as you like
const dayOf = (date = new Date()) => date.toISOString().slice(0, 10);
const dailyKey = (m, day) => `toko2.daily.${m}.${day}`;
const dailyGet = (m, day = dayOf()) => { try { const v = JSON.parse(store.str(dailyKey(m, day)) || 'null'); return { best: v?.best || 0, tries: v?.tries || 0 }; } catch { return { best: 0, tries: 0 }; } };
let daily = null;   // the day this run is the DAILY of, { day, seed }, or null
// v166: TODAY'S ROOM (js/sim/daily.js; owner, 2 Dec 2026, DESIGN decision log). The day's entry comes from
// levels/daily.json, written offline by scripts/daily-rooms.mjs with the lines its bots drew; its room is that
// campaign room with the day's twist. One room for everyone: the HARD switch leaves it alone, and it never touches the
// campaign's grades. Its best, tries and grade today are kept as the run's are (`toko2.daily.room.<day>`, the same
// `T.daily.keep` days)
const roomKey = (day) => `toko2.daily.room.${day}`;
const roomGet = (day = dayOf()) => { try { const v = JSON.parse(store.str(roomKey(day)) || 'null'); return { best: v?.best || 0, tries: v?.tries || 0, grade: v?.grade || null }; } catch { return { best: 0, tries: 0, grade: null }; } };
let todayRoom = { day: null, room: null, p: null };   // the day's room once it is loaded (null: none that day, or not yet)
function loadToday(day = dayOf()) {
  if (todayRoom.day === day && todayRoom.p) return todayRoom.p;
  const mine = todayRoom = { day, room: null, p: null };
  mine.p = loadLevel('daily').then(async (cal) => {
    const e = dayEntry(cal, day), r = e && campaignRooms().find((x) => x.id === e.base);
    if (!r) return null;
    const L = dailyLevel(await loadLevel(e.base), e);
    return (mine.room = { id: L.id, goal: r.goal, kills: r.kills, world: r.world, level: L, hard: false, today: day, twist: e.twist });
  }).catch(() => { if (todayRoom === mine) todayRoom = { day: null, room: null, p: null }; return null; });   // a failed load is asked again (v125's rule)
  return mine.p;
}
const todayInfo = () => {
  const day = dayOf(), now = Date.now(), m = hardOn() ? 'hardcade' : 'arcade';
  return { day, mode: m, run: dailyGet(m, day), room: todayRoom.day === day ? todayRoom.room : null, roomBest: roomGet(day), week: weekInfo(), left: Date.UTC(...day.split('-').map((v, i) => +v - (i === 1 ? 1 : 0))) + 864e5 - now };
};
async function startToday() { const room = await loadToday(); if (room) start('campaign', { room }); }
// TODAY from a result card: back to the menu's state, then the TODAY card (toMenu's steps, then the card for the title)
function toToday() {
  if (state !== 'menu') { transit.reset(floor); setState('menu', 'toMenu'); useArena(screenArena()); }
  nav++; ui.today(todayInfo());
  // v167: the week's row comes when its five rooms are loaded (the card is drawn again, if it is still up)
  if (!weekInfo().info) { const n = nav; loadWeek().then((W) => { if (W && n === nav && state === 'menu' && ui.screen === 'today') ui.today(todayInfo()); }); }
}
// v178: with the week so far, a square a day for the grade kept for that day's room (sim/daily.js weekStrip)
const weekSoFar = (day = dayOf()) => weekStrip(weekOf(day), (d) => roomGet(d).grade);
const roomText = (day, room, R, tries) => roomLine({ day, grade: R.grade, score: R.score, name: room.level.name, twist: TWISTS[room.twist].name, tries, strip: weekSoFar(day), url: T.daily.url });

// v167: THE WEEK'S GAUNTLET (js/sim/weekly.js; owner, 6 Dec 2026: "A", DESIGN decision log). Five rooms in a row from
// levels/weekly.json, Monday to Monday UTC, one set of three hits for all five: `weekRun` carries the lives and the
// scores from room to room, and a card between them (ui.weekStep) holds the chain until NEXT. Anything but a clear
// ends it; the five scores added are graded once, on the week's own lines. Its best, tries and grade are kept per
// week (`toko2.week.<monday>`); never the campaign's grades. RETRY (and the pause's RESTART) start again from room 1
const weekKey = (wk) => `toko2.week.${wk}`;
const weekGet = (wk = weekOf(dayOf())) => { try { const v = JSON.parse(store.str(weekKey(wk)) || 'null'); return { best: v?.best || 0, tries: v?.tries || 0, grade: v?.grade || null }; } catch { return { best: 0, tries: 0, grade: null }; } };
let thisWeek = { week: null, info: null, p: null };   // the week's five rooms once they are loaded (null: none that week)
function loadWeek(week = weekOf(dayOf())) {
  if (thisWeek.week === week && thisWeek.p) return thisWeek.p;
  const mine = thisWeek = { week, info: null, p: null };
  mine.p = loadLevel('weekly').then(async (cal) => {
    const e = weekEntry(cal, week);
    if (!e) return null;
    const all = campaignRooms(), rooms = [];
    for (const [i, r] of e.rooms.entries()) {
      const c = all.find((x) => x.id === r.base);
      if (!c) return null;
      const L = weekLevel(await loadLevel(r.base), week, i, r);
      rooms.push({ id: L.id, goal: c.goal, kills: c.kills, world: c.world, level: L, hard: false, twist: r.twist, week: { key: week, n: i + 1, of: e.rooms.length } });
    }
    return (mine.info = { week, rooms, tiers: e.tiers });
  }).catch(() => { if (thisWeek === mine) thisWeek = { week: null, info: null, p: null }; return null; });   // a failed load is asked again
  return mine.p;
}
const weekInfo = () => { const day = dayOf(), week = weekOf(day); return { week, info: thisWeek.week === week ? thisWeek.info : null, best: weekGet(week), left: weekEnds(week) - Date.now() }; };
let weekRun = null;   // the chain being played: { week, rooms, tiers, i, lives, scores, kills, grazes, time }
async function startWeek() {
  const W = await loadWeek();
  if (!W) return;
  weekRun = { week: W.week, rooms: W.rooms, tiers: W.tiers, i: 0, lives: T.hero.lives, scores: [], kills: 0, grazes: 0, time: 0 };
  start('campaign', { room: W.rooms[0] });
}
function weekNext() {
  if (!weekRun || weekRun.i + 1 >= weekRun.rooms.length) return;
  weekRun.i++;
  start('campaign', { room: weekRun.rooms[weekRun.i] });
}
const weekText = (W, grade, total, tries) => `TOKO DROP · THIS WEEK ${W.week}\n${grade} ${total.toLocaleString('en-US')} — ${W.scores.length}/${W.rooms.length} rooms · try ${tries}\n${W.rooms.map((r, i) => `${i < W.scores.length ? '🟩' : i === W.scores.length ? '🟥' : '⬛'}`).join('')}\n${T.daily.url}`;
// v179: THE CALENDAR (js/sim/stamps.js; owner, 18 Dec 2026: "Go"; the plan's §5.3). What stays of a day once its
// own saves are let go after `T.daily.keep` days: a stamp, the grade kept for the day's room and whether its run
// was played and bettered, all of them in one save (`toko2.stamps`) that nothing prunes. Outside `toko2.daily.*`
// on purpose: an older build still cached in a browser prunes everything under that name by its last ten letters.
// A week's grade is read from the week's own save (`toko2.week.<monday>`), which was never pruned
const STAMPS_KEY = 'toko2.stamps', isDay = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s);
const stampsGet = () => { try { const v = JSON.parse(store.str(STAMPS_KEY) || '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch { return {}; } };
function stampDay(day, what) {
  const all = stampsGet(), s = mergeStamp(all[day], writeStamp(what));
  if (s && s !== all[day]) { all[day] = s; store.set(STAMPS_KEY, JSON.stringify(all)); }
}
// the saves' names that start with `prefix` (the testers' sandbox's too)
const storeKeys = (prefix) => {
  const out = new Set([...kept.keys()].filter((k) => k.startsWith(prefix)));
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k?.startsWith(prefix)) out.add(k); } } catch { /* private mode */ }
  return [...out];
};
// a month's page for RECORDS' CALENDAR: the month asked for, held between the first month with anything in it and
// this one; its weeks with each day's stamp and the week's gauntlet grade; and the months it can turn to
function calendarData(month = null, today = dayOf()) {
  const all = stampsGet();
  const span = monthSpan(Object.keys(all).filter(isDay), storeKeys('toko2.week.').map((k) => k.slice(11)).filter((w) => isDay(w) && weekGet(w).tries > 0), today);
  const m = !month || month > span.last ? span.last : month < span.first ? span.first : month;
  return { month: m, today, weeks: monthPage(m, (d) => all[d], weekOf).map((w) => ({ ...w, grade: weekGet(w.week).grade })),
    prev: m > span.first ? monthStep(m, -1) : null, next: m < span.last ? monthStep(m, 1) : null };
}
(function pruneDailies() {
  if (sandbox) return;   // v154: the testers' sandbox touches no save
  try {
    // v179: before a day's saves are let go, and for every day still kept by a save from before the calendar, its
    // stamp: the room's grade, and that the run was played (whether it was bettered was not kept, so no dot)
    const all = stampsGet(); let changed = false;
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i), day = k?.slice(-10);
      if (!k?.startsWith('toko2.daily.') || !isDay(day)) continue;
      let v = null; try { v = JSON.parse(localStorage.getItem(k) || 'null'); } catch { /* not a save */ }
      const what = k === roomKey(day) ? { grade: v?.grade || null } : v?.tries > 0 ? { run: true } : {};
      const s = mergeStamp(all[day], writeStamp(what));
      if (s && s !== all[day]) { all[day] = s; changed = true; }
    }
    if (changed) localStorage.setItem(STAMPS_KEY, JSON.stringify(all));
    const keep = new Set(Array.from({ length: T.daily.keep }, (_, i) => dayOf(new Date(Date.now() - i * 864e5))));
    for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (k?.startsWith('toko2.daily.') && !keep.has(k.slice(-10))) localStorage.removeItem(k); }
  } catch { /* private mode */ }
})();
// the line SHARE hands over: the day, the score, how far, which try, and where to play it
function dailyText(day, m, w, tries) {
  return `TOKO DROP · DAILY ${day}${m === 'hardcade' ? ' · HARD' : ''}\n${w.score.toLocaleString('en-US')} — ${w.won ? 'all nine worlds' : `world ${w.world || 1}`} · try ${tries}\n${T.daily.url}`;
}
// v87 (the owner's fourth QoL pick): RECORDS — what this phone has done, on
// one page in OPTIONS: the bests (the real ones, and each from-world best),
// the campaigns' rooms cleared and S grades, the last dozen rooms and runs
// out of the play record, and how the phone ran the last of them
function recordsData() {
  const list = record.read(store), from = {};
  for (const m of ['arcade', 'hardcade']) { from[m] = {}; for (let n = 2; n <= reachedOf(m); n++) { const v = store.num(bestFromKey(m, n)); if (v) from[m][n] = v; } }
  const camp = (hard) => {
    const p = campaignProgress(hard), all = campaignRooms(), got = all.filter((r) => p[r.id]?.grade);
    return { played: got.length > 0, cleared: got.filter((r) => p[r.id].grade !== 'F').length, total: all.length, s: got.filter((r) => p[r.id].grade === 'S').length };
  };
  const before = Object.fromEntries(['arcade', 'hardcade'].map((m) => [m, [0, ...Array.from({ length: 8 }, (_, i) => i + 2)].map((n) => [n, store.num(oldKey(m) + (n ? `.from${n}` : ''))]).filter(([, v]) => v)]));
  return { best: bests(), before, reached: { arcade: reachedOf('arcade'), hardcade: reachedOf('hardcade') }, from, campaign: camp(false), hard: camp(true), recent: list.slice(-12).reverse(), phone: record.lastFrames(list),
    daily: { day: dayOf(), arcade: dailyGet('arcade'), hardcade: dailyGet('hardcade'), room: roomGet(), week: weekOf(dayOf()), weekBest: weekGet() } };   // v118; v166 TODAY'S ROOM; v167 THE WEEK'S GAUNTLET
}
// a room or a run left from the pause menu goes in the record as a quit (js/record.js)
function recordQuit() {
  if (demo) return;   // v198: the game showing itself is nobody's run
  if (!world || world.over || world.recorded || (state !== 'paused' && state !== 'play')) return;
  world.recorded = true;
  record.add(store, record.entryFor(world, mode, lost, recordHow(), true), T.record.cap);
}

const input = new Input(document);
applyControls();   // v86: OPTIONS' controls, from the start
quality.step = Math.max(0, Math.min(T.quality.steps.length - 1, store.num('toko2.qstep') || 0)); applyQuality();   // v86: a slow phone starts where it ended
const sound = new Sound();
// VOLUME (1.x v81): toko2.volume, 0..1 in quarters; a v23 SOUND OFF (toko2.mute) reads as 0
const VOLUMES = [0, 0.25, 0.5, 0.75, 1];
const savedVolume = () => { const v = store.str('toko2.volume'); return v !== '' ? Math.max(0, Math.min(1, Number(v))) : store.num('toko2.mute') === 1 ? 0 : 1; };
sound.setVolume(savedVolume());
const next = (list, v) => list[(list.findIndex((x) => Math.abs(x - v) < 1e-6) + 1) % list.length];
// the music (v58, music.js): on the sound's context, under its master, so VOLUME
// and the sound's mute reach it too; OPTIONS' MUSIC (toko2.music) scales it alone
const music = new Music();
music.setVolume(store.str('toko2.music') !== '' ? Math.max(0, Math.min(1, Number(store.str('toko2.music')))) : 1);
// the announcer (1.x v109): off until OPTIONS turns it on, with its own volume
const announcer = new Announcer();
// v156 (owner, 19 Nov: "No announcer needed for now"): the commentary voice is off for players, whatever was saved;
// ?dev's ANNOUNCER switch can still turn it on to try it. The owner's recorded INTRO VOICE is a separate switch and stays
announcer.on = params.has('dev') && store.str('toko2.announcer') === 'on';
announcer.volume = store.str('toko2.annVolume') !== '' ? Number(store.str('toko2.annVolume')) : 1;
announcer.introOn = store.str('toko2.introVoice') !== 'off';   // v156: INTRO VOICE, on unless turned off (1.x v122)
// v156: the owner's recorded shout, once each time the title is arrived at (1.x playTitleIntro, main.js:6122). Before
// any gesture the browser blocks it, so a block lets the next tap or key try again; a run's start lets it play next visit
let titleVoice = false;
const titleIntro = () => {
  if (titleVoice) return;
  titleVoice = true;
  const p = announcer.intro(sound.volume);
  if (p?.catch) p.catch(() => { titleVoice = false; });
};
// a gesture wakes the sound — every one, not the first only (v125): a phone stops the context (a call, the screen
// locked), and with the listeners spent nothing woke it again; unlock() is nothing when it is running
addEventListener('pointerdown', () => { sound.unlock(); if (state === 'menu' && ui.screen === 'title' && !reel) titleIntro(); });
addEventListener('keydown', () => sound.unlock());

const ui = new UI({
  // a start from the title plays the intro film first; AGAIN after a run does not (owner, 2026-10-24)
  onStart: (m) => start(m, { intro: true }),
  // v80: the run kept at a world's door, for the title's CONTINUE, and taking it up
  continueInfo: () => { const c = contSnap(); return c && c.mode === (hardOn() ? 'hardcade' : 'arcade') ? { world: c.world, score: c.score, from: c.from > 1 ? c.from : 0 } : null; },
  onContinue: () => { const c = contSnap(); if (c) start(c.mode, { intro: true, resume: c }); },
  // v85: the world a run starts at, up to the furthest reached, and its own best from there
  startAtInfo: () => { const m = hardOn() ? 'hardcade' : 'arcade', at = startAtOf(m), reached = reachedOf(m); return { at, reached, bestFrom: at > 1 ? store.num(bestFromKey(m, at)) : 0 }; },
  onStartAt: () => { const m = hardOn() ? 'hardcade' : 'arcade', next = startAtOf(m) % reachedOf(m) + 1; store.set(startAtKey(m), next); showTitle(true); },
  // the title's HARD switch: ARCADE becomes HARDCADE (toko2.hard)
  hard: () => store.str('toko2.hard') === 'on',
  onHard: () => { store.set('toko2.hard', store.str('toko2.hard') === 'on' ? 'off' : 'on'); showTitle(true); },
  onResume: () => resume(),
  // v173: the menus' own sounds (ui.js): the ring moved, a button pressed, back a screen. Counted for the tests
  onUi: (k) => { sound.unlock(); sound.event({ type: k === 'move' ? 'uiMove' : k === 'back' ? 'uiBack' : 'uiPick' }); debug.counts[`ui.${k}`] = (debug.counts[`ui.${k}`] || 0) + 1; },
  onPause: () => pause(),
  onAgain: () => (lastRoom?.week ? startWeek() : start(mode, { room: lastRoom, daily: !!daily })),   // v118: AGAIN after a DAILY is the day again (v167: RETRY after the week, its first room)
  // v118: DAILY on the title (the HARD switch makes it HARDCADE's), and SHARE on its results
  dailyInfo: () => ({ day: dayOf(), ...dailyGet(hardOn() ? 'hardcade' : 'arcade'), room: todayInfo().room, roomBest: roomGet() }),
  // v166: TODAY — the title's DAILY became a card with the day's RUN and the day's ROOM
  onToday: () => toToday(),
  todayInfo: () => todayInfo(),
  onTodayRoom: () => startToday(),
  // v167: THE WEEK'S GAUNTLET, its row on the TODAY card, and NEXT on the card between its rooms
  weekInfo: () => weekInfo(),
  onWeek: () => startWeek(),
  onWeekNext: () => weekNext(),
  onDaily: () => start(hardOn() ? 'hardcade' : 'arcade', { intro: true, daily: true }),
  onShare: (text) => handOver(text, 'Toko Drop 2.0 · daily', 'toko-drop-daily.txt'),
  onMenu: () => { recordQuit(); toMenu(); },
  // v156: the pause's RESTART is the result screen's AGAIN, for a run abandoned: recorded as quit, then the same
  // mode from the same start (a campaign room again, a DAILY the day again; a fresh ARCADE lets a kept run go, as AGAIN's does)
  onRestart: () => { if (state !== 'paused') return; recordQuit(); if (lastRoom?.week) startWeek(); else start(mode, { room: lastRoom, daily: !!daily }); },
  dev: () => params.has('dev'),   // v156: SETTINGS shows its DEVELOPER block
  onSound: () => { sound.setVolume(sound.volume > 0 ? 0 : 1); store.set('toko2.volume', sound.volume); refreshMenu(); },
  onVolume: () => { sound.setVolume(next(VOLUMES, sound.volume)); store.set('toko2.volume', sound.volume); sound.unlock(); sound.event?.({ type: 'pickup', kind: 'score' }); refreshMenu(); },
  onMusic: () => { music.setVolume(next(VOLUMES, music.volume)); store.set('toko2.music', music.volume); sound.unlock(); refreshMenu(); },
  onFollow: () => { store.set('toko2.follow', input.follow ? 'off' : 'on'); applyControls(); refreshMenu(); },   // v156: ?dev's STICK FOLLOW
  onIntroVoice: () => { announcer.introOn = !announcer.introOn; store.set('toko2.introVoice', announcer.introOn ? 'on' : 'off'); if (announcer.introOn) { titleVoice = false; titleIntro(); } else announcer.stopIntro(); refreshMenu(); },   // v156
  onAnnouncer: () => { announcer.on = !announcer.on; store.set('toko2.announcer', announcer.on ? 'on' : 'off'); if (announcer.on) announcer.say('start'); else announcer.stop(); refreshMenu(); },
  onAnnVolume: () => { announcer.volume = next(VOLUMES.slice(1), announcer.volume); store.set('toko2.annVolume', announcer.volume); announcer.last = -1e9; announcer.say('clear'); refreshMenu(); },
  onMotion: () => { store.set('toko2.motion', reduceMotion() ? 'off' : 'on'); if (reduceMotion()) trauma = 0; tellCalm(); refreshMenu(); },
  // v86: the controls and the auto-quality
  onHaptics: () => { input.haptics = !input.haptics; store.set('toko2.haptics', input.haptics ? '1' : '0'); if (input.haptics) { if (input.source === 'pad') input.rumble(T.heroLook.rumble.hit); else try { navigator.vibrate?.(T.heroLook.haptics.hit); } catch { /* no buzz here */ } } refreshMenu(); },   // v181: and one to feel, turned on
  onHand: () => { store.set('toko2.hand', handLeft() ? 'right' : 'left'); applyControls(); refreshMenu(); },
  onStick: () => { store.set('toko2.stick', SIZES[(SIZES.indexOf(stickSize()) + 1) % 3]); applyControls(); refreshMenu(); },
  onDead: () => { store.set('toko2.dead', SIZES[(SIZES.indexOf(deadSize()) + 1) % 3]); applyControls(); refreshMenu(); },
  onAutoQ: () => { store.set('toko2.autoq', autoQ() ? 'off' : 'on'); applyQuality(); refreshMenu(); },
  onLang: () => { setLang(LANGS[(LANGS.indexOf(getLang()) + 1) % LANGS.length]); refreshMenu(); },
  onDash: () => { store.set('toko2.dash', DASHES[(DASHES.indexOf(tests().dash) + 1) % DASHES.length]); refreshMenu(); },
  onDashBy: () => { store.set('toko2.dashBy', DASH_BY[(DASH_BY.indexOf(tests().by) + 1) % DASH_BY.length]); applyControls(); refreshMenu(); },   // v124
  onGelHp: () => { const h = tests().hp; store.set('toko2.gelHp', HP_STEPS[(HP_STEPS.indexOf(h) + 1) % HP_STEPS.length]); refreshMenu(); },
  gels: () => gels(), onGels: () => flipGels(),
  lens: () => lensOf(), onLens: () => flipLens(),   // v94
  style: () => styleOf(), onStyle: () => flipStyle(),   // v92
  goo: () => gooOn(), onGoo: () => flipGoo(),
  worlds: () => worldsLook(), onWorlds: () => flipWorlds(),
  onSpecimen: (kind, box) => specimen.show(kind, box),
  onTitle: (keep) => (world?.room ? toMenu() : showTitle(keep)),
  onCampaign: () => showCampaign(),
  onHistory: () => openHistory(),   // v198
  onRoom: (id) => startRoom(id),
  optionsState: () => ({ sound: sound.on, volume: sound.volume, music: music.volume, announcer: announcer.on, introVoice: announcer.introOn, follow: input.follow, annVolume: announcer.volume, reduceMotion: reduceMotion(), test: tests(),
    hand: handLeft() ? 'left' : 'right', stick: stickSize(), dead: deadSize(), autoQ: autoQ(), qShare: quality.share,   // v86
    haptics: input.haptics, canBuzz: (Input.hasTouch() && typeof navigator.vibrate === 'function') || !!Input.rumblePad(),   // v181: VIBRATION, shown where something can buzz
    touch: Input.hasTouch(),   // v171: SETTINGS shows the thumb sticks' rows on a touch screen, the keys and the pad on a desktop
    ...((list) => ({ records: list.length, frames: record.lastFrames(list) }))(record.read(store)), recordSaid }),
  onRecord: () => shareRecord(),
  onRecords: () => ui.records(recordsData()),   // v87: the RECORDS page
  onCalendar: (month, today) => ui.calendar(calendarData(month, today || dayOf())),   // v179: RECORDS' CALENDAR, a month a page
  onBack: () => { if (state === 'paused') resume(); else if (state === 'over' && ui.screen === 'weekStep') toToday(); else if (state === 'over') toMenu(); else if (state === 'menu' && ui.screen === 'today') showTitle(); },   // v166: Esc on TODAY is BACK (v167: between the week's rooms, to TODAY)
});
// the view of a world change: the swirl, the dark, the fall, the floor running out (render/transit.js)
const transit = new Transit(T, { scenery, juice: actors.juice, ui, t });
// v74: the title's warm-up (actors.warmStep): every species, the challenge's pieces and the drain
// drawn once, tiny and far under the floor, so their shaders are compiled before a run needs them
let warming = true;
const warmExtra = [{ on: () => scenery.warmDrain(true), off: () => scenery.warmDrain(false) }];
// the GOT YOU card's live gel (render/specimen.js)
const specimen = new Specimen(T, actors, scene.environment);

// The title's GELS switch (render/sdf.js): 'classic' meshes or 'sdf' fields,
// localStorage toko2.gels. ?gels=sdf|classic overrides it for a link, until
// the menu changes it (then the URL loses it, so a reload agrees with the
// menu). It takes effect at run start; the menu also redraws the world left
// behind the title in the new style. The HUD label says ' · sdf' while on.
const GELS = ['classic', 'sdf'];
import { STYLES } from './render/style.js?v=206';
import { Lens } from './render/lens.js?v=206';
import { setSceneSun } from './render/sun.js?v=206';
let urlGels = GELS.includes(params.get('gels')) ? params.get('gels') : null;
const gels = () => urlGels ?? (GELS.includes(store.str('toko2.gels')) ? store.str('toko2.gels') : 'classic');
// The LENS switch (render/lens.js, v94): NONE or TILT-SHIFT, localStorage toko2.lens; ?lens=tilt|none for a link
let urlLens = ['tilt', 'none'].includes(params.get('lens')) ? params.get('lens') : null;
const lensOf = () => urlLens ?? (store.str('toko2.lens') === 'tilt' ? 'tilt' : 'none');
const lens = new Lens(renderer, scene, T), _focus = new THREE.Vector3();
// the depth the lens holds sharp: the hero's, from the camera that draws the frame (the arena's middle without him)
function focusDepth(cam) {
  cam.updateMatrixWorld();
  const h = world?.hero;
  _focus.set(h && h.alive ? h.x : 0, 0.5, h && h.alive ? h.z : 0).applyMatrix4(cam.matrixWorldInverse);
  return Math.max(1, -_focus.z);
}
function flipLens() {
  store.set('toko2.lens', lensOf() === 'tilt' ? 'none' : 'tilt');
  if (urlLens) { urlLens = null; const u = new URL(location.href); u.searchParams.delete('lens'); history.replaceState(history.state, '', u); }
  setLabel(); refreshMenu();
}
const setLabel = () => { document.getElementById('backend').textContent = ` · ${backend}${actors.look !== 'physical' ? ` · ${actors.look}` : ''}${actors.gels === 'sdf' ? ' · sdf' : ''}${lensOf() === 'tilt' ? ' · tilt' : ''}`; };
function flipGels() {
  const g = gels() === 'sdf' ? 'classic' : 'sdf';
  store.set('toko2.gels', g);
  if (urlGels) { urlGels = null; const u = new URL(location.href); u.searchParams.delete('gels'); history.replaceState(history.state, '', u); }
  actors.setGels(g); setLabel(); refreshMenu();
}
actors.setGels(gels()); setLabel();
// The title's STYLE switch (render/style.js, v92; owner: "watercolor, cell shaded, physical 3d"): PHYSICAL, CEL
// or WATERCOLOR, localStorage toko2.style; ?style= overrides it for a link, until the switch is used. A flip
// rebuilds the bodies in the style (actors.setStyle) and runs the title's warm-up again, so the new shaders
// compile on the title and not at the first gel of a run (v74's rule)
let urlStyle = STYLES.includes(params.get('style')) ? params.get('style') : null;
const styleOf = () => urlStyle ?? (STYLES.includes(store.str('toko2.style')) ? store.str('toko2.style') : 'physical');
function flipStyle() {
  const s = STYLES[(STYLES.indexOf(styleOf()) + 1) % STYLES.length];
  store.set('toko2.style', s);
  if (urlStyle) { urlStyle = null; const u = new URL(location.href); u.searchParams.delete('style'); history.replaceState(history.state, '', u); }
  actors.setStyle(s); warming = true; setLabel(); refreshMenu();
}
actors.setStyle(styleOf()); setLabel();
function flipWorlds() {
  store.set('toko2.worlds', worldsLook() === 'neon' ? 'street' : 'neon');
  if (urlWorlds) { urlWorlds = null; const u = new URL(location.href); u.searchParams.delete('worlds'); history.replaceState(history.state, '', u); }
  refreshMenu();   // it takes effect at the next world change
}
function flipGoo() {
  const on = !gooOn();
  store.set('toko2.goo', on ? 'on' : 'off');
  if (urlGoo) { urlGoo = null; const u = new URL(location.href); u.searchParams.delete('goo'); history.replaceState(history.state, '', u); }
  actors.setGoo(on); actors.gooKit.render(renderer); floor.setFilm(actors.gooKit.film); splats.clear(); refreshMenu();
}
// ?fps: the frame-time line beside the version; ?bench: the fixed 24-body scene (readout.js)
let lastDash = null;   // the sim's last dash event, for the readout's flick line
const readout = new Readout({ renderer, backend, actors, input, lastDash: () => lastDash, on: params.has('fps') || params.has('bench') });

useArena(screenArena());
new ResizeObserver(resize).observe(stage);

// ── the start intro (intro/intro.js): it plays before every ARCADE or
// HARDCADE run started from the title, and never before a retry (owner,
// 2026-10-24: "every time you start the game from the start menu, not when you
// retry after a run"). ?intro plays it on every start; ?nointro (the smoke)
// never. Any press skips it, except in its first moments, which still belong to
// the press that started it.
const intro = new Intro({
  scene, actors, ui, T, renderer,   // v131: the renderer, to compile the world's set before the film needs it
  floor: () => floor, arena: () => arena, camera: () => camera, cameraRest: () => camRest, scenery: () => scenery,
  aspect: () => Math.max(1, stage.clientWidth) / Math.max(1, stage.clientHeight),
});
let introT0 = 0, introSfx = null, introSkip = false, introStamp = 0;
// v133 (owner, 2026-11-09: "It lagged through the intro"): the film first HOLDS on black for a frame in which the whole
// scene is drawn once, everything shown and nothing culled — the film's own cards, the world's floor, set and posts,
// the hero and the rest — so every shader the film and the run's first seconds need is built there, for the start
// world's light (a later world's light is a new shader for every lit thing, so the title's builds do not carry
// over), and the black drawn over it in the same frame is all that shows. v131 asked three's compileAsync for them
// on the film's first frame, but the film drew on regardless and built them there and then, blocking: measured
// (390×844, a software GPU, started on world 2), 39 pipelines built mid-film, 35 in its first 0.7 s, frames of
// 0.8, 2.1 and 1.1 s; and compileAsync works through a scene an object a frame, seconds of it, so it cannot be waited on
let filmHold = 0, filmRoll = null;   // 2: the warm frame is next; 1: drawn, the film rolls when the GPU is through it; 0: not held
const holdScene = new THREE.Scene(); holdScene.background = new THREE.Color(0x000000);
// the film's moments that change what it draws — its cards, the gather, the land, the grid, the eyes, the HUD's run
const WARM_AT = [0.7, 3.5, 5.0, 6.2, 7.0, 7.6, 9.2, 10.5];
function warmDraw() {
  const t0 = performance.now(), back = [], none = [];
  scene.traverse((x) => {
    back.push([x, x.visible, x.frustumCulled]); x.visible = true; x.frustumCulled = false;
    // a pool with nothing in it is not drawn, and its shader is built the first time it is: one of each, for this frame
    if (x.isInstancedMesh && x.count === 0) { none.push([x, 'count']); x.count = 1; }
    const g = x.geometry; if (g?.isInstancedBufferGeometry && g.instanceCount === 0) { none.push([g, 'instanceCount']); g.instanceCount = 1; }
  });
  const cam = intro.cam, draw = () => { if (lensOf() === 'tilt') lens.render(cam, focusDepth(cam)); else renderer.render(scene, cam); };
  // drawn into a corner a few pixels square: a shader is built the same, and the GPU has next to nothing to fill
  const vp = renderer.getViewport(new THREE.Vector4());
  renderer.setViewport(0, 0, 8, 8);
  try {
    draw();
    // then the film itself at the moments it switches things on (its own pieces, the world's floor and set, the HUD)
    for (const at of WARM_AT) { intro.frame(at, world); draw(); }
  } finally {
    renderer.setViewport(vp.x, vp.y, vp.z, vp.w);
    for (let i = back.length - 1; i >= 0; i--) { const [x, v, f] = back[i]; x.visible = v; x.frustumCulled = f; }
    for (const [o, k] of none) o[k] = 0;
    intro.frame(0, world);   // and the film back at its start
  }
  debug.filmWarm = Math.round(performance.now() - t0);
}
// when the GPU has done all it was given: a shader is really compiled where it is first used, so the film rolls only
// once the warm frame's work is through (WebGPU's queue; WebGL 2's fence), and FILM_WARM_MAX ms at most
const FILM_WARM_MAX = 3000;
function gpuDone() {
  const b = renderer.backend, q = b?.device?.queue, gl = b?.gl;
  if (q?.onSubmittedWorkDone) return q.onSubmittedWorkDone();
  if (gl?.fenceSync) return new Promise((done) => {
    const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
    const poll = () => { if (gl.getSyncParameter(f, gl.SYNC_STATUS) === gl.SIGNALED) { gl.deleteSync(f); done(); } else setTimeout(poll, 16); };
    poll();
  });
  return Promise.resolve();
}
let introOff = params.has('nointro');
const introWanted = (asked) => !introOff && (asked || params.has('intro'));
// v125: a fresh press skips — a key's auto-repeat, or the start press still held (the pad's `padTap` below), did too
const skipIntro = (e) => { if (state === 'intro' && !e.repeat && e.timeStamp - introStamp > 350) introSkip = true; else if (ending && !e.repeat && e.timeStamp - ending.since > 350) ending.done = true; };
addEventListener('pointerdown', skipIntro);
addEventListener('keydown', skipIntro);
const padPressed = () => { for (const p of navigator.getGamepads?.() ?? []) if (p?.buttons.some((b) => b.pressed)) return true; return false; };
let padWas = false;   // a pad button down at the last frame: a skip is a button going DOWN (v125)
const padTapped = () => { const now = padPressed(), tap = now && !padWas; padWas = now; return tap; };

function toMenu() {
  transit.reset(floor);
  setState('menu', 'toMenu');
  useArena(screenArena());
  showTitle();
}

// v198: HISTORY OF TWIN-STICK (owner, 24-25 Dec 2026: "a short mode and a demo for td2 0"): thirteen real games, 1982 to
// 2017, each in its own look, playing by itself until somebody takes hold — and then this game, doing the same. The reel
// is a small game of its own in js/history/, loaded when its row is pressed; it writes no save and is no run
let opening = false;
async function openHistory() {
  if (opening || reel) return;
  opening = true;
  const up = () => state === 'menu' && ui.screen === 'title';
  try {
    const m = await import('./history/reel.js?v=206');
    if (!up()) return;
    const made = await m.open({
      lang: getLang(), calm: reduceMotion(), source: input.source, input: { swap: input.swap, stickRadius: input.stickRadius, aimDead: input.aimDead, padDead: input.padDead },
      wake: () => sound.unlock(), audio: () => (sound.ctx ? { ctx: sound.ctx, out: sound.master } : null),
      ui: (k) => { sound.unlock(); sound.event({ type: k === 'back' ? 'uiBack' : 'uiPick' }); },
      onBack: () => closeHistory(), onReal: () => showDemo(),
    });
    if (!up()) { made.close(); return; }
    reel = made; announcer.stopIntro(); ui.hide();
  } catch (e) {
    console.error(e);
    if (up()) { showTitle(true); ui._focusOn(t('history')); ui.hintEl.textContent = t('historyBad'); }
  } finally { opening = false; }
}
function closeHistory() {
  reel?.close(); reel = null;
  ui.padHeld(); showTitle(true); ui._focusOn(t('history'));
}
// The reel's last stop: this game itself, a boss's wave with a good gun, played by a bot. Anything pressed starts the
// player's own ARCADE from the title's setting; `TUNING.history.demo` seconds of nothing goes back to the title. While
// `demo` stands no save is written (store.set), the hero cannot be hurt, and nothing pauses it
async function showDemo() {
  const D = T.history, words = reel?.text ?? {}, bar = document.createElement('div'), off = [];
  reel?.close(); reel = null;
  bar.id = 'demobar'; bar.innerHTML = '<div><b></b><span></span></div><button type="button"></button>';
  bar.querySelector('b').textContent = words.play ?? ''; bar.querySelector('span').textContent = words.by ?? ''; bar.querySelector('button').textContent = words.back ?? '';
  demo = { t: 0, turn: 1, turnT: 0, end(why) {
    if (!demo) return;
    for (const f of off) f(); bar.remove(); document.documentElement.classList.remove('demo'); demo = null; ui.padHeld(); input.release?.();
    toMenu();
    if (why === 'play') start(hardOn() ? 'hardcade' : 'arcade', { intro: true }); else ui._focusOn(t('history'));
  } };
  start('arcade', { resume: { world: D.world, score: 0, lives: T.hero.lives, weapon: { ...D.weapon } } });
  debug.bossWave();
  document.documentElement.classList.add('demo'); document.body.append(bar);
  const on = (k, f) => { addEventListener(k, f, true); off.push(() => removeEventListener(k, f, true)); };
  on('pointerdown', (e) => { sound.unlock(); e.preventDefault(); e.stopPropagation(); });
  on('click', (e) => { e.preventDefault(); e.stopPropagation(); demo?.end(bar.querySelector('button').contains(e.target) ? 'back' : 'play'); });
  on('keydown', (e) => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.key === 'Tab') return; e.preventDefault(); e.stopPropagation(); demo?.end(e.code === 'Escape' || (bar.contains(e.target) && (e.code === 'Enter' || e.code === 'Space')) ? 'back' : 'play'); });
}
// its hands: the nearest body is fired at and circled, never closer than `keep`, and the walls are leaned away from
function demoInput(w, dt) {
  const D = T.history, h = w.hero; h.grace = Math.max(h.grace, 0.2);   // (not the pickup's: that one is told on the HUD)
  if ((demo.turnT -= dt) <= 0) { demo.turnT = 1.6; demo.turn = -demo.turn; }
  let near = null, nd = Infinity;
  for (const g of w.gels) { if (g.state !== 'active') continue; const d = Math.hypot(g.x - h.x, g.z - h.z); if (d < nd) { nd = d; near = g; } }
  if (!near) return { mx: -h.x / w.hx, mz: -h.z / w.hz, ax: 1, az: 0, aim: false, fire: false, dash: false };
  const ax = (near.x - h.x) / nd, az = (near.z - h.z) / nd, go = Math.max(-1, Math.min(1, (nd - D.keep) / 3));
  let mx = ax * go - az * demo.turn * 0.8 - (h.x / w.hx) ** 3 * 2, mz = az * go + ax * demo.turn * 0.8 - (h.z / w.hz) ** 3 * 2;
  const m = Math.hypot(mx, mz); if (m > 1) { mx /= m; mz /= m; }
  return { mx, mz, ax, az, aim: true, fire: true, dash: false };
}

function start(m, { intro: asked = false, room = null, resume = null, daily: wantDaily = false } = {}) {
  // a CAMPAIGN with no room to play goes to the rooms — before anything of a run is touched (v125: it set the mode,
  // let the DAILY and the kept run's link go, and then did not start)
  if ((MODES.includes(m) ? m : 'arcade') === 'campaign' && !room && !lastRoom) { showCampaign(); return; }
  nav++;   // a screen still loading (the rooms' grid) is not drawn over the run (v125)
  debug.hold = false; debug.freeCam = false;
  mode = MODES.includes(m) ? m : 'arcade';
  const now = new Date();
  daily = wantDaily && !room && !resume && (mode === 'arcade' || mode === 'hardcade') ? { day: dayOf(now), seed: dailySeed(now) } : null;   // v118
  continuedFrom = resume ? resume.world : 0;
  if (!resume && !room && !daily && (mode === 'arcade' || mode === 'hardcade')) clearContinue();   // v80: a fresh run lets the kept one go (v118: a DAILY leaves it)
  if (mode === 'campaign' && !room) room = lastRoom;
  if (mode === 'campaign' && !room) { showCampaign(); return; }
  lastRoom = room;
  if (!room?.week) weekRun = null;   // v167: anything else played lets the week's chain go
  titleVoice = false; announcer.stopIntro();   // v156
  useArena(screenArena());
  const test = tests();
  // toko2.gateUsed: this browser has dashed a gate, so the DASH THROUGH! tag
  // is not shown again (1.x's tokoDropGateUsed, main.js:5310, 11166)
  // ?world=2 or 3 starts the run in a later world (a test on the phone)
  // v80: or the kept run's door; v85: or the world the title was set to start at
  const startWorld = daily ? 1 : Math.max(1, Math.min(T.worlds.list.length, resume ? resume.world : Number(params.get('world')) || ((mode === 'arcade' || mode === 'hardcade') && !room ? startAtOf(mode) : 1)));   // v118: a DAILY from the start
  startedAt = resume ? resume.from || 1 : startWorld;   // a taken-up run is the run it was, the world it began at with it (v189: a run from world 4, taken up at 5, was scored as one from world 1)
  const turnRoom = arenaName === 'portrait';   // a room lies along the phone, either way up
  world = createWorld({ seed: daily ? daily.seed : capture.seed ?? ((Math.random() * 2 ** 32) >>> 0), fixedWaves: !!daily, mode, arena, shape: arenaName, world: mode === 'campaign' ? 1 : startWorld, dashMode: test.dash, hpMult: test.hp, gateUsed: store.num('toko2.gateUsed') === 1,
    room: mode === 'campaign' ? { ...room, turn: turnRoom } : null });
  lost = []; meter.reset(); input.resetCounts();
  hints.length = 0; ruleSays(world.rule?.kind);   // v182: a run that begins under a rule (a campaign room, a run begun at a later world)
  if (resume && !world.room) {   // v80: what the kept run had at that door
    const h = world.hero;
    world.score = resume.score || 0; world.kills = resume.kills || 0; world.heat = resume.heat || 0;
    world.time = resume.time || 0; world.grazes = resume.grazes || 0;   // v189: and its clock and grazes, which began again at 0
    h.lives = Math.max(1, Math.min(T.hero.lives, resume.lives || 1)); h.dashLevel = resume.dashLevel || 0;
    if (resume.weapon?.fam && T.hero.weapons?.[resume.weapon.fam]) h.weapon = { fam: resume.weapon.fam, level: resume.weapon.level || 1 };
  }
  if (world.room?.week && weekRun) world.hero.lives = weekRun.lives;   // v167: the week's three hits, carried from the room before
  if (world.room) useRoom(world);
  else if (world.world > 1) useWorld(world.world, world.hx, world.hz);
  if (world.shapeT) useSurvival();
  runView = true;   // v125: the run's own view from here (the camera's follow box is fitted to it next)
  resize();   // v104: fitted to the run (the zoomed view box needs the world: main.js viewBox), not to the title's arena
  splats.clear(); actors.reset(); trauma = 0; transit.reset(floor);
  // v115: the first-time tags this browser has learned (render/hints.js): STEP OUT! for a giant's slam, CLEAR THE LANE! for a ram
  actors.hints.load({ slam: store.num('toko2.hintSlam'), ram: store.num('toko2.hintRam') });
  acc = 0; pendingDash = false;
  sound.unlock();
  actors.setGels(gels()); setLabel();
  ui.hide();
  if (mode !== 'campaign' && introWanted(asked)) {
    setState('intro', 'start');
    ui.bannerEl.hidden = true; ui._bannerT = 0;          // nothing left over from a run before it
    introSkip = false; introStamp = performance.now(); introT0 = performance.now() + 40;
    intro.begin();
    // v133: the film's clock and its sound start when its shaders are built (a capture runs its own clock, unheld)
    const roll = () => { introT0 = performance.now() + 40; introSfx = sound.ctx && !capture.on ? scheduleIntroSfx(sound.ctx, sound.master, sound.ctx.currentTime + 0.04) : null; };
    if (capture.on) roll(); else filmHold = 2;
    filmRoll = roll;
    return;
  }
  go();
}
// the run itself starts: straight from the title, or at the end of the intro
function go(why = 'go') {
  setState('play', why);   // leaving the intro puts the film away (flow's exit action)
  ui.hide();
  ui.banner(world?.room ? `${world.room.hard ? `${t('hardTag')} · ` : ''}${world.room.today ? `${t('today')} · ` : ''}${world.room.week ? `${t('thisWeek')} ${world.room.week.n}/${world.room.week.of} · ` : ''}${world.room.level.name}${twistText(world.room) ? ` + ${twistText(world.room)}` : ''} · ${goalText(world.room)}` : mode.toUpperCase(), world?.room ? 1.8 : 1.2);   // v166: TODAY'S ROOM names its twist
  announcer.say('start');
}

// ── THE CAMPAIGN (sim/director/campaign.js) ─────────────────────────
// progress is one object in localStorage, a room's best grade by id (1.x tokoDropCampaign)
// and the HARD CAMPAIGN's (v49, the title's HARD switch) is another, its own grades
const CAMPAIGN_KEY = 'toko2.campaign', HARD_KEY = 'toko2.campaign.hard';
const hardOn = () => store.str('toko2.hard') === 'on';
// v199: a save with what it has open and crowned beside its grades (sim/director/campaign.js `keep`)
const savedCampaign = (key) => { try { return JSON.parse(store.str(key) || '{}') || {}; } catch { return {}; } };
const campaignProgress = (hard = false) => { const normal = keepRooms(savedCampaign(CAMPAIGN_KEY)); return hard ? keepRooms(savedCampaign(HARD_KEY), normal) : normal; };
let lastRoom = null;   // AGAIN replays it
const levels = new Map(), levelsIn = new Map();   // asked for; and come in
async function loadLevel(id) {
  // v125: a load that failed is forgotten, so the room's START asks again (it was kept as a failure: START did nothing until a reload)
  if (!levels.has(id)) levels.set(id, fetch(new URL(`../levels/${id}.json?v=206`, import.meta.url)).then((r) => { if (!r.ok) throw new Error(`levels/${id}.json ${r.status}`); return r.json(); }).then((L) => { levelsIn.set(id, L); return L; }).catch((e) => { levels.delete(id); throw e; }));
  return levels.get(id);
}
// the list the room screen draws: worlds, their rooms, open or not, best grades
async function campaignList() {
  // a HARD room opens when the one before it is past F on the HARD route AND it is itself past F on the normal one
  const hard = hardOn(), p = campaignProgress(hard), normal = hard ? campaignProgress(false) : null, all = campaignRooms();
  const lv = await Promise.all(all.map((r) => loadLevel(r.id).catch(() => null)));   // each room's level: its name, what it asks, its chart
  return T.campaign.worlds.map((wd, wi) => {
    const mine = all.filter((r) => r.world === wi), rail = `#${wd.rail.toString(16).padStart(6, '0')}`;
    return { name: wd.name, rail, last: !!wd.last, crown: crowned(wi, p), open: UNLOCK_ALL || roomOpen(mine[0].index, p, normal),   // v154: ?unlock=all
      rooms: mine.map((r) => ({ ...r, level: lv[r.index], name: lv[r.index]?.name ?? r.id.toUpperCase(), d: lv[r.index]?.plan?.d ?? 1, rail,
        hard, open: UNLOCK_ALL || roomOpen(r.index, p, normal), grade: p[r.id]?.grade ?? null, best: p[r.id]?.pts ?? null })) };
  });
}
// the campaign's end (v54): what every room paid, then the rooms
function campaignDone(p, hard, played) {
  const all = campaignRooms(), tally = { S: 0, A: 0, B: 0, C: 0, D: 0 };
  for (const r of all) { const g = p[r.id]?.grade; if (g in tally) tally[g]++; }
  const pts = all.reduce((n, r) => n + (p[r.id]?.pts || 0), 0);
  ui.campaignDone({ hard, tally, pts, rooms: all.length }, () => showCampaign(played));
}
// v199: THE CORE got through: its ending (js/ending.js) before anything is said about it, each time. `ending` is the
// one playing; a press (skipIntro) or its own end hands on to the end screen or the card
let ending = null, bossFell = null;   // `bossFell`: where the last boss died
const endsHere = () => !!world?.room && !world.room.today && !world.room.week && world.roomResult?.outcome === 'clear' && !!world.room.finale && !!T.campaign.worlds[world.room.world]?.last;
function startEnding() {
  const B = bossFell?.of === world ? bossFell : { x: 0, z: 0 }, calm = reduceMotion();
  world.bullets.length = 0;
  ending = runEnding({ at: { x: B.x, z: B.z }, box: { hx: world.hx, hz: world.hz }, calm, goo: actors.goo, splats,
    worlds: T.campaign.worlds.map((wd, i) => ({ kind: wd.rooms.at(-1).finale, hex: T.ending.hues[i] ?? wd.rail })),
    burst: (w, i) => { sound.event({ type: 'kill', kind: w.kind, x: B.x, z: B.z, m: 1 + i * 0.08 }); if (!calm) shake(T.ending.shake); } });
  ending.since = performance.now();
  ui.setHud(false);
}
// v120: the campaign's end, previewed (?ending, or ?ending=hard for HARD PAIN's): the screen clearing every
// room brings, so it can be judged without clearing them. A room this phone has cleared shows its own grade and
// points; every other is drawn at a sample grade (a third S, a third A, the rest B and C), paid at its own line.
// Marked PREVIEW, and nothing is saved
async function endingPreview(hard = false) {
  const all = campaignRooms(), real = campaignProgress(hard), p = {};
  const lv = await Promise.all(all.map((r) => loadLevel(r.id).catch(() => null)));
  all.forEach((r, i) => {
    if (real[r.id]?.grade && real[r.id].grade !== 'F') { p[r.id] = real[r.id]; return; }
    const g = i % 3 === 0 ? 'S' : i % 3 === 1 ? 'A' : i % 6 === 2 ? 'B' : 'C', L = lv[r.index], lines = (hard ? L?.tiersHard : null) ?? L?.tiers;
    p[r.id] = { grade: g, pts: lines?.[g] ?? 0 };
  });
  const tally = { S: 0, A: 0, B: 0, C: 0 };
  for (const r of all) tally[p[r.id].grade] = (tally[p[r.id].grade] ?? 0) + 1;
  ui.campaignDone({ hard, tally, pts: all.reduce((n, r) => n + (p[r.id].pts || 0), 0), rooms: all.length, preview: true }, () => showCampaign());
}
// a room got through: its card over the room it was won in (ui.cleared), its grade stamped with a thump and a run of
// notes. The next room's level is fetched as this one starts (startRoom), so its name is there to say; a card up before
// it is drawn again when it comes
function clearedCard(R, before, after, played) {
  const room = world.room, all = campaignRooms(), i = all.findIndex((r) => r.id === R.id), W = T.campaign.worlds, C = T.cleared;
  const news = clearNews({ id: R.id, grade: R.grade, value: R.score, rooms: all, before, after, normal: room.hard ? campaignProgress(false) : null, all: UNLOCK_ALL });
  const X = news.next, asked = ++nav;
  if (X) Object.assign(X, { finale: all[X.index].finale, goal: all[X.index].goal, kills: all[X.index].kills, worldName: W[X.world].name });
  const d = { room: { ...room, name: room.level.name, grade: R.grade, value: R.score }, index: i, world: W[room.world].name, score: R.score, parts: R.parts ?? null, news,
    onRooms: () => showCampaign({ ...played, seen: true }) };
  const name = (L) => { X.level = L; X.name = L.name; };
  if (X && levelsIn.has(X.id)) name(levelsIn.get(X.id));
  else if (X) loadLevel(X.id).then((L) => { name(L); if (asked === nav && ui.screen === 'cleared') ui.cleared(d, true); }).catch(() => { X.name = ''; if (asked === nav && ui.screen === 'cleared') ui.cleared(d, true); });
  ui.cleared(d);
  const calm = reduceMotion(), up = () => asked === nav && ui.screen === 'cleared';
  sound.event({ type: 'stamp', grade: R.grade, still: calm });
  if (!calm) setTimeout(() => { if (up()) shake(C.shake[R.grade] ?? 0); }, C.drop * 1000);
}
async function showCampaign(played = null) {
  const asked = ++nav;
  if (world && state !== 'menu') setState('menu', 'rooms');
  const list = await campaignList();
  // v125: the rooms load (each level fetched once); a run started, or another screen asked for, meanwhile wins —
  // the grid was drawn over the intro, or over play, when ARCADE was tapped while it loaded
  if (asked !== nav || state !== 'menu') return;
  if (played) {
    const flat = list.flatMap((wd) => wd.rooms), i = flat.findIndex((r) => r.id === played.id);
    played.next = played.grade !== 'F' && flat[i + 1]?.open ? flat[i + 1].id : played.id;
  }
  ui.campaign(list, played);
}
async function startRoom(id) {
  const r = campaignRooms().find((x) => x.id === id);
  if (!r) return;
  const level = await loadLevel(id), after = campaignRooms()[r.index + 1];
  if (after) loadLevel(after.id).catch(() => {});   // for this room's card, which names the next
  start('campaign', { room: { id, goal: r.goal, kills: r.kills, world: r.world, finale: r.finale, level, hard: hardOn() } });
}
// a room's floor: its box, and when it is not a rectangle its shape (render/floor.js `region`)
// a campaign world in the look of the arcade world its rule comes from (v73,
// TUNING.campaign.worlds[].look): that world's floor, the set round it and its rail
// v153 (owner, 2026-11-12: "campaign can use any world"): a ROOM may name a look of its own
// (`rooms[].look`, any arcade world's id) and wears that instead of its world's — the neon grid for
// the rooms whose floor is a shape that moves, in its campaign world's own colours and rail
function roomLook(WD, id, own = null) {
  // v166: TODAY'S ROOM carries the look its twist goes with (`level.look`, js/sim/daily.js)
  const look = own ?? WD?.rooms?.find((r) => r.id === id)?.look ?? WD?.look ?? 'grid';
  const n = T.worlds.list.findIndex((x) => x.id === look) + 1;
  return n > 0 ? { n, look, style: FLOOR_STYLE.street[n - 1], rail: T.worlds.list[n - 1].rail ?? WD.rail } : { n: 1, look: 'grid', style: 'grid', rail: WD?.rail };
}
function useRoom(w) {
  shiftOpen = null;   // a room's floor moves by its own region (ch.moving), not a world's shift
  viewWorld = 1; boundsFloor = false; roomFloor = true;
  const hx = w.hx, hz = w.hz, sh = w.region?.shape;
  floorFull.hx = hx; floorFull.hz = hz;
  if (floor) { scene.remove(floor.group); floor.dispose(); }
  const WD = T.campaign.worlds[w.room.world], L = roomLook(WD, w.room.id, w.room.level?.look), rail = L.rail;
  actors.placeLook = L.look;   // v191
  actors.water.use(T.water[L.style]);
  actors.setArena(hx, hz);
  floor = buildFloor(T, hx, hz, actors.light.texture, { style: L.style, film: actors.gooKit.film, water: actors.water, region: sh ? regionSlots(sh) : null, regionRail: rail, moves: levelMoves(w.room.level) ? (w.room.level.arena.shapes.some((s) => s.orbit) ? 'none' : regionSlots(sh)) : null,
    colors: L.style === 'grid' && WD?.base ? { base: WD.base, gridHi: WD.gridHi } : null });
  if (rail != null) floor.setRail(rail);
  scene.add(floor.group);
  scene.background.copy(floor.reveal.void.value);
  scenery.build(L.n, hx, hz, { look: 'street' });
  actors.water.sources = scenery.waterSources ?? [];
  applyLight(L.look);   // v75: the light of the world its look comes from (v153: the room's own, if it names one)
  DRIFT.value.set(0, 0);
  camAt.set(0, 0, 0);
  resize();
}

// a campaign world's rule, as the view draws it (sim/rules.js): the rail
// flashes while a sweep or an updraft is coming, and THE VOID's dark closes
// in round the hero — the far side of the room goes black, as 1.x's fog did
const darkEl = Object.assign(document.createElement('div'), { id: 'dark' });
darkEl.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:1;opacity:0';
document.body.appendChild(darkEl);
const _hp = new THREE.Vector3(), _hq = new THREE.Vector3();
let driftT = 0;
function ruleFrame() {
  const S = world?.rule, WD = world?.room ? T.campaign.worlds[world.room.world] : world ? T.worlds.list[world.world - 1] : null;
  if (!S || !WD || state === 'menu') { if (darkEl.style.opacity !== '0') darkEl.style.opacity = '0'; return; }
  const railHex = world.room ? roomLook(WD, world.room.id, world.room.level?.look).rail : WD.rail;   // v73: a room's rail is its look's
  if (railHex != null) floor.setRail(railHex, S.warnT > 0 ? 0.35 + 0.45 * Math.abs(Math.sin(S.warnT * 14)) : 0);
  // v72: the current's push, for the river's lily pads (kit.js DRIFT). v148: a LEAN, not a sum — the pads are on
  // stems: eased toward `pads.lean` m the way the push goes, in the sim's time, and back when there is none
  { const L = T.scenery.river.pads, d = Math.min(0.1, Math.max(0, S.t - driftT)), k = 1 - Math.exp(-d / L.ease), on = S.kind === 'current';
    DRIFT.value.x += ((on ? Math.cos(S.angle) * L.lean : 0) - DRIFT.value.x) * k; DRIFT.value.y += ((on ? Math.sin(S.angle) * L.lean : 0) - DRIFT.value.y) * k; }
  driftT = S.t;
  if (S.kind === 'dark') {
    const D = T.campaign.rules.dark, k = S.dark * (reduceMotion() ? 0.45 : 1), h = world.hero;
    // world units to pixels at the hero, so the dark's radii are the room's
    _hp.set(h.x, 0, h.z).project(camera); _hq.set(h.x + 1, 0, h.z).project(camera);
    const W = innerWidth, H = innerHeight, px = (_hp.x * 0.5 + 0.5) * W, py = (0.5 - _hp.y * 0.5) * H, unit = Math.abs(_hq.x - _hp.x) * 0.5 * W;
    const far = Math.max(W, H) * 1.2, near = D.near * unit, rim = D.far * unit;
    const r0 = near + (far - near) * (1 - k), r1 = rim + (far * 1.4 - rim) * (1 - k);
    darkEl.style.background = `radial-gradient(circle at ${px.toFixed(0)}px ${py.toFixed(0)}px, rgba(0,0,0,0) ${r0.toFixed(0)}px, rgba(1,1,4,0.94) ${Math.max(r0 + 1, r1).toFixed(0)}px)`;
    darkEl.style.opacity = '1';
  } else if (darkEl.style.opacity !== '0') darkEl.style.opacity = '0';
}

// what got you, for the cards (v69): a species shows its own card, and so does
// a corpse's shot back (HARDCADE's revenge, "its last shot"); the arena's
// curtain and a world's sweeping lines, which are nobody's, are named. They
// used to show nothing, and a run that ended on one said nothing about why
function killer(by) {
  if (!by) return { kind: null, name: null, revenge: false };
  // `revenge`: how a species got you that was not its body — 'shot' (a corpse's), 'strand' (v106, a linked pair's),
  // 'slam' (v112, a giant's)
  const how = by.startsWith('revenge:') ? 'shot' : by.startsWith('strand:') ? 'strand' : by.startsWith('slam:') ? 'slam' : false, k = how ? by.slice(by.indexOf(':') + 1) : by;
  return T.species[k] ? { kind: k, name: T.species[k].name, revenge: how } : { kind: null, name: t(`by_${k}`), revenge: false };
}
function pause() { if (state !== 'play' || demo) return; setState('paused', 'pause'); ui.pause(); }   // v156: no card on the pause
function resume() { if (state !== 'paused') return; setState('play', 'resume'); ui.hide(); sound.unlock(); }   // v125: and the sound, if the phone stopped it meanwhile
// hidden: the run pauses. v125: hidden during the intro film, the run is started and paused at once — the film is
// timed off the wall clock and came back as a live, unpaused run; back, the sound is woken if the phone stopped it
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) { if (sound.ctx) sound.unlock(); return; }
  if (state === 'intro') go('hidden');
  pause();
});
// v169: and a run pauses when the page loses the keyboard — a click on the page around itch.io's frame, another
// window, a browser's address bar. The keys were let go (input.js) but the run went on, steered by nobody, and
// was usually dead by the time the player was back. Only a run in play: a menu, a death and the film are left alone
addEventListener('blur', () => { if (state === 'play') pause(); });
// v181: and when the pad it is played on goes (its battery, its cable, out of range): the run went on with the
// hero standing still. Only the pad in the hands: one unplugged while the keys or the thumbs play changes nothing
addEventListener('gamepaddisconnected', () => { if (state === 'play' && input.source === 'pad') pause(); });
// v125: a run left by closing the page (hidden, so paused, then closed: a phone's commonest end) goes in the play
// record as a quit, as QUIT's does — it went nowhere before. Once a run: a page kept and shown again does not file it twice
addEventListener('pagehide', () => recordQuit());

// A ROOM WON LETS GO (tuning/cleared.js `release`): in the beat after a clear its shots go and what is still standing
// bursts, the nearest first — it stood frozen in the air behind the card. Looks and sound only: the run is over and
// recorded as it ended, no event of the sim's is made and nothing is paid
let leaving = null, leavingT = 0;
function letGo() {
  const R = T.cleared.release; leaving = null;
  if (!R.on || world.roomResult?.outcome !== 'clear') return;
  const h = world.hero, far = (g) => (g.x - h.x) ** 2 + (g.z - h.z) ** 2;
  world.gels = world.gels.filter((g) => g.alive && !(g.state === 'appear' && g.t < 0));   // one not there to be seen yet does not come
  leaving = [...world.gels].sort((a, b) => far(a) - far(b)); leavingT = -R.after;
  leaving.of = Math.min(R.most, leaving.length); leaving.n = 0;
  world.bullets.length = world.lobs.length = world.seeds.length = 0;
}
function releaseStep(dt) {
  if (!leaving) return;
  const R = T.cleared.release;
  leavingT += dt;
  while (leaving.n < leaving.of && leavingT >= (R.over * leaving.n) / leaving.of) {
    const g = leaving[leaving.n], e = { type: 'kill', id: g.id, x: g.x, z: g.z, kind: g.kind, r: g.r, color: T.species[g.kind].color, big: false, boss: false, src: 'pop', m: 1 + (R.pitch * leaving.n) / leaving.of };
    actors.onEvent(e, world); sound.event(e); shake(R.shake);
    leaving.n++;
    world.gels = world.gels.filter((x) => x !== g);
  }
  if (leaving.n >= leaving.of) { if (leaving.length > leaving.of) world.gels = []; leaving = null; }
}

function finish() {
  camBack = ending?.back ?? 0; ending = null;   // v199: the ending's camera stays drawn back under its screen
  setState('over', 'finish');
  if (!world.room && !daily) clearContinue();   // v80: a run that ended is not taken up again (v118: a DAILY never held it)
  // the play record (js/record.js, v61): every finished room and run, on this phone only (v125: once — not if the
  // page hid, filed it as a quit, and came back)
  if (!world.recorded) { world.recorded = true; record.add(store, record.entryFor(world, mode, lost, recordHow()), T.record.cap); }
  // a room: its grade is kept; a clear goes back to the rooms, a death to the death screen
  const R = world.roomResult;
  let door = null;   // v199: the world a boss's five F's opened, for the death screen
  // v167: THE WEEK'S GAUNTLET: a clear before the fifth holds the chain on the card between rooms; anything else ends
  // it, graded once on the five added
  if (R && world.room.week && weekRun) {
    const W = weekRun, clear = R.outcome === 'clear';
    W.time += world.time; W.kills += world.kills; W.grazes += world.grazes;
    if (clear) { W.scores.push(R.score); W.lives = world.hero.lives; }
    const total = W.scores.reduce((a, b) => a + b, 0);
    if (clear && W.i + 1 < W.rooms.length) {
      ui.weekStep({ week: W.week, n: W.i + 1, of: W.rooms.length, room: W.rooms[W.i], score: R.score, grade: R.grade, total, lives: W.lives, next: W.rooms[W.i + 1] });
      return;
    }
    const cleared = clear && W.scores.length === W.rooms.length, grade = weekGrade(W.tiers, cleared, total), val = cleared ? total : 0;
    const was = weekGet(W.week), tries = was.tries + 1, best = Math.max(was.best, val);
    const keep = was.grade && betterGrade(was.grade, grade) ? was.grade : grade;
    store.set(weekKey(W.week), JSON.stringify({ best, tries, grade: keep }));
    ui.results({
      room: { id: `week-${W.week}`, name: t('thisWeek'), level: { tiers: W.tiers, goal: { type: 'gauntlet' } }, grade, outcome: cleared ? 'clear' : R.outcome, why: cleared ? null : R.why, value: total,
        week: { key: W.week, scores: [...W.scores], rooms: W.rooms, at: W.i, lives: W.lives } },
      mode, score: total, best, newBest: val > was.best, time: timeText(W.time),
      ...(({ kind, name, revenge }) => ({ gotYou: name, gotYouKind: cleared ? null : kind, gotYouRevenge: revenge }))(killer(world.killedBy)),
      kills: W.kills, grazes: W.grazes, daily: { day: W.week, best, tries, newBest: val > was.best, room: true, week: true, text: weekText(W, grade, total, tries) },
    });
    return;
  }
  // v166: TODAY'S ROOM: its best, tries and grade today, and the line SHARE hands over. Never the campaign's grades
  if (R && world.room.today) {
    const day = world.room.today, was = roomGet(day), tries = was.tries + 1, val = R.grade === 'F' ? 0 : R.score;
    const grade = was.grade && betterGrade(was.grade, R.grade) ? was.grade : R.grade, best = Math.max(was.best, val);
    store.set(roomKey(day), JSON.stringify({ best, tries, grade }));
    stampDay(day, { grade });   // v179: the calendar's stamp, the grade kept for the day
    ui.results({
      room: { ...world.room, name: world.room.level.name, grade: R.grade, outcome: R.outcome, why: R.why, value: R.score },
      mode, score: R.score, best, newBest: val > was.best, time: timeText(world.time),
      ...(({ kind, name, revenge }) => ({ gotYou: name, gotYouKind: R.outcome === 'clear' ? null : kind, gotYouRevenge: revenge }))(killer(world.killedBy)),
      kills: world.kills, grazes: world.grazes, daily: { day, best, tries, newBest: val > was.best, room: true, text: roomText(day, world.room, R, tries) },
    });
    return;
  }
  if (R) {
    const hard = !!world.room.hard, p = { ...campaignProgress(hard) }, before = { ...p }, was = p[R.id]?.grade;
    // v54: the campaign's end — every room past F on this route, for the first time
    const cleared = (q) => campaignRooms().every((r) => q[r.id]?.grade && q[r.id].grade !== 'F'), doneBefore = cleared(p);
    // the best: a better grade, or a better score (v51: a room is graded on its
    // score; `pts` is a v51 score — an older save's numbers were another scale)
    const val = R.score, old = p[R.id];
    const better = !was || betterGrade(R.grade, was) || (R.grade !== 'F' && !(old?.pts >= val));
    if (better) p[R.id] = { grade: betterGrade(was ?? 'F', R.grade) ? was : R.grade, pts: R.grade === 'F' ? old?.pts ?? null : Math.max(val, old?.pts ?? 0), kills: R.kills };
    // v199: a world's boss counts its F's until it is beaten: at `campaign.door.fails` the next world opens anyway
    const mine = campaignRooms().find((r) => r.id === R.id), normal = hard ? campaignProgress(false) : null, fails = (old?.fails ?? 0) + (R.grade === 'F' && !(was && was !== 'F') ? 1 : 0);
    if (mine?.finale && fails) p[R.id] = { ...p[R.id], fails };
    const after = keepRooms(p, normal);
    if (better || p[R.id]?.fails !== old?.fails) store.set(hard ? HARD_KEY : CAMPAIGN_KEY, JSON.stringify(after));
    if (R.grade === 'F' && doorOpen(after, mine)) {
      const next = campaignRooms()[mine.index + 1];
      if (next && roomOpen(next.index, after, normal)) door = { id: next.id, index: next.index, world: T.campaign.worlds[next.world].name, name: levelsIn.get(next.id)?.name ?? '', first: !doorOpen(before, mine) };
    }
    if (R.outcome === 'clear' && R.grade !== 'F') {
      const played = { id: R.id, name: world.room.level.name, grade: R.grade, kills: R.kills, value: val, parts: R.parts ?? null };
      // v199: THE CORE got through for the first time is the campaign's end, whatever a door left behind; and so is the last room of all
      if ((!doneBefore && cleared(after)) || (endsHere() && !(was && was !== 'F'))) { campaignDone(after, hard, played); return; }
      clearedCard(R, before, after, played); return;
    }
  }
  // v85: a run started past world 1 keeps its best apart, per starting world
  const k = startedAt > 1 ? bestFromKey(mode, startedAt) : bestKey(mode), best = store.num(k), newBest = world.score > best;
  if (newBest) store.set(k, world.score);
  // v118: a DAILY run counts for the day too: its best and its tries, and the line SHARE hands over
  let dailyR = null;
  if (daily) {
    const was = dailyGet(mode, daily.day), tries = was.tries + 1, dbest = Math.max(was.best, world.score);
    store.set(dailyKey(mode, daily.day), JSON.stringify({ best: dbest, tries }));
    stampDay(daily.day, { run: true, up: was.best > 0 && world.score > was.best });   // v179: the calendar's dot, the day's run bettered that day
    dailyR = { day: daily.day, best: dbest, tries, newBest: world.score > was.best, text: dailyText(daily.day, mode, world, tries) };
  }
  ui.results({
    won: !!world.won, from: startedAt > 1 ? startedAt : 0,
    room: R ? { ...world.room, name: world.room.level.name, grade: R.grade, outcome: R.outcome, why: R.why, value: R.score, door } : null,
    mode, score: world.score, best: Math.max(best, world.score), newBest,
    time: timeText(world.time), ...(({ kind, name, revenge }) => ({ gotYou: name, gotYouKind: world.won ? null : kind, gotYouRevenge: revenge }))(killer(world.killedBy)),
    kills: world.kills, grazes: world.grazes, daily: dailyR,
  });
}

let podDown = { tick: -1, text: '' };   // this step's pod knock-down, for the dash's banner
// SURVIVAL's floor, each frame: the walls where the sim has them, the rail
// on them, the warning while the next size is coming, and the camera refitted
// while they move
function survivalFrame() {
  const S = world.shapeT, B = floor.bounds, R = T.survival.reshape;
  B.cur.value.set(world.hx, world.hz);
  if (S?.to && S.phase !== 'hold') B.next.value.set(S.to.hx, S.to.hz); else B.next.value.set(world.hx, world.hz);
  B.warn.value = !S ? 0 : S.phase === 'warn' ? Math.min(1, S.t / 0.25) : S.phase === 'move' ? 1 - S.t / R.move : 0;
  floor.border.scale.set(world.hx / survivalMax.hx, 1, world.hz / survivalMax.hz);
  if (world.hx !== fitHx || world.hz !== fitHz) resize();
}

// a world's walls closing in for its challenge (sim/challenge.js squeeze, v37):
// the same floor bounds SURVIVAL draws, on the world's own floor; the camera
// keeps its place
function squeezeFrame() {
  const Z = world.squeeze, B = floor.bounds, S = T.waves.trial.squeeze;
  B.cur.value.set(world.hx, world.hz);
  if (Z && Z.phase !== 'hold') B.next.value.set(Z.to.hx, Z.to.hz); else B.next.value.set(world.hx, world.hz);
  B.warn.value = !Z ? 0 : Z.phase === 'warn' ? Math.min(1, Z.t / 0.25) : Z.phase === 'move' ? 1 - Z.t / S.move : 0;
  floor.border.scale.set(world.hx / floorFull.hx, 1, world.hz / floorFull.hz);
}

// v195: the floor that has closed off, however it did (render/closing.js): the floor draws its drop and the line on
// the walls as they stand, and the set's own rail and the goo on the old walls step back
function edgeFrame() {
  const c = closing(world && runView && !boundsFloor ? world : null, floorFull, T);
  floor.setClosing(c.next ? { ...c, next: regionSlots(c.next) } : c);
  scenery.edgeK.value = c.old; if (actors.goo?.wOld) actors.goo.wOld.value = c.old;
  actors.closed = c.sink; setUnder(world && runView ? world : null, floorFull, T);
}

// v182: A LINE SAID ONCE per browser (`toko2.hint…`): how heat works at the first ×2 (v181), and a world's rule the
// first time it is met. A line waits for the banner's band to be free and counts as read after `hintMin` s in it; a
// wave's banner that takes the band sooner sends it back to wait `hintRetry` s and be said again (v181 said the
// heat line straight away, marked it read, and WAVE 2 could wipe it in a third of a second)
const hints = [], hintSaid = new Set();   // { key, text, for, wait, t: s shown so far, on }; the keys known to be said (v185: a graze asks many times a second)
function hint(key, text, seconds, wait = 0) {
  if (hintSaid.has(key) || hints.some((h) => h.key === key)) return;
  if (store.str(key) === '1') { hintSaid.add(key); return; }
  hints.push({ key, text, for: seconds, wait, t: 0, on: false });
}
function hintStep(dt) {
  const h = hints[0], H = T.hudSays;
  if (!h || state !== 'play') return;
  if (!h.on) { if ((h.wait -= dt) <= 0 && ui.bandFree) { ui.banner(h.text, h.for); h.on = true; h.t = 0; } return; }
  h.t += dt;
  const there = ui.bannerNow === h.text;
  if (there && h.t < h.for) return;
  if (h.t >= H.hintMin) {
    store.set(h.key, '1'); hintSaid.add(h.key); hints.shift();
    if (hints[0]) hints[0].wait = Math.max(hints[0].wait, H.hintGap);   // v185: one thing at a time, and a breath between two
  } else { h.on = false; h.wait = H.hintRetry; }
}
// a world's rule (sim/rules.js), in a line, a moment after the floor it rules is underfoot. The core's rule turns
// every 20 s through the five: each is said there only if this browser never met it in its own world
function ruleSays(kind) {
  const H = T.hudSays;
  if (H.ruleHint && kind && kind !== 'cycle') hint(`toko2.hintRule.${kind}`, t(`rule_${kind}`).toUpperCase(), H.ruleHintFor, H.ruleHintWait);
}

// v180: what a run says back on the HUD whether or not there is a voice: the × popping as the heat climbs a level
// and flashing cold when a hit throws it away (v52), a life or all of them back (v62), the pot banked or lost (BANK).
// These sat inside announce() below, behind the announcer's switch, and that has been off for every player since
// v156 (and was off unless turned on before it): so a player never saw them. `T.hudSays` is the switch for each
function runSays(e) {
  const H = T.hudSays;
  if (e.type === 'ruleTurn') { ruleSays(e.kind); return; }   // v182
  // v185: the first near miss in a browser says that it pays (25 × the heat, and it heats the ×: 1.x's graze, which
  // only a 0.03 s tone ever told the player of)
  if (e.type === 'graze') { if (H.grazeHint) hint('toko2.hintGraze', t('grazeHint').toUpperCase(), H.grazeHintFor); return; }
  if (e.type === 'heat') {
    // v181: the first time the × climbs in this browser, the one line that says how (the string was written in v51
    // and never shown anywhere): in the banner's band, once
    if (H.heatHint && e.up && e.mult === 2) hint('toko2.hintHeat', t('heatHint').toUpperCase(), H.heatHintFor);
    if (!H.heat) return;
    if (e.up && e.mult >= H.heatFrom) ui.heatPop(e.mult); else if (e.hit) ui.heatPop(1, true);
  }
  else if (!H.banners) return;
  else if (e.type === 'heal') ui.banner(`${t(e.n === 1 ? 'lifeBack' : 'livesBack')} +${e.n}`, 1.2);   // HARDCADE's one (v62), ARCADE's all
  else if (e.type === 'bank') ui.banner(`${t('banked')} +${e.n.toLocaleString('en-US')}`, 0.9);
  else if (e.type === 'potLost') ui.banner(`${t('potLost')} −${e.n.toLocaleString('en-US')}`, 1.1);
}
// what the announcer calls, off the sim's events (1.x main.js:2607-11424)
function announce(e) {
  if (!announcer.on) return;
  if (e.type === 'wave') announcer.say(e.kind === 'boss' ? 'boss' : 'wave', e.kind === 'boss' ? world?.world : e.wave);   // v156: a boss is named by its world
  else if (e.type === 'clear') announcer.say('clear');
  else if (e.type === 'hurt' && e.lives > 0) announcer.say('ouch');
  else if (e.type === 'over') { announcer.say('gameover'); ui.bannerEl.hidden = true; ui._bannerT = 0; }   // v189: and no wave's words stand over his end
  // HEAT (v51): the announcer calls the multiplier as it climbs (it called every fifth kill of the streak)
  else if (e.type === 'heat' && e.up && e.mult >= 3) announcer.say('streak');   // (v180: the × popping is runSays', voice or none)
  else if (e.type === 'pickup') announcer.say(e.kind === 'score' ? 'money' : e.kind === 'scoremult' ? 'mult' : 'prize');
  else if (e.type === 'bounty') announcer.say('bounty');
  else if (e.type === 'bountyPaid') announcer.say('paid');
  else if (e.type === 'phase') announcer.say('phase');
  else if (e.type === 'worldLand') announcer.say('world', e.world);   // v156: the floor by name
}

function onEvent(e) {
  if (e.type === 'dash') lastDash = e;
  if (e.type === 'hurt' && world) lost.push([world.wave, e.by ?? '?']);   // the play record's lives lost (js/record.js)
  if (e.type === 'worldIn') { useWorld(e.world, e.hx, e.hz); splats.clear(); actors.goo?.clear(); }   // the next world's floor, under the falling droplet; the last one's puddles went down the drain with it
  if (e.type === 'worldGo') { saveContinue(); if (!world.room && (mode === 'arcade' || mode === 'hardcade') && world.world > reachedOf(mode)) store.set(reachedKey(mode), world.world); }   // v80: the run kept at this world's door; v85: the furthest reached
  if (e.type.startsWith('world')) transit.onEvent(e, floor, world);
  if (e.type === 'reshape') shake(T.survival.reshape.shake);
  if (e.type === 'shift') shake(T.survival.reshape.shake);
  if (e.type === 'reshaped') splats.prune(e.hx, e.hz);
  debug.counts[e.type] = (debug.counts[e.type] || 0) + 1;
  sound.event(e);
  const cue = cueFor(e);   // the music's answer (music.js): a rule's warning and hit, a hit's flinch, the stings
  if (cue) music.cue(cue[0], cue[1]);
  runSays(e);
  announce(e);
  input.feel?.(e);
  actors.onEvent(e, world);
  scenery.onEvent(e);
  const K = T.shake;
  if (e.type === 'kill' && e.boss) bossFell = { of: world, x: e.x, z: e.z };
  if (e.type === 'kill') shake(K.kill + K.killPerRadius * e.r + (e.r >= T.death.big ? K.bigKill : 0));
  else if (e.type === 'hurt') { shake(K.hurt); ui.vignette(); }
  else if (e.type === 'over') shake(T.heroLook.deathShake);
  else if (e.type === 'dashBoom') shake(e.shake ?? T.hero.dashBoom.shake);
  else if (e.type === 'shake') shake(e.amount);
  else if (e.type === 'lobLand') shake(T.death.lobSplash.shake);
  else if (e.type === 'milestone') ui.banner(e.score.toLocaleString('en-US'), 1.2);
  // a boss's act change or the surviving twin's rage: 1.x's 1.1 s popup (main.js:10398-10407); the 0.3 shake comes as its own event
  else if (e.type === 'phase') ui.banner(said(e.label ?? 'BOSS PHASE!'), e.dur ?? 1.1);   // v175: in the language played in
  // v109: a world's boss comes in under its own name, in the banner's band (its wave's banner would say only BOSS)
  // v157: and says which kind of fight it is — OUTLAST IT or FIND THE OPENING (tuning/bosskinds.js)
  else if (e.type === 'wave' && e.kind === 'boss' && world?.fight && world.world) {
    const k = kindOf(world, world.fight.kind);
    ui.card(bossName(world.fight.kind), `${t('bossOf')} · ${t(`world${world.world}`)}${k ? ` · ${t(k === 'endure' ? 'kEndure' : 'kRead')}` : ''}`, 2.4, 'band');
  }
  else if (e.type === 'wave') ui.banner(`${t('wave')} ${e.wave}${e.label ? ` · ${said(e.label)}` : ''}`, e.dur ?? 1.4);
  // and when it is down and its wave is clear, the world is: WORLD CLEAR in the middle, the fight over, before the floor opens
  // v154: WORLD CLEAR is a side card at the far right (owner, 2026-11-15) — the world just done, and the next one
  else if (e.type === 'worldClear') {
    const nk = `world${e.world + 1}`, nx = t(nk);
    // v189: it waits for the boss to finish dying (tickLater), so it never lies over the end of it
    later = { of: world, say: () => ui.card(t('worldClear'), `${t(`world${e.world}`)}${e.grade ? ` · ${e.grade}` : ''}`, e.dur ?? 2.4, 'side', nx !== nk ? `${t('nextWorld')} → ${nx}` : '') };
    tickLater();
  }
  // a boss wave's clear comes a beat after its fight's banner: it joins it rather than writing over it (v42)
  else if (e.type === 'clear' && world?.fight?.done) ui.banner(`${bossName(world.fight.kind)} ${t('bossDown')} · ${world.fight.grade} · +${(world.fight.bonus + e.bonus).toLocaleString('en-US')}`, 2.2);
  else if (e.type === 'clear') ui.banner(`${t('wave')} ${e.wave} ${t('clear')} +${e.bonus.toLocaleString('en-US')}`, e.dur ?? 1.0);
  // a challenge wave (v36): what it asks, over the wave's own banner, and how it went
  else if (e.type === 'trial') ui.banner(`${t('wave')} ${e.wave} · ${t('trial')}: ${t(`trial_${e.kind}`)}`, 2.2);
  // a boss wave's fight over (v42): the boss, its grade and what it paid
  else if (e.type === 'bossDown') ui.banner(`${bossName(e.kind)} ${t('bossDown')} · ${e.grade} · +${e.bonus.toLocaleString('en-US')}`, 2.2);
  // a world's floor about to move for a wave (v44, sim/floorshift.js)
  else if (e.type === 'shiftWarn') ui.banner(t(`shift_${e.kind}`), 2.0);
  else if (e.type === 'trialEnd') ui.banner(e.met ? `${t('trialMet')} +${e.bonus.toLocaleString('en-US')}` : t('trialMissed'), 1.6);
  // v183: the curtain's kind and the pod's family in the language played in (they were English words in front of a
  // Finnish or a Japanese one: "DIAG VERHO!", "SPREAD ポッド"); a kind or a family with no line is said as it was
  else if (e.type === 'curtainWarn') { const k = `curtain_${e.style}`, s = t(k); ui.banner(s === k ? `${String(e.style || '').toUpperCase()} ${t('curtain')}` : s, e.t ?? 1.1); }
  else if (e.type === 'weapon') {
    const fk = `fam_${e.fam}`, fs = t(fk), fam = `${fs === fk ? e.fam.toUpperCase() : fs}${t('podJoin')}`;
    const text = e.down ? `${fam}${t('podDown')}` : e.up ? `${fam}${t('podUp')}` : `${fam}${t('pod')}`;
    if (e.down) podDown = { tick: world.tick, text };
    ui.banner(text, 1.2);
  }
  // 1.x's pickup banners (main.js:4439, 11171, 11189, 11197), which overwrite one another as 1.x's did
  else if (e.type === 'gateDash') { if (e.banner) ui.banner(t(e.dud ? 'dud' : 'greenRush'), e.banner); }
  else if (e.type === 'threaded') ui.banner(t('threaded'), e.banner);   // v107: the gate family's own beats
  else if (e.type === 'fuse') ui.banner(t('fuseBurst'), e.banner);
  else if (e.type === 'gateChain') ui.banner(`${t('gateChain')} ×${e.n}! +${e.pay.toLocaleString('en-US')}`, e.banner);
  else if (e.type === 'bountyPaid') ui.banner(`${t('bounty')} +${e.pay.toLocaleString('en-US')}!`, e.banner);
  // one hit that knocks down both a level-2 pod and a level-2 dash (hero.js
  // hurtHero) says both in one banner, rather than the second hiding the first
  else if (e.type === 'dashLevel') ui.banner(e.down ? (podDown.tick === world.tick ? `${podDown.text} · ${t('dashDown')}` : t('dashDown')) : `${t('dashUp')} · LV${e.level}`, 1.2);
  else if (e.type === 'gateUsed') store.set('toko2.gateUsed', 1);
}

// the music's say this frame (music.js): the title's on the menus, the run's
// own while it plays (worldWant: its song, its heat's level, a boss, the
// rule), ducked while paused, and nothing under the intro, while a run dies
// (its sting has the floor) or on its results
const MUSIC_TITLE = { song: 'title', level: 3, lull: false, boss: false, urgent: false, dark: 0, pan: 0, fade: null };
const MUSIC_QUIET = { song: null, fade: null };
function musicFrame() {
  if (sound.ctx && !music.ctx) music.attach(sound.ctx, sound.master);
  if (!music.ctx) return;
  if (reel) { music.set(reel.song ? { ...MUSIC_TITLE, song: reel.song } : MUSIC_QUIET); music.set({ duck: false, silent: sound.volume <= 0 }); music.frame(); return; }   // v198: the year's song
  const run = world && (state === 'play' || state === 'paused');
  music.set(state === 'menu' ? MUSIC_TITLE : run ? worldWant(world) : MUSIC_QUIET);
  music.set({ duck: state === 'paused', silent: sound.volume <= 0 });
  music.frame();
}

// screen-axis input → the world. The camera looks down with the far edge at
// the top, so screen-down is +z (unless the view is turned: screenToWorld);
// the mouse aims at the floor under it, and
// a cursor within the hero's own radius gives no aim (1.x main.js:9228-9237).
function toWorld(inp) {
  const [mx, mz] = screenToWorld(turn, inp.mx, inp.my), [ax, az] = screenToWorld(turn, inp.ax, inp.ay);
  const out = { mx, mz, ax, az, aim: inp.aim, fire: inp.fire, dash: false };
  if (inp.source === 'keys' && input.mouse.seen && world) {
    const r = renderer.domElement.getBoundingClientRect();
    _ndc.set(((input.mouse.x - r.left) / r.width) * 2 - 1, -((input.mouse.y - r.top) / r.height) * 2 + 1);
    _ray.setFromCamera(_ndc, camera);
    if (_ray.ray.intersectPlane(_plane, _hit)) {
      const dx = _hit.x - world.hero.x, dz = _hit.z - world.hero.z, d = Math.hypot(dx, dz);
      if (d > T.hero.radius) { out.ax = dx / d; out.az = dz / d; out.aim = true; }
    }
  }
  return out;
}

// a simple bot (shoot the nearest gel, back away from it): look checks and the intro film's tail
function botInput(w) {
  const h = w.hero; let near = null, nd = Infinity;
  for (const g of w.gels) { if (g.state !== 'active') continue; const d = Math.hypot(g.x - h.x, g.z - h.z); if (d < nd) { nd = d; near = g; } }
  return near
    ? { mx: -(near.x - h.x) / nd - h.x / w.hx, mz: -(near.z - h.z) / nd - h.z / w.hz, ax: (near.x - h.x) / nd, az: (near.z - h.z) / nd, aim: true, fire: true, dash: false }
    : { mx: 0, mz: 0, ax: 1, az: 0, aim: true, fire: true, dash: false };
}

// The intro's review film is captured frame by frame from the real game:
// capture.on stops the animation loop, and debug.capFrame(seconds) draws the
// frame at that time since the run was started (the intro, then the run under
// the bot). debug.introWav(seconds) renders the intro's cues offline.
// v119: a clip (scripts/itch-clips.mjs) is played by a player of its own (`think`, the look-ahead bot the curve is
// measured with) on a seed of its own (`seed`), so the same clip can be made again
const capture = { on: false, bot: false, t0: 0, think: null, seed: null };

// ── the loop ───────────────────────────────────────────────────────
const debug = {
  THREE, renderer, scene, camera, backend, input, ui, actors,
  get reel() { return reel; }, get demo() { return demo; }, showDemo: () => showDemo(), frameAt: (ms, dt) => frame(ms, dt),   // v198
  get arena() { return arenaBox(); }, splats, get startedAt() { return startedAt; }, opensRooms: async () => (await campaignList()).flatMap((w) => w.rooms).filter((r) => r.open).length,
  frames: 0, ready: false, counts: {},
  announcer, music, get world() { return world; }, get state() { return state; }, get turn() { return turn; }, get lastDash() { return lastDash; },
  floor: () => floor, get litAs() { return litAs; },   // v75: which world's light is on
  get following() { return !!following; }, get viewWorld() { return viewWorld; }, get floorStyle() { return floor?.style; }, camAt, scenery, transit,
  arenaFor: (n, shape) => worldsSim.arenaFor(n, shape),
  // the run straight to its world's boss wave, the floor emptied (the smoke's
  // boss-fight check, v42), and the bosses put down by hand
  bossWave() {
    if (!world || !world.dir || world.room) return false;
    for (const g of world.gels) g.alive = false;
    world.gels = []; world.dir.queue = []; world.dir.gapT = 1e-9;
    world.dir.wave = (worldsSim.on(world) ? world.world : 1) * T.waves.rhythm.bossEvery - 1;
    return true;
  },
  killBosses() { let n = 0; for (const g of world?.gels ?? []) if (g.alive && g.isBoss) { simApi.kill(world, g); n++; } return n; },
  // straight on to the next world, as if its boss had just been cleared
  // (the smoke and the look checks; ?world= starts a run there instead)
  nextWorld() {
    if (!world || world.trans || !worldsSim.on(world) || world.world >= worldsSim.last()) return false;
    for (const g of world.gels) g.alive = false;
    world.gels = []; world.dir.queue = []; world.dir.gapT = 0; world.dir.wave = world.world * T.waves.rhythm.bossEvery;
    world.events.length = 0;
    worldsSim.begin(world);
    for (const e of world.events) onEvent(e);   // outside a step, so its events are handed on here
    return true;
  },
  // stop and restart the drawing: the smoke's flick is thrown with the loop
  // stopped, so each touch event is delivered on its own rather than
  // coalesced behind a slow software-GPU frame
  loop(on) { capture.on = !on; },
  start, pause, resume, toMenu, specimen,
  // v125 (the state audit, docs/STATE.md): the machines, to be read rather than inferred — the run's flow (its
  // state, since when, its last moves, any undeclared one), the screen up, the world change's phase, the input's
  // and the sound's; and `capEnd()` gives the runs back to the player after a capture's bot and seed
  get flow() { return flow.snapshot(); },
  get machines() {
    // v126: and the run's own two, from the sim: where the run is (wave … won) and the hero's dash and guard
    return { flow: flow.snapshot(), screen: ui.screen, transit: transit.phase ?? 'idle', runView,
      run: runPhase(world), hero: world ? heroState(world.hero) : null,
      input: { enabled: input.enabled, dashBy: input.dashBy, source: input.source, left: input.left.active, right: input.right.active },
      sound: sound.state, warming: !!warming, capture: { on: capture.on, bot: capture.bot, seed: capture.seed } };
  },
  capEnd() { capture.bot = false; capture.think = null; capture.seed = null; },
  finish,   // v85: a run ended now, for a check of what it leaves behind (the death beat is paced by frames, slow under a software GPU)
  get daily() { return daily; }, dailySeed, dayOf, loadToday, todayInfo, roomGet,   // v166: TODAY'S ROOM, for the smoke
  loadWeek, weekInfo, weekGet, get weekRun() { return weekRun; },   // v167: THE WEEK'S GAUNTLET, for the smoke
     // v118: the DAILY this run is, for the smoke
  endingPreview,   // v120: ?ending, for the smoke
  get ending() { return ending; },   // v199: the campaign's ending while it plays (js/ending.js)
  quality, applyQuality, meter,   // v86: the quality step and the frame meter, for the smoke
  // ?nointro, switched at run time: the smoke turns the film back on to check it plays from the title only
  unlock: UNLOCK_ALL, get sandbox() { return sandbox ? Object.fromEntries(sandbox) : null; },   // v154: the testers' unlock and what it kept from the saves
  get nointro() { return introOff; }, set nointro(v) { introOff = !!v; }, room: (id) => startRoom(id), get rule() { return world?.rule ?? null; },
  // the GELS style ('classic' | 'sdf'), for the smoke and the captures; the readout
  get gels() { return actors.gels; }, setGels(g) { urlGels = GELS.includes(g) ? g : null; actors.setGels(gels()); setLabel(); }, readout,
  get lens() { return lensOf(); }, setLens(l) { urlLens = ['tilt', 'none'].includes(l) ? l : null; setLabel(); }, focusDepth,   // v94
  get style() { return actors.look; }, setStyle(s) { urlStyle = STYLES.includes(s) ? s : null; actors.setStyle(styleOf()); warming = true; setLabel(); },   // v92
  // Look checks for one species (test/lookshot.mjs): a quiet arena with only
  // these bodies in it, the hero standing below them.
  // v105: `sizes`, a size class a body (TUNING.sizes); v106: `links`, pairs of body indices joined by a strand, and
  // `escort`, the bodies after the first riding it as a giant's escort (sim/formation.js)
  showcase(kinds, { spacing = 4, heroZ = 0.6, sizes = null, links = null, escort = false } = {}) {
    start('arcade');
    world.director = { step() {} };
    const n = kinds.length, ids = [];
    kinds.forEach((k, i) => ids.push(simApi.spawn(world, k, (i - (n - 1) / 2) * spacing, 0, { appear: false, size: sizes?.[i] ?? 2,
      form: escort && i > 0 ? { kind: 'escort', lead: ids[0], slot: i - 1, n: n - 1, phase: 0 } : null }).id));
    for (const [a, b] of links ?? []) simApi.link(world, ids[a], ids[b], kinds[a]);
    world.hero.x = 0; world.hero.z = world.hz * heroZ; world.hero.px = 0; world.hero.pz = world.hero.z;
    debug.hold = true;                 // the run only moves when idle() says so
    return world.gels.map((g) => ({ id: g.id, kind: g.kind, x: g.x, z: g.z, r: g.r }));
  },
  // step the run with the hero standing still (optionally shooting at `aimAt`)
  idle(seconds, aimAt = null) {
    const n = Math.round(seconds / T.sim.dt);
    for (let i = 0; i < n && !world.over; i++) {
      const h = world.hero, a = aimAt ? Math.atan2(aimAt.z - h.z, aimAt.x - h.x) : 0;
      step(world, { mx: 0, mz: 0, ax: Math.cos(a), az: Math.sin(a), aim: !!aimAt, fire: !!aimAt, dash: false });
      for (const e of world.events) onEvent(e);
      actors.goo?.setBodies(world, 1);   // v84: the goo's bodies follow the step (a frame's sync is not run here)
      actors.water.setBodies(world, 1, T.sim.dt);
      actors.stepFx(T.sim.dt, i * T.sim.dt); splats.step(T.sim.dt); actors.goo?.render(renderer); actors.water.render(renderer);
    }
  },
  // step the run under one fixed input (a look check of a dash, say): `inp`
  // is the sim's input, and its `dash` is an edge, so only the first step dashes
  act(inp, seconds) {
    const n = Math.round(seconds / T.sim.dt);
    for (let i = 0; i < n && !world.over; i++) {
      step(world, { mx: 0, mz: 0, ax: 1, az: 0, aim: false, fire: false, ...inp, dash: i === 0 ? (typeof inp.dash === 'object' ? inp.dash : !!inp.dash) : false });
      for (const e of world.events) onEvent(e);
      actors.goo?.setBodies(world, 1);   // v84: as in idle()
      actors.water.setBodies(world, 1, T.sim.dt);
      actors.stepFx(T.sim.dt, i * T.sim.dt); splats.step(T.sim.dt); actors.goo?.render(renderer); actors.water.render(renderer);
    }
  },
  // v151: whether the floors' pulses are held back (kit.js CALM: REDUCE MOTION)
  calm() { return CALM.value; },
  event(e) { onEvent(e); },   // v180: one of the sim's events handed to the page as a step would hand it (the checks of what a run says back)
  // v148: how far the river's lily pads lean on their stems right now (kit.js DRIFT), in metres
  padLean() { return Math.hypot(DRIFT.value.x, DRIFT.value.y); },
  // v144: the water (render/water.js), for the smoke and the look checks: whether this world stands in any, and its
  // surface round (x, z) read back — its mean and biggest height, the texels that are not numbers, the steps taken
  async waterAt(x = 0, z = 0) { const wk = actors.water; return wk.on ? { on: true, ...(await wk.probe(renderer, x, z)) } : { on: false }; },
  // the goo (render/goo.js), for the smoke and the look checks: drops alive,
  // 1.x's puddles on the floor, the film round (x, z) read back, and (v81)
  // the whole of the wall's film
  async gooAt(x, z) {
    const g = actors.goo;
    return { on: !!g, drops: g ? g.n : 0, splats: splats.s.filter((p) => p.on).length, ...(g ? await g.film.probe(renderer, x, z) : { wet: 0, dry: 0, covered: 0 }),
      wall: g?.wall ? await g.wall.probe(renderer, 0, 0) : null };
  },
  // Look checks: one of every pickup round the hero (sim/pickups.js stage),
  // drawn from the next frame on
  stagePickups() { return world ? stagePk(world) : null; },
  // v179: RECORDS' CALENDAR as the saves stand, on a day of the test's choosing (test/itch.cjs: a six-week month)
  calendar(month, today) { ui.calendar(calendarData(month, today)); },
  // v178: the share line's week strip as the saves stand (test/itch.cjs)
  weekStrip(day) { return weekSoFar(day); },
  // the campaign's end screen as the saves stand (v54), for the smoke and look checks
  campaignDone(hard = false) { campaignDone(campaignProgress(hard), hard, null); },
  freeCam: false, hold: false,
  intro, INTRO,
  get tuning() { return T; },   // the live numbers, for a look check's A/B (v82)
  capBegin(m = 'arcade') { capture.on = true; capture.bot = true; start(m, { intro: true }); introT0 = 0; last = 0; return state; },
  capFrame(t) { frame(t * 1000, 1 / 30); return { state, t }; },
  // v119: a clip's player and seed (scripts/itch-clips.mjs): think(world) → the input, as scripts/bot.mjs gives it
  capPlay(think = null, seed = null) { capture.bot = true; capture.think = think; capture.seed = seed; },
  // a song rendered offline (music.js renderMusicWav), as base64 WAV: the review films and marketing cuts
  async musicWav(id, o) { const b = await renderMusicWav(id, o); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); },
  async introWav(seconds = INTRO.end + 0.5) { const b = await renderIntroSfxWav(seconds, T.audio.master); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); },
  // Look checks: run the game ahead under a simple bot (shoot the nearest
  // gel, back away from it) with every event handled, so a screenshot can be
  // of the middle of a fight rather than its first second.
  advance(seconds) {
    if (!world) return;
    const n = Math.round(seconds / T.sim.dt);
    for (let i = 0; i < n && !world.over; i++) {
      const h = world.hero; let near = null, nd = Infinity;
      for (const g of world.gels) { if (g.state !== 'active') continue; const d = Math.hypot(g.x - h.x, g.z - h.z); if (d < nd) { nd = d; near = g; } }
      const inp = near
        ? { mx: -(near.x - h.x) / nd - h.x / world.hx, mz: -(near.z - h.z) / nd - h.z / world.hz, ax: (near.x - h.x) / nd, az: (near.z - h.z) / nd, aim: true, fire: true, dash: false }
        : { mx: 0, mz: 0, ax: 1, az: 0, aim: true, fire: true, dash: false };
      step(world, inp);
      for (const e of world.events) onEvent(e);
      if (i % 4 === 0) { actors.stepFx(T.sim.dt * 4, i * T.sim.dt); splats.step(T.sim.dt * 4); }
      // the goo's film catches up in half-second steps: a step a frame here
      // would queue hundreds of GPU passes ahead of the next real frame
      if (i % 30 === 29) actors.goo?.render(renderer, 0.5);
      // v144: the water is only worth stepping for the last seconds: what was thrown about before has died away
      if (i % 4 === 0 && i > n - 300) { actors.water.setBodies(world, 1, T.sim.dt); actors.water.render(renderer); }
    }
  },
};
window.__toko = debug;

let last = performance.now();
toMenu();
if (params.has('ending')) endingPreview(params.get('ending') === 'hard');   // v120: ?ending — the campaign's end, previewed
// v154: the testers' unlock (see `store`): said on the title, and ?room=N goes straight in (N the room's number on
// the grid, 1-36, or its id; an unknown one leaves the title up and says so in the console)
if (UNLOCK_ALL) {
  ui.banner(ROOM_PARAM ? `TEST · ROOM ${ROOM_PARAM} · NOT SAVED` : 'TEST UNLOCK · NOT SAVED', 3.0);
  if (ROOM_PARAM) {
    const all = campaignRooms(), n = Number(ROOM_PARAM);
    const r = Number.isInteger(n) && n >= 1 && n <= all.length ? all[n - 1] : all.find((x) => x.id === ROOM_PARAM);
    if (r) startRoom(r.id); else console.warn(`?room=${ROOM_PARAM}: no such room (1-${all.length}, or an id)`);
  }
}
function frame(now, dtFixed) {
  const wall = now - last, dt = dtFixed ?? Math.min(0.1, wall / 1000), time = now / 1000;
  last = now;
  GEL_TIME.value = time;
  actors.light.extra = scenery.lightsAt(time);   // v123: world 1's neon lines light the floor's edge as they pass
  ui.pollPad(); tickLater(); ui.tick(dt); hintStep(dt);
  if (graphicsLost && state === 'play') pause();   // v182: nothing is played unseen: a resume is paused again
  if (ui.screen === 'title' && input.source !== ui.hintSrc) ui.titleHint(input.source, tests());   // v171: the title's hint follows the hands
  const inp = input.read(null), padTap = padTapped();
  if (demo) { demo.t += dt; if (padTap) { demo.end('play'); return; } if (demo.t > T.history.demo || state !== 'play') { demo.end('time'); return; } }   // v198
  let introT = 0;

  if (state === 'intro') {
    introT = filmHold ? 0 : (now - introT0) / 1000;   // v133: held on black while the film's shaders build
    if (introT >= INTRO.end || introSkip || (!capture.on && introT > 0.35 && padTap)) go(introT >= INTRO.end ? 'film' : 'skip');
  }
  if (state === 'intro') {
    // the run is built but holds still: the intro owns the screen
  } else if (state === 'play' && debug.hold) {
    // a look check: hold still
  } else if (state === 'play') {
    if (inp.pause && !demo) pause();
    else {
      // a flick's direction is the screen's; the sim wants the world's
      if (inp.dash && typeof inp.dash === 'object' && !pendingDash) {
        const [dx, dz] = screenToWorld(turn, inp.dash.dirX, inp.dash.dirY);
        pendingDash = { kind: inp.dash.kind, sL: inp.dash.sL, sV: inp.dash.sV, dx, dz };
      } else pendingDash ||= inp.dash;
      const w = demo ? demoInput(world, dt) : capture.bot ? (capture.think?.(world) ?? botInput(world)) : toWorld(inp);
      const botDash = capture.think ? !!w.dash : false;   // v119: a clip's player dashes for itself, once a frame
      acc += dt;
      let steps = 0;
      while (acc >= T.sim.dt && steps < T.sim.maxSteps && !world.over) {
        w.dash = capture.think ? botDash && steps === 0 : pendingDash; pendingDash = false;
        step(world, w);
        for (const e of world.events) onEvent(e);
        acc -= T.sim.dt; steps++;
      }
      if (steps === T.sim.maxSteps) acc = Math.min(acc, T.sim.dt);   // a slow frame drops its backlog, not the game
      meter.frame(wall, steps * T.sim.dt);   // the play record's frame times (js/meter.js)
      // v86: a window of slow frames steps the picture down; calm ones, in time, back up
      if (autoQ()) { const r = meter.recent(T.quality.window); if (r && quality.judge(r)) { applyQuality(); store.set('toko2.qstep', quality.step); } }
      // v181: a run WON holds for the last boss's whole death (TUNING.bossDeath.dur, 2 s) and a breath after it; the
      // 1.4 s of a death put the results over its last burst
      if (world.over) { setState('dying', world.won ? 'won' : 'over'); dyingT = world.won || (world.hero.alive && actors.throes.length) ? Math.max(T.flow.deathBeat, T.flow.wonBeat) : T.flow.deathBeat; letGo(); }   // v193: and a ROOM cleared by its boss, which had only the 1.4 s
    }
  } else if (state === 'paused') {
    if (inp.pause) resume();
  } else if (state === 'dying') {
    releaseStep(dt);
    if (ending) { ending.step(dt); if (ending.done || (padTap && now - ending.since > 350)) finish(); }   // v199
    else if ((dyingT -= dt) <= 0) { if (endsHere()) startEnding(); else finish(); }
  }

  if (world && runView) {   // v127: the run is drawn while its view is on, never under the title
    const a = state === 'play' ? acc / T.sim.dt : 1;
    actors.pickups.playing = actors.hints.playing = state === 'play';   // 1.x drew its gate and bounty tags only while playing (main.js:5893, 6018)
    actors.sync(world, a, time);
    if (state === 'play' && !debug.hold) scenery.sync(world, dt);   // v138: the set answers the fight (the driveway's leaves)
    const hk = actors.hints.k;
    if (hk.dirty) { hk.dirty = false; store.set('toko2.hintSlam', hk.slam); store.set('toko2.hintRam', hk.ram); }
    // a look check's hold freezes the effects too: they move only when idle() steps them
    if (state !== 'paused' && !(state === 'play' && debug.hold)) { actors.stepFx(dt, time); splats.step(dt); }
    const h = world.hero;
    floor.setPlayer(h.px + (h.x - h.px) * a, h.pz + (h.z - h.pz) * a);
    if (world.ch?.moving && world.region) floor.setRegion?.(regionSlots(world.region.shape));   // a campaign room's floor that moves (sim/shape.js)
    // an arcade world's floor moving for a wave (v44), and whole again after it
    else if (shiftOpen) floor.setRegion?.(world.shift?.phase === 'on' && world.region ? regionSlots(world.region.shape) : shiftOpen);
    ui.hud(world);
  } else { floor.setPlayer(0, 0); actors.light.clear(); }
  if (runView) transit.frame(world, floor);   // v125: the world change is the run's — never re-applied under the title
  if (world && runView && boundsFloor) survivalFrame();
  else if (world && runView && floor.bounds && !world.room) squeezeFrame();
  edgeFrame();
  ruleFrame();
  musicFrame();
  trauma = Math.max(0, trauma - T.shake.decay * dt);
  const m = trauma * trauma, A = T.shake.amp, F = T.shake.freq;
  follow(dt, world && state === 'play' ? acc / T.sim.dt : 1);
  if (!debug.freeCam) camera.position.set(camRest.x + camAt.x + Math.sin(time * F[0]) * m * A[0], camRest.y + Math.sin(time * F[1]) * m * A[1], camRest.z + camAt.z + Math.sin(time * F[2]) * m * A[2]);
  { const k = ending?.back ?? camBack; if (k && !debug.freeCam) camera.position.addScaledVector(camera.getWorldDirection(_back), -k * camRest.length()); }   // v199
  if (state === 'intro') intro.frame(introT, world);   // after sync: the intro poses the hero
  ui.drawSticks(input, following && world && state === 'play' ? offscreen() : null);
  actors.light.render(renderer);   // the arena's light map, which the floor reads
  if (actors.goo) { actors.goo.render(renderer); floor.setFilm(actors.goo.film); }   // the goo's film steps (render/goo.js), and the floor reads where it now is
  actors.water.render(renderer); floor.setWater(actors.water);   // v144: the water steps (render/water.js), and the floor reads its surface
  { const cam = state === 'intro' ? intro.cam : camera; if (filmHold && state === 'intro') {
    renderer.render(holdScene, camera);
    if (filmHold === 2) {
      warmDraw(); renderer.render(holdScene, camera); filmHold = 1;
      const t1 = performance.now();
      Promise.race([gpuDone(), new Promise((r) => setTimeout(r, FILM_WARM_MAX))]).then(() => {
        debug.filmGpu = Math.round(performance.now() - t1);
        if (filmHold === 1 && state === 'intro') { filmHold = 0; filmRoll?.(); }
      });
    }
  } else if (lensOf() === 'tilt') lens.render(cam, focusDepth(cam)); else renderer.render(scene, cam); }   // v94: through the lens when it is on; v133: black while the film's shaders build
  if (state === 'paused' || state === 'over') specimen.render(renderer, time); else specimen.hide();   // the GOT YOU card's gel, over its box
  readout.frame(now, state, world);
  if (warming && (state === 'menu' || state === 'intro')) {
    warming = actors.warmStep(warmExtra);   // v74: one kind a frame, on the title only
    // v116: and then everything the scene holds that no frame has drawn yet — pools at no count (a cube's trail and
    // fumes, the lobs, the chunks), parts a look keeps for later — compiled off the frame loop (three's compileAsync:
    // the builds yield, the pipelines are made on their own time, and nothing is drawn before its pipeline is ready)
    if (!warming) {
      debug.compiling = renderer.compileAsync(scene, camera).catch(() => {});   // (the promise: the smoke and the measures wait on it)
      try { intro.prepare(renderer); } catch (e) { /* the film draws its cards itself, as before */ }   // v131
    }
  }
  debug.frames++;
}
// v198: under the reel the game is not drawn (its warm-up is finished first, so the last stop starts smoothly); its music plays
renderer.setAnimationLoop(() => { if (capture.on) return; if (reel && !warming) musicFrame(); else frame(performance.now()); });
debug.ready = true;
document.getElementById('loading')?.remove();   // v174: the dots index.html shows while the files arrive
try { sessionStorage.removeItem('toko2.reloads'); } catch (e) { /* private mode */ }   // the game came up: index.html's reload count starts again
if (params.has('bench')) debug.bench = readout.bench(debug);
