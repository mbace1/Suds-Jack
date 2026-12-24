// The bar round the machine. Everything about the machine is classic/view.js;
// this adds the other three walls and the turn. Each station SOLVES its own
// distance the way the machine does, so its middle fills whatever band of the
// screen the HUD leaves free, upright or wide.
import * as THREE from 'three';
import { View } from '../classic/view.js?v=11';
import { FACE } from '../classic/layout.js?v=11';
import { BOARD } from '../board.js?v=11';
import { tillWall, shelfWall, doorWall, charmCanvas, tagCanvas, tillCanvas, tokoCanvas, WALL } from './art.js?v=11';

export const STATIONS = ['till', 'machine', 'shelf', 'door'];
const YAW = { till: Math.PI / 2, machine: 0, shelf: -Math.PI / 2, door: Math.PI };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export class BarView extends View {
  build() {
    super.build();
    this.station = 'machine'; this.yaw = 0; this.dropT = 0; this.night = 0;
    // after closing: the room's own light is nearly off, the machine keeps its lamp
    this.scene.background = new THREE.Color(0x060302);
    this.lampsOn = [];
    for (const l of this.scene.children.filter(o => o.isLight)) {
      const k = l.isHemisphereLight ? 0.62 : l.isDirectionalLight ? 0.5 : 0.95;
      l.intensity *= k; this.lampsOn.push([l, l.intensity]);
    }
    // the bar wall behind the machine goes dark with everything else
    for (const o of this.scene.children) if (o.isMesh && o.geometry.type === 'PlaneGeometry' && o.position.z < -8.4 && !o.material.isMeshBasicMaterial) o.material.color.multiplyScalar(o.material.map ? 0.42 : 0.16);
    const basic = c => new THREE.MeshBasicMaterial({ map: this.tex(c), toneMapped: false });
    const ph = (color, shininess = 40) => new THREE.MeshPhongMaterial({ color, shininess, specular: 0x3a2a18 });
    const flat = color => new THREE.MeshLambertMaterial({ color });
    const add = (g, w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; };
    this.rooms = {};
    for (const [id, paint] of [['till', tillWall], ['shelf', shelfWall], ['door', doorWall]]) {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(new THREE.PlaneGeometry(WALL.w, WALL.h), basic(paint())));
      const far = new THREE.Mesh(new THREE.PlaneGeometry(900, 700), new THREE.MeshBasicMaterial({ color: 0x060202 })); far.position.z = -0.5; g.add(far);
      g.rotation.y = YAW[id]; this.scene.add(g); this.rooms[id] = g;
    }
    // the till: a brass register with a green display, and the money you put in
    const till = this.rooms.till, brass = ph(0xb8842c, 90), dark = ph(0x2a1a10);
    add(till, 34, 16, 14, 0, -19, 7, brass); add(till, 36, 2, 16, 0, -27, 8, dark);
    add(till, 30, 14, 8, 0, -4.5, 4, brass); add(till, 27, 11, 0.6, 0, -4.2, 8.1, dark);
    this.tillC = tillCanvas(0, 0); this.tillTex = this.tex(this.tillC);
    const disp = new THREE.Mesh(new THREE.PlaneGeometry(25, 9.4), new THREE.MeshBasicMaterial({ map: this.tillTex, toneMapped: false })); disp.position.set(0, -4.2, 8.5); till.add(disp);
    for (let r = 0; r < 3; r++) for (let k = 0; k < 7; k++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 1.2, 12), k === 6 ? ph(0xc02030) : ph(0xefe2c0)); b.rotation.x = Math.PI / 2; b.position.set(-12 + k * 4, -14.5 - r * 3.6, 14.4); till.add(b); }
    this.saved = new THREE.InstancedMesh(this.coinGeo0(), ph(0xe0aa30, 100), 120); this.saved.frustumCulled = false; this.saved.count = 0; till.add(this.saved);
    // the shelf: three on sale, four of yours
    const shelf = this.rooms.shelf, item = size => { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false })); m.visible = false; shelf.add(m); return m; };
    this.goods = [-22, 0, 22].map(x => { const m = item(20); m.position.set(x, 18, 3); return m; });
    this.mine = [-25, -8.4, 8.4, 25].map(x => { const m = item(14); m.position.set(x, -13.5, 3); return m; });
    // the door: eight padlocks on a chain, and the phone
    const door = this.rooms.door, steel = flat(0x8c949c), lockM = flat(0x9a6a20);
    this.locks = [];
    for (let i = 0; i < 8; i++) {
      const p = new THREE.Group(), x = i % 2 ? 4 : -14, y = 34 - Math.floor(i / 2) * 17;
      const sh = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.8, 8, 18, Math.PI), steel); sh.position.y = 2.6; p.add(sh);
      add(p, 8, 7, 2.6, 0, -0.8, 0, lockM); add(p, 1.1, 2.6, 0.3, 0, -1, 1.5, dark);
      p.position.set(x, y, 3); door.add(p); this.locks.push({ p, y, v: 0, open: false });
    }
    const phone = this.phone = new THREE.Group(); phone.position.set(30, 5, 3); door.add(phone);
    add(phone, 11, 14, 4, 0, -2, 0, flat(0x1a1a1c)); this.horn = add(phone, 16, 3, 4, 0, 7, 2, flat(0x2a2a2e));
    const dial = new THREE.Mesh(new THREE.CircleGeometry(3.6, 24), flat(0xa89a78)); dial.position.set(0, -2, 2.1); phone.add(dial);
    // the tags over the stacks
    this.tags = [];
    // TOKO'S COIN: his own coin in the lane, a red bulb behind every window
    // that would give it to him, and his face on the glass when it does
    const face = this.tex(tokoCanvas()), rim = new THREE.MeshBasicMaterial({ color: 0xf0027f, toneMapped: false }), side = new THREE.MeshBasicMaterial({ map: face, toneMapped: false });
    this.tokoMat = [rim, side, side];
    this.waiting = new THREE.Mesh(this.coinGeo, this.tokoMat); this.waiting.visible = false; this.scene.add(this.waiting);
    this.alarms = [];
    this.ghost = new THREE.Mesh(new THREE.CircleGeometry(24, 48), new THREE.MeshBasicMaterial({ map: face, transparent: true, opacity: 0, depthWrite: false, depthTest: false, toneMapped: false }));
    this.ghost.position.set(1.5, 42, 6); this.ghost.renderOrder = 9; this.scene.add(this.ghost); this.ghostT = 0; this.dark = 0;
  }
  coinGeo0() { const g = this.coinGeo.clone(); g.rotateX(Math.PI / 2); return g; }

  // one enamel tag per paying window, as wide as the stacks it opens
  setTags(own) {
    for (const t of this.tags) { this.scene.remove(t.m); t.m.geometry.dispose(); t.tex.dispose(); t.m.material.dispose(); }
    this.tags = Object.entries(own).filter(([, ks]) => ks.length).map(([id, ks]) => {
      const cs = ks.map(k => this.L.columns[k]), x0 = cs[0].x0 + 0.3, x1 = cs[cs.length - 1].x1 - 0.3, w = x1 - x0;
      const c = tagCanvas('', w, false), tex = this.tex(c);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 3.4), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
      m.position.set((x0 + x1) / 2, FACE.COL_TOP + 2.2, 2.35); this.scene.add(m);
      return { id, c, tex, m, w, n: null, hot: null };
    });
    for (const a of this.alarms) { this.scene.remove(a); a.geometry.dispose(); a.material.dispose(); }
    this.alarms = this.L.pockets.filter(p => p.window != null && p.pay !== 'R').map(p => {
      const a = new THREE.Mesh(new THREE.PlaneGeometry(p.w + 1.4, 5.6), new THREE.MeshBasicMaterial({ color: 0xf0027f, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
      a.position.set(p.x, p.y - 1.6, 0.09); this.scene.add(a); return a;
    });
  }

  fit(snap) {
    super.fit(snap);
    const reg = this.tall ? [-41, 41, -58, 67] : [-62, 62, -44, 58];
    if (!this.rooms) return;
    const P = this.whole;
    for (const [id, g] of Object.entries(this.rooms)) {
      const s = this.solve(...reg);
      g.position.set(-s.x, -s.y, -s.d).applyAxisAngle(new THREE.Vector3(0, 1, 0), YAW[id]).add(new THREE.Vector3(P.x, P.y, P.d));
    }
  }

  haunt() { this.ghostT = 1.8; }
  turnTo(id) { this.station = id; }
  get turned() { return Math.abs(wrap(YAW[this.station] - this.yaw)) < 0.03; }

  // dt-driven like the rest; `g` is the run
  update(g, dt, time) {
    super.update(g, dt, time);
    const d = wrap(YAW[this.station] - this.yaw);
    this.yaw = Math.abs(d) < 0.002 ? YAW[this.station] : this.yaw + d * Math.min(1, dt * 7);
    if (Math.abs(wrap(this.yaw)) > 0.001) {
      this.camera.position.set(this.whole.x, this.whole.y, this.whole.d);
      this.camera.rotation.set(0, this.yaw, 0);
    }
    // the fall: the floor goes, and the bar goes up past you
    if (g.phase === 'fell') { this.dropT += dt; this.camera.position.y -= 160 * this.dropT * this.dropT; this.camera.rotation.x = -Math.min(0.5, this.dropT * 0.5); } else this.dropT = 0;
    // VALOMERKKI: the lights flash when the tab is due, and sit low until it is paid
    const due = g.phase === 'due' ? 0.62 + 0.38 * Math.sign(Math.sin(time * 5)) * Math.max(0, 1 - (this.dueT = (this.dueT ?? 0) + dt) / 2.4) : (this.dueT = 0, 1);
    for (const [l, k] of this.lampsOn) l.intensity = k * due * (1 - 0.62 * this.dark);

    // his coin: the room drops, the windows that pay turn on you
    this.dark += ((g.black ? 1 : 0) - this.dark) * Math.min(1, dt * 5);
    const beat = 0.5 + 0.5 * Math.sin(time * 7);
    for (const a of this.alarms) a.material.opacity = this.dark * (0.38 + 0.4 * beat);
    const mats = g.black ? this.tokoMat : this.coinMat;
    if (this.coin.material !== mats) this.coin.material = mats;
    this.waiting.visible = g.black && !g.inFlight;
    if (this.waiting.visible) { this.waiting.position.set(-BOARD.R + FACE.LANE / 2, 7.2 + beat * 0.5, 1.2); this.waiting.scale.setScalar(1.15); }
    if (this.ghostT > 0) {
      this.ghostT -= dt; const u = 1 - this.ghostT / 1.8, near = this.cam.d / this.whole.d;
      // held in the middle of the picture however close the camera still is
      this.ghost.position.set(this.cam.x + (1.5 - this.whole.x) * near, this.cam.y + (44 - this.whole.y) * near, 6);
      this.ghost.material.opacity = Math.min(1, u * 9) * Math.min(1, (1 - u) * 2.5) * 0.95; this.ghost.scale.setScalar((0.55 + 0.6 * Math.min(1, u * 5) + u * 0.12) * near); this.ghost.rotation.z = Math.sin(u * 30) * 0.05 * (1 - u);
    } else this.ghost.material.opacity = 0;

    for (const t of this.tags) {
      const n = g.takes(t.id).reduce((a, k) => a + g.pot[k], 0), hot = n >= 12;
      if (n !== t.n || hot !== t.hot) { t.n = n; t.hot = hot; tagCanvas(n, t.w, hot, t.c); t.tex.needsUpdate = true; }
    }
    if (g.till !== this.tillN || g.tab !== this.tabN) {
      this.tillN = g.till; this.tabN = g.tab; tillCanvas(g.till, g.tab, this.tillC); this.tillTex.needsUpdate = true;
      const n = Math.min(120, Math.floor(g.till)), m = new THREE.Matrix4();
      for (let i = 0; i < n; i++) { const s = Math.floor(i / 10), side = s % 2 ? 1 : -1; m.makeTranslation(side * (22 + Math.floor(s / 2) * 3.1), -26.6 + (i % 10) * 0.42 * 1.6, 12 - (s % 3)); this.saved.setMatrixAt(i, m); }
      this.saved.count = n; this.saved.instanceMatrix.needsUpdate = true;
    }
    this.goods.forEach((m, i) => this.dress(m, g.offers[i], time + i));
    this.mine.forEach((m, i) => this.dress(m, g.charms[i], 0));
    this.locks.forEach((l, i) => {
      if (i < g.lock - 1 && !l.open && (this.station !== 'door' || this.turned)) { l.open = true; l.v = 8; this.onLock?.(); }
      if (i >= g.lock - 1 && l.open) { l.open = false; l.p.position.y = l.y; l.p.rotation.z = 0; l.p.visible = true; }
      if (l.open && l.p.visible) { l.v -= 130 * dt; l.p.position.y += l.v * dt; l.p.rotation.z += dt * 3; if (l.p.position.y < -90) l.p.visible = false; }
    });
    const ring = g.phase === 'phone' && Math.sin(time * 2.2) > -0.3;
    this.phone.rotation.z = ring ? Math.sin(time * 46) * 0.05 : 0; this.horn.position.y = ring ? 7.4 + Math.abs(Math.sin(time * 30)) * 0.6 : 7;
  }
  dress(m, id, bob) {
    if (id !== m.userData.id) {
      m.userData.id = id; m.visible = !!id;
      if (id) { m.material.map?.dispose(); m.material.map = this.tex(charmCanvas(id)); m.material.needsUpdate = true; }
    }
    m.rotation.z = bob ? Math.sin(bob * 1.3) * 0.04 : 0;
  }
  // which charm on the shelf is under a finger
  charmAt(sx, sy) {
    if (this.station !== 'shelf' || !this.turned) return null;
    const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(sx / this.W * 2 - 1, 1 - sy / this.H * 2), this.camera);
    return ray.intersectObjects([...this.goods, ...this.mine].filter(m => m.visible))[0]?.object.userData.id ?? null;
  }
}
