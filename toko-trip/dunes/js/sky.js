// THE SKY: the last of the sun, then no moon and the whole galaxy. One dome, one
// shader. The stars are points of their own, because a star smeared over a pixel
// is not a star.
import * as THREE from 'three';
import * as F from './field.js?v=5';
import { C, S, S2, skyAt, hazeAt, noise } from './light.js?v=5';
import { tile } from '../../cove/js/shade.js?v=5';
const { attribute, varying, texture, positionWorld, positionGeometry, cameraPosition, cameraViewMatrix, screenCoordinate, vec2, vec3, float, mix, smoothstep, max, min, abs, dot, normalize, length, exp, sin, fract, Fn } = THREE.TSL;
const G = new THREE.Vector3(0.80, 0.30, 0.52).normalize();      // the pole of the galaxy: its band stands up out of the trough
function dome() {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, fog: false }), v = F.LOOK.u, t = F.uTime;
  const GN = vec3(G.x, G.y, G.z);
  m.colorNode = Fn(() => {
    const d = normalize(positionWorld.sub(cameraPosition)).toVar(), e = max(d.y, 0).toVar(), s = max(dot(d, S), 0).toVar(), col = skyAt(d).toVar();
    // the galaxy, standing up out of the left of the view
    const off = dot(d, GN).toVar(), g1 = noise(d.xy.mul(0.55).add(d.z.mul(0.3))), g2 = noise(d.zy.mul(1.6).add(d.x.mul(0.7))), band = exp(off.mul(off).mul(-14)), lane = smoothstep(0.42, 0.68, g1.g.mul(0.55).add(g2.r.mul(0.45)).add(exp(off.mul(off).mul(-160)).mul(0.14)));
    col.addAssign(mix(vec3(0.030, 0.038, 0.066), vec3(0.070, 0.056, 0.060), exp(off.mul(off).mul(-60))).mul(band).mul(g2.g.mul(0.9).add(0.35)).mul(lane.mul(-0.80).add(1)).mul(smoothstep(0.03, 0.35, e)).mul(v).mul(1.25));
    // high cloud, combed by the wind; its underside takes the colour first
    const p = d.xz.div(e.add(0.13)).toVar(), w = vec2(p.x.mul(0.83).sub(p.y.mul(0.56)), p.x.mul(0.56).add(p.y.mul(0.83))).toVar(), dr = t.mul(0.0011), bend = noise(p.mul(0.035).add(dr.mul(0.2))).ba.sub(0.5).mul(0.13);
    const comb = noise(vec2(w.x.mul(0.055).sub(dr), w.y.mul(0.30)).add(bend)).r.mul(0.50).add(noise(vec2(w.x.mul(0.13).sub(dr.mul(1.6)), w.y.mul(0.95)).add(bend.mul(1.5))).g.mul(0.30)).add(noise(vec2(w.x.mul(0.4).sub(dr.mul(2)), w.y.mul(2.6)).add(bend.mul(2.2))).r.mul(0.20)), where = noise(p.mul(0.052).add(vec2(0.31, 0.12)).sub(dr.mul(0.5))).g;
    const thin = smoothstep(0.54, 0.90, comb.mul(0.58).add(where.mul(0.54))).mul(smoothstep(0.03, 0.20, e)).toVar();
    const lit = C.mid.mul(0.55).add(C.warm.mul(0.62).mul(smoothstep(-0.55, 1, dot(d, S)).mul(0.75).add(0.25))).add(C.glow.mul(s.pow(5)).mul(0.55));
    col.assign(mix(col, lit, thin.mul(mix(float(0.58), float(0.10), v))));
    // the sun, which goes under rather than out
    const low = normalize(vec3(F.SUN.x, float(F.SUN.y).sub(v.mul(0.26)), F.SUN.z)), q = dot(d, low);
    col.addAssign(vec3(70, 42, 17).mul(smoothstep(0.999955, 0.999985, q)).mul(v.oneMinus()).mul(F.NOON.u.oneMinus()).add(C.glow.mul(max(q, 0).pow(900)).mul(1.4)));
    const hi = max(dot(d, S2), 0).toVar(); col.addAssign(vec3(60, 56, 48).mul(smoothstep(0.999955, 0.999985, hi)).add(vec3(1.2, 1.15, 1.0).mul(hi.pow(700).add(hi.pow(40).mul(0.14)))).mul(F.NOON.u));
    const hz = hazeAt(vec3(d.x, 0, d.z));
    col.assign(mix(col, hz, smoothstep(0.004, -0.004, d.y)));
    const grain = fract(fract(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715))).mul(52.9829189)).sub(0.5); return col.mul(grain.mul(0.03).add(1));
  })();
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1300, 32, 20), m); mesh.name = 'sky'; mesh.frustumCulled = false; mesh.renderOrder = -10; return mesh;
}
function stars(n) {
  const r = F.rng(1969), at = [], bit = [], idx = [], p = new THREE.Vector3(); let made = 0;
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
