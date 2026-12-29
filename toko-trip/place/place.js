// A PLACE — the frame every postcard's place hangs in: renderer, loop, its two
// looks, the way in and the way back. The wood and the cave each hand this their
// own field.js (where the ground is) and a list of parts (everything you see).
// A part that is missing or throws is noted and left out; the rest still opens.
// Opened from a card inside a headset there is no page of its own: travel.js
// lends the cove's renderer and its session, and calls the loop itself.
import * as THREE from 'three';
import { createMove } from './move.js?v=6';
import { createEye } from './eye.js?v=1';
import { stake, rack } from './deck.js?v=4';
import { CLOCK, now, nightAt, noonAt } from './now.js?v=2';
import { turn, turning } from './heaven.js?v=1';
import { createFigures } from './figures.js?v=1';
import { createShut, createWindow, guard, restButtons, keepButton, putBy } from './rest.js?v=1';
import { VRButton } from 'three/addons/webxr/VRButton.js';

// name: for messages. field: the place's field.js. parts: names, in order.
// load(part): imports one. ready: once everything stands; each: every frame.
export async function openPlace({ name, field: F, parts: PARTS, load, onStep, onTap, ready, each, lights, handle, far = 220, card = [-0.62, -0.98] }) {
const host = window.__tripHost || null, off = new AbortController(), signal = off.signal, here = handle.slice(2);
const q = new URLSearchParams(host ? '' : location.search), none = document.createElement('div'), $ = id => host ? none : document.getElementById(id), root = host ? none : document.documentElement;
const only = q.get('only') ? q.get('only').split(',') : PARTS;
const windowMode = q.get('window') === '1', still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const errors = [], parts = {};
const breath = () => new Promise(r => setTimeout(r, 0));      // let the loading page draw

// WebGL2 for everyone, chosen before the renderer exists because it cannot be
// swapped after: a headset with WebGPU on starts a session that never draws.
// ?webgpu skips the question; ?multiview is for measuring on a real headset.
const renderer = host ? host.renderer : new THREE.WebGPURenderer({ antialias: true, forceWebGL: !q.has('webgpu'), multiview: q.has('multiview') });
if (!host) {
try { await renderer.init(); }
catch (e) { root.classList.add('failed'); $('loadline').textContent = 'this browser could not draw ' + name + ''; throw e; }
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.setPixelRatio(Math.min(devicePixelRatio, matchMedia('(pointer: coarse)').matches ? 1.5 : 2));
renderer.setSize(innerWidth, innerHeight);
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
renderer.domElement.setAttribute('aria-hidden', 'true');
$('stage').appendChild(renderer.domElement);
}
const eye = host ? host.eye : createEye(renderer);

const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.05, far);
scene.add(camera);
let heldFov = false;
function frameUp() {
  camera.aspect = innerWidth / innerHeight;
  // about 104 degrees across on a wide screen; a tall phone takes 75 up and down
  if (!heldFov) camera.fov = Math.min(75, Math.max(56, 2 * Math.atan(Math.tan(52 * Math.PI / 180) / camera.aspect) * 180 / Math.PI));
  camera.updateProjectionMatrix();
}
frameUp();
if (!host) addEventListener('resize', () => { if (renderer.xr.isPresenting) return; renderer.setSize(innerWidth, innerHeight); frameUp(); });

// ── the two looks ── a straight 0..1 underneath, eased on the way out
const LOOK_S = 12, ease = k => k * k * (3 - 2 * k), unease = v => 0.5 - Math.sin(Math.asin(1 - 2 * v) / 3);
let lookK = 0, lookTo = 0, byHand = false, asked = 0;
function sayLook() {
  root.classList.toggle('night', lookTo > 0.5);
  $('look').setAttribute('aria-checked', String(lookTo > 0.5));
  const day = F.NOON && $('look').querySelector('.a'); if (day) { day.dataset.was ??= day.textContent; day.textContent = lookTo < -0.5 ? 'midday' : day.dataset.was; }
}
// The hour is the real one until you turn it (L, the button, the grip). `turned` is
// the cove's word that you had already turned the day before you came.
const turned = host?.turned ?? (() => { try { const c = JSON.parse(localStorage.getItem('tokoTrip.comfort') || 'null'); return c?.clock && c.time !== 3 ? 0 : null; } catch (e) { return null; } })();
const real = CLOCK && !q.has('look') && turned === null;
// A place with a midday (NOON in its field.js) has a longer day: -1 is noon, 0
// its own best light, 1 the night. L goes along it and back again.
let way = 1;
function hour(first) { if (!real || byHand) return; const v = nightAt(now(), F.LAT ?? 20); setLook(v > 0 || !F.NOON ? v : -noonAt(now(), F.LAT ?? 20)); }
const hand = () => byHand || !real ? (lookTo > 0.5 ? 1 : -1) : 0;
const both = (v, n) => { F.LOOK.v = v; F.LOOK.u.value = v; if (F.NOON) { F.NOON.v = n; F.NOON.u.value = n; } };
function setLook(v) { v = Math.min(1, Math.max(F.NOON ? -1 : 0, v)); lookK = lookTo = Math.sign(v) * unease(Math.abs(v)); both(Math.max(0, v), Math.max(0, -v)); sayLook(); }
function toggleLook() { byHand = true;
  if (!F.NOON) lookTo = lookTo > 0.5 ? 0 : 1; else if (Math.abs(lookTo) > 0.5) { way = lookTo > 0 ? -1 : 1; lookTo = 0; } else lookTo = way;
  sayLook(); }
function lookUpdate(dt) {
  if ((asked += dt) > 5) { asked = 0; hour(); }
  if (lookK === lookTo) return;
  lookK = lookK < lookTo ? Math.min(lookTo, lookK + dt / LOOK_S) : Math.max(lookTo, lookK - dt / LOOK_S);
  both(ease(Math.max(0, lookK)), ease(Math.max(0, -lookK)));
}
setLook(q.get('look') === 'night' ? 1 : q.get('look') === 'noon' ? -1 : turned ?? 0); hour(true); F.season?.(now(), real); F.winterTick?.(99, real ? 0 : 1);
F.uWind.value = still ? 0.3 : 1;

// ── the ways out ── the cove on a stake by your hand, and all the cards when called
const go = to => { deck?.close(); return host ? host.go(to) : leave(to === 'cove' ? '../' : `../${to}/`); };
const back = windowMode ? null : stake(F, card, () => go('cove')), deck = windowMode ? null : rack(here, go, [{ name: 'lie', say: () => move.lying ? 'SIT UP' : 'LIE BACK', go: () => move.lieBack() }, { name: 'shut', say: () => 'EYES CLOSED', go: () => shutEyes() }]), shut = createShut(camera), shutEyes = () => { parts.sound?.start?.(); shut.close(); };
const cards = windowMode ? [] : [back.userData.card, ...deck.all];
if (!windowMode) scene.add(back, deck.group);
const move = createMove({ field: F, scene, camera, renderer, still, windowMode, cards, hands: host?.hands, signal, onLook: toggleLook, onDeck: (...a) => deck.call(...a), asleep: now => now ? shut.stir() : shut.on || shut.k > 0.4,
  onGesture: () => parts.sound?.start?.(), onStep: (...a) => onStep?.(parts, ...a), onTap: (ray, at) => onTap?.(parts, ray, at) });
// Out of the headset first: a page that goes while its session is still
// running leaves some browsers on a black screen.
async function leave(to) { try { await renderer.xr.getSession()?.end(); } catch (e) { /* already gone */ } location.href = new URL(to, location.href).href; }

const ctx = { scene, camera, renderer, rig: camera, audio: null };
const wanted = PARTS.filter(p => only.includes(p));
const files = await Promise.allSettled(wanted.map(p => load(p)));
for (let i = 0; i < wanted.length; i++) {
  const p = wanted[i];
  try { if (files[i].reason) throw files[i].reason; parts[p] = await files[i].value.create(ctx) || {}; }
  catch (e) { errors.push(p + ': ' + (e.stack || e)); console.error(p, e); }
  host?.progress((i + 1) / wanted.length); await breath();
}
const lines = F.FACE === undefined ? null : createFigures({ scene, R: F.SKY_R ?? 1200 }), _look = new THREE.Vector3();
if (F.FACE !== undefined) turn(now(), F.LAT, F.FACE);
if (!parts.light) lights?.(scene);      // enough to see by when the light is what is missing

let t = 0, paused = false, last = performance.now(), hidden = false;
let sayRest = null;
function step(dt, frame) {
  sayRest?.();
  t += dt; F.uTime.value = t; if (F.FACE !== undefined) turning(F.LAT, F.FACE);
  lookUpdate(dt); F.LOOK.u.value = F.LOOK.v; F.winterTick?.(dt, hand());
  move.update(dt, frame); shut.update(dt); root.classList.toggle('shut', shut.on); deck?.update(dt); back?.userData.look(F.LOOK.v); eye.update(dt, camera);
  each?.(dt, t);
  for (const k in parts) parts[k].update?.(dt, t);
  if (lines) lines.update(dt, { eye: camera, look: move.look(_look), dark: F.LOOK.v, lying: move.lying });
}

const heard = () => parts.sound?.setLevel?.(move.state().comfort.sound ? 1 : 0);      // the slate's word goes here too
heard();
try { ready?.(parts); } catch (e) { errors.push('ready: ' + (e.stack || e)); console.error(e); }

// ── warm everything while the loading page is still up ── nothing culled and
// nothing hidden, so neither turning round nor nightfall stutters the first
// time. A postage stamp will do: it is the shaders that are wanted.
if (!host && !q.has('only')) {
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
  step(dt, frame || null); if (!shut.render(renderer)) renderer.render(scene, camera);
};
if (host) {
  // ── lent ── everything below this is a page's business, and there is none
  let warm = 0, hold = null;
  const strip = () => { const seen = new Set(), drop = t => { if (t && !seen.has(t)) { seen.add(t); (t.renderTarget ?? t).dispose?.(); } };
    scene.traverse(o => { if (o.isLight) o.dispose?.(); o.geometry?.dispose(); for (const m of o.material ? [].concat(o.material) : []) { if (seen.has(m)) continue; seen.add(m); for (const k in m) { const v = m[k]; if (v?.isTexture) drop(v); else if (v?.isNode) v.traverse(n => { if (n.isTextureNode || n.isTexture3DNode) drop(n.value); }); } m.dispose(); } }); };
  const place = { scene, move, parts, errors,
    begin(base) { shut.open(); move.begin(base); last = performance.now(); warm = 0; root.classList.add('inside'); heard(); parts.sound?.start?.(); parts.sound?.pause?.(false); hidden = false; },
    end() { move.finish(); parts.sound?.pause?.(true); },
    dispose() { off.abort(); parts.sound?.close?.(); strip(); },
    gone: dt => move.dim(dt),
    // the first frame draws all there is, seen or not, while it is still dark
    loop(now, frame, dt) {
      if (warm++ === 0) { hold = []; scene.traverse(o => { if (o.frustumCulled) { hold.push([o, 'frustumCulled', true]); o.frustumCulled = false; } if (!o.visible && !o.isLight) { hold.push([o, 'visible', false]); o.visible = true; } }); }
      if (!hidden && !paused) { step(warm < 3 ? 0.001 : dt, frame); if (!shut.render(renderer)) renderer.render(scene, camera); }
      if (hold) { for (const [o, k, v] of hold) o[k] = v; hold = null; }
    } };
  host.built(place);
} else renderer.setAnimationLoop(loop);

// Nobody looking: nothing runs. Inside a headset the session says so, not the page.
function rest() {
  const s = renderer.xr.isPresenting ? renderer.xr.getSession() : null;
  const was = hidden; hidden = s ? s.visibilityState === 'hidden' : document.hidden;
  if (hidden !== was) { last = performance.now(); parts.sound?.pause?.(hidden); if (!hidden) stayAwake(); }
}
if (!host) {
document.addEventListener('visibilitychange', rest);
renderer.xr.addEventListener('sessionstart', () => { root.classList.add('inside'); parts.sound?.start?.(); renderer.xr.getSession().addEventListener('visibilitychange', rest); rest(); });
renderer.xr.addEventListener('sessionend', () => {
  root.classList.remove('inside'); setTimeout(() => { renderer.setSize(innerWidth, innerHeight); frameUp(); rest(); }, 0);
});
}

// ── the page ──
// Left open on a desk or a phone, the screen should not go to sleep on it.
let lock = null;
async function stayAwake() { if (windowMode) try { lock = await navigator.wakeLock?.request('screen'); } catch (e) { /* its own rules */ } }
if (host) { /* the cove's page is under us */ }
else if (windowMode) stayAwake();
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
addEventListener('keydown', e => { if (e.code === 'KeyX' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) shutEyes(); if (e.code === 'KeyP' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) move.deck(); if (e.code === 'KeyL' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) toggleLook(); }, { signal });
let win = null;
if (!host && !windowMode) {      // the same on the page, for a phone or a desk
  win = createWindow({ on() { move.idle(true); back.visible = deck.group.visible = false; deck.close(); }, off() { move.idle(false); back.visible = true; } });
  const at = () => parts.sound?.start?.();
  sayRest = restButtons(document.body, [{ id: 'lie', say: () => move.lying ? 'sit up' : 'lie back', go() { at(); move.lieBack(); } }, { id: 'shut', say: () => 'eyes closed', go: shutEyes }, { id: 'win', say: () => 'window', go() { at(); win.enter(); } }, keepButton]);
  putBy();
  guard(shut, win, signal);
}
$('look').addEventListener('click', () => { parts.sound?.start?.(); toggleLook(); });

const bare = () => root.classList.add('bare');      // a picture of the place, not of the page
window[handle] = window.__place = { THREE, scene, camera, renderer, parts, errors, field: F, move, cards, deck, eye, hosted: !!host, leave, get t() { return t; },
  pause(v = true) { paused = v; },
  // three updates lights and counters once per browser frame. A picture taken by
  // hand has to say it is a new frame, or night is drawn with the last sun.
  step(dt = 1 / 60, n = 1) { while (n--) step(dt, null); renderer._animation.updateFrame(); renderer.render(scene, camera); },
  look(v) { byHand = true; setLook(v); F.winterTick?.(99, 1); }, toggleLook, lines, shut, get win() { return win; }, lookState: () => ({ v: F.LOOK.v, to: lookTo, noon: F.NOON?.v ?? 0, real: real && !byHand }),
  view(x, y, z, yaw = 0, pitch = 0, fov = 70) { bare(); heldFov = true; move.hold(x, y, z, yaw, pitch); camera.fov = fov; camera.updateProjectionMatrix(); },
  info() { return { calls: renderer.info.render.drawCalls, tris: renderer.info.render.triangles, geo: renderer.info.memory.geometries, tex: renderer.info.memory.textures }; },
  rest: v => { hidden = v; }, windowMode, still, ready: true };
last = performance.now();
requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('open')));
}

