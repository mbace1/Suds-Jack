// two/main.js — the page round the seasons: a clock, your hands, the sound, the words.
import { Sim, kindFrom, unpack, lookDir, facing, S1, S2, S3, T } from './sim.js';
import { grade } from './season1.js';
import { Ears } from './ears.js';
import { arrive } from './foes.js';
import { Renderer } from './render.js';
import { w, num, names, tally, lang, LANGS, speak, pick, unsaid } from './words.js';
import { Tape, unpackRun, mean } from './reel.js';
import { Shelf, disk, old } from './shelf.js';
import { Board, fits, letters } from './board.js';
import { Watch } from './watch.js';
import { Sound } from './sound.js';
import { Fx } from './fx.js';
import { SeaFx } from './fx2.js';
import { RoadFx } from './fx3.js';
import { InputManager } from '../../js/input.js?v=112';
import { TUNING } from '../../js/tuning.js?v=85';

const $ = id => document.getElementById(id), clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const canvas = $('world'), hud = $('hud'), ui = $('touch'), manual = !!window.__TWO_MANUAL;
const OPT = 'hyperDaggerTwo'; let opt = { wide: false, best: {}, runs: [], met: {}, flow: {}, sound: 1, music: 1, season: S1.id }; try { opt = { ...opt, ...JSON.parse(localStorage.getItem(OPT) || '{}') }; } catch {} speak(pick(new URLSearchParams(location.search).get('lang') || opt.lang, disk(), navigator.language)); const save = () => { try { localStorage.setItem(OPT, JSON.stringify(opt)); } catch {} };

const base = new URL('../matter/', import.meta.url), meta = await (await fetch(new URL('kinds.json', base))).json(), kinds = {}, ALL = [S1, S2, S3], asked = new URLSearchParams(location.search).get('season');
/** Only the sculpts of the season you play are fetched before the title; the others follow while you read it. */
const sculpts = s => Promise.all(s.sculpts.map(async k => { kinds[k] ||= kindFrom(unpack(await (await fetch(new URL(k + '.json', base))).json()), meta[k]); }));
let S = ALL.find(s => s.id === (asked || opt.season)) || S1; await sculpts(S);
const input = new InputManager(), kit = new Sound(opt), ears = new Ears(kit), sims = {}, fxs = {}; let sim, fx, ren;
function use(s) { S = s; sim = sims[s.id] ||= new Sim(kinds, 7, s); fx = fxs[s.id] ||= new (s.road ? RoadFx : s.sea ? SeaFx : Fx)(); ren?.use(s); document.body.dataset.season = s.id; }
use(S);
try { ren = new Renderer(canvas, kinds, S); } catch (e) { $('card').innerHTML = '<h1></h1><p></p>'; $('card').querySelector('h1').textContent = w('This device cannot draw it'); $('card').querySelector('p').textContent = e.message; $('card').hidden = false; throw e; }

// no sound device, or sound not allowed yet: every voice is silent and the game goes on
const audio = new Proxy(kit, { get: (k, n) => typeof k[n] !== 'function' ? k[n] : n === 'ensure' || k.ctx ? k[n].bind(k) : () => {} });
let state = 'menu', yaw = 0, pitch = 0, ramp = 0, last = 0, time = 0, bob = 0, roll = 0, dip = 0, shake = 0, flash = 0, hurt = 0, dead = 0, speed = 0, recoil = 0, muzzle = 0, zoom = 0, hx = 0, hy = 0, locked = false, told = {}, sayT = 0, part = 0, tape = null, R = null;
const live = () => state === 'play' || state === 'watch', rumble = (...a) => { if (state === 'play') input.rumble?.(...a); }, shelf = new Shelf(ALL), board = new Board(ALL);
const rec = (s = S) => `${s.id}:${s.rules}`;   // a time only stands against the same season under the same rules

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
const key = { fire: () => input.gamepad ? (input.padKind === 'ps' ? 'R2' : 'RT') : fingers() ? w('hold the right thumb') : w('hold the mouse button'), dash: () => input.gamepad ? (input.padKind === 'ps' ? '○' : 'B') : fingers() ? w('flick either thumb') : 'Shift', jump: () => input.gamepad ? (input.padKind === 'ps' ? '✕' : 'A') : fingers() ? w('tap') : w('Space') };
function say(big, small = '', secs = 2.6) { $('big').textContent = big; $('small').textContent = small; $('say').classList.add('on'); sayT = secs; }
const once = (k, n = 1) => (told[k] = (told[k] || 0) + 1) <= n;
/** A thing is explained the first few times you meet it, then never again: a good run is quiet. */
const teach = (k, big, small, secs = 3.4) => { if (state === 'watch') return; const n = opt.met[k] || 0; if (n >= 3 || !once('teach-' + k)) return; opt.met[k] = n + 1; save(); say(big, small, secs); };
/** The title picture: the big one in front of the sun, already shot through. It is also a fair load to measure. */
function title() {
  sim.reset(3); if (S.sea) { island(); return; } if (S.road) { convoy(); return; } const k = kinds.brute, i = sim.slot('brute'), V = sim.slots[i].V; V.cutCapsule(.95, .75, 2.9, .75, .75, -2.9, .95, .2, 1);
  sim.bigs.push({ id: 1, kind: 'brute', slot: i, p: { x: 1.3, y: 3.75, z: -3.6 }, m: facing({ x: -.12, y: -.16, z: 1 }), s: 1.05, r: k.r * 1.05, state: 'stalk', flare: .5, hot: 0, stun: 0, lost: k.solid * .2, hole: { a: { x: .95, y: .75, z: 2.9 }, b: { x: .75, y: .75, z: -2.9 }, r: 1, k: 0 } });
  for (const [x, y, z, j] of [[7.4, 4.5, -4, .1], [-2.4, 7.4, -6, .4]]) sim.skulls.push({ id: 9, kind: 'skull', p: { x, y, z }, v: { x: 0, y: 0, z: 0 }, m: facing({ x: -x * .6, y: 1 - y * .6, z: 9 }), s: 1.15, hot: 0, stun: 0, jaw: j, born: 1 });
}
/** Season 2's title: a wall of water in front of the sun, with a door already in it. */
function island() {
  const s = sim, c = s.sea.add('wall', 0); s.p.feet = { x: 0, y: s.sea.top(0, 5), z: 5 }; c.front = -7.5; c.holes.push({ l: 1.1, v: .52, r: c.K.door * 1.06, n: 30, open: true, t: 2 }); s.night = .22;
  arrive(s, { kind: 'dread', p: { x: 3.1, y: 4.1, z: -3.6 } }); const d = s.skulls[0]; d.born = 1; d.p = { x: 3.1, y: 4.1, z: -3.6 }; d.m = facing({ x: -.38, y: -.1, z: 1 });
  for (const [x, y, z, j] of [[8.2, 4.4, -5.4, .2], [-1.7, 5.2, -5.6, .35]]) { const k = s.skullAt({ x, y, z }); k.born = 1; k.jaw = j; k.m = facing({ x: -x * .6, y: .4, z: 8 }); }
}
/** Season 3's title: the truck in front of you has just gone up, and you can see the sun through it. */
function convoy() {
  const s = sim, R = s.road, put = (kind, x, z, hue) => { const b = R.truck(s, kind, x, z); if (b) b.hue = hue; return b; }; for (const b of [...R.trucks]) if (b !== R.on) R.drop(s, b); R.trucks = [R.on]; s.night = .13;
  put('flat', 6.4, -10, .1); put('box', -9.6, -19, .35); put('flat', 1.6, -24, .5); put('box', 9.6, -33, .55); put('wide', -4.6, -38, .9); R.settle(); s.p.feet = { x: -.2, y: s.p.feet.y, z: 1 };
  const c = put('box', 3.6, -15, .1); R.tear(s, c, { x: 0, y: 4, z: 2 }); c.p = { x: 1.75, y: 6.6, z: -12.2 }; c.m = facing({ x: -.16, y: -.27, z: 1 }); const q = Math.cos(.42), w = Math.sin(.42), m = [...c.m]; for (let i = 0; i < 3; i++) { c.m[i] = m[i] * q + m[3 + i] * w; c.m[3 + i] = m[3 + i] * q - m[i] * w; } c.pads = [0, 0, 0, 0]; R.bite(s, c, { x: -1.7, y: 1, z: 3.4 }, 1.1); R.bite(s, c, { x: 1.7, y: -.3, z: 4.4 }, .9); c.glow = 1; c.scrape = 1; c.at = { x: 1.5, y: 5.6, z: -7.4 }; c.title = true;
  for (const [x, y, z, j] of [[6.6, 5.1, -6.4, .4], [-1.9, 6.6, -9.5, .15], [9.6, 7.4, -12, .3]]) { const k = s.skullAt({ x, y, z }); if (!k) continue; k.born = 1; k.jaw = j; k.m = facing({ x: -x * .6, y: 3 - y * .7, z: 9 }); } s.events.length = 0;
}
function hands() {
  const pad = input.gamepad, touch = fingers(), jump = [w('Jump, twice'), key.jump()], dash = [w('Dash'), key.dash()], slam = [w('Slam'), w('in the air, look down, {0}', key.dash())];
  rowsOf(S.road ? [[w('Missiles'), w('look at a skull')], jump, dash, slam] : touch && !pad ? [[w('Move'), w('left thumb')], [w('Look and shoot'), key.fire()], dash, jump] : [[w('Shoot'), key.fire()], dash, jump, slam]);
}
function rowsOf(rows) { const h = rows.map(r => r.join('|')).join(); if (hands.was === h) return; hands.was = h; $('hands').replaceChildren(...rows.flatMap(r => { const a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = r[0]; b.textContent = r[1]; return [a, b]; })); }
const nextMark = t => { const g = [...S.grades].reverse().find(g => g[0] > t); return g ? { at: g[0], name: g[1] } : null; }, secsOf = t => w('{0} s', num(t));
/** The run is over, once: take its tape, keep its time, put it on the shelf. What the card says afterwards is only read from here. */
function settle() {
  const k = rec(), done = sim.over === 'done', t = done ? S.end : sim.t, was = opt.best[k] || 0, flow = mean(sim), flowWas = opt.flow[k] || 0, run = tape?.end(sim) || null, same = done && was >= S.end;
  R = { S, t, done, by: sim.by, practice: sim.practice, part, wounds: sim.wounds, stats: { ...sim.stats }, flow, was, flowWas, run, same, beat: !sim.practice && (same ? flow > flowWas : t > was) };
  if (R.beat) { opt.best[k] = +t.toFixed(3); opt.flow[k] = flow; } if (!sim.practice) opt.runs = [+t.toFixed(1), ...opt.runs].slice(0, 8); save(); if (run && !sim.practice) R.kept = shelf.add(run).then(i => { R.place = i; if (!$('runs').hidden) runs(); });
}
const pct = f => w('{0}%', Math.round(f * 100));
function verdict() {
  const { t, was, practice } = R, g = grade(t, R.S), n = nextMark(t); $('title').textContent = R.done ? w('You lasted 300 seconds') : w('{0} seconds', num(t)); $('grade').textContent = practice ? '' : w(g); $('grade').hidden = !!practice;
  const to = !n ? '' : n.name === 'Crown' ? w('{0} s more for the crown.', num(n.at - t)) : w('{0} s more for grade {1}.', num(n.at - t), n.name), best = R.same ? R.beat ? w('The same time with better flow. It was {0}.', pct(R.flowWas)) : w('Your best flow at 300 seconds is {0}.', pct(R.flowWas)) : R.beat ? was ? w('New best. It was {0}.', secsOf(was)) : w('Your first time here.') : w('Your best is {0}.', secsOf(was));
  $('line').textContent = practice ? w('Practice: {0}. It sets no record.', w(R.S.parts[R.part][0])) : `${best} ${to}`.trim();
  $('by').textContent = R.S.hits === 1 ? R.done ? w('Nothing touched you.') : w('Ended by {0}.', names(R.by)) : R.wounds.length ? w('Hit by {0}.', R.wounds.map(([at, by]) => w('{0} at {1} s', names(by), at.toFixed(0))).join(w(', '))) : w('Nothing touched you.');
}
const icon = v => (v > 0 ? pct(v) : w('off'));
/** Everything on the card that is the same whatever happened: the buttons, the switches, the language. */
function labels() {
  document.documentElement.lang = lang(); for (const e of document.querySelectorAll('[data-w]')) e.textContent = w(e.dataset.w); for (const e of document.querySelectorAll('[data-wl]')) e.setAttribute('aria-label', w(e.dataset.wl));
  $('view').textContent = opt.wide ? w('View: wide') : w('View: normal'); for (const [id, words, v] of [['snd', w('Sound: {0}', icon(opt.sound)), opt.sound], ['mus', w('Music: {0}', icon(opt.music)), opt.music]]) { const b = $(id); b.textContent = words; b.setAttribute('aria-label', b.textContent); b.dataset.n = icon(v); } for (const b of $('langs').children) b.setAttribute('aria-pressed', String(b.lang === lang()));
  $('parts').replaceChildren(...ALL.flatMap(s => { const h = document.createElement('p'), row = document.createElement('div'); h.textContent = w(s.name); row.className = 'row'; row.dataset.of = s.id; row.append(...s.parts.map(([name], i) => { const b = document.createElement('button'); b.textContent = i ? w(name) : w('The whole run'); b.onclick = () => begin(s, i); return b; })); return [h, row]; }));
}
function card(kind) {
  const over = kind === 'over'; if (over && !R) settle(); $('card').hidden = false; hud.hidden = true; $('say').classList.remove('on'); $('card').dataset.kind = kind; $('result').hidden = !over; $('goal').hidden = over; $('hands').hidden = over; $('grade').hidden = !over; $('line').hidden = $('by').hidden = !over; for (const [b, p] of [['practice', 'parts'], ['board', 'runs']]) { $(p).hidden = true; $(b).setAttribute('aria-expanded', 'false'); }
  labels(); $('title').textContent = kind === 'pause' ? w('Paused') : 'Hyper Dagger'; $('goal').textContent = kind === 'pause' ? w('{0} so far.', secsOf(sim.t)) : w('Stay alive. The clock is your score. Three hits end a run. In Season 3, one does.'); choices(kind); $('again').hidden = kind !== 'pause'; $('replay').hidden = !over || !R.run; $('board').hidden = kind === 'pause'; $('view').hidden = over; $('set').hidden = over; $('post').replaceChildren(...(over && !R.practice && R.beat && unsent(R.run, R.S) ? [post(R.run, R.S)] : []));
  if (over) { verdict(); const s = R.stats, p = R.report ||= report(), put = (id, v) => { $(id).textContent = v; }; tally(R.S.id).forEach(([name, f], i) => { put('n' + i, f(s)); put('d' + i, w(name)); }); put('rFlow', pct(R.flow)); put('rFps', [w('{0} frames a second, slowest {1}. Picture {2}.', Math.round(p.fps), Math.round(p.slowest1pc), p.picture.replace('x', ' × ')), p.heldAt30 ? w('The device is holding it at 30: check low-power mode.') : ''].join(' ').trim()); if (!manual && !R.told) { R.told = true; window.dispatchEvent(new CustomEvent('two-result', { detail: { ...p, season: R.S.id, result: R.done ? 'done' : 'dead', seconds: +R.t.toFixed(1), practice: R.practice, hitBy: R.by || '', ...s, level: sim.level, flow: R.flow } })); } }
  signed(kind === 'menu'); if (document.pointerLockElement) document.exitPointerLock(); if (matchMedia('(pointer: fine)').matches || input.gamepad) (kind === 'menu' ? [$('go'), $('other'), $('third')][ALL.indexOf(S)] : $('go')).focus({ preventScroll: true });
}
/** Your best run and three letters, for the world. Shown only while there is a board, and never twice for one run. */
function post(run, s) {
  const d = document.createElement('div'), i = document.createElement('input'), b = document.createElement('button'), p = document.createElement('p'), tell = t => { p.textContent = t; }; d.className = 'post'; p.setAttribute('role', 'status'); i.maxLength = 3; i.value = opt.name || 'AAA'; i.autocomplete = 'off'; i.spellcheck = false; i.setAttribute('autocapitalize', 'characters'); i.setAttribute('aria-label', w('Three letters')); i.oninput = () => { i.value = letters(i.value); }; i.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') b.click(); };
  b.textContent = w('Send to the world board'); b.onclick = async () => { if (!letters(i.value)) { i.focus(); return; } opt.name = letters(i.value); save(); b.disabled = true; tell(w('Sending')); try { const n = await board.send(run, opt.name); opt.sent = { ...opt.sent, [rec(s)]: run.end }; save(); i.hidden = b.hidden = true; tell(n ? w('It is number {0} in the world.', n) : w('This run is on the board already.')); } catch { b.disabled = false; tell(w('The board did not answer. Your run is safe here.')); } }; d.append(i, b, p); return d;
}
const unsent = (run, s) => board.on && fits(run) && opt.sent?.[rec(s)] !== run.end;
/** The world's ten best of a season, asked for when you open the list. */
async function world(s, box) {
  const tell = t => { const p = document.createElement('p'); p.className = 'none'; p.textContent = t; box.replaceChildren(p); }; tell(w('Asking the world board')); let list; try { list = await board.top(s); } catch { tell(w('The board did not answer. Your run is safe here.')); return; } if (!list.length) { tell(w('Nobody yet. The first place is free.')); return; }
  box.replaceChildren(...list.map((r, i) => line(i + 1, r, s, async () => { try { const run = await board.run(r); await watch(run); W.of = r.id; } catch { tell(w('That run could not be played.')); } })));
}
/** The way home. Only where there is an arcade above this page; on its own it has nowhere to go. */
const HOME = /\/hyperdagger\/two\/(index\.html)?$/.test(location.pathname) ? new URL('../../', location.href).href : ''; $('home').hidden = !HOME; $('home').onclick = () => { location.href = HOME; };
/** The maker's mark, on the title only and at the end of the buttons, where it can lie over nothing. Without it the page is the same. */
let mark = null; async function signed(on) { signed.on = on && !!HOME; if (!signed.on) { mark?.destroy(); mark = null; return; } if (mark) return; try { const { sign } = await import('../../../toko/js/signature.js?v=10'); if (signed.on && !mark) mark = sign({ parent: $('sig'), href: HOME + '#toko' }); } catch {} }
/** The shelf: your three best of each season, each with its run behind it. */
function runs() {
  $('runs').replaceChildren(...ALL.flatMap(s => {
    const h = document.createElement('p'), list = shelf.of(s), best = opt.best[rec(s)]; h.textContent = w(s.name); const out = [h]; list.forEach((r, i) => out.push(line(i + 1, r, s, () => watch(r)))); if (list[0] && unsent(list[0], s) && !($('post').firstChild && R?.run?.end === list[0].end)) out.push(post(list[0], s));
    if (!list.length) { const e = document.createElement('p'); e.className = 'none'; e.textContent = best ? w('Best {0} s, from before runs were kept.', num(best)) : w('No run yet.'); out.push(e); } if (old(s)) { const e = document.createElement('p'); e.className = 'none old'; e.textContent = w('Old game: {0}', secsOf(old(s))); out.push(e); } if (board.on) { const q = document.createElement('p'), box = document.createElement('div'); q.textContent = w('The world, {0}', w(s.name)); box.className = 'world'; out.push(q, box); world(s, box); } return out;
  }));
}
function line(i, r, s, go) {
  const d = document.createElement('div'), b = document.createElement('button'), put = (c, t) => { const e = document.createElement('span'); e.className = c; e.textContent = t; d.append(e); }; d.className = r.id ? 'run far' : 'run'; d.dataset.of = s.id; put('at', i); if (r.name) put('who', r.name); put('t', secsOf(r.t)); put('g', w(grade(r.t, s))); put('f', w('flow {0}', pct(r.flow))); b.textContent = w('Watch'); b.setAttribute('aria-label', w('Watch {0}, {1}', w(s.name), secsOf(r.t))); b.onclick = go; d.append(b); return d;
}
/** On the title the three buttons are the seasons; after that the first one goes on and the others change season. */
const rest = () => (state === 'menu' ? [S2, S3] : ALL.filter(s => s !== S));
function choices(kind) {
  const name = s => { const b = opt.best[rec(s)]; return [w(s.name), b ? w('Best {0}, grade {1}', secsOf(b), w(grade(b, s))) : s.road ? w('Jump from truck to truck') : s.sea ? w('An island and the waves') : w('The lava disc and its beasts')]; }, put = (el, [a, b = '']) => { el.replaceChildren(a, ...(b ? [Object.assign(document.createElement('small'), { textContent: b })] : [])); };
  put($('go'), kind === 'menu' ? name(S1) : [kind === 'over' ? w('Again') : w('Go on')]); const o = kind === 'menu' ? [S2, S3] : ALL.filter(s => s !== S); ['other', 'third'].forEach((id, i) => { put($(id), kind === 'menu' ? name(o[i]) : [w(o[i].name)]); $(id).className = kind === 'menu' ? 'main' : ''; });
}
/** Make a season the one on the stage. The first time it has to be built, and the page says so. */
async function ready(s) {
  if (s === S) return true; const was = state; state = 'loading'; $('card').hidden = true; $('load').textContent = w('Building {0}', w(s.name)); $('load').hidden = false;
  try { await sculpts(s); await new Promise(r => setTimeout(r, 60)); use(s); title(); paint(); ren.settle(); opt.season = s.id; save(); }
  catch (e) { state = was; $('load').hidden = true; card(was === 'loading' ? 'menu' : was); $('goal').hidden = false; $('goal').textContent = w('{0} did not load. Check the connection and try again.', w(s.name)); return false; } $('load').hidden = true; last = performance.now(); return true;
}
async function begin(s, from = 0) { audio.ensure(); lock(); part = from; if (await ready(s)) start(true); }
/** Put a run in the player. It may be yours or a stranger's: both are only a list of what two hands did. */
async function watch(o) {
  W.of = null; const back = state === 'over' ? 'over' : 'menu', run = typeof o.b === 'string' ? await unpackRun(o) : o; audio.ensure(); if (!(await ready(ALL.find(s => s.id === run.s)))) return; W.back = back; state = 'watch'; signed(false); $('card').hidden = true; hud.hidden = false; document.body.classList.add('watching'); W.open(run); noise(); locked = false; W.q('play').focus({ preventScroll: true });
}
const W = new Watch($('watch'), { sim: () => sim, clean: () => clean(), draw: dt => advance(dt), closed: async () => { if (W.lie && W.of) board.lie(W.of); document.body.classList.remove('watching'); hush(); audio.droneStop(); state = W.back; clean(); if (W.back === 'over') { if (await ready(R.S)) card('over'); } else { title(); card('menu'); } } }, s => w(s));
function lock() { if (input.touchMode || input.gamepad || !matchMedia('(pointer: fine)').matches) return; try { const p = document.body.requestPointerLock?.(); p?.catch?.(() => {}); } catch {} }
function clean() { fx.clear(); yaw = pitch = 0; told = {}; dead = hurt = flash = shake = 0; $('say').classList.remove('on'); sayT = 0; if (kit._music) audio.musicStop(); if (state === 'watch') audio.musicStart(); }
function noise() { audio.droneStart(); audio.musicStart(); kit.begin(S.id); ears.start(S.id); }
function start(fresh = state !== 'pause') {
  audio.ensure(); if (fresh) { const [, at, gems] = S.parts[part]; sim.reset(7, at, gems); tape = new Tape(S, 7, at, gems); R = null; state = 'start'; clean(); perf.all = []; perf.px = perf.n = 0; if (!at && !S.road) teach('fire', w('Shoot the skulls'), key.fire()); }
  state = 'play'; noise();
  signed(false); $('card').hidden = true; hud.hidden = false; input.releaseTouches(); input.consumeJump(); input.consumeDash(); input.consumeDashFlick(); input.consumeLook(); lock(); locked = false; document.activeElement?.blur?.();
}
function hush() { audio.musicStop(); ears.stop(); }
function pause() { if (state !== 'play') return; state = 'pause'; hush(); card('pause'); }
$('go').onclick = () => (state === 'menu' ? begin(S1) : start()); $('other').onclick = () => begin(rest()[0]); $('third').onclick = () => begin(rest()[1]); $('again').onclick = () => start(true); $('view').onclick = () => { opt.wide = !opt.wide; save(); labels(); }; $('pause').onclick = pause; $('replay').onclick = () => { if (R?.run) watch(R.run); };
for (const [id, k] of [['snd', 'sound'], ['mus', 'music']]) $(id).onclick = () => { opt[k] = opt[k] >= 1 ? .5 : opt[k] > 0 ? 0 : 1; save(); audio.ensure(); kit.levels(opt); labels(); if (k === 'sound') audio._tone('sine', 523, 523, .16, .22); };
$('langs').replaceChildren(...LANGS.map(([id, name, full]) => { const b = document.createElement('button'); b.lang = id; b.textContent = name; b.setAttribute('aria-label', full); b.onclick = () => { speak(id); opt.lang = id; save(); hands.was = ''; const k = $('card').dataset.kind; card(k); hands(); b.focus({ preventScroll: true }); }; return b; }));
for (const [id, panel, fill] of [['practice', 'parts', () => {}], ['board', 'runs', runs]]) $(id).onclick = () => { const open = $(panel).hidden; for (const [b, p] of [['practice', 'parts'], ['board', 'runs']]) { $(p).hidden = !(open && b === id); $(b).setAttribute('aria-expanded', String(open && b === id)); } if (!open) return; fill(); const b = $(panel).querySelector(`[data-of=${S.id}] button`) || $(panel).querySelector('button') || $(panel); b.focus({ preventScroll: true }); (b === $(panel) ? b : b.closest('[data-of]')).scrollIntoView?.({ block: 'nearest' }); };
/** The stick or the arrows walk the buttons; the first press lands on the main one. */
/** A finger leaves no ring behind, so what it tapped up there must not stay chosen: ✕ would press it again instead of starting. */
$('set').addEventListener('click', e => { if (e.detail) $('go').focus({ preventScroll: true }); });
function walk(d) { const all = [...$('card').querySelectorAll('button')].filter(b => b.offsetParent), i = all.indexOf(document.activeElement); (all[i < 0 ? all.indexOf($('go')) : (i + d + all.length) % all.length] || $('go')).focus(); }
addEventListener('keydown', e => { if (e.repeat || e.target.tagName === 'INPUT') return; if (state === 'watch') { const f = { Space: () => W.toggle(), ArrowLeft: () => W.q('back').click(), ArrowRight: () => W.q('on').click(), End: () => W.q('end').click(), Escape: () => W.close() }[e.code]; if (f && !(e.code === 'Space' && e.target.tagName === 'BUTTON')) { e.preventDefault(); f(); return; } } if (e.code === 'KeyV') $('view').click(); if (e.code === 'KeyR' && ['play', 'pause', 'over', 'ending'].includes(state)) start(true); if ((e.code === 'Escape' || e.code === 'KeyP') && state === 'play') pause(); if (!live() && /^Arrow/.test(e.code)) { e.preventDefault(); walk(/Down|Right/.test(e.code) ? 1 : -1); } });
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) locked = true; else if (locked) { locked = false; pause(); } }); addEventListener('blur', () => { pause(); if (state === 'watch') W.hold(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); if (state === 'watch') W.hold(); } }); addEventListener('resize', size);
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
  first(e) { if (e.kind === 'spider') teach('spider', w('It steals your gems'), w('kill it and they all come back')); if (e.kind === 'squid') teach('squid', w('It breathes skulls'), w('keep shooting one place until you see through it')); if (e.kind === 'brute') teach('brute', w('Dig right through it'), w('flying the hole gives one hit back')); if (e.kind === 'dread') teach('dread', w('A horned skull'), w('one shot is not enough')); if (e.kind === 'worm') teach('worm', w('The centipede'), w('break its rings, or dash into the burning mouth'), 4); if (e.kind === 'giant') teach('giant', w('The giant'), w('dig a hole in each hand and fly through'), 4.5); },
  worm() { A.stinger(); A._tone('sawtooth', 44, 31, 2.4, .4); jolt(.2); },
  rise(e) { A._tone('sawtooth', e.kind === 'brute' ? 46 : 70, e.kind === 'brute' ? 92 : 150, 1, .3); A._noise(.9, 'lowpass', 320, .8, .5); jolt(.15); }, scuttle() { A._noise(.4, 'bandpass', 3600, 5, .3); }, hiss() { A._noise(.55, 'highpass', 3200, 1, .30); }, leap() { A._noise(.2, 'bandpass', 1500, 2, .4); }, thump() { A._tone('sine', 110, 40, .16, .3); }, eat() { A._tone('sine', 1320, 440, .16, .2); },
  squash() { A.gib(true); A._noise(.3, 'bandpass', 2600, 2, .3); }, breath() { A._tone('sawtooth', 124, 247, .9, .22); A._tone('sawtooth', 82, 165, .9, .22); A._noise(.9, 'bandpass', 620, 2, .4); },
  roar() { A.roar(); A._tone('sawtooth', 92, 310, .75, .3); jolt(.2); teach('mouth', w('The mouth burns'), w('dash into it: {0}', key.dash()), 1.8); }, dive2() { A._noise(.9, 'bandpass', 900, 1.2, .5); A._tone('sawtooth', 240, 70, .9, .25); }, link(e) { A.gib(!e.ride); A._tone('square', e.ride ? 200 + 60 * (told.ring = (told.ring || 0) + 1) : 260, 60, .16, .2); jolt(e.ride ? .22 : .12); }, cut() { A.stinger(); if (once('cut')) say(w('Now there are two'), '', 1.8); }, slain() { A.levelup(); A._tone('sine', 60, 30, 1.6, .5); flash = Math.max(flash, .25); jolt(.6); say(w('The centipede is dead'), '', 2); },
  swallow(e) { if (e.giant) { A.roar(); A._tone('sawtooth', 55, 440, 1, .35); jolt(.5); } A.dash(); A._tone('sine', 70, 700, .8, .3); told.ring = 0; $('say').classList.remove('on'); }, gutted() { A.shotgun(); A.gib(true); flash = .34; shake = 1; rumble(1, 1, 360); }, heal() { A._tone('sine', 523, 523, .16, .22); A._tone('sine', 784, 784, .34, .22, kit.ctx?.currentTime + .1); say(w('One hit back'), '', 1.4); },
  gem(e) { A._tone('sine', 980 + 40 * (e.n % 6), 1000 + 40 * (e.n % 6), .09, .11); }, level(e) { A.levelup(); flash = Math.max(flash, .14); say(['', '', w('Faster'), w('They bend to the target'), w('Nothing left to learn')][e.n], w('hand {0}', e.n), 1.7); },
  // the giant, and the floor it breaks
  giant() { A.stinger(); A._tone('sawtooth', 36, 27, 3.6, .5); A._noise(3.2, 'lowpass', 190, .8, .8); jolt(.5); rumble(1, .6, 900); }, bellow() { A.roar(); A._tone('sawtooth', 52, 34, 1.8, .5); A._tone('sawtooth', 78, 49, 1.8, .3); jolt(.5); rumble(1, .8, 500); },
  grab(e) { A.shotgun(); A._tone('sine', 62, 30, .5, .5); jolt(.35); }, lift() { A._tone('sawtooth', 58, 87, 1.1, .30); A._noise(1.1, 'lowpass', 300, .8, .4); teach('lift', w('Get out of the shadow'), w('the plate it hits goes under'), 1.8); },
  draw() { A._tone('sawtooth', 87, 58, 1.2, .30); A._noise(1.2, 'bandpass', 420, 1.4, .5); teach('sweep', w('Jump the hand'), w('it wipes the whole disc'), 1.8); }, sweep() { A._noise(.9, 'bandpass', 700, .9, .6); A._tone('sine', 90, 45, .8, .4); jolt(.2); },
  smash() { A.shotgun(); A._tone('sine', 58, 22, 1.2, .7); A._noise(1.1, 'lowpass', 340, .7, .8); flash = Math.max(flash, .10); jolt(.75); rumble(1, 1, 320); }, maimed(e) { A.roar(); jolt(.4); if (e.left) say(w('One hand left'), '', 1.8); },
  gasp(e) { A._noise(2.6, 'bandpass', 520, .8, .7); A._tone('sawtooth', 41, 82, 2.4, .35); jolt(.2); say(w('Into its mouth'), w('dash into it: {0}', key.dash()), e.first ? 3 : 1.8); }, lunge() { A.roar(); A._tone('sawtooth', 110, 36, .6, .5); jolt(.6); }, snap() { A.shotgun(); A._tone('sine', 70, 26, .7, .6); jolt(.7); rumble(1, .7, 260); },
  felled() { A.shotgun(); A.gib(true); A.levelup(); A._tone('sine', 55, 18, 3, .7); A._noise(2.8, 'lowpass', 520, .7, .8); flash = .5; shake = 1; rumble(1, 1, 700); say(w('The giant is dead'), '', 2.6); }, stony(e) { if (e.hand) teach('knuckles', w('Not yet'), w('wait until it shows you the palm'), 2); else teach('stony', w('Not the head'), w('its hands first'), 2); },
  seam(e) { if (e.down || e.up) A._noise(.8, 'lowpass', 260, .9, .30); }, sink() { A._tone('sine', 74, 32, 1.1, .4); A._noise(1.2, 'lowpass', 420, .8, .5); jolt(.2); }, kick() { A._tone('sine', 48, 120, .3, .5); A._noise(.4, 'lowpass', 600, .8, .5); jolt(.2); }, shift() { A._tone('sawtooth', 49, 37, 1.6, .3); teach('shift', w('The disc is moving'), w('get off the plates that burn'), 2.6); },
  thrown() { A._noise(.5, 'bandpass', 700, .8, .4); rumble(.7, .6, 160); }, burn() { A._noise(1, 'bandpass', 1500, .8, .7); A._tone('sine', 180, 50, .5, .4); flash = Math.max(flash, .2); },
  wind() { A.roar(); }, charge() { A._noise(.6, 'lowpass', 420, .8, .4); jolt(.15); }, omen(e) { if (!e.n) { if (e.kind === 'skull') A._tone('triangle', 330, 165, .5, .12); else { A._tone('sine', 55, 110, .8, .35); A._tone('triangle', 220, 440, .7, .22); } } }, spawn() { A._noise(.12, 'bandpass', 900, 2, .12); },
  open(e) { if (e.kind === 'truck') { A.shotgun(); A._noise(.8, 'bandpass', 1800, .8, .4); flash = Math.max(flash, .08); teach('torn', w('Straight through it'), key.dash(), 2.4); return; } A._noise(.5, 'bandpass', 2400, .8, .4); A._tone('sawtooth', 160, 880, .28, .22); A._tone('sine', 1760, 1760, .5, .10); flash = Math.max(flash, .10); jolt(.3); rumble(.5, .8, 160); if (e.kind === 'wave') teach('door', w('Go through the light'), key.dash(), 2.2); else teach('open', w('Dash through!'), key.dash(), 2.4); },
  wave(e) { const big = e.kind !== 'swell'; A._noise(big ? 2.6 : 1.4, 'lowpass', big ? 240 : 420, .7, big ? .7 : .35); if (big) { const g = e.kind === 'great', f = g ? 41 : 55; A._tone('sawtooth', f, f * 1.01, g ? 3.4 : 1.9, .34); A._tone('sawtooth', f * 1.5, f * 1.52, g ? 3.4 : 1.9, .22); A._tone('triangle', g ? 330 : 294, g ? 247 : 262, g ? 1.6 : .9, .30); if (g) { A.stinger(); say(w('The great wave'), w('shoot a door through it'), 3); } else teach('wall', w('Shoot a door in it'), w('or jump it, late'), 3.2); jolt(.12); } else A._tone('triangle', 247, 208, .5, .20); },
  ashore(e) { const k = e.kind === 'swell' ? .5 : 1; A._noise(1.1 + k, 'lowpass', 900, .6, .6 * k); A._tone('sine', 62, 30, .9, .4 * k); jolt(.16 + .3 * k); rumble(.5 * k, .3, 260); },
  clear(e) { if (e.how === 'door') { flash = .26; shake = Math.max(shake, .8); A._noise(.7, 'highpass', 1400, .7, .45); A._tone('sine', 523, 1046, .4, .2); A._tone('sine', 784, 1568, .5, .14); rumble(1, .8, 240); } else { A._noise(.5, 'bandpass', 1300, .8, .32); A._tone('sine', e.kind === 'swell' ? 392 : 523, e.kind === 'swell' ? 587 : 784, .22, .13); jolt(.14); } },
  part() { A._noise(.8, 'highpass', 900, .6, .5); }, drip() { if (Math.random() < .3) A._noise(.07, 'highpass', 2600, 1, .10); }, chip() { if (Math.random() < .4) A._tone('triangle', 700, 260, .04, .06); }, toss() { A._noise(.22, 'bandpass', 1500, 1, .22); }, splash() { A._noise(.9, 'lowpass', 1300, .7, .6); jolt(.3); },
  tide(e) { A._tone('sine', e.up ? 65 : 98, e.up ? 98 : 49, 2.6, .34); A._noise(2.4, 'lowpass', 500, .7, .3); if (e.say) say(w(e.say), e.up ? w('the shore goes under') : w('look out to sea'), 2.4); },
  shut() { A.roar(); teach('shut', w('It healed'), w('open it again, then dash'), 2.2); }, enter() { A.dash(); A._tone('sine', 90, 420, .26, .3); $('say').classList.remove('on'); }, split(e) { A.gib(true); A.shotgun(); flash = e.kind === 'brute' ? .30 : .18; shake = 1; rumble(1, 1, 260); }, through() { A._tone('sine', 660, 990, .22, .14); },
  crumble() { A.gib(true); jolt(.5); },
  // the road: steel is low and ringing, the pads whine, and what is about to kill you is always the highest sound there is
  beat(e) { if (!e.n || sim.practice && sim.t < .5) return; A._tone('sawtooth', 73, 73, 1.6, .22); A._tone('sawtooth', 110, 110, 1.6, .16); say(w(e.name), e.say ? w(e.say) : '', 2.8); },
  deck(e) { A._noise(.10, 'bandpass', 760, 3, .34); A._tone('triangle', 150, 70, .12, .22); if (e.fresh) A._tone('sine', 392 * 2 ** ([0, 2, 4, 7, 9][e.n % 5] / 12), 392 * 2 ** ([0, 2, 4, 7, 9][e.n % 5] / 12), .22, .12); },
  look() { A._tone('sine', 740, 740, .05, .07); }, locked() { A._tone('sine', 1480, 1480, .10, .13); }, dart(e) { A.fire(); A._noise(.34, 'bandpass', 900 + 1300 * e.k, 1.1, .26); recoil = Math.min(1, recoil + .5); muzzle = 1; }, fizz() { A._noise(.10, 'highpass', 3000, 1, .08); },
  warn(e) { A._tone('square', 932, 466, .30, e.mine ? .24 : .10); if (!e.mine) return; A._tone('square', 932, 466, .30, .24, kit.ctx?.currentTime + .34); jolt(.16); rumble(.3, .5, 200); teach('failing', w('This truck is dying'), w('jump off before it falls'), 1.7); },
  wreck(e) { A._noise(1, 'lowpass', 520, .8, .6); A._tone('sawtooth', 92, 31, .8, .4); jolt(e.mine ? .6 : .2); }, bang(e) { const k = clamp(e.v / 12, .15, 1); A._tone('triangle', 210, 62, .20, .34 * k); A._noise(.22, 'bandpass', 1500, 1.4, .36 * k); jolt(.10 * k); }, bitten() { A._noise(.5, 'bandpass', 2300, 1, .4); A._tone('sawtooth', 300, 90, .35, .2); },
  boom() { A.shotgun(); A._tone('sine', 74, 24, 1.3, .6); A._noise(1.5, 'lowpass', 400, .7, .7); flash = Math.max(flash, .12); jolt(.5); }, fling() { A._noise(.6, 'bandpass', 700, .8, .4); shake = 1; rumble(1, .8, 260); if (once('fling')) say(w('Thrown!'), '', 1); }, blown() { A.shotgun(); A.gib(true); flash = .30; shake = 1; rumble(1, 1, 260); },
  gate() { for (const k of [0, .22]) A._tone('triangle', 233, 220, .20, .34, kit.ctx?.currentTime + k); teach('bridge', w('Low bridge'), w('get down from the tall trucks'), 2.4); }, under(e) { A._noise(.40, 'lowpass', 760, .7, .5); A._tone('sine', 120, 60, .3, .2); if (e.over) say(w('Over the top!'), '', 1); }, horn() { A._tone('sawtooth', 311, 303, .8, .22); A._tone('sawtooth', 370, 361, .8, .18); }, creak() { A._tone('sawtooth', 230, 120, 1, .16); A._noise(.8, 'bandpass', 1900, 9, .2); teach('sign', w('A sign is falling'), w('look up'), 2); }, fall() { A._noise(.5, 'bandpass', 1100, 2, .4); },
  gap() { A._tone('triangle', 262, 98, .9, .36); teach('gap', w('Half the road is gone'), w('the trucks there will fall'), 2.4); }, gust() { A._noise(1.9, 'bandpass', 480, .8, .55); teach('gust', w('Wind'), w('it carries you back in the air'), 2.2); }, charge2(e) { A._tone('sawtooth', 1100, 2600, 1.7, e.mine ? .16 : .07); if (e.mine) teach('struck', w('Lightning wants this truck'), w('get off it'), 1.6); }, strike() { A._noise(1, 'highpass', 460, .6, .8); A._tone('sine', 58, 24, 1.6, .6); flash = Math.max(flash, .30); jolt(.6); }, dash() { A.dash(); }, dive() { A._noise(.18, 'bandpass', 500, 1, .3); }, slam(e) { A.gib(true); A._tone('sine', 90, 28, .5, .5); jolt(.5 * e.power); dip = .5; rumble(.9, .4, 180); }, thud() { A._tone('sine', 80, 34, .3, .3); jolt(.12); },
  jump() { A.jump(); }, land(e) { dip = Math.min(.35, e.v * .022); }, hurt() { A._tone('square', 180, 50, .3, .4); A._noise(.3, 'lowpass', 700, .8, .5); hurt = 1; shake = 1; rumble(1, 1, 300); }, dead() { A.death(); }, done() { A.levelup(); },
};
/** What is about to kill you, and for how many seconds everything else steps back to let you hear it. */
const DANGER = { giant: 1.2, lift: .6, draw: .8, smash: .5, gasp: .9, lunge: .5, seam: .4, omen: .6, rise: .6, roar: .7, wind: .7, leap: .25, breath: .5, dive2: .6, wave: .9, warn: .6, charge2: .9, creak: .7, horn: .6, gate: .4, gap: .6, gust: .8, hurt: .5 };
const MINE = new Set(['fire', 'dash', 'dive', 'jump', 'land', 'hurt', 'dead', 'done', 'gem', 'level', 'heal', 'through', 'enter', 'swallow', 'felled', 'maimed', 'stony', 'shift', 'thrown', 'burn', 'bellow', 'gutted', 'clear', 'part', 'tide', 'splash', 'beat', 'deck', 'look', 'locked', 'dart', 'fling', 'blown', 'gate', 'under', 'gap', 'gust']);

function frame(dt) {
  time += dt; hands(); input.pollGamepad(); const ev = input.consumeUi(), inp = hand(dt);
  if (state === 'play') { if (ev.start) pause(); } else if (state === 'watch') { if (ev.a) W.toggle(); if (ev.left) W.q('back').click(); if (ev.right) W.q('on').click(); if (ev.y) W.q('end').click(); if (ev.b || ev.start) W.close(); } else if (state !== 'ending' && state !== 'loading') { const b = document.activeElement; if (ev.down || ev.right) walk(1); else if (ev.up || ev.left) walk(-1); if (ev.a) (b?.closest?.('#card') && b.tagName === 'BUTTON' ? b : $('go')).click(); else if (ev.start) $('go').click(); else if (ev.y) $('view').click(); }
  if (state === 'play') { tape.frame(sim, dt, inp); advance(dt); if (sim.over && !manual) { settle(); state = 'ending'; hush(); audio.droneStop(); setTimeout(() => { if (state !== 'ending') return; state = 'over'; card('over'); }, sim.over === 'dead' ? 1000 : 900); } }
  else if (state === 'watch') W.frame(dt);
  else if (state === 'ending') { sim.step(dt * .35, inp); advance(dt * .35); } else { if (state === 'menu') { yaw = (innerWidth > innerHeight ? .42 : -.12) + Math.sin(time * .21) * .05; pitch = .10 + Math.sin(time * .17) * .02; sim.flow = .35; if (S.sea) { sim.sea.crests[0].front = -7.5 + Math.sin(time * .4) * .25; sim.skulls[0].p.y = 4.1 + Math.sin(time * .9) * .14; } else if (S.road) { const R = sim.road; R.run += R.V * dt; for (const b of R.trucks) if (b.title) { b.p.y = 6.6 + Math.sin(time * .7) * .22; b.at.y = b.p.y - .9; } else if (b !== R.on) b.p.y += Math.cos(time * 1.7 + b.id) * dt * .05; } else sim.bigs[0].p.y = 3.75 + Math.sin(time * .9) * .16; sim.skulls.forEach((s, i) => { s.p.y += Math.cos(time * 1.3 + i * 2) * dt * .35; }); } fx.step(dt * .6, sim); }
  words(dt); paint();
}
function advance(dt) {
  if (state === 'watch') { yaw = sim.p.yaw; pitch = sim.p.pitch; }
  ears.update(sim, yaw); for (const e of sim.events) { fx.on(e); const h = heard[e.type]; if (!h) continue; const long = DANGER[e.type], play = () => { if (MINE.has(e.type) || e.mine || !kit.ctx) h(e); else ears.at(e.p, () => h(e), long ? 48 : ['roar', 'rise', 'worm', 'breath', 'wave', 'lift', 'draw', 'sweep', 'smash', 'giant', 'gasp', 'lunge', 'snap', 'grab', 'sink', 'kick', 'ashore', 'strike', 'boom', 'horn', 'wreck'].includes(e.type) ? 26 : 13); }; if (long && e.mine !== false && !(e.type === 'omen' && e.kind === 'skull')) kit.loudly(play, long); else play(); } sim.events.length = 0; fx.step(dt, sim);
  // the disc is quiet and what lives on it is loud: the music is something you earn, and lose with the flow
  kit.play(sim); const p = sim.p, v = Math.hypot(p.v.x, p.v.z), ground = p.on; const E = (a, b, k) => a + (b - a) * Math.min(1, dt * k);
  bob += dt * v * .95 * (ground ? 1 : 0); dip = Math.max(0, dip - dt * 1.6); shake = Math.max(0, shake - dt * 1.9); flash = Math.max(0, flash - dt * 1.7); hurt = Math.max(0, hurt - dt * 1.5); recoil = Math.max(0, recoil - dt * 9); muzzle = Math.max(0, muzzle - dt * 14); dead = sim.over === 'dead' ? Math.min(1, dead + dt * 1.6) : 0;
  const fast = p.thread ? 1 : p.dashT > 0 ? .75 : p.slam ? .8 : clamp((v - 10.5) / 10, 0, .5); speed = E(speed, fast, fast > speed ? 22 : 5); zoom = E(zoom, p.thread ? .16 : p.dashT > 0 ? .05 : 0, 9); const side = p.v.x * Math.cos(yaw) - p.v.z * Math.sin(yaw); roll = E(roll, clamp(-side * .0032, -.05, .05), 8); hx = E(hx, clamp(-side * .0022, -.03, .03), 9); hy = E(hy, Math.sin(bob * 2) * .006 * Math.min(1, v / 8) - (p.dashT > 0 || p.thread ? .05 : 0) - dip * .08, 14);
}
const cam = new Float32Array(9), warn = new Float32Array(16);
export function view() {
  const e = sim.eye, j = shake * shake * .035, a = yaw + Math.sin(time * 47) * j, b = pitch + Math.sin(time * 41 + 1) * j, z = roll + Math.sin(time * 37 + 2) * j, cy = Math.cos(a), sy = Math.sin(a), cp = Math.cos(b), sp = Math.sin(b), cr = Math.cos(z), sr = Math.sin(z), R = [cy, 0, -sy], U = [sy * sp, cp, cy * sp];
  for (let i = 0; i < 3; i++) { cam[i] = R[i] * cr + U[i] * sr; cam[3 + i] = U[i] * cr - R[i] * sr; } cam[6] = sy * cp; cam[7] = -sp; cam[8] = cy * cp;
  const asp = canvas.width / canvas.height, tall = asp < 1 ? 1 / asp * .8 : 1, k = (opt.wide ? 1.06 : .80) * tall * (1 + zoom); warn.fill(0); if (live()) sim.behind(opt.wide ? 1.25 : .85).forEach((w, i) => warn.set([w.a, w.k, w.big ? 1 : 0, w.wave ? 1 : 0], i * 4));
  return { cam, eye: { x: e.x, y: e.y + Math.sin(bob * 2) * .035 - dip * .5, z: e.z }, k, lens: opt.wide ? .5 : 1, time, flow: sim.flow, quality: perf.scale < .4 ? 0 : 1, recoil, muzzle, handX: hx, handY: state === 'menu' ? -.5 : hy, speed, hurt: hurt + (sim.p.hits === 1 && S.hits !== 1 && live() ? .16 + .06 * Math.sin(time * 5) : 0), flash, dead, warn, night: sim.night, level: S.road ? 1 + sim.road.lock.k * 3 : sim.level };
}
function paint() { ren.draw(sim, view(), fx); }
let shown = {}; const put = (id, v) => { if (shown[id] !== v) { shown[id] = v; $(id).textContent = v; } };
function words(dt) {
  put('time', num(sim.t)); $('bar').style.transform = `scaleX(${sim.flow.toFixed(3)})`; for (let i = 0; i < 3; i++) $('hits').children[i].className = i < sim.p.hits ? 'on' : ''; if (sayT > 0) { sayT -= dt; if (sayT <= 0) $('say').classList.remove('on'); }
  const need = T.hand.gems[sim.level + 1]; put('gems', need ? `${sim.gem} / ${need}` : String(sim.gem)); $('gems').parentNode.dataset.level = sim.level;
  if (live()) $('aim').className = sim.wayThrough() ? 'go' : ''; if (state === 'watch') put('next', w('Replay'));
  if (state === 'play') {
    const n = nextMark(sim.t), best = opt.best[rec()] || 0; put('next', sim.practice ? w('Practice') : best > sim.t && (!n || best < n.at) ? w('Best {0}', secsOf(best)) : n ? w('{0} at {1} s', w(n.name), n.at) : '');
    if (!sim.practice) { for (const [at, name] of S.grades) if (at && sim.t >= at && at < S.end && sim.t < at + 1 && once('grade' + at)) { say(w('Grade {0}', w(name)), '', 1.1); audio._tone('sine', 392, 392, .5, .2); } if (best && sim.t > best && sim.t < best + 1 && once('best')) say(w('New best'), '', 1.4); }
    if (sim.gems.some(g => !g.fly && g.t > .8) && sim.quiet < .1) teach('gems', w('Gems'), w('let go of the trigger and they come to you'), 2.8); if (sim.t > (S.road ? 44 : 26) && !sim.stats.slams && sim.skulls.length > 3) teach('slam', w('Slam'), S.road ? w('jump, look down, {0}: it tips the truck', key.dash()) : w('jump, look down, {0}', key.dash()), 3); if (S.road) road(); if (S.sea) for (const c of sim.sea.crests) { const f = sim.p.feet, a = f.x * c.d.x + f.z * c.d.z - c.front; if (a > 0 && a < c.K.speed * 1.5) teach(c.kind === 'swell' ? 'swell' : 'late', w('Jump the wave'), key.jump(), 1.5); } if (!S.road && sim.p.still > 2.5 && sim.t > 6) teach('still', w('Keep moving'), w('they come faster at someone who stands still'), 2.4);
  }
  const c = ui.getContext('2d'); c.clearRect(0, 0, ui.width, ui.height); if (state === 'play') input.drawTouchUI(c); if (live() && S.road) ring(c);
}
/** The first minute of the convoy, said once: where to go, and that your eyes do the shooting. */
function road() {
  const s = sim.stats; if (sim.practice || sim.t > 40) return; if (sim.t > 2.2 && !s.trucks) teach('hop', w('Jump to the next truck'), w('{0}, and again in the air', key.jump()), 2.6);
  if (input.firing && sim.t > .5) teach('nogun', w('Your eyes shoot here'), w('hold a skull in view'), 2.4); else if (sim.t > 5 && sayT <= 0 && !s.darts && sim.skulls.length) teach('eyes', w('Look at a skull'), w('the longer you look, the better the missile'), 3);
}
/** Where a place is on the screen, through the same lens the picture is drawn with. Null when it is behind you. */
function onScreen(p) { const v = view(), M = v.cam, x = p.x - v.eye.x, y = p.y - v.eye.y, z = p.z - v.eye.z, L = Math.hypot(x, y, z) || 1, a = (M[0] * x + M[1] * y + M[2] * z) / L, b = (M[3] * x + M[4] * y + M[5] * z) / L, c = (M[6] * x + M[7] * y + M[8] * z) / L, th = Math.acos(clamp(-c, -1, 1)); if (th * v.lens > 1.45) return null; const r = Math.tan(th * v.lens) / (v.k * v.lens), l = Math.hypot(a, b) || 1; return { x: (.5 + r * a / l * ui.height / ui.width * .5) * ui.width, y: (.5 - r * b / l * .5) * ui.height, px: ui.height * .5 / (v.k * L) }; }
/** The ring round the skull you look at fills as you look. Full is gold. */
function ring(c) {
  const k = sim.road.lock; if (!k.to || k.to.dead) return; const q = onScreen(k.to.p); if (!q) return; const r = Math.max(17, q.px * T[k.to.kind].r * 1.5 + 6) * (1.35 - .35 * k.k), full = k.k >= 1; c.lineCap = 'round';
  for (const [w, s, a] of [[7, '#0009', 1], [3, full ? '#ffd070' : '#ffffff', k.k]]) { c.lineWidth = full && w === 3 ? 4.5 : w; c.strokeStyle = s; c.beginPath(); c.arc(q.x, q.y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * a); c.stroke(); }
}
const loop = now => { const ms = now - last; last = now; if (ms > 0 && ms < 1000) { measure(ms); frame(Math.min(.05, ms / 1000)); } requestAnimationFrame(loop); };
kit.levels(opt); size(); title(); $('load').hidden = true; card('menu');
// the other seasons are made ready behind the title, one after the other, so choosing one is quick
if (!manual) ALL.filter(s => s !== S).forEach((o, i) => setTimeout(() => sculpts(o).then(() => ren.warm(o)).catch(() => {}), 1500 + i * 2500));
window.__two = { get sim() { return sim; }, get fx() { return fx; }, get season() { return S; }, begin, use, title, S1, S2, S3, onScreen, ren, ears, kit, card, hands, input, perf, report, start, view, paint, size, advance, get state() { return state; }, get result() { return R; }, get tape() { return tape; }, W, shelf, board, watch, unsaid, settle, speak, runs, labels, opt, look(y, p) { yaw = y; pitch = p; }, set(o) { if ('time' in o) time = o.time; if ('state' in o) state = o.state; if (o.play) { $('card').hidden = true; hud.hidden = false; state = 'play'; } }, words };
if (!manual) requestAnimationFrame(t => { last = t; requestAnimationFrame(loop); });
