// The rules, in bare node: whole races, no browser. `node construction-karts/test/sim.mjs`
// Add --table to print what each race looked like.
import { TRACKS } from '../js/tracks.js?v=6';
import { buildTrack, F, height, project } from '../js/track.js?v=6';
import { newRace, step, rivals, standings, giveItem, hurt, TUNE, DT, NOINPUT } from '../js/sim.js?v=6';
import { ITEM_IDS, CUP, MACHINES, DRIVERS } from '../js/data.js?v=6';

let bad = 0, n = 0; const table = process.argv.includes('--table');
const ok = (c, m) => { n++; if (!c) { bad++; console.log('  ✗ ' + m); } else if (table) console.log('  ✓ ' + m); };
const field = (seed, c = 24) => rivals(seed, c, []);
function run(id, o = {}) {
  const T = buildTrack(TRACKS[id], o.mirror), R = newRace(T, { seed: o.seed ?? 5, who: o.who ?? field(o.seed ?? 5), cls: o.cls ?? 'rush', mode: o.mode });
  const ev = {}; let hash = 0, lead = 0, last = -1;
  while (!R.over && R.t < 400) {
    step(R, o.input?.(R)); for (const e of R.ev) ev[e.t] = (ev[e.t] ?? 0) + 1; o.each?.(R); R.ev.length = 0;
    if (R.tick % 60 === 0) for (const k of R.karts) hash = (Math.imul(hash, 31) + Math.round(k.x * 1000) + Math.round(k.z * 1000)) | 0;
    if (R.first && R.first.id !== last) { last = R.first.id; lead++; }
  }
  return { T, R, ev, hash, lead };
}

for (const id of [...CUP, 'haul']) {
  const mode = id === 'haul' ? 'clockout' : 'race', a = run(id, { mode }), fin = a.R.karts.filter((k) => k.fin);
  const S = standings(a.R), t0 = S[0].fin, tl = fin.length ? Math.max(...fin.map((k) => k.fin)) : 0;
  if (table) console.log(id, `win ${t0.toFixed(1)}s last ${tl.toFixed(1)}s, leaders ${a.lead}`, JSON.stringify(a.ev), 'winner', S[0].driver, S[0].machine);
  ok(fin.length === (mode === 'race' ? 24 : 4), `${id}: everybody who should finish does (${fin.length})`);
  ok(t0 > 70 && t0 < 200, `${id}: the winner takes 70–200 s (${t0.toFixed(0)})`);
  ok(tl - t0 < 35, `${id}: the field stays together (${(tl - t0).toFixed(0)} s)`);
  ok(a.lead > 5, `${id}: the lead changes hands (${a.lead})`);
  ok((a.ev.fall ?? 0) < 24 * 2.5, `${id}: rivals mostly stay on (${a.ev.fall ?? 0} falls)`);
  ok(a.ev.turbo > 40 && a.ev.trick > 20 && a.ev.rail > 0, `${id}: drifts, tricks and rails all used`);
  if (id !== 'haul') ok(a.R.lead === 3, `${id}: the last piece got built`);
  if (id === 'groundworks') { const b = run(id); ok(b.hash === a.hash, 'same seed, same race'); ok(run(id, { seed: 6 }).hash !== a.hash, 'another seed, another race'); }
}
ok(run('grove', { mirror: true, cls: 'mirror' }).R.karts.every((k) => k.fin), 'mirror: all home');

// every branch is a real shortcut and is shut until its lap
for (const id of CUP) { const T = buildTrack(TRACKS[id]); for (const r of T.ribs.slice(1)) { ok(r.lapOpen >= 2, `${id}/${r.id} arrives on a lap`); ok(r.len < (r.s1 - r.s0) * 0.97, `${id}/${r.id} is shorter than the road it cuts`); } }

// a course, not a circuit: no tarmac, a road that passes over itself, a big thing in the middle
for (const id of CUP) {
  const T = buildTrack(TRACKS[id]), M = T.main; let x = 0; for (let i = 0; i < M.n; i += 2) for (let j = i + 20; j < M.n - 20; j += 2) if (Math.abs(M.y[i] - M.y[j]) > 6 && Math.hypot(M.x[i] - M.x[j], M.z[i] - M.z[j]) < 5) x++;
  let clear = 1e9; for (let i = 0; i < M.n; i++) for (let j = i + 45; j < Math.min(M.n, M.n + i - 45); j++) { const d = Math.abs(M.y[i] - M.y[j]); if (Math.hypot(M.x[i] - M.x[j], M.z[i] - M.z[j]) < M.half[i] + M.half[j] && d < clear) clear = d; }
  ok(x > 0, `${id}: the road passes over itself`); ok(clear > 7, `${id}: with room to drive under (${clear.toFixed(1)} m)`); ok(new Set(M.skin).size >= 3, `${id}: at least three kinds of road`); ok(T.bigs.some((b) => (b.s ?? b.h ?? 0) >= 30), `${id}: something enormous in it`);
}
// height: every track climbs, its hills throw you, and roads meet level
for (const id of [...CUP, 'haul']) {
  const T = buildTrack(TRACKS[id]), M = T.main, top = Math.max(...M.y) - Math.min(...M.y); ok(top > 18, `${id}: real height (${top.toFixed(0)} m)`);
  let st = 0; for (let i = 0; i < M.n - 1; i++) if (!M.lips.some((q) => i - q.i > -14 && i - q.i < 9)) st = Math.max(st, Math.abs(M.y[i + 1] - M.y[i]) / M.ds); ok(st < 0.36, `${id}: no road is a wall (${st.toFixed(2)})`);
  for (const r of T.ribs.slice(1)) { let w = 0; for (let i = 0; i < r.n; i++) { let hi = -1, hd = 1e9; for (let q = 0; q < M.n; q++) { const d = Math.hypot(M.x[q] - r.x[i], M.z[q] - r.z[i]); if (Math.abs(M.y[q] - r.y[i]) < 4.5 && d < hd) { hd = d; hi = q; } } if (hi < 0) continue; const p = project(M, r.x[i], r.z[i], hi, 3); if (Math.abs(p[2]) < M.half[p[0]] + M.sh[p[0]] + r.half[i] - 0.5) w = Math.max(w, Math.abs(r.y[i] - height(T, M, p[0], p[1], p[2]))); } ok(w < 0.5, `${id}/${r.id}: no step where it joins (${w.toFixed(2)} m)`); }
  // set down before each jump at racing speed, straight ahead, gas only
  for (const q of M.lips) { if (q.kind !== 'jump') continue; const R = newRace(T, { seed: 1, who: [{ driver: 'eeri', machine: 'forklift', human: 0 }], cls: 'rush' }), k = R.karts[0], i = M.wrap(q.i - 22); R.noItems = true; R.t = 0.1; Object.assign(k, { x: M.x[i], z: M.z[i], y: M.y[i], h: Math.atan2(M.tz[i], M.tx[i]), i, mi: i, s: i * M.ds, far: i * M.ds, v: 31 });
    let a = 0, b = 0, home = 0; for (let n = 0; n < 200; n++) { step(R, [{ ...NOINPUT(), gas: 1, steer: Math.max(-1, Math.min(1, -k.d * 0.15 + 3 * Math.atan2(Math.sin(Math.atan2(M.tz[M.wrap(k.i + 6)], M.tx[M.wrap(k.i + 6)]) - k.h), Math.cos(Math.atan2(M.tz[M.wrap(k.i + 6)], M.tx[M.wrap(k.i + 6)]) - k.h)))) }]); R.ev.length = 0; if (k.ground || k.mode !== 'road') { b = Math.max(b, a); a = 0; if (b > 0.4) home = 1; } else a += DT; if (k.mode === 'rescue') { home = 0; break; } } ok(b > 0.5 && b < 2 && home, `${id}: the jump at ${M.u[q.i].toFixed(1)} flies and lands (${b.toFixed(2)} s)`); }
}

// a person at the wheel: the verbs, one by one, through the pad
const RIG = (hills) => ({ id: 'rig', theme: 0, laps: 1, width: 16, hills, pts: [[300, 0, 0], [400, 0, 0], [500, 0, 0], [600, 0, 0], [700, 0, 0], [800, 0, 0], [900, 0, 0], [980, 80, 0], [900, 160, 0], [500, 160, 0], [100, 160, 0], [20, 80, 0], [100, 0, 0], [200, 0, 0]] });
const T = buildTrack(RIG()), solo = (T2 = T) => { const R = newRace(T2, { seed: 1, who: [{ driver: 'eeri', machine: 'forklift', human: 0 }], cls: 'rush' }); R.noItems = true; return R; };
const drive = (R, s, f) => { const out = []; for (let i = 0; i < s * 60; i++) { step(R, [{ ...NOINPUT(), gas: 1, ...f?.(R, i) }]); out.push(...R.ev.map((e) => e.t + (e.why ? ':' + e.why : ''))); R.ev.length = 0; } return out; };
{ const R = solo(), e = drive(R, TUNE.start + 1, (r) => ({ gas: r.t > -1 ? 1 : 0 })); ok(e.includes('boost:start'), 'gas on "1" is a rocket start'); }
{ const R = solo(), e = drive(R, TUNE.start + 0.2); ok(e.includes('stall'), 'gas held all the way through is a stall'); }
{ const R = solo(), k = R.karts[0]; drive(R, 6, (r) => ({ gas: r.t > 0 ? 1 : 0 })); const h = k.h; let e = drive(R, 1.25, (_, i) => ({ drift: 1, steer: i < 16 ? 1 : -1 })); if (process.argv.includes('--dbg')) console.log(k.drift, e.join(), k.h - h, k.v, k.d); ok(k.drift === 1 && e.includes('spark') && k.h - h > 0.25, 'drift turns in and sparks'); const v = k.v; e = drive(R, 0.3); if (process.argv.includes('--dbg')) console.log(e.join(), v, k.v); ok(e.includes('boost:drift') && k.v > v + 0.8, 'letting go is a turbo'); }
{ const R = solo(), k = R.karts[0]; drive(R, 6, (r) => ({ gas: r.t > 0 ? 1 : 0 })); const e = drive(R, 1.1, () => ({ drift: 1 })).concat(drive(R, 0.1)); ok(e.includes('jump') && k.vy > 3, 'drift held straight is a charge jump'); }
{ const R = solo(), k = R.karts[0]; drive(R, 6, (r) => ({ gas: r.t > 0 ? 1 : 0 })); const s = k.s; drive(R, 0.5, () => ({ rewind: 1 })); ok(k.s < s - 30, 'rewind takes you back'); drive(R, 1); ok(k.mode === 'road' && k.v > 10, 'and gives you the wheel again'); }
{ const R = solo(), k = R.karts[0]; drive(R, 4); k.x += 500; k.y -= 100; const e = drive(R, 3); ok(e.includes('fall') && k.mode === 'road', 'off the edge: the crane puts you back'); }
{ // flat road must hold you down, and a press just before a lip is a trick
  const T = buildTrack(RIG([{ u: 1.2, h: 2.4 }])), R = solo(T), k = R.karts[0], M = T.main, q = M.lips[0].i; drive(R, 4.2, (r) => ({ gas: r.t > 0 ? 1 : 0 })); let flew = 0, trick = 0, hop = 0, was = 0;
  for (let n = 0; n < 400 && k.i < q + 40; n++) { const lip = q - k.i, e = drive(R, DT, () => ({ drift: lip <= 2 && lip >= 0 ? 1 : 0 })); if (k.i < q - 13 && !k.ground) flew++; if (e.includes('trick')) trick++; if (e.includes('hop')) hop++; }
  ok(!flew, 'flat road holds you down'); ok(trick === 1 && !hop, `DRIFT at the lip is a trick (${trick} tricks, ${hop} hops)`);
}
{ // the new toys, one at a time, on a flat road
  const at = (extra) => { const T3 = buildTrack({ ...RIG(), ...extra }), R = solo(T3); return [R, R.karts[0]]; }, go = (r) => ({ gas: r.t > 0 ? 1 : 0 });
  { const [R, k] = at({ bounces: [{ u: 0.5, ds: [-6, -2, 2, 6] }] }); let y = 0; const e = []; for (let n = 0; n < 9; n++) { e.push(...drive(R, 1, go)); y = Math.max(y, 0); } ok(e.includes('bounce'), 'a drum throws you'); }
  { const [a, ka] = at({}), [b, kb] = at({ belts: [{ from: 0.1, to: 1.5, d0: -16, d1: 16, v: 9 }] }), [c, kc] = at({ belts: [{ from: 0.1, to: 1.5, d0: -16, d1: 16, v: -6 }] }); for (const R of [a, b, c]) drive(R, 7.5, go); ok(kb.s > ka.s + 6 && kc.s < ka.s - 4, `belts carry you (${kc.s.toFixed(0)} < ${ka.s.toFixed(0)} < ${kb.s.toFixed(0)})`); }
  { const [R, k] = at({ stomps: [{ u: 1, d: 0 }] }), p = R.T.stomps[0]; drive(R, 4); k.x = p.x; k.z = p.z; k.v = 0; k.i = k.mi = p.i; const e = []; for (let n = 0; n < 240; n++) { k.x = p.x + 1; k.z = p.z; e.push(...drive(R, DT, () => ({ gas: 0 }))); } ok(e.some((q) => q.startsWith('hit')) && e.includes('stomp'), 'a falling weight flattens you'); }
}
for (const id of ITEM_IDS) { const R = newRace(T, { seed: 3, who: field(3).map((w, i) => i ? w : { ...w, human: 0 }) }); for (let i = 0; i < 60 * 8; i++) step(R, [{ ...NOINPUT(), gas: 1 }]); const k = R.karts[0]; k.items = [null, null]; k.hat = 0; giveItem(R, k, id); R.ev.length = 0; const s = new Set(); for (let i = 0; i < 60 * 4; i++) { step(R, [{ ...NOINPUT(), gas: 1, item: i === 1 ? 1 : 0 }]); for (const e of R.ev) if (e.k === 0 || e.k === -1) s.add(e.t); R.ev.length = 0; } ok(!k.items[0] || k.items[0].id !== id || ITEM_IDS && k.items[0].n < 3, `${id}: used`); }
// anyone on anything
for (const m of MACHINES) { const R = newRace(T, { seed: 2, who: [{ driver: DRIVERS[0].id, machine: m.id }] }); while (!R.over && R.t < 200) step(R); ok(R.karts[0].fin > 0 && R.karts[0].fin < 130, `${m.id} gets round alone (${R.karts[0].fin.toFixed(1)})`); }
console.log(`${n - bad}/${n} rules checks`); process.exit(bad ? 1 : 0);
