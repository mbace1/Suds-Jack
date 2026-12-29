// two/render.js — draws a Sim. Raw WebGL2: one pass that marches the world, one for
// sparks and broken bone, then the lens. It reads the simulation and never changes it.
import { MAXB, ROWB, TILE, FULL_VS, WORLD_FS, SPARK_VS, SPARK_FS, SHARD_VS, SHARD_FS, DOWN_FS, UP_FS, RAYS_FS, SOFT_FS, FILM_FS } from './shaders.js';
import { SEA_FS, LAND_HALF } from './shaders2.js';
import { ROAD_FS, SCRAP_FS, LOT, MAXG, MAXH3, MAXD } from './shaders3.js';
import { hour } from './sky3.js';
import { LAND, MAXC, MAXH } from './sea.js';
import { STEEL, PLATES } from './steel.js';
import { KINDS, DISC, T, S1, HANDS } from './sim.js';

const SUN = (() => { const l = Math.hypot(0.10, 0.27, 1); return [0.10 / l, 0.27 / l, -1 / l]; })();
export const MAX_SPARK = 1400, MAX_SHARD = 300;
/** Every body a shader can be asked to draw; the number is its place in this list. Trucks come after the beasts. */
const WHO = [...KINDS, ...PLATES, ...HANDS], shaderOf = s => s.road ? ROAD_FS : s.sea ? SEA_FS : WORLD_FS;
/** Find room for every copy of every sculpt: slabs along z, shelves in a slab. items: {k, n: [x, y, z]}. */
export function pack(items, max = 256) {
  let best = null; const list = [...items].sort((a, b) => b.n[2] - a.n[2] || b.n[1] - a.n[1]);
  for (const W of [128, 160, 192, 224, 256]) for (let H = 64; H <= max; H += 16) { const at = {}; let x = 0, y = 0, z = 0, shelf = 0, slab = 0, ok = true; for (const { k, n: [a, b, c] } of list) { if (a > W || b > H) { ok = false; break; } if (x + a > W) { x = 0; y += shelf; shelf = 0; } if (y + b > H) { x = y = shelf = 0; z += slab; slab = 0; } (at[k] ||= []).push([x, y, z]); x += a; shelf = Math.max(shelf, b); slab = Math.max(slab, c); } const D = z + slab; if (ok && D <= max && (!best || W * H * D < best.v)) best = { v: W * H * D, size: [W, H, D], at }; }
  if (!best) throw new Error('The sculpts do not fit in one picture.'); return best;
}

/** Tileable value noise, four layers in one picture. */
function noiseTex(n = 256) {
  const out = new Uint8Array(n * n * 4), h = (x, y, k) => { let v = Math.imul(x * 374761393 + y * 668265263 + k * 1274126177, 1103515245); v ^= v >>> 13; v = Math.imul(v, 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967295; };
  const val = (x, y, p, k) => { const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const g = (u, v) => h(((u % p) + p) % p, ((v % p) + p) % p, k); return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let c = 0; c < 4; c++) { let s = 0, a = 0.5, p = 6 + c; for (let o = 0; o < 5; o++) { s += a * val(x / n * p, y / n * p, p, c * 7 + o); a *= 0.5; p *= 2; } out[(y * n + x) * 4 + c] = Math.min(255, s * 264); }
  return out;
}
/** Cracks: the seams between irregular plates. r = seam, g = which plate. */
function crackTex(n = 512, cells = 7) {
  const out = new Uint8Array(n * n * 4), P = []; let s = 91; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < cells * cells; i++) P.push([r(), r(), r()]);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let u = x / n * cells, v = y / n * cells; u += 0.10 * Math.sin(v * Math.PI * 2 * 2 / cells * 3) ; v += 0.10 * Math.sin(x / n * Math.PI * 2 * 5); const i = Math.floor(u), j = Math.floor(v); let a = 9, b = 9, id = 0, ax = 0, ay = 0, bx = 0, by = 0;
    for (let q = -2; q <= 2; q++) for (let w = -2; w <= 2; w++) { const k = P[(((j + q) % cells + cells) % cells) * cells + ((i + w) % cells + cells) % cells], dx = i + w + k[0] - u, dy = j + q + k[1] - v, d = dx * dx + dy * dy; if (d < a) { b = a; bx = ax; by = ay; a = d; ax = dx; ay = dy; id = k[2]; } else if (d < b) { b = d; bx = dx; by = dy; } }
    const ex = bx - ax, ey = by - ay, l = Math.hypot(ex, ey) || 1, e = ((ax + bx) * ex + (ay + by) * ey) / 2 / l, q = (y * n + x) * 4; out[q] = 255 * Math.max(0, 1 - Math.max(0, e - 0.004) / 0.040); out[q + 1] = id * 255; out[q + 2] = Math.min(255, e * 420); out[q + 3] = 255;
  }
  return out;
}

export class Renderer {
  /** kinds: the sculpts that are loaded. season: whose world to build first; use() builds or takes out another. */
  constructor(canvas, kinds, season = S1) {
    const gl = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('This device has no WebGL 2.');
    this.canvas = canvas; this.kinds = kinds; this.half = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')); 
    if (!this.half) throw new Error('This browser cannot draw bright light (half-float targets). Try a newer one.');
    const info = gl.getExtension('WEBGL_debug_renderer_info'); this.gpu = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    this.vao = gl.createVertexArray(); this.P = {}; const mk = (n, v, f) => { this.P[n] = this._prog(v, f, n); };
    mk('spark', SPARK_VS, SPARK_FS); mk('shard', SHARD_VS, SHARD_FS); mk('down', FULL_VS, DOWN_FS); mk('up', FULL_VS, UP_FS); mk('rays', FULL_VS, RAYS_FS); mk('soft', FULL_VS, SOFT_FS); mk('film', FULL_VS, FILM_FS);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    this.noise = this._tex2(noiseTex(), 256); this.crack = this._tex2(crackTex(), 512);
    this._meshes(); this.w = 0; this.bodies = new Float32Array(MAXB * ROWB * 4); this.ubo = gl.createBuffer(); gl.bindBuffer(gl.UNIFORM_BUFFER, this.ubo); gl.bufferData(gl.UNIFORM_BUFFER, this.bodies.byteLength, gl.DYNAMIC_DRAW);
    gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, this.ubo);
    this.rows = TILE.x * TILE.y * 2 + TILE.floor * TILE.floor + MAXB; this.list = new Uint8Array(TILE.keep * this.rows); this.tList = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tList); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R8UI, TILE.keep, this.rows); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    this.cones = null; this.coneKey = ''; this.stats = { bodies: 0, longest: 0, dropped: 0 }; this.worlds = {}; this.use(season);
  }
  /** Wait until the picture is really there: the first one of a season is slow, and that belongs before the run. */
  settle() { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); }
  /** Start the other season's shader now; the driver works on it while you play. */
  warm(season) { if (!this.worlds[season.id]) (this.early ||= {})[season.id] ||= this._send2(FULL_VS, shaderOf(season)); }
  /** Each season has its own world shader and its own atlas, built the first time you choose it. */
  use(season) {
    let w = this.worlds[season.id]; if (!w) { const gl = this.gl, P = this._prog(FULL_VS, shaderOf(season), 'world', this.early?.[season.id]); gl.uniformBlockBinding(P.p, gl.getUniformBlockIndex(P.p, 'Bodies'), 0); w = this.worlds[season.id] = { P, season, half: season.sea ? LAND_HALF : DISC }; this._volumes(w); if (season.sea) this._land(w); if (season.road) { w.shard = this._prog(SHARD_VS, SCRAP_FS, 'scrap'); w.gate = new Float32Array(MAXG * 4); w.gap = new Float32Array(MAXH3 * 4); w.door = new Float32Array(MAXD * 4); w.mark = new Float32Array(12); w.mid = [0, 0]; } }
    this.world = w; this.seen = null; return w;
  }
  /** The island's own bytes, as a picture. */
  _land(w) { const gl = this.gl; w.tLand = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, w.tLand); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, LAND.n, LAND.n); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); w.crest = new Float32Array(MAXC * 12); w.hole = new Float32Array(MAXC * MAXH * 4); w.from = null; }
  _send2(v, f) { const gl = this.gl, p = gl.createProgram(), all = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].map(([t, s]) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); return o; }); gl.linkProgram(p); return { p, all }; }
  _prog(v, f, name, sent = this._send2(v, f)) {
    const gl = this.gl, { p, all } = sent; if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(name + ': ' + (all.map(o => gl.getShaderInfoLog(o)).filter(Boolean).join(' ') || gl.getProgramInfoLog(p)));
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const k = gl.getActiveUniform(p, i).name; u[k.replace('[0]', '')] = gl.getUniformLocation(p, k); } return { p, u };
  }
  _tex2(data, n) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, data); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); return t; }
  /** Every sculpt of a season in one 3D picture. The ones you can dig have a copy for each body that can be alive. */
  _volumes(w) {
    const gl = this.gl, K = this.kinds, n = k => T[k].slots, z = (k, i) => i * K[k].V.nz, at = {}; let size;
    if (w.season.road) { const all = []; for (const k of w.season.sculpts) for (let i = 0; i < (k === 'skull' ? 1 : n(k)); i++) all.push({ k, n: [K[k].V.nx, K[k].V.ny, K[k].V.nz] }); for (const k of PLATES) for (let i = 0; i < STEEL[k].slots; i++) all.push({ k, n: [K[k].V.nx, K[k].V.ny, K[k].V.nz] }); const b = pack(all); size = b.size; Object.assign(at, b.at); }
    else if (w.season.sea) { size = [88, 50, 168]; at.skull = [[0, 0, 0]]; at.dread = Array.from({ length: n('dread') }, (_, i) => [45, 0, z('dread', i)]); }
    else { size = [198, 88, 256]; // two columns: brutes with the skull behind them, and everything thin beside those
      at.brute = Array.from({ length: n('brute') }, (_, i) => [0, 0, z('brute', i)]); at.skull = [[0, 0, z('brute', n('brute'))]];
      at.squid = Array.from({ length: n('squid') }, (_, i) => [71 + (i & 1) * 33, 0, (i >> 1) * K.squid.V.nz]); const a = K.squid.V.nz * Math.ceil(n('squid') / 2);
      at.spider = Array.from({ length: n('spider') }, (_, i) => [71, (i & 1) * 40, a + (i >> 1) * K.spider.V.nz]); at.link = [[71, 40, a + K.spider.V.nz]]; at.maw = [[71, 0, a + K.spider.V.nz * 2]];
      at.palm = Array.from({ length: n('palm') }, (_, i) => [140, 0, i * K.palm.V.nz]); at.arm = [[140, 0, n('palm') * K.palm.V.nz]]; }
    const [W, H, D] = w.atlas = size; w.at = at; w.tSolid = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, w.tSolid); gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RGBA8, W, H, D);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, k, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const all = w.season.road ? [...w.season.sculpts, ...PLATES] : w.season.giant ? [...w.season.sculpts, ...HANDS] : w.season.sculpts, m4 = (w.season.road ? KINDS.length + PLATES.length : w.season.giant ? WHO.length : KINDS.length) * 4; w.k0 = new Float32Array(m4); w.k1 = new Float32Array(m4); w.k2 = new Float32Array(m4);
    for (const k of all) {
      const i = WHO.indexOf(k), { V, meta: m } = K[k]; for (const [x, y, z] of at[k]) { if (x + V.nx > W || y + V.ny > H || z + V.nz > D) throw new Error('No room for ' + k); this._send(w, k, V, [x, y, z], [0, 0, 0, V.nx - 1, V.ny - 1, V.nz - 1]); }
      w.k0.set([V.hx, V.hy, V.hz, V.cell], i * 4); w.k1.set([m.ext[0] / 2 + .03, m.ext[1] / 2 + (k === 'skull' ? .30 : .03), m.ext[2] / 2 + .05, V.cell * V.band], i * 4); const e = m.eyes?.[1]; if (e) w.k2.set([Math.abs(e[0]), e[1], e[2], m.eyeR || .2], i * 4);
    }
  }
  /** Send a box of cells: distance now, value, and the distance the sculpt had when it was whole. */
  _send(w_, kind, V, org, [x0, y0, z0, x1, y1, z1]) {
    const gl = this.gl, { V: base, val } = this.kinds[kind], w = x1 - x0 + 1, h = y1 - y0 + 1, d = z1 - z0 + 1, o = new Uint8Array(w * h * d * 4); let q = 0;
    for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) { let r = x0 + V.nx * (y + V.ny * z); for (let x = 0; x < w; x++, r++, q += 4) { o[q] = V.data[r]; o[q + 1] = val[r]; o[q + 2] = base.data[r]; } }
    gl.bindTexture(gl.TEXTURE_3D, w_.tSolid); gl.texSubImage3D(gl.TEXTURE_3D, 0, org[0] + x0, org[1] + y0, org[2] + z0, w, h, d, gl.RGBA, gl.UNSIGNED_BYTE, o);
  }
  /** Send what the last shots changed. A bite is a few kilobytes. */
  sync(sim) {
    let n = 0; const nth = {}; sim.slots.forEach((slot, i) => { slot.n = nth[slot.kind] = (nth[slot.kind] ?? -1) + 1; if (!slot.busy) return;
      if (this.seen?.[i] !== slot.V) { (this.seen ||= [])[i] = slot.V; slot.dirty = [0, 0, 0, slot.V.nx - 1, slot.V.ny - 1, slot.V.nz - 1]; }
      if (slot.dirty) { this._send(this.world, slot.kind, slot.V, this.world.at[slot.kind][slot.n], slot.dirty); slot.dirty = null; n++; } });
    const L = sim.sea?.land, w = this.world; if (L) { if (w.from !== L) { w.from = L; L.dirty = [0, LAND.n - 1]; } if (L.dirty) { const [a, b] = L.dirty, gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, w.tLand); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, a, LAND.n, b - a + 1, gl.RGBA, gl.UNSIGNED_BYTE, L.data.subarray(a * LAND.n * 4, (b + 1) * LAND.n * 4)); L.dirty = null; } } return n;
  }
  _meshes() {
    const gl = this.gl; this.sv = gl.createVertexArray(); this.sb = gl.createBuffer(); gl.bindVertexArray(this.sv); gl.bindBuffer(gl.ARRAY_BUFFER, this.sb); gl.bufferData(gl.ARRAY_BUFFER, MAX_SPARK * 48, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(i, 1); }
    // a splinter: a lopsided eight-sided stone
    const v = [[1, .1, .2], [-1, -.2, .1], [.1, 1, -.2], [-.2, -1, .2], [.2, .1, 1], [-.1, .2, -1]], f = [[0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4], [2, 0, 5], [1, 2, 5], [3, 1, 5], [0, 3, 5]], m = new Float32Array(f.flat().flatMap(i => v[i]));
    this.hv = gl.createVertexArray(); this.hb = gl.createBuffer(); const mb = gl.createBuffer(); gl.bindVertexArray(this.hv); gl.bindBuffer(gl.ARRAY_BUFFER, this.hb); gl.bufferData(gl.ARRAY_BUFFER, MAX_SHARD * 48, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(i, 1); }
    gl.bindBuffer(gl.ARRAY_BUFFER, mb); gl.bufferData(gl.ARRAY_BUFFER, m, gl.STATIC_DRAW); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 3, gl.FLOAT, false, 0, 0); this.hn = m.length / 3; gl.bindVertexArray(null);
  }
  _target(w, h, depth = false) {
    const gl = this.gl, mk = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
    const o = { w, h, t: mk(), f: gl.createFramebuffer() }; gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.t, 0);
    if (depth) { o.d = mk(); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, o.d, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
      o.g = gl.createFramebuffer(); o.z = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, o.z); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, o.g); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.t, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, o.z); }
    return o;
  }
  _free(o) { const gl = this.gl; if (!o) return; for (const t of [o.t, o.d]) if (t) gl.deleteTexture(t); for (const f of [o.f, o.g]) if (f) gl.deleteFramebuffer(f); if (o.z) gl.deleteRenderbuffer(o.z); }
  /** The world is drawn at one size and the film at another, so the first can follow the frame rate. */
  resize(outW, outH, scale) {
    const w = Math.max(160, Math.round(outW * scale / 8) * 8), h = Math.max(90, Math.round(outH * scale / 8) * 8); if (this.canvas.width !== outW || this.canvas.height !== outH) { this.canvas.width = outW; this.canvas.height = outH; }
    if (w === this.w && h === this.h) return; this.w = w; this.h = h; this._free(this.main); (this.chain || []).forEach(o => this._free(o)); this._free(this.rays); this._free(this.soft); this.main = this._target(w, h, true); this.chain = []; let a = w, b = h; for (let i = 0; i < 5; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.chain.push(this._target(a, b)); } this.rays = this._target(Math.max(2, w >> 2), Math.max(2, h >> 2)); this.soft = this._target(this.rays.w, this.rays.h);
  }

  _bodies(sim) {
    const e = sim.eye, L = this.L ||= [], K = this.kinds, d = this.bodies, still = this.world.at; L.length = 0;
    const add = (p, kind, m, s, hot, cut, x, slot) => { const r = K[kind].r * s * (kind === 'skull' ? 1.05 : 1), at = still[kind][slot === undefined ? 0 : sim.slots[slot].n]; L.push({ p, r, m, s, k: WHO.indexOf(kind), hot, cut, x, at, hue: 0, d: Math.hypot(p.x - e.x, p.y - e.y, p.z - e.z) - r }); };
    for (const s of sim.skulls) if (s.kind === 'dread') add(s.p, 'dread', s.m, s.s * Math.min(1, s.born * 4 + 0.1), s.hot, null, [0, 0.6, 1, Math.min(1, 1 - s.hp / T.dread.hp)], s.slot); else add(s.p, 'skull', s.m, s.s * Math.min(1, s.born * 4 + 0.1), s.hot, null, [s.jaw + (s.stun > 0 ? 0.4 : 0), 0, 1, 0]);
    for (const b of sim.bigs) add(b.p, b.kind, b.m, b.s, b.hot, null, [b.flare, b.hole ? 1 - (b.hole.k || 0) : 0, 1, Math.min(1, b.lost / K[b.kind].solid * 3)], b.slot);
    for (const b of sim.spiders) add(b.p, 'spider', b.m, b.s, b.hot, null, [0, 0, 1, Math.min(1, b.belly * 0.16 + (b.state === 'crouch' ? 0.6 : 0.1))], b.slot);
    for (const w of sim.worms) w.links.forEach((l, i) => add(l.p, l.kind, l.m, l.s, l.hot, null, [w.gape, 0, i, 0]));
    for (const q of sim.pieces) add(q.p, q.kind, q.m, q.s, 0, q.cut, [0, 0.6, Math.max(0, Math.min(1, q.life / 1.6)), 0.6], q.slot);
    if (sim.road) for (const b of sim.road.trucks) if (!b.gone) { add(b.p, b.kind, b.m, 1, b.glow, null, [b.heat, b.fail, b.wreck || b.hang ? 0 : (b.pads[0] + b.pads[1] + b.pads[2] + b.pads[3]) / 4 * (b === sim.road.guard ? 1.9 : 1), b.wreck ? 2 : b.open], b.slot); L[L.length - 1].hue = b.hue; }
    const g = sim.giant; if (g) { add(g.p, 'skull', g.m, g.s, g.hot, null, [g.jaw, g.flinch, 1, g.state === 'gasp' ? g.gape : 0]);
      // each forearm runs from the wrist down over the edge, into the dark it climbed out of
      for (const b of sim.bigs) if (b.kind === 'palm') { const m = b.m, r = 3.3 * b.s, w = [b.p.x - m[3] * r, b.p.y - m[4] * r, b.p.z - m[5] * r], h = g.side, q = [g.p.x + h.x * 13 * b.side, -5, g.p.z + h.z * 13 * b.side], v = [w[0] - q[0], w[1] - q[1], w[2] - q[2]], l = Math.hypot(...v) || 1, y = v.map(k => k / l), x = [m[0], m[1], m[2]], o = x[0] * y[0] + x[1] * y[1] + x[2] * y[2]; for (let i = 0; i < 3; i++) x[i] -= y[i] * o; const xl = Math.hypot(...x) || 1; for (let i = 0; i < 3; i++) x[i] /= xl; const z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; for (let i = 0, S = 1.35; i < 2 && (!i || l > 13.2 * S); i++) { const o = (6.6 + 13.0 * i) * S; add({ x: w[0] - y[0] * o, y: w[1] - y[1] * o, z: w[2] - y[2] * o }, 'arm', [...x, ...y, ...z], S, 0, null, [0, 0, 1, 0]); } } }
    L.sort((a, b) => a.d - b.d); const n = Math.min(L.length, MAXB); this.stats.bodies = L.length;
    for (let i = 0; i < n; i++) { const b = L[i], m = b.m, q = i * ROWB * 4, c = b.cut, x = b.x; d.set([b.p.x, b.p.y, b.p.z, b.r, m[0], m[1], m[2], b.s, m[3], m[4], m[5], b.k, m[6], m[7], m[8], b.hot, c ? c[0] : 0, c ? c[1] : 0, c ? c[2] : 0, c ? c[3] : 99, x[0], x[1], x[2], x[3], b.at[0], b.at[1], b.at[2], b.hue], q); }
    return n;
  }
  /** The cone each screen tile looks along. It only changes with the lens. */
  _cones(lens) {
    const key = [lens.aspect, lens.k, lens.lens].join(); if (key === this.coneKey) return; this.coneKey = key; const { x: X, y: Y } = TILE, o = this.cones = new Float32Array(X * Y * 5);
    const dir = (u, v) => { u *= lens.aspect; const r = Math.hypot(u, v); if (r < 1e-5) return [0, 0, -1]; const th = Math.atan(r * lens.k * lens.lens) / lens.lens; return [u / r * Math.sin(th), v / r * Math.sin(th), -Math.cos(th)]; };
    for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) { const c = dir((i + .5) / X * 2 - 1, (j + .5) / Y * 2 - 1); let a = 0; for (const [p, q] of [[0, 0], [1, 0], [0, 1], [1, 1], [.5, 0], [.5, 1], [0, .5], [1, .5]]) { const d = dir((i + p) / X * 2 - 1, (j + q) / Y * 2 - 1); a = Math.max(a, Math.acos(Math.min(1, c[0] * d[0] + c[1] * d[1] + c[2] * d[2]))); } o.set([c[0], c[1], c[2], a], (j * X + i) * 5); }
  }
  /** Which bodies each tile, floor square and body has to ask about. Sorted near to far, because the bodies are. */
  _lists(n, view, lens, sea, road, disc) {
    this._cones(lens); const { x: X, y: Y, floor: F, keep } = TILE, out = this.list, L = this.L, E = view.eye, c = view.cam, cone = this.cones, nT = X * Y; out.fill(255); let long = 0, drop = 0;
    const half = this.world.half, plane = sea ? sea.level : 0, G = sea ? this._ground(sea, half, F) : disc ? this._ground(disc, half, F) : null, x0 = road ? -LOT.x : -half, z0 = road ? this.world.mid[1] : -half, cell = (road ? LOT.x * 2 : half * 2) / F, deep = road ? (LOT.back + LOT.ahead) / F : cell; const fill = this.fill ||= new Uint8Array(this.rows); fill.fill(0); const put = (row, i) => { const k = fill[row]; if (k >= keep) { drop++; return; } out[row * keep + k] = i; fill[row] = k + 1; if (k >= long) long = k + 1; };
    for (let i = 0; i < n; i++) {
      const b = L[i], vx = b.p.x - E.x, vz = b.p.z - E.z;
      for (let side = 0; side < 2; side++) {
        // the mirror sees the same body upside down under the floor; its own ripples need a little room
        const vy = (side ? 2 * plane - b.p.y : b.p.y) - E.y, D = Math.hypot(vx, vy, vz), open = D <= b.r, wide = open ? 4 : Math.asin(Math.min(1, b.r / D)) + (side ? .10 : .004), x = (vx * c[0] + vy * c[1] + vz * c[2]) / D, y = (vx * c[3] + vy * c[4] + vz * c[5]) / D, z = (vx * c[6] + vy * c[7] + vz * c[8]) / D, base = side ? nT : 0;
        for (let t = 0, q = 0; t < nT; t++, q += 5) { const lim = wide + cone[q + 3]; if (open || lim > 3.1 || cone[q] * x + cone[q + 1] * y + cone[q + 2] * z > Math.cos(lim)) put(base + t, i); }
      }
      const pad = road ? Math.hypot(cell, deep) * .52 : cell * .75, S = SUN, reach = road ? b.r + 1.6 : Math.max(b.r, b.r * .72 * 1.5);
      for (let j = 0; j < F; j++) for (let k = 0; k < F; k++) { const px = x0 + (k + .5) * cell - b.p.x, pz = z0 + (j + .5) * deep - b.p.z, py = -b.p.y, along = px * S[0] + py * S[1] + pz * S[2], d2 = px * px + py * py + pz * pz - along * along; if (G) { this._shade(put, 2 * nT + j * F + k, i, b, px, pz, G[(j * F + k) * 2], G[(j * F + k) * 2 + 1], pad, reach); continue; } if ((along < pad && d2 < (b.r + pad) ** 2) || (b.p.y < 6 + b.r && px * px + pz * pz < (reach + pad) ** 2)) put(2 * nT + j * F + k, i); }
      for (let j = 0; j < n; j++) if (j !== i) { const o = L[j], px = o.p.x - b.p.x, py = o.p.y - b.p.y, pz = o.p.z - b.p.z, along = px * S[0] + py * S[1] + pz * S[2]; if (along < o.r && px * px + py * py + pz * pz - along * along < (b.r + o.r) ** 2) put(2 * nT + F * F + j, i); }
    }
    this.stats.longest = long; this.stats.dropped = drop; const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.tList); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, keep, this.rows, gl.RED_INTEGER, gl.UNSIGNED_BYTE, out);
  }
  /** Season 2's floor has steps: the lowest and the highest ground in each square. */
  _ground(sea, half, F) { const o = this.gnd ||= new Float32Array(F * F * 2), c = half * 2 / F, V = this.gv ||= new Float32Array((F + 1) * (F + 1)); for (let j = 0; j <= F; j++) for (let i = 0; i <= F; i++) V[j * (F + 1) + i] = sea.top(-half + i * c, -half + j * c); for (let j = 0; j < F; j++) for (let i = 0; i < F; i++) { const a = j * (F + 1) + i, m = sea.top(-half + (i + .5) * c, -half + (j + .5) * c); o[(j * F + i) * 2] = Math.min(m, V[a], V[a + 1], V[a + F + 1], V[a + F + 2]); o[(j * F + i) * 2 + 1] = Math.max(m, V[a], V[a + 1], V[a + F + 1], V[a + F + 2]); } return o; }
  _shade(put, row, i, b, px, pz, lo, hi, pad, reach) { const S = SUN; for (const y of hi - lo > .1 ? [lo, hi] : [lo]) { const py = y - b.p.y, along = px * S[0] + py * S[1] + pz * S[2], d2 = px * px + py * py + pz * pz - along * along; if ((along < pad && d2 < (b.r + pad) ** 2) || (-py < 6 + b.r && px * px + pz * pz < (reach + pad) ** 2)) { put(row, i); return; } } }
  /** The convoy's own numbers: the light of this second, the bridges, the holes, the tunnel, the doors that are open. */
  _road(u, sim, H) {
    const gl = this.gl, R = sim.road, w = this.world, f = sim.p.feet, z = s => R.run - s; w.gate.fill(0); w.gap.fill(0); w.door.fill(0); w.mark.fill(0);
    R.gates.slice(-MAXG).forEach((g, i) => w.gate.set([z(g.s), g.y, 1, 0], i * 4)); R.gaps.slice(-MAXH3).forEach((g, i) => w.gap.set([g.x0, g.x1, z(g.s1), z(g.s0)], i * 4)); R.strikes.slice(0, 3).forEach((q, i) => w.mark.set([q.b.p.x, q.b.p.y + q.b.half[1], q.b.p.z, Math.max(.12, 1 - q.t / 2)], i * 4));
    const way = sim.wayThrough()?.truck, open = R.trucks.filter(b => b.open && !b.wreck && b.p.z < f.z + 4 && b.p.z > f.z - 46).sort((a, b) => b.p.z - a.p.z); let i = 0; for (const b of open) { if (i >= MAXD) break; const e = f.z > b.p.z ? 5.05 : -5.05, m = b.m; w.door.set([b.p.x + m[6] * e + m[3] * .2, b.p.y + m[7] * e + m[4] * .2, b.p.z + m[8] * e + m[5] * .2, b === way ? 1 : .34], i++ * 4); }
    gl.uniform4f(u.uRoad, R.run, R.V, R.dark, R.flash); gl.uniform4f(u.uAir, R.wet, H.disc, H.stars, H.cover); gl.uniform4f(u.uMid, -LOT.x, w.mid[1], LOT.x * 2, LOT.back + LOT.ahead); gl.uniform4f(u.uTun, R.tunnel ? z(R.tunnel.s1) : 0, R.tunnel ? z(R.tunnel.s0) : 0, R.tunnel ? 1 : 0, 0); gl.uniform3fv(u.uHour, H.col); gl.uniform4fv(u.uGate, w.gate); gl.uniform4fv(u.uGap, w.gap); gl.uniform4fv(u.uDoor, w.door); gl.uniform4fv(u.uMark, w.mark);
  }
  /** Season 1's floor: how high each plate is, which one is about to move, and where a hand is coming down. */
  _disc(u, sim, view) {
    const gl = this.gl, D = sim.disc, p = this.plate ||= new Float32Array(28), m = this.mark ||= new Float32Array(12); m.fill(0); for (let k = 0; k < 7; k++) p.set([D.h[k], D.warn[k] > 0 ? Math.min(1, 1.35 - D.warn[k]) : 0, D.warn[k] > 0 ? Math.sign(D.next[k] - D.goal[k]) : 0, 0], k * 4);
    let i = 0; for (const b of sim.bigs) if (b.kind === 'palm' && i < 3) { if (b.mark && b.state === 'lift') m.set([b.mark.x, b.mark.z, Math.min(1, 1.1 - b.clock / (b.long || 1)), 1], i++ * 4); else if (b.state === 'fall') m.set([b.mark.x, b.mark.z, 1, 1], i++ * 4); else if (b.state === 'draw') m.set([sim.giant ? sim.giant.in.x * b.way.deep : 0, sim.giant ? sim.giant.in.z * b.way.deep : 0, 1 - b.clock / (b.long || 1), 2], i++ * 4); }
    gl.uniform4fv(u.uPlate, p); gl.uniform4fv(u.uMark, m); gl.uniform1f(u.uShift, D.moved ? 1 : 0);
  }
  _use(P, tex) { const gl = this.gl; gl.useProgram(P.p); let i = 0; for (const k in tex) { gl.activeTexture(gl.TEXTURE0 + i); const v = tex[k]; gl.bindTexture(v.three ? gl.TEXTURE_3D : gl.TEXTURE_2D, v.three || v); gl.uniform1i(P.u[k], i++); } }
  _lens(P, L) { const gl = this.gl; gl.uniform1f(P.u.uAspect, L.aspect); gl.uniform1f(P.u.uK, L.k); gl.uniform1f(P.u.uLens, L.lens); }

  /** view: {cam: 9 numbers (right, up, back), eye, lens, k, ...}; fx: {sparks, ns, shards, nh, rings, glows, ...} */
  draw(sim, view, fx) {
    const gl = this.gl, M = this.main, aspect = this.canvas.width / this.canvas.height, lens = { aspect, k: view.k, lens: view.lens }; this.sync(sim); const n = this._bodies(sim), w = this.world, sea = w.season.sea ? sim.sea : null, road = w.season.road ? sim.road : null, H = road ? hour(sim.night * 300) : null; if (road) w.mid[1] = sim.p.feet.z - LOT.ahead; const disc = sim.disc?.moved ? sim.disc : null; this._lists(n, view, lens, sea, road, disc); gl.bindBuffer(gl.UNIFORM_BUFFER, this.ubo); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, this.bodies, 0, n * ROWB * 4); gl.bindVertexArray(this.vao); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    let P = w.P, u = P.u; gl.bindFramebuffer(gl.FRAMEBUFFER, M.f); gl.viewport(0, 0, M.w, M.h); this._use(P, { tSolid: { three: w.tSolid }, tNoise: this.noise, tCrack: this.crack, tList: this.tList, ...(sea ? { tLand: w.tLand } : {}) }); if (sea) { sea.pack(w.crest, w.hole); gl.uniform4f(u.uSea, sea.level, 0, 0, 0); gl.uniform4fv(u.uCrest, w.crest); gl.uniform4fv(u.uHole, w.hole); } if (road) this._road(u, sim, H); if (sim.disc) this._disc(u, sim, view); this._lens(P, lens);
    gl.uniform2f(u.uRes, M.w, M.h); gl.uniform3f(u.uEye, view.eye.x, view.eye.y, view.eye.z); gl.uniformMatrix3fv(u.uCam, false, view.cam); gl.uniform1f(u.uTime, view.time); gl.uniform1f(u.uPix, 0.9 * view.k / M.h); gl.uniform1f(u.uFlow, view.flow); gl.uniform1i(u.uQ, view.quality);
    const j = this.kinds.skull.meta.jaw; gl.uniform3f(u.uAtlas, ...w.atlas.map(x => 1 / x)); gl.uniform4fv(u.uK0, w.k0); gl.uniform4fv(u.uK1, w.k1); gl.uniform4fv(u.uK2, w.k2); gl.uniform4f(u.uJaw, j.y, j.z, 0, 0); gl.uniform1f(u.uNight, view.night); gl.uniform1f(u.uLevel, view.level);
    gl.uniform4fv(u.uRing, fx.rings); gl.uniform4fv(u.uGlow, fx.glows); gl.uniform4f(u.uHand, view.recoil, view.muzzle, view.handX, view.handY); gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.bindFramebuffer(gl.FRAMEBUFFER, M.g); const common = Q => { this._lens(Q, lens); gl.uniform2f(Q.u.uRes, M.w, M.h); gl.uniform3f(Q.u.uEye, view.eye.x, view.eye.y, view.eye.z); gl.uniformMatrix3fv(Q.u.uCam, false, view.cam); };
    if (fx.nh) { gl.enable(gl.DEPTH_TEST); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); const Q = w.shard || this.P.shard; this._use(Q, { tDep: M.d }); common(Q); if (road) { gl.uniform3fv(Q.u.uHour, H.col); gl.uniform1f(Q.u.uDark, road.dark); } else { gl.uniform1f(Q.u.uNight, view.night); gl.uniform1f(Q.u.uSea, sea ? 1 : 0); } gl.bindVertexArray(this.hv); gl.bindBuffer(gl.ARRAY_BUFFER, this.hb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, fx.shards, 0, fx.nh * 12); gl.drawArraysInstanced(gl.TRIANGLES, 0, this.hn, fx.nh); gl.disable(gl.DEPTH_TEST); }
    if (fx.ns) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); this._use(this.P.spark, { tDep: M.d }); common(this.P.spark); gl.bindVertexArray(this.sv); gl.bindBuffer(gl.ARRAY_BUFFER, this.sb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, fx.sparks, 0, fx.ns * 12); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, fx.ns); gl.disable(gl.BLEND); }
    gl.bindVertexArray(this.vao);

    const C = this.chain; let src = M; P = this.P.down; for (let i = 0; i < C.length; i++) { const o = C[i]; gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.viewport(0, 0, o.w, o.h); this._use(P, { tA: src.t }); gl.uniform2f(P.u.uTx, .5 / src.w, .5 / src.h); gl.uniform2f(P.u.uOut, o.w, o.h); gl.uniform1f(P.u.uTh, i ? 0 : 1.05); gl.drawArrays(gl.TRIANGLES, 0, 3); src = o; }
    P = this.P.up; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = C.length - 2; i >= 0; i--) { const o = C[i], s = C[i + 1]; gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.viewport(0, 0, o.w, o.h); this._use(P, { tA: s.t, tB: this._black() }); gl.uniform2f(P.u.uTx, .9 / s.w, .9 / s.h); gl.uniform2f(P.u.uOut, o.w, o.h); gl.uniform1f(P.u.uMix, .85); gl.drawArrays(gl.TRIANGLES, 0, 3); } gl.disable(gl.BLEND);

    // where the sun is on the screen
    const c = view.cam, sx = SUN[0] * c[0] + SUN[1] * c[1] + SUN[2] * c[2], sy = SUN[0] * c[3] + SUN[1] * c[4] + SUN[2] * c[5], sz = SUN[0] * c[6] + SUN[1] * c[7] + SUN[2] * c[8], q = Math.hypot(sx, sy), th = Math.atan2(q, -sz) * view.lens, rr = Math.tan(Math.min(th, 1.4)) / (view.lens * view.k), su = [.5 + .5 * sx / (q || 1) * rr / aspect, .5 + .5 * sy / (q || 1) * rr], on = Math.max(0, Math.min(1, (1.25 - th) * 3)) * Math.max(0, 1 - Math.max(0, Math.max(Math.abs(su[0] - .5), Math.abs(su[1] - .5)) - .5) * 2.5);
    P = this.P.rays; gl.bindFramebuffer(gl.FRAMEBUFFER, this.rays.f); gl.viewport(0, 0, this.rays.w, this.rays.h); this._use(P, { tA: M.t, tDep: M.d }); gl.uniform2f(P.u.uSun, su[0], su[1]); gl.uniform2f(P.u.uOut, this.rays.w, this.rays.h); gl.uniform1f(P.u.uAspect, aspect); gl.uniform1f(P.u.uOn, on * (sea ? .30 : road ? H.shaft * (1 - road.dark) : 1)); gl.drawArrays(gl.TRIANGLES, 0, 3);
    P = this.P.soft; gl.bindFramebuffer(gl.FRAMEBUFFER, this.soft.f); this._use(P, { tA: this.rays.t }); gl.uniform2f(P.u.uOut, this.soft.w, this.soft.h); gl.drawArrays(gl.TRIANGLES, 0, 3);

    P = this.P.film; u = P.u; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.canvas.width, this.canvas.height); this._use(P, { tA: M.t, tBloom: C[0].t, tRays: this.soft.t }); gl.uniform2f(u.uOut, this.canvas.width, this.canvas.height); gl.uniform2f(u.uSrc, M.w, M.h); gl.uniform1f(u.uAspect, aspect);
    gl.uniform1f(u.uSpeed, view.speed); gl.uniform1f(u.uHurt, view.hurt); gl.uniform1f(u.uTime, view.time); gl.uniform1f(u.uFlash, view.flash); gl.uniform1f(u.uFlow, view.flow); gl.uniform1f(u.uDead, view.dead); gl.uniform4fv(u.uWarn, view.warn); gl.uniform1f(u.uSea, sea ? 1 : road ? .55 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  _black() { if (!this.blk) { const gl = this.gl; this.blk = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.blk); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); } return this.blk; }
}
