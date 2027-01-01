// One race, drawn: the place, the karts, the things on the road, the lens.
// It reads the rules' state and never writes to it.
import { THREE, U, loadTextures } from './gfx.js?v=6';
import { buildWorld } from './world.js?v=6';
import { buildSky } from './sky.js?v=6';
import { KartView, LIB, kartMaterial, paintHex } from './karts.js?v=6';
import { Things } from './things.js?v=6';
import { Fx, P } from './fx.js?v=6';
import { F, project, height } from './track.js?v=6';

const TIER = [[0.25, 0.65, 1], [1, 0.45, 0.08], [0.9, 0.25, 1]], BITS = [[1, 0.35, 0.1], [1, 0.8, 0.15], [0.2, 0.55, 1], [1, 0.95, 0.85], [0.35, 0.8, 0.3], [1, 0.4, 0.65]];
export async function loadAtlas() {
  const base = new URL('../assets/2d/', import.meta.url), J = await (await fetch(new URL('standees.json?v=1', base))).json(), L = new THREE.TextureLoader();
  await Promise.all(Object.keys(J).map(async (w) => { const t = await L.loadAsync(new URL(`stand_${w}.webp?v=1`, base).href); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; J[w].tex = t; })); return J;
}
const wr = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// a camera that sits behind one kart
export class Chase {
  constructor(fov = 62) { this.c = new THREE.PerspectiveCamera(fov, 1, 0.3, 1500); this.base = fov; this.h = 0; this.y = 0; this.fov = fov; this.shake = 0; this.init = false; this.back = 0; this.d = 6.6; }
  kick(v) { this.shake = Math.min(1, this.shake + v); }
  update(k, v, dt, t, W, o = {}) {
    const e = (r) => 1 - Math.exp(-r * dt), c = this.c, tall = c.aspect < 0.8, rail = k.mode === 'rail' || k.mode === 'wall';
    if (!this.init) { this.h = v.h; this.y = v.y; this.init = true; }
    this.h += wr(v.h - this.h) * e(k.drift ? 5.2 : 8); this.y += (v.y - this.y) * e(k.ground ? 14 : 6);
    // the lens tips with the road, and with the flight
    this.p = (this.p ?? 0) + ((rail ? 0 : k.ground ? (k.gv ?? 0) / Math.max(8, k.v) : Math.max(-0.3, Math.min(0.22, k.vy * 0.016))) - (this.p ?? 0)) * e(k.ground ? 5 : 3);
    const spd = Math.max(0, k.v), bst = k.boostT > 0 ? 1 : 0, want = this.base + (tall ? 12 : 0) + spd * 0.2 + bst * 13; this.fov += (want - this.fov) * e(bst ? 9 : 3.5);
    const bk = o.back ? -1 : 1; let D = (tall ? 6.9 : 5.9) + bst * 0.5 + (k.mode === 'glide' ? 2 : 0) + (k.truck > 0 ? 3 : 0), H = (tall ? 3.5 : 2.55) + (k.mode === 'glide' ? 0.6 : 0) + (k.truck > 0 ? 1.4 : 0); this.d += (D - this.d) * e(5);
    const sw = (k.drift || 0) * 0.9 * (this.sw = (this.sw ?? 0) + ((k.drift ? 1 : 0) - (this.sw ?? 0)) * e(4)), co = Math.cos(this.h), si = Math.sin(this.h), rx = -si, rz = co; let x = v.x - co * this.d * bk + rx * sw * -0.55, z = v.z - si * this.d * bk + rz * sw * -0.55, y = this.y + H - this.p * this.d * bk * 0.8;
    if (k.mode === 'rescue') y += 2;
    // never under a hill, never outside a pipe
    const r = W?.T?.ribs[k.rib]; if (r) { const p = project(r, x, z, k.i, 10), lim = r.half[p[0]] + r.sh[p[0]] - 0.4, tun = r.flags[p[0]] & F.TUNNEL; y = Math.max(y, height(W.T, r, p[0], p[1], p[2], -1) + (tun ? 1.2 : 1.5)); if (tun) y = Math.min(y, r.y[p[0]] + 4); if (Math.abs(p[2]) > lim && !rail) { const ov = Math.abs(p[2]) - lim, sd = Math.sign(p[2]); x -= r.rx[p[0]] * ov * sd; z -= r.rz[p[0]] * ov * sd; } }
    this.shake *= Math.exp(-6 * dt); const q = this.shake * this.shake * (o.calm ? 0 : 0.5), hum = o.calm ? 0 : bst * 0.02; c.position.set(x + Math.sin(t * 71) * (q + hum), y + Math.sin(t * 93 + 1) * (q + hum), z + Math.sin(t * 83 + 2) * q);
    const la = 5.5 * bk; c.up.set(0, 1, 0); c.lookAt(v.x + co * la, this.y + (tall ? 0.7 : 1.05) + this.p * la * 0.8 + Math.max(-2, Math.min(2, k.vy * 0.05)) * (k.ground ? 0.6 : 1), v.z + si * la); this.roll = (this.roll ?? 0) + (((k.drift ? k.drift * 0.045 : k.steer * 0.02) + (k.mode === 'wall' ? -k.side * 0.22 : 0)) - (this.roll ?? 0)) * e(5); c.rotateZ(this.roll * -1); c.fov = this.fov; c.updateProjectionMatrix(); c.updateMatrixWorld(true);
  }
}

export class RaceView {
  constructor(r, R, o) {
    this.r = r; this.R = R; this.q = o.q; this.scene = new THREE.Scene(); const T = R.T; this.W = buildWorld(T, { atlas: o.atlas }); this.W.T = T; this.scene.add(this.W.group); this.sky = buildSky(this.W, r, T); this.scene.add(this.sky.group); this.sky.set(this.scene, this.themeQ = T.theme);
    this.sky.sun.shadow.mapSize.setScalar(this.q.shadow); U.tLamp.value = this.W.lampTex; U.uLampRect.value.set(...this.W.lampRect);
    this.fx = new Fx(this.scene); this.things = new Things(this.scene, T, this.W); this.karts = R.karts.map((k) => new KartView(k).addTo(this.scene)); this.prev = R.karts.map((k) => ({ ...k })); this.crowd(); this.t = 0;
    r.shadowMap.needsUpdate = true;
  }
  // friends along the start and at the big corners
  crowd() {
    const T = this.R.T, M = T.main, spots = [], ids = ['hopper', 'boltbot', 'bucket', 'denim']; for (let n = 0; n < 46; n++) { const near = n < 26, i = T.closed ? M.wrap(Math.round((near ? -26 + n * 2.3 : (n - 26) * M.n / 20) / (near ? 1 : 1))) : Math.round(18 + n * (n < 26 ? 1.6 : M.n / 60)); if (M.flags[M.wrap(i)] & (F.GAP | F.WATER | F.TUNNEL | F.BRIDGE)) continue; const j = M.wrap(i), sd = n & 1 ? 1 : -1, l = M.half[j] + M.sh[j] + 1.7 + (n % 3) * 1.3, x = M.x[j] + M.rx[j] * sd * l, z = M.z[j] + M.rz[j] * sd * l; if (this.W.fd.dist(x, z) < 0.8) continue; spots.push({ x, z, y: Math.max(this.W.fd.y(x, z), M.y[j] - 0.4), h: Math.atan2(M.rz[j] * -sd, M.rx[j] * -sd), id: ids[n % 4], n }); }
    this.fans = ids.map((id) => { const s = spots.filter((q) => q.id === id), D = LIB.driver[id], m = new THREE.InstancedMesh(D.cheer, kartMaterial(D.map, D.tint, { crew: true, rough: 0.7 }), Math.max(1, s.length)); m.count = s.length; m.castShadow = true; m.frustumCulled = false; this.scene.add(m); return { m, s }; });
    const B = []; this.crates = B;
  }
  cheerCrowd(t) { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(1.25, 1.25, 1.25), up = new THREE.Vector3(0, 1, 0); for (const f of this.fans) { f.s.forEach((a, i) => { const b = Math.abs(Math.sin(t * 5.2 + a.n * 1.7)); m.compose(p.set(a.x, a.y + 0.75 + b * 0.55, a.z), q.setFromAxisAngle(up, -a.h), s); f.m.setMatrixAt(i, m); }); f.m.instanceMatrix.needsUpdate = true; } }
  tick() { const K = this.R.karts; for (let i = 0; i < K.length; i++) { const p = this.prev[i], k = K[i]; if (p.mode === 'rescue' !== (k.mode === 'rescue') || Math.hypot(p.x - k.x, p.z - k.z) > 9) this.jump = i; p.x = k.x; p.y = k.y; p.z = k.z; p.h = k.h; p.vy = k.vy; p.gy = k.gy; } }
  event(e, me) { // rules → sparks
    const R = this.R, k = e.k >= 0 ? R.karts[e.k] : null, f = this.fx, x = k ? k.x : e.x, y = k ? k.y : e.y, z = k ? k.z : e.z, mine = k && me.includes(k.human), far = !k || this.nearest(x, z) < 70; if (!far && e.t !== 'build') return;
    const c = k ? Math.cos(k.h) : 0, s = k ? Math.sin(k.h) : 0, cam = mine ? this.cams?.[k.human] : null;
    switch (e.t) {
      case 'boost': f.burst(mine ? 14 : 5, P.SPARK, x - c * 1.3, y + 0.5, z - s * 1.3, 5, 4, 0.5, 0.5, [[1, 0.5, 0.1], [1, 0.8, 0.3]], { g: 9, vx: -c * 6, vz: -s * 6 }); f.burst(5, P.PUFF, x - c * 1.5, y + 0.4, z - s * 1.5, 3, 1.5, 0.6, 0.6, [[1, 0.96, 0.9]], { grow: 1.4 }); if (e.why === 'pad' || e.why === 'juice') f.add(P.RING, x, y + 0.15, z, 0, 0, 0, 0.8, 0.35, [1, 0.8, 0.3], { grow: 12 }); cam?.kick(0.3); break;
      case 'spark': f.burst(12, P.SPARK, x - c, y + 0.25, z - s, 6, 5, 0.42, 0.45, [TIER[(e.n ?? 1) - 1]], { g: 14 }); f.add(P.RING, x - c, y + 0.1, z - s, 0, 0, 0, 0.4, 0.3, TIER[(e.n ?? 1) - 1], { grow: 8 }); break;
      case 'turbo': f.burst(18, P.STAR, x - c, y + 0.6, z - s, 6, 4, 0.28, 0.6, [TIER[e.n - 1], [1, 1, 0.9]], { g: 6, vx: c * k.v * 0.5, vz: s * k.v * 0.5 }); break;
      case 'trick': f.burst(16, P.BIT, x, y + 1, z, 6, 6, 0.17, 1, BITS, { g: 9, rv: 0.4, vx: c * k.v * 0.75, vz: s * k.v * 0.75 }); f.add(P.STAR, x, y + 1.4, z, c * k.v, 1, s * k.v, 0.9, 0.35, [1, 0.9, 0.4], { grow: 3, drag: 0 }); break;
      case 'land': f.burst(9, P.PUFF, x, y + 0.2, z, 5, 1, 0.5, 0.6, [this.dust(k)], { grow: 1.6 }); if ((e.v ?? 0) > 9) { f.add(P.RING, x, y + 0.1, z, 0, 0, 0, 0.6, 0.35, this.dust(k), { grow: 9 }); f.burst(8, P.BIT, x, y + 0.2, z, 5, 4, 0.13, 0.7, [this.dust(k)], { g: 12, rv: 0.4, vx: c * k.v * 0.5, vz: s * k.v * 0.5 }); } if (mine) cam?.kick(Math.min(0.55, (e.v ?? 0) * 0.04)); break;
      case 'jump': f.burst(8, P.PUFF, x, y + 0.2, z, 4, 1, 0.5, 0.5, [this.dust(k)], { grow: 1.8 }); f.add(P.RING, x, y + 0.1, z, 0, 0, 0, 0.5, 0.35, [1, 1, 0.9], { grow: 9 }); break;
      case 'box': { const b = R.T.boxes[e.i]; f.burst(16, P.BIT, b.x, b.y + 1.3, b.z, 6, 5, 0.22, 0.9, [[0.75, 0.45, 0.2], [0.9, 0.65, 0.35], ...BITS], { g: 11, rv: 0.5, vx: c * k.v * 0.5, vz: s * k.v * 0.5 }); break; }
      case 'bolt': f.burst(5, P.STAR, x + c, y + 1, z + s, 3, 3, 0.2, 0.45, [[1, 0.8, 0.2]], { vx: c * k.v * 0.8, vz: s * k.v * 0.8 }); break;
      case 'hit': f.burst(14, P.STAR, x, y + 1, z, 7, 6, 0.34, 0.7, [[1, 0.85, 0.3], [1, 1, 1]], { g: 8 }); f.burst(10, P.PUFF, x, y + 0.7, z, 5, 2, 0.7, 0.8, [[1, 0.96, 0.9]], { grow: 1.6 }); cam?.kick(1); break;
      case 'wallhit': f.burst(10, P.BIT, x, y + 0.6, z, 5, 4, 0.16, 0.8, [[0.8, 0.55, 0.3], [1, 0.95, 0.85]], { g: 10, rv: 0.5 }); cam?.kick(0.45); break;
      case 'scrape': f.add(P.SPARK, x - s * e.sd * 1, y + 0.4, z + c * e.sd * 1, c * k.v * 0.4, 3, s * k.v * 0.4, 0.4, 0.3, [1, 0.75, 0.3], { g: 12 }); break;
      case 'bump': f.burst(4, P.STAR, x, y + 0.7, z, 4, 3, 0.22, 0.35, [[1, 1, 0.8]]); if (mine) cam?.kick(0.2); break;
      case 'pop': case 'boom': f.burst(e.t === 'boom' ? 26 : 12, P.BIT, x, y + 0.5, z, 9, 7, 0.24, 1.1, BITS, { g: 11, rv: 0.5 }); f.burst(e.t === 'boom' ? 16 : 6, P.PUFF, x, y + 0.5, z, 6, 3, 1, 0.9, [[1, 0.97, 0.92], [1, 0.8, 0.5]], { grow: 2.6 }); f.add(P.RING, x, y + 0.3, z, 0, 0, 0, 1, 0.45, [1, 0.8, 0.4], { grow: e.t === 'boom' ? 20 : 9 }); if (e.t === 'boom') this.cams?.forEach((q) => q.kick(0.4)); break;
      case 'splat': f.burst(12, P.DROP, x, y + 0.4, z, 4, 4, 0.16, 0.6, [[0.25, 0.8, 0.2]], { g: 13 }); break;
      case 'thump': f.burst(8, P.PUFF, x, y + 0.2, z, 5, 1, 0.5, 0.5, [[1, 0.95, 0.85]], { grow: 1.5 }); f.add(P.RING, x, y + 0.1, z, 0, 0, 0, 0.4, 0.3, [1, 0.8, 0.4], { grow: 9 }); break;
      case 'vent': f.burst(12, P.PUFF, x, y, z, 2, 9, 0.7, 0.8, [[1, 1, 1]], { grow: 1.6 }); break;
      case 'bounce': if (k) { f.add(P.RING, e.x, e.y + 1, e.z, 0, 0, 0, 1.4, 0.4, [1, 1, 0.8], { grow: 14 }); f.burst(8, P.STAR, x, y + 0.5, z, 4, 5, 0.3, 0.6, [[1, 0.85, 0.3], [1, 0.5, 0.6]], { g: 8, vx: c * k.v * 0.7, vz: s * k.v * 0.7 }); this.things.boing(e); cam?.kick(0.2); } break;
      case 'stomp': f.burst(16, P.PUFF, x, y + 0.3, z, 10, 1.5, 0.8, 0.8, [[1, 0.95, 0.85]], { grow: 2.4 }); f.add(P.RING, x, y + 0.15, z, 0, 0, 0, 2.6, 0.45, [1, 0.85, 0.5], { grow: 22 }); this.cams?.forEach((q) => { const d = Math.hypot(q.c.position.x - x, q.c.position.z - z); if (d < 45) q.kick(0.55 * (1 - d / 45)); }); break;
      case 'horn': f.add(P.RING, x, y + 0.4, z, 0, 0, 0, 1, 0.5, [1, 0.4, 0.4], { grow: 26 }); f.add(P.RING, x, y + 1, z, 0, 0, 0, 0.5, 0.6, [1, 0.9, 0.5], { grow: 20 }); break;
      case 'power': this.flash = 0.8; break;
      case 'fall': f.burst(12, P.PUFF, x, y + 1, z, 4, 3, 0.8, 0.9, [[1, 1, 1]], { grow: 1.5 }); break;
      case 'build': for (const p of this.W.pieces) if (p.lap === e.lap) p.burst = 0; break;
      case 'finish': if (mine) for (let i = 0; i < 5; i++) f.burst(26, P.BIT, x + (Math.random() - 0.5) * 12, y + 7, z + (Math.random() - 0.5) * 12, 7, 5, 0.22, 2.6, BITS, { g: 5, rv: 0.4, drag: 1.5, vx: c * 10, vz: s * 10 }); break;
      case 'out': f.burst(20, P.PUFF, x, y + 1, z, 4, 4, 1, 1, [[1, 0.97, 0.9]], { grow: 2 }); break;
    }
  }
  dust(k) { const th = this.R.T.ribs[k.rib].theme[k.i]; return [[0.86, 0.63, 0.36], [0.86, 0.9, 0.9], [0.76, 0.55, 0.32], [0.4, 0.44, 0.62]][th]; }
  nearest(x, z) { let d = 1e9; for (const c of this.cams ?? []) d = Math.min(d, Math.hypot(c.c.position.x - x, c.c.position.z - z)); return d; }
  trails(dt) { // what wheels leave behind
    const f = this.fx; this.acc = (this.acc ?? 0) + dt; const go = this.acc > 1 / 50; if (go) this.acc = 0;
    this.R.karts.forEach((k, n) => {
      const v = this.karts[n]; if (k.out || this.nearest(v.x, v.z) > 60) { f.mark(n * 2, 0, 0, 0, 0, 0, 0); f.mark(n * 2 + 1, 0, 0, 0, 0, 0, 0); return; }
      const yaw = v.h + v.o.yaw, c = Math.cos(yaw), s = Math.sin(yaw), r = this.R.T.ribs[k.rib], fl = r.flags[k.i], water = fl & F.WATER, dirt = Math.abs(k.d) > r.half[k.i] - 0.2 || r.theme[k.i] === 2, sk = k.ground && !water && (k.drift || k.spin > 0 && k.v > 5) && k.mode === 'road';
      for (const sd of [-1, 1]) { const x = v.x - c * 0.95 - s * sd * 0.62, z = v.z - s * 0.95 + c * sd * 0.62; f.mark(n * 2 + (sd > 0 ? 1 : 0), x, v.y + 0.05 + sd * 0.62 * -0 , z, -s, c, 0.16, sk ? 0.42 : 0);
        if (!go) continue; if (k.drift && k.ground) { const T = k.charge >= 3 ? 2 : k.charge >= 1.75 ? 1 : k.charge >= 0.75 ? 0 : -1; if (T >= 0) { f.add(P.SPARK, x, v.y + 0.18, z, -c * 5 - s * sd * (2 + Math.random() * 4), 2 + Math.random() * 4, -s * 5 + c * sd * (2 + Math.random() * 4), 0.34 + T * 0.06, 0.28 + Math.random() * 0.2, TIER[T], { g: 16 }); } else if (Math.random() < 0.6) f.add(P.PUFF, x, v.y + 0.25, z, -c * 2, 0.8, -s * 2, 0.24, 0.45, this.dust(k), { grow: 1.3, a: 0.75 }); }
        else if (dirt && k.ground && k.v > 9 && Math.random() < 0.4) f.add(P.PUFF, x, v.y + 0.2, z, -c * 2, 1, -s * 2, 0.26, 0.5, this.dust(k), { grow: 1.4, a: 0.7 });
        if (water && k.ground && k.v > 5 && Math.random() < 0.65) f.add(P.DROP, x, v.y + 0.2, z, -c * 2 - s * sd * 4, 2 + Math.random() * 3.5, -s * 2 + c * sd * 4, 0.13 + Math.random() * 0.12, 0.45, [0.85, 0.97, 1], { g: 12 }); }
      if (!go) return; if (k.mode === 'rail') f.burst(2, P.SPARK, v.x - c * 0.6, v.y + 0.05, v.z - s * 0.6, 4, 3, 0.4, 0.35, [[1, 0.8, 0.3], [1, 1, 0.8]], { g: 13, vx: -c * 4, vz: -s * 4 }); if (k.hat > 0) f.add(P.STAR, v.x, v.y + 0.8, v.z, (Math.random() - 0.5) * 4, 2, (Math.random() - 0.5) * 4, 0.24, 0.6, BITS[Math.random() * 6 | 0]); if (k.boostT > 0 && Math.random() < 0.7) f.add(P.PUFF, v.x - c * 1.9, v.y + 0.6, v.z - s * 1.9, -c * 3, 1, -s * 3, 0.22, 0.4, [1, 0.94, 0.85], { grow: 2, a: 0.6 }); if (k.mode === 'wall') f.add(P.SPARK, v.x, v.y, v.z, -c * 5, 1, -s * 5, 0.3, 0.25, [0.5, 0.8, 1]);
      if (k.draft > 0.4 && k.human >= 0) f.add(P.SPARK, v.x + (Math.random() - 0.5) * 3 + c * 3, v.y + 0.4 + Math.random() * 1.5, v.z + (Math.random() - 0.5) * 3 + s * 3, -c * 16, 0, -s * 16, 0.32, 0.3, [0.8, 0.95, 1], { drag: 0, a: 0.5 });
    });
    if (go) { const t = this.R.tick / 60; for (const p of this.R.T.vents) if (this.nearest(p.x, p.z) < 80) { const u = (t + p.phase) % p.period; if (u < 1.3) for (let i = 0; i < 2; i++) f.add(P.PUFF, p.x + (Math.random() - 0.5) * 2, p.y + 0.2, p.z + (Math.random() - 0.5) * 2, 0, 9 + Math.random() * 4, 0, 0.5, 0.75, [1, 1, 1], { grow: 1.6, a: 0.8 }); else if (u > p.period - 0.7) f.add(P.PUFF, p.x + (Math.random() - 0.5) * 2, p.y + 0.2, p.z + (Math.random() - 0.5) * 2, 0, 1.5, 0, 0.2, 0.5, [1, 1, 1], { grow: 0.5, a: 0.5 }); }
      for (const p of this.W.pieces) if (p.down && p.burst === 0) { p.burst = 1; for (let i = 0; i < p.r.n; i += 3) for (const sd of [-1, 1]) if (this.nearest(p.r.x[i], p.r.z[i]) < 90) f.burst(2, P.PUFF, p.r.x[i] + p.r.rx[i] * sd * p.r.half[i], p.r.y[i], p.r.z[i] + p.r.rz[i] * sd * p.r.half[i], 5, 1, 0.8, 0.9, [[1, 0.95, 0.85]], { grow: 2 }); this.cams?.forEach((q) => q.kick(0.5)); } }
    if (this.R.T.main.theme.includes(2) && Math.random() < dt * 22) { const c = this.cams?.[0]?.c; if (c && this.themeQ > 1.6 && this.themeQ < 2.5) f.add(P.BIT, c.position.x + (Math.random() - 0.5) * 40, c.position.y + 6 + Math.random() * 8, c.position.z + (Math.random() - 0.5) * 40, 2, -1.2, 1, 0.14, 4, [[0.9, 0.5, 0.12], [0.6, 0.65, 0.2], [0.85, 0.3, 0.12]][Math.random() * 3 | 0], { drag: 0, rv: 0.25 }); }
  }
  update(a, dt, t) {
    this.t = t; U.uTime.value = t; const R = this.R; this.W.update(R, dt);
    const lead = this.focus ?? R.karts[0]; if (!R.T.closed) { const q = this.W.themeAt(lead.s); if (Math.abs(q - this.themeQ) > 0.004) this.sky.set(this.scene, this.themeQ = q); }
    const cam = this.cams?.length === 1 ? this.cams[0].c.position : null; R.karts.forEach((k, i) => this.karts[i].update(k, this.prev[i], a, dt, t, cam ?? (this.cams?.length ? this.nearCam(k) : null), R, this.q.lod && k.human < 0 ? 'far' : ''));
    this.things.update(R, t, dt, this.karts); this.trails(dt); this.fx.update(dt); this.cheerCrowd(t); this.sky.tick(t); const L = this.sky.light; this.fx.m.uniforms.uLit.value.set(L.sun).multiplyScalar(0.55).lerp(new THREE.Color(L.horizon), 0.5).multiplyScalar(this.themeQ > 2.5 ? 0.6 : 1); this.flash = Math.max(0, (this.flash ?? 0) - dt * 2);
  }
  nearCam(k) { let b = this.cams[0].c.position, d = 1e9; for (const c of this.cams) { const e = Math.hypot(c.c.position.x - k.x, c.c.position.z - k.z); if (e < d) { d = e; b = c.c.position; } } return b; }
  draw(post, cam, vp, n, o = {}) {
    const L = this.sky.light, d = cam.getWorldDirection(new THREE.Vector3()), l = Math.hypot(d.x, d.z) || 1; this.sky.follow(o.at?.x ?? cam.position.x, o.at?.y ?? cam.position.y, o.at?.z ?? cam.position.z, d.x / l * (o.reach ?? 1), d.z / l * (o.reach ?? 1));
    post.render(this.scene, cam, { t: this.t, exposure: L.exposure, grade: L.grade, bloom: 0.22 + 0.2 * Math.max(0, this.themeQ - 2), flash: this.flash, ...o }, vp, n);
  }
  dispose() { this.W.dispose(); this.sky.dispose(); this.things.dispose(); this.karts.forEach((k) => k.remove()); this.scene.traverse((m) => { if (m.isInstancedMesh) m.dispose(); }); this.scene.clear(); }
}
