// THE SKY: dawn, or the whole night of it. One dome, one shader: the gradient,
// high thin cloud lit from underneath, the ranges too far off to walk round,
// the sun; and after it the moon and the band of the galaxy. The stars are
// points of their own, because a star smeared over a pixel is not a star.
import * as THREE from 'three';
import * as F from './field.js?v=8';
import { C, S, S2, M, skyAt, hazeAt, noise } from './light.js?v=8';
import { tile } from '../../cove/js/shade.js?v=5';
const { attribute, varying, texture, positionWorld, positionGeometry, cameraPosition, cameraViewMatrix, screenCoordinate, vec2, vec3, float, mix, smoothstep, max, min, abs, dot, normalize, length, exp, sin, fract, Fn } = THREE.TSL;
const FAR = 0.115;                                      // the tallest far peak, as a slope

// Four ranges, one behind the other, as heights round the circle.
function ranges() {
  const W = 2048, d = new Uint8Array(W * 4); for (let i = 0; i < W; i++) { const a = i / W * Math.PI * 2, x = Math.sin(a), z = Math.cos(a); for (let c = 0; c < 4; c++) { let v = 0, w = 0, k = 1.6 + c * 0.9, g = 0.5; for (let o = 0; o < 7; o++) { v += g * (1 - Math.abs(F.n3(x * k + 20, c * 3, z * k + 20, 200 + c * 9 + o) * 2 - 1)); w += g; g *= 0.52; k *= 2.05; } v = F.smooth(0.42, 0.96, v / w); d[i * 4 + c] = 255 * Math.min(1, v * [1, 0.72, 0.52, 0.36][c] + [0.10, 0.07, 0.05, 0.02][c]); } }
  const t = tile(d, W, 1); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
function dome() {
  const T = ranges(), m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, fog: false }), v = F.LOOK.u, t = F.uTime;
  const G = new THREE.Vector3(0.52, 0.36, 0.78).normalize(), GN = vec3(G.x, G.y, G.z);
  m.colorNode = Fn(() => {
    const d = normalize(positionWorld.sub(cameraPosition)).toVar(), e = max(d.y, 0).toVar(), s = max(dot(d, S), 0).toVar(), col = skyAt(d).toVar();
    // the galaxy, standing up out of the left of the view
    const off = dot(d, GN).toVar(), g1 = noise(d.xy.mul(0.55).add(d.z.mul(0.3))), g2 = noise(d.zy.mul(1.6).add(d.x.mul(0.7))), band = exp(off.mul(off).mul(-14)), lane = smoothstep(0.42, 0.68, g1.g.mul(0.55).add(g2.r.mul(0.45)).add(exp(off.mul(off).mul(-160)).mul(0.14)));
    col.addAssign(mix(vec3(0.030, 0.038, 0.066), vec3(0.070, 0.056, 0.060), exp(off.mul(off).mul(-60))).mul(band).mul(g2.g.mul(0.9).add(0.35)).mul(lane.mul(-0.80).add(1)).mul(smoothstep(0.03, 0.35, e)).mul(v).mul(0.62));
    // high cloud, combed by the wind; its underside takes the colour first
    const p = d.xz.div(e.add(0.13)).toVar(), w = vec2(p.x.mul(0.83).sub(p.y.mul(0.56)), p.x.mul(0.56).add(p.y.mul(0.83))).toVar(), dr = t.mul(0.0011), bend = noise(p.mul(0.035).add(dr.mul(0.2))).ba.sub(0.5).mul(0.13);
    const comb = noise(vec2(w.x.mul(0.055).sub(dr), w.y.mul(0.30)).add(bend)).r.mul(0.50).add(noise(vec2(w.x.mul(0.13).sub(dr.mul(1.6)), w.y.mul(0.95)).add(bend.mul(1.5))).g.mul(0.30)).add(noise(vec2(w.x.mul(0.4).sub(dr.mul(2)), w.y.mul(2.6)).add(bend.mul(2.2))).r.mul(0.20)), where = noise(p.mul(0.052).add(vec2(0.31, 0.12)).sub(dr.mul(0.5))).g;
    const thin = smoothstep(0.54, 0.90, comb.mul(0.58).add(where.mul(0.54))).mul(smoothstep(0.03, 0.20, e)).toVar();
    const lit = C.shade.mul(0.95).add(C.lit.mul(0.62).mul(smoothstep(-0.55, 1, dot(d, S)).mul(0.75).add(0.25))).add(C.glow.mul(s.pow(5)).mul(0.55)).add(C.moon.mul(max(dot(d, M), 0).pow(8).mul(0.7).add(0.10)));
    col.assign(mix(col, lit, thin.mul(mix(float(0.64), float(0.36), v))));
    // the sun, which goes under rather than out
    const low = normalize(vec3(F.SUN.x, float(F.SUN.y).sub(v.mul(0.26)), F.SUN.z)), q = dot(d, low);
    col.addAssign(vec3(70, 42, 17).mul(smoothstep(0.999955, 0.999985, q)).mul(v.oneMinus()).mul(F.NOON.u.oneMinus()).add(C.glow.mul(max(q, 0).pow(900)).mul(1.4)));
    const hi = max(dot(d, S2), 0).toVar(); col.addAssign(vec3(60, 56, 48).mul(smoothstep(0.999955, 0.999985, hi)).add(vec3(1.2, 1.15, 1.0).mul(hi.pow(700).add(hi.pow(40).mul(0.14)))).mul(F.NOON.u));
    // the moon, nearly full
    const mr = length(d.sub(M)).toVar(), md = normalize(vec3(F.MOON.z, 0, -F.MOON.x)), mu = dot(d.sub(M), md).div(0.0125), mv = d.y.sub(M.y).div(0.0125), face = noise(vec2(mu, mv).mul(0.11).add(0.27)).r;
    col.addAssign(vec3(1.35, 1.30, 1.15).mul(smoothstep(0.0126, 0.0118, mr)).mul(smoothstep(-0.95, -0.55, mu.add(mv.mul(0.3)))).mul(face.mul(0.75).add(0.42)).add(C.moon.mul(exp(mr.mul(-26)).mul(0.22).add(exp(mr.mul(-5)).mul(0.055)))).mul(v));
    // ranges, each paler than the one before it, standing in the haze
    const a = d.x.atan(d.z).div(Math.PI * 2), hz = hazeAt(vec3(d.x, 0, d.z)).toVar(), y = d.y.div(d.xz.length().max(0.05)).div(FAR), H = texture(T, vec2(a, 0.5)).toVar(), soft = 0.018;
    const tone = mix(C.shade, C.zen, 0.35).mul(0.85);
    for (const [ch, k, sh] of [['r', 0.80, 0], ['g', 0.66, 0.37], ['b', 0.50, 0.61], ['a', 0.36, 0.13]]) { const h = sh ? texture(T, vec2(a.add(sh), 0.5))[ch] : H[ch]; const foot = smoothstep(h, h.mul(0.15), y).mul(0.55).add(k); col.assign(mix(col, mix(tone, hz, foot.min(1)), smoothstep(h, h.sub(soft), y))); }
    col.assign(mix(col, hz, smoothstep(0.004, -0.004, d.y)));
    const grain = fract(fract(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715))).mul(52.9829189)).sub(0.5); return col.mul(grain.mul(0.03).add(1));
  })();
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1300, 32, 20), m); mesh.name = 'sky'; mesh.frustumCulled = false; mesh.renderOrder = -10; return mesh;
}
function stars(n) {
  const r = F.rng(1969), at = [], bit = [], idx = [], G = new THREE.Vector3(0.52, 0.36, 0.78).normalize(), p = new THREE.Vector3(); let made = 0;
  while (made < n) { p.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1); const l = p.length(); if (l > 1 || l < 0.1) continue; p.divideScalar(l); if (p.y < 0.03) continue; const o = p.dot(G); if (r() > 0.32 + 0.68 * Math.exp(-o * o * 11)) continue; const mag = Math.pow(r(), 6.5), q = r(), k = made * 4; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { at.push(p.x * 1200, p.y * 1200, p.z * 1200); bit.push(u, v, q, mag); } idx.push(k, k + 1, k + 2, k, k + 2, k + 3); made++; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('aBit', new THREE.Float32BufferAttribute(bit, 4)); g.setIndex(idx);
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }), b = attribute('aBit', 'vec4'), rt = vec3(cameraViewMatrix.element(0).x, cameraViewMatrix.element(1).x, cameraViewMatrix.element(2).x), up = vec3(cameraViewMatrix.element(0).y, cameraViewMatrix.element(1).y, cameraViewMatrix.element(2).y);
  const on = smoothstep(b.z.mul(0.3).add(0.55), b.z.mul(0.3).add(0.70), F.LOOK.u), size = b.w.mul(1.9).add(1.35);
  m.positionNode = positionGeometry.add(cameraPosition).add(rt.mul(b.x).add(up.mul(b.y)).mul(size).mul(on.greaterThan(0.001).select(1, 0)));
  const low = smoothstep(0.02, 0.22, positionGeometry.y.div(1200)), tw = sin(F.uTime.mul(b.z.mul(3).add(1.6)).add(b.z.mul(90))).mul(low.oneMinus().mul(0.45).add(0.10)).add(0.92), e = varying(on.mul(low).mul(tw).mul(b.w.mul(2.1).add(0.34))), f = varying(b), tint = varying(mix(vec3(1.0, 0.80, 0.60), vec3(0.66, 0.80, 1.0), smoothstep(0.15, 0.6, b.z)));
  m.colorNode = tint.mul(smoothstep(1, 0, length(f.xy)).pow(2.2)).mul(e).mul(1.5); const mesh = new THREE.Mesh(g, m); mesh.name = 'stars'; mesh.frustumCulled = false; mesh.renderOrder = -9; return mesh;
}
export async function create({ scene, camera }) {
  const d = dome(), s = stars(Math.round(1500 + 2300 * F.TIER.density)), eye = new THREE.Vector3(); scene.add(d, s);
  return { dome: d, stars: s, update() { camera.getWorldPosition(eye); d.position.copy(eye); s.visible = F.LOOK.v > 0.5; } };
}
