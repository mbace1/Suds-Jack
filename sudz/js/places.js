// What stands on the horizon: one landmark a wave, drawn in lines, the way every
// round of the old game had a postcard behind it. Units: 1 is a storey or so,
// x -46..46, y 0 on the horizon. `hot` lines take the wave's second colour.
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
// a sun or moon with bars across it
function barred(P, x, y, r, hot = 1) { P.arc(x, y, r, 0, TAU, 1.1, hot, 40); for (let i = 0; i < 7; i++) { const dy = -r * (.02 + i * .14), w = Math.sqrt(Math.max(0, r * r - dy * dy)); if (y + dy > .3) P.line(x - w, y + dy, x + w, y + dy, .5 + i * .07, hot); } }

const giza = P => {
  const pyr = (x, w, h, lit) => { const top = [x, h], l = [x - w, 0], r = [x + w * .72, 0], m = [x + w * .2, 0]; P.path([l, top, r], 1.1).line(...top, ...m, .8); for (let i = 1; i < 9; i++) { const k = i / 9; P.line(x - w * (1 - k), h * k, x + w * .2 * (1 - k), h * k, .34); if (lit && i % 2) P.line(x + w * .2 * (1 - k), h * k, x + w * .72 * (1 - k), h * k, .16); } };
  P.arc(24, 21, 4.4, .6, 4.3, 1, 1, 22).arc(26.6, 22.2, 4.1, 1.5, 3.9, .8, 1, 18);
  pyr(-24, 15, 15, 1); pyr(2, 19, 19, 1); pyr(27, 11, 9.5, 1);
  // the one who has been sitting there all along
  const Q = (p, k, shut) => P.path(p.map(([x, y]) => [x * 1.35 - 6, y * 1.35]), k, 1, shut);
  Q([[-13, 0], [-13, 1.4], [-6.6, 1.5], [-6.3, 2.6], [-6.8, 3], [-6.9, 3.9], [-7.3, 4.2], [-6.9, 5.2], [-6.6, 6.6], [-5.6, 7.2], [-4.3, 6.9], [-3.1, 5.2], [-2.9, 2.9], [3, 3.1], [5.2, 2.3], [5.6, 0]], 1.3); Q([[-6.6, 6.6], [-5.4, 5.6], [-5.2, 3.2], [-2.9, 2.9]], .8); Q([[-5.4, 5.6], [-3.4, 5.6]], .5); Q([[-5.3, 4.4], [-3.05, 4.4]], .5); Q([[-6.9, 5.1], [-6.2, 5.1]], .9);
};
const athens = P => {
  P.path([[-44, 0], [-30, 3.2], [-19, 4.4], [19, 4.4], [31, 2.8], [44, 0]], .7).path([[-30, 3.2], [-24, 0]], .4).path([[23, 0], [31, 2.8]], .4); barred(P, 25, 15, 6);
  P.box(-17, 4.4, 34, .8, 1).box(-16, 5.2, 32, .8, 1).box(-15.4, 14.2, 30.8, 1.5, 1.1).path([[-16, 15.7], [0, 21], [16, 15.7]], 1.2, 0, true).path([[-12, 16.4], [0, 20], [12, 16.4]], .6, 1, true);
  for (let i = 0; i < 8; i++) { const x = -14.4 + i * 4; P.line(x - .75, 6, x - .6, 13.6, .95).line(x + .75, 6, x + .6, 13.6, .95).line(x, 6, x, 13.6, .3).line(x - .95, 13.6, x + .95, 13.6, .9).line(x - .95, 14.2, x + .95, 14.2, .5); }
};
const castle = P => {
  const tower = (x, y, w, h, cone, k = 1) => { P.box(x - w / 2, y, w, h, k).path([[x - w * .72, y + h], [x, y + h + cone], [x + w * .72, y + h]], 1.1 * k, 1, true); for (let i = 1; i < h / 3; i++) P.box(x - .35, y + i * 3 - .9, .7, 1.2, .7 * k, 1); P.line(x, y + h + cone, x, y + h + cone + 1.4, .8, 1).line(x, y + h + cone + 1.4, x + 1.5, y + h + cone + 1, .8, 1); };
  P.path([[-46, 0], [-36, 7], [-31, 5], [-22, 12.5], [-15, 7], [-11, 6.4], [13, 6.4], [19, 4], [28, 11], [36, 5], [46, 0]], .5).arc(-27, 23, 3.6, 0, TAU, .9, 1, 26);
  tower(-8.5, 6.4, 3.4, 10, 5.5); tower(8.6, 6.4, 3, 7.6, 5); tower(2.6, 11, 3, 9.6, 6.5); tower(-3, 11, 2.2, 5.4, 4.2, .9); P.box(-6.8, 6.4, 13.9, 5.4, 1); for (let i = 0; i < 9; i++) P.box(-6.8 + i * 1.6, 11.8, .85, .8, .8);
  P.arc(0, 6.4, 1.7, 0, Math.PI, 1, 1, 12); for (let i = -1; i <= 1; i++) P.line(i * .8, 6.4, i * .8, 7.8, .5, 1);
};
const miami = P => {
  barred(P, 0, 9, 11.5); const b = [[-40, 5, 7], [-34, 4, 11], [-29, 5, 8.5], [-23, 3.4, 14], [-18.6, 5, 9.6], [14, 5, 10], [19.6, 3.6, 15.5], [24, 5.4, 8], [30, 4, 12], [35, 6, 6.4]];
  for (const [x, w, h] of b) { P.box(x, 0, w, h, .95); for (let y = 1.4; y < h - .6; y += 1.5) P.line(x + .6, y, x + w - .6, y, .3 + ((x * 7 + y * 3) % 4 < 0 ? .3 : .1), 1); if (h > 11) P.box(x + w * .28, h, w * .44, 1.6, .9).line(x + w / 2, h + 1.6, x + w / 2, h + 4, .9, 1); }
  const palm = (x, h, s) => { P.path([[x, 0], [x + .35 * s, h * .4], [x + 1.1 * s, h * .75], [x + 2 * s, h]], 1.3); for (let i = 0; i < 7; i++) { const a = -.45 + i * .67, cx = x + 2 * s, r = 4.2; P.path([[cx, h], [cx + Math.cos(a) * r * .55, h + Math.sin(a) * r * .5 + .7], [cx + Math.cos(a) * r, h + Math.sin(a) * r * .5 - .9]], 1.15); } }; palm(-13, 12, 1); palm(10, 9.4, -1);
};
const bridge = P => {
  const T = [-19, 19], top = 20, deck = 5.4, C = x => { const m = Math.abs(x); return m < 19 ? deck + 1 + (top - deck - 1.6) * (x / 19) ** 2 : top - (m - 19) * (top - deck) / 26; };
  for (const x of T) { P.box(x - 1.5, 0, .9, top, 1.1).box(x + .6, 0, .9, top, 1.1); for (const y of [8.4, 12, 15.6, 19]) P.box(x - .6, y, 1.2, .8, .9); }
  P.line(-46, deck, 46, deck, 1.1).line(-46, deck - .8, 46, deck - .8, .6); let p; for (let x = -45; x <= 45; x += 1.5) { const q = [x, C(x)]; if (p) P.line(...p, ...q, 1.1, 1); if (Math.round(x / 1.5) % 2) P.line(x, deck, x, q[1], .3); p = q; P.line(x, deck - .8, x + .75, deck, .22); }
  P.path([[-46, 2.4], [-38, 4.6], [-31, 1.6], [-27, 0]], .45).path([[25, 0], [33, 3.4], [40, 2.2], [46, 4]], .45); P.arc(0, 21.5, 3.4, 0, TAU, .8, 1, 24);
};
const paris = P => {
  const w = y => .75 + 8.4 * Math.exp(-y / 5.6), H = 25; for (const s of [-1, 1]) { let p; for (let i = 0; i <= 26; i++) { const y = H * i / 26, q = [s * w(y), y]; if (p) P.line(...p, ...q, 1.15); p = q; } p = 0; for (let i = 0; i <= 9; i++) { const y = 5.4 * i / 9, q = [s * (w(y) - 3 + y * .1), y]; if (p) P.line(...p, ...q, .85); p = q; } }
  P.arc(0, 0, 5, .15, Math.PI - .15, .9, 1, 18); for (let i = 0; i < 13; i++) { const a = 6 + i * 1.45, b = a + 1.45; P.line(-w(a), a, w(b), b, .5).line(w(a), a, -w(b), b, .5); }
  for (const [y, x] of [[5.8, 1.7], [11, 1], [22.4, .8]]) P.box(-w(y) - x * .5, y, 2 * w(y) + x, .8, 1.1, 1); P.line(0, H, 0, H + 3.4, 1.1, 1);
  for (const [x, n] of [[-42, 6], [-27, 4], [13, 4], [26, 6]]) for (let i = 0; i < n; i++) { const X = x + i * 2.9, h = 3 + ((i * 5 + n) % 3) * .8; P.path([[X, 0], [X, h], [X + .5, h + 1.2], [X + 2.4, h + 1.2], [X + 2.9, h], [X + 2.9, 0]], .6).box(X + 1, h - 1.4, .8, 1, .5, 1); } P.arc(-23, 20, 3, 1, 4.6, .9, 1, 18);
};
const space = P => {
  P.arc(-15, 16, 8, 0, TAU, 1.1, 0, 44); for (let i = 1; i < 6; i++) { const y = -8 + i * 2.7, w = Math.sqrt(64 - y * y); P.arc(-15, 16 + y, w, Math.PI, TAU, .3, 0, 20, .18); }
  for (const r of [11.5, 13, 14]) P.arc(-15, 16, r, Math.PI * .93, TAU * 1.035, r === 13 ? 1.1 : .55, 1, 40, .24);
  P.path([[20, 6], [20, 16], [21.2, 19.6], [22.6, 21.6], [24, 19.6], [25.2, 16], [25.2, 6]], 1.2, 0, true).path([[20, 10.4], [16.8, 6.6], [16.8, 3.8], [20, 6]], 1).path([[25.2, 10.4], [28.4, 6.6], [28.4, 3.8], [25.2, 6]], 1).arc(22.6, 15.4, 1.25, 0, TAU, 1, 1, 18).path([[21, 6], [22.6, .9], [24.2, 6]], 1.1, 1).path([[21.8, 6], [22.6, 3], [23.4, 6]], .8, 1);
  P.path([[-46, 1.6], [-37, 3], [-30, 1], [-20, 2.2], [-9, .8], [2, 2.8], [12, .9], [30, 1.8], [38, 3.4], [46, 1.4]], .5); for (const [x, r] of [[-33, 2], [-4, 2.6], [36, 1.8]]) P.arc(x, .9, r, 0, TAU, .3, 0, 18, .2);
};
export const PLACES = [giza, athens, castle, miami, bridge, paris, space].map(f => { const P = pen(); f(P); return P.out; });
