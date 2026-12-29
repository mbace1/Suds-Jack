// THE DUNES' ONE SOURCE OF TRUTH: where every crest runs, how high it stands,
// what the sun can see from where, and where the wind is right now. Pure
// functions and a few uniforms; no scene code here.
//
// Metres. The seat is the origin and the rug is y = 0, so the real chair and the
// real floor need no offset. The sitter faces −z: along a trough between two
// dunes, the last of the sun coming over a low place in the one on the left.
import * as THREE from 'three';
import { rng, smooth, lerp } from '../../cove/js/shade.js?v=5';
import { n3 } from '../../cove/js/solid.js?v=6';
const { uniform, uniformArray, vec2, sin, dot, smoothstep, exp, max } = THREE.TSL;
export { rng, smooth, lerp, n3 };

export const TIER = /OculusBrowser|Quest/i.test(navigator.userAgent) || /[?&]quest\b/.test(location.search)
  ? { name: 'quest', density: 0.5 } : { name: 'desk', density: 1 };
export const SUN = new THREE.Vector3(-0.60, 0.128, -0.77).normalize(), WALK_R = 14, REACH = 1500;

// ---- the wind, which made all of it --------------------------------------------------------
// u runs with it and v runs along the crests it piles up. A dune is a long slope
// up from the windward foot to the crest, and then sand at the angle where sand slides.
export const WIND = { x: 0.90, z: 0.436 }, REPOSE = 0.62, LONG = 92;
export const uv = (x, z) => [x * WIND.x + z * WIND.z, x * WIND.z - z * WIND.x], xz = (u, v) => [u * WIND.x + v * WIND.z, u * WIND.z - v * WIND.x];
const hill = (v, at, w) => Math.exp(-(((v - at) / w) ** 2));
// crest k: where it runs, and how high it stands over its foot
export function crest(k, v) {
  const far = Math.min(1, Math.abs(v) / 260), s = k * 2.399;
  let c = k * LONG - 48 + 7 * Math.sin(v * 0.0112 + 0.6) * (0.4 + 0.6 * far) + 12 * Math.sin(v * 0.0171 + s) * (k === 0 || k === 1 ? far : 1) + 4.5 * Math.sin(v * 0.047 + s * 1.7);
  // far off, the next ones bend away, or you look along a crest and it reads as a cliff
  if (k > 0 && k < 5) c += [0, 46, 40, 26, 12][k] * hill(v, 330, 92);
  if (k === 0) c += -23 * hill(v, 54, 36) + 20 * hill(v, 150, 46); if (k === 1) c += 6 * hill(v, 20, 40) - 22 * hill(v, 118, 44);
  return c;
}
export function tall(k, v) {
  const s = k * 1.77 + 0.4, a = 12 + 4.6 * Math.sin(v * 0.0143 + s) + 2.6 * Math.sin(v * 0.031 + s * 2.3);
  if (k === 0) return lerp(a, 15.5 - 11.2 * hill(v, 21, 21) + 6.5 * hill(v, 98, 32) - 3 * hill(v, 66, 9) + 0.8 * Math.sin(v * 0.09), smooth(330, 200, Math.abs(v)));
  if (k === 1) return lerp(a, 12.5 + 5.5 * hill(v, 74, 40) - 4 * hill(v, 24, 20) + 0.7 * Math.sin(v * 0.10 + 1), smooth(330, 200, Math.abs(v)));
  return a;
}
// the ground the dunes stand on: lower ahead, where the water is
export const floor = (u, v) => -4.6 + 2.2 * Math.sin(u * 0.0061 + 1) * Math.sin(v * 0.0052) - 1.9 * hill(v, 52, 42) * hill(u, -30, 30) + 34 * hill(v, 400, 120) * hill(u, 40, 190);
export const cell = (u, v) => { let k = Math.floor((u + 48) / LONG); while (u < crest(k, v)) k--; while (u >= crest(k + 1, v)) k++; return k; };
const soft = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; };
export function inCell(k, u, v, c0 = crest(k, v), c1 = crest(k + 1, v), a0 = tall(k, v), a1 = tall(k + 1, v)) {
  const w = c1 - c0, d = u - c0, foot = Math.min(0.62, a0 / REPOSE / w), t = d / w, s = Math.max(0, (t - foot * 0.72) / (1 - foot * 0.72));
  const up = a1 * (0.72 * Math.pow(s, 1.75) + 0.28 * s * s * (3 - 2 * s)), down = a0 - REPOSE * d;
  // smaller dunes riding on the big one's back
  const ride = 0.30 * Math.sin(d * 0.42 + 2.2 * Math.sin(v * 0.07 + k) + v * 0.05) * smooth(0.10, 0.4, s) * smooth(0.97, 0.70, s) * (0.5 + 0.5 * Math.sin(v * 0.023 + k * 3));
  return floor(u, v) + soft(up + ride, down, 2.4);
}
const wild = (x, z) => { const [u, v] = uv(x, z); return inCell(cell(u, v), u, v); };
const SEAT = wild(0, 0);
// the hollow with the water in it: a basin let into the floor of the trough
export const POOL = (() => { const [x, z] = xz(-26, 52); return { x, z, r: 8.6, y: wild(x, z) - SEAT + 0.1 }; })();
export const shoreOf = (x, z) => { const a = Math.atan2(z - POOL.z, x - POOL.x); return Math.hypot((x - POOL.x) * 0.72, (z - POOL.z) * 1.15) - POOL.r * (1 + 0.13 * Math.sin(a * 2 + 1) + 0.07 * Math.sin(a * 5)); };      // below 0 is water
// where the rug lies somebody has trodden it flat
export const level = (x, z, h) => { const r = Math.hypot(x, z * 0.92 + 0.3); let g = h - SEAT; if (Math.abs(x - POOL.x) < 34 && Math.abs(z - POOL.z) < 26) { const s = shoreOf(x, z); g = lerp(POOL.y + Math.max(-1.2, s * 0.13), g, smooth(0.8, 10, s)); } return r > 11 ? g : lerp(-0.012, g, smooth(2.6, 11, r)); };
export const groundHeight = (x, z) => level(x, z, wild(x, z));
export function groundNormal(x, z, out = new THREE.Vector3(), e = 0.15) { return out.set(groundHeight(x - e, z) - groundHeight(x + e, z), 2 * e, groundHeight(x, z - e) - groundHeight(x, z + e)).normalize(); }
// how much of the sun a place can see: only a crest can be in the way, so ask the crests
const SU = SUN.x * WIND.x + SUN.z * WIND.z, SV = SUN.x * WIND.z - SUN.z * WIND.x, SL = Math.hypot(SU, SV), RISE = SUN.y / SL;
export function sunlit(x, y, z, k0) {
  const [u, v] = uv(x, z); let see = 1; const k1 = k0 ?? cell(u, v);
  for (let k = k1; k > k1 - 3; k--) { let d = Math.max(0, u - crest(k, v)) / -SU * SL; for (let i = 0; i < 3; i++) d = Math.max(0, (u - crest(k, v + SV / SL * d)) / -SU * SL); if (d < 0.05) continue;
    const vv = v + SV / SL * d, cu = crest(k, vv), top = floor(cu, vv) + tall(k, vv) - SEAT; see = Math.min(see, smooth(-0.012, 0.012, (y + RISE * d - top) / d)); }
  return see;
}

// ---- where you are -----------------------------------------------------------------------------
export const FIRE = new THREE.Vector3(0.42, 0.16, -2.55), LAMP = new THREE.Vector3(-1.12, 0.16, -0.78), TRAY = { x: 0.92, z: -0.42, y: 0.30 };
export const RUG = { x0: -1.62, x1: 1.62, z0: -1.16, z1: 1.24 }, TENT = { x: 2.15, z0: -0.42, z1: 2.15, y0: 2.30, y1: 1.72 };
export const POLES = [[-TENT.x, TENT.z0, TENT.y0], [TENT.x, TENT.z0, TENT.y0], [-TENT.x, TENT.z1, TENT.y1], [TENT.x, TENT.z1, TENT.y1]];
export const lieAt = (x, z) => z > TENT.z0 - 1.9 && Math.abs(x) < 3 ? { x: -1.35, z: -2.5 } : { x, z };      // by the fire, out from under the cloth
export const dry = () => true;
export const SOLIDS = [{ x: FIRE.x, z: FIRE.z, r: 0.62 }, { x: LAMP.x, z: LAMP.z, r: 0.22 }, { x: TRAY.x, z: TRAY.z, r: 0.34 }, ...POLES.map(([x, z]) => ({ x, z, r: 0.14 }))];

// ---- what moves -----------------------------------------------------------------------------------
export const uTime = uniform(0), uWind = uniform(1);
export const LAT = 31;                // degrees north, for the hour the sun goes
export const FACE = 265 * Math.PI / 180 - Math.atan2(SUN.x, -SUN.z);      // the compass bearing you face: the sun here is the last of the light
export const LOOK = { v: 0, u: uniform(0) };          // 0 last light, 1 night
// MIDDAY, a sun of its own: too high for a dune or a peak to stand in its way,
// so nothing about it is baked.
export const NOON = { v: 0, u: uniform(0) }, HIGH = new THREE.Vector3(-0.50, 0.84, 0.06).normalize();
// ONE WIND, the ridge's sum: a gust is a front that crosses from the left, and
// the sand, the cloth, the palms, the fire and the ear all ask if it is here yet.
export const SPEED = 9, LEAD = 70;
export const GUSTS = Array.from({ length: 3 }, () => new THREE.Vector4(-1000, 0, 1, 0)), gusts = uniformArray(GUSTS, 'vec4');
const _r = rng(808); let due = 1, slot = 0;
export function blow(strength = 0.55 + 0.45 * _r(), secs = 3.5 + 4 * _r()) { GUSTS[slot].set(uTime.value, strength, secs, 0); slot = (slot + 1) % GUSTS.length; }
export function windUpdate(t) { if (t >= due) { blow(); due = t + 15 + 17 * _r(); } }
export function gustAt(x, z, t = uTime.value) {
  const s = (x * WIND.x + z * WIND.z + LEAD) / SPEED; let g = 0.13 + 0.05 * Math.sin(t * 0.41 - s * 1.7);
  for (const q of GUSTS) { const u = t - q.x - s; g += q.y * smooth(0, 1.6, u) * Math.exp(-Math.max(0, u - 1.4) / q.z); }
  return g * uWind.value;
}
export const gustNode = p => { const s = dot(p, vec2(WIND.x, WIND.z)).add(LEAD).div(SPEED).toVar(); let g = sin(uTime.mul(0.41).sub(s.mul(1.7))).mul(0.05).add(0.13);
  for (let i = 0; i < GUSTS.length; i++) { const q = gusts.element(i), u = uTime.sub(q.x).sub(s).toVar(); g = g.add(q.y.mul(smoothstep(0, 1.6, u)).mul(exp(max(u.sub(1.4), 0).div(q.z).negate()))); }
  return g.mul(uWind); };

// ---- sand that lets go -----------------------------------------------------------------------------
// Point at a face steep enough and a tongue of it slides. u, v: where; x: when; how wide.
export const SLIDES = Array.from({ length: 3 }, () => new THREE.Vector4(0, 0, -1e4, 1)), slides = uniformArray(SLIDES, 'vec4'); let next = 0;
export const steep = (x, z) => { const n = groundNormal(x, z); return n.y < 0.90 && n.x * WIND.x + n.z * WIND.z > 0.25; };
export function letGo(x, z) { const [u, v] = uv(x, z), k = cell(u, v), c = crest(k, v); SLIDES[next].set(c + Math.max(0.4, (u - c) * 0.35), v, uTime.value, 1.5 + 1.1 * _r()); next = (next + 1) % SLIDES.length; return true; }
/** where a line meets the sand */
export function meet({ origin: o, direction: d }, far = 260) { let last = 0; for (let s = 0.3; s < far; s *= 1.035) { const x = o.x + d.x * s, y = o.y + d.y * s, z = o.z + d.z * s; if (y < groundHeight(x, z)) { let a = last, b = s; for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (o.y + d.y * m < groundHeight(o.x + d.x * m, o.z + d.z * m)) b = m; else a = m; } return new THREE.Vector3(o.x + d.x * b, groundHeight(o.x + d.x * b, o.z + d.z * b), o.z + d.z * b); } last = s; } return null; }
/** a far steep face the line points at: something to let go, not somewhere to step */
export const sight = ray => { const p = meet(ray); return p && steep(p.x, p.z) && Math.hypot(p.x - ray.origin.x, p.z - ray.origin.z) > WALK_R + 4 ? p : null; };
