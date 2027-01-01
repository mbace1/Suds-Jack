// THE RACE. No DOM, no three.js, no clock: 60 fixed steps a second, one seed.
// Same seed + same inputs = the same race, which is what replays, ghosts and
// test/sim.mjs all stand on. Anything only for the eye goes out as an event.
import { rng, rand } from './rng.js?v=7';
import { MACHINES, DRIVERS, CLASSES, ITEMS, ITEM_IDS, PAINTS } from './data.js?v=7';
import { F, height, project, progress, waveY, lean, stompY } from './track.js?v=7';
import { think } from './ai.js?v=7';

export const DT = 1 / 60;
export const TUNE = {
  top: 31.5, accel: 17, boostAccel: 62, over: 9.5, coast: 7, brake: 30, grav: 24,
  steer: 1.2, driftLo: 0.34, driftHi: 1.62, hop: 3.1,
  tiers: [0.75, 1.75, 3.0], turbo: [[0.65, 0.2], [1.15, 0.24], [1.9, 0.28]],
  cj: [0.38, 0.95], cjUp: [7.4, 10.2], dirt: 0.62, maxBolts: 20, slots: 2, slope: 0.4,
  start: 3.2,                       // seconds of countdown
};
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const wrapA = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
export const NOINPUT = () => ({ steer: 0, gas: 0, brake: 0, drift: 0, item: 0, back: 0, rewind: 0 });

export function newKart(id, who, slot) {
  const m = MACHINES.find((q) => q.id === who.machine) ?? MACHINES[0], d = DRIVERS.find((q) => q.id === who.driver) ?? DRIVERS[0];
  return {
    id, driver: d.id, machine: m.id, paint: who.paint ?? 'yellow', human: who.human ?? -1, assist: !!who.assist, auto: !!who.auto,
    top: 1 + (m.speed - 3) * 0.011, acc: 1 + (m.accel - 3) * 0.09, trn: 1 + (m.turn - 3) * 0.045, wt: m.weight + d.weight * 0.6, drt: (m.dirt - 3) * 0.045,
    x: slot.x, y: slot.y, z: slot.z, h: slot.h, v: 0, vy: 0, lx: 0, lz: 0, rib: 0, i: slot.i, f: 0, d: 0, mi: slot.i, s: slot.s, far: slot.s,
    ground: true, air: 0, gy: slot.y, by: -1e9, bv: 0, gv: 0, drift: 0, charge: 0, cj: 0, was: 0, dbuf: 0, wasItem: 0, trickOk: 0, trick: 0, tricks: 0,
    boostT: 0, boostP: 0, mode: 'road', mt: 0, rail: -1, rt: 0, side: 0, wh: 0, noRail: 0, draft: 0, bolts: 0, steer: 0, gasT: 0,
    items: [null, null], drag: null, spin: 0, spinK: '', safeI: slot.i, inv: 0, hat: 0, small: 0, truck: 0, gold: 0, goldCd: 0,
    rank: slot.k ?? 1, lap: 0, fin: 0, out: 0, stuck: 0, wrong: 0, gate: 0, trace: [], rw: 0, hits: 0,
    ai: { off: 0, t: 0, br: -1, rail: -1, hold: 0, skill: 1, rng: 0, seenB: -1, seenR: -1, rel: 0 },
    inp: NOINPUT(),
  };
}

// who: [{driver,machine,paint,human,assist,auto}] in grid order
export function newRace(T, opts) {
  const R = {
    T, seed: opts.seed ?? 1, rng: rng(opts.seed ?? 1), mode: opts.mode ?? 'race', cls: CLASSES.find((c) => c.id === (opts.cls ?? 'rush')) ?? CLASSES[2],
    t: -TUNE.start, tick: 0, lead: 0, over: false, overT: 0, ev: [], karts: [], shots: [], loose: [], power: 0, noItems: !!opts.noItems,
    box: T.boxes.map(() => 0), bolt: T.bolts.map(() => 0), alive: 0,
  };
  const free = opts.who.length === 1;
  opts.who.forEach((w, n) => {
    const k = newKart(n, w, { ...T.grid[free ? 1 : n], k: n + 1 });
    k.ai.skill = 0.955 + 0.045 * rand(R.rng); k.ai.off = (rand(R.rng) - 0.5) * 7;
    if (opts.mode === 'trial') { k.items[0] = { id: 'juice3', n: 3, roll: 0 }; }
    R.karts.push(k);
  });
  R.solo = R.karts.filter((k) => k.human >= 0).length < 2;
  R.alive = R.karts.length;
  return R;
}

const emit = (R, t, k, x) => R.ev.push({ t, k: k ? k.id : -1, ...x });
export const lapOf = (R, k) => R.T.closed ? Math.floor(k.s / R.T.len) + 1 : 1;
const top = (R, k) => TUNE.top * R.cls.k * k.top * (1 + k.bolts * 0.0035);
export function boost(R, k, t, p, why) { if (k.boostT < t) k.boostT = t; k.boostP = Math.max(p, k.boostT > 0.1 ? k.boostP * 0.9 : 0); emit(R, 'boost', k, { p, why }); }

export function hurt(R, k, kind, by) {
  if (k.out || k.inv > 0 || k.hat > 0 || k.truck > 0 || k.mode === 'rescue' || k.mode === 'rewind') return false;
  k.spin = kind === 'spin' ? 0.95 : kind === 'tumble' ? 1.35 : 1.7; k.spinK = kind; k.inv = k.spin + 2; k.v *= kind === 'spin' ? 0.55 : 0.25;
  if (kind === 'launch') { k.vy = 9; k.ground = false; }
  k.drift = 0; k.charge = 0; k.cj = 0; k.boostT = 0; k.mode = 'road'; k.trick = 0; k.gold = 0; k.hits++;
  const lose = Math.min(3, k.bolts); k.bolts -= lose;
  for (let i = 0; i < lose; i++) R.loose.push({ x: k.x + (rand(R.rng) - 0.5) * 5, y: k.y + 0.7, z: k.z + (rand(R.rng) - 0.5) * 5, t: 9, own: k.id, o: 1 });
  emit(R, 'hit', k, { kind, by: by ?? -1 });
  return true;
}

// ---- where is this kart standing? ---------------------------------------
const Q = { r: null, i: 0, f: 0, d: 0, gy: 0, on: false, ex: 0, side: 0, hole: false };
export function locate(R, k) {
  const T = R.T; let got = false, bestGy = -1e9, least = 1e9; Q.r = null;
  for (let b = 0; b < T.ribs.length; b++) {
    const r = T.ribs[b];
    if (b) {
      if (R.lead < r.lapOpen) continue;
      const m = T.main.n, a = (k.mi - r.i0 + m) % m, span = (r.i1 - r.i0 + m) % m;
      if (a > span + 14 && a < m - 14) continue;
    }
    const p = project(r, k.x, k.z, b === 0 ? k.mi : k.rib === b ? k.i : -1, b === 0 && k.rib ? 30 : 14);
    if (p[3]) continue;
    const [i, f, d] = p, lim = r.half[i] + r.sh[i] - 0.9, ex = Math.abs(d) - lim;
    const fl = r.flags[i];
    let gy = height(T, r, i, f, d, R.lead); if (fl & F.WATER) gy += waveY(k.x, k.z, R.tick * DT);
    if (k.y < gy - 1.7) { if (ex <= 0 && !got && !Q.r) { Q.r = r; Q.i = i; Q.f = f; Q.d = d; Q.gy = gy; Q.ex = -1; Q.on = false; Q.hole = true; least = 0; } continue; }
    if (ex <= 0) { if (gy > bestGy) { bestGy = gy; got = true; Q.r = r; Q.i = i; Q.f = f; Q.d = d; Q.gy = gy; Q.ex = ex; Q.on = true; Q.hole = !!(fl & F.GAP); } }
    else if (!got && ex < least) { least = ex; Q.r = r; Q.i = i; Q.f = f; Q.d = d; Q.gy = gy; Q.ex = ex; Q.on = false; Q.hole = false; }
  }
  return Q;
}

function odds(R, k) {
  const n = R.karts.filter((q) => !q.out).length, lead = R.first ? R.first.s : k.s;
  const q = clamp(0.5 * (k.rank - 1) / Math.max(1, n - 1) + 0.5 * Math.min(1, (lead - k.s) / 260), 0, 1);
  let sum = 0; const w = ITEM_IDS.map((id) => {
    const a = ITEMS[id].w; let v = q < 0.5 ? a[0] + (a[1] - a[0]) * q * 2 : a[1] + (a[2] - a[1]) * (q * 2 - 1);
    if ((id === 'ball' || id === 'power') && (R.t < 25 || R.shots.some((s) => s.type === 'ball') || R.power > 0)) v = 0;
    sum += v; return v;
  });
  let x = rand(R.rng) * sum; for (let i = 0; i < w.length; i++) { x -= w[i]; if (x <= 0) return ITEM_IDS[i]; }
  return 'juice';
}
export const giveItem = (R, k, id) => { const n = k.items.findIndex((q) => !q); if (n < 0) return false; k.items[n] = { id, n: ITEMS[id].uses ?? 1, roll: 0 }; return true; };

function shot(R, k, type, back, x) {
  const c = Math.cos(k.h), s = Math.sin(k.h), o = back ? -2.4 : 2.6;
  const q = { type, x: k.x + c * o, y: k.y + 0.5, z: k.z + s * o, h: k.h + (back ? Math.PI : 0), v: 0, vy: 0, i: k.mi, own: k.id, t: 0, n: 0, tgt: -1, arm: 0, back: back ? 1 : 0, id: R.tick * 64 + R.shots.length, ...x };
  R.shots.push(q); emit(R, 'throw', k, { type, back }); return q;
}
function fire(R, k, id, back) {
  if (id === 'bolts') { k.bolts = Math.min(TUNE.maxBolts, k.bolts + 5); emit(R, 'bolt', k, { n: 5 }); }
  else if (id === 'juice' || id === 'juice3') boost(R, k, 1.35, 0.4, 'juice');
  else if (id === 'gold') { k.gold = ITEMS.gold.time; boost(R, k, 1.1, 0.4, 'juice'); }
  else if (id === 'tyre' || id === 'tyre3') shot(R, k, 'tyre', back, { v: back ? 26 : 47 });
  else if (id === 'vac') shot(R, k, 'vac', back, { v: back ? 14 : 43, tgt: back ? -1 : (R.karts.find((q) => q.rank === k.rank - 1 && !q.out)?.id ?? -1) });
  else if (id === 'paint') shot(R, k, 'paint', !k.fwd, k.fwd ? { v: 30 + k.v * 0.6, vy: 8 } : { v: 0 });
  else if (id === 'hopper') shot(R, k, 'hopper', back, back ? { v: 2, vy: 4 } : { v: 24 + k.v * 0.75, vy: 8 });
  else if (id === 'roller') shot(R, k, 'roller', back, { v: back ? 20 : 44 });
  else if (id === 'spring') { k.vy = 12.5; k.ground = false; k.trickOk = 0.6; k.mode = 'road'; emit(R, 'spring', k); }
  else if (id === 'hat') { k.hat = ITEMS.hat.time; emit(R, 'hat', k); }
  else if (id === 'truck') { k.truck = ITEMS.truck.time; k.mode = 'road'; k.spin = 0; emit(R, 'truck', k); }
  else if (id === 'ball') R.shots.push({ type: 'ball', x: k.x, y: k.y + 14, z: k.z, h: k.h, v: 80, vy: 0, i: k.mi, own: k.id, t: 0, n: 0, s: k.s, tgt: -1, arm: 0, id: R.tick * 64 + R.shots.length }), emit(R, 'ball', k);
  else if (id === 'power') {
    R.power = 5; emit(R, 'power', k);
    for (const q of R.karts) if (q !== k && !q.out && q.rank < k.rank && !(q.hat > 0 || q.truck > 0)) { q.small = 6.5 - 4 * (q.rank / R.karts.length); q.v *= 0.6; q.drift = 0; q.charge = 0; q.boostT = 0; if (q.items[0] && !q.items[0].roll) { q.items[0] = q.items[1]; q.items[1] = null; } }
  } else if (id === 'horn') {
    emit(R, 'horn', k);
    for (const q of R.karts) if (q !== k && Math.hypot(q.x - k.x, q.z - k.z) < 9) hurt(R, q, 'spin', k.id);
    for (const s of R.shots) if (Math.hypot(s.x - k.x, s.z - k.z) < 13) { s.dead = 1; emit(R, 'pop', null, { x: s.x, y: s.y, z: s.z, type: s.type }); }
  }
}
function takeSlot(k) { k.items[0] = k.items[1]; k.items[1] = null; }

function useItems(R, k, I) {
  const press = I.item && !k.wasItem, rel = !I.item && k.wasItem; k.wasItem = I.item;
  for (const s of k.items) if (s?.roll > 0) { s.roll -= DT * (press ? 4 : 1); if (s.roll <= 0) { s.roll = 0; emit(R, 'got', k, { id: s.id }); } }
  k.fwd = I.fwd ? 1 : 0;
  if (k.gold > 0) { k.goldCd -= DT; if (press && k.goldCd <= 0) { boost(R, k, 1.1, 0.4, 'juice'); k.goldCd = 0.35; return; } }
  if (k.spin > 0 || k.truck > 0 || k.mode === 'rescue') return;
  const s = k.items[0];
  if (k.drag) { if (rel || !I.item) { const id = k.drag; k.drag = null; fire(R, k, id, I.back); } return; }
  if (!press || !s || s.roll > 0) return;
  if (ITEMS[s.id].drag) { k.drag = s.id; emit(R, 'drag', k, { id: s.id }); } else fire(R, k, s.id, I.back);
  if (--s.n <= 0) takeSlot(k);
}

const slope = (T, r, i, d, lap) => (height(T, r, i, 1, d, lap) - height(T, r, i, 0, d, lap)) / r.ds;
// is a lip coming up under this kart within a sixth of a second?
function lipSoon(R, k) {
  const n = Math.max(2, Math.ceil(k.v * 0.17 / 1.5)), r = R.T.ribs[k.rib], near = (i) => { const a = i - k.i; return a >= 0 && a <= n; };
  return r.lips.some((q) => near(q.i)) || R.T.ramps.some((p) => p.rib === k.rib && near(p.i1) && k.d > p.d0 && k.d < p.d1 && R.lead >= p.lap);
}
const ZERO = NOINPUT();
function stepKart(R, k) {
  const T = R.T, M = T.main; let I = k.inp;
  if (k.out) return;
  if (k.fin) { k.finT = (k.finT ?? 0) + DT; }
  for (const q of ['boostT', 'inv', 'hat', 'small', 'truck', 'gold', 'noRail', 'dbuf', 'trickOk', 'was2']) if (k[q] > 0) k[q] = Math.max(0, k[q] - DT);
  if (k.boostT === 0) k.boostP = 0;

  // the last few seconds, for taking them back
  if (k.human >= 0 && R.solo && R.t > 0) {
    if (I.rewind && k.trace.length > 2 && !k.fin && R.mode !== 'clockout') {
      const q = k.trace.pop(); [k.x, k.y, k.z, k.h, k.v, k.rib, k.i, k.mi, k.s] = q;
      Object.assign(k, { mode: 'rewind', vy: 0, spin: 0, drift: 0, charge: 0, cj: 0, lx: 0, lz: 0, boostT: 0, ground: true, by: -1e9, gv: 0, inv: 1, trick: 0 }); return;
    }
    if (k.mode === 'rewind') { k.mode = 'road'; k.v = Math.max(k.v, 14); }
    if (R.tick % 4 === 0 && k.mode !== 'rescue') { k.trace.push([k.x, k.y, k.z, k.h, k.v, k.rib, k.i, k.mi, k.s]); if (k.trace.length > 130) k.trace.shift(); }
  }

  if (R.t < 0) { k.gasT = I.gas ? k.gasT + DT : 0; k.steer = 0; k.was = I.drift; k.wasItem = I.item; return; }
  if (R.t < DT * 1.5 && k.gasT > 0) {                              // off the line
    const g = k.gasT; k.gasT = 0;
    if (g < 0.25 || g > 2.4) { k.spin = g > 2.4 ? 0.7 : 0; k.spinK = 'stall'; if (g > 2.4) emit(R, 'stall', k); }
    else boost(R, k, g < 1.35 ? 1.5 : 0.8, g < 1.35 ? 0.34 : 0.2, 'start');
  }
  useItems(R, k, I);
  if (k.spin > 0) { k.spin = Math.max(0, k.spin - DT); I = ZERO; if (k.spin === 0) k.spinK = ''; }
  const press = I.drift && !k.was, rel = !I.drift && k.was; k.was = I.drift; if (press) k.dbuf = 0.16;

  if (k.mode === 'rescue') {
    k.mt += DT; const i = k.safeI, a = Math.min(1, k.mt / 0.5);
    if (k.mt < 0.7) { k.vy = Math.max(-14, k.vy - 30 * DT); k.y += k.vy * DT; return; }
    k.x = M.x[i]; k.z = M.z[i]; k.h = Math.atan2(M.tz[i], M.tx[i]); k.mi = k.i = i; k.rib = 0; k.v = 0; k.lx = k.lz = 0; k.d = 0;
    k.y = M.y[i] + 5 * Math.max(0, 1 - (k.mt - 0.7) / 1.1) ** 2; k.vy = 0; k.gy = M.y[i];
    k.s = Math.floor((k.far - i * M.ds) / T.len + 0.5) * T.len + i * M.ds; if (!T.closed) k.s = i * M.ds;
    if (k.mt > 1.8) { k.mode = 'road'; k.ground = true; k.by = -1e9; k.gv = 0; k.inv = 1.5; if (I.gas) boost(R, k, 0.6, 0.2, 'start'); }
    return;
  }
  const vt = top(R, k);

  // ---- on a rail ----
  if (k.mode === 'rail') {
    const L = T.rails[k.rail]; k.v += (Math.max(vt * 1.1, k.boostT > 0 ? vt * (1 + k.boostP) : 0) - k.v) * 3 * DT;
    k.rt += k.v * DT / 1.5;
    const a = Math.min(L.n - 2, Math.floor(k.rt)), t = Math.min(1, k.rt - a), A = L.pts[a], B = L.pts[a + 1];
    const oy = k.y; k.x = A[0] + (B[0] - A[0]) * t; k.y = A[1] + (B[1] - A[1]) * t; k.z = A[2] + (B[2] - A[2]) * t; k.h = Math.atan2(B[2] - A[2], B[0] - A[0]); k.vy = clamp((k.y - oy) / DT, -8, 8);
    k.steer = I.steer; follow(R, k);
    const end = k.rt >= L.n - 1.1;
    if (end || press) {
      k.mode = 'road'; k.ground = false; k.air = 0; k.noRail = 0.7; k.trickOk = 0.45; k.vy = press ? 7.5 : 5;
      const s = I.steer; k.lx = -Math.sin(k.h) * s * 7; k.lz = Math.cos(k.h) * s * 7; if (press) { k.trick = 1; k.trickOk = 0; emit(R, 'trick', k); } else boost(R, k, 0.6, 0.2, 'rail');
    }
    return;
  }
  // ---- on a wall ----
  if (k.mode === 'wall') {
    const r = T.ribs[k.rib]; k.v += (vt * 1.06 - k.v) * 2 * DT; k.mt += DT; k.wh += (2.6 - k.mt * 3.6 + (I.steer * k.side > 0.2 ? 0.8 : 0)) * DT; k.steer = I.steer;
    let g = k.f * r.ds + k.v * DT; while (g >= r.ds) { g -= r.ds; k.i = r.wrap(k.i + 1); } k.f = g / r.ds;
    const j = r.wrap(k.i + 1), lim = (r.half[k.i] + r.sh[k.i] - 0.5) * k.side;
    k.x = r.x[k.i] + (r.x[j] - r.x[k.i]) * k.f + r.rx[k.i] * lim; k.z = r.z[k.i] + (r.z[j] - r.z[k.i]) * k.f + r.rz[k.i] * lim; k.d = lim;
    k.gy = height(T, r, k.i, k.f, lim, R.lead); k.y = k.gy + k.wh; k.h = Math.atan2(r.tz[k.i], r.tx[k.i]);
    setS(R, k, progress(T, r, k.i, k.f)); if (!k.rib) k.mi = k.i;
    const on = r.flags[k.i] & (k.side < 0 ? F.RIDE_L : F.RIDE_R);
    if (press || !on || k.wh <= 0.05) {
      k.mode = 'road'; k.ground = false; k.air = 0; k.vy = press ? 7 : 2; k.x -= r.rx[k.i] * k.side * 0.6; k.z -= r.rz[k.i] * k.side * 0.6;
      k.lx = -r.rx[k.i] * k.side * (press ? 7 : 3); k.lz = -r.rz[k.i] * k.side * (press ? 7 : 3);
      if (press) { k.trick = 1; emit(R, 'trick', k); } else k.trickOk = 0.3;
    }
    return;
  }

  // ---- steering, drifting, hopping ----
  let st = clamp(I.steer, -1, 1); const r0 = T.ribs[k.rib];
  if (k.assist && k.ground) {                                     // a hand on the wheel, only near the edge
    const j = r0.wrap(k.i + Math.round(k.v * 0.45 / r0.ds)), px = k.x + Math.cos(k.h) * k.v * 0.45, pz = k.z + Math.sin(k.h) * k.v * 0.45;
    const d = (px - r0.x[j]) * r0.rx[j] + (pz - r0.z[j]) * r0.rz[j], e = Math.abs(d) - (r0.half[j] - 1.5);
    if (e > 0) st = clamp(st - Math.sign(d) * Math.min(1.5, e * 0.45), -1, 1);
  }
  k.steer += (st - k.steer) * Math.min(1, DT * 14);
  const gas = I.gas || k.auto, sp = clamp(Math.abs(k.v) / 12, 0, 1);
  if (press && k.ground && k.v > 13 && lipSoon(R, k)) k.dbuf = 0.3;   // pressed at the lip: that is a trick, not a hop
  else if (press && k.ground && !(k.trickOk > 0)) { k.vy = TUNE.hop + Math.max(0, k.gv); k.ground = false; k.hop = 1; k.air = 0; emit(R, 'hop', k); }
  if (I.drift && k.ground && !k.drift) {
    if (Math.abs(st) > 0.3 && k.v > 13 && k.cj < 0.3) { k.drift = Math.sign(st); k.charge = 0; k.cj = 0; emit(R, 'drift', k); }
    else if (Math.abs(st) <= 0.3 || k.cj > 0) { const a = k.cj; k.cj = Math.min(1.4, k.cj + DT); for (let q = 0; q < 2; q++) if (a < TUNE.cj[q] && k.cj >= TUNE.cj[q]) emit(R, 'spark', k, { n: q + 1 }); }
  }
  if (k.drift) {
    const into = (k.steer * k.drift + 1) / 2;                      // 0 = holding it wide, 1 = tucked in
    k.h += k.drift * (TUNE.driftLo + (TUNE.driftHi - TUNE.driftLo) * into) * k.trn * sp * DT;
    if (k.ground) { const a = k.charge; k.charge += DT * (0.75 + 0.55 * into); for (let q = 0; q < 3; q++) if (a < TUNE.tiers[q] && k.charge >= TUNE.tiers[q]) emit(R, 'spark', k, { n: q + 1 }); }
    if (rel || k.v < 10) {
      let n = -1; for (let q = 0; q < 3; q++) if (k.charge >= TUNE.tiers[q]) n = q;
      if (n >= 0 && rel) { boost(R, k, ...TUNE.turbo[n], 'drift'); emit(R, 'turbo', k, { n: n + 1 }); }
      k.drift = 0; k.charge = 0;
    }
  } else k.h += k.steer * TUNE.steer * k.trn * sp * (k.ground ? 1 : 0.55) * (k.v < 0 ? -1 : 1) * (1 - 0.22 * clamp(k.v / 40, 0, 1)) * DT;
  if (rel && k.cj > 0) {
    const n = k.cj >= TUNE.cj[1] ? 1 : k.cj >= TUNE.cj[0] ? 0 : -1; k.cj = 0;
    if (n >= 0 && k.ground) { k.vy = TUNE.cjUp[n] + 0.6 * Math.max(0, k.gv); k.ground = false; k.air = 0; k.trickOk = 0.5; k.hop = 0; emit(R, 'jump', k, { n }); }
  }
  if (!I.drift) k.cj = 0;
  if (k.trickOk > 0 && k.dbuf > 0 && !k.ground && !k.trick) { k.trick = 1; k.tricks++; k.trickOk = 0; k.dbuf = 0; k.vy += 1.4; emit(R, 'trick', k); }

  // ---- speed ----
  const dirt = k.ground && Math.abs(k.d) > r0.half[k.i] + 0.2, boosting = k.boostT > 0 || k.truck > 0;
  let goal = vt * (k.small > 0 ? 0.72 : 1) * (k.hat > 0 ? 1.16 : 1) * (k.mul ?? 1);
  if (k.ground && k.v > 3) goal *= 1 - TUNE.slope * clamp(k.gv / k.v, -0.35, 0.35);     // hills cost, and pay back
  if (k.truck > 0) goal = vt * 1.5; else if (k.boostT > 0) goal *= 1 + k.boostP; else if (dirt && k.hat <= 0) goal *= TUNE.dirt + k.drt;
  if (k.spin > 0) k.v -= Math.min(k.v, 16 * DT);
  else if (I.brake && !k.auto || (k.auto && I.brake && k.v > -1)) k.v = k.v > 0 ? Math.max(0, k.v - TUNE.brake * DT) : Math.max(-9, k.v - 12 * DT);
  else if (gas || boosting) {
    if (k.v < goal) k.v = Math.min(goal, k.v + (boosting ? TUNE.boostAccel : TUNE.accel * k.acc * (1.08 - (k.v / goal) ** 2 * 0.8)) * DT);
    else k.v = Math.max(goal, k.v - (dirt ? 26 : TUNE.over) * DT);
  } else k.v = k.v > 0 ? Math.max(0, k.v - TUNE.coast * DT) : Math.min(0, k.v + 14 * DT);

  // ---- move ----
  const c = Math.cos(k.h), s = Math.sin(k.h), dk = Math.exp(-(k.ground ? 5 : 1.6) * DT);
  k.lx *= dk; k.lz *= dk; k.x += (c * k.v + k.lx) * DT; k.z += (s * k.v + k.lz) * DT;
  const oy = k.y;
  if (!k.ground) { k.air += DT; const g = k.mode === 'glide' ? 9 : TUNE.grav; k.vy -= g * DT; if (k.mode === 'glide') k.vy = Math.max(k.vy, I.brake ? -9 : -3.6 - 4 * clamp(k.air - 3.2, 0, 2.2)); k.y += k.vy * DT; }

  const q = locate(R, k), r = q.r;
  if (!r) { fall(R, k); return; }
  k.rib = r.branch ?? 0; k.i = q.i; k.f = q.f; k.d = q.d; const fl = r.flags[q.i];
  if (!k.rib) k.mi = k.i;
  setS(R, k, progress(T, r, q.i, q.f)); if (k.rib) k.mi = Math.floor((((k.s % T.len) + T.len) % T.len) / M.ds) % M.n;
  if (!q.on && !q.hole) {
    const sd = Math.sign(q.d), open = fl & (sd < 0 ? F.OPEN_L : F.OPEN_R);
    if (!open || k.assist || k.truck > 0 || (k.human < 0 && !(k.spin > 0))) {
      const ox = r.rx[q.i] * sd, oz = r.rz[q.i] * sd, dot = c * ox + s * oz, ride = fl & (sd < 0 ? F.RIDE_L : F.RIDE_R);
      k.x -= ox * q.ex; k.z -= oz * q.ex; k.d = q.d - sd * q.ex;
      if (ride && !k.ground && k.air > 0.12 && k.y > q.gy + 0.35 && dot > -0.1 && dot < 0.9 && k.v > 14 && !(k.spin > 0)) {
        k.mode = 'wall'; k.side = sd; k.wh = Math.max(0.8, k.y - q.gy); k.mt = 0; k.drift = 0; k.trick = 0; k.ground = false; emit(R, 'wall', k); return;
      }
      if (dot > 0 && k.v > 0) {
        const ta = Math.atan2(r.tz[q.i], r.tx[q.i]) + (Math.cos(wrapA(Math.atan2(r.tz[q.i], r.tx[q.i]) - k.h)) < 0 ? Math.PI : 0);
        k.h += wrapA(ta - k.h) * Math.min(1, (3 + dot * 8) * DT); if (dot <= 0.35) k.v *= 1 - dot * 0.06; else if (!(k.was2 > 0)) k.v *= 1 - dot * 0.5;
        if (dot > 0.35 && !(k.was2 > 0)) { k.was2 = 0.3; k.lx = -ox * 6; k.lz = -oz * 6; k.drift = 0; k.charge = 0; emit(R, 'wallhit', k, { p: dot }); } else if (dot <= 0.35 && R.tick % 6 === 0) emit(R, 'scrape', k, { sd });
      }
    } else { k.ground = false; k.gy = -1e3; if (k.y < r.y[q.i] - 7) fall(R, k); return; }
  }
  if (q.hole) { if (k.ground) { k.vy = k.bv; leave(R, k, r, q); } k.gy = -1e3; if (k.y < r.y[q.i] - (fl & F.GLIDE ? 26 : 9)) fall(R, k); return; }
  k.gy = q.gy;
  { const sl = slope(T, r, q.i, q.d, R.lead) * (c * r.tx[q.i] + s * r.tz[q.i]); k.gv = clamp(sl * k.v, -20, 16); }
  if (k.ground) {
    // A second, free kart falls alongside: whenever the road drops away faster
    // than it can fall, the free one is right and the wheels leave the ground.
    k.by += k.bv * DT - 0.5 * TUNE.grav * DT * DT; k.bv -= TUNE.grav * DT;
    if (k.by <= q.gy) { k.by = q.gy; k.bv = fl & F.WATER ? k.vy : k.gv; }
    if (k.by - q.gy > 0.16 && k.v > 9) { k.vy = k.bv; k.y = Math.max(q.gy + 0.04, Math.min(k.by, oy + k.bv * DT)); leave(R, k, r, q); }
    else { k.vy += ((fl & F.WATER ? clamp((q.gy - oy) / DT, -14, 13) : k.gv) - k.vy) * 0.6; k.y = q.gy; }
  } else if (k.y <= q.gy && k.vy <= Math.max(4, k.gv + 1.5)) {
    const down = k.gv - k.vy; k.y = k.by = q.gy; k.bv = k.gv; k.ground = true; const a = k.air; k.air = 0; k.mode = 'road'; k.vy = k.gv;
    if (k.trick) { boost(R, k, 0.85, 0.25, 'trick'); k.trick = 0; }
    if (a > 0.3) emit(R, 'land', k, { a, v: down }); k.trickOk = 0; k.hop = 0;
  } else if (k.y < q.gy) { k.y = q.gy; k.vy = Math.max(k.vy, 0); }
  if (k.ground && !k.rib && !(fl & F.GAP) && Math.abs(k.d) < r.half[k.i] && k.v > 5) k.safeI = k.i;

  if (k.ground) {
    if (r.bowl[q.i] > 0.3 && k.mode === 'road') { const a = lean(r, q.i, q.d) * 9 * DT; k.lx -= r.rx[q.i] * a; k.lz -= r.rz[q.i] * a; }   // half pipes pull you back down
    for (const b of T.belts) if (b.rib === k.rib && q.i >= b.i0 && q.i < b.i1 && q.d > b.d0 && q.d < b.d1) { k.x += r.tx[q.i] * b.v * DT; k.z += r.tz[q.i] * b.v * DT; }
  }

  // rails: anything in the air that comes near one, going its way
  if (!k.ground && k.noRail <= 0 && !(k.spin > 0) && !(k.truck > 0)) for (let n = 0; n < T.rails.length; n++) {
    const L = T.rails[n]; if (R.lead < L.lap) continue;
    for (let a = 0; a < L.n - 4; a++) {
      const P = L.pts[a], dx = P[0] - k.x, dz = P[2] - k.z; if (dx * dx + dz * dz > 3.4) continue;
      const dy = k.y - P[1]; if (dy < -1 || dy > 1.7) continue;
      const N = L.pts[a + 1]; if (Math.cos(wrapA(Math.atan2(N[2] - P[2], N[0] - P[0]) - k.h)) < 0.6) continue;
      k.mode = 'rail'; k.rail = n; k.rt = a; k.drift = 0; k.charge = 0; k.ground = false; k.lx = k.lz = 0; if (k.trick) { boost(R, k, 0.8, 0.24, 'trick'); k.trick = 0; } emit(R, 'rail', k); return;
    }
  }
}
function leave(R, k, r, q) {
  k.ground = false; k.air = 0; k.hop = 0;
  // worth a trick if a third of a second from now there is air under you
  const j = r.wrap(q.i + Math.round(k.v * 0.35 / r.ds)), big = k.v > 15 && k.y + k.vy * 0.35 - 1.47 - height(R.T, r, j, 0, k.d, R.lead) > 0.55;
  const g = R.T.ramps.find((p) => p.rib === k.rib && Math.abs(k.i - p.i1) < 5 && k.d > p.d0 - 0.5 && k.d < p.d1 + 0.5 && R.lead >= p.lap);
  if (big || g) k.trickOk = 0.42;
  if (g?.glide || (r.flags[k.i] & F.GLIDE)) { k.mode = 'glide'; k.vy = Math.max(k.vy, 5); emit(R, 'glide', k); }
  if (big || g) emit(R, 'lip', k);
}
function follow(R, k) { const p = project(R.T.main, k.x, k.z, k.mi, 16); k.mi = p[0]; k.d = p[2]; k.f = p[1]; k.i = p[0]; k.rib = 0; setS(R, k, progress(R.T, R.T.main, p[0], p[1])); }
function setS(R, k, s) {
  const L = R.T.len; if (!R.T.closed) { k.wrong = s < k.s - 0.02 ? k.wrong + DT : 0; k.s = s; k.far = Math.max(k.far, s); return; }
  let d = s - (((k.s % L) + L) % L); if (d > L / 2) d -= L; if (d < -L / 2) d += L;
  k.wrong = d < -0.04 ? k.wrong + DT : d > 0.02 ? 0 : k.wrong; k.s += d; if (k.s > k.far) k.far = k.s;
}
function fall(R, k) { if (k.mode === 'rescue') return; k.mode = 'rescue'; k.mt = 0; { const M = R.T.main; let i = k.mi; for (let q = 0; q < 12 && !(M.flags[i] & F.GAP); q++) i = M.wrap(i + 1); if (M.flags[i] & F.GAP) { while (M.flags[i] & F.GAP) i = M.wrap(i + 1); k.safeI = M.wrap(i + 3); } } k.drift = 0; k.charge = 0; k.trick = 0; k.boostT = 0; k.spin = 0; k.bolts = Math.max(0, k.bolts - 3); emit(R, 'fall', k); }

function stepWorld(R) {
  const T = R.T, M = T.main, t = R.tick * DT;
  if (R.power > 0) R.power = Math.max(0, R.power - DT);
  for (let i = 0; i < R.box.length; i++) if (R.box[i] > 0) R.box[i] -= DT;
  for (let i = 0; i < R.bolt.length; i++) if (R.bolt[i] > 0) R.bolt[i] -= DT;
  for (const k of R.karts) {
    if (k.out || k.mode === 'rescue') continue;
    const hx = (q, rr, dy = 2.4) => { const dx = q.x - k.x, dz = q.z - k.z; return dx * dx + dz * dz < rr * rr && Math.abs(q.y + 0.6 - k.y) < dy; };
    if (!R.noItems) for (let i = 0; i < T.boxes.length; i++) {
      const b = T.boxes[i]; if (R.box[i] > 0 || R.lead < b.lap || !hx(b, 1.75)) continue;
      R.box[i] = 3; emit(R, 'box', k, { i }); const n = k.items.findIndex((q) => !q);
      if (n >= 0 && !(k.truck > 0)) { const id = odds(R, k); k.items[n] = { id, n: ITEMS[id].uses ?? 1, roll: 1.5 }; }
    }
    for (let i = 0; i < T.bolts.length; i++) { const b = T.bolts[i]; if (R.bolt[i] > 0 || R.lead < b.lap || !hx(b, 1.6)) continue; R.bolt[i] = 14; k.bolts = Math.min(TUNE.maxBolts, k.bolts + 1); if (k.boostT <= 0) k.v += 0.5; emit(R, 'bolt', k, { n: 1, i }); }
    if (k.ground) for (const p of T.pads) if (R.lead >= p.lap && Math.abs(p.y - k.y) < 1.5 && Math.hypot(p.x - k.x, p.z - k.z) < p.w + 0.6 && k.boostT < 0.75) boost(R, k, 1.0, 0.36, 'pad');
    for (const p of T.vents) if ((t + p.phase) % p.period < 1.3 && hx(p, 2.3) && k.vy < 6 && k.spin <= 0) { k.vy = 11.5; k.ground = false; k.air = 0; k.trickOk = 0.5; emit(R, 'vent', k); }
    for (const p of T.bounces) if (k.vy < 7 && k.spin <= 0 && hx(p, p.w, 1.7)) { k.vy = p.vy; k.ground = false; k.air = 0; k.trickOk = 0.55; k.trick = 0; k.drift = 0; k.charge = 0; k.mode = 'road'; emit(R, 'bounce', k, { x: p.x, y: p.y, z: p.z }); }
    for (const p of T.stomps) { const dx = k.x - p.x, dz = k.z - p.z, l = Math.hypot(dx, dz), y = stompY(p, t); if (l > p.w + 0.9 || y > 2.2 || k.y > p.y + 6) continue; if (y < stompY(p, t - DT) || y === 0 && stompY(p, t - 0.12) > 0) hurt(R, k, 'tumble', -1); const o = (p.w + 0.9 - l) / (l || 1); k.x += dx * o; k.z += dz * o; if (dx * Math.cos(k.h) + dz * Math.sin(k.h) < 0) k.v *= 0.9; }
    for (const p of T.swings) { const r = T.ribs[p.rib], o = Math.sin(t * 2 * Math.PI / p.period) * p.amp; if (hx({ x: p.x + r.rx[p.i] * o, y: p.y + 0.6, z: p.z + r.rz[p.i] * o }, 2.0)) hurt(R, k, 'tumble', -1); }
    for (const m of T.movers) { const q = moverAt(R, m); if (hx(q, 2.5, 2.6)) { if (k.hat > 0 || k.truck > 0) continue; if (hurt(R, k, 'tumble', -1)) { k.lx = Math.cos(q.h) * 4; k.lz = Math.sin(q.h) * 4; } } }
  }
  T.stomps.forEach((p, i) => { if (stompY(p, t) === 0 && stompY(p, t - DT) > 0) emit(R, 'stomp', null, { x: p.x, y: p.y, z: p.z, i }); });
  for (let i = R.loose.length - 1; i >= 0; i--) {
    const b = R.loose[i]; b.t -= DT; if (b.t <= 0) { R.loose.splice(i, 1); continue; }
    if (b.t < 8.2) for (const k of R.karts) if (!k.out && Math.hypot(b.x - k.x, b.z - k.z) < 1.6 && Math.abs(b.y - k.y) < 2.4) { k.bolts = Math.min(TUNE.maxBolts, k.bolts + 1); emit(R, 'bolt', k, { n: 1 }); R.loose.splice(i, 1); break; }
  }
  for (let i = R.shots.length - 1; i >= 0; i--) { stepShot(R, R.shots[i]); if (R.shots[i].dead) R.shots.splice(i, 1); }
}
export function moverAt(R, m) {
  const M = R.T.main, s = ((m.i0 + m.v * Math.max(0, R.t)) % R.T.len + R.T.len) % R.T.len, i = Math.floor(s / M.ds) % M.n, f = s / M.ds - Math.floor(s / M.ds), j = M.wrap(i + 1);
  return { x: M.x[i] + (M.x[j] - M.x[i]) * f + M.rx[i] * m.d, y: height(R.T, M, i, f, m.d, 0), z: M.z[i] + (M.z[j] - M.z[i]) * f + M.rz[i] * m.d, h: Math.atan2(M.tz[i], M.tx[i]) + (m.v < 0 ? Math.PI : 0) };
}

function stepShot(R, q) {
  const M = R.T.main; q.t += DT; const pop = () => { q.dead = 1; emit(R, 'pop', null, { x: q.x, y: q.y, z: q.z, type: q.type }); };
  if (q.type === 'ball') {
    const L = R.first; if (!L) { q.dead = 1; return; }
    if (!q.arm) {
      q.s += (q.v * DT); if (q.s >= L.s - 4 || L.s - q.s > 900) { q.s = L.s; q.arm = 1; q.n = 0; q.tgt = L.id; emit(R, 'ballover', L); }
      const i = Math.floor((((q.s % R.T.len) + R.T.len) % R.T.len) / M.ds) % M.n; q.x += (M.x[i] - q.x) * 0.2; q.z += (M.z[i] - q.z) * 0.2; q.y += (M.y[i] + 13 - q.y) * 0.1;
    } else {
      const k = R.karts[q.tgt]; q.n += DT; const a = Math.max(0, q.n - 1.15);
      q.x += (k.x - q.x) * 0.3; q.z += (k.z - q.z) * 0.3; q.y = k.y + 13 * Math.max(0, 1 - (a / 0.3) ** 2);
      if (q.n > 1.45) { pop(); for (const e of R.karts) if (Math.hypot(e.x - q.x, e.z - q.z) < 6) hurt(R, e, 'launch', q.own); }
    }
    return;
  }
  if (q.v || !q.rest) {
    q.x += Math.cos(q.h) * q.v * DT; q.z += Math.sin(q.h) * q.v * DT;
    const p = project(M, q.x, q.z, q.i, 16); let r = M, [i, , d] = p, ex = Math.abs(d) - (M.half[i] + M.sh[i] - 0.5); q.i = i; let gy = height(R.T, M, i, p[1], d, R.lead);
    if (ex > 0 || q.y < gy - 3) for (let b = 1; b < R.T.ribs.length; b++) { const B = R.T.ribs[b]; if (R.lead < B.lapOpen) continue; const z = project(B, q.x, q.z, -1); if (!z[3] && Math.abs(z[2]) < B.half[z[0]] + B.sh[z[0]]) { r = B; ex = -1; d = z[2]; gy = height(R.T, B, z[0], z[1], d, R.lead); i = z[0]; break; } }
    const hole = r.flags[i] & F.GAP;
    if (ex > 0) {
      const sd = Math.sign(d); q.x -= r.rx[i] * sd * ex; q.z -= r.rz[i] * sd * ex;
      if (q.type === 'tyre') { const ta = Math.atan2(r.tz[i], r.tx[i]); q.h = 2 * ta - q.h; if (++q.n > 6) { pop(); return; } emit(R, 'bounce', null, { x: q.x, y: q.y, z: q.z }); } else q.h += wrapA(Math.atan2(r.tz[i], r.tx[i]) + (q.back ? Math.PI : 0) - q.h) * 0.3;
    }
    if (q.vy || q.y > gy + 0.3 || hole) { q.vy -= 24 * DT; q.y += q.vy * DT; if (!hole && q.y <= gy + 0.15) { q.y = gy + 0.15; q.vy = 0; if (q.type === 'paint') { q.v = 0; q.rest = 1; emit(R, 'splat', null, { x: q.x, y: q.y, z: q.z }); } if (q.type === 'hopper') { q.n++; if (q.n < 4) { q.vy = 6.5; q.v = q.back ? 0 : 15; q.h = Math.atan2(r.tz[i], r.tx[i]); emit(R, 'thump', null, { x: q.x, y: q.y, z: q.z }); } else return boom(R, q); } } } else q.y = gy + 0.15;
    if (q.y < gy - 20) { q.dead = 1; return; }
    if (q.type === 'vac' || q.type === 'roller') {
      let tx, tz; const tg = R.karts[q.tgt];
      if (q.type === 'vac' && tg && Math.hypot(tg.x - q.x, tg.z - q.z) < 26) { tx = tg.x; tz = tg.z; } else { const j = M.wrap(q.i + (q.back ? -7 : 7)); tx = M.x[j] + M.rx[j] * M.line[j] * 0.6; tz = M.z[j] + M.rz[j] * M.line[j] * 0.6; }
      if (!q.back || q.type === 'roller') { const e = wrapA(Math.atan2(tz - q.z, tx - q.x) - q.h); q.h += clamp(e, -4.2 * DT, 4.2 * DT) * 1.6; }
      if (q.type === 'roller' && Math.floor(q.t * 5) !== Math.floor((q.t - DT) * 5) && q.t < 5) R.loose.push({ x: q.x, y: q.y + 0.6, z: q.z, t: 8.1, own: q.own });
    }
  }
  if (q.t > (q.type === 'paint' ? 45 : q.type === 'roller' ? 5 : 9)) { q.type === 'paint' ? q.dead = 1 : pop(); return; }
  for (const k of R.karts) {
    if (k.out || (k.id === q.own && q.t < 0.45) || Math.abs(k.y - q.y) > 2) continue;
    const dx = k.x - q.x, dz = k.z - q.z; if (dx * dx + dz * dz > (q.type === 'roller' ? 4.4 : 2.9)) continue;
    if (k.id === q.own && q.type === 'roller') continue;
    if (q.type === 'hopper') return boom(R, q);
    const behind = dx * Math.cos(k.h) + dz * Math.sin(k.h) > 0;
    if (k.drag && behind && q.type !== 'paint') { k.drag = null; emit(R, 'block', k); pop(); return; }
    hurt(R, k, q.type === 'paint' ? 'spin' : 'tumble', q.own);
    if (q.type === 'roller') continue;
    pop(); return;
  }
}
function boom(R, q) { q.dead = 1; emit(R, 'boom', null, { x: q.x, y: q.y, z: q.z }); for (const k of R.karts) if (Math.hypot(k.x - q.x, k.z - q.z) < 6.5 && Math.abs(k.y - q.y) < 5) hurt(R, k, 'launch', q.own); }

function bumps(R) {
  const K = R.karts;
  for (let a = 0; a < K.length; a++) for (let b = a + 1; b < K.length; b++) {
    const p = K[a], q = K[b]; if (p.out || q.out || p.mode === 'rescue' || q.mode === 'rescue' || p.mode === 'rewind' || q.mode === 'rewind') continue;
    const dx = q.x - p.x, dz = q.z - p.z, rr = (p.truck > 0 ? 2.1 : 0.95) + (q.truck > 0 ? 2.1 : 0.95), dd = dx * dx + dz * dz;
    if (dd > rr * rr || Math.abs(p.y - q.y) > 1.6 || dd < 1e-6) continue;
    const pw = p.hat > 0 || p.truck > 0, qw = q.hat > 0 || q.truck > 0;
    if (pw !== qw) { hurt(R, pw ? q : p, pw && p.truck > 0 || qw && q.truck > 0 ? 'launch' : 'tumble', pw ? p.id : q.id); continue; }
    const l = Math.sqrt(dd), nx = dx / l, nz = dz / l, ov = rr - l, wp = p.wt * (p.small > 0 ? 0.3 : 1), wq = q.wt * (q.small > 0 ? 0.3 : 1), sh = wq / (wp + wq);
    if (p.mode === 'road' || p.mode === 'glide') { p.x -= nx * ov * sh; p.z -= nz * ov * sh; p.lx -= nx * 3.6 * sh; p.lz -= nz * 3.6 * sh; }
    if (q.mode === 'road' || q.mode === 'glide') { q.x += nx * ov * (1 - sh); q.z += nz * ov * (1 - sh); q.lx += nx * 3.6 * (1 - sh); q.lz += nz * 3.6 * (1 - sh); }
    if (R.tick % 9 === 0) emit(R, 'bump', p, { b: q.id });
  }
  // sitting in somebody's wake
  for (const k of K) {
    if (k.out || !k.ground || k.v < 18 || k.boostT > 0) { k.draft = Math.max(0, k.draft - DT * 2); continue; }
    const c = Math.cos(k.h), s = Math.sin(k.h); let on = false;
    for (const q of K) { if (q === k || q.out) continue; const dx = q.x - k.x, dz = q.z - k.z, f = dx * c + dz * s, l = Math.abs(-dx * s + dz * c); if (f > 2.4 && f < 15 && l < 1.5 && q.v > 16) { on = true; break; } }
    k.draft = on ? k.draft + DT : Math.max(0, k.draft - DT * 1.5);
    if (k.draft > 1.5) { k.draft = 0; boost(R, k, 1.0, 0.2, 'draft'); }
  }
}

export function step(R, inputs) {
  const T = R.T; R.tick++; const t0 = R.t; R.t += DT;
  for (const n of [-3, -2, -1]) if (t0 < n && R.t >= n) emit(R, 'count', null, { n: -n });
  if (t0 < 0 && R.t >= 0) { R.t = 0; emit(R, 'go'); }
  for (const k of R.karts) {
    if (k.out) continue;
    const mine = k.human >= 0 && !k.fin && inputs?.[k.human];
    if (mine && !(k.truck > 0)) Object.assign(k.inp, mine); else think(R, k, k.inp);
  }
  for (const k of R.karts) stepKart(R, k);
  bumps(R); if (R.t >= 0) stepWorld(R);

  // places, laps, gates, the flag
  const on = R.karts.filter((k) => !k.out).sort((a, b) => (a.fin && b.fin) ? a.fin - b.fin : a.fin ? -1 : b.fin ? 1 : b.s - a.s);
  on.forEach((k, i) => { if (k.rank !== i + 1) { k.rank = i + 1; } }); R.first = on[0]; R.second = on[1];
  const goal = T.closed ? T.laps * T.len : T.len - 110;
  for (const k of on) {
    const lap = lapOf(R, k);
    if (lap > k.lap) { k.lap = lap; if (lap > 1 && lap <= T.laps) emit(R, 'lap', k, { lap }); if (T.closed && lap > R.lead && lap <= T.laps) { R.lead = lap; emit(R, 'build', null, { lap }); } }
    if (!k.fin && k.s >= goal && R.t > 5) { k.fin = R.t; emit(R, 'finish', k, { place: k.rank }); }
    if (R.mode === 'clockout') {
      const g = T.gates[k.gate]; if (g && k.s >= g.s) { k.gate++; emit(R, 'gate', k, { g: k.gate }); }
    }
  }
  if (!T.closed) { const f = Math.floor((R.first?.s ?? 0) / T.len * 3) + 1; if (f > R.lead) { R.lead = f; } }
  if (R.mode === 'clockout') T.gates.forEach((g, n) => {
    if (R.cut > n) return;
    if (on.filter((k) => k.gate > n).length >= g.keep) { R.cut = n + 1; for (const k of on) if (k.gate <= n) { k.out = R.t; emit(R, 'out', k, { place: k.rank }); } R.alive = g.keep; emit(R, 'cut', null, { keep: g.keep }); }
  });
  if (!R.over) { const h = R.karts.filter((k) => k.human >= 0); if (h.length ? h.every((k) => k.fin || k.out) : R.karts.every((k) => k.fin || k.out)) { R.over = true; emit(R, 'over'); } } else R.overT += DT;
}

export function standings(R) {
  return [...R.karts].sort((a, b) => (a.fin && b.fin) ? a.fin - b.fin : a.fin ? -1 : b.fin ? 1 : (a.out && b.out) ? b.out - a.out || a.rank - b.rank : a.out ? 1 : b.out ? -1 : b.s - a.s);
}

export function rivals(seed, n, taken) {
  const r = rng(seed * 7 + 3), out = [];
  for (let i = 0; i < n; i++) {
    let w; let guard = 0; do { w = { driver: DRIVERS[Math.floor(rand(r) * DRIVERS.length)].id, machine: MACHINES[(i * 5 + Math.floor(rand(r) * 3)) % MACHINES.length].id, paint: PAINTS[Math.floor(rand(r) * PAINTS.length)].id }; } while (guard++ < 30 && [...taken, ...out].some((q) => q.driver === w.driver && q.machine === w.machine));
    out.push(w);
  }
  return out;
}
