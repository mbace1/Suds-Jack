// The speed test. Four heavy scenes, each drawn for a moment and timed until the graphics card has really finished
// (reading one pixel back forces it to). Then the worst one again, smaller, to work out the sharpest picture that fits.
import { fit, STEPS } from './core/pace.js?v=17';
export const SCENES = ['meadow', 'sea', 'isles', 'spiral'], SMALL = 0.6;
const ask = { ms: 1100, most: 60, least: 4 };
export class SpeedTest {
  constructor(gl, set) { this.gl = gl; this.set = set; this.px = new Uint8Array(4); this.k = 0; this.rows = []; this.done = null; this.begin(SCENES[0], 1); }
  begin(name, q) { this.name = name; this.q = q; this.n = -2; this.sum = 0; this.set(name, q); }
  before() { this.t0 = performance.now(); }
  after() {
    this.gl.readPixels(0, 0, 1, 1, this.gl.RGBA, this.gl.UNSIGNED_BYTE, this.px); const ms = performance.now() - this.t0; if (++this.n <= 0) return; // the first two only warm up
    this.sum += ms; if (this.n < ask.least || (this.n < ask.most && this.sum < ask.ms)) return; const cost = this.sum / this.n;
    if (this.q === 1) { this.rows.push([this.name, +cost.toFixed(1)]); if (++this.k < SCENES.length) return this.begin(SCENES[this.k], 1); this.worst = this.rows.reduce((a, b) => b[1] > a[1] ? b : a); return this.begin(this.worst[0], SMALL); }
    const i = fit(this.worst[1], cost, SMALL); this.done = { rows: this.rows, worst: this.worst[1], small: +cost.toFixed(1), step: i, sharp: STEPS[i] };
  }
}
