// The sprint — a proof of Powder 2.0's one new idea: THE GROUND IS GRAINS AT
// REST, and everything a race driver manages comes out of that.
//
//   the line    a lap packs the sand. The next lap finds it (live.js remembers)
//               and it is faster. The track gets quicker as the race goes on.
//   the dust    what a sled digs out flies (grains.js). Sit behind a rival and
//               you get a tow, and a turbine full of their sand, which cooks it.
//   the cool    fresh sand thrown over the cans cools them. Off the line is
//               slower, and it is where you get your boost back.
//   the redline past the mark the boost pulls a third harder. At the end it blows.
//   the sun     drops every lap.
//
// Six real sleds, all on the same physics and the same heat rules. WebGL2.
import * as THREE from 'three';
import { Vehicle } from '../js/vehicle.js?v=12';
import { makeEnvMap, disposeCraft } from '../js/craft.js?v=12';
import { STICK_R } from '../js/input.js?v=11';
import { Controls, step as nextTo } from './pad.js?v=1';
import { DustPool } from '../js/dust.js?v=11';
import { Ship, RIDES, ORDER, Kit, X } from './ship.js?v=4';
import { Cockpit } from './cabin.js?v=2';
import { ride as step, mount, FEEL } from './feel.js?v=2';
import { Sound } from './sound.js?v=1';
import { PAL } from '../js/palette.js?v=11';
import { base, under, pieces, wrap, canyon, COURSE, PERIOD } from './field.js?v=5';
import { LiveSand, TRACK } from './live.js?v=6';
import { Ground, TIERS, airUniforms } from './ground.js?v=8';
import { Grains } from './grains.js?v=7';
import { buildAsync, Stream, LIGHT } from './builder.js?v=7';
import { PACKED, clamp, ss, makeAir, makeWorld, lineX, drive, place, cut, collide, basis, _f, _r, makeCam, placeCamera, shipShadows, press } from './rig.js?v=7';
import { Works } from './works.js?v=5';
import { Leg, PARTS, lost } from './leg.js?v=3';
import { Clouds } from './clouds.js?v=1';
import { Post } from './post.js?v=4';

const CANYON = COURSE === 'canyon';

const touch = matchMedia('(pointer: coarse)').matches, tablet = touch && Math.min(screen.width, screen.height) >= 700, phone = touch && !tablet;
const el = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
export const LAPS = Number(params.get('laps')) || 5;
/** The canyon is a leg of the endless race, from one hub to the next. &race: five laps of it, which the sums use. */
const LEG = CANYON && !params.has('race'), KM = LAPS * PERIOD / 1000;
const SIDE = { low: 128, mid: 192, high: 256 };          // grains: 16, 37, 66 thousand
export const RULE = {
  red: 0.72, redPull: 0.35,           // where the redline starts, and what it is worth
  tow: 0.30,                          // extra pull tucked in behind a rival
  dust: 0.16,                         // heat a second in the thick of a rival's dust
  cool: 0.13,                         // and what fresh sand takes back
  down: 0.016, downOn: 0.004, seal: 1.6,        // ground effect: m/s2 per (m/s)2, off the sand and on it
  line: 0.09,                         // the packed line cools you less
};

const broke = t => { const m = el('card'); m.hidden = false; m.innerHTML = '<h1>It broke here</h1><p id="bt"></p><p>Please send a screenshot of this.</p>'; el('bt').textContent = t; };
addEventListener('error', e => broke(`${e.message} (${(e.filename || '').split('/').pop()}:${e.lineno})`));
addEventListener('unhandledrejection', e => broke(String(e.reason?.message || e.reason)));

const canvas = el('game');
canvas.addEventListener('webglcontextlost', () => broke('The graphics chip dropped the page (context lost).'));
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !CANYON, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.06; renderer.info.autoReset = false;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, 0.3, 4000);
for (const l of [1, 2, 3]) camera.layers.enable(l);

// ----------------------------------------------------------------- the sun
// One number, its height in degrees, drives every colour in the frame.
const SUN = new THREE.Vector3(), AZ = CANYON ? canyon.AZ : Math.atan2(-0.30, 0.95);
const HEIGHT = CANYON ? canyon.HEIGHT : [11, 8.5, 6.5, 4.6, 2.9, 2.2];
const air = airUniforms(), { sky, dome, key, fill, hemi } = makeAir(scene, SUN, air);
const RAMP = CANYON ? {                 // [46 deg, 27 deg, 13 deg]: white noon, gold, then neon dusk
  sun: [[2.45, 2.15, 1.72], [2.90, 1.90, 1.06], [3.00, 1.10, 0.42]],
  sky: [[0.40, 0.47, 0.72], [0.33, 0.35, 0.62], [0.085, 0.13, 0.36]],
  bounce: [[0.46, 0.34, 0.28], [0.38, 0.24, 0.22], [0.12, 0.075, 0.17]],
  fog: [[0.62, 0.58, 0.70], [0.62, 0.40, 0.46], [0.17, 0.12, 0.33]],
  fogSun: [[1.15, 1.02, 0.86], [1.40, 0.84, 0.50], [1.60, 0.52, 0.24]],
  mid: [[0.36, 0.42, 0.68], [0.40, 0.27, 0.52], [0.24, 0.11, 0.36]],
  high: [[0.11, 0.17, 0.42], [0.10, 0.10, 0.34], [0.035, 0.03, 0.15]],
} : {                          // [noon-ish 16 deg, 8 deg, 2 deg]
  sun: [[1.70, 1.42, 1.10], [1.72, 1.16, 0.74], [1.50, 0.62, 0.30]],
  sky: [[0.36, 0.33, 0.55], [0.33, 0.25, 0.51], [0.21, 0.16, 0.42]],
  bounce: [[0.40, 0.31, 0.29], [0.31, 0.21, 0.26], [0.19, 0.11, 0.19]],
  fog: [[0.72, 0.60, 0.66], [0.62, 0.38, 0.56], [0.34, 0.16, 0.38]],
  fogSun: [[1.30, 1.06, 0.82], [1.36, 0.80, 0.55], [1.50, 0.50, 0.24]],
  mid: [[0.42, 0.36, 0.60], [0.36, 0.22, 0.50], [0.20, 0.10, 0.34]],
  high: [[0.16, 0.16, 0.42], [0.13, 0.10, 0.34], [0.07, 0.05, 0.20]],
};
const [D0, D1, D2] = CANYON ? [13, 27, 46] : [2, 8, 16];
const ramp = (k, d, c) => { const [a, b, e] = RAMP[k], t = d > D1 ? ss(D1, D2, d) : ss(D0, D1, d), p = d > D1 ? b : e, q = d > D1 ? a : b; return c.setRGB(...p.map((v, i) => v + (q[i] - v) * t)); };
let sunDeg = HEIGHT[0], dusk = 0;
const _c = new THREE.Color(), _p = new THREE.Vector3(), _v = new THREE.Vector3(), _q = new THREE.Quaternion();
function setSun(d) {
  sunDeg = d;
  const e = d * Math.PI / 180;
  SUN.set(Math.sin(AZ) * -Math.cos(e), Math.sin(e), -Math.cos(AZ) * Math.cos(e));
  ramp('fog', d, air.uFog.value); ramp('fogSun', d, air.uFogSun.value);
  const D = dome.material.uniforms; ramp('mid', d, D.uMid.value); ramp('high', d, D.uHigh.value); ramp('high', d, D.uZen.value).multiplyScalar(0.45);
  dusk = CANYON ? 1 - ss(16, 34, d) : 0; D.uDusk.value = dusk;
  if (CANYON) { const b = sky.group.children[3]?.userData; if (b?.body) { _v.copy(SUN).add(_p.set(0.3, 0.1, 0.55)).normalize(); b.body.material.uniforms.uSun.value.copy(_v); b.sunL.copy(_v).applyQuaternion(_q.copy(b.body.parent.quaternion).invert()).normalize(); const A = b.body.material.uniforms.uAir.value; ramp('mid', d, A); b.ring.material.uniforms.uAir.value.copy(A); } }
  key.position.copy(SUN); ramp('sun', d, key.color).multiplyScalar(CANYON ? 1.15 : 0.62); ramp('mid', d, hemi.color).multiplyScalar(1.5);
  fill.intensity = 0; hemi.intensity = 0.12;                 // the photograph of the canyon lights them, not two lamps
  if (ground) { const U = ground.u; ramp('sun', d, U.uSunCol.value); ramp('sky', d, U.uSkyCol.value); ramp('bounce', d, U.uBounce.value); U.uDusk.value = dusk; }
}

/** How much sun reaches the floor here, from the bake. */
function sunAt(p) {
  const b = Ground.light?.image; if (!b) return 1;
  const i = Math.floor((p.x - LIGHT.x0) / LIGHT.cell), j = CANYON ? ((Math.floor((p.z + 320) / LIGHT.cell) % b.height) + b.height) % b.height : Math.floor((wrap(p.z) - LIGHT.z0) / LIGHT.cell); if (i < 0 || j < 0 || i >= b.width || j >= b.height) return 1;
  const q = (j * b.width + i) * 4, m = ground.u.uMix.value; return (b.data[q] * (1 - m) + b.data[q + 2] * m) / 255;
}
// what the chrome shows: the canyon itself, photographed once a lap
let mirrorLap = -1, cube = null, pmrem = null, shine = null;
function mirror() {
  mirrorLap = player.lap;
  cube ||= new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType }); pmrem ||= new THREE.PMREMGenerator(renderer);
  const C = new THREE.CubeCamera(0.5, 3000, cube), z = player.pos.z - 30; C.position.set(canyon.midX(z), base(canyon.midX(z), z) + 3, z);
  for (const c of C.children) for (const l of [1, 3]) c.layers.enable(l);
  const was = sleds.map(v => v.mesh.visible); sleds.forEach(v => { v.mesh.visible = false; }); grains.mesh.visible = false;
  C.update(renderer, scene);
  sleds.forEach((v, i) => { v.mesh.visible = was[i]; }); grains.mesh.visible = true;
  const old = shine; shine = pmrem.fromCubemap(cube.texture); for (const v of sleds) v.ship.env(shine.texture); leg?.env(shine.texture);
  old?.dispose();
}
/** The sun's own picture of the sleds round this one: they shade themselves, each other, the sand and the rock. */
const CAST = 17, C_ = key.shadow.camera; key.castShadow = true; C_.left = C_.bottom = -CAST; C_.right = C_.top = CAST; C_.near = 1; C_.far = 121; C_.updateProjectionMatrix(); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.012; key.shadow.radius = 1.4; scene.add(key.target);
function castFrom(v) {
  const U = ground.u, m = key.shadow.map; key.target.position.set(v.pos.x, v.pos.y, v.pos.z - 4); key.position.copy(key.target.position).addScaledVector(SUN, 60); key.target.updateMatrixWorld(); key.updateMatrixWorld();
  U.uCastOn.value.set(m ? 1 : 0, 1 / key.shadow.mapSize.x, 2 * CAST); if (m) { U.tCast.value = m.texture; key.shadow.updateMatrices(key); U.uCast.value.copy(key.shadow.matrix); }
  sleds.forEach((s, i) => { const f = Math.cos(s.pitch); U.uHeadP.value[i].set(s.pos.x, s.pos.y + 0.15, s.pos.z, dusk * (s.tripped ? 0.15 : 0.9)); U.uHeadD.value[i].set(Math.sin(s.yaw) * f, Math.sin(s.pitch) - 0.07, -Math.cos(s.yaw) * f, (0.10 + 0.9 * dusk) * (s.n1 * s.n1 * 0.55 + (s.red ? 1.5 : s.overdrive ? 0.8 : 0))); });
}
const ENV = makeEnvMap(renderer), FOG = { color: PAL.fog, near: 300, far: 900 };
// the finest part of the dust, which no grain is small enough to be
const veil = new DustPool(scene, FOG, { max: 420, layer: 2, alpha: 0.10, size: 1.0, sizeRand: 1.4, grow: 2.2, growPow: 3.5, cap: 110, near: 6 });
const input = new Controls(), audio = new Sound(), world = makeWorld(scene), cam = makeCam();

// ----------------------------------------------------------------- quality
const works = CANYON ? new Works(scene) : null, leg = LEG ? new Leg(scene, LAPS * PERIOD) : null;
/** ?hub=N sets out from another hub: a way to go and look. */
const FROM = Math.max(1, Math.floor(Number(params.get('hub'))) || 1);
const run = { hub: FROM, km: 0, parts: [], damage: 0, num: 51, fresh: true, best: 0 };
let post = null, storm = null, clouds = null;
let ground = null, live = null, grains = null, tier = null, built = null, scale = 1;
function setTier(q) {
  if (q === tier) return;
  tier = q; scale = 1;
  ground?.dispose(); live?.dispose(); grains?.dispose();
  live = world.live = new LiveSand(renderer, TIERS[q].sim, true); leg?.forget();
  ground = new Ground(scene, live, SUN, q, { ships: 12, air });
  if (built && !ground.pieces.length) ground.setPieces(built);
  if (CANYON) { post?.dispose(); post = new Post(renderer, q, ground.u); storm = post.air.storm(ground.u); clouds?.dispose(); clouds = new Clouds(renderer, q, ground.u, dome.material); }
  key.shadow.map?.dispose(); key.shadow.map = null; key.shadow.mapSize.setScalar({ low: 1024, mid: 1536, high: 2048 }[q]);
  grains = new Grains(renderer, scene, live, ground, SIDE[q], 6);
  setSun(sunDeg);
  for (const v of sleds) v.track = null;
  el('q').textContent = `Quality: ${q}`;
  resize();
}
function resize() {
  const w = innerWidth, h = innerHeight, want = TIERS[tier || 'low'].short / Math.min(w, h);
  renderer.setPixelRatio(params.has('px') ? Number(params.get('px')) : Math.min(devicePixelRatio || 1, want) * scale);
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  const s = el('sticks'); s.width = w; s.height = h;
}
addEventListener('resize', resize);

// --------------------------------------------------------------- the canyon
// Made in the background, two stretches ahead of you. The shape itself is
// numbers, ready at once; only its picture and its light take time.
const stream = CANYON ? new Stream(phone ? 0.75 : 0.5) : null;
/** This leg's canyon: its shape for everybody who asks, its lamps, and none of the last one's rock. */
function travel(l) {
  if (canyon.at.leg === l && canyon.at.loop === !LEG && travel.done) return; travel.done = true;
  canyon.set(l, !LEG); TRACK.needsUpdate = true; for (const n of [...Ground.tiles.keys()]) ground.dropTile(n); works.lay();
}
const ahead = (l, ns, now) => Promise.all(ns.map(n => stream.want(l, !LEG, n, now)));
/** What has to be there before you go. With nobody to build in the background it is all of the leg, or the race would stop for it. */
const first = () => stream.alone ? [0, 1, 2, 3, 4, 5] : [0, 1];
const made = l => first().every(n => stream.has({ leg: l, loop: !LEG, n }));
/** Hang the three stretches round the eye, and have the next ones made. */
function tiles(z) {
  const n = canyon.tileAt(z), last = canyon.FIRST + canyon.TILES - 1, l = canyon.at.leg; let put = false;
  for (const k of [...Ground.tiles.keys()]) if (Math.abs(k - n) > 1) ground.dropTile(k);
  for (const k of [n, n + 1, n - 1, n + 2, n + 3]) {
    if (k < canyon.FIRST || k > last) continue; const b = stream.has({ leg: l, loop: !LEG, n: k }); if (!b) { stream.want(l, !LEG, k); continue; }
    if (Math.abs(k - n) < 2 && !put && Ground.tiles.get(k)?.b !== b) { ground.putTile(b); ground.moved = put = true; }
  }
}
/** The memory of the sand has opened on new ground: whoever is in front of you has been over it. */
function trodden(z0, z1) {
  for (const v of sleds) { if (v === player || v.pos.z > z1) continue; const w = v.num * 1.7, k = 0.09 + 0.02 * (v.num % 3); for (let z = Math.max(z0, v.pos.z); z < z1; z += 0.5) live.rut(lineX(z) + clamp(v.side || 0, -4, 4) * 0.4 + 1.6 * Math.sin(z * 0.02 + w), z + 0.25, k, 0.24); }
}
/** The lab: the next lap's light is baked while this one is still running. */
let baking = -1, next = null, mixed = 0;
const bakes = [];
function bake(i) {
  if (baking === i) return Promise.resolve();
  baking = i;
  const e = HEIGHT[i] * Math.PI / 180;
  const got = b => { bakes[i] = b; b.lap = i; if (baking === i) next = b; };
  if (bakes[i]) { got(bakes[i]); return Promise.resolve(); }
  return buildAsync(0.5, { x: -Math.sin(AZ) * Math.cos(e), y: Math.sin(e), z: -Math.cos(AZ) * Math.cos(e) }).then(got);
}

// ------------------------------------------------------------------- sleds
// the wall of powder off the edge: soft, white, thrown to the outside of the turn
const spray = new DustPool(scene, FOG, { max: phone ? 520 : 900, layer: 2, alpha: 0.42, size: 0.5, sizeRand: 1.1, grow: 3.4, growPow: 2.6, scale: 420, cap: 260, near: 4.5, gravity: 7.5, drag: 1.1, life: 0.6, lifeRand: 0.6, lifePow: 0.35, back: -10, backPow: -6, up: 2.4, upRand: 3.0, upPow: 5.0, spread: 1.3, spreadPow: 1.4, lit: 0xffffff, shd: 0xb9b2d2 });
function throwSpray(v, dt) {
  if (!v.grounded || v.speed < 6 || (v !== player && v.pos.distanceToSquared(player.pos) > 3600)) return;
  const fast = Math.min(1, v.speed / 32), cutK = v.edge * Math.min(1.5, Math.abs(v.gLat)), skid = clamp(Math.abs(v.slip) / 6 - 0.25, 0, 1.4), deep = clamp(v.sink * 3 - 0.25, 0, 1);
  const k = fast * (cutK * 0.8 + skid + deep * 0.35) * (v.surf === PACKED ? 0.35 : 1); v.sprayA = (v.sprayA || 0) + k * (v === player ? 260 : 90) * dt;
  const low = Math.abs(v.roll) > 0.06 ? Math.sign(v.roll) : Math.sign(v.slip) || 1, out = cutK > skid * 0.7 ? -Math.sign(v.roll) : Math.sign(v.slip);
  while (v.sprayA >= 1) {
    v.sprayA--; const P = v.pads[low > 0 ? 1 : 0], Q = v.pads[low > 0 ? 3 : 2], t = 0.35 + 0.75 * Math.random(), o = out * (1.7 + 1.1 * Math.random()) + low * -1.6 * (out === low ? 0 : 1); if (P.gy === null || Q.gy === null) continue;
    _p.set(P.wx + (Q.wx - P.wx) * t + _r.x * o, P.gy + (Q.gy - P.gy) * t - 0.25, P.wz + (Q.wz - P.wz) * t + _r.z * o); spray.emit(_p, _f, _r, out * (6 + 9 * Math.min(1, k)), Math.min(1.3, k));
  }
}
const sleds = [], ctl = { steer: 0, throttle: 0, brake: false, overdrive: false, lean: 0, pan: 0 };
const NUM = params.has('solo') ? [51] : [51, 7, 1, 23, 88, 4], PACE = [params.has('solo') ? 90 : 0, 41, 40, 38.5, 37.5, 36], CORNER = [0, 28.5, 28, 27, 26.5, 26];
let player, auto = true, mode = 'load', clock = 0, lights = 0, goAt = 0;
const laps = [], packs = [];
function grid() {
  if (CANYON) travel(run.hub - 1);
  live.clear(); grains.clear();
  sleds.forEach((v, i) => {
    const slot = v === player ? 5 : i - 1;                  // you start last
    v.pos.x = 0; place(v, 9 + slot * 7.5, 0);
    v.pos.x += slot % 2 ? 2.6 : -2.6; v.pos.y = base(v.pos.x, v.pos.z) + 0.65;
    v.n1 = 0.15; v.heat = 0; v.tripped = false; v.power = v.basePower; v.lap = 0; v.done = 0; v.blown = 0; v.rate = 0; v.dust = v.tow = 0; v.side = 0;
    v.c = v.c || { steer: 0, throttle: 1, brake: false, overdrive: false, lean: 0, pan: 0 };
    v.boosting = false; v.out = false;
    if (LEG) {          // nobody lines up. You wait at the hub's mouth, and the race comes past
      v.gx = v.gz = undefined; const at = [0, 95, 215, -70, -165, -290][i];
      if (v === player) { v.pos.x = 0; place(v, 14, 0); v.pos.x += 8; v.pos.y = base(v.pos.x, v.pos.z) + 0.65; v.n1 = 0.15; v.damage = run.damage; }
      else { place(v, 14 + at, 36); v.n1 = 0.9; v.lap = Math.floor(-v.pos.z / PERIOD); }
    }
  });
  if (LEG) { leg.set(run.hub, lost.read()); leg.stock(run.hub + 1, run.parts); if (shine) leg.env(shine.texture); told = false; crashT = 0; }
  laps.length = packs.length = 0; clock = 0; cam.snap = true; tv.at = null;
  setSun(HEIGHT[0]); mirrorLap = -1; place_ = 0; if (!CANYON) { baking = 0; next = null; mixed = 0; } if (!CANYON && built && (built.lap !== 0 || ground.u.uMix.value || ground.moved)) { built = bakes[0]; ground.setPieces(built); } ground.moved = false;
}
function start() {
  if (mode === 'load') return;
  grid(); mode = 'lights'; lights = 0; goAt = LEG ? 1.75 : 5 * 0.55 + 0.5 + Math.random() * 0.8;
  el('card').hidden = true; note('', 0);
}
const order = () => [...sleds].sort((a, b) => (a.done || 1e9) - (b.done || 1e9) || a.pos.z - b.pos.z);

// ------------------------------------------------- what the sand does to you
const jolt = (v, k) => { if (v === player && !tv.on) cam.shake = Math.min(1, cam.shake + k); };
const FULL = 3.5;                       // m3 a second: a sled throwing all it can
/** Behind whom, how close, and how thick is what they are throwing? */
function wakes() {
  for (const v of sleds) {
    let dust = 0, tow = 0;
    for (const o of sleds) {
      if (o === v || o.speed < 6) continue;
      const fx = o.vel.x / o.speed, fz = o.vel.z / o.speed, dx = v.pos.x - o.pos.x, dz = v.pos.z - o.pos.z;
      const al = -(dx * fx + dz * fz); if (al < 3 || al > 48) continue;
      const ac = dx * -fz + dz * fx, w = 1.7 + al * 0.09, g = Math.exp(-ac * ac / (w * w));
      dust += g * ss(3, 8, al) * (1 - ss(16, 48, al)) * Math.min(1.3, o.rate / FULL);
      tow = Math.max(tow, g * ss(4, 8, al) * (1 - ss(14, 30, al)) * clamp(o.speed / 32, 0, 1));
    }
    v.dust += (Math.min(1.4, dust) - v.dust) * 0.12; v.tow += (tow - v.tow) * 0.12;
  }
}
const _at = {};
/** The same heat rules for everybody. */
function engine(v, c, dt) {
  const od = c.overdrive && !v.tripped, red = od && v.heat > RULE.red;
  const M = v.mods, was = v.heat; v.power = v.basePower * (1 + RULE.tow * v.tow + (red ? RULE.redPull : 0)) * (v.surf === PACKED ? M.packed : M.fresh);
  // ground effect: speed pulls the hull down while the sand is near, so a fast
  // sled follows the ground, grips harder, and is on the sand to feel it
  const low = 1 - ss(2.5, 7, v.pos.y - base(v.pos.x, v.pos.z));
  // firm sand seals it: over the packed line it pulls harder still
  const firm = live.at(v.pos.x, v.pos.z, _at).pack > 0.4 ? RULE.seal : 1;
  v.vel.y -= (v.grounded ? RULE.downOn : RULE.down * low) * firm * v.speed * v.speed * dt;
  const wasT = v.tripped;
  step(v, dt, c); v.ship.move(v, dt); if (od && v.heat > was) v.heat = Math.min(1, v.heat + (v.heat - was) * M.boost);
  if (v.let) { if (v === player) { audio.release?.(v.let); if (!auto) input.rumble(0.35 * v.let, 0.7 * v.let, 130); cam.fovKick = v.let * 5; } v.let = 0; }
  v.cooling = v.grounded && v.speed > 12 && v.surf !== PACKED ? clamp(v.speed / 30, 0, 1) : 0;
  v.heat = clamp(v.heat + (RULE.dust * v.dust * c.throttle - RULE.cool * M.cool * v.cooling + (v.surf === PACKED ? RULE.line * M.line * c.throttle : 0)) * dt, 0, 1);
  if (v.tripped && !wasT) {
    v.blown++; v.damage = Math.min(0.95, v.damage + 0.2);
    basis(v);
    for (let i = 0; i < 26; i++) { _p.copy(v.pos).addScaledVector(_f, -3); veil.emit(_p, _f, _r, (Math.random() - 0.5) * 14, 1.2); }
    jolt(v, 0.8); if (v === player && !auto) { audio.overheat(); audio.impact(10); note('TURBINE BLEW', 1.6); }
  }
  v.red = red;
}

// ---------------------------------------------------------- sand off the cut
let who = null;
const onCut = {
  press: 0.22,                         // what one pass adds: three make a line
  /** A stretch of front groove: how much of it leaves, and which way. */
  lift(p, L, P, vol) {
    const v = who, fast = clamp((v.speed - 8) / 26, 0, 1), sl = Math.sign(v.slip) || 1;
    const edge = v.edge * Math.min(1, v.speed / 18), skid = Math.min(1, Math.abs(v.slip) / 7);
    const share = clamp(0.18 + 0.40 * fast * v.plane + 0.42 * edge + 0.40 * skid, 0, 0.8);
    // carving throws it off the lifted side, sliding pushes it ahead of the
    // slide, and going straight it comes up behind as a tail
    const out = -(Math.sign(v.roll) || 1) * edge * 8 + sl * skid * 6;
    _v.copy(v.vel).multiplyScalar(0.62).addScaledVector(_r, out).addScaledVector(_f, -3 * fast);
    _v.y = 1.8 + 4.2 * fast + 2.6 * (edge + skid);
    const tail = v.edge + skid < 0.25 ? 3.2 : 0;             // and off the rear when straight
    const y = p.wy - p.gap + 0.08;
    const got = grains.emit(L.x - _f.x * tail, y, L.z - _f.z * tail, P.x - _f.x * tail, y, P.z - _f.z * tail, _v, 2.6 + 2.4 * fast, 4.5, 0.9, vol * share);
    v.lost = (v.lost || 0) + got;
    return got;
  },
  land(v, fall, vol) {
    jolt(v, fall * 0.05); if (v === player) { audio.land?.(fall); if (!auto) input.rumble(Math.min(1, fall / 8), 0.3, 160); }
    basis(v);
    _v.copy(v.vel).multiplyScalar(0.55); _v.y = 2 + fall * 0.35;
    return grains.emit(v.pos.x - _f.x * 2, base(v.pos.x, v.pos.z) + 0.1, v.pos.z - _f.z * 2, v.pos.x + _f.x * 2, base(v.pos.x, v.pos.z) + 0.1, v.pos.z + _f.z * 2, _v, 7, 5, 4, vol * 0.5);
  },
};
const onHit = (v, vn) => { if (LEG && vn > 7) v.damage = Math.min(v === player ? 1 : 0.9, v.damage + (vn - 7) * 0.006); jolt(v, vn * 0.04); if (v === player && vn > 4 && !auto) { audio.impact(vn); input.rumble(Math.min(1, vn / 14), Math.min(1, vn / 20), 200); } };

/** Between walls, with no room for two. */
const tight = z => CANYON ? canyon.room(z) < 5 : wrap(z) < -10 && wrap(z) > -262;
const fast = z => CANYON ? canyon.cornerSpeed(z - 25) > 33 : wrap(z) > 110 || wrap(z) < -270;
/** Sled against sled: two balls each, and they trade the speed. */
function bump() {
  for (let i = 0; i < sleds.length; i++) for (let j = i + 1; j < sleds.length; j++) {
    const a = sleds[i], b = sleds[j];
    if (Math.abs(a.pos.z - b.pos.z) > 9 || Math.abs(a.pos.x - b.pos.x) > 9 || Math.abs(a.pos.y - b.pos.y) > 2) continue;
    for (const oa of [-2.2, 1.6]) for (const ob of [-2.2, 1.6]) {
      const ax = a.pos.x - Math.sin(a.yaw) * oa, az = a.pos.z + Math.cos(a.yaw) * oa, bx = b.pos.x - Math.sin(b.yaw) * ob, bz = b.pos.z + Math.cos(b.yaw) * ob;
      let dx = ax - bx, dz = az - bz; const d = Math.hypot(dx, dz), R = 2.9;
      if (d >= R || d < 1e-3) continue;
      dx /= d; dz /= d; const push = (R - d) * 0.25;
      if (tight(a.pos.z)) dx *= 0.25;          // between walls they queue, they do not wedge
      a.pos.x += dx * push; a.pos.z += dz * push; b.pos.x -= dx * push; b.pos.z -= dz * push;
      const vn = (a.vel.x - b.vel.x) * dx + (a.vel.z - b.vel.z) * dz;
      if (vn < 0) { const J = -vn * 0.6; a.vel.x += dx * J; a.vel.z += dz * J; b.vel.x -= dx * J; b.vel.z -= dz * J; if (vn < -2) { onHit(a, -vn); onHit(b, -vn); } }
    }
  }
}

/** A rival: the line, a place to pass, and a boost it lets go of in time. */
function pilot(v, i, dt) {
  const c = v.c, z = wrap(v.pos.z), open = CANYON ? !tight(v.pos.z - 30) : z > 45 || z < -270;
  let want = PACE[i] || 39, corner = CORNER[i] || 27, side = 0;
  for (const o of sleds) {
    if (o === v) continue;
    const gap = v.pos.z - o.pos.z, dx = o.pos.x - v.pos.x;
    if (gap > 0 && gap < 22 && Math.abs(dx) < 3.4 && v.speed > o.speed - 2) {
      if (open) side = (v.num % 2 ? 1 : -1) * 4.2;
      else if (gap < 13) corner = Math.min(corner, o.speed - 1.5 + (gap - 8) * 0.4);
    }
  }
  const round = leg?.clear(v.pos.z) ?? null; if (round !== null) side = round;
  v.side += (side - v.side) * Math.min(1, dt * 1.6);
  // brake for the tunnel in good time: the speed that still stops down to the corner's
  if (!CANYON && z > -45 && z < 110) want = Math.min(want, Math.sqrt(corner * corner + 9 * (z + 45)));
  drive(v, want, c, v.side, corner);
  // boost from half cool, let go just inside the redline (one of them waits longer)
  if (v.boosting ? v.heat > (i === 1 ? 0.9 : 0.8) : v.heat < 0.28) v.boosting = !v.boosting;
  c.overdrive = v.boosting && fast(v.pos.z) && Math.abs(c.steer) < 0.5 && v.speed < want + 8; c.lean = c.overdrive ? 0.7 : 0;
  return c;
}

// -------------------------------------------------------------------- race
/** Hands near the middle: the sand carries you down the canyon. Steer and it is all yours. */
const hint = { steer: 0 }; let help = 0;
function guide(dt) {
  if (mode !== 'race' || player.done) return;
  const want = Math.max(0, 1 - Math.abs(ctl.steer) * 2.6); help += (want - help) * Math.min(1, dt * (want < help ? 9 : 1.6));
  if (help > 0.02 && player.speed > 8) { drive(player, 60, hint, clamp(player.pos.x - lineX(player.pos.z), -7, 7) * 0.8, 27); ctl.steer = clamp(ctl.steer + hint.steer * help * 0.42, -1, 1); }
}
/** What reaches your ears: your own machine, the walls either side, and the two rivals nearest. */
const ear = { rivals: [{ d: 999 }, { d: 999 }] }; let earT = 0;
function hearing() {
  const v = player; Object.assign(ear, { n1: v.n1, speed: v.speed, ground: v.grounded, slip: Math.abs(v.slip), edge: v.edge * Math.min(1.5, Math.abs(v.gLat)), lean: v.roll, sink: v.sink, od: v.overdrive && !v.tripped, red: v.red, heat: v.heat, packed: v.surf === PACKED, inside: view === 1 && !tv.on, kind: v.ship.kind, dead: v.tripped });
  if ((earT = (earT + 1) % 6) === 0 || ear.left === undefined) for (const [k, sd] of [['left', -1], ['right', 1]]) { let d = 2; while (d < 60) { const x = v.pos.x + Math.cos(v.yaw) * sd * d, z = v.pos.z + Math.sin(v.yaw) * sd * d, q = CANYON ? pieces(x, v.pos.y + 2.5 - base(x, z), z) : 60; if (q < 0.6) break; d += Math.max(0.6, q); } ear[k] = Math.min(60, d); }
  const near = sleds.filter(s => s !== v).map(s => [s, s.pos.distanceTo(v.pos)]).sort((a, b) => a[1] - b[1]);
  for (let i = 0; i < 2; i++) { const o = ear.rivals[i], n = near[i]; if (!n) { o.d = 999; continue; } const [s, d] = n; _p.copy(s.pos).sub(v.pos).divideScalar(Math.max(d, 0.5)); const rel = (s.vel.x - v.vel.x) * _p.x + (s.vel.z - v.vel.z) * _p.z; o.rate = clamp(343 / (343 + rel), 0.8, 1.25); o.d = d; o.n1 = s.n1; o.pan = clamp(_p.x * Math.cos(v.yaw) + _p.z * Math.sin(v.yaw), -1, 1) * 0.85; o.kind = s.ship.kind; }
}
function sim(dt) {
  if (mode === 'load') return;
  if (mode === 'lights') { clock += dt; const n = Math.min(5, Math.floor(clock / 0.55)); if (n !== lights) { lights = n; audio.light(false); } if (clock > goAt) { mode = 'race'; clock = 0; lights = 0; audio.light(true); note('GO', 0.8); } }
  else clock += dt;
  if (!auto) { input.read(ctl); guide(dt); hands(); }
  if (leg && !live.wipe) { if (live.follow(player.pos.z, trodden)) { leg.forget(); live.again = true; } leg.lay(live, player.pos.z); }
  if (crashT) { ctl.throttle = ctl.steer = 0; ctl.overdrive = false; ctl.brake = true; player.tripped = true; if (mode === 'crash' && clock > crashT) stay(); }
  if (CANYON && canyon.nearSea(player.pos.z) && canyon.blow(dt)) TRACK.needsUpdate = true;
  basis(player); wakes();
  sleds.forEach((v, i) => {
    let c = v === player && !auto ? ctl : pilot(v, v === player ? 0 : i, dt);
    if (v.done && v === player && !auto) c = pilot(v, 0, dt);                 // the slowing-down lap
    if (mode === 'lights') { c.overdrive = false; }
    engine(v, c, dt);
    if (mode === 'lights' && (!LEG || v === player)) {
      // held on the grid. Hold the turbine high and it heats: the launch is a choice
      v.vel.x = v.vel.z = 0; v.yawRate = 0; v.yaw *= 0.9;
      if (v !== player || auto) v.n1 = Math.min(v.n1, 0.55 + 0.06 * (i % 3)); else v.heat = Math.min(0.9, v.heat + (v.n1 > 0.7 ? 0.32 * dt : 0));
      v.pos.x = v.gx ?? (v.gx = v.pos.x); v.pos.z = v.gz ?? (v.gz = v.pos.z);
    } else v.gx = v.gz = undefined;
    v.stuck = mode === 'race' && v.speed < (CANYON && (v !== player || auto) ? 7 : 2.5) && c.throttle > 0.3 ? (v.stuck || 0) + dt : 0;
    const lost = CANYON ? Math.abs(v.pos.x - canyon.midX(v.pos.z)) > canyon.halfW(v.pos.z) + 9 : Math.abs(v.pos.x) > 58;
    if (v.stuck > (v === player && !auto ? 1.6 : 0.9) || lost) { v.stuck = 0; const h = v.heat; v.pos.x = 0; place(v, v.pos.z - 4, 14); v.heat = h; if (v === player) cam.snap = true; }
    collide(v, onHit); leg?.collide(v, onWreck); basis(v); throwSpray(v, dt); who = v; v.lost = 0; cut(v, dt, live, onCut);
    v.rate += (v.lost / dt - v.rate) * Math.min(1, dt * 3);
    if (v.grounded && v.speed > 10) { v.va = (v.va || 0) + (0.15 + v.rate / FULL) * 13 * dt; while (v.va >= 1) { v.va--; _p.copy(v.pos).addScaledVector(_f, -3.5); _p.y -= 0.4; veil.emit(_p, _f, _r, 0, 0.35); } }
    const lap = Math.floor(-v.pos.z / PERIOD);
    if (mode === 'race' && lap > v.lap) {
      v.lap = lap;
      if (v === player) { const was = laps.reduce((a, b) => a + b, 0); laps.push(clock - was); if (!LEG) note(`LAP ${laps.at(-1).toFixed(1)} s${laps.length > 1 ? `, ${(laps.at(-1) - laps.at(-2) >= 0 ? '+' : '') + (laps.at(-1) - laps.at(-2)).toFixed(1)}` : ''}`, 2.2); if (!auto) audio.gate(); }
      if (lap >= LAPS && !v.done) { v.done = clock; if (v === player) finish(); }
    }
  });
  bump();
  if (LEG && !auto && mode === 'race') {
    const w = leg.ahead(player.pos.z), n = leg.near(player.pos);
    if (w) note(w.mine ? `Your ${w.num}, where you lost it` : `Wreck of ${w.num}, ${w.age}`, 2.2);
    if (n?.mine && n.part && !run.parts.includes(n.part)) { run.parts.push(n.part); refit(); lost.write(lost.read().map(o => o.num === n.num ? { ...o, part: null } : o)); note(`${PARTS[n.part].name} taken back`, 2.4); n.part = null; audio.gate(); }
    if (!told && player.pos.z < 520 - LAPS * PERIOD) { told = true; note(`Hub ${run.hub + 1}. Ride into one of the three bays`, 3.5); }
    if (player.damage >= 1) crash();
    const n_ = canyon.tileAt(player.pos.z); if (n_ !== place_) { place_ = n_; const t = canyon.NAMES[canyon.placeAt(canyon.stretch(n_))]; if (t) note(t, 2.6); }
  }
  // the sun moves in the back half of the lap, and the shade moves with it:
  // the next lap's light is baked by then and is mixed in over the old
  const lp = clamp(Math.floor(-player.pos.z / PERIOD), 0, 4), zp = -player.pos.z - lp * PERIOD;
  if (CANYON) { if (mode === 'race') { const h = canyon.sunHeight(player.pos.z); if (Math.abs(h - sunDeg) > 0.004) setSun(h); } }
  else if (mode === 'race' && zp > 0) {
    if (zp > 90 && baking <= lp) bake(lp + 1);
    if (next && next.lap === lp + 1) { ground.setNext(next); ground.moved = true; built = next; next = null; mixed = 0; }
    if (zp > 300) setSun(HEIGHT[lp] + (HEIGHT[lp + 1] - HEIGHT[lp]) * ss(330, 610, zp));
    const to = built?.lap > lp ? ss(330, 610, zp) : built?.lap === lp && lp ? 1 : mixed;
    if (to !== mixed) { mixed += clamp(to - mixed, -dt, dt); ground.mix(mixed); }
  }
  if (!auto && mode !== 'over' && mode !== 'crash') { hearing(); audio.drive(ear); }
}
/** The share of the driver's line that is packed, 0..1, over one lap. */
function packed() {
  let n = 0, s = 0; const o = {};
  for (let z = 0; z > -PERIOD; z -= 4) {
    const c = lineX(z); if (under(c, z, base(c, z) + 1, o).piece) continue;
    n++; for (let x = -4; x <= 4; x += 0.5) if (live.memAt(c + x, z) > 0.4) { s++; break; }
  }
  return n ? s / n : 0;
}
function finish() {
  const pos = order().indexOf(player) + 1;
  mode = 'over'; const mine = !auto; auto = true;
  if (!mine) { setTimeout(() => { if (mode === 'over') start(); }, 3500); return; }
  audio.over(); audio.stopLoops?.();
  if (LEG) return arrive();
  const best = Math.min(...laps), first = laps[0];
  card(`<h1>${pos === 1 ? 'You won' : `Finished ${pos} of 6`}</h1><p>${player.done.toFixed(1)} s. First lap ${first.toFixed(1)}, best ${best.toFixed(1)}.</p>` +
    `<p>${player.blown ? `You blew the turbine ${player.blown === 1 ? 'once' : `${player.blown} times`}.` : 'You never blew the turbine.'}</p>`, 'Race again');
}

// ---------------------------------------------------------- the endless race
let place_ = 0, told = false, crashT = 0;
const onWreck = (v, vn) => { onHit(v, vn); if (vn > 4) v.damage = Math.min(v === player ? 1 : 0.9, v.damage + Math.min(0.42, (vn - 4) * 0.011)); };
function refit() { mount(player, ride, run.parts.map(k => PARTS[k])); mods(player, run.parts); }
/** What the parts do that is not in the handling: heat, and the pull on each kind of sand. */
function mods(v, parts = []) { const M = v.mods = { cool: 1, line: 1, boost: 0, packed: 1, fresh: 1 }; for (const k of parts) { const P = PARTS[k]; for (const q of ['cool', 'line', 'packed', 'fresh']) M[q] *= P[q] || 1; M.boost += P.boost || 0; } }
const record = () => { const b = Math.max(run.km, Number(keep('best')) || 0); keep('best', b.toFixed(1)); return b; };
/** You are in. What the bay you chose holds is yours, and the race goes on. */
function arrive() {
  const got = leg.bay(player.pos.x, player.pos.z), P = PARTS[got], behind = sleds.filter(v => v !== player && v.pos.z > player.pos.z).length;
  run.km += KM; run.hub++; ahead(run.hub - 1, [0, 1, 2]); run.damage = got === 'fix' ? 0 : player.damage; if (P) run.parts.push(got); const best = record();
  card(`<h1>Hub ${run.hub}. You are in.</h1><p>${player.done.toFixed(0)} s, with ${behind} of ${sleds.length - 1} racers behind you. ${run.km.toFixed(1)} km so far${best > run.km ? `, best ${best.toFixed(1)}` : ''}.</p>` +
    `<p>${P ? `<b>${P.name}.</b> ${P.gives} ${P.costs}` : 'Hull fixed. It is as good as new.'}</p>${P ? `<p>Hull ${Math.round((1 - run.damage) * 100)}%.</p>` : ''}`, `Ride on to Hub ${run.hub + 1}`);
}
/** The hull is gone. It slides to a stop, and there it stays. */
function crash() {
  mode = 'crash'; crashT = clock + 2.6; player.done = 0; note('HULL GONE', 2.4); jolt(player, 1); audio.impact(16); audio.stopLoops?.(); basis(player);
  for (let i = 0; i < 60; i++) { _p.copy(player.pos).addScaledVector(_f, (Math.random() - 0.5) * 5); veil.emit(_p, _f, _r, (Math.random() - 0.5) * 18, 1.6); }
}
function stay() {
  mode = 'over'; const z = clamp(player.pos.z, 90 - LAPS * PERIOD, -110), km = Math.max(0, -player.pos.z / 1000), num = run.num; run.km += km; const best = record();
  lost.write([{ hub: run.hub, z, x: player.pos.x, kind: ride, num, age: 0, part: run.parts.at(-1) || null }, ...lost.read()]);
  run.fresh = true;
  card(`<h1>${num} stays out here</h1><p>${run.km.toFixed(1)} km from where you joined${best > run.km ? `, best ${best.toFixed(1)}` : ', your best'}. The sled lies ${km.toFixed(1)} km past Hub ${run.hub}.</p>` +
    `<p>You come back as racer ${num + 1}. Find ${num} again: in time the sand makes a ramp of it.${run.parts.length ? ' Touch it to take a part back.' : ''}</p>`, `Ride as ${num + 1}`);
}
/** Somebody new sets out from the first hub. */
function join() { const n = Math.max(50, ...lost.age().map(w => w.num)) + 1; Object.assign(run, { hub: FROM, km: 0, parts: [], damage: 0, num: n, fresh: false }); player.num = n; build(player, 0); }

// --------------------------------------------------------------- the camera
/** Trackside, as television shows a race: planted, watching them come and go. */
const tv = { on: true, at: null, t: 0, v: null, p: new THREE.Vector3(), l: new THREE.Vector3() };
function tvCam(dt) {
  tv.t += dt;
  const o = order(); if (!tv.v || !sleds.includes(tv.v)) tv.v = o[1] || o[0];
  let v = tv.v || player;
  if (!tv.at || (!tv.at.show && (v.pos.z < tv.at.z - 34 || tv.t > 7))) {
    v = tv.v = o[Math.min(o.length - 1, 1 + Math.floor(Math.random() * 3))]; tv.t = 0;
    const z = v.pos.z - 46 - Math.random() * 8, zz = wrap(z);
    if (CANYON ? canyon.room(z) < 3 : zz < -20 && zz > -262) tv.at = { z: v.pos.z - 400, chase: true };
    else { const s = Math.random() < 0.5 ? -1 : 1, x = lineX(z) + s * (CANYON ? Math.min(8, canyon.room(z)) : 6 + Math.random() * 3); tv.at = { x, z, y: base(x, z) + 0.9 + Math.random() * 1.3 }; tv.l.copy(v.pos); }
  }
  if (tv.at.show) {                                          // the machine you picked, riding, in whatever part of the screen the card leaves
    const v = player, a = v.yaw + Math.PI + 2.45 + 0.75 * Math.sin((tv.st = (tv.st || 0) + dt) * 0.22), d = camera.aspect < 0.8 ? 12.5 : 10.5; cam.snap = true; tv.v = v; tv.t = 0;
    _p.set(v.pos.x + Math.sin(a) * d, 0, v.pos.z - Math.cos(a) * d); if (CANYON) { const m = canyon.midX(_p.z), w = Math.max(3, canyon.halfW(_p.z) - 4); _p.x = clamp(_p.x, m - w, m + w); } _p.y = Math.max(base(_p.x, _p.z) + 0.8, v.pos.y + 1.5);
    camera.position.copy(_p); camera.lookAt(v.pos.x, v.pos.y + 0.2, v.pos.z); camera.fov = 46; const W = innerWidth, H = innerHeight; if (W > H) camera.setViewOffset(W, H, -W * 0.22, 0, W, H); else camera.setViewOffset(W, H, 0, H * 0.24, W, H); camera.updateMatrixWorld(); return;
  }
  if (tv.at.chase) { const zz = wrap(v.pos.z); placeCamera(cam, camera, v, dt); if (tv.t > 4 && (CANYON || zz > 0 || zz < -275)) tv.at = null; return; }
  cam.snap = true;
  tv.l.lerp(_p.copy(v.pos), 1 - Math.exp(-dt * 9));
  camera.position.set(tv.at.x, tv.at.y, tv.at.z); camera.lookAt(tv.at.look || tv.l);
  const d = camera.position.distanceTo(tv.l), f = tv.at.fov || clamp(2 * Math.atan(7.5 / d) * 180 / Math.PI, 18, 74) * (camera.aspect < 0.8 ? 1.25 : 1);
  if (Math.abs(f - camera.fov) > 0.05) { camera.fov = f; camera.updateProjectionMatrix(); }
  camera.updateMatrixWorld();
}

// --------------------------------------------------------------------- HUD
let noteT = 0;
function note(t, s = 1.4) { el('note').textContent = t; noteT = s; }
function card(html, go, more = '') {
  el('card').innerHTML = html + `<div class="row"><button type="button" id="go">${go}</button>${more}</div>`;
  el('card').hidden = false;
  press(el('go'), play); aim(el('go'));
}
// ------------------------------------------------- the menus, from the pad
let halt = false, on_ = null, touched = false;
// a browser stays silent until the screen or a key is touched; a controller does not count
for (const e of ['touchend', 'pointerup', 'keydown']) addEventListener(e, ev => { if (!ev.isTrusted) return; touched = true; el('card').querySelector('.keys2')?.remove(); if (audio.ctx && !halt) audio.ctx.resume?.(); else if (!audio.ctx) audio.ensure(); }, { capture: true, passive: true });
const buttons = () => [...el('card').querySelectorAll('button')].filter(b => b.offsetWidth);
function aim(b) { on_?.classList.remove('on'); on_ = b; b?.classList.add('on'); }
const pick = () => (on_?.isConnected ? on_ : el('go'));
input.menu = () => !el('card').hidden && mode !== 'load';
input.say = {
  move(d) { const b = nextTo(pick(), d, buttons()); if (!b) return; aim(b); if (b.dataset.k) b.dispatchEvent(new PointerEvent('pointerup')); },
  yes() { pick()?.dispatchEvent(new PointerEvent('pointerup')); },
  no() { if (halt) resume(); },
  pause() { if (halt) resume(); else if (!auto && (mode === 'race' || mode === 'lights')) pause(); else if (input.menu()) play(); },
  lost() { if (!auto && !halt && (mode === 'race' || mode === 'lights')) pause('The controller went away'); },
};
input.onPause = () => input.say.pause();
document.addEventListener('visibilitychange', () => { if (document.hidden && !auto && !halt && mode === 'race') pause(); });
function pause(why = 'Paused') {
  if (!el('card').hidden) return; halt = true; audio.ctx?.suspend?.();
  el('card').innerHTML = `<h1>${why}</h1>${controls()}<div class="row menu"><button type="button" id="go">Ride on</button><button type="button" id="pv">${view ? 'Outside view' : 'Cockpit view'}</button><button type="button" id="pq">Quality: ${tier}</button><button type="button" id="pr">Restart</button></div>`; el('card').hidden = false; aim(el('go'));
  press(el('go'), resume); press(el('pr'), play); press(el('pv'), () => { setView(1 - view); el('pv').textContent = view ? 'Outside view' : 'Cockpit view'; }); press(el('pq'), () => { const k = Object.keys(TIERS); setTier(k[(k.indexOf(tier) + 1) % 3]); el('pq').textContent = `Quality: ${tier}`; });
}
function resume() { halt = false; el('card').hidden = true; input.drain(); audio.ctx?.resume?.(); }
/** What does what, for whatever is in your hands. */
function controls() {
  const f = k => input.face(k);
  if (input.last === 'pad') return `<dl class="keys"><dt>Left stick</dt><dd>lean and steer</dd><dt>${f('r2')}</dt><dd>power</dd><dt>${f('l2')}</dt><dd>slow, or slash a turn</dd><dt>${f('cross')} or ${f('r1')}</dt><dd>boost</dd><dt>${f('triangle')}</dt><dd>cockpit</dd><dt>${f('options')}</dt><dd>pause</dd></dl>${touched ? '' : '<p class="keys2">Tap the screen once for sound.</p>'}`;
  return `<p class="keys">${input.last === 'touch' ? 'Best with a controller: press any button on it. By thumb: left steers and gives power, pull the right one down to boost.' : 'WASD or arrows to drive, Space to boost. Best with a controller: press any button on it.'}</p>`;
}
input.onLast = () => { document.body.dataset.with = input.last; const k = el('card').querySelector('.keys'); if (k && !el('card').hidden) k.outerHTML = controls(); }; document.body.dataset.with = input.last;
/** A pad alone never touches the screen, and an iPad left alone goes dark. */
let lock = null; async function awake() { try { if (!lock || lock.released) lock = await navigator.wakeLock?.request('screen'); } catch { /* not allowed here */ } }
/** What the hands should know: the motor, the snow under the edge, the redline. */
function hands() {
  const v = player; if (!input.gamepad || mode !== 'race') return; const bite = v.grounded ? v.edge * Math.min(1.4, Math.abs(v.gLat)) + Math.min(1, Math.abs(v.slip) / 10) : 0;
  input.rumble((v.overdrive && !v.tripped ? 0.16 : 0.03 * v.n1) + (v.red ? 0.30 * v.heat : 0), v.grounded ? 0.05 * Math.min(1, v.speed / 40) + 0.30 * Math.min(1, bite) : 0, 90);
}
function play() {
  if (CANYON && !made(LEG && run.fresh ? FROM - 1 : run.hub - 1)) { const b = el('go'); if (b.dataset.wait) return; b.dataset.wait = 1; b.textContent = 'Making the canyon'; ahead(LEG && run.fresh ? FROM - 1 : run.hub - 1, first(), true).then(() => { if (!el('card').hidden && b.isConnected) play(); }); return; }
  halt = false; input.drain(); awake(); camera.clearViewOffset(); tv.at = null; audio.ensure(); audio.startLoops(); auto = false; tv.on = false; if (LEG && run.fresh) join(); else if (LEG) refit(); start(); }
function hud(dt) {
  if (noteT > 0 && (noteT -= dt) <= 0) el('note').textContent = '';
  const v = player, on = !auto && mode !== 'over';
  document.body.classList.toggle('driving', on);
  if (!on) return;
  const o = order(), p = o.indexOf(v);
  el('pos').textContent = p + 1; el('lap').textContent = `lap ${Math.min(LAPS, Math.max(1, v.lap + 1))} of ${LAPS}`;
  el('kph').textContent = Math.round(v.kph);
  const ahead = o[p - 1];
  if (LEG) { el('pos').textContent = Math.max(0, KM + v.pos.z / 1000).toFixed(1); el('lap').textContent = `to Hub ${run.hub + 1}`; const h = Math.ceil((1 - v.damage) * 100); el('gap').textContent = `hull ${h}%`; el('gap').className = h < 35 ? 'low' : ''; }
  else el('gap').textContent = ahead ? `#${ahead.num} +${((v.pos.z - ahead.pos.z) / Math.max(12, v.speed)).toFixed(1)} s` : 'leading';
  el('hot').style.width = `${v.heat * 100}%`;
  el('heat').dataset.s = v.tripped ? 'blown' : v.red ? 'red' : v.cooling > 0.4 && v.heat > 0.05 ? 'cool' : '';
  el('say').textContent = v.tripped ? 'BLOWN, WAIT' : v.red ? 'REDLINE' : v.dust > 0.35 ? 'EATING DUST' : v.tow > 0.3 ? 'TOW' : v.surf === PACKED ? 'ON THE LINE' : v.cooling > 0.4 ? 'COOLING' : '';
  document.querySelectorAll('#lights i').forEach((e, i) => e.classList.toggle('on', i < lights));
  el('lights').hidden = mode !== 'lights';
}
function drawSticks() {
  const c = el('sticks').getContext('2d'); c.clearRect(0, 0, innerWidth, innerHeight);
  if (input.last !== 'touch' || !input.touchSeen || auto || halt || mode === 'over') return;
  const s = input.sticks();
  for (const [q, label, hx] of [[s.left, 'STEER + POWER', 0.22], [s.right, 'PULL: BOOST', 0.79]]) {
    c.strokeStyle = 'rgba(255,240,215,.4)'; c.fillStyle = 'rgba(255,176,102,.5)'; c.lineWidth = 2;
    if (q.id !== -1) {
      c.beginPath(); c.roundRect(q.x0 - STICK_R, q.y0 - STICK_R, 2 * STICK_R, 2 * STICK_R, 18); c.stroke();
      c.beginPath(); c.arc(q.x0 + clamp(q.x - q.x0, -STICK_R, STICK_R), q.y0 + clamp(q.y - q.y0, -STICK_R, STICK_R), 24, 0, 7); c.fill();
    } else {
      c.beginPath(); c.arc(innerWidth * hx, innerHeight * 0.74, STICK_R * 0.8, 0, 7); c.stroke();
      c.fillStyle = 'rgba(255,240,215,.85)'; c.font = '600 13px system-ui, sans-serif'; c.textAlign = 'center';
      c.fillText(label, innerWidth * hx, innerHeight * 0.74 + 4);
    }
  }
}

// -------------------------------------------------------------------- loop
let last = 0, paused = false, fps = 60, slowT = 0, shown = 0;
function draw(dt, show = true) {
  const e = tv.on && !tv.at?.chase ? tv.v || player : tv.on ? tv.v : player;
  const fz = -Math.cos(cam.yaw), ahead = tv.on && !tv.at?.chase ? 0 : 22;
  live.update(e.pos.x + Math.sin(cam.yaw) * ahead, e.pos.z + fz * ahead, dt);
  const inside = !tv.on && view === 1; if (tv.on) tvCam(dt); else if (inside) pit.look(camera, player, dt, ctl.pan + input.back * 2.4); else placeCamera(cam, camera, player, dt, ctl.pan + input.back * 2.7);
  pit?.update(player, dt, { place: order().indexOf(player) + 1, of: sleds.length, lap: clamp(player.lap + 1, 1, LAPS), laps: LAPS, sun: sunDeg, to: LEG && `${Math.max(0, KM + player.pos.z / 1000).toFixed(1)} KM` }, inside);
  if (!tv.on) for (const v of sleds) v.ship.gmat.userData.u.uSunC.value.copy(key.color);
  sky.update(camera);
  if (CANYON) { const [, , , planet, moon] = sky.group.children; planet.position.set(-760, 1010, -2050); planet.scale.setScalar(620); moon.position.set(900, 1500, -1500); }
  grains.view(renderer.getContext().drawingBufferHeight, camera.fov);
  grains.update(dt, sleds);
  shipShadows(sleds, ground.u); castFrom(tv.on ? tv.v || player : player); for (const v of sleds) v.ship.gmat.userData.u.uSunV.value.copy(SUN).transformDirection(camera.matrixWorldInverse); veil.update(dt); spray.update(dt);
  if (!show) return;
  const back = camera.matrixWorld.elements[10] < 0;           // its third column points behind it
  ground.update(camera.position, back);
  renderer.info.reset();
  if (!CANYON) { renderer.render(scene, camera); return; }
  dome.material.uniforms.uT.value = ground.u.uT.value += dt; tiles(camera.position.z);
  if (Math.abs(sunDeg - (clouds.deg ?? 99)) > 3) clouds.again(); clouds.deg = Math.abs(sunDeg - (clouds.deg ?? 99)) > 3 ? sunDeg : clouds.deg + (sunDeg - clouds.deg) * Math.min(1, dt * 0.5); clouds.update(dt);
  { const s = canyon.storm(); storm.set(s ? s[0] : 1e6, s ? s[1] : 1e6); const M = canyon.mirrored(camera.position.z - 30); ground.u.uArch.value.forEach((v, i) => { const m = M[i], b = ground.u.uArchB.value[i]; if (m) { v.set(m[0], m[1], m[2], m[3]); b.set(m[4], m[5], m[6], m[7]); } else v.w = 0; }); }
  if (leg) { leg.update(camera.position.z, key.color); leg.showBays(player.pos.z < -(LAPS - 1) * PERIOD - 60, dt); }
  works.update(dt, { camera, back, height: renderer.getContext().drawingBufferHeight, dusk, sun: ground.u.uSunCol.value, lights: mode === 'lights' ? lights : 0, live: mode === 'race', hub: LEG && player.pos.z < -(LAPS - 1) * PERIOD - 60, sign: LEG ? (player.pos.z < -(LAPS - 1) * PERIOD - 60 ? `HUB ${run.hub + 1}` : player.pos.z < -60 ? `${(KM - Math.max(1, player.lap + 1) * PERIOD / 1000).toFixed(1)} KM TO HUB ${run.hub + 1}` : `HUB ${run.hub}`) : mode === 'race' ? (player.lap >= LAPS - 1 ? 'LAST LAP' : `LAP ${player.lap + 1} OF ${LAPS}`) : 'POWDER 2.0' });
  key.intensity += (0.25 + 2.35 * sunAt(player.pos) - key.intensity) * Math.min(1, dt * 9);
  if (mirrorLap !== player.lap) mirror();
  post.render(scene, camera, { fast: tv.on ? 0 : ss(24, 52, player.speed) * 0.8 + (player.red ? 0.4 : 0), rays: 1 });
}
function frame(now) {
  requestAnimationFrame(frame);
  const ms = now - last; last = now;
  if (paused || document.hidden) return;
  const dt = clamp(ms / 1000, 0.001, 0.05);
  input.pollGamepad(); if (halt) return;
  sim(dt); draw(dt); drawSticks(); hud(dt);
  if (ms < 500) fps += (1000 / Math.max(ms, 1) - fps) * 0.04;
  // under 45 a second for two seconds: give up pixels before anything else
  slowT = fps < 45 ? slowT + dt : 0;
  if (slowT > 2 && scale > 0.6 && !params.has('px')) { scale = Math.max(0.6, scale * 0.85); slowT = 0; resize(); }
  if (now - shown > 500) { shown = now; el('fps').textContent = `${fps.toFixed(0)} fps, ${(grains.N / 1000).toFixed(0)}k grains${scale < 1 ? `, ${Math.round(scale * 100)}% pixels` : ''}`; }
}

NUM.forEach((n, i) => {
  const v = new Vehicle({ ...world, height: base, scene }, { isPlayer: !i, accent: PAL.accents[i], number: n, drive: i % 2 ? 'front' : 'rear', env: ENV });
  scene.remove(v.mesh); disposeCraft(v.mesh);                // the lab builds its own machines
  v.terrain = world; v.num = n; sleds.push(v);
});
player = sleds[0];
// ------------------------------------------------------- the machine, the seat
let ride = ORDER.includes(params.get('ride')) ? params.get('ride') : keep('ride') || ORDER[0], view = Number(params.get('view') ?? (keep('view') || 0)), pit = null;
function keep(k, v) { try { if (v === undefined) return localStorage.getItem('powder2-' + k); localStorage.setItem('powder2-' + k, v); } catch { /* a page with no memory still races */ } return null; }
function build(v, i) {
  const kind = i ? ORDER[(ORDER.indexOf(ride) + i) % 3] : ride; v.ship?.dispose(); mount(v, kind, i ? [] : run.parts.map(k => PARTS[k])); mods(v, i ? [] : run.parts);
  v.ship = new Ship(kind, v.num, i, i ? (phone ? 0.42 : 0.6) : 1, i ? 1024 : 2048); v.mesh = v.ship.g; scene.add(v.mesh); v.ship.env(shine ? shine.texture : ENV); v.pose(0.001); v.ship.move(v, 0.001);
  if (!i) pit = new Cockpit(v.ship, Kit, X);
}
sleds.forEach(build);
function setRide(k) { ride = k; keep('ride', k); sleds.forEach(build); }
function setView(n) { view = n; keep('view', n); cam.snap = true; el('cam').textContent = view ? 'Outside' : 'Cockpit'; document.body.classList.toggle('inside', !!view); }
input.onCam = () => { if (!auto) setView(1 - view); }; press(el('cam'), () => setView(1 - view)); setView(view);
input.onStart = () => { if (mode !== 'load' && !el('card').hidden && !halt) play(); };
press(el('q'), () => { const k = Object.keys(TIERS); setTier(k[(k.indexOf(tier) + 1) % 3]); });
press(el('again'), play); if (el('halt')) press(el('halt'), () => pause());

setTier(TIERS[params.get('q')] ? params.get('q') : phone ? 'low' : 'mid');
window.__sprint = {
  THREE, renderer, scene, camera, pause, resume, get halted() { return halt; }, frame, canyon, stream, Ground, leg, run, lost, PARTS, refit, cam, tv, sleds, input, audio, RULE, works, SUN, get post() { return post; }, laps, base, lineX, place, sim, draw, start, play, setTier, setSun, packed, order, wrap, PERIOD,
  get player() { return player; }, FEEL, spray, get pit() { return pit; }, setRide, setView, sunAt, RIDES, ORDER, shadow: key, get live() { return live; }, get grains() { return grains; }, get ground() { return ground; }, get mode() { return mode; }, set mode(m) { mode = m; }, get clock() { return clock; }, get tier() { return tier; }, get sunDeg() { return sunDeg; },
  /** For photographs: this lap's sun, baked and in place. */
  async sunOf(i) { if (CANYON) { await ahead(canyon.at.leg, [i - 1, i, i + 1, i + 2].filter(n => n < canyon.FIRST + canyon.TILES), true); for (const n of [i, i + 1, i - 1]) ground.putTile(stream.has({ leg: canyon.at.leg, loop: !LEG, n })); setSun(HEIGHT[i]); mirrorLap = -1; return; } baking = -1; await bake(i); built = bakes[i]; next = null; ground.setPieces(built); setSun(HEIGHT[i]); mirrorLap = -1; },
  auto(on) { auto = on; }, pause(p) { paused = p; }, hud,
  advance(n, each, dt = 1 / 60, show = true) { for (let i = 0; i < n; i++) { sim(dt); draw(dt, show && i === n - 1); if (each?.(i) === false) break; } },
};
setSun(HEIGHT[0]);
(CANYON ? (travel(run.hub - 1), ahead(run.hub - 1, [0, 1])) : bake(0)).then(() => {
  if (CANYON) { ahead(run.hub - 1, [-1, 2, 3]); tiles(0); } else { built = next; next = null; ground.setPieces(built); }
  mode = 'ready'; start(); auto = true; tv.at = { show: true };
  startCard();
  window.__ready = true;
});
function startCard() {
  const mine = LEG && lost.read()[0];
  card(`<h1>${LEG ? 'Ride to Hub ${FROM + 1} before dark' : CANYON ? 'Five laps of the canyon before dark' : 'Five laps on sand that remembers'}</h1>` +
    '<p>Lean into the turn and hold it. Let go, and it throws you out of the corner.</p>' +
    (mine ? `<p>Your ${mine.num} is still out there, ${(-mine.z / 1000).toFixed(1)} km past Hub ${mine.hub}.</p>` : '<p>The packed line is fast but runs hot. Deep powder cools you. Boost pulls hardest in the red, until it blows.</p>') +
    controls(), LEG ? 'Join the race' : 'Race');
  picks(); aim(el('go'));
}
/** Which machine: three buttons, and the one you pick is the one on the screen. */
function picks() {
  const box = document.createElement('div'); box.id = 'picks'; box.innerHTML = `<div>${ORDER.map(k => `<button type="button" data-k="${k}" aria-pressed="${k === ride}">${RIDES[k].title}</button>`).join('')}</div><p>${FEEL[ride].name}</p>`;
  el('picks')?.remove(); el('card').querySelector('.row').before(box);
  if (box.isConnected && input.last === 'pad') aim(box.querySelector('[aria-pressed=true]'));
  for (const b of box.querySelectorAll('button')) press(b, () => { if (b.dataset.k === ride) return; setRide(b.dataset.k); if (auto) { tv.at = { show: true }; } picks(); });
}
last = performance.now(); requestAnimationFrame(frame);
