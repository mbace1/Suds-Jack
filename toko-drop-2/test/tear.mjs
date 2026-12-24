#!/usr/bin/env node
// tear.mjs — a killed gel is torn into its own pieces (v189: render/fracture.js, render/tear-sim.js). Bare node.
//   the shapes: every way a body breaks gives closed pieces that add up to the body, with torn faces, held together
//   the motion: the threads all let go, soonest where the shot came in; the pieces part, stay on the floor and inside
//   it, stretch, sink and are gone inside their time; and never more of them than the cap
import { TUNING } from '../js/tuning.js?v=195';
import { fracture, SOLIDS, BREAKS } from '../js/render/fracture.js?v=195';
import { TearSim } from '../js/render/tear-sim.js?v=195';

const T = TUNING.death.tear; let bad = 0, n = 0;
const check = (what, ok, more = '') => { n++; if (!ok) { bad++; console.log(`✘ ${what} ${more}`); } };
const volume = (P) => { let v = 0; const at = (i) => [P.pos[3 * i], P.pos[3 * i + 1], P.pos[3 * i + 2]];
  for (let i = 0; i < P.idx.length; i += 3) { const a = at(P.idx[i]), b = at(P.idx[i + 1]), c = at(P.idx[i + 2]); v += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6; } return v; };
// every edge is shared by exactly two faces, one each way round
const closed = (P) => { const E = new Map(); for (let i = 0; i < P.idx.length; i += 3) for (let k = 0; k < 3; k++) { const a = P.idx[i + k], b = P.idx[i + (k + 1) % 3]; E.set(`${a},${b}`, (E.get(`${a},${b}`) ?? 0) + 1); } for (const [k, c] of E) { const [a, b] = k.split(','); if ((E.get(`${b},${a}`) ?? 0) !== c) return false; } return true; };
for (const fam of Object.keys(SOLIDS)) for (let w = 0; w < BREAKS.length; w++) {
  const F = fracture(fam, w), got = F.pieces.map(volume);
  check(`${fam} ${w}: 2 to 5 pieces, every one closed`, F.pieces.length >= 2 && F.pieces.length <= 5 && F.pieces.every(closed));
  check(`${fam} ${w}: each piece holds the jelly it is counted for`, got.every((v, i) => Math.abs(v - F.pieces[i].vol) < 0.1 * F.pieces[i].vol + 0.03), `${got.map((v) => v.toFixed(2))} for ${F.pieces.map((p) => p.vol.toFixed(2))}`);
  check(`${fam} ${w}: every piece has skin and a torn face`, F.pieces.every((P) => { let a = 0, b = 0; for (const c of P.cut) c > 0.5 ? a++ : b++; return a > 10 && b > 10; }));
  check(`${fam} ${w}: every piece hangs on a thread`, F.pieces.every((_, i) => F.bonds.some(([a, b]) => a === i || b === i)));
}
const spread = (S) => { let m = 0, c = 0; for (let i = 0; i < S.pieces.length; i++) for (let j = 0; j < i; j++) { const a = S.pieces[i].c, b = S.pieces[j].c; m += Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); c++; } return m / c; };   // how far apart, on average
const O = (r, more) => ({ x: 0, z: 0, scale: [r, r, r], yaw: 0, dir: [1, 0], hex: 0xff0000, r, ...more });
let early = 0, late = 0, parted = 0, runs = 0;
for (const [fam, w, r] of [['blob', 0, 0.5], ['cube', 1, 0.75], ['blob', 2, 0.9], ['cube', 3, 1.2]]) for (let go = 0; go < 12; go++) {
  const S = new TearSim(), F = fracture(fam, w); S.add(F, 'k', O(r)); const near0 = spread(S); let ok = true, held = false, gone = -1, stretch = 1, snapT = [];
  for (let i = 0; i < 120; i++) {
    S.step(1 / 60, 10, 8, { x: 3, z: 0 });
    for (const b of S.snaps) snapT.push([b.snap, i / 60]);
    for (const p of S.pieces) { for (const v of p.X) if (!Number.isFinite(v)) ok = false; for (let q = 1; q < 24; q += 3) if (p.X[q] < -1e-6) ok = false; if (Math.abs(p.c[0]) > 10.5) ok = false;
      const d = (P, a, b) => Math.hypot(P[3 * a] - P[3 * b], P[3 * a + 1] - P[3 * b + 1], P[3 * a + 2] - P[3 * b + 2]); stretch = Math.max(stretch, d(p.X, 0, 7) / d(p.rest, 0, 7), d(p.X, 1, 6) / d(p.rest, 1, 6)); }
    if (i === 24) { runs++; if (spread(S) > near0 + 0.25 * r) parted++; }
    if (i / 60 > T.bond.hold[1] * 1.2 + 0.02) held ||= S.bonds.length > 0;
    if (!S.pieces.length) { gone = i / 60; break; }
  }
  snapT.sort((a, b) => a[0] - b[0]); const h = snapT.length >> 1; early += snapT.slice(0, h).reduce((a, b) => a + b[1], 0) / h; late += snapT.slice(-h).reduce((a, b) => a + b[1], 0) / h;
  check(`${fam} ${w}: finite, on the floor and inside it`, ok);
  check(`${fam} ${w}: no thread holds past its time`, !held);
  check(`${fam} ${w}: every thread snaps`, snapT.length === F.bonds.length, `${snapT.length} of ${F.bonds.length}`);
  check(`${fam} ${w}: it stretches, and not to string`, stretch > 1.02 && stretch < 2.2, stretch.toFixed(2));
  check(`${fam} ${w}: gone in its time`, gone > 0 && gone <= T.life[1] * 1.3 + 0.05, `${gone.toFixed(2)} s`);
}
check('the pieces part (not one ball again)', parted >= runs * 0.8, `${parted} of ${runs}`);
check('the side the shot came in at lets go first', early < late, `${early.toFixed(2)} and ${late.toFixed(2)}`);
{
  const S = new TearSim(); for (let i = 0; i < 60; i++) S.add(fracture('cube', 3), 'k', O(0.5, { x: i % 9 })); for (let i = 0; i < 10; i++) S.step(1 / 60, 10, 8);
  check('a swarm at once: the oldest make room', S.pieces.length <= T.max + 5, `${S.pieces.length} of ${T.max}`);
  S.clear(); check('cleared, nothing is left', !S.pieces.length && !S.bonds.length);
}
// v192: the floor that is a shape of its own ends in a drop. Knocked past it, a piece falls and is gone; on it, nothing changes
{ const E = { sdf: (x, z) => Math.hypot(x, z) - 4 }; let fell = 0, runs = 0, up = 0, held = 0, sank = 0;
  for (let go = 0; go < 20; go++) {
    const S = new TearSim(); S.edge = E; S.add(fracture('cube', 1), 'k', { ...O(0.75), x: 3.9 }); const all = [...S.pieces]; runs += all.length; let was = new Map();
    for (let i = 0; i < 240 && S.pieces.length; i++) { S.step(1 / 60, 10, 8); for (const p of S.pieces) { if (p.off && p.c[1] > (was.get(p) ?? 99) + 0.02 && p.c[1] < -0.3) up++; was.set(p, p.c[1]); } }
    fell += all.filter((p) => p.off && p.c[1] < -T.edge.deep).length; if (S.pieces.length) held++;
    const M = new TearSim(); M.edge = E; M.add(fracture('cube', 1), 'k', O(0.75)); for (let i = 0; i < 40; i++) { M.step(1 / 60, 10, 8); for (const p of M.pieces) if (p.c[1] < 0 || p.off) sank++; }
  }
  check('v192: most of what is torn at an edge with the shot going out falls off it', fell / runs > 0.5, `${fell} of ${runs}`);
  check('v192: what falls keeps falling, and is gone', up === 0 && held === 0, `${up} ${held}`);
  check('v192: in the middle of the same floor nothing falls', sank === 0, String(sank));
}
console.log(bad ? `tear: ${bad} of ${n} FAILED` : `✔ tear: ${n} checks passed`); process.exit(bad ? 1 : 0);
