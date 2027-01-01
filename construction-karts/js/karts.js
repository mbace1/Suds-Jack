// The machines and who sits in them. A machine near the camera is a tree of
// parts (wheels turn, booms sway); far away it is the same thing as one mesh.
import { THREE, U, LAMP_GLSL } from './gfx.js?v=6';
import { GLTFLoader } from '../vendor/GLTFLoader.js?v=6';
import { MACHINES, DRIVERS, PAINTS } from './data.js?v=6';
import { waveY, F, lean } from './track.js?v=6';

const url = (f) => new URL(`../assets/3d/${f}.glb?v=2`, import.meta.url).href;
export const LIB = { machine: {}, driver: {}, prop: {} };
const PROPS = ['goldbolt', 'toolbox', 'vacbot', 'cabledrum', 'gascart', 'jackhammer', 'flagbig'];

// flatten a loaded model into one geometry, in its root's space
function bake(root, filter = () => true) {
  const p = [], n = [], u = [], idx = [], v = new THREE.Vector3(), nm = new THREE.Matrix3(); let map = null, base = 0; root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), m = new THREE.Matrix4();
  root.traverse((o) => {
    if (!o.isMesh || !filter(o)) return; const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, T = g.attributes.uv; map ??= o.material.map; m.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(m);
    for (let i = 0; i < P.count; i++) { if (o.isSkinnedMesh) { o.getVertexPosition(i, v); v.applyMatrix4(m); } else v.fromBufferAttribute(P, i).applyMatrix4(m); p.push(v.x, v.y, v.z); if (N) { v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); n.push(v.x, v.y, v.z); } else n.push(0, 1, 0); u.push(T ? T.getX(i) : 0, T ? T.getY(i) : 0); }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + base); else for (let i = 0; i < P.count; i++) idx.push(i + base); base += P.count;
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(idx); return { g, map };
}
// normals across seams: average by position, but an edge past 50 degrees stays an
// edge, so a cheek is round and a box-head is a box
function creased(src) {
  const g = src.toNonIndexed(), P = g.attributes.position.array, n = P.length / 3, N = new Float32Array(P.length), f = new Float32Array(n), at = new Map();
  for (let i = 0; i < n; i += 3) { const a = i * 3, ux = P[a + 3] - P[a], uy = P[a + 4] - P[a + 1], uz = P[a + 5] - P[a + 2], vx = P[a + 6] - P[a], vy = P[a + 7] - P[a + 1], vz = P[a + 8] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; f[i] = x; f[i + 1] = y; f[i + 2] = z; }
  const key = (i) => `${Math.round(P[i * 3] * 2000)},${Math.round(P[i * 3 + 1] * 2000)},${Math.round(P[i * 3 + 2] * 2000)}`, keys = [];
  for (let i = 0; i < n; i++) { const k = keys[i] = key(i), l = at.get(k); if (l) l.push(i - i % 3); else at.set(k, [i - i % 3]); }
  for (let i = 0; i < n; i++) { const t = i - i % 3, lt = Math.hypot(f[t], f[t + 1], f[t + 2]) || 1; let x = 0, y = 0, z = 0; for (const q of at.get(keys[i])) { const l = Math.hypot(f[q], f[q + 1], f[q + 2]) || 1; if ((f[q] * f[t] + f[q + 1] * f[t + 1] + f[q + 2] * f[t + 2]) / l / lt > 0.64) { x += f[q]; y += f[q + 1]; z += f[q + 2]; } } const l = Math.hypot(x, y, z) || 1; N[i * 3] = x / l; N[i * 3 + 1] = y / l; N[i * 3 + 2] = z / l; }
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return g;
}
// The robots are hard toys and their soft skinning stretches like gum, so they are
// posed the way a toy is: stiff arms and legs, each turned about its own joint.
// coat hem, sleeve, how the sleeve line leans out, top of the sleeve; of its height
const TOY = { hopper: [0.25, 0.165, 0, 0.537], boltbot: [0.255, 0.165, 0, 0.585], bucket: [0.265, 0.178, 0.26, 0.6] };
function toy(root, [hem, sleeve, out, top]) {
  root.updateMatrixWorld(true); root.traverse((o) => o.isSkinnedMesh && o.skeleton.update()); const b = bake(root), P = b.g.attributes.position, rest = P.array.slice(), D = { map: b.map }; let lo = 1e9, hi = -1e9; for (let i = 1; i < rest.length; i += 3) { lo = Math.min(lo, rest[i]); hi = Math.max(hi, rest[i]); } const H = hi - lo, v = new THREE.Vector3(), q = new THREE.Quaternion(), w = new THREE.Vector3(), at = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
  for (const pose of ['sit', 'cheer']) {
    for (let i = 0; i < P.count; i++) {
      v.fromArray(rest, i * 3); const y = (v.y - lo) / H, side = Math.sign(v.z) || 1, z = Math.abs(v.z) / H, line = sleeve + out * Math.max(0, y - 0.44); let k = 0;
      if (y < hem) { at.set(-0.03 * H, lo + (hem + 0.05) * H, side * 0.08 * H); q.setFromAxisAngle(Z, 1.35); k = 1; }
      else if (y < top && z > line) { at.set(0, lo + 0.5 * H, side * (line - 0.01) * H); w.set(...(pose === 'sit' ? [0.9, -0.12, 0.2 * side] : [0.12, 1, 0.5 * side])).normalize(); q.setFromUnitVectors(new THREE.Vector3(0, 0, side), w); k = Math.min(1, (z - line) / 0.02); }
      if (k) { w.copy(v).sub(at).applyQuaternion(q).add(at); v.lerp(w, k); } P.setXYZ(i, v.x, v.y, v.z);
    }
    const g = creased(b.g), f = 1 / ((1 - hem) * H); g.translate(0, -lo - hem * H, 0); g.scale(f, f, f); D[pose] = g;
  }
  return D;
}
export async function loadKarts(onStep = () => {}) {
  const L = new GLTFLoader(); L.register((p) => { p.textureLoader = new THREE.TextureLoader(p.options.manager); return { name: 'img' }; }); // an <img>, not fetch(blob:): some hosts forbid that
  const get = async (f) => { const g = await L.loadAsync(url(f)); onStep(); return g; };
  const [ms, ds, ps] = await Promise.all([Promise.all(MACHINES.map((m) => get(m.id))), Promise.all(DRIVERS.map((d) => d.as ? null : get(d.id))), Promise.all(PROPS.map(get))]);
  MACHINES.forEach((m, i) => {
    const s = ms[i].scene, root = new THREE.Group(); root.add(s); if (m.flip) s.rotation.y = Math.PI; s.updateMatrixWorld(true); const far = bake(root);
    const b = new THREE.Box3().setFromObject(s, true), k = m.len / Math.min(b.max.x - b.min.x, 3.6), hold = new THREE.Group(); hold.add(s); s.position.set(0, -b.min.y, 0);
    far.g.translate(0, -b.min.y, 0); const w = new THREE.Group(); w.add(hold);
    // the middle of the wheels sits on the kart's own point, not the tip of a boom
    const cx = m.cx ?? (b.min.x + Math.min(b.max.x, b.min.x + 3.0)) / 2; hold.position.x = -cx; far.g.translate(-cx, 0, 0);
    LIB.machine[m.id] = { node: w, far: far.g, map: far.map, k, cx, top: b.max.y - b.min.y, y0: -b.min.y, back: b.min.x - cx, wide: b.max.z - b.min.z };
  });
  // Eeri has the one sitting clip. Each limb's turn away from the T-pose is read
  // off Eeri in world space, so it fits any skeleton whatever its own bones call zero.
  const eeri = ds[0], clip = eeri.animations[0], turn = {}, LIMB = /Leg|Arm|Hand|Foot|Shoulder/, wq = (o) => o.getWorldQuaternion(new THREE.Quaternion());
  { const B = [], rest = {}, was = {}; eeri.scene.traverse((o) => { if (o.isBone) B.push(o); }); eeri.scene.updateMatrixWorld(true); for (const b of B) { was[b.name] = b.quaternion.clone(); rest[b.name] = wq(b); } const mx = new THREE.AnimationMixer(eeri.scene); mx.clipAction(clip).play(); mx.setTime(clip.duration * 0.5);
    const posed = B.map((b) => b.quaternion.clone()); for (const b of B) if (!LIMB.test(b.name)) b.quaternion.copy(was[b.name]); eeri.scene.updateMatrixWorld(true); for (const b of B) if (LIMB.test(b.name)) turn[b.name] = wq(b).multiply(rest[b.name].invert()); B.forEach((b, i) => b.quaternion.copy(posed[i])); }
  DRIVERS.forEach((d, i) => {
    if (d.as) { LIB.driver[d.id] = { ...LIB.driver[d.as], tint: d.tint }; return; }
    const s = ds[i].scene, out = {}, root = new THREE.Group(), bones = {}; let mesh;
    s.traverse((o) => { if (o.isBone) bones[o.name] = o; if (o.isSkinnedMesh) mesh = o; });
    if (i && !TOY[d.id]) { s.updateMatrixWorld(true); const rest = {}; for (const n in bones) rest[n] = wq(bones[n]); s.traverse((b) => { if (b.isBone && turn[b.name]) { b.parent.updateWorldMatrix(true, false); b.quaternion.copy(wq(b.parent).invert().multiply(turn[b.name].clone().multiply(rest[b.name]))); } }); }
    root.add(s); s.rotation.y = Math.PI / 2; if (TOY[d.id]) { LIB.driver[d.id] = toy(root, TOY[d.id]); return; }
    const sit = {}; for (const n in bones) sit[n] = bones[n].quaternion.clone();
    for (const p of ['sit', 'cheer']) {
      for (const n in bones) bones[n].quaternion.copy(sit[n]);
      root.updateMatrixWorld(true);
      if (p === 'cheer') for (const [n, sg] of [['LeftArm', 1], ['RightArm', -1]]) if (bones[n]) { const w = bones[n].parent.getWorldQuaternion(new THREE.Quaternion()), up = new THREE.Vector3(0.1, 1, -0.55 * sg).normalize(), cur = new THREE.Vector3(0, 1, 0).applyQuaternion(bones[n].getWorldQuaternion(new THREE.Quaternion())), q = new THREE.Quaternion().setFromUnitVectors(cur, up).multiply(bones[n].getWorldQuaternion(new THREE.Quaternion())); bones[n].quaternion.copy(w.invert().multiply(q)); const fo = bones[n.replace('Arm', 'ForeArm')]; if (fo) fo.quaternion.identity(); }
      root.updateMatrixWorld(true); mesh.skeleton.update(); const b = bake(root); b.g = creased(b.g); b.g.computeBoundingBox(); const B = b.g.boundingBox; const hip = new THREE.Vector3(); (bones.Hips ?? mesh).getWorldPosition(hip);
      if (p === 'sit') { out.h = B.max.y - hip.y; out.hip = hip.clone(); } b.g.translate(-out.hip.x, -out.hip.y, -out.hip.z); const f = 1 / out.h; b.g.scale(f, f, f); out[p] = b.g; out.map = b.map;
    }
    LIB.driver[d.id] = out;                             // hips at 0, head top at 1
  });
  PROPS.forEach((n, i) => { const b = bake(ps[i].scene); b.g.computeBoundingBox(); const q = b.g.boundingBox, h = q.max.y - q.min.y; b.g.translate(-(q.max.x + q.min.x) / 2, -q.min.y, -(q.max.z + q.min.z) / 2); b.g.scale(1 / h, 1 / h, 1 / h); LIB.prop[n] = b; });
}

export const paintHex = (id) => (PAINTS.find((p) => p.id === id) ?? PAINTS[0]).hex;
// yellow on a machine becomes the owner's colour; everything else stays painted
export function kartMaterial(map, paint, o = {}) {
  const m = new THREE.MeshStandardMaterial({ map, roughness: o.rough ?? 0.4, metalness: 0.04, envMapIntensity: 1.25 }), u = { uPaint: { value: new THREE.Color(paint ?? '#ffc21f') }, uOn: { value: paint ? (o.red ? 2 : o.crew ? 3 : 1) : 0 }, uGlow: { value: new THREE.Vector4(0, 0, 0, 0) }, uRain: { value: 0 } };
  m.userData.u = u;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, { tLamp: U.tLamp, uLampRect: U.uLampRect, uLampK: U.uLampK, uTime: U.uTime });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW2;').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 w4=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n w4=instanceMatrix*w4;\n#endif\n vW2=(modelMatrix*w4).xyz; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW2; uniform vec3 uPaint; uniform float uOn,uRain,uTime; uniform vec4 uGlow; ${LAMP_GLSL}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      { vec3 c=diffuseColor.rgb; float mx=max(c.r,.001); float g=c.g/mx; float y=smoothstep(.45,.7,1.-c.b/mx)*smoothstep(.2,.34,g)*(1.-smoothstep(.92,1.02,g))*smoothstep(.05,.16,mx)*min(uOn,1.); if(uOn>1.5) y=smoothstep(.5,.75,1.-c.b/mx)*(1.-smoothstep(.12,.25,g))*smoothstep(.05,.16,mx); float l=clamp(c.r*1.12,0.,1.25); vec3 p=uPaint*l; if(uOn>2.5){ y=smoothstep(.2,.36,1.-c.b/mx)*smoothstep(.05,.16,mx); p=mix(uPaint,mix(uPaint,vec3(1.),.45),smoothstep(.5,.66,g))*l; } p=mix(p,p+vec3(.05),.5*l); diffuseColor.rgb=mix(c,p,y); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 v=normalize(vViewPosition); float rim=pow(1.-clamp(dot(normal,v),0.,1.),3.); totalEmissiveRadiance+=diffuseColor.rgb*min(lampAt(vW2),vec3(1.4))*.34+rim*(.10+uLampK*.16)*vec3(.8,.9,1.);
        totalEmissiveRadiance+=uGlow.rgb*uGlow.a*(.25+rim); if(uRain>0.){ vec3 h=.5+.5*cos(6.283*(uTime*1.4+vW2.y*.35+vec3(0.,.33,.67))); totalEmissiveRadiance+=h*uRain*(.28+rim*1.4); } }`);
  };
  m.customProgramCacheKey = () => 'kart'; return m;
}

const tarp = (() => { let g; return () => { if (g) return g; const p = [], n = [], c = [], N = 10, M = 6; g = new THREE.BufferGeometry(); const P = (i, j) => { const a = i / N * 2 - 1, b = j / M * 2 - 1; return [b * 1.15 - 0.3 * a * a, 1.15 - a * a * 0.95 - b * b * 0.18, a * 2.3]; }; for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const q = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], k = i % 2 ? [1, 0.92, 0.78] : [1, 0.24, 0.03]; for (const t of [0, 1, 2, 0, 2, 3]) { p.push(...q[t]); c.push(...k); } } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g; }; })();
let _flame, _flameM, _blob, _tarpM, _wheelG, _wheelM;
const flameMat = () => _flameM ??= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uTime: U.uTime }, vertexShader: 'varying float vL; varying vec3 vP; void main(){ vL=-position.x; vP=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float uTime; varying float vL; varying vec3 vP; void main(){ float f=clamp(1.-vL,0.,1.); float w=.7+.3*sin(vL*20.-uTime*60.); vec3 c=mix(vec3(1.,.13,.01),vec3(1.,.55,.10),f); c=mix(c,vec3(.35,.7,1.),smoothstep(.72,1.,f)); gl_FragColor=vec4(c*pow(f,1.4)*w*1.35,1.); }' });

export class KartView {
  constructor(who, o = {}) {
    const m = MACHINES.find((q) => q.id === who.machine), lib = LIB.machine[m.id], D = LIB.driver[who.driver]; this.m = m; this.lib = lib; this.who = who;
    this.group = new THREE.Group(); this.body = new THREE.Group(); this.group.add(this.body); this.group.rotation.order = 'YZX';
    const paint = paintHex(who.paint); this.mat = kartMaterial(lib.map, paint, { red: m.id === 'dumptruck' }); this.dmat = kartMaterial(D.map, D.tint, { rough: 0.62, crew: true });
    this.near = lib.node.clone(true); this.near.scale.setScalar(lib.k); this.parts = {}; this.wheels = [];
    this.near.traverse((q) => { if (q.isMesh) { q.material = this.mat; q.castShadow = true; q.receiveShadow = true; } if (/^(wheel[FMRL]|drum)$/.test(q.name)) { q.userData.r = q.position.y * lib.k * (m.flip ? -1 : 1); this.wheels.push(q); } else if (/^(boom|stick|bucket|tipper|carriage|ball|mast|load)$/.test(q.name)) { this.parts[q.name] = q; q.userData.r = q.rotation.clone(); q.userData.p = q.position.clone(); } });
    this.far = new THREE.Mesh(lib.far, this.mat); this.far.scale.setScalar(lib.k); this.far.castShadow = true;
    this.body.add(this.near, this.far);
    if (m.wheels) { // a generator on a trolley
      _wheelG ??= (() => { const g = new THREE.CylinderGeometry(0.34, 0.34, 0.26, 14); g.rotateX(Math.PI / 2); return g; })(); _wheelM ??= new THREE.MeshStandardMaterial({ color: '#2b2622', roughness: 0.7 }); this.lift = 0.3; this.near.position.y = this.far.position.y = 0.3;
      const hub = new THREE.MeshStandardMaterial({ color: '#f1ead8', roughness: 0.5 }), hg = new THREE.CylinderGeometry(0.15, 0.15, 0.28, 6); hg.rotateX(Math.PI / 2);
      for (const x of [-0.62, 0.62]) for (const z of [-0.72, 0.72]) { const w = new THREE.Mesh(_wheelG, _wheelM), h = new THREE.Mesh(hg, hub); w.add(h); w.position.set(x, 0.34, z); w.castShadow = true; this.body.add(w); this.wheels.push(w); w.userData.r = 0.34; }
    }
    this.driver = new THREE.Group(); this.sit = new THREE.Mesh(D.sit, this.dmat); this.cheer = new THREE.Mesh(D.cheer, this.dmat); this.sit.castShadow = this.cheer.castShadow = true; this.cheer.visible = false; this.driver.add(this.sit, this.cheer);
    const ds = m.ds * lib.k * 0.9; this.driver.scale.setScalar(ds); if (m.seat === 'basket') this.driver.position.set((1.36 + m.bx - lib.cx) * lib.k, (lib.y0 + 0.45 + 0.88 + 0.78 - 0.35) * lib.k, 0); else this.driver.position.set((m.seat[0] - lib.cx) * lib.k, m.seat[1] * lib.k + (this.lift ?? 0), m.seat[2] * lib.k); this.driver.userData.p = this.driver.position.clone(); this.body.add(this.driver);
    _flame ??= (() => { const g = new THREE.ConeGeometry(0.5, 1, 10, 1, true); g.rotateZ(Math.PI / 2); g.translate(-0.5, 0, 0); return g; })();
    this.flames = [-1, 1].map((s) => { const f = new THREE.Mesh(_flame, flameMat()); f.position.set(lib.back * lib.k + 0.2, 0.62, s * Math.min(0.5, lib.wide * lib.k * 0.28)); f.visible = false; f.renderOrder = 6; this.body.add(f); return f; });
    _blob ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 4, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,.62)'); r.addColorStop(0.6, 'rgba(0,0,0,.32)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const G = new THREE.PlaneGeometry(1, 1); G.rotateX(-Math.PI / 2); return { G, M: new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false }) }; })();
    this.blob = new THREE.Mesh(_blob.G, _blob.M); this.blob.scale.set(m.len * 1.12, 1, 2.3); this.blob.renderOrder = 2;
    _tarpM ??= new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.8 }); this.tarp = new THREE.Mesh(tarp(), _tarpM); this.tarp.castShadow = true; this.tarp.position.y = 2.6; this.tarp.visible = false; this.body.add(this.tarp);
    this.o = { h: 0, roll: 0, pitch: 0, sq: 0, spin: 0, cheer: 0, scale: 1, flame: 0, yaw: 0, y: 0, wh: 0, lean: 0 }; this.big = null;
  }
  addTo(s) { s.add(this.group, this.blob); return this; }
  remove() { this.group.removeFromParent(); this.blob.removeFromParent(); this.mat.dispose(); this.dmat.dispose(); }
  // a: 0..1 between the last two ticks
  update(k, prev, a, dt, t, cam, R, lod) {
    const o = this.o, L = (p, q) => p + (q - p) * a, wr = (d) => Math.atan2(Math.sin(d), Math.cos(d)); let x = L(prev.x, k.x), y = L(prev.y, k.y), z = L(prev.z, k.z); const h = prev.h + wr(k.h - prev.h) * a;
    this.x = x; this.y = y; this.z = z; this.h = h;
    this.group.visible = !k.out || o.scale > 0.02; const e = (r) => 1 - Math.exp(-r * dt), ds = cam ? Math.hypot(cam.x - x, cam.z - z) : 0;
    const drift = k.drift || 0, st = k.steer || 0;
    o.yaw += ((drift ? drift * (0.3 + 0.2 * (st * drift + 1) / 2) : st * 0.06) - o.yaw) * e(9);
    o.roll += ((k.mode === 'wall' ? -k.side * 1.05 : drift ? drift * -0.07 : st * 0.055 * Math.min(1, k.v / 20)) - o.roll) * e(10);
    // the road under the wheels
    const r = R?.T.ribs[k.rib]; let sl = 0, bk = 0; if (r && k.ground && k.mode === 'road') { const i = k.i, j = r.wrap(i + 2), q = r.wrap(i - 1), al = Math.cos(k.h) * r.tx[i] + Math.sin(k.h) * r.tz[i]; sl = (r.y[j] - r.y[q]) / (3 * r.ds) * al; bk = -Math.atan(lean(r, i, k.d)) * al; if (r.flags[i] & F.WATER) { sl += Math.sin(t * 2.2 + k.id) * 0.05; bk += Math.cos(t * 1.7 + k.id) * 0.06; } for (const p of R.T.ramps) if (p.rib === (r.branch ?? 0) && k.i >= p.i0 && k.i < p.i1 && k.d > p.d0 && k.d < p.d1 && R.lead >= p.lap) { const u = (k.i - p.i0) / (p.i1 - p.i0); sl += p.h * (3.2 * u - 1.8 * u * u) / ((p.i1 - p.i0) * r.ds); } } else if (!k.ground) sl = Math.max(-0.45, Math.min(0.5, k.vy * 0.035)) * (k.mode === 'glide' ? 0.5 : 1);
    o.pitch += (Math.atan(sl) + (k.boostT > 0 && k.ground ? 0.07 : 0) - o.pitch) * e(12); o.bk = (o.bk ?? 0) + (bk - (o.bk ?? 0)) * e(10);
    // landing squash
    if (this.wasG === false && k.ground) o.sq = Math.min(0.3, 0.08 + (prev.vy ? -prev.vy : 4) * 0.018); this.wasG = k.ground; o.sq *= Math.exp(-9 * dt); const sq = o.sq * Math.cos(o.sqT = (o.sqT ?? 0) + dt * 26);
    let spin = 0; if (k.spin > 0) { spin = k.spinK === 'stall' ? Math.sin(t * 40) * 0.06 : k.spin * (k.spinK === 'spin' ? 9 : 5); }
    if (k.trick && !k.ground) { o.tr = Math.min(1, (o.tr ?? 0) + dt * 2.3); } else o.tr = 0; const tr = o.tr ? 1 - (1 - o.tr) ** 3 : 0, tk = k.tricks % 3;
    const want = k.out ? 0 : (k.small > 0 ? 0.5 : 1) * (k.truck > 0 ? 1.0 : 1); o.scale += (want - o.scale) * e(k.out ? 5 : 9);
    this.group.position.set(x, y, z); this.group.rotation.set(o.roll + o.bk + (k.spinK === 'tumble' && k.spin > 0 ? k.spin * 6 : 0) + (tk === 1 ? tr * 6.283 : 0), -h - o.yaw - spin - (tk === 0 ? tr * 6.283 : 0), o.pitch + (k.spinK === 'launch' && k.spin > 0 && !k.ground ? k.spin * 7 : 0) + (tk === 2 ? Math.sin(tr * Math.PI) * 0.7 : 0));
    const buzz = k.ground ? Math.sin(t * 47 + k.id) * 0.012 * Math.min(1, k.v / 16) : 0; this.body.position.y = buzz + (k.spinK === 'tumble' && k.spin > 0 ? 0.7 : 0); const s = o.scale; this.body.scale.set(s * (1 + sq * 0.5), s * (1 - sq), s * (1 + sq * 0.5));
    if (cam && !(k.human >= 0) && ds < 3 && Math.abs(cam.y - y) < 4.5) this.group.visible = false; const near = lod !== 'far' && ds < 34; this.near.visible = near && !(k.truck > 0); this.far.visible = !near && !(k.truck > 0);
    if (near) {
      for (const w of this.wheels) w.rotation.z -= k.v * dt / w.userData.r;
      const P = this.parts, sw = Math.sin(t * 9 + k.id) * 0.02 * Math.min(1, k.v / 15) + o.pitch * 0.15; if (P.boom) { P.boom.rotation.z = P.boom.userData.r.z + sw + (this.who.machine === 'cherrypicker' ? 0 : tr ? Math.sin(tr * 3.14) * 0.35 : 0); P.boom.rotation.y = P.boom.userData.r.y - st * 0.09; } if (P.stick) P.stick.rotation.z = P.stick.userData.r.z - sw * 2 - tr * 0.4 * Math.sin(tr * 3.14); if (P.bucket) P.bucket.rotation.z = P.bucket.userData.r.z + sw * 3 + (tr ? Math.sin(tr * 12) * 0.4 : 0);
      if (P.tipper) P.tipper.rotation.z = P.tipper.userData.r.z + (o.tip = (o.tip ?? 0) + (((k.trick || k.boostT > 1) ? 0.55 : 0) - (o.tip ?? 0)) * e(8)); if (P.carriage) P.carriage.position.y = P.carriage.userData.p.y + (o.tip = (o.tip ?? 0) + (((k.trick || k.boostT > 0.4) ? 0.5 : 0.04) - (o.tip ?? 0)) * e(8)); if (P.load) P.load.rotation.x = Math.sin(t * 5) * 0.12 + st * 0.25; if (P.ball) P.ball.rotation.x = st * 0.3 + Math.sin(t * 4) * 0.05; if (P.mast) P.mast.rotation.z = P.mast.userData.r.z - o.pitch * 0.4;
    }
    // the driver
    o.cheer = Math.max(0, o.cheer - dt); if (k.trick || k.mode === 'glide' && k.air < 0.6) o.cheer = 0.35; if (k.fin) o.cheer = 1; const up = o.cheer > 0; this.cheer.visible = up; this.sit.visible = !up; o.lean += ((st * 0.2 + drift * 0.12) - o.lean) * e(9); this.driver.rotation.set(o.lean, -st * 0.18, -o.pitch * 0.3 + (up ? 0.06 * Math.sin(t * 14) : 0)); this.driver.position.y = this.driver.userData.p.y + Math.abs(Math.sin(t * 11 + k.id)) * 0.025 * Math.min(1, k.v / 20); this.driver.visible = ds < 130;
    // fire
    const fl = k.boostT > 0 ? 1 : 0; o.flame += (fl - o.flame) * e(fl ? 26 : 9); for (const f of this.flames) { f.visible = o.flame > 0.04; f.scale.set(1.9 * o.flame * (0.8 + 0.3 * Math.sin(t * 90 + k.id)), 0.42 * o.flame, 0.42 * o.flame); }
    const u = this.mat.userData.u, v = this.dmat.userData.u; const rain = k.hat > 0 ? Math.min(1, k.hat) : 0; u.uRain.value = v.uRain.value = rain; const tier = k.charge >= 3 ? 3 : k.charge >= 1.75 ? 2 : k.charge >= 0.75 ? 1 : 0; if (k.gold > 0) u.uGlow.value.set(1, 0.7, 0.15, 0.5 + 0.3 * Math.sin(t * 18)); else if (tier) u.uGlow.value.set(...[[0.2, 0.6, 1], [1, 0.45, 0.08], [0.85, 0.25, 1]][tier - 1], 0.35); else u.uGlow.value.w *= 0.8;
    this.group.visible = this.group.visible && !(k.inv > 0 && k.spin <= 0 && k.mode !== 'rewind' && Math.floor(t * 14) & 1 && k.inv < 1.9);
    this.tarp.visible = k.mode === 'glide'; if (this.tarp.visible) { o.tp = Math.min(1, (o.tp ?? 0) + dt * 5); this.tarp.scale.set(1, o.tp, o.tp); this.tarp.rotation.x = Math.sin(t * 6) * 0.05; } else o.tp = 0;
    if (k.truck > 0 && !this.big) { const T = LIB.machine.dumptruck; this.big = new THREE.Mesh(T.far, kartMaterial(T.map, '#ffc21f')); this.big.scale.setScalar(T.k * 1.75); this.big.castShadow = true; this.body.add(this.big); } if (this.big) { this.big.visible = k.truck > 0; if (this.big.visible) this.big.material.userData.u.uGlow.value.set(1, 0.35, 0.05, 0.4 + 0.4 * Math.sin(t * 20)); } if (k.truck > 0) this.driver.visible = false;
    const gy = k.gy > -500 ? L(prev.gy > -500 ? prev.gy : k.gy, k.gy) : -999; this.blob.visible = this.group.visible && gy > -500 && y - gy < 14 && !k.out && k.mode !== 'wall'; if (this.blob.visible) { const g = Math.max(0, y - gy); this.blob.position.set(x, gy + 0.05, z); this.blob.rotation.set(o.bk ?? 0, -h - o.yaw, k.ground ? o.pitch : 0, 'YZX'); const q = o.scale * (k.truck > 0 ? 1.9 : 1) * (1 - Math.min(0.55, g * 0.05)); this.blob.scale.set(this.m.len * 1.12 * q, 1, 2.3 * q); }
  }
}
