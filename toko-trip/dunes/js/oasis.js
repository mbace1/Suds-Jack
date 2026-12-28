// THE OASIS: a pool that holds the sky, and the date palms that found it first.
import * as THREE from 'three';
import * as BGU from 'three/addons/utils/BufferGeometryUtils.js';
import * as F from './field.js?v=1';
import { C, S, lightAt, air, skyAt, noise } from './light.js?v=1';
import { palm, tuft } from '../../cove/js/plants.js?v=3';
const { attribute, varying, vertexColor, positionLocal, positionWorld, normalWorldGeometry, cameraPosition, vec2, vec3, float, mix, smoothstep, max, min, abs, dot, normalize, length, sin, reflect, select, Fn } = THREE.TSL;
const { rng, POOL, lerp } = F;

// everything that grows: it gives with the wind by how far it is from its root
function green() {
  const m = new THREE.MeshBasicNodeMaterial({ fog: false, side: THREE.DoubleSide }), b = attribute('aBend', 'vec2'), P0 = positionLocal, w = F.gustNode(P0.xz).toVar(), t = F.uTime, a = b.x.mul(b.x);
  m.positionNode = P0.add(vec3(F.WIND.x, -0.35, F.WIND.z).mul(w.sub(0.08).mul(0.20)).add(vec3(sin(t.mul(1.3).add(b.y)).mul(0.05), sin(t.mul(2.1).add(b.y.mul(1.7))).mul(-0.04), sin(t.mul(1.7).add(b.y.mul(1.3))).mul(0.045)).mul(w.mul(3).add(0.35))).mul(a));
  const vis = varying(mix(attribute('aSee', 'vec2').x, attribute('aSee', 'vec2').y, smoothstep(POOL.y, POOL.y + 7, positionLocal.y)));
  m.colorNode = Fn(() => { const P = positionWorld, N0 = normalize(normalWorldGeometry), V = normalize(cameraPosition.sub(P)), N = select(dot(N0, V).lessThan(0), N0.negate(), N0), leaf = smoothstep(0.0, 0.02, varying(b.x));
    return air(vertexColor().rgb.mul(mix(vec3(0.80, 0.66, 0.50), vec3(1.05, 0.98, 1.15), leaf)).mul(lightAt(P, N, { vis, thin: 0.55, wrap: 0.3, fire: false }).add(C.warm.mul(0.05))), P); })();
  return m;
}
function spread(geo, mat, places) {
  const n = places.length, mesh = new THREE.InstancedMesh(geo, mat, n), see = new Float32Array(n * 2), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  places.forEach(({ x, z, turn, big, tall = 1 }, i) => { const y = F.groundHeight(x, z); mesh.setMatrixAt(i, m.compose(p.set(x, y, z), q.setFromEuler(e.set(0, turn, 0)), s.set(big, big * tall, big))); see[i * 2] = F.sunlit(x, y + 0.2, z); see[i * 2 + 1] = F.sunlit(x, y + 6.5, z); });
  geo.setAttribute('aSee', new THREE.InstancedBufferAttribute(see, 2)); mesh.computeBoundingSphere(); return mesh;
}
function trees(mat) {
  const r = rng(61), quest = F.TIER.density < 1, out = [], at = [];
  // on the bank, in twos and threes, never in a row
  for (const [a, n, d] of [[-0.35, 4, 2.4], [0.75, 3, 3.6], [2.45, 5, 2.6], [3.55, 3, 3.0], [-1.6, 2, 2.2]]) for (let i = 0; i < n; i++) { const b = a + (r() - 0.5) * 0.62, R = POOL.r + d + r() * 4; at.push({ x: POOL.x + Math.cos(b) * R / 0.72, z: POOL.z + Math.sin(b) * R / 1.15, turn: r() * 6.28, big: 0.92 + 0.34 * r(), tall: 0.90 + 0.45 * r() }); }
  for (let v = 0; v < 3; v++) { const h = [4.6, 5.9, 3.5][v], lx = [0.7, -0.35, 1.0][v], lz = [0.2, 0.5, -0.4][v], bend = k => [lx * k * k, h * k, lz * k * k], p = palm({ x: 0, z: 0, seg0: bend(0.16), seg1: bend(0.34), seg2: bend(0.52), seg3: bend(0.70), seg4: bend(0.86), crown: bend(1) }, 0, 900 + v, true, quest ? { pairs: 11, wide: 3.0 } : { pairs: 18, wide: 2.0 });
    const c = p.crown.clone(), tr = p.trunk.index ? p.trunk : BGU.mergeVertices(p.trunk); c.scale(1.12, 1.12, 1.12); c.translate(...bend(1)); tr.deleteAttribute('uv'); tr.setAttribute('aBend', new THREE.BufferAttribute(new Float32Array(tr.attributes.position.count * 2), 2)); for (const k of Object.keys(c.attributes)) if (!['position', 'normal', 'color', 'aBend'].includes(k)) c.deleteAttribute(k);
    out.push(spread(BGU.mergeGeometries([c, tr]), mat, at.filter((_, i) => i % 3 === v))); }
  return out;
}
function reeds(mat) {
  const r = rng(17), at = []; for (let i = 0; i < 400 && at.length < (F.TIER.density < 1 ? 56 : 120); i++) { const a = r() * 6.28, R = POOL.r + (r() - 0.35) * 2.6, x = POOL.x + Math.cos(a) * R / 0.72, z = POOL.z + Math.sin(a) * R / 1.15; if (Math.sin(a * 3 + 1) + 0.6 * Math.sin(a * 7) < 0.1) continue; at.push({ x, z, turn: r() * 6.28, big: 1.7 + 1.9 * r() }); }
  return spread(tuft(5, 18, 3), mat, at);
}
function water() {
  const n = 72, P = [POOL.x, POOL.y, POOL.z], I = []; for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, R = POOL.r * (1 + 0.13 * Math.sin(a * 2 + 1) + 0.07 * Math.sin(a * 5)) + 0.5; let x = Math.cos(a) * R / 0.72, z = Math.sin(a) * R / 1.15; P.push(POOL.x + x, POOL.y, POOL.z + z); if (i) I.push(0, i + 1, i); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const m = new THREE.MeshBasicNodeMaterial({ fog: false, side: THREE.DoubleSide });
  m.colorNode = Fn(() => { const W = positionWorld, p = W.xz, t = F.uTime, g = F.gustNode(p).toVar(), a = noise(p.div(6.2).add(vec2(t.mul(0.012), t.mul(0.008)))).toVar(), b = noise(p.div(2.1).sub(vec2(t.mul(0.05), t.mul(-0.03)))).toVar(), V = normalize(cameraPosition.sub(W));
    const N = normalize(vec3(a.b.sub(0.5).mul(0.05).add(b.b.sub(0.5).mul(g.mul(0.30))), 1, a.a.sub(0.5).mul(0.05).add(b.a.sub(0.5).mul(g.mul(0.30))))), R = reflect(V.negate(), N).toVar(), e = abs(R.y).toVar(), az = R.x.div(R.z.negate().max(0.05)).toVar();
    // what stands on the far bank comes down in the water with it
    const bank = noise(vec2(az.mul(0.55).add(p.x.mul(0.012)), 0.3)).r, crowns = smoothstep(0.34, 0.60, bank), tree = smoothstep(0.26, 0.17, e.add(noise(vec2(az.mul(2.1), e.mul(1.3))).g.sub(0.5).mul(0.24))).mul(crowns).mul(0.85), dune = smoothstep(0.105, 0.080, e.add(az.mul(0.03)));
    const sky = skyAt(normalize(vec3(R.x, e, R.z))).toVar(); sky.assign(mix(sky, vec3(0.50, 0.29, 0.17).mul(C.sky.mul(0.62).add(C.low)), dune)); sky.assign(mix(sky, vec3(0.045, 0.055, 0.022).mul(C.sky.add(C.low).mul(1.6)), tree));
    const f = float(1).sub(max(dot(N, V), 0)).pow(4).mul(0.88).add(0.06), deep = vec3(0.020, 0.060, 0.050).mul(C.sky.add(C.low)); return air(mix(deep, sky, f), W); })();
  const o = new THREE.Mesh(g, m); o.name = 'the pool'; return o;
}
export async function create({ scene }) { const mat = green(), all = [water(), ...trees(mat), reeds(mat)]; scene.add(...all); return { all }; }
