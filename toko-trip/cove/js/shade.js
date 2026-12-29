// THE COVE'S LIGHT. One palette, three hours, and everything reads it: the sky,
// the haze, the sea, the sand, the leaves. The page says how much of each hour
// it is (golden, dusk, midday) and paint() does the rest, so the air and the
// things standing in it can never disagree.
//
// Colours are linear light, chosen by eye through ACES.
import * as THREE from 'three';
import { veil, bow } from './weather.js?v=1';
import { bounced, mixBounce } from './bounce.js?v=1';
const { uniform, renderGroup, texture, float, vec3, normalView, positionViewDirection, diffuseColor, cameraViewMatrix, normalWorld,
  positionWorld, cameraPosition, max, dot, exp, length, smoothstep, fog } = THREE.TSL;

export const smooth = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
export const lerp = (a, b, k) => a + (b - a) * k;
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

//          golden hour              dusk                     midday
const HOURS = {
  zen:    [[0.085, 0.165, 0.400], [0.022, 0.040, 0.135], [0.035, 0.135, 0.480]],
  cool:   [[0.360, 0.330, 0.460], [0.090, 0.085, 0.220], [0.250, 0.450, 0.700]],   // horizon away from the sun
  warm:   [[1.450, 0.660, 0.190], [0.980, 0.310, 0.160], [0.420, 0.580, 0.740]],   // horizon under it
  glow:   [[2.400, 0.900, 0.180], [0.800, 0.190, 0.070], [0.550, 0.520, 0.440]],
  disc:   [[70, 40, 15],          [0, 0, 0],             [80, 76, 64]],
  haze:   [[0.470, 0.290, 0.200], [0.135, 0.095, 0.165], [0.330, 0.490, 0.640]],   // the air itself
  inscat: [[1.200, 0.500, 0.130], [0.380, 0.115, 0.070], [0.180, 0.170, 0.130]],
  lit:    [[1.550, 0.720, 0.240], [0.700, 0.215, 0.190], [1.150, 1.120, 1.060]],   // cloud, lit side
  shade:  [[0.230, 0.170, 0.235], [0.055, 0.050, 0.115], [0.330, 0.420, 0.560]],
  sun:    [[7.400, 4.100, 1.550], [1.150, 0.420, 0.260], [3.450, 3.200, 2.750]],   // the light that casts shadows
  up:     [[0.740, 0.700, 1.020], [0.360, 0.330, 0.620], [0.780, 1.030, 1.420]],   // fill lights: from above,
  down:   [[0.620, 0.400, 0.240], [0.180, 0.130, 0.160], [0.800, 0.680, 0.480]],   //   off the sand,
  front:  [[1.150, 0.540, 0.200], [0.420, 0.150, 0.110], [0.300, 0.280, 0.240]],   //   from the sun's side,
  back:   [[0.400, 0.340, 0.440], [0.130, 0.110, 0.210], [0.360, 0.420, 0.500]],   //   and away from it
  shoal:  [[0.070, 0.165, 0.140], [0.020, 0.048, 0.070], [0.030, 0.290, 0.290]],   // the sea over sand
  deep:   [[0.014, 0.048, 0.062], [0.007, 0.016, 0.040], [0.004, 0.065, 0.125]],   //   and over nothing
};
// renderGroup: plain materials skip their own uniforms, and would keep the old hour's fog.
const shared = v => uniform(v).setGroup(renderGroup);
export const C = {}; for (const k in HOURS) C[k] = shared(new THREE.Color());
export const U = {
  time: shared(0), gust: shared(0), night: shared(0),
  sun: shared(new THREE.Vector3(0.34, 0.16, 0.93).normalize()),      // the sun you see
  air: shared(new THREE.Vector3(0.34, 0.16, 0.93).normalize()),      // the same, held above the horizon
  density: shared(0.003),
  sea: shared(0), tide: shared(0), damp: shared(0.3), caustic: shared(0),
};
export const hazeAt = i => new THREE.Color(...HOURS.haze[i]).getHexString();       // the air at one hour, exactly as tuned
// what a rain cloud overhead does to each of them: [how far toward grey, how bright that grey is]
const UNDER = { zen: [0.75, 1.0], cool: [0.60, 0.72], warm: [0.66, 0.34], glow: [0.95, 0.08], disc: [1, 0], haze: [0.72, 0.72], inscat: [0.86, 0.14], lit: [0.80, 0.34], shade: [0.55, 0.80],
  sun: [0.94, 0.15], up: [0.55, 0.80], down: [0.60, 0.55], front: [0.82, 0.30], back: [0.50, 0.75], shoal: [0.30, 0.70], deep: [0.25, 0.90] };
export function paint(g, d, m, sunDir, over = 0) {
  for (const k in HOURS) { const [a, b, c] = HOURS[k];
    C[k].value.setRGB(a[0] * g + b[0] * d + c[0] * m, a[1] * g + b[1] * d + c[1] * m, a[2] * g + b[2] * d + c[2] * m, THREE.LinearSRGBColorSpace);
    if (over > 0) { const v = C[k].value, [u, b2] = UNDER[k], q = u * over, l = (v.r * 0.30 + v.g * 0.55 + v.b * 0.15) * b2; v.setRGB(lerp(v.r, l * 0.90, q), lerp(v.g, l * 1.00, q), lerp(v.b, l * 1.13, q), THREE.LinearSRGBColorSpace); } }
  mixBounce(C, g, d, m, over);
  // at dusk the light still comes from just over the sea, but the disc has gone under
  U.sun.value.set(sunDir.x, sunDir.y - 0.10 * d, sunDir.z).normalize();
  U.air.value.set(sunDir.x, Math.max(sunDir.y, 0.05), sunDir.z).normalize();
  U.night.value = smooth(0.35, 1, d);
  U.density.value = 0.0042 * g + 0.0036 * d + 0.0020 * m;
}

// ---- light -----------------------------------------------------------------
// Cheaper than the physical model, and it does what a beach is made of: light
// coming through a leaf, and the low shine of anything wet.
class CoveLight extends THREE.LightingModel {
  constructor(o) { super(); this.o = o; }
  direct({ lightDirection: L, lightColor, reflectedLight }) {
    const { wrap = 0, thin, spec, shine = 24 } = this.o, V = positionViewDirection, nl = normalView.dot(L);
    reflectedLight.directDiffuse.addAssign(lightColor.mul(nl.add(wrap).div(float(1).add(wrap)).clamp()).mul(diffuseColor.rgb).mul(1 / Math.PI));
    if (thin) {
      const f = V.dot(L).negate().clamp(), glow = f.mul(f).mul(f);
      reflectedLight.directDiffuse.addAssign(lightColor.mul(thin).mul(nl.negate().clamp().mul(0.55).add(glow.mul(0.85)).add(0.08)).mul(1 / Math.PI));
    }
    if (spec) {
      const h = normalView.dot(L.add(V).normalize()).clamp();
      reflectedLight.directSpecular.addAssign(lightColor.mul(spec).mul(h.pow(shine)).mul(nl.clamp().sqrt()));
    }
  }
  indirect(builder) {
    const { irradiance, reflectedLight } = builder.context, { ao, spec, near, dent } = this.o;
    // `near`: it may stand by the seat, where the light is baked (bounce.js)
    let e = near ? bounced(positionWorld, normalWorld, irradiance, ao || float(1), C) : ao ? irradiance.mul(ao) : irradiance;
    if (dent) e = e.mul(dent);
    reflectedLight.indirectDiffuse.addAssign(e.mul(diffuseColor.rgb).mul(1 / Math.PI));
    if (spec) { const f = normalView.dot(positionViewDirection).clamp().oneMinus(), f2 = f.mul(f);
      reflectedLight.indirectSpecular.addAssign(e.mul(spec).mul(f2.mul(f2).mul(0.5).add(0.03))); }
  }
}
export class CoveMaterial extends THREE.NodeMaterial {
  static get type() { return 'CoveMaterial'; }
  constructor(o = {}, params) { super(); this.lights = true; this.fog = true; this.model = o; if (params) this.setValues(params); }
  setupLightingModel() { return new CoveLight(this.model); }
}
export const toView = n => n.transformDirection(cameraViewMatrix);

// ---- one tile of noise -----------------------------------------------------
// R, G two unrelated soft noises; B, A the slopes of R.
function noiseTile() {
  const S = 256, d = new Uint8Array(S * S * 4), h = new Float32Array(S * S);
  const wrapN = (seed, per) => { const r = rng(seed), t = Float32Array.from({ length: per * per }, r);
    return (x, y) => { x = x / S * per; y = y / S * per; const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
      const q = (a, b) => t[(b % per) * per + a % per]; return lerp(lerp(q(ix, iy), q(ix + 1, iy), u), lerp(q(ix, iy + 1), q(ix + 1, iy + 1), u), v); }; };
  const oct = seed => { const f = [5, 11, 23, 47, 97].map((p, i) => wrapN(seed + i, p)); return (x, y) => f[0](x, y) * 0.40 + f[1](x, y) * 0.27 + f[2](x, y) * 0.17 + f[3](x, y) * 0.10 + f[4](x, y) * 0.06; };
  const a = oct(5), b = oct(77);
  for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) { h[i] = smooth(0.2, 0.8, a(x, y)); d[i * 4] = h[i] * 255; d[i * 4 + 1] = smooth(0.2, 0.8, b(x, y)) * 255; }
  slopes(h, S, 900, (i, x, y) => { d[i * 4 + 2] = x; d[i * 4 + 3] = y; });
  return tile(d, S);
}
// slopes of a wrapping height field, as bytes around 128
export function slopes(h, w, k, put) {
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const i = y * w + x;
    const dx = h[y * w + (x + 1) % w] - h[y * w + (x + w - 1) % w], dy = h[((y + 1) % w) * w + x] - h[((y + w - 1) % w) * w + x];
    put(i, Math.max(0, Math.min(255, 128 - dx * k)), Math.max(0, Math.min(255, 128 - dy * k))); }
}
export function tile(data, w, aniso = 8) {
  const t = new THREE.DataTexture(data, w, data.length / 4 / w, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t;
}
export const NOISE = noiseTile();
export const noise = p => texture(NOISE, p);

// ---- the air between you and it ----------------------------------------------
export function airFog() {
  const v = positionWorld.sub(cameraPosition), dist = max(length(v), 0.001).toVar(), d = v.div(dist).toVar();
  const s = max(dot(d, U.air), 0), s2 = s.mul(s), s8 = s2.mul(s2).mul(s2).mul(s2).toVar();
  const f = float(1).sub(exp(dist.sub(4).max(0).mul(U.density).mul(s8.mul(0.9).add(smoothstep(-0.7, 0.8, dot(d, U.air)).mul(0.5)).add(0.5)).negate()));
  const wet = veil(positionWorld.xz).toVar(), a = max(f, wet), air = C.haze.add(C.inscat.mul(s2.mul(0.10).add(s8.mul(0.40)).add(s8.pow(8).mul(0.6))));
  // the bow is in the drizzle, and there is drizzle between you and the trees
  const b = bow(d, U.air).mul(C.warm.add(C.lit)).mul(smoothstep(6, 20, dist).mul(0.20)).toVar(), a2 = max(a, b.x.add(b.y).add(b.z).mul(0.25)).toVar();
  return fog(THREE.TSL.mix(air, C.haze.mul(0.36).add(C.shade.mul(0.52)), wet).mul(a).add(b).div(max(a2, 1e-4)), a2);
}
export { vec3 };
