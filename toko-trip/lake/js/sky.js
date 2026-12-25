// THE SKY over the lake: heaped morning cloud, or every star there is once the
// generators stop. A shower brings its own ceiling with it, and it is drawn
// from the same band of rain that everything else asks about.
import * as THREE from 'three';
import * as F from './field.js?v=2';
import { C, S, M, SH, skyAt, hazeAt, noise } from './light.js?v=2';
const { attribute, varying, positionWorld, positionGeometry, cameraPosition, cameraViewMatrix, screenCoordinate, vec2, vec3, float, mix, smoothstep, max, min, dot, normalize, length, exp, sin, fract, Fn } = THREE.TSL;
const G = new THREE.Vector3(-0.62, 0.30, 0.72).normalize(), GN = vec3(G.x, G.y, G.z);

function dome() {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, fog: false }), v = F.LOOK.u, t = F.uTime;
  m.colorNode = Fn(() => {
    const d = normalize(positionWorld.sub(cameraPosition)).toVar(), e = max(d.y, 0).toVar(), col = skyAt(d).toVar();
    // the galaxy
    const off = dot(d, GN).toVar(), g1 = noise(d.xy.mul(0.55).add(d.z.mul(0.3))), g2 = noise(d.zy.mul(1.6).add(d.x.mul(0.7))), lane = smoothstep(0.42, 0.68, g1.g.mul(0.55).add(g2.r.mul(0.45)).add(exp(off.mul(off).mul(-160)).mul(0.14)));
    col.addAssign(mix(vec3(0.030, 0.038, 0.066), vec3(0.070, 0.056, 0.060), exp(off.mul(off).mul(-60))).mul(exp(off.mul(off).mul(-14))).mul(g2.g.mul(0.9).add(0.35)).mul(lane.mul(-0.80).add(1)).mul(smoothstep(0.05, 0.4, e)).mul(v).mul(F.uOver.oneMinus()).mul(0.62));
    // heaped cloud: the same shape asked for twice, once a little toward the sun,
    // and the difference is which side of it is lit
    const p = d.xz.div(e.add(0.16)).toVar(), dr = vec2(t.mul(0.00045), t.mul(0.0008)), heap = q => { const w = noise(q.mul(0.052).add(dr)); return w.r.mul(0.56).add(noise(q.mul(0.17).add(w.ba.mul(0.10)).add(dr.mul(1.8))).g.mul(0.29)).add(noise(q.mul(0.52).sub(dr.mul(2.6))).r.mul(0.15)); };
    const h0 = heap(p).toVar(), h1 = heap(p.add(vec2(F.SUN.x, F.SUN.z).mul(0.55))), body = smoothstep(0.50, 0.66, h0).mul(smoothstep(0.02, 0.16, e)).toVar(), lit = h0.sub(h1).mul(4.2).add(0.52).clamp();
    const near = max(dot(d, S), 0), cloud = mix(C.shade, C.lit, lit.mul(mix(float(1), float(0.55), smoothstep(0.66, 0.86, h0)))).add(C.glow.mul(near.pow(7)).mul(0.35)).add(C.moon.mul(max(dot(d, M), 0).pow(7).mul(0.8)));
    col.assign(mix(col, mix(cloud, hazeAt(d), exp(e.mul(-7)).mul(0.75)), body.mul(mix(float(0.90), float(0.62), v))));
    // the sun behind a thin place in it; the moon later
    const q = dot(d, S); col.addAssign(C.glow.mul(smoothstep(0.99994, 0.99999, q).mul(22)).mul(v.oneMinus()).mul(F.uOver.oneMinus()).mul(body.mul(-0.9).add(1)));
    const mr = length(d.sub(M)).toVar(), mu = d.sub(M).div(0.0125), face = noise(mu.xy.mul(0.11).add(0.27)).r;
    col.addAssign(vec3(1.35, 1.30, 1.15).mul(smoothstep(0.0126, 0.0118, mr)).mul(face.mul(0.75).add(0.42)).add(C.moon.mul(exp(mr.mul(-26)).mul(0.24).add(exp(mr.mul(-5)).mul(0.055)))).mul(v).mul(F.uOver.mul(-0.96).add(1)).mul(body.mul(-0.7).add(1)));
    // the shower's own cloud, with a ragged underside, and the rain hanging from it
    const far = min(float(430).div(max(d.y, 0.02)), 1000), P = cameraPosition.add(d.mul(far)).toVar(), n = noise(P.xz.mul(0.0011)).r.mul(0.6).add(noise(P.xz.mul(0.0043).add(dr)).g.mul(0.4)).toVar();
    const roof = F.rainNode(P.xz.sub(vec2(F.DIR.x, F.DIR.y).mul(n.mul(260).add(20)))).mul(smoothstep(0.03, 0.14, e)).toVar(); col.assign(mix(col, mix(C.shade.mul(0.80), C.zen, n.mul(1.3).sub(0.2).clamp()), roof.mul(0.94)));
    const flat = P.xz.sub(cameraPosition.xz), at = k => F.rainNode(cameraPosition.xz.add(flat.mul(k))), hang = at(0.22).add(at(0.58)).add(at(0.94)).div(3).mul(length(flat)).mul(-0.0050).exp().oneMinus(); col.assign(mix(col, C.veil, hang.mul(exp(e.mul(-2.2)))));
    const grain = fract(fract(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715))).mul(52.9829189)).sub(0.5); return col.mul(grain.mul(0.03).add(1));
  })();
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(2100, 32, 20), m); mesh.name = 'sky'; mesh.frustumCulled = false; mesh.renderOrder = -10; return mesh;
}
function stars(n) {
  const r = F.rng(1987), at = [], bit = [], idx = [], p = new THREE.Vector3(); let made = 0;
  while (made < n) { p.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1); const l = p.length(); if (l > 1 || l < 0.1) continue; p.divideScalar(l); if (p.y < 0.03) continue; const o = p.dot(G); if (r() > 0.32 + 0.68 * Math.exp(-o * o * 11)) continue; const mag = Math.pow(r(), 6.5), q = r(), k = made * 4; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { at.push(p.x * 2000, p.y * 2000, p.z * 2000); bit.push(u, v, q, mag); } idx.push(k, k + 1, k + 2, k, k + 2, k + 3); made++; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('aBit', new THREE.Float32BufferAttribute(bit, 4)); g.setIndex(idx);
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }), b = attribute('aBit', 'vec4'), rt = vec3(cameraViewMatrix.element(0).x, cameraViewMatrix.element(1).x, cameraViewMatrix.element(2).x), up = vec3(cameraViewMatrix.element(0).y, cameraViewMatrix.element(1).y, cameraViewMatrix.element(2).y);
  const on = smoothstep(b.z.mul(0.3).add(0.55), b.z.mul(0.3).add(0.70), F.LOOK.u).mul(F.uOver.oneMinus()), size = b.w.mul(3.2).add(2.25);
  m.positionNode = positionGeometry.add(cameraPosition).add(rt.mul(b.x).add(up.mul(b.y)).mul(size).mul(on.greaterThan(0.001).select(1, 0)));
  const low = smoothstep(0.03, 0.26, positionGeometry.y.div(2000)), tw = sin(F.uTime.mul(b.z.mul(3).add(1.6)).add(b.z.mul(90))).mul(low.oneMinus().mul(0.45).add(0.10)).add(0.92), e = varying(on.mul(low).mul(tw).mul(b.w.mul(2.1).add(0.34))), f = varying(b), tint = varying(mix(vec3(1.0, 0.80, 0.60), vec3(0.66, 0.80, 1.0), smoothstep(0.15, 0.6, b.z)));
  m.colorNode = tint.mul(smoothstep(1, 0, length(f.xy)).pow(2.2)).mul(e).mul(1.5); const mesh = new THREE.Mesh(g, m); mesh.name = 'stars'; mesh.frustumCulled = false; mesh.renderOrder = -9; return mesh;
}
export async function create({ scene, camera }) {
  const d = dome(), s = stars(Math.round(1500 + 2300 * F.TIER.density)), eye = new THREE.Vector3(); scene.add(d, s);
  return { dome: d, stars: s, update() { camera.getWorldPosition(eye); d.position.copy(eye); s.visible = F.LOOK.v > 0.5; } };
}
