// How sharp the picture is, decided by how long frames take. Down at once when a fight stutters; up again only in a quiet moment,
// one step at a time, and with more patience after every step that turned out to be too much.
export const STEPS = [1, 0.86, 0.72, 0.6, 0.5, 0.4];
export const PACE = { slow: 0.021, window: 45, share: 0.45, wait: 6, trial: 5, most: 96, fits: 13 };
export class Pace {
  constructor(start = 0) { this.i = Math.max(0, Math.min(STEPS.length - 1, start | 0)); this.n = 0; this.bad = 0; this.good = 0; this.wait = PACE.wait; this.trial = 0; this.all = 0; this.late = 0; this.time = 0; }
  get quality() { return STEPS[this.i]; }
  // One frame. `quiet` is when a change of size will not be felt. True if the size changed.
  frame(dt, quiet) {
    if (!(dt > 0) || dt > 0.4) return false; const slow = dt > PACE.slow; this.all++; this.time += dt; if (slow) this.late++;
    this.n++; if (slow) this.bad++; this.trial = Math.max(0, this.trial - dt);
    if (this.n >= PACE.window) { const over = this.bad / this.n; this.n = this.bad = 0; if (over > PACE.share) { this.good = 0; if (this.trial > 0) this.wait = Math.min(PACE.most, this.wait * 2); this.trial = 0; if (this.i < STEPS.length - 1) { this.i++; return true; } } else if (over > 0.1) this.good = 0; }
    this.good += dt; if (quiet && this.i > 0 && this.good > this.wait) { this.i--; this.good = 0; this.trial = PACE.trial; this.n = this.bad = 0; return true; }
    return false;
  }
  report() { return { fps: this.time ? Math.round(this.all / this.time) : 0, late: this.all ? +(this.late / this.all).toFixed(2) : 0, sharp: this.quality }; }
}
// The sharpest step that fits, from the cost of one frame (ms) at full size and at a smaller one: cost = fixed + pixels.
export function fit(full, small, q) { const per = Math.max(0, (full - small) / (1 - q * q)), fixed = Math.max(0, full - per), i = STEPS.findIndex(s => fixed + per * s * s <= PACE.fits); return i < 0 ? STEPS.length - 1 : i; }
