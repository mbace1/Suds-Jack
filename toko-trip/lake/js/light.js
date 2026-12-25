// THE LAKE'S LIGHT, worked out by hand: a morning sun over the left shoulder of
// the bay, a wet sky, mist that has not left yet, and rain, which is mostly a
// thing that happens to the air. At night a moon, a lamp and the neighbours. No
// lamps in the scene and no shadow maps.
import * as THREE from 'three';
import * as F from './field.js?v=2';
import { noise, NOISE } from '../../cove/js/shade.js?v=2';
const { uniform, float, vec2, vec3, positionWorld, cameraPosition, mix, smoothstep, max, min, abs, exp, dot, normalize, length, clamp } = THREE.TSL;

// linear light, by eye through ACES:   morning                 night                     under a shower
const KEYS = {
  sun:   [[3.60, 2.75, 1.75],    [0, 0, 0],                 [0.16, 0.17, 0.17]],
  moon:  [[0, 0, 0],             [0.420, 0.540, 0.720],     [0, 0, 0]],
  sky:   [[0.330, 0.440, 0.560], [0.070, 0.100, 0.165],     [0.270, 0.315, 0.330]],      // from overhead
  low:   [[0.150, 0.215, 0.165], [0.014, 0.024, 0.034],     [0.090, 0.125, 0.112]],      // up off the water and the green
  zen:   [[0.075, 0.200, 0.460], [0.0018, 0.0038, 0.0120],  [0.170, 0.195, 0.210]],
  mid:   [[0.330, 0.480, 0.640], [0.0085, 0.0150, 0.0330],  [0.270, 0.300, 0.310]],
  cool:  [[0.560, 0.660, 0.700], [0.0260, 0.0400, 0.0680],  [0.400, 0.440, 0.440]],   // the air away from the sun
  warm:  [[1.080, 0.900, 0.640], [0.0320, 0.0470, 0.0760],  [0.450, 0.480, 0.465]],   // and under it
  glow:  [[1.500, 1.080, 0.560], [0, 0, 0],                 [0, 0, 0]],
  lit:   [[1.350, 1.220, 1.030], [0.060, 0.082, 0.125],     [0.330, 0.355, 0.365]],     // cloud with light on it
  shade: [[0.430, 0.520, 0.610], [0.0080, 0.0125, 0.0250],  [0.115, 0.135, 0.150]],     // and without
  veil:  [[0.285, 0.340, 0.350], [0.0200, 0.0310, 0.0460],  [0.340, 0.385, 0.385]],   // falling rain, from far off
  jade:  [[0.0100, 0.0950, 0.0640], [0.0012, 0.0085, 0.0098], [0.0120, 0.0680, 0.0520]],      // the lake's own colour
  lamp:  [[0.10, 0.052, 0.016],  [0.95, 0.45, 0.145],        [0.42, 0.20, 0.065]],
};
export const C = {}; for (const k in KEYS) C[k] = uniform(new THREE.Color());
export function paint(v, wet = 0) { for (const k in KEYS) { const [a, b, w] = KEYS[k]; C[k].value.setRGB(...a.map((q, i) => { const day = q + (w[i] - q) * wet, dim = k === 'lamp' ? 1 : 1 - 0.62 * wet; return day + (b[i] * dim - day) * v; }), THREE.LinearSRGBColorSpace); } }
paint(0);
export const S = vec3(F.SUN.x, F.SUN.y, F.SUN.z), M = vec3(F.MOON.x, F.MOON.y, F.MOON.z), uFlame = uniform(1);
export const HOUR = KEYS;
const Sh = new THREE.Vector3(F.SUN.x, 0, F.SUN.z).normalize(); export const SH = vec3(Sh.x, 0, Sh.z); export const L0 = vec3(F.LAMP.x, F.LAMP.y, F.LAMP.z);

// ---- the air ---------------------------------------------------------------------------
export const hazeAt = d => { const s = dot(d, SH).mul(0.5).add(0.5).toVar(), n = max(dot(d, S), 0).toVar(); return mix(C.cool, C.warm, s.pow(3)).add(C.glow.mul(n.pow(14).mul(0.10).add(n.pow(90).mul(0.22)).add(n.pow(900).mul(0.9)))); };
export const skyAt = d => { const e = max(d.y, 0).toVar(); return mix(mix(C.zen, C.mid, exp(e.mul(-2.6))), hazeAt(d), exp(e.mul(-7))); };
// how much rain hangs between here and there
export const curtain = (P, cam = cameraPosition) => { const q = P.xz.sub(cam.xz), at = k => F.rainNode(cam.xz.add(q.mul(k))); return at(0.22).add(at(0.58)).add(at(0.94)).div(3).mul(length(q)).mul(-0.0062).exp().oneMinus(); };
// Mist: thick on the water, gone by the height of the trees, and torn. It burns
// off in the sun, lies all night, and gets up again behind a shower.
export const uMist = uniform(1);
export const mistAt = (P, dist) => { const t = F.uTime, h = max(P.y.sub(F.WATER), 0), n = noise(P.xz.mul(0.0031).add(vec2(t.mul(0.0011), P.y.mul(0.0040)))).r.mul(0.65).add(noise(P.xz.mul(0.0093).sub(vec2(t.mul(0.0021), P.y.mul(-0.011)))).g.mul(0.35)).toVar();
  const layer = exp(h.div(-13)).mul(0.85).add(exp(abs(h.sub(46).sub(n.mul(26))).div(-7)).mul(smoothstep(0.46, 0.66, n)).mul(0.75)); return layer.mul(smoothstep(0.30, 0.68, n).mul(1.05).add(0.10)).mul(smoothstep(105, 430, dist)).mul(uMist).clamp(0, 0.93); };
export const veil = (P, dist) => exp(dist.mul(-0.00125)).oneMinus();
export function air(col, P, real = P) {
  const v = P.sub(cameraPosition).toVar(), dist = length(v).toVar(), d = v.div(dist), hz = hazeAt(normalize(vec3(d.x, max(d.y, 0), d.z))).toVar();
  const a = mix(col, hz, veil(P, dist)), b = mix(a, hz.mul(1.06), mistAt(real, dist)); return mix(b, C.veil, curtain(P));
}

// ---- light arriving at P, facing N ---------------------------------------------------------
export function lightAt(P, N, { vis = float(1), open = float(1), wrap = 0.12, thin = 0, lamp = false } = {}) {
  const s = dot(N, S).toVar(), m = dot(N, M); let d = s.add(wrap).div(1 + wrap).max(0); if (thin) d = d.add(max(s.negate(), 0).mul(thin));
  let E = C.sun.mul(d).add(C.moon.mul(thin ? abs(m).mul(0.8) : max(m, 0))).mul(vis);
  E = E.add(mix(C.low, C.sky, N.y.mul(0.5).add(0.5)).mul(open));
  if (lamp) { const c = L0.sub(P), c2 = dot(c, c); E = E.add(C.lamp.mul(uFlame).mul(dot(N, c.div(c2.sqrt())).add(0.35).div(1.35).clamp()).div(c2.add(0.10))); }
  return E;
}
export { noise, NOISE };
