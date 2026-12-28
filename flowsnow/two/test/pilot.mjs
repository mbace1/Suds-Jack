// A rider for the tests and the camera: looks about a second ahead along the
// string, steers with a thumb's lag, and presses when the ground presses back.
import { terrain, lineOf, LIP, SLIDE, SLIDE_TO } from '../js/mountain.js?v=1';
import { hollowAhead } from '../js/ride.js?v=1';
import { Run } from '../js/run.js?v=1';
export class Pilot {
  // greedy: goes for the lanterns off the fast line while being chased
  constructor(way = 'right', { look = 1, gain = 1.6, lag = 0.12, hands = 'good', steer = true, greedy = true } = {}) { Object.assign(this, { way, look, gain, lag, hands, steer, greedy, q: [] }); }
  // what the thumbs do this step: { lean, press }
  read(s, lamps, dt) {
    const d = -s.z, to = d + Math.max(9, s.speed * this.look);
    this.A ??= lamps.all.filter(l => !l.way || l.way === this.way);
    let tx;
    if (!this.greedy && to > SLIDE && to < SLIDE_TO + 20) tx = lineOf(to);
    else {
      const A = this.A; let i = A.findIndex(l => -l.z > to); const b = i < 0 ? { x: lineOf(to), z: -to } : A[i], a = A[(i < 0 ? A.length : i) - 1] ?? { x: lineOf(0), z: 0 };
      // where the string is far apart, the way is in between
      tx = b.z - a.z < -20 && !b.side && !a.side ? lineOf(to, this.way) : a.x + (b.x - a.x) * Math.max(0, Math.min(1, (to + a.z) / ((a.z - b.z) || 1)));
    }
    const e = Math.atan2(tx - s.x, to - d) - Math.atan2(s.vx, -s.vz);
    const de = this.e === undefined ? 0 : (e - this.e) / dt; this.e = e;            // and sees it closing, as anybody does
    // near enough is near enough: a thumb lets go, and the board runs straight
    const near = Math.abs(e) < (this.on ? 0.03 : 0.09); this.on = !near;
    this.q.push(near ? 0 : Math.max(-1, Math.min(1, e * this.gain + de * 0.035))); const lean = this.q.length > this.lag / dt ? this.q.shift() : 0;
    const lip = d > LIP - 19 && d < LIP + 1, h = this.hands;
    const press = !s.grounded || h === 'none' ? false : h === 'hold' ? true : h === 'wrong' ? hollowAhead(s, terrain, -0.1) < -0.015 : lip || hollowAhead(s, terrain, typeof h === 'number' ? h : -0.1) > 0.015;
    return { lean: this.steer && s.grounded ? lean : 0, press };
  }
}
export function ride(way, opt = {}, dt = 1 / 120) {
  const run = new Run(), p = new Pilot(way, opt), s = run.s, L = run.lamps, at = {}; let big = 0, close = 999, out = 0;
  if (way === 'left') { run.way = terrain.way = 'left'; }
  for (let n = 0; n < 130 / dt && !s.home; n++) {
    const c = p.read(s, L, dt); if (opt.steer === false && -s.z > 180 && -s.z < 260) c.lean = Math.max(-0.4, Math.min(0.4, (Math.atan2(lineOf(-s.z + 24, way) - s.x, 24) - s.yaw) * 0.9));
    run.step(c, dt, {}); L.follow(s, dt, s.time, run.dark);
    if (!s.grounded && -s.z > LIP && -s.z < SLIDE) big = Math.max(big, s.air);
    if (run.slide.on && !run.slide.over && run.slide.t > 4) close = Math.min(close, run.slide.gap);
    for (const m of [420, SLIDE, SLIDE_TO, 950]) if (-s.z > m && !at[m]) at[m] = { t: +s.time.toFixed(1), v: +s.speed.toFixed(1), n: L.tail.length };
  }
  return { way, t: s.time, home: s.home, falls: s.tumbles, big, taken: L.taken, tail: L.tail.length, eaten: L.eaten, bumped: run.bumped, close, pumped: s.pumped, L, s, at };
}
