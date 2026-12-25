#!/usr/bin/env node
// flesh.mjs — a big gel's flesh (v190: render/flesh.js). Bare node.
//   a shot dents it first and digs after; holes stay apart till more shots join them; shots on one line dig through; its
//   skin is always closed; alive it hangs together however it is cut, and stands where it stood; when it ends it is in the
//   parts it was cut into, each with its own flesh, and they fall, and lie on the floor
import { TUNING } from '../js/tuning.js?v=199';
import { Flesh } from '../js/render/flesh.js?v=199';

const C = TUNING.death.flesh; let bad = 0, n = 0;
const check = (what, ok, more = '') => { n++; if (!ok) { bad++; console.log(`✘ ${what} ${more}`); } };
const closed = (P) => { const E = new Map(); for (let i = 0; i < P.idx.length; i += 3) for (let k = 0; k < 3; k++) { const a = P.idx[i + k], b = P.idx[i + (k + 1) % 3]; E.set(`${a},${b}`, (E.get(`${a},${b}`) ?? 0) + 1); } for (const [k, c] of E) { const [a, b] = k.split(','); if ((E.get(`${b},${a}`) ?? 0) !== c) return false; } return true; };
const fine = (P) => P.pos.every(Number.isFinite) && P.nor.every(Number.isFinite), run = (f, s, unit = 1.3) => { const out = []; for (let i = 0; i < Math.round(s * 60); i++) out.push(...f.step(1 / 60, unit)); return out; };
const solid = (f, x, y, z) => f.at(x, y, z) < 0, off = (f) => { let m = 0; for (let q = 0; q < f.X.length; q += 3) if (f.mass[q / 3] < 2) m = Math.max(m, Math.hypot(f.X[q] - f.R[q], f.X[q + 1] - f.R[q + 1], f.X[q + 2] - f.R[q + 2])); return m; };
const vol = (f) => f.n * f.d ** 3, counted = (f) => f.F.reduce((a, v) => a + (v < 0), 0);
for (const fam of ['blob', 'cube']) {
  const w = new Flesh(fam), S = w.skin(), other = new Flesh(fam), y = 0.5 * w.top, r = 0.14;
  check(`${fam}: whole, its skin is closed and none of it is torn`, closed(S) && S.cut.every((c) => c < 0.35) && w.left === 1);
  const p = w.meet(0, y, 0, 1, 0); check(`${fam}: a shot meets it at its near side`, p && p[0] < -0.4, JSON.stringify(p));
  // the dent, then the hole
  const near = (P) => { let m = -9; for (let i = 0; i < P.pos.length; i += 3) if (Math.hypot(P.pos[i + 1] - p[1], P.pos[i + 2]) < 0.06 && P.pos[i] < 0) m = Math.max(m, P.pos[i]); return m; };
  const flat = near(S); w.hit(p, 1, 0, r, 0.4); w.step(C.dent.give * 0.8, 1.3); const D = near(w.skin()); check(`${fam}: the skin gives before it tears`, w.left === 1 && D > flat + C.dent.deep * 0.4, `${flat.toFixed(2)} → ${D.toFixed(2)}`);
  run(w, 0.1); const G = w.skin(); check(`${fam}: then it tears, and the shot has dug a hole`, w.left < 0.999 && w.left > 0.9 && closed(G) && G.cut.some((c) => c > 0.8), w.left.toFixed(3));
  check(`${fam}: a round hole in the face it hit, with the body around and over it, as deep as it was asked`, !solid(w, p[0] + 0.1, y, 0) && !solid(w, p[0] + 0.25, y, 0) && solid(w, p[0] + 0.6, y, 0) && solid(w, p[0] + 0.25, y + 0.26, 0) && solid(w, p[0] + 0.2, y - 0.32, 0) && solid(w, p[0] + 0.25, y, 0.32) && solid(w, p[0] + 0.25, y, -0.32));
  // a sweep: three holes apart, then the shots between them join them
  const s = new Flesh(fam), at = (z) => { const q = s.meet(0, y, z, 1, 0); if (q) s.cut(q, 1, 0, 0.11, 0.35); }, wall = (z) => { let c = 0; for (let x = -1; x < 0; x += 0.04) if (solid(s, x, y, z)) c++; return c; };
  const w0 = wall(0.225); for (const z of [-0.45, 0, 0.45]) at(z); const w1 = wall(0.225); for (const z of [-0.225, 0.225]) at(z);
  check(`${fam}: holes swept apart stay apart, and shots between them join them`, w1 >= w0 - 2 && wall(0.225) < w1 - 3, `${w0} ${w1} ${wall(0.225)}`);
  check(`${fam}: another gel of its kind is untouched`, other.left === 1 && other.meet(0, y, 0, 1, 0)[0] === p[0]);
  // on one line, through
  const t = new Flesh(fam); let through = 0, last = -9; for (let i = 0; i < 40; i++) { const q = t.meet(0, y, 0, 1, 0); if (!q) { through = i; break; } if (q[0] < last - 1e-9) through = -99; last = q[0]; t.cut(q, 1, 0, r, 0.3); }
  check(`${fam}: shots on one line dig deeper, and break through`, through > 2, `${through}`);
  // a lump comes out whole, and is the flesh the hole lost
  const l = new Flesh(fam), o = l.cut(l.meet(0, y, 0, 1, 0), 1, 0, 0.16, 0.5, true), lump = o.parts.find((q) => q.chunk); check(`${fam}: a chunk is what the shot dug out, whole`, lump && Math.abs(lump.vol - o.gone) < o.gone * 0.45 && closed(lump.flesh.skin()), `${lump?.vol.toFixed(3)} of ${o.gone.toFixed(3)}`);
  // cut in two alive: it hangs together, and near where it stood; at the end it is in two
  const h = new Flesh(fam); const fell = h.split([0, 0, 0], 1, 0); run(h, 1.5); const sag = off(h);
  check(`${fam}: cut in two alive, it hangs together`, fell.every((q) => q.vol < C.lump) && sag < 0.5 && closed(h.skin()), `${fell.length} fell, moved ${sag.toFixed(2)}`);
  const v0 = vol(h), parts = h.end().filter((q) => q.flesh); check(`${fam}: and at its end it is in two`, parts.length === 1 && vol(h) > v0 * 0.25 && Math.abs(vol(h) + parts[0].vol - v0) < v0 * 0.02, `${parts.map((q) => q.vol.toFixed(2))} and ${vol(h).toFixed(2)} of ${v0.toFixed(2)}`);
  // they fall and lie on the floor, no piece of them under it, none lost, none flying off
  const all = [h, ...parts.map((q) => q.flesh)]; for (const f of all) { f.release((x, yy, z, O) => { O[0] = x * 1.3; O[1] = yy * 1.3 + 1; O[2] = z * 1.3; }, 0.5, 0); f.soft = C.die.stiff; f.ripAt = C.die.rip; }
  for (let i = 0; i < 90; i++) for (const f of [...all]) for (const q of f.step(1 / 60, 1)) if (q.flesh) all.push(q.flesh);
  check(`${fam}: the parts fall, and lie on the floor`, all.every((f) => { const P = f.skin(); let lo = 9, hi = -9, far = 0; for (let i = 0; i < P.pos.length; i += 3) { lo = Math.min(lo, P.pos[i + 1]); hi = Math.max(hi, P.pos[i + 1]); far = Math.max(far, Math.hypot(P.pos[i], P.pos[i + 2])); } return fine(P) && closed(P) && lo > -0.35 && lo < 0.35 && hi < 3.2 && far < 8; }));
  // shot all over for its whole life, at any speed of frames: closed, counted right, firm, and it settles
  const k = new Flesh(fam); for (let i = 0; i < 50; i++) { const a = i * 2.4, dx = Math.cos(a), dz = Math.sin(a), b = Math.random() * 1.2 - 0.6, q = k.meet(-dz * b, (C.high[0] + (C.high[1] - C.high[0]) * ((i * 0.37) % 1)) * k.top, dx * b, dx, dz); if (q) { k.hit(q, dx, dz, 0.11, 0.25, i % 5 === 0); k.punch(q, dx * C.punch / 1.3, 0, dz * C.punch / 1.3, C.reach / 1.3); } for (let j = 0; j < 4; j++) k.step([1 / 60, 1 / 30, 1 / 144, 0.05][i % 4], 1.3, 10, -10); if (i % 10 === 0) check(`${fam}: shot all over, still closed, and whole numbers`, closed(k.skin()) && fine(k.skin()) && k.n === counted(k), `${k.n} ${counted(k)}`); }
  check(`${fam}: and it is firm: no point of it far from where it stands`, off(k) < 0.9, off(k).toFixed(2)); run(k, 3); check(`${fam}: and it settles`, k.busy < 0.6, k.busy.toFixed(2));
  // the links a cut left alone are what working them all out again says
  const S0 = k.S.slice(); k.H1 = null; k._links(); check(`${fam}: a cut works out again only the links it touched, and right`, S0.every((v, i) => Math.abs(v - k.S[i]) < 1e-6));
  // the last shot rips it in two, through where it went in
  const sp = new Flesh(fam); sp.end(); const ha = sp.split([0, 0, 0], 1, 0).filter((q) => q.flesh); check(`${fam}: the last shot rips it in two`, ha.length === 1 && ha[0].vol > vol(new Flesh(fam)) * 0.25, `${ha.map((q) => q.vol.toFixed(2))}`);
}
// v192: past the edge of a floor that is a shape nothing holds a part up: a half at the edge goes over, one well inside stays
{ const at = (x0) => (x, y, z, o) => { o[0] = x + x0; o[1] = y; o[2] = z; }, low = (F) => { let m = 0, y = 0; for (let q = 0; q < F.X.length; q += 3) if (F.mass[q / 3] < 4) { y += F.X[q + 1]; m++; } return y / m; };
  const out = {}; for (const [k, x0] of [['over', 4.6], ['in', 0]]) { const F = new Flesh('cube'); F.end(); F.release(at(x0), k === 'over' ? 1 : 0, 0); F.edge = { sdf: (x, z) => Math.hypot(x, z) - 4 }; for (let i = 0; i < 90; i++) F.step(1 / 60, 1); out[k] = low(F); }
  check('v192: a half knocked over the edge falls', out.over < -2, out.over.toFixed(2)); check('v192: one on the floor stays on it', out.in > 0, out.in.toFixed(2)); }
// v192: carved and left alone it comes to rest, and sleeps (a phone's sake); the next hit wakes it
for (const fam of ['cube', 'blob']) { const F = new Flesh(fam), hit = (y) => { const q = F.meet(-2, y, 0, 1, 0); if (q) F.hit(q, 1, 0, 0.12, 0.2, false); }; for (let i = 0; i < 8; i++) { hit(0.3 + 0.07 * i); run(F, 0.1); }
  run(F, 3); check(`v192: ${fam}: carved, then left alone, it rests`, F.still === true, F.busy.toFixed(3)); hit(0.5); check(`v192: ${fam}: the next hit wakes it`, F.still === false); }
// v193: a dying boss's bites (render/actors.js _biteAt, TUNING.bossDeath.flesh): it is in pieces by the last of them, and there is enough left to go up
for (const fam of ['cube', 'blob']) { const BF = TUNING.bossDeath.flesh, F = new Flesh(fam), hi = fam === 'cube' ? 1.8 : 1.4; let parts = 0; TUNING.bossDeath.pops.forEach((t, i) => { const a = i * 2.4, dx = -Math.cos(a), dz = -Math.sin(a); let p = null; for (const h of [0.75, 0.5, 0.3]) p ??= F.meet(-dx, h * hi, -dz, dx, dz); if (p) F.hit(p, dx, dz, BF.cut, BF.cut * TUNING.death.flesh.deep, true); parts += run(F, 0.15).length; });
  check(`v193: ${fam}: a dying boss is in pieces, with a body left for the last burst`, parts >= 4 && F.n / F.n0 > 0.35 && F.n / F.n0 < 0.85, `${parts} parts, ${(100 * F.n / F.n0).toFixed(0)}% left`); }
// v194: the ways it comes apart: each goes right through, the part over a level or a sloping cut is on top, and the slab's is the smaller
for (const fam of ['cube', 'blob']) for (const how of ['middle', 'third', 'waist', 'slant']) { const F = new Flesh(fam); F.end(); const n = F.n, o = F.split([0, F.top / 2, 0], 1, 0, how, 1).filter((q) => q.flesh).map((q) => q.flesh), all = [F, ...o].sort((a, b) => b.n - a.n), share = all[1]?.n / n;
  check(`v194: ${fam}: ${how} goes right through`, o.length === 1 && share > 0.14 && share < 0.5, `${o.length} ${share}`);
  if (how === 'waist' || how === 'slant') { const h = (f) => { let y = 0, c = 0; for (let i = 0; i < f.F.length; i++) if (f.F[i] < 0) { y += Math.floor(i / f.M) % f.M; c++; } return y / c; }, up = all.find((f) => f.over(F.plane) > 0), dn = all.find((f) => f.over(F.plane) <= 0); check(`v194: ${fam}: ${how}: what is over the cut is on top`, up && dn && h(up) > h(dn) + 2); } }
check('v194: they are not all split down the middle', C.breaks.deal.filter((k) => k === 'middle').length / C.breaks.deal.length < 0.25 && C.breaks.deal.every((k) => ['middle', 'third', 'waist', 'slant', 'crumble'].includes(k)));
// v194: a tipped cube's waist is level with the world, not with itself
{ const F = new Flesh('cube'); F.end(); const o = F.split([0, 0.9, 0], 0, 0, 'waist', 1, 1, [1, 0, 0]).filter((q) => q.flesh); check('v194: a cube on its side is cut level with the floor', o.length === 1 && Math.abs(F.plane.n[0]) > 0.95); }
// v194: a cube that rolls takes its holes with it, and four quarters bring it back as it was
{ const F = new Flesh('cube'), at = (x, y, z) => F.at(x, y, z) < 0, p = F.meet(0, 1.2, 0, 1, 0); F.cut(p, 1, 0, 0.25, 0.5); const n = F.n, x = p[0] + 0.1, Q = [0, 1, 0, -1, 0, 0, 0, 0, 1]; F.roll(Q);
  check('v194: a hole goes round with the cube', at(x, 1.2, 0) && !at(0.3, 0.9 - x, 0) && Math.abs(F.holes[0][1] - (0.9 - p[0])) < 1e-9, `${at(x, 1.2, 0)} ${at(0.3, 0.9 - x, 0)}`); const m1 = F.map.slice(); for (let i = 0; i < 3; i++) F.roll(Q);
  check('v194: four quarters bring it home', !at(x, 1.2, 0) && Math.abs(F.n - n) < n * 0.01 && F.map.every((v, i) => v === i) && m1.some((v, i) => v !== i), `${F.n} ${n}`); }
check('a grid no phone chokes on', C.grid <= 40); check('the shots aim at the body, not over it', C.high[0] > 0 && C.high[1] < 1 && C.edge < 1);
console.log(bad ? `flesh: ${bad} of ${n} FAILED` : `✔ flesh: ${n} checks passed`); process.exit(bad ? 1 : 0);
