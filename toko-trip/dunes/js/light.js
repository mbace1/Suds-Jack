// THE DUNES' LIGHT, worked out by hand: the last ten minutes of sun, a sky, and
// what one lit slope throws at the one across from it. At night there is no moon:
// the stars, a fire, a lamp. No lamps in the scene and no shadow maps; the
// dunes' shadows are asked of the crests, once.
import * as THREE from 'three';
import * as F from './field.js?v=4';
import { noise, NOISE } from '../../cove/js/shade.js?v=5';
const { uniform, float, vec2, vec3, cameraPosition, mix, smoothstep, max, min, abs, exp, dot, normalize, length } = THREE.TSL;

// linear light, by eye through ACES:   last light               night
const KEYS = {
  sun:   [[6.60, 2.75, 0.92],    [0, 0, 0]],
  sky:   [[0.175, 0.225, 0.540], [0.058, 0.078, 0.150]],      // from overhead
  side:  [[0.240, 0.115, 0.105], [0.020, 0.024, 0.040]],      // from the bright end
  low:   [[0.170, 0.100, 0.115], [0.022, 0.027, 0.046]],      // up off the sand
  zen:   [[0.036, 0.066, 0.215], [0.0022, 0.0040, 0.0140]],
  mid:   [[0.290, 0.235, 0.400], [0.0075, 0.0125, 0.0310]],
  cool:  [[0.520, 0.330, 0.390], [0.0190, 0.0250, 0.0460]],   // the air away from the sun
  warm:  [[1.700, 0.640, 0.230], [0.0400, 0.0340, 0.0440]],   // and under it
  glow:  [[3.000, 1.150, 0.290], [0, 0, 0]],
  fire:  [[1.10, 0.42, 0.10],    [4.60, 1.75, 0.42]],
  lamp:  [[0.10, 0.05, 0.014],   [0.66, 0.31, 0.10]],
};
export const C = {}; for (const k in KEYS) C[k] = uniform(new THREE.Color());
export function paint(v) { for (const k in KEYS) { const [a, b] = KEYS[k]; C[k].value.setRGB(...a.map((q, i) => q + (b[i] - q) * v), THREE.LinearSRGBColorSpace); } }
paint(0);
export const S = vec3(F.SUN.x, F.SUN.y, F.SUN.z), uFlame = uniform(1), uFire = uniform(new THREE.Vector3().copy(F.FIRE).setY(0.42));
const Sh = new THREE.Vector3(F.SUN.x, 0, F.SUN.z).normalize(), SH = vec3(Sh.x, 0, Sh.z), L0 = vec3(F.LAMP.x, F.LAMP.y + 0.05, F.LAMP.z);

// ---- the air -----------------------------------------------------------------------------
export const hazeAt = d => { const s = dot(d, SH).mul(0.5).add(0.5).toVar(), n = max(dot(d, S), 0).toVar(); return mix(C.cool, C.warm, s.pow(3.4)).add(C.glow.mul(n.pow(18).mul(0.20).add(n.pow(150).mul(0.40)))); };
export const skyAt = d => { const e = max(d.y, 0).toVar(); return mix(mix(C.zen, C.mid, exp(e.mul(-3.0))), hazeAt(d), exp(e.mul(-7.2))); };
export const veil = P => { const dist = length(P.sub(cameraPosition)); return max(exp(max(dist.sub(25), 0).mul(-0.00235)).oneMinus(), smoothstep(0.55, 0.95, dist.div(F.REACH))); };
export const air = (col, P) => { const v = P.sub(cameraPosition); return mix(col, hazeAt(normalize(vec3(v.x, max(v.y, 0), v.z))), veil(P)); };

// ---- light arriving at P, facing N ---------------------------------------------------------
// vis: what the crests let through. thin: a cloth, a leaf. open: how much sky.
export function lightAt(P, N, { vis = float(1), open = float(1), wrap = 0.05, thin = 0, fire = true } = {}) {
  const s = dot(N, S).toVar(); let d = s.add(wrap).div(1 + wrap).max(0); if (thin) d = d.add(max(s.negate(), 0).mul(thin));
  let E = C.sun.mul(d).mul(vis).add(mix(C.low, C.sky, N.y.mul(0.5).add(0.5)).add(C.side.mul(dot(N, SH).mul(0.5).add(0.5).pow(2))).mul(open));
  if (fire) for (const [at, col, soft] of [[uFire, C.fire, 0.35], [L0, C.lamp, 0.05]]) { const c = at.sub(P).toVar(), c2 = dot(c, c).toVar(), n = dot(N, c.div(c2.sqrt())).toVar(); E = E.add(col.mul(uFlame).mul((thin ? max(n, n.negate().mul(thin)) : n).add(0.12).div(1.12).clamp()).div(c2.add(soft))); }
  return E;
}
export { noise, NOISE };
