import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = fs.readFileSync(path.join(ROOT, 'game.js'), 'utf8');
const index = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const styles = fs.readFileSync(path.join(ROOT, 'style.css'), 'utf8');

const listeners = new Map();
let raf = null;
let now = 0;

const makeElement = () => ({
  textContent: '',
  innerHTML: '',
  className: '',
  style: {},
  classList: {
    names: new Set(),
    add(name) { this.names.add(name); },
    remove(name) { this.names.delete(name); },
    contains(name) { return this.names.has(name); }
  },
  addEventListener(type, fn) { this.listeners ||= new Map(); this.listeners.set(type, fn); },
  querySelector() { return null; }
});

const gradient = { addColorStop() {} };
const draw = new Proxy({
  createRadialGradient: () => gradient,
  setTransform() {}, save() {}, restore() {}, translate() {},
  fillRect() {}, strokeRect() {}, beginPath() {}, moveTo() {}, lineTo() {},
  closePath() {}, stroke() {}, arc() {}, fillText() {}
}, {
  get(target, key) { return key in target ? target[key] : () => {}; },
  set(target, key, value) { target[key] = value; return true; }
});

const canvas = makeElement();
canvas.getContext = () => draw;
const score = makeElement();
const best = makeElement();
const lives = makeElement();
const wave = makeElement();
const play = makeElement();
const glitch = makeElement();
const overlayTag = makeElement();
const overlaySub = makeElement();
const overlayHowto = makeElement();
const overlayHint = makeElement();
const overlay = makeElement();
overlay.classList.add('show');
overlay.querySelector = selector => ({
  '.tag': overlayTag,
  '.sub': overlaySub,
  '.howto': overlayHowto,
  '.hint': overlayHint
}[selector]);

const elements = { c: canvas, score, best, lives, wave, overlay, play, glitch };
const storage = new Map();
const sandbox = {
  console,
  Math,
  Date,
  setTimeout,
  clearTimeout,
  innerWidth: 1280,
  innerHeight: 720,
  devicePixelRatio: 1,
  document: { getElementById: id => elements[id] },
  navigator: { getGamepads: () => [] },
  localStorage: {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, String(value))
  },
  matchMedia: () => ({ matches: false }),
  requestAnimationFrame: fn => { raf = fn; },
  addEventListener: (type, fn) => listeners.set(type, fn)
};
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(source, sandbox, { filename: 'game.js' });

let rate = 60;
const frame = () => {
  assert.equal(typeof raf, 'function', 'game keeps a requestAnimationFrame loop');
  const next = raf;
  raf = null;
  now += 1000 / rate;
  next(now);
};
const frames = count => { for (let i = 0; i < count; i++) frame(); };
const key = code => {
  listeners.get('keydown')({ code, preventDefault() {} });
  listeners.get('keyup')({ code });
};

const G = () => sandbox.__sudz, D = () => G().debug;
let count = 0;
const ok = (cond, what) => { count++; assert.ok(cond, what); };

frames(1800);
let state = G().state();
ok(state.mode === 'title', 'boots to the title');
ok(state.slices === 31, 'the river recycles to a fixed budget');
ok(state.things.length < 40, 'title things leave instead of piling up');
ok(state.things.some(x => x.depth > 0.2), 'and they come toward you');

key('Enter');
state = G().state();
ok(state.mode === 'play', 'Enter starts');
ok(state.things.some(x => x.kind === 'orb' && x.lane === 4 && x.depth > 0.3), 'the first bubble is already on its way, in your lane');
const first = state.things[0].depth;
frames(30);
ok(G().state().things[0].depth > first + 0.06, 'and moves down the river');
ok(G().state().lit, 'one bubble is lit');
frames(170);
state = G().state();
ok(state.score >= 200 && state.chain >= 1, 'standing still catches the first one, and the lit one starts the chain');

const PLAYER_AT = 0.88, speedNow = () => 0.17 + Math.min(0.196, (G().state().wave - 1) * 0.028);
// exactly one lit, ever; it is never lit too late to reach
{
  let most = 0, late = 0, was = D().things().find(x => x.alive && x.lit);
  for (let i = 0; i < 2400; i++) {
    D().player.invuln = 9; frame();
    const L = D().things().filter(x => x.alive && x.lit); most = Math.max(most, L.length);
    if (L[0] && L[0] !== was) { if ((PLAYER_AT - L[0].depth) / speedNow() < 0.4 && !G().state().flight) late++; was = L[0]; }
  }
  ok(most === 1, `never two lit (${most})`); ok(!late, 'never lit when it is nearly past');
}

// each thing, met on purpose
const clear = () => { D().calm(); D().things().length = 0; D().player.invuln = 0; D().player.z = 0; D().player.vz = 0; D().player.onGround = true; D().player.floating = false; D().player.lane = 4; };
const set = (kind, more = {}) => { const x = { id: 1e6 + Math.random(), kind, lane: 4, depth: 0.85, up: 0, alive: true, lit: false, phase: 0, speed: 1, ...more }; D().things().push(x); return x; };
const until = (test, n = 90) => { for (let i = 0; i < n; i++) { if (test()) return true; frame(); } return test(); };
const fresh = () => { if (G().state().mode !== 'play') key('Enter'); clear(); };

fresh(); let lives0 = G().state().lives; set('crawler'); until(() => G().state().lives < lives0);
ok(G().state().lives === lives0 - 1, 'grime hurts from the front');
fresh(); D().player.z = 0.7; D().player.vz = -4; D().player.onGround = false; lives0 = G().state().lives; let sc = G().state().score; const c = set('crawler', { depth: 0.863 }); until(() => !c.alive, 30);
ok(!c.alive && G().state().lives === lives0 && G().state().score > sc, 'and is stomped from above');
ok(D().player.vz > 0, 'which bounces you');
fresh(); lives0 = G().state().lives; const d = set('dart', { up: 1.3 }); frames(40);
ok(G().state().lives === lives0, 'a dart goes over your head');
fresh(); D().player.z = 1.8; D().player.vz = 3; D().player.onGround = false; lives0 = G().state().lives; set('dart', { up: 1.3, depth: 0.863 }); frames(8);
ok(G().state().lives === lives0 - 1, 'unless you jump into it');
fresh(); if (G().state().lives < 2) { D().player.invuln = 0; } sc = G().state().score; const hi = set('orb', { up: 2.4, depth: 0.863 }); frames(6);
ok(hi.alive, 'a bubble in the air is not caught from the water');
fresh(); const duck = set('boost'); until(() => !duck.alive, 60);
ok(!duck.alive && D().player.z >= 0 && !D().player.onGround, 'the duck throws you');
let top = 0; for (let i = 0; i < 80; i++) { frame(); top = Math.max(top, D().player.z); } ok(top > 2.5, `high enough for the arc (${top.toFixed(1)})`);

// the chain
fresh(); for (let i = 0; i < 4; i++) { set('orb', { lit: true }); until(() => !D().things().some(x => x.lit && x.lane === 4 && x.depth > 0.84), 40); }
ok(G().state().chain >= 4 && G().state().multiplier === 1 + Math.floor(G().state().chain / 3), `lit bubbles build the multiplier (chain ${G().state().chain}, x${G().state().multiplier})`);
fresh(); { const had = G().state().chain; set('orb', { lit: true, lane: 0, depth: 0.9 }); frames(10);
ok(had >= 4 && G().state().chain === Math.floor(had / 2), 'letting the lit one past costs half of it'); }

// THE TURN: charged, a dive turns everything sharp to gold; a plain landing keeps the charge
{
  fresh(); D().suds(1); let g1 = set('crawler', { lane: 1, depth: 0.3 }); key('Space'); until(() => !D().player.onGround, 5); until(() => D().player.onGround, 140);
  ok(G().state().suds === 1 && !g1.gold, 'landing alone does not spend the charge');
  const kinds = [set('crawler', { lane: 1, depth: 0.3 }), set('spike', { lane: 7, depth: 0.4 }), set('dart', { lane: 2, depth: 0.3, up: 1.2 }), set('hunter', { lane: 6, depth: 0.2, up: 1.2 })], orb = set('orb', { lane: 1, depth: 0.35 });
  key('Space'); frames(14); key('ArrowDown'); until(() => G().state().golden, 40);
  ok(kinds.every(x => x.gold) && !orb.gold, 'a dive turns all four kinds, and leaves the rings'); ok(G().state().suds < 0.1, 'and empties the tank');
  frames(3); ok(D().things().filter(x => x.depth < 0.05 && x.kind !== 'orb' && x.kind !== 'boost').every(x => x.gold), 'what comes next is gold too');
  let pays = []; for (const k of ['spike', 'crawler', 'dart', 'hunter']) { D().things().forEach(x => { x.depth = Math.min(x.depth, 0.5); }); D().player.z = 0; D().player.onGround = true; D().player.vz = 0; const L = G().state().lives, sc = G().state().score, x = set(k, { gold: true, depth: 0.86, up: k === 'dart' || k === 'hunter' ? 0.8 : 0 }); until(() => !x.alive, 20); ok(!x.alive && G().state().lives === L, `a gold ${k} is caught, and does not hurt`); pays.push((G().state().score - sc) / G().state().multiplier); }
  ok(pays[3] > pays[0], `and each is worth more than the last (${pays.map(Math.round)})`);
  D().player.invuln = 99; ok(until(() => !G().state().golden, 900), 'it ends when the last of them has gone by'); fresh();
}
// THE HUNTER: comes to where you are, then has to live with it
{
  fresh(); D().wave(3); D().calm(); let h = set('hunter', { lane: 1, depth: 0.2, up: 1.3 }); D().player.lane = 6; let on = 0; until(() => { D().player.invuln = 9; on = Math.abs(h.lane - 6); return h.set || !h.alive; }, 300);
  ok(on < 0.3, `it finds your lane (${on.toFixed(2)} off)`); const chosen = h.lane; D().player.lane = 2; frames(20); ok(Math.abs(h.lane - chosen) < 0.01, 'and once it has chosen it goes straight');
  for (const r of [30, 120]) { rate = r; fresh(); D().wave(3); D().calm(); h = set('hunter', { lane: 1, depth: 0.2, up: 1.3 }); D().player.lane = 6; for (let i = 0; i < 900 && !h.set; i++) { D().player.invuln = 9; frame(); } ok(Math.abs(h.lane - 6) < 0.35, `the same at ${r} frames a second`); } rate = 60;
  fresh(); let L = G().state().lives; set('hunter', { depth: 0.86, up: 0.6 }); frames(8); ok(G().state().lives === L - 1, 'it hurts');
  fresh(); D().player.z = 2; D().player.onGround = false; D().player.vz = -4; key('ArrowDown'); const x = set('hunter', { depth: 0.872, up: 1 }); L = G().state().lives; frames(4); ok(!x.alive && G().state().lives === L, 'unless you dive through it'); fresh(); D().wave(1);
}

// only what touches him hurts him
fresh(); lives0 = G().state().lives; set('crawler', { lane: 4.3, depth: 0.893 }); frames(12);
ok(G().state().lives === lives0, 'grime that has gone by cannot catch him from behind');
fresh(); lives0 = G().state().lives; set('crawler', { depth: 0.845 }); key('Space'); frames(20);
ok(G().state().lives === lives0, 'a jump in the last moment is still a jump');
// the lit one can always be got to, and a flight costs nothing
fresh(); D().player.lane = 8; const farOff = set('orb', { lane: 0, depth: 0.5 }); D().wave(8); frames(2);
ok(!farOff.lit, 'a bubble too far off to reach is never the lit one'); farOff.alive = false;
fresh(); const tooHigh = set('orb', { up: 4.6, depth: 0.4 }); frames(2); ok(!tooHigh.lit, 'nor one over the top of a jump');
fresh(); for (let i = 0; i < 4; i++) { set('orb', { lit: true }); frames(8); } { const had = G().state().chain; set('orb', { lit: true, fly: true, lane: 0, depth: 0.9 }); frames(8); ok(had >= 2 && G().state().chain === had, 'a bubble missed in the air does not cost the chain'); }

// THE JUMP. Held it is high and long, tapped it is short, a tap up there holds you, down brings you down.
const down = code => listeners.get('keydown')({ code, preventDefault() {} }), up_ = code => listeners.get('keyup')({ code });
const jump = (held, during = () => {}, wave = 1) => { fresh(); D().wave(wave); D().rows().forEach(r => r.heights.fill(0.1)); let top = 0, n = 0; down('Space'); if (!held) up_('Space'); do { frame(); D().things().length = 0; during(n); top = Math.max(top, D().player.z); n++; } while (!D().player.onGround && n < 600); up_('Space'); return { top, sec: n / 60 }; };
{
  const hi = jump(true), lo = jump(false), hang = jump(true, n => { if (n > 40 && n % 18 === 0) { up_('Space'); down('Space'); } }), dv = jump(true, n => { if (n === 20) key('ArrowDown'); });
  console.log(`  jump: held ${hi.top.toFixed(1)} high ${hi.sec.toFixed(2)}s, tapped ${lo.top.toFixed(1)} ${lo.sec.toFixed(2)}s, hanging ${hang.sec.toFixed(2)}s, dive after a third of a second ${dv.sec.toFixed(2)}s`);
  ok(hi.top > lo.top * 1.9, 'holding goes much higher than a tap'); ok(hi.sec > 1.5 && hi.sec < 2.6, 'and floats'); ok(lo.sec < 0.75, 'a tap is over quickly');
  // the same jump on a slow phone and on a fast screen
  for (const r of [30, 45, 120]) { rate = r; const j = jump(true); rate = 60; ok(Math.abs(j.top - hi.top) < 0.12, `as high at ${r} frames a second (${j.top.toFixed(2)}, ${hi.top.toFixed(2)})`); }
  { const ring = jump(true, n => { if (n > 40 && n % 18 === 0) { up_('Space'); down('Space'); } }, 4); ok(ring.sec < 4, `nor in a ring (${ring.sec.toFixed(1)}s)`); }
  ok(hang.sec > hi.sec * 1.15 && hang.sec < 4.5, 'tapping in the air keeps you up, and not for ever'); ok(dv.sec < 0.62, 'down brings you down at once');
}
// across a ring: up through the middle and you stand on what was the ceiling
{
  for (const r of [30, 60, 120]) {
    fresh(); D().wave(4); D().player.lane = 2; rate = r; down('Space'); let crossed = false; for (let i = 0; i < 400; i++) { D().things().length = 0; frame(); if (Math.abs(D().player.lane - 6.5) < 0.6) crossed = true; if (crossed && D().player.onGround) break; } up_('Space'); rate = 60;
    ok(crossed && D().player.onGround, `a held jump crosses a ring and lands on the other side, at ${r} frames a second`);
  }
  fresh(); D().wave(4); D().player.lane = 2; key('Space'); for (let i = 0; i < 90; i++) { D().things().length = 0; frame(); } ok(Math.abs(D().player.lane - 2) < 0.1, 'a tap does not');
  fresh(); D().wave(1); D().player.lane = 2; down('Space'); for (let i = 0; i < 140; i++) { D().things().length = 0; frame(); } up_('Space'); ok(Math.abs(D().player.lane - 2) < 0.1, 'and never where the web is open');
}
// ring to ring: the gold one gives a lift
fresh(); D().player.z = 2.5; D().player.vz = -3; D().player.onGround = false; set('orb', { lit: true, up: 1.6, depth: 0.875 }); frames(4); ok(D().player.vz > 2, 'a gold ring in the air lifts you');

// a press a touch early still jumps
fresh(); key('Space'); until(() => D().player.vz < 0 && D().player.z < 0.35, 60); key('Space'); until(() => D().player.onGround === false && D().player.vz > 5, 12);
ok(D().player.vz > 5, 'an early press is kept for the landing');

// every phrase can be survived by somebody: no wall without a way through
for (const name of ['trail', 'weave', 'arc', 'float', 'swing', 'across', 'hop', 'cloud', 'guard', 'duck', 'darts', 'flock', 'gate', 'hunt', 'swarm']) {
  fresh(); D().wave(6); for (let k = 0; k < 12; k++) {
    D().things().length = 0; D().phrase(name);
    const bad = D().things().filter(x => x.kind === 'spike'), lanes = [];
    for (let l = 0; l < 9; l += 0.25) if (l <= 8 && !bad.some(b => Math.abs(b.lane - l) < 0.55)) lanes.push(l);
    ok(lanes.length > 0, `${name} has a way through`);
  }
}

// waves you can see: few, one lane wide, and long enough to ride up
{
  fresh(); let peaks = 0, all = 0; const rows = new Set();
  for (let i = 0; i < 1800; i++) { D().player.invuln = 9; frame(); for (const r of D().rows()) if (!rows.has(r.id)) { rows.add(r.id); r.peak.forEach(p => { all++; peaks += p; }); } }
  ok(peaks / all > 0.02 && peaks / all < 0.09, `the foam ramps are rare (${(peaks / all * 100).toFixed(1)}% of the river)`);
}

// the wall of foam: it always comes, never hurts, and is worth flying through
{
  while (G().state().flight) { D().player.invuln = 9; frame(); }
  fresh(); const lives = G().state().lives, w = G().state().wave; let sc = G().state().score, high = 0, hurt = 0, flown = 0, got = 0;
  D().surge(); for (let i = 0; i < 900 && !G().state().flight; i++) { D().player.invuln = 9; frame(); }
  ok(G().state().flight > 0, 'the wall arrives and throws you'); ok(G().state().wave === w + 1, 'into the next wave');
  D().player.invuln = 0; sc = G().state().score; const air = D().things().filter(x => x.up > 1.2).length;
  while (G().state().flight && flown < 400) { const next = D().things().filter(x => x.alive && x.kind === 'orb' && x.depth < 0.89).sort((a, b) => b.depth - a.depth)[0]; if (next) { const d = next.lane - D().player.lane; listeners.get(d > 0.15 ? 'keydown' : 'keyup')({ code: 'ArrowRight', preventDefault() {} }); listeners.get(d < -0.15 ? 'keydown' : 'keyup')({ code: 'ArrowLeft', preventDefault() {} }); } frame(); flown++; high = Math.max(high, D().player.z); }
  key('ArrowLeft'); key('ArrowRight');
  ok(high > 6 && flown > 150, `it is a flight, not a hop (${high.toFixed(1)} high, ${(flown / 60).toFixed(1)} s)`);
  ok(air >= 10 && G().state().score - sc > 1200, `with bubbles on the arc that can be had (${air} up there, ${G().state().score - sc} points)`);
  frame(); ok(D().player.onGround, 'and he comes down');
}

// one thumb
{
  const T = canvas.listeners, ev = (x, y, id, ms) => ({ timeStamp: ms, preventDefault() {}, changedTouches: [{ identifier: id, clientX: x, clientY: y }] });
  fresh(); D().wave(1); D().player.invuln = 99; T.get('touchstart')(ev(600, 500, 1, 0)); T.get('touchmove')(ev(728, 500, 1, 50)); frames(40);
  ok(Math.abs(D().player.lane - 6) < 0.25, `dragging two lanes' worth goes two lanes (${D().player.lane.toFixed(2)})`);
  T.get('touchmove')(ev(728, 460, 1, 700)); ok(!D().player.onGround, 'a flick up jumps without letting go');
  frames(80); T.get('touchstart')(ev(200, 500, 2, 2000)); ok(!D().player.onGround, 'a second finger jumps at once');
  T.get('touchend')(ev(200, 500, 2, 2050)); T.get('touchend')(ev(728, 460, 1, 2060)); frames(80);
  T.get('touchstart')(ev(300, 500, 3, 4000)); T.get('touchend')(ev(302, 501, 3, 4090)); ok(!D().player.onGround, 'and so does a tap');
  frames(80); T.get('touchstart')(ev(900, 500, 4, 6000)); T.get('touchmove')(ev(100, 500, 4, 6100)); frames(90); T.get('touchmove')(ev(228, 500, 4, 7000)); frames(50);
  ok(Math.abs(D().player.lane - 2) < 0.3, `past the bank and back: he turns when the thumb does (${D().player.lane.toFixed(2)})`); T.get('touchend')(ev(228, 500, 4, 9000)); frames(5);
  // up and hold: high. Flick down: a dive. And a jump over the middle of a ring keeps the thumb's grip
  T.get('touchstart')(ev(400, 500, 5, 9000)); T.get('touchmove')(ev(400, 460, 5, 9050)); let hiT = 0; for (let i = 0; i < 40; i++) { frame(); hiT = Math.max(hiT, D().player.z); } ok(hiT > 4, 'a flick held is a high jump'); T.get('touchmove')(ev(400, 500, 5, 9700)); T.get('touchmove')(ev(400, 545, 5, 9760)); frames(14); ok(D().player.onGround, 'a flick down comes straight down'); T.get('touchend')(ev(400, 545, 5, 9900)); frames(60);
  D().player.invuln = 0;
}

// a pad
{
  const pad = { connected: true, axes: [0, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false })) }, press = b => { pad.buttons[b].pressed = true; frame(); pad.buttons[b].pressed = false; frame(); };
  sandbox.navigator.getGamepads = () => [pad]; fresh(); D().player.invuln = 99;
  press(0); ok(!D().player.onGround, 'A jumps'); for (let i = 0; i < 300 && !D().player.onGround; i++) { D().things().length = 0; frame(); }
  press(9); const at = G().state().distance; frames(20); ok(G().state().distance === at, 'Start pauses'); press(0); frames(5); ok(G().state().distance > at && D().player.onGround, 'A goes on, without a jump');
  frames(50); pad.axes[0] = 1; frames(20); ok(D().player.lane > 5, 'the stick steers'); pad.axes[0] = 0; pad.buttons[14].pressed = true; const l = D().player.lane; frames(20); ok(D().player.lane < l, 'and so does the d-pad');
  sandbox.navigator.getGamepads = () => []; frame(); D().player.invuln = 0;
}

// the web: a shut one goes all the way round, an open one has ends, and the picture and the rules agree which is which
{
  const web = await import('../js/space.js');
  for (let n = 1; n <= 14; n++) { D().wave(n); ok(G().state().shut === !!web.roadOf(n).shut, `wave ${n}: the rules and the picture agree on whether it is shut`); }
  const walk = (code, n) => { listeners.get('keydown')({ code, preventDefault() {} }); const seen = []; for (let i = 0; i < n; i++) { D().player.invuln = 9; frame(); seen.push(D().player.lane); } listeners.get('keyup')({ code }); return seen; };
  D().wave(4); clear(); const round = walk('ArrowRight', 100); ok(round.some((l, i) => i && l < round[i - 1] - 8) && round.every(l => l >= -0.5 && l < 8.5), 'on a ring, right goes round and comes back from the left');
  D().wave(1); clear(); const edge = walk('ArrowRight', 100); ok(edge.at(-1) === 8, 'on an open one it stops at the edge');
  D().wave(4); clear(); D().player.lane = 8.3; const o = set('orb', { lane: -0.4 }); ok(until(() => !o.alive, 40), 'and what is across the join is next to you');
  D().wave(4); clear(); D().surge(); ok(until(() => { D().player.invuln = 9; return G().state().flight > 0; }, 900) && !G().state().shut, 'a great wave opens the ring'); ok(until(() => !G().state().flight, 300) && !G().state().shut, 'and you land on the next one');
  D().wave(3); clear(); D().surge(); until(() => { D().player.invuln = 9; return G().state().flight > 0; }, 900); ok(until(() => !G().state().flight, 300) && G().state().shut, 'or on a ring, shut by then');

  // no shape ever puts two lanes in one place, or a lane further than a lane from the next; and nothing is flat for long
  const q = {}, w = {}; let near = 9, far = 0, bent = 0, looks = 0, join = 0;
  for (let n = 1; n <= 7; n++) { web.web.shut = !!web.roadOf(n).shut; web.roadStart(0, n); for (let run = 0; run < 420; run += 7) { web.shapeWeb(run, run / 12); let turn = 0; for (let l = 0; l < 8; l++) { web.place(q, l, 0.88); web.place(w, l + 1, 0.88); const d = Math.hypot(q.x - w.x, q.y - w.y); near = Math.min(near, d); far = Math.max(far, d); turn = Math.max(turn, Math.abs(q.turn)); } looks++; if (turn > 0.35) bent++; if (web.web.shut) { web.place(q, -0.5, 0.88); web.place(w, 8.5, 0.88); join = Math.max(join, Math.hypot(q.x - w.x, q.y - w.y)); } } }
  ok(near > 0.8 && far < 2.5, `a lane is always about a lane wide (${near.toFixed(2)} to ${far.toFixed(2)})`); ok(join < 0.01, `a shut one really is (${join.toFixed(3)})`); ok(bent > looks * 0.9, `it is hardly ever flat (${bent} of ${looks})`);
  // the great wave: the web opens out under you and has its new shape before you land
  web.web.shut = false; web.roadStart(0, 3); web.roadNext(200, 4, 60); web.shapeWeb(222, 0); web.place(q, 8, 0.88); ok(Math.abs(q.turn) < 0.9, 'it lies open under a flight'); web.shapeWeb(259, 0); web.web.shut = true; web.place(q, -0.5, 0.88); web.place(w, 8.5, 0.88); ok(Math.hypot(q.x - w.x, q.y - w.y) < 0.02, 'and is a ring again by the landing');
  D().wave(1); fresh();
}

// a run is lost by somebody who does nothing, and not at once
D().wave(1); key('Enter'); if (G().state().mode === 'play') { D().player.invuln = 0; }
for (let i = 0; i < 14000 && G().state().mode === 'play'; i++) frame();
state = G().state();
ok(state.mode === 'over' && state.lives === 0, 'doing nothing loses');
ok(overlay.classList.contains('show') && play.textContent === 'PLAY AGAIN', 'with a way to go again');
key('Space'); ok(G().state().mode === 'over', 'a jump pressed as he goes down does not start the next run');
frames(50); key('Space'); ok(G().state().mode === 'play', 'and a moment later it does');
key('KeyP'); { const at = G().state().distance; frames(30); ok(G().state().distance === at, 'P holds the river'); key('Space'); frames(10); ok(G().state().distance > at && D().player.onGround, 'Space lets it go, and is not a jump'); }
for (let i = 0; i < 14000 && G().state().mode === 'play'; i++) frame();
key('Enter');
state = G().state();
ok(state.mode === 'play' && state.lives === 3 && state.wave === 1 && state.score === 0, 'Enter starts clean');
let steps = 0; for (; steps < 14000 && G().state().mode === 'play'; steps++) frame();
ok(steps > 60 * 8, `standing still lasts a while (${(steps / 60).toFixed(0)} s)`);
ok(steps < 60 * 70, 'but not long');

// and the pieces of the page agree with each other
const V = source.match(/const VERSION = "(v\d+)"/)[1], log = fs.readFileSync(path.join(ROOT, 'VERSIONS.md'), 'utf8').match(/^## (v\d+)/m)[1];
ok(V === log, `the code and the log say the same version (${V}, ${log})`);
ok(index.includes(`BUILD ${V}<`), 'and so does the badge');
ok(/hub\/shell\.js\?v=\d+/.test(index), 'the way home is on the page');
ok(/id="wave"/.test(index) && /#build\s*\{/.test(styles), 'wave and build are shown');
const js = fs.readdirSync(path.join(ROOT, 'js')), tokens = new Map();
for (const f of ['index.html', ...js.map(x => `js/${x}`)]) for (const [, name, v] of fs.readFileSync(path.join(ROOT, f), 'utf8').matchAll(/(?:js\/|\.\/)(\w+\.js)\?v=(\d+)/g)) (tokens.get(name) ?? tokens.set(name, new Set()).get(name)).add(v);
for (const [name, set] of tokens) ok(set.size === 1, `one number for ${name}, or it is loaded twice (${[...set]})`);
for (const f of js) ok(!/from '\.\/\w+\.js'/.test(fs.readFileSync(path.join(ROOT, 'js', f), 'utf8')), `${f} asks for its neighbours by number`);

// the words: every line the page, the rules and the view ask for has a Finnish and a Japanese one
{
  const win = {}; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/words.js'), 'utf8'), { window: win, URLSearchParams, location: { search: '?lang=fi' }, localStorage: { getItem: () => '' }, navigator: { language: 'en' }, document: { documentElement: {}, querySelectorAll: () => [], getElementById: () => null } });
  const view = fs.readFileSync(path.join(ROOT, 'js/view.js'), 'utf8'), space = fs.readFileSync(path.join(ROOT, 'js/space.js'), 'utf8'), asked = new Set(['steer to the gold ring', 'drag to the gold ring', '← → to the gold ring']);
  for (const [, s] of index.matchAll(/data-(?:say|label)="([^"]+)"/g)) asked.add(s);
  for (const text of [source, view]) for (const [, args] of text.matchAll(/\btell\((.*?)\)/g)) for (const [, s] of args.matchAll(/['"]([^'"]*[A-Za-z!][^'"]*)['"]/g)) if (!['touch', 'pad', 'drag', 'steer'].includes(s)) asked.add(s);
  for (const [, s] of space.matchAll(/name: '([^']+)'/g)) asked.add(s);
  const bare = [...asked].filter(s => { const t = win.__sudzWords.table[s]; return !t || t.length !== 2 || t.some(x => !x) || (s.includes('{n}') && !t.every(x => x.includes('{n}'))); });
  ok(asked.size > 30 && !bare.length, `all ${asked.size} lines are in three languages ${bare.join(' | ')}`);
  ok(win.__sudzWords('WAVE {n}', { n: 3 }) === 'AALTO 3', 'and the number lands in them');
}

console.log(`Suds Jack rules: ${count} checks passed`);
