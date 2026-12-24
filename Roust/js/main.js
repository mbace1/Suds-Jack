// The combat lab: one room, one enemy script, three combat versions, and a report.
import * as THREE from 'three';
import { Sim, CAM, dirOf, emptyIntent } from './core/sim.js?v=1';
import { VERSIONS } from './content/versions.js?v=1';
import { WEAPONS } from './content/weapons.js?v=1';
import { WAVES } from './content/enemies.js?v=1';
import { Pen, PAINTS, WHITE, DANGER, hash } from './draw/chalk.js?v=1';
import { drawRonnie, drawEnemy, drawShots, drawRoom } from './draw/figures.js?v=1';
import { Input } from './input.js?v=1';
import { PLAY, sound, unlock } from './audio.js?v=1';

export const BUILD = 'combat lab 1';
const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, STEP = 1 / 120;
const canvas = $('view'), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setClearColor(0x030303); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // paints are authored as screen colours
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, 0.1, 160);
const room = new Pen(scene, 1600, 500), pen = new Pen(scene, 3600, 2600); drawRoom(room); room.end();
const input = new Input(canvas, document.querySelectorAll('#pads button'));

// ---- reports, kept on this device ----
const KEY = 'roustLab1'; let store = { runs: [], order: null };
try { store = { ...store, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* private mode */ }
if (!store.order) store.order = VERSIONS.map(v => v.id).sort(() => Math.random() - 0.5);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* play on without saving */ } }; save();
const share = r => r.meleeKills + r.gunKills ? r.meleeKills / (r.meleeKills + r.gunKills) : 0;

let sim = new Sim('simple', { waves: [[]] }), mode = 'menu', current = null, acc = 0, freeze = 0, last = 0, t = 0, boil = 0, shake = 0, fx = [], splats = [], again = false, message = 0;
sim.waveT = 1e9;

function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, input.touch ? 1.6 : 2)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 78 : 62; camera.updateProjectionMatrix(); const b = renderer.getDrawingBufferSize(new THREE.Vector2()); pen.uni.res.value.copy(b); room.uni.res.value.copy(b); }
addEventListener('resize', resize); resize();

// ---- running a version ----
function start(id, replay = false) {
  unlock(); current = id; again = replay; sim = new Sim(id, { seed: 11 }); fx = []; splats = []; acc = 0; freeze = 0; input.clear(); input.yaw = 0; input.pitch = -0.12; mode = 'play'; input.live = true; input.lock(); show(null); say(VERSIONS.find(v => v.id === id).line, 5); document.activeElement?.blur?.();
  $('swapBtn').hidden = sim.version.weapons.length < 2; hud(true);
}
function pause() { if (mode !== 'play') return; mode = 'pause'; input.live = false; input.clear(); if (document.pointerLockElement) document.exitPointerLock(); show('pause'); }
function resume() { if (mode !== 'pause') return; mode = 'play'; input.live = true; input.lock(); show(null); }
function leave() { mode = 'menu'; input.live = false; input.clear(); if (document.pointerLockElement) document.exitPointerLock(); sim = new Sim('simple', { waves: [[]] }); sim.waveT = 1e9; menu(); show('menu'); }
function finish() {
  mode = 'over'; input.live = false; input.clear(); if (document.pointerLockElement) document.exitPointerLock();
  const s = sim.stats, r = { ...s, time: +s.time.toFixed(1), moving: +(s.moving / s.time).toFixed(2), wave: Math.min(sim.wave + 1, WAVES.length), replay: again, joy: 0, build: BUILD, at: Date.now(), control: input.touch ? 'touch' : input.padOn ? 'pad' : 'mouse' };
  delete r.waves; store.runs.push(r); store.runs = store.runs.slice(-200); save();
  $('overTitle').textContent = s.won ? 'Room cleared' : 'Rubbed out'; $('overLine').textContent = `${sim.version.name}: ${s.won ? 'all six waves' : `reached wave ${r.wave} of ${WAVES.length}`} in ${Math.round(r.time)} seconds.`;
  $('facts').innerHTML = [['Melee kills', `${Math.round(share(s) * 100)}%`], ['Finishes', s.finishes], ['Hits taken', s.hits], ['Time moving', `${Math.round(r.moving * 100)}%`], ['Late dodges', s.dashDodges], ...(s.weaponTime.blade ? [['Throwbacks', s.parries]] : [])].map(([a, b]) => `<div><b>${b}</b>${a}</div>`).join('');
  document.querySelectorAll('#joy button').forEach(b => b.setAttribute('aria-pressed', 'false'));
  const next = nextVersion(); $('nextBtn').textContent = `Next version: ${VERSIONS.find(v => v.id === next).name}`; $('nextBtn').dataset.v = next; setTimeout(() => { if (mode === 'over') show('over'); }, 700);
}
function nextVersion() { const n = id => store.runs.filter(r => r.version === id).length, o = store.order.filter(id => id !== current); return o.sort((a, b) => n(a) - n(b))[0]; }

// ---- screens ----
function show(id) { for (const s of ['menu', 'pause', 'over']) $(s).hidden = s !== id; $('hud').hidden = !!id; $('pads').hidden = !!id || !input.touch; if (id) $(id).querySelector('.main')?.focus({ preventScroll: true }); }
function menu() {
  $('versions').innerHTML = VERSIONS.map(v => { const n = store.runs.filter(r => r.version === v.id).length; return `<button data-v="${v.id}"><strong>${v.name}</strong><span>${v.line}</span><small>${n ? `${n} ${n === 1 ? 'run' : 'runs'} so far` : 'Not tried yet'}</small></button>`; }).join('');
  $('results').innerHTML = store.runs.length ? `<table><thead><tr><th></th>${VERSIONS.map(v => `<th>${v.name}</th>`).join('')}</tr></thead><tbody>${[['Runs', r => r.length], ['Replayed by choice', r => r.filter(x => x.replay).length], ['Fun, out of 5', r => { const j = r.filter(x => x.joy); return j.length ? (j.reduce((a, x) => a + x.joy, 0) / j.length).toFixed(1) : '–'; }], ['Rooms cleared', r => r.filter(x => x.won).length], ['Melee kills', r => r.length ? `${Math.round(r.reduce((a, x) => a + share(x), 0) / r.length * 100)}%` : '–'], ['Hits per run', r => r.length ? (r.reduce((a, x) => a + x.hits, 0) / r.length).toFixed(1) : '–'], ['Time moving', r => r.length ? `${Math.round(r.reduce((a, x) => a + x.moving, 0) / r.length * 100)}%` : '–']].map(([n, f]) => `<tr><th>${n}</th>${VERSIONS.map(v => `<td>${f(store.runs.filter(r => r.version === v.id))}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '<p>Results appear here after the first run.</p>';
  $('copy').hidden = !store.runs.length; $('goBtn').textContent = store.runs.length ? 'Play the next version' : 'Start testing';
}
$('versions').addEventListener('click', e => { const b = e.target.closest('button'); if (b) start(b.dataset.v); });
$('goBtn').addEventListener('click', () => { current = null; start(nextVersion()); });
$('resumeBtn').addEventListener('click', resume); $('restartBtn').addEventListener('click', () => start(current)); for (const b of document.querySelectorAll('.toMenu')) b.addEventListener('click', leave);
$('againBtn').addEventListener('click', () => start(current, true)); $('nextBtn').addEventListener('click', e => start(e.currentTarget.dataset.v));
$('pauseBtn').addEventListener('click', pause);
$('joy').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; store.runs.at(-1).joy = +b.dataset.n; save(); for (const x of $('joy').children) x.setAttribute('aria-pressed', String(x === b)); });
$('invert').addEventListener('click', e => { input.invert = !input.invert; e.currentTarget.setAttribute('aria-pressed', input.invert); }); $('mute').addEventListener('click', e => { sound.on = !sound.on; e.currentTarget.setAttribute('aria-pressed', sound.on); });
$('copy').addEventListener('click', async e => { const b = e.currentTarget, text = JSON.stringify({ lab: BUILD, runs: store.runs }); try { await navigator.clipboard.writeText(text); b.textContent = 'Copied'; } catch { $('raw').hidden = false; $('raw').value = text; $('raw').select(); b.textContent = 'Select and copy below'; } setTimeout(() => { b.textContent = 'Copy results'; }, 2500); });
input.onPause = pause;
input.onKey = e => { if (mode === 'play') { if (e.code === 'Escape' || e.code === 'KeyP') { pause(); return true; } if (e.code === 'Tab') { const i = VERSIONS.findIndex(v => v.id === current); start(VERSIONS[(i + 1) % VERSIONS.length].id); return true; } if (e.code === 'KeyM') { $('mute').click(); return true; } } else if (mode === 'pause' && (e.code === 'Escape' || e.code === 'KeyP')) { resume(); return true; } return false; };

// ---- hud ----
let shown = ''; function say(text, s = 1.6) { $('say').textContent = text; $('say').classList.add('on'); message = s; }
function hud(force) {
  const p = sim.p, w = sim.weapon, k = [Math.ceil(p.hp), Math.floor(p.colour * 10), sim.wave, sim.weaponId, p.dashCD > 0].join(); if (k === shown && !force) return; shown = k;
  $('hp').style.width = `${p.hp}%`; $('hpWrap').setAttribute('aria-label', `Health ${Math.ceil(p.hp)}`); $('wave').textContent = sim.wave < 0 ? '' : `Wave ${Math.min(sim.wave + 1, WAVES.length)} of ${WAVES.length}`;
  $('colour').innerHTML = Object.keys(PAINTS).filter(q => q !== 'grey').map((q, i) => `<i style="--f:${Math.round(Math.max(0, Math.min(1, p.colour - i)) * 100)}%;--c:rgb(${PAINTS[q][0].map(v => Math.round(v * 255))})"></i>`).join('');
  $('weapon').textContent = `${w.name}${p.dashCD > 0 ? '' : '  · dash ready'}`;
  const key = input.touch ? null : input.padOn ? { melee: 'X', guard: 'LT', swap: 'Y' } : { melee: 'E or right mouse', guard: 'hold C', swap: 'R or wheel' };
  $('keys').textContent = key ? [w.melee === 'dash' ? `Dash strike ${key.melee}` : w.melee === 'swing' ? `Swing ${key.melee}` : 'No melee', w.guard ? `Shield ${key.guard}` : '', sim.version.weapons.length > 1 ? `Swap ${key.swap}` : ''].filter(Boolean).join('   ') : '';
  $('meleeBtn').hidden = w.melee === 'none'; $('meleeBtn').textContent = w.melee === 'dash' ? 'Strike' : 'Swing'; $('guardBtn').hidden = !w.guard;
}

// ---- things that only matter to the eye ----
function burst(e, n, speed, cols, life = 0.5) { for (let i = 0; i < n && fx.length < 260; i++) { const a = Math.random() * 6.283, u = Math.random() * 1.4 - 0.2, s = speed * (0.4 + Math.random() * 0.8); fx.push({ x: e.x, y: (e.y ?? 0) + (e.h ? Math.random() * e.h : 0), z: e.z, vx: Math.cos(a) * s + (e.dx || 0) * speed, vy: u * s, vz: Math.sin(a) * s + (e.dz || 0) * speed, t: life * (0.6 + Math.random() * 0.6), c: cols[i % cols.length], l: 0.1 + Math.random() * 0.25, s: Math.random() * 999 }); } }
function splat(e, paint, big) { const f = { x: e.dx || 0, z: e.dz || 0 }; for (let i = 0; i < (big ? 16 : 6); i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * (big ? 1.9 : 0.9), x = e.x + Math.cos(a) * r + f.x * Math.random() * (big ? 3 : 0), z = e.z + Math.sin(a) * r + f.z * Math.random() * (big ? 3 : 0); if (Math.hypot(x, z) > 24.5) continue; splats.push({ x, y: sim.heightAt(x, z) + 0.012 + Math.random() * 0.012, z, a: Math.random() * 3, w: 0.2 + Math.random() * 0.4, d: 0.12 + Math.random() * 0.25, c: PAINTS[paint][i % 3] }); } if (splats.length > 420) splats.splice(0, splats.length - 420); }
function react() {
  for (const e of sim.events.splice(0)) { PLAY[e.t]?.(e); const paint = sim.weapon.paint;
    if (e.t === 'finish') { freeze = calm ? 0 : 0.075; shake = 0.5; burst(e, 26, 9, PAINTS[paint], 0.7); splat(e, paint, true); }
    else if (e.t === 'kill') { burst(e, 12, 5, [WHITE], 0.5); if (e.by !== 'melee') splat(e, paint, false); } else if (e.t === 'cut') { freeze = calm ? 0 : 0.03; burst(e, 7, 6, [WHITE, ...PAINTS[paint]], 0.3); } else if (e.t === 'clang' || e.t === 'chip') burst(e, 3, 4, [e.mine === false ? DANGER : WHITE], 0.2); else if (e.t === 'hit') burst(e, 2, 3, [WHITE], 0.18);
    else if (e.t === 'open') { burst({ ...e, h: 1.5 }, 10, 4, PAINTS.yellow, 0.4); if (sim.stats.finishes === 0) say(sim.weapon.melee === 'dash' ? 'Open! Dash through it' : sim.weapon.melee === 'swing' ? 'Open! Cut it down' : 'Open! It takes any hit now', 2); } else if (e.t === 'parry') { freeze = calm ? 0 : 0.08; burst(e, 14, 8, PAINTS.blue, 0.4); say('Thrown back', 0.8); } else if (e.t === 'flurry') say('Flurry! Swing now', 1.5); else if (e.t === 'hurt') { shake = 1; freeze = calm ? 0 : 0.05; $('hit').classList.remove('on'); void $('hit').offsetWidth; $('hit').classList.add('on'); }
    else if (e.t === 'dash') burst({ x: e.x, y: e.y + 0.1, z: e.z }, 6, 3, [WHITE], 0.3); else if (e.t === 'land' && e.v < -12) burst({ x: sim.p.x, y: sim.p.y, z: sim.p.z }, 5, 3, [WHITE], 0.25); else if (e.t === 'wave') say(`Wave ${e.n}`, 1.2); else if (e.t === 'won' || e.t === 'dead') { finish(); return; } }
}
function draw(dt) {
  pen.begin(); const p = sim.p; if (!calm) boil = Math.floor(t * 7);
  for (const s of splats) { const c = Math.cos(s.a), q = Math.sin(s.a), at = (u, v) => [s.x + c * u - q * v, s.y, s.z + q * u + c * v]; pen.quad(at(-s.w, -s.d), at(s.w, -s.d), at(s.w, s.d), at(-s.w, s.d), s.c); }
  const rings = Math.floor(p.colour), g = sim.heightAt(p.x, p.z) + 0.05, names = ['red', 'yellow', 'blue', 'purple', 'green']; // the rippling floor from the "evolve" sketch
  for (let r = 0; r < rings; r++) { const R = 0.85 + r * 0.42 + (calm ? 0 : Math.sin(t * 3 - r) * 0.05), n = 16 + r * 5; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + t * (r % 2 ? 0.25 : -0.25), b = a + 6.283 / n * 0.86, c = PAINTS[names[r]][(i * 7 + r) % 3]; pen.stroke([p.x + Math.cos(a) * R, g, p.z + Math.sin(a) * R], [p.x + Math.cos(b) * R, g, p.z + Math.sin(b) * R], 0.17, c, r * 90 + i, r * 90 + i + 1); } }
  const sh = 0.42; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, b = (i + 1) / 8 * 6.283; pen.stroke([p.x + Math.cos(a) * sh, g, p.z + Math.sin(a) * sh], [p.x + Math.cos(b) * sh, g, p.z + Math.sin(b) * sh], 0.035, p.ground ? [0.25, 0.25, 0.24] : [0.6, 0.6, 0.56], 900 + i, 901 + i); } // where the feet will land
  if (sim.state !== 'dead') drawRonnie(pen, sim, t, false); for (const e of sim.enemies) drawEnemy(pen, e, sim, t); drawShots(pen, sim, input, t);
  if (p.target && mode === 'play') { const e = p.target, y = e.y + e.d.h * 0.55, c = Math.cos(input.yaw), s = -Math.sin(input.yaw), r = e.d.r + 0.35; for (const m of [-1, 1]) pen.line([[e.x + c * r * m * .7, y + r, e.z + s * r * m * .7], [e.x + c * r * m, y + r * .7, e.z + s * r * m], [e.x + c * r * m, y - r * .7, e.z + s * r * m], [e.x + c * r * m * .7, y - r, e.z + s * r * m * .7]], 0.035, [0.6, 0.6, 0.57], 950 + m * 5); }
  for (let i = fx.length; i--;) { const f = fx[i]; f.t -= dt; if (f.t <= 0) { fx.splice(i, 1); continue; } f.vy -= 14 * dt; f.x += f.vx * dt; f.y = Math.max(0.03, f.y + f.vy * dt); f.z += f.vz * dt; const v = Math.hypot(f.vx, f.vy, f.vz) || 1, l = f.l * Math.min(1, f.t * 5); pen.stroke([f.x, f.y, f.z], [f.x - f.vx / v * l, f.y - f.vy / v * l, f.z - f.vz / v * l], 0.07, f.c, f.s, f.s + 1); }
  pen.end(); pen.uni.boil.value = room.uni.boil.value = boil;
}
// Pink arrows at the screen edge when something winds up out of view.
const v3 = new THREE.Vector3(); function warnings() { let s = ''; if (mode === 'play') for (const e of sim.enemies) if (e.state === 'wind') { v3.set(e.x, e.y + 1, e.z).project(camera); if (v3.z < 1 && Math.abs(v3.x) < 0.96 && Math.abs(v3.y) < 0.96) continue; const f = dirOf(input.yaw), dx = e.x - sim.p.x, dz = e.z - sim.p.z, a = Math.atan2(dx * Math.cos(input.yaw) - dz * Math.sin(input.yaw), dx * f.x + dz * f.z); s += `<b style="transform:translate(-50%,-50%) rotate(${a}rad) translateY(calc(-1 * min(38vw,34vh)))"></b>`; } if ($('warn').innerHTML !== s) $('warn').innerHTML = s; }

function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; if (mode !== 'pause') t += dt;
  if (mode === 'play') {
    const it = input.read(dt); if (mode === 'play') { if (freeze > 0) { freeze -= dt; for (const k of ['dash', 'jump', 'melee']) if (it[k]) input.press.add(k); } else { acc += dt; let first = true; while (acc >= STEP && sim.state === 'playing') { sim.step(STEP, first ? it : { ...it, dash: false, jump: false, melee: false, swap: 0 }); first = false; acc -= STEP; } if (first) for (const k of ['dash', 'jump', 'melee', 'swap']) if (it[k]) input.press.add(it[k] === -1 ? 'swapBack' : k); } react(); hud(); }
  } else if (mode === 'menu') { sim.p.face = Math.PI + Math.sin(t * 0.5) * 0.35; sim.p.colour = (t * 0.7) % 6; sim.p.weapon = 0; }
  if (message > 0 && mode === 'play') { message -= dt; if (message <= 0) $('say').classList.remove('on'); }
  shake = Math.max(0, shake - dt * 4); const p = sim.p;
  if (mode === 'menu') { const tall = innerWidth < innerHeight; camera.position.set(tall ? 0 : 1.7, tall ? 1.4 : 1.5, tall ? 7.2 : 4.6); camera.lookAt(tall ? 0 : 1.7, tall ? -1.6 : 1.2, 0); }
  else { const c = sim.cameraRay(input.yaw, input.pitch), k = calm ? 0 : shake * 0.09; camera.position.set(c.x + (hash(t * 91) - 0.5) * k, c.y + (hash(t * 57) - 0.5) * k, c.z + (hash(t * 73) - 0.5) * k); camera.rotation.set(input.pitch, input.yaw, 0, 'YXZ'); }
  draw(mode === 'pause' ? 0 : dt); camera.updateMatrixWorld(); warnings(); document.body.classList.toggle('slow', sim.slow > 0 && mode === 'play'); renderer.render(scene, camera);
}
menu(); show('menu'); $('build').textContent = `Roust ${BUILD}`; requestAnimationFrame(frame);
// For tests: reading state and setting up a scene. Actions under test go through the real controls.
window.__roust = { get sim() { return sim; }, get mode() { return mode; }, input, renderer, pen, store, STEP, WEAPONS, CAM, emptyIntent };
