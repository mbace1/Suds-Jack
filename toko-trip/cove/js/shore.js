// THE SEA AND THE SAND. They share one clock: swash() says how far up the beach
// the water is at any point and moment. The sea lifts its edge by it, the foam
// rides on it, and the sand stays dark and shining for as long after as sand
// does. Neither can be wrong about the other, because neither has its own.
//
// Heights are terrain heights: mean sea level is 0, the world is floorY lower.
import * as THREE from 'three';
import { C, U, smooth, lerp, rng, slopes, tile, noise, CoveMaterial, toView } from './shade.js?v=5';
import { skyColour } from './sky.js?v=5';
import { createTouch } from './touch.js?v=1';
import { gustNode, paws, veils } from './wind.js?v=4';
import { rainNode, whenLive, drops, spots } from './weather.js?v=2';
const { attribute, uniform, texture, float, vec2, vec3, positionLocal, positionWorld, cameraPosition, normalWorldGeometry, vertexColor,
  mix, smoothstep, If, step, exp, sin, cos, max, min, dot, normalize, reflect, fract, Fn } = THREE.TSL;

export const SURF_HZ = 0.065;              // one wave every fifteen seconds
const SPAN = 80, REACH = 0.10, LAMBDA = 3.7;      // metres of map; height of the run-up; between breakers

// ---- where the shore is ------------------------------------------------------------
// R ground height, G distance out from the waterline, B how early or late the
// wave is here, so it arrives along the beach and not all at once.
function shoreMap(groundHeight, vnoise) {
  const N = 320, h = new Float32Array(N * N), D = new Float32Array(N * N), at = i => (i + 0.5) / N * SPAN - SPAN / 2;
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) { h[k] = groundHeight(at(i), at(j)); D[k] = h[k] > 0 ? 0 : 1e6; }
  const go = (i, j, di, dj, c) => { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= N || b >= N) return; const v = D[b * N + a] + c, k = j * N + i; if (v < D[k]) D[k] = v; };
  const a = SPAN / N, b = a * Math.SQRT2;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { go(i, j, -1, 0, a); go(i, j, 0, -1, a); go(i, j, -1, -1, b); go(i, j, 1, -1, b); }
  for (let j = N - 1; j >= 0; j--) for (let i = N - 1; i >= 0; i--) { go(i, j, 1, 0, a); go(i, j, 0, 1, a); go(i, j, 1, 1, b); go(i, j, -1, 1, b); }
  // eight-way distances have corners in them; waves do not
  for (let p = 0; p < 3; p++) { const s = D.slice(); for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const k = j * N + i; if (s[k] > 0) D[k] = (s[k] * 2 + s[k - 1] + s[k + 1] + s[k - N] + s[k + N]) / 6; } }
  const f = THREE.DataUtils.toHalfFloat, d = new Uint16Array(N * N * 4), late = (x, z) => (vnoise(x * 0.10 + 40, z * 0.10) * 0.7 + vnoise(x * 0.31, z * 0.31 + 9) * 0.22);
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) { d[k * 4] = f(h[k]); d[k * 4 + 1] = f(D[k]); d[k * 4 + 2] = f(late(at(i), at(j))); d[k * 4 + 3] = f(1); }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  const sample = (x, z) => { const i = Math.min(N - 1, Math.max(0, Math.round((x + SPAN / 2) / SPAN * N - 0.5))), j = Math.min(N - 1, Math.max(0, Math.round((z + SPAN / 2) / SPAN * N - 0.5))), k = j * N + i; return [h[k], D[k], late(x, z)]; };
  // the ground alone, between the points of the map
  const height = (x, z) => { const u = Math.min(N - 1.001, Math.max(0, (x + SPAN / 2) / SPAN * N - 0.5)), v = Math.min(N - 1.001, Math.max(0, (z + SPAN / 2) / SPAN * N - 0.5)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * N + i; return (h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + N] * (1 - a) + h[k + N + 1] * a) * b; };
  return { t, sample, height, late };
}

// ---- the one clock -------------------------------------------------------------------
const beat = (D, late) => fract(U.time.mul(SURF_HZ).add(D.div(LAMBDA)).add(late));
// 0 … 1: up in a rush, back in its own time
const UP = 0.20, BACK = 0.52;
const swash = q => { const r = q.sub(UP).div(BACK).clamp(); return mix(sin(q.div(UP).min(1).mul(Math.PI / 2)), r.mul(r).oneMinus(), step(UP, q)); };

// ---- textures -------------------------------------------------------------------------
// Foam: R the lace, what is left between round holes of every size, highest
// where three of them meet, so it thins to beads as it goes; G the froth.
function foamTile() {
  const S = 512, d = new Uint8Array(S * S * 4), r = rng(9), F = new Float32Array(S * S).fill(1), holes = [], wrap = v => Math.abs(v) > S / 2 ? S - Math.abs(v) : Math.abs(v);
  for (const [n, lo, hi, slack] of [[30, 34, 60, 1.14], [150, 13, 28, 1.14], [600, 5, 11, 1.2]]) for (let i = 0, t = 0; i < n && t < 9000; t++) { const x = r() * S, y = r() * S, R = lo + (hi - lo) * r() * r(); if (holes.some(h => Math.hypot(wrap(h[0] - x), wrap(h[1] - y)) < (h[2] + R) * slack)) continue; holes.push([x, y, R, r() * 6.283, 0.04 + 0.08 * r()]); i++; }
  for (const [x, y, R, a, k] of holes) { const m = Math.ceil(R * 1.3 + 16); for (let j = -m; j <= m; j++) for (let i = -m; i <= m; i++) { const px = (Math.round(x) + i + S) % S, py = (Math.round(y) + j + S) % S, g = Math.atan2(j, i), q = (Math.hypot(i, j) - R * (1 + k * Math.sin(g * 2 + a) + k * 0.4 * Math.sin(g * 3 - a))) / (5 + R * 0.12), o = py * S + px; if (q < F[o]) F[o] = Math.max(0, q); } }
  const N = 46, P = Array.from({ length: N * N }, () => [r(), r(), 0.3 + 0.4 * r()]);
  for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) { const u = x / S * N, v = y / S * N, a = Math.floor(u), b = Math.floor(v); let e = 0;
    for (let dj = -1; dj < 2; dj++) for (let di = -1; di < 2; di++) { const p = P[((b + dj + N) % N) * N + (a + di + N) % N], q = Math.hypot(a + di + p[0] - u, b + dj + p[1] - v) / p[2]; if (q < 1) e = Math.max(e, 0.55 + 0.45 * smooth(0.45, 0.95, q) - 0.2 * smooth(0.95, 1, q)); }
    d[i * 4] = 255 * (0.10 + 0.90 * smooth(0, 1, F[i])) * smooth(0, 0.12, F[i]); d[i * 4 + 1] = 255 * Math.max(0.35, e); d[i * 4 + 3] = 255; }
  return tile(d, S);
}
// Sand: R, G slopes of the wind ripples, B their height, A the grain.
function sandTile() {
  const S = 512, h = new Float32Array(S * S), d = new Uint8Array(S * S * 4), r = rng(21), W = Array.from({ length: 5 }, () => [1 + Math.floor(r() * 3), Math.floor(r() * 3) - 1, r() * 6.283, 0.35 + r() * 0.5]);
  for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) {
    const u = x / S * Math.PI * 2, v = y / S * Math.PI * 2; let w = 0; for (const [a, b, p, k] of W) w += Math.sin(u * a + v * b + p) * k;
    const c = Math.sin(v * 13 + w * 1.15), c2 = Math.sin(v * 21 + u * 2 - w * 1.7);        // crests fork where two trains meet
    const m = 0.5 + 0.5 * Math.sin(u + w * 0.8); const k = c * (0.55 + 0.45 * m) + c2 * 0.35 * (1 - m);
    h[i] = 0.5 + 0.5 * (k > 0 ? Math.pow(k, 0.8) : -Math.pow(-k, 1.5)); d[i * 4 + 2] = Math.max(0, Math.min(255, h[i] * 255));
    d[i * 4 + 3] = 255 * (0.25 + 0.5 * r() + 0.25 * (r() > 0.93 ? 1 : 0));
  }
  slopes(h, S, 420, (i, x, y) => { d[i * 4] = x; d[i * 4 + 1] = y; });
  return tile(d, S);
}
// What falls in a jungle and stays there: leaves of every brown, twigs, and the dark between.
function litterTile() {
  const S = 512, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d', { willReadFrequently: true }), r = rng(14); g.fillStyle = '#241a10'; g.fillRect(0, 0, S, S); g.lineCap = 'round';
  const all = (x, y, m, f) => { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) if (x + ox > -m && x + ox < S + m && y + oy > -m && y + oy < S + m) { g.save(); g.translate(x + ox, y + oy); f(); g.restore(); } };
  const inks = [[96, 66, 36], [122, 86, 46], [78, 50, 28], [146, 112, 62], [104, 84, 40], [66, 46, 30], [92, 92, 44]];
  for (let i = 0; i < 520; i++) { const k = i / 520, x = r() * S, y = r() * S, a = r() * 6.283, L = 22 + 34 * r() * r() + 8 * k, w = L * (0.18 + 0.12 * r()), c = inks[Math.floor(r() * inks.length)], l = 0.42 + 0.62 * k, bow = (r() - 0.5) * w, ink = q => `rgb(${c.map(v => v * l * q | 0)})`;
    all(x, y, L, () => { g.rotate(a); g.fillStyle = 'rgba(12,8,4,0.40)'; g.beginPath(); g.ellipse(L * 0.5 + 2, 3, L * 0.5, w, 0, 0, 7); g.fill(); for (const sg of [-1, 1]) { g.fillStyle = ink(sg < 0 ? 1.12 : 0.80); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(L * 0.2, sg * w * 1.2, L * 0.65, sg * w + bow, L, bow); g.quadraticCurveTo(L * 0.5, bow * 0.4, 0, 0); g.fill(); } g.strokeStyle = ink(1.35); g.lineWidth = 1; g.beginPath(); g.moveTo(-3, 0); g.quadraticCurveTo(L * 0.5, bow * 0.4, L * 0.92, bow * 0.9); g.stroke(); });
    if (i % 26 === 0) all(x, y, 90, () => { g.rotate(a * 3); g.strokeStyle = 'rgba(12,8,4,0.5)'; g.lineWidth = 5; g.beginPath(); g.moveTo(2, 3); g.quadraticCurveTo(40, 12, 82, 4); g.stroke(); g.strokeStyle = '#7a634a'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(40, 9, 80, 0); g.stroke(); }); }
  const t = tile(new Uint8Array(g.getImageData(0, 0, S, S).data), S, 4); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// The sea's own ripple: slopes in R, G and height in B.
function rippleTile() {
  const S = 512, h = new Float32Array(S * S), d = new Uint8Array(S * S * 4), r = rng(4), W = [];
  // many small waves, mostly going one way, as wind makes them
  for (let i = 0; i < 46; i++) { const k = 2 + Math.pow(r(), 1.5) * 26, a = 1.2 + (r() - 0.5) * 2.2, x = Math.round(Math.cos(a) * k), y = Math.round(Math.sin(a) * k); if (x || y) W.push([x, y, r() * 6.283, 1 / Math.pow(Math.hypot(x, y), 1.15)]); }
  const T = new Float32Array(S); for (let i = 0; i < S; i++) T[i] = Math.sin(i / S * Math.PI * 2);
  for (const [a, b, p, k] of W) { const P = Math.round(p / 6.283 * S); for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) { const s = T[((a * x + b * y + P) % S + S) % S]; h[i] += k * (1 - Math.abs(s)) * 1.6; } }
  let lo = 1e9, hi = -1e9; for (const v of h) { if (v < lo) lo = v; if (v > hi) hi = v; }
  for (let i = 0; i < h.length; i++) { h[i] = (h[i] - lo) / (hi - lo); d[i * 4 + 2] = h[i] * 255; d[i * 4 + 3] = 255; }
  slopes(h, S, 1500, (i, x, y) => { d[i * 4] = x; d[i * 4 + 1] = y; });
  return tile(d, S, 16);
}

export function createShore({ groundHeight, vnoise, floorY, caustics, tideAmp, quest, middle }) {
  const map = shoreMap(groundHeight, vnoise), foamT = foamTile(), sandT = sandTile(), litterT = litterTile(), ripT = rippleTile();
  const place = p => texture(map.t, p.div(SPAN).add(0.5));
  const fire = uniform(0), touch = createTouch({ height: map.height, late: map.late, middle });

  // ---- waves, as height and slope, the same sums in both shaders ----------------------
  // the swell that comes in from the open sea, along the sunlight
  const SWELL = [[0.20, 0.98, 9.5, 0.034, 0.9], [0.52, 0.85, 6.1, 0.022, 1.25], [-0.17, 0.985, 4.1, 0.013, 1.7]];
  const swellH = p => { let s = float(0); for (const [x, z, l, a, w] of SWELL) s = s.add(sin(p.x.mul(x).add(p.y.mul(z)).mul(6.2832 / l).add(U.time.mul(w))).mul(a)); return s; };
  const swellS = p => { let s = vec2(0); for (const [x, z, l, a, w] of SWELL) s = s.add(vec2(x, z).mul(cos(p.x.mul(x).add(p.y.mul(z)).mul(6.2832 / l).add(U.time.mul(w))).mul(a * 6.2832 / l))); return s; };
  // and the breakers it turns into: steep in front, long behind
  const roll = q => max(exp(q.div(-0.17)), exp(q.oneMinus().div(-0.055)));
  const swellTall = D => smoothstep(5.2, 1.5, D).mul(smoothstep(0.0, 0.9, D)).mul(0.10);

  // ---- the sea --------------------------------------------------------------------------
  const seaMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
  {
    const S = attribute('aShore', 'vec4'), q = beat(S.y, S.z), p = positionLocal.xz;
    const lift = swellH(p).mul(S.w).add(roll(q).mul(swellTall(S.y)).mul(noise(p.div(9)).level(0).r.mul(0.9).add(0.45)))
      .add(swash(q).mul(REACH).mul(smoothstep(2.4, 0, S.y)));
    seaMat.positionNode = positionLocal.add(vec3(0, lift, 0));
  }
  const RIPPLE = { a: 2.6, b: 0.95, va: [0.062, -0.036], vb: [-0.085, -0.13] };
  const seaShade = Fn(() => {
    const P = positionWorld, p = P.xz.toVar(), M = place(p).toVar(), D = M.g.toVar(), depth = max(P.y.sub(floorY).sub(M.r), 0).toVar();
    const toEye = cameraPosition.sub(P).toVar(), dist = toEye.length().toVar(), V = toEye.div(dist).toVar();
    const q = beat(D, M.b).toVar(), uneven = noise(p.div(9)).r.mul(0.9).add(0.45);

    // slope of the surface: swell, breaker, and three sizes of ripple
    const e = SPAN / 320, out = vec2(place(p.add(vec2(e, 0))).g.sub(place(p.sub(vec2(e, 0))).g), place(p.add(vec2(0, e))).g.sub(place(p.sub(vec2(0, e))).g)).div(2 * e);
    const back = exp(q.div(-0.17)), front = exp(q.oneMinus().div(-0.055)), tall = swellTall(D).mul(uneven).mul(smoothstep(0.45, 0.85, out.length())).toVar();
    const roller = mix(back.mul(-1 / 0.17), front.mul(1 / 0.055), step(back, front)).mul(tall).div(LAMBDA).clamp(-0.5, 0.5);
    const t = U.time, r1 = texture(ripT, p.div(RIPPLE.a).add(vec2(...RIPPLE.va).mul(t))), r2 = texture(ripT, p.yx.div(RIPPLE.b).add(vec2(...RIPPLE.vb).mul(t))), r3 = texture(ripT, p.div(13).add(vec2(0.012, -0.019).mul(t)));
    const calm = smoothstep(0.0, 0.35, depth).mul(0.85).add(0.15), rain = rainNode(p).toVar(), ruffle = max(paws(p, t), whenLive(() => rain.mul(noise(p.div(1.3).add(vec2(t.mul(0.21), t.mul(-0.17)))).r.mul(0.5).add(0.35)))).toVar(), breeze = ruffle.mul(1.15).add(1);
    const rip = r1.rg.sub(0.5).mul(0.42).add(r2.gr.sub(0.5).mul(0.24)).add(r3.rg.sub(0.5).mul(0.46)).mul(calm).mul(breeze).toVar();
    const rung = touch.water(p).toVar();                    // what you did to it
    const slope = rip.mul(rung.xy.length().mul(3).clamp().mul(0.45).oneMinus()).add(rung.xy.mul(2.6).clamp(-0.55, 0.55)).sub(swellS(p).mul(smoothstep(0.2, 1.4, depth))).sub(out.mul(roller)).toVar();
    // rain on it: rings where you can see them one by one, a white beat where you cannot
    If(rain.greaterThan(0.01).and(dist.lessThan(13)), () => { const near = smoothstep(13, 4, dist).mul(rain).mul(0.75); slope.addAssign(drops(p, t, 0.34, 1.5, 1).add(drops(p.add(3.7), t, 0.21, 1.9, 40)).add(drops(p.add(9.1), t, 0.52, 1.2, 80)).mul(near).mul(1.5)); });
    const beat2 = whenLive(() => rain.mul(smoothstep(2, 15, dist)).mul(noise(p.div(2.1).add(t.mul(0.9))).r.mul(0.7).add(0.45))).toVar();
    const N = normalize(vec3(slope.x, 1, slope.y)).toVar(), nv = max(dot(N, V), 0.03).toVar();

    // what it reflects. Far off, only the faces turned to you show, so it reflects a higher sky.
    const F = nv.oneMinus().pow(5).mul(0.98).add(0.02).mul(mix(1, 0.72, smoothstep(10, 120, dist))).toVar();
    const R0 = reflect(V.negate(), N), R = normalize(vec3(R0.x, R0.y.abs().add(mix(0.02, 0.10, smoothstep(5, 80, dist))).add(ruffle.mul(0.24)), R0.z)).toVar();
    const mirror = skyColour(R, 2.5).mul(ruffle.mul(0.42).oneMinus()).toVar();      // and gives less of it back where it is rough
    // the sun on it: a hard spark near, a wide glitter far
    const sd = max(dot(R0, U.air), 0), sharp = mix(420, 110, smoothstep(3, 70, dist)), low = max(dot(R0, U.sun), 0);
    const spark = C.sun.mul(sd.pow(sharp).mul(mix(1.6, 0.8, smoothstep(3, 70, dist))).mul(ruffle.mul(0.45).oneMinus())).add(C.glow.mul(low.pow(22).mul(0.10)));

    // what is under it
    const through = exp(depth.div(max(nv, 0.32)).mul(-0.62)).toVar();
    const crest = r1.b.mul(0.5).add(rung.z.mul(1.6)).add(roll(q).mul(smoothstep(0, 0.05, tall)).mul(0.8));
    const lean = max(dot(V.negate(), U.air), 0).pow(3);
    const body = mix(C.deep, C.shoal, exp(depth.mul(-0.75))).add(C.shoal.mul(crest).mul(lean.mul(1.1).add(0.12))).toVar();

    const see = through.oneMinus().toVar(), keep = F.oneMinus();
    const a0 = F.add(keep.mul(see)).toVar();
    const col = F.mul(mirror).add(keep.mul(see).mul(body)).div(max(a0, 0.02)).toVar(); col.assign(mix(col, C.haze.add(C.up.mul(0.16)), beat2.mul(0.46)));

    // foam: torn off each breaker, laced out behind it, and drawn up the sand
    const drift = vec2(sin(t.mul(0.31).add(p.y)), cos(t.mul(0.27).add(p.x))).mul(0.04);
    const lace = texture(foamT, p.div(1.9).add(drift)).r, lace2 = texture(foamT, p.div(0.83).sub(drift).add(0.3)), fr = lace2.g;
    const shoal = smoothstep(3.6, 1.0, D).toVar();
    // it breaks where it likes, not along a ruler
    const n = noise(p.div(1.5)).toVar(), qf = beat(D.add(n.g.sub(0.5).mul(1.15)).add(noise(p.div(0.41)).r.sub(0.5).mul(0.34)), M.b).toVar();
    const lip = smoothstep(0.55, 0.95, max(exp(qf.div(-0.05)), exp(qf.oneMinus().div(-0.02)))).mul(smoothstep(0.02, 0.07, tall));
    const wake = exp(qf.mul(-3.4)).mul(smoothstep(1.0, 0.95, qf)).mul(shoal).mul(uneven).mul(n.r.mul(0.7).add(0.55));
    const rim = smoothstep(0.050, 0.004, depth).mul(mix(1, 0.45, smoothstep(UP, UP + BACK, q)));
    const cover = max(lip.mul(shoal.mul(0.9).add(0.1)), max(wake.mul(0.86), rim)).clamp().toVar();
    const f = smoothstep(cover.mul(0.92).oneMinus(), cover.mul(0.92).oneMinus().add(0.34), max(lace, lace2.r.mul(0.85)).mul(0.80).add(fr.mul(0.20))).mul(smoothstep(0.02, 0.2, cover)).toVar();
    const lit = C.sun.mul(max(U.air.y, 0.10).mul(0.9)).add(C.up.mul(0.85)).add(C.front.mul(0.35)).mul(0.86 / Math.PI);
    const bright = lit.mul(fr.mul(0.35).add(0.75)).add(vec3(0.02, 0.26, 0.62).mul(fire).mul(sin(t.mul(3.1).add(lace.mul(30))).mul(0.3).add(0.8)));
    const woken = vec3(0.02, 0.26, 0.62).mul(fire).mul(smoothstep(0.03, 0.34, rung.z).mul(fr.mul(fr).mul(1.5).add(0.12)).add(smoothstep(0.80, 0.98, lace).mul(rung.xy.length()).mul(1.6))).mul(0.9);   // and it lights where it is woken

    const alpha = max(a0, f.mul(0.94)).toVar();
    const shown = mix(col, bright, f.mul(0.94).div(alpha).clamp());
    // sparks add light, and light does not wait for the water to be opaque
    const edge = smoothstep(0.0, 0.012, depth);
    return THREE.TSL.vec4(shown.add(spark.mul(f.oneMinus()).add(woken).div(max(alpha, 0.25))), alpha.mul(edge));
  })();
  seaMat.colorNode = seaShade;

  // a wheel, fine where you are and coarse at the horizon, with the dry land cut out
  function seaGeometry() {
    const radii = [1.6]; const fine = quest ? 0.36 : 0.27; while (radii.at(-1) < 25) radii.push(radii.at(-1) + fine); let g = fine; while (radii.at(-1) < 372) { g *= 1.17; radii.push(radii.at(-1) + g); }
    const n = quest ? 200 : 264, P = [], A = [], dry = [], idx = [], reach = tideAmp + REACH + 0.12;
    for (const r of radii) for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, x = Math.sin(a) * r, z = Math.cos(a) * r, [h, D, late] = map.sample(x, z);
      P.push(x, 0, z); A.push(h, D, late, r > 60 ? smooth(200, 60, r) : smooth(0.2, 1.4, -h)); dry.push(r < 28 && groundHeight(x, z) > reach); }
    for (let j = 0; j < radii.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n, c = a + n, d = b + n;
      if (!(dry[a] && dry[c] && dry[b])) idx.push(a, c, b); if (!(dry[b] && dry[c] && dry[d])) idx.push(b, c, d); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('aShore', new THREE.Float32BufferAttribute(A, 4)); geo.setIndex(idx); return geo;
  }
  const sea = new THREE.Mesh(seaGeometry(), seaMat); sea.name = 'sea'; sea.frustumCulled = false; sea.renderOrder = 1; sea.raycast = () => {};

  // ---- the sand -----------------------------------------------------------------------------
  // vertex colour: R sky seen from here (the baked shade), G how much the grass has it, B rocky islet
  const sandMat = new CoveMaterial({ near: true });
  {
    const P = positionWorld, p = P.xz.toVar(), h = P.y.sub(floorY).toVar(), M = place(p).toVar(), K = vertexColor().toVar();
    const n1 = noise(p.div(7.3)).toVar(), n2 = noise(p.div(1.7)).toVar(), dist = cameraPosition.sub(P).length().toVar();
    const above = h.sub(U.sea).toVar(), under = max(above.negate(), 0).toVar();

    // how long since the water was here
    const q = beat(float(0), M.b).toVar(), k = above.div(REACH).toVar(), bare = k.clamp().oneMinus().sqrt().mul(BACK).add(UP);       // the moment it was uncovered
    const since = fract(q.sub(bare).add(1)).div(SURF_HZ).toVar(), reached = smoothstep(1.02, 0.93, k).toVar();
    const film = reached.mul(exp(since.mul(-0.30))).toVar();                    // still a mirror
    const wetNow = max(reached.mul(exp(since.mul(-0.05))), smoothstep(0.01, -0.01, above)).toVar();
    const damp = smoothstep(U.damp.add(0.10), U.damp.sub(0.02), h.add(n2.r.sub(0.5).mul(0.05))).toVar();   // the tide's own mark
    // a shower wets it in spots, then altogether, and it dries the same way back
    const rained = spots(p, smoothstep(7, 3, dist)).toVar();
    const wet = max(max(wetNow, damp.mul(0.78)), rained.mul(0.74)).toVar();

    // ripples lie in patches, high and dry, and fainter on the bed
    const patch = smoothstep(0.30, 0.62, n1.r.mul(0.7).add(n2.g.mul(0.3))).toVar(), dry = wet.oneMinus();
    const rp = texture(sandT, vec2(p.x.mul(0.94).add(p.y.mul(0.34)), p.y.mul(0.94).sub(p.x.mul(0.34))).div(1.55)).toVar(), grain = texture(sandT, p.div(0.37)).a;
    const rough = patch.mul(dry).mul(0.75).add(smoothstep(0.02, 0.25, under).mul(0.30)).mul(K.g.oneMinus()).mul(smoothstep(24, 6, dist).mul(0.7).add(0.3)).toVar();
    const dents = noise(p.div(0.95)).ba.sub(0.5).mul(dry).mul(0.20).add(n2.ba.sub(0.5).mul(0.22)).mul(damp.mul(-0.7).add(1));

    // what a foot does to it: seen from the chair, gone by the water
    const near = smoothstep(6, 1.2, dist).mul(dry), pock = noise(p.div(0.19)).toVar();
    const mark = touch.sand(p).mul(K.g.oneMinus()).toVar(), dug = mark.z.negate().clamp().toVar(), kept = mark.z.abs().mul(3).clamp().oneMinus();
    const s = mark.xy.mul(1.5).add(rp.rg.sub(0.5).mul(rough).mul(0.52).mul(kept)).add(dents).add(pock.ba.sub(0.5).mul(near).mul(0.13));
    const N = normalize(normalWorldGeometry.add(vec3(s.x, 0, s.y).mul(smoothstep(40, 10, dist)))).toVar();

    const pale = mix(vec3(0.63, 0.495, 0.325), vec3(0.74, 0.625, 0.455), n1.g).mul(n2.r.mul(0.16).add(0.92));
    // what a hand turns up is cooler and damp
    const dark = mix(vec3(0.205, 0.142, 0.082), vec3(0.262, 0.188, 0.116), n2.r);
    const bed = mix(pale, dark, max(wet.mul(0.90), dug.mul(0.62))).mul(rp.b.sub(0.5).mul(rough).mul(0.34).add(1)).mul(grain.sub(0.5).mul(smoothstep(7, 1, dist)).mul(0.40).add(1)).mul(pock.r.sub(0.5).mul(near).mul(0.07).add(1));
    // the line of the last high water: weed, bark, crumbs of shell
    const line = h.sub(U.damp).sub(n1.r.sub(0.5).mul(0.10)).sub(0.03).toVar(), wrack = exp(line.mul(line).mul(-1100)).mul(smoothstep(0.46, 0.60, noise(p.div(0.62)).g)).mul(n2.g.mul(0.9).add(0.25)).clamp();
    const lined = mix(bed, vec3(0.085, 0.060, 0.032), wrack.mul(0.78));
    // foam the last wave left lying there
    const left = reached.mul(exp(since.mul(-0.55))).mul(smoothstep(0.55, 0.95, texture(foamT, p.div(1.1)).r)).mul(smoothstep(0.25, 0.9, k));
    const foamed = mix(lined, vec3(0.80, 0.78, 0.74), left.mul(0.55));
    // litter and roots under the grass
    const turf = K.g.mul(n2.g.mul(0.7).add(0.55)).clamp().toVar();
    const deepIn = smoothstep(0.62, 0.95, K.g.add(n2.r.sub(0.5).mul(0.30))).toVar(), litter = texture(litterT, vec2(p.x.mul(0.8).add(p.y.mul(0.6)), p.y.mul(0.8).sub(p.x.mul(0.6))).div(1.35)).rgb.mul(n1.g.mul(0.6).add(0.95));
    const ran = veils(p, U.time).mul(dry).mul(smoothstep(0.02, 0.12, above)).mul(K.g.oneMinus()).toVar(), dusted = mix(foamed.mul(gustNode(p).mul(dry).mul(0.20).oneMinus()), vec3(0.90, 0.80, 0.63), ran.mul(0.62));
    const col = mix(dusted, mix(mix(vec3(0.200, 0.150, 0.080), vec3(0.125, 0.145, 0.052), n1.g).mul(grain.mul(0.5).add(0.7)), litter, deepIn), turf.mul(0.86).add(deepIn.mul(0.12)));

    // under water: red goes first, and the light is thrown about
    const sink = exp(vec3(0.95, 0.20, 0.13).mul(under).negate());
    const t = U.time, w1 = texture(caustics[0], p.div(2.7).add(vec2(0.013, 0.009).mul(t)).add(n2.ba.sub(0.5).mul(0.05))).g, w2 = texture(caustics[1], p.div(3.9).sub(vec2(0.010, -0.007).mul(t))).g;
    const focus = smoothstep(0.02, 0.28, under).mul(exp(under.mul(-0.75)));
    const net = w1.mul(w2).mul(2.6).add(w1.mul(0.35)).mul(focus).mul(U.caustic);
    const albedo = col.mul(sink).mul(net.add(mix(1, 0.86, focus.mul(U.caustic)))).toVar();
    const V = normalize(cameraPosition.sub(P)), Nw = normalize(mix(N, normalWorldGeometry, 0.75)), f = max(dot(Nw, V), 0.04).oneMinus().pow(5).mul(0.9).add(0.03), R = reflect(V.negate(), Nw);
    const shine = film.mul(smoothstep(0.006, 0.0, under)).mul(0.95).add(wet.mul(0.10)).add(rained.mul(0.22)).mul(f);

    sandMat.normalNode = toView(N); sandMat.colorNode = albedo; sandMat.model.ao = K.r; sandMat.model.dent = dug.mul(0.40).oneMinus();
    sandMat.emissiveNode = Fn(() => skyColour(normalize(vec3(R.x, R.y.abs().add(0.02), R.z)), 3).mul(shine))();
  }

  // what a drop meets at p: the sand, or the sea
  const groundNode = p => { return max(texture(map.t, p.div(SPAN).add(0.5)).level(0).r, U.sea).add(floorY).add(0.004); };
  return { sea, seaMat, sandMat, fire, touch, groundNode, runUp: (t, late) => { const q = ((t * SURF_HZ + late) % 1 + 1) % 1, r = Math.min(1, Math.max(0, (q - UP) / BACK)); return REACH * (q < UP ? Math.sin(q / UP * Math.PI / 2) : 1 - r * r); }, RIPPLE, map, REACH,
    // the same run-up, for anything on the page that needs a number
    reachAt(t, x, z) { const late = map.sample(x, z)[2], q = ((t * SURF_HZ + late) % 1 + 1) % 1, r = Math.min(1, Math.max(0, (q - UP) / BACK)); return REACH * (q < UP ? Math.sin(q / UP * Math.PI / 2) : 1 - r * r); },
    causticAt: under => smooth(0.02, 0.28, under) * Math.exp(-under * 0.75) };
}
