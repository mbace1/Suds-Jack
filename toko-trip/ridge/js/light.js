// THE RIDGE'S LIGHT, worked out by hand: a sun just up over the cloud, a sky,
// and the cloud itself, which throws light up from below. At night a moon, a
// lantern by your foot, and towns under the cloud. No lamps in the scene and no
// shadow maps: the mountains' shadows are baked, the railing's are a sum.
import * as THREE from 'three';
import * as F from './field.js?v=8';
import { noise, NOISE } from '../../cove/js/shade.js?v=5';
const { uniform, float, vec2, vec3, positionWorld, cameraPosition, mix, smoothstep, max, min, abs, exp, dot, normalize, length, fract } = THREE.TSL;

// linear light, by eye through ACES:   dawn                     night
const KEYS = {
  sun:   [[4.30, 2.05, 0.80],    [0, 0, 0], [0, 0, 0]],
  moon:  [[0, 0, 0],             [0.150, 0.205, 0.330], [0, 0, 0]],
  sky:   [[0.150, 0.210, 0.440],    [0.022, 0.034, 0.075], [0.30, 0.42, 0.70]],      // from overhead
  side:  [[0.420, 0.210, 0.170],    [0.010, 0.014, 0.028], [0.06, 0.06, 0.06]],      // from the bright end of the sky
  low:   [[0.210, 0.150, 0.230],    [0.012, 0.018, 0.036], [0.40, 0.45, 0.53]],      // up off the cloud
  zen:   [[0.034, 0.072, 0.235], [0.0016, 0.0034, 0.0125], [0.03, 0.125, 0.52]],
  mid:   [[0.200, 0.225, 0.440], [0.0050, 0.0095, 0.0260], [0.23, 0.45, 0.95]],
  cool:  [[0.330, 0.270, 0.430], [0.0120, 0.0190, 0.0420], [0.50, 0.63, 0.84]],   // the air away from the sun
  warm:  [[1.320, 0.560, 0.260], [0.0190, 0.0270, 0.0560], [0.56, 0.68, 0.86]],   // and under it
  glow:  [[2.500, 0.950, 0.240], [0, 0, 0], [0, 0, 0]],
  lit:   [[1.500, 0.700, 0.420], [0.075, 0.105, 0.170], [1.55, 1.52, 1.48]],      // cloud with light on it
  shade: [[0.125, 0.130, 0.300], [0.0090, 0.0140, 0.0320], [0.40, 0.50, 0.70]],   // and without
  lamp:  [[0.25, 0.12, 0.035],   [1.25, 0.56, 0.17], [0.02, 0.01, 0.003]],
  town:  [[0, 0, 0],             [2.60, 1.02, 0.24], [0, 0, 0]],
  noon:  [[0, 0, 0], [0, 0, 0], [3.3, 3.05, 2.6]],         // the high sun
};
export const C = {}; for (const k in KEYS) C[k] = uniform(new THREE.Color());
export function paint(v, n = 0) { for (const k in KEYS) { const [a, b, c] = KEYS[k]; C[k].value.setRGB(...a.map((q, i) => { q += (b[i] - q) * v; return q + (c[i] - q) * n; }), THREE.LinearSRGBColorSpace); } }
paint(0);
export const S = vec3(F.SUN.x, F.SUN.y, F.SUN.z), M = vec3(F.MOON.x, F.MOON.y, F.MOON.z), S2 = vec3(F.HIGH.x, F.HIGH.y, F.HIGH.z), uFlame = uniform(1);
const Sh = new THREE.Vector3(F.SUN.x, 0, F.SUN.z).normalize(), SH = vec3(Sh.x, 0, Sh.z), L0 = vec3(F.LAMP.x, F.LAMP.y, F.LAMP.z);

// ---- the air -----------------------------------------------------------------------------
export const hazeAt = d => { const s = dot(d, SH).mul(0.5).add(0.5).toVar(), n = max(dot(d, S), 0).toVar(); return mix(C.cool, C.warm, s.pow(3.2)).add(C.glow.mul(n.pow(24).mul(0.16).add(n.pow(160).mul(0.35)))); };
export const skyAt = d => { const e = max(d.y, 0).toVar(); return mix(mix(C.zen, C.mid, exp(e.mul(-3.1))), hazeAt(d), exp(e.mul(-8.5))); };
// Thicker down by the cloud than up where you are; gone altogether at the rim,
// where the last ring of cloud has to become the sky.
export const veil = P => { const v = P.sub(cameraPosition), dist = length(v), deep = smoothstep(10, -30, P.y); return max(exp(dist.mul(deep.mul(0.00120).add(0.00085)).negate()).oneMinus(), smoothstep(0.62, 0.985, dist.div(F.REACH))); };
export const air = (col, P) => { const v = P.sub(cameraPosition); return mix(col, hazeAt(normalize(vec3(v.x, max(v.y, 0), v.z))), veil(P)); };

// ---- light arriving at P, facing N ---------------------------------------------------------
// vis and moon: the baked shadow of the mountains. thin: a leaf, a flag, paper.
const noonShade = P => railShade(P, F.HIGH);
export function lightAt(P, N, { vis = float(1), moon = float(1), open = float(1), wrap = 0.12, thin = 0, lamp = true } = {}) {
  const s = dot(N, S).toVar(), m = dot(N, M); let d = s.add(wrap).div(1 + wrap).max(0); if (thin) d = d.add(max(s.negate(), 0).mul(thin));
  let E = C.sun.mul(d).mul(vis).add(C.moon.mul((thin ? abs(m).mul(0.8) : max(m, 0))).mul(moon));
  E = E.add(mix(C.low, C.sky, N.y.mul(0.5).add(0.5)).add(C.side.mul(dot(N, SH).mul(0.5).add(0.5).pow(2))).mul(open));
  E = E.add(C.noon.mul((thin ? max(dot(N, S2), dot(N, S2).negate().mul(thin)) : dot(N, S2)).max(0)).mul(noonShade(P)));
  if (lamp) { const c = L0.sub(P), c2 = dot(c, c); E = E.add(C.lamp.mul(uFlame).mul(dot(N, c.div(c2.sqrt())).add(0.3).div(1.3).clamp()).div(c2.add(0.09))); }
  return E;
}
// The railing between the sun and the boards: from P, up the light, to where it
// crosses the rail's plane. The edge is as soft as the sun is wide.
export const railShade = (P, U = F.SUN) => { const k = float(F.RAIL.z).sub(P.z).div(U.z).max(0), x = P.x.add(k.mul(U.x)), y = P.y.add(k.mul(U.y)), soft = k.mul(0.010).add(0.004);
  const bar = (q, half) => smoothstep(float(half).add(soft), float(half).sub(soft).max(0), abs(q)).mul(min(float(half).div(soft), 1)), post = fract(x.div(F.RAIL.posts)).sub(0.5).mul(F.RAIL.posts);
  const on = smoothstep(0.02, 0.06, k); return max(bar(y.sub(F.RAIL.y), 0.035), max(bar(y.sub(0.44), 0.02), bar(post, 0.042).mul(smoothstep(F.RAIL.y + 0.03, F.RAIL.y, y)))).mul(on).mul(smoothstep(F.DECK.x1 + 0.1, F.DECK.x1, abs(x))).oneMinus(); };
export { noise, NOISE };
