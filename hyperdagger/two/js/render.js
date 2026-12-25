// two/render.js — draws a Sim. Raw WebGL2: one pass that marches the world, one for
// sparks and broken bone, then the lens. It reads the simulation and never changes it.
import { MAXB, FULL_VS, WORLD_FS, SPARK_VS, SPARK_FS, SHARD_VS, SHARD_FS, DOWN_FS, UP_FS, RAYS_FS, SOFT_FS, FILM_FS } from './shaders.js';
import { SLOTS } from './sim.js';

const SUN = (() => { const l = Math.hypot(0.10, 0.27, 1); return [0.10 / l, 0.27 / l, -1 / l]; })();
export const MAX_SPARK = 1400, MAX_SHARD = 220;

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
  constructor(canvas, kinds) {
    const gl = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('This device has no WebGL 2.');
    this.canvas = canvas; this.kinds = kinds; this.half = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')); 
    if (!this.half) throw new Error('This browser cannot draw bright light (half-float targets). Try a newer one.');
    const info = gl.getExtension('WEBGL_debug_renderer_info'); this.gpu = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    this.vao = gl.createVertexArray(); this.P = {}; const mk = (n, v, f) => { this.P[n] = this._prog(v, f, n); };
    mk('world', FULL_VS, WORLD_FS); mk('spark', SPARK_VS, SPARK_FS); mk('shard', SHARD_VS, SHARD_FS); mk('down', FULL_VS, DOWN_FS); mk('up', FULL_VS, UP_FS); mk('rays', FULL_VS, RAYS_FS); mk('soft', FULL_VS, SOFT_FS); mk('film', FULL_VS, FILM_FS);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    this.noise = this._tex2(noiseTex(), 256); this.crack = this._tex2(crackTex(), 512);
    this._volumes(); this._meshes(); this.w = 0; this.data = { p: new Float32Array(MAXB * 4), m: new Float32Array(MAXB * 9), s: new Float32Array(MAXB * 4), c: new Float32Array(MAXB * 4), x: new Float32Array(MAXB * 4) };
  }
  _prog(v, f, name) {
    const gl = this.gl, p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(name + ': ' + gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(name + ': ' + gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const k = gl.getActiveUniform(p, i).name; u[k.replace('[0]', '')] = gl.getUniformLocation(p, k); } return { p, u };
  }
  _tex2(data, n) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, data); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); return t; }
  _volumes() {
    const gl = this.gl, mk = (V, val, base, copies) => {
      const n = V.data.length, o = new Uint8Array(n * 4 * copies); for (let c = 0; c < copies; c++) for (let i = 0; i < n; i++) { const q = (c * n + i) * 4; o[q] = V.data[i]; o[q + 1] = val[i]; o[q + 2] = base[i]; }
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, t); gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, V.nx, V.ny, V.nz * copies, 0, gl.RGBA, gl.UNSIGNED_BYTE, o);
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, k, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return t;
    };
    const { brute: b, skull: s } = this.kinds; this.tBrute = mk(b.V, b.val, b.V.data, SLOTS); this.tSkull = mk(s.V, s.val, s.V.data, 1);
  }
  /** Send the part of a brute the last shots changed. A bite is a few kilobytes. */
  sync(sim) {
    const gl = this.gl; sim.slots.forEach((slot, i) => {
      if (this.seen?.[i] !== slot.V) { (this.seen ||= [])[i] = slot.V; slot.dirty = [0, 0, 0, slot.V.nx - 1, slot.V.ny - 1, slot.V.nz - 1]; }
      if (!slot.dirty) return; const [x0, y0, z0, x1, y1, z1] = slot.dirty, V = slot.V, w = x1 - x0 + 1, h = y1 - y0 + 1, d = z1 - z0 + 1, base = this.kinds.brute.V.data, val = this.kinds.brute.val, o = new Uint8Array(w * h * d * 4); let q = 0;
      for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) { let r = x0 + V.nx * (y + V.ny * z); for (let x = 0; x < w; x++, r++, q += 4) { o[q] = V.data[r]; o[q + 1] = val[r]; o[q + 2] = base[r]; } }
      gl.bindTexture(gl.TEXTURE_3D, this.tBrute); gl.texSubImage3D(gl.TEXTURE_3D, 0, x0, y0, i * V.nz + z0, w, h, d, gl.RGBA, gl.UNSIGNED_BYTE, o); slot.dirty = null;
    });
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
    const d = this.data, e = sim.eye, L = [], add = (p, r, m, s, slot, hot, cut, x) => L.push({ p, r, m, s, slot, hot, cut, x, d: Math.hypot(p.x - e.x, p.y - e.y, p.z - e.z) - r });
    for (const s of sim.skulls) add(s.p, this.kinds.skull.r * s.s * 1.05, s.m, s.s * Math.min(1, s.born * 4 + 0.1), 0, s.hot, null, [s.jaw + (s.stun > 0 ? 0.4 : 0), 0, 1, 0]);
    for (const b of sim.brutes) add(b.p, b.r, b.m, b.s, b.slot + 1, b.hot, null, [b.flare, b.hole ? 1 - (b.hole.k || 0) : 0, 1, Math.min(1, b.lost / sim.kinds.brute.solid * 3)]);
    for (const q of sim.pieces) add(q.p, this.kinds.brute.r * q.s, q.m, q.s, q.slot + 1, 0, q.cut, [0, 0.6, Math.max(0, Math.min(1, q.life / 1.6)), 0.6]);
    L.sort((a, b) => a.d - b.d); const n = Math.min(L.length, MAXB);
    for (let i = 0; i < n; i++) { const b = L[i]; d.p.set([b.p.x, b.p.y, b.p.z, b.r], i * 4); d.m.set(b.m, i * 9); d.s.set([b.s, b.slot, b.hot, 0], i * 4); d.c.set(b.cut || [0, 0, 0, 99], i * 4); d.x.set(b.x, i * 4); }
    return n;
  }
  _use(P, tex) { const gl = this.gl; gl.useProgram(P.p); let i = 0; for (const k in tex) { gl.activeTexture(gl.TEXTURE0 + i); const v = tex[k]; gl.bindTexture(v.three ? gl.TEXTURE_3D : gl.TEXTURE_2D, v.three || v); gl.uniform1i(P.u[k], i++); } }
  _lens(P, L) { const gl = this.gl; gl.uniform1f(P.u.uAspect, L.aspect); gl.uniform1f(P.u.uK, L.k); gl.uniform1f(P.u.uLens, L.lens); }

  /** view: {cam: 9 numbers (right, up, back), eye, lens, k, ...}; fx: {sparks, ns, shards, nh, rings, glows, ...} */
  draw(sim, view, fx) {
    const gl = this.gl, M = this.main, aspect = this.canvas.width / this.canvas.height, lens = { aspect, k: view.k, lens: view.lens }; this.sync(sim); const n = this._bodies(sim), d = this.data, K = this.kinds; gl.bindVertexArray(this.vao); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    let P = this.P.world, u = P.u; gl.bindFramebuffer(gl.FRAMEBUFFER, M.f); gl.viewport(0, 0, M.w, M.h); this._use(P, { tSkull: { three: this.tSkull }, tBrute: { three: this.tBrute }, tNoise: this.noise, tCrack: this.crack }); this._lens(P, lens);
    gl.uniform2f(u.uRes, M.w, M.h); gl.uniform3f(u.uEye, view.eye.x, view.eye.y, view.eye.z); gl.uniformMatrix3fv(u.uCam, false, view.cam); gl.uniform1f(u.uTime, view.time); gl.uniform1f(u.uPix, 0.9 * view.k / M.h); gl.uniform1f(u.uFlow, view.flow); gl.uniform1i(u.uQ, view.quality);
    gl.uniform1i(u.uN, n); gl.uniform4fv(u.uBp, d.p); gl.uniformMatrix3fv(u.uBm, false, d.m); gl.uniform4fv(u.uBs, d.s); gl.uniform4fv(u.uBc, d.c); gl.uniform4fv(u.uBx, d.x);
    const S = K.skull, B = K.brute, j = S.meta.jaw, es = S.meta.eyes[1], eb = B.meta.eyes[1]; gl.uniform3f(u.uHS, S.V.hx, S.V.hy, S.V.hz); gl.uniform3f(u.uHB, B.V.hx, B.V.hy, B.V.hz); gl.uniform3f(u.uES, S.meta.ext[0] / 2 + .03, S.meta.ext[1] / 2 + .30, S.meta.ext[2] / 2 + .05); gl.uniform3f(u.uEB, B.meta.ext[0] / 2 + .02, B.meta.ext[1] / 2 + .02, B.meta.ext[2] / 2 + .02);
    gl.uniform2f(u.uCS, S.V.cell, S.V.cell * S.V.band); gl.uniform2f(u.uCB, B.V.cell, B.V.cell * B.V.band); gl.uniform4f(u.uJaw, j.y, j.z, 0, 0); gl.uniform4f(u.uEyeS, Math.abs(es[0]), es[1], es[2], S.meta.eyeR || .20); gl.uniform4f(u.uEyeB, Math.abs(eb[0]), eb[1], eb[2], B.meta.eyeR || .24);
    gl.uniform4fv(u.uRing, fx.rings); gl.uniform4fv(u.uGlow, fx.glows); gl.uniform4f(u.uHand, view.recoil, view.muzzle, view.handX, view.handY); gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.bindFramebuffer(gl.FRAMEBUFFER, M.g); const common = Q => { this._lens(Q, lens); gl.uniform2f(Q.u.uRes, M.w, M.h); gl.uniform3f(Q.u.uEye, view.eye.x, view.eye.y, view.eye.z); gl.uniformMatrix3fv(Q.u.uCam, false, view.cam); };
    if (fx.nh) { gl.enable(gl.DEPTH_TEST); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); this._use(this.P.shard, { tDep: M.d }); common(this.P.shard); gl.bindVertexArray(this.hv); gl.bindBuffer(gl.ARRAY_BUFFER, this.hb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, fx.shards, 0, fx.nh * 12); gl.drawArraysInstanced(gl.TRIANGLES, 0, this.hn, fx.nh); gl.disable(gl.DEPTH_TEST); }
    if (fx.ns) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); this._use(this.P.spark, { tDep: M.d }); common(this.P.spark); gl.bindVertexArray(this.sv); gl.bindBuffer(gl.ARRAY_BUFFER, this.sb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, fx.sparks, 0, fx.ns * 12); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, fx.ns); gl.disable(gl.BLEND); }
    gl.bindVertexArray(this.vao);

    const C = this.chain; let src = M; P = this.P.down; for (let i = 0; i < C.length; i++) { const o = C[i]; gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.viewport(0, 0, o.w, o.h); this._use(P, { tA: src.t }); gl.uniform2f(P.u.uTx, .5 / src.w, .5 / src.h); gl.uniform2f(P.u.uOut, o.w, o.h); gl.uniform1f(P.u.uTh, i ? 0 : 1.05); gl.drawArrays(gl.TRIANGLES, 0, 3); src = o; }
    P = this.P.up; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = C.length - 2; i >= 0; i--) { const o = C[i], s = C[i + 1]; gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.viewport(0, 0, o.w, o.h); this._use(P, { tA: s.t, tB: this._black() }); gl.uniform2f(P.u.uTx, .9 / s.w, .9 / s.h); gl.uniform2f(P.u.uOut, o.w, o.h); gl.uniform1f(P.u.uMix, .85); gl.drawArrays(gl.TRIANGLES, 0, 3); } gl.disable(gl.BLEND);

    // where the sun is on the screen
    const c = view.cam, sx = SUN[0] * c[0] + SUN[1] * c[1] + SUN[2] * c[2], sy = SUN[0] * c[3] + SUN[1] * c[4] + SUN[2] * c[5], sz = SUN[0] * c[6] + SUN[1] * c[7] + SUN[2] * c[8], q = Math.hypot(sx, sy), th = Math.atan2(q, -sz) * view.lens, rr = Math.tan(Math.min(th, 1.4)) / (view.lens * view.k), su = [.5 + .5 * sx / (q || 1) * rr / aspect, .5 + .5 * sy / (q || 1) * rr], on = Math.max(0, Math.min(1, (1.25 - th) * 3)) * Math.max(0, 1 - Math.max(0, Math.max(Math.abs(su[0] - .5), Math.abs(su[1] - .5)) - .5) * 2.5);
    P = this.P.rays; gl.bindFramebuffer(gl.FRAMEBUFFER, this.rays.f); gl.viewport(0, 0, this.rays.w, this.rays.h); this._use(P, { tA: M.t, tDep: M.d }); gl.uniform2f(P.u.uSun, su[0], su[1]); gl.uniform2f(P.u.uOut, this.rays.w, this.rays.h); gl.uniform1f(P.u.uAspect, aspect); gl.uniform1f(P.u.uOn, on); gl.drawArrays(gl.TRIANGLES, 0, 3);
    P = this.P.soft; gl.bindFramebuffer(gl.FRAMEBUFFER, this.soft.f); this._use(P, { tA: this.rays.t }); gl.uniform2f(P.u.uOut, this.soft.w, this.soft.h); gl.drawArrays(gl.TRIANGLES, 0, 3);

    P = this.P.film; u = P.u; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.canvas.width, this.canvas.height); this._use(P, { tA: M.t, tBloom: C[0].t, tRays: this.soft.t }); gl.uniform2f(u.uOut, this.canvas.width, this.canvas.height); gl.uniform2f(u.uSrc, M.w, M.h); gl.uniform1f(u.uAspect, aspect);
    gl.uniform1f(u.uSpeed, view.speed); gl.uniform1f(u.uHurt, view.hurt); gl.uniform1f(u.uTime, view.time); gl.uniform1f(u.uFlash, view.flash); gl.uniform1f(u.uFlow, view.flow); gl.uniform1f(u.uDead, view.dead); gl.uniform4fv(u.uWarn, view.warn); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  _black() { if (!this.blk) { const gl = this.gl; this.blk = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.blk); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); } return this.blk; }
}
