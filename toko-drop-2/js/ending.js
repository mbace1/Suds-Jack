// ending.js — the campaign's ending (v199), over the room it was won in: what TUNING.ending says, on the frame's clock.
// The sim has stopped. It draws nothing of its own: the jelly is the floor's (render/goo.js), or 1.x's puddles with the
// goo off, and js/main.js hands in the sounds and the shake. `back` is how far the camera is drawn back, 0 to 1.
import { TUNING } from './tuning.js?v=199';

const E = TUNING.ending, ease = (k) => k * k * (3 - 2 * k), mix = ([a, b], k) => a + (b - a) * k, hold = (v, h) => Math.max(-h, Math.min(h, v));

// `at`: where OMEGA stood; `box`: the room's half-sizes; `worlds`: { hex, kind } a world in the campaign's order
export function ending({ at, box, worlds, calm = false, goo = null, splats = null, burst = () => {} }) {
  const each = calm ? E.calm.each : E.each, run = calm ? E.calm.run : E.run, n = worlds.length;
  const end = E.wait + each * (n - 1) + run + E.hold;
  // how far it is to the wall from `at` along a line
  const far = (x, z, dx, dz) => Math.min(dx > 0 ? (box.hx - x) / dx : dx < 0 ? (-box.hx - x) / dx : Infinity, dz > 0 ? (box.hz - z) / dz : dz < 0 ? (-box.hz - z) / dz : Infinity);
  const arms = worlds.flatMap((w, i) => Array.from({ length: E.arms }, (_, k) => {
    const a = (i / (n * E.arms) + k / E.arms) * Math.PI * 2 - Math.PI / 2;
    return { hex: w.hex, from: E.wait + each * i, a, len: far(at.x, at.z, Math.cos(a + E.curl), Math.sin(a + E.curl)), d: 0, next: 0, x: at.x, z: at.z, w: Math.random() * 6.28, f: 5 + Math.random() * 4 };
  }));
  const F = {
    t: 0, end, back: 0, done: false, n: 0,
    step(dt) {
      if (F.done) return;
      F.t += dt;
      while (F.n < n && F.t >= E.wait + each * F.n) {
        const w = worlds[F.n++], D = E.drops;
        if (goo && !calm) for (let k = 0; k < E.arms; k++) { const a = arms[(F.n - 1) * E.arms + k].a; goo.spray(at.x, 0.7, at.z, D.n, w.hex, { dx: Math.cos(a), dz: Math.sin(a), cone: D.cone, speed: D.speed, up: D.up }); }
        burst(w, F.n - 1);
      }
      for (const A of arms) {
        const u = Math.min(1, (F.t - A.from) / run);
        if (u <= 0 || A.d >= 1) continue;
        while (A.next <= u) {
          const k = 1 - (1 - A.next) ** 2, a = A.a + E.curl * k + E.wander * Math.sin(A.w + k * A.f) * k, x = hold(at.x + Math.cos(a) * A.len * k, box.hx), z = hold(at.z + Math.sin(a) * A.len * k, box.hz);
          const dx = x - A.x, dz = z - A.z, len = Math.hypot(dx, dz), P = E.pour, L = 1 + (Math.random() * 2 - 1) * P.lump, r = mix(P.rad, k) * L;
          if (goo) {
            goo.pour((x + A.x) / 2, (z + A.z) / 2, r, mix(P.vol, k) * L * L, A.hex, len ? dx / len : 1, len ? dz / len : 0, len);
            if (k > 0.2 && Math.random() < P.side) { const s = (Math.random() < 0.5 ? -1 : 1) * r * (1.2 + Math.random()), q = r * (0.25 + Math.random() * 0.3); goo.pour(hold(x - Math.sin(a) * s, box.hx), hold(z + Math.cos(a) * s, box.hz), q, mix(P.vol, k) * 0.12, A.hex); }
          }
          else splats?.puddle(x, z, mix(P.rad, k), A.hex);
          A.x = x; A.z = z; A.next += P.every / run;
        }
        A.d = u;
      }
      F.back = (calm ? E.calm.back : E.back) * ease(Math.min(1, F.t / (end - E.hold * 0.5)));
      if (F.t >= end) F.done = true;
    },
  };
  return F;
}
