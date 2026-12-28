// Flowsnow — boot, the loop, the camera, the hour, the HUD and the three
// states (title / ride / the light goes). Physics lives in physics.js and the
// snow in particles.js, both pure; this file is the only one that touches the
// DOM or the clock.
import * as THREE from 'three';
import { terrain } from './terrain.js?v=5';
import { createRider, stepRider, RUN_LENGTH } from './physics.js?v=4';
import { SnowSim } from './particles.js?v=2';
import { hour } from './palette.js?v=1';
import { makeUniforms, skyMaterial, snowSprayMaterial } from './snowmat.js?v=5';
import { Figure } from './figure.js?v=2';
import { Field, Trail, Shadow } from './world.js?v=5';
import { Input } from './input.js?v=2';
import { Rig, SEAT } from './camera.js?v=2';
import { Audio } from './audio.js?v=2';
import { pickLang, t } from './lang.js?v=3';
import { Lights, Wind } from './lights.js?v=2';

export const VERSION = 10;
const BEST_KEY = 'flowsnow.best';
const STEP = 1 / 120;
const MAX_SNOW = 5000;

const $ = id => document.getElementById(id);
const lang = pickLang(); const L = t(lang);
document.documentElement.lang = lang;

// ---- renderer, scene, camera ----
const canvas = $('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(64, 1, 0.1, 1600);
scene.add(camera);
const u = makeUniforms();
scene.fog = new THREE.FogExp2(0xf3b58c, 0.0062);
const sun = new THREE.DirectionalLight(0xffffff, 2.2); scene.add(sun); scene.add(sun.target);
const hemi = new THREE.HemisphereLight(0x8090c0, 0x9aa0c8, 1.1); scene.add(hemi);
const sky = new THREE.Mesh(new THREE.SphereGeometry(1000, 28, 14), skyMaterial(u));
sky.frustumCulled = false; scene.add(sky);

const field = new Field(scene, u, terrain);
const trail = new Trail(scene, u);
const shadow = new Shadow(scene, u);
const figure = new Figure(scene);
const lights = new Lights(scene, u);
const wind = new Wind(scene);
const rig = new Rig();

// ---- the snow ----
const sim = new SnowSim(MAX_SNOW);
// One instanced quad per flake rather than one Point: a Point can only be a
// round disc, and a round disc at 90 px is a bokeh ball. The quad is stretched
// along the flake's own screen-space velocity, which is what makes thrown snow
// read as thrown. Still one draw call.
const pgeo = new THREE.InstancedBufferGeometry();
pgeo.setAttribute('position', new THREE.Float32BufferAttribute(
  [-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
pgeo.setIndex([0, 1, 2, 0, 2, 3]);
const posAttr = new THREE.InstancedBufferAttribute(sim.pos, 3); posAttr.setUsage(THREE.DynamicDrawUsage);
const velAttr = new THREE.InstancedBufferAttribute(sim.vel, 3); velAttr.setUsage(THREE.DynamicDrawUsage);
const dataArr = new Float32Array(MAX_SNOW * 3);
const dataAttr = new THREE.InstancedBufferAttribute(dataArr, 3); dataAttr.setUsage(THREE.DynamicDrawUsage);
pgeo.setAttribute('iPos', posAttr); pgeo.setAttribute('iVel', velAttr); pgeo.setAttribute('iData', dataAttr);
pgeo.instanceCount = 0;
const points = new THREE.Mesh(pgeo, snowSprayMaterial(u));
points.frustumCulled = false; scene.add(points);
function syncSnow() {
  const n = sim.count;
  for (let i = 0; i < n; i++) {
    dataArr[i * 3] = sim.age[i] / sim.life[i]; dataArr[i * 3 + 1] = sim.size[i]; dataArr[i * 3 + 2] = sim.kind[i];
  }
  posAttr.needsUpdate = true; velAttr.needsUpdate = true; dataAttr.needsUpdate = true;
  pgeo.instanceCount = n;
}

// ---- state ----
const input = new Input(canvas);
const audio = new Audio();
let mode = 'title';
let s = createRider(terrain, terrain.lineX(0), 0);
let time = 0, acc = 0, last = performance.now();
let sprayAcc = 0, hazeAcc = 0, tailAcc = 0, flakeAcc = 0, hudAt = 0, flowMark = 0;
let debugInput = null, noPopUntil = 0;
// the last input the frame read, so the camera can see the glance without
// reading the device a second time (two reads a frame drain the edge-triggered
// jump between them)
let lastInput = { lean: 0, tuck: 0, brake: 0, jump: false, grab: false, back: false };
let best = (() => { try { return Number(localStorage.getItem(BEST_KEY)) || 0; } catch { return 0; } })();

const P = new THREE.Vector3(), D = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const head = new THREE.Vector3(0, 0, -1), camPos = new THREE.Vector3(), look = new THREE.Vector3(), tmp = new THREE.Vector3();

// Snow is thrown FROM the snow. The board rides below the surface in powder,
// so every emitter has to spawn at the surface rather than at the rider — fired
// from the buried board they start inside the mountain, and the sim only lifts
// a particle out once it is already falling.
const surfaceY = (x, z, lift = 0.05) => terrain.height(x, z) + lift;

const events = {
  pop() { audio.pop(); },
  kicker() { sim.burst(24, s.x, surfaceY(s.x, s.z, 0.1), s.z, 0, 0.7, 0.4, 2.5, 0.8, 1.1, 0.8, 1); },
  land(impact, air, spins, grab, trick, bonus) {
    audio.land(impact, air, spins);
    // A landing PUNCHES rather than sweeps, so the crater is wide and shallow
    // where the trench is narrow and deep. It still goes BEHIND the board, and
    // for a sharper reason than the trench does: a crater centred on the rider
    // lowers the ground the rider is standing on, the rider drops into it, and
    // that registers as another landing. Measured, the loop fires 2,320 times
    // in one descent against 32 real ones and takes the run from 168 s to 270 s.
    terrain.pack.cut(s.x, s.z, 0.9 + impact * 0.07, 0.25 + impact * 0.045,
      terrain.natural, 0, 0, Math.sin(s.yaw), -Math.cos(s.yaw));
    const n = Math.round(30 + impact * 7);
    const ly = surfaceY(s.x, s.z);
    sim.burst(n, s.x, ly, s.z, 0, 1, 0, 2.5 + impact * 0.45, 1.0, 1.5, 1.1, 1);
    sim.burst(Math.round(n * 0.6), s.x, ly + 0.05, s.z, 0, 0.8, 0, 3 + impact * 0.5, 0.9, 0.9, 0.5, 0);
    // THE TOAST IS THE WHOLE POINT OF NAMING IT. Until v9 this read
    // `360 · grab · 0.9s` — a receipt for three facts rather than a name for
    // one thing, and `grab` was the same word whichever hand you used, because
    // nothing downstream knew there was more than one. physics.js works the
    // name out now (it is the same string the score is paid on), so this prints
    // what you did and what it was worth, and falls back to the airtime when
    // you did nothing worth calling anything.
    if (air > 0.25) {
      const label = trick || `${air.toFixed(1)}s`;
      toast(bonus > 0 ? `${label} · ${Math.round(bonus)}` : label, 1200);
    }
  },
  dive(sink) {
    audio.tumble();
    sim.burst(190, s.x, surfaceY(s.x, s.z, 0.2), s.z, 0, 1, 0, 4.2, 1.3, 2.0, 1.5, 1);
    toast(L('dive'), 1200);
  },
  tumble(impact) {
    audio.tumble();
    sim.burst(140, s.x, surfaceY(s.x, s.z, 0.2), s.z, 0, 1, 0, 3.5, 1.2, 1.8, 1.4, 1);
    toast(L('fall'), 900);
  },
  done() { finish(); },
};

// ---- the hour: every colour on screen asks the same function ----
function applyHour(p) {
  const h = hour(p);
  u.uSun.value.set(h.sunDir[0], h.sunDir[1], h.sunDir[2]);
  field.setSun(h.sunDir[0], h.sunDir[1], h.sunDir[2]);
  u.uSunCol.value.setRGB(...h.sun); u.uLit.value.setRGB(...h.lit); u.uShade.value.setRGB(...h.shade);
  u.uZenith.value.setRGB(...h.zenith); u.uHorizon.value.setRGB(...h.horizon); u.uFog.value.setRGB(...h.fog);
  u.uFogDensity.value = h.fogDensity;
  scene.fog.color.setRGB(...h.fog); scene.fog.density = h.fogDensity;
  renderer.setClearColor(scene.fog.color);
  sun.color.setRGB(...h.sun); sun.position.set(h.sunDir[0], h.sunDir[1], h.sunDir[2]).multiplyScalar(50).add(camera.position); sun.target.position.copy(camera.position);
  hemi.color.setRGB(...h.zenith).lerp(u.uLit.value, 0.5); hemi.groundColor.setRGB(...h.shade);
}

// ---- HUD ----
const hud = { dist: $('dist'), flow: $('flowFill'), float: $('floatFill'), depth: $('depth'), speed: $('speed'), toast: $('toast'), title: $('title'), done: $('done'), best: $('best') };
let toastTimer = 0;
function toast(text, ms = 1000) {
  hud.toast.textContent = text; hud.toast.style.opacity = '1';
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { hud.toast.style.opacity = '0'; }, ms);
}
function updateHud(now) {
  if (now - hudAt < 90) return;
  hudAt = now;
  hud.dist.textContent = `${Math.round(s.dist)}`;
  hud.flow.style.width = `${Math.round(s.flow * 100)}%`;
  hud.speed.textContent = `${Math.round(s.speed * 3.6)}`;
  hud.depth.textContent = `${lights.taken}`;
  hud.float.style.width = `${Math.round(s.plane * 100)}%`;
}
function setupText() {
  $('tagline').textContent = L('tagline');
  const coarse = matchMedia('(pointer: coarse)').matches;
  $('controls').textContent = coarse ? L('touch') : L('keys');
  $('padline').textContent = L('pad');
  $('press').textContent = L('press');
  $('flowLabel').textContent = L('flow');
  $('floatLabel').textContent = L('float');
  $('depthLabel').textContent = L('lights');
  $('speedLabel').textContent = L('speed');
  $('distLabel').textContent = L('dist');
  $('doneTitle').textContent = L('done');
  $('again').textContent = L('again');
  $('ver').textContent = `v${VERSION}`;
  hud.best.textContent = best ? `${L('best')} ${Math.round(best).toLocaleString()}` : '';
  $('mute').textContent = `${L('mute')} ${audio.muted ? 'off' : 'on'}`;
}

// ---- states ----
function startRun() {
  s = createRider(terrain, terrain.lineX(0), 0);
  s.vz = -9; s.vy = -4;                 // dropped in, not set down
  lights.reset(); shook.clear();
  trail.clear(); sim.count = 0;
  sprayAcc = hazeAcc = 0; flowMark = 0;
  mode = 'play';
  hud.title.hidden = true; hud.done.hidden = true; $('hud').hidden = false;
  noPopUntil = time + 0.5;
  input.clearPending();
  audio.start();
  head.set(0, 0, -1);
  rig.first = true; rig.back = 0; rig.kick = 0; rig.hx = 0; rig.hy = 0; rig.hz = -1;
}
function finish() {
  mode = 'done';
  audio.done();
  const score = Math.round(s.score);
  const isBest = score > best;
  if (isBest) { best = score; try { localStorage.setItem(BEST_KEY, String(best)); } catch { /* ok */ } }
  $('doneScore').textContent = score.toLocaleString();
  $('doneScoreLabel').textContent = isBest ? `${L('score')} · ${L('newBest')}` : L('score');
  $('doneStats').innerHTML = [
    [L('lights'), `${lights.taken}`], [L('top'), `${Math.round(s.speedMax * 3.6)} km/h`],
    [L('air'), `${s.airBest.toFixed(1)} s`],
    // the best TRICK rather than the biggest spin: the name contains the spin
    [L('trick'), s.bestName ? `${s.bestName} · ${Math.round(s.bestTrick)}` : '–'],
    [L('falls'), `${s.tumbles}`],
  ].map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('');
  hud.best.textContent = `${L('best')} ${Math.round(best).toLocaleString()}`;
  hud.done.hidden = false; $('hud').hidden = true;
  input.clearPending();
}
$('again').addEventListener('click', () => startRun());
$('mute').addEventListener('click', () => { audio.start(); audio.setMuted(!audio.muted); $('mute').textContent = `${L('mute')} ${audio.muted ? 'off' : 'on'}`; });
addEventListener('keydown', e => { if (e.code === 'KeyM') { audio.start(); audio.setMuted(!audio.muted); $('mute').textContent = `${L('mute')} ${audio.muted ? 'off' : 'on'}`; } if (e.code === 'KeyR' && mode !== 'title') startRun(); });

// ---- one physics step, and what it throws ----
function physicsStep(inp, dt) {
  // Hands off, the board keeps to the valley floor, so nobody ends up parked in
  // the deep. It does NOT carve the lights for you, and it is gone the moment you lean
  let lean = inp.lean ?? 0;
  if (Math.abs(lean) < 0.08 && s.grounded) {
    const z = s.z - 26; let d = Math.atan2(terrain.lineX(z) - s.x, 26) - s.yaw;
    lean = Math.max(-0.22, Math.min(0.22, d * 0.7));
  }
  stepRider(s, { ...inp, lean }, dt, terrain, events);
  if (mode !== 'play') return;
  lights.step(s, lightEvents);
  brush();
  // spray off the working edge. The board rides BELOW the surface in powder,
  // so the plume has to leave the snow rather than the buried edge — emitted at
  // the board it fired from inside the mountain and was never seen.
  sprayAcc += Math.min(1.5, s.spray) * 1500 * dt;
  let n = Math.floor(sprayAcc); sprayAcc -= n;
  if (n > 0) {
    figure.edgePoint(s, P, D);
    P.y = surfaceY(P.x, P.z);
    sim.burst(n, P.x, P.y, P.z, D.x, D.y, D.z, 1.6 + s.speed * 0.3, 0.55, 0.85, 0.045, 0);
  }
  // the rooster tail: a buried board at speed throws a wall of it up behind
  if (s.grounded && s.sink > 0.12) {
    tailAcc += s.sink * Math.min(1, s.speed / 14) * 150 * dt;
    n = Math.floor(tailAcc); tailAcc -= n;
    if (n > 0) {
      tmp.set(0, 0.1, 0.55).applyQuaternion(figure.root.quaternion).add(figure.root.position);
      tmp.y = surfaceY(tmp.x, tmp.z, 0.06);
      // thrown UP far more than back: the camera sits behind the rider, so a
      // tail aimed straight astern is a tail aimed at the lens, and at speed it
      // filled the frame and hid the run
      D.set(0, 0.96, 0.28).applyQuaternion(figure.root.quaternion).normalize();
      sim.burst(n, tmp.x, tmp.y, tmp.z, D.x, D.y, D.z, 1.2 + s.speed * 0.12, 0.7, 0.9, 0.5, 1);
    }
  }
  // a low haze off the tail at speed
  if (s.grounded) {
    hazeAcc += Math.min(1, s.speed / 24) * 70 * dt * (0.6 + s.spray);
    n = Math.floor(hazeAcc); hazeAcc -= n;
    if (n > 0) {
      tmp.set(0, 0.05, 0.75).applyQuaternion(figure.root.quaternion).add(figure.root.position);
      tmp.y = surfaceY(tmp.x, tmp.z, 0.04);
      D.set(0, 0.22, 0.95).applyQuaternion(figure.root.quaternion).normalize();
      sim.burst(n, tmp.x, tmp.y, tmp.z, D.x, D.y, D.z, 1.0 + s.speed * 0.1, 0.5, 1.2, 0.9, 1);
    }
  }
  if (s.flow >= 0.999 && flowMark < 1) { flowMark = 1; audio.flowUp(); }
  if (s.flow < 0.5) flowMark = 0;
}

// ---- the lanterns ----
const lightEvents = {
  light(note, chain, L) {
    audio.light(note, chain);
    sim.burst(26, L.x, L.y, L.z, 0, 0.6, 0, 3.4, 1.4, 0.8, 0.06, 0);
    s.flow = Math.min(1, s.flow + 0.05);
    s.score += 25 * (1 + s.flow);
    glide(0.55);
  },
  phrase() { audio.phrase(); s.score += 250 * (1 + s.flow); s.flow = Math.min(1, s.flow + 0.12); glide(2.4); rig.kick = 1; },
};
// the string pulls you along: a push the way you are already going, up to a cap
function glide(dv) {
  if (s.speed < 1 || s.speed > 31) return;
  const k = Math.min(31, s.speed + dv) / s.speed;
  s.vx *= k; s.vy *= k; s.vz *= k;
}
// A tree you pass close to drops its snow; one you ride into just slides you by.
const shook = new Set();
function brush() {
  for (const c of terrain.cabins) shove(c.x, c.z, 3.6);
  for (const t of field.near ?? []) {
    const d = Math.hypot(s.x - t.x, s.z - t.z);
    if (d < 0.9) shove(t.x, t.z, 0.9);
    if (d < t.h * 0.27 + 2.2 && !shook.has(t.x)) {
      shook.add(t.x); audio.brush();
      for (let i = 0; i < 4; i++) sim.burst(16, t.x, t.y + t.h * (0.3 + i * 0.17), t.z, 0, 0.2, 0, 1.6, 1.8, 1.3, i % 2 ? 0.07 : 0.6, i % 2 ? 0 : 1);
    }
  }
}
function shove(x, z, r) {
  const dx = s.x - x, dz = s.z - z, d = Math.hypot(dx, dz);
  if (d >= r) return;
  const px = d > 0.01 ? dx / d : 1, pz = d > 0.01 ? dz / d : 0;
  s.x = x + px * r; s.z = z + pz * r;
  const into = s.vx * px + s.vz * pz;
  if (into < 0) { s.vx -= into * px; s.vz -= into * pz; }
}

// ---- the camera ----
function placeCamera(dt) {
  if (mode === 'title') {
    const a = time * 0.18;
    camPos.set(s.x + Math.sin(a) * 8.5, s.y + 2.2 + Math.sin(time * 0.3) * 0.3, s.z + Math.cos(a) * 8.5);
    camPos.y = Math.max(camPos.y, terrain.height(camPos.x, camPos.z) + 1.2);
    camera.position.copy(camPos);
    camera.lookAt(s.x, s.y + 0.9, s.z);
    camera.fov = 52; camera.updateProjectionMatrix();
    return;
  }
  // Everything below this line is the rig's answer, copied on. The decision is
  // in js/camera.js and it is pure, so `core.mjs` can ask where the seat WOULD
  // be — which is the only way to test a camera that is not a screenshot.
  rig.aspect = camera.aspect;
  rig.update(s, terrain, lastInput, dt);
  camera.position.set(rig.px, rig.py, rig.pz);
  camera.lookAt(rig.lx, rig.ly, rig.lz);
  camera.rotateZ(rig.roll);
  camera.fov = rig.fov;
  camera.updateProjectionMatrix();
  // the heading the ambient snow is spread along
  head.set(rig.hx, rig.hy, rig.hz);
}

// ---- ambient snow around the camera ----
function flakes(dt) {
  flakeAcc += 26 * dt;
  let n = Math.floor(flakeAcc); flakeAcc -= n;
  for (let i = 0; i < n; i++) {
    const x = camera.position.x + (sim.rand() - 0.5) * 60 + head.x * 20;
    const z = camera.position.z + (sim.rand() - 0.5) * 60 + head.z * 20;
    const y = camera.position.y + sim.rand() * 14 - 5;
    if (y < terrain.height(x, z) + 0.5) continue;
    sim.emit(x, y, z, 0, -0.4, 0, 7 + sim.rand() * 4, 0.07 + sim.rand() * 0.07, 2);
  }
  sim.wind[0] = Math.sin(time * 0.31) * 1.3; sim.wind[1] = -0.25; sim.wind[2] = 0.6 + Math.sin(time * 0.17) * 0.4;
}

// ---- the loop ----
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  u.uScale.value = renderer.domElement.height * 0.8;
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

let liveTuck = 0;

// ── Toko at the table ──────────────────────────────────────────────────
// The signature in the corner opens the counter over this game rather than
// navigating away to the arcade (toko/js/table.js). Stopping the clock is the
// one thing the table cannot work out for itself. `last` is reset on the way back, or the
// first frame after a conversation carries every second of it.
let tokoHeld = false;
window.__tokoTable = {
  pause() { tokoHeld = true; },
  resume() { tokoHeld = false; last = performance.now(); },
  // the run in this game's words (hub/playlog-auto.js logs it when you leave)
  recap() {
    if (mode === 'play') return [
      `${Math.round(s.time)}S DOWN THE MOUNTAIN, ${Math.round(s.score)} POINTS SO FAR.`,
      `YOUR BEST IS ${Math.round(best)}.`,
    ];
    if (mode === 'done') {
      const score = Math.round(s.score);
      return [
        `THAT RUN SCORED ${score}.`,
        `TOP ${Math.round(s.speedMax * 3.6)} KM/H, ${s.airBest.toFixed(1)}S IN THE AIR, ${s.tumbles} ${s.tumbles === 1 ? 'FALL' : 'FALLS'}.`,
        score >= best && score > 0 ? 'A NEW BEST.' : `YOUR BEST IS ${Math.round(best)}.`,
      ];
    }
    return null;
  },
};

function frame(now) {
  requestAnimationFrame(frame);
  if (tokoHeld) { last = now; return; }
  let dt = Math.min(0.1, (now - last) / 1000); last = now;
  time += dt;
  const inp = debugInput ?? input.read();
  lastInput = inp;
  liveTuck = inp.tuck;
  if (time < noPopUntil) inp.jump = false;
  if (mode === 'title' && (inp.start || inp.any)) startRun();
  else if (mode === 'done' && inp.start) startRun();
  else if (mode === 'play') {
    acc += dt;
    let first = true;
    while (acc >= STEP) {
      physicsStep(first ? inp : { ...inp, jump: false }, STEP);
      first = false; acc -= STEP;
      if (mode !== 'play') { acc = 0; break; }
    }
  }
  advanceWorld(dt, now);
  renderer.render(scene, camera);
}
function advanceWorld(dt, now) {
  sim.step(dt, terrain);
  flakes(dt);
  syncSnow();
  figure.update(s, dt, time, liveTuck);
  if (mode === 'play') trail.add(s, figure.root.quaternion, terrain);
  shadow.update(s, terrain);
  field.update(s.x, s.z);
  lights.update(s, dt, time);
  u.uRider.value.set(s.x, s.y + 0.7, s.z);
  if (mode === 'play') field.refresh(s.x, s.z);
  placeCamera(dt);
  if (mode === 'play') wind.update(s, camera.position); else wind.mesh.visible = false;
  sky.position.copy(camera.position);
  u.uCam.value.copy(camera.position); u.uTime.value = time;
  applyHour(mode === 'title' ? 0 : s.dist / RUN_LENGTH);
  audio.update(s.speed, s.spray, s.flow, !s.grounded, dt);
  updateHud(now ?? performance.now());
}

setupText();
$('hud').hidden = true;
applyHour(0);
field.update(s.x, s.z); field.flush();
figure.update(s, 1 / 60, 0, 0);
requestAnimationFrame(frame);

// ---- the seam the smoke test drives ----
window.__fs = {
  get state() { return s; }, sim, terrain, field, lights, rig, SEAT, version: VERSION,
  mode: () => mode,
  debug: {
    start: startRun,
    end: finish,
    setInput(o) { debugInput = o ? { lean: 0, tuck: 0, brake: 0, jump: false, grab: false, back: false, any: false, start: false, ...o } : null; },
    // advance the game by `seconds` of physics with `inp`, off the wall clock
    step(seconds, inp = {}) {
      const full = { lean: 0, tuck: 0, brake: 0, jump: false, grab: false, back: false, ...inp };
      lastInput = full;
      let first = true;
      for (let t = 0; t < seconds; t += STEP) {
        if (mode !== 'play') break;
        physicsStep(first ? full : { ...full, jump: false }, STEP);
        first = false;
        if (t % (1 / 30) < STEP) advanceWorld(1 / 30);
      }
      advanceWorld(1 / 60);
      if (!this.nodraw) renderer.render(scene, camera);
    },
    hour: applyHour,
    scene, camera, sky,
    render: () => renderer.render(scene, camera),
    hud: () => { hudAt = 0; updateHud(performance.now()); },
    best: () => best,
    calls: () => [renderer.info.render.calls, renderer.info.render.triangles],
    flush: () => field.flush(),
  },
};
