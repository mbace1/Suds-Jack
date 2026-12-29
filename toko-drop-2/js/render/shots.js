// shots.js — the pods' own shots and the pop at the muzzle (v195), so five weapons tell apart by eye.
//
// The bare gun's ball, the dash boom's and every gel's shot are actors.js's own, as they were. What a pod fires is drawn
// here: a shape a family (TUNING.shots), long the way it flies, its nose pale mint and its body the pod's colour. A gel's
// shot is a round ball with a white middle and never has a mint nose, so yours is told from theirs by its shape before
// its colour. A look only: where a shot is, how wide it hits and how fast it goes are the sim's.
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { TUNING } from '../tuning.js?v=205';

const S = () => TUNING.shots, FAMS = Object.keys(TUNING.shots.of);

// two balls and the skin pulled over both: `a` m round at its nose (0, 0), `b` round at its tail, `len` m behind
function drop(a, b, len, tear = 0, seg = 14, ring = 5) {
  const pts = [], P = (r, y) => pts.push(new THREE.Vector2(Math.max(1e-4, r), y));
  if (tear) {   // a tear: round in front, drawn in to a point behind; the higher `tear`, the finer the tail
    const f = (t) => Math.sin(t) * Math.sin(t / 2) ** tear; let most = 0; for (let t = 0; t < Math.PI; t += 0.02) most = Math.max(most, f(t));
    for (let i = 0; i <= 16; i++) { const t = (i / 16) * Math.PI; P((a * f(t)) / most, a - (len + a) * (1 + Math.cos(t)) / 2); }
  } else {
    const t = Math.asin(Math.min(0.99, (a - b) / Math.max(len, 1e-3)));
    for (let i = 0; i <= ring; i++) { const q = -Math.PI / 2 + (i / ring) * (Math.PI / 2 + t); P(b * Math.cos(q), -len + b * Math.sin(q)); }
    for (let i = 0; i <= ring + 2; i++) { const q = t + (i / (ring + 2)) * (Math.PI / 2 - t); P(a * Math.cos(q), a * Math.sin(q)); }
  }
  return new THREE.LatheGeometry(pts, seg).rotateZ(-Math.PI / 2);   // (a lathe turns about y; a shot flies along x)
}
function weld(list) {
  const pos = [], nor = [], nose = [], idx = [];
  for (const { g, noseOf } of list) { const at = pos.length / 3, P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); nose.push(noseOf(P.getX(i))); } for (const i of g.index.array) idx.push(at + i); g.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('nose', new THREE.Float32BufferAttribute(nose, 1)); g.setIndex(idx); return g;
}
// the shape of one shot of a family; `nose` is 0 at its very front and 1 where its mint ends
export function shotGeometry(fam) {
  const F = S().of[fam], { a, b = a, len, tear = 0 } = F.body, across = F.body.across;
  if (F.wire) {   // v205: a wire across its flight, bowed back a little at the grips, which lag it
    const W = F.wire, line = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-W.bow, 0, -W.wide), new THREE.Vector3(W.bow * 0.6, 0, 0), new THREE.Vector3(-W.bow, 0, W.wide));
    const plain = (g) => { const { position, normal } = g.attributes, o = new THREE.BufferGeometry(); o.setAttribute('position', position); o.setAttribute('normal', normal); o.setIndex(g.index); return o; };
    return weld([{ g: plain(new THREE.TubeGeometry(line, 28, W.r, 6)), noseOf: () => 1 }, ...[-1, 1].map((s) => ({ g: plain(new THREE.SphereGeometry(W.grip, 12, 8).translate(-W.bow, 0, s * W.wide)), noseOf: () => 0 }))]);
  }
  const one = ([x, z]) => {
    const g = drop(a, b, len, tear); if (across) g.translate(len / 2, 0, 0).rotateY(Math.PI / 2);   // (a pellet lies across its flight)
    g.translate(x, 0, z); const hi = x + a; return { g, noseOf: (v) => (hi - v) / F.mint };
  };
  return weld((F.at ?? [[0, 0]]).map(one));
}

// a flat shape lying over the floor, pointing along +x: kites out of the muzzle, [angle, from, long, wide]
function popGeometry(kites) {
  const pos = [], idx = [];
  for (const [ang, from, long, wide] of kites) { const c = Math.cos(ang), s = Math.sin(ang), n = pos.length / 3; for (const [u, v] of [[from, 0], [from + long * 0.32, -wide / 2], [from + long, 0], [from + long * 0.32, wide / 2]]) pos.push(u * c - v * s, 0, u * s + v * c); idx.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

export class Shots {
  constructor(scene) {
    const cap = TUNING.bullets.maxHero, BL = TUNING.bullets.look, V = TSL.vec3, col = new THREE.Color();
    const own = TSL.attribute('own', 'vec3'), nose = TSL.attribute('nose', 'float'), nz = TSL.normalView.z.abs(), mint = TSL.uniform(new THREE.Color(S().mint));
    const mat = this.mat = new THREE.MeshBasicNodeMaterial();
    const skin = TSL.mix(mint, own, TSL.smoothstep(0.7, 1, nose)), lit = TSL.mix(skin.mul(S().rim), skin, TSL.smoothstep(BL.rim[0], BL.rim[1], nz));   // the edge a little darker, as the ball's
    mat.colorNode = TSL.mix(lit, V(1, 1, 1), TSL.smoothstep(0.7, 1, nz).mul(S().shine));
    this.kinds = {};
    for (const fam of FAMS) {
      const geo = shotGeometry(fam), F = S().of[fam], own = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
      col.setHex(F.color); for (let i = 0; i < cap; i++) own.setXYZ(i, col.r, col.g, col.b);
      geo.setAttribute('own', own);
      const mesh = new THREE.InstancedMesh(geo, mat, cap); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.count = 0; mesh.frustumCulled = false; mesh.visible = false; scene.add(mesh);
      this.kinds[fam] = { mesh, n: 0, reach: F.body.across ? 0 : F.body.len, pop: popGeometry(F.pop.kites) };
    }
    this.pop = new THREE.Mesh(this.kinds[FAMS[0]].pop, new THREE.MeshBasicNodeMaterial({ transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    this.pop.visible = false; this.pop.frustumCulled = false; this.popT = 0; this.popMax = 1; scene.add(this.pop);
    this._m = new THREE.Matrix4(); this._s = new THREE.Vector3();
  }
  has(fam) { return !!this.kinds[fam]; }
  get count() { let n = 0; for (const f of FAMS) n += this.kinds[f].mesh.count; return n; }

  begin() { for (const f of FAMS) this.kinds[f].n = 0; }
  // one shot, drawn at (x, z). Its tail comes out of the muzzle with it: never longer than the way it has flown
  put(bl, x, y, z) {
    const K = this.kinds[bl.fam]; if (K.n >= K.mesh.instanceMatrix.count) return;
    const flown = (TUNING.bullets.life - bl.life) * bl.speed, grow = K.reach > 0.3 ? Math.max(0.25, Math.min(1, flown / K.reach)) : 1;
    const last = bl.short ? Math.min(1, bl.life / S().spent) : 1;   // v196: a shot at the end of its reach shrinks away
    this._m.makeRotationY(-Math.atan2(bl.vz, bl.vx)).scale(this._s.set(grow * last, last, last)).setPosition(x, y, z);
    K.mesh.setMatrixAt(K.n++, this._m);
  }
  end() { for (const f of FAMS) { const K = this.kinds[f], was = K.mesh.count; K.mesh.count = K.n; K.mesh.visible = K.n > 0; if (K.n || was) K.mesh.instanceMatrix.needsUpdate = true; } }

  // a volley left the muzzle at (x, z) along (dx, dz)
  fire(fam, x, z, dx, dz) {
    const F = S().of[fam], P = F.pop, m = this.pop;
    m.geometry = this.kinds[fam].pop; m.material.color.setHex(F.color).lerp(_c.setHex(S().mint), P.mint);
    m.position.set(x, S().popY, z); m.rotation.y = -Math.atan2(dz, dx); m.scale.setScalar(P.from); this.popT = this.popMax = P.life; this.popTo = [P.from, 1]; m.visible = true; m.material.opacity = 1;
  }
  step(dt) {
    if (!(this.popT > 0)) return;
    this.popT -= dt; const u = Math.max(0, this.popT / this.popMax), [a, b] = this.popTo;
    this.pop.scale.setScalar(b + (a - b) * u * u); this.pop.material.opacity = Math.min(1, u * 1.6); this.pop.visible = this.popT > 0;
  }
  reset() { this.begin(); this.end(); this.popT = 0; this.pop.visible = false; }
  // drawn once on the title at nothing's size, so no shader is built on a run's first pod
  warm(on) {
    this.pop.visible = on; this.pop.material.opacity = 0; this._m.makeScale(1e-4, 1e-4, 1e-4).setPosition(0, -50, 0);
    for (const f of FAMS) { const m = this.kinds[f].mesh; m.setMatrixAt(0, this._m); m.instanceMatrix.needsUpdate = true; m.count = on ? 1 : 0; m.visible = on; }
  }
}
const _c = new THREE.Color();
