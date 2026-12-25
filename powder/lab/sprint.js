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
import { makeEnvMap } from '../js/craft.js?v=12';
import { InputManager, STICK_R } from '../js/input.js?v=11';
import { DustPool } from '../js/dust.js?v=11';
import { AudioKit } from '../js/audio.js?v=11';
import { PAL } from '../js/palette.js?v=11';
import { base, under, wrap, canyon, COURSE, PERIOD } from './field.js?v=2';
import { LiveSand } from './live.js?v=2';
import { Ground, TIERS, airUniforms } from './ground.js?v=2';
import { Grains } from './grains.js?v=1';
import { buildAsync, LIGHT } from './builder.js?v=2';
import { PACKED, clamp, ss, makeAir, makeWorld, lineX, drive, place, cut, collide, basis, _f, _r, makeCam, placeCamera, shipShadows, press } from './rig.js?v=1';
import { Works } from './works.js?v=1';
import { Post } from './post.js?v=1';

const CANYON = COURSE === 'canyon';

const phone = matchMedia('(pointer: coarse)').matches;
const el = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
export const LAPS = Number(params.get('laps')) || 5;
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
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, 0.3, 4000);
for (const l of [1, 2, 3]) camera.layers.enable(l);

// ----------------------------------------------------------------- the sun
// One number, its height in degrees, drives every colour in the frame.
const SUN = new THREE.Vector3(), AZ = CANYON ? -0.30 : Math.atan2(-0.30, 0.95);
const HEIGHT = CANYON ? [50, 41, 33, 25, 17, 12] : [11, 8.5, 6.5, 4.6, 2.9, 2.2];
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
  fill.intensity = 0.55 + 0.5 * ss(2, 14, d);
  if (ground) { const U = ground.u; ramp('sun', d, U.uSunCol.value); ramp('sky', d, U.uSkyCol.value); ramp('bounce', d, U.uBounce.value); U.uDusk.value = dusk; }
}

/** How much sun reaches the floor here, from the bake. */
function sunAt(p) {
  const b = Ground.light?.image; if (!b) return 1;
  const i = Math.floor((p.x - LIGHT.x0) / LIGHT.cell), j = Math.floor((wrap(p.z) - LIGHT.z0) / LIGHT.cell); if (i < 0 || j < 0 || i >= b.width || j >= b.height) return 1;
  const q = (j * b.width + i) * 4, m = ground.u.uMix.value; return (b.data[q] * (1 - m) + b.data[q + 2] * m) / 255;
}
// what the chrome shows: the canyon itself, photographed once a lap
let mirrorLap = -1, cube = null, pmrem = null, shine = null;
function mirror() {
  mirrorLap = player.lap;
  cube ||= new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType }); pmrem ||= new THREE.PMREMGenerator(renderer);
  const C = new THREE.CubeCamera(0.5, 3000, cube), z = player.pos.z - 30; C.position.set(canyon.midX(z), base(canyon.midX(z), z) + 3, z);
  for (const c of C.children) for (const l of [1, 3]) c.layers.enable(l);
  const was = sleds.map(v => v.mesh.visible); sleds.forEach(v => { v.mesh.visible = false; }); grains.mesh.visible = false;
  C.update(renderer, scene);
  sleds.forEach((v, i) => { v.mesh.visible = was[i]; }); grains.mesh.visible = true;
  const old = shine; shine = pmrem.fromCubemap(cube.texture); for (const v of sleds) if (v.chrome) { v.chrome.envMap = shine.texture; v.chrome.envMapIntensity = 1; }
  old?.dispose();
}
const ENV = makeEnvMap(renderer), FOG = { color: PAL.fog, near: 300, far: 900 };
// the finest part of the dust, which no grain is small enough to be
const veil = new DustPool(scene, FOG, { max: 420, layer: 2, alpha: 0.10, size: 1.0, sizeRand: 1.4, grow: 2.2, growPow: 3.5, cap: 110, near: 6 });
const input = new InputManager(), audio = new AudioKit(), world = makeWorld(scene), cam = makeCam();

// ----------------------------------------------------------------- quality
const works = CANYON ? new Works(scene) : null;
let post = null;
let ground = null, live = null, grains = null, tier = null, built = null, scale = 1;
function setTier(q) {
  if (q === tier) return;
  tier = q; scale = 1;
  ground?.dispose(); live?.dispose(); grains?.dispose();
  live = world.live = new LiveSand(renderer, TIERS[q].sim, true);
  ground = new Ground(scene, live, SUN, q, { ships: 12, air });
  if (built && !ground.pieces.length) ground.setPieces(built);
  if (CANYON) { post?.dispose(); post = new Post(renderer, q); }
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

/** The next lap's light is baked while this one is still running. */
let baking = -1, next = null, mixed = 0;
const bakes = [];
function bake(i) {
  if (baking === i) return Promise.resolve();
  baking = i;
  const e = HEIGHT[i] * Math.PI / 180;
  const got = b => { bakes[i] = b; b.lap = i; if (baking === i) next = b; };
  if (bakes[i]) { got(bakes[i]); return Promise.resolve(); }
  return buildAsync(CANYON && phone ? 0.75 : 0.5, { x: -Math.sin(AZ) * Math.cos(e), y: Math.sin(e), z: -Math.cos(AZ) * Math.cos(e) }).then(got);
}

// ------------------------------------------------------------------- sleds
const sleds = [], ctl = { steer: 0, throttle: 0, brake: false, overdrive: false, lean: 0, pan: 0 };
const NUM = params.has('solo') ? [51] : [51, 7, 1, 23, 88, 4], PACE = [params.has('solo') ? 90 : 0, 41, 40, 38.5, 37.5, 36], CORNER = [0, 28.5, 28, 27, 26.5, 26];
let player, auto = true, mode = 'load', clock = 0, lights = 0, goAt = 0;
const laps = [], packs = [];
function grid() {
  live.clear(); grains.clear();
  sleds.forEach((v, i) => {
    const slot = v === player ? 5 : i - 1;                  // you start last
    v.pos.x = 0; place(v, 9 + slot * 7.5, 0);
    v.pos.x += slot % 2 ? 2.6 : -2.6; v.pos.y = base(v.pos.x, v.pos.z) + 0.65;
    v.n1 = 0.15; v.heat = 0; v.tripped = false; v.power = v.basePower; v.lap = 0; v.done = 0; v.blown = 0; v.rate = 0; v.dust = v.tow = 0; v.side = 0;
    v.c = v.c || { steer: 0, throttle: 1, brake: false, overdrive: false, lean: 0, pan: 0 };
    v.boosting = false; v.out = false;
  });
  laps.length = packs.length = 0; clock = 0; cam.snap = true; tv.at = null;
  setSun(HEIGHT[0]); mirrorLap = -1; baking = 0; next = null; mixed = 0; if (built && (built.lap !== 0 || ground.u.uMix.value || ground.moved)) { built = bakes[0]; ground.setPieces(built); } ground.moved = false;
}
function start() {
  if (mode === 'load') return;
  grid(); mode = 'lights'; lights = 0; goAt = 5 * 0.55 + 0.5 + Math.random() * 0.8;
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
  v.power = v.basePower * (1 + RULE.tow * v.tow + (red ? RULE.redPull : 0));
  // ground effect: speed pulls the hull down while the sand is near, so a fast
  // sled follows the ground, grips harder, and is on the sand to feel it
  const low = 1 - ss(2.5, 7, v.pos.y - base(v.pos.x, v.pos.z));
  // firm sand seals it: over the packed line it pulls harder still
  const firm = live.at(v.pos.x, v.pos.z, _at).pack > 0.4 ? RULE.seal : 1;
  v.vel.y -= (v.grounded ? RULE.downOn : RULE.down * low) * firm * v.speed * v.speed * dt;
  const wasT = v.tripped;
  v.update(dt, c);
  v.cooling = v.grounded && v.speed > 12 && v.surf !== PACKED ? clamp(v.speed / 30, 0, 1) : 0;
  v.heat = clamp(v.heat + (RULE.dust * v.dust * c.throttle - RULE.cool * v.cooling + (v.surf === PACKED ? RULE.line * c.throttle : 0)) * dt, 0, 1);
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
    jolt(v, fall * 0.05); if (v === player) audio.land?.(fall);
    basis(v);
    _v.copy(v.vel).multiplyScalar(0.55); _v.y = 2 + fall * 0.35;
    return grains.emit(v.pos.x - _f.x * 2, base(v.pos.x, v.pos.z) + 0.1, v.pos.z - _f.z * 2, v.pos.x + _f.x * 2, base(v.pos.x, v.pos.z) + 0.1, v.pos.z + _f.z * 2, _v, 7, 5, 4, vol * 0.5);
  },
};
const onHit = (v, vn) => { jolt(v, vn * 0.04); if (v === player && vn > 4 && !auto) audio.impact(vn); };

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
function sim(dt) {
  if (mode === 'load') return;
  if (mode === 'lights') { clock += dt; const n = Math.min(5, Math.floor(clock / 0.55)); if (n !== lights) { lights = n; audio._tone('square', 420, 420, 0.09, 0.08); } if (clock > goAt) { mode = 'race'; clock = 0; lights = 0; audio._tone('square', 840, 840, 0.3, 0.12); note('GO', 0.8); } }
  else clock += dt;
  if (!auto) input.read(ctl);
  basis(player); wakes();
  sleds.forEach((v, i) => {
    let c = v === player && !auto ? ctl : pilot(v, v === player ? 0 : i, dt);
    if (v.done && v === player && !auto) c = pilot(v, 0, dt);                 // the slowing-down lap
    if (mode === 'lights') { c.overdrive = false; }
    engine(v, c, dt);
    if (mode === 'lights') {
      // held on the grid. Hold the turbine high and it heats: the launch is a choice
      v.vel.x = v.vel.z = 0; v.yawRate = 0; v.yaw *= 0.9;
      if (v !== player || auto) v.n1 = Math.min(v.n1, 0.55 + 0.06 * (i % 3)); else v.heat = Math.min(0.9, v.heat + (v.n1 > 0.7 ? 0.32 * dt : 0));
      v.pos.x = v.gx ?? (v.gx = v.pos.x); v.pos.z = v.gz ?? (v.gz = v.pos.z);
    } else v.gx = v.gz = undefined;
    v.stuck = mode === 'race' && v.speed < 2.5 && c.throttle > 0.3 ? (v.stuck || 0) + dt : 0;
    const lost = CANYON ? Math.abs(v.pos.x - canyon.midX(v.pos.z)) > canyon.halfW(v.pos.z) + 9 : Math.abs(v.pos.x) > 58;
    if (v.stuck > (v === player && !auto ? 1.6 : 0.9) || lost) { v.stuck = 0; const h = v.heat; v.pos.x = 0; place(v, v.pos.z - 4, 14); v.heat = h; if (v === player) cam.snap = true; }
    collide(v, onHit); basis(v); who = v; v.lost = 0; cut(v, dt, live, onCut);
    v.rate += (v.lost / dt - v.rate) * Math.min(1, dt * 3);
    if (v.grounded && v.speed > 10) { v.va = (v.va || 0) + (0.15 + v.rate / FULL) * 13 * dt; while (v.va >= 1) { v.va--; _p.copy(v.pos).addScaledVector(_f, -3.5); _p.y -= 0.4; veil.emit(_p, _f, _r, 0, 0.35); } }
    for (const f of v.mesh.userData.flares) {
      const k = v.red ? 1.5 : 1;
      if (CANYON && !f.hot) { f.hot = true; f.userData.core.material.color.multiplyScalar(5); f.userData.sheath.material.color.multiplyScalar(3); f.userData.glow.material.color.multiplyScalar(2.2); }
      f.scale.z *= 0.42 * k; f.scale.x *= 0.8 * k; f.scale.y *= 0.8 * k;
      f.userData.core.material.opacity *= 0.55; f.userData.sheath.material.opacity *= 0.5; f.userData.glow.material.opacity *= 0.7;
    }
    const lap = Math.floor(-v.pos.z / PERIOD);
    if (mode === 'race' && lap > v.lap) {
      v.lap = lap;
      if (v === player) { const was = laps.reduce((a, b) => a + b, 0); laps.push(clock - was); note(`LAP ${laps.at(-1).toFixed(1)} s${laps.length > 1 ? `, ${(laps.at(-1) - laps.at(-2) >= 0 ? '+' : '') + (laps.at(-1) - laps.at(-2)).toFixed(1)}` : ''}`, 2.2); if (!auto) audio.gate(); }
      if (lap >= LAPS && !v.done) { v.done = clock; if (v === player) finish(); }
    }
  });
  bump();
  // the sun moves in the back half of the lap, and the shade moves with it:
  // the next lap's light is baked by then and is mixed in over the old
  const lp = clamp(Math.floor(-player.pos.z / PERIOD), 0, 4), zp = -player.pos.z - lp * PERIOD;
  if (mode === 'race' && zp > 0) {
    if (zp > 90 && baking <= lp) bake(lp + 1);
    if (next && next.lap === lp + 1) { ground.setNext(next); ground.moved = true; built = next; next = null; mixed = 0; }
    if (zp > 300) setSun(HEIGHT[lp] + (HEIGHT[lp + 1] - HEIGHT[lp]) * ss(330, 610, zp));
    const to = built?.lap > lp ? ss(330, 610, zp) : built?.lap === lp && lp ? 1 : mixed;
    if (to !== mixed) { mixed += clamp(to - mixed, -dt, dt); ground.mix(mixed); }
  }
  if (!auto && mode !== 'over') audio.drive(player.n1, clamp(player.speed / 60, 0, 1), player.grounded ? 1 : 0, Math.abs(player.slip), player.red);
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
  const best = Math.min(...laps), first = laps[0];
  card(`<h1>${pos === 1 ? 'You won' : `Finished ${pos} of 6`}</h1><p>${player.done.toFixed(1)} s. First lap ${first.toFixed(1)}, best ${best.toFixed(1)}.</p>` +
    `<p>${player.blown ? `You blew the turbine ${player.blown === 1 ? 'once' : `${player.blown} times`}.` : 'You never blew the turbine.'}</p>`, 'Race again');
}

// --------------------------------------------------------------- the camera
/** Trackside, as television shows a race: planted, watching them come and go. */
const tv = { on: true, at: null, t: 0, v: null, p: new THREE.Vector3(), l: new THREE.Vector3() };
function tvCam(dt) {
  tv.t += dt;
  const o = order(); if (!tv.v || !sleds.includes(tv.v)) tv.v = o[1] || o[0];
  let v = tv.v || player;
  if (!tv.at || v.pos.z < tv.at.z - 34 || tv.t > 7) {
    v = tv.v = o[Math.min(o.length - 1, 1 + Math.floor(Math.random() * 3))]; tv.t = 0;
    const z = v.pos.z - 46 - Math.random() * 8, zz = wrap(z);
    if (CANYON ? canyon.room(z) < 3 : zz < -20 && zz > -262) tv.at = { z: v.pos.z - 400, chase: true };
    else { const s = Math.random() < 0.5 ? -1 : 1, x = lineX(z) + s * (CANYON ? Math.min(8, canyon.room(z)) : 6 + Math.random() * 3); tv.at = { x, z, y: base(x, z) + 0.9 + Math.random() * 1.3 }; tv.l.copy(v.pos); }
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
  press(el('go'), play);
}
function play() { audio.ensure(); audio.startLoops(); auto = false; tv.on = false; start(); }
function hud(dt) {
  if (noteT > 0 && (noteT -= dt) <= 0) el('note').textContent = '';
  const v = player, on = !auto;
  document.body.classList.toggle('driving', on);
  if (!on) return;
  const o = order(), p = o.indexOf(v);
  el('pos').textContent = p + 1; el('lap').textContent = `lap ${Math.min(LAPS, Math.max(1, v.lap + 1))} of ${LAPS}`;
  el('kph').textContent = Math.round(v.kph);
  const ahead = o[p - 1];
  el('gap').textContent = ahead ? `#${ahead.num} +${((v.pos.z - ahead.pos.z) / Math.max(12, v.speed)).toFixed(1)} s` : 'leading';
  el('hot').style.width = `${v.heat * 100}%`;
  el('heat').dataset.s = v.tripped ? 'blown' : v.red ? 'red' : v.cooling > 0.4 && v.heat > 0.05 ? 'cool' : '';
  el('say').textContent = v.tripped ? 'BLOWN, WAIT' : v.red ? 'REDLINE' : v.dust > 0.35 ? 'EATING DUST' : v.tow > 0.3 ? 'TOW' : v.surf === PACKED ? 'ON THE LINE' : v.cooling > 0.4 ? 'COOLING' : '';
  document.querySelectorAll('#lights i').forEach((e, i) => e.classList.toggle('on', i < lights));
  el('lights').hidden = mode !== 'lights';
}
function drawSticks() {
  const c = el('sticks').getContext('2d'); c.clearRect(0, 0, innerWidth, innerHeight);
  if (!input.touchSeen || auto) return;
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
  if (tv.on) tvCam(dt); else placeCamera(cam, camera, player, dt, ctl.pan);
  sky.update(camera);
  if (CANYON) { const [, , , planet, moon] = sky.group.children; planet.position.set(-760, 1010, -2050); planet.scale.setScalar(620); moon.position.set(900, 1500, -1500); }
  grains.view(renderer.getContext().drawingBufferHeight, camera.fov);
  grains.update(dt, sleds);
  shipShadows(sleds, ground.u); veil.update(dt);
  if (!show) return;
  const back = camera.matrixWorld.elements[10] < 0;           // its third column points behind it
  ground.update(camera.position, back);
  renderer.info.reset();
  if (!CANYON) { renderer.render(scene, camera); return; }
  dome.material.uniforms.uT.value = ground.u.uT.value += dt;
  works.update(dt, { camera, back, height: renderer.getContext().drawingBufferHeight, dusk, sun: ground.u.uSunCol.value, lights: mode === 'lights' ? lights : 0, live: mode === 'race', sign: mode === 'race' ? (player.lap >= LAPS - 1 ? 'LAST LAP' : `LAP ${player.lap + 1} OF ${LAPS}`) : 'POWDER 2.0' });
  key.intensity += (0.25 + 2.35 * sunAt(player.pos) - key.intensity) * Math.min(1, dt * 9);
  if (mirrorLap !== player.lap) mirror();
  post.render(scene, camera, { sun: SUN, fast: tv.on ? 0 : ss(24, 52, player.speed) * 0.8 + (player.red ? 0.4 : 0), rays: 0.42 + 0.3 * dusk });
}
function frame(now) {
  requestAnimationFrame(frame);
  const ms = now - last; last = now;
  if (paused || document.hidden) return;
  const dt = clamp(ms / 1000, 0.001, 0.05);
  input.pollGamepad();
  sim(dt); draw(dt); drawSticks(); hud(dt);
  if (ms < 500) fps += (1000 / Math.max(ms, 1) - fps) * 0.04;
  // under 45 a second for two seconds: give up pixels before anything else
  slowT = fps < 45 ? slowT + dt : 0;
  if (slowT > 2 && scale > 0.6 && !params.has('px')) { scale = Math.max(0.6, scale * 0.85); slowT = 0; resize(); }
  if (now - shown > 500) { shown = now; el('fps').textContent = `${fps.toFixed(0)} fps, ${(grains.N / 1000).toFixed(0)}k grains${scale < 1 ? `, ${Math.round(scale * 100)}% pixels` : ''}`; }
}

const INSIDE = new THREE.MeshBasicMaterial({ color: 0x07060a, side: THREE.BackSide });
NUM.forEach((n, i) => {
  const v = new Vehicle({ ...world, height: base, scene }, { isPlayer: !i, accent: PAL.accents[i], number: n, drive: i % 2 ? 'front' : 'rear', env: ENV });
  v.terrain = world; v.num = n; sleds.push(v);
  // the cans are one sheet of metal: seen from behind you look at its inside, and that is black
  const chrome = []; v.mesh.traverse(m => { if (m.material?.isMeshStandardMaterial) chrome.push(m); });
  for (const m of chrome) { const q = new THREE.Mesh(m.geometry, INSIDE); q.layers.mask = m.layers.mask; m.add(q); v.chrome = m.material; }
});
player = sleds[0];
input.onStart = () => { if (mode !== 'load' && !el('card').hidden) play(); };
press(el('q'), () => { const k = Object.keys(TIERS); setTier(k[(k.indexOf(tier) + 1) % 3]); });
press(el('again'), play);

setTier(TIERS[params.get('q')] ? params.get('q') : phone ? 'low' : 'mid');
window.__sprint = {
  THREE, renderer, scene, camera, cam, tv, sleds, input, audio, RULE, works, SUN, get post() { return post; }, laps, base, lineX, place, sim, draw, start, play, setTier, setSun, packed, order, wrap, PERIOD,
  get player() { return player; }, get live() { return live; }, get grains() { return grains; }, get ground() { return ground; }, get mode() { return mode; }, set mode(m) { mode = m; }, get clock() { return clock; }, get tier() { return tier; }, get sunDeg() { return sunDeg; },
  /** For photographs: this lap's sun, baked and in place. */
  async sunOf(i) { baking = -1; await bake(i); built = bakes[i]; next = null; ground.setPieces(built); setSun(HEIGHT[i]); mirrorLap = -1; },
  auto(on) { auto = on; }, pause(p) { paused = p; }, hud,
  advance(n, each, dt = 1 / 60) { for (let i = 0; i < n; i++) { sim(dt); draw(dt, i === n - 1); if (each?.(i) === false) break; } },
};
setSun(HEIGHT[0]);
bake(0).then(() => {
  built = next; next = null; ground.setPieces(built);
  mode = 'ready'; start(); auto = true;
  card(`<h1>${CANYON ? 'Five laps of the canyon before dark' : 'Five laps on sand that remembers'}</h1>` +
    '<p>Every lap packs the line, so the next one is faster. Behind a rival you get a tow and a turbine full of their dust. Fresh sand off the line cools it.</p>' +
    '<p>Boost pulls hardest past the red mark. Let go before the end, or it blows.</p>' +
    `<p class="keys">${phone ? 'Left thumb steers and gives power. Pull the right thumb down to boost.' : 'WASD or arrows to drive, Space to boost. A controller works too.'}</p>`, 'Race');
  window.__ready = true;
});
last = performance.now(); requestAnimationFrame(frame);
