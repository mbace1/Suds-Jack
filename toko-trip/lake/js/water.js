// THE LAKE. Its mirror is a picture of the bay taken from where your eye would
// be if it were as far under the water as it is over it. From there, a line of
// sight and its reflection are the same line, so from the seat the picture is
// not an approximation of the reflection, it is the reflection. What stands
// near enough for a step to matter is drawn again upside down (see near.js).
import * as THREE from 'three';
import * as F from './field.js?v=1';
import { C, S, M, skyAt, air, noise, uFlame, L0 } from './light.js?v=1';
const { positionWorld, cameraPosition, cubeTexture, vec2, vec3, vec4, float, uniform, mix, smoothstep, normalize, reflect, dot, max, min, exp, length, abs, Fn, fract, sin, floor } = THREE.TSL;

const hash = p => { const q = fract(p.mul(vec2(0.1031, 0.1130))).toVar(), d = dot(q, q.yx.add(33.33)); return fract(q.x.add(d).mul(q.y.add(d))); };
// Rings: one drop to a square, each in its own time, none where the roof is.
export const drops = (p, size, rate, seed) => { const q = p.div(size), id = floor(q).toVar(), h = hash(id.add(seed)).toVar(), t = F.uTime.mul(rate).add(h.mul(7.3)), n = floor(t), k = fract(t).toVar(), at = vec2(hash(id.add(n.mul(3.1)).add(seed + 5)), hash(id.add(n.mul(5.7)).add(seed + 9))).mul(0.5).add(0.25), v = fract(q).sub(at).toVar(), r = length(v).add(1e-4), w = r.sub(k.mul(0.25)); return v.div(r).mul(sin(w.mul(75)).mul(exp(w.mul(w).mul(-700)))).mul(k.oneMinus().pow(1.6)).mul(smoothstep(0, 0.06, k)); };
export const FLOATS = Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, -100, 0)), uFloats = THREE.TSL.uniformArray(FLOATS, 'vec4');      // x, z, when it was put down, how bright

export const body = (P, dist) => { const n = noise(P.xz.div(60).add(vec2(F.uTime.mul(0.0008), 0))); return C.jade.mul(n.r.mul(0.7).add(0.65)); };
export const slant = (N, V) => float(1).sub(max(dot(N, V), 0.015)).pow(4.6).mul(0.95).add(0.030);
// how the skin of it lies: nearly flat, combed where a breath of wind is touching it, beaten when it rains
export const skin = (p, dist) => { const t = F.uTime, near = smoothstep(26, 2, dist), g = F.uGust, puff = smoothstep(0.50, 0.70, noise(p.div(95).add(vec2(t.mul(0.004), t.mul(0.010)))).r).mul(g.mul(1.6)).add(g.mul(0.25)).toVar();
  const n1 = noise(p.div(9.5).add(vec2(t.mul(0.010), t.mul(0.007)))), n2 = noise(p.mul(vec2(1, 0.72)).div(2.6).sub(vec2(t.mul(0.021), t.mul(-0.026)))), n3 = noise(p.mul(vec2(1, 0.72)).div(0.72).add(vec2(t.mul(0.05), t.mul(0.066))));
  return n1.ba.sub(0.5).mul(0.016).add(n2.ba.sub(0.5).mul(puff.mul(0.085).add(0.012)).mul(smoothstep(160, 10, dist))).add(n3.ba.sub(0.5).mul(puff.mul(0.16).add(0.008)).mul(near)); };

export async function create({ scene, renderer }) {
  const eye = new THREE.Vector3(0, F.WATER - (1.22 - F.WATER), 0), shots = [0, 1].map(() => { const rt = new THREE.CubeRenderTarget(F.TIER.mirror, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cam = new THREE.CubeCamera(1, 3000, rt); cam.position.copy(eye); return { rt, cam }; });
  const mat = new THREE.MeshBasicNodeMaterial({ fog: false }), P = positionWorld;
  mat.colorNode = Fn(() => {
    const p = P.xz, V = cameraPosition.sub(P).toVar(), dist = length(V).toVar(); V.divAssign(dist); const t = F.uTime, rain = F.rainNode(p).toVar();
    const open = smoothstep(-0.05, 0.12, max(max(abs(p.x).sub(F.EAVE.x), float(F.EAVE.z).sub(p.y)), p.y.sub(2.4)));      // dry under the roof
    const rings = drops(p, 0.34, 1.5, 1).add(drops(p.add(3.7), 0.21, 1.9, 40)).add(drops(p.add(9.1), 0.52, 1.2, 80)).mul(smoothstep(15, 5, dist)).mul(rain).mul(open).toVar();
    const s = skin(p, dist).add(rings.mul(0.55)).add(noise(p.div(0.9).add(vec2(t.mul(0.31), t.mul(0.23)))).ba.sub(0.5).mul(0.20).mul(rain).mul(smoothstep(4, 16, dist))).toVar();
    let lamps = vec3(0); for (let i = 0; i < FLOATS.length; i++) { const q = uFloats.element(i), d = p.sub(q.xy).toVar(), r = length(d).add(0.001), k = t.sub(q.z), w = r.sub(k.mul(0.42)); s.addAssign(d.div(r).mul(sin(w.mul(24)).mul(exp(w.mul(w).mul(-16)))).mul(exp(k.mul(-0.55))).mul(0.10)); lamps = lamps.add(vec3(1.25, 0.52, 0.14).mul(q.w).mul(exp(r.mul(-4.5)).mul(0.30))); }
    const N = normalize(vec3(s.x, 1, s.y)).toVar(), f = slant(N, V).toVar(), R = reflect(V.negate(), N).toVar(); R.y.assign(abs(R.y).add(0.004));
    const blur = length(s).mul(26).min(2.2).add(smoothstep(60, 500, dist).mul(0.6)), night = F.LOOK.u;
    const seen = mix(cubeTexture(shots[0].rt.texture, R).level(blur).rgb, cubeTexture(shots[1].rt.texture, R).level(blur).rgb, night).toVar(); seen.assign(mix(seen, mix(skyAt(R), C.veil, 0.45), max(F.uOver.mul(0.72), rain.mul(0.80))));
    // rain close to, on a bright lake, is mostly white: ten thousand small crowns
    const beat = rain.mul(open).mul(smoothstep(2, 14, dist)).mul(noise(p.div(2.1).add(t.mul(0.9))).r.mul(0.7).add(0.5));
    const deep = body(P, dist).add(C.veil.mul(beat).mul(0.10)).toVar(), glint = C.sun.mul(max(dot(R, S), 0).pow(2600).mul(9).add(max(dot(R, S), 0).pow(60).mul(0.035))).add(C.moon.mul(max(dot(R, M), 0).pow(2200).mul(9).add(max(dot(R, M), 0).pow(40).mul(0.05)))).mul(F.uOver.oneMinus());
    // the raft shuts the light out, and throws its own shadow a little further
    const under = smoothstep(0.55, -0.15, max(max(abs(p.x).sub(F.DECK.x1), float(F.DECK.z0).sub(p.y)), p.y.sub(3))); deep.mulAssign(under.mul(-0.72).add(1)); f.mulAssign(under.mul(-0.55).add(1));
    const to = L0.sub(P), l2 = dot(to, to), lamp = C.lamp.mul(uFlame).mul(max(dot(R, to.div(l2.sqrt())), 0).pow(180).mul(1.8).add(float(0.10).div(l2.add(0.4)).mul(0.25)));
    return air(seen.mul(f).add(deep.mul(f.oneMinus())).add(glint.mul(f.mul(0.85).add(0.15))).add(lamp).add(lamps), P);
  })();
  // Rings, close together near you, and the middle of them NOT under your eye: one fan of
  // great triangles meeting there fell apart whenever you looked exactly level.
  const g = new THREE.BufferGeometry(), at = [], ix = [], R = [2, 5, 12, 30, 80, 220, 700, 1900], n = 64, cx = 0.37, cz = 0.91; at.push(cx, F.WATER, cz); R.forEach((r, j) => { for (let i = 0; i < n; i++) { const a = (i + j % 2 * 0.5) / n * Math.PI * 2, k = i, l = (i + 1) % n, o = 1 + j * n, u = o - n; at.push(cx + Math.cos(a) * r, F.WATER, cz + Math.sin(a) * r); if (!j) ix.push(0, o + l, o + k); else ix.push(u + k, o + l, o + k, u + k, u + l, o + l); } }); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(ix); mat.side = THREE.DoubleSide; const lake = new THREE.Mesh(g, mat); lake.name = 'lake'; lake.frustumCulled = false; lake.renderOrder = 1; mat.depthWrite = false; lake.matrixAutoUpdate = false; scene.add(lake);
  return { lake, shots, eye, look(i) { F.LOOK.u.value = i; const hid = []; scene.traverse(o => { if (o.visible && (o === lake || o.userData.noMirror)) { hid.push(o); o.visible = false; } }); const x = renderer.xr.enabled; renderer.xr.enabled = false; shots[i].cam.update(renderer, scene); renderer.xr.enabled = x; for (const o of hid) o.visible = true; F.LOOK.u.value = F.LOOK.v; } };
}
