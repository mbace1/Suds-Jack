// THE SIGNS (v62). Everything the board says to the player, in one small language.
// Owner: "The yellow dotted lines don't work, create a much more robust visual
// layer for communication." So: no dashes, no hairlines, and a colour means one thing.
//
//   BLUE   where yours can stand            GOLD  what you are about to do
//   RED    what a rival is about to do      WHITE what the place is about to do
//   GREEN  the way out, or what to protect
//
// Three kinds of mark, each in its own place, so they never fight for one:
//   on the GROUND, under the feet: filled tiles, and ribbons where somebody walks;
//   in the AIR, over the bodies: one fat arrow a blow, and one a shove;
//   ABOVE THE HEAD: a label, and labels never cover each other.
// Pure drawing: takes a context and screen points, knows nothing about the rules.
import { drawArm } from './arms.js?v=1';

export const SIGN = { go: '#39c6ff', you: '#ffc62e', foe: '#ff3f55', place: '#ffffff', out: '#3df0a0', ink: '#0b0b12' };
const W = 32, H = 16;
export const THINNEST = 2;   // board units: nothing the player must read is thinner
const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;

function rhomb(c, x, y, grow = 0) {
  const w = W / 2 + grow, h = H / 2 + grow / 2;
  c.beginPath(); c.moveTo(x, y - h); c.lineTo(x + w, y); c.lineTo(x, y + h); c.lineTo(x - w, y); c.closePath();
}
// A block is looked at from twice as close as a picture, so its lines are lighter.
let heft = 1;
export const setHeft = n => { heft = n; };
function twice(c, ink, wide, path) {
  c.lineCap = c.lineJoin = 'round';
  for (const [col, w] of [[SIGN.ink, (wide + 2.2) * heft], [ink, wide * heft]]) { c.strokeStyle = col; c.lineWidth = w; path(); c.stroke(); }
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}

// The picture steps back so the signs can step forward: hard outside the floor,
// lightly on it. `spots` are screen points of every tile anybody can stand on.
export function hush(c, w, h, spots) {
  c.save(); c.beginPath(); c.rect(0, 0, w, h);
  c.fillStyle = 'rgba(8,8,20,.12)'; c.fill();
  c.beginPath(); c.rect(0, 0, w, h);
  for (const p of spots) { c.moveTo(p.x, p.y - H / 2 - 0.4); c.lineTo(p.x - W / 2 - 0.8, p.y); c.lineTo(p.x, p.y + H / 2 + 0.4); c.lineTo(p.x + W / 2 + 0.8, p.y); c.closePath(); }
  c.fillStyle = 'rgba(8,8,20,.32)'; c.fill('nonzero'); c.restore();
}

// Ground you can use: solid, with one heavy edge round the outside of all of it.
export function region(c, tiles, at, ink = SIGN.go) {
  const has = new Set(tiles.map(t => `${t.x},${t.y}`));
  for (const t of tiles) { const p = at(t); rhomb(c, p.x, p.y, -1.2); c.fillStyle = rgba(ink, 0.34); c.fill(); }
  twice(c, ink, THINNEST, () => {
    c.beginPath();
    for (const t of tiles) {
      const { x, y } = at(t), hw = W / 2, hh = H / 2;
      if (!has.has(`${t.x + 1},${t.y}`)) { c.moveTo(x + hw, y); c.lineTo(x, y + hh); }
      if (!has.has(`${t.x - 1},${t.y}`)) { c.moveTo(x - hw, y); c.lineTo(x, y - hh); }
      if (!has.has(`${t.x},${t.y + 1}`)) { c.moveTo(x, y + hh); c.lineTo(x - hw, y); }
      if (!has.has(`${t.x},${t.y - 1}`)) { c.moveTo(x, y - hh); c.lineTo(x + hw, y); }
    }
  });
}
// One tile that matters. `danger` adds hazard stripes, so red reads without red.
export function tile(c, p, ink, { danger = false, full = 0.45 } = {}) {
  rhomb(c, p.x, p.y, -1.5); c.fillStyle = rgba(ink, full); c.fill();
  if (danger) {
    c.save(); c.clip(); c.strokeStyle = rgba(SIGN.ink, 0.6); c.lineWidth = 3;
    for (let i = -24; i <= 24; i += 8) { c.beginPath(); c.moveTo(p.x + i - 6, p.y + 9); c.lineTo(p.x + i + 6, p.y - 9); c.stroke(); }
    c.restore();
  }
  twice(c, ink, THINNEST, () => rhomb(c, p.x, p.y, -2));
}
// Somebody you can pick or hit: four heavy corners round their feet.
export function brackets(c, p, ink, grow = 0) {
  const w = W / 2 + grow, h = H / 2 + grow / 2, k = 0.36;
  twice(c, ink, 2.4, () => {
    c.beginPath();
    for (const [ax, ay, bx, by, dx, dy] of [[0, -h, w, 0, -w, 0], [w, 0, 0, h, 0, -h], [0, h, -w, 0, w, 0], [-w, 0, 0, -h, 0, h]]) {
      c.moveTo(p.x + ax + (dx - ax) * k, p.y + ay + (dy - ay) * k); c.lineTo(p.x + ax, p.y + ay); c.lineTo(p.x + ax + (bx - ax) * k, p.y + ay + (by - ay) * k);
    }
  });
}
export function ring(c, p, ink, wide = 2) {
  twice(c, ink, wide, () => { c.beginPath(); c.ellipse(p.x, p.y, 10.5, 5.2, 0, 0, Math.PI * 2); });
}

// Where somebody walks: a flat band on the ground, chevrons pointing the way.
export function ribbon(c, pts, ink) {
  if (pts.length < 2) return;
  const line = () => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); };
  twice(c, ink, 6, line);
  c.strokeStyle = SIGN.ink; c.lineWidth = 1.7; c.lineCap = c.lineJoin = 'round';
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], l = Math.hypot(b.x - a.x, b.y - a.y); if (l < 4) continue;
    const ux = (b.x - a.x) / l, uy = (b.y - a.y) / l, x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
    const q = 2.6;
    c.beginPath(); c.moveTo(x - (ux + uy) * q, y - uy * q + ux * q * 0.7); c.lineTo(x + ux * q, y + uy * q); c.lineTo(x - (ux - uy) * q, y - uy * q - ux * q * 0.7); c.stroke();
  }
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}

// A blow or a throw: one tapering arrow, a real shape rather than a line.
// Returns the middle of its arc, which is where a number would go.
export function strike(c, a, b, ink, lift = 8, wide = 3.4) {
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - lift * 2 };
  const at = t => ({ x: (1 - t) ** 2 * a.x + 2 * t * (1 - t) * mid.x + t * t * b.x, y: (1 - t) ** 2 * a.y + 2 * t * (1 - t) * mid.y + t * t * b.y });
  const whole = Math.hypot(b.x - a.x, b.y - a.y) + lift, head = Math.min(9, whole * 0.5), stop = Math.max(0.2, 1 - head / Math.max(1, whole));
  const left = [], right = [], n = 14;
  for (let i = 0; i <= n; i++) {
    const t = stop * i / n, p = at(t), q = at(t + 0.02), l = Math.hypot(q.x - p.x, q.y - p.y) || 1, w = wide * (0.3 + 0.7 * i / n) / 2 * 1.3;
    left.push([p.x - (q.y - p.y) / l * w, p.y + (q.x - p.x) / l * w]); right.unshift([p.x + (q.y - p.y) / l * w, p.y - (q.x - p.x) / l * w]);
  }
  const s = at(stop), l = Math.hypot(b.x - s.x, b.y - s.y) || 1, nx = -(b.y - s.y) / l, ny = (b.x - s.x) / l, hw = wide * 1.75;
  c.beginPath(); for (const [x, y] of left) c.lineTo(x, y);
  c.lineTo(s.x + nx * hw, s.y + ny * hw); c.lineTo(b.x, b.y); c.lineTo(s.x - nx * hw, s.y - ny * hw);
  for (const [x, y] of right) c.lineTo(x, y);
  c.closePath(); c.lineJoin = 'round'; c.strokeStyle = SIGN.ink; c.lineWidth = 3; c.stroke(); c.fillStyle = ink; c.fill(); c.lineJoin = 'miter';
  return at(0.5);
}
export function coin(c, p, text, ink) {
  c.fillStyle = SIGN.ink; c.beginPath(); c.arc(p.x, p.y, 6.8, 0, 7); c.fill(); c.fillStyle = ink; c.beginPath(); c.arc(p.x, p.y, 5.4, 0, 7); c.fill();
  c.fillStyle = SIGN.ink; c.font = '900 8.5px ui-rounded, "Trebuchet MS", sans-serif'; c.textAlign = 'center'; c.fillText(text, p.x, p.y + 3);
}

// ── labels ─────────────────────────────────────────────────────────
// Put down in order of how much they matter; a later one moves, never covers.
// `keep` are places worth not covering (other people's health bars).
export function settle(labels, keep = [], bounds = null) {
  const done = [], hit = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  for (const l of [...labels].sort((a, b) => (b.rank || 0) - (a.rank || 0))) {
    let best = null;
    for (let up = 0; up <= 72; up += 4) for (const side of [0, -8, 8, -16, 16, -26, 26, -38, 38]) {
      const r = { x: l.x - l.w / 2 + side, y: l.y - l.h - up, w: l.w, h: l.h };
      if (bounds) { r.x = Math.max(1, Math.min(bounds.w - l.w - 1, r.x)); r.y = Math.max(1, r.y); }
      if (done.some(d => hit({ x: r.x - 1, y: r.y - 1, w: r.w + 2, h: r.h + 2 }, d) > 0)) continue;
      const cost = up + Math.abs(side) * 1.2 + keep.reduce((n, k) => n + (k.of === l.of ? 0 : hit(r, k)), 0) * 0.5;
      if (!best || cost < best.cost) best = { ...r, cost };
    }
    if (!best) best = { x: l.x - l.w / 2, y: l.y - l.h - 76 - done.length * (l.h + 2), w: l.w, h: l.h };
    done.push({ ...l, tip: { x: l.x, y: l.y }, x: best.x, y: best.y });
  }
  return done;
}
const FONT = k => `900 ${9 * k}px ui-rounded, "SF Pro Rounded", "Trebuchet MS", sans-serif`;
// `parts`: words, or { arm } for a weapon's picture. `solid` fills the label with its colour.
export function label(c, { x, y, parts, ink, solid = false, rank = 0, of = null, k = 1 }) {
  c.font = FONT(k); let w = 5 * k;
  const laid = parts.map(p => { const at = w, pw = p.arm ? 11 * k : c.measureText(p).width; w += pw + 3 * k; return { p, at }; });
  return { x, y, w: w + 2 * k, h: 13 * k, laid, ink, solid, rank, of, k };
}
export function drawLabels(c, labels, keep, bounds) {
  const done = settle(labels, keep, bounds);
  // Every tail first, then every label: a tail passes behind a neighbour, never over it.
  c.lineJoin = 'round';
  for (const l of done) {
    const tx = Math.max(l.x + 5, Math.min(l.x + l.w - 5, l.tip.x)), by = l.y + l.h, far = l.tip.y - by > 8 ? 1.6 : 3.4;
    const tail = () => { c.beginPath(); c.moveTo(tx - far, by - 1); c.lineTo(l.tip.x, Math.max(by + 3.5, l.tip.y + 2)); c.lineTo(tx + far, by - 1); c.closePath(); };
    c.strokeStyle = SIGN.ink; c.lineWidth = 3; tail(); c.stroke(); c.fillStyle = l.ink; c.fill();
  }
  for (const l of done) {
    c.lineJoin = 'round'; c.strokeStyle = SIGN.ink; c.lineWidth = 3.4; c.beginPath(); c.roundRect(l.x, l.y, l.w, l.h, 3.5); c.stroke(); c.fillStyle = l.ink; c.fill();
    if (!l.solid) { c.fillStyle = SIGN.ink; c.beginPath(); c.roundRect(l.x + 1.3, l.y + 1.3, l.w - 2.6, l.h - 2.6, 2.6); c.fill(); }
    c.font = FONT(l.k); c.textAlign = 'left'; c.fillStyle = l.solid ? SIGN.ink : l.ink;
    for (const { p, at } of l.laid) { if (p.arm) drawArm(c, p.arm, l.x + at + 5.5 * l.k, l.y + l.h / 2, 11 * l.k); else c.fillText(p, l.x + at, l.y + l.h / 2 + 3.2 * l.k); }
    c.lineJoin = 'miter';
  }
  return done;
}

// The key in the menu, drawn by the same code as the board so it cannot drift.
export const KEY = [
  ['Where they can stand', c => region(c, [{ x: 0, y: 0 }, { x: 1, y: 0 }], t => ({ x: 24 + t.x * 16, y: 14 + t.x * 8 }))],
  ['Your blow, and where it sends them', c => { brackets(c, { x: 18, y: 24 }, SIGN.you, -4); strike(c, { x: 18, y: 20 }, { x: 55, y: 20 }, SIGN.you, 6, 4); }],
  ['Where a rival will walk', c => ribbon(c, [{ x: 10, y: 10 }, { x: 28, y: 19 }, { x: 46, y: 28 }, { x: 58, y: 22 }], SIGN.foe)],
  ['Who a rival will hit', c => { tile(c, { x: 42, y: 26 }, SIGN.foe, { danger: true }); strike(c, { x: 8, y: 14 }, { x: 40, y: 22 }, SIGN.foe, 5, 4); }],
  ['What the place does next', c => { tile(c, { x: 46, y: 24 }, SIGN.place, { full: 0.3 }); strike(c, { x: 10, y: 12 }, { x: 44, y: 22 }, SIGN.place, 3, 4); }],
];
export function keyInto(el) {
  el.replaceChildren(...KEY.map(([words, draw]) => {
    const row = document.createElement('div'), cv = document.createElement('canvas'), c = cv.getContext('2d');
    cv.width = 64 * 3; cv.height = 38 * 3; c.scale(3, 3); setHeft(1); draw(c); row.append(cv, words); return row;
  }));
}
