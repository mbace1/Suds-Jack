// Motion helpers for the kid Toko test reel. Closed-form damped springs (overshoot + settle), impulses for squash/wobble,
// arcs for hops, and keyframe chains. Every channel is a pure function of time, so follow-through can sample the past (t - lag).
import {springT, inOutSine, inOutCubic, seg} from '../lib';
export type K = [number, number, number?, number?]; // [time, value, zeta, omega]
/** chain of spring keyframes: each key springs from the previous value to its own, starting at its time */
export const sk = (t: number, keys: K[]) => {
  let v = keys[0][1];
  for (let i = 1; i < keys.length; i++) { const [tk, val, z = 0.55, w = 13] = keys[i]; v += (val - keys[i - 1][1]) * springT(t - tk, z, w); }
  return v;
};
/** eased (no overshoot) key chain: [t0, t1, value] segments */
export const ek = (t: number, start: number, segs: [number, number, number][], e = inOutCubic) => {
  let v = start;
  for (const [a, b, val] of segs) { const p = e(seg(t, a, b)); v = v + (val - v) * p; }
  return v;
};
/** damped sine impulse starting at t0 (amp at peak), for landing squash, wobble, recoil */
export const imp = (t: number, t0: number, amp: number, zeta = 0.35, omega = 18) => {
  const u = t - t0; if (u <= 0) return 0;
  const wd = omega * Math.sqrt(1 - zeta * zeta); return amp * Math.exp(-zeta * omega * u) * Math.sin(wd * u);
};
/** a hop along an arc between [a,b]: progress, height offset (negative = up) and a stretch from vertical speed */
export const hop = (t: number, a: number, b: number, h: number) => {
  const p = seg(t, a, b), x = inOutSine(p), y = -4 * h * p * (1 - p);
  const vy = (t > a && t < b) ? Math.abs(4 * h * (1 - 2 * p)) / (b - a) : 0;
  return {p, x, y, stretch: Math.min(0.22, vy / 9000)};
};
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export {seg, inOutSine, inOutCubic, springT};
