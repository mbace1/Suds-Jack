// clear.js — a big gel lit as real gelatin: light goes INTO it, and what you see is what comes back out.
//
// v194 (owner, 23 Dec 2026: "the big jellies look is ok, but doesn't look physical yet … it could be actual physical
// rendering"). Until now a big body was a painted skin: one colour a side, whatever was behind it or cut out of it. Here
// each point of the skin bends the line of sight in (Snell), and follows it through the body's own flesh (flesh.js's field,
// as a 3D texture): what is behind it dims and takes the gel's colour by how much jelly it came through (Beer–Lambert), the
// sun and the sky light the flesh along the way by how much jelly THEY came through (one scatter), and a hole inside shows as
// a hole, because there is nothing there. So thin is pale and bright, thick is deep, and a tunnel is seen through the side.
// The skin's own shine is three's: a clear dielectric over it, reflecting the world's sky and sun.
//
// WHAT IS INSIDE (`kinds`): each kind of gel has a second jelly set in the first — a core, layers, a marbling, pips, the
// slices of an orange — and air in it, so to cut one open is to see something. It is painted into the same 3D texture (a
// second channel) when the body is made, so it costs the picture nothing; it is a look only, and is cut away with the flesh.
//
// Numbers: TUNING.death.flesh.clear. A look only. `on: false` is v193's.
import * as THREE from 'three/webgpu';
import {
  attribute, varying, vec2, vec3, vec4, float, uniform, texture3D, Fn, Loop, exp, clamp, dot, min, max, abs, mix, normalize, refract, smoothstep, fract, sin,
  materialReference, positionWorld, normalWorld, cameraPosition, modelWorldMatrixInverse, modelWorldMatrix, cameraViewMatrix, screenUV, screenCoordinate, viewportSharedTexture, viewportSafeUV,
} from 'three/tsl';
import { TUNING } from '../tuning.js?v=196';
import { GEL_SUN } from './gel.js?v=196';

const _white = new THREE.Color(1, 1, 1), C = () => TUNING.death.flesh.clear, X0 = -1.16, L = 2.32, Y0 = 0.9 - 0.45 * L, NL = 21, FAR = 3;
// how many steps a ray takes through a body: fewer on a device that has stepped its picture down (setClearSteps)
const STEPS = uniform(24, 'int');
export const setClearSteps = (share) => { const n = C().steps; STEPS.value = Array.isArray(n) ? Math.round(n[0] + (n[1] - n[0]) * Math.max(0, Math.min(1, (share - 0.8) / 0.2))) : n; return STEPS.value; };
export const CLEAR_SUN = uniform(new THREE.Color(1, 1, 1)), CLEAR_SKY = uniform(new THREE.Color(0.4, 0.4, 0.4));   // the world's (main.js applyLight)

const tex3 = (n, format, ch) => { const t = new THREE.Data3DTexture(new Uint8Array(n * n * n * ch), n, n, n); t.format = format; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.generateMipmaps = false; t.needsUpdate = true; return t; };
// a 3D texture read off the material being drawn, as gel.js reads a body's numbers: one graph for every body
// (each with a stand-in of its own: three keys a texture's uniform by the texture it is made with, so two made with one were one)
const texOf = (key) => { const blank = tex3(2, THREE.RGFormat, 2), n = texture3D(blank); n.updateType = 'object'; n.update = (f) => { n.value = f.material.userData[key] ?? blank; }; return n; };

// ── what is inside: a share 0…1 of the second jelly at each point of the body's box, and the air in it ──
const hash = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const soft = (d, w) => Math.min(1, Math.max(0, 0.5 - d / w));
const balls = (n, r, high, k) => { const o = []; for (let i = 0; o.length < n && i < n * 40; i++) { const R = r[0] + (r[1] - r[0]) * hash(i, k + 3), x = (hash(i, k) * 2 - 1) * (0.86 - R), y = R + 0.06 + hash(i, k + 1) * (high - 2 * R - 0.12), z = (hash(i, k + 2) * 2 - 1) * (0.86 - R); if (o.every((b) => Math.hypot(b[0] - x, b[1] - y, b[2] - z) > (b[3] + R) * 1.05)) o.push([x, y, z, R]); } return o; };
const MAKE = {
  core: ({ r = 0.5 }, high) => (x, y, z) => soft(Math.hypot(x, (y - high * 0.45) * 1.8 / Math.max(1.2, high), z) - r, 0.34),
  layers: ({ n = 3 }, high, k) => (x, y, z) => { const t = (y / high + 0.03 * Math.sin(x * 4 + k) + 0.03 * Math.sin(z * 5 - k)) * n; return soft(Math.abs(((t % 1) + 1) % 1 - 0.5) - 0.25, 0.12); },
  swirl: ({ f = 2.6 }, high, k) => (x, y, z) => { const a = Math.sin(y * f + 1.4 * Math.sin(x * 2.1 + k)), b = Math.sin(x * f * 1.1 + 1.6 * a + Math.sin(z * 1.9 - k)), c = Math.sin(z * f + 1.7 * b + a); return soft(-(b * 0.5 + c * 0.6) + 0.25, 0.7); },
  slices: ({ n = 8 }, high, k) => (x, y, z) => { const a = (Math.atan2(z, x) / Math.PI / 2 * n + 9 + k * 0.1) % 1, r = Math.hypot(x, z); return Math.max(soft(0.5 - Math.abs(a - 0.5) - 0.06 / Math.max(r, 0.2), 0.12), soft(r - 0.1, 0.1)); },
  // v195: what the small ones of these show (tuning/species/*.js `mark`): a pale belly, higher in front, a band down the back from nose to tail
  belly: ({ y: h = 0.6, tilt = 0, wave = 0.06 }) => (x, y, z) => soft(y - h - tilt * z + wave * Math.sin(x * 4 + z * 3), 0.26),
  stripe: ({ w = 0.3 }) => (x) => soft(Math.abs(x) - w, 0.16),
  cracks: ({ n = 5 }, high, k) => { const o = Array.from({ length: n }, (_, i) => { const a = hash(i, k) * 6.28, b = (hash(i, k + 1) - 0.5) * 1.6, c = Math.cos(b); return [Math.cos(a) * c, Math.sin(b), Math.sin(a) * c, (hash(i, k + 2) - 0.5) * 1.1]; }); return (x, y, z) => { let m = 0; o.forEach((p, i) => { const far = p[0] * x + p[1] * (y - high / 2) + p[2] * z - p[3]; if (far > 0.11 || far < -0.11) return; const d = Math.abs(far + 0.05 * Math.sin(x * 5 + i) * Math.sin(z * 6 - i)), q = Math.sin(x * 3 + i * 2) + Math.sin(z * 3.4 - i); m = Math.max(m, soft(d - 0.012, 0.07) * Math.min(1, Math.max(0, q + 0.6))); }); return m; }; },
};
const insides = new Map();
const byte = (e) => { const v = 127.5 - e; return v < 0 ? 0 : v > 255 ? 255 : v; };
export const warmInside = (kind, family) => { for (let w = 0; w < C().ways; w++) inside(kind, family, w); };
function inside(kind, family, way) {
  const R = C().kinds[kind] ?? C().kinds.any, key = `${C().kinds[kind] ? kind : 'any'}|${family}|${way}`; if (insides.has(key)) return insides.get(key);
  const M = TUNING.death.flesh.grid + 1, d = L / (M - 1), high = family === 'cube' ? 1.8 : 1.25, g = new Uint8Array(M ** 3), a = R.air ? new Uint8Array(M ** 3).fill(255) : null, k = 255 / (6 * d);   // (the air is kept as the texture has the flesh: 0 a hole, 255 none)
  // (a ball is painted only where it is: the whole box, ball by ball, was a tenth of a second)
  const paint = (o, out, put) => { for (const [x, y, z, r] of o) { const lo = (v, s) => Math.max(0, Math.ceil((v - r - out - s) / d)), hi = (v, s) => Math.min(M - 1, Math.floor((v + r + out - s) / d)); for (let i = lo(x, X0); i <= hi(x, X0); i++) for (let j = lo(y, Y0); j <= hi(y, Y0); j++) for (let k = lo(z, X0); k <= hi(z, X0); k++) put((i * M + j) * M + k, Math.hypot(X0 + i * d - x, Y0 + j * d - y, X0 + k * d - z) - r); } };
  if (a) paint(balls(R.air, R.airR ?? [0.05, 0.12], high, way * 5 + 2), 0.2, (q, e) => { a[q] = Math.min(a[q], byte(-e * k)); });
  if (R.in === 'pips') paint(balls(R.n ?? 9, R.r ?? [0.09, 0.14], high, way * 7 + 1), 0.05, (q, e) => { g[q] = Math.max(g[q], 255 * soft(e, 0.09)); });
  else if (R.in) { const f = MAKE[R.in](R, high, way * 7 + 1); for (let i = 0, q = 0; i < M; i++) for (let j = 0; j < M; j++) for (let k = 0; k < M; k++, q++) g[q] = 255 * f(X0 + i * d, Y0 + j * d, X0 + k * d); }
  const o = { g, a }; insides.set(key, o); return o;
}

let G = null;
function graph() {
  if (G) return G;
  const K = C(), field = texOf('field'), lit = texOf('lit'), u = (k, t) => materialReference(`userData.u.${k}.value`, t);
  const tint = u('tint', 'color'), unit = u('unit', 'float'), glow = u('glow', 'color'), tint2 = u('tint2', 'color'), mixA = u('mixA', 'vec4'), mixB = u('mixB', 'vec4');   // mixA: absorb, scatter, bright, hue; mixB: the second jelly's scatter, its own light, wall, how dense it is
  const at = varying(attribute('at', 'vec3')), i0 = varying(attribute('inA', 'vec3')), i1 = varying(attribute('inB', 'vec3')), i2 = varying(attribute('inC', 'vec3')), torn = varying(attribute('torn', 'float'));
  const M = TUNING.death.flesh.grid + 1, uvF = (p) => p.sub(vec3(X0, Y0, X0)).div(L).mul((M - 1) / M).add(0.5 / M).zyx, uvL = (p) => p.sub(vec3(X0, Y0, X0)).div(L).mul((NL - 1) / NL).add(0.5 / NL).zyx;
  const see = Fn(() => {
    const V = normalize(positionWorld.sub(cameraPosition)), N0 = normalize(normalWorld), N = N0.sub(V.mul(max(dot(N0, V).add(0.06), 0))).normalize(), bent = refract(V, N, float(1 / K.ior)).toVar();
    const loc = modelWorldMatrixInverse.mul(vec4(bent, 0)).xyz, d = normalize(vec3(dot(i0, loc), dot(i1, loc), dot(i2, loc))).toVar();
    // to the far side of the body's box
    const sd = d.add(vec3(1e-5)), far3 = max(vec3(-1.02, -0.02, -1.02).sub(at).div(sd), vec3(1.02, 1.84, 1.02).sub(at).div(sd)), len = max(min(far3.x, min(far3.y, far3.z)), 0.02), ds = len.div(float(STEPS)).toVar();
    const noise = fract(sin(dot(screenCoordinate.xy, vec2(12.9898, 78.233))).mul(43758.5453)).toVar(), soak = (t) => max(t, vec3(0.012)).log().negate().mul(mixA.x).mul(unit), scA = mixA.y.mul(unit).toVar(), scB = mixB.x.mul(unit).toVar(), outA = soak(tint).add(scA).toVar(), outB = soak(tint2).mul(mixB.w).add(scB).toVar(), hueA = mix(vec3(1), tint, mixA.w).toVar(), hueB = mix(vec3(1), tint2, mixA.w).toVar();   // (light that bounced about in there a while has the gel's colour)
    const T = vec3(1).toVar(), sum = vec3(0).toVar(), was = float(1).toVar(), thick = float(0).toVar(), sunD = GEL_SUN, face = dot(V, sunD).mul(0.5).add(0.5), ph = mix(float(K.back), float(K.fwd), face.mul(face)).toVar();
    Loop({ start: 0, end: STEPS, type: 'int', condition: '<' }, ({ i }) => {
      const p = at.add(d.mul(ds.mul(float(i).add(noise.mul(0.9).add(0.05))))), S = field.sample(uvF(p)).level(0).rg.toVar(), f = S.x, m = S.y, inside = smoothstep(0.42, 0.58, f).toVar(), out = mix(outA, outB, m).toVar(), sc = mix(scA, scB, m), hue = mix(hueA, hueB, m), D = lit.sample(uvL(p)).level(0).rg.mul(FAR);
      const come = CLEAR_SUN.mul(exp(outA.mul(D.x).mul(-K.reach))).mul(ph).add(CLEAR_SKY.mul(exp(outA.mul(D.y).mul(-K.reach))));
      const gone = exp(out.mul(ds).mul(inside).negate());
      sum.addAssign(T.mul(come).mul(vec3(1).sub(gone)).mul(sc.div(out)).mul(hue).mul(mixA.z));
      sum.addAssign(T.mul(tint2).mul(m).mul(mixB.y).mul(inside).mul(ds).mul(unit));   // a hot heart gives light of its own
      T.mulAssign(gone);
      const wall = abs(inside.sub(was)); T.mulAssign(float(1).sub(wall.mul(mixB.z))); sum.addAssign(T.mul(wall).mul(CLEAR_SKY).mul(mixB.z.mul(0.6)));   // each wall inside turns some of the light away
      was.assign(inside); thick.addAssign(inside.mul(ds));
    });
    // (torn flesh is wetter and deeper than skin, so a bite reads from above)
    const flesh = tint.max(0.02).pow(vec3(torn.mul(K.torn))).mul(float(1).sub(torn.mul(K.torn * 0.5)));
    const side = cameraViewMatrix.mul(vec4(bent.sub(V), 0)).xy, behind = viewportSharedTexture(viewportSafeUV(screenUV.add(vec2(side.x, side.y.negate()).mul(thick).mul(unit).mul(K.bend)))).rgb;
    const fres = float(1).sub(clamp(dot(N, V.negate()), 0, 1)).pow(5).mul(0.9).add(0.03);
    return sum.add(behind.mul(T)).mul(flesh).mul(float(1).sub(fres)).add(glow);
  });
  return (G = see());
}

export class Clear {
  constructor() {
    const K = C(), m = this.mat = new THREE.MeshPhysicalNodeMaterial({ color: 0x000000, metalness: 0, roughness: K.rough, ior: K.ior, clearcoat: K.coat, clearcoatRoughness: 0.04, transparent: true });
    this.field = tex3(TUNING.death.flesh.grid + 1, THREE.RGFormat, 2); this.lit = tex3(NL, THREE.RGFormat, 2); this.dir = [0, 0, 0]; this.of = null;
    m.userData = { u: { tint: { value: new THREE.Color() }, unit: { value: 1 }, glow: { value: new THREE.Color() }, tint2: { value: new THREE.Color() }, mixA: { value: new THREE.Vector4() }, mixB: { value: new THREE.Vector4() } }, field: this.field, lit: this.lit, clear: true };
    m.emissiveNode = graph();
  }
  // whose it is: `kind`'s own recipe, its colour, and (`way`) which of a few of its insides
  as(kind, hex, family, way = 0) {
    const K = C(), R = { ...K.kinds.any, ...K.kinds[kind] }, u = this.mat.userData.u, full = (t) => t.multiplyScalar(1 / Math.max(t.r, t.g, t.b, 1e-3));
    full(u.tint.value.set(hex)); u.tint2.value.set(R.color ?? hex); if (R.pale) u.tint.value.lerp(_white, R.pale);
    u.mixA.value.set(K.absorb * R.absorb, K.scatter * R.scatter, K.bright * R.bright, K.hue); u.mixB.value.set(K.scatter * R.scatter2, R.light, R.wall, R.dense);
    const o = inside(kind, family, way % K.ways); if (o !== this.in) { this.in = o; this.of = null; } this.kind = kind; this.way = way; return this;
  }
  // the flesh as it is now. `sun`, `up`: where they stand in the body's own space
  set(flesh, sun, up, unit) {
    const { F, N, d } = flesh, M = N + 1, u = this.mat.userData.u; u.unit.value = unit;
    const cut = this.of !== flesh || this.cuts !== flesh.n || this.rolls !== flesh.rolls; if (cut) { this.of = flesh; this.cuts = flesh.n; this.rolls = flesh.rolls; const D = this.field.image.data, k = 255 / (6 * d), { g, a } = this.in, T = flesh.map; for (let q = 0, o = 0; q < F.length; q++, o += 2) { const w = T ? T[q] : q, v = byte(F[q] * k); D[o] = a && a[w] < v ? a[w] : v; D[o + 1] = g[w]; } this.field.needsUpdate = true; }
    const [x, y, z] = this.dir; if (!cut && x * sun[0] + y * sun[1] + z * sun[2] > 0.995) return;
    this.dir = [...sun]; sweep(F, M, d, sun, this.lit.image.data, 0); sweep(F, M, d, up, this.lit.image.data, 1); this.lit.needsUpdate = true;
  }
  dispose() { this.field.dispose(); this.lit.dispose(); this.mat.dispose(); }
}

// how much flesh stands between each point of a coarse grid and the light: slice by slice from the light's side
const deep = new Float32Array(NL ** 3);
function sweep(F, M, d, dir, out, ch) {
  const e = (M - 1) / (NL - 1), h = d * e, st = [NL * NL, NL, 1], fs = [M * M * e, M * e, e], ab = dir.map(Math.abs), a = ab[0] >= ab[1] && ab[0] >= ab[2] ? 0 : ab[1] >= ab[2] ? 1 : 2, b = (a + 1) % 3, c = (a + 2) % 3, sg = dir[a] >= 0 ? 1 : -1, tb = dir[b] / ab[a], tc = dir[c] / ab[a], len = h / ab[a];
  for (let n = 0; n < NL; n++) {
    const i = sg > 0 ? NL - 1 - n : n;
    for (let j = 0; j < NL; j++) for (let k = 0; k < NL; k++) {
      const q = i * st[a] + j * st[b] + k * st[c], f = F[i * fs[a] + j * fs[b] + k * fs[c]], own = Math.min(1, Math.max(0, 0.5 - f / h)) * len; let up = 0;
      if (n) { const y = Math.min(NL - 1.001, Math.max(0, j + tb)), z = Math.min(NL - 1.001, Math.max(0, k + tc)), y0 = y | 0, z0 = z | 0, v = y - y0, w = z - z0, r = (i + sg) * st[a] + y0 * st[b] + z0 * st[c]; up = (deep[r] * (1 - v) + deep[r + st[b]] * v) * (1 - w) + (deep[r + st[c]] * (1 - v) + deep[r + st[b] + st[c]] * v) * w; }
      deep[q] = up + own; out[2 * q + ch] = Math.min(255, (up + own * 0.5) / FAR * 255);
    }
  }
}
