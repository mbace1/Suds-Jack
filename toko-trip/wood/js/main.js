// THE WOOD — the frame everything hangs in: renderer, loop, looks, the way in.
// A part that is missing or throws is noted and left out; the rest still opens.
import * as THREE from 'three';
import * as F from './field.js?v=1';
import { createMove } from './move.js?v=1';
import { VRButton } from 'three/addons/webxr/VRButton.js';

const q = new URLSearchParams(location.search), $ = id => document.getElementById(id), root = document.documentElement;
const PARTS = ['light', 'ground', 'trees', 'near', 'winter', 'sound'];
const only = q.get('only') ? q.get('only').split(',') : PARTS;
const windowMode = q.get('window') === '1', still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const errors = [], parts = {};
const breath = () => new Promise(r => setTimeout(r, 0));      // let the loading page draw

// WebGL2 for everyone, chosen before the renderer exists because it cannot be
// swapped after: a headset with WebGPU on starts a session that never draws.
// ?webgpu skips the question; ?multiview is for measuring on a real headset.
const renderer = new THREE.WebGPURenderer({ antialias: true, forceWebGL: !q.has('webgpu'), multiview: q.has('multiview') });
try { await renderer.init(); }
catch (e) { root.classList.add('failed'); $('loadline').textContent = 'this browser could not draw the wood'; throw e; }
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.setPixelRatio(Math.min(devicePixelRatio, matchMedia('(pointer: coarse)').matches ? 1.5 : 2));
renderer.setSize(innerWidth, innerHeight);
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
renderer.xr.setFoveation(1);
renderer.xr.setFramebufferScaleFactor(F.TIER.scale);
renderer.domElement.setAttribute('aria-hidden', 'true');
$('stage').appendChild(renderer.domElement);

const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.05, 220);
scene.add(camera);
let heldFov = false;
function frameUp() {
  camera.aspect = innerWidth / innerHeight;
  // about 104 degrees across on a wide screen; a tall phone takes 75 up and down
  if (!heldFov) camera.fov = Math.min(75, Math.max(56, 2 * Math.atan(Math.tan(52 * Math.PI / 180) / camera.aspect) * 180 / Math.PI));
  camera.updateProjectionMatrix();
}
frameUp();
addEventListener('resize', () => { if (renderer.xr.isPresenting) return; renderer.setSize(innerWidth, innerHeight); frameUp(); });

// ── the two looks ── a straight 0..1 underneath, eased on the way out
const LOOK_S = 12, ease = k => k * k * (3 - 2 * k), unease = v => 0.5 - Math.sin(Math.asin(1 - 2 * v) / 3);
let lookK = 0, lookTo = 0;
function sayLook() {
  root.classList.toggle('night', lookTo === 1);
  $('look').setAttribute('aria-checked', String(lookTo === 1));
}
function setLook(v) { lookK = lookTo = unease(Math.min(1, Math.max(0, v))); F.LOOK.v = v; F.LOOK.u.value = v; sayLook(); }
function toggleLook() { lookTo = lookTo > 0.5 ? 0 : 1; sayLook(); }
function lookUpdate(dt) {
  if (lookK === lookTo) return;
  lookK = lookK < lookTo ? Math.min(lookTo, lookK + dt / LOOK_S) : Math.max(lookTo, lookK - dt / LOOK_S);
  F.LOOK.v = ease(lookK);
}
setLook(q.get('look') === 'night' ? 1 : 0);
F.uWind.value = still ? 0.3 : 1;

const move = createMove({ scene, camera, renderer, still, windowMode, onLook: toggleLook,
  onGesture: () => parts.sound?.start?.(),
  // winter.js stamps the prints itself; here a step only has to be heard
  onStep(x, z) { parts.sound?.footstep?.(F.LOOK.v > 0.5 ? 'snow' : F.rockness(x, z) > 0.5 ? 'moss' : 'leaves'); } });

const ctx = { scene, camera, renderer, rig: camera, audio: null };
const wanted = PARTS.filter(p => only.includes(p));
const files = await Promise.allSettled(wanted.map(p => import(`./${p}.js?v=1`)));
for (let i = 0; i < wanted.length; i++) {
  const p = wanted[i];
  try { if (files[i].reason) throw files[i].reason; parts[p] = await files[i].value.create(ctx) || {}; }
  catch (e) { errors.push(p + ': ' + (e.stack || e)); console.error(p, e); }
  await breath();
}
if (!parts.light) {      // enough to see by when the light is what is missing
  scene.background = new THREE.Color(0x9bb4d0); scene.add(new THREE.HemisphereLight(0xbcd0f0, 0x6a5a3a, 1.2));
  const s = new THREE.DirectionalLight(0xffd9a0, 3); s.position.copy(F.SUN.dir).multiplyScalar(40); scene.add(s);
}

let t = 0, paused = false, last = performance.now(), hidden = false;
function step(dt, frame) {
  t += dt; F.uTime.value = t;
  lookUpdate(dt); F.LOOK.u.value = F.LOOK.v;
  move.update(dt, frame);
  for (const k in parts) parts[k].update?.(dt, t);
}

// ── warm everything while the loading page is still up ── nothing culled and
// nothing hidden, so neither turning round nor nightfall stutters the first
// time. A postage stamp will do: it is the shaders that are wanted.
if (!q.has('only')) {
  const culled = [], shy = [];
  scene.traverse(o => { if (o.frustumCulled) culled.push(o); if (!o.visible && !o.isLight) shy.push(o); });
  for (const o of culled) o.frustumCulled = false;
  for (const o of shy) o.visible = true;
  renderer.setSize(48, 27, false);
  try { await renderer.compileAsync(scene, camera); renderer.render(scene, camera); await breath(); }
  catch (e) { errors.push('warm: ' + (e.stack || e)); console.error(e); }
  for (const o of culled) o.frustumCulled = true;
  for (const o of shy) o.visible = false;
  renderer.setSize(innerWidth, innerHeight);
}

const loop = (now, frame) => {
  const n = performance.now(), dt = Math.min(0.1, (n - last) / 1000); last = n;
  if (paused || hidden) return;
  step(dt, frame || null); renderer.render(scene, camera);
};
renderer.setAnimationLoop(loop);

// Nobody looking: nothing runs. Inside a headset the session says so, not the page.
function rest() {
  const s = renderer.xr.isPresenting ? renderer.xr.getSession() : null;
  const was = hidden; hidden = s ? s.visibilityState === 'hidden' : document.hidden;
  if (hidden !== was) { last = performance.now(); parts.sound?.pause?.(hidden); if (!hidden) stayAwake(); }
}
document.addEventListener('visibilitychange', rest);
renderer.xr.addEventListener('sessionstart', () => { root.classList.add('inside'); parts.sound?.start?.(); renderer.xr.getSession().addEventListener('visibilitychange', rest); rest(); });
renderer.xr.addEventListener('sessionend', () => {
  root.classList.remove('inside'); setTimeout(() => { renderer.setSize(innerWidth, innerHeight); frameUp(); rest(); }, 0);
});

// ── the page ──
// Left open on a desk or a phone, the screen should not go to sleep on it.
let lock = null;
async function stayAwake() { if (windowMode) try { lock = await navigator.wakeLock?.request('screen'); } catch (e) { /* its own rules */ } }
if (windowMode) stayAwake();
else {
  const vr = VRButton.createButton(renderer, { optionalFeatures: ['local-floor', 'hand-tracking'] });
  vr.id = 'XRButton'; $('chrome').appendChild(vr);
  Promise.resolve(navigator.xr?.isSessionSupported('immersive-vr')).then(ok => root.classList.toggle('xr', !!ok), () => {});
  // everything on the page goes quiet when you do
  let quiet = 0;
  const stir = () => { root.classList.remove('quiet'); clearTimeout(quiet); quiet = setTimeout(() => root.classList.add('quiet'), 6000); };
  for (const e of ['pointermove', 'pointerdown', 'focusin']) addEventListener(e, stir);
  stir();
}
addEventListener('keydown', e => { if (e.code === 'KeyL' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) toggleLook(); });
$('look').addEventListener('click', () => { parts.sound?.start?.(); toggleLook(); });

const bare = () => root.classList.add('bare');      // a picture of the wood, not of the page
window.__wood = { THREE, scene, camera, renderer, parts, errors, field: F, move, get t() { return t; },
  pause(v = true) { paused = v; },
  // three updates lights and counters once per browser frame. A picture taken by
  // hand has to say it is a new frame, or night is drawn with the last sun.
  step(dt = 1 / 60, n = 1) { while (n--) step(dt, null); renderer._animation.updateFrame(); renderer.render(scene, camera); },
  look: setLook, toggleLook, lookState: () => ({ v: F.LOOK.v, to: lookTo }),
  view(x, y, z, yaw = 0, pitch = 0, fov = 70) { bare(); heldFov = true; move.hold(x, y, z, yaw, pitch); camera.fov = fov; camera.updateProjectionMatrix(); },
  info() { return { calls: renderer.info.render.drawCalls, tris: renderer.info.render.triangles, geo: renderer.info.memory.geometries, tex: renderer.info.memory.textures }; },
  rest: v => { hidden = v; }, windowMode, still, ready: true };
last = performance.now();
requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('open')));
