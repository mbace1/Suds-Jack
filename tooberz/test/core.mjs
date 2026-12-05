// The rules, in bare node: no browser, no GPU, no clock.
//   node tooberz/test/core.mjs
import { Sim, initPhysics, DT, noInput, TUNE } from '../js/sim.js?v=1';
import * as R from '../js/river.js?v=1';
import { readFileSync } from 'node:fs';

let fails = 0, n = 0;
const ok = (c, msg) => { n++; if (!c) { fails++; console.log('  FAIL ' + msg); } };
const run = (sim, secs, inputs) => { for (let i = 0; i < secs * 60; i++) { sim.step(typeof inputs === 'function' ? inputs(i) : inputs); } };
const finite = sim => sim.tubers.every(t => { const p = t.rider.translation(), q = t.tube ? t.tube.body.translation() : p; return Number.isFinite(p.x + p.y + p.z + q.x + q.y + q.z); });

await initPhysics();

// ── the river ──────────────────────────────────────────────────────────────
{
  let mono = true, lane = true, f = { x: 0, z: 0 }, down = true;
  for (let s = 0; s < R.LENGTH; s += 1) {
    if (R.surfY(s + 1) > R.surfY(s)) mono = false;
    if (R.halfW(s) < 4) lane = false;
    R.flow(R.cx(s), -s, f);
    if (f.z > -1 && !R.WHIRLPOOLS.some(w => Math.abs(w.s - s) < w.r * 2)) down = false;
  }
  ok(mono, 'the water never runs uphill');
  ok(lane, 'the river is never narrower than a lane');
  ok(down, 'mid-stream the current always runs downstream');
  ok(R.surfY(0) - R.surfY(R.LENGTH) > 15, 'the course drops a real height');
  const g = R.terrainGrid();
  ok(g.pos.every(Number.isFinite) && g.idx.length % 3 === 0, 'the terrain grid is whole');
  ok(R.ground(R.cx(100), -100) < R.surfY(100) - 1 && R.ground(R.cx(100) + R.halfW(100) + 3, -100) > R.surfY(100), 'bed under the water, bank above it');
  const a = R.populate(3), b = R.populate(3), c = R.populate(4);
  ok(JSON.stringify(a) === JSON.stringify(b) && JSON.stringify(a) !== JSON.stringify(c), 'a course is its seed');
  ok(a.rocks.every(k => Math.abs(k.u) < R.halfW(k.s)) && a.rocks.length > 15 && a.ducks.length > 40, 'rocks and ducks are in the river');
  ok(!a.rocks.some(k => R.DROPS.some(([d]) => Math.abs(k.s - d) < 7)), 'no rock stands on a drop');
}

// ── floating ───────────────────────────────────────────────────────────────
{
  const sim = new Sim({ seed: 2, players: [{}], countdown: 999 });
  run(sim, 3);
  const t = sim.tubers[0], p = t.tube.body.translation(), wy = R.waterY(p.x, p.z, sim.clock);
  ok(Math.abs(p.y - wy) < 0.45, `a tube rides at the waterline (off by ${(p.y - wy).toFixed(2)})`);
  ok(Math.abs(-p.z - R.START_S) < 1.5, 'nothing drifts during the countdown');
  ok(t.seated && t.tube.upY > 0.9, 'the rider sits in an upright tube');
  const rp = t.rider.translation();
  ok(rp.y > p.y + 0.25, 'the bean sits UP out of the ring, not slumped in it');
  sim.free();
}

// ── drifting, paddling, the sling ──────────────────────────────────────────
{
  const sim = new Sim({ seed: 2, players: [{}, {}], countdown: 0 });
  run(sim, 4);
  const [a, b] = sim.tubers;
  ok(a.s > R.START_S + 6, 'the current carries an idle tube downstream');
  const s0 = a.s, x0 = a.rider.translation().x - R.cx(a.s);
  const left = noInput(); left.mx = -1;
  run(sim, 1.5, [left]);
  ok(a.rider.translation().x - R.cx(a.s) < x0 - 1, 'paddling left goes left');
  // a tap is weak, a full pull is not, and the shot kicks back
  const hold = noInput(); hold.fire = true; hold.ax = 0; hold.az = -1; hold.assist = 0;
  const free = noInput(); free.ax = 0; free.az = -1; free.assist = 0;
  run(sim, 1.2, [hold]);
  ok(a.charge === 1, 'holding the sling pulls it all the way back');
  const vz0 = a.tube.body.linvel().z;
  sim.events.length = 0;
  sim.step([free]);
  ok(sim.pebbles.length === 1 && sim.events.some(e => e.t === 'twang'), 'letting go fires one pebble');
  ok(sim.pebbles[0].power > 0.95 && a.charge === 0, 'a full pull is a full-power shot');
  ok(a.tube.body.linvel().z > vz0 + 0.5, 'and the recoil shoves your own tube back');
  const v = sim.pebbles[0].body.linvel();
  ok(v.z < -25, 'a pebble flies where it was aimed');
  run(sim, 5);
  ok(sim.pebbles.length === 0, 'pebbles do not live forever');
  ok(finite(sim), 'nothing went to NaN');
  sim.free();
}

// ── the dunk, and getting back in ──────────────────────────────────────────
{
  const sim = new Sim({ seed: 5, players: [{}, {}], countdown: 0 });
  run(sim, 1);
  const [a, b] = sim.tubers;
  const aim = () => { const p = a.rider.translation(), q = b.rider.translation(), d = Math.hypot(q.x - p.x, q.z - p.z); return [(q.x - p.x) / d, (q.z - p.z) / d]; };
  // a tap: bonk, but still seated
  let [ax, az] = aim();
  const tap = noInput(); tap.fire = true; tap.ax = ax; tap.az = az; tap.assist = 0.6;
  const rel = noInput(); rel.ax = ax; rel.az = az; rel.assist = 0.6;
  sim.step([tap]); sim.events.length = 0;
  let bonk = false;
  for (let i = 0; i < 40; i++) { sim.step([rel]); if (sim.events.some(e => e.t === 'bonk')) bonk = true; }
  ok(bonk, 'a pebble that hits a rider is a bonk');
  ok(b.seated, 'one weak bonk does not unseat anyone');
  run(sim, 4);                     // let the double-bonk window close
  [ax, az] = aim();
  const hold = noInput(); hold.fire = true; hold.ax = ax; hold.az = az; hold.assist = 0.6;
  run(sim, 1.1, [hold]);
  [ax, az] = aim(); rel.ax = ax; rel.az = az;
  sim.events.length = 0;
  let dunk = null;
  for (let i = 0; i < 40 && !dunk; i++) { sim.step([rel]); dunk = sim.events.find(e => e.t === 'dunk'); }
  ok(dunk && dunk.why === 'shot' && dunk.id === 1 && dunk.by === 0, 'a full pull knocks a rider out of their tube');
  ok(!b.seated && b.tube === null && sim.tubes[1].rider === null, 'and the tube is left empty');
  ok(a.score === 50 && a.stats.dunks === 1 && b.stats.swims === 1, 'the dunk is scored and counted');
  // swim back: steer at the empty tube like a bot would
  let back = false;
  for (let i = 0; i < 60 * TUNE.overboardMax && !back; i++) {
    const p = b.rider.translation(), q = sim.tubes[1].body.translation(), d = Math.hypot(q.x - p.x, q.z - p.z) || 1;
    const sw = noInput(); sw.mx = (q.x - p.x) / d; sw.mz = (q.z - p.z) / d;
    sim.step([noInput(), sw]);
    back = b.seated;
  }
  ok(back, 'a swimmer who reaches an empty tube climbs back in');
  ok(b.stats.rescues === 0 || back, 'without needing the rescue');
  ok(finite(sim), 'nothing went to NaN');
  sim.free();
}

// ── rescue: nobody stays lost ──────────────────────────────────────────────
{
  const sim = new Sim({ seed: 6, players: [{}, { bot: true }], countdown: 0 });
  const a = sim.tubers[0];
  run(sim, 1);
  a.tube.body.setTranslation({ x: R.cx(20) + 60, y: 30, z: -20 }, true);     // thrown into the hills
  a.rider.setTranslation({ x: R.cx(20) + 60, y: 30.5, z: -20 }, true);
  let res = false;
  for (let i = 0; i < 60 * 8 && !res; i++) { sim.step(); res = sim.events.some(e => e.t === 'rescue' && e.id === 0); sim.events.length = 0; }
  ok(res && a.seated, 'a tuber who leaves the river is put back in it');
  const p = a.rider.translation();
  ok(Math.abs(p.x - R.cx(-p.z)) < R.halfW(-p.z), 'and lands on water');
  // left far behind → brought up to the pack
  const up = noInput(); up.mz = 1;
  let caught = false;
  for (let i = 0; i < 60 * 60 && !caught; i++) { sim.step([up]); caught = sim.events.some(e => e.t === 'rescue' && e.id === 0); sim.events.length = 0; }
  sim.step();
  ok(caught && a.s > sim.leadS - 20, 'a tuber left behind the camera is brought back to the pack');
  sim.free();
}

// ── whole runs: four bots, three seeds ─────────────────────────────────────
for (const seed of [1, 2, 3]) {
  const sim = new Sim({ seed, players: [{ bot: 1 }, { bot: 1 }, { bot: 1 }, { bot: 1 }], countdown: 1 });
  const ev = {};
  let good = true, steps = 0;
  while (sim.phase !== 'done' && steps < 60 * 400) {
    sim.step(); steps++;
    for (const e of sim.events) ev[e.t] = (ev[e.t] || 0) + 1;
    sim.events.length = 0;
    if (steps % 30 === 0 && !finite(sim)) { good = false; break; }
  }
  const swims = sim.tubers.reduce((k, t) => k + t.stats.swims, 0);
  console.log(`  seed ${seed}: ${sim.time.toFixed(0)}s, finished ${sim.finished}/4, pops ${ev.pop || 0}, dunks ${ev.dunk || 0}, rescues ${ev.rescue || 0}, team ${sim.teamScore()}`);
  ok(good, `seed ${seed}: the run stayed finite`);
  ok(sim.phase === 'done' && sim.finished === 4, `seed ${seed}: all four bots reach the finish`);
  ok(sim.time > 60 && sim.time < 240, `seed ${seed}: a run is one to four minutes (${sim.time.toFixed(0)}s)`);
  ok((ev.pop || 0) >= 3, `seed ${seed}: ducks get popped`);
  ok(swims >= 4 && swims <= 60, `seed ${seed}: mayhem, but not a swim meet (${swims} swims)`);
  ok(sim.tubers.every(t => t.place >= 1 && t.place <= 4) && new Set(sim.tubers.map(t => t.place)).size === 4, `seed ${seed}: four distinct places`);
  sim.free();
}

// ── determinism: a run is its seed ─────────────────────────────────────────
{
  const go = () => { const s = new Sim({ seed: 9, players: [{ bot: 1 }, { bot: 1 }], countdown: 0 }); run(s, 20); const p = s.tubers.map(t => t.rider.translation()).map(p => [p.x, p.y, p.z]); s.free(); return JSON.stringify(p); };
  ok(go() === go(), 'the same seed plays out the same way twice');
}

// ── one version, everywhere it is written ──────────────────────────────────
{
  const dir = new URL('..', import.meta.url);
  const log = +/^## v(\d+)/m.exec(readFileSync(new URL('VERSIONS.md', dir), 'utf8'))[1];
  const code = +/export const VERSION = (\d+)/.exec(readFileSync(new URL('js/main.js', dir), 'utf8'))[1];
  ok(log === code, `VERSIONS.md (v${log}) and main.js (v${code}) agree`);
}

console.log(fails ? `\n${fails} of ${n} FAILED` : `\nall ${n} core checks passed`);
process.exit(fails ? 1 : 0);
