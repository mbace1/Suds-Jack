// GL NEWS · Toko the newscaster, FLAT (owner, 6 Dec: "It's not looking good. Maybe more 2d looking, more crt filter. Try
// other colors. For toko mask as well"). The same clips and the same seam as clips.js (window.__clip), drawn in 2D:
// the house register — a Master System sprite is a FLAT FILL INSIDE A HARD BLACK LINE, so the shape lives in the
// silhouette; a 2600 sky is a stack of flat bars with hard seams. Then the picture goes through a real CRT: bloom,
// scanlines, an aperture grille, barrel curvature, a vignette and the rounded glass.
//   flat.html?clip=&layout=desk|slot|head&accent=HEX&suit=HEX&disc=HEX&ink=HEX[&crt=0][&green=1]
import { drawMasterBadge } from '../../../../../toko/js/master.js';

const Q = new URLSearchParams(location.search), CLIP = Q.get('clip') || 'idle', LAYOUT = Q.get('layout') || 'desk';
const hx = (k, d) => '#' + (Q.get(k) || d).replace('#', '');
const ACC = hx('accent', '4cb7e2'), SUIT = hx('suit', 'b58d5c'), DISC = hx('disc', 'f1eee6'), INK = hx('ink', '4cb7e2'), CRT = Q.get('crt') !== '0';
const W = LAYOUT === 'head' ? 720 : 1080, H = LAYOUT === 'head' ? 720 : 1920, FPS = 30, TAU = Math.PI * 2, LINE = '#07080c';
const FONT_DIR = '../../am/' + encodeURIComponent('代码工程') + '/lib/fonts/';
document.fonts.add(await new FontFace('Anton-400', `url(${FONT_DIR}Anton-400.woff)`).load());
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
const ease = { out: (k) => 1 - Math.pow(1 - clamp(k), 3), io: (k) => { k = clamp(k); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; },
  back: (k) => { k = clamp(k); const s = 1.9; return 1 + (s + 1) * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2); } };
const bump = (t, t0, d) => { const k = (t - t0) / d; return k <= 0 || k >= 1 ? 0 : Math.sin(k * Math.PI); };
// colour arithmetic, for the one shade step a flat palette gets
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, k) => { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], k)).toString(16).padStart(2, '0')).join(''); };
const dark = (h, k = 0.32) => mix(h, '#000000', k), light = (h, k = 0.25) => mix(h, '#ffffff', k);

// ------------------------------------------------------------------ the acting (the same clips as clips.js)
const blink = (t, at) => 1 - 0.94 * bump(t, at, 0.16);
const talk = (t) => 1 + 0.07 * Math.max(0, Math.sin(t * TAU * 3.0)) * (0.5 + 0.5 * Math.sin(t * TAU * 0.75 + 1));
const CLIPS = {
  idle:  { dur: 4.0, pose: (t) => ({ yaw: 0.10 * Math.sin(t * TAU / 4), pitch: 0.05 * Math.sin(t * TAU / 2), roll: 0.03 * Math.sin(t * TAU / 4 + 1), squash: blink(t, 2.6), grin: talk(t), y: 0.012 * Math.sin(t * TAU * 1.5) }) },
  open:  { dur: 3.0, pose: (t) => ({ lights: clamp((t - 0.25) / 0.2) * (t < 0.7 ? (Math.floor(t * 30) % 3 ? 1 : 0.35) : 1), y: lerp(-1.5, 0, ease.back((t - 0.8) / 0.5)), pop: 1 + 0.08 * bump(t, 1.25, 0.3), squash: blink(t, 1.9), grin: 1 + 0.1 * clamp((t - 1.3) / 0.3), yaw: 0.25 * (1 - ease.out((t - 0.8) / 1.0)), pitch: -0.05 }) },
  nod:   { dur: 2.0, pose: (t) => ({ pitch: 0.28 * (bump(t, 0.25, 0.45) + bump(t, 0.8, 0.45)), grin: 1.08, squash: blink(t, 1.45), yaw: 0.04 }) },
  wow:   { dur: 2.4, pose: (t) => ({ squash: t < 0.32 ? 1 - 0.94 * clamp(t / 0.12) : 1 + 0.16 * (1 - clamp((t - 0.32) / 1.2)), pop: 1 + 0.14 * ease.back((t - 0.32) / 0.25) * (1 - 0.5 * clamp((t - 1.2) / 1.0)), pitch: -0.2 * ease.out((t - 0.32) / 0.3), grin: 0.86, roll: 0.05 * Math.sin(t * 9) * (1 - clamp(t / 1.2)), y: 0.05 * ease.out((t - 0.32) / 0.3) }) },
  think: { dur: 2.6, pose: (t) => ({ roll: 0.26 * ease.io(t / 0.5) * (1 - ease.io((t - 2.1) / 0.4)), yaw: -0.22 * ease.io(t / 0.7), pitch: -0.08, squash: 0.55 + 0.1 * Math.sin(t * 2), grin: 0.9 }) },
  laugh: { dur: 2.4, pose: (t) => ({ y: 0.05 * Math.abs(Math.sin(t * TAU * 2.5)) * (1 - clamp((t - 1.8) / 0.5)), grin: 1.16 + 0.05 * Math.sin(t * TAU * 5), squash: 0.42, roll: 0.07 * Math.sin(t * TAU * 2.5), pitch: -0.1 }) },
  nope:  { dur: 2.2, pose: (t) => ({ yaw: 0.42 * Math.sin(clamp((t - 0.2) / 1.4) * TAU * 2) * (1 - clamp((t - 1.2) / 0.5)), grin: 0.84, squash: 0.7, pitch: 0.06 }) },
  throw: { dur: 1.6, pose: (t) => ({ pitch: -0.42 * ease.io(t / 0.5), yaw: 0.12 * ease.io(t / 0.5), grin: 1.08, squash: blink(t, 0.15), y: 0.03 * ease.io(t / 0.5), whip: ease.io((t - 0.8) / 0.7), flash: clamp((t - 1.25) / 0.3) }) },
  back:  { dur: 1.4, pose: (t) => ({ flash: 1 - clamp(t / 0.3), whip: 1 - ease.out(t / 0.7), pitch: -0.42 * (1 - ease.out((t - 0.3) / 0.6)), grin: 1.05, squash: blink(t, 1.0) }) },
  outro: { dur: 3.0, pose: (t) => ({ grin: 1.12, pop: 1 + 0.08 * bump(t, 0.3, 0.35), squash: t > 1.2 && t < 1.5 ? 0.08 : 1, roll: 0.1 * bump(t, 1.15, 0.5), lights: 1 - 0.8 * ease.io((t - 1.7) / 0.9), y: -0.02 * ease.io((t - 1.7) / 1.0) }) },
};
const C = CLIPS[CLIP] || CLIPS.idle, DUR = C.dur;

const out = document.createElement('canvas'); out.width = W; out.height = H; document.body.appendChild(out); out.style.width = '100%';
const g = out.getContext('2d');
const R = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const ink = (lw = 10) => { g.lineWidth = lw; g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = LINE; };
const shape = (pts, fill, lw = 10) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = fill; g.fill(); if (lw) { ink(lw); g.stroke(); } };

// ------------------------------------------------------------------ Toko: the flat badge in a hard black ring
// three heads (owner, 6 Dec: "an alternative option, pixelated or triangle low poly version of my face"): ?head=
//   badge  the flat badge in a hard black ring
//   pixel  the same badge drawn at 30 px and blown up, nearest-neighbour: a sprite
//   poly   a faceted solid: the disc a low dome, the strokes raised off it, Delaunay-triangulated and FLAT-shaded per
//          triangle from one key light, so it turns as a real object (yaw/pitch rotate the vertices) — a 1990s-polygon
//          read built from the traced master and nothing else
const HEAD = Q.get('head') || 'badge', BR = 128, bc = document.createElement('canvas'); bc.width = bc.height = BR * 2;
const bg2 = bc.getContext('2d', { willReadFrequently: true });
function badgeAt(p) { bg2.clearRect(0, 0, BR * 2, BR * 2); drawMasterBadge(bg2, BR, BR, BR - 1, { ground: DISC, ink: INK, squash: p.squash ?? 1, grin: p.grin ?? 1 }); return bg2.getImageData(0, 0, BR * 2, BR * 2).data; }
const inkAt = (D, x, y) => { const X = Math.round((x + 1) * (BR - 1)), Y = Math.round((y + 1) * (BR - 1)), i = (Y * BR * 2 + X) * 4; const ir = rgb(INK), dr = rgb(DISC);
  const di = Math.hypot(D[i] - ir[0], D[i + 1] - ir[1], D[i + 2] - ir[2]), dd = Math.hypot(D[i] - dr[0], D[i + 1] - dr[1], D[i + 2] - dr[2]); return di < dd ? 1 : 0; };
// the mesh: rings of points over the disc plus a dense jittered field, so strokes land on many small facets
const MESH = (() => { const r = R(42), P = [];
  for (let k = 0; k < 40; k++) { const a = k / 40 * TAU + (r() - 0.5) * 0.02, q = 1 - r() * 0.006; P.push([Math.cos(a) * q, Math.sin(a) * q]); }   // jittered: co-circular points break Bowyer-Watson
  for (let k = 0; k < 28; k++) { const a = k / 28 * TAU + 0.1 + (r() - 0.5) * 0.03, q = 0.86 + (r() - 0.5) * 0.01; P.push([Math.cos(a) * q, Math.sin(a) * q]); }
  for (let i = 0; i < 170; i++) { let x, y; do { x = r() * 2 - 1; y = r() * 2 - 1; } while (x * x + y * y > 0.74); P.push([x, y]); }
  // and points ON the stroke edges of the face at rest, so a facet boundary runs along every edge of the drawing
  const D0 = badgeAt({}), st = 0.045; for (let y = -0.9; y < 0.9; y += st) for (let x = -0.9; x < 0.9; x += st) { const a0 = inkAt(D0, x, y);
    if (a0 !== inkAt(D0, x + st, y) || a0 !== inkAt(D0, x, y + st)) P.push([x + st * 0.5 + (r() - 0.5) * 0.01, y + st * 0.5 + (r() - 0.5) * 0.01]); }
  // Bowyer-Watson
  const T = [[P.length, P.length + 1, P.length + 2]], V = P.concat([[-100, -100], [100, -100], [0, 100]]);
  const circ = ([a, b, c]) => { const [ax, ay] = V[a], [bx, by] = V[b], [cx, cy] = V[c], d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
    const ux = ((ax * ax + ay * ay) * (by - cy) + (bx * bx + by * by) * (cy - ay) + (cx * cx + cy * cy) * (ay - by)) / d, uy = ((ax * ax + ay * ay) * (cx - bx) + (bx * bx + by * by) * (ax - cx) + (cx * cx + cy * cy) * (bx - ax)) / d;
    return [ux, uy, (ax - ux) ** 2 + (ay - uy) ** 2]; };
  let tris = T.map((t) => ({ t, c: circ(t) }));
  for (let i = 0; i < P.length; i++) { const [px, py] = P[i], bad = [], keep = [];
    for (const o of tris) ((px - o.c[0]) ** 2 + (py - o.c[1]) ** 2 < o.c[2] ? bad : keep).push(o);
    const edges = new Map(); for (const o of bad) for (const [a, b] of [[o.t[0], o.t[1]], [o.t[1], o.t[2]], [o.t[2], o.t[0]]]) { const k = a < b ? a + ',' + b : b + ',' + a; edges.set(k, edges.has(k) ? null : [a, b]); }
    tris = keep; for (const e of edges.values()) if (e) { const t = [e[0], e[1], i]; tris.push({ t, c: circ(t) }); } }
  return { P, T: tris.map((o) => o.t).filter((t) => t.every((v) => v < P.length)) }; })();
const LIGHT = (() => { const l = [-0.45, -0.6, 0.66], n = Math.hypot(...l); return l.map((v) => v / n); })();
function polyHead(r, p) {
  const D = badgeAt(p), yaw = (p.yaw || 0) * 1.3, pitch = (p.pitch || 0) * 1.3, cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const Z = MESH.P.map(([x, y]) => { const d = Math.max(0, 1 - x * x - y * y); return 0.34 * Math.sqrt(d) + (inkAt(D, x * 0.985, y * 0.985) ? 0.11 : 0); });
  const Q3 = MESH.P.map(([x, y], i) => { const z = Z[i], x1 = x * cyw + z * syw, z1 = -x * syw + z * cyw, y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp; return [x1, y1, z2]; });
  const faces = MESH.T.map((t) => { const [a, b, c] = t.map((k) => Q3[k]); const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; n = n.map((q) => q / l); if (n[2] < 0) n = n.map((q) => -q);
    const [mx, my] = [0, 1].map((k) => (MESH.P[t[0]][k] + MESH.P[t[1]][k] + MESH.P[t[2]][k]) / 3);
    // a facet takes the colour most of its corners and its centre agree on
    const votes = inkAt(D, mx, my) * 2 + t.reduce((s2, k) => s2 + inkAt(D, MESH.P[k][0] * 0.985, MESH.P[k][1] * 0.985), 0);
    return { t, z: (a[2] + b[2] + c[2]) / 3, col: votes >= 3 ? INK : DISC, lam: Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) }; }).sort((A, B) => A.z - B.z);
  for (const f of faces) { const [a, b, c] = f.t.map((k) => Q3[k]); const k2 = 0.42 + 0.72 * f.lam;
    g.beginPath(); g.moveTo(a[0] * r, a[1] * r); g.lineTo(b[0] * r, b[1] * r); g.lineTo(c[0] * r, c[1] * r); g.closePath();
    g.fillStyle = k2 > 1 ? light(f.col, Math.min(0.6, (k2 - 1) * 1.6)) : dark(f.col, 1 - k2); g.fill(); g.strokeStyle = g.fillStyle; g.lineWidth = 1.2; g.stroke(); }
}
// head=face: a low-poly HUMAN head (owner, 6 Dec: "alternative low poly floating face with Mikael Haveri as the model").
// Modelled on the owner's two public speaker photos (pocketgamer.biz speaker spotlights, 2014 and 2018; owner asked for
// his own likeness, 6 Dec): a broad, full face; strawberry-blond hair swept up into a quiff over short sides; dark
// rectangular glasses; a blond goatee and moustache; fair, ruddy skin. A 14×10 deformed sphere, flat-shaded.
const SKIN = hx('skin', 'e9b79c'), HAIR = hx('hair', 'b9834a'), BEARD = hx('beard', 'c4925a'), FLOAT = Q.get('host') === 'float';
const FACE = (() => { const LON = 14, LAT = 10, V = [], T = [];
  for (let j = 0; j <= LAT; j++) for (let i = 0; i < LON; i++) { const ph = j / LAT * Math.PI, th = (i + (j % 2) * 0.5) / LON * TAU; let x = Math.sin(ph) * Math.sin(th), y = Math.cos(ph), z = Math.sin(ph) * Math.cos(th);
    x *= 0.9; z *= 0.9; if (z > 0.45) z = 0.45 + (z - 0.45) * 0.75;                                   // broad, with a flatter front
    if (y < -0.15) { const t = clamp((-0.15 - y) / 0.85); x *= 1 - 0.3 * t * t; z *= 1 - 0.22 * t; if (z > 0) z += 0.08 * t; y *= 0.98; }   // full cheeks, a round jaw
    if (y > 0.5) { const t = clamp((y - 0.5) / 0.5); y += 0.2 * t * clamp(0.6 + z); z += 0.16 * t * clamp(0.5 + z); x *= 1 + 0.04 * t; }   // the quiff: the crown lifts up and forward
    V.push([x, y, z]); }
  for (let j = 0; j < LAT; j++) for (let i = 0; i < LON; i++) { const a = j * LON + i, b = j * LON + (i + 1) % LON, c = a + LON, d = b + LON; if (j % 2) { T.push([a, b, d], [a, d, c]); } else { T.push([a, b, c], [b, d, c]); } }
  return { V, T }; })();
function faceHead(r, p) {
  const yaw = (p.yaw || 0) * 1.5, pitch = (p.pitch || 0) * 1.2, cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const rot = ([x, y, z]) => { const x1 = x * cyw + z * syw, z1 = -x * syw + z * cyw; return [x1, y * cp - z1 * sp, y * sp + z1 * cp]; };
  const F = [];
  const add = (pts, col, bias = 0) => { const P = pts.map(rot), [a, b, c] = P, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; n = n.map((q) => q / l);
    const cz = P.reduce((s2, q) => s2 + q[2], 0) / P.length, cx = P.reduce((s2, q) => s2 + q[0], 0) / P.length, cy = P.reduce((s2, q) => s2 + q[1], 0) / P.length;
    if (n[0] * cx + n[1] * cy + n[2] * cz < 0) n = n.map((q) => -q);   // outward
    if (n[2] < -0.05 && !bias) return;                                  // back faces
    F.push({ P, z: cz + bias, col, lam: Math.max(0, n[0] * LIGHT[0] - n[1] * LIGHT[1] + n[2] * LIGHT[2]) }); };
  for (const t of FACE.T) { const P = t.map((k) => FACE.V[k]), my = (P[0][1] + P[1][1] + P[2][1]) / 3, mz = (P[0][2] + P[1][2] + P[2][2]) / 3, mx = (P[0][0] + P[1][0] + P[2][0]) / 3;
    const hair = my > 0.5 || (mz < 0.05 && my > -0.05) || (my > 0.4 && Math.abs(mx) > 0.6), side = hair && my < 0.5 && mz > -0.5;
    const beard = mz > 0.3 && my < -0.52 && Math.abs(mx) < 0.34;   // the goatee
    add(P, hair ? (side ? dark(HAIR, 0.25) : HAIR) : beard ? BEARD : SKIN); }
  const quad = (cx, cy, z, w, h, col, tilt = 0) => add([[cx - w, cy + h + tilt, z], [cx + w, cy + h - tilt, z], [cx + w, cy - h - tilt, z], [cx - w, cy - h + tilt, z]], col, 0.3);
  const sq = p.squash ?? 1, gr = p.grin ?? 1;
  const GL = '#15161c', gx = 0.31, gw = 0.2, gh = 0.125, gz = 0.9, ft = 0.028;
  for (const sx of [-1, 1]) { quad(sx * 0.3, 0.1, 0.8, 0.09, 0.04 * Math.min(1.3, sq), '#f3efe6'); quad(sx * 0.3, 0.1, 0.81, 0.04, 0.04 * Math.min(1.3, sq), '#4d6f86');   // eye, a blue-grey iris
    quad(sx * 0.3, 0.27, 0.8, 0.13, 0.02, dark(HAIR, 0.1), sx * (0.03 + (1 - Math.min(1, sq)) * 0.02));
    quad(sx * gx, 0.09 + gh, gz, gw, ft, GL); quad(sx * gx, 0.09 - gh, gz, gw, ft * 0.8, GL); quad(sx * (gx - gw), 0.09, gz, ft, gh, GL); quad(sx * (gx + gw), 0.09, gz, ft, gh, GL);   // the frame: four bars
    add([[sx * (gx + gw), 0.13, gz], [sx * 0.86, 0.15, 0.1], [sx * 0.86, 0.1, 0.1], [sx * (gx + gw), 0.08, gz]], GL, 0.25);   /* the temple, back to the ear */ add([[sx * 0.8, 0.12, 0.02], [sx * 0.9, 0.02, -0.06], [sx * 0.8, -0.16, 0.02]], dark(SKIN, 0.12), 0.01); }   // brow, ear
  add([[0, 0.12, 0.76], [-0.1, -0.2, 0.76], [0, -0.16, 1.0]], light(SKIN, 0.08), 0.3); add([[0, 0.12, 0.76], [0.1, -0.2, 0.76], [0, -0.16, 1.0]], dark(SKIN, 0.1), 0.3); add([[-0.1, -0.2, 0.76], [0.1, -0.2, 0.76], [0, -0.16, 1.0]], dark(SKIN, 0.25), 0.3);   // the nose: a pyramid
  quad(0, 0.11, gz, 0.11, ft * 0.8, GL);   // the bridge
  const mw = 0.17 * gr, mo = 0.02 + Math.max(0, gr - 1) * 0.5; quad(0, -0.36, 0.8, 0.2, 0.035, BEARD); quad(0, -0.47, 0.79, mw, mo, '#7a3a34');   // the moustache, the mouth add([[-mw, -0.47, 0.79], [-mw - 0.05, -0.47 + (gr - 0.95) * 0.5, 0.76], [-mw, -0.47 - mo, 0.79]], '#7a3a34', 0.3); add([[mw, -0.47, 0.79], [mw + 0.05, -0.47 + (gr - 0.95) * 0.5, 0.76], [mw, -0.47 - mo, 0.79]], '#7a3a34', 0.3);
  F.sort((A, B) => A.z - B.z);
  for (const f of F) { const k2 = 0.5 + 0.66 * f.lam; g.beginPath(); f.P.forEach((q, i) => (i ? g.lineTo(q[0] * r, -q[1] * r) : g.moveTo(q[0] * r, -q[1] * r))); g.closePath();
    g.fillStyle = k2 > 1 ? light(f.col, Math.min(0.5, (k2 - 1) * 1.4)) : dark(f.col, 1 - k2); g.fill(); g.strokeStyle = g.fillStyle; g.lineWidth = 1.2; g.stroke(); }
}
function head(cx, cy, r, p) {
  g.save(); g.translate(cx, cy); g.rotate(p.roll || 0);
  if (HEAD === 'face') { g.scale(p.pop || 1, p.pop || 1); faceHead(r * 1.12, p); g.restore(); return; }
  if (HEAD === 'poly') { g.scale(p.pop || 1, p.pop || 1); polyHead(r, p); g.restore(); return; }
  const sx = 1 - Math.abs(p.yaw || 0) * 0.35, sy = 1 - Math.abs(p.pitch || 0) * 0.25; g.scale(sx * (p.pop || 1), sy * (p.pop || 1));
  if (HEAD === 'pixel') { const N = 30, pc = document.createElement('canvas'); pc.width = pc.height = N; const pg = pc.getContext('2d');
    drawMasterBadge(pg, N / 2 + (p.yaw || 0) * N * 0.25, N / 2 + (p.pitch || 0) * N * 0.3, N / 2 - 1.5, { ground: DISC, ink: INK, squash: p.squash ?? 1, grin: p.grin ?? 1 });
    const D = pg.getImageData(0, 0, N, N); const ir = rgb(INK), dr = rgb(DISC); for (let i = 0; i < D.data.length; i += 4) { const q = D.data, c = Math.hypot(q[i] - ir[0], q[i + 1] - ir[1], q[i + 2] - ir[2]) < Math.hypot(q[i] - dr[0], q[i + 1] - dr[1], q[i + 2] - dr[2]) ? ir : dr; q[i] = c[0]; q[i + 1] = c[1]; q[i + 2] = c[2]; q[i + 3] = q[i + 3] > 110 ? 255 : 0; }   // two colours, hard edges: a sprite has no antialiasing pg.putImageData(D, 0, 0);   // hard edges: a sprite has no antialiasing
    const ol = document.createElement('canvas'); ol.width = ol.height = N + 2; const og = ol.getContext('2d');   // a one-pixel black outline, Master System style
    for (const [dx, dy] of [[0, 1], [2, 1], [1, 0], [1, 2]]) og.drawImage(pc, dx, dy); og.globalCompositeOperation = 'source-in'; og.fillStyle = LINE; og.fillRect(0, 0, N + 2, N + 2); og.globalCompositeOperation = 'source-over'; og.drawImage(pc, 1, 1);
    const s2 = (2 * r + 18) / N, M = N + 2, O = og.getImageData(0, 0, M, M).data;   // blown up as squares, never resampled: smoothing flags are not honoured everywhere
    for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) { const i = (y * M + x) * 4; if (O[i + 3] < 128) continue; g.fillStyle = `rgb(${O[i]},${O[i + 1]},${O[i + 2]})`; g.fillRect(-s2 * M / 2 + x * s2, -s2 * M / 2 + y * s2, s2 + 0.6, s2 + 0.6); }
    g.restore(); return; }
  g.beginPath(); g.arc(0, 0, r + 9, 0, TAU); g.fillStyle = LINE; g.fill();
  drawMasterBadge(g, (p.yaw || 0) * r * 0.5, (p.pitch || 0) * r * 0.6, r, { ground: DISC, ink: INK, squash: p.squash ?? 1, grin: p.grin ?? 1 });
  g.beginPath(); g.arc(-r * 0.32, -r * 0.42, r * 0.22, 0, TAU); g.fillStyle = 'rgba(255,255,255,.16)'; g.fill();   // one hard highlight: plastic, not paint
  g.restore();
}

// ------------------------------------------------------------------ the anchor: one silhouette, two tones of cloth
function anchor(cx, deskY, s, p) {
  const lift = (p.y || 0) * 480 * s, top = deskY - 430 * s + lift, sw = 330 * s, ox = (p.yaw || 0) * 30 * s;
  g.save(); g.translate(cx + ox, 0);
  const SH = dark(SUIT, 0.3), LP = dark(SUIT, 0.18);
  // the jacket: padded 80s shoulders that fall straight into the arms, cut off by the desk
  shape([[-sw, deskY + 20], [-sw - 8 * s, top + 120 * s], [-sw + 30 * s, top + 40 * s], [-sw + 120 * s, top + 8 * s], [-90 * s, top - 6 * s], [90 * s, top - 6 * s], [sw - 120 * s, top + 8 * s], [sw - 30 * s, top + 40 * s], [sw + 8 * s, top + 120 * s], [sw, deskY + 20]], SUIT, 12 * s);
  // the arm on the shadow side, as ONE flat darker tone
  shape([[sw - 120 * s, top + 70 * s], [sw - 10 * s, top + 120 * s], [sw - 6 * s, deskY + 20], [sw - 140 * s, deskY + 20]], SH, 0);
  ink(6 * s); g.beginPath(); g.moveTo(-sw + 130 * s, top + 80 * s); g.lineTo(-sw + 150 * s, deskY); g.moveTo(sw - 130 * s, top + 80 * s); g.lineTo(sw - 150 * s, deskY); g.stroke();   // where the arms meet the body
  // shirt and tie
  shape([[-78 * s, top - 4 * s], [78 * s, top - 4 * s], [0, top + 230 * s]], '#efe9dd', 8 * s);
  shape([[-26 * s, top + 4 * s], [26 * s, top + 4 * s], [17 * s, top + 44 * s], [-17 * s, top + 44 * s]], ACC, 7 * s);
  shape([[-17 * s, top + 44 * s], [17 * s, top + 44 * s], [36 * s, top + 196 * s], [0, top + 238 * s], [-36 * s, top + 196 * s]], ACC, 7 * s);
  shape([[0, top + 44 * s], [17 * s, top + 44 * s], [36 * s, top + 196 * s], [0, top + 238 * s]], dark(ACC, 0.25), 0);
  // wide notched lapels, in the second tone
  for (const sx of [-1, 1]) shape([[sx * 82 * s, top - 4 * s], [sx * 150 * s, top - 2 * s], [sx * 192 * s, top + 150 * s], [sx * 150 * s, top + 168 * s], [sx * 186 * s, top + 196 * s], [sx * 4 * s, top + 330 * s], [sx * 4 * s, top + 244 * s]], LP, 9 * s);
  if (HEAD === 'face') shape([[-46 * s, top - 70 * s], [46 * s, top - 70 * s], [52 * s, top + 40 * s], [0, top + 90 * s], [-52 * s, top + 40 * s]], dark(SKIN, 0.22), 8 * s);   // the neck
  g.restore();
  head(cx + ox * 1.6, top - (HEAD === 'face' ? 190 : 150) * s, 168 * s, p);
}

// ------------------------------------------------------------------ the set
function studio(t, p, L) {
  const SLOT = LAYOUT === 'slot', wh = p.whip || 0;
  g.save(); g.translate(0, wh * 1300);
  // the sky behind everything: hard bars toward the accent, never a gradient
  const bars = 9; for (let i = 0; i < bars; i++) { g.fillStyle = mix('#05060b', dark(ACC, 0.55), (i / (bars - 1)) * 0.75 * L); g.fillRect(0, -1400 + i * ((H + 1400) / bars), W, (H + 1400) / bars + 1); }
  // above the frame, for the whip: a gantry of lamps
  for (let i = 0; i < 6; i++) { const x = 90 + i * 180; shape([[x - 50, -1180], [x + 50, -1180], [x + 70, -1060], [x - 70, -1060]], '#1b1f2c', 8); g.beginPath(); g.arc(x, -1050, 34, 0, Math.PI); g.fillStyle = light(ACC, 0.6); g.fill(); }
  // the screen wall: a hard frame and a grid of cells in the accent
  const wx = 70, wy = SLOT ? 820 : 260, ww = W - 140, whh = SLOT ? 700 : 900, r = R(11);
  shape([[wx, wy], [wx + ww, wy], [wx + ww, wy + whh], [wx, wy + whh]], '#0b0d15', 12);
  const cw = 64, cols = Math.floor((ww - 40) / cw), rows = Math.floor((whh - 40) / cw);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const on = r() < 0.36, ph = r() * TAU, sp = 0.4 + r(); if (!on) continue; const a = 0.5 + 0.5 * Math.sin(t * sp * 2 + ph);
    g.fillStyle = a > 0.6 ? ACC : dark(ACC, 0.55); g.globalAlpha = L; g.fillRect(wx + 24 + x * cw, wy + 24 + ((y * cw + t * 20) % (rows * cw)), cw - 14, cw - 14); g.globalAlpha = 1; }
  // the sign
  if (!SLOT) { shape([[250, 70], [830, 70], [830, 220], [250, 220]], '#0b0d15', 12); g.font = '400 128px Anton-400'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#f1eee6'; g.fillText('GL', 380, 150); g.fillStyle = ACC; g.fillText('NEWS', 625, 150); }
  // the anchor, then the desk over him
  const deskY = SLOT ? 1500 : 1430, s = SLOT ? 0.82 : 1;
  if (FLOAT) {   // design 2 (owner: "like the power rangers boss or the PS3 face... facing the viewer"): a giant head in a column of light, straight on
    const bob = Math.sin(t * TAU * 0.4) * 10, R0 = 330 * s, hy = deskY - 520 * s + bob - (p.y || 0) * 480 * s, cx = W / 2;
    if ((p.y || 0) > -1.2) {
      for (let k = 0; k < 5; k++) { g.fillStyle = ACC; g.globalAlpha = 0.07 + 0.05 * k + 0.02 * Math.sin(t * 5 + k); const w = (430 - k * 70) * s; g.fillRect(cx - w, wy - 40, w * 2, deskY - wy + 40); } g.globalAlpha = 1;   // the tube: hard bars of light, brighter toward the core
      shape([[cx - 450 * s, deskY - 30], [cx + 450 * s, deskY - 30], [cx + 480 * s, deskY + 4], [cx - 480 * s, deskY + 4]], '#1b1f2c', 10); g.fillStyle = light(ACC, 0.5); g.fillRect(cx - 420 * s, deskY - 22, 840 * s, 8);   // the emitter
      head(cx, hy, R0, { ...p, yaw: (p.yaw || 0) * 0.25, pitch: (p.pitch || 0) * 0.4, roll: (p.roll || 0) * 0.3 });
      // the signal: the head wobbles in slices, and the tube's light lies over it in lines
      const x0 = Math.round(cx - R0 * 1.25), bw = Math.round(R0 * 2.5), y0 = Math.round(hy - R0 * 1.3), bh = Math.round(R0 * 2.75);
      for (let y = 0; y < bh; y += 6) { const off = Math.round(Math.sin((y0 + y) * 0.021 + t * 4.2) * 5 + (Math.sin(t * 9 + y * 0.3) > 0.985 ? 22 : 0)); if (off) g.drawImage(out, x0, y0 + y, bw, 6, x0 + off, y0 + y, bw, 6); }
      g.fillStyle = ACC; for (let y = 0; y < bh; y += 8) { g.globalAlpha = 0.08 + 0.04 * Math.sin(y * 0.05 - t * 6); g.fillRect(x0, y0 + y, bw, 3); } g.globalAlpha = 1;
      g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x0, y0, bw, bh);   // held down a stop: the tube's bloom would wash the face out
    } }
  else if ((p.y || 0) > -1.2) anchor(W / 2, deskY, s, p);
  shape([[-20, deskY], [W + 20, deskY], [W + 20, deskY + 60], [-20, deskY + 60]], '#2a3044', 12);   // the top
  shape([[40, deskY + 60], [W - 40, deskY + 60], [W - 40, H + 40], [40, H + 40]], '#141826', 12);   // the front
  g.fillStyle = L > 0.2 ? ACC : dark(ACC, 0.5); g.fillRect(40, deskY + 150, W - 80, 22);
  g.fillStyle = light('#2a3044', 0.15); g.fillRect(-20, deskY + 6, W + 40, 10);
  shape([[150, deskY - 14], [330, deskY - 22], [338, deskY - 2], [158, deskY + 4]], '#d8d1bf', 7);   // the papers
  g.restore();
  if (L < 1) { g.fillStyle = `rgba(0,0,0,${(1 - L) * 0.85})`; g.fillRect(0, 0, W, H); }
}

// ------------------------------------------------------------------ the tube
const small = document.createElement('canvas');
function tube(t) {
  // bloom: a small blurred copy added back
  small.width = W / 8; small.height = H / 8; const sc = small.getContext('2d'); sc.filter = 'blur(3px)'; sc.drawImage(out, 0, 0, small.width, small.height);
  g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.62; g.imageSmoothingEnabled = true; g.drawImage(small, 0, 0, W, H); g.restore();
  // everything else in ONE pixel pass on the CPU (canvas compositing tricks rendered black under SwiftShader):
  // barrel curvature, the red and blue guns two pixels apart, an aperture grille, scanlines, vignette, rounded glass
  const src = g.getImageData(0, 0, W, H).data, dst = g.createImageData(W, H), d = dst.data, K = 0.12, CR = 90, f = Math.floor(t * 30), wob = (y) => Math.sin(y * 0.013 + t * 7) * 1.6 + (Math.abs(((t * 0.21) % 1.2) * H - y) < 26 ? Math.sin(y * 0.9 + f) * 9 : 0);
  for (let y = 0; y < H; y++) {
    const v = y / (H - 1) * 2 - 1, scan = (y + (f & 1)) % 6 >= 3 ? 0.42 : 1, wx = wob(y);   // heavier lines that crawl a row a frame, and a wobble with a torn band
    for (let x = 0; x < W; x++) {
      const u = x / (W - 1) * 2 - 1, i = (y * W + x) * 4;
      const su = u * (1 + K * v * v), sv = v * (1 + K * u * u);   // where this point of the glass looks into the flat picture
      const sx = Math.round((su + 1) / 2 * (W - 1) + wx), sy = Math.round((sv + 1) / 2 * (H - 1));
      const ex = Math.min(x, W - 1 - x), ey = Math.min(y, H - 1 - y);
      let inside = sx >= 5 && sx < W - 5 && sy >= 0 && sy < H && ex > 6 && ey > 6;
      if (inside && ex < CR && ey < CR) { const dx = CR - ex, dy = CR - ey; inside = dx * dx + dy * dy < CR * CR; }
      if (!inside) { d[i] = d[i + 1] = d[i + 2] = 0; d[i + 3] = 255; continue; }
      const j = (sy * W + sx) * 4, rr = u * u * 0.55 + v * v * 0.45, vig = 1 - 0.9 * Math.min(1, Math.max(0, rr - 0.18) / 0.82);
      const m = x % 3, k = scan * vig * 1.32;   // a slot mask: each column favours one gun
      d[i] = src[j + 16] * k * (m === 0 ? 1.08 : 0.8); d[i + 1] = src[j + 1] * k * (m === 1 ? 1.08 : 0.8); d[i + 2] = src[j - 14] * k * (m === 2 ? 1.08 : 0.8); d[i + 3] = 255;
    }
  }
  g.putImageData(dst, 0, 0);
  // a slow roll bar and grain, on the glass
  const rb = ((t * 0.35) % 1.4 - 0.2) * H; const gr = g.createLinearGradient(0, rb - 120, 0, rb + 120); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,.09)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, rb - 120, W, 240);
  const gl = g.createRadialGradient(W * 0.28, H * 0.16, 10, W * 0.28, H * 0.16, W * 0.6); gl.addColorStop(0, 'rgba(255,255,255,.08)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.fillRect(0, 0, W, H);   // the room on the glass
  const r = R(1 + Math.floor(t * 30)); g.fillStyle = 'rgba(255,255,255,.09)'; for (let i = 0; i < 6000; i++) g.fillRect(70 + r() * (W - 140), 70 + r() * (H - 140), 2, 2);
}

let frame;
if (LAYOUT === 'head') {
  frame = (t) => { const p = C.pose(Math.floor(t * 12) / 12); g.clearRect(0, 0, W, H); head(W / 2, H / 2 - (p.y || 0) * 300, 300, p);
    if (CRT) { g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(0,0,0,.35)'; for (let y = 0; y < H; y += 5) g.fillRect(0, y + 3, W, 2); g.restore(); }
    return out; };
} else {
  frame = (t) => {
    const p = C.pose(Math.floor(t * 12) / 12), L = p.lights ?? 1;   // on twos, like the clay
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); studio(t, p, L);
    if (p.flash) { g.fillStyle = ACC; g.globalAlpha = clamp(p.flash); g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    if (LAYOUT === 'slot') { const x = 60, y = 250, w = 960, h = 540; shape([[x - 20, y - 20], [x + w + 20, y - 20], [x + w + 20, y + h + 20], [x - 20, y + h + 20]], '#141826', 12); g.fillStyle = ACC; g.fillRect(x - 8, y - 8, w + 16, h + 16); }
    if (CRT) tube(t);
    if (LAYOUT === 'slot') { const x = 60, y = 250, w = 960, h = 540; if (Q.get('green') === '1') { g.fillStyle = '#00ff00'; g.fillRect(x, y, w, h); } else g.clearRect(x, y, w, h); }
    return out;
  };
}
window.__clip = { fps: FPS, frames: Math.round(DUR * FPS), dur: DUR, w: W, h: H, clips: Object.keys(CLIPS), frame(i) { return frame(i / FPS).toDataURL('image/png'); } };
window.__ready = true;
