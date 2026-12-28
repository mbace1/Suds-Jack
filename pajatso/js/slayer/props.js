// What a run of vaults adds to the room: Toko's wheel, the door that wants
// paying, and the heap of what has been paid. Built once by the view; each is
// { group, update(...) } and draws nothing until it is asked for.
import * as THREE from 'three';
import * as A from './art.js?v=11';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = u => { u = clamp(u); return u * u * (3 - 2 * u); };
const back = u => { u = clamp(u); const c = 1.7; return 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2; };
const canvasTex = c => Object.assign(new THREE.CanvasTexture(c), { colorSpace: THREE.SRGBColorSpace, anisotropy: 4 });

// ── the wheel: it swings down in front of the machine ──
export const WHEEL_AT = { x: 2, y: 34, z: 46, r: 33 };
export function buildWheel({ scene, add, metal, glow, soft }) {
  const { x, y, z, r } = WHEEL_AT, G = new THREE.Group(); G.position.set(x, 260, z); G.visible = false; scene.add(G);
  const halo = add(new THREE.PlaneGeometry(r * 4.4, r * 4.4), glow(soft, 0xff2f9a, 0.7), 0, 0, -4, G);
  const disc = new THREE.Group(); G.add(disc);
  const face = add(new THREE.CircleGeometry(r, 72), new THREE.MeshBasicMaterial({ color: 0xffffff }), 0, 0, 0.4, disc);
  const rim = add(new THREE.TorusGeometry(r + 0.9, 1.9, 14, 90), metal(0xffc040, 0.25), 0, 0, 0, G);
  const back0 = add(new THREE.CylinderGeometry(r, r, 2, 60).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x2a0630 }), 0, 0, -1, G);
  const pegs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.75, 10, 8), metal(0xffffff, 0.15), 24); disc.add(pegs);
  const hub = add(new THREE.CylinderGeometry(7.4, 7.4, 2.4, 40).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf0027f }), 0, 0, 1, G);
  const hubFace = add(new THREE.CircleGeometry(7.2, 40), new THREE.MeshBasicMaterial({ map: canvasTex(A.tokenFace()) }), 0, 0, 2.4, G);
  const bulbGeo = new THREE.SphereGeometry(0.85, 8, 6), bulbs = Array.from({ length: 28 }, (_, i) => { const a = i / 28 * Math.PI * 2; return add(bulbGeo, new THREE.MeshBasicMaterial({ color: 0x331a00 }), Math.cos(a) * (r + 0.9), Math.sin(a) * (r + 0.9), 2, G); });
  // the pointer: a fang, hinged above the rim so the pegs can kick it
  const fang = new THREE.Group(); fang.position.set(0, r + 5.6, 3.4); G.add(fang);
  const sh = new THREE.Shape(); sh.moveTo(-3.6, 1.5); sh.quadraticCurveTo(0, 4, 3.6, 1.5); sh.quadraticCurveTo(2.4, -5, 0, -9.4); sh.quadraticCurveTo(-2.4, -5, -3.6, 1.5);
  add(new THREE.ExtrudeGeometry(sh, { depth: 1.6, bevelSize: 0.3, bevelThickness: 0.3, bevelSegments: 2 }), new THREE.MeshStandardMaterial({ color: 0xf4e6cc, roughness: 0.35, metalness: 0, emissive: 0x54402c }), 0, 0, 0, fang);
  const chain = [-1, 1].map(s => add(new THREE.CylinderGeometry(0.5, 0.5, 200, 6), metal(0x9a80b8, 0.4), s * 16, 128, -2, G));
  let shown = null, kick = 0;
  const lit = A.makeWheel();
  return {
    group: G, kick() { kick = 1; },
    set(slices) { shown = null; this.slices = slices; },
    update(g, dt, time, calm) {
      const on = g.stage === 'wheel' || !!(g.prize && g.stage === 'done' && g.t < 0.9);
      G.visible = on; if (!on) return;
      const S = g.R.wheel, key = g.prize ? (Math.floor(time * 8) % 2 ? 'a' : 'b') : 'x';
      if (shown !== S || this.key !== key) { shown = S; this.key = key; A.drawWheel(lit, S, g.prize ? { hot: S.indexOf(g.prize), on: key === 'a' } : {}); if (!face.material.map) { face.material.map = canvasTex(lit.c); face.material.needsUpdate = true; } face.material.map.needsUpdate = true; this.pegsAt(S, pegs, r); }
      const inn = back(g.stage === 'wheel' ? g.t / 0.8 : 1), out = g.stage === 'done' ? smooth(g.t / 0.7) : 0;
      G.position.y = y + 190 * (1 - inn) + 200 * out; G.rotation.z = calm ? 0 : Math.sin(time * 2.2) * 0.012;
      disc.rotation.z = -Math.PI * 2 * g.spin;
      kick = Math.max(0, kick - dt * 9); fang.rotation.z = 0.42 * kick;
      face.material.color.setScalar(g.prize ? 1.25 : 1.05); halo.material.opacity = g.prize ? 0.9 + 0.3 * Math.sin(time * 14) : 0.5;
      bulbs.forEach((b, i) => { const q = g.prize ? Math.floor(time * 9) % 2 === i % 2 : (i + Math.floor(time * (calm ? 2 : 6 + g.speed * 16))) % 4 < 2; b.material.color.setHex(q ? 0xffd070 : 0x6a2a00).multiplyScalar(q ? 2.6 : 1); });
    },
    pegsAt(S, m, r) { const sum = S.reduce((a, s) => a + s.w, 0), M = new THREE.Matrix4(); let f = 0; S.forEach((s, i) => { const a = Math.PI / 2 - f / sum * Math.PI * 2; m.setMatrixAt(i, M.makeTranslation(Math.cos(a) * (r - 1.6), Math.sin(a) * (r - 1.6), 1.2)); f += s.w; }); m.count = S.length; m.instanceMatrix.needsUpdate = true; },
  };
}

// ── the door: round, steel, on the wall to the right of the machine ──
export const DOOR_AT = { x: 152, y: 16, z: -8, r: 50 };
export function buildDoor({ scene, add, metal, glow, soft }) {
  const { x, y, z, r } = DOOR_AT, G = new THREE.Group(); G.position.set(x, y, z); scene.add(G);
  const steel = Object.assign(metal(0x8d86a8, 0.42), { envMapIntensity: 0.7 }), brass = metal(0xffc040, 0.28);
  const way = add(new THREE.CircleGeometry(r + 1, 60), new THREE.MeshBasicMaterial({ map: canvasTex(A.passageCanvas()), color: 0xffffff }), 0, 0, 0.3, G);
  add(new THREE.TorusGeometry(r + 5, 7, 16, 80), steel, 0, 0, 1, G); const ring = add(new THREE.TorusGeometry(r + 5, 1.1, 8, 90), new THREE.MeshBasicMaterial({ color: 0x40202a }), 0, 0, 8, G);
  for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * Math.PI * 2; add(new THREE.SphereGeometry(1.9, 10, 8), brass, Math.cos(a) * (r + 5), Math.sin(a) * (r + 5), 7, G); }
  const hinge = new THREE.Group(); hinge.position.set(r, 0, 3); G.add(hinge);
  const slab = new THREE.Group(); slab.position.x = -r; hinge.add(slab);
  add(new THREE.CylinderGeometry(r, r - 3, 9, 64).rotateX(Math.PI / 2), steel, 0, 0, 0, slab);
  add(new THREE.CircleGeometry(r - 2, 64), new THREE.MeshStandardMaterial({ map: canvasTex(A.doorCanvas()), roughness: 0.55, metalness: 0.35, envMap: steel.envMap, envMapIntensity: 0.5 }), 0, 0, 4.8, slab);
  const bolts = Array.from({ length: 8 }, (_, i) => { const h = new THREE.Group(); h.rotation.z = i * Math.PI / 4 + Math.PI / 8; slab.add(h); return add(new THREE.CylinderGeometry(2.1, 2.1, 17, 12).rotateZ(Math.PI / 2), brass, r - 7, 0, 5.4, h); });
  const spin = new THREE.Group(); spin.position.z = 10; slab.add(spin);
  add(new THREE.TorusGeometry(14, 1.8, 12, 48), brass, 0, 0, 0, spin); for (let i = 0; i < 3; i++) { const b = add(new THREE.CylinderGeometry(1.2, 1.2, 36, 10), brass, 0, 0, 0, spin); b.rotation.z = i * Math.PI / 3; } add(new THREE.SphereGeometry(4.2, 18, 12), brass, 0, 0, 1, spin);
  const plate = A.makePrice(), plateTex = canvasTex(plate.c), sign = add(new THREE.PlaneGeometry(64, 22), new THREE.MeshBasicMaterial({ map: plateTex }), 0, r + 24, 8, G);
  add(new THREE.BoxGeometry(68, 26, 3), brass, 0, r + 24, 6, G);
  const light = add(new THREE.PlaneGeometry(r * 5, r * 5), glow(soft, 0xfff0c0, 0), 0, 0, 20, G);
  let said = '';
  return {
    group: G, slot: { x, y, z: z + 14 },
    // t: seconds since the door was paid, or null while it is only a price
    update(t, price, paid, time, tint) {
      const u = t ?? 0, turn = smooth((u - 1.5) / 1.1), open = smooth((u - 2.5) / 1.4), text = paid ? 'PAID' : price;
      if (text !== said) { said = text; A.drawPrice(plate, paid ? 'PAID' : 'THE DOOR WANTS', paid ? '' : price, paid); plateTex.needsUpdate = true; }
      spin.rotation.z = -turn * Math.PI * 1.5; for (const b of bolts) b.position.x = r - 7 - 7 * turn;
      hinge.rotation.y = open * 1.9; ring.material.color.set(paid ? 0x40ff90 : 0xff3048).multiplyScalar(0.8 + 0.5 * Math.sin(time * 5));
      way.material.color.set(tint).multiplyScalar(0.4 + open * 1.6); light.material.opacity = open * 0.8; light.material.color.set(tint);
      sign.material.color.setScalar(1.1);
    },
  };
}

// ── the heap: what this run has won lies on the floor either side ──
export function buildHeap({ scene, mesh }) {
  const N = 640, m = mesh(N); let r = 9; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(1.5, 1.5, 1.5), C = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const side = i % 2 ? 1 : -1, d = Math.sqrt(rnd()) * 30, a = rnd() * 7, x = Math.cos(a) * d, z = Math.sin(a) * d * 0.7;
    // later coins lie higher, so a longer run is a taller heap and not a wider one
    const top = Math.max(0, 1 - d / 31) * 26 * (i / N);
    M.compose(P.set(2 + side * 66 + x, -74.6 + top * (0.7 + 0.3 * rnd()), 30 + z), Q.setFromEuler(E.set((rnd() - 0.5) * 1.1, rnd() * 6, (rnd() - 0.5) * 1.1)), S);
    m.setMatrixAt(i, M); m.setColorAt(i, C.setHex(rnd() < 0.1 ? 0xff3b72 : rnd() < 0.3 ? 0xffa95c : 0xffd23c));
  }
  m.count = 0; return { set(k) { m.count = Math.floor(clamp(k) * N); } };
}
