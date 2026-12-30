// The combat lab: one room, one enemy script, three combat versions, and a report.
import * as THREE from 'three';
import { Sim, CAM, dirOf, emptyIntent } from './core/sim.js?v=18';
import { VERSIONS } from './content/versions.js?v=18';
import { WEAPONS } from './content/weapons.js?v=18';
import { EFFECTS, FAMILIES, baseMods } from './content/effects.js?v=18';
import { makePill } from './core/pills.js?v=18';
import { Pen, PAINTS, WHITE, DANGER, hash, shared, hueTones } from './draw/pen.js?v=18';
import { drawBird, drawLoose } from './draw/bird.js?v=18';
import { PATHS, exitWords } from './content/acts.js?v=18';
import { gearWords } from './content/gear.js?v=18';
import { Stage } from './draw/stage.js?v=18';
import { setTide } from './draw/nature.js?v=18';
import { drawRonnie, drawEnemy, drawShots, drawRoom, drawPills, drawTrail, drawLive, drawMoments, drawGates, ownedPaints } from './draw/figures.js?v=18';
import { Ink, CHOICE } from './draw/ink.js?v=18';
import { Pace, PACE } from './core/pace.js?v=18';
import { SpeedTest } from './speed.js?v=18';
import { drawMoon } from './draw/moon.js?v=18';
import { drawLoft } from './draw/loft.js?v=18';
import { Input } from './input.js?v=18';
import { PLAY, sound, unlock, score, duck, heard } from './audio.js?v=18';

export const BUILD = 'combat lab 18';
const $ = id => document.getElementById(id), STEP = 1 / 120;
let calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = $('view'), renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setClearColor(0x030303); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // paints are authored as screen colours
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, 0.1, 220);
const PHONE = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 700; // an iPad gets everything a desktop gets
const room = new Pen(scene, 1400, 900), pen = new Pen(scene, 7000, 7000), stage = new Stage(renderer, scene, calm, PHONE); let roomOf = null, roomKey = -1;
const ink = new Ink(renderer, scene, stage); // the 2.0 look, on by Settings or ?look=2
// Redrawn only when a pill changed the room, or while its blocks move.
function syncRoom() { if (roomOf === sim && roomKey === sim.roomKey && !sim.m.piston) return; if (roomOf !== sim || roomKey !== sim.roomKey) stage.room(sim); roomOf = sim; roomKey = sim.roomKey; const flat = sim.land.flat && !sim.ride; for (const q of [room, pen]) q.meshes[0].visible = q.meshes[1].visible = flat; shared.bend.value = flat || sim.ride ? 0 : 1; room.begin(); drawRoom(room, sim, ink.on); room.end(); }
const input = new Input(canvas, document.querySelectorAll('#pads button'));

// ---- reports, kept on this device ----
const KEY = 'roustLab1'; let store = { runs: [], order: null };
try { store = { ...store, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* private mode */ }
if (!store.order) store.order = VERSIONS.map(v => v.id).sort(() => Math.random() - 0.5);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* play on without saving */ } }; save();
// Settings: few, kept on this device.
const OPT = { look: 1, sound: 0.8, music: 0.7, calm, soft: false, flip: false, ink: true, ...store.opt }; { const q = new URLSearchParams(location.search).get('look') ?? document.documentElement.dataset.look; if (q === '2') OPT.ink = true; if (q === '1') OPT.ink = false; } for (const k of ['flood', 'grow', 'lines']) if (store.choice?.[k] != null) CHOICE[k] = store.choice[k];
function applyOpt() { input.sens = OPT.look; input.invert = OPT.flip; sound.vol = OPT.sound; sound.music = OPT.music; sound.on = OPT.sound > 0; calm = OPT.calm; stage.calm = calm; input.shake = !calm; for (const b of document.querySelectorAll('#opts [data-pick]')) { b.hidden = !OPT.ink; b.querySelector('b').textContent = 'ABC'[CHOICE[b.dataset.pick]]; } $('speedBtn').hidden = from === 'pause'; sim.soft = OPT.soft ? 0.55 : 1; for (const b of document.querySelectorAll('#opts [data-k]')) { const v = OPT[b.dataset.k]; if (b.type === 'range') { b.value = v; b.style.setProperty('--v', `${(v - b.min) / (b.max - b.min) * 100}%`); } else b.setAttribute('aria-pressed', v); } $('mute').setAttribute('aria-pressed', sound.on); store.opt = OPT; save(); }
let from = 'menu'; function options() { from = mode === 'pause' ? 'pause' : 'menu'; applyOpt(); show('opts'); }
const share = r => { const n = r.meleeKills + r.gunKills + (r.pillKills || 0) + (r.bodyKills || 0); return n ? r.meleeKills / n : 0; }, mine = id => store.runs.filter(r => r.version === id && r.build === BUILD);

const stageSim = () => { const s = new Sim('simple', { waves: [[]] }); s.waveT = 1e9; s.room.blocks = []; s.dress(s.room, 11, ['hills', 'dunes', 'swell', 'terraces', 'isles', 'folds', 'spiral', 'steps'][Math.floor(Math.random() * 8)]); s.here ||= null; s.roomKey++; return s; };
let sim = stageSim(), mode = 'menu', current = null, acc = 0, freeze = 0, last = 0, t = 0, shake = 0, fx = [], amp = 0, pace = new Pace(store.step), test = null, lastMode = '', hurt = 0, glide = 0, demo = -1, again = false, message = 0;
sim.waveT = 1e9;

function resize() { const quality = test ? test.q || 1 : pace.quality, w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, PHONE ? 1.6 : 2) * quality); stage.quality = quality; renderer.setSize(w, h, false); camera.aspect = w / h; CAM.side = w < h ? 0.75 : 1.55; const b = renderer.getDrawingBufferSize(new THREE.Vector2()); shared.res.value.copy(b); stage.size(b.x, b.y); }
addEventListener('resize', resize); resize();

// ---- running a version ----
function start(id, replay = false) {
  unlock(); stayAwake(); glide = calm ? 0 : 1; current = id; again = replay; sim = new Sim(id, { seed: Math.floor(Math.random() * 1e6), map: true }); sim.soft = OPT.soft ? 0.55 : 1; fx = []; stage.wipe(); amp = 0; acc = 0; freeze = 0; input.clear(); input.yaw = 0; input.pitch = -0.12; pace = new Pace(pace.i); mode = 'play'; input.live = true; input.lock(); show(null); $('say').classList.remove('on'); document.activeElement?.blur?.();
  $('swapBtn').hidden = sim.version.weapons.length < 2; hud(true);
}
function pause() { if (mode !== 'play') return; mode = 'pause'; input.live = false; input.clear(); if (document.pointerLockElement) document.exitPointerLock(); keys(); show('pause'); }
function resume() { if (mode !== 'pause') return; mode = 'play'; input.live = true; input.lock(); show(null); }
function leave() { mode = 'menu'; input.live = false; input.clear(); if (document.pointerLockElement) document.exitPointerLock(); sim = stageSim(); demo = -1; amp = 0; stage.wipe(); menu(); show('menu'); }
// The speed test: heavy scenes at full size, and the answer becomes the starting sharpness here.
function speed() {
  $('speedBig').textContent = '…'; $('speedRows').innerHTML = ''; $('speedCopy').hidden = true; mode = 'test'; const box = renderer.getDrawingBufferSize(new THREE.Vector2());
  test = { q: 1 }; test = new SpeedTest(renderer.getContext(), (kind, q) => { test = test instanceof SpeedTest ? test : { q }; if (sim.testing !== kind) { sim = new Sim('simple', { waves: [[]], seed: 5 }); sim.testing = kind; sim.waveT = 1e9; for (const k of ['head', 'body', 'pal', 'loft']) sim.take(k); if (kind === 'meadow') sim.dress(sim.room, 11, 'meadow'); else sim.dress(sim.room, 11, kind, true); sim.room.blocks = []; sim.roomKey++; for (const [i, k] of ['runner', 'spitter', 'warden', 'moth', 'ray', 'roller', 'hopper', 'lobber'].entries()) sim.spawn(k, Math.cos(i * 0.785) * 9, Math.sin(i * 0.785) * 9); for (const e of sim.enemies) e.state = 'move'; } amp = 0.9; resize(); }); resize(); show('speed'); test.size = `${box.x} × ${box.y}`; }
function speedDone() { const r = test.done, size = test.size; test = null; pace = new Pace(r.step); store.step = r.step; store.speed = { ...r, size, build: BUILD, at: Date.now() }; save(); resize(); sim = stageSim(); demo = -1; amp = 0; stage.wipe(); mode = 'menu';
  $('speedBig').textContent = r.worst <= PACE_OK ? 'Smooth' : r.sharp > 0.4 ? `Smooth at ${Math.round(r.sharp * 100)}%` : 'Slow'; $('speedRows').innerHTML = r.rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v} ms</dd></div>`).join('') + `<div><dt>picture</dt><dd>${size}</dd></div>`; $('speedCopy').hidden = false; }
const PACE_OK = PACE.fits;
function finish() {
  mode = 'over'; input.live = false; input.clear(); if (document.pointerLockElement) document.exitPointerLock();
  const s = sim.stats, r = { ...s, time: +s.time.toFixed(1), moving: +(s.moving / s.time).toFixed(2), wave: sim.wave + 1, floor: sim.floor.n, soft: OPT.soft, seed: sim.seed, forms: sim.forms, replay: again, joy: 0, build: BUILD, pace: pace.report(), at: Date.now(), control: input.touch ? 'touch' : input.padOn ? 'pad' : 'mouse' };
  delete r.waves; store.runs.push(r); store.runs = store.runs.slice(-200); save();
  $('overTitle').textContent = r.won ? 'Home' : r.floor; $('overTitle').setAttribute('aria-label', r.won ? 'Home. The run is won.' : `Floor ${r.floor}`); $('onBtn').hidden = !r.won; for (const id of ['againBtn', 'onBtn']) $(id).classList.toggle('main', (id === 'onBtn') === !!r.won); $('overLine').textContent = `${Math.floor(r.time / 60)}:${String(Math.floor(r.time) % 60).padStart(2, '0')}${sim.forms.length ? '   ' + sim.forms.map(f => FAMILIES[f].word).join(' ') : ''}`; $('overPills').innerHTML = pillMarks();
  document.querySelectorAll('#joy button').forEach(b => { b.setAttribute('aria-pressed', 'false'); b.classList.remove('lit'); });
  $('nextBtn').dataset.v = nextVersion(); setTimeout(() => { if (mode === 'over') show('over'); }, 900);
}
function nextVersion() { const n = id => mine(id).length, o = store.order.filter(id => id !== current); return o.sort((a, b) => n(a) - n(b))[0]; }

// ---- screens ----
function keys() { // the controls for the device in hand, and only the ones this version uses
  const w = sim.version.weapons.map(k => WEAPONS[k]), rows = input.touch && !input.padOn ? [['Left', 'move'], ['Right', 'look']] : input.padOn ? [[glyph('RT'), 'shoot'], [glyph('RB'), 'dash'], [glyph('A'), 'jump'], w.some(k => k.melee === 'swing') && [glyph('X'), 'swing'], w.some(k => k.guard) && [glyph('LT'), 'shield'], w.length > 1 && [glyph('Y'), 'swap']] : [['WASD', 'move'], ['Click', 'shoot'], ['Shift', 'dash'], ['Space', 'jump'], w.some(k => k.melee === 'swing') && ['E', 'swing'], w.some(k => k.guard) && ['C', 'shield'], w.length > 1 && ['R', 'swap']];
  $('keys').innerHTML = rows.filter(Boolean).map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
}
let ways = ''; // the controls in hand decide what is on screen
function device() { const k = input.padOn ? 'pad' : input.touch ? 'touch' : 'key'; if (k === ways) return; ways = k; document.body.dataset.by = k; $('pads').hidden = mode !== 'play' || k !== 'touch'; if (mode === 'pause') keys(); hints(); }
const glyph = n => input.ps ? { ok: '✕', out: '○', X: '□', Y: '△', RB: 'R1', LB: 'L1', RT: 'R2', LT: 'L2', A: '✕' }[n] || n : { ok: 'A', out: 'B' }[n] || n;
function hints() { $('hints').hidden = !input.padOn || mode === 'play'; $('hints').innerHTML = `<b>${glyph('ok')}</b><svg><use href="#i-play"/></svg>${$('opts').hidden && $('pause').hidden ? '' : `<b>${glyph('out')}</b><svg><use href="#i-back"/></svg>`}`; }
function show(id) { for (const s of ['menu', 'pause', 'over', 'opts', 'speed']) $(s).hidden = s !== id; $('hud').hidden = !!id; $('pads').hidden = !!id || !input.touch || input.padOn; hints(); if (id) ($(id).querySelector('.main') || (input.padOn && $(id).querySelector('button')))?.focus?.({ preventScroll: true }); }
const wornMarks = () => (sim.riding ? '<i class="f"></i>'.repeat(sim.bird.feathers) : '') + Object.values(sim.gear).map(q => `<i class="g" style="--c:${css(hueTones(q.hue)[0])}"></i>`).join('');
const css = c => `rgb(${c.map(v => Math.round(v * 255))})`, pillMarks = () => sim.taken.slice(-18).map(q => `<i class="${q.scope === 'all' ? 'two' : ''}" style="--c:${css(hueTones(q.hue ?? 48)[0])}"></i>`).join('');
function menu() {
  $('versions').innerHTML = VERSIONS.map(v => `<button data-v="${v.id}" aria-label="${v.name}. ${v.line}"><svg aria-hidden="true"><use href="#i-${v.icon}"/></svg>${v.name}</button>`).join('');
  const avg = (r, f, d = 0) => r.length ? (r.reduce((a, x) => a + f(x), 0) / r.length).toFixed(d) : '–', any = VERSIONS.some(v => mine(v.id).length);
  $('stats').hidden = !any; $('results').innerHTML = `<thead><tr><td></td>${VERSIONS.map(v => `<th scope="col">${v.name}</th>`).join('')}</tr></thead><tbody>${[['Fun', r => avg(r.filter(x => x.joy), x => x.joy, 1)], ['Runs', r => r.length], ['Again', r => r.filter(x => x.replay).length], ['Floor', r => avg(r, x => x.floor, 1)], ['Rooms', r => avg(r, x => x.rooms)], ['Melee %', r => avg(r, x => share(x) * 100)], ['Hits', r => avg(r, x => x.hits, 1)]].map(([n, f]) => `<tr><th scope="row">${n}</th>${VERSIONS.map(v => `<td>${f(mine(v.id))}</td>`).join('')}</tr>`).join('')}</tbody>`;
}
$('versions').addEventListener('click', e => { const b = e.target.closest('button'); if (b) start(b.dataset.v); });
$('tries').addEventListener('click', e => { const k = e.target.closest('button')?.dataset.go; if (!k) return; start(current || 'simple'); sim.hatch(); if (k === 'slide' || k === 'clouds') sim.startRide(k); else if (k === 'isles') sim.tour(k); else sim.enterWonder(k); });
$('resumeBtn').addEventListener('click', resume); $('restartBtn').addEventListener('click', () => start(current)); for (const b of document.querySelectorAll('.toMenu')) b.addEventListener('click', leave);
$('againBtn').addEventListener('click', () => start(current, true)); $('nextBtn').addEventListener('click', e => start(e.currentTarget.dataset.v));
$('pauseBtn').addEventListener('click', pause);
$('joy').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; store.runs.at(-1).joy = +b.dataset.n; save(); for (const x of $('joy').querySelectorAll('button')) { x.setAttribute('aria-pressed', String(x === b)); x.classList.toggle('lit', +x.dataset.n <= +b.dataset.n); } });
let was = 0.8; $('mute').addEventListener('click', () => { if (OPT.sound > 0) { was = OPT.sound; OPT.sound = 0; } else OPT.sound = was; applyOpt(); });
for (const b of document.querySelectorAll('.toOpts')) b.addEventListener('click', options); $('optsBack').addEventListener('click', () => show(from)); $('speedBtn').addEventListener('click', speed); $('speedBack').addEventListener('click', () => { if (test) { test = null; resize(); sim = stageSim(); demo = -1; amp = 0; mode = 'menu'; } show('menu'); }); $('speedCopy').addEventListener('click', async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(JSON.stringify(store.speed)); b.textContent = 'Copied'; } catch { b.textContent = JSON.stringify(store.speed.rows); } setTimeout(() => { b.textContent = 'Copy'; }, 4000); });
for (const b of document.querySelectorAll('#opts [data-k]')) b.addEventListener(b.type === 'range' ? 'input' : 'click', () => { OPT[b.dataset.k] = b.type === 'range' ? +b.value : !OPT[b.dataset.k]; applyOpt(); if (b.dataset.k === 'sound') { unlock(); PLAY.ink(); } });
for (const b of document.querySelectorAll('#opts [data-pick]')) b.addEventListener('click', () => { const k = b.dataset.pick; CHOICE[k] = (CHOICE[k] + 1) % (k === 'flood' || k === 'grow' ? 2 : 3); store.choice = { ...CHOICE }; applyOpt(); });
$('onBtn').addEventListener('click', () => { sim.state = 'playing'; sim.newFloor(sim.floor.n + 1); mode = 'play'; input.clear(); input.live = true; input.lock(); show(null); hud(true); });
// Pad and arrow keys walk the menus.
function step(k) { const id = ['speed', 'opts', 'over', 'pause', 'menu'].find(s => !$(s).hidden); if (!id) return; if (k === 'out') { if (id === 'speed') $('speedBack').click(); else if (id === 'opts') $('optsBack').click(); else if (id === 'pause') resume(); return; } if (k === 'left' || k === 'right') { const r = document.activeElement; if (r?.type === 'range') { r.value = +r.value + (k === 'right' ? 1 : -1) * (r.max - r.min) / 10; r.dispatchEvent(new Event('input')); return; } k = k === 'right' ? 'next' : 'prev'; } const all = [...$(id).querySelectorAll('button,summary,input')].filter(b => b.offsetWidth), i = all.indexOf(document.activeElement), at = all[i]; if (k === 'ok') return void (at || $(id).querySelector('.main'))?.click(); all[(i + (k === 'next' ? 1 : -1) + all.length) % all.length]?.focus(); }
addEventListener('keydown', e => { if (mode === 'play') return; if (e.code === 'Escape' && !$('opts').hidden) { e.stopImmediatePropagation(); step('out'); } else if (/^Arrow/.test(e.code) && e.target.type !== 'range') { e.preventDefault(); step(/Right|Down/.test(e.code) ? 'next' : 'prev'); } }, true);
$('copy').addEventListener('click', async e => { const b = e.currentTarget, text = JSON.stringify({ lab: BUILD, runs: store.runs }); try { await navigator.clipboard.writeText(text); b.textContent = 'Copied'; } catch { $('raw').hidden = false; $('raw').value = text; $('raw').select(); b.textContent = 'Select, copy'; } setTimeout(() => { b.textContent = 'Copy'; }, 2500); });
input.onPause = pause; input.onGone = () => { pause(); say('', 0.1); };
// Sound needs one touch or key first: browsers do not count a controller. And a controller alone does not keep a tablet awake, so ask.
for (const n of ['pointerdown', 'touchend', 'keydown']) addEventListener(n, () => unlock(), { passive: true });
let awake = null; const stayAwake = async () => { try { if (!awake || awake.released) awake = await navigator.wakeLock?.request('screen'); } catch { /* not allowed here */ } }; document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && mode === 'play') stayAwake(); else if (mode === 'play') pause(); });
input.onKey = e => { if (mode === 'play') { if (e.code === 'Escape' || e.code === 'KeyP') { pause(); return true; } if (e.code === 'Tab') return true; if (e.code === 'KeyM') { $('mute').click(); return true; } } else if (mode === 'pause' && (e.code === 'Escape' || e.code === 'KeyP')) { resume(); return true; } return false; };

// ---- hud ----
// Look at a pill and it says what it does, in as few words as will do. Trouble is pink.
const words = q => q.effects.map(e => EFFECTS[e.k].word).join('  ');
let peeked = null; function peek() { let q = null, best = 0.93; if (mode === 'play') for (const o of [...sim.pills, ...sim.exits.filter(v => !v.home)]) { const dx = o.x - camera.position.x, dz = o.z - camera.position.z, d = Math.hypot(dx, dz) || 1, near = Math.hypot(o.x - sim.p.x, o.z - sim.p.z), f = dirOf(input.yaw), look = near < 1.8 ? 2 : (dx * f.x + dz * f.z) / d; if (near < 14 && look > best) { best = look; q = o; } } if (q === peeked) return; peeked = q; $('peek').innerHTML = !q ? '' : q.path ? `<span style="color:${css(hueTones(PATHS[q.path].hue)[0])}">${PATHS[q.path].name}</span><span>+ ${exitWords(q)[0]}</span><span class="bad">− ${exitWords(q)[1]}</span>` : q.dice ? '<span>new wares</span>' : q.heal ? `<span>+ ${q.heal} health</span>` : q.gear ? `<span>+ ${gearWords(q)[0]}</span><span class="bad">− ${gearWords(q)[1]}</span>` : q.mystery ? '<b>?</b>' : q.effects.map(e => `<span class="${EFFECTS[e.k].bad ? 'bad' : ''}">${EFFECTS[e.k].bad ? '− ' : '+ '}${EFFECTS[e.k].word.replace('−', '')}</span>`).join(''); }
// One word at most, and only when something new is happening.
let barsT = 0; function bars(s) { if (calm) return; clearTimeout(barsT); document.body.classList.add('wide'); barsT = setTimeout(() => document.body.classList.remove('wide'), s * 1000); }
let shown = ''; function say(text, s = 1.1, small = '') { $('say').textContent = text; $('say').dataset.small = small; $('say').classList.add('on'); message = s; }
function hud(force) {
  const p = sim.p, w = sim.weapon, k = [!!sim.ride, sim.ink, sim.riding && sim.bird.feathers, Object.values(sim.gear).map(q => q.seed), sim.floor?.n, Math.ceil(p.hp), p.maxHp, Math.floor(p.colour * 10), sim.wave, sim.weaponId, sim.mutation].join(); if (k === shown && !force) return; shown = k;
  $('hp').style.width = `${p.hp / p.maxHp * 100}%`; $('hpWrap').style.width = `${Math.min(100, 45 + p.maxHp * 0.3)}%`; $('hpWrap').setAttribute('aria-label', `Health ${Math.ceil(p.hp)}`); $('hpWrap').classList.toggle('low', p.hp <= p.maxHp * 0.3); $('colour').style.width = `${p.colour / 5 * 100}%`; $('parts').innerHTML = wornMarks() + pillMarks();
  const own = ownedPaints(sim); document.body.style.setProperty('--run', own.length ? `linear-gradient(90deg,${[...own, own[0]].map(css).join()})` : '#fff');
  $('wave').textContent = sim.floor?.n ?? ''; $('wave').setAttribute('aria-label', `Floor ${sim.floor?.n}`); $('ink').textContent = sim.ink; $('ink').setAttribute('aria-label', `${sim.ink} ink`);
  $('meleeBtn').hidden = w.melee !== 'swing' || !!sim.ride; $('guardBtn').hidden = !w.guard || !!sim.ride; $('swapBtn').hidden = sim.version.weapons.length < 2 || !!sim.ride; // the lance strikes with the dash itself, so it needs no button
}

// The map shows where you have been and what is next to it. Nothing further, and never the hidden room.
function drawMap() {
  const f = sim.floor; if (!f) return; const cell = 13, see = f.rooms.filter(q => (q.type !== 'secret' || q.found) && (q.seen || f.rooms.some(o => o.seen && Math.abs(o.x - q.x) + Math.abs(o.z - q.z) === 1 && (o.type !== 'secret')))), xs = see.map(q => q.x), zs = see.map(q => q.z), x0 = Math.min(...xs), z0 = Math.min(...zs), W = (Math.max(...xs) - x0 + 1) * cell, H = (Math.max(...zs) - z0 + 1) * cell, col = { boss: '#ff7a3d', treasure: '#ffd21f', shop: '#35e07a', secret: '#9a5bff' };
  $('map').innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${see.map(q => { const c = col[q.type] || '#fff', here = q === sim.here; return `<rect x="${(q.x - x0) * cell + 1.5}" y="${(q.z - z0) * cell + 1.5}" width="10" height="10" fill="${here ? '#fff' : q.seen ? c : 'none'}" fill-opacity="${here ? 1 : q.seen ? 0.42 : 1}" stroke="${c}" stroke-opacity="${q.seen || q.type !== 'fight' ? 0.95 : 0.4}"/>`; }).join('')}</svg>`;
}
// ---- things that only matter to the eye ----
function burst(e, n, speed, cols, life = 0.5) { for (let i = 0; i < n && fx.length < 260; i++) { const a = Math.random() * 6.283, u = Math.random() * 1.4 - 0.2, s = speed * (0.4 + Math.random() * 0.8); fx.push({ x: e.x, y: (e.y ?? 0) + (e.h ? Math.random() * e.h : 0), z: e.z, vx: Math.cos(a) * s + (e.dx || 0) * speed, vy: u * s, vz: Math.sin(a) * s + (e.dz || 0) * speed, t: life * (0.6 + Math.random() * 0.6), c: cols[i % cols.length], l: 0.1 + Math.random() * 0.25, s: Math.random() * 999 }); } }
function spray(n, cols) { const R = sim.ride; if (R.fly) return; const g = R.at(R.s), p = R.on(R.s, R.u, 0.1); for (let i = 0; i < n && fx.length < 260; i++) { const a = Math.random() * 6.283, s = 2 + Math.random() * 4; fx.push({ x: p[0], y: p[1], z: p[2], vx: g.f[0] * R.speed * 0.75 + Math.cos(a) * s, vy: g.f[1] * R.speed * 0.75 + 2 + Math.random() * 5, vz: g.f[2] * R.speed * 0.75 + Math.sin(a) * s, t: 0.35 + Math.random() * 0.4, c: cols[i % cols.length], l: 0.16, s: i, air: true }); } }
function splat(e, paint, big) { const own = ownedPaints(sim), cols = own.length ? own.flatMap(c => [c, c.map(v => v * 0.7)]) : big ? PAINTS[paint] : [[0.3, 0.3, 0.33]]; stage.paint(e.x, e.z, cols, big ? e.dx || 0 : 0, big ? e.dz || 0 : 0, (big ? 1 : 0.55) * (1 + amp * 0.5)); }
const hue = () => { const o = ownedPaints(sim); return o.length ? o[Math.floor(Math.random() * o.length)] : [0.55, 0.55, 0.6]; };
const DUCK = { finish: [0.45, 0.2], hurt: [0.5, 0.25], stage: [0.05, 1.2], form: [0.15, 0.9], pill: [0.4, 0.5], parry: [0.5, 0.2], lamp: [0.4, 0.8], hatch: [0.4, 0.4] };
const RUMBLE = { hurt: [0.8, 180], finish: [0.6, 110], stomp: [0.4, 80], parry: [0.6, 90], stage: [1, 600], form: [0.7, 400], lamp: [0.6, 500], hatch: [0.4, 200], zap: [0.9, 250], pill: [0.45, 260], boss: [0.8, 500], dash: [0.12, 55, 0.3], fire: [0, 28, 0.14], hit: [0, 24, 0.22], open: [0.2, 90, 0.5], kill: [0.25, 60, 0.4], cut: [0.35, 50, 0.3] };
function react() {
  for (const e of sim.events.splice(0)) { PLAY[e.t]?.(e); if (DUCK[e.t]) duck(...DUCK[e.t]); const paint = sim.weapon.paint, p = sim.p;
    if (RUMBLE[e.t]) input.rumble(...RUMBLE[e.t]); if (e.t === 'finish') { freeze = calm ? 0 : 0.075; shake = 0.5; ink.burst(e, true); burst(e, ink.on ? 6 : 16 + Math.round(amp * 30), 9 + amp * 5, sim.mutation ? [...ownedPaints(sim), WHITE] : [WHITE, PAINTS[paint][0]], 0.7); splat(e, paint, true); stage.ripple(e.x, e.z, 3 + amp * 7, hue()); }
    else if (e.t === 'kill') { if (e.by !== 'melee') ink.burst(e); burst(e, ink.on ? 4 : 12, 5, [WHITE], 0.5); if (e.by !== 'melee') splat(e, paint, false); } else if (e.t === 'cut') { freeze = calm ? 0 : 0.03; burst(e, 7, 6, [WHITE, ...PAINTS[paint]], 0.3); } else if (e.t === 'clang' || e.t === 'chip') burst(e, 3, 4, [e.mine === false ? DANGER : WHITE], 0.2); else if (e.t === 'hit') burst(e, 2, 3, [WHITE], 0.18);
    else if (e.t === 'open') { burst({ ...e, h: 1.5 }, 10, 4, PAINTS.yellow, 0.4); if (sim.stats.finishes === 0) say(sim.weapon.melee === 'dash' ? 'DASH' : sim.weapon.melee === 'swing' ? 'SWING' : 'SHOOT', 1.4); } else if (e.t === 'parry') { freeze = calm ? 0 : 0.08; burst(e, 14, 8, PAINTS.blue, 0.4); stage.ripple(p.x, p.z, 4, PAINTS.blue[0]); } else if (e.t === 'flurry') { say('SWING', 0.9); stage.ripple(p.x, p.z, 9, PAINTS.blue[1]); } else if (e.t === 'hurt') { shake = 1; hurt = 1; freeze = calm ? 0 : 0.05; $('hit').classList.remove('on'); void $('hit').offsetWidth; $('hit').classList.add('on'); }
    else if (e.t === 'dash') burst({ x: e.x, y: e.y + 0.1, z: e.z }, 6, 3, [WHITE], 0.3), sim.mutation && stage.ripple(e.x, e.z, 2 + amp * 3, hue()); else if (e.t === 'land' && e.v < -12) burst({ x: sim.p.x, y: sim.p.y, z: sim.p.z }, 5, 3, [WHITE], 0.25); else if (e.t === 'room') { stage.wipe(); fx = []; $('fade').classList.remove('on'); void $('fade').offsetWidth; $('fade').classList.add('on'); drawMap(); hud(true); if (e.first && { shop: 1, treasure: 1, secret: 1 }[e.type]) say(e.type.toUpperCase(), 1.1); }
    else if (e.t === 'wonder') { stage.wipe(); fx = []; input.pitch = e.kind === 'giant' ? -0.02 : -0.08; if (e.kind === 'giant') input.yaw = 0; say('', 0.1); shake = 0; burst({ x: sim.p.x, y: 0, z: sim.p.z, h: 2 }, 120, 11, [46, 95, 150, 200, 262].map(h => hueTones(h)[0]), 1.6); drawMap(); }
    else if (e.t === 'hatch') { freeze = calm ? 0 : 0.15; shake = 0.7; burst({ ...e, h: 2 }, 60, 9, [WHITE, ...hueTones(46)], 1); stage.ripple(e.x, e.z, 12, hueTones(46)[0]); hud(true); } else if (e.t === 'bolt') { shake = 0.6; burst({ ...e, h: 2 }, 40, 7, [WHITE, ...ownedPaints(sim)], 1); } else if (e.t === 'back') { burst({ ...e, h: 2 }, 20, 5, [WHITE], 0.6); stage.ripple(e.x, e.z, 6, WHITE); }
    else if (e.t === 'stomp') { freeze = calm ? 0 : 0.05; shake = 0.35; burst(e, 14, 8, [WHITE, hue()], 0.4); stage.ripple(e.x, e.z, 4, hue()); } else if (e.t === 'gear') { const c = hueTones(e.gear.hue); say(e.gear.name, 1.6); burst({ ...e, h: 2.4 }, 34, 8, [...c, WHITE], 0.8); stage.ripple(e.x, e.z, 8, c[0]); }
    else if (e.t === 'zap') { shake = 1; hurt = 0.7; } else if (e.t === 'lamp') { shake = 1; for (let i = 0; i < 4; i++) stage.ripple(e.x, e.z, 7 + i * 8, hueTones(e.hue)[0]); burst({ ...e, y: 3, h: 2 }, 60, 11, [...hueTones(e.hue), WHITE], 1.4); }
    else if (e.t === 'seed') burst({ ...e, h: 2 }, 24, 5, [...hueTones(46), WHITE], 0.8); else if (e.t === 'bloom') { burst({ ...e, y: 3, h: 2 }, 70, 10, [...hueTones(e.hue), WHITE], 1.5); for (let i = 0; i < 3; i++) stage.ripple(e.x, e.z, 6 + i * 7, hueTones(e.hue)[0]); }
    else if (e.t === 'stage') { stage.wipe(); shake = 1; hurt = 1; freeze = calm ? 0 : 0.4; burst({ ...e, h: 4 }, 130, 15, [WHITE, ...ownedPaints(sim)], 1.4); for (let i = 0; i < 5; i++) stage.ripple(e.x, e.z, 8 + i * 7, WHITE); if (e.n === 2) burst({ x: p.x, y: p.y, z: p.z, h: 2 }, 90, 12, ownedPaints(sim).length ? ownedPaints(sim) : [WHITE], 1.4); }
    else if (e.t === 'bump') { burst(e, 4, 5, [WHITE], 0.25); } else if (e.t === 'beam') { shake = 0.4; } else if (e.t === 'roll') { burst({ ...e, h: 2 }, 24, 7, [WHITE, ...hueTones(46)], 0.6); hud(true); }
    else if (e.t === 'ride') { fx = []; input.yaw = e.yaw; $('fade').classList.remove('on'); void $('fade').offsetWidth; $('fade').classList.add('on'); drawMap(); } else if (e.t === 'ring') shake = 0.3; else if (e.t === 'drop' || e.t === 'splash') { const q = [...hueTones(190), WHITE]; if (sim.ride) spray(e.t === 'splash' ? 26 : 5, q); }
    else if (e.t === 'floor') { glide = calm ? 0 : 1; input.yaw = e.yaw; input.pitch = -0.12; say(String(e.n), 2, PATHS[sim.floor.path].name); drawMap(); hud(true); } else if (e.t === 'boss') { say(e.name, 2.6); shake = 0.8; bars(2.6); } else if (e.t === 'rage') { shake = 0.8; stage.ripple(e.x, e.z, 14, WHITE); }
    else if (e.t === 'clear') { for (const g of sim.gates) if (g.open) stage.ripple(g.x, g.z, 5, WHITE); if (e.boss) { shake = 1; freeze = calm ? 0 : 0.35; for (let i = 0; i < 4; i++) stage.ripple(p.x, p.z, 8 + i * 7, i % 2 ? hue() : WHITE); } drawMap(); }
    else if (e.t === 'secret') { shake = 0.6; burst({ ...e, h: 3 }, 40, 9, [WHITE, ...PAINTS.purple], 0.8); drawMap(); } else if (e.t === 'heal') { stage.ripple(e.x, e.z, 5, WHITE); burst({ ...e, h: 2 }, 16, 5, [WHITE], 0.6); } else if (e.t === 'short') { $('ink').classList.remove('no'); void $('ink').offsetWidth; $('ink').classList.add('no'); }
    else if (e.t === 'wave') stage.dry(); else if (e.t === 'pill') { const q = e.pill, c = hueTones(q.hue ?? 48), all = q.scope === 'all'; stage.dry(); freeze = calm ? 0 : 0.12; shake = all ? 0.8 : 0.4; say(q.name, 1.8, q.mystery ? words(q) : ''); burst({ ...e, h: 2 }, all ? 70 : 34, 10, [...c, WHITE], 0.9); stage.paint(e.x, e.z, c, 0, 0, all ? 1.5 : 1); for (let i = 0; i < (all ? 4 : 2); i++) stage.ripple(e.x, e.z, 7 + i * 8, i % 2 ? hueTones(q.hue2 ?? 200)[0] : c[0]); }
    else if (e.t === 'form') { const c = hueTones(e.hue ?? 48); freeze = calm ? 0 : 0.3; shake = 1; say(FAMILIES[e.form].word, 2.6); burst({ ...e, h: 2 }, 120, 14, [...c, WHITE], 1.2); for (let i = 0; i < 5; i++) stage.ripple(e.x, e.z, 6 + i * 6, c[i % 3]); }
    else if (e.t === 'blast') { if (fx.length < 180) burst(e, 5, 6, [hue(), WHITE], 0.25); if (e.R > 2.2) stage.ripple(e.x, e.z, e.R, hue()); } else if (e.t === 'pad' || e.t === 'lift' || e.t === 'surf') stage.ripple(e.x, e.z, 3, sim.mutation ? hueTones(190)[0] : WHITE); else if (e.t === 'glint') { burst({ ...e, y: e.y + 0.9, h: 0.6 }, e.all ? 40 : 14, e.all ? 9 : 5, sim.mutation ? [...hueTones(190), WHITE] : [WHITE], 0.6); if (e.all) { stage.ripple(e.x, e.z, 10, hue()); hud(true); } } else if (e.t === 'moonfull') { burst({ ...e, h: 1 }, 18, 5, [WHITE], 0.6); stage.ripple(e.x, e.z, 3, WHITE); } else if (e.t === 'moondash') { stage.ripple(e.x, e.z, 9, sim.mutation ? hueTones(52)[1] : WHITE); hud(true); } else if (e.t === 'tow') burst(e, 4, 5, [sim.mutation ? hue() : WHITE], 0.25); else if (e.t === 'ram') burst(e, 16, 9, [sim.mutation ? hue() : WHITE, WHITE], 0.4); else if (e.t === 'sip') burst(e, 3, 4, [WHITE], 0.25);
    else if (e.t === 'tail') { stage.ripple(e.x, e.z, e.R, hue()); burst(e, 8, 6, [hue(), WHITE], 0.3); } else if (e.t === 'punch') burst(e, 7, 6, [WHITE, hue()], 0.22); else if (e.t === 'gore') burst(e, 16, 9, e.cold ? [...hueTones(190), WHITE] : [hue(), WHITE], 0.4); else if (e.t === 'shed') stage.ripple(e.x, e.z, 4, hue());
    else if (e.t === 'shock') { shake = 0.4; stage.ripple(e.x, e.z, e.R, PAINTS.green[0]); burst(e, 14, 8, PAINTS.green, 0.4); } else if (e.t === 'ward') { stage.ripple(e.x, e.z, 4, PAINTS.blue[0]); burst(e, 18, 8, PAINTS.blue, 0.5); } else if (e.t === 'won' || e.t === 'dead') { finish(); return; } }
}
function draw(dt) {
  pen.begin(); pen.time = calm ? 0 : t; const p = sim.p, g = sim.ride ? p.y + 0.05 : sim.floorAt(p.x, p.z, p.y) + 0.05; syncRoom(); setTide(sim); if (sim.ride && !sim.ride.fly && sim.ride.y <= 0 && dt) spray(3, [...hueTones(190), WHITE]); drawPills(pen, sim, t, input.yaw); drawLive(pen, sim, t); drawMoments(pen, sim, t); drawMoon(pen, sim, t, !ink.on); drawLoft(pen, sim, t, !ink.on, sim.mutation ? hueTones(190) : [[0.95, 0.95, 0.96], [0.6, 0.6, 0.64], [0.35, 0.35, 0.4]]); drawGates(pen, sim, t); drawTrail(pen, sim, t);
  const sh = 0.42 * sim.m.size; if (!sim.ride?.fly) for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, b = (i + 1) / 8 * 6.283; pen.stroke([p.x + Math.cos(a) * sh, g, p.z + Math.sin(a) * sh], [p.x + Math.cos(b) * sh, g, p.z + Math.sin(b) * sh], 0.035, p.ground ? [0.25, 0.25, 0.28] : [0.6, 0.6, 0.56], 900 + i, 901 + i); } // where the feet will land
  if (sim.state !== 'dead' && (sim.riding || sim.ride?.fly)) drawBird(pen, sim, t); else if (sim.bird?.off && !sim.ride) drawLoose(pen, sim, t); if (ink.on) ink.figures(pen, sim, t, dt); else { if (sim.state !== 'dead') drawRonnie(pen, sim, t, false); for (const e of sim.enemies) drawEnemy(pen, e, sim, t); } drawShots(pen, sim, input, t);
  if (p.target && mode === 'play') { const e = p.target, y = e.y + e.d.h * 0.55, c = Math.cos(input.yaw), s = -Math.sin(input.yaw), r = e.d.r + 0.35; for (const m of [-1, 1]) pen.line([[e.x + c * r * m * .7, y + r, e.z + s * r * m * .7], [e.x + c * r * m, y + r * .7, e.z + s * r * m], [e.x + c * r * m, y - r * .7, e.z + s * r * m], [e.x + c * r * m * .7, y - r, e.z + s * r * m * .7]], 0.035, [0.6, 0.6, 0.57], 950 + m * 5); }
  for (let i = fx.length; i--;) { const f = fx[i]; f.t -= dt; if (f.t <= 0) { fx.splice(i, 1); continue; } f.vy -= 14 * dt; f.x += f.vx * dt; f.y = f.air ? f.y + f.vy * dt : Math.max(0.03, f.y + f.vy * dt); f.z += f.vz * dt; const v = Math.hypot(f.vx, f.vy, f.vz) || 1, l = f.l * Math.min(1, f.t * 5); pen.stroke([f.x, f.y, f.z], [f.x - f.vx / v * l, f.y - f.vy / v * l, f.z - f.vz / v * l], 0.07, f.c, f.s, f.s + 1); }
  pen.end(); if (ink.on) for (const q of [room, pen]) q.meshes[0].visible = q.meshes[1].visible = false;
}
// Pink arrows at the screen edge when something winds up out of view.
const cols = h => h.map(v => hueTones(v)[0]), WONDER_COLS = cols([95, 46, 150, 190, 262, 28]), GIANT_COLS = cols([190, 262, 150, 215, 40]), RIDE_COLS = cols([190, 215, 170, 262, 46]);
const v3 = new THREE.Vector3(), v2 = new THREE.Vector2(); function warnings() { let s = ''; if (mode === 'play') for (const e of sim.enemies) if (e.state === 'wind') { v3.set(e.x, e.y + 1 + sim.ground(e.x, e.z), e.z).project(camera); if (v3.z < 1 && Math.abs(v3.x) < 0.96 && Math.abs(v3.y) < 0.96) continue; const f = dirOf(input.yaw), dx = e.x - sim.p.x, dz = e.z - sim.p.z, a = Math.atan2(dx * Math.cos(input.yaw) - dz * Math.sin(input.yaw), dx * f.x + dz * f.z); s += `<b style="transform:translate(-50%,-50%) rotate(${a}rad) translateY(calc(-1 * min(38vw,34vh)))"></b>`; } if ($('warn').innerHTML !== s) $('warn').innerHTML = s; }

function frame(now) {
  requestAnimationFrame(frame); const real = (now - last) / 1000 || 0, dt = Math.min(0.05, real); last = now; if (mode !== 'pause') t += dt;
  if (mode === 'play') {
    const it = input.read(dt); if (mode === 'play') { if (freeze > 0) { freeze -= dt; for (const k of ['dash', 'jump', 'melee']) if (it[k]) input.press.add(k); } else { acc += dt; let first = true; while (acc >= STEP && sim.state === 'playing') { sim.step(STEP, first ? it : { ...it, dash: false, jump: false, melee: false, swap: 0 }); first = false; acc -= STEP; } if (first) for (const k of ['dash', 'jump', 'melee', 'swap']) if (it[k]) input.press.add(it[k] === -1 ? 'swapBack' : k); } react(); hud(); }
  } else if (mode === 'menu') { // the title shows what a run does to you: white, then a pill at a time, then clean again
    const p = sim.p, k = calm ? 0 : Math.floor(t / 1.7) % 9; p.face = Math.PI + Math.sin(t * 0.5) * 0.35;
    if (k !== demo) { demo = k; if (!k) { sim = stageSim(); } else { const q = makePill(Math.random, baseMods(), sim.p.parts, 'hero', 0), size = sim.m.size; q.effects = q.effects.filter(e => !['tiny', 'giant'].includes(e.k)); sim.take(q); sim.events.length = 0; sim.p.ward = 1; stage.ripple(0, 0, 10, hueTones(q.hue)[0]); } }
  }
  input.slow = sim.p.target && mode === 'play' ? 0.62 : 1; device(); score(sim, mode); if (mode !== 'play') { const k = input.menuPad(); if (k) step(k); }
  const st = mode === 'play' && input.move; $('stick').hidden = !st; if (st) { const dx = st.x - st.ox, dy = st.y - st.oy, l = Math.max(1, Math.hypot(dx, dy) / 44); $('stick').style.transform = `translate(${st.ox}px,${st.oy}px)`; $('stick').firstElementChild.style.transform = `translate(${dx / l}px,${dy / l}px)`; }
  { const b = mode === 'play' && sim.enemies.find(e => e.moves); $('boss').hidden = !b; if (b) $('boss').firstElementChild.style.width = `${Math.max(0, b.hp / b.d.hp * 100)}%`; }
  if (message > 0 && mode === 'play') { message -= dt; if (message <= 0) $('say').classList.remove('on'); }
  shake = Math.max(0, shake - dt * 4); hurt = Math.max(0, hurt - dt * 3); const p = sim.p, own = ownedPaints(sim);
  // Everything about the look hangs on this one number: 0 with no pills, near 1 with ten.
  amp += (Math.min(1, (1 - Math.exp(-sim.mutation * 0.3)) * 0.95 + p.colour / 5 * 0.08) * (1 - sim.stolen) - amp) * Math.min(1, dt * 2.5); shared.amp.value = amp; shared.t.value = calm ? 0 : t; { // the two big moments bring their own colours, whatever has been earned
    const w = sim.ride ? RIDE_COLS : sim.here?.kind === 'giant' ? GIANT_COLS : sim.here?.type === 'wonder' ? WONDER_COLS : null; if (sim.here?.kind === 'giant') { const back = sim.here.woke != null && sim.time - sim.here.woke < 4.5 ? 1 : 0; stage.u.look.value += (back - stage.u.look.value) * Math.min(1, dt * 1.5); } if (w) shared.amp.value = Math.max(amp, 0.72); const s = sim.stolen, grey = (c, k) => c.map(v => v + (0.32 - v) * k); stage.palette(w || (s ? own.map(c => grey(c, s)) : own)); if (sim.ride) stage.u.rs.value = sim.ride.s; }
  document.body.classList.toggle('day', !!(sim.ride || sim.here?.type === 'wonder') && mode !== 'menu');
  const lift = sim.ride ? 0 : sim.ground(p.x, p.z); stage.u.hero.value.set(p.x, p.y + lift, p.z); document.body.style.setProperty('--amp', amp.toFixed(2));
  const fov = (innerWidth < innerHeight ? 78 : 62) + (calm || mode !== 'play' ? 0 : sim.ride ? 8 + sim.ride.fast * 14 : p.dash <= 0 ? 0 : 4 + amp * 7); camera.fov += (fov - camera.fov) * Math.min(1, dt * 12); camera.updateProjectionMatrix();
  // Slow device: draw fewer pixels rather than fewer frames, and give them back when there is room.
  if (mode === 'play' && lastMode === 'play' && !window.__roust.holdQuality && pace.frame(real, !sim.enemies.length && !sim.ride)) { store.step = pace.i; save(); resize(); } lastMode = mode;
  if (mode === 'menu') { const tall = innerWidth < innerHeight; const y = sim.ground(0, 0), a = calm ? 0 : Math.sin(t * 0.11) * 0.16, d = tall ? 7 : 5.2, X = tall ? 0 : -1.5; camera.position.set(X + Math.sin(a) * d, y + (tall ? 1.7 : 1.35), Math.cos(a) * d); camera.position.y = Math.max(camera.position.y, sim.ground(camera.position.x, camera.position.z) + 0.7); camera.lookAt(X, y + (tall ? 1.15 : 1.45), 0); }
  else if (sim.ride?.fly) { const R = sim.ride, c = R.on(R.s - 8.4 - R.fast * 2, R.u * 0.72, R.y * 0.72 + 3.1), l = R.on(R.s + 12, R.u * 0.55, R.y * 0.6 + 0.8), g = R.at(R.s), k = calm ? 0 : R.v * 0.016; camera.up.set(g.r[0] * k, 1, g.r[2] * k).normalize(); camera.position.set(...c); camera.lookAt(...l); camera.up.set(0, 1, 0); }
  else if (sim.ride) { // behind and above, looking down the slide
    const R = sim.ride, c = R.on(R.s - (sim.riding ? 7.6 : 6.2) - R.fast * 1.5, R.u * 0.55, sim.riding ? 3.3 : 3.0), l = R.on(R.s + 9, R.u * 0.25, sim.riding ? 1.9 : 1.2), g = R.at(R.s); camera.up.set(g.u[0] * 0.5, 1, g.u[2] * 0.5).normalize(); camera.position.set(...c); camera.lookAt(...l); camera.up.set(0, 1, 0); }
  else { const c = sim.cameraRay(input.yaw, input.pitch), k = calm ? 0 : shake * 0.09; camera.position.set(c.x + (hash(t * 91) - 0.5) * k, c.y + lift + (hash(t * 57) - 0.5) * k, c.z + (hash(t * 73) - 0.5) * k); const heave = !calm && sim.here?.kind === 'giant' ? 1 : 0; camera.position.y += Math.sin(t * 1.8) * 0.16 * heave; camera.rotation.set(input.pitch, input.yaw, Math.sin(t * 0.9) * 0.022 * heave, 'YXZ');
    if (glide > 0) { if (mode === 'play') glide = Math.max(0, glide - dt / 1.9); const g = glide * glide * (3 - 2 * glide), a = input.yaw + g * 0.9; camera.position.x += Math.sin(a) * 15 * g; camera.position.z += Math.cos(a) * 15 * g; camera.position.y += 8 * g; camera.position.y = Math.max(camera.position.y, sim.ground(camera.position.x, camera.position.z) + 1); camera.rotation.set(input.pitch - 0.30 * g, input.yaw + g * 0.55, 0, 'YXZ'); } } // each floor opens wide and settles behind Ronnie; you can already move
  if (mode === 'test') { shared.amp.value = amp = 0.9; const c = sim.cameraRay(t * 0.3, -0.12); camera.position.set(c.x, c.y + lift, c.z); camera.rotation.set(-0.12, t * 0.3, 0, 'YXZ'); test.before(); }
  ink.use(OPT.ink); if (ink.on && amp > 0.3 && mode !== 'menu') document.body.classList.add('day'); draw(mode === 'pause' ? 0 : dt); camera.updateMatrixWorld(); warnings(); peek(); v3.set(p.x, p.y + 1.2 + lift, p.z).project(camera); (ink.on ? ink : stage).render(scene, camera, mode === 'pause' ? 0 : dt, { slow: sim.slow > 0 && mode === 'play' ? 1 : 0, hit: calm ? 0 : hurt, centre: v2.set(v3.x / 2 + 0.5, v3.y / 2 + 0.5) });
  if (mode === 'test') { test.after(); if (test.done) speedDone(); }
}
// For tests: reading state and setting up a scene. Actions under test go through the real controls.
window.__roust = { get sim() { return sim; }, get mode() { return mode; }, get pace() { return pace; }, input, renderer, pen, stage, ink, CHOICE, store, holdQuality: false, heard, STEP, WEAPONS, CAM, emptyIntent };
applyOpt(); menu(); show('menu'); camera.fov = innerWidth < innerHeight ? 78 : 62; requestAnimationFrame(frame);
