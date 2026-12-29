// THE ICE'S ONE SOURCE OF TRUTH: where the lake stops, how the land goes up from
// it, and where the wind is right now. Pure functions and a few uniforms; no
// scene code here.
//
// Metres. The seat is the origin, out on the ice, and the ice is y = 0, so the real
// floor needs no offset. The sitter faces -z, down the length of a northern lake.
import * as THREE from 'three';
import { rng, smooth, lerp } from '../../cove/js/shade.js?v=5';
import { n3 } from '../../cove/js/solid.js?v=6';
const { uniform, uniformArray, vec2, sin, dot, smoothstep, exp, max } = THREE.TSL;
export { rng, smooth, lerp, n3 };

export const TIER = /OculusBrowser|Quest/i.test(navigator.userAgent) || /[?&]quest\b/.test(location.search)
  ? { name: 'quest', density: 0.5 } : { name: 'desk', density: 1 };
// Up here the sun never gets far off the ground, so one low sun is the whole day.
export const SUN = new THREE.Vector3(0.50, 0.105, -0.86).normalize(), WALK_R = 13, REACH = 1100, LAT = 66;
export const FACE = 195 * Math.PI / 180 - Math.atan2(SUN.x, -SUN.z);      // the compass bearing you face: the sun here is as high as it gets in winter
export const WIND = { x: 0.90, z: 0.436 };

// ---- the shore ------------------------------------------------------------------------------
const ISLES = [[-13.6, -10.6, 6.0], [-58, -118, 17], [46, -84, 9], [104, -196, 26], [-10, -236, 12]];
/** metres inland; below 0 is ice */
export function shore(x, z) {
  const a = Math.atan2(x, z + 160), q = 1 - Math.cos(a);
  let s = Math.hypot(x, (z + 160) * 0.86) - (150.5 + q * 14 + 15 * Math.sin(a * 3 + 0.3) * Math.min(1, q * 2) + 7 * Math.sin(a * 7 + 1) * Math.min(1, q * 3));
  for (const [X, Z, R] of ISLES) { const b = Math.atan2(z - Z, x - X), d = R * (1 + 0.14 * Math.sin(b * 2 + X) + 0.07 * Math.sin(b * 5 + Z)) - Math.hypot(x - X, z - Z), k = 3, h = Math.max(k - Math.abs(s - d), 0) / k; s = Math.max(s, d) + h * h * k * 0.25; }
  return s;
}
/** the land under its snow, and what goes on down below the ice */
export function land(x, z) {
  const s = shore(x, z); if (s < 0) return Math.max(-3, s * 0.9);
  const main = Math.hypot(x, (z + 160) * 0.86) - 165, far = smooth(20, 420, main);
  let f = 0, w = 0, g = 1, k = 1 / 330; for (let o = 0; o < 4; o++) { f += g * n3(x * k + 9, 3, z * k + 4, 60 + o); w += g; g *= 0.42; k *= 2.3; }
  return 0.62 * (1 - Math.exp(-s / 1.9)) + 0.34 * (n3(x * 0.13, 1, z * 0.13, 5) - 0.3) * smooth(1, 7, s) + 0.022 * Math.min(s, 60) + far * 118 * smooth(0.36, 0.78, f / w);
}
export const groundHeight = (x, z) => shore(x, z) < 0 ? 0 : land(x, z);
export function groundNormal(x, z, out = new THREE.Vector3(), e = 0.15) { return out.set(groundHeight(x - e, z) - groundHeight(x + e, z), 2 * e, groundHeight(x, z - e) - groundHeight(x, z + e)).normalize(); }

// ---- where things are -----------------------------------------------------------------------
export const HOLE = { x: -2.5, z: -3.7, w: 0.95, d: 0.70 };                    // the avanto: half its width, half its depth
export const SAUNA = { x: -11.6, z: -9.8, turn: 0.98, y: land(-11.6, -9.8) }, BENCH = { x: 1.28, z: -0.42 }, SLED = { x: 2.75, z: -2.5, turn: -0.55 };
export const LANTERNS = [[-3.95, -3.0], [-1.05, -4.75], [-5.4, -5.9], [-7.6, -6.6], [1.9, -5.6]].map(([x, z], i) => new THREE.Vector3(x, 0.13 + (i % 2) * 0.03, z));
export const dry = () => true;
export const SOLIDS = [{ x: HOLE.x, z: HOLE.z, r: 1.35 }, { x: SAUNA.x, z: SAUNA.z, r: 2.9 }, { x: BENCH.x, z: BENCH.z, r: 0.45 }, { x: SLED.x, z: SLED.z, r: 0.6 }, ...LANTERNS.map(p => ({ x: p.x, z: p.z, r: 0.24 }))];

// ---- what moves -----------------------------------------------------------------------------------
export const uTime = uniform(0), uWind = uniform(1);
export const LOOK = { v: 0, u: uniform(0) };          // 0 the low sun, 1 night
/** how strong the lights are just now: they come and go over minutes */
export const AURORA = { v: 0.7, u: uniform(0.7) };
export const auroraAt = t => 0.62 + 0.26 * Math.sin(t * 0.021 + 1.2) + 0.12 * Math.sin(t * 0.083);
// ONE WIND, the ridge's sum: snow running over the ice, the smoke, the lights in
// the lanterns and the ear all ask it.
export const SPEED = 9, LEAD = 70;
export const GUSTS = Array.from({ length: 3 }, () => new THREE.Vector4(-1000, 0, 1, 0)), gusts = uniformArray(GUSTS, 'vec4');
const _r = rng(808); let due = 1, slot = 0;
export function blow(strength = 0.55 + 0.45 * _r(), secs = 3.5 + 4 * _r()) { GUSTS[slot].set(uTime.value, strength, secs, 0); slot = (slot + 1) % GUSTS.length; }
export function windUpdate(t) { if (t >= due) { blow(); due = t + 26 + 30 * _r(); } }
export function gustAt(x, z, t = uTime.value) {
  const s = (x * WIND.x + z * WIND.z + LEAD) / SPEED; let g = 0.13 + 0.05 * Math.sin(t * 0.41 - s * 1.7);
  for (const q of GUSTS) { const u = t - q.x - s; g += q.y * smooth(0, 1.6, u) * Math.exp(-Math.max(0, u - 1.4) / q.z); }
  return g * uWind.value;
}
export const gustNode = p => { const s = dot(p, vec2(WIND.x, WIND.z)).add(LEAD).div(SPEED).toVar(); let g = sin(uTime.mul(0.41).sub(s.mul(1.7))).mul(0.05).add(0.13);
  for (let i = 0; i < GUSTS.length; i++) { const q = gusts.element(i), u = uTime.sub(q.x).sub(s).toVar(); g = g.add(q.y.mul(smoothstep(0, 1.6, u)).mul(exp(max(u.sub(1.4), 0).div(q.z).negate()))); }
  return g.mul(uWind); };


/** where a line meets the ice, as long as it is ice there */
export function meet({ origin: o, direction: d }) { if (d.y > -0.004) return null; const s = -o.y / d.y, x = o.x + d.x * s, z = o.z + d.z * s; return s < 320 && shore(x, z) < 0 ? new THREE.Vector3(x, 0, z) : null; }
/** far ice the line points at: somewhere to send a stone, not somewhere to step */
export const sight = ray => { const p = meet(ray); return p && Math.hypot(p.x - ray.origin.x, p.z - ray.origin.z) > 9 ? p : null; };
