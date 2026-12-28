// WHAT YOU DO TO IT. The sand keeps a mark until the tide comes for it, and the
// water passes it on. Two small height fields, worked out here and read by the
// shore's own shaders as one picture each: slopes in R and G, height in B.
//
//   sand   a square of beach. A mark is a groove and the sand it pushed aside.
//          Each wave that runs over it takes most of what is left; the wind
//          takes the rest, slowly.
//   water  a square that goes where it is touched, so there is one, not a sea of
//          them. A wave equation, a few thousand cells, asleep when it is still.
import * as THREE from 'three';
const { uniform, texture } = THREE.TSL;

const SN = 512, SW = 17.92, SD = SW / SN, STALL = 0.045;     // 3.5 cm to a cell; height at full scale
const WN = 128, WW = 10.88, WD = WW / WN, WTALL = 0.05, SPEED = 0.75, SPONGE = 9;
const TILE = 64;           // the picture is sent in squares, a few a frame, and only the ones that changed
const byte = v => v <= 0 ? 0 : v >= 1 ? 255 : (v * 255 + 0.5) | 0;
const flat = N => { const d = new Uint8Array(N * N * 4).fill(128); for (let i = 3; i < d.length; i += 4) d[i] = 255; return d; };
const picture = (d, N) => { const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };

/** height(x, z) the ground; late(x, z) how late the wave is there; reachAt(t, x, z) how far it runs up. */
export function createTouch({ height, late, middle }) {
  // ---- sand ----------------------------------------------------------------------------
  const X0 = middle[0] - SW / 2, Z0 = middle[1] - SW / 2, S = new Float32Array(SN * SN), live = new Uint8Array(SN), sandT = picture(flat(SN), SN), td = flat(TILE), tileT = picture(td, TILE), NT = SN / TILE, due = new Set();
  const G = new Float32Array(SN * SN), L = new Float32Array(64 * 64);
  for (let j = 0, k = 0; j < SN; j++) for (let i = 0; i < SN; i++, k++) G[k] = height(X0 + (i + 0.5) * SD, Z0 + (j + 0.5) * SD);
  for (let j = 0, k = 0; j < 64; j++) for (let i = 0; i < 64; i++, k++) L[k] = late(X0 + (i + 0.5) * SW / 64, Z0 + (j + 0.5) * SW / 64);
  let row = 0, clock = 0, blown = 0, cycle = 0, marks = 0;
  const soil = (a, b, c, d) => { for (let j = Math.max(0, b) / TILE | 0; j <= Math.min(SN - 1, d) / TILE; j++) for (let i = Math.max(0, a) / TILE | 0; i <= Math.min(SN - 1, c) / TILE; i++) due.add(j * NT + i); };
  // shape(u, v): -1 … 0 in the hollow, above 0 in the rim. Deeper wins in the hollow, so going over a line twice does not dig a well.
  function stamp(x, z, half, depth, shape) {
    const ci = (x - X0) / SD - 0.5, cj = (z - Z0) / SD - 0.5, m = half / SD, a = Math.max(1, Math.ceil(ci - m)), b = Math.min(SN - 2, Math.floor(ci + m)), c = Math.max(1, Math.ceil(cj - m)), d = Math.min(SN - 2, Math.floor(cj + m));
    if (a > b || c > d) return false;
    for (let j = c; j <= d; j++) { live[j] = 1; for (let i = a; i <= b; i++) { const s = shape((i - ci) * SD, (j - cj) * SD) * depth, k = j * SN + i; if (s < 0) S[k] = Math.min(S[k], s); else if (s > 0 && S[k] > -depth * 0.25) S[k] = Math.max(S[k], s); } }
    soil(a - 1, c - 1, b + 1, d + 1); marks++; return true;
  }
  const groove = r => (u, v) => { const q = Math.hypot(u, v) / r; return q < 1 ? q * q - 1 : q < 1.9 ? 0.34 * Math.sin((q - 1) / 0.9 * Math.PI) : 0; };
  // heel, ball and the narrow between them
  const foot = (yaw, side) => { const s = Math.sin(yaw), c = Math.cos(yaw); return (u, v) => { const f = u * s + v * c, w = (u * c - v * s) * side;
    const e = (a, b, ra, rb, k) => { const q = Math.hypot((f - a) / ra, (w - b) / rb); return q < 1 ? (q * q - 1) * k : q < 1.5 ? 0.22 * k * Math.sin((q - 1) / 0.5 * Math.PI) : 0; };
    const A = e(-0.095, 0, 0.066, 0.052, 1), B = e(0.062, 0.004, 0.098, 0.066, 0.92), C = e(-0.015, -0.012, 0.08, 0.040, 0.55), lo = Math.min(A, B, C); return lo < 0 ? lo : Math.max(A, B, C); }; };
  function bake(tx, ty) {
    for (let j = 0, o = 0; j < TILE; j++) for (let i = 0; i < TILE; i++, o += 4) { const x = tx + i, y = ty + j, k = y * SN + x, l = S[k - (x > 0)], r = S[k + (x < SN - 1)], u = S[k - (y > 0 ? SN : 0)], w = S[k + (y < SN - 1 ? SN : 0)];
      td[o] = byte((l - r) / (2 * SD) * 0.5 + 0.502); td[o + 1] = byte((u - w) / (2 * SD) * 0.5 + 0.502); td[o + 2] = byte(S[k] / STALL * 0.5 + 0.502); }
    tileT.needsUpdate = true;
  }
  const at = new THREE.Vector2();
  function wash(dt, sea, runUp) {
    clock += dt; blown += dt; const n = 40;
    for (let r = 0; r < n; r++) {
      const j = row; row = (row + 1) % SN; if (row === 0) { cycle = clock; clock = 0; if (blown > 45) blown = -1; else if (blown < 0) blown = 0; }
      if (!live[j] || j === 0 || j === SN - 1) continue;
      const lj = (j >> 3) * 64; let any = false, lo = SN, hi = -1; const took = Math.exp(-Math.max(0.05, cycle) * 1.5);
      for (let i = 1; i < SN - 1; i++) { const k = j * SN + i, s = S[k]; if (s === 0) continue;
        if (G[k] < sea + runUp(L[lj + (i >> 3)])) { const mean = (S[k - 1] + S[k + 1] + S[k - SN] + S[k + SN]) * 0.25; let v = (s * 0.6 + mean * 0.4) * took; if (Math.abs(v) < 0.0007) v = 0; S[k] = v; if (i < lo) lo = i; if (i > hi) hi = i; }
        else if (blown < 0) { S[k] = Math.abs(s) < 0.0007 ? 0 : s * 0.955; if (i < lo) lo = i; if (i > hi) hi = i; }
        if (S[k] !== 0) any = true; }
      if (hi >= 0) soil(lo - 1, j - 1, hi + 1, j + 1); live[j] = any ? 1 : 0;
    }
  }

  // ---- water ----------------------------------------------------------------------------
  const H = new Float32Array(WN * WN), V = new Float32Array(WN * WN), K = new Float32Array(WN * WN), wd = flat(WN), waterT = picture(wd, WN), at0 = uniform(new THREE.Vector2(-900, -900)), drops = [];
  let wx = 0, wz = 0, awake = false, left = 0, aged = 0, still = 0, level = 0;
  // how freely each cell moves: not on land, and dying toward the edge of the square
  function bed() { for (let j = 0, k = 0; j < WN; j++) for (let i = 0; i < WN; i++, k++) { const e = Math.min(i, j, WN - 1 - i, WN - 1 - j), d = level - height(wx + (i + 0.5) * WD, wz + (j + 0.5) * WD); K[k] = e < 1 || d < 0.015 ? 0 : Math.exp(-(0.55 + (d < 0.12 ? (0.12 - d) * 30 : 0) + (e < SPONGE ? (SPONGE - e) * 0.9 : 0)) / 60); } }
  function go(x, z) {
    const i = (x - wx) / WD, j = (z - wz) / WD, m = SPONGE + 14; if (awake && i > m && j > m && i < WN - m && j < WN - m) return;
    const nx = Math.round((x - WW / 2) / WD) * WD, nz = Math.round((z - WW / 2) / WD) * WD, di = Math.round((nx - wx) / WD), dj = Math.round((nz - wz) / WD);
    for (const A of [H, V]) { const o = A.slice(); A.fill(0); if (awake) for (let b = 1; b < WN - 1; b++) { const c = b + dj; if (c < 1 || c >= WN - 1) continue; for (let a = 1; a < WN - 1; a++) { const e = a + di; if (e > 0 && e < WN - 1) A[b * WN + a] = o[c * WN + e]; } } }
    wx = nx; wz = nz; at0.value.set(wx, wz); awake = true; aged = 0; bed();
  }
  function push(x, z, r, v) { const ci = (x - wx) / WD - 0.5, cj = (z - wz) / WD - 0.5, m = Math.ceil(r * 2.2 / WD); for (let j = Math.max(1, Math.round(cj) - m); j <= Math.min(WN - 2, Math.round(cj) + m); j++) for (let i = Math.max(1, Math.round(ci) - m); i <= Math.min(WN - 2, Math.round(ci) + m); i++) { const q = ((i - ci) ** 2 + (j - cj) ** 2) * WD * WD / (r * r); V[j * WN + i] += v * (1 - q * 0.5) * Math.exp(-q); } }
  function ripple(dt) {
    left = Math.min(left + dt, 3 / 60); let peak = 0;
    while (left >= 1 / 60) { left -= 1 / 60; const w = SPEED * SPEED / (WD * WD) / 60;
      for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; push(d.x, d.z, d.r, d.v * Math.cos(d.t * 11.5) * Math.exp(-d.t * 2.2)); if ((d.t += 1 / 60) > 1) drops.splice(i, 1); }
      for (let j = 1; j < WN - 1; j++) for (let i = 1, k = j * WN + 1; i < WN - 1; i++, k++) { const h = H[k]; if (K[k] === 0) { V[k] = 0; continue; }
        // land gives a wave back: a dry neighbour stands as high as you do
        const a = K[k - 1] ? H[k - 1] : h, b = K[k + 1] ? H[k + 1] : h, c = K[k - WN] ? H[k - WN] : h, d = K[k + WN] ? H[k + WN] : h; V[k] = (V[k] + ((a + b + c + d) * 0.25 - h) * 4 * w) * K[k]; }
      for (let k = 0; k < H.length; k++) { H[k] = (H[k] + V[k] / 60) * (K[k] ? 0.9995 : 0); const m = Math.abs(H[k]); if (m > peak) peak = m; } }
    for (let j = 1; j < WN - 1; j++) for (let i = 1, k = j * WN + 1; i < WN - 1; i++, k++) { wd[k * 4] = byte((H[k - 1] - H[k + 1]) / (2 * WD) * 1.25 + 0.502); wd[k * 4 + 1] = byte((H[k - WN] - H[k + WN]) / (2 * WD) * 1.25 + 0.502); wd[k * 4 + 2] = byte(H[k] / WTALL * 0.5 + 0.502); }
    waterT.needsUpdate = true; still = peak < 0.0004 && !drops.length ? still + dt : 0;
    if (still > 0.5) { awake = false; still = 0; H.fill(0); V.fill(0); for (let k = 0; k < H.length; k++) wd[k * 4] = wd[k * 4 + 1] = wd[k * 4 + 2] = 128; }
  }

  const lines = new Map();       // a stroke for each hand
  return {
    // for the shaders: xy slope against you, z height, -1 … 1
    sand: p => texture(sandT, p.sub(THREE.TSL.vec2(X0, Z0)).div(SW)).rgb.sub(128 / 255).mul(2),
    water: p => texture(waterT, p.sub(at0).div(WW)).rgb.sub(128 / 255).mul(THREE.TSL.vec3(0.8, 0.8, 2)),
    sandT, get state() { return { awake, due: due.size, marks, live: live.reduce((a, b) => a + b, 0), lines: lines.size }; },
    heightAt(x, z) { const i = Math.floor((x - X0) / SD), j = Math.floor((z - Z0) / SD); return i < 0 || j < 0 || i >= SN || j >= SN ? 0 : S[j * SN + i]; },
    waveAt(x, z) { const i = Math.floor((x - wx) / WD), j = Math.floor((z - wz) / WD); return !awake || i < 0 || j < 0 || i >= WN || j >= WN ? 0 : H[j * WN + i]; },
    /** one more point of the line `id` is drawing; returns how far it went */
    draw(id, x, z, r = 0.05, depth = 0.032) {
      const l = lines.get(id), g = groove(r), d = l ? Math.hypot(x - l.x, z - l.z) : 0, n = l && d < 1.2 ? Math.max(1, Math.ceil(d / (r * 0.4))) : 1; if (l && d < 0.004) return 0;
      for (let i = 1; i <= n; i++) stamp(l && n > 0 && d < 1.2 ? l.x + (x - l.x) * i / n : x, l && d < 1.2 ? l.z + (z - l.z) * i / n : z, r * 2, depth, g);
      lines.set(id, { x, z }); return d;
    },
    lift: id => lines.delete(id),
    step: (x, z, yaw, side) => stamp(x, z, 0.26, 0.034, foot(yaw, side)),
    /** something falls in */
    drop(x, z, v = 1) { go(x, z); if (drops.length < 12) drops.push({ x, z, t: 0, r: 0.13, v: 0.19 * v }); },
    /** a hand goes through it */
    stir(id, x, z) { const l = lines.get('w' + id), d = l ? Math.hypot(x - l.x, z - l.z) : 0; if (!l) { go(x, z); this.drop(x, z, 0.8); } else if (d > 0.03 && d < 2) { go(x, z); const n = Math.min(12, Math.ceil(d / 0.07)); for (let i = 1; i <= n; i++) push(l.x + (x - l.x) * i / n, l.z + (z - l.z) * i / n, 0.10, -0.05); } else if (l && d < 2) return 0; lines.set('w' + id, { x, z }); return d; },
    rest: id => lines.delete('w' + id),
    update(dt, renderer, sea, runUp) {
      level = sea; wash(dt, sea, runUp);
      // three.js copies what the card has, not what is in the array: so the
      // little picture is sent first, whole, and laid into the big one.
      let n = 0; for (const k of due) { if (n++ === 5) break; due.delete(k); const tx = k % NT * TILE, ty = (k / NT | 0) * TILE; bake(tx, ty); renderer.copyTextureToTexture(tileT, sandT, null, at.set(tx, ty)); }
      if (awake) { if ((aged += dt) > 2) { aged = 0; bed(); } ripple(dt); }
    },
  };
}
