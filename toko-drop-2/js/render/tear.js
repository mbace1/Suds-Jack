// tear.js — a killed gel, torn: its pieces and the threads between them, drawn (v189; fracture.js, tear-sim.js).
//
// One mesh a piece of each way a shape breaks, instanced. An instance carries the eight corners of the piece's box where
// the sim has them; the vertex graph bends the mesh inside it, normals with it. One material for all of them, the
// body's jelly in each instance's own colour, paler and brighter on a torn face, so you see what is skin and what is flesh.
import * as THREE from 'three/webgpu';
import { attribute, vec3, vec4, float, mix, cross, normalize, varying, clamp, dot, positionViewDirection, cameraViewMatrix, normalView } from 'three/tsl';
import { PLACE } from './place.js?v=192';
import { TUNING } from '../tuning.js?v=192';
import { fracture, BREAKS } from './fracture.js?v=192';
import { TearSim } from './tear-sim.js?v=192';
import { GEL_SUN, GEL_GLINT, GEL_CORE } from './gel.js?v=192';
import { styleName, styledBody } from './style.js?v=192';

const D = TUNING.death.tear, STRIDE = 28, PER = 32;
const cache = new Map(), built = (fam, way) => { const k = fam + way; if (!cache.has(k)) cache.set(k, fracture(fam, way)); return cache.get(k); };

export class Tear {
  constructor(scene) {
    this.scene = scene; this.sim = new TearSim(); this.meshes = new Map(); this.mat = this._mat();
    this._c = new THREE.Color(); this._white = new THREE.Color(0xffffff); this.scale = 1;
    // a thread: a cord with a waist, thinner the further it is pulled
    const cord = new THREE.LatheGeometry([0, 0.15, 0.35, 0.5, 0.65, 0.85, 1].map((y) => new THREE.Vector2(0.3 + 2.8 * (y - 0.5) ** 2, y)), 7);
    const tm = new THREE.MeshPhysicalNodeMaterial({ roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08 });
    this.threads = new THREE.InstancedMesh(cord, tm, 256); this.threads.setColorAt(0, this._c); this.threads.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.threads.count = 0; this.threads.frustumCulled = false; scene.add(this.threads);
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._up = new THREE.Vector3(0, 1, 0); this._d = new THREE.Vector3(); this._s = new THREE.Vector3(); this._p = new THREE.Vector3();
  }

  _mat() {
    const M = TUNING.material, J = M.jelly, m = new THREE.MeshPhysicalNodeMaterial({ roughness: 0.09, clearcoat: M.clearcoat, clearcoatRoughness: M.clearcoatRoughness, sheen: M.sheen, transmission: 0.35, thickness: 0.8, ior: J.ior, attenuationDistance: 0.6 });
    const c = [0, 1, 2, 3, 4, 5, 6, 7].map((q) => attribute(`c${q}`, 'vec3')), u = attribute('boxAt', 'vec3'), n = attribute('boxNormal', 'vec3'), ink = attribute('ink', 'vec4'), torn = varying(attribute('torn', 'float'));
    const x0 = mix(c[0], c[1], u.x), x1 = mix(c[2], c[3], u.x), x2 = mix(c[4], c[5], u.x), x3 = mix(c[6], c[7], u.x), y0 = mix(x0, x1, u.y), y1 = mix(x2, x3, u.y);
    const Pw = y1.sub(y0), Pv = mix(x1.sub(x0), x3.sub(x2), u.z);
    const Pu = mix(mix(c[1].sub(c[0]), c[3].sub(c[2]), u.y), mix(c[5].sub(c[4]), c[7].sub(c[6]), u.y), u.z);
    m.positionNode = mix(y0, y1, u.z);
    const N = varying(cross(Pv, Pw).mul(n.x).add(cross(Pw, Pu).mul(n.y)).add(cross(Pu, Pv).mul(n.z)));
    m.normalNode = normalize(cameraViewMatrix.mul(vec4(normalize(N), 0)).xyz);
    const hue = varying(ink.xyz), hot = varying(ink.w), skin = mix(hue, vec3(1), float(D.flesh).mul(torn)), look = styleName();
    m.colorNode = mix(skin, vec3(1), hot);
    if (look !== 'physical') { m.transmission = 0; m.fragmentNode = vec4(styledBody(look, mix(skin, vec3(1), hot), u.xz, GEL_SUN), 1); return m; }
    m.attenuationColorNode = hue;
    const Nv = normalize(normalView), V = positionViewDirection, L = normalize(cameraViewMatrix.mul(vec4(GEL_SUN, 0)).xyz), face = clamp(dot(Nv, V), 0, 1), sun = GEL_GLINT.r.add(GEL_GLINT.g).add(GEL_GLINT.b).div(3);
    const G = M.glint, glint = GEL_GLINT.mul(clamp(dot(Nv, normalize(L.add(V))), 0, 1).pow(G.pow).mul(G.hot));
    m.emissiveNode = hue.mul(face.pow(1.4)).mul(D.core).mul(GEL_CORE).mul(torn.mul(0.9).add(1)).add(glint).add(hue.mul(clamp(dot(Nv, L.negate()), 0, 1)).mul(sun).mul(0.6)).add(mix(hue, vec3(1), 0.6).mul(hot));
    return m;
  }

  restyle() { const o = this.mat; this.mat = this._mat(); for (const m of this.meshes.values()) m.mesh.material = this.mat; o.dispose(); }

  _mesh(key) {
    if (this.meshes.has(key)) return this.meshes.get(key);
    const [fam, way, n] = key.split(':'), P = built(fam, +way).pieces[+n], b = P.box, V = P.pos.length / 3, g = new THREE.InstancedBufferGeometry();
    const at = new Float32Array(V * 3), nn = new Float32Array(V * 3), L = [b[3] - b[0], b[4] - b[1], b[5] - b[2]];
    for (let i = 0; i < V * 3; i++) { at[i] = (P.pos[i] - b[i % 3]) / L[i % 3]; nn[i] = P.nor[i] * L[i % 3]; }
    g.setIndex(new THREE.BufferAttribute(P.idx, 1)); g.setAttribute('position', new THREE.BufferAttribute(P.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(P.nor, 3));
    g.setAttribute('boxAt', new THREE.BufferAttribute(at, 3)); g.setAttribute('boxNormal', new THREE.BufferAttribute(nn, 3)); g.setAttribute('torn', new THREE.BufferAttribute(P.cut, 1));
    const ib = new THREE.InstancedInterleavedBuffer(new Float32Array(PER * STRIDE), STRIDE, 1).setUsage(THREE.DynamicDrawUsage);
    for (let q = 0; q < 8; q++) g.setAttribute(`c${q}`, new THREE.InterleavedBufferAttribute(ib, 3, q * 3));
    g.setAttribute('ink', new THREE.InterleavedBufferAttribute(ib, 4, 24));
    g.instanceCount = 0;
    const mesh = new THREE.Mesh(g, this.mat); mesh.frustumCulled = false; mesh.visible = false; mesh.castShadow = true; this.scene.add(mesh);
    const o = { mesh, g, ib, n: 0 }; this.meshes.set(key, o); return o;
  }

  // every mesh made, and drawn once out of sight, before a run: nothing is built or compiled at a kill
  // (a way of breaking a step: each is a few ms of building)
  warmSteps() { return ['blob', 'cube', 'hero'].flatMap((fam) => BREAKS.map((_, w) => ({ on: () => this._warm(true, fam, w), off: () => this._warm(false, fam, w) }))); }
  _warm(on, fam, w) {
    for (const m of built(fam, w).pieces.map((_, n) => this._mesh(`${fam}:${w}:${n}`))) { if (on) { m.ib.array.fill(0); for (let q = 0; q < 24; q += 3) m.ib.array[q + 1] = -50; m.ib.needsUpdate = true; } m.g.instanceCount = on ? 1 : 0; m.mesh.visible = !!on; }
  }

  // a body torn: which way it breaks by its size
  kill(fam, r, o) {
    const ways = [...D.ways].reverse().find(([from]) => r * PLACE.shatter >= from)[1], way = o.way ?? ways[Math.floor(Math.random() * ways.length)];
    return this.sim.add(built(fam, way), `${fam}:${way}`, { r, ...o });
  }

  // → what snapped this step, and what melted: [{ x, z, r, vol, hex }], for the goo to take
  // `edge`: the floor's shape where it is one (sim/shape.js Arena), and `eye` the camera, for what falls past it
  step(dt, hx, hz, hero, goo, edge = null, eye = null) {
    const S = this.sim; S.edge = eye ? edge : null; S.step(dt, hx, hz, hero);
    for (const b of S.snaps) for (const p of [b.pa, b.pb]) if (Math.random() < D.bond.drops) goo?.spray(p[0], Math.max(0.1, p[1]), p[2], 1, b.hex, { speed: [0.4, 1.6], up: [0.5, 2], size: D.goo.size });
    for (const m of this.meshes.values()) m.n = 0;
    for (const p of S.pieces) {
      const m = this._mesh(p.key), k = S.melt(p);
      if (m.n >= PER) continue;
      const A = m.ib.array, o = m.n++ * STRIDE, sy = (1 - k) ** 1.5, sx = 1 + (D.spread - 1) * Math.sin(k * Math.PI * 0.5) - k ** 6 * 0.9;
      for (let q = 0; q < 24; q += 3) { A[o + q] = p.c[0] + (p.X[q] - p.c[0]) * sx; A[o + q + 1] = p.X[q + 1] * sy + 0.004; A[o + q + 2] = p.c[2] + (p.X[q + 2] - p.c[2]) * sx; }
      const under = p.off && eye ? this._under(p, A, o, edge, eye) : 1;
      this._c.setHex(p.hex).multiplyScalar(under * (1 - (1 - D.dim) * Math.min(1, p.age / (p.life * D.melt)))); A[o + 24] = this._c.r; A[o + 25] = this._c.g; A[o + 26] = this._c.b; A[o + 27] = Math.max(0, 1 - p.age / D.flash) * 0.7;
      if (goo && k > 0 && !p.off) { const v = p.vol * p.r ** 3 * 0.012 * PLACE.puddle * (k - p.poured); p.poured = k; goo.pour(p.c[0], p.c[2], p.r * 0.42, v, p.hex); }
    }
    for (const m of this.meshes.values()) { m.g.instanceCount = m.n; m.mesh.visible = m.n > 0; if (m.n) { m.ib.clearUpdateRanges(); m.ib.addUpdateRange(0, m.n * STRIDE); m.ib.needsUpdate = true; } }
    let n = 0;
    for (const b of S.bonds) {
      if (n >= 256 || b.len < 0.05) continue;
      const w = b.w * Math.max(0.12, 1 - Math.max(b.len / b.snap, b.age / b.hold)) ** 0.6 * (1 - Math.max(S.melt(b.a), S.melt(b.b)));
      this._d.set(b.pb[0] - b.pa[0], b.pb[1] - b.pa[1], b.pb[2] - b.pa[2]).multiplyScalar(1 / b.len);
      this.threads.setMatrixAt(n, this._m.compose(this._p.set(...b.pa), this._q.setFromUnitVectors(this._up, this._d), this._s.set(w, b.len, w))); this.threads.setColorAt(n, this._c.setHex(b.hex)); n++;
    }
    this.threads.count = n; this.threads.instanceMatrix.needsUpdate = true; if (this.threads.instanceColor) this.threads.instanceColor.needsUpdate = true;
  }

  // v192: what has gone over the edge is under the void's own plane, which would hide it. It is drawn nearer, scaled about
  // the camera's eye until its lowest corner is on that plane: the same picture. It shrinks away and darkens as it falls;
  // one the floor itself stands before is not drawn. → its brightness
  _under(p, A, o, edge, eye) {
    let low = 0; for (let q = 1; q < 24; q += 3) low = Math.min(low, A[o + q]);
    if (low >= 0) return 1;
    if (!edge) { for (let q = 0; q < 24; q++) A[o + q] = p.c[q % 3] * (q % 3 === 1 ? 0 : 1) - (q % 3 === 1 ? 1 : 0); return 0; }   // (the floor has closed over it)
    const E = D.edge, t = (eye.y - 0.03) / (eye.y - p.c[1]), d = edge.sdf(eye.x + (p.c[0] - eye.x) * t, eye.z + (p.c[2] - eye.z) * t), k = Math.min(1, Math.max(0, d / (p.r * 0.5) + 0.5)) * Math.exp(Math.min(0, p.c[1]) * E.away);
    const u = (eye.y - 0.03) / (eye.y - low), [cx, cy, cz] = p.c;
    for (let q = 0; q < 24; q += 3) for (let i = 0; i < 3; i++) { const e = i ? i === 1 ? eye.y : eye.z : eye.x, c = i ? i === 1 ? cy : cz : cx; A[o + q + i] = e + (c + (A[o + q + i] - c) * k - e) * u; }
    return Math.exp(low * E.fade);
  }

  clear() { this.sim.clear(); for (const m of this.meshes.values()) { m.g.instanceCount = 0; m.mesh.visible = false; } this.threads.count = 0; }
}
