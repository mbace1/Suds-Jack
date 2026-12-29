// node hyperdagger/two/test/reel.mjs [--prove] [--part=i/n]
// A run is kept as what the hands did. These ask whether it comes out the same: on a used machine, at any frame rate,
// from its own text, and in a browser whose sine differs in the last digit.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { Sim, S1, S2, S3 } from '../js/sim.js'; import { sin } from '../js/exact.js'; import { Tape, Reel, pack, unpackRun, sound, proof, mean, TICK, LONGEST } from '../js/reel.js'; import { kinds, player, sailor, driver, skill } from './bots.mjs';
const JS = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'js'), ALL = [S1, S2, S3], bots = { [S1.id]: player, [S2.id]: sailor, [S3.id]: driver };
const RATES = { 60: () => 1 / 60, 120: () => 1 / 120, uneven: r => .006 + .022 * r() }, dice = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
/** Play like the page does: frames of any length, hands that turn a little each frame, presses that last one frame. */
function ride(S, { rate = '60', seed = 5, k = .75, secs = 45, at = 0, gems = 0, sim = new Sim(kinds, 7, S) } = {}) {
  sim.reset(7, at, gems); const tape = new Tape(S, 7, at, gems), bot = bots[S.id]({ ...skill(k), seed }), r = dice(seed), marks = []; let next = 5;
  for (let t = 0; t < secs && !sim.over;) { const dt = RATES[rate](r), q = bot(sim, dt), f = q.dash && r() < .5; tape.frame(sim, dt, { ...q, dash: q.dash && !f, flick: f ? { x: r() * 2 - 1, y: -r() } : null, assist: seed % 2 > 0 }); t += dt; sim.events.length = 0; if (sim.t >= next) { marks.push([tape.steps, proof(sim)]); next += 5; } }
  return { sim, run: tape.end(sim), marks, tape };
}
/** Play the tape on `sim`. Says where it first came out different. */
function again(run, sim, marks = []) { const R = new Reel(run); R.start(sim); let m = 0; while (!R.over) { R.next(sim); sim.events.length = 0; if (marks[m]?.[0] === R.done) { if (marks[m][1] !== proof(sim)) return { ok: false, at: sim.t, R }; m++; } } return { ok: R.honest(sim) && m === marks.length, at: sim.t, R }; }
const used = S => { const s = new Sim(kinds, 7, S); ride(S, { sim: s, seed: 9, secs: 24, at: S.parts[3][1], gems: S.parts[3][2] }); return s; };
/** A browser that is wrong in the last digit, all through. */
function bent(f) { const was = {}; for (const n of ['sin', 'cos', 'tan', 'atan2', 'acos', 'asin', 'atan', 'exp', 'pow', 'hypot', 'log', 'cbrt']) { was[n] = Math[n]; Math[n] = (...a) => was[n](...a) * (1 + 4e-16); } try { return f(); } finally { Object.assign(Math, was); } }

const RULES = ['exact', 'vec', 'volume', 'bodies', 'steel', 'foes', 'giant', 'palm', 'disc', 'sim', 'sea', 'road', 'season1', 'season2', 'season3', 'tune'], code = f => fs.readFileSync(path.join(JS, f + '.js'), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
let extra = '';
const checks = {};
for (const S of ALL) for (const rate of Object.keys(RATES)) checks[`${S.id}: a run at ${rate} frames comes out the same on a machine that has been used`] = () => { const a = ride(S, { rate, secs: 60 }), b = again(a.run, used(S), a.marks); return [!!a.run && b.ok && a.marks.length >= 2, `${a.run.t} s, ${a.run.over || 'stopped'}`]; };
for (const S of ALL) checks[`${S.id}: practice too, from the middle of the season`] = () => { const [, at, gems] = S.parts[S.parts.length - 2], a = ride(S, { at, gems, secs: 40, k: .95 }), b = again(a.run, used(S), a.marks); return [b.ok && a.run.at === at, `from ${at} s, ${a.run.t} s long`]; };
for (const S of ALL) checks[`${S.id}: a browser that is wrong in the last digit plays the same run`] = () => { const a = ride(S, { secs: 60, seed: 3 }), b = bent(() => again(a.run, new Sim(kinds, 7, S), a.marks)); return [b.ok, b.ok ? `${a.run.t} s` : `apart after ${b.at.toFixed(1)} s`]; };
Object.assign(checks, {
  'the rules use no function that a browser may answer differently': () => { const bad = RULES.flatMap(f => (code(f) + (f === 'sim' ? extra : '')).match(/Math\.(?:sin|cos|tan|atan2?|acos|asin|exp|expm1|pow|hypot|log\w*|cbrt|sinh|cosh|tanh|random|fround)\b|\*\*|Date\b|performance\b/g)?.map(m => f + ' ' + m) || []); return [!bad.length, bad.slice(0, 4).join(', ')]; },
  'as text it is small, and comes back the same': async () => { const a = ride(S1, { secs: 60, k: .95 }), o = JSON.parse(JSON.stringify(await pack(a.run))), r = await unpackRun(o), per = o.b.length / a.run.t * 60; return [per < 15e3 && sound(o, ALL) && again(r, new Sim(kinds, 7, S1)).ok, `${(per / 1000).toFixed(1)} KB a minute`]; },
  'a time that the run does not reach is found out': async () => { const a = ride(S1, { secs: 40 }), lie = { ...a.run, end: a.run.end.replace(/^\d+/, n => +n + 500) }, b = a.run.b.slice(); b[Math.floor(b.length * .5)] ^= 1; return [again(a.run, new Sim(kinds, 7, S1)).ok && !again(lie, new Sim(kinds, 7, S1)).ok && !again({ ...a.run, b }, new Sim(kinds, 7, S1)).ok && !again({ ...a.run, t: a.run.t + 5 }, new Sim(kinds, 7, S1)).ok && !again({ ...a.run, flow: .99 }, new Sim(kinds, 7, S1)).ok && !again({ ...a.run, over: 'done' }, new Sim(kinds, 7, S1)).ok]; },
  'a stranger\'s text is looked at before it is played': async () => { const o = await pack(ride(S1, { secs: 8 }).run), no = [null, {}, { ...o, s: 'moon' }, { ...o, r: 99 }, { ...o, v: 7 }, { ...o, b: 5 }, { ...o, b: 'A'.repeat(7e5) }, { ...o, t: 900 }, { ...o, t: '12' }, { ...o, flow: 3 }, { ...o, seed: null }]; return [sound(o, ALL) && no.every(x => !sound(x, ALL)), no.map(x => +sound(x, ALL)).join('')]; },
  'no step is longer than the rules were tuned for, and no time is lost': () => { const s = new Sim(kinds, 7, S1), T = new Tape(S1), seen = []; const f = s.step; s.step = function (dt, q) { seen.push(dt); f.call(this, dt, q); }; let sum = 0; for (const dt of [1 / 60, 1 / 60, .0171, .05, .008, .0333, 1e-5, .05]) { T.frame(s, dt, { yaw: 0, pitch: 0 }); sum += dt; } return [Math.max(...seen) <= LONGEST / TICK && Math.min(...seen) > .004 && Math.abs(s.t - sum) < 2e-4, `${seen.length} steps, ${(Math.min(...seen) * 1000).toFixed(1)}-${(Math.max(...seen) * 1000).toFixed(1)} ms`]; },
  'a press is played once however long the frame was': () => { const s = new Sim(kinds, 7, S1), T = new Tape(S1), got = []; s.step = (dt, q) => got.push(+q.jump + 2 * q.dash + (q.flick ? 4 : 0)); T.frame(s, .05, { yaw: 0, pitch: 0, jump: true, dash: true, flick: { x: 1, y: 0 } }); return [got.length === 3 && got[0] === 7 && got[1] === 0 && got[2] === 0, got.join()]; },
  'a run that was not played through the tape is not kept': () => { const a = ride(S1, { secs: 4 }); a.sim.step(1 / 60, { yaw: 0, pitch: 0 }); return [a.run && a.tape.end(a.sim) === null]; },
  'flow over the whole run tells two equal times apart': () => { const f = k => { const s = new Sim(kinds, 7, S1); for (let i = 0; i < 600; i++) { if (i < 300 * k) s.flow = 1; s.p.mercy = 9; s.step(1 / 60, { yaw: 0, pitch: 0 }); } return mean(s); }, a = f(0), b = f(1), c = f(2); return [a < b && b < c && c <= 1, [a, b, c].join(' < ')]; },
});
const P = Sim.prototype, swap = (o, k, v) => () => { const w = o[k]; o[k] = v; return () => { o[k] = w; }; }, breaks = {};
const loose = () => { const f = P.reset; P.reset = function (s, ...a) { const d = Math.random() * 1e-9; f.call(this, s, ...a); this.p.feet.x += d + 1e-7; this.dirtyRuns = (this.dirtyRuns || 0) + 1; this.p.feet.z += this.dirtyRuns * 1e-3; }; return () => { P.reset = f; }; };
for (const n in checks) breaks[n] = loose;
const engine = () => { const f = P._player; P._player = function (dt, i) { f.call(this, dt, i); this.p.feet.x += (Math.sin(this.t) - sin(this.t)) * 1e12; }; return () => { P._player = f; }; };
for (const S of ALL) breaks[`${S.id}: a browser that is wrong in the last digit plays the same run`] = engine;
Object.assign(breaks, {
  'the rules use no function that a browser may answer differently': () => { extra = 'Math.sin(1)'; return () => { extra = ''; }; }, 'as text it is small, and comes back the same': swap(globalThis, 'CompressionStream', undefined), 'a time that the run does not reach is found out': swap(Reel.prototype, 'honest', () => true), 'a stranger\'s text is looked at before it is played': swap(Number, 'isFinite', () => true),
  'no step is longer than the rules were tuned for, and no time is lost': () => { const f = Tape.prototype.frame; Tape.prototype.frame = function (s, dt, q) { this.step(s, Math.round(dt * TICK), q); }; return () => { Tape.prototype.frame = f; }; }, 'a press is played once however long the frame was': () => { const f = Tape.prototype.frame; Tape.prototype.frame = function (s, dt, q) { for (let i = 0; i < 3; i++) this.step(s, 166, q); }; return () => { Tape.prototype.frame = f; }; },
  'a run that was not played through the tape is not kept': swap(Math, 'abs', () => 0), 'flow over the whole run tells two equal times apart': () => { const f = P.step; P.step = function (dt, i) { const w = this.flowSum; f.call(this, dt, i); this.flowSum = w; }; return () => { P.step = f; }; },
});
const args = process.argv.slice(2), prove = args.includes('--prove'), only = args.find(a => !a.startsWith('--')), [part, parts] = (args.find(a => a.startsWith('--part='))?.slice(7) || '0/1').split('/').map(Number), t0 = Date.now(); let bad = 0;
for (const [i, [name, fn]] of Object.entries(checks).entries()) {
  if (only && !name.includes(only) || i % parts !== part) continue; const undo = prove ? breaks[name]() : null; let ok, note; try { [ok, note] = await fn(); } catch (e) { ok = false; note = e.message; } finally { undo?.(); }
  if (prove) ok = !ok; if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', prove ? 'goes red without its feature: ' + name : name, note ? `(${note})` : '');
}
console.log(bad ? `${bad} failed` : 'all good', ((Date.now() - t0) / 1000).toFixed(1) + ' s'); process.exit(bad ? 1 : 0);
