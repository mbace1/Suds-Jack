// What stands on the horizon: one figure a wave, drawn in lines. Not a place and
// not a thing: a triangle, a spiral, a sun, a star. Units: x -46..46, y 0 on the
// horizon, about 25 tall. `hot` lines take the wave's second colour.
const TAU = Math.PI * 2;
function pen() {
  const out = [], o = {
    out,
    line(ax, ay, bx, by, k = 1, hot = 0) { out.push([ax, ay, bx, by, k, hot]); return o; },
    path(p, k = 1, hot = 0, shut = false) { for (let i = 1; i < p.length; i++) o.line(...p[i - 1], ...p[i], k, hot); if (shut) o.line(...p[p.length - 1], ...p[0], k, hot); return o; },
    arc(x, y, r, a0 = 0, a1 = TAU, k = 1, hot = 0, n = 28, sy = 1) { let p; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, q = [x + Math.cos(a) * r, y + Math.sin(a) * r * sy]; if (p) o.line(...p, ...q, k, hot); p = q; } return o; },
    box(x, y, w, h, k = 1, hot = 0) { return o.path([[x, y], [x, y + h], [x + w, y + h], [x + w, y]], k, hot); },
  };
  return o;
}
// a sun with bars across it
function barred(P, x, y, r, hot = 1) { P.arc(x, y, r, 0, TAU, 1.1, hot, 40); for (let i = 0; i < 7; i++) { const dy = -r * (.02 + i * .14), w = Math.sqrt(Math.max(0, r * r - dy * dy)); if (y + dy > .3) P.line(x - w, y + dy, x + w, y + dy, .5 + i * .07, hot); } }
const along = (P, n, f, k, hot = 0) => { let p; for (let i = 0; i <= n; i++) { const q = f(i / n); if (p && Math.min(p[1], q[1]) >= -.01) P.line(...p, ...q, typeof k === 'function' ? k(i / n) : k, typeof hot === 'function' ? hot(i / n) : hot); p = q; } };
// low lines at both sides, so the figure stands on something
const hills = (P, k = .45) => { for (let j = 0; j < 3; j++) for (const d of [-1, 1]) P.line(d * (24 + j * 5), 0, d * 46, 2.4 - j * .7 + (d > 0 ? .5 : 0), k * (1 - j * .25)); };

// a triangle turning inside itself
const prism = P => { let T = [[-25, 0], [25, 0], [0, 27]]; for (let i = 0; i < 17; i++) { P.path(T, i ? .95 - i * .03 : 1.3, i % 3 === 2 ? 1 : 0, true); T = T.map((a, j) => { const b = T[(j + 1) % 3]; return [a[0] + (b[0] - a[0]) * .115, a[1] + (b[1] - a[1]) * .115]; }); } hills(P); };
// two arms, opening
const spiral = P => { for (const o of [0, Math.PI]) along(P, 190, u => { const a = u * TAU * 3.4 + o, r = 1 + u * 15.5; return [Math.cos(a) * r * 1.25, 12.5 + Math.sin(a) * r * .8]; }, u => .55 + u * .7, o ? 1 : 0); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; P.line(Math.cos(a) * 21.5, Math.max(0, 12.5 + Math.sin(a) * 13.6), Math.cos(a) * 24, Math.max(0, 12.5 + Math.sin(a) * 15.2), .6, 1); } };
// a cube, and the cubes inside it
const lattice = P => { for (let j = 0; j < 5; j++) { const r = 13.4 - j * 2.7, c = 13.5, h = [0, 1, 2, 3, 4, 5].map(i => [Math.cos(i * TAU / 6 + Math.PI / 6) * r * 1.12, c + Math.sin(i * TAU / 6 + Math.PI / 6) * r]), m = [0, c], hot = j & 1; P.path(h, 1.2 - j * .12, hot, true); for (let i = 0; i < 6; i++) if ((i + j) & 1) P.line(...m, ...h[i], .8 - j * .08, hot); } for (const d of [-1, 1]) for (let i = 0; i < 6; i++) P.box(d * (22 + i * 4) - 1.6, 0, 3.2, 9 - i * 1.4, .6 - i * .05, i & 1); };
const sun = P => { barred(P, 0, 11, 14); for (let i = 0; i < 26; i++) { const a = -.12 + i / 25 * (Math.PI + .24), l = i % 2 ? 3 : 6; P.line(Math.cos(a) * 16.5, 11 + Math.sin(a) * 16.5, Math.cos(a) * (16.5 + l), 11 + Math.sin(a) * (16.5 + l), .7, 0); } hills(P); };
// straight lines that make a curve
const arc = P => { const n = 26; for (const d of [-1, 1]) for (let i = 0; i <= n; i++) { const u = i / n; P.line(d * 34 * (1 - u), 0, 0, 26 * u, .75, i % 4 === 0 ? 1 : 0); P.line(d * 34 * (1 - u), 0, d * 34, 26 * u * .8, .32, i % 4 === 0 ? 1 : 0); } P.line(0, 0, 0, 26, 1.1, 1); };
const star = P => { for (const [n, k, r, hot] of [[11, 4, 14, 0], [7, 3, 8.6, 1], [5, 2, 4.4, 0]]) for (let i = 0; i < n; i++) { const a = Math.PI / 2 + i * TAU / n, b = a + k * TAU / n; P.line(Math.cos(a) * r, 14 + Math.sin(a) * r, Math.cos(b) * r, 14 + Math.sin(b) * r, 1.05, hot); } P.arc(0, 14, 14, 0, TAU, .6, 1, 54); hills(P); };
const orbit = P => { for (let i = 0; i < 6; i++) { const w = i * TAU / 12, c = Math.cos(w), s = Math.sin(w); along(P, 60, u => { const a = u * TAU, X = Math.cos(a) * 21, Y = Math.sin(a) * 4.6; return [X * c - Y * s, 13 + (X * s + Y * c) * .6]; }, i % 2 ? .7 : 1, i % 2); const a = i * 1.7, X = Math.cos(a) * 21, Y = Math.sin(a) * 4.6; P.arc(X * c - Y * s, 13 + (X * s + Y * c) * .6, .7, 0, TAU, 1.2, 1, 10); } P.arc(0, 13, 2.6, 0, TAU, 1.2, 1, 26).arc(0, 13, 1.3, 0, TAU, .8, 0, 16); hills(P); };
export const PLACES = [prism, spiral, lattice, sun, arc, star, orbit].map(f => { const P = pen(); f(P); return P.out; });
