// THE VIEW — three.js. Reads the sim, never writes it.
//
// The look is soft toys on a candy river: fat round shapes, flat pastel
// colour, one warm key light with a real shadow under everything. The water
// is a faceted sheet rebuilt every frame from the same waterY() the tubes
// float on, so a tube never sits beside its own wave.

import * as THREE from '../vendor/three.module.min.js';
import * as R from './river.js?v=1';
import { TUBE_R, TUBE_TUBE } from './sim.js?v=1';

export const COLORS = ['#ff5fa2', '#35b6ff', '#ffd23f', '#5fe08a', '#b28dff', '#ff9a4d'];

const tmp = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), tmpM = new THREE.Matrix4(), tmpC = new THREE.Color();
const UP = new THREE.Vector3(0, 1, 0);

// merge a few primitives into one vertex-coloured geometry (one draw call)
function merge(parts) {
  const pos = [], nor = [], col = [];
  for (const [g0, color, m] of parts) {
    const g = g0.index ? g0.toNonIndexed() : g0.clone();
    if (m) g.applyMatrix4(m);
    const p = g.attributes.position.array, n = g.attributes.normal.array;
    tmpC.set(color);
    for (let i = 0; i < p.length; i += 3) { pos.push(p[i], p[i + 1], p[i + 2]); nor.push(n[i], n[i + 1], n[i + 2]); col.push(tmpC.r, tmpC.g, tmpC.b); }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}
const at = (x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, rz = 0) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)), new THREE.Vector3(sx, sy, sz));

const W_ROWS = 104, W_COLS = 15, W_STEP = 1.5;

export class View {
  constructor(host) {
    this.host = host;
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    host.appendChild(r.domElement);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(45, 1, 0.5, 400);
    this.camera.position.set(0, 16, 14);
    this.focus = new THREE.Vector3(0, 0, -R.START_S);
    this.shake = 0;

    // sky: a vertical ramp, pale at the horizon
    const c = document.createElement('canvas'); c.width = 4; c.height = 128;
    const g = c.getContext('2d'), grad = g.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, '#6ecbff'); grad.addColorStop(0.55, '#bfeaff'); grad.addColorStop(1, '#fff2e0');
    g.fillStyle = grad; g.fillRect(0, 0, 4, 128);
    const sky = new THREE.CanvasTexture(c); sky.colorSpace = THREE.SRGBColorSpace;
    this.scene.background = sky;
    this.scene.fog = new THREE.Fog('#d6f1f6', 70, 210);

    this.scene.add(new THREE.HemisphereLight('#d8f3ff', '#8fd08a', 1.5));
    const sun = this.sun = new THREE.DirectionalLight('#fff1d2', 2.3);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 120 });
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
    this.scene.add(sun, sun.target);

    this.course = new THREE.Group();     // rebuilt per sim
    this.scene.add(this.course);
    this._water();
    this._particles();
    this.resize();
  }

  resize() {
    const w = this.host.clientWidth || innerWidth, h = this.host.clientHeight || innerHeight;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.fov = w < h ? 62 : 45;
    this.camera.updateProjectionMatrix();
  }

  // ── water ────────────────────────────────────────────────────────────────
  _water() {
    const n = W_ROWS * W_COLS;
    const geo = new THREE.BufferGeometry();
    this.wPos = new Float32Array(n * 3); this.wCol = new Float32Array(n * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(this.wPos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.wCol, 3));
    const idx = [];
    for (let r = 0; r < W_ROWS - 1; r++) for (let c = 0; c < W_COLS - 1; c++) {
      const a = r * W_COLS + c, b = a + 1, e = a + W_COLS, f = e + 1;
      idx.push(a, b, e, b, f, e);
    }
    geo.setIndex(idx);
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, transparent: true, opacity: 0.88, roughness: 0.18, metalness: 0.05 });
    this.water = new THREE.Mesh(geo, mat);
    this.water.frustumCulled = false;
    this.water.receiveShadow = true;
    this.scene.add(this.water);
    this.cShallow = new THREE.Color('#58dfd6'); this.cDeep = new THREE.Color('#1c9fd0'); this.cFoam = new THREE.Color('#ffffff');
  }

  _updateWater(t) {
    const s0 = Math.floor((-this.focus.z - 34) / W_STEP) * W_STEP;
    const P = this.wPos, C = this.wCol, sh = this.cShallow, dp = this.cDeep;
    let k = 0;
    for (let r = 0; r < W_ROWS; r++) {
      const s = s0 + r * W_STEP, c0 = R.cx(s), hw = R.halfW(s) + 1.5, rp = R.rapid(s), sl = R.slope(s);
      for (let c = 0; c < W_COLS; c++) {
        const f = c / (W_COLS - 1) * 2 - 1, x = c0 + f * hw, z = -s;
        const y = R.waterY(x, z, t), wv = y - R.surfY(s);
        P[k] = x; P[k + 1] = y; P[k + 2] = z;
        const edge = f * f;
        let foam = rp * 0.25 + Math.max(0, wv) * 1.6 * (0.3 + rp) + Math.max(0, sl - 0.1) * 1.4 + Math.max(0, edge - 0.8) * 1.5;
        foam += Math.max(0, -wv - 0.25) * 0.9;                  // the lip of a whirlpool
        foam = Math.min(1, foam);
        const d = 1 - edge * 0.8;
        C[k] = (sh.r + (dp.r - sh.r) * d) * (1 - foam) + foam;
        C[k + 1] = (sh.g + (dp.g - sh.g) * d) * (1 - foam) + foam;
        C[k + 2] = (sh.b + (dp.b - sh.b) * d) * (1 - foam) + foam;
        k += 3;
      }
    }
    const g = this.water.geometry;
    g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true;
  }

  // ── splash particles ─────────────────────────────────────────────────────
  _particles() {
    const N = this.pN = 260;
    this.pMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#ffffff' }), N);
    this.pMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3).fill(1), 3);
    this.pMesh.frustumCulled = false;
    this.pData = Array.from({ length: N }, () => ({ x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, life: 0, size: 0 }));
    this.pNext = 0;
    this.scene.add(this.pMesh);
  }
  burst(x, y, z, n, speed, size, color = '#ffffff', up = 1) {
    tmpC.set(color);
    for (let i = 0; i < n; i++) {
      const j = this.pNext = (this.pNext + 1) % this.pN, p = this.pData[j];
      const a = Math.random() * 6.283, h = Math.random();
      p.x = x; p.y = y; p.z = z;
      p.vx = Math.cos(a) * speed * (0.3 + h); p.vz = Math.sin(a) * speed * (0.3 + h);
      p.vy = speed * (0.8 + Math.random()) * up;
      p.life = 0.5 + Math.random() * 0.5; p.size = size * (0.6 + Math.random() * 0.8);
      this.pMesh.setColorAt(j, tmpC);
    }
    this.pMesh.instanceColor.needsUpdate = true;
  }
  _updateParticles(dt) {
    for (let j = 0; j < this.pN; j++) {
      const p = this.pData[j];
      if (p.life > 0) {
        p.life -= dt; p.vy -= 20 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        const s = p.life > 0 ? p.size * Math.min(1, p.life * 3) : 0;
        tmpM.makeScale(s, s, s).setPosition(p.x, p.y, p.z);
      } else tmpM.makeScale(0, 0, 0);
      this.pMesh.setMatrixAt(j, tmpM);
    }
    this.pMesh.instanceMatrix.needsUpdate = true;
  }

  // ── the course: terrain, rocks, trees, arches, ducks, floats, tubers ─────
  setSim(sim) {
    this.sim = sim;
    this.course.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    this.course.clear();
    const add = o => (this.course.add(o), o);

    // terrain, from the collider's own grid
    const G = sim.grid, geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(G.pos, 3));
    geo.setIndex(new THREE.BufferAttribute(G.idx, 1));
    const col = new Float32Array(G.dist.length * 3);
    const bed = new THREE.Color('#c9b07a'), sand = new THREE.Color('#f6e2a6'), grass = new THREE.Color('#9be27c'), hill = new THREE.Color('#62c98b');
    for (let i = 0; i < G.dist.length; i++) {
      const d = G.dist[i], n = (Math.sin(G.pos[i * 3] * 1.7) * Math.cos(G.pos[i * 3 + 2] * 1.3)) * 0.05;
      if (d < -1) tmpC.copy(bed); else if (d < 0.8) tmpC.copy(bed).lerp(sand, (d + 1) / 1.8);
      else if (d < 2.5) tmpC.copy(sand).lerp(grass, (d - 0.8) / 1.7);
      else tmpC.copy(grass).lerp(hill, Math.min(1, (d - 2.5) / 22));
      col[i * 3] = tmpC.r + n; col[i * 3 + 1] = tmpC.g + n; col[i * 3 + 2] = tmpC.b + n;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const land = add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 })));
    land.receiveShadow = true;

    // rocks
    const rocks = add(new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1),
      new THREE.MeshStandardMaterial({ color: '#a9b0c4', flatShading: true, roughness: 0.8 }), Math.max(1, sim.rocks.length)));
    sim.rocks.forEach((k, i) => {
      tmpQ.setFromEuler(new THREE.Euler(k.spin, k.spin * 2, k.spin * 3));
      rocks.setMatrixAt(i, tmpM.compose(tmp.set(k.x, k.y, k.z), tmpQ, new THREE.Vector3(k.r * 1.04, k.r, k.r * 1.04)));
      rocks.setColorAt(i, tmpC.setHSL(0.63, 0.14, 0.62 + (k.spin % 1) * 0.16));
    });
    rocks.castShadow = rocks.receiveShadow = true;

    // lollipop trees along both banks
    const rnd = R.mulberry(sim.seed + 5);
    const treeGeo = merge([
      [new THREE.CylinderGeometry(0.16, 0.22, 1.6, 6), '#b7845a', at(0, 0.8, 0)],
      [new THREE.IcosahedronGeometry(1, 1), '#ffffff', at(0, 2.3, 0, 1.25, 1.15, 1.25)],
    ]);
    const spots = [];
    for (let s = -20; s < R.LENGTH + R.RUNOUT; s += 2.2) {
      for (const side of [-1, 1]) {
        if (rnd() > 0.55) continue;
        const d = 3.5 + rnd() * rnd() * 30, x = R.cx(s) + side * (R.halfW(s) + d);
        spots.push([x, R.ground(x, -s), -s, 0.7 + rnd() * 0.9, rnd()]);
      }
    }
    const trees = add(new THREE.InstancedMesh(treeGeo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 }), spots.length));
    const leaf = ['#55cf7c', '#7be07a', '#3fbf8c', '#ff9ec4', '#ffd66e', '#62d6a5'];
    spots.forEach(([x, y, z, sc, h], i) => {
      trees.setMatrixAt(i, tmpM.compose(tmp.set(x, y - 0.1, z), tmpQ.identity(), new THREE.Vector3(sc, sc * (0.9 + h * 0.4), sc)));
      trees.setColorAt(i, tmpC.set(leaf[(h * 97 | 0) % leaf.length]));
    });
    trees.castShadow = true;

    // the two inflatable arches
    const arch = (s, color, label) => {
      const hw = R.halfW(s) + 2.6, grp = add(new THREE.Group());
      grp.position.set(R.cx(s), R.surfY(s) - 0.4, -s);
      for (let i = 0; i < 12; i++) {
        const seg = new THREE.Mesh(new THREE.TorusGeometry(hw, 0.75, 10, 6, Math.PI / 12 + 0.01),
          new THREE.MeshStandardMaterial({ color: i % 2 ? '#ffffff' : color, roughness: 0.35 }));
        seg.rotation.z = i * Math.PI / 12; seg.castShadow = true;
        grp.add(seg);
      }
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96;
      const g = cv.getContext('2d');
      g.fillStyle = color; g.fillRect(0, 0, 512, 96);
      g.fillStyle = '#fff'; g.font = '900 72px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(label, 256, 52);
      const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
      const ban = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.7), new THREE.MeshBasicMaterial({ map: tx, side: THREE.DoubleSide }));
      ban.position.y = hw + 1.6; grp.add(ban);
    };
    arch(R.START_S + 9, '#35b6ff', 'TOOBERZ');
    arch(R.LENGTH, '#ff5fa2', 'FINISH');

    // ducks
    const duckGeo = c => merge([
      [new THREE.SphereGeometry(0.32, 12, 9), c, at(0, 0, 0, 1, 0.82, 1.15)],
      [new THREE.SphereGeometry(0.2, 10, 8), c, at(0, 0.3, 0.2)],
      [new THREE.ConeGeometry(0.09, 0.2, 6), '#ff8a2a', at(0, 0.27, 0.43, 1, 1, 1, Math.PI / 2)],
      [new THREE.SphereGeometry(0.035, 6, 5), '#20202a', at(0.09, 0.36, 0.36)],
      [new THREE.SphereGeometry(0.035, 6, 5), '#20202a', at(-0.09, 0.36, 0.36)],
    ]);
    const dMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 });
    const gMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.5, emissive: '#7a5200' });
    const dg = duckGeo('#ffdf3a'), gg = duckGeo('#ffc21a');
    this.ducks = sim.ducks.map(d => {
      const m = add(new THREE.Mesh(d.gold ? gg : dg, d.gold ? gMat : dMat));
      m.castShadow = true; m.rotation.y = d.id * 2.1;
      if (d.gold) m.scale.setScalar(1.25);
      return m;
    });

    // barrels and logs
    const barrel = merge([
      [new THREE.CylinderGeometry(0.42, 0.42, 0.9, 14), '#ff6b5a', null],
      [new THREE.CylinderGeometry(0.44, 0.44, 0.14, 14), '#ffffff', at(0, 0.24, 0)],
      [new THREE.CylinderGeometry(0.44, 0.44, 0.14, 14), '#ffffff', at(0, -0.24, 0)],
    ]);
    const log = merge([
      [new THREE.CapsuleGeometry(0.28, 2.6, 4, 9), '#a8704a', null],
      [new THREE.CylinderGeometry(0.285, 0.285, 0.1, 9), '#e6c79a', at(0, 1.25, 0)],
      [new THREE.CylinderGeometry(0.285, 0.285, 0.1, 9), '#e6c79a', at(0, -1.25, 0)],
    ]);
    const fMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });
    this.floats = sim.floats.map(f => {
      const m = add(new THREE.Mesh(f.kind === 'log' ? log : barrel, fMat));
      m.castShadow = true;
      return m;
    });

    // pebbles
    const pg = new THREE.IcosahedronGeometry(0.13, 1), pm = new THREE.MeshStandardMaterial({ color: '#4a4f66', flatShading: true });
    this.pebbles = Array.from({ length: 48 }, () => { const m = add(new THREE.Mesh(pg, pm)); m.castShadow = true; m.visible = false; return m; });

    // tubes and the beans in them
    this.tubes = sim.tubes.map((tb, i) => this._tube(add, COLORS[sim.tubers[i].color % COLORS.length]));
    this.riders = sim.tubers.map(t => this._rider(add, COLORS[t.color % COLORS.length]));
    this.focus.set(R.cx(R.START_S), R.surfY(R.START_S), -R.START_S);
    this.camera.position.set(this.focus.x, this.focus.y + 15, this.focus.z + 14);
  }

  _tube(add, color) {
    const g = add(new THREE.Group());
    const ring = new THREE.Mesh(new THREE.TorusGeometry(TUBE_R, TUBE_TUBE, 14, 30), new THREE.MeshStandardMaterial({ color, roughness: 0.28 }));
    ring.rotation.x = Math.PI / 2; ring.castShadow = true; ring.receiveShadow = true;
    g.add(ring);
    const white = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3 });
    for (let k = 0; k < 4; k++) {
      const p = new THREE.Mesh(new THREE.TorusGeometry(TUBE_R, TUBE_TUBE + 0.012, 10, 5, 0.42), white);
      p.rotation.x = Math.PI / 2; p.rotation.z = k * Math.PI / 2 + 0.3;
      g.add(p);
    }
    // the ripple the tube sits in — lives in the world, not on the tube
    const rip = add(new THREE.Mesh(new THREE.RingGeometry(0.95, 1.25, 24), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false })));
    rip.rotation.x = -Math.PI / 2;
    return { g, rip };
  }

  _rider(add, color) {
    const g = add(new THREE.Group());
    // the bean is a paler tint of its tube, under a white swim cap — so it
    // reads from behind, which is where a camera looking downstream sits
    const skin = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.3), roughness: 0.55, emissive: color, emissiveIntensity: 0.18 });
    const bean = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 0.64, 8, 18), skin);
    bean.castShadow = true;
    g.add(bean);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.392, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.42), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3 }));
    cap.position.y = 0.32; bean.add(cap);
    const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.385, 0.035, 6, 24), new THREE.MeshStandardMaterial({ color, roughness: 0.3 }));
    stripe.rotation.x = Math.PI / 2; stripe.position.y = 0.36; bean.add(stripe);
    const face = merge([
      [new THREE.SphereGeometry(0.1, 12, 10), '#ffffff', at(0.14, 0.2, 0.33, 1.1, 1.35, 0.6)],
      [new THREE.SphereGeometry(0.1, 12, 10), '#ffffff', at(-0.14, 0.2, 0.33, 1.1, 1.35, 0.6)],
      [new THREE.SphereGeometry(0.048, 8, 8), '#1b1b26', at(0.14, 0.21, 0.39, 1.1, 1.3, 0.5)],
      [new THREE.SphereGeometry(0.048, 8, 8), '#1b1b26', at(-0.14, 0.21, 0.39, 1.1, 1.3, 0.5)],
    ]);
    bean.add(new THREE.Mesh(face, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3 })));
    const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: '#3a1420' }));
    mouth.position.set(0, 0.0, 0.37); mouth.scale.set(1.2, 0.5, 0.4);
    bean.add(mouth);
    // the slingshot, held out front
    const wood = new THREE.MeshStandardMaterial({ color: '#b7783f', roughness: 0.7 });
    const sling = new THREE.Group();
    const stick = (x, y, rz, len) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, len, 6), wood); m.position.set(x, y, 0); m.rotation.z = rz; sling.add(m); };
    stick(0, -0.12, 0, 0.26); stick(0.08, 0.1, -0.5, 0.26); stick(-0.08, 0.1, 0.5, 0.26);
    sling.position.set(0, 0.12, 0.62);
    g.add(sling);
    const band = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)), new THREE.LineBasicMaterial({ color: '#2a2030' }));
    band.frustumCulled = false;
    g.add(band);
    const pouch = new THREE.Mesh(new THREE.IcosahedronGeometry(0.07, 1), new THREE.MeshStandardMaterial({ color: '#4a4f66' }));
    g.add(pouch);
    const arms = [0, 1].map(() => {
      const a = add(new THREE.Group());
      const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.4, 4, 10), skin); m.castShadow = true;
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), skin); h.position.y = -0.3;
      a.add(m, h);
      return a;
    });
    // aim arrow on the water, in the player's colour
    const sh = new THREE.Shape();
    sh.moveTo(-0.14, 0); sh.lineTo(0.14, 0); sh.lineTo(0.14, 1); sh.lineTo(0.34, 1); sh.lineTo(0, 1.5); sh.lineTo(-0.34, 1); sh.lineTo(-0.14, 1); sh.closePath();
    const arrow = add(new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide })));
    arrow.geometry.rotateX(Math.PI / 2);          // lie flat, pointing +z
    return { g, bean, mouth, band, pouch, arms, arrow, squash: 0 };
  }

  // ── events from the sim → particles and shake ────────────────────────────
  event(e) {
    switch (e.t) {
      case 'splash': this.burst(e.x, e.y, e.z, e.big ? 34 : 16, e.big ? 6 : 4, 0.2); if (e.big) this.shake = Math.max(this.shake, 0.35); break;
      case 'plop': this.burst(e.x, e.y, e.z, 5, 2.2, 0.1); break;
      case 'skip': this.burst(e.x, e.y, e.z, 4, 1.6, 0.08); break;
      case 'dunk': this.burst(e.x, e.y, e.z, 30, 5.5, 0.2); this.shake = Math.max(this.shake, 0.5); break;
      case 'bonk': this.burst(e.x, e.y + 0.4, e.z, 8, 3, 0.1, '#fff27a'); if (this.riders[e.id]) this.riders[e.id].squash = 1; break;
      case 'pop': this.burst(e.x, e.y, e.z, e.gold ? 40 : 18, 5, 0.14, e.gold ? '#ffd23f' : '#fff27a'); break;
      case 'mount': this.burst(e.x, e.y, e.z, 12, 3, 0.14); break;
      case 'hop': this.burst(e.x, e.y - 0.4, e.z, 10, 3, 0.12); break;
      case 'finish': this.burst(e.x, e.y + 1, e.z, 50, 7, 0.16, COLORS[this.sim.tubers[e.id].color % COLORS.length]); break;
    }
  }

  toScreen(x, y, z, out) {
    tmp.set(x, y, z).project(this.camera);
    out.x = (tmp.x * 0.5 + 0.5) * this.renderer.domElement.clientWidth;
    out.y = (-tmp.y * 0.5 + 0.5) * this.renderer.domElement.clientHeight;
    out.on = tmp.z < 1 && Math.abs(tmp.x) < 1.1 && Math.abs(tmp.y) < 1.1;
    return out;
  }

  // ── every frame ──────────────────────────────────────────────────────────
  update(dt) {
    const sim = this.sim;
    if (!sim) return;
    const t = sim.clock;

    sim.tubes.forEach((tb, i) => {
      const v = this.tubes[i], p = tb.body.translation(), q = tb.body.rotation();
      v.g.position.set(p.x, p.y, p.z); v.g.quaternion.set(q.x, q.y, q.z, q.w);
      const wy = R.waterY(p.x, p.z, t);
      v.rip.visible = tb.wet > 0;
      v.rip.position.set(p.x, wy + 0.04, p.z);
      const pulse = 1 + 0.08 * Math.sin(t * 5 + i);
      v.rip.scale.set(pulse, pulse, 1);
    });

    let cx = 0, cy = 0, cz = 0, n = 0;
    const live = sim.tubers.some(k => !k.finished);
    sim.tubers.forEach((tu, i) => {
      const v = this.riders[i], p = tu.rider.translation(), q = tu.rider.rotation();
      v.g.position.set(p.x, p.y, p.z); v.g.quaternion.set(q.x, q.y, q.z, q.w);
      v.squash = Math.max(0, v.squash - dt * 4);
      const sq = 1 - 0.25 * v.squash * Math.cos(v.squash * 9);
      v.bean.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
      const open = !tu.seated ? 2.6 : tu.charging ? 1.6 : 1;
      v.mouth.scale.set(1.2, 0.5 * open, 0.4);
      tu.arms.forEach((a, k) => {
        const ap = a.translation(), aq = a.rotation();
        v.arms[k].position.set(ap.x, ap.y, ap.z); v.arms[k].quaternion.set(aq.x, aq.y, aq.z, aq.w);
      });
      // the band: fork tips to the pouch, pulled back by the charge
      const pull = 0.62 - 0.55 * tu.charge, bp = v.band.geometry.attributes.position.array;
      bp[0] = 0.14; bp[1] = 0.33; bp[2] = 0.62; bp[3] = 0; bp[4] = 0.3; bp[5] = pull; bp[6] = -0.14; bp[7] = 0.33; bp[8] = 0.62;
      v.band.geometry.attributes.position.needsUpdate = true;
      v.pouch.position.set(0, 0.3, pull); v.pouch.visible = tu.charging;
      // the aim arrow
      const base = tu.seated ? tu.tube.body.translation() : p;
      v.arrow.visible = !tu.finished && (!tu.bot || tu.charging);
      v.arrow.position.set(base.x + tu.aim.x * 1.25, R.waterY(base.x, base.z, t) + 0.12, base.z + tu.aim.z * 1.25);
      v.arrow.rotation.y = Math.atan2(tu.aim.x, tu.aim.z);
      const len = 0.8 + 1.6 * tu.charge;
      v.arrow.scale.set(1 + 0.5 * tu.charge, 1, len);
      v.arrow.material.opacity = tu.charging ? 0.95 : 0.4;
      if (!live || !tu.finished) { cx += p.x; cy += p.y; cz += p.z; n++; }
    });

    sim.ducks.forEach((d, i) => {
      const m = this.ducks[i];
      m.visible = d.alive;
      if (!d.alive) return;
      const p = sim.duckPos(d, tmp);
      m.position.set(p.x, p.y, p.z);
      if (d.body) { const q = d.body.rotation(); m.quaternion.set(q.x, q.y, q.z, q.w); }
      else m.rotation.set(Math.sin(t * 2 + i) * 0.12, d.id * 2.1 + Math.sin(t * 0.6 + i) * 0.5, 0);
    });
    sim.floats.forEach((f, i) => {
      const m = this.floats[i];
      m.visible = f.alive;
      if (!f.alive) return;
      if (f.body) { const p = f.body.translation(), q = f.body.rotation(); m.position.set(p.x, p.y, p.z); m.quaternion.set(q.x, q.y, q.z, q.w); }
      else {
        m.position.set(f.x, R.waterY(f.x, f.z, t) + 0.1, f.z);
        if (f.kind === 'log') m.quaternion.setFromEuler(new THREE.Euler(0, f.yaw, Math.PI / 2, 'YXZ')); else m.quaternion.identity();
      }
    });
    this.pebbles.forEach((m, i) => {
      const pb = sim.pebbles[i];
      m.visible = !!pb;
      if (pb) { const p = pb.body.translation(); m.position.set(p.x, p.y, p.z); }
    });

    // camera: frame the pack, looking downstream
    if (n) {
      cx /= n; cy /= n; cz /= n;
      let spread = 0;
      for (const tu of sim.tubers) { if (live && tu.finished) continue; const p = tu.rider.translation(); spread = Math.max(spread, Math.hypot(p.x - cx, (p.z - cz) * 1.3)); }
      const k = 1 - Math.exp(-dt * 3.5);
      this.focus.x += (cx - this.focus.x) * k; this.focus.y += (cy - this.focus.y) * k * 0.6; this.focus.z += (cz - this.focus.z) * k;
      const sp = this.spread = (this.spread ?? spread) + (spread - (this.spread ?? spread)) * (1 - Math.exp(-dt * 2));
      const tall = this.camera.aspect < 1 ? 1.25 : 1;
      const h = (8.5 + sp * 1.0) * tall, back = (8.5 + sp * 0.8) * tall;
      const ck = 1 - Math.exp(-dt * 4);
      this.camera.position.x += (this.focus.x * 0.9 + R.cx(-this.focus.z) * 0.1 - this.camera.position.x) * ck;
      this.camera.position.y += (this.focus.y + h - this.camera.position.y) * ck;
      this.camera.position.z += (this.focus.z + back - this.camera.position.z) * ck;
      this.shake = Math.max(0, this.shake - dt * 1.6);
      const s2 = this.shake * this.shake;
      this.camera.lookAt(this.focus.x + Math.sin(t * 61) * s2, this.focus.y + Math.cos(t * 47) * s2, this.focus.z - 2.5 - sp * 0.2);
    }
    this.sun.target.position.copy(this.focus);
    this.sun.position.set(this.focus.x + 14, this.focus.y + 30, this.focus.z + 10);

    this._updateWater(t);
    this._updateParticles(dt);
    this.renderer.render(this.scene, this.camera);
  }
}
