// TOKO MIDORI GAMES — the face, as everything that is not a signature asks for it.
//
// THERE IS ONE FACE. It is the owner's master artwork, traced to outlines in
// master.js, and this file is how the board, the masthead, the sting, the tab
// icon, the sticker the counter hands over and Toko Live's cabinet draw it.
//
// Until 2026-12-24 this file held a second one: GEO, a table of arcs measured
// off the artwork by eye before the original was supplied. It was close and it
// was wrong in three ways (round caps instead of slanted cuts, thin arches,
// a mouth made of circles), and because it had the friendlier name it kept
// being used after the trace arrived. It is gone rather than deprecated: two
// faces in one folder is how the second one gets drawn. Git has the table.
//
// It has no `open` state either. GEO could draw a pupil; the master has none —
// it is a face smiling with its eyes shut — so a Toko acts by closing its eyes
// further (a blink, `squash`) and by breathing the smile (`grin`).
//
// Geometry is given in a box 100 units wide, and the INK fills that width
// exactly, so a caller who asks for a face 200 wide gets 200 of ink.

import { MASTER, SHAPES, masterBounds, pivots, BADGE_INK } from './master.js';

export const BOX = 100;
const B = masterBounds();
const K = BOX / B.w;                       // master units → box units

// the ink's box, in box units — what you align to
export function bounds() { return { x: 0, y: 0, w: BOX, h: B.h * K }; }

const n2 = (v) => +v.toFixed(2);
// the outline of one traced shape as SVG path data, in box units
export function shapePath(key) {
  const p = MASTER[key];
  let d = '';
  for (let i = 0; i < p.length; i += 2) d += (i ? 'L' : 'M') + n2((p[i] - B.x) * K) + ' ' + n2((p[i + 1] - B.y) * K);
  return d + 'Z';
}
export function facePaths() { return SHAPES.map(shapePath); }

let _paths = null;
const paths = () => _paths || (_paths = Object.fromEntries(SHAPES.map(k => [k, new Path2D(shapePath(k))])));
const PIV = Object.fromEntries(Object.entries(pivots()).map(([k, [x, y]]) => [k, [(x - B.x) * K, (y - B.y) * K]]));

// ── canvas ───────────────────────────────────────────────────────────────
// Draw the face `size` wide with the top-left of its INK at (x, y).
//
//   squash  1 at rest, toward 0 closes the eyes — a blink, about the foot of
//           each arch
//   grin    1 at rest, scales the mouth about its tips
//   fat     extra weight round every outline, in box units. 0 is the mark and
//           is the only value a mark may wear; the sting's gel starts heavy
//           (the slots shut and it is a blob) and thins to 0
//   only    draw some of the shapes, for a face that is still being drawn
export function drawFace(ctx, x, y, size, opts = {}) {
  const { color = '#000', squash = 1, grin = 1, fat = 0, only = SHAPES } = opts;
  const s = size / BOX, P = paths();
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = color;
  if (fat > 0) { ctx.strokeStyle = color; ctx.lineWidth = fat; ctx.lineJoin = 'round'; }
  for (const k of only) {
    const [px, py] = PIV[k], eye = k === 'eyeL' || k === 'eyeR';
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(eye ? 1 : grin, eye ? squash : grin);
    ctx.translate(-px, -py);
    ctx.fill(P[k]);
    if (fat > 0) ctx.stroke(P[k]);
    ctx.restore();
  }
  ctx.restore();
}

// ── the two carriers ─────────────────────────────────────────────────────

// the app icon: the face on a rounded square, full bleed
export function drawIcon(ctx, x, y, size, opts = {}) {
  const { ground = '#000', ink = '#fff', radius = 0.18, pad = 0.15 } = opts;
  ctx.save();
  ctx.fillStyle = ground;
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(x, y, size, size, size * radius) : ctx.rect(x, y, size, size);
  ctx.fill();
  ctx.restore();
  const fw = size * (1 - pad * 2);
  drawFace(ctx, x + size * pad, y + (size - fw * B.h / B.w) / 2, fw, { color: ink, ...opts.face });
}

// Where the badge puts the face on a disc of radius r: by the master's own
// FRAME, not its ink, because the original sits a little low in its square and
// that is part of the drawing. The same placement as drawMasterBadge.
function onDisc(r) {
  const s = (r * BADGE_INK) / B.w, c = MASTER.size / 2;
  return { dx: (B.x - c) * s, dy: (B.y - c) * s, w: r * BADGE_INK };
}

// the badge: the face on a disc. The sticker, the pin, the tab icon.
export function drawBadge(ctx, cx, cy, r, opts = {}) {
  const { ground = '#f0027f', ink = '#fff', fill = true } = opts;
  if (fill) {
    ctx.save();
    ctx.fillStyle = ground;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const at = onDisc(r);
  drawFace(ctx, cx + at.dx, cy + at.dy, at.w, { color: ink, ...opts.face });
}

// ── SVG ──────────────────────────────────────────────────────────────────
// The same outlines the canvas fills, so the file you hand a printer and the
// thing on screen are one object.
const svgOpen = (vb, w, h, label = 'Toko Midori Games') => `<svg xmlns="http://www.w3.org/2000/svg" `
  + `viewBox="${vb}" width="${Math.round(w)}" height="${Math.round(h)}" role="img" aria-label="${label}">`
  + `<title>${label}</title>`;
const svgInk = (color, tf = '') => `<g fill="${color}"${tf ? ` transform="${tf}"` : ''}>`
  + facePaths().map(d => `<path d="${d}"/>`).join('') + '</g>';

export function svgFace({ color = '#000', px = 4, ground = null, pad = 4 } = {}) {
  const b = bounds(), vw = b.w + pad * 2, vh = b.h + pad * 2;
  return svgOpen(`${-pad} ${-pad} ${n2(vw)} ${n2(vh)}`, vw * px, vh * px)
    + (ground ? `<rect x="${-pad}" y="${-pad}" width="${n2(vw)}" height="${n2(vh)}" fill="${ground}"/>` : '')
    + svgInk(color) + '</svg>';
}

export function svgBadge({ ground = '#f0027f', ink = '#fff', px = 4 } = {}) {
  const at = onDisc(50);
  return svgOpen('0 0 100 100', 100 * px / 4, 100 * px / 4)
    + `<circle cx="50" cy="50" r="50" fill="${ground}"/>`
    + svgInk(ink, `translate(${n2(50 + at.dx)} ${n2(50 + at.dy)}) scale(${(at.w / BOX).toFixed(5)})`) + '</svg>';
}

// the favicon: the badge, as a data URI, no file on disk
export function faviconHref(ground = '#f0027f', ink = '#fff') {
  return 'data:image/svg+xml,' + encodeURIComponent(svgBadge({ ground, ink }));
}

// ── the head ─────────────────────────────────────────────────────────────
// "TOKO MIDORI is the one, the person." The face reversed out of a rounded head
// on a short neck. This is the character, as opposed to the mark: it is what
// goes on a sign, a pin, a stage. The idea is the owner's (his diagram, "What
// is Toko. Toko is like this."); this silhouette is a version of it.
//
// A smooth egg, taller than wide, on a round neck, with the face in its upper
// half: the owner's mock-up and diagram, both 2026-10-14 (BRAND.md §2c). One
// path for the canvas and the file. Until 2026-12-24 it was a round head on a
// flared stand, and at a glance it was a laboratory flask.
export const HEAD = { w: 100, h: 132, faceW: 0.68, faceCy: 51 };
const HEAD_D = 'M0 52C0 22 22 0 50 0C78 0 100 22 100 52C100 77 92 95 80 104.5C77 107 76 109.5 76 113'
  + 'L76 125Q76 132 69 132L31 132Q24 132 24 125L24 113C24 109.5 23 107 20 104.5C8 95 0 77 0 52Z';
let _head = null;
const headPath = () => _head || (_head = new Path2D(HEAD_D));

export function drawHead(ctx, x, y, w, opts = {}) {
  const { ground = '#f0027f', ink = '#fff', face = true, fill = true } = opts;
  if (fill) {
    ctx.save();
    ctx.translate(x, y); ctx.scale(w / HEAD.w, w / HEAD.w);
    ctx.fillStyle = ground;
    ctx.fill(headPath());
    ctx.restore();
  }
  if (face) {
    const fw = w * HEAD.faceW;
    drawFace(ctx, x + (w - fw) / 2, y + (HEAD.faceCy / HEAD.w) * w - fw * B.h / B.w / 2, fw,
      { color: ink, ...opts.faceOpts });
  }
  return { w, h: w * (HEAD.h / HEAD.w) };
}

// "But also TOKO MIDORI is clusters." The same head, packed with small heads —
// Toko, the members, the ex-members, the members who have not arrived yet, and
// the players. One person and a crowd, drawn with the same stamp.
//
// The big face still reads on top: the crowd is what the person is MADE of, so
// it must never win the silhouette.
export function drawCluster(ctx, x, y, w, opts = {}) {
  // finer than it looks like it should be: the crowd has to stay a TEXTURE.
  // At a coarser cell the little faces start competing with the big one and
  // the silhouette stops reading as a person at all.
  const { ground = '#f0027f', ink = '#fff', cell = 0.075 } = opts;
  const cw = w * cell, ch = cw * (HEAD.h / HEAD.w), H = w * (HEAD.h / HEAD.w);

  const s = w / HEAD.w;
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);
  ctx.clip(headPath());
  ctx.scale(1 / s, 1 / s); ctx.translate(-x, -y);      // the clip stays, the units go back
  ctx.fillStyle = ink;
  ctx.fillRect(x, y, w, H);
  for (let row = 0, gy = y; gy < y + H + ch; row++, gy += ch * 0.86) {
    const off = (row % 2) * cw * 0.5;
    for (let gx = x - cw; gx < x + w + cw; gx += cw * 1.02) drawHead(ctx, gx + off, gy, cw, { ground, ink });
  }
  // the big face needs quiet ground under it, or the crowd's own faces fill
  // its slots: the crowd is cleared to a flat for a breath round every stroke
  const fw = w * HEAD.faceW, fx = x + (w - fw) / 2, fy = y + (HEAD.faceCy / HEAD.w) * w - fw * B.h / B.w / 2;
  drawFace(ctx, fx, fy, fw, { color: ground, fat: 9, ...opts.big?.faceOpts });
  ctx.restore();

  drawHead(ctx, x, y, w, { fill: false, ink, ...opts.big });
  return { w, h: H };
}

export function svgHead({ ground = '#f0027f', ink = '#fff', px = 4 } = {}) {
  const fw = HEAD.w * HEAD.faceW;
  return svgOpen(`0 0 ${HEAD.w} ${HEAD.h}`, HEAD.w * px / 4, HEAD.h * px / 4, 'Toko Midori')
    + `<path d="${HEAD_D}" fill="${ground}"/>`
    + svgInk(ink, `translate(${n2((HEAD.w - fw) / 2)} ${n2(HEAD.faceCy - fw * B.h / B.w / 2)}) scale(${(fw / BOX).toFixed(5)})`)
    + '</svg>';
}
