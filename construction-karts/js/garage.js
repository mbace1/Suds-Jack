// The workshop bench: where you choose, and where the podium stands. Also the
// booth where every machine, driver and item has its picture taken.
import { THREE, U, M as MAT, paper, Batch, S, xf } from './gfx.js?v=6';
import { KartView, LIB, kartMaterial, paintHex } from './karts.js?v=6';
import { newKart } from './sim.js?v=6';
import { MACHINES, DRIVERS } from './data.js?v=6';
import { itemMesh } from './things.js?v=6';
import { ITEM_IDS } from './data.js?v=6';
import { Fx, P } from './fx.js?v=6';

let env = null;
export function studioEnv(r) {
  if (env) return env; const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(r), add = (c, i, x, y, z, w, h, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i) })); m.position.set(x, y, z); s.add(m); };
  const room = new THREE.Mesh(new THREE.BoxGeometry(30, 16, 30), new THREE.MeshBasicMaterial({ color: '#a57c52', side: THREE.BackSide })); room.position.y = 4; s.add(room); add('#fff3dc', 9, 0, 11.5, 0, 12, 0.3, 7); add('#cfe2ff', 5, -14, 5, 3, 0.3, 7, 8); add('#ffc98a', 4, 14, 4, -4, 0.3, 5, 6); add('#8a5a30', 1, 0, -3.6, 0, 30, 0.4, 30);
  env = pm.fromScene(s, 0.03).texture; pm.dispose(); return env;
}
// pictures on nothing, for buttons and slots
export function photos(r) {
  const N = 160, rt = new THREE.WebGLRenderTarget(N, N, { samples: 4 }); rt.texture.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 0.1, 60), px = new Uint8Array(N * N * 4), c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = N;
  s.environment = studioEnv(r); s.environmentIntensity = 0.6; const d = new THREE.DirectionalLight('#fff', 2.6); d.position.set(3, 5, 4); s.add(d, new THREE.HemisphereLight('#fff', '#d8a878', 1.3)); const lk = U.uLampK.value; U.uLampK.value = 0; const col = r.getClearColor(new THREE.Color()).clone(), al = r.getClearAlpha(); r.setClearColor(0, 0);
  const snap = (m, up = 0.32, zoom = 1) => { s.add(m); m.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(m), z = b.getSize(new THREE.Vector3()), q = b.getCenter(new THREE.Vector3()), R = Math.max(z.y * 1.02, Math.hypot(z.x, z.z) * 0.86) * 1.1 / zoom, D = R / 2 / Math.tan(12 * Math.PI / 180); cam.position.set(q.x, q.y + D * up, q.z + D); cam.lookAt(q); r.setRenderTarget(rt); r.clear(); r.render(s, cam); r.readRenderTargetPixels(rt, 0, 0, N, N, px); s.remove(m); const im = g.createImageData(N, N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = ((N - 1 - y) * N + x) * 4, o = (y * N + x) * 4, A = px[a + 3] / 255 || 1; for (let k = 0; k < 3; k++) im.data[o + k] = Math.min(255, Math.round(px[a + k] / A)); im.data[o + 3] = px[a + 3]; } g.putImageData(im, 0, 0); return c.toDataURL(); };
  const out = { item: {}, machine: {}, driver: {} };
  for (const id of ITEM_IDS) { const m = itemMesh(id); m.rotation.y = id === 'bolts' || id === 'roller' ? -0.9 : id === 'truck' ? -0.8 : id === 'power' ? -0.3 : -0.55; out.item[id] = snap(m, 0.36, id === 'truck' ? 1.12 : 1); }
  for (const q of MACHINES) { const L = LIB.machine[q.id], m = new THREE.Mesh(L.far, kartMaterial(L.map, paintHex('yellow'), { red: q.id === 'dumptruck' })); m.scale.setScalar(L.k); m.rotation.y = -0.72; out.machine[q.id] = snap(m, 0.3, 1.1); }
  for (const q of DRIVERS) { const D = LIB.driver[q.id], m = new THREE.Mesh(D.cheer, kartMaterial(D.map, D.tint, { crew: true })); m.rotation.y = -1.2; out.driver[q.id] = snap(m, 0.12, 1.06); }
  r.setRenderTarget(null); r.setClearColor(col, al); rt.dispose(); U.uLampK.value = lk; return out;
}

export class Garage {
  constructor(r) {
    this.scene = new THREE.Scene(); this.scene.environment = studioEnv(r); this.scene.environmentIntensity = 0.75; this.scene.background = new THREE.Color('#33211a'); this.scene.fog = new THREE.Fog('#33211a', 16, 46); const s = this.sun = new THREE.DirectionalLight('#ffe6bf', 2.5); s.position.set(-6, 13, 9); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -0.0005; s.shadow.normalBias = 0.03; Object.assign(s.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 40 }); this.scene.add(s, new THREE.HemisphereLight('#cfe0ff', '#6b4526', 0.5)); const w = new THREE.PointLight('#ff9d45', 45, 30, 2); w.position.set(8, 5, -5); this.scene.add(w);
    const B = new Batch(1e5), pc = ['#ffc21f', '#e8483a', '#2f8fe0', '#46b83c', '#f1ead8', '#ff6fa8'];
    B.geo(S.box(), xf(0, -0.4, 0, 70, 0.4, 70), '#b98350', MAT.WOOD); B.geo(S.box(), xf(0, -0.03, 0, 22, 0.05, 14), '#1f6a5a', MAT.PLAIN); for (let i = -10; i <= 10; i++) B.geo(S.box(), xf(i, 0.02, 0, i % 5 ? 0.02 : 0.05, 0.01, 13.4), '#a8d8b8', MAT.PLAIN); for (let i = -6; i <= 6; i++) B.geo(S.box(), xf(0, 0.02, i, 21.4, 0.01, i % 5 ? 0.02 : 0.05), '#a8d8b8', MAT.PLAIN);
    B.geo(S.box(), xf(0, 0, -11, 60, 18, 0.5), '#7a5230', MAT.WOOD); for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) if ((i * 3 + j * 5) % 4) B.geo(S.box(), xf(-13 + i * 3.2, 1.2 + j * 1.9, -10.5, 1.3 + (i * j % 3) * 0.5, 1.1, 0.35), pc[(i + j * 2) % 6], MAT.CARD);
    for (let i = 0; i < 5; i++) { B.geo(S.cyl(16), xf(-9 + i * 1.7, 0, -7.6 + (i % 2) * 0.9, 1.3, 1.6, 1.3), '#e4ebe6', MAT.PLAIN, 0, 0.6); B.geo(S.cyl(16), xf(-9 + i * 1.7, 1.6, -7.6 + (i % 2) * 0.9, 1.15, 0.05, 1.15), pc[i], MAT.PLAIN, 0.15, 0.9); }
    const mt = paper(); this.scene.add(B.build(mt));
    const D = new Batch(1e5); D.geo(S.cyl(48), xf(0, 0, 0, 5, 0.32, 5), '#f0c892', MAT.FLUTE); D.geo(S.cyl(48), xf(0, 0.32, 0, 4.7, 0.05, 4.7), '#e8622a', MAT.FELT); this.table = D.build(mt); this.table.children.forEach((c) => { c.matrixAutoUpdate = true; }); this.scene.add(this.table);
    const Q = new Batch(1e5); for (const [x, h, c, n] of [[0, 1.8, '#ffc21f', 1], [-4.1, 1.1, '#cfd6da', 2], [4.1, 0.65, '#d98a4a', 3]]) { Q.geo(S.box(), xf(x, 0, 0, 3.9, h, 3.6), '#f0c892', MAT.FLUTE); Q.geo(S.box(), xf(x, h, 0, 4, 0.08, 3.7), c, MAT.FELT); for (let k = 0; k < n; k++) Q.geo(S.box(), xf(x + (k - (n - 1) / 2) * 0.42, h * 0.5 - 0.2, 1.82, 0.22, 0.42, 0.06), c, MAT.PLAIN, 0.2); } this.pod = Q.build(mt); this.pod.visible = false; this.scene.add(this.pod);
    this.fx = new Fx(this.scene); this.v = []; this.cam = new THREE.PerspectiveCamera(30, 1, 0.3, 100); this.a = 0;
  }
  show(whos, podium) { this.v.forEach((q) => q.v.remove()); this.pod.visible = !!podium; this.table.visible = !podium; this.podium = podium; this.v = whos.map((w, i) => { const y = podium ? [1.88, 1.18, 0.73][i] : 0.37, x = podium ? [0, -4.1, 4.1][i] : 0, k = newKart(i, w, { x, y, z: 0, h: podium ? Math.PI / 2 - 0.35 : 0, i: 0, s: 0 }); k.gy = y; if (podium) k.fin = 1; return { k, v: new KartView(w).addTo(this.scene), w }; }); }
  pop() { const q = this.v[0]; if (q) { q.v.o.sq = 0.24; q.v.o.sqT = 0; q.v.o.cheer = 0.9; this.fx.burst(14, P.PUFF, 0, 0.5, 0, 6, 1.4, 0.4, 0.6, [[1, 0.95, 0.85]], { grow: 1.2 }); } }
  update(dt, t) {
    U.uTime.value = t; U.uLampK.value = 0; this.a += dt * 0.55; for (const q of this.v) { if (!this.podium) { q.k.h = this.a; this.table.rotation.y = -this.a; this.table.updateMatrixWorld(true); } q.k.steer = Math.sin(t * 1.3) * 0.5; q.v.update(q.k, q.k, 1, dt, t, this.cam.position, null); }
    if (this.podium && Math.random() < dt * 34) this.fx.add(P.BIT, (Math.random() - 0.5) * 14, 9, (Math.random() - 0.5) * 6 + 1, 0, -1.6, 0, 0.12, 5, [[1, 0.35, 0.1], [1, 0.8, 0.15], [0.2, 0.55, 1], [0.35, 0.8, 0.3], [1, 0.4, 0.65]][Math.random() * 5 | 0], { drag: 0, rv: 0.4 }); this.fx.update(dt);
  }
  draw(post, vp, t) { const a = vp[2] / vp[3], c = this.cam, tall = a < 0.9; c.aspect = a; c.fov = tall ? 44 : 30; if (this.podium) { c.position.set(Math.sin(t * 0.3) * 2, 4.6, tall ? 23 : 17); c.lookAt(tall ? 0 : -3.4, tall ? -2.6 : 1.9, 0); } else { c.position.set(0, 3.5, tall ? 12 : 11.5); c.lookAt(tall ? 0 : -2.9, tall ? -2.2 : 1.1, 0); } c.updateProjectionMatrix(); c.updateMatrixWorld(true); post.render(this.scene, c, { t, exposure: 0.92, bloom: 0.1, focus: [5, 5, this.podium ? 26 : 16, 12], sat: 1.08 }, vp, 0); }
}
