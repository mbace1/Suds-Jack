// A rider for the tests and the camera: looks about a second ahead along the
// string, steers with a thumb's lag, and presses when the ground presses back.
import { terrain, lineOf, LIP } from '../js/mountain.js?v=1';
import { hollowAhead } from '../js/ride.js?v=1';
export class Pilot {
  constructor(way = 'right', { look = 1, gain = 1.6, lag = 0.12, hands = 'good', steer = true } = {}) { Object.assign(this, { way, look, gain, lag, hands, steer, q: [] }); }
  // what the thumbs do this step: { lean, press }
  read(s, lamps, dt) {
    const d = -s.z, to = d + Math.max(9, s.speed * this.look), A = lamps.all.filter(l => !l.way || l.way === this.way);
    let i = A.findIndex(l => -l.z > to); if (i < 0) i = A.length - 1;
    const b = A[i], a = A[i - 1] ?? { x: lineOf(0), z: 0 }, k = Math.max(0, Math.min(1, (to + a.z) / ((a.z - b.z) || 1)));
    const e = Math.atan2(a.x + (b.x - a.x) * k - s.x, to - d) - Math.atan2(s.vx, -s.vz);
    const de = this.e === undefined ? 0 : (e - this.e) / dt; this.e = e;            // and sees it closing, as anybody does
    this.q.push(Math.max(-1, Math.min(1, e * this.gain + de * 0.035))); const lean = this.q.length > this.lag / dt ? this.q.shift() : 0;
    const lip = d > LIP - 19 && d < LIP + 1, h = this.hands;
    const press = !s.grounded || h === 'none' ? false : h === 'hold' ? true : h === 'wrong' ? hollowAhead(s, terrain, -0.1) < -0.015 : lip || hollowAhead(s, terrain, typeof h === 'number' ? h : -0.1) > 0.015;
    return { lean: this.steer && s.grounded ? lean : 0, press };
  }
}
