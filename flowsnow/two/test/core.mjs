// Flowsnow 2.0's slice, in bare node:  node flowsnow/two/test/core.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { terrain, height, normal, bend, lineOf, hollows, ridgeHollows, deepHollows, ROLL, LIP, trees, houses, RUN } from '../js/mountain.js?v=1';
import { createRide, stepRide } from '../js/ride.js?v=1';
import { Lanterns, CARRY, pane } from '../js/lanterns.js?v=1';
import { Deform, N, CELL } from '../js/deform.js?v=1';
import { Pilot } from './pilot.mjs';

let pass = 0, fail = 0;
const ok = (n, c, d = '') => { c ? pass++ : fail++; console.log(`  ${c ? 'ok  ' : 'FAIL'} ${n}${c && !d ? '' : ' → ' + d}`); };
function ride(way, opt = {}, dt = 1 / 120) {
  terrain.way = way; const s = createRide(terrain, lineOf(0), 0), L = new Lanterns(), p = new Pilot(way, opt); s.vz = -8; s.vy = -2.5; let big = 0;
  for (let n = 0; n < 90 / dt && !s.home; n++) {
    const c = p.read(s, L, dt); if (opt.steer === false) c.lean = Math.max(-0.2, Math.min(0.2, (Math.atan2(lineOf(-s.z + 24, way) - s.x, 24) - s.yaw) * 0.6));
    stepRide(s, c, dt, terrain); L.step(s); if (!s.grounded && -s.z > LIP) big = Math.max(big, s.air);
  }
  return { t: s.time, home: s.home, falls: s.tumbles, big, taken: L.taken, pumped: s.pumped, L, s };
}

// ---- the ground ----
{
  let worst = 0; for (let k = 0; k < 400; k++) { const x = lineOf(k * 1.5) + (k % 9 - 4) * 6, z = -k * 1.5, e = 0.01, n = normal(x, z), gx = (height(x + e, z) - height(x - e, z)) / (2 * e), gz = (height(x, z + e) - height(x, z - e)) / (2 * e); worst = Math.max(worst, Math.abs(-n[0] / n[1] - gx), Math.abs(-n[2] / n[1] - gz)); }
  ok('the slope it reports is the slope it has', worst < 1e-3, worst.toExponential(1));
  ok('a hollow bends up and a crest bends down', hollows.every(d => bend(lineOf(d), -d, 0, -1) > 0.03 && bend(lineOf(d + ROLL / 2), -(d + ROLL / 2), 0, -1) < -0.02));
  ok('both sides of the fork have a rhythm of their own', ridgeHollows.every(d => bend(lineOf(d, 'right'), -d, 0, -1) > 0.02) && deepHollows.every(d => bend(lineOf(d, 'left'), -d, 0, -1) > 0.012));
  ok('nothing stands on a line you ride', trees.every(t => ['left', 'right'].every(w => Math.abs(t.x - lineOf(-t.z, w)) > 7)));
}

// ---- the pump: this is what the slice is for ----
const none = {}, good = {};
for (const way of ['right', 'left']) {
  none[way] = ride(way, { hands: 'none', steer: false }); good[way] = ride(way);
  const hold = ride(way, { hands: 'hold', steer: false }), wrong = ride(way, { hands: 'wrong', steer: false });
  ok(`${way}: anybody gets to the village, whatever their hands do`, [none[way], good[way], hold, wrong].every(r => r.home && r.falls === 0), [none[way], good[way], hold, wrong].map(r => `${r.t.toFixed(1)}s/${r.falls}`).join(' '));
  ok(`${way}: good hands beat no hands`, good[way].t < none[way].t - 1.8, `${good[way].t.toFixed(1)} s against ${none[way].t.toFixed(1)}`);
  ok(`${way}: leaning on the button is worth nothing`, hold.t > none[way].t - 0.5 && wrong.t > none[way].t - 0.5, `hold ${hold.t.toFixed(1)}, wrong way round ${wrong.t.toFixed(1)}`);
  // a thumb is not a metronome: a third of a second either side of right still pays
  const late = [-0.3, -0.2, -0.1, 0].map(h => ride(way, { hands: h, steer: false }).t);
  ok(`${way}: and the window is wide enough for a thumb`, late.every(t => t < none[way].t - 0.9), late.map(t => t.toFixed(1)).join(' '));
}
ok('neither way down is the right answer', Math.abs(good.left.t - good.right.t) < 5, `${good.left.t.toFixed(1)} s deep, ${good.right.t.toFixed(1)} on the ridge`);
ok('the jump is a real one', none.right.big > 2 && good.right.big > none.right.big + 0.2, `${none.right.big.toFixed(2)} s hands off, ${good.right.big.toFixed(2)} pressed through the lip`);
{
  const stuck = []; for (let d = 6; d < 590; d += 13) for (const off of [-24, -12, 0, 12, 24]) { const x = lineOf(d) + off, s = createRide(terrain, x, -d); s.vz = 0; s.yaw = off > 0 ? 1.4 : -1.4; for (let n = 0; n < 360; n++) stepRide(s, { lean: 0 }, 1 / 30, terrain); if (-s.z - d < 8) stuck.push(`${d}/${off}`); }
  ok('stood still anywhere, a rider gets going again', !stuck.length, stuck.slice(0, 6).join(' '));
}

// ---- the lanterns ----
{
  const L = new Lanterns();
  ok('one way down can bring exactly one lantern for every window', ['left', 'right'].every(w => L.all.filter(l => !l.way || l.way === w).length === CARRY) && houses.length * 4 === CARRY);
  ok('a rider who looks ahead brings most of them', good.right.taken >= 26 && good.left.taken >= 26, `${good.right.taken} and ${good.left.taken}`);
  // the ridge asks for timing and the deep line for steering, so it is the deep line that notices
  ok('and the deep line keeps its lanterns from a rider who does nothing', none.right.taken < good.right.taken && none.left.taken < good.left.taken - 4, `${none.right.taken} and ${none.left.taken}`);
  const G = good.right.L, n = G.tail.length; let rung = 0; for (let k = 0; k < 2000 && G.bringHome(1 / 60, { window: () => rung++ }); k++);
  ok('every lantern carried lights one window', rung === n && G.lit.reduce((a, b) => a + b) === n && n === good.right.taken, `${n} carried, ${rung} lit`);
  const F = ride('left').L, m = F.tail.length; F.drop(2); ok('a fall costs two, not the run', F.tail.length === m - 2 && F.lost === 2);
  ok('no window hangs in the ground', Array.from({ length: CARRY }, (_, i) => pane(i)).every(w => w.y - 0.45 > height(w.x, w.z)));
}

// ---- the snow ----
{
  const d = new Deform(); d.follow(0, 0); d.all = false; d.sweep(0, 0, 0, -3, 0.16, 0.3, 0.2, 1);
  ok('a carve digs where the board went', Math.abs(d.at(0, -1.5) + 0.3) < 0.02, d.at(0, -1.5).toFixed(3));
  const bank = (sd) => { let m = 0; for (let z = -2.6; z < -0.4; z += 0.1) m = Math.max(m, d.at(sd * 0.46, z)); return m; };
  ok('and throws the snow to the outside of the turn', bank(1) > 0.08 && bank(1) > bank(-1) * 2, `${bank(1).toFixed(3)} against ${bank(-1).toFixed(3)}`);
  const was = d.at(0, -1.5); d.sweep(0, 0, 0, -3, 0.16, 0.3, 0.2, 1); ok('riding your own groove does not dig a hole', Math.abs(d.at(0, -1.5) - was) < 1e-6);
  ok('it only sends what changed', d.dirty.every(([i, j, w, h]) => i >= 0 && j >= 0 && i + w <= N && j + h <= N) && d.dirty.reduce((a, [, , w, h]) => a + w * h, 0) < N * N * 0.08, `${d.dirty.reduce((a, [, , w, h]) => a + w * h, 0)} of ${N * N} cells`);
  d.follow(0, -N * CELL * 0.8); ok('and ground that comes round again comes back clean', d.d.every(v => v === 0) || Math.abs(d.at(0, -1.5)) < 1e-9 , String(d.at(0, -1.5)));
}

// ---- it ships as one thing ----
{
  const dir = new URL('../js/', import.meta.url), asked = {};
  for (const f of readdirSync(dir)) for (const m of readFileSync(new URL(f, dir), 'utf8').matchAll(/from '(\.[^']+?)(\?v=(\d+))?'/g)) (asked[m[1].split('/').pop()] ??= new Set()).add(m[3] ?? 'none');
  // what it borrows from the game above must be asked for by the number the game uses
  for (const f of readdirSync(new URL('../../js/', import.meta.url))) for (const m of readFileSync(new URL('../../js/' + f, import.meta.url), 'utf8').matchAll(/from '\.\/([^']+?)\?v=(\d+)'/g)) if (asked[m[1]]) asked[m[1]].add(m[2]);
  const bad = Object.entries(asked).filter(([, v]) => v.size !== 1 || v.has('none')); ok('one cache token per module', !bad.length, bad.map(([k, v]) => `${k}: ${[...v]}`).join(', '));
  const hub = readFileSync(new URL('../../../hub/games.js', import.meta.url), 'utf8') + readFileSync(new URL('../../index.html', import.meta.url), 'utf8') + readFileSync(new URL('../../js/main.js', import.meta.url), 'utf8');
  ok('and nothing the public sees links to it', !hub.includes('flowsnow/two') && !hub.includes('two/index') && !hub.includes('"two/'));
}
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
