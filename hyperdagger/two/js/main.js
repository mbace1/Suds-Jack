// two/main.js — the page round the season: a clock, your hands, the sound, the words.
import { Sim, kindFrom, unpack, lookDir, facing, KINDS, S1, T } from './sim.js';
import { grade } from './season1.js';
import { Ears } from './ears.js';
import { Renderer } from './render.js';
import { Fx } from './fx.js';
import { InputManager } from '../../js/input.js?v=112';
import { AudioKit } from '../../js/audio.js?v=85';
import { TUNING } from '../../js/tuning.js?v=85';

const $ = id => document.getElementById(id), clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const canvas = $('world'), hud = $('hud'), ui = $('touch'), manual = !!window.__TWO_MANUAL;
const OPT = 'hyperDaggerTwo'; let opt = { wide: false, best: {}, runs: [], met: {} }; try { opt = { ...opt, ...JSON.parse(localStorage.getItem(OPT) || '{}') }; } catch {} const save = () => { try { localStorage.setItem(OPT, JSON.stringify(opt)); } catch {} };

const base = new URL('../matter/', import.meta.url), meta = await (await fetch(new URL('kinds.json', base))).json(), kinds = {};
await Promise.all(KINDS.map(async k => { kinds[k] = kindFrom(unpack(await (await fetch(new URL(k + '.json', base))).json()), meta[k]); }));
const input = new InputManager(), kit = new AudioKit(), sim = new Sim(kinds), fx = new Fx(), ears = new Ears(kit); let ren;
try { ren = new Renderer(canvas, kinds); } catch (e) { $('card').innerHTML = '<h1>This device cannot draw it</h1><p></p>'; $('card').querySelector('p').textContent = e.message; $('card').hidden = false; throw e; }

// no sound device, or sound not allowed yet: every voice is silent and the game goes on
const audio = new Proxy(kit, { get: (k, n) => typeof k[n] !== 'function' ? k[n] : n === 'ensure' || k.ctx ? k[n].bind(k) : () => {} });
let state = 'menu', yaw = 0, pitch = 0, ramp = 0, last = 0, time = 0, bob = 0, roll = 0, dip = 0, shake = 0, flash = 0, hurt = 0, dead = 0, speed = 0, recoil = 0, muzzle = 0, zoom = 0, hx = 0, hy = 0, locked = false, told = {}, sayT = 0, part = 0, beat = false;
const REC = `${S1.id}:${S1.rules}`;   // a time only stands against the same season under the same rules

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
/** A thing is explained the first few times you meet it, then never again: a good run is quiet. */
const teach = (k, big, small, secs = 3.4) => { const n = opt.met[k] || 0; if (n >= 3 || !once('teach-' + k)) return; opt.met[k] = n + 1; save(); say(big, small, secs); };
const NAME = { skull: 'a skull', spider: 'the spider', squid: 'a squid', brute: 'a brute', centipede: 'the centipede' };
/** The title picture: the big one in front of the sun, already shot through. It is also a fair load to measure. */
function title() {
  sim.reset(3); const k = kinds.brute, i = sim.slot('brute'), V = sim.slots[i].V; V.cutCapsule(.95, .75, 2.9, .75, .75, -2.9, .95, .2, 1);
  sim.bigs.push({ id: 1, kind: 'brute', slot: i, p: { x: 1.3, y: 3.75, z: -3.6 }, m: facing({ x: -.12, y: -.16, z: 1 }), s: 1.05, r: k.r * 1.05, state: 'stalk', flare: .5, hot: 0, stun: 0, lost: k.solid * .2, hole: { a: { x: .95, y: .75, z: 2.9 }, b: { x: .75, y: .75, z: -2.9 }, r: 1, k: 0 } });
  for (const [x, y, z, j] of [[7.4, 4.5, -4, .1], [-2.4, 7.4, -6, .4]]) sim.skulls.push({ id: 9, kind: 'skull', p: { x, y, z }, v: { x: 0, y: 0, z: 0 }, m: facing({ x: -x * .6, y: 1 - y * .6, z: 9 }), s: 1.15, hot: 0, stun: 0, jaw: j, born: 1 });
}
function hands() { const pad = input.gamepad, touch = fingers(); const rows = pad ? [['Shoot', key.fire()], ['Dash', key.dash()], ['Jump, twice', key.jump()], ['Slam', `in the air, look down, ${key.dash()}`]] : touch ? [['Move', 'left thumb'], ['Look and shoot', 'hold the right thumb'], ['Dash', 'flick either thumb'], ['Jump, twice', 'tap']] : [['Shoot', 'hold the mouse button'], ['Dash', 'Shift'], ['Jump, twice', 'Space'], ['Slam', 'in the air, look down, Shift']]; const h = rows.map(r => r.join('|')).join(); if (hands.was === h) return; hands.was = h; $('hands').replaceChildren(...rows.flatMap(r => { const a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = r[0]; b.textContent = r[1]; return [a, b]; })); }
const nextMark = t => { const g = [...S1.grades].reverse().find(g => g[0] > t); return g ? { at: g[0], name: g[1] } : null; }, secsOf = t => `${t.toFixed(1)} s`;
/** The run is over: what it was worth, what ended it, and what to reach for next. */
function verdict() {
  const t = sim.t, g = grade(t), was = opt.best[REC] || 0, n = nextMark(t); beat = !sim.practice && t > was; if (beat) opt.best[REC] = +t.toFixed(3); if (!sim.practice) opt.runs = [+t.toFixed(1), ...opt.runs].slice(0, 8); save();
  $('title').textContent = sim.over === 'done' ? 'You lasted 300 seconds' : `${t.toFixed(1)} seconds`; $('grade').textContent = sim.practice ? '' : g; $('grade').hidden = !!sim.practice;
  const to = n ? `${(n.at - t).toFixed(1)} s more is ${n.name === 'Crown' ? 'the crown' : (/^[AS]/.test(n.name) ? 'an ' : 'a ') + n.name}.` : ''; $('line').textContent = sim.practice ? `Practice from ${S1.parts[part][0].toLowerCase()}. It sets no record.` : beat ? (was ? `New best. It was ${secsOf(was)}. ` : 'Your first time on the board. ') + to : `Your best is ${secsOf(was)}. ${to}`;
  $('by').textContent = sim.wounds.length ? 'Hit by ' + sim.wounds.map(([w, by]) => `${NAME[by] || by} at ${w.toFixed(0)} s`).join(', ') + '.' : 'Nothing touched you.';
}
function card(kind) {
  const over = kind === 'over', pad = kind !== 'menu'; $('card').hidden = false; hud.hidden = true; $('say').classList.remove('on'); $('card').dataset.kind = kind; $('result').hidden = !over; $('goal').hidden = over; $('hands').hidden = over; $('grade').hidden = !over; $('line').hidden = $('by').hidden = !over; $('parts').hidden = true; $('practice').setAttribute('aria-expanded', 'false');
  const best = opt.best[REC]; $('title').textContent = pad ? 'Paused' : 'Season 1'; $('goal').textContent = kind === 'pause' ? `${secsOf(sim.t)} so far.` : `Stay alive. The clock is your score. You can take three hits.${best ? ` Your best is ${secsOf(best)}, grade ${grade(best)}.` : ''}`; $('go').textContent = over ? 'Again' : kind === 'pause' ? 'Go on' : 'Start'; $('again').hidden = kind !== 'pause'; $('view').textContent = opt.wide ? 'View: wide' : 'View: normal';
  if (over) { verdict(); const s = sim.stats, p = report(), put = (id, v) => { $(id).textContent = v; }; put('rHoles', s.holes + s.rides); put('rSkulls', s.skulls); put('rGems', s.gems); put('rFlow', Math.round(sim.peak * 100) + '%'); put('rFps', `${Math.round(p.fps)} frames a second, slowest ${Math.round(p.slowest1pc)}. Picture ${p.picture.replace('x', ' × ')}${p.heldAt30 ? '. The device is holding it at 30: check low-power mode.' : '.'}`); if (!manual) window.dispatchEvent(new CustomEvent('two-result', { detail: { ...p, result: sim.over, seconds: +sim.t.toFixed(1), practice: sim.practice, hitBy: sim.by || '', ...s, level: sim.level, peak: +sim.peak.toFixed(2) } })); }
  if (document.pointerLockElement) document.exitPointerLock(); if (matchMedia('(pointer: fine)').matches || input.gamepad) $('go').focus({ preventScroll: true });
}
$('parts').replaceChildren(...S1.parts.map(([name], i) => { const b = document.createElement('button'); b.textContent = i ? name : 'The whole run'; b.onclick = () => { part = i; start(true); }; return b; }));
function lock() { if (input.touchMode || input.gamepad || !matchMedia('(pointer: fine)').matches) return; try { const p = document.body.requestPointerLock?.(); p?.catch?.(() => {}); } catch {} }
function start(fresh = state !== 'pause') {
  audio.ensure(); if (fresh) { const [, at, gems] = S1.parts[part]; sim.reset(7, at, gems); fx.clear(); yaw = pitch = 0; told = {}; dead = hurt = flash = shake = 0; perf.all = []; perf.px = perf.n = 0; if (kit._music) audio.musicStop(); if (!at) teach('fire', 'Shoot the skulls', key.fire()); }
  state = 'play'; audio.droneStart(); audio.musicStart(); if (kit._music) kit._music.bus.gain.cancelScheduledValues(0); ears.start();
  $('card').hidden = true; hud.hidden = false; input.releaseTouches(); input.consumeJump(); input.consumeDash(); input.consumeDashFlick(); input.consumeLook(); lock(); locked = false; document.activeElement?.blur?.();
}
function hush() { audio.musicStop(); ears.stop(); }
function pause() { if (state !== 'play') return; state = 'pause'; hush(); card('pause'); }
$('go').onclick = () => start(); $('again').onclick = () => start(true); $('view').onclick = () => { opt.wide = !opt.wide; save(); $('view').textContent = opt.wide ? 'View: wide' : 'View: normal'; }; $('pause').onclick = pause;
$('practice').onclick = () => { const open = $('parts').hidden; $('parts').hidden = !open; $('practice').setAttribute('aria-expanded', String(open)); if (open) $('parts').querySelector('button').focus({ preventScroll: false }); };
/** The stick or the arrows walk the buttons; the first press lands on the main one. */
function walk(d) { const all = [...$('card').querySelectorAll('button')].filter(b => b.offsetParent), i = all.indexOf(document.activeElement); (all[i < 0 ? all.indexOf($('go')) : (i + d + all.length) % all.length] || $('go')).focus(); }
addEventListener('keydown', e => { if (e.repeat) return; if (e.code === 'KeyV') $('view').click(); if (e.code === 'KeyR' && state !== 'menu') start(true); if ((e.code === 'Escape' || e.code === 'KeyP') && state === 'play') pause(); if (state !== 'play' && /^Arrow/.test(e.code)) { e.preventDefault(); walk(/Down|Right/.test(e.code) ? 1 : -1); } });
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) locked = true; else if (locked) { locked = false; pause(); } }); addEventListener('blur', pause); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }); addEventListener('resize', size);
canvas.addEventListener('click', () => { if (state === 'play' && !document.pointerLockElement) lock(); });

// ------------------------------------------------------------ your hands
function hand(dt) {
  const L = TUNING.look, m = input.consumeLook(), r = input.getLookRate(); let k = 1;
  if (input.gamepad && !input.right.active) { ramp = Math.hypot(r.x, r.y) > L.rampPush ? Math.min(1, ramp + dt / L.rampT) : Math.max(0, ramp - dt * 3 / L.rampT); k = 1 + ramp * (L.rampMax - 1); // the stick slows a little over a target, never the mouse
    const e = sim.eye, d = lookDir(yaw, pitch); for (const b of sim.foes()) { const x = b.p.x - e.x, y = b.p.y - e.y, z = b.p.z - e.z, l = Math.hypot(x, y, z); if (l < 24 && (x * d.x + y * d.y + z * d.z) / l > Math.cos(.10 + .5 / l)) { k *= .62; break; } } yaw -= r.x * L.padYaw * k * dt; pitch -= r.y * L.padPitch * k * dt; }
  else { yaw -= r.x * L.touchYaw * dt; pitch -= r.y * L.touchPitch * dt; }
  yaw -= m.dx * L.mouseSens; pitch = clamp(pitch - m.dy * L.mouseSens, -1.45, 1.45); const flick = input.consumeDashFlick();
  return { yaw, pitch, move: input.getMove(), fire: input.firing, jump: input.consumeJump(), dash: input.consumeDash(), flick, assist: input.gamepad || input.touchMode };
}

const jolt = k => { shake = Math.min(1, shake + k); }, A = audio;
/** What each event sounds like. Anything with a place is played from that place. */
const heard = {
  fire() { A.fire(); recoil = Math.min(1, recoil + .5); muzzle = 1; }, hit() { A.hit(); }, crack(e) { A._tone('triangle', e.maw ? 300 : 520, 140, .06, .14); }, carve() { if (Math.random() < .5) A._tone('triangle', 420, 120, .05, .10); }, kill() { A.gib(false); jolt(.12); },
  first(e) { if (e.kind === 'spider') teach('spider', 'It steals your gems', 'kill it and they all come back'); if (e.kind === 'squid') teach('squid', 'It breathes skulls', 'keep shooting one place until you see through it'); if (e.kind === 'brute') teach('brute', 'Dig right through it', 'flying the hole gives one hit back'); if (e.kind === 'worm') teach('worm', 'The centipede', 'break its rings, or dash into the burning mouth', 4); },
  worm() { A.stinger(); A._tone('sawtooth', 44, 31, 2.4, .4); jolt(.2); },
  rise(e) { A._tone('sawtooth', e.kind === 'brute' ? 46 : 70, e.kind === 'brute' ? 92 : 150, 1, .3); A._noise(.9, 'lowpass', 320, .8, .5); jolt(.15); }, scuttle() { A._noise(.4, 'bandpass', 3600, 5, .3); }, hiss() { A._noise(.55, 'highpass', 3200, 1, .30); }, leap() { A._noise(.2, 'bandpass', 1500, 2, .4); }, thump() { A._tone('sine', 110, 40, .16, .3); }, eat() { A._tone('sine', 1320, 440, .16, .2); },
  squash() { A.gib(true); A._noise(.3, 'bandpass', 2600, 2, .3); }, breath() { A._tone('sawtooth', 124, 247, .9, .22); A._tone('sawtooth', 82, 165, .9, .22); A._noise(.9, 'bandpass', 620, 2, .4); },
  roar() { A.roar(); A._tone('sawtooth', 92, 310, .75, .3); jolt(.2); teach('mouth', 'The mouth burns', `dash into it: ${key.dash()}`, 1.8); }, dive2() { A._noise(.9, 'bandpass', 900, 1.2, .5); A._tone('sawtooth', 240, 70, .9, .25); }, link(e) { A.gib(!e.ride); A._tone('square', e.ride ? 200 + 60 * (told.ring = (told.ring || 0) + 1) : 260, 60, .16, .2); jolt(e.ride ? .22 : .12); }, cut() { A.stinger(); if (once('cut')) say('Now there are two', '', 1.8); }, slain() { A.levelup(); A._tone('sine', 60, 30, 1.6, .5); flash = Math.max(flash, .25); jolt(.6); say('The centipede is dead', '', 2); },
  swallow() { A.dash(); A._tone('sine', 70, 700, .8, .3); told.ring = 0; $('say').classList.remove('on'); }, gutted() { A.shotgun(); A.gib(true); flash = .34; shake = 1; input.rumble?.(1, 1, 360); }, heal() { A._tone('sine', 523, 523, .16, .22); A._tone('sine', 784, 784, .34, .22, kit.ctx?.currentTime + .1); say('One hit back', '', 1.4); },
  gem(e) { A._tone('sine', 980 + 40 * (e.n % 6), 1000 + 40 * (e.n % 6), .09, .11); }, level(e) { A.levelup(); flash = Math.max(flash, .14); say(['', '', 'Faster', 'They bend to the target', 'Nothing left to learn'][e.n], `hand ${e.n}`, 1.7); },
  wind() { A.roar(); }, charge() { A._noise(.6, 'lowpass', 420, .8, .4); jolt(.15); }, omen(e) { if (!e.n) { if (e.kind === 'skull') A._tone('triangle', 330, 165, .5, .12); else A._tone('sine', 55, 110, .8, .35); } }, spawn() { A._noise(.12, 'bandpass', 900, 2, .12); },
  open(e) { A._noise(.5, 'bandpass', 2400, .8, .4); A._tone('sawtooth', 160, 880, .28, .22); A._tone('sine', 1760, 1760, .5, .10); flash = Math.max(flash, .10); jolt(.3); input.rumble?.(.5, .8, 160); teach('open', 'Dash through!', key.dash(), 2.4); },
  shut() { A.roar(); teach('shut', 'It healed', 'open it again, then dash', 2.2); }, enter() { A.dash(); A._tone('sine', 90, 420, .26, .3); $('say').classList.remove('on'); }, split(e) { A.gib(true); A.shotgun(); flash = e.kind === 'brute' ? .30 : .18; shake = 1; input.rumble?.(1, 1, 260); }, through() { A._tone('sine', 660, 990, .22, .14); },
  crumble() { A.gib(true); jolt(.5); }, dash() { A.dash(); }, dive() { A._noise(.18, 'bandpass', 500, 1, .3); }, slam(e) { A.gib(true); A._tone('sine', 90, 28, .5, .5); jolt(.5 * e.power); dip = .5; input.rumble?.(.9, .4, 180); }, thud() { A._tone('sine', 80, 34, .3, .3); jolt(.12); },
  jump() { A.jump(); }, land(e) { dip = Math.min(.35, e.v * .022); }, hurt() { A._tone('square', 180, 50, .3, .4); A._noise(.3, 'lowpass', 700, .8, .5); hurt = 1; shake = 1; input.rumble?.(1, 1, 300); }, dead() { A.death(); }, done() { A.levelup(); },
};
const MINE = new Set(['fire', 'dash', 'dive', 'jump', 'land', 'hurt', 'dead', 'done', 'gem', 'level', 'heal', 'through', 'enter', 'swallow', 'gutted']);

function frame(dt) {
  time += dt; hands(); input.pollGamepad(); const ev = input.consumeUi(), inp = hand(dt);
  if (state === 'play') { if (ev.start) pause(); } else if (state !== 'ending') { const b = document.activeElement; if (ev.down || ev.right) walk(1); else if (ev.up || ev.left) walk(-1); if (ev.a) (b?.closest?.('#card') && b.tagName === 'BUTTON' ? b : $('go')).click(); else if (ev.start) $('go').click(); else if (ev.y) $('view').click(); }
  if (state === 'play') { let left = dt, first = true; while (left > 1e-6) { const s = Math.min(left, 1 / 60); sim.step(s, first ? inp : { ...inp, jump: false, dash: false, flick: null }); first = false; left -= s; } advance(dt); if (sim.over && !manual) { state = 'ending'; hush(); audio.droneStop(); setTimeout(() => { if (state !== 'ending') return; state = 'over'; card('over'); }, sim.over === 'dead' ? 1000 : 900); } }
  else if (state === 'ending') { sim.step(dt * .35, inp); advance(dt * .35); } else { if (state === 'menu') { yaw = (innerWidth > innerHeight ? .42 : -.12) + Math.sin(time * .21) * .05; pitch = .10 + Math.sin(time * .17) * .02; sim.flow = .35; sim.bigs[0].p.y = 3.75 + Math.sin(time * .9) * .16; sim.skulls.forEach((s, i) => { s.p.y += Math.cos(time * 1.3 + i * 2) * dt * .35; }); } fx.step(dt * .6, sim); }
  words(dt); paint();
}
function advance(dt) {
  ears.update(sim, yaw); for (const e of sim.events) { fx.on(e); const h = heard[e.type]; if (!h) continue; if (MINE.has(e.type) || !kit.ctx) h(e); else ears.at(e.p, () => h(e), ['roar', 'rise', 'worm', 'breath'].includes(e.type) ? 26 : 13); } sim.events.length = 0; fx.step(dt, sim);
  // the disc is quiet and what lives on it is loud: the music is something you earn, and lose with the flow
  audio.musicUpdate(clamp(.10 + sim.flow * .9, 0, 1)); if (kit._music) kit._music.bus.gain.setTargetAtTime(clamp((sim.flow - .22) * 2.2, 0, 1), kit.ctx.currentTime, .5); const p = sim.p, v = Math.hypot(p.v.x, p.v.z), ground = p.feet.y < .01; const E = (a, b, k) => a + (b - a) * Math.min(1, dt * k);
  bob += dt * v * .95 * (ground ? 1 : 0); dip = Math.max(0, dip - dt * 1.6); shake = Math.max(0, shake - dt * 1.9); flash = Math.max(0, flash - dt * 1.7); hurt = Math.max(0, hurt - dt * 1.5); recoil = Math.max(0, recoil - dt * 9); muzzle = Math.max(0, muzzle - dt * 14); dead = sim.over === 'dead' ? Math.min(1, dead + dt * 1.6) : 0;
  const fast = p.thread ? 1 : p.dashT > 0 ? .75 : p.slam ? .8 : clamp((v - 10.5) / 10, 0, .5); speed = E(speed, fast, fast > speed ? 22 : 5); zoom = E(zoom, p.thread ? .16 : p.dashT > 0 ? .05 : 0, 9); const side = p.v.x * Math.cos(yaw) - p.v.z * Math.sin(yaw); roll = E(roll, clamp(-side * .0032, -.05, .05), 8); hx = E(hx, clamp(-side * .0022, -.03, .03), 9); hy = E(hy, Math.sin(bob * 2) * .006 * Math.min(1, v / 8) - (p.dashT > 0 || p.thread ? .05 : 0) - dip * .08, 14);
}
const cam = new Float32Array(9), warn = new Float32Array(16);
export function view() {
  const e = sim.eye, j = shake * shake * .035, a = yaw + Math.sin(time * 47) * j, b = pitch + Math.sin(time * 41 + 1) * j, z = roll + Math.sin(time * 37 + 2) * j, cy = Math.cos(a), sy = Math.sin(a), cp = Math.cos(b), sp = Math.sin(b), cr = Math.cos(z), sr = Math.sin(z), R = [cy, 0, -sy], U = [sy * sp, cp, cy * sp];
  for (let i = 0; i < 3; i++) { cam[i] = R[i] * cr + U[i] * sr; cam[3 + i] = U[i] * cr - R[i] * sr; } cam[6] = sy * cp; cam[7] = -sp; cam[8] = cy * cp;
  const asp = canvas.width / canvas.height, tall = asp < 1 ? 1 / asp * .8 : 1, k = (opt.wide ? 1.06 : .80) * tall * (1 + zoom); warn.fill(0); if (state === 'play') sim.behind(opt.wide ? 1.25 : .85).forEach((w, i) => warn.set([w.a, w.k, w.big ? 1 : 0, 0], i * 4));
  return { cam, eye: { x: e.x, y: e.y + Math.sin(bob * 2) * .035 - dip * .5, z: e.z }, k, lens: opt.wide ? .5 : 1, time, flow: sim.flow, quality: perf.scale < .4 ? 0 : 1, recoil, muzzle, handX: hx, handY: state === 'menu' ? -.5 : hy, speed, hurt: hurt + (sim.p.hits === 1 && state === 'play' ? .16 + .06 * Math.sin(time * 5) : 0), flash, dead, warn, night: sim.night, level: sim.level };
}
function paint() { ren.draw(sim, view(), fx); }
let shown = {}; const put = (id, v) => { if (shown[id] !== v) { shown[id] = v; $(id).textContent = v; } };
function words(dt) {
  put('time', sim.t.toFixed(1)); $('bar').style.transform = `scaleX(${sim.flow.toFixed(3)})`; for (let i = 0; i < 3; i++) $('hits').children[i].className = i < sim.p.hits ? 'on' : ''; if (sayT > 0) { sayT -= dt; if (sayT <= 0) $('say').classList.remove('on'); }
  const need = T.hand.gems[sim.level + 1]; put('gems', need ? `${sim.gem} / ${need}` : String(sim.gem)); $('gems').parentNode.dataset.level = sim.level;
  if (state === 'play') {
    $('aim').className = sim.wayThrough() ? 'go' : ''; const n = nextMark(sim.t), best = opt.best[REC] || 0; put('next', sim.practice ? 'Practice' : best > sim.t && (!n || best < n.at) ? `Best ${secsOf(best)}` : n ? `${n.name} at ${n.at} s` : '');
    if (!sim.practice) { for (const [at, name] of S1.grades) if (at && sim.t >= at && at < S1.end && sim.t < at + 1 && once('grade' + at)) { say('Grade ' + name, '', 1.1); audio._tone('sine', 392, 392, .5, .2); } if (best && sim.t > best && sim.t < best + 1 && once('best')) say('New best', '', 1.4); }
    if (sim.gems.some(g => !g.fly && g.t > .8) && sim.quiet < .1) teach('gems', 'Gems', 'let go of the trigger and they come to you', 2.8); if (sim.t > 26 && !sim.stats.slams && sim.skulls.length > 3) teach('slam', 'Slam', `jump, look down, ${key.dash()}`, 3); if (sim.p.still > 2.5 && sim.t > 6) teach('still', 'Keep moving', 'they come faster at someone who stands still', 2.4);
  }
  const c = ui.getContext('2d'); c.clearRect(0, 0, ui.width, ui.height); if (state === 'play') input.drawTouchUI(c);
}
const loop = now => { const ms = now - last; last = now; if (ms > 0 && ms < 1000) { measure(ms); frame(Math.min(.05, ms / 1000)); } requestAnimationFrame(loop); };
size(); title(); $('load').remove(); card('menu');
window.__two = { sim, fx, ren, ears, kit, card, hands, opt, input, perf, report, start, view, paint, size, advance, get state() { return state; }, look(y, p) { yaw = y; pitch = p; }, set(o) { if ('time' in o) time = o.time; if ('state' in o) state = o.state; if (o.play) { $('card').hidden = true; hud.hidden = false; state = 'play'; } }, words };
if (!manual) requestAnimationFrame(t => { last = t; requestAnimationFrame(loop); });
