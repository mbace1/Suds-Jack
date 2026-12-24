// THE CAVE'S LIGHT, worked out by hand, because there is only one real source:
// a hole in the roof (and, since v26, what somebody ran a cable to: a neon arch,
// a blue tube, two halogen floods). No lamps in the scene and no shadow maps. Every surface
// asks lightAt() the same five questions: is the shaft on me, how much of the
// hole can I see, how much comes up off the lit water, is the lantern near, and
// what is left. That is also why it is cheap enough for a headset.
import * as THREE from 'three';
import { SUN, HOLE, ISLE, WATER, LAMP, ARCH, TUBE, HALOS, LOOK, RINGS, uTime, rng, smooth } from './field.js?v=2';
import { noise, NOISE } from '../../cove/js/shade.js?v=2';
const { uniform, uniformArray, float, vec2, vec3, vec4, texture, positionWorld, cameraPosition, mix, smoothstep, max, min, abs, exp, sin, cos, atan, dot, normalize, length } = THREE.TSL;

// colours are linear light, by eye through ACES:   noon              glow-worm night
const KEYS = {
  beam:  [[7.6, 6.7, 5.0],       [0.230, 0.330, 0.520]],     // the shaft itself
  sky:   [[27.0, 28.5, 29.0],    [0.620, 0.950, 1.600]],     // the rest of the hole
  pool:  [[2.30, 5.20, 4.40],    [0.018, 0.125, 0.170]],     // up off the water
  amb:   [[0.050, 0.052, 0.050], [0.0075, 0.0140, 0.0210]],
  lamp:  [[1.150, 0.560, 0.180], [0.820, 0.380, 0.115]],
  deep:  [[0.004, 0.062, 0.066], [0.0007, 0.0060, 0.0095]],  // the water's own colour, lit
  worms: [[0, 0, 0],             [0.020, 0.150, 0.185]],     // all of them together
  out:   [[0.95, 1.55, 2.30],    [0.010, 0.020, 0.052]],     // the sky you see through it
};
export const C = {}; for (const k in KEYS) C[k] = uniform(new THREE.Color());
export function paint(v) { for (const k in KEYS) { const [a, b] = KEYS[k]; C[k].value.setRGB(...a.map((q, i) => q + (b[i] - q) * v), THREE.LinearSRGBColorSpace); } }
paint(0);

// The electric ones, apart from noon and night because a switch works them.
// Each is worked out from the nearest point of its glass, which is what a long
// light looks like from close by; lamps.js says how awake they are.
export const E3 = { neon: uniform(new THREE.Color(0, 0, 0)), tube: uniform(new THREE.Color(0, 0, 0)), halo: uniform(new THREE.Color(0, 0, 0)) };
const HOT = { neon: [5.2, 0.10, 1.75], tube: [0.05, 1.25, 2.5] };
export function electric(neon, tube, halo) {
  E3.neon.value.setRGB(...HOT.neon.map(v => v * neon), THREE.LinearSRGBColorSpace); E3.tube.value.setRGB(...HOT.tube.map(v => v * tube), THREE.LinearSRGBColorSpace);
  E3.halo.value.setRGB(17 * halo, 17 * halo * (0.34 + 0.28 * halo), 17 * halo * (0.08 + 0.20 * halo * halo), THREE.LinearSRGBColorSpace);   // a filament comes up through orange
}
// nothing but the electric light: how the pool takes its picture of them
export function dark() { for (const k in KEYS) C[k].value.setRGB(0, 0, 0); }
export const nearArch = P => { const q = P.xy.sub(vec2(ARCH.x, WATER)), c = q.div(max(length(q), 0.05)).mul(ARCH.r); return vec3(c.x.add(ARCH.x), max(c.y.add(WATER), WATER), ARCH.z); };
const V3 = v => vec3(v.x, v.y, v.z), seg = (P, a, b) => { const A = V3(a), D = V3(b.clone().sub(a)); return A.add(D.mul(dot(P.sub(A), D).div(b.clone().sub(a).lengthSq()).clamp())); };
export const nearTube = P => { const a = seg(P, TUBE[0], TUBE[1]).toVar(), b = seg(P, TUBE[1], TUBE[2]).toVar(), da = a.sub(P), db = b.sub(P); return dot(da, da).lessThan(dot(db, db)).select(a, b); };
const line = (c, d, N, w) => { const l = max(length(d), 0.05).toVar(); return c.mul(dot(N, d.div(l)).add(w).div(1 + w).clamp()).div(l.mul(l.mul(0.42).add(1))); };

export const uFlame = uniform(1), rings = uniformArray(RINGS, 'vec4');
const S = vec3(SUN.x, SUN.y, SUN.z), O = vec3(HOLE.x, HOLE.y, HOLE.z), L0 = vec3(LAMP.x, LAMP.y + 0.10, LAMP.z), POOL = vec3(ISLE.x - 0.4, WATER, ISLE.z + 2.2);

// 1 in the shaft, 0 out of it. The rim is the same curve the roof is cut by, and
// what grows on it nibbles the edge; the canopy far above moves in the wind.
export const shaftAt = P => { const q = P.sub(O), k = dot(q, S), a = q.sub(S.mul(k)).toVar(), th = atan(a.z, a.x), R = sin(th.mul(2).add(1)).mul(0.16).add(sin(th.mul(5)).mul(0.10)).add(1).mul(HOLE.r);
  const leaf = noise(a.xz.div(2.6).add(vec2(sin(uTime.mul(0.43)).mul(0.010), sin(uTime.mul(0.31)).mul(0.013)))).r;
  return smoothstep(0.10, -0.42, length(a).sub(R).add(leaf.sub(0.35).mul(1.7))).mul(smoothstep(0.6, -0.4, k)); };

// The web of light a moving surface throws. Two soft fields slide over each
// other and the light gathers where they agree.
export const web = (p, t) => { const a = noise(p.add(vec2(t.mul(0.021), t.mul(0.013)))), b = noise(p.mul(1.31).add(vec2(t.mul(-0.017), t.mul(0.019))).add(0.37)); const w = abs(a.r.sub(b.g).add(a.g.sub(b.r).mul(0.35))).mul(3.4).oneMinus().clamp(); return w.mul(w).mul(w); };

// Every ring on the water at p: x how much it stands up, yz which way it leans.
export function ringsAt(p) {
  let s = vec3(0); for (let i = 0; i < RINGS.length; i++) { const r = rings.element(i), d = p.sub(r.xy), l = max(length(d), 0.02).toVar(), age = uTime.sub(r.z).toVar(), f = l.sub(age.mul(0.62)).toVar();
    const w = exp(f.add(0.10).mul(4.2).pow(2).negate()).mul(exp(age.mul(-0.62))).mul(r.w).div(l.mul(0.55).add(0.6)).mul(smoothstep(0, 0.12, age)).toVar();
    s = s.add(vec3(cos(f.mul(19)).mul(w), d.div(l).mul(sin(f.mul(19)).mul(w)))); }
  return s;
}

/** Light arriving at P, facing N. `open` is the baked share of the cave it sees. */
export function lightAt(P, N, open = float(1), { wrap = 0.18, thin = null } = {}) {
  const under = max(float(WATER).sub(P.y), 0).toVar(), sunk = exp(vec3(0.62, 0.115, 0.13).mul(under).negate()).toVar();
  // the shaft
  const ns = dot(N, S).toVar(), on = shaftAt(P).toVar(), net = web(P.xz.div(2.1), uTime), dance = mix(float(1), net.mul(3.2).add(0.42), smoothstep(0.02, 0.35, under));
  let direct = max(ns, 0); if (thin) direct = direct.add(max(ns.negate(), 0).mul(0.6)).add(0.12);
  let E = C.beam.mul(on).mul(direct).mul(dance);
  // the hole: a window in the roof
  const a = O.sub(P), a2 = dot(a, a), an = a.div(a2.sqrt()); E = E.add(C.sky.mul(dot(N, an).add(wrap).div(1 + wrap).clamp()).mul(max(an.y, 0)).div(a2.add(7)).mul(open));
  // up off the water, and it never holds still
  const b = POOL.sub(P), b2 = dot(b, b).toVar(), bn = b.div(b2.sqrt()).toVar(), up = dot(N, bn).add(0.35).div(1.35).clamp(), uvw = bn.xz.div(abs(bn.y).add(0.42)).mul(0.62);
  const wide = web(uvw.mul(0.55), uTime.mul(1.1)).sqrt(), fine = web(uvw.mul(0.9).add(0.21), uTime.mul(1.35)), glint = wide.mul(0.85).add(fine.mul(1.5)).mul(smoothstep(-0.3, 0.8, P.y)).mul(smoothstep(170, 25, b2)); E = E.add(C.pool.mul(up).mul(glint.mul(2.7).add(0.60)).div(b2.add(16)).mul(open).mul(under.greaterThan(0.01).select(0.6, 1)));
  // the glow-worms: from all of the roof
  E = E.add(C.worms.mul(N.y.mul(0.5).add(0.5)).mul(open));
  // the lantern by your foot
  const c = L0.sub(P), c2 = dot(c, c), cn = c.div(c2.sqrt()); E = E.add(C.lamp.mul(uFlame).mul(dot(N, cn).add(0.25).div(1.25).clamp()).div(c2.add(0.10)));
  // the neon, the blue tube and the two floods
  E = E.add(line(E3.neon, nearArch(P).sub(P), N, 0.25).add(line(E3.tube, nearTube(P).sub(P), N, 0.25)).mul(open));
  for (const h of HALOS) { const e = V3(h.at).sub(P).toVar(), e2 = dot(e, e).toVar(), en = e.div(e2.sqrt()).toVar(), aim = V3(h.to.clone().sub(h.at).normalize());
    E = E.add(E3.halo.mul(smoothstep(0.52, 0.93, dot(en, aim).negate())).mul(dot(N, en).add(0.12).div(1.12).clamp()).div(e2.mul(0.8).add(0.55))); }
  return E.add(C.amb.mul(N.y.mul(0.35).add(0.75)).mul(open)).mul(sunk);
}
// what stands between you and it: a little air by noon, and the water
export const air = (col, P) => { const d = length(P.sub(cameraPosition)); return mix(col, C.pool.mul(0.012).add(C.sky.mul(0.0011)), float(1).sub(exp(d.mul(-0.011)))); };
export { noise, NOISE, smooth, rng };
