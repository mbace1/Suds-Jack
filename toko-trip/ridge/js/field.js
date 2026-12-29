// THE RIDGE'S ONE SOURCE OF TRUTH: where the mountains are, how high the cloud
// lies on them, and where the wind is right now. Pure functions and a few
// uniforms; no scene code here.
//
// Metres. The seat is the origin and the deck's boards are y = 0, so the real
// chair and the real floor need no offset. The sitter faces −z: over the
// railing, out across the cloud, a little to the right of where the sun comes up.
import * as THREE from 'three';
import { rng, smooth, lerp } from '../../cove/js/shade.js?v=5';
import { n3 } from '../../cove/js/solid.js?v=6';
const { uniform, uniformArray, float, vec2, sin, dot, smoothstep, exp, max } = THREE.TSL;
export { rng, smooth, lerp, n3 };

export const TIER = /OculusBrowser|Quest/i.test(navigator.userAgent) || /[?&]quest\b/.test(location.search)
  ? { name: 'quest', density: 0.5, scale: 1.0, round: 400, out: 116 } : { name: 'desk', density: 1, scale: 1.0, round: 560, out: 184 };
export const SUN = new THREE.Vector3(-0.30, 0.150, -0.94).normalize(), MOON = new THREE.Vector3(0.50, 0.40, -0.76).normalize();   // toward them
export const SEA = -34, REACH = 900, WALK_R = 9;

// ---- the land ------------------------------------------------------------------------
const f2 = (x, z, s, n = 4) => { let a = 0.5, v = 0, w = 0; for (let i = 0; i < n; i++) { v += a * n3(x, i * 7.3, z, s + i); w += a; a *= 0.5; x = x * 2.03 + 11.7; z = z * 2.03 - 5.1; } return v / w; };
// The same, folded: sharp along the tops, which is what frost does to a mountain.
const crag = (x, z, s, n = 5) => { let a = 0.5, v = 0, w = 0, k = 1; for (let i = 0; i < n; i++) { const q = 1 - Math.abs(n3(x, i * 5.1, z, s + i) * 2 - 1), e = q * q * k; v += a * e; w += a; k = Math.min(1, e * 1.8 + 0.15); a *= 0.52; x = x * 2.07 + 3.1; z = z * 2.07 - 8.3; } return v / w; };
// Your own ridge: a crest you sit just in front of, falling away both sides. The
// first six metres down are a meadow; it only gets steep once you cannot reach it.
const crestZ = x => 2.2 + 5 * Math.sin(x * 0.036) + 0.0012 * x * x, crestH = x => x < 0 ? 7.5 * smooth(-9, -46, x) - 34 * smooth(-60, -190, x) : -3.5 * smooth(8, 40, x) - 46 * smooth(40, 170, x);
const fall = a => a < 5 ? 0.012 * a * a : 0.30 + 0.98 * (Math.sqrt((a - 5) ** 2 + 22) - 4.690);
function own(x, z) {
  const d = z - crestZ(x), r = Math.hypot(x, z), rough = smooth(6, 34, r), n = f2(x * 0.045, z * 0.045, 3, 5) - 0.5, fine = (n3(x * 0.6, 0, z * 0.6, 9) - 0.5) * 0.16 * smooth(2.5, 5, r);
  const gully = Math.abs(f2(x * 0.030 + 4, z * 0.012, 41, 3) - 0.5) * 2;                                   // the slope is cut downhill, not across
  let h = crestH(x) - fall(Math.abs(d)) + n * 17 * rough + fine - 0.22 + (crag(x * 0.055, z * 0.055, 47, 2) - 0.42) * 13 * smooth(12, 40, Math.abs(d)) - (0.5 - gully) * 9 * smooth(9, 42, Math.abs(d));
  // a crag up the ridge to your left, and one behind, to have something at your back
  for (const [X, Z, top, R] of [[-32, 0, 17, 13], [-17, 25, 10, 9], [22, 20, 7, 8]]) { const q = Math.hypot(x - X, z - Z) + (f2(x * 0.16, z * 0.16, 17, 3) - 0.5) * 9; if (q > R * 2.4) continue;
    // broken into ledges: a step up, a sill you could sit on, and the next
    const c = top - (top + 24) * Math.pow(Math.max(0, q) / R, 1.25) * 0.42 + (crag(x * 0.13, z * 0.13, 23, 4) - 0.45) * 10, s = c / 2.7 + (f2(x * 0.09, z * 0.09, 29, 2) - 0.5) * 3.4, b = Math.floor(s), t = s - b; h = Math.max(h, c + 2.7 * (smooth(0.30, 0.78, t) - t) * 0.60 * smooth(R * 1.7, R * 1.1, q)); }
  return h;
}
// The others: x, z, top, how wide. Placed by eye, for the seat.
const PEAKS = [[-112, -205, 13, 74], [-205, -330, 44, 120], [-64, -470, 8, 105], [70, -560, 34, 150], [250, -400, 52, 140], [-430, -430, 78, 190], [-350, -120, 40, 130], [420, -210, 50, 150], [-560, 60, 60, 170],
  [-230, 150, 26, 110], [60, 230, 30, 120], [-90, 380, 56, 160], [300, 190, 44, 140], [520, 120, 66, 170], [330, -660, 74, 180], [-230, -690, 60, 180], [210, 480, 70, 190], [-420, 400, 74, 190]];
function peak(x, z, [X, Z, top, R], i) {
  const dx = x - X, dz = z - Z; if (Math.abs(dx) > R * 1.5 || Math.abs(dz) > R * 1.5) return -200;
  const a = Math.atan2(dz, dx), w = f2(x * 0.018, z * 0.018, 60 + i, 3) - 0.5, d = Math.hypot(dx, dz) + w * R * 0.42, k = Math.max(0, d) / R;
  const arete = Math.pow(1 - Math.abs(Math.sin(a * (1 + i % 2 * 0.5) + i * 1.3 + w * 3.4)), 1.6), rib = 1 - Math.abs(Math.sin(a * 5 + i + w * 9));
  return top - (top + 95) * Math.pow(k, 0.74) * (1 - 0.34 * arete - 0.08 * rib) + (crag(x * 0.026 + i, z * 0.026, 80, 4) - 0.40) * R * 0.46 * Math.min(1, k * 2.4 + 0.30);
}
// The wall the cloud pours over: a ridge with a low place in it, and a deeper
// sea of cloud leaning on its far side.
export const GAP = { x: 104, z: -128, ax: 0.78, az: 0.626 };          // a: along the wall
export const gapST = (x, z) => { const dx = x - GAP.x, dz = z - GAP.z; return [dx * GAP.ax + dz * GAP.az, dx * GAP.az - dz * GAP.ax]; };      // along it, and across (positive is the far side)
function wall(x, z) {
  const [s, t0] = gapST(x, z); if (Math.abs(s) > 190 || Math.abs(t0) > 130) return -200;
  const w = f2(x * 0.03, z * 0.03, 90, 4) - 0.5, t = t0 + w * 22, a = Math.abs(s + 5 * w), crest = -15 + 27 * smooth(9, 46, a) + 9 * smooth(50, 80, a) - 85 * smooth(85, 190, a);
  const buttress = 1 - Math.abs(Math.sin(s * 0.085 + w * 5));
  return crest - 1.05 * (Math.sqrt(t * t + 20) - 4.47) * (1 - 0.34 * buttress) + (crag(x * 0.034, z * 0.034, 93, 6) - 0.40) * 40 * smooth(6, 34, a + Math.abs(t0) * 0.35);
}
export function land(x, z) { let h = Math.max(own(x, z), wall(x, z)); if (x * x + z * z > 1600) for (let i = 0; i < PEAKS.length; i++) h = Math.max(h, peak(x, z, PEAKS[i], i)); return Math.max(h, -95); }

// ---- the cloud lying on it --------------------------------------------------------------
// Its level before any billow: flat, but banked up behind the wall, and coming
// down the near side of the gap in a skin that follows the rock.
export function cloudBase(x, z, ground) {
  const [s, t] = gapST(x, z), hi = SEA + 26 * Math.exp(-((s / 100) ** 2)) * Math.exp(-(((t - 25) / 95) ** 2));
  if (t > 0) return [hi, 0];
  const skin = Math.min(hi, ground + 5.2 * Math.exp(-((s / 17) ** 2)) - 14 * smooth(14, 34, Math.abs(s))), y = Math.max(SEA, skin);
  return [y, smooth(0, 3, y - SEA)];
}

// ---- where you are ------------------------------------------------------------------------
export const DECK = { x0: -2.35, x1: 2.35, z0: -2.75, z1: 1.75 }, RAIL = { z: -2.62, y: 0.80, posts: 1.52 };
const onDeck = (x, z) => x > DECK.x0 && x < DECK.x1 && z > DECK.z0 && z < DECK.z1;
export const groundHeight = (x, z) => onDeck(x, z) ? 0 : own(x, z);
export function groundNormal(x, z, out = new THREE.Vector3(), e = 0.12) { return out.set(groundHeight(x - e, z) - groundHeight(x + e, z), 2 * e, groundHeight(x, z - e) - groundHeight(x, z + e)).normalize(); }
// Where a foot may go: the deck behind its railing, and the flat of the meadow.
// Never within sight of an edge under your own feet.
export const dry = (x, z) => (Math.abs(x) < DECK.x1 + 0.35 ? z > RAIL.z + 0.34 : z > -2.3) && Math.abs(z - crestZ(x)) < 6.4;
export const PINE = { x: -3.55, z: -3.35 }, POLE = { x: 3.15, z: -2.95, h: 3.5 }, LAMP = new THREE.Vector3(-0.98, 0.17, -0.62), TABLE = { x: 0.86, z: -0.30, y: 0.42 };
export const ROCKS = [[-4.6, -1.0, 0.75, 2], [-5.3, 0.3, 0.42, 5], [4.3, 0.9, 0.62, 7], [3.7, -4.4, 0.95, 11], [-2.2, -5.6, 0.60, 13], [1.4, 4.6, 0.85, 17], [-3.6, 4.4, 0.50, 19], [6.2, -2.9, 1.15, 23], [-7.4, -3.6, 1.3, 29], [5.2, 4.2, 0.40, 31]].map(([x, z, r, s]) => ({ x, z, r, s }));
// Low bushes, where the wind lets them: in the lee of a rock or against the
// deck. kind 0 creeping juniper, 1 alpine rose in flower, 2 bilberry gone red.
export const BUSHES = [[-3.05, -2.55, 0.50, 1], [-4.35, -2.35, 0.71, 0], [-3.15, 0.55, 0.42, 2], [-5.9, -1.5, 0.78, 1], [-4.4, 1.55, 0.65, 0], [-1.35, -4.15, 0.54, 2], [0.75, -3.75, 0.47, 0], [2.35, -3.75, 0.59, 1], [3.05, -0.55, 0.45, 2], [4.75, -3.6, 0.73, 0], [5.15, 0.25, 0.61, 1], [3.35, 2.1, 0.68, 0], [6.9, -1.3, 0.83, 2], [0.2, 3.9, 0.66, 1], [-2.6, 3.5, 0.73, 0], [-6.6, 3.0, 0.89, 2], [7.4, 2.6, 0.94, 0], [2.4, 5.6, 0.71, 2], [-8.6, 0.4, 1.00, 0], [-3.6, -6.6, 0.65, 1]].map(([x, z, r, kind]) => ({ x, z, r, kind }));
export const SOLIDS = [{ x: PINE.x, z: PINE.z, r: 0.45 }, { x: POLE.x, z: POLE.z, r: 0.30 }, { x: LAMP.x, z: LAMP.z, r: 0.26 }, { x: TABLE.x, z: TABLE.z, r: 0.34 }, ...ROCKS.map(r => ({ x: r.x, z: r.z, r: r.r + 0.22 })), ...BUSHES.map(b => ({ x: b.x, z: b.z, r: b.r * 0.85 }))];

// ---- what moves ------------------------------------------------------------------------------
export const uTime = uniform(0), uWind = uniform(1);
export const LAT = 19;                // degrees north, for the hour the sun goes
export const FACE = 95 * Math.PI / 180 - Math.atan2(SUN.x, -SUN.z);      // the compass bearing you face: the sun here is dawn, over the cloud
export const LOOK = { v: 0, u: uniform(0) };          // 0 dawn, 1 night
// MIDDAY, a sun of its own: too high for a dune or a peak to stand in its way,
// so nothing about it is baked.
export const NOON = { v: 0, u: uniform(0) }, HIGH = new THREE.Vector3(-0.30, 0.80, -0.52).normalize();
// ONE WIND. A gust is a front that crosses the ridge from the left at walking
// pace times six; the grass, the flags, the glider, the pine and the sound all
// ask the same question of it: has it got here yet? x: when, y: how strong, z: how long.
export const WIND = new THREE.Vector3(0.83, 0, -0.56).normalize(), SPEED = 8.5, LEAD = 46;
export const GUSTS = Array.from({ length: 3 }, () => new THREE.Vector4(-1000, 0, 1, 0)), gusts = uniformArray(GUSTS, 'vec4');
const _r = rng(515); let due = 5, slot = 0;
export function blow(strength = 0.45 + 0.55 * _r(), secs = 3 + 4 * _r()) { GUSTS[slot].set(uTime.value, strength, secs, 0); slot = (slot + 1) % GUSTS.length; }
export function windUpdate(t) { if (t >= due) { blow(); due = t + 11 + 13 * _r(); } }
const swell = u => u <= 0 ? 0 : smooth(0, 1.3, u);
export function gustAt(x, z, t = uTime.value) {
  const s = (x * WIND.x + z * WIND.z + LEAD) / SPEED; let g = 0.20 + 0.07 * Math.sin(t * 0.61 - s * 2.1) + 0.05 * Math.sin(t * 0.23 + x * 0.1);
  for (const q of GUSTS) { const u = t - q.x - s; g += q.y * swell(u) * Math.exp(-Math.max(0, u - 1) / q.z); }
  return g * uWind.value;
}
export const gustNode = p => { const s = dot(p, vec2(WIND.x, WIND.z)).add(LEAD).div(SPEED).toVar(); let g = sin(uTime.mul(0.61).sub(s.mul(2.1))).mul(0.07).add(sin(uTime.mul(0.23).add(p.x.mul(0.1))).mul(0.05)).add(0.20);
  for (let i = 0; i < GUSTS.length; i++) { const q = gusts.element(i), u = uTime.sub(q.x).sub(s).toVar(); g = g.add(q.y.mul(smoothstep(0, 1.3, u)).mul(exp(max(u.sub(1), 0).div(q.z).negate()))); }
  return g.mul(uWind); };
