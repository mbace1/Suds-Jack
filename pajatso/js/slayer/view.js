// The room. The machine itself is classic/view.js, untouched: this takes away
// its room, puts a vault round it, bolts a coin pusher under it, and gives
// it doors, wings and a crown to open into.
import * as THREE from 'three';
import { View } from '../classic/view.js?v=11';
import { FACE } from '../classic/layout.js?v=11';
import { PUSHER } from '../pusher.js?v=11';
import { T } from './run.js?v=11';
import { Post } from './post.js?v=11';
import * as A from './art.js?v=11';
import { PPU } from '../classic/art.js?v=11';
import { buildWheel, buildDoor, buildHeap, WHEEL_AT, DOOR_AT } from './props.js?v=11';

export const BED = { S: 1.25, X: 2, Y: -38, Z: 9 };            // the pusher, in the machine's units
const bx = x => BED.X + x * BED.S, bz = z => BED.Z + z * BED.S;
const THICK = 0.5, SLAB = PUSHER.SLAB_H * BED.S;
const TINT = { copper: 0xffa95c, silver: 0xf0f4ff, gold: 0xffd23c, ruby: 0xff3b72 };
// each vault's own light: over the stone, over its lamps, and the two neons
export const THEMES = [
  { wall: 0xffffff, lamps: 0xffffff, l: 0xff3aa0, r: 0x30b8ff, way: 0xffffff },
  { wall: 0xffd0a0, lamps: 0xffb890, l: 0xff7a20, r: 0xffe0b0, way: 0xffc890 },
  { wall: 0x70f0e8, lamps: 0x70ffd8, l: 0x18e0b0, r: 0x2080ff, way: 0x80fff0 },
  { wall: 0xff7078, lamps: 0xff5048, l: 0xff1830, r: 0xff6a20, way: 0xff7058 },
  { wall: 0xffd870, lamps: 0xffd040, l: 0xffb000, r: 0xff40a0, way: 0xffe080 },
].map((t, i) => ({ ...Object.fromEntries(Object.entries(t).map(([k, c]) => [k, new THREE.Color(c)])), ...[
  {},
  // whose machine it is: how its case and its face are dyed, and its night
  { case: [['color', 'hsl(38,30%,50%)'], ['screen', '#8a7a5c']], face: [['hue', 'hsl(24,100%,50%)']], night: 14 },
  { case: [['color', 'hsl(178,75%,40%)'], ['multiply', '#9ad8d8']], face: [['hue', 'hsl(186,100%,50%)']], night: 205 },
  { case: [['color', 'hsl(350,25%,30%)'], ['multiply', '#5a4a50']], face: [['multiply', '#a88088'], ['saturation', 'hsl(0,38%,50%)']], night: 348 },
  { case: [['color', 'hsl(45,100%,50%)'], ['screen', '#6a4a00']], face: [['hue', 'hsl(312,100%,50%)']], night: 312 },
][i] }));
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = u => { u = clamp(u); return u * u * (3 - 2 * u); };
const back = u => { u = clamp(u); const c = 1.9; return 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2; };
const rnd = (a, b) => a + Math.random() * (b - a);

export class SlayerView extends View {
  constructor(canvas, L, { low = false } = {}) {
    super(canvas, L);
    this.post = new Post(this.renderer, !low);
    this.resize();
  }

  build() {
    this.lcd = A.makeLcd(); this.lcdTexture = new THREE.CanvasTexture(this.lcd.c); this.lcdTexture.colorSpace = THREE.SRGBColorSpace;
    A.reworded(() => super.build());
    const s = this.scene, tex = this.tex;
    s.background = new THREE.Color(0x07030c);
    // take the old room down: its walls, its sign and price board, its table
    for (const o of [...s.children]) if (o.isMesh && (o.position.z <= -8.4 || o.position.y === -17.5 || o.position.x === 40 && o.position.y === -39)) s.remove(o);
    this.lamps = s.children.filter(o => o.isLight);
    this.wood = new Set(); s.traverse(o => { if (o.material?.specular?.getHex() === 0x3a2412) this.wood.add(o.material); });
    for (const m of this.wood) m.userData.plain = m.map.image;
    this.pane = s.children.find(o => o.isMesh && o.position.z === 2.6 && o.material.blending === THREE.AdditiveBlending);
    const add = (geo, mat, x, y, z, to = s) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); to.add(m); return m; };
    const glow = (map, color = 0xffffff, o = 1) => new THREE.MeshBasicMaterial({ map, color, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending });
    const plane = (w, h) => new THREE.PlaneGeometry(w, h), cube = (w, h, d) => new THREE.BoxGeometry(w, h, d);

    // what the metal sees: a dark room with a pink wall, a blue wall and lamps
    const es = new THREE.Scene(), eb = (c, k, w, h, d, x, y, z) => { const m = new THREE.Mesh(cube(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); es.add(m); };
    es.add(new THREE.Mesh(cube(40, 40, 40), new THREE.MeshBasicMaterial({ color: 0x1a1024, side: THREE.BackSide })));
    eb(0xff4aa8, 5, 1, 12, 16, -17, 4, 0); eb(0x3ac4ff, 5, 1, 12, 16, 17, 4, 0); eb(0xffe8c0, 9, 26, 1, 16, 0, 18, 6); eb(0xffd8a0, 1.6, 34, 34, 1, 0, 6, -19); eb(0xfff2d8, 7, 14, 3, 1, 0, 8, 18); eb(0xffa030, 2.5, 20, 2, 1, 0, -10, 18);
    const pm = new THREE.PMREMGenerator(this.renderer); this.env = pm.fromScene(es, 0.03).texture; pm.dispose();
    const metal = (color, r = 0.24, map = null) => new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: r, envMap: this.env, envMapIntensity: 1.2, map });

    // ── the room ──
    this.wall = add(plane(420, 236), new THREE.MeshBasicMaterial({ map: tex(A.roomCanvas(false)) }), 2, 44, -14);
    this.wallLit = add(plane(420, 236), glow(tex(A.roomCanvas(true))), 2, 44, -13.8);
    // the same wall again, the other way round, for the shot of the door
    for (const m of [this.wall, this.wallLit]) { const g = plane(420, 236), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setX(i, 1 - uv.getX(i)); add(g, m.material, 422, 44, m.position.z); }
    const dots = tex(A.dotsCanvas()); dots.wrapS = dots.wrapT = THREE.RepeatWrapping; dots.repeat.set(2, 2); this.dots = dots;
    this.dotWall = add(plane(420, 236), glow(dots, 0xffffff, 0), 2, 44, -13.6);
    this.rays = add(plane(330, 330), glow(tex(A.raysCanvas()), 0xffffff, 0), 2, 48, -12);
    this.signs = [['slay', 44, 19, -66, 86], ['sword', 52, 15.6, 78, 92], ['coin', 30, 30, 73, 54], ['toko', 28, 28, -66, 52]].map(([id, w, h, x, y], i) => {
      const m = add(plane(w, h), glow(tex(A.SIGNS[id]()), 0xffffff, 0), x, y, -9 + i * 0.1); m.userData = { at: 0.25 + i * 0.2 }; return m;
    });
    const floor = add(plane(700, 420), new THREE.MeshStandardMaterial({ color: 0x2a1026, roughness: 0.5, metalness: 0.2, envMap: this.env, envMapIntensity: 0.12 }), 2, -76, 190); floor.rotation.x = -Math.PI / 2;
    this.neonL = new THREE.PointLight(0xff3aa0, 0, 0, 0); this.neonL.position.set(-90, 60, 80); s.add(this.neonL);
    this.neonR = new THREE.PointLight(0x30b8ff, 0, 0, 0); this.neonR.position.set(95, 40, 80); s.add(this.neonR);
    this.ball = add(new THREE.SphereGeometry(8, 18, 12), Object.assign(metal(0xffffff, 0.12), { flatShading: true }), 2, 190, 12);
    this.cord = add(cube(0.3, 80, 0.3), new THREE.MeshBasicMaterial({ color: 0x333333 }), 2, 230, 12);
    this.people = [-88, -72, -57, 66, 81, 97].map((x, i) => { const m = add(plane(26, 65), new THREE.MeshBasicMaterial({ map: tex(A.personCanvas(i)), transparent: true, alphaTest: 0.05 }), x, -130, 30 - (i % 2) * 8); m.userData = { x, i }; return m; });

    // two horns where the old machine kept its bottles
    const bone = new THREE.MeshStandardMaterial({ color: 0x9c8464, roughness: 0.5, metalness: 0, envMap: this.env, envMapIntensity: 0.28 });
    this.bottles.forEach((b, i) => {
      const k = i ? 1 : -1, path = new THREE.CatmullRomCurve3([[0, -1], [7, 1], [13, 7], [14.5, 16], [10.5, 25]].map(([x, y]) => new THREE.Vector3(x * k, y, 0))), geo = new THREE.TubeGeometry(path, 26, 3.4, 12), at = geo.attributes.position, p = new THREE.Vector3(), q = new THREE.Vector3();
      for (let r = 0; r <= 26; r++) { path.getPointAt(r / 26, q); const w = (1 - (r / 26) ** 1.5) * (r % 3 === 1 && r < 15 ? 1.1 : 1) + 0.02; for (let j = 0; j <= 12; j++) { const n = r * 13 + j; p.fromBufferAttribute(at, n).sub(q).multiplyScalar(w).add(q); at.setXYZ(n, p.x, p.y, p.z); } }
      geo.computeVertexNormals(); b.geometry = geo; b.material = bone; b.scale.setScalar(1); b.position.x = 2 + k * 19;
    });

    // ── the machine's own additions ──
    const tube = (pts, r = 0.42) => { const curve = new THREE.CurvePath(); for (let i = 0; i < pts.length - 1; i++) curve.add(new THREE.LineCurve3(pts[i], pts[i + 1])); return new THREE.TubeGeometry(curve, pts.length * 2, r, 6); };
    const V = (x, y, z) => new THREE.Vector3(x, y, z), arc = [];
    this.tubeMat = new THREE.MeshBasicMaterial({ color: 0x222222 }); this.tubeMat2 = new THREE.MeshBasicMaterial({ color: 0x222222 });
    arc.push(V(-30.6, 6, 2.6)); for (let a = 180; a >= 0; a -= 5) arc.push(V(Math.cos(a * Math.PI / 180) * 30.6, 50 + Math.sin(a * Math.PI / 180) * 30.6, 2.6)); arc.push(V(30.6, 6, 2.6));
    add(tube(arc), this.tubeMat, 0, 0, 0);
    add(tube([V(-34, -14, 7), V(-34, 86, 6.4), V(41, 86, 6.4), V(41, -14, 7)], 0.55), this.tubeMat2, 0, 0, 0);
    this.crown = new THREE.Group(); this.crown.position.set(2, 74, -4.4); s.add(this.crown);
    add(cube(61, 17.6, 2), new THREE.MeshLambertMaterial({ color: 0x3a0a30 }), 0, 0, -1.2, this.crown);
    this.crownFace = add(plane(60, 17), new THREE.MeshBasicMaterial({ map: tex(A.crownCanvas()) }), 0, 0, 0, this.crown);
    this.wings = [-1, 1].map(side => {
      const h = new THREE.Group(); h.position.set(side < 0 ? -36 : 48, 34, -6); s.add(h);
      const f = add(plane(15, 82), new THREE.MeshBasicMaterial({ map: tex(A.wingCanvas()), side: THREE.DoubleSide }), side * 7.5, 0, 0, h);
      return { h, side, f };
    });
    // bulbs: round the crown and down the wings, chasing
    const pts = [];
    for (let i = 0; i < 20; i++) { pts.push([this.crown, -28.5 + i * 3, 8.6, 0.6]); pts.push([this.crown, 28.5 - i * 3, -8.6, 0.6]); }
    for (let i = 1; i < 6; i++) { pts.push([this.crown, -30, -8.6 + i * 3, 0.6]); pts.push([this.crown, 30, 8.6 - i * 3, 0.6]); }
    this.bulbs = pts.map(([g, x, y, z]) => { const m = add(this.bulbGeo ??= new THREE.SphereGeometry(0.72, 8, 6), new THREE.MeshBasicMaterial({ color: 0x331a00 }), x, y, z, g); m.userData.a = Math.atan2(y * 3, x); return m; });
    this.bulbs.sort((a, b) => a.userData.a - b.userData.a);

    // the doors: the painted dome itself, cut down the middle
    this.doors = null;

    // ── the pusher ──
    const lacquer = new THREE.MeshStandardMaterial({ color: 0x4a0c30, roughness: 0.4, metalness: 0.2, envMap: this.env, envMapIntensity: 0.22 });
    const steel = Object.assign(metal(0x8a6ab0, 0.4), { envMapIntensity: 0.3 }), W = PUSHER.HW * BED.S, D = PUSHER.D * BED.S;
    add(cube(W * 2 + 3, 1.2, D), new THREE.MeshStandardMaterial({ color: 0x5a1c48, roughness: 0.4, metalness: 0.5, envMap: this.env, envMapIntensity: 0.25 }), BED.X, BED.Y - 0.6, BED.Z + D / 2);
    add(cube(W * 2 + 9, 22 - SLAB - 1.4, 2), lacquer, BED.X, BED.Y + SLAB + 1.4 + (22 - SLAB - 1.4) / 2, BED.Z - 1);
    this.slab = add(cube(W * 2, SLAB, PUSHER.PZ1 * BED.S + 8), steel, BED.X, BED.Y + SLAB / 2, 0);
    this.slabEdge = add(cube(W * 2, 0.35, 0.3), this.tubeMat, BED.X, BED.Y + SLAB, 0);
    for (const sd of [-1, 1]) {
      add(cube(3, 40, D + 4), lacquer, BED.X + sd * (W + 2), BED.Y - 13, BED.Z + D / 2);
      add(cube(0.8, 0.8, D + 4), this.tubeMat2, BED.X + sd * (W + 2), BED.Y + 7.4, BED.Z + D / 2);
    }
    this.lip = add(plane(W * 2 + 7, 19), new THREE.MeshBasicMaterial({ map: tex(A.lipCanvas()) }), BED.X, BED.Y - 11.6, BED.Z + D + 0.2);
    add(cube(W * 2 + 7, 0.6, 0.6), this.tubeMat, BED.X, BED.Y - 1.3, BED.Z + D + 0.2);
    add(cube(W * 2 + 7, 20, 2), lacquer, BED.X, BED.Y - 12, BED.Z + D - 1);
    // the chute that rides over the shelf
    this.chute = new THREE.Group(); this.chute.position.set(BED.X, BED.Y + 19, BED.Z + 5); s.add(this.chute);
    const fun = add(new THREE.CylinderGeometry(4.4, 1.9, 6, 20, 1, true), metal(0xffc040, 0.25), 0, 0, 0, this.chute); fun.material.side = THREE.DoubleSide;
    this.arrowMat = new THREE.MeshBasicMaterial({ color: 0xffd23f }); const ar = new THREE.Shape(); ar.moveTo(-1.6, 0); ar.lineTo(1.6, 0); ar.lineTo(0, -2.4); this.arrow = add(new THREE.ShapeGeometry(ar), this.arrowMat, 0, -4.4, 2, this.chute);
    add(cube(W * 2, 0.8, 0.8), steel, BED.X, BED.Y + 20, BED.Z + 2.6);

    // coins: one struck face, tinted by what they are worth
    const cf = tex(A.coinFace()), side = metal(0xffffff, 0.3), cap = metal(0xffffff, 0.26, cf);
    for (const m of [side, cap]) { m.metalness = 0.86; m.emissive = new THREE.Color(0x3a2410); }
    const cg = new THREE.CylinderGeometry(BED.S * 0.99, BED.S * 0.99, THICK, 22);
    const many = (n, geo = cg, mat = [side, cap, cap]) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.count = 0; m.setColorAt(0, new THREE.Color(1, 1, 1)); s.add(m); return m; };
    this.bedMesh = many(620); this.airMesh = many(1100); this.air = [];
    this.steelMesh = many(90, new THREE.SphereGeometry(FACE.COIN_R, 14, 10), metal(0xffffff, 0.08));
    this.paperMesh = many(420, plane(1.7, 1), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); this.paper = [];
    // the pot and the one coin wear the same metal
    this.coinMat[0] = metal(TINT.gold, 0.3); this.coinMat[1] = this.coinMat[2] = metal(TINT.gold, 0.26, cf);
    for (const m of this.coinMat) { m.metalness = 0.7; m.envMapIntensity = 1.7; m.emissive = new THREE.Color(0x5a3408); m.emissiveIntensity = 0.55; }
    // the token: Toko's, lit from inside, with a finger of light over it
    const tf = tex(A.tokenFace()), tm = new THREE.MeshBasicMaterial({ map: tf });
    this.token = add(new THREE.CylinderGeometry(T.token.r * BED.S, T.token.r * BED.S, 0.9, 40).rotateY(Math.PI / 2), [new THREE.MeshBasicMaterial({ color: 0xff5ab4 }), tm, tm], 0, 0, 0); this.tokenMat = tm;
    this.beam = add(new THREE.CylinderGeometry(T.token.r * 1.25, T.token.r * 1.25, 16, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xff2f9a, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }), 0, 0, 0);
    const kitOf = { scene: s, add, metal, glow, soft: tex(A.softCanvas()), mesh: many };
    this.wheel = buildWheel(kitOf); this.door = buildDoor(kitOf); this.heapMesh = buildHeap(kitOf); this.theme = THEMES[0]; this.paidT = null; this.priceText = '';
    this.bang = add(plane(120, 120), glow(tex(A.softCanvas()), 0xffffff, 0), 2, 60, 12);

    this.party = 0; this.shake = 0; this.flash = this.flash ?? {}; this.pow = 0; this.split = 0; this.fade = 1; this.pulse = 0; this.time = 0;
    this.pose = null; this.shot = null; this.mood = new THREE.Color(0x222222); this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); this._p = new THREE.Vector3(); this._s = new THREE.Vector3(1, 1, 1); this._c = new THREE.Color();
  }

  resize() {
    super.resize();
    if (this.post) { const v = this.renderer.getDrawingBufferSize(new THREE.Vector2()); this.post.size(v.x, v.y); }
  }

  // ── the show's levers ──
  hit(p = 1) { this.shake = Math.min(1.4, this.shake + p); }
  pop2(p = 1) { this.pow = Math.max(this.pow, p); }
  // which vault this is: its light, its price, and how high the heap has grown
  enter(i, price, heap = 0) {
    this.theme = THEMES[i]; this.next = THEMES[Math.min(i + 1, THEMES.length - 1)]; this.priceText = price; this.paidT = null; this.atDoor = false; this.heapMesh.set(heap);
    for (const m of this.wood) { m.map.image = this.theme.case ? A.dye(A.copyOf(m.userData.plain), this.theme.case) : m.userData.plain; m.map.needsUpdate = true; }
    this.neonL.color.copy(this.theme.l); this.neonR.color.copy(this.theme.r); this.snap = true; this.fade = 0; this.fadeTo = 1;
  }
  // the haul, thrown at the door: every coin on an arc that ends in the slot
  payDoor(n = 70) {
    this.atDoor = true; this.paidT = 0; const { x, y, z } = this.door.slot;
    for (let i = 0; i < n; i++) { const t = rnd(0.55, 0.8), a = x + rnd(-34, 10), b = y - rnd(66, 90), c = z + rnd(40, 110); this.toss(a, b, c, (x + rnd(-9, 9) - a) / t, (y + rnd(-9, 9) - b) / t + 60 * t, (z - 6 - c) / t, i % 9 ? 'gold' : 'ruby', 0.45 + i * 0.013, -400); }
  }
  payout(n, from) { (from ?? []).slice(0, 90).forEach((p, i) => this.toss(p.x, p.y, 3, rnd(-6, 6), rnd(6, 26), rnd(10, 26), 'gold', i * 0.012)); }
  toss(x, y, z, vx, vy, vz, kind = 'gold', wait = 0, floor = -75, s = 1) {
    if (this.air.length > 1080) return;
    this.air.push({ x, y, z, vx, vy, vz, a: rnd(0, 6), b: rnd(0, 6), wa: rnd(-12, 12), wb: rnd(-12, 12), t: -wait, kind, floor, s, hops: 0 });
  }
  confetti(n = 200, y = 130) { for (let i = 0; i < n && this.paper.length < 418; i++) this.paper.push({ x: rnd(-70, 76), y: y + rnd(0, 60), z: rnd(8, 50), vx: rnd(-6, 6), vy: rnd(-26, -12), a: rnd(0, 6), w: rnd(3, 9), c: new THREE.Color().setHSL(Math.random(), 1, 0.6) }); }

  // the doors take the old face with them: called BEFORE the layout changes
  makeDoors() {
    const map = this.faceMat.map.clone(); map.needsUpdate = true;
    const mid = 1.5, y0 = 57, R = 26.9, cy = 50, mat = new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide });
    this.doors = [-1, 1].map(side => {
      const sh = new THREE.Shape(), end = side * Math.sqrt(R * R - (y0 - cy) ** 2);
      sh.moveTo(mid, y0); sh.lineTo(end, y0);
      const a0 = Math.atan2(y0 - cy, end), a1 = Math.atan2(Math.sqrt(R * R - mid * mid), mid);
      for (let i = 1; i <= 24; i++) { const a = a0 + (a1 - a0) * i / 24; sh.lineTo(Math.cos(a) * R, cy + Math.sin(a) * R); }
      const geo = new THREE.ShapeGeometry(sh), pos = geo.attributes.position, uv = geo.attributes.uv;
      for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + 31) / 62, pos.getY(i) / 82);
      geo.translate(-end, 0, 0);
      const h = new THREE.Group(); h.position.set(end, 0, 2.5); this.scene.add(h); h.add(new THREE.Mesh(geo, mat)); h.visible = false;
      return { h, side };
    });
  }
  opening() { this.nailT = 0; for (const d of this.doors) d.h.visible = true; }
  setLayout(L) {
    A.reworded(() => super.setLayout(L));
    if (L.byId.start) {                       // the opened face
      if (L.board) this.setBoard(L); else A.nightFace(this.faceMat.map.image, this.theme?.night); this.faceMat.map.needsUpdate = true;
      this.pw ??= A.makeWall(); this.pwTex ??= Object.assign(new THREE.CanvasTexture(this.pw.c), { colorSpace: THREE.SRGBColorSpace });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(57, 29), new THREE.MeshBasicMaterial({ map: this.pwTex })); m.position.set(1.5, 15.2, 0.08); this.faceGroup.add(m); this.wallScreen = m;
    } else { this.wallScreen = null; if (this.theme?.face) { A.dye(this.faceMat.map.image, this.theme.face); this.faceMat.map.needsUpdate = true; } }
    this.nails = this.faceGroup.children.find(o => o.isInstancedMesh);
  }
  // one of the run's own boards: its paint, where its screen hangs, and the
  // START that rides, which the classic view knows nothing about
  setBoard(L) {
    A.paintBoard(this.faceMat.map.image, L, PPU);
    this.lcdMesh.position.set(L.screen[0], L.screen[1] - 0.3, 0.06);
    for (const m of Object.values(this.lights)) { m.map = this.bang.material.map; m.needsUpdate = true; }   // a glow, not a lit square
    if (!L.ride) return;
    const p = L.byId.start, G = new THREE.Group(), put = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); G.add(m); return m; }, w = p.w, gold = this.mats.gold;
    this.cartMat ??= new THREE.MeshBasicMaterial({ map: this.tex(A.cartCanvas()), transparent: true });
    for (const s of [-1, 1]) { put(new THREE.BoxGeometry(0.35, p.depth, 2.6), gold, s * w / 2, -p.depth / 2, 1.3); const q = put(new THREE.CylinderGeometry(0.85, 0.85, 0.7, 16), gold, s * w * 0.32, -p.depth - 0.9, 1.6); q.rotation.x = Math.PI / 2; }
    put(new THREE.BoxGeometry(w + 0.4, 0.4, 2.6), gold, 0, -p.depth, 1.3); put(new THREE.PlaneGeometry(w + 1.6, 2), this.cartMat, 0, -p.depth / 2 - 0.2, 2.9);
    const h = put(new THREE.PlaneGeometry(w + 7, 9), new THREE.MeshBasicMaterial({ map: this.bang.material.map, color: 0x50ffa0, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }), 0, 0, 0.1);
    this.faceGroup.add(G); this.faceGroup.traverse(o => { if (o.isMesh && o.material === this.lights.start) this.cart = { G, h, p, lit: o }; });
  }
  restart(L) {
    for (const d of this.doors ?? []) this.scene.remove(d.h); this.doors = null; this.nailT = null; this.setLayout(L); this.shown = null;
    this.air.length = this.paper.length = 0; this.heap = 0; this.party = 0; this.shot = null; this.atDoor = false; this.paidT = null;
  }

  // ── the camera ──
  // Put a set of points in the free band of the screen from a given pitch and
  // yaw, by projecting them, and moving until they fit.
  frame(pts, pitch = 0, yaw = 0) {
    const { W, H } = this, i = this.insets, tan = Math.tan(this.camera.fov * Math.PI / 360), asp = W / H;
    const L = (i.left / W) * 2 - 1, R = 1 - (i.right / W) * 2, B = (i.bottom / H) * 2 - 1, U = 1 - (i.top / H) * 2;
    const cp = Math.cos(pitch), sp = Math.sin(pitch), cy = Math.cos(yaw), sy = Math.sin(yaw);
    const dir = [sy * cp, sp, cy * cp], r = [cy, 0, -sy], u = [-sy * sp, cp, -cy * sp], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const t = [0, 1, 2].map(k => pts.reduce((a, p) => a + p[k], 0) / pts.length); let d = 160;
    for (let n = 0; n < 14; n++) {
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
      for (const p of pts) { const q = [p[0] - t[0], p[1] - t[1], p[2] - t[2]], z = Math.max(4, d - dot(q, dir)), x = dot(q, r) / (z * tan * asp), y = dot(q, u) / (z * tan); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      const mx = ((x0 + x1) / 2 - (L + R) / 2) * d * tan * asp, my = ((y0 + y1) / 2 - (B + U) / 2) * d * tan;
      for (let k = 0; k < 3; k++) t[k] += r[k] * mx + u[k] * my;
      d *= Math.max((x1 - x0) / (R - L), (y1 - y0) / (U - B));
    }
    return { x: t[0], y: t[1], z: t[2], d, pitch, yaw };
  }
  shots(g, time) {
    if (this.atDoor) {
      const { x, y, z, r } = DOOR_AT, u = smooth((this.paidT - 3.1) / 1.5), w = r + 7 - 34 * u, q = this.tall ? 1 : 0.9;
      return this.frame([[x - w * q, y - w, z + 8], [x + w * q, y - w, z + 8], [x - w * q, y + w + 28 * (1 - u), z + 8], [x + w * q, y + w + 28 * (1 - u), z + 8]], 0.03, -0.26 * (1 - u));
    }
    const box = (x0, x1, y0, y1, z = 4) => [[x0, y0, z], [x1, y0, z], [x0, y1, z], [x1, y1, z]], tall = this.tall;
    const W = PUSHER.HW * BED.S, z1 = bz(PUSHER.D);
    switch (g.stage) {
      case 'transform':
        if (g.t < 0.55) return null;
        if (g.t < g.R.open + 0.15) return this.frame(box(-27, 30, 46, 84), 0.02, Math.sin(time * 0.7) * 0.05);
        if (g.t < g.R.transform - 0.9) return this.frame(tall ? box(-50, 54, -14, 128) : box(-84, 92, -14, 122), -0.05, 0.12 - (g.t - g.R.open) * 0.09);
        return this.frame(box(-32.5, 34, -5, 104), 0, 0);
      case 'fever': return this.frame(box(-32.5, tall ? 34 : 44, -5, 104), 0, Math.sin(time * 0.6) * (tall ? 0.05 : 0.13));
      case 'pour': {
        if (g.hung && !g.tokenOut) { const x = bx(g.token.x); return this.frame([[x - 13, BED.Y, z1], [x + 13, BED.Y, z1], [x, BED.Y + 11, z1 - 6], [x, BED.Y - 9, z1]], 0.42, 0.22); }
        return this.frame([[BED.X - W - 2, BED.Y, BED.Z], [BED.X + W + 2, BED.Y, BED.Z], [BED.X - W - 3, BED.Y - 1, z1], [BED.X + W + 3, BED.Y - 1, z1], [BED.X, BED.Y + 24, BED.Z + 4], [BED.X, BED.Y - 12, z1]], tall ? 0.72 : 0.6, 0);
      }
      case 'avalanche': return this.frame([[-33, BED.Y - 34, z1 + 14], [38, BED.Y - 34, z1 + 14], [-33, tall ? 34 : 6, 6], [38, tall ? 34 : 6, 6]], 0.3 - g.t * 0.012, Math.sin(g.t * 0.5) * 0.2);
      case 'wheel': { const { x, y, z, r } = WHEEL_AT, k = g.prize ? 0.86 : g.braking ? 0.92 : 1.04; return this.frame(box(x - (r + 3) * k, x + (r + 3) * k, y - (r + 1) * k, y + (r + 12) * k, z), 0.02, Math.sin(time * 0.8) * 0.06); }
      case 'done': return this.frame(tall ? box(-52, 56, -66, 128) : box(-100, 108, -62, 124), 0.02, Math.sin(time * 0.35) * 0.09);
    }
    return null;
  }

  update(g, dt, time) {
    this.time = time; const real = dt, st = g.stage;
    dt *= g.slow ?? 1;
    const solo = st === 'charge';
    super.update({ board: { coins: solo ? g.board.coins : [] }, pot: g.pot, L: g.L }, dt, time);
    this.camera.near = 2;

    // how awake the room is, and what colour the machine is thinking
    const want = { charge: 0.05 + g.charge * 0.05, transform: g.opened ? 1 : 0.02, fever: 1, pour: 0.85, avalanche: 1.25, wheel: 1.1, done: 1.1 }[st];
    this.party += (want - this.party) * Math.min(1, real * (st === 'transform' && !g.opened ? 7 : 3));
    const P = this.party, beat = Math.max(0, 1 - ((time * 2.1) % 1) * 2.2), ck = st === 'charge';
    const lv = ck ? g.charge - 1 : st === 'fever' ? Math.floor((g.mult - 1) * 4 / 7 + 0.001) : 4;
    if (ck && g.charge === 0 || st === 'transform' && !g.opened) this.mood.lerp(this._c.set(0x2a1a2a), Math.min(1, real * 8));
    else this.mood.lerp(this._c.set(A.ladder(lv, time)).multiplyScalar(ck ? 1.5 + 0.7 * Math.sin(time * 5) : 1.9 + beat * 1.3), Math.min(1, real * 9));
    this.tubeMat.color.copy(this.mood); this.tubeMat2.color.copy(this.mood).multiplyScalar(ck ? 0.25 + g.charge * 0.15 : 0.9);
    const L0 = clamp(st === 'transform' && !g.opened ? 0.3 - g.t * 0.2 : ck ? 0.75 : 0.9, 0.05, 1);
    this.lampK = (this.lampK ?? 0.75) + (L0 - (this.lampK ?? 0.75)) * Math.min(1, real * 6);
    for (const l of this.lamps) { l.userData.i ??= l.intensity; l.intensity = l.userData.i * this.lampK * (l.isHemisphereLight ? 0.75 : 1); }
    if (this.pane) this.pane.material.opacity = 0.1 * this.lampK;
    this.neonL.intensity = this.neonR.intensity = P * (0.75 + beat * 0.45);
    this.wall.material.color.copy(this.theme.wall).multiplyScalar(0.55 + 0.5 * P); this.wallLit.material.color.copy(this.theme.lamps); this.wallLit.material.opacity = clamp(0.12 + P * (0.7 + 0.2 * beat), 0, 1.2);
    this.dotWall.material.opacity = clamp(P - 0.3) * 0.55; this.dots.offset.set(time * 0.03, time * 0.011);
    for (const m of this.signs) { const k = clamp((P - m.userData.at) * 4), f = k > 0 && k < 1 ? (Math.sin(time * 60) > 0 ? 1 : 0.2) : 1; m.material.opacity = k * f; m.material.color.setScalar(1.15 + beat * 0.45); }
    this.rays.rotation.z = time * 0.16; this.raysK = (this.raysK ?? 0) + ((st === 'avalanche' ? 0.5 : st === 'transform' && g.opened ? 0.55 : st === 'fever' ? 0.12 + g.mult * 0.02 : st === 'done' || st === 'wheel' ? 0.25 : 0) - (this.raysK ?? 0)) * Math.min(1, real * 4);
    this.rays.material.opacity = this.raysK; this.rays.material.color.copy(this.mood).multiplyScalar(0.6);

    // ── opening ──
    const o = g.opened ? (st === 'transform' ? g.t - g.R.open : 9) : 0;
    if (this.doors) for (const { h, side } of this.doors) {
      const pre = st === 'transform' && !g.opened ? clamp((g.t - 0.7) / 0.9) : 1;
      const jolt = !g.opened ? Math.sin(time * 70) * 0.05 * pre : 0, slide = !g.opened ? smooth((g.t - 1.5) / 0.8) * 0.55 : 0.55;
      h.visible = st === 'transform' && o < 1.5; h.position.x = (h.userData.x ??= h.position.x) + side * slide + jolt;
      h.rotation.y = side * smooth(o / 0.85) * 2.1; h.position.z = 2.5 + smooth(o / 0.5) * 3; h.scale.setScalar(1 - 0.0 * o); h.children[0].material.opacity = clamp((1.5 - o) * 3); h.children[0].material.transparent = o > 1;
    }
    const cr = back((o - 0.35) / 0.8) * clamp(o * 9 - 3); this.crown.position.y = 74 + 23 * cr; this.crown.visible = o > 0.3;
    this.crownFace.material.color.setScalar(st === 'charge' ? 0.3 : 1.05 + beat * 0.5);
    this.bottles.forEach((b, i) => { b.position.y = 88 + 18 * cr + Math.max(0, Math.sin(clamp((o - 0.35) / 0.9) * Math.PI)) * 16 + (P > 0.8 ? beat * 0.8 : 0); b.rotation.z = Math.sin(clamp((o - 0.35) / 1.1) * Math.PI * 2) * 0.35 * (i ? -1 : 1); });
    for (const { h, side, f } of this.wings) { h.rotation.y = side * (1.6 - 1.95 * back((o - 0.7) / 0.9) * clamp(o * 9 - 6)); h.visible = o > 0.6; f.material.color.setScalar(0.8 + beat * 0.9); }
    const n = this.bulbs.length; this.bulbs.forEach((b, i) => { const on = (i + Math.floor(time * (this.calm ? 2 : 14))) % 4 < 2; b.material.color.setHex(on ? 0xffd070 : 0x6a2a00).multiplyScalar(on ? 2.6 : 1); });
    if (this.nailT != null && this.nails && this.nailT < 3) {
      this.nailT += dt; this.L.pins.forEach((p, i) => { const d = Math.hypot(p.x - 1.5, p.y - 66) * 0.035, k = back((this.nailT - 0.25 - d) / 0.22) * clamp((this.nailT - 0.25 - d) * 30); this._m.makeTranslation(p.x, p.y, -2.6 + 2.6 * k); this.nails.setMatrixAt(i, this._m); }); this.nails.instanceMatrix.needsUpdate = true;
    }
    const drop = back((o - 0.9) / 1.3) * clamp(o * 5 - 4); this.ball.position.y = 190 - 66 * drop; this.cord.position.y = this.ball.position.y + 48; this.ball.rotation.y = time * 0.7;
    for (const m of this.people) { const { x, i } = m.userData, k = smooth((o - 1 - (i % 3) * 0.25) / 1.1); m.position.x = x + (x < 0 ? -1 : 1) * 40 * (1 - k); m.position.y = -44 + Math.abs(Math.sin(time * 2.1 * Math.PI + i)) * (st === 'avalanche' || st === 'done' || st === 'wheel' ? 5 : 2.2); m.rotation.z = Math.sin(time * 3.3 + i * 2) * 0.05; m.visible = k > 0; }

    // ── balls, bed, coins in the air ──
    const M = this._m, Q = this._q, E = this._e, S = this._s, C = this._c, V = this._p;
    const balls = solo ? [] : g.board.coins; balls.forEach((b, i) => { if (i < 90) this.steelMesh.setMatrixAt(i, M.makeTranslation(b.x, b.y, 1.5)); });
    this.steelMesh.count = Math.min(90, balls.length); this.steelMesh.instanceMatrix.needsUpdate = true;
    const zp = bz(g.pusher.zp); this.slab.position.z = zp - (PUSHER.PZ1 * BED.S + 8) / 2; this.slabEdge.position.z = zp + 0.1;
    let k = 0, shaking = st === 'avalanche' ? 0.16 : g.shoveT > 0 ? 0.3 : 0;
    this.token.visible = this.beam.visible = false;
    for (const c of g.pusher.coins) {
      const over = clamp((c.z - PUSHER.D + 0.75 * c.r) / c.r, 0, 1), y = BED.Y + (c.shelf ? SLAB : 0) + THICK * (c.lvl + 0.5) + 130 * c.fall * c.fall + (shaking ? Math.random() * shaking : 0) - over * 0.5;
      E.set(over * 0.55 + c.fall * 4, c.spin, c.fall * 3); Q.setFromEuler(E); V.set(bx(c.x), y, bz(c.z));
      if (c.kind === 'token') { this.token.visible = this.beam.visible = true; this.token.position.copy(V).y += 0.25; E.set(over * 0.8, 0, 0); this.token.rotation.copy(E); this.beam.position.set(V.x, V.y + 8, V.z); this.beam.material.opacity = (st === 'pour' ? 0.28 : 0.1) * (0.7 + 0.3 * Math.sin(time * 6)); this.tokenMat.color.setScalar(1.1 + 0.6 * Math.max(0, Math.sin(time * 6))); continue; }
      if (k >= 620) continue;
      M.compose(V, Q, S.set(1, 1, 1)); this.bedMesh.setMatrixAt(k, M); this.bedMesh.setColorAt(k, C.setHex(TINT[c.kind] ?? TINT.copper)); k++;
    }
    this.bedMesh.count = k; this.bedMesh.instanceMatrix.needsUpdate = true; this.bedMesh.instanceColor.needsUpdate = true;
    k = 0;
    for (let i = this.air.length - 1; i >= 0; i--) {
      const c = this.air[i]; c.t += dt;
      if (c.t > 0) { c.vy -= 120 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.a += c.wa * dt; c.b += c.wb * dt; }
      // what lands on the floor stays there, and heaps up under the lip
      if (!c.rest && c.y < c.floor + 0.6 && c.vy < 0) {
        c.y = c.floor + 0.6; c.vy *= -0.4; c.vx *= 0.7; c.vz *= 0.55;
        if (++c.hops > 2) { c.rest = true; this.heap = (this.heap ?? 0) + 1; c.y = c.floor + 0.4 + Math.random() * Math.min(9, this.heap * 0.02) * Math.exp(-(((c.x - BED.X) / 26) ** 2)); c.a = rnd(-0.35, 0.35); c.b = 0; c.wa = c.wb = 0; c.t = 0.01; }
      }
      if (c.rest) { c.vx = c.vy = c.vz = 0; c.t = 0.01; }
      if (c.t > 5) { this.air.splice(i, 1); continue; }
      if (c.t <= 0) continue;
      M.compose(V.set(c.x, c.y, c.z), Q.setFromEuler(E.set(c.a, c.b, 0)), S.setScalar(c.s)); this.airMesh.setMatrixAt(k, M); this.airMesh.setColorAt(k++, C.setHex(TINT[c.kind] ?? TINT.gold));
    }
    this.airMesh.count = k; this.airMesh.instanceMatrix.needsUpdate = true; this.airMesh.instanceColor.needsUpdate = true;
    k = 0;
    for (let i = this.paper.length - 1; i >= 0; i--) { const c = this.paper[i]; c.y += c.vy * dt; c.x += (c.vx + Math.sin(c.a) * 7) * dt; c.a += c.w * dt; if (c.y < -80) { this.paper.splice(i, 1); continue; } M.compose(V.set(c.x, c.y, c.z), Q.setFromEuler(E.set(c.a, c.a * 0.7, 0)), S.setScalar(1)); this.paperMesh.setMatrixAt(k, M); this.paperMesh.setColorAt(k++, c.c); }
    this.paperMesh.count = k; this.paperMesh.instanceMatrix.needsUpdate = true; this.paperMesh.instanceColor.needsUpdate = true;
    this.chute.position.x += (bx(g.chute * 20) - this.chute.position.x) * Math.min(1, real * 16); this.chute.visible = st === 'pour'; this.arrow.position.y = -4.4 - beat * 1.4;
    this.arrowMat.color.setHex(0xffd23f).multiplyScalar(1.3 + beat);

    if (this.cart && g.L.ride) { this.cart.G.position.set(this.cart.p.x, this.cart.p.y, 0); this.cart.lit.position.x = this.cart.p.x; this.cart.h.material.opacity = 0.35 + 0.25 * beat + 0.6 * this.pulse; }
    // ── the wheel, the door ──
    this.wheel.update(g, dt, time, this.calm);
    if (this.paidT != null) this.paidT += real;
    this.door.update(this.paidT, this.priceText, this.paidT > 1.2, time, (this.next ?? this.theme).way);
    if (this.fadeTo != null) { const d = this.fadeTo - this.fade, m = real * 1.8; if (Math.abs(d) <= m) { this.fade = this.fadeTo; this.fadeTo = null; } else this.fade += Math.sign(d) * m; }

    // ── the screen, the flash, the camera ──
    this.pulse = Math.max(0, this.pulse - real * 1.7);
    if (g.opened) { A.drawLcd(this.lcd, { mult: g.mult, pulse: this.pulse, time, left: st === 'fever' ? g.feverLeft / g.R.fever : 0 }); this.lcdTexture.needsUpdate = true; if (this.lcdMesh) this.lcdMesh.material.color.setScalar(1.25);
      const v = Math.round(['pour', 'avalanche', 'wheel', 'done'].includes(st) ? g.total : g.hopper); if (v !== this.lastV) { this.kick = 1; this.lastV = v; } this.kick = Math.max(0, (this.kick ?? 0) - real * 5);
      A.drawWall(this.pw, { beat, time, kick: this.kick, hue: st === 'fever' ? 210 + g.mult * 22 : (time * 90) % 360, text: v ? String(v) : '' }); this.pwTex.needsUpdate = true; }
    this.pow = Math.max(0, this.pow - real * 2.6); this.shake = Math.max(0, this.shake - real * 2.2); this.split = this.shake * 0.6 + (g.slow < 1 ? 0.35 : 0) + this.pow * 0.6;
    this.bang.material.opacity = this.pow * 0.8; this.bang.material.color.copy(this.mood);
    const to = this.shot?.(this, g, time) ?? this.shots(g, time) ?? { x: this.cam.x, y: this.cam.y, z: 0, d: this.cam.d, pitch: 0, yaw: 0 };
    const now = this.pose ??= { ...to }, rate = solo && !this.shot && !this.atDoor ? 14 : g.slow < 1 ? 6 : st === 'transform' ? 4.2 : this.atDoor ? 3.4 : st === 'wheel' ? 5 : 2.6, e = this.snap ? 1 : 1 - Math.exp(-real * rate); this.snap = false;
    for (const a of ['x', 'y', 'z', 'd', 'pitch', 'yaw']) now[a] += (to[a] - now[a]) * e;
    const j = this.calm ? 0 : this.shake ** 2 * 1.3 + (st === 'avalanche' ? 0.22 : 0), sx = Math.sin(time * 61) * j, sy = Math.cos(time * 53) * j;
    const cp = Math.cos(now.pitch); this.camera.position.set(now.x + sx + now.d * Math.sin(now.yaw) * cp, now.y + sy + now.d * Math.sin(now.pitch), now.z + now.d * Math.cos(now.yaw) * cp);
    this.camera.lookAt(now.x + sx, now.y + sy, now.z); this.camera.updateMatrixWorld();
  }
  render() { this.post ? this.post.render(this.scene, this.camera, { split: this.calm ? 0 : clamp(this.split, 0, 1.5), flash: this.pow * this.pow * (this.calm ? 0.12 : 0.55), fade: this.fade }) : super.render(); }
}
