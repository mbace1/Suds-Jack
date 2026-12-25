// node two/test/sim.mjs : the slice's promises, played by bots through the player's own inputs.
// node two/test/sim.mjs --prove : breaks each feature in turn and expects its check to go red.
import { play, kinds } from './bots.mjs';
import { Sim, T, lookDir } from '../js/sim.js';

const N = 10, runs = (o, n = N) => Array.from({ length: n }, (_, i) => play(o, i + 1)), sum = (R, k) => R.reduce((a, r) => a + r.s.stats[k], 0), has = (R, e) => R.reduce((a, r) => a + r.log.filter(x => x.type === e).length, 0), done = R => R.filter(r => r.s.over === 'done').length;
const flat = { yaw: 0, pitch: 0, move: { x: 0, y: 0 }, fire: false, jump: false, dash: false };
/** One big one, face to face, and nothing else coming. */
function duel(z = -4) { const s = new Sim(kinds, 5); s.nextSkull = s.nextBrute = 1e9; s.step(1 / 60, flat); s.nextBrute = 0; s.step(1 / 60, flat); s.nextBrute = 1e9; const b = s.brutes[0]; b.p.x = 0; b.p.y = 3.4; b.p.z = z; b.at = { ...b.p }; b.clock = 1e9; b.born = 9; return { s, b }; }
const aim = (s, q) => { const e = s.eye, x = q.x - e.x, y = q.y - e.y, z = q.z - e.z; return { yaw: Math.atan2(-x, -z), pitch: Math.atan2(y, Math.hypot(x, z)) }; };

const checks = {
  'shots dig: solid cells are gone where you aimed': () => { const { s, b } = duel(); const V = s.slots[b.slot].V, was = V.solidCount(); for (let i = 0; i < 30; i++) s.step(1 / 60, { ...flat, ...aim(s, b.p), fire: true }); return [V.solidCount() < was - 200, `${was} -> ${V.solidCount()}`]; },
  'steady fire opens a hole in 0.6 to 4 seconds': () => { const { s, b } = duel(); let t = 0; while (!b.hole && t < 6) { s.step(1 / 60, { ...flat, ...aim(s, b.p), fire: true }); t += 1 / 60; } return [!!b.hole && t > .6 && t < 4, `${t.toFixed(2)} s`]; },
  'a dash at an open hole goes through and splits it': () => { const { s, b } = duel(); let t = 0; while (!b.hole && t < 6) { s.step(1 / 60, { ...flat, ...aim(s, b.p), fire: true }); t += 1 / 60; } if (!b.hole) return [false, 'never opened']; const z = s.p.feet.z; s.step(1 / 60, { ...flat, ...aim(s, b.p), dash: true }); for (let i = 0; i < 60; i++) s.step(1 / 60, { ...flat, ...aim(s, { x: 0, y: 2, z: -30 }) }); return [s.stats.holes === 1 && s.pieces.length === 2 && s.p.feet.z < z - 9 && s.p.hits === T.hits, `holes ${s.stats.holes}, moved ${(z - s.p.feet.z).toFixed(1)}, hits ${s.p.hits}`]; },
  'a dash at a closed one is a hit': () => { const { s, b } = duel(1); for (let i = 0; i < 40 && s.p.hits === T.hits; i++) s.step(1 / 60, { ...flat, ...aim(s, b.p), move: { x: 0, y: 1 }, dash: i % 20 === 0 }); return [s.p.hits < T.hits && s.stats.holes === 0, `hits ${s.p.hits}`]; },
  'a hole you leave alone heals': () => { const { s, b } = duel(-7); let t = 0; while (!b.hole && t < 6) { s.step(1 / 60, { ...flat, ...aim(s, b.p), fire: true }); t += 1 / 60; } const V = s.slots[b.slot].V, low = V.solidCount(); s.p.mercy = 1e9; for (let i = 0; i < 60 * 9; i++) { b.clock = 1e9; s.step(1 / 60, flat); } return [!b.hole && V.solidCount() > low, `${low} -> ${V.solidCount()}`]; },
  'a dive from the air throws the skulls up': () => { const s = new Sim(kinds, 5); s.nextSkull = s.nextBrute = 1e9; s.step(1 / 60, { ...flat, jump: true }); for (let i = 0; i < 14; i++) s.step(1 / 60, flat); s._skullAt({ x: 2, y: 1.2, z: 4 }); for (let i = 0; i < 30 && !s.stats.slams; i++) s.step(1 / 60, { ...flat, pitch: -1.1, dash: i === 0 }); return [s.stats.slams === 1 && s.stats.thrown >= 1, `slams ${s.stats.slams}, thrown ${s.stats.thrown}`]; },
  'three hits end it, and a hit gives a moment of mercy': () => { const R = runs({ move: false, shoot: false, dash: false }, 6); return [R.every(r => r.s.over === 'dead' && r.log.filter(e => e.type === 'hurt').length === T.hits) && R.every(r => { const h = r.log.filter(e => e.type === 'hurt').map(e => e.t); return h.every((t, i) => !i || t - h[i - 1] >= 1.3); }), `${R.map(r => r.s.t.toFixed(1)).join(' ')} s`]; },
  'standing still never lasts the minute, even shooting': () => { const R = runs({ move: false, dash: false }, 40); return [done(R) === 0, `${done(R)} of 40`]; },
  'a sharp player lasts it, and mostly by flying holes': () => { const R = runs({ err: .015, turn: 9, react: .12 }); return [done(R) >= N * .6 && sum(R, 'holes') >= N * 8, `${done(R)} of ${N}, ${sum(R, 'holes') / N} holes each`]; },
  'without the dash nobody lasts it': () => { const R = runs({ dash: false, err: .015, turn: 9, react: .12 }); return [done(R) === 0, `${done(R)} of ${N}`]; },
  'the same seed is the same run': () => { const f = () => { const r = play({}, 9); return JSON.stringify([r.s.t, r.s.stats, r.s.p.feet, r.log.length]); }; return [f() === f(), '']; },
  'nothing leaves the disc or turns into NaN': () => { let bad = 0; for (let i = 1; i <= 6; i++) play({}, i, 61, s => { const f = s.p.feet; if (!(Math.hypot(f.x, f.z) < 13.2) && !s.p.thread || !Number.isFinite(f.x + f.y + f.z)) bad++; }); return [bad === 0, `${bad} frames`]; },
};

const breaks = {
  'shots dig: solid cells are gone where you aimed': () => { const f = T.gun.bite; T.gun.bite = 0; return () => { T.gun.bite = f; }; },
  'steady fire opens a hole in 0.6 to 4 seconds': () => { const f = T.gun.bite; T.gun.bite = .02; return () => { T.gun.bite = f; }; },
  'a dash at an open hole goes through and splits it': () => { const f = T.thread.reach; T.thread.reach = 0; return () => { T.thread.reach = f; }; },
  'a dash at a closed one is a hit': () => { const f = Sim.prototype._hurt; if (!f) throw new Error('no _hurt'); Sim.prototype._hurt = () => {}; return () => { Sim.prototype._hurt = f; }; },
  'a hole you leave alone heals': () => { const f = T.brute.open; T.brute.open = 1e9; return () => { T.brute.open = f; }; },
  'a dive from the air throws the skulls up': () => { const f = T.slam.pitch; T.slam.pitch = -9; return () => { T.slam.pitch = f; }; },
  'three hits end it, and a hit gives a moment of mercy': () => { const f = T.mercy; T.mercy = .1; return () => { T.mercy = f; }; },
  'a sharp player lasts it, and mostly by flying holes': () => { const f = T.thread.reach; T.thread.reach = 0; return () => { T.thread.reach = f; }; },
  'the same seed is the same run': () => { const f = Sim.prototype.reset; let k = 1; Sim.prototype.reset = function (s) { return f.call(this, s + k++); }; return () => { Sim.prototype.reset = f; }; },
};

const prove = process.argv.includes('--prove'), t0 = Date.now(); let bad = 0;
for (const [name, fn] of Object.entries(checks)) {
  if (prove && !breaks[name]) continue; const undo = prove ? breaks[name]() : null; let ok, note; try { [ok, note] = fn(); } catch (e) { ok = false; note = e.message; } finally { undo?.(); }
  if (prove) ok = !ok; if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', prove ? 'goes red without its feature: ' + name : name, note ? `(${note})` : '');
}
console.log(bad ? `${bad} failed` : 'all good', ((Date.now() - t0) / 1000).toFixed(1) + ' s'); process.exit(bad ? 1 : 0);
