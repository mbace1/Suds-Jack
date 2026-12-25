// two/main.js — the page round the slice: a clock, your hands, the sound, the words.
import { Sim, kindFrom, lookDir, facing, RUN } from './sim.js';
import { Renderer } from './render.js';
import { Fx } from './fx.js';
import { InputManager } from '../../js/input.js?v=112';
import { AudioKit } from '../../js/audio.js?v=85';
import { TUNING } from '../../js/tuning.js?v=85';

const $ = id => document.getElementById(id), clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const canvas = $('world'), hud = $('hud'), ui = $('touch'), manual = !!window.__TWO_MANUAL;
const OPT = 'hyperDaggerTwo'; let opt = { wide: false }; try { opt = { ...opt, ...JSON.parse(localStorage.getItem(OPT) || '{}') }; } catch {} const save = () => { try { localStorage.setItem(OPT, JSON.stringify(opt)); } catch {} };

const base = new URL('../matter/', import.meta.url), meta = await (await fetch(new URL('kinds.json', base))).json(), kinds = {};
for (const k of ['brute', 'skull']) kinds[k] = kindFrom(new Uint8Array(await (await fetch(new URL(k + '.bin', base))).arrayBuffer()), meta[k]);
const input = new InputManager(), kit = new AudioKit(), sim = new Sim(kinds), fx = new Fx(); let ren;
try { ren = new Renderer(canvas, kinds); } catch (e) { $('card').innerHTML = '<h1>This device cannot draw it</h1><p></p>'; $('card').querySelector('p').textContent = e.message; $('card').hidden = false; throw e; }

// no sound device, or sound not allowed yet: every voice is silent and the game goes on
const audio = new Proxy(kit, { get: (k, n) => typeof k[n] !== 'function' ? k[n] : n === 'ensure' || k.ctx ? k[n].bind(k) : () => {} });
let state = 'menu', yaw = 0, pitch = 0, ramp = 0, last = 0, time = 0, bob = 0, roll = 0, dip = 0, shake = 0, flash = 0, hurt = 0, dead = 0, speed = 0, recoil = 0, muzzle = 0, zoom = 0, hx = 0, hy = 0, locked = false, told = {}, sayT = 0, seed = 7;

// ------------------------------------------------------------ the size of the picture follows the frame rate
const perf = { scale: 0.62, top: 1, win: [], good: 0, all: [], px: 0, n: 0, cap: 0, downs: 0, first: 0 };
function size() { const d = Math.min(window.devicePixelRatio || 1, 1.5); let w = Math.round(innerWidth * d), h = Math.round(innerHeight * d); const k = Math.min(1, Math.sqrt(2.1e6 / (w * h))); w = Math.round(w * k); h = Math.round(h * k); ren.resize(w, h, perf.scale); ui.width = innerWidth; ui.height = innerHeight; }
function measure(ms) {
  if (ms > 250) return; if (state === 'play') { perf.all.push(ms); perf.px += ren.w * ren.h; perf.n++; } perf.win.push(ms); if (perf.win.length < 36) return;
  const a = perf.win.sort((x, y) => x - y), m = a[a.length >> 1], hi = a[Math.floor(a.length * .85)]; perf.win = []; $('fps').textContent = Math.round(1000 / m) + ' fps';
  if (perf.cap) return;
  if (m > 18.6 || hi > 24) { if (!perf.downs) perf.first = m; perf.downs++; perf.good = 0; perf.top = Math.max(.3, perf.scale * .97);
    // three smaller pictures and no faster: something else holds the rate (iPad low-power mode holds it at 30)
    if (perf.downs >= 3 && Math.abs(m - perf.first) < 1.2 && Math.abs(m - 33.3) < 2.5) { perf.cap = 30; perf.scale = .62; } else perf.scale = Math.max(.3, perf.scale * (m > 28 ? .76 : .88)); size(); }
  else { perf.downs = 0; if (++perf.good >= 4 && perf.scale < perf.top) { perf.good = 0; perf.scale = Math.min(perf.top, perf.scale * 1.08); size(); } }
}
function report() { const a = [...perf.all].sort((x, y) => x - y), n = a.length || 1, s = a.reduce((x, y) => x + y, 0) || 1; return { fps: +(1000 * n / s).toFixed(1), slowest1pc: +(1000 / (a[Math.floor(n * .99)] || 1)).toFixed(1), picture: `${ren.w}x${ren.h}`, meanPixels: Math.round(perf.px / Math.max(1, perf.n)), screen: `${innerWidth}x${innerHeight}@${window.devicePixelRatio || 1}`, heldAt30: !!perf.cap, gpu: String(ren.gpu), frames: n, wide: opt.wide, controls: input.gamepad ? 'controller' : input.touchMode ? 'touch' : 'mouse' }; }

// ------------------------------------------------------------ words
const fingers = () => input.touchMode || matchMedia('(pointer: coarse)').matches;
const key = { fire: () => input.gamepad ? (input.padKind === 'ps' ? 'R2' : 'RT') : fingers() ? 'hold the right thumb' : 'hold the mouse button', dash: () => input.gamepad ? (input.padKind === 'ps' ? '○' : 'B') : fingers() ? 'flick either thumb' : 'Shift', jump: () => input.gamepad ? (input.padKind === 'ps' ? '✕' : 'A') : fingers() ? 'tap' : 'Space' };
function say(big, small = '', secs = 2.6) { $('big').textContent = big; $('small').textContent = small; $('say').classList.add('on'); sayT = secs; }
const once = (k, n = 1) => (told[k] = (told[k] || 0) + 1) <= n;
/** The title picture: the big one in front of the sun, already shot through. It is also a fair load to measure. */
function title() {
  sim.reset(3); const k = kinds.brute, V = sim.slots[0].V = k.V.clone(); V.cutCapsule(.95, .75, 2.9, .75, .75, -2.9, .95, .2, 1);
  sim.brutes.push({ id: 1, slot: 0, p: { x: 1.3, y: 3.75, z: -3.6 }, m: facing({ x: -.12, y: -.16, z: 1 }), s: 1.05, r: k.r * 1.05, state: 'stalk', flare: .5, hot: 0, lost: k.solid * .2, hole: { a: { x: .95, y: .75, z: 2.9 }, b: { x: .75, y: .75, z: -2.9 }, r: 1, k: 0 }, at: { x: 0, y: 0, z: 0 } });
  for (const [x, y, z, j] of [[-6.4, 6.3, -4, .3], [7.4, 4.5, -4, .1], [-3.0, 5.0, -8, .45]]) sim.skulls.push({ p: { x, y, z }, m: facing({ x: -x * .6, y: 1 - y * .6, z: 9 }), s: 1.15, hot: 0, stun: 0, jaw: j, born: 1 });
}
function hands() { const pad = input.gamepad, touch = fingers(); const rows = pad ? [['Shoot', key.fire()], ['Dash', key.dash()], ['Jump, twice', key.jump()], ['Slam', `in the air, look down, ${key.dash()}`]] : touch ? [['Move', 'left thumb'], ['Look and shoot', 'hold the right thumb'], ['Dash', 'flick either thumb'], ['Jump, twice', 'tap']] : [['Shoot', 'hold the mouse button'], ['Dash', 'Shift'], ['Jump, twice', 'Space'], ['Slam', 'in the air, look down, Shift']]; const h = rows.map(r => r.join('|')).join(); if (hands.was === h) return; hands.was = h; $('hands').replaceChildren(...rows.flatMap(r => { const a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = r[0]; b.textContent = r[1]; return [a, b]; })); }
function card(kind) {
  $('card').hidden = false; hud.hidden = true; $('say').classList.remove('on'); $('card').dataset.kind = kind; const r = $('result'); r.hidden = kind !== 'over'; $('goal').hidden = kind === 'over'; $('hands').hidden = kind === 'over';
  $('title').textContent = kind === 'over' ? (sim.over === 'done' ? 'You lasted the minute' : `${sim.t.toFixed(1)} seconds`) : kind === 'pause' ? 'Paused' : 'Shoot a hole in it. Fly through the hole.'; $('go').textContent = kind === 'over' ? 'Again' : kind === 'pause' ? 'Go on' : 'Start'; $('view').textContent = opt.wide ? 'View: wide' : 'View: normal';
  if (kind === 'over') { const s = sim.stats, p = report(); const put = (id, v) => { $(id).textContent = v; }; put('rHoles', s.holes); put('rSkulls', s.skulls); put('rAir', s.air); put('rFlow', Math.round(sim.peak * 100) + '%'); put('rFps', `${Math.round(p.fps)} frames a second, slowest ${Math.round(p.slowest1pc)}`); put('rPic', `Picture ${p.picture.replace('x', ' × ')}${p.heldAt30 ? '. The device is holding it at 30: check low-power mode.' : ''}`); if (!manual) window.dispatchEvent(new CustomEvent('two-result', { detail: { ...p, result: sim.over, seconds: +sim.t.toFixed(1), hitBy: sim.by || '', ...s, peak: +sim.peak.toFixed(2) } })); }
  if (document.pointerLockElement) document.exitPointerLock(); if (matchMedia('(pointer: fine)').matches || input.gamepad) $('go').focus({ preventScroll: true });
}
function lock() { if (input.touchMode || input.gamepad || !matchMedia('(pointer: fine)').matches) return; try { const p = document.body.requestPointerLock?.(); p?.catch?.(() => {}); } catch {} }
function start() {
  audio.ensure(); if (state === 'pause') { state = 'play'; } else { sim.reset(++seed); fx.clear(); yaw = pitch = 0; told = {}; dead = hurt = flash = shake = 0; sim.by = ''; perf.all = []; perf.px = perf.n = 0; state = 'play'; audio.droneStart(); audio.musicStart(); say('Shoot the skulls', key.fire()); }
  $('card').hidden = true; hud.hidden = false; input.releaseTouches(); input.consumeJump(); input.consumeDash(); input.consumeDashFlick(); input.consumeLook(); lock(); locked = false; document.activeElement?.blur?.();
}
function pause() { if (state !== 'play') return; state = 'pause'; audio.musicStop(); card('pause'); }
$('go').onclick = () => { if (state === 'pause') audio.musicStart(); start(); }; $('view').onclick = () => { opt.wide = !opt.wide; save(); $('view').textContent = opt.wide ? 'View: wide' : 'View: normal'; }; $('pause').onclick = pause;
addEventListener('keydown', e => { if (e.code === 'KeyV') $('view').click(); if ((e.code === 'Escape' || e.code === 'KeyP') && state === 'play') pause(); });
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) locked = true; else if (locked) { locked = false; pause(); } }); addEventListener('blur', pause); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }); addEventListener('resize', size);
canvas.addEventListener('click', () => { if (state === 'play' && !document.pointerLockElement) lock(); });

// ------------------------------------------------------------ your hands
function hand(dt) {
  const L = TUNING.look, m = input.consumeLook(), r = input.getLookRate(); let k = 1;
  if (input.gamepad && !input.right.active) { ramp = Math.hypot(r.x, r.y) > L.rampPush ? Math.min(1, ramp + dt / L.rampT) : Math.max(0, ramp - dt * 3 / L.rampT); k = 1 + ramp * (L.rampMax - 1); // the stick slows a little over a target, never the mouse
    const e = sim.eye, d = lookDir(yaw, pitch); for (const b of [...sim.skulls, ...sim.brutes]) { const x = b.p.x - e.x, y = b.p.y - e.y, z = b.p.z - e.z, l = Math.hypot(x, y, z); if (l < 24 && (x * d.x + y * d.y + z * d.z) / l > Math.cos(.10 + .5 / l)) { k *= .62; break; } } yaw -= r.x * L.padYaw * k * dt; pitch -= r.y * L.padPitch * k * dt; }
  else { yaw -= r.x * L.touchYaw * dt; pitch -= r.y * L.touchPitch * dt; }
  yaw -= m.dx * L.mouseSens; pitch = clamp(pitch - m.dy * L.mouseSens, -1.45, 1.45); const flick = input.consumeDashFlick();
  return { yaw, pitch, move: input.getMove(), fire: input.firing, jump: input.consumeJump(), dash: input.consumeDash(), flick, assist: input.gamepad || input.touchMode };
}

const heard = {
  fire() { audio.fire(); recoil = Math.min(1, recoil + .5); muzzle = 1; }, hit() { audio.hit(); }, carve() { if (Math.random() < .5) audio._tone('triangle', 420, 120, .05, .10); }, kill(e) { audio.gib(false); shake = Math.min(1, shake + .12); if (e.air && once('air', 2)) say('In the air: worth more', '', 1.2); },
  brute(e) { audio.stinger(); if (e.n === 1) say('Dig into its face', 'keep your shots in one place', 3.4); }, wind() { audio.roar(); }, charge() { audio._noise(.6, 'lowpass', 420, .8, .4); shake = Math.min(1, shake + .15); },
  open() { audio._noise(.5, 'bandpass', 2400, .8, .4); audio._tone('sawtooth', 160, 880, .28, .22); audio._tone('sine', 1760, 1760, .5, .10); flash = Math.max(flash, .10); shake = Math.min(1, shake + .3); input.rumble?.(.5, .8, 160); if (once('open', 4)) say('Dash through!', key.dash(), 3); },
  shut() { audio.roar(); if (once('shut')) say('It healed', 'open it again, then dash', 2.2); }, enter() { audio.dash(); audio._tone('sine', 90, 420, .26, .3); $('say').classList.remove('on'); }, split() { audio.gib(true); audio.shotgun(); flash = .30; shake = 1; input.rumble?.(1, 1, 260); }, through() { audio._tone('sine', 660, 990, .22, .14); },
  crumble() { audio.gib(true); shake = Math.min(1, shake + .5); }, dash() { audio.dash(); }, dive() { audio._noise(.18, 'bandpass', 500, 1, .3); }, slam(e) { audio.gib(true); audio._tone('sine', 90, 28, .5, .5); shake = Math.min(1, shake + .5 * e.power); dip = .5; input.rumble?.(.9, .4, 180); if (e.n) say(e.n === 1 ? 'One in the air' : `${e.n} in the air`, 'shoot them', 1.3); }, thud() { audio._tone('sine', 80, 34, .3, .3); shake = Math.min(1, shake + .12); },
  jump() { audio.jump(); }, land(e) { dip = Math.min(.35, e.v * .022); }, hurt(e) { audio._tone('square', 180, 50, .3, .4); audio._noise(.3, 'lowpass', 700, .8, .5); hurt = 1; shake = 1; input.rumble?.(1, 1, 300); }, dead() { audio.death(); }, done() { audio.levelup(); },
};

function frame(dt) {
  time += dt; hands(); input.pollGamepad(); const ev = input.consumeUi(), inp = hand(dt);
  if (state !== 'play') { if (ev.a || ev.start) $('go').click(); else if (ev.y) $('view').click(); } else if (ev.start) pause();
  if (state === 'play') { let left = dt; let first = true; while (left > 1e-6) { const s = Math.min(left, 1 / 60); sim.step(s, first ? inp : { ...inp, jump: false, dash: false, flick: null }); first = false; left -= s; } advance(dt); if (sim.over && !manual) { state = 'ending'; audio.musicStop(); audio.droneStop(); setTimeout(() => { state = 'over'; card('over'); }, sim.over === 'dead' ? 1300 : 900); } }
  else if (state === 'ending') { sim.step(dt * .35, inp); advance(dt * .35); } else { if (state === 'menu') { yaw = (innerWidth > innerHeight ? .42 : -.12) + Math.sin(time * .21) * .05; pitch = .10 + Math.sin(time * .17) * .02; sim.flow = .35; sim.brutes[0].p.y = 3.75 + Math.sin(time * .9) * .16; sim.skulls.forEach((s, i) => { s.p.y += Math.cos(time * 1.3 + i * 2) * dt * .35; }); } fx.step(dt * .6, sim); }
  words(dt); paint();
}
function advance(dt) {
  for (const e of sim.events) { fx.on(e); heard[e.type]?.(e); } sim.events.length = 0; fx.step(dt, sim); audio.musicUpdate(clamp(.15 + sim.flow * .85, 0, 1)); const p = sim.p, v = Math.hypot(p.v.x, p.v.z), ground = p.feet.y < .01; const E = (a, b, k) => a + (b - a) * Math.min(1, dt * k);
  bob += dt * v * .95 * (ground ? 1 : 0); dip = Math.max(0, dip - dt * 1.6); shake = Math.max(0, shake - dt * 1.9); flash = Math.max(0, flash - dt * 1.7); hurt = Math.max(0, hurt - dt * 1.5); recoil = Math.max(0, recoil - dt * 9); muzzle = Math.max(0, muzzle - dt * 14); dead = sim.over === 'dead' ? Math.min(1, dead + dt * 1.6) : 0;
  const fast = p.thread ? 1 : p.dashT > 0 ? .75 : p.slam ? .8 : clamp((v - 10.5) / 10, 0, .5); speed = E(speed, fast, fast > speed ? 22 : 5); zoom = E(zoom, p.thread ? .16 : p.dashT > 0 ? .05 : 0, 9); const side = p.v.x * Math.cos(yaw) - p.v.z * Math.sin(yaw); roll = E(roll, clamp(-side * .0032, -.05, .05), 8); hx = E(hx, clamp(-side * .0022, -.03, .03), 9); hy = E(hy, Math.sin(bob * 2) * .006 * Math.min(1, v / 8) - (p.dashT > 0 || p.thread ? .05 : 0) - dip * .08, 14);
}
const cam = new Float32Array(9), warn = new Float32Array(16);
export function view() {
  const e = sim.eye, j = shake * shake * .035, a = yaw + Math.sin(time * 47) * j, b = pitch + Math.sin(time * 41 + 1) * j, z = roll + Math.sin(time * 37 + 2) * j, cy = Math.cos(a), sy = Math.sin(a), cp = Math.cos(b), sp = Math.sin(b), cr = Math.cos(z), sr = Math.sin(z), R = [cy, 0, -sy], U = [sy * sp, cp, cy * sp];
  for (let i = 0; i < 3; i++) { cam[i] = R[i] * cr + U[i] * sr; cam[3 + i] = U[i] * cr - R[i] * sr; } cam[6] = sy * cp; cam[7] = -sp; cam[8] = cy * cp;
  const asp = canvas.width / canvas.height, tall = asp < 1 ? 1 / asp * .8 : 1, k = (opt.wide ? 1.06 : .80) * tall * (1 + zoom); warn.fill(0); if (state === 'play') sim.behind(opt.wide ? 1.25 : .85).forEach((w, i) => warn.set([w.a, w.k, w.big ? 1 : 0, 0], i * 4));
  return { cam, eye: { x: e.x, y: e.y + Math.sin(bob * 2) * .035 - dip * .5, z: e.z }, k, lens: opt.wide ? .5 : 1, time, flow: sim.flow, quality: perf.scale < .4 ? 0 : 1, recoil, muzzle, handX: hx, handY: state === 'menu' ? -.5 : hy, speed, hurt: hurt + (sim.p.hits === 1 && state === 'play' ? .16 + .06 * Math.sin(time * 5) : 0), flash, dead, warn };
}
function paint() { ren.draw(sim, view(), fx); }
function words(dt) {
  $('time').textContent = sim.t.toFixed(1); $('bar').style.transform = `scaleX(${sim.flow.toFixed(3)})`; for (let i = 0; i < 3; i++) $('hits').children[i].className = i < sim.p.hits ? 'on' : ''; if (sayT > 0) { sayT -= dt; if (sayT <= 0) $('say').classList.remove('on'); }
  $('aim').className = sim._tunnelAhead() ? 'go' : ''; if (state === 'play') { if (sim.t > 24 && !sim.stats.slams && once('slam')) say('Slam', `jump, look down, ${key.dash()}`, 3.2); if (sim.t > RUN - 12 && once('last')) say('Two of them now', 'ten seconds', 2); }
  const c = ui.getContext('2d'); c.clearRect(0, 0, ui.width, ui.height); if (state === 'play') input.drawTouchUI(c);
}
const loop = now => { const ms = now - last; last = now; if (ms > 0 && ms < 1000) { measure(ms); frame(Math.min(.05, ms / 1000)); } requestAnimationFrame(loop); };
size(); title(); $('load').remove(); card('menu');
window.__two = { sim, fx, ren, opt, input, perf, report, start, view, paint, size, advance, get state() { return state; }, look(y, p) { yaw = y; pitch = p; }, set(o) { if ('time' in o) time = o.time; if ('state' in o) state = o.state; if (o.play) { $('card').hidden = true; hud.hidden = false; state = 'play'; } }, words };
if (!manual) requestAnimationFrame(t => { last = t; requestAnimationFrame(loop); });
