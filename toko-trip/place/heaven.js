// THE SKY OVER YOU, and which way up it is. The stars are the real ones, where they
// stand at your hour over the place's own latitude; the five you can see move are
// worked out for the date. Everything that is fixed to the sky (the stars, the galaxy,
// the lines between them) asks the same three axes here.
import * as THREE from 'three';
import { STARS, LINES, NAMES } from './skydata.js?v=1';
import { now, sunHour, sunAlt } from './now.js?v=2';
const { uniform } = THREE.TSL, R = Math.PI / 180;
// equatorial axes seen from the place: toward RA 0h, RA 6h, and the pole star
export const X = uniform(new THREE.Vector3(1, 0, 0)), Y = uniform(new THREE.Vector3(0, 0, 1)), Z = uniform(new THREE.Vector3(0, 1, 0));
/** a direction on the sky, as a node, turned to stand over the place */
export const over = v => X.mul(v.x).add(Y.mul(v.y)).add(Z.mul(v.z));
export const overV = (v, out = new THREE.Vector3()) => out.set(0, 0, 0).addScaledVector(X.value, v.x).addScaledVector(Y.value, v.y).addScaledVector(Z.value, v.z);
export const equ = (ra, dec, out = new THREE.Vector3()) => out.set(Math.cos(ra) * Math.cos(dec), Math.sin(ra) * Math.cos(dec), Math.sin(dec));
/** the pole of the galaxy: its band is everything at right angles to this */
export const POLE = uniform(new THREE.Vector3(0, 1, 0)); const POLE_E = equ(192.86 * R, 27.13 * R);

const raw = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i); return new DataView(u.buffer); };
const point = (d, o) => equ(d.getUint16(o, true) / 65535 * 2 * Math.PI, d.getInt16(o + 2, true) / 32767 * Math.PI / 2);
/** the brightest `n` stars: { p, mag, warm 0 blue … 1 red } */
export function catalogue(n) { const d = raw(STARS), out = []; for (let i = 0; i < Math.min(n, d.byteLength / 6); i++) out.push({ p: point(d, i * 6), mag: d.getUint8(i * 6 + 4) / 30 - 2, warm: Math.min(1, Math.max(0, d.getUint8(i * 6 + 5) / 98 / 2)) }); return out; }
/** the lines people draw: { k, a, b }, and their names */
export function figures() { const d = raw(LINES), out = []; for (let i = 0; i < d.byteLength / 9; i++) out.push({ k: d.getUint8(i * 9), a: point(d, i * 9 + 1), b: point(d, i * 9 + 5) }); return { lines: out, names: NAMES }; }

// ── the ones that move ── the orbits as JPL gives them for 1800 to 2050; good to a
// twentieth of a degree, which is finer than you can point.
// [size, roundness, tilt, where in 2000, degrees a century, nearest the sun, node, brightness, warmth]
const ORBITS = [[1.00000261, 0.01671123, 0, 100.46457, 35999.37245, 102.93768, 0], [0.38709927, 0.20563593, 7.00498, 252.25032, 149472.67411, 77.45780, 48.33077, 0.2, 0.5], [0.72333566, 0.00677672, 3.39468, 181.97910, 58517.81539, 131.60247, 76.67984, -4.2, 0.35], [1.52371034, 0.09339410, 1.84969, -4.55343, 19140.30268, -23.94363, 49.55954, 0, 0.95], [5.20288700, 0.04838624, 1.30440, 34.39644, 3034.74613, 14.72848, 100.47391, -2.3, 0.45], [9.53667594, 0.05386179, 2.48599, 49.95424, 1222.49362, 92.59888, 113.66242, 0.6, 0.55]];
function orbit([a, e, i, L, rate, peri, node], c) {
  const M = ((L + rate * c - peri) % 360) * R; let E = M; for (let k = 0; k < 8; k++) E = M + e * Math.sin(E);
  const x = a * (Math.cos(E) - e), y = a * Math.sqrt(1 - e * e) * Math.sin(E), w = (peri - node) * R, n = node * R, t = i * R, u = Math.cos(w) * x - Math.sin(w) * y, v = Math.sin(w) * x + Math.cos(w) * y;
  return new THREE.Vector3(Math.cos(n) * u - Math.sin(n) * Math.cos(t) * v, Math.sin(n) * u + Math.cos(n) * Math.cos(t) * v, Math.sin(t) * v);
}
const EPS = 23.4393 * R, tip = v => new THREE.Vector3(v.x, v.y * Math.cos(EPS) - v.z * Math.sin(EPS), v.y * Math.sin(EPS) + v.z * Math.cos(EPS)).normalize();
const centuries = d => (d.getTime() / 864e5 + 2440587.5 - 2451545) / 36525;
export function wanderers(d = now()) {
  const c = centuries(d), here = orbit(ORBITS[0], c);
  return ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'].map((name, i) => { const o = ORBITS[i + 1]; let v = orbit(o, c).sub(here), far = v.length(); const mag = name === 'Mars' ? 5 * Math.log10(far * 1.5) - 1.2 : o[7]; return { name, p: tip(v), mag, warm: o[8] }; });
}
export const sunAt = d => tip(orbit(ORBITS[0], centuries(d)).negate());

/** When the sky is asked for by day, it is tonight's at eleven. */
export function nightOf(d, lat) { if (sunAlt(d, lat) < -8) return d; const n = new Date(d); n.setTime(n.getTime() + (23 - sunHour(d)) * 36e5); return n; }
let was = 0;
/** Stand the sky up over `lat`, for somebody whose -z looks toward compass bearing `face` (radians). */
export function turn(d, lat, face) {
  const n = nightOf(d, lat), s = sunAt(n), side = Math.atan2(s.y, s.x) + (sunHour(n) - 12) * 15 * R, la = lat * R;      // side: the sky's own hour, as an angle
  // up, north and east written on the sky's own axes, then the place's written on those
  const up = equ(side, la), north = new THREE.Vector3(0, 0, 1).addScaledVector(up, -Math.sin(la)).normalize(), east = new THREE.Vector3().crossVectors(north, up);
  const ahead = north.clone().multiplyScalar(Math.cos(face)).addScaledVector(east, Math.sin(face)), right = new THREE.Vector3().crossVectors(ahead, up);
  X.value.set(right.x, up.x, -ahead.x); Y.value.set(right.y, up.y, -ahead.y); Z.value.set(right.z, up.z, -ahead.z);
  overV(POLE_E, POLE.value); was = performance.now();
}
/** the same, no oftener than it can be seen to move */
export function turning(lat, face) { if (performance.now() - was > 1000) turn(now(), lat, face); }
/** the bearing of -z, for a place whose light `v` comes from compass bearing `deg` */
export const facing = (v, deg) => deg * R - Math.atan2(v.x, -v.z);
