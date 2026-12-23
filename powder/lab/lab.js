// The sand lab — PLAN.md step 1a. One question: does this sand run on a phone?
//
// The real v12 sled (vehicle.js, untouched) on the new ground, with a second
// one ahead of it, because the chase camera looks where you are going and your
// own groove is behind you: the one you SEE is always somebody else's.
// RUN TEST drives the same line three times, once per quality, and prints
// what this device managed.
import * as THREE from 'three';
import { Vehicle } from '../js/vehicle.js?v=12';
import { SURF, DUNE } from '../js/terrain.js?v=11';
import { makeSky } from '../js/sky.js?v=12';
import { makeEnvMap } from '../js/craft.js?v=12';
import { InputManager, STICK_R } from '../js/input.js?v=11';
import { StreakPool } from '../js/streaks.js?v=11';
import { DustPool } from '../js/dust.js?v=11';
import { PAL } from '../js/palette.js?v=11';
import { base, under, normal, pieces, wrap, tunnelX, barrelX, PERIOD } from './field.js?v=1';
import { LiveSand } from './live.js?v=1';
import { Ground, TIERS, AIR, airUniforms } from './ground.js?v=1';
import { buildAsync } from './builder.js?v=1';

const el = id => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const params = new URLSearchParams(location.search);

// A groove is packed sand: a runner in one sinks less, drags less, holds more.
const PACKED = SURF.push({ name: 'PACKED', mu: 1.12, drag: 1.02, sink: 0.14, shear: 0.05 }) - 1;

// a phone has no console: say what broke on the page
const broke = t => { el('msg').hidden = false; el('msg').innerHTML = '<h1>It broke here</h1><p id="mt"></p><p>Please send a screenshot of this.</p>'; el('mt').textContent = t; };
addEventListener('error', e => broke(`${e.message} (${(e.filename || '').split('/').pop()}:${e.lineno})`));
addEventListener('unhandledrejection', e => broke(String(e.reason?.message || e.reason)));

const canvas = el('game');
canvas.addEventListener('webglcontextlost', () => broke('The graphics chip dropped the page (context lost).'));
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, 1, 0.3, 4000);
camera.layers.enable(1); camera.layers.enable(2); camera.layers.enable(3);      // the ships' own layer, effects, sky

// lower than v12's sun and off to the side, so everything throws a long shadow
const SUN = new THREE.Vector3(0.62, 0.26, -0.74).normalize();
const sky = makeSky(scene, [-SUN.x, -SUN.y, -SUN.z]);
{
  // The far dunes have to melt into the sky, so both ask one function for the
  // colour of the horizon (AIR, ground.js). v12's dome and its far mountains
  // are painted to other colours and would draw a line there.
  const [dome, range] = sky.group.children;
  range.visible = false;
  dome.material = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { uSun: { value: SUN }, ...airUniforms(), uZen: { value: new THREE.Color(PAL.zenith) }, uHigh: { value: new THREE.Color(PAL.skyHigh) }, uMid: { value: new THREE.Color(PAL.skyMid) } },
    vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vD; uniform vec3 uSun, uZen, uHigh, uMid;
      ${AIR}
      void main() {
        vec3 d = normalize(vD); float h = max(d.y, 0.0);
        vec3 c = mix(airAt(d), uMid, smoothstep(0.0, 0.15, h));
        c = mix(c, uHigh, smoothstep(0.10, 0.42, h)); c = mix(c, uZen, smoothstep(0.36, 0.95, h));
        float t = clamp(dot(d, uSun), 0.0, 1.0); float t8 = t * t; t8 *= t8; t8 *= t8;
        c += uFogSun * (0.22 * t8 + 0.9 * pow(t, 220.0));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
{
  // only the ships are lit by these; the sand lights itself
  const key = new THREE.DirectionalLight(0xfff0d8, 2.6); key.position.copy(SUN);
  const fill = new THREE.DirectionalLight(0xffe8dc, 1.1); fill.position.set(-0.3, 0.7, 0.9);
  const hemi = new THREE.HemisphereLight(0x9a7cd0, 0xd8c8c4, 1.1);
  for (const l of [key, fill, hemi]) { l.layers.enable(1); scene.add(l); }
}
const ENV = makeEnvMap(renderer);
const FOG = { color: PAL.fog, near: 300, far: 900 };
const spray = new StreakPool(scene, FOG, { max: 1800, layer: 1, blur: 0.022, maxLen: 0.10, maxW: 0.010, near: 2, gravity: 11, drag: 1.2, fog: 0.5 });
const dust = new DustPool(scene, FOG, { max: 500, layer: 2, alpha: 0.22, size: 1.1, sizeRand: 1.6, grow: 1.8, growPow: 3.5, cap: 90, near: 5 });
const input = new InputManager();

// ---------------------------------------------------------- the ground, as
// the vehicle asks for it: the same five questions v12's terrain.js answers
const _u = {}, _l = {};
const world = {
  scene, live: null, _y: 0,
  height(x, z) { return base(x, z) + (this.live ? this.live.at(x, z, _l).h : 0); },
  groundUnder(x, z, y, out) {
    this._y = y;
    under(x, z, y, _u);
    out.h = _u.h; out.surf = DUNE; out.deck = false; out.piece = _u.piece;
    if (!_u.piece) { this.live.at(x, z, _l); out.h += _l.h; if (_l.pack > 0.4) out.surf = PACKED; }
    return out;
  },
  surfaceAt(x, z) { return this.live.at(x, z, _l).pack > 0.4 && !under(x, z, this._y, _u).piece ? PACKED : DUNE; },
  normalAt(x, z, out) {
    under(x, z, this._y, _u);
    if (_u.piece) return normal(x, _u.h, z, out, 0.9);
    const e = 2;
    return out.set(base(x - e, z) - base(x + e, z), 2 * e, base(x, z - e) - base(x, z + e)).normalize();
  },
  rocksNear(x, z, out) { out.length = 0; return out; },
};

// ----------------------------------------------------------------- quality
let ground = null, live = null, tier = null, built = null;
function setTier(q) {
  if (q === tier) return;
  tier = q;
  ground?.dispose(); live?.dispose();
  live = world.live = new LiveSand(renderer, TIERS[q].sim);
  ground = new Ground(scene, live, SUN, q);
  if (built && !ground.pieces.length) ground.setPieces(built);
  for (const s of sleds) s.track = null;
  for (const b of document.querySelectorAll('[data-q]')) b.setAttribute('aria-pressed', String(b.dataset.q === q));
  resize();
  meter.reset();
}
function resize() {
  const w = innerWidth, h = innerHeight;
  // each tier draws a fixed number of pixels on the short side, never more
  // than the screen has, so two phones' numbers compare
  const want = TIERS[tier || 'low'].short / Math.min(w, h);
  renderer.setPixelRatio(params.has('px') ? Number(params.get('px')) : Math.min(devicePixelRatio || 1, want));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  const s = el('sticks'); s.width = w; s.height = h;
}
addEventListener('resize', resize);

// ------------------------------------------------------------------- sleds
const sleds = [];
let player, leader;
const ctl = { steer: 0, throttle: 0, brake: false, overdrive: false, lean: 0, pan: 0 };
const bot = { steer: 0, throttle: 1, brake: false, overdrive: false, lean: 0, pan: 0 };

/** The line the drivers follow: through the tunnel, inside the wave, and weaving between. */
function lineX(zw) {
  // weave only where it is open; between tunnel and wave, one long sweep
  const z = wrap(zw), open = z > -48 ? ss(-48, 40, z) : 1 - ss(-330, -240, z);
  const k = ss(-160, -120, z);
  const set = k * tunnelX(clamp(z, -120, -46)) + (1 - k) * (barrelX(clamp(z, -242, -158)) + 1.5);
  return set * (1 - open) + open * 6 * Math.sin(zw * 2 * Math.PI / 160);
}
function drive(v, speed, out) {
  // hold the line's own heading half a second on, corrected by how far off it
  // we are, and damped by how fast we are already turning
  const k = (Math.round(v.pos.x / PERIOD) || 0) * PERIOD, z = v.pos.z - v.speed * 0.55, zz = wrap(z);
  const off = lineX(v.pos.z) + k - v.pos.x, slope = (lineX(z - 4) - lineX(z)) / 4;
  const want = Math.atan(slope) + clamp(off * 0.055, -0.4, 0.4);
  const trk = Math.atan2(v.vel.x, -v.vel.z);
  out.steer = clamp(angle(v.yaw * 0.6 + (v.yaw + angle(v.yaw, trk)) * 0.4, want) * 3.4 - v.yawRate * 0.55, -1, 1);
  if (zz < -30 && zz > -250) speed = Math.min(speed, 25);          // walls: a corner speed
  const d = speed - v.speed;
  out.throttle = clamp(0.55 + d * 0.12, 0, 1); out.brake = d < -8;
  out.overdrive = false; out.lean = 0; out.pan = 0;
  return out;
}

function place(v, z, speed) {
  const x = lineX(z) + (Math.round(v.pos.x / PERIOD) || 0) * PERIOD, dx = lineX(z - 2) - lineX(z);
  v.pos.set(x, base(x, z) + 0.65, z);
  v.yaw = Math.atan2(dx, 2); v.pitch = v.roll = v.yawRate = v.pitchRate = v.rollRate = 0;
  v.vel.set(Math.sin(v.yaw) * speed, 0, -Math.cos(v.yaw) * speed);
  v.n1 = 0.6; v.damage = 0; v.hitT = 0; v.airT = 0; v._FLf = v._FLr = 0; v.bankT = 0; v._gLatF = 0;
  for (const p of v.pads) { p.sink = 0; p.gy = null; p.fS = 0; }
  v.track = null; v.odo = 0;
}
function restart() {
  live.clear();
  player.pos.x = leader.pos.x = 0;
  place(player, 0, 20); place(leader, -26, 22);
  spray.clear(); cam.snap = true;
}

// ------------------------------------------------------- cutting the sand
// The groove goes in BEHIND the runner (Flowsnow's rule): cut under it, the
// sled forever arrives on ground it has already stripped. Each pad leaves a
// point as it passes and the point is stamped once the tail has cleared it.
const CLEAR = [7.2, 7.2, 1.4, 1.4];
const _pk = {};
function cut(v, dt) {
  v.odo += v.speed * dt;
  if (!v.track) v.track = v.pads.map(() => ({ q: [], last: null, prev: null }));
  v.pads.forEach((p, i) => {
    const T = v.track[i];
    const on = p.touch && v.grounded && !under(p.wx, p.wz, p.wy, _u).piece;
    const L = T.last;
    if (!on) { if (L) { T.q.push(null); T.last = null; } }
    else if (!L || Math.hypot(p.wx - L.x, p.wz - L.z) > 0.4) {
      if (L && Math.hypot(p.wx - L.x, p.wz - L.z) > 9) T.q.push(null);
      T.last = { x: p.wx, z: p.wz, at: v.odo + CLEAR[i],
        w: 0.46 + Math.min(0.5, Math.abs(v.slip) * 0.04),
        d: Math.min(0.42, 0.04 + p.sink * 0.95),
        // a carve or a slide throws the sand to the outside
        b: clamp(v.slip * 0.10 - v.roll * v.edge * 2.4, -0.5, 0.5) };
      T.q.push(T.last);
    }
    while (T.q.length && (T.q[0] === null || T.q[0].at <= v.odo)) {
      const n = T.q.shift();
      if (n && T.prev) {
        const P = T.prev, mx = (n.x + P.x) / 2, mz = (n.z + P.z) / 2;
        // sand already packed gives less, and that share of the cut never happens
        const k = 1 - 0.88 * live.at(mx, mz, _pk).pack;
        live.groove(P.x, P.z, n.x, n.z, (n.w + P.w) / 2, (n.d + P.d) / 2 * k, (n.b + P.b) / 2, 0.8 * k);
      }
      T.prev = n;
    }
  });
  // a landing: again only once you have left it, or the bowl catches you
  // and throws you, and that landing digs the next one
  if (v.airT > 0) { v.wasAir = v.airT; v.fall = Math.min(v.fall || 0, v.vel.y); }
  else if (v.wasAir) {
    if (v.wasAir > 0.35 && v.fall < -2.5) {
      v.drop = { x: v.pos.x, z: v.pos.z, at: v.odo + 9, d: Math.min(0.6, -v.fall * 0.05) };
      burst(v, 26); if (v === player) cam.shake = Math.min(1, cam.shake - v.fall * 0.05);
    }
    v.wasAir = 0; v.fall = 0;
  }
  if (v.drop && v.odo > v.drop.at) {
    const D = v.drop; v.drop = null;
    if (!under(D.x, D.z, base(D.x, D.z) + 1, _u).piece) live.crater(D.x, D.z, 2.3, D.d);
  }
}

// ------------------------------------------------- the hull against the field
const _n = new THREE.Vector3(), _f = new THREE.Vector3(), _r = new THREE.Vector3();
function basis(v) { const s = Math.sin(v.yaw), c = Math.cos(v.yaw); _f.set(s, 0, -c); _r.set(c, 0, s); }
function collide(v) {
  basis(v);
  for (const [off, r] of [[-3.4, 0.7], [0, 1.25], [3.0, 1.0]]) {
    const x = v.pos.x - _f.x * off, z = v.pos.z - _f.z * off, y = v.pos.y + 0.25;
    const d = pieces(x, y - base(x, z), z);
    if (d >= r) continue;
    normal(x, y, z, _n, 0.35);
    if (_n.y > 0.55) continue;                        // that is ground: the pads have it
    const push = Math.min(r - d, 0.5);
    v.pos.addScaledVector(_n, push);
    const vn = v.vel.dot(_n);
    if (vn < 0) {
      v.vel.addScaledVector(_n, -vn * 1.12);
      v.vel.multiplyScalar(1 - Math.min(0.12, -vn * 0.008));
      v.yawRate += clamp((_n.x * _r.x + _n.z * _r.z) * -Math.sign(off || -1) * vn * -0.05, -0.8, 0.8);
      if (vn < -1.5) { burst(v, Math.min(30, -vn * 3)); if (v === player) cam.shake = Math.min(1, cam.shake - vn * 0.04); }
    }
  }
}

// ------------------------------------------------------------------- spray
const SA = new THREE.Color(0xfff4ea), SB = new THREE.Color(0xc4b0c4), _c = new THREE.Color(), _p = new THREE.Vector3();
function burst(v, n) {
  basis(v);
  for (let i = 0; i < n; i++) {
    _p.set(v.pos.x + (Math.random() - 0.5) * 4, v.pos.y - 0.4, v.pos.z + (Math.random() - 0.5) * 4);
    if (i % 3 === 0) dust.emit(_p, _f, _r, (Math.random() - 0.5) * 10, 0.6);
    grain(_p.x, _p.y, _p.z, v.vel.x * 0.6 + (Math.random() - 0.5) * 12, 2 + Math.random() * 6, v.vel.z * 0.6 + (Math.random() - 0.5) * 12);
  }
}
function grain(x, y, z, vx, vy, vz) {
  _c.copy(SA).lerp(SB, Math.random() * 0.8);
  spray.emit(x, y, z, vx, vy, vz, 0.014 + Math.random() * 0.03, 0.3 + Math.random() * 0.5, _c, 0.4 + Math.random() * 0.45);
}
function throwSand(v, dt) {
  if (!v.grounded || v.speed < 4) return;
  basis(v);
  const loose = v.surf === PACKED ? 0.35 : 1;
  const edge = Math.min(1, v.speed / 20) * v.edge * 1.2, skid = Math.min(1, v.speed / 16) * Math.min(1, Math.abs(v.slip) / 6) * 1.4;
  const tail = v.plane * clamp((v.speed - 14) / 26, 0, 1) * 0.5;
  v.acc = (v.acc || 0) + (edge + skid + tail) * loose * 620 * dt;
  const out = -(Math.sign(v.roll) || 1), sl = Math.sign(v.slip) || 1;
  while (v.acc >= 1) {
    v.acc--;
    const q = Math.random() * (edge + skid + tail);
    let pad, side, up, back;
    if (q < edge) { pad = v.pads[(out > 0 ? 1 : 0) + (Math.random() < 0.6 ? 2 : 0)]; side = out * (5 + Math.random() * 10); up = 1.5 + Math.random() ** 2 * 7; back = 1 + Math.random() * 5; }
    else if (q < edge + skid) { pad = v.pads[(sl > 0 ? 1 : 0) + (Math.random() < 0.5 ? 2 : 0)]; side = sl * (4 + Math.random() * 8); up = 1.5 + Math.random() * 4; back = 1 + Math.random() * 3; }
    else { pad = v.pads[Math.random() < 0.5 ? 2 : 3]; side = (Math.random() - 0.5) * 3; up = 1 + Math.random() * 3.5; back = 3 + Math.random() * 6; }
    grain(pad.wx + (Math.random() - 0.5) * 0.6, pad.wy - pad.gap + 0.08, pad.wz + (Math.random() - 0.5) * 0.6,
      v.vel.x * 0.7 + _r.x * side - _f.x * back, up, v.vel.z * 0.7 + _r.z * side - _f.z * back);
  }
  v.acc2 = (v.acc2 || 0) + (edge + skid + tail + 0.1) * loose * 16 * dt;
  while (v.acc2 >= 1) { v.acc2--; _p.copy(v.pos).addScaledVector(_f, -3.5); _p.y -= 0.4; dust.emit(_p, _f, _r, -sl * skid * 6, 0.3); }
}

// ------------------------------------------------------------------ camera
const cam = { yaw: 0, y: 0, roll: 0, fov: 60, back: 9, pan: 0, shake: 0, snap: true };
/** How far back from the sled the view is clear, looking along `a`. */
function clear(a, L, rise) {
  const v = player, sx = -Math.sin(a), sz = Math.cos(a); let t = 1.5;
  while (t < L) {
    const x = v.pos.x + sx * t, z = v.pos.z + sz * t, d = pieces(x, v.pos.y + 0.9 + rise * t / L - base(x, z), z);
    if (d < 0.45) return t;
    t += Math.max(0.25, d - 0.4);
  }
  return L;
}
const _e = new THREE.Vector3(), _look = new THREE.Vector3();
const angle = (a, b) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };
function placeCamera(dt) {
  const v = player, k = r => cam.snap ? 1 : Math.min(1, r * dt);
  const fwd = v.vel.x * Math.sin(v.yaw) - v.vel.z * Math.cos(v.yaw);
  const travel = v.speed > 6 ? clamp(Math.atan2(v.slip, Math.max(2, fwd)), -0.7, 0.7) : 0;
  cam.yaw += angle(cam.yaw, v.yaw + travel * 0.5) * k(5.5);
  cam.pan += ((ctl.pan || 0) * 1.15 - cam.pan) * k(6);
  cam.back += (8.6 + v.speed * 0.03 + v.sink * 3 - cam.back) * k(2.5);
  // a wall behind the seat: swing to the side that has room, not into the wall
  let a = cam.yaw + cam.pan, turn = 0;
  if (clear(a, cam.back, 1.4) < cam.back) {
    let best = -1;
    for (const o of [0, 0.25, -0.25, 0.5, -0.5, 0.8, -0.8, 1.1, -1.1]) { const c = clear(a + o, cam.back, 1.4) - Math.abs(o) * 1.5; if (c > best) { best = c; turn = o; } }
  }
  cam.dodge = (cam.dodge || 0) + (turn - (cam.dodge || 0)) * k(5);
  a += cam.dodge;
  const fx = Math.sin(a), fz = -Math.cos(a);
  const x = v.pos.x - fx * cam.back, z = v.pos.z - fz * cam.back;
  under(x, z, v.pos.y + 1.5, _u);
  const want = Math.max(_u.h + 1.2, v.pos.y + 2.35 + v.speed * 0.006 + v.sink * 1.2);
  cam.y += (want - cam.y) * k(6);
  _e.set(x, cam.y, z);
  // never inside the sand: walk back from the sled and stop short of a wall
  _p.copy(v.pos); _p.y += 0.9;
  const L = _p.distanceTo(_e); let t = 1.5;
  while (t < L) {
    const q = t / L, px = _p.x + (_e.x - _p.x) * q, py = _p.y + (_e.y - _p.y) * q, pz = _p.z + (_e.z - _p.z) * q;
    const d = pieces(px, py - base(px, pz), pz);
    if (d < 0.45) break;
    t += Math.max(0.25, d - 0.4);
  }
  if (t < L) _e.lerpVectors(_p, _e, t / L);
  camera.position.copy(_e);
  _look.set(v.pos.x + fx * 16, v.pos.y + 0.9, v.pos.z + fz * 16);
  camera.lookAt(_look);
  cam.roll += (clamp(-v.roll * 0.55 - v.slip * 0.003, -0.2, 0.2) - cam.roll) * k(7);
  camera.rotateZ(cam.roll);
  cam.shake = Math.max(0, cam.shake - dt * 1.9);
  if (cam.shake > 0.01) { const s = cam.shake ** 2; camera.position.x += (Math.random() - 0.5) * s; camera.position.y += (Math.random() - 0.5) * s * 0.8; }
  // a phone held upright needs the wider lens or the sled fills it
  const f0 = camera.aspect < 0.8 ? 72 : 60;
  cam.fov += (clamp(f0 + Math.max(0, v.speed - 8) * 0.3, f0, 90) - cam.fov) * k(3.5);
  if (Math.abs(camera.fov - cam.fov) > 0.02) { camera.fov = cam.fov; camera.updateProjectionMatrix(); }
  cam.snap = false;
  camera.updateMatrixWorld();
  sky.update(camera);
}

const _m = new THREE.Matrix4(), _s = new THREE.Matrix4();
function shipShadows() {
  sleds.forEach((v, i) => {
    v.mesh.updateMatrixWorld();
    // hull, then the cans' width: [radii], z of the middle
    [[0.72, 0.62, 4.5, 0], [2.1, 0.5, 1.5, v.drive === 'front' ? -1.6 : 2.9]].forEach(([a, b, c, z], j) => {
      _s.makeTranslation(0, 0.1, z).scale(_n.set(a, b, c));
      ground.u.uShip.value[i * 2 + j].copy(_m.multiplyMatrices(v.mesh.matrixWorld, _s)).invert();
    });
  });
  const mx = (player.pos.x + leader.pos.x) / 2, mz = (player.pos.z + leader.pos.z) / 2;
  ground.u.uShipBox.value.set(mx, mz, Math.min(140, player.pos.distanceTo(leader.pos) / 2 + 26), 1);
}

// ------------------------------------------------------------- measurement
const meter = {
  t: [], cpu: [], on: 0,
  reset() { this.t.length = this.cpu.length = 0; this.on = performance.now() + 700; },
  add(ms, cpu) { if (performance.now() < this.on) return; this.t.push(ms); this.cpu.push(cpu); if (!test && this.t.length > 240) { this.t.shift(); this.cpu.shift(); } },
  read() {
    if (!this.t.length) return null;
    const s = [...this.t].sort((a, b) => a - b), avg = s.reduce((a, b) => a + b, 0) / s.length;
    return { fps: 1000 / avg, p95: s[Math.min(s.length - 1, Math.floor(s.length * 0.95))], cpu: this.cpu.reduce((a, b) => a + b, 0) / this.cpu.length, n: s.length };
  },
};

let auto = params.has('auto'), test = null, tierBefore = null;
const ORDER = ['low', 'mid', 'high'], LAP = Number(params.get('lap')) || 300;
function startTest() {
  tierBefore = tier; auto = true; test = { i: 0, res: [] };
  el('msg').hidden = true;
  tier = null; setTier(ORDER[0]); restart();
}
function stepTest() {
  if (player.pos.z > -LAP) return;
  const c = renderer.getDrawingBufferSize(new THREE.Vector2());
  test.res.push({ q: ORDER[test.i], ...meter.read(), px: `${c.x}x${c.y}`, tris: renderer.info.render.triangles });
  if (++test.i < ORDER.length) { setTier(ORDER[test.i]); restart(); return; }
  const res = test.res; test = null;
  setTier(tierBefore); restart(); toggleAuto(false);
  showResult(res);
}
let gpu = 'unknown';
{ const g = renderer.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); gpu = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)); }
function showResult(res) {
  const line = 'POWDER SAND LAB 1 | ' + res.map(r => `${r.q} ${r.fps.toFixed(0)}fps p95 ${r.p95.toFixed(0)}ms cpu ${r.cpu.toFixed(1)}ms ${r.px}`).join(' | ') + ` | build ${built.ms}ms${built.worker ? '' : ' main'} | ${gpu}`;
  const m = el('msg');
  m.innerHTML = '<h1>This device</h1><table><tr><th>quality</th><th>fps</th><th>slow frames</th><th>pixels</th></tr>' +
    res.map(r => `<tr><td>${r.q}</td><td>${r.fps.toFixed(0)}</td><td>${r.p95.toFixed(0)} ms</td><td>${r.px}</td></tr>`).join('') +
    '</table><p id="ln"></p><div class="row"><button type="button" id="copy">Copy result</button><button type="button" id="close">Drive</button></div>';
  el('ln').innerHTML = '<small></small>'; el('ln').firstChild.textContent = line;
  m.hidden = false;
  window.__result = res;
  press(el('copy'), () => navigator.clipboard?.writeText(line).then(() => { el('copy').textContent = 'Copied'; }, () => { el('copy').textContent = 'Take a screenshot'; }));
  press(el('close'), () => { m.hidden = true; });
}

/** Buttons answer a thumb: input.js cancels every touchstart, which kills click. */
function press(b, fn) {
  let t = 0;
  const go = e => { e.preventDefault(); if (performance.now() - t < 350) return; t = performance.now(); fn(); };
  b.addEventListener('touchend', go, { passive: false });
  b.addEventListener('pointerup', go);
  b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); go(e); } });
}
function toggleAuto(on = !auto) { auto = on; el('auto').setAttribute('aria-pressed', String(auto)); }

// -------------------------------------------------------------------- loop
function sim(dt) {
  if (auto) drive(player, 28, ctl); else input.read(ctl);
  player.update(dt, ctl);
  const gap = player.pos.z - leader.pos.z, push = clamp((26 - gap) * 0.35, -14, 16);
  drive(leader, clamp(Math.max(16, -player.vel.z) + push, 8, 48), bot);
  leader.update(dt, bot);
  if (gap < -30 || gap > 260) { leader.pos.x = player.pos.x; place(leader, player.pos.z - 60, 24); }
  for (const v of sleds) {
    // wedged with the power on: back on the line, rolling
    v.stuck = v.speed < 2.5 && (v === leader || ctl.throttle > 0.3) ? (v.stuck || 0) + dt : 0;
    if (v.stuck > 1.6) { v.stuck = 0; place(v, v.pos.z - 4, 12); }
    collide(v); cut(v, dt); throwSand(v, dt);
    // v12 lights its flames for a bloom pass and a dithered world; drawn
    // straight onto the screen at full resolution they are two white beams
    for (const f of v.mesh.userData.flares) {
      f.scale.z *= 0.42; f.scale.x *= 0.8; f.scale.y *= 0.8;
      f.userData.core.material.opacity *= 0.55; f.userData.sheath.material.opacity *= 0.5; f.userData.glow.material.opacity *= 0.7;
    }
  }
}
function drawSticks() {
  const c = el('sticks').getContext('2d'); c.clearRect(0, 0, innerWidth, innerHeight);
  if (!input.touchSeen || auto) return;
  const s = input.sticks();
  for (const [q, label, hx] of [[s.left, 'STEER + POWER', 0.24], [s.right, 'BOOST', 0.78]]) {
    c.strokeStyle = 'rgba(240,230,210,.45)'; c.fillStyle = 'rgba(143,232,216,.45)'; c.lineWidth = 2;
    if (q.id !== -1) {
      c.beginPath(); c.roundRect(q.x0 - STICK_R, q.y0 - STICK_R, 2 * STICK_R, 2 * STICK_R, 18); c.stroke();
      c.beginPath(); c.arc(q.x0 + clamp(q.x - q.x0, -STICK_R, STICK_R), q.y0 + clamp(q.y - q.y0, -STICK_R, STICK_R), 24, 0, 7); c.fill();
    } else {
      c.beginPath(); c.arc(innerWidth * hx, innerHeight * 0.82, STICK_R * 0.8, 0, 7); c.stroke();
      c.fillStyle = 'rgba(240,230,210,.8)'; c.font = 'bold 13px monospace'; c.textAlign = 'center';
      c.fillText(label, innerWidth * hx, innerHeight * 0.82 + 4);
    }
  }
}
let last = 0, hudT = 0, paused = false;
function draw(dt, show = true) {
  live.update(player.pos.x + Math.sin(cam.yaw) * 22, player.pos.z - Math.cos(cam.yaw) * 22, dt);
  placeCamera(dt);
  shipShadows();
  spray.update(dt, camera, player.vel); dust.update(dt);
  if (!show) return;
  ground.update(camera.position);
  renderer.info.reset();
  renderer.render(scene, camera);
}
function frame(now) {
  requestAnimationFrame(frame);
  const ms = now - last; last = now;
  if (paused) return;
  const t0 = performance.now(), dt = clamp(ms / 1000, 0.001, 0.05);
  input.pollGamepad();
  sim(dt); draw(dt); drawSticks();
  if (ms > 0 && ms < 1000) meter.add(ms, performance.now() - t0);
  if (test) stepTest();
  if (now - hudT > 250) {
    hudT = now;
    const r = meter.read(), z = wrap(player.pos.z);
    el('f').textContent = r ? r.fps.toFixed(0) : '--';
    const c = renderer.getDrawingBufferSize(new THREE.Vector2());
    el('fi').textContent = `${tier}${test ? ' (test)' : ''}, ${c.x}x${c.y}`;
    el('k').textContent = Math.round(player.kph);
    const next = z > -52 ? ['tunnel', z + 52] : z > -162 ? ['wave', z + 162] : ['tunnel', z + 52 + PERIOD];
    el('s').textContent = player.surf === PACKED ? 'in a groove' : z < -52 && z > -118 ? 'in the tunnel' : z < -162 && z > -238 ? 'in the wave' : `${next[0]} ${Math.round(next[1])} m`;
  }
}

renderer.info.autoReset = false;
{
  player = new Vehicle({ ...world, height: base, scene }, { isPlayer: true, accent: PAL.accents[0], number: 1, drive: 'rear', env: ENV });
  leader = new Vehicle({ ...world, height: base, scene }, { accent: PAL.accents[1], number: 7, drive: 'front', env: ENV });
  player.terrain = leader.terrain = world;
  sleds.push(player, leader);
}
for (const b of document.querySelectorAll('[data-q]')) press(b, () => { if (!test) setTier(b.dataset.q); });
press(el('auto'), () => { if (!test) toggleAuto(); });
press(el('back'), () => { if (!test) restart(); });
press(el('test'), () => { if (!test) startTest(); });
toggleAuto(auto);

window.__lab = {
  sim,
  THREE, renderer, scene, camera, cam, world, sleds, player, leader, meter, input, params, get live() { return live; }, get ground() { return ground; },
  get built() { return built; }, base, under, pieces, lineX, place, restart, setTier, startTest, toggleAuto,
  pause(p) { paused = p; },
  /** n steps of the whole thing at 60 a second, without waiting for the clock; draws the last */
  advance(n, each) { for (let i = 0; i < n; i++) { sim(1 / 60); draw(1 / 60, i === n - 1); each?.(i); } },
};

setTier(TIERS[params.get('q')] ? params.get('q') : 'low');
restart();
buildAsync(0.5, { x: SUN.x, y: SUN.y, z: SUN.z }).then(b => {
  built = b;
  ground.setPieces(b);
  el('msg').innerHTML = '<h1>Powder sand lab</h1><p>Drive on real sand: it holds your groove, piles up at the sides and slides when it is too steep. A tunnel comes first, then a breaking wave.</p>' +
    '<p>Left thumb steers and gives power. Right thumb pulled down is boost. On a keyboard: WASD and Space.</p>' +
    '<p>Run test drives by itself for about 40 seconds and shows what this device can hold.</p>' +
    '<div class="row"><button type="button" id="go">Drive</button><button type="button" id="go2">Run test</button></div>';
  press(el('go'), () => { el('msg').hidden = true; restart(); });
  press(el('go2'), startTest);
  window.__ready = true;
});
last = performance.now();
requestAnimationFrame(frame);
