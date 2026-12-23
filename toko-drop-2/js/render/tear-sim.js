// tear-sim.js — the pieces of a torn gel, moving (tear.js draws them, fracture.js makes their shapes).
//
// v189. A piece is a soft body of eight points, the corners of its own box, pulled back toward the box they were set in
// (shape matching: Müller, Heidelberger, Teschner & Gross 2005; the turn found by Müller, Bender, Chentanez & Macklin
// 2016), so it stretches, bends, tumbles, lands and wobbles as set jelly does, for next to nothing: a swarm's worth of
// them steps in a fraction of a millisecond. What is drawn is the piece's own mesh, bent with its box.
// Two pieces are held together where they broke by THREADS, each a spring between a point in one and a point in the
// other, that gives past a length: short where the shot came in and long where it went out, so a body rips open from
// one side to the other and hangs on by its last thread.
//
// Pure JS: no three.js, no DOM, no clock; a look only (the kill was over before it began).
import { TUNING } from '../tuning.js?v=194';
import { PLACE, carried } from './place.js?v=194';

const D = () => TUNING.death.tear, rnd = (a) => a[0] + Math.random() * (a[1] - a[0]);

export class TearSim {
  // v192: `edge`, where the floor has an end with no wall, else null: sdf(x, z), over 0 past it. A piece knocked past it
  // tips over and falls. `walls`: the rails still stand (a plain floor with an open well)
  constructor() { this.pieces = []; this.bonds = []; this.snaps = []; this.lands = []; this.edge = null; }
  clear() { this.pieces.length = this.bonds.length = this.snaps.length = 0; }

  // break a body: `F` its fracture; (x, z) where it stood, `scale` [x, y, z] its size, `yaw` its shape's turn (the
  // shot runs along the shape's +x), `dir` [dx, dz] the shot's way, `force` × the kick
  add(F, key, { x, z, scale, yaw, dir, hex, r, force = 1, life = 1 }) {
    const T = D(), c = Math.cos(yaw), s = Math.sin(yaw), born = [], over = this.pieces.length + F.pieces.length - T.max;
    for (let i = 0; i < over && i < this.pieces.length; i++) this.pieces[i].life = Math.min(this.pieces[i].life, this.pieces[i].age + 0.12);   // the oldest make room
    F.pieces.forEach((P, n) => {
      const b = P.box, X = new Float64Array(24), V = new Float64Array(24), ctr = [0, 0, 0], up = rnd(T.up) * force * PLACE.pop, j = () => (Math.random() - 0.5) * 2 * T.jitter;
      const kick = [j(), j(), j()], sp = () => (Math.random() - 0.5) * 2 * T.spin * force, wx = sp(), wy = sp(), wz = sp(), mx = (b[0] + b[3]) / 2, mz = (b[2] + b[5]) / 2;
      for (let q = 0; q < 8; q++) {
        const lx = q & 1 ? b[3] : b[0], ly = q & 2 ? b[4] : b[1], lz = q & 4 ? b[5] : b[2], px = lx * scale[0], pz = lz * scale[2];
        X[3 * q] = x + px * c + pz * s; X[3 * q + 1] = ly * scale[1]; X[3 * q + 2] = z - px * s + pz * c;
        for (let k = 0; k < 3; k++) ctr[k] += X[3 * q + k] / 8;
        // the near side parts first and hardest: out from the shot's line, more the nearer the entry this corner is
        const near = Math.max(0, 0.5 - lx * 0.5), side = Math.sign(mz || 1) * Math.min(1, Math.abs(mz) * 2.2), o = T.open * near * side * force;
        V[3 * q] = dir[0] * T.push * force * (0.7 + 0.6 * Math.max(0, mx)) + s * o + kick[0];
        V[3 * q + 2] = dir[1] * T.push * force * (0.7 + 0.6 * Math.max(0, mx)) + c * o + kick[2];
        V[3 * q + 1] = up * (0.6 + 0.4 * (b[4] > 1.2 ? 1.5 : 1)) + kick[1] * 0.5;
      }
      for (let q = 0; q < 24; q += 3) { const ox = X[q] - ctr[0], oy = X[q + 1] - ctr[1], oz = X[q + 2] - ctr[2]; V[q] += wy * oz - wz * oy; V[q + 1] += wz * ox - wx * oz; V[q + 2] += wx * oy - wy * ox; }   // and a turn of its own
      // it is pulled long as it rips free, away from where it hung, and thinner across, so it comes off wobbling
      const ex = ctr[0] - x, ey = ctr[1] - r * 0.7, ez = ctr[2] - z, e = Math.hypot(ex, ey, ez) || 1, ax = ex / e, ay = ey / e, az = ez / e, g = T.stretch * (0.7 + 0.6 * Math.random()) * force;
      for (let q = 0; q < 24; q += 3) { const ox = X[q] - ctr[0], oy = X[q + 1] - ctr[1], oz = X[q + 2] - ctr[2], on = (ox * ax + oy * ay + oz * az) * 1.5; V[q] += g * (on * ax - ox * 0.5); V[q + 1] += g * (on * ay - oy * 0.5); V[q + 2] += g * (on * az - oz * 0.5); }
      const rest = new Float64Array(24); for (let q = 0; q < 24; q++) rest[q] = X[q] - ctr[q % 3];
      const p = { key: `${key}:${n}`, X, V, P: new Float64Array(24), rest, quat: [0, 0, 0, 1], c: ctr, hex, r, age: 0, life: rnd(T.life) * life * PLACE.life * (0.85 + 0.3 * Math.min(1.5, r)), poured: 0, box: b, vol: P.vol };
      born.push(p); this.pieces.push(p);
    });
    // `dir` and the shape's +x agree, so a bond's x says how far along the shot it is
    if (PLACE.thread > 0) for (const [a, b, bx, by, bz] of F.bonds) {
      const u = Math.min(1, Math.max(0, (bx + 1) / 2));
      this.bonds.push({ a: born[a], b: born[b], wa: weights(born[a].box, bx, by, bz), wb: weights(born[b].box, bx, by, bz), snap: r * PLACE.thread * (T.bond.near + (T.bond.far - T.bond.near) * u) * (0.8 + 0.4 * Math.random()), age: 0, hold: (T.bond.hold[0] + (T.bond.hold[1] - T.bond.hold[0]) * u) * (0.8 + 0.4 * Math.random()), w: r * T.bond.w * (0.7 + 0.6 * Math.random()), len: 0, hex, pa: [0, 0, 0], pb: [0, 0, 0] });
    }
    return born;
  }

  // `hx, hz`: the floor's half sizes; hero {x, z} or null: he shoves what lies in his way
  step(dt, hx, hz, hero = null) {
    const T = D(), n = T.substeps, h = dt / n, k = 1 - Math.pow(1 - Math.min(0.5, T.spring * PLACE.soft), h * 120), ax = Math.exp(-(T.damp + PLACE.drag) * h), ay = Math.exp(-PLACE.drag * h), G = T.gravity * PLACE.gravity * h, fr = Math.min(1, T.friction * PLACE.friction), cw = [0, 0], sh = Math.exp(-T.wobble * h);
    this.snaps.length = this.lands.length = 0;
    for (let i = this.pieces.length - 1; i >= 0; i--) { const p = this.pieces[i]; if ((p.age += dt) >= p.life && !p.off || p.c[1] < -T.edge.deep) { p.gone = true; this.pieces.splice(i, 1); } }
    if (!this.pieces.length) { this.bonds.length = 0; return; }
    const E = T.edge.on ? this.edge : null;
    if (E) for (const p of this.pieces) { const d = E.sdf(p.c[0], p.c[2]); p.rim = d > -p.r; if (d > 0 && !p.off) { p.k = this.melt(p); p.off = true; } }   // over: it falls, it does not melt
    for (let s = 0; s < n; s++) {
      for (const p of this.pieces) {
        const { X, V, P } = p; let vx = 0, vy = 0, vz = 0;
        for (let q = 0; q < 24; q += 3) { vx += V[q] / 8; vy += V[q + 1] / 8; vz += V[q + 2] / 8; }
        // the wobble dies away on its own; the whole of it only slows
        for (let q = 0; q < 24; q += 3) {
          V[q] = (vx + (V[q] - vx) * sh) * ax; V[q + 1] = (vy + (V[q + 1] - vy) * sh) * ay - G; V[q + 2] = (vz + (V[q + 2] - vz) * sh) * ax;
          P[q] = X[q]; P[q + 1] = X[q + 1]; P[q + 2] = X[q + 2];
          X[q] += V[q] * h; X[q + 1] += V[q + 1] * h; X[q + 2] += V[q + 2] * h;
        }
      }
      for (let i = this.bonds.length - 1; i >= 0; i--) {
        const b = this.bonds[i];
        if (b.a.gone || b.b.gone) { this.bonds.splice(i, 1); continue; }
        point(b.a.X, b.wa, b.pa); point(b.b.X, b.wb, b.pb);
        const dx = b.pb[0] - b.pa[0], dy = b.pb[1] - b.pa[1], dz = b.pb[2] - b.pa[2]; b.len = Math.hypot(dx, dy, dz);
        if (b.len > b.snap || (b.age += h) > b.hold) { this.snaps.push(b); this.bonds.splice(i, 1); continue; }
        const m = T.bond.pull * k * 4 * (1 - b.age / b.hold);
        for (let q = 0; q < 8; q++) { const u = b.wa[q] * m, w = b.wb[q] * m, A = b.a.X, B = b.b.X; A[3 * q] += dx * u; A[3 * q + 1] += dy * u; A[3 * q + 2] += dz * u; B[3 * q] -= dx * w; B[3 * q + 1] -= dy * w; B[3 * q + 2] -= dz * w; }
      }
      for (const p of this.pieces) {
        const { X, V, P, rest, c } = p;
        c[0] = c[1] = c[2] = 0; for (let q = 0; q < 24; q++) c[q % 3] += X[q] / 8;
        turn(p);
        const [qx, qy, qz, qw] = p.quat, r00 = 1 - 2 * (qy * qy + qz * qz), r01 = 2 * (qx * qy - qz * qw), r02 = 2 * (qx * qz + qy * qw), r10 = 2 * (qx * qy + qz * qw), r11 = 1 - 2 * (qx * qx + qz * qz), r12 = 2 * (qy * qz - qx * qw), r20 = 2 * (qx * qz - qy * qw), r21 = 2 * (qy * qz + qx * qw), r22 = 1 - 2 * (qx * qx + qy * qy);
        let px = 0, pz = 0, low = 9; for (let q = 1; q < 24; q += 3) low = Math.min(low, X[q]);
        // what lies on the floor goes where the floor takes it (place.js)
        carried(c[0], c[2], cw); const on = low < 0.05 && !p.off ? 1 : 0; if (on && !p.down && p.age > 0.12) { p.down = true; this.lands.push(p); } const tx = cw[0] * h * on, tz = cw[1] * h * on;
        if (hero) { const ex = c[0] - hero.x, ez = c[2] - hero.z, e = Math.hypot(ex, ez) || 1, near = T.hero + p.r * 0.55 - e; if (near > 0) { px = (ex / e) * near * 0.35; pz = (ez / e) * near * 0.35; } }
        const free = p.off || (E && p.rim), wx = (E && !E.walls) || p.off ? 0 : Math.max(0, Math.abs(c[0]) + p.r * 0.4 - hx) * -Math.sign(c[0]), wz = (E && !E.walls) || p.off ? 0 : Math.max(0, Math.abs(c[2]) + p.r * 0.4 - hz) * -Math.sign(c[2]);
        for (let q = 0; q < 24; q += 3) {
          const a = rest[q], b = rest[q + 1], e = rest[q + 2];
          X[q] += (c[0] + r00 * a + r01 * b + r02 * e - X[q]) * k + px + wx; X[q + 1] += (c[1] + r10 * a + r11 * b + r12 * e - X[q + 1]) * k; X[q + 2] += (c[2] + r20 * a + r21 * b + r22 * e - X[q + 2]) * k + pz + wz;
          if (X[q + 1] < 0 && !(free && (p.off || P[q + 1] < -0.02 || E.sdf(X[q], X[q + 2]) > 0))) { X[q + 1] = 0; X[q] -= (X[q] - P[q]) * fr; X[q + 2] -= (X[q + 2] - P[q + 2]) * fr; }
          V[q] = (X[q] - P[q]) / h; V[q + 1] = (X[q + 1] - P[q + 1]) / h; V[q + 2] = (X[q + 2] - P[q + 2]) / h; X[q] += tx; X[q + 2] += tz;   // (carried, not thrown: it stops when the floor does)
        }
      }
    }
  }

  // how far gone a piece is: 0 whole … 1 sunk into its puddle
  melt(p) { if (p.off) return p.k ?? 0; const m = Math.min(0.8, D().melt * PLACE.melt), t = p.age / p.life; return t <= m ? 0 : Math.min(1, (t - m) / (1 - m)); }
}

// a point's hold on the eight corners of a box
function weights(b, x, y, z) {
  const u = cl((x - b[0]) / (b[3] - b[0])), v = cl((y - b[1]) / (b[4] - b[1])), w = cl((z - b[2]) / (b[5] - b[2])), o = new Float64Array(8);
  for (let q = 0; q < 8; q++) o[q] = (q & 1 ? u : 1 - u) * (q & 2 ? v : 1 - v) * (q & 4 ? w : 1 - w);
  return o;
}
const cl = (v) => Math.min(1, Math.max(0, v));
function point(X, w, o) { o[0] = o[1] = o[2] = 0; for (let q = 0; q < 8; q++) for (let k = 0; k < 3; k++) o[k] += X[3 * q + k] * w[q]; return o; }

// the piece's own turn since it was set, carried from step to step
function turn(p) {
  const { X, rest, c, quat: Q } = p, A = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (let q = 0; q < 24; q += 3) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) A[3 * j + i] += (X[q + i] - c[i]) * rest[q + j];   // columns a_j
  for (let it = 0; it < 3; it++) {
    const [x, y, z, w] = Q, R = [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)];
    let ox = 0, oy = 0, oz = 0, den = 1e-9;
    for (let j = 0; j < 9; j += 3) { ox += R[j + 1] * A[j + 2] - R[j + 2] * A[j + 1]; oy += R[j + 2] * A[j] - R[j] * A[j + 2]; oz += R[j] * A[j + 1] - R[j + 1] * A[j]; den += R[j] * A[j] + R[j + 1] * A[j + 1] + R[j + 2] * A[j + 2]; }
    den = Math.abs(den) + 1e-9; ox /= den; oy /= den; oz /= den;
    const a = Math.hypot(ox, oy, oz); if (a < 1e-7) break;
    const s = Math.sin(a / 2) / a, ex = ox * s, ey = oy * s, ez = oz * s, ew = Math.cos(a / 2);
    const nx = ew * x + ex * w + ey * z - ez * y, ny = ew * y - ex * z + ey * w + ez * x, nz = ew * z + ex * y - ey * x + ez * w, nw = ew * w - ex * x - ey * y - ez * z, l = Math.hypot(nx, ny, nz, nw);
    Q[0] = nx / l; Q[1] = ny / l; Q[2] = nz / l; Q[3] = nw / l;
  }
}
