// The slide. Pure: where its front is, how fast, and what it has reached.
//
// Landing the leap sets it off: the slope breaks behind you. It does not end the run. It takes the string from the back, and it takes a
// lantern when the snow has actually got to it, so a long string is a long tail to
// have caught and there is no meter to explain.
import { LIP, SLIDE_TO } from './mountain.js?v=1';

export const PACE = 25.5;              // m/s: faster than hands that do nothing
export const LOOM = 14;                // metres it likes to be behind you
export const BREAKS = 48;               // how far behind you it starts
export const STUMBLE = 4.5;            // m/s it loses over each one: so what a ride costs is how much slower it was
const smooth = (a, b, v) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
export class Slide {
  constructor() { this.reset(); }
  reset() { this.on = false; this.over = false; this.d = LIP - 14; this.v = 0; this.t = 0; this.gap = 999; this.bite = 0; this.near = 0; this.ended = 0; this.flew = false; }
  step(s, lamps, dt, ev = {}) {
    const d = -s.z;
    if (!s.grounded && d > LIP && s.air > 0.3) this.flew = true;
    if (!this.on) { if (!this.over && d > LIP + 12 && ((this.flew && s.grounded) || d > LIP + 100)) { this.on = true; this.v = 16; this.d = d - BREAKS; ev.crack?.(); } else return; }
    this.t += dt; this.gap = d - this.d;
    if (!this.over && (d > SLIDE_TO || this.d > SLIDE_TO - 12)) { this.over = true; ev.quiet?.(); }
    if (this.over) { this.ended += dt; this.v *= Math.exp(-dt * 1.5); this.d = Math.min(SLIDE_TO + 10, this.d + this.v * dt); this.near = Math.max(0, this.near - dt * 0.5); return; }
    // it hurries when you are far away and will not run you over
    let want = PACE + Math.max(-1.5, Math.min(9, (this.gap - LOOM) * 0.3));
    if (this.gap < 4) want = Math.min(want, -s.vz + (this.gap - 1.5) * 2);
    this.v += (want - this.v) * Math.min(1, dt * (this.gap < 4 ? 8 : 1.6)); this.d += Math.max(0, this.v) * dt;
    this.near = smooth(34, 3, this.gap);
    this.bite -= dt;
    const last = lamps.tail.at(-1);
    if (last && this.bite <= 0 && -last.z < this.d + 1.2) { this.bite = 0.3; this.v -= STUMBLE; const p = lamps.eat(); ev.eaten?.(p, lamps.tail.length); }
  }
}
