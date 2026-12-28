// Toko Move — THE SHIFT AS A LINE (v4.0; the owner's yes, 2026-12-24).
//
// Every shift draws one thick line over the city: where you went, in order, and what
// happened on the way. A filled dot is a drop on time, a half dot a late one, a cross
// a parcel lost or sold, a diamond an errand you went to, a turned arrow one you
// turned back from, and a HOLLOW ring, off the line, an errand you refused that would
// have fitted. journey.js `lineOf` says what is on it; this only draws it: small on
// the end card, and 1080 × 1350 (a phone's 4:5) as the picture to keep.
//
// Pure layout first (`placeTags`, tested in bare node), the canvas after it.
import { tr } from './lang.js?v=35';
import { HopBoard, SIDE_INK, LATE_INK } from './hopboard.js?v=10';
export const PIC = { w: 1080, h: 1350 };
const INK = { ok: '#2f6b3a', late: LATE_INK, lost: LATE_INK, sold: LATE_INK, there: SIDE_INK, back: SIDE_INK, missed: '#52636b' };

// One tag a mark. Each may sit anywhere around its mark, near first; if the whole
// text has no room its short one is tried, then a number (the words go in a list
// under the map). Nothing is dropped: a number with no
// seat around its mark takes the nearest free spot there is.
//   marks [{ x, y, r, texts: [long, short] }] · size(text) → width · box { x, y, w, h }
export function placeTags(marks, size, box, h, avoid = []) {
  const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  const dots = [...marks.map(m => ({ x: m.x - m.r, y: m.y - m.r, w: 2 * m.r, h: 2 * m.r })), ...avoid], out = []; let n = 0;
  const seat = (m, w) => { for (const far of [6, 16, 30, 48, 70]) for (const [dx, dy] of [[1, 0], [-1, 0], [0, -1], [0, 1], [1, -1], [-1, -1], [1, 1], [-1, 1]]) {
    const gap = (m.r + h * far / 30), x = dx > 0 ? m.x + gap : dx < 0 ? m.x - gap - w : m.x - w / 2, y = dy > 0 ? m.y + gap : dy < 0 ? m.y - gap - h : m.y - h / 2, b = { x, y, w, h };
    if (x < box.x || y < box.y || x + w > box.x + box.w || y + h > box.y + box.h) continue;
    if (dots.some(o => hit(o, b)) || out.some(o => hit(o, b))) continue; return b; } return null; };
  // the nearest free spot in the whole box, for a number that found no seat around its mark
  const scan = (m, w) => { let best = null, near = Infinity; for (let y = box.y; y + h <= box.y + box.h; y += h / 3) for (let x = box.x; x + w <= box.x + box.w; x += h / 3) { const b = { x, y, w, h }, d = Math.hypot(x + w / 2 - m.x, y + h / 2 - m.y);
    if (d < near && !dots.some(o => hit(o, b)) && !out.some(o => hit(o, b))) { near = d; best = b; } } return best; };
  // the bad news is seated first: a strike is what the picture is about
  const rank = { lost: 0, sold: 0, late: 1, there: 2, ok: 3, back: 4, missed: 5 }, order = marks.map((m, i) => i).sort((a, b) => (rank[marks[a].how] ?? 9) - (rank[marks[b].how] ?? 9) || a - b);
  for (const i of order) { const m = marks[i]; let done = null;
    for (const t of m.texts) { const b = seat(m, size(t)); if (b) { done = { ...b, i, text: t }; break; } }
    if (!done) { const t = String(++n), b = seat(m, size(t)) || scan(m, size(t)) || { x: m.x - size(t) / 2, y: m.y - h / 2, w: size(t), h }; done = { ...b, i, text: t, listed: m.texts[0] }; }
    out.push(done); }
  return out.sort((a, b) => a.i - b.i);
}

// The path, with a second pass over the same ground set beside the first
export function strands(stops) {
  const used = {}; return stops.slice(1).map((b, i) => { const a = stops[i], k = [a, b].sort().join('|'), n = used[k] = (used[k] || 0) + 1; return { a, b, side: a < b ? 1 : -1, pass: n - 1 }; });
}
// what a mark is called: { how, eur, name, place } → [long, short]
export function markText(m, name, errand) {
  const e = m.eur > 0 ? `+€${m.eur}` : m.eur < 0 ? `−€${-m.eur}` : '', t = tr;
  if (m.how === 'ok') return [`${name} ${e}`, e];
  if (m.how === 'late') return [`${t('LATE')} ${e}`.trim(), t('LATE')];
  if (m.how === 'lost') return [t('LOST')];
  if (m.how === 'sold') return [`${t('SOLD')} ${e}`.trim(), t('SOLD')];
  if (m.how === 'there') return [`${t(errand || '')} ${e}`.trim(), e || t(errand || '')];
  if (m.how === 'back') return [t('turned back')];
  return [`${t(errand || '')}: ${t('would have fitted')}`, t(errand || '')];
}

// The map, the line and its marks into `canvas` at its own size. Returns the tags
// placed and the ones listed, so a gate can measure them.
export function drawLine(canvas, { line, net, pack, ground, skin, errand = () => '', scale = 1 }) {
  const ctx = canvas.getContext('2d'), W = canvas.width, H = canvas.height, d = scale;
  const at = id => net.nodes.get(id), pts = [...new Set([...line.stops, ...line.marks.map(m => m.node)])].map(at).filter(Boolean); if (!pts.length) return null;
  const board = new HopBoard(canvas, { pack, water: ground?.water, skin, net, detail: false }); board.label = tr; board.d = d;
  const fit = board.frame(pts, false, [1.45, 1.75]); board.lay({ ...board.cam, W: canvas.width, H: canvas.height }, { focus: new Set(), halted: null, named: new Map() });
  ctx.drawImage(board.base, 0, 0); ctx.globalAlpha = 0.62; ctx.fillStyle = skin.paper; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;   // the city steps back
  const ink = skin.id === 'night' ? '#ffd166' : '#233d4d', lw = 7 * d;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const segs = strands(line.stops).map(s => { const a = at(s.a), b = at(s.b), p = fit(a.lat, a.lon), q = fit(b.lat, b.lon), L = Math.hypot(q.x - p.x, q.y - p.y) || 1, off = (s.pass % 2 ? 1 : -1) * Math.ceil(s.pass / 2) * lw * 1.35 * s.side, nx = -(q.y - p.y) / L * off, ny = (q.x - p.x) / L * off; return [{ x: p.x + nx, y: p.y + ny }, { x: q.x + nx, y: q.y + ny }]; });
  const run = () => { ctx.beginPath(); segs.forEach(([p, q], i) => { i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); }); };
  run(); ctx.strokeStyle = skin.paper; ctx.lineWidth = lw + 5 * d; ctx.stroke(); run(); ctx.strokeStyle = ink; ctx.lineWidth = lw; ctx.stroke();
  // where it began, and which way it set off
  const n0 = at(line.stops[0]), s0 = fit(n0.lat, n0.lon);
  ctx.beginPath(); ctx.arc(s0.x, s0.y, 9 * d, 0, 7); ctx.fillStyle = ink; ctx.fill();
  if (segs[0]) { const [p, q] = segs[0], a = Math.atan2(q.y - p.y, q.x - p.x); ctx.save(); ctx.translate(s0.x, s0.y); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(5.5 * d, 0); ctx.lineTo(-3.5 * d, -4.5 * d); ctx.lineTo(-3.5 * d, 4.5 * d); ctx.closePath(); ctx.fillStyle = skin.paper; ctx.fill(); ctx.restore(); }
  // two marks at one stop stand side by side
  const R = 9 * d, per = {}; const marks = line.marks.map(m => { const n = at(m.node), p = fit(n.lat, n.lon), k = per[m.node] = (per[m.node] || 0) + 1, w = line.marks.filter(x => x.node === m.node).length; return { ...m, r: R, x: p.x + (k - 1 - (w - 1) / 2) * R * 2.1, y: p.y, texts: markText(m, tr(n.name), errand(m.id)) }; });
  for (const m of marks) drawMark(ctx, m, d, skin);
  ctx.font = `800 ${Math.round(12.5 * d)}px Inter, system-ui, sans-serif`; ctx.textBaseline = 'middle'; const th = 19 * d, size = t => ctx.measureText(t).width + 11 * d;
  const tags = placeTags(marks, size, { x: 6 * d, y: 6 * d, w: W - 12 * d, h: H - 12 * d }, th, [{ x: s0.x - 9 * d, y: s0.y - 9 * d, w: 18 * d, h: 18 * d }]);
  for (const t of tags) { const m = marks[t.i]; ctx.fillStyle = '#fffdf7'; ctx.beginPath(); ctx.roundRect(t.x, t.y, t.w, t.h, 6 * d); ctx.fill(); ctx.lineWidth = 1.4 * d; ctx.strokeStyle = INK[m.how]; ctx.stroke(); ctx.fillStyle = INK[m.how]; ctx.textAlign = 'left'; ctx.fillText(t.text, t.x + 5.5 * d, t.y + t.h / 2 + 0.5 * d); }
  ctx.restore();
  return { tags, marks: marks.map(m => ({ how: m.how, x: m.x, y: m.y })), listed: tags.filter(t => t.listed), path: segs.flat() };
}
function drawMark(ctx, m, d, skin) {
  const { x, y, r } = m, col = INK[m.how]; ctx.save(); ctx.lineWidth = 2.6 * d; ctx.strokeStyle = col; ctx.fillStyle = col;
  const ring = () => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); };
  if (m.how === 'there') { ctx.beginPath(); ctx.moveTo(x, y - r * 1.25); ctx.lineTo(x + r * 1.25, y); ctx.lineTo(x, y + r * 1.25); ctx.lineTo(x - r * 1.25, y); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.8 * d; ctx.stroke(); }
  else { ring(); ctx.fillStyle = m.how === 'ok' ? col : '#fffdf7'; ctx.fill(); ctx.stroke(); ctx.fillStyle = col;
    if (m.how === 'late') { ctx.beginPath(); ctx.arc(x, y, r, Math.PI / 2, Math.PI * 1.5); ctx.closePath(); ctx.fill(); }
    if (m.how === 'lost' || m.how === 'sold') { const k = r * 0.48; ctx.lineWidth = 3.2 * d; ctx.beginPath(); ctx.moveTo(x - k, y - k); ctx.lineTo(x + k, y + k); ctx.moveTo(x + k, y - k); ctx.lineTo(x - k, y + k); ctx.stroke(); }
    if (m.how === 'back') { ctx.lineWidth = 2.2 * d; ctx.beginPath(); ctx.arc(x, y + r * 0.1, r * 0.42, Math.PI, Math.PI * 2.4); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - r * 0.75, y); ctx.lineTo(x - r * 0.1, y); ctx.lineTo(x - r * 0.42, y + r * 0.5); ctx.closePath(); ctx.fill(); } }
  ctx.restore();
}

// The picture to keep: the map, and under it what the shift came to
export function drawPicture(canvas, opts) {
  const { title, foot, sum } = opts, { w, h } = PIC; canvas.width = w; canvas.height = h; const ctx = canvas.getContext('2d'), night = opts.skin.id === 'night';
  ctx.fillStyle = night ? '#15262b' : '#fffdf7'; ctx.fillRect(0, 0, w, h);
  const map = document.createElement('canvas'); map.width = w - 80; map.height = 960; const r = drawLine(map, { ...opts, scale: 2.1 });
  ctx.save(); ctx.beginPath(); ctx.roundRect(40, 130, map.width, map.height, 30); ctx.clip(); ctx.drawImage(map, 40, 130); ctx.restore();
  const ink = night ? '#fffdf7' : '#15262b', dim = night ? '#b3c0c6' : '#52636b', f = (k, s) => { ctx.font = `${k} ${s}px Inter, system-ui, sans-serif`; }, fitText = (t, k, s, max) => { do f(k, s); while (ctx.measureText(t).width > max && (s -= 2) > 14); };
  ctx.textBaseline = 'alphabetic'; ctx.fillStyle = ink; f(900, 52); ctx.fillText('TOKO MOVE', 44, 92); ctx.textAlign = 'right'; ctx.fillStyle = dim; fitText(title, 800, 32, 560); ctx.fillText(title, w - 44, 90); ctx.textAlign = 'left';
  let y = 1140; const listed = r?.listed || [];
  if (listed.length) { ctx.fillStyle = dim; const t = listed.map(l => `${l.text} ${l.listed}`).join('  ·  '); fitText(t, 700, 26, w - 88); ctx.fillText(t, 44, y); } y += 74;
  ctx.fillStyle = ink; fitText(sum, 900, 60, w - 88); ctx.fillText(sum, 44, y); ctx.fillStyle = dim; fitText(foot, 700, 30, w - 88); ctx.fillText(foot, 44, y + 58);
  return r;
}
