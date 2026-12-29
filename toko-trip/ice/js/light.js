// THE ICE'S LIGHT, worked out by hand: a sun that never gets off the ground, and
// then a night lit by snow, five lanterns, a window and the sky itself. No lamps in
// the scene and no shadow maps.
import * as THREE from 'three';
import * as F from './field.js?v=1';
import { noise, NOISE } from '../../cove/js/shade.js?v=5';
const { uniform, float, vec2, vec3, cameraPosition, texture, mix, smoothstep, max, min, abs, exp, dot, normalize, length, Fn, If } = THREE.TSL;

// linear light, by eye through ACES:   the low sun               night
const KEYS = {
  sun:   [[4.10, 2.05, 1.02],    [0, 0, 0]],
  sky:   [[0.220, 0.300, 0.560], [0.026, 0.040, 0.082]],
  side:  [[0.260, 0.150, 0.150], [0.004, 0.006, 0.012]],
  low:   [[0.150, 0.170, 0.270], [0.014, 0.022, 0.044]],
  zen:   [[0.045, 0.110, 0.330], [0.0016, 0.0036, 0.0130]],
  mid:   [[0.270, 0.340, 0.560], [0.0060, 0.0125, 0.0320]],
  cool:  [[0.500, 0.440, 0.560], [0.0140, 0.0230, 0.0470]],      // the air away from the sun
  warm:  [[1.450, 0.740, 0.460], [0.0190, 0.0290, 0.0520]],      // and under it
  glow:  [[2.600, 1.250, 0.520], [0, 0, 0]],
  lamp:  [[0.260, 0.120, 0.036], [1.350, 0.590, 0.165]],
  room:  [[0.900, 0.420, 0.130], [4.200, 1.850, 0.520]],         // the sauna's window
  green: [[0, 0, 0],             [0.045, 0.360, 0.150]],         // what the lights in the sky are made of
  rose:  [[0, 0, 0],             [0.170, 0.034, 0.150]],
};
export const C = {}; for (const k in KEYS) C[k] = uniform(new THREE.Color());
export function paint(v) { for (const k in KEYS) { const [a, b] = KEYS[k]; C[k].value.setRGB(...a.map((q, i) => q + (b[i] - q) * v), THREE.LinearSRGBColorSpace); } }
paint(0);
export const S = vec3(F.SUN.x, F.SUN.y, F.SUN.z), uFlame = uniform(1);
const Sh = new THREE.Vector3(F.SUN.x, 0, F.SUN.z).normalize(), SH = vec3(Sh.x, 0, Sh.z);

// ---- the air -----------------------------------------------------------------------------
export const hazeAt = d => { const s = dot(d, SH).mul(0.5).add(0.5).toVar(), n = max(dot(d, S), 0).toVar(); return mix(C.cool, C.warm, s.pow(4)).add(C.glow.mul(n.pow(22).mul(0.16).add(n.pow(170).mul(0.42)))); };
export const skyAt = d => { const e = max(d.y, 0).toVar(); return mix(mix(C.zen, C.mid, exp(e.mul(-2.6))), hazeAt(d), exp(e.mul(-7.6))); };
export const veil = P => { const dist = length(P.sub(cameraPosition)); return exp(max(dist.sub(20), 0).mul(-0.0019)).oneMinus(); };
export const air = (col, P) => { const v = P.sub(cameraPosition); return mix(col, hazeAt(normalize(vec3(v.x, max(v.y, 0), v.z))), veil(P)); };

// ---- the lights in the sky -----------------------------------------------------------------
// Curtains: three lines drawn on a sheet of air a hundred kilometres up, and each
// pulled up from there. Stepping up through one, thinner and redder as it goes,
// makes the rays. A line is a height over a line, so it folds but never closes.
const HANG = [[-1.35, 1.5, 0.0], [-3.3, 3.0, 0.37], [-7.4, 6.0, 0.71]];
export const aurora = (d, steps = 7) => {
  const sum = vec3(0).toVar(); If(F.LOOK.u.greaterThan(0.02).and(d.y.greaterThan(0.015)), () => {
    const t = F.uTime, k0 = d.xz.div(d.y.add(0.045)).toVar();
    for (let i = 0; i < steps; i++) { const h = i / steps, p = k0.mul(1 + h * 0.80).toVar(), hue = mix(C.green, C.rose, Math.min(1, h * 1.3)), w = Math.exp(-h * 2.5) * (i ? 1 : 1.3);
      for (const [z, A, s] of HANG) { const x = p.x.div(-z).add(p.y.div(-z).mul(0.10)), fold = noise(vec2(x.mul(0.115).add(t.mul(0.0011)), s)).r.sub(0.5).mul(2.5).add(noise(vec2(x.mul(0.42).sub(t.mul(0.0026)), s + 0.19)).g.sub(0.5).mul(0.42)), off = p.y.sub(z).sub(fold.mul(A)).div(-z), body = smoothstep(0.27, 0, abs(off)).pow(1.5), ray = noise(vec2(x.mul(0.72).add(t.mul(0.004)), s + 0.4)).b.sub(0.30).mul(2.1).clamp(0.08, 1.2), much = smoothstep(0.26, 0.56, noise(vec2(x.mul(0.10).sub(t.mul(0.0017)), s + 0.63)).g);
        sum.addAssign(hue.mul(body).mul(ray).mul(much).mul(smoothstep(2.9, 1.3, abs(x))).mul(w)); } }
    sum.mulAssign(smoothstep(0.02, 0.15, d.y).mul(float(8.5 / steps)).mul(F.AURORA.u).mul(smoothstep(0.45, 1, F.LOOK.u)));
  }); return sum; };

// ---- what the ice gives back ------------------------------------------------------------------
// The far shore as the ice sees it: for every direction, how steeply it stands up
// from the seat, and how far off. land.js fills it in.
export const PROFILE = new THREE.DataTexture(new Float32Array(1024 * 4), 1024, 1, THREE.RGBAFormat, THREE.FloatType); PROFILE.wrapS = THREE.RepeatWrapping; PROFILE.minFilter = PROFILE.magFilter = THREE.NearestFilter;
// d: the way up; near: how far from the seat the ice is that asks
export const mirrorAt = (d, near = float(0), steps = 3) => { const col = skyAt(d).add(aurora(d, steps)).toVar(), flat = d.xz.length().max(0.02), a = d.x.atan(d.z).div(Math.PI * 2).add(1), g = a.mul(1024).sub(0.5), i = g.floor(), h = mix(texture(PROFILE, vec2(i.add(0.5).div(1024), 0.5)), texture(PROFILE, vec2(i.add(1.5).div(1024), 0.5)), g.fract()).toVar();
  const slope = d.y.div(flat).mul(near.div(h.y.max(1)).oneMinus().max(0.02)), half = mix(C.low, C.sky, 0.5), up = d.y.div(flat).mul(h.y.sub(near)), wood = mix(half.mul(vec3(0.30, 0.33, 0.36)), half.add(C.side).mul(0.85), smoothstep(2.4, 0.5, up));   // the snowy bank first, and trees over it
  return mix(col, mix(wood, hazeAt(vec3(d.x, 0, d.z)), h.z), smoothstep(h.x.mul(1.02), h.x.mul(0.80), slope).mul(smoothstep(h.y, h.y.sub(4), near))); };

// ---- light arriving at P, facing N ---------------------------------------------------------
const W = (() => { const { x, y, z, turn } = F.SAUNA, s = Math.sin(turn), c = Math.cos(turn); return { at: vec3(x + 0.62 * c + 1.75 * s, y + 1.28, z - 0.62 * s + 1.75 * c), n: vec3(s, 0, c) }; })();
export const skyGlow = N => C.green.mul(0.20).add(C.rose.mul(0.08)).mul(F.AURORA.u).mul(N.y.mul(0.5).add(0.5));
export function lightAt(P, N, { vis = float(1), open = float(1), wrap = 0.05, thin = 0, lamps = true } = {}) {
  const s = dot(N, S).toVar(); let d = s.add(wrap).div(1 + wrap).max(0); if (thin) d = d.add(max(s.negate(), 0).mul(thin));
  let E = C.sun.mul(d).mul(vis).add(mix(C.low, C.sky, N.y.mul(0.5).add(0.5)).add(C.side.mul(dot(N, SH).mul(0.5).add(0.5).pow(2))).add(skyGlow(N)).mul(open));
  if (lamps) { F.LANTERNS.forEach((L, i) => { const c = vec3(L.x, L.y + 0.05, L.z).sub(P).toVar(), c2 = dot(c, c).toVar(); E = E.add(C.lamp.mul(uFlame).mul(0.30).mul(dot(N, c.div(c2.sqrt())).add(0.18).div(1.18).clamp()).div(c2.add(0.05))); });
    const c = W.at.sub(P).toVar(), c2 = dot(c, c).toVar(), u = c.div(c2.sqrt()); E = E.add(C.room.mul(max(dot(u.negate(), W.n), 0)).mul(dot(N, u).add(0.25).div(1.25).clamp()).div(c2.add(0.6)).mul(1.2)); }
  return E;
}
export { noise, NOISE, W as WINDOW };
