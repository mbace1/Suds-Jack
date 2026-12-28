// The lanterns: hung on the way down, carried behind you, and taken home. The
// string is pure (no three.js, no clock) so the tests can count it.
import { lineOf, hollows, ridgeHollows, deepHollows, height, LIP, FORK, JOIN, SLIDE, DARK, RUN, houses, terrain } from './mountain.js?v=1';
import { createRide, stepRide } from './ride.js?v=1';

const REACH = 3;
// the flight off the big jump, flown once at a fair speed and hung with four lights
export function flight() {
  const s = createRide(terrain, lineOf(LIP - 30), -(LIP - 30)), at = []; s.vz = -21; s.vy = -5.6;
  for (let n = 0; n < 700 && at.length < 4; n++) { stepRide(s, { lean: 0, press: -s.z > LIP - 19 && s.grounded ? 1 : 0 }, 1 / 120, terrain); if (!s.grounded && s.air > (at.length + 1) * 0.42) at.push({ x: s.x, y: s.y + 0.9, z: s.z }); }
  return at;
}
export function hang() {
  const out = [], put = (d, way, sway = 0, lift = 0) => { const x = lineOf(d, way ?? 'right') + sway; out.push({ x, z: -d, y: height(x, -d) + 1.05 + lift, way: way ?? null, set: way ? `${way}` : 'one' }); };
  for (const d of hollows) put(d);                                         // the first five hang where you should press
  for (let k = out.length; k < 8; k++) put(ROLLS_END + (k - hollows.length) * 7.5);
  for (const [way, from] of [['right', ridgeHollows], ['left', deepHollows]]) {
    const ds = [...from]; let k = 0;
    while (ds.length < 8) { const d = FORK + 34 + k++ * 9.7; if (d < JOIN - 10 && ds.every(e => Math.abs(e - d) > 8)) ds.push(d); if (k > 40) break; }
    ds.sort((a, b) => a - b).forEach(d => put(d, way, way === 'right' || from.includes(d) ? 0 : Math.sin(d / 20) * 5));
  }
  put(LIP - 36, null, -1.4); put(LIP - 27, null, -0.7); put(LIP - 18); put(LIP - 9);
  for (const p of flight()) out.push({ ...p, way: null, set: 'one', air: true });
  // the chase: five pairs, every one of them off the fast line and in deep snow.
  // Nobody has to. That is what makes it a question
  for (let k = 0; k < 5; k++) for (const e of [0, 9]) { put(SLIDE + 34 + k * 60 + e, null, k % 2 ? 7.6 : -7.6); out.at(-1).side = true; }
  for (let k = 0; k < 6; k++) put(DARK + 26 + k * 30);                       // and six that somebody left burning in the wood
  return out.sort((a, b) => b.z - a.z);
}
const ROLLS_END = 189;
export const CARRY = 40;                                                   // what one way down can bring: one for every window

export class Lanterns {
  constructor() { this.all = hang(); this.reset(); }
  reset() { this.got = new Set(); this.tail = []; this.loose = []; this.taken = 0; this.lost = 0; this.hist = []; this.lit = new Float32Array(CARRY); this.home = 0; this.wait = 0; this.eaten = 0; this.lead = 0; }
  step(s, ev = {}) {
    for (let i = 0; i < this.all.length; i++) {
      const L = this.all[i]; if (this.got.has(i) || Math.abs(L.z - s.z) > 4) continue;
      const near = Math.hypot(L.x - s.x, L.z - s.z);
      if (near < (L.air ? 4.4 : REACH) && Math.abs(s.y + 0.8 - L.y) < (L.air ? 4 : 2.6)) { this.got.add(i); this.taken++; this.tail.push({ x: L.x, y: L.y, z: L.z, t: 0 }); ev.light?.(L, this.tail.length); }
    }
  }
  drop(n) { for (let k = 0; k < n && this.tail.length; k++) { const p = this.tail.pop(); this.lost++; this.loose.push({ ...p, vy: 1.4 + k * 0.5, vx: k - 1, t: 0 }); } }
  // the slide has reached the end of the string
  eat() { const p = this.tail.pop(); if (p) this.eaten++; return p; }
  // The carried ones follow the way you came, in two loose strands. In the dark
  // they go ahead instead, two by two down the way, a pair every couple of metres:
  // so how far you can see is how many you have, and nothing has to say so
  follow(s, dt, time, dark = 0) {
    this.lead += Math.max(-dt, Math.min(dt * 0.7, dark - this.lead));
    const H = this.hist, h0 = H[0];
    if (!h0 || Math.hypot(s.x - h0[0], s.y - h0[1], s.z - h0[2]) > 0.3) { H.unshift([s.x, s.y + (s.sink || 0), s.z]); if (H.length > 90) H.pop(); }
    const k = 1 - Math.exp(-dt * 9), c = Math.cos(s.yaw), n = Math.sin(s.yaw);
    this.tail.forEach((p, j) => {
      let h = H[Math.min(H.length - 1, 4 + Math.round(j * 1.35))] ?? [s.x, s.y, s.z], a = (j % 2 ? 1 : -1) * (0.95 + (j % 5) * 0.2);
      const go = Math.max(0, Math.min(1, this.lead * 2.2 - j * 0.03));
      if (go > 0) {
        const d = Math.min(RUN + 14, -s.z + 3.5 + (j >> 1) * 2.3), side = j % 2 ? 1 : -1, x = lineOf(d) + side * (2.9 + (j % 3) * 0.3), e = go * go * (3 - 2 * go), q = 1 - Math.exp(-dt * 7);
        const y = height(x, -d) + 1.25 + Math.sin(time * 2.2 + j) * 0.1;
        if (go >= 1) { p.t += dt; p.x += (x - p.x) * q; p.y += s.vy * dt; p.y += (y - p.y) * q; p.z += s.vz * dt; p.z += (-d - p.z) * q; return; }
        h = [h[0] + (x - h[0] - c * a) * e, h[1] + (y - 0.5 - h[1]) * e + Math.sin(e * Math.PI) * 1.4, h[2] + (-d - h[2] - n * a) * e];
      }
      p.t += dt; p.x += s.vx * dt; p.y += s.vy * dt; p.z += s.vz * dt;
      p.x += (h[0] + c * a - p.x) * k; p.y += (h[1] + 0.5 + (j % 3) * 0.24 + Math.sin(time * 2.6 + j) * 0.12 - p.y) * k; p.z += (h[2] + n * a - p.z) * k;
    });
    for (let i = this.loose.length - 1; i >= 0; i--) { const p = this.loose[i]; p.t += dt; p.vy += dt * 0.8; p.x += p.vx * dt; p.y += p.vy * dt; if (p.t > 5) this.loose.splice(i, 1); }
  }
  // at the bottom each one goes to a window of its own. Returns true while any is still flying
  bringHome(dt, ev = {}) {
    this.wait -= dt;
    if (this.wait <= 0 && this.tail.some(p => p.to === undefined)) { const p = this.tail.find(q => q.to === undefined); p.to = this.home++; p.from = [p.x, p.y, p.z]; p.f = 0; this.wait = Math.max(0.09, 0.26 - this.home * 0.008); }
    for (let i = this.tail.length - 1; i >= 0; i--) {
      const p = this.tail[i]; if (p.to === undefined) continue;
      const w = pane(p.to); p.f = Math.min(1, p.f + dt / 1.15); const e = p.f * p.f * (3 - 2 * p.f);
      p.x = p.from[0] + (w.x - p.from[0]) * e; p.y = p.from[1] + (w.y - p.from[1]) * e + Math.sin(e * Math.PI) * 4.5; p.z = p.from[2] + (w.z - p.from[2]) * e;
      if (p.f >= 1) { this.lit[p.to] = 1; this.tail.splice(i, 1); ev.window?.(p.to); }
    }
    return this.tail.length > 0;
  }
}
// window i: four to a house, three in the wall that faces the hill, one up under the roof, and one in the side
export const PANES = [[-1.12, 1.4, 2.46, 0], [1.12, 1.4, 2.46, 0], [0, 3.35, 2.46, 0], [2.06, 1.4, 0.4, Math.PI / 2]];
export function pane(i) {
  const h = houses[Math.floor(i / 4) % houses.length], [px, py, pz, turn] = PANES[i % 4], c = Math.cos(h.yaw), n = Math.sin(h.yaw);
  return { x: h.x + (px * c + pz * n) * h.size, y: h.y + py * h.size, z: h.z + (-px * n + pz * c) * h.size, yaw: h.yaw + turn, size: h.size };
}
