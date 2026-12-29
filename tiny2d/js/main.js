// ── Tiny 2D — main ─────────────────────────────────────────────────────────
// Scene, camera, loop, scoring.
//
// Tiny Wings' momentum surfing on a skateboard, side-on. Hold to press into the
// face of a hill, release at the lip to pop, hold again in the air to dive onto
// the next downslope. Landing tangentially keeps your speed and steps the fever
// multiplier; slamming into an upslope eats it. The sun is going down the whole
// time and distance buys you daylight.
//
// Spun out of the Tiny Hawk design work — Tiny Hawk itself went third-person
// 3D, and this side-on one-button idea was too good to throw away with it.

import { rumble } from '../../hub/rumble.js?v=1';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { AfterimagePass } from 'three/addons/postprocessing/AfterimagePass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { HOURS, HOUR_LEN } from './palette.js?v=5';
import { Terrain } from './terrain.js?v=5';
import { Skater } from './skater.js?v=5';
import { BIRD_LAYER } from './bird.js?v=5';
import { Flock } from './flock.js?v=5';
import { Fx } from './fx.js?v=5';
import { Input } from './input.js?v=5';
import { Audio } from './audio.js?v=5';
import { randomSeed, clamp, lerp } from './rng.js?v=5';
import { tell } from './words.js?v=5';

// ── Tuning ─────────────────────────────────────────────────────────────────
// The view is anchored on its WIDTH, not its height. This is a side-on game
// and the thing you have to see is the next hill: a terrain segment is 31-53
// units long (terrain.js LEN_START/LEN_END), so a view has to hold most of one
// or it is a slope with nothing readable on it. Anchoring on height — which is what this
// did — made the visible width a function of the aspect ratio, so a phone held
// upright got 34 × 0.46 ≈ 16 units across and the screen filled with dark mass.
//
// On a 16:9 desktop these numbers reproduce the old view exactly (34 × 16/9 =
// 60 at a standstill, 50 × 16/9 = 89 flat out). Off 16:9 the height follows
// from the width and is only clamped: never shorter than the old view, never
// so tall that the skater is a speck in a field of sky.
const VIEW_W_MIN   = 50;    // world units across at a standstill
const VIEW_W_MAX   = 74;    // ...and flat out. Endless reads wide on purpose.
const VIEW_H_MIN   = 28;
// 78 is where a 20:9 phone held upright stops being the problem: it buys 36
// units across (one whole terrain segment, and the lip of the next) where the
// old view gave 16. Higher was tried — 92 shows more hill but shrinks the
// skater to a speck against a field of sky, which is the other way to make a
// screen unreadable.
const VIEW_H_MAX   = 70;  // v5: 78 → 70, with a rider nearly twice the size
const CAM_OFF      = new THREE.Vector3(4, 6, 26);
const LIGHT_START  = 32;    // seconds of daylight
const LIGHT_CAP    = 46;
const CHECK_EVERY  = 200;   // metres between daylight refills
const CHECK_BONUS  = 7;
const FEVER_CAP    = 8;
const PHYS_STEP    = 1 / 120;

// ── Renderer / scene ───────────────────────────────────────────────────────
const canvas = document.getElementById('canvas-game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;

const scene = new THREE.Scene();
let zoom = VIEW_W_MIN;   // the width we are asking for
let viewH = VIEW_H_MIN;  // the height that fell out of it — what the sky and
let viewW = VIEW_W_MIN;  // the camera clamp are sized against, and the width
                         // actually granted after the height clamp
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 400);

// Same stack as tinyhawk and hyperdagger: ACES + a composer, with SELECTIVE
// bloom via HDR colour. The bloom threshold stays high so only the lit lip of
// the hill blooms — drop it and the matte ground blooms too, which greys out
// the near-black world the whole look depends on.
const composer = new EffectComposer(renderer);
const afterimage = new AfterimagePass(0.5);
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.7, 0.5, 0.9);
scene.add(camera);   // the sky and sun are camera children
composer.addPass(new RenderPass(scene, camera));
composer.addPass(afterimage);
composer.addPass(bloom);
composer.addPass(new OutputPass());

// Sky: three rows of colour on a plane parented to the camera, rewritten as the
// hours turn.
const skyGeo = new THREE.PlaneGeometry(1, 1, 1, 2);
skyGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(18), 3));
for (const i of [2, 3]) skyGeo.attributes.position.setY(i, -0.04);
const sky = new THREE.Mesh(skyGeo, new THREE.MeshBasicMaterial({ vertexColors: true, depthWrite: false }));
sky.position.z = -120;
sky.renderOrder = -10;
camera.add(sky);

const starGeo = new THREE.BufferGeometry();
{
  const p = new Float32Array(130 * 3);
  for (let i = 0; i < 130; i++) { p[i * 3] = (i * 0.61803) % 1 - 0.5; p[i * 3 + 1] = Math.pow((i * 0.7548) % 1, 0.8) * 0.62 - 0.1; }
  starGeo.setAttribute('position', new THREE.BufferAttribute(p, 3));
}
const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xdff4ff, size: 2 * renderer.getPixelRatio(), sizeAttenuation: false, depthWrite: false }));
stars.position.z = -119.5; stars.renderOrder = -9.5; stars.frustumCulled = false;
camera.add(stars);

const sun = new THREE.Mesh(
  new THREE.CircleGeometry(1, 48),
  new THREE.MeshBasicMaterial({ color: 0xffffff, depthWrite: false })
);
sun.position.z = -119;
sun.renderOrder = -9;
camera.add(sun);

// ── Parallax silhouettes ───────────────────────────────────────────────────
// Same sliding-window trick as the terrain: fixed vertex count, rewritten each
// frame from a cheap sine sum sampled at (local + camX * f). f is how fast the
// layer scrolls relative to the ground, so far layers barely move.
const PL_SAMPLES = 90;
const PL_SPAN = 220;

class ParallaxLayer {
  constructor(color, f, amp, wl, baseY, z, phase) {
    Object.assign(this, { f, amp, wl, baseY, phase });
    const geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(PL_SAMPLES * 2 * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    const idx = [];
    for (let i = 0; i < PL_SAMPLES - 1; i++) {
      const a = i * 2;
      idx.push(a, a + 1, a + 3, a, a + 3, a + 2);
    }
    geo.setIndex(idx);
    this.mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
      color, side: THREE.DoubleSide, depthWrite: false,
    }));
    this.mesh.position.z = z;
    this.mesh.renderOrder = -5 + f;   // far layers draw first
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);
  }

  profile(w) {
    return Math.sin(w / this.wl + this.phase) * this.amp
         + Math.sin(w / (this.wl * 0.41) + this.phase * 2.1) * this.amp * 0.35;
  }

  // camY is where the camera is; trendY is a heavily smoothed version of it.
  // Anchoring to the trend rather than to absolute world height is what lets
  // the scenery survive a world that descends forever: the layers ride the
  // long fall with you, and only your *deviation* from it (a big air, a dive
  // into a trough) parallaxes.
  update(camX, camY, trendY) {
    const step = PL_SPAN / (PL_SAMPLES - 1);
    for (let i = 0; i < PL_SAMPLES; i++) {
      const local = -PL_SPAN / 2 + i * step;
      const y = this.profile(local + camX * this.f);
      const o = i * 6;
      this.pos[o] = local; this.pos[o + 1] = y; this.pos[o + 2] = 0;
      this.pos[o + 3] = local; this.pos[o + 4] = -160; this.pos[o + 5] = 0;
    }
    this.mesh.geometry.attributes.position.needsUpdate = true;
    this.mesh.position.x = camX;
    // The lens looks down a little, so a far hill stands higher in the picture than
    // it is. On a wide, short screen that left no sky for the moon: sit them lower.
    const wide = 1 - clamp((viewH - 28) / 36, 0, 1);
    this.mesh.position.y = trendY + this.baseY + (camY - trendY) * (1 - this.f) - wide * (10 - this.f * 13);
  }
}

// Crests sit at or just above the camera centre and the amplitudes stay small:
// these have to read as a horizon, and every unit of amplitude is a unit of sky
// (and of sunset) painted over.
const layers = [
  new ParallaxLayer(0x000000,  0.16, 4, 58, -10,  -70, 0.6),
  new ParallaxLayer(0x000000,  0.34, 6, 40, -14, -52, 2.3),
  new ParallaxLayer(0x000000, 0.58, 8, 27, -19, -34, 4.1),
];

// ── The hours ──────────────────────────────────────────────────────────────
// Everything that has a colour gets it here, from where along the run you are.
const HOUR_COL = HOURS.map((h) => ({ sky: h.sky.map((c) => new THREE.Color(c)), sun: new THREE.Color(h.sun), hills: h.hills.map((c) => new THREE.Color(c)), top: new THREE.Color(h.top), in: new THREE.Color(h.in), edge: new THREE.Color(...h.edge), stars: h.stars }));
let hourAt = 0, dayT = 0;
const mixC = new THREE.Color();
function paintHour(x) {
  dayT = Math.max(0, x) / HOUR_LEN;
  const i = Math.floor(dayT), a = HOUR_COL[i % 4], b = HOUR_COL[(i + 1) % 4];
  const f = clamp((dayT - i - 0.4) / 0.6, 0, 1), k = f * f * (3 - 2 * f);   // hold, then turn
  hourAt = i % 4 + k;
  const col = skyGeo.attributes.color;
  for (let row = 0; row < 3; row++) { mixC.lerpColors(a.sky[row], b.sky[row], k); col.setXYZ(row * 2, mixC.r, mixC.g, mixC.b); col.setXYZ(row * 2 + 1, mixC.r, mixC.g, mixC.b); }
  col.needsUpdate = true;
  sun.material.color.lerpColors(a.sun, b.sun, k).multiplyScalar(1.15);
  // opaque on purpose: a see-through point draws after the hills and lands on them
  const st = lerp(a.stars, b.stars, k);
  stars.visible = st > 0.12; stars.material.color.lerpColors(a.sky[1], b.sky[1], k).lerp(mixC.set(0xe8f8ff), st);
  layers.forEach((l, n) => l.mesh.material.color.lerpColors(a.hills[n], b.hills[n], k));
  terrain.look.top.lerpColors(a.top, b.top, k); terrain.look.in.lerpColors(a.in, b.in, k); terrain.look.edge.lerpColors(a.edge, b.edge, k);
  terrain.look.deep.lerpColors(a.hills[2], b.hills[2], k).multiplyScalar(0.3);
}

// ── World ──────────────────────────────────────────────────────────────────
let terrain = new Terrain(randomSeed(), scene);
let skater = new Skater(scene, terrain);
let flock = new Flock(scene, terrain);
const fx = new Fx(scene);
const input = new Input(window);
const audio = new Audio();

// ── HUD ────────────────────────────────────────────────────────────────────
const $ = (id) => document.getElementById(id);
const el = {
  dist: $('dist'), speed: $('speed'), score: $('score'), hi: $('hi'),
  lightFill: $('lightFill'), fever: $('fever'), toast: $('toast'),
  menu: $('menu'), over: $('over'), overStats: $('overStats'),
  menuBest: $('menuBest'), sound: $('btnSound'), hud: $('hud'),
};

let state = 'menu', overAt = -1e9;
let score = 0, dist = 0, fever = 1, light = LIGHT_START, nextCheck = CHECK_EVERY;
let peakSpeed = 0, perfects = 0, tricks = 0, bails = 0, oks = 0, hards = 0;
let chain = 0, met = 0, bump = 0;   // clean landings in a row; birds met; the camera's knock
let camX = 0, camY = 0, trendY = 0, seed = 0;

function loadHi() {
  try { return parseInt(localStorage.getItem('tiny2dHi') || '0', 10) || 0; }
  catch (e) { return 0; }
}
function saveHi(v) {
  try { localStorage.setItem('tiny2dHi', String(v)); } catch (e) { /* ignore */ }
}
let hi = loadHi();

let toastT = 0;
function toast(text, color) {
  el.toast.textContent = text;
  el.toast.style.color = color || '#f4f1e8';
  el.toast.style.opacity = '1';
  el.toast.style.transform = 'translate(-50%, 0) scale(1)';
  toastT = 0.9;
}

function updateHud() {
  el.dist.textContent = Math.floor(dist) + 'm';
  el.speed.textContent = Math.round(skater.speed) + ' km/h';
  el.score.textContent = Math.floor(score).toLocaleString();
  el.hi.textContent = hi ? tell('best {n}', { n: hi.toLocaleString() }) : '';
  el.lightFill.style.width = (clamp(light / LIGHT_CAP, 0, 1) * 100).toFixed(1) + '%';
  if (fever > 1) {
    el.fever.style.opacity = '1';
    el.fever.textContent = '×' + fever;
  } else {
    el.fever.style.opacity = '0';
  }
}

// ── Modes ──────────────────────────────────────────────────────────────────
function freshWorld() {
  seed = randomSeed();
  terrain.remove(scene); skater.bird.remove(scene); flock.remove();
  terrain = new Terrain(seed, scene);
  skater = new Skater(scene, terrain);
  flock = new Flock(scene, terrain);
  chain = 0; met = 0; bump = 0;
}

// Nobody is holding the button on the title, so the bird rides by itself: down
// the faces, off the lips, and it never meets anyone, because that is yours.
const ghost = { pressing: false, consumeTrick: () => false };
function ride() {
  const s = skater, t = terrain;
  if (state === 'over') { ghost.pressing = false; return ghost; }
  if (s.air) {
    let fall = 0, y = s.y, x = s.x, v = s.vy;
    while (fall < 2 && y > t.heightAt(x)) { fall += 0.05; v -= 1.7; x += s.vx * 0.05; y += v * 0.05; }
    ghost.pressing = s.airTime > 0.35 && fall < 0.4;
  } else ghost.pressing = t.sample(s.x + Math.max(2, s.speed * 0.1)).m < 0.02 && t.sample(s.x).m < 0;
  return ghost;
}

// ─────────────────────────────────────────────────────────────────
function startEndless() {
  audio.init();
  audio.resume();
  freshWorld();

  score = 0; dist = 0; fever = 1; light = LIGHT_START; nextCheck = CHECK_EVERY;
  peakSpeed = 0; perfects = 0; tricks = 0; bails = 0; oks = 0; hards = 0;
  camX = skater.x; camY = skater.y; trendY = skater.y;
  input.clear();
  input.enabled = true;
  state = 'play';
  el.menu.classList.add('hidden');
  el.over.classList.add('hidden');
  el.hud.classList.remove('hidden');
  updateHud();
}

function gameOver() {
  state = 'over'; overAt = performance.now();
  input.enabled = false;
  audio.speed(0);
  audio.gameOver();
  const s = Math.floor(score);
  if (s > hi) { hi = s; saveHi(hi); }
  el.overStats.innerHTML = `
    <div class="big">${s.toLocaleString()}</div>
    <div class="sub">${tell('{d}m · top {s} km/h', { d: Math.floor(dist), s: Math.round(peakSpeed) })}</div>
    <div class="sub">${tell('{p} perfect · {f} friends · {t} tricks', { p: perfects, f: met, t: tricks })}</div>
    <div class="sub best">${s >= hi ? tell('new best') : tell('best {n}', { n: hi.toLocaleString() })}</div>`;
  el.over.classList.remove('hidden');
  el.hud.classList.add('hidden');
}

// ── What a landing looks like ──────────────────────────────────────────────
// The hills roll, so the little hops between bumps land too: `big` is how much of
// a landing it was, and a hop gets a hop's worth.
const CHAIN_RGB = [[0.5, 1.7, 1.9], [0.5, 2.0, 1.1], [1.7, 1.9, 0.5], [2.1, 1.3, 0.4], [2.2, 0.8, 1.2], [1.5, 0.9, 2.3]];
function cleanLanding(e, perfect) {
  const big = clamp(e.airTime / 0.5 + e.tricks * 0.4, 0.15, 1.3) * (perfect ? 1 : 0.7);
  if (e.airTime < 0.12) return;
  chain++;
  const rgb = CHAIN_RGB[Math.min(chain - 1, CHAIN_RGB.length - 1)], up = 1 + Math.min(chain, 8) * 0.09;
  audio.clean(chain);
  skater.bird.land(big); skater.bird.feel('happy', 0.45 + big * 0.5);
  terrain.strike(skater.x, big * up * 0.9, rgb, 5 + 4 * big);
  fx.burst(skater.x, skater.y, skater.rot, Math.round(10 + 18 * big * up), 13 + 10 * big, rgb);
  fx.ring(skater.x, skater.y, skater.rot, 7 * big * up + 3, rgb);
  if (perfect) fx.ring(skater.x, skater.y, skater.rot, 12 * big * up + 3, rgb, 0.2, 0.75);
  bump = -0.9 * big;
  if (flock.line.length && big > 0.4) { flock.cheer(); score += 15 * flock.line.length * fever; }
}
function badLanding(keep, k) {
  skater.bird.land(1.25); skater.bird.feel('shock', 1);
  if (flock.scatter(keep)) audio.scatter();
  fx.burst(skater.x, skater.y, skater.rot, 16, 13, [0.5, 0.45, 0.5], 0.6);
  terrain.strike(skater.x, 0.5, [0.9, 0.12, 0.1], 5);
  bump = -1.8 * k;
}

// ── Scoring ────────────────────────────────────────────────────────────────
function handleEvents(events) {
  for (const e of events) {
    if (e.type === 'pop') {
      audio.pop(e.power);
    } else if (e.type === 'launch') {
      audio.launch();
    } else if (e.type === 'trickDone') {
      audio.trick();
      skater.bird.feel('happy', 0.5);
      fx.ring(skater.x, skater.y + 3, 0, 8, [1.6, 1.3, 0.5], 1, 0.4);
      fx.burst(skater.x, skater.y + 3, 0, 10, 13, [1.9, 1.5, 0.5], 0.3);
    } else if (e.type === 'land') {
      // Air time and tricks only bank on touchdown — the multiplier is only
      // ever paid for a landing you actually made (design doc §3).
      if (e.quality === 'bail') {
        fever = 1;
        bails++;
        chain = 0;
        light = Math.max(0, light - 3);
        audio.bail();
        badLanding(0, 1.1);
      } else {
        const airPts = Math.floor(e.airTime * 90);
        const trickPts = e.tricks * 250;
        tricks += e.tricks;
        if (e.quality === 'perfect') {
          perfects++;
          fever = Math.min(FEVER_CAP, fever + 1);
          light = Math.min(LIGHT_CAP, light + 0.5);
          score += (120 + airPts + trickPts) * fever;
          cleanLanding(e, true);
        } else if (e.quality === 'ok') {
          oks++;
          score += (30 + airPts + trickPts) * fever;
          cleanLanding(e, false);
        } else {
          hards++;
          fever = Math.max(1, Math.floor(fever / 2));
          score += airPts + trickPts;
          chain = 0;
          audio.landHard();
          badLanding(Math.floor(flock.line.length / 2), 0.7);
        }
      }
    }
  }
}

// ── Loop ───────────────────────────────────────────────────────────────────
// Zoom changes every frame with speed; the drawing-buffer size only changes on
// an actual resize, so they are separate calls.
function applyZoom() {
  const aspect = innerWidth / innerHeight;
  // Ask for `zoom` units across; take the height that implies, clamped. On a
  // tall screen the clamp is what stops the world shrinking to nothing — you
  // get a little less width than asked for rather than a doll's-house view.
  viewH = clamp(zoom / aspect, VIEW_H_MIN, VIEW_H_MAX);
  viewW = viewH * aspect;
  camera.left = -viewW / 2;
  camera.right = viewW / 2;
  camera.top = viewH / 2;
  camera.bottom = -viewH / 2;
  camera.updateProjectionMatrix();
  sky.scale.set(viewW * 1.4, viewH * 1.4, 1);
  stars.scale.set(viewW * 1.1, viewH, 1);
  // The sun is sized against the WIDTH: it was 2.55 units in a 60-wide view, and
  // keeping that proportion is what stops it swelling into a moon that eats half
  // the screen on a tall one (where the height is clamped up, not the width).
  const r = Math.min(viewW * 0.075, viewH * 0.085);
  sun.scale.set(r, r, 1);
  // High enough to clear the far hill crests, which sit near the centre line.
  // It crosses the sky once an hour of the ride and comes up again on the left.
  const u = (dayT + 0.35) % 1;
  sun.position.set(viewW * (u - 0.5) * 1.25, viewH * (0.17 + Math.sin(u * Math.PI) * 0.17), sun.position.z);
}

function resize() {
  // updateStyle must stay ON. With it off, three sizes the drawing buffer to
  // innerWidth × pixelRatio and leaves the element's CSS size alone — and an
  // unstyled canvas lays out at its buffer size in CSS pixels. On any phone
  // (pixelRatio 2) that is a canvas twice the viewport in both directions, so
  // the player sees the top-left quarter of the picture at 2× and the skater,
  // who rides the middle of it, is off the bottom of the screen. dropcabal can
  // pass false because its CSS pins the canvas to 100vw/100vh; this one cannot.
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);
  bloom.setSize(innerWidth, innerHeight);
  applyZoom();
}
addEventListener('resize', resize);

let last = performance.now(), held = false;
function animate(now) {
  requestAnimationFrame(animate);
  const dt = (now - last) / 1000;
  last = now;
  if (!(dt > 0) || held) return;
  tick(Math.min(dt, 1 / 20));   // a tab-switch must not teleport anyone
}

function tick(dt, draw = true) {
  if (state !== 'play') {
    let acc = dt;
    const pad = ride();
    while (acc > 0) {
      const h = Math.min(PHYS_STEP, acc); acc -= h;
      for (const e of skater.update(h, pad)) {
        if (e.type === 'land' && e.airTime > 0.25 && e.quality !== 'hard') { skater.bird.land(0.8); skater.bird.feel('happy', 0.7); terrain.strike(skater.x, 0.7, CHAIN_RGB[0]); fx.burst(skater.x, skater.y, skater.rot, 14, 16, CHAIN_RGB[0]); }
      }
    }
    if (state === 'over') { skater.vx *= Math.pow(0.6, dt); skater.bird.feel('sleep', 1); }
  } else {
    // Substep so a fast descent can never step over a hill.
    let acc = dt, guard = 0;
    const events = [];
    while (acc > 0 && guard++ < 32) {
      const h = Math.min(PHYS_STEP, acc);
      events.push(...skater.update(h, input));
      acc -= h;
    }
    handleEvents(events);

    dist = Math.max(dist, skater.x);
    peakSpeed = Math.max(peakSpeed, skater.speed);
    score += skater.speed * dt * 0.8;   // ground covered, lightly rewarded

    if (dist >= nextCheck) {
      nextCheck += CHECK_EVERY;
      light = Math.min(LIGHT_CAP, light + CHECK_BONUS);
      audio.checkpoint();
      toast('+' + CHECK_BONUS, '#ffd166');
    }

    light -= dt;
    audio.speed(skater.speed);
    if (!skater.air) rumble.bed(input.pressing ? 0.1 : 0, Math.min(0.16, skater.speed * 0.003));      // wheels on the hill; in the air, nothing
    if (light <= 0) { light = 0; gameOver(); }
    updateHud();
  }

  for (const b of flock.update(dt, skater, camX, state === 'play')) {
    met++;
    light = Math.min(LIGHT_CAP, light + 0.4);
    score += 60 * fever;
    audio.meet(flock.line.length);
    skater.bird.feel('happy', 0.6);
    fx.ring(b.x, b.y, 0, 6, [1.7, 1.5, 0.7], 1, 0.4);
    fx.burst(b.x, b.y, 0, 8, 10, [1.8, 1.6, 0.8], 0.28);
  }
  skater.bird.update(dt, skater, skater.pressing);
  fx.update(dt);
  bump *= Math.pow(0.0008, dt);
  terrain.pool.x = skater.x; terrain.pool.k = lerp(terrain.pool.k, Math.min(chain, 8) / 8, 1 - Math.pow(0.05, dt));
  paintHour(Math.max(skater.x, 0));

  {
    // Lead the skater by speed so the next hill is always visible, and damp
    // vertical motion hard — a camera that tracks every bump is unreadable.
    const targetZoom = state !== 'play' ? 40 : lerp(VIEW_W_MIN, VIEW_W_MAX, clamp((skater.speed - 14) / 44, 0, 1));
    zoom = lerp(zoom, targetZoom, 1 - Math.pow(0.2, dt));
    applyZoom();
    // Lead is a fraction of the view, not a fixed distance: 16 units ahead is a
    // quarter of a 60-wide screen and more than half of a 29-wide one, which is
    // what pinned the skater to the left edge on a phone held upright.
    const lead = state !== 'play' ? 1 : clamp(skater.speed * 0.32, 4, 16) * (viewW / VIEW_W_MIN);
    camX = lerp(camX, skater.x + lead, 1 - Math.pow(0.0005, dt));
    camY = lerp(camY, skater.y + 3, 1 - Math.pow(0.15, dt));
    // against the height, not the width — this is how far off centre the
    // skater may drift vertically before the camera drags him back
    camY = clamp(camY, skater.y - viewH * 0.28, skater.y + viewH * 0.34);
  }

  trendY = lerp(trendY, camY, 1 - Math.pow(0.35, dt));

  terrain.update(camX, dt);
  for (const l of layers) l.update(camX, camY, trendY);

  camera.position.set(camX + CAM_OFF.x, camY + CAM_OFF.y + bump, CAM_OFF.z);
  camera.lookAt(camX, camY + bump, 0);

  if (toastT > 0) {
    toastT -= dt;
    const k = clamp(toastT / 0.9, 0, 1);
    el.toast.style.opacity = String(k);
    el.toast.style.transform = `translate(-50%, ${(1 - k) * -18}px) scale(${0.9 + k * 0.25})`;
  }

  // Smear rides speed, as in tinyhawk.
  afterimage.uniforms.damp.value = 0.42 + clamp((skater.speed - 10) / 45, 0, 1) * 0.22;
  if (!draw) return;
  camera.layers.set(0);
  composer.render();
  // The birds go on last and straight to the screen: no bloom, no smear, so the
  // one you are rooting for is sharp at any speed.
  camera.layers.set(BIRD_LAYER);
  renderer.autoClear = false;
  renderer.clearDepth();
  renderer.render(scene, camera);
  renderer.autoClear = true;
}

// ── Shell wiring ───────────────────────────────────────────────────────────
$('btnEndless').addEventListener('click', startEndless);
$('btnAgain').addEventListener('click', startEndless);
$('btnMenu').addEventListener('click', () => {
  state = 'menu';
  freshWorld();
  camX = skater.x; camY = trendY = skater.y;
  input.enabled = false;
  el.over.classList.add('hidden');
  el.menu.classList.remove('hidden');
  el.menuBest.textContent = hi ? tell('best {n}', { n: hi.toLocaleString() }) : '';
});
el.sound.addEventListener('click', () => {
  audio.init();
  audio.setMuted(audio.on);
  el.sound.textContent = tell(audio.on ? '♪ on' : '♪ off');
});
el.sound.textContent = tell(audio.on ? '♪ on' : '♪ off');
el.menuBest.textContent = hi ? tell('best {n}', { n: hi.toLocaleString() }) : '';

rumble.follow(audio, { pop: p => ['lift', 0.6 + (p || 0) * 0.6], trick: 'coin', landHard: 'thud', clean: n => [n > 4 ? 'heavy' : 'hit', 0.5 + Math.min(0.5, n * 0.07)], bail: 'hurt', scatter: 'rattle', meet: 'tap', checkpoint: 'good', gameOver: 'lose' });
rumble.button(el.sound, { css: 'position:fixed;right:12px;bottom:66px;font:inherit;font-size:12px;font-weight:bold;letter-spacing:2px;min-height:44px;padding:8px 14px;border:1px solid #f4f1e8;border-radius:4px;background:transparent;color:#f4f1e8;opacity:.6;cursor:pointer', when: () => state !== 'play' });

addEventListener('keydown', (e) => {
  if (e.code === 'KeyR' && state === 'play') startEndless();
  // the pad's A / cross arrives as Space (hub/padkeys.js), and it could play the game but not start it.
  // A beat after a fall, or the hold you fell with starts the next run.
  const go = e.code === 'Enter' || (e.code === 'Space' && !e.repeat && e.target?.tagName !== 'BUTTON' && performance.now() - overAt > 700);
  if (go && state !== 'play') startEndless();
});

input.enabled = false;
resize();
requestAnimationFrame(animate);

// Console handle, matching __hd / __dc.
window.__t2 = {
  get skater() { return skater; },
  get terrain() { return terrain; },
  audio, input, layers, fx,
  get flock() { return flock; },
  debug: {
    // a held clock for tests and films: hold(true), then step(seconds) at a time
    hold: (v) => { held = v; },
    step: (dt = 1 / 60, draw = true) => tick(dt, draw),
    hour: () => hourAt,
    state: () => state,
    start: startEndless,
    setLight: (v) => { light = v; },
    setFever: (v) => { fever = v; },
    stats: () => ({ score, dist, fever, light, peakSpeed, perfects, oks, hards, tricks, bails, chain, met, flock: flock.line.length }),
  },
};
