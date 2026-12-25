// The sand lab — PLAN.md step 1a. One question: does this sand run on a phone?
//
// The real v12 sled (vehicle.js, untouched) on the new ground, with a second
// one ahead of it, because the chase camera looks where you are going and your
// own groove is behind you: the one you SEE is always somebody else's.
// RUN TEST drives the same line three times, once per quality, and prints
// what this device managed.
import * as THREE from 'three';
import { Vehicle } from '../js/vehicle.js?v=12';
import { makeEnvMap } from '../js/craft.js?v=12';
import { InputManager, STICK_R } from '../js/input.js?v=11';
import { StreakPool } from '../js/streaks.js?v=11';
import { DustPool } from '../js/dust.js?v=11';
import { PAL } from '../js/palette.js?v=11';
import { base, under, pieces, wrap, PERIOD } from './field.js?v=2';
import { LiveSand } from './live.js?v=2';
import { Ground, TIERS } from './ground.js?v=2';
import { PACKED, clamp, makeAir, makeWorld, lineX, drive, place, cut, collide, basis, _f, _r, makeCam, placeCamera, shipShadows, press } from './rig.js?v=1';
import { buildAsync } from './builder.js?v=2';

const el = id => document.getElementById(id);
const params = new URLSearchParams(location.search);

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
const { sky } = makeAir(scene, SUN);
const world = makeWorld(scene), cam = makeCam();
const ENV = makeEnvMap(renderer);
const FOG = { color: PAL.fog, near: 300, far: 900 };
const spray = new StreakPool(scene, FOG, { max: 1800, layer: 1, blur: 0.022, maxLen: 0.10, maxW: 0.010, near: 2, gravity: 11, drag: 1.2, fog: 0.5 });
const dust = new DustPool(scene, FOG, { max: 500, layer: 2, alpha: 0.22, size: 1.1, sizeRand: 1.6, grow: 1.8, growPow: 3.5, cap: 90, near: 5 });
const input = new InputManager();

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

function restart() {
  live.clear();
  player.pos.x = leader.pos.x = 0;
  place(player, 0, 20); place(leader, -26, 22);
  spray.clear(); cam.snap = true;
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
const jolt = (v, k) => { if (v === player) cam.shake = Math.min(1, cam.shake + k); };
const onHit = (v, vn) => { burst(v, Math.min(30, vn * 3)); jolt(v, vn * 0.04); };
const onCut = { land(v, fall) { burst(v, 26); jolt(v, fall * 0.05); } };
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
    collide(v, onHit); cut(v, dt, live, onCut); throwSand(v, dt);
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
  placeCamera(cam, camera, player, dt, ctl.pan);
  sky.update(camera);
  shipShadows(sleds, ground.u);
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
