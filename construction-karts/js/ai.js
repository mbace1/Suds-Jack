// The rivals. They drive the same pad a person does: a stick, gas, drift and
// an item button. The only help they get is a small speed factor (`mul`).
import { rand } from './rng.js?v=4';
import { F, stompY } from './track.js?v=4';
const wrapA = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

export function think(R, k, I) {
  const T = R.T, M = T.main, A = k.ai;
  I.gas = 1; I.brake = 0; I.back = 0; I.rewind = 0; I.fwd = 0;
  if (R.t < 0) { I.gas = R.t > -0.35 - A.skill % 0.01 * 90 ? 1 : 0; I.steer = 0; I.drift = 0; I.item = 0; return; }

  // kept in the pack: a little more behind the people, a little less in front
  if (k.human < 0) {
    let hs = -1e9; for (const q of R.karts) if (q.human >= 0 && !q.out) hs = Math.max(hs, q.s);
    const gap = hs > -1e8 ? k.s - hs : 0;
    k.mul = R.cls.ai * A.skill * (gap > 0 ? 1 - Math.min(0.06, gap / 2200) : 1 + Math.min(0.07, -gap / 1600));
    if (k === R.first && R.second && R.second.human < 0) k.mul -= clamp((k.s - R.second.s - 12) / 900, 0, 0.035);   // nobody runs away with it
  } else k.mul = k.fin ? 0.9 : 1;

  A.t -= 1 / 60; if (A.t <= 0) { A.t = 1.5 + rand(R.rng) * 3; A.off = clamp(A.off + (rand(R.rng) - 0.5) * 5, -5, 5); }

  // a branch coming up? make up your mind once
  if (A.br < 0) for (let b = 1; b < T.ribs.length; b++) {
    const B = T.ribs[b]; if (R.lead < B.lapOpen) continue;
    const a = (B.i0 - k.mi + M.n) % M.n; if (a > 26 || a < 3) { if (A.seenB === b && a > 60) A.seenB = -1; continue; }
    if (A.seenB !== b) { A.seenB = b; if (rand(R.rng) < 0.45) { A.br = b; A.brT = 0; } }
  }
  if (A.rail < 0 && !k.truck) for (let n = 0; n < T.rails.length; n++) {
    const L = T.rails[n]; if (R.lead < L.lap || L.rib !== 0) continue;
    const a = (L.i0 - k.mi + M.n) % M.n; if (a > 24 || a < 4) { if (A.seenR === n && a > 60) A.seenR = -1; continue; }
    if (A.seenR !== n) { A.seenR = n; if (rand(R.rng) < 0.3) { A.rail = n; A.rel = 3; } }
  }
  const r = k.rib ? T.ribs[k.rib] : M;
  const look = 7 + Math.max(8, k.v) * 0.5; let tx, tz, line = true;
  let off = A.off;
  if (A.br > 0) {
    const B = T.ribs[A.br]; line = false;
    if (k.rib === A.br) { const j = Math.min(B.n - 1, k.i + Math.round(look / B.ds)); if (k.i > B.n - 8) A.br = -1; tx = B.x[j]; tz = B.z[j]; }
    else { const a = (B.i0 - k.mi + M.n) % M.n, past = a > M.n / 2; A.brT = (A.brT ?? 0) + 1 / 60; if (past && M.n - a > 16 || A.brT > 3.5) A.br = -1; const j = Math.min(B.n - 1, Math.max(2, Math.round((look - (past ? 0 : a * M.ds)) / B.ds))); tx = B.x[j]; tz = B.z[j]; }
  } else if (A.rail >= 0) {
    const P = T.rails[A.rail].pts, dx = P[1][0] - k.x, dz = P[1][2] - k.z, l = Math.hypot(dx, dz), ah = dx * Math.cos(k.h) + dz * Math.sin(k.h); A.rel -= 1 / 60;
    tx = P[2][0]; tz = P[2][2]; line = false;
    if (ah < 0 || A.rel < 0 || k.mode === 'rail') A.rail = -1;
    I.steer = clamp(wrapA(Math.atan2(tz - k.z, tx - k.x) - k.h) * 3, -1, 1); I.drift = l < 7 ? 1 : 0; items(R, k, I); return;
  }
  if (line) {
    const j = r.wrap(k.i + Math.round(look / r.ds)), lim = r.half[j] - 1.8;
    // go round trouble
    for (const q of R.shots) if (q.type === 'paint') { const dx = q.x - k.x, dz = q.z - k.z, f = dx * Math.cos(k.h) + dz * Math.sin(k.h), l = -dx * Math.sin(k.h) + dz * Math.cos(k.h); if (f > 2 && f < 24 && Math.abs(l) < 2) off -= (l >= 0 ? 1 : -1) * 3.5; }
    for (const q of R.karts) { if (q === k || q.out) continue; const dx = q.x - k.x, dz = q.z - k.z; if (dx * dx + dz * dz > 120) continue; const f = dx * Math.cos(k.h) + dz * Math.sin(k.h), l = -dx * Math.sin(k.h) + dz * Math.cos(k.h); if (f > 1.5 && f < 9 && Math.abs(l) < 1.8 && q.v < k.v - 0.5) off -= (l >= 0 ? 1 : -1) * 2.4; }
    for (const p of T.stomps) { if (p.rib !== (r.branch ?? 0)) continue; const a = (p.i - k.i + r.n) % r.n; if (a > 26 || stompY(p, R.t + a * r.ds / Math.max(8, k.v)) > 4) continue; const l = r.line[j] * 0.85 + off - p.d; if (Math.abs(l) < 4.4) off += (l >= 0 ? 1 : -1) * (4.8 - Math.abs(l)); }
    for (const m of T.movers) { const s = ((m.i0 + m.v * R.t) % T.len + T.len) % T.len, a = (s / M.ds - k.mi + M.n) % M.n; if (a < 34) { const l = M.line[j] * 0.8 + off - m.d; if (Math.abs(l) < 4.2) off += (l >= 0 ? 1 : -1) * (4.6 - Math.abs(l)); } }
    const d = clamp(r.line[j] * 0.85 + off, -lim, lim); tx = r.x[j] + r.rx[j] * d; tz = r.z[j] + r.rz[j] * d;
  }
  const err = wrapA(Math.atan2(tz - k.z, tx - k.x) - k.h);
  // how hard does the road bend, a moment from now?
  let c = 0; const n0 = Math.round(k.v * 0.25 / r.ds), n1 = Math.round(k.v * 1.05 / r.ds); for (let q = n0; q < n1; q++) c += r.curv[r.wrap(k.i + q)]; c /= Math.max(1, n1 - n0);
  if (k.drift) {
    const want = clamp(err * 2.6, -2, 2) * k.drift; I.steer = k.drift * clamp((want - 0.34) / 1.28 * 2 - 1, -1, 1);
    I.drift = (want < -0.25 || Math.abs(c) < 0.008 || c * k.drift < 0) && k.charge > 0.35 ? 0 : 1; if (k.charge > 3.05) I.drift = 0;
  } else {
    I.steer = clamp(err * 2.3, -1, 1); I.drift = 0;
    if (Math.abs(c) > 0.0118 && k.v > 17 && k.ground && !(k.spin > 0) && Math.sign(err) === Math.sign(c)) { I.steer = Math.sign(c); I.drift = 1; } else if (!k.ground && k.hop && k.was) { I.drift = 1; I.steer = Math.sign(c) || I.steer; }
  }
  if (k.trickOk > 0 && !k.ground && !k.trick) { I.drift = !k.was && rand(R.rng) < 0.12 + (A.skill - 0.95) * 4 ? 1 : 0; }
  if (Math.abs(err) > 1.3 && k.v > 16) I.brake = 1;
  if (k.v < 2.5 && R.t > 3 && !k.fin && k.mode === 'road' && !(k.spin > 0)) { k.stuck += 1 / 60; if (k.stuck > 1.5) { k.h = Math.atan2(r.tz[k.i], r.tx[k.i]); k.v = 8; k.stuck = 0; } } else k.stuck = 0;
  if (k.fin && !T.closed && k.s > T.len - 80) { I.gas = 0; I.brake = k.v > 1 ? 1 : 0; I.drift = 0; }
  items(R, k, I);
}

function items(R, k, I) {
  const A = k.ai, s = k.items[0];
  if (k.drag) { A.hold -= 1 / 60; const near = ahead(R, k); I.back = near ? 0 : 1; I.item = A.hold > 0 && !(near && k.drag !== 'paint') ? 1 : 0; return; }
  if (k.gold > 0) { I.item = R.tick % 24 < 4 ? 1 : 0; return; }
  I.item = 0; if (!s || s.roll > 0 || R.t < 4) { A.hold = 0.6 + rand(R.rng) * 3; return; }
  A.hold -= 1 / 60; if (A.hold > 0) return;
  const straight = Math.abs(R.T.ribs[k.rib].curv[k.i]) < 0.012;
  if ((s.id === 'juice' || s.id === 'juice3') && !straight) return;
  if (s.id === 'horn' && !R.karts.some((q) => q !== k && Math.hypot(q.x - k.x, q.z - k.z) < 8)) { if (k.rank > 2) A.hold = 0.5; return; }
  I.item = k.wasItem ? 0 : 1; if (I.item) A.hold = 1 + rand(R.rng) * 4;
}
function ahead(R, k) { const c = Math.cos(k.h), s = Math.sin(k.h); return R.karts.some((q) => { if (q === k || q.out) return false; const dx = q.x - k.x, dz = q.z - k.z, f = dx * c + dz * s; return f > 5 && f < 32 && Math.abs(-dx * s + dz * c) < 1.6 + f * 0.05; }); }
