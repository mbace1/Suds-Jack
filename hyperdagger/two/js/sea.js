// two/sea.js — Season 2's ground and its danger: an island the sea eats, and the waves
// that cross it. Rules only, no DOM and no GPU. The island is one small picture of bytes:
// how far each point is from the edge of each terrace, and how deep it has been chipped.
// The shader reads the SAME bytes, and its copy of the wave (SEA_GLSL, at the end) sits
// next to the one the rules use, so a change to one is a change you can see in the other.
import { V3, sub, clamp, mad, facing } from './vec.js';
import { T } from './tune.js';

export const LAND = { n: 256, span: 48, reach: 5, top: [0.45, 1.05, 1.65], half: [16.5, 11.5, 6.8], round: [2.4, 1.0, 0.6], bed: -1.6, crumb: 0.6, edge: 0.15, notch: 1.2, bowl: 0.42, keep: 4.7 };
export const MAXC = 4, MAXH = 3;

/** sea, land: how tall over deep water and over stone. clear: the part of that your feet must be over (the rest is spray).
 *  hits: shots that open a door. */
export const WAVE = {
  swell: { sea: 1.7, land: 1.05, speed: 10.5, lean: 0.34, back: 2.4, start: 66, hits: 0, door: 0, gems: 0, bite: 1, clear: .80 },
  wall: { sea: 4.3, land: 2.35, speed: 8.8, lean: 0.40, back: 3.4, start: 62, hits: 24, door: 1.12, gems: 4, bite: 1.5, clear: .78 },
  great: { sea: 10, land: 2.62, speed: 13.5, lean: 0.42, back: 6.5, start: 165, hits: 46, door: 1.4, gems: 12, bite: 3.2, clear: .70 },
};
/** shed: how much lower a wave is on the top step. */
export const SEA = { shed: 0.18, reach: 11, cone: 0.42, close: 0.55, part: 2.5, throwUp: 8.5, wade: 0.45, bite: 0.33, deep: 0.5, stair: 0.72, edge: 21 };

const { n: N, span: SPAN, reach: REACH, top: TOP, bed: BED } = LAND, CELL = SPAN / N, U = 2 * REACH / 255;
const step01 = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hash = (i, j, k) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const noise = (x, y, k) => { const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return (hash(i, j, k) * (1 - a) + hash(i + 1, j, k) * a) * (1 - b) + (hash(i, j + 1, k) * (1 - a) + hash(i + 1, j + 1, k) * a) * b; };
const box = (x, z, h, r) => { const a = Math.abs(x) - h + r, b = Math.abs(z) - h + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r; };
const enc = d => clamp(Math.round((d / REACH * 0.5 + 0.5) * 255), 0, 255);

// ------------------------------------------------------------ the island
/** The shape at 0:00, made once: three stepped terraces, square to the sun, the lowest worn by the sea. */
let WHOLE = null, SOFT = null;
function shape() {
  WHOLE = new Uint8Array(N * N * 4); SOFT = new Float32Array(N * N);
  for (let j = 0, q = 0; j < N; j++) for (let i = 0; i < N; i++, q++) {
    const x = (i + .5) * CELL - SPAN / 2, z = (j + .5) * CELL - SPAN / 2, a = noise(x * .17 + 40, z * .17 + 40, 1) * 2 - 1, b = noise(x * .8 + 40, z * .8 + 40, 2) * 2 - 1, c = Math.max(0, noise(x * .45 + 20, z * .45 + 20, 3) - .62);
    const d0 = box(x, z, LAND.half[0], LAND.round[0]) + a * 1.3 + b * .30, d1 = Math.max(box(x, z, LAND.half[1], LAND.round[1]) + c * 2.6, d0 + .5), d2 = Math.max(box(x, z, LAND.half[2], LAND.round[2]) + c * .8, d1 + .5);
    WHOLE[q * 4] = enc(d0); WHOLE[q * 4 + 1] = enc(d1); WHOLE[q * 4 + 2] = enc(d2); SOFT[q] = .25 + 1.5 * (.65 * noise(x * .22 + 9, z * .22 + 9, 4) + .35 * noise(x * .9, z * .9, 5));
  }
}

export class Island {
  constructor() { if (!WHOLE) shape(); this.data = WHOLE.slice(); this.bare = WHOLE.slice(); this.o = [0, 0, 0, 0]; this.reset(); }
  reset() { this.data.set(WHOLE); this.bare.set(WHOLE); this.jobs = []; this.dirty = [0, N - 1]; this.version = (this.version || 0) + 1; }
  _mark(a, b) { const d = this.dirty; this.dirty = d ? [Math.min(d[0], a), Math.max(d[1], b)] : [a, b]; }

  /** Distance to the edge of each terrace (negative: on it), and how deep it is chipped here. */
  at(x, z) {
    const u = clamp((x + SPAN / 2) / CELL - .5, 0, N - 1.001), v = clamp((z + SPAN / 2) / CELL - .5, 0, N - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, q = (j * N + i) * 4, d = this.data, o = this.o;
    for (let k = 0; k < 4; k++) { const s = d[q + k] + (d[q + 4 + k] - d[q + k]) * a, t = d[q + N * 4 + k] + (d[q + N * 4 + 4 + k] - d[q + N * 4 + k]) * a, w = s + (t - s) * b; o[k] = k < 3 ? w * U - REACH : w / 255 * LAND.crumb; }
    return o;
  }
  /** The ground under a foot. Every point has one height, so there is nothing to fall through or get stuck in. */
  floor(x, z, edge = LAND.edge) { const o = this.at(x, z); for (let k = 2; k >= 0; k--) if (o[k] < edge) return TOP[k] - o[3]; return Math.max(BED, TOP[0] - (o[0] - edge) * 1.2); }
  /** The same ground without its hard steps: what a wave climbs. */
  slope(o = this.o) { const e = k => 1 - step01(-.9, .9, o[k]); return BED + (TOP[0] - BED) * e(0) + (TOP[1] - TOP[0]) * e(1) + (TOP[2] - TOP[1]) * e(2); }

  /** Which way the nearest edge of terrace k is, going outwards. */
  out(x, z, k) { const h = .3, a = this.at(x + h, z)[k] - this.at(x - h, z)[k], b = this.at(x, z + h)[k] - this.at(x, z - h)[k], l = Math.hypot(a, b); if (l > .02) return { x: a / l, z: b / l }; const r = Math.hypot(x, z) || 1; return { x: x / r, z: z / r }; }

  _around(x, z, r, f) { const g = v => (v + SPAN / 2) / CELL - .5, i0 = Math.max(0, Math.floor(g(x - r))), i1 = Math.min(N - 1, Math.ceil(g(x + r))), j0 = Math.max(0, Math.floor(g(z - r))), j1 = Math.min(N - 1, Math.ceil(g(z + r))); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f((j * N + i) * 4, Math.hypot((i + .5) * CELL - SPAN / 2 - x, (j + .5) * CELL - SPAN / 2 - z)); this._mark(j0, j1); }
  /** A shot on stone: a bowl in a flat, a notch in the edge of a step. Never deeper than one step and a bowl. */
  carve(x, y, z) {
    const o = this.at(x, z), D = this.data, B = this.bare; let k = -1; for (let i = 0; i < 3; i++) if (Math.abs(o[i]) < .35 && y < TOP[i] - .1 && y > (i ? TOP[i - 1] : BED) - .1) k = i;
    if (k >= 0) { const lim = LAND.notch / U; this._around(x, z, .9, (q, d) => { const v = Math.min(B[q + k] + lim, enc(.34 - d)); if (v > D[q + k]) { D[q + k] = v; for (let i = k + 1; i < 3; i++) if (D[q + i] < v) D[q + i] = v; } }); return 'edge'; }
    this._around(x, z, .55, (q, d) => { const w = 1 - (d / .55) ** 2; if (w > 0) D[q + 3] = Math.min(LAND.bowl / LAND.crumb * 255, D[q + 3] + 26 * w); }); return 'flat';
  }
  /** The sea takes a bite out of terrace k, most on the side the wave came from. Spread over a few steps. */
  bite(dir, size, k) { this.jobs.push({ x: dir.x, z: dir.z, size, k, row: 0 }); }
  work(rows = 20) {
    const w = this.jobs[0]; if (!w) return; const D = this.data, B = this.bare, a = w.row, b = Math.min(N, a + rows), k = w.k;
    for (let j = a; j < b; j++) for (let i = 0, q = (j * N) * 4; i < N; i++, q += 4) {
      if (B[q + k] < 1) continue; const x = (i + .5) * CELL - SPAN / 2, z = (j + .5) * CELL - SPAN / 2, r = Math.hypot(x, z) || 1, face = .45 + .75 * Math.max(0, -(x * w.x + z * w.z) / r); let add = w.size * SOFT[q >> 2] * face / U;
      const last = k === 2 ? enc(box(x, z, LAND.keep, 1.2)) : 255, was = B[q + k], now = Math.max(was, Math.min(last, 255, Math.floor(was + add + hash(i, j, w.size * 1000 | 0)))); if (now === was) continue;
      for (let c = k; c < 3; c++) { const top = c === 2 ? Math.max(B[q + 2], Math.min(now, enc(box(x, z, LAND.keep, 1.2)))) : Math.max(B[q + c], now); if (c > k && top <= B[q + c]) continue; D[q + c] = Math.max(D[q + c], top); B[q + c] = top; }
    }
    this._mark(a, b - 1); w.row = b; if (b >= N) { this.jobs.shift(); this.version++; }
  }
  /** Square metres of terrace still above the sea. */
  area(level) { let n = 0; const D = this.data; for (let q = 0; q < D.length; q += 4) for (let k = 2; k >= 0; k--) if (D[q + k] < 128) { if (TOP[k] > level + .02) n++; break; } return n * CELL * CELL; }
}

// ------------------------------------------------------------ the sea
export class Sea {
  constructor() { this.land = new Island(); this.whole = this.land.area(0); this.reset(); }
  reset() { this.land.reset(); this.level = 0; this.goal = 0; this.rate = .3; this.crests = []; this.count = 0; this.quiet = 0; this.drained = false; this.kept = 100; this.up = 1; this.base = 0; this.H = 0; this.s = 0; this.l = 0; }

  floor(x, z) { return this.land.floor(x, z); }
  /** The higher of stone and water. */
  top(x, z) { return Math.max(this.level, this.land.floor(x, z)); }
  /** The lowest terrace you can still stand on: shin deep is a place, waist deep is the sea. */
  shore() { for (let k = 0; k < 3; k++) if (TOP[k] > this.level - .5) return k; return 2; }

  // ---------------------------------------------------------- waves
  add(kind, side = 0, o = {}) {
    if (this.crests.length >= MAXC) return null; const K = WAVE[kind], a = side, d = { x: Math.sin(a), z: Math.cos(a) };   // side 0 comes out of the sun, at -z
    const c = { id: ++this.count, kind, K, d, front: -K.start - (o.late || 0) * K.speed, phase: (this.count * 2.399) % 6.283, holes: [], riders: o.riders || 0, side, ahead: true, met: false, done: false, foam: o.riders ? 1 : 0 }; this.crests.push(c); return c;
  }
  /** Out at sea a great wave stands far taller than the island could bear; it breaks down to size in the shallows. */
  tall(c) { const K = c.K, low = Math.min(K.sea, K.land * 1.9); return low + (K.sea - low) * step01(13, 42, -c.front); }
  /** Where a point is against a wave: s ahead of the front (negative: it has passed), l along it. Fills base and H. */
  read(c, x, z) {
    const d = c.d, s = this.s = x * d.x + z * d.z - c.front, l = this.l = -x * d.z + z * d.x, o = this.land.at(x, z), e1 = 1 - step01(-.9, .9, o[1]), e2 = 1 - step01(-.9, .9, o[2]), near = 1 - step01(-.2, 3, o[0]);
    this.base = Math.max(this.level, this.land.slope(o)); const tall = this.tall(c); let H = tall + (c.K.land * (1 - SEA.shed * (.4 * e1 + .6 * e2)) - tall) * near; const A = Math.abs(l);
    H *= this.up * (1 - .55 * step01(24, 70, A)) * (1 + .05 * Math.sin(l * .45 + c.phase)); for (const h of c.holes) if (h.gap) H *= step01(h.r * .65, h.r * 1.15, Math.abs(l - h.l)); this.H = H; return s;
  }
  /** Signed distance to the water of a wave, by the same sums as the shader. */
  body(c, x, y, z) {
    const s = this.read(c, x, z), H = Math.max(this.H, .02), v = (y - this.base) / H, w = clamp(v, 0, 1), lean = c.K.lean * H, face = s - lean * w * w, cap = s < 0 ? Math.exp(-s * s / (c.K.back * c.K.back)) : 1 - .22 * (s / lean) * (s / lean); let d = Math.max(face * .75, (v - cap) * H * .7);
    for (const h of c.holes) if (!h.gap) { const q = h.r - Math.hypot(this.l - h.l, y - (this.base + h.v * H)); d = Math.max(d, h.open ? q : Math.min(q, s + this.dent(c, h))); } return d;
  }
  /** Until it breaks through, a hole is a dent: this deep behind the front. */
  dent(c, h) { return h.n / c.K.hits * c.K.back * 0.75; }
  /** The first thing a shot meets here: stone, a wave, or the flat sea. Null when it flies on. */
  hit(p, d, far) {
    for (let t = 0; t < far; t += .16) {
      const x = p.x + d.x * t, y = p.y + d.y * t, z = p.z + d.z * t;
      for (const c of this.crests) { const s = x * c.d.x + z * c.d.z - c.front; if (s < c.K.lean * c.K.sea + .1 && s > -c.K.back * 1.8 && this.body(c, x, y, z) < 0) return { t, type: 'water', c, l: this.l, v: (y - this.base) / Math.max(this.H, .1) }; }
      if (y < 1.7) { if (y < this.level) return { t, type: 'drip' }; const o = this.land.at(x, z); let g = BED; for (let k = 2; k >= 0; k--) if (o[k] < 0) { g = TOP[k] - o[3]; break; } if (y < g) return { t, type: 'stone' }; }
    }
    return null;
  }
  /** Where the eye's ray ends, for aiming. */
  look(e, d, far) { for (let t = 1; t < far; t += .45) { const h = this.hit(mad(e, d, t), d, .05); if (h) return t; } return far; }

  /** A shot goes into a wave. Enough of them in one place and you can see through it. */
  pour(sim, c, l, v) {
    const K = c.K; if (!K.hits) return; let h = c.holes.find(h => !h.gap && Math.hypot(l - h.l, (v - h.v) * K.land) < h.r + .8); if (h?.open) return;
    if (!h) { const n = c.holes.filter(h => !h.gap); if (n.length >= MAXH - 1) c.holes.splice(c.holes.indexOf(n.find(h => !h.open) || n[0]), 1); h = { l, v, r: .16, n: 0, open: false, t: 0 }; c.holes.push(h); }
    h.n++; h.t = 0; const k = 1 / Math.min(h.n + 1, 10); h.l += (l - h.l) * k; h.v += (clamp(v, .42, .60) - h.v) * k; h.r = Math.sqrt(h.r * h.r + K.door * K.door / K.hits);
    if (h.r >= K.door) { h.open = true; h.r = K.door * 1.06; h.v = clamp(h.v, .47, .56); sim.stats.opened++; sim.gain(.1); sim.emit('open', { p: this.door(c, h), q: this.door(c, h, -K.back), d: V3(-c.d.x, 0, -c.d.z), kind: 'wave' }); }
  }
  /** The middle of a door in the world; s along the wave's own way. */
  door(c, h, s = .3) { const d = c.d, a = c.front + s, x = d.x * a - d.z * h.l, z = d.z * a + d.x * h.l; this.read(c, x, z); return V3(x, this.base + h.v * this.H, z); }
  /** An open door in front of you, near enough to dash at. */
  way(e, look, best) {
    for (const c of this.crests) for (const h of c.holes) if (h.open) { const s = e.x * c.d.x + e.z * c.d.z - c.front; if (s < .2 || s > SEA.reach) continue; const a = this.door(c, h), x = a.x - e.x, y = a.y - e.y, z = a.z - e.z, L = Math.hypot(x, y, z) || .01, ang = L < 2 ? .1 : Math.acos(clamp((x * look.x + y * look.y + z * look.z) / L, -1, 1)); if (ang < SEA.cone && ang < best.score) { best.score = ang; best.way = { c, h, a }; } }
    return best;
  }
  /** A slam parts the water in front of you, down to the ground. */
  part(sim, p, power) { let n = 0; for (const c of this.crests) { const s = p.x * c.d.x + p.z * c.d.z - c.front; if (s < -.5 || s > 10) continue; const l = -p.x * c.d.z + p.z * c.d.x; if (c.holes.length >= MAXH) c.holes.shift(); c.holes.push({ l, v: 0, r: SEA.part * power, gap: true, open: false, t: 0 }); n++; } if (n) { sim.stats.parted += n; sim.gain(.12); sim.emit('part', { p: { ...p }, n }); } }

  step(sim, dt) {
    const p = sim.p, L = this.land; this.level += clamp(this.goal - this.level, -dt * this.rate, dt * this.rate); L.work(); this.quiet += dt;
    for (const c of this.crests) {
      const from = c.front; c.front += c.K.speed * dt; const D = c.d;
      for (const h of c.holes) { h.t += dt; if (!h.open && !h.gap && h.t > .5) h.r -= SEA.close * dt; if (h.gap && h.t > 1.2) h.r -= dt * 1.4; } c.holes = c.holes.filter(h => h.r > .1);
      const s = this.read(c, p.feet.x, p.feet.z); if (s > .05) c.ahead = true; else if (c.ahead) { c.ahead = false; this._pass(sim, c); }
      // what floats low is thrown up as the water goes under it
      for (const k of sim.skulls) { if (k.ride || k.stun > 0) continue; const a = k.p.x * D.x + k.p.z * D.z; if (a > from && a <= c.front + .4) { this.read(c, k.p.x, k.p.z); if (k.p.y < this.base + this.H * .9 && !c.holes.some(h => !h.gap && Math.abs(this.l - h.l) < h.r)) sim.toss(k, V3(D.x * 5, SEA.throwUp, D.z * 5), 1.4); } }
      if (!c.bit && c.front > -4) { c.bit = true; this.wear(c.kind, c.side); sim.emit('ashore', { p: V3(D.x * -12, 0, D.z * -12), kind: c.kind }); }
      if (c.front > 34) c.done = true;
    }
    if (this.crests.some(c => c.done)) this.crests = this.crests.filter(c => !c.done);
  }
  /** The front reaches you. This moment is the whole question; the back of a wave is only wet. */
  _pass(sim, c) {
    const p = sim.p, f = p.feet; this.read(c, f.x, f.z); const { base, H, l } = this, need = base + H * c.K.clear; if (p.thread) return;
    const by = c.holes.find(h => Math.abs(l - h.l) < h.r * (h.gap ? .8 : .72) && (h.gap || (h.open && f.y < base + h.v * H + h.r - 1.2)));
    const how = f.y >= need ? 'over' : by ? (by.gap ? 'parted' : 'door') : H < .35 ? 'dry' : 'hit';
    if (how === 'hit') { if (p.mercy <= 0) { sim._hurt(V3(f.x - c.d.x, 0, f.z - c.d.z), c.kind === 'great' ? 'great wave' : 'wave', c.d); } return; }
    if (how === 'dry') return; if (how === 'door') { this.paid(sim, c, V3(-c.d.x, 0, -c.d.z)); return; } sim.stats.waves++; p.dashCd = 0; sim.gain(how === 'over' && c.kind !== 'swell' ? .16 : .10); sim.emit('clear', { how, kind: c.kind, p: { ...f }, d: c.d, high: f.y - base });
  }
  // ---------------------------------------------------------- what the rules ask of the sea
  /** A line of the script. True when it was the sea's own business. */
  call(sim, kind, o) {
    if (kind === 'tide') { this.goal = o.to; this.rate = o.rate; sim.emit('tide', { to: o.to, up: o.to > this.level, say: o.say }); return true; }
    if (!WAVE[kind]) return false; const c = this.add(kind, o.side, o); if (!c) return true; sim.emit('wave', { kind, side: o.side, p: V3(-c.d.x * 24, 3, -c.d.z * 24), c });
    for (let i = 0; i < c.riders; i++) { const s = sim.skullAt(V3(0, 0, 0)); if (s) s.ride = { c, l: (i - (c.riders - 1) / 2) * 3.4 + (sim.rnd() - .5) * 1.4, off: 5 + sim.rnd() * 6 }; } return true;
  }
  /** Where a skull rises: out of the sea, never out of the stone. */
  place(sim, { ahead, early, camp, base, i, n, j, k }) {
    const a = camp ? ahead + Math.PI + (i - (n - 1) / 2) * .5 : early ? ahead + (i - (n - 1) / 2) * .24 + j * .16 : base + (i - (n - 1) / 2) * .3, R = sim.S.ring - (early ? 1.5 : 0) + k * 2.5; return V3(Math.sin(a) * R, Math.max(this.level, BED) + .2, Math.cos(a) * R);
  }
  /** A skull on the foam. It lets go when the wave has brought it close. */
  carry(sim, s) {
    const { c, l, off } = s.ride, d = c.d, a = c.front + .1, e = sim.eye, x = d.x * a - d.z * l, z = d.z * a + d.x * l; this.read(c, x, z); s.p = V3(x, this.base + this.H + .45 + .12 * Math.sin(s.t * 5), z); s.v = V3(d.x * 14, 5.5, d.z * 14); s.m = facing(sub(e, s.p), Math.sin(s.t * 3) * .25); s.jaw = .5;
    if (e.x * d.x + e.z * d.z - c.front < off || c.done) { s.ride = null; s.born = .4; sim.emit('leap', { p: { ...s.p } }); }
  }
  /** A gem on the water comes back to the shore by itself. */
  drift(g, r, dt) { if (r > 4 && this.level - this.land.floor(g.p.x, g.p.z) > SEA.deep) { g.p.x -= g.p.x / r * 4 * dt; g.p.z -= g.p.z / r * 4 * dt; } }
  /** A shot met something that is not alive. */
  shot(sim, h, o) {
    const p = { ...o.p }, d = o.d; if (h.type === 'drip') { sim.emit('drip', { p, d }); return; }
    if (h.type === 'water') { this.pour(sim, h.c, h.l, h.v); sim.emit('drip', { p, d, wave: true }); return; }
    this.land.carve(p.x + d.x * .05, p.y, p.z + d.z * .05); sim.emit('chip', { p, d });
  }
  /** Into an open door: a straight line that starts at the eye and ends behind the water. */
  enter(sim, { c, h }) {
    const p = sim.p, e = sim.eye, d = c.d, v = T.thread.speed, s = e.x * d.x + e.z * d.z - c.front, meet = Math.max(0, s) / (v + c.K.speed), at = q => { const a = this.door(c, h, q); return V3(a.x + d.x * c.K.speed * meet, Math.max(a.y, .3), a.z + d.z * c.K.speed * meet); };
    const a = at(.2), b = at(-c.K.back * 1.2); let out = at(-c.K.back * 1.2 - 2.4); for (let i = 0; i < 24 && this.level - this.land.floor(out.x, out.z) > SEA.deep * .8; i++) { const r = Math.hypot(out.x, out.z); out.x -= out.x / r * .5; out.z -= out.z / r * .5; }
    c.ahead = false; p.thread = { path: [e, a, b, V3(out.x, Math.max(out.y, this.top(out.x, out.z) + 1.5), out.z)], i: 0, c, ax: V3(-d.x, 0, -d.z), speed: v, out: 7 }; sim.emit('enter', { d: p.thread.ax, kind: 'wave' });
  }
  /** Through the water: it pays more than going over, and gives one hit back. */
  paid(sim, c, d) { const K = c.K, p = sim.p; sim.stats.doors++; sim.stats.waves++; sim.stats.holes++; sim.gain(.3); sim.hitStop = .12; sim._drop(V3(p.feet.x + d.x, p.feet.y + 1.2, p.feet.z + d.z), K.gems, d, 4); sim._heal1(); sim.emit('clear', { how: 'door', kind: c.kind, p: { ...p.feet }, d: c.d }); }
  /** What a wave does to the shore when nobody was there to see it, for practice. */
  wear(kind, side) { const k = this.shore(); this.land.bite({ x: Math.sin(side), z: Math.cos(side) }, SEA.bite * WAVE[kind].bite * (k === 2 ? .5 : 1), k); }
  /** The end of the season: every wave sinks where it stands. */
  calm(dt) { this.up = Math.max(0, this.up - dt * 3.5); }
  /** What the shader needs: four numbers for each wave, three times, and its holes. */
  pack(crest, hole) {
    crest.fill(0); hole.fill(0); this.crests.forEach((c, i) => { crest.set([c.d.x, c.d.z, c.front, this.tall(c) * this.up, c.K.land * this.up, c.K.lean, c.K.back, c.phase, 1, c.foam, c.K.door ? 1 : 0, c.kind === 'great' ? 1 : 0], i * 12); c.holes.slice(0, MAXH).forEach((h, j) => hole.set([h.l, h.v, h.gap ? -h.r : h.r, h.gap ? 0 : h.open ? 10 + Math.min(1, h.t * 4) : this.dent(c, h)], (i * MAXH + j) * 4)); });
  }
}

// ------------------------------------------------------------ the same thing for the picture
const f = x => Number.isInteger(x) ? x + '.' : String(x);
export const SEA_GLSL = `
uniform sampler2D tLand;uniform vec4 uSea;uniform vec4 uCrest[${MAXC * 3}];uniform vec4 uHole[${MAXC * MAXH}];
#define LEVEL uSea.x
#define BED ${f(BED)}
#define T0 ${f(TOP[0])}
#define T1 ${f(TOP[1])}
#define T2 ${f(TOP[2])}
vec4 land(vec2 p){vec4 t=textureLod(tLand,p/${f(SPAN)}+.5,0.);return vec4((t.rgb*2.-1.)*${f(REACH)},t.a*${f(LAND.crumb)});}
float slope(vec4 o){vec3 e=1.-smoothstep(vec3(-.9),vec3(.9),o.xyz);return BED+(T0-BED)*e.x+(T1-T0)*e.y+(T2-T1)*e.z;}
float floorAt(vec4 o){return o.z<0.?T2-o.w:o.y<0.?T1-o.w:o.x<0.?T0-o.w:BED;}
/** x: ahead of the front, y: along it, z: what it stands on, w: how tall it is here. */
vec4 crest(int i,vec2 p,vec4 o){vec4 A=uCrest[i*3],B=uCrest[i*3+1];float s=dot(p,A.xy)-A.z,l=dot(p,vec2(-A.y,A.x)),e1=1.-smoothstep(-.9,.9,o.y),e2=1.-smoothstep(-.9,.9,o.z),near=1.-smoothstep(-.2,3.,o.x);
 float H=mix(A.w,B.x*(1.-${f(SEA.shed)}*(.4*e1+.6*e2)),near);H*=(1.-.55*smoothstep(24.,70.,abs(l)))*(1.+.05*sin(l*.45+B.w));
 for(int j=0;j<${MAXH};j++){float g=-uHole[i*${MAXH}+j].z;if(g>0.)H*=smoothstep(g*.65,g*1.15,abs(l-uHole[i*${MAXH}+j].x));}return vec4(s,l,max(LEVEL,slope(o)),H);}
float water(int i,vec3 p,vec4 c){vec4 B=uCrest[i*3+1];float H=max(c.w,.02),v=(p.y-c.z)/H,w=clamp(v,0.,1.),lean=B.y*H,face=c.x-lean*w*w,cap=c.x<0.?exp(-c.x*c.x/(B.z*B.z)):1.-.22*(c.x/lean)*(c.x/lean);
 float d=max(face*.75,(v-cap)*H*.7);for(int j=0;j<${MAXH};j++){vec4 h=uHole[i*${MAXH}+j];if(h.z>0.){float q=h.z-length(vec2(c.y-h.x,p.y-(c.z+h.y*H)));d=max(d,h.w>9.?q:min(q,c.x+h.w));}}return d;}
`;
