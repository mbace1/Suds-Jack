// roomset.js — v202: the pieces a campaign room stands on its floor, drawn (render/challenge.js calls it): a DEMOLISH
// room's nests (the floor under one fills toward its next pour; an iron shutter round one that has a door) and a LURE
// room's drain and steam grates (sim/nests.js, sim/traps.js), and what a CARRY room moves: lost beads, a block of ice, the
// pads they go to (sim/carry.js). Painted, not glowing: a grate about to blow goes amber from
// its middle out, and blows when the amber reaches its rim. Reads w.ch and nothing else.
import * as THREE from 'three/webgpu';
import { TUNING } from '../tuning.js?v=205';

const V = TUNING.campaign.setView;
const css = (c, a = 1) => `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${a})`;
const paint = (n, draw) => { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.translate(n / 2, n / 2); g.scale(n / 2, n / 2); draw(g); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; return x; };
const mat = (map, o = {}) => new THREE.MeshBasicNodeMaterial({ map, transparent: true, depthWrite: false, ...o });
const disc = (g, r, x = 0, y = 0) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); };
let art = null;

// one set of pictures and materials for every room, made the first time one is asked for
function make() {
  if (art) return art;
  const D = V.drain, G = V.vent, N = V.nest;
  // the drain: dark water going down, and two lots of foam arms over it, turning at their own speeds
  const hole = paint(256, (g) => { const q = g.createRadialGradient(0, 0, 0.05, 0, 0, 1); q.addColorStop(0, css(D.hole)); q.addColorStop(0.42, css(D.hole)); q.addColorStop(0.72, css(D.deep, 0.85)); q.addColorStop(1, css(D.deep, 0)); g.fillStyle = q; disc(g, 1); g.fill(); });
  const arms = (n, turns, w, a) => paint(512, (g) => {
    g.lineCap = 'round'; g.strokeStyle = css(D.foam, a);
    for (let i = 0; i < n; i++) for (let k = 0; k < 60; k++) {
      const u = k / 60, r0 = 0.3 + 0.66 * u, r1 = 0.3 + 0.66 * (u + 1 / 55), t0 = (i / n) * Math.PI * 2 + turns * Math.PI * 2 * (1 - u) ** 1.6, t1 = (i / n) * Math.PI * 2 + turns * Math.PI * 2 * (1 - u - 1 / 55) ** 1.6;
      if ((k * 7 + i * 13) % 11 === 0) continue;   // broken, as foam is
      g.lineWidth = w * Math.sin(Math.PI * Math.min(1, u * 1.05)) + 0.004; g.beginPath(); g.moveTo(Math.cos(t0) * r0, Math.sin(t0) * r0); g.lineTo(Math.cos(t1) * r1, Math.sin(t1) * r1); g.stroke();
    }
  });
  // the grate: an iron plate, a rim of black and yellow, slots in rings; and the same slots alone, to be lit
  const slots = (g) => { for (const [r, n] of [[0.24, 6], [0.44, 10], [0.64, 14]]) for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; g.lineWidth = 0.1; g.lineCap = 'butt'; g.beginPath(); g.arc(0, 0, r, a, a + (Math.PI * 2 / n) * 0.72); g.stroke(); } };
  const grate = paint(512, (g) => {
    disc(g, 0.99); g.fillStyle = css(G.rim[0]); g.fill();
    g.fillStyle = css(G.rim[1]); for (let i = 0; i < 24; i += 2) { const a = (i / 24) * Math.PI * 2, b = ((i + 1) / 24) * Math.PI * 2; g.beginPath(); g.arc(0, 0, 0.965, a, b); g.arc(0, 0, 0.84, b + 0.1, a + 0.1, true); g.fill(); }
    disc(g, 0.82); g.fillStyle = css(G.iron); g.fill(); g.lineWidth = 0.03; g.strokeStyle = css(G.edge); g.stroke();
    g.strokeStyle = css(G.slot); slots(g);
  });
  const lit = paint(256, (g) => { g.strokeStyle = '#fff'; slots(g); });
  const flat = paint(128, (g) => { disc(g, 0.98); g.fillStyle = '#fff'; g.fill(); });
  const ring = paint(256, (g) => { g.lineWidth = 0.07; g.strokeStyle = '#fff'; disc(g, 0.94); g.stroke(); });
  const puff = paint(128, (g) => { for (const [x, y, r, a] of [[0, 0, 0.8, 0.5], [-0.25, 0.1, 0.55, 0.35], [0.28, -0.12, 0.5, 0.35]]) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(255,255,255,${a})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); } });
  // the shutter's plates: upright staves, two bands, rivets
  const iron = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'); g.fillStyle = css(N.iron); g.fillRect(0, 0, 512, 128);
    for (let i = 0; i < 16; i++) { g.fillStyle = css(i % 2 ? N.ironLo : N.ironHi, 0.55); g.fillRect(i * 32, 0, 32, 128); g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(i * 32, 0, 3, 128); }
    for (const y of [14, 92]) { g.fillStyle = css(N.band); g.fillRect(0, y, 512, 20); for (let i = 0; i < 32; i++) { g.fillStyle = css(N.rivet); g.beginPath(); g.arc(i * 16 + 8, y + 10, 3.4, 0, 7); g.fill(); } }
    const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; return x; })();
  // v204 a pad: a painted disc with arrows pointing in, and a number for a block's
  const K = V.carry, pads = new Map(), padMap = (n) => pads.get(n) ?? pads.set(n, paint(256, (g) => {
    g.fillStyle = 'rgba(255,255,255,0.28)'; disc(g, 0.98); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 0.09; disc(g, 0.92); g.stroke();
    g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { g.save(); g.rotate((i * Math.PI) / 2); g.beginPath(); g.moveTo(0, 0.46); g.lineTo(0.17, 0.74); g.lineTo(-0.17, 0.74); g.fill(); g.restore(); }
    if (n) { g.font = '900 0.62px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), 0, 0.03); }
  })).get(n);
  const frost = paint(256, (g) => { g.fillStyle = css(K.ice); g.fillRect(-1, -1, 2, 2); g.strokeStyle = css(K.crack, 0.8); g.lineWidth = 0.018;
    for (let i = 0; i < 7; i++) { let a = i * 2.4, x = Math.cos(a) * 0.12, y = Math.sin(a) * 0.12; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { a += Math.sin(i * 7.1 + k * 3.3) * 0.7; x += Math.cos(a) * 0.17; y += Math.sin(a) * 0.17; g.lineTo(x, y); } g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 0.05; disc(g, 0.86); g.stroke(); });
  const plane = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  art = { padMap, frost, bead: new THREE.SphereGeometry(1, 20, 14), eye: new THREE.SphereGeometry(0.2, 8, 6), slab: new THREE.CylinderGeometry(0.93, 1, 1, 8).translate(0, 0.5, 0), hole, armsA: arms(5, 0.55, 0.05, 0.85), armsB: arms(3, 0.8, 0.035, 0.6), grate, lit, flat, ring, puff, iron, plane, face: new THREE.PlaneGeometry(2, 2).rotateX(-0.85),
    drum: new THREE.CylinderGeometry(1, 1.04, 1, 40, 1, true).translate(0, 0.5, 0), lip: new THREE.TorusGeometry(1, 0.045, 8, 40).rotateX(Math.PI / 2) };
  return art;
}

class Piece {
  constructor(parent) { this.root = new THREE.Group(); this.mats = []; parent.add(this.root); }
  add(geo, m, y, order = 1) { const o = new THREE.Mesh(geo, m); o.position.y = y; o.renderOrder = order; this.mats.push(m); this.root.add(o); return o; }
  dispose() { this.root.removeFromParent(); for (const m of this.mats) m.dispose(); }
}

class Drain extends Piece {
  constructor(p) { super(p); const A = make(); this.hole = this.add(A.plane, mat(A.hole), 0.024); this.a = this.add(A.plane, mat(A.armsA), 0.03); this.b = this.add(A.plane, mat(A.armsB), 0.028); }
  sync(q, time) {
    const D = V.drain; this.root.position.set(q.x, 0, q.z);
    this.hole.scale.setScalar(q.r * 1.15); this.a.scale.setScalar(q.r * 1.12); this.b.scale.setScalar(q.r * TUNING.campaign.floorTraps.drain.reach);
    this.a.rotation.y = time * D.turn; this.b.rotation.y = time * D.turn * 0.45; this.b.material.opacity = D.far;
  }
}

class Vent extends Piece {
  constructor(p) {
    super(p); const A = make(), G = V.vent;
    this.plate = this.add(A.plane, mat(A.grate), 0.022); this.fill = this.add(A.plane, mat(A.flat, { color: G.amber }), 0.026); this.lit = this.add(A.plane, mat(A.lit, { color: G.amber }), 0.03);
    this.puffs = Array.from({ length: G.puffs }, (_, i) => { const o = this.add(A.face, mat(A.puff, { color: G.steam }), 0, 5); o.userData.k = (i * 0.618) % 1; o.userData.a = i * 2.4; return o; });
    this.t0 = -9;
  }
  sync(q, time) {
    const G = V.vent; this.root.position.set(q.x, 0, q.z); this.plate.scale.setScalar(q.r); this.lit.scale.setScalar(q.r);
    const warn = q.phase === 'warn', blow = q.phase === 'blow';
    if (blow && !this.was) this.t0 = time; this.was = blow;
    this.fill.visible = warn; if (warn) { this.fill.scale.setScalar(Math.max(0.01, q.r * q.u)); this.fill.material.opacity = 0.28 + 0.2 * q.u; }
    this.lit.visible = warn || blow; this.lit.material.opacity = blow ? 1 : 0.45 + 0.55 * q.u;
    const s = time - this.t0;   // the steam goes on thinning after the blow is over: `last` s in all
    this.puffs.forEach((o) => {
      const u = (s - o.userData.k * G.spread) / G.last; o.visible = s >= 0 && u > 0 && u < 1; if (!o.visible) return;
      const e = 1 - (1 - u) ** 2, a = o.userData.a, r = q.r * (0.2 + 0.55 * o.userData.k);
      o.position.set(Math.cos(a) * r * (1 + 0.5 * e), 0.4 + G.rise * e, Math.sin(a) * r * (1 + 0.3 * e)); o.scale.setScalar(q.r * (0.35 + 0.5 * e)); o.material.opacity = G.alpha * (1 - u) ** 1.3;
    });
  }
}

class Nest extends Piece {
  constructor(p) {
    super(p); const A = make(), N = V.nest;
    this.ring = this.add(A.plane, mat(A.ring, { color: N.wake }), 0.03); this.fill = this.add(A.plane, mat(A.flat, { color: N.wake }), 0.026);
    const im = new THREE.MeshStandardNodeMaterial({ map: A.iron, roughness: 0.55, metalness: 0.45, side: THREE.DoubleSide }), lm = new THREE.MeshStandardNodeMaterial({ color: N.band, roughness: 0.4, metalness: 0.6 });
    this.drum = this.add(A.drum, im, 0, 0); this.lip = this.add(A.lip, lm, 0, 0); this.drum.castShadow = this.lip.castShadow = true;
  }
  sync(q, time) {
    const N = V.nest, g = q.body, every = q.every, live = !q.broken && !!g?.alive; this.root.visible = live; if (!live) return;
    this.root.position.set(q.x, 0, q.z);
    const R = g.r + N.pad, dry = q.out >= q.lot, on = q.awake && !dry, u = on && !q.shut ? Math.min(1, q.c / every) : 0;
    this.ring.scale.setScalar(R); this.ring.material.color.setHex(on ? N.wake : N.sleep); this.ring.material.opacity = on ? 0.95 : 0.5;
    this.fill.visible = u > 0; this.fill.scale.setScalar(g.r + N.pad * u); this.fill.material.opacity = 0.2 + 0.4 * u;
    this.drum.visible = this.lip.visible = !!q.door;
    if (q.door) { const r = g.r * 1.1, h = g.r * N.tall, up = 0.08 + q.lid * h; this.drum.scale.set(r, h, r); this.drum.position.y = up - h; this.lip.scale.setScalar(r); this.lip.position.y = up; }
  }
}

class Pad extends Piece {
  constructor(p, n) { super(p); this.o = this.add(make().plane, mat(make().padMap(n), { color: V.carry.pad }), 0.028); this.k = 1; }
  sync(q, time, ch) {
    const Y = ch?.carry, K = V.carry, on = !Y || Y.pads[Y.pad] === q, gone = Y && Y.what === 'block' && Y.pads.indexOf(q) < Y.pad;
    this.root.position.set(q.x, 0, q.z); this.root.visible = !gone; this.o.material.color.setHex(on ? K.pad : K.later);
    this.o.material.opacity = on ? 0.95 : 0.4; this.o.scale.setScalar(q.r * (on ? 1 + 0.03 * Math.sin(time * 5) : 0.9));
  }
}

// a lost bead: it hops on the spot, and blinks a ring on the floor so it can be found; in the tail it trots
class Stray extends Piece {
  constructor(p) {
    super(p); const A = make(), K = V.carry;
    this.ring = this.add(A.plane, mat(A.ring, { color: K.stray }), 0.03);
    this.body = new THREE.Group(); this.root.add(this.body);
    const m = new THREE.MeshStandardNodeMaterial({ color: K.stray, roughness: 0.35, emissive: K.stray, emissiveIntensity: K.lit }), e = new THREE.MeshStandardNodeMaterial({ color: 0x1a1420, roughness: 0.3 }); this.mats.push(m, e);
    this.bead = new THREE.Mesh(A.bead, m); this.bead.castShadow = true; this.body.add(this.bead);
    for (const s of [-1, 1]) { const o = new THREE.Mesh(A.eye, e); o.position.set(0.36 * s, 0.3, 0.84); this.body.add(o); }
  }
  sync(q, time, ch) {
    const lost = q.state === 'lost'; this.root.visible = !!q.seen && q.state !== 'home'; if (!this.root.visible && ch) return;
    const k = q.i * 1.7, hop = Math.abs(Math.sin(time * (lost ? 4 : 9) + k)) * (lost ? 0.35 : 0.22);
    const dx = q.x - (this.lx ?? q.x), dz = q.z - (this.lz ?? q.z); this.lx = q.x; this.lz = q.z; if (Math.hypot(dx, dz) > 0.004) this.yaw = Math.atan2(dx, dz); else if (lost) this.yaw = Math.sin(time * 0.9 + k) * 0.9;
    this.root.position.set(q.x, 0, q.z); this.body.rotation.y = this.yaw ?? 0; this.body.position.y = q.r + hop; this.body.scale.set(q.r * (1.06 - hop * 0.3), q.r * (0.92 + hop * 0.5), q.r * (1.06 - hop * 0.3));
    const u = (time * 0.8 + q.i * 0.3) % 1; this.ring.visible = lost; this.ring.scale.setScalar(q.r * (1 + 3 * u)); this.ring.material.opacity = 0.8 * (1 - u) * (q.grace > 0 ? 0.3 : 1);
  }
}

class Block extends Piece {
  constructor(p) { super(p); const A = make(), m = new THREE.MeshStandardNodeMaterial({ map: A.frost, roughness: 0.18, metalness: 0.05, flatShading: true }); this.o = this.add(A.slab, m, 0, 0); this.o.castShadow = this.o.receiveShadow = true; this.a = 0;
    this.ring = this.add(A.plane, mat(A.ring, { color: V.carry.pad }), 0.03); }   // (amber, as the pads: this goes there)
  sync(q) { this.a += ((q.vx || 0) - (q.vz || 0)) * 0.0016; this.root.position.set(q.x, 0, q.z); this.root.rotation.y = this.a; this.o.scale.set(q.r, q.r * 0.85, q.r); this.ring.scale.setScalar(q.r * 1.45); }
}

export class RoomSet {
  constructor(group) { this.group = new THREE.Group(); group.add(this.group); this.pieces = []; this.for = null; }
  clear() { for (const p of this.pieces) p.dispose(); this.pieces = []; this.for = null; }
  // drawn once on the title with the rest (challenge.js warm), so no shader of its own is compiled in a room
  warm(on) { if (on && !this.pieces.length) { this.pieces = [new Drain(this.group), new Vent(this.group), new Nest(this.group), new Pad(this.group, 0), new Stray(this.group), new Block(this.group)]; for (const p of this.pieces) p.root.traverse((o) => { o.visible = true; }); } else if (!on && this.for === null) this.clear(); }
  sync(ch, time) {
    const has = ch && (ch.nests || ch.traps || ch.carry); this.group.visible = !!has;
    if (!has) { if (this.for) this.clear(); return; }
    if (this.for !== ch) { this.clear(); this.for = ch; for (const q of ch.traps ?? []) this.pieces.push(Object.assign(new (q.kind === 'drain' ? Drain : Vent)(this.group), { q })); for (const q of ch.nests ?? []) this.pieces.push(Object.assign(new Nest(this.group), { q })); if (ch.carry) { ch.carry.pads.forEach((q, i) => this.pieces.push(Object.assign(new Pad(this.group, ch.carry.what === 'block' ? i + 1 : 0), { q }))); for (const q of ch.carry.loads) this.pieces.push(Object.assign(new (ch.carry.what === 'block' ? Block : Stray)(this.group), { q })); } }
    for (const p of this.pieces) p.sync(p.q, time, ch);
  }
}
