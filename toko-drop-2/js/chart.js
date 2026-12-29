// chart.js — a campaign room's PROGRESSION CHART (CAMPAIGN_PLAN.md), drawn
// from its level file before you play it: what arrives over the room's clock,
// stacked in two-second bins and coloured by gel (a boss outlined in gold),
// and over it what the room asks — its gates and orbs as ticks, a gauntlet's
// stages as seams, a quota's line, a floor's size as it moves, and the clock
// speeding up. And the ROUTE: every room's difficulty as one line, each
// room a dot in the colour of the grade you have paid on it.
import { TUNING } from './tuning.js?v=206';
import { speciesOf, goalOf, modsOf } from './sim/challenge.js?v=206';
import { levelShape } from './sim/shape.js?v=206';

const T = TUNING;
export const GRADE_COLORS = { S: '#ffdd44', A: '#66ffcc', B: '#88ccff', C: '#bbbbdd', D: '#c9a27a', F: '#ff6655' };   // v157: D, through under C
const hex = (n) => `#${(n >>> 0).toString(16).padStart(6, '0')}`;

function canvas(w, h) {
  // v176: on a big screen the page draws the menus larger (index.html --big), and a chart with them: it is drawn
  // with that many more pixels, or it would be a small picture stretched
  const big = typeof getComputedStyle === 'function' ? parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--big')) || 1 : 1;
  const c = document.createElement('canvas'), dpr = Math.min(2, window.devicePixelRatio || 1) * big;
  c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
  c.style.width = `${w}px`; c.style.height = `${h}px`;
  const g = c.getContext('2d'); g.scale(dpr, dpr);
  return { c, g };
}

// the bins of one room: per two seconds, the bodies arriving, by species
export function roomBins(level, bin = 2) {
  const n = Math.max(1, Math.ceil(level.duration / bin)), bins = Array.from({ length: n }, () => []);
  for (const s of level.spawns) {
    const k = speciesOf(s.type);
    if (!k) continue;
    bins[Math.min(n - 1, Math.floor(s.t / bin))].push({ k, boss: !!s.boss, elite: !!s.elite });
  }
  return bins;
}

export function roomChart(level, { width = 220, height = 34 } = {}) {
  const { c, g } = canvas(width, height), D = level.duration, bins = roomBins(level), goal = goalOf({ level }), mods = modsOf({ level });
  const top = 3, base = height - 3, tall = base - top, x = (t) => (t / D) * width;
  const peak = Math.max(4, ...bins.map((b) => b.length));
  const bw = width / bins.length;
  g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(0, top, width, tall);
  // a moving floor: its area over the clock, as a pale band behind the bars
  if ((level.arena?.shapes ?? []).some((p) => p.orbit || p.pulse)) {
    const area = (t) => { const s = levelShape(level, false, t); let n = 0; const b = s.aabb(); for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) if (s.sdf(((i + 0.5) / 12 - 0.5) * 2 * b.halfX, ((j + 0.5) / 12 - 0.5) * 2 * b.halfZ) <= 0) n++; return n; };
    const a0 = Math.max(1, area(0));
    g.fillStyle = 'rgba(140,200,255,0.16)'; g.beginPath(); g.moveTo(0, base);
    for (let i = 0; i <= 40; i++) { const t = (i / 40) * D; g.lineTo(x(t), base - (area(t) / a0) * tall); }
    g.lineTo(width, base); g.closePath(); g.fill();
  }
  // escalation: the clock's steps
  if (mods.escalate) {
    g.strokeStyle = 'rgba(255,140,80,0.6)'; g.beginPath();
    for (let t = 0, k = 1; t < D; t += mods.escalate.every, k += mods.escalate.speed) { const y = base - Math.min(1, (k - 1) / 1) * tall * 0.9; g.moveTo(x(t), y); g.lineTo(x(Math.min(D, t + mods.escalate.every)), y); }
    g.stroke();
  }
  // the arrivals
  bins.forEach((b, i) => {
    let y = base;
    for (const s of b) {
      const h = tall / peak;
      g.fillStyle = hex(T.species[s.k]?.color ?? 0x888888);
      g.fillRect(i * bw + 1, y - h + 0.5, bw - 2, h - 1);
      if (s.boss || s.elite) { g.strokeStyle = s.boss ? '#ffdd44' : '#ff66cc'; g.lineWidth = 1; g.strokeRect(i * bw + 1.5, y - h + 1, bw - 3, h - 2); }
      y -= h;
    }
  });
  // what the room asks, over it
  const tick = (t, col) => { g.fillStyle = col; g.fillRect(x(t) - 1, top, 2, tall); };
  for (const q of level.gates ?? []) tick(q.t, 'rgba(120,255,170,0.9)');
  for (const o of goal.orbs ?? []) tick(o.t, 'rgba(255,200,70,0.9)');
  for (const s of goal.stages ?? []) if (s.at > 0) { g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(x(s.at), top, 1, tall); }
  if (goal.type === 'quota') {
    // where the count can first be met: the arrival of the last body it needs
    const ts = level.spawns.map((s) => s.t).sort((a, b) => a - b), at = ts[Math.min(ts.length, goal.kills) - 1] ?? 0;
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.setLineDash([2, 2]); g.beginPath(); g.moveTo(x(at), top); g.lineTo(x(at), base); g.stroke(); g.setLineDash([]);
  }
  if (goal.type === 'hold') { g.fillStyle = 'rgba(68,255,204,0.5)'; g.fillRect(0, base - 2, x(goal.need), 2); }
  if (goal.type === 'protect' || goal.type === 'escort') { g.fillStyle = '#ff3355'; g.beginPath(); g.arc(width - 6, top + 5, 3, 0, Math.PI * 2); g.fill(); }
  // HILLS: a ring's worth of the clock for each ring, end to end
  if (goal.type === 'hills') { g.fillStyle = 'rgba(68,255,204,0.5)'; (goal.zones ?? []).forEach((_, i) => g.fillRect(x(i * goal.need) + 1, base - 2, x(goal.need) - 2, 2)); }
  c.className = 'chart';
  return c;
}

// the route: the rooms' difficulty in play order, a dot per room in its grade's colour
export function routeChart(rooms, { width = 300, height = 46, focus = null } = {}) {
  const { c, g } = canvas(width, height), n = rooms.length, pad = 6;
  const x = (i) => pad + (i / Math.max(1, n - 1)) * (width - pad * 2), y = (d) => height - pad - ((d - 1) / 9) * (height - pad * 2);
  // the worlds behind it
  let w0 = 0;
  rooms.forEach((r, i) => { if (i === n - 1 || rooms[i + 1].world !== r.world) { g.fillStyle = `${r.rail}22`; g.fillRect(x(w0) - 3, 0, x(i) - x(w0) + 6, height); w0 = i + 1; } });
  g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 1.5; g.beginPath();
  rooms.forEach((r, i) => (i ? g.lineTo(x(i), y(r.d)) : g.moveTo(x(i), y(r.d))));
  g.stroke();
  rooms.forEach((r, i) => {
    g.fillStyle = r.grade ? GRADE_COLORS[r.grade] : r.open ? '#ffffff' : '#555566';
    g.beginPath(); g.arc(x(i), y(r.d), r.id === focus ? 4.5 : 3, 0, Math.PI * 2); g.fill();
    if (r.id === focus) { g.strokeStyle = '#ffffff'; g.lineWidth = 1; g.stroke(); }
  });
  c.className = 'route';
  return c;
}

// A room's goal as a small picture for its tile in the grid: a clock to
// survive, a crosshair to kill a count, a burst to clear, two posts and a
// beam for gates, a ring for hold, a heart, numbered steps for one by one,
// an eye for a hunt, a rising zigzag for a streak, orbs, a crown for a boss,
// stacked bars for a gauntlet — and a lock while the room is shut.
export function goalGlyph(type, { size = 30, color = '#e8e6f0', locked = false } = {}) {
  const { c, g } = canvas(size, size), s = size, m = s / 2;
  g.strokeStyle = g.fillStyle = locked ? 'rgba(232,230,240,0.45)' : color;
  g.lineWidth = Math.max(1.5, s / 16); g.lineCap = 'round'; g.lineJoin = 'round';
  const circle = (x, y, r, fill = false) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); fill ? g.fill() : g.stroke(); };
  const line = (...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
  if (locked) {
    g.strokeRect(s * 0.28, s * 0.45, s * 0.44, s * 0.36);
    g.beginPath(); g.arc(m, s * 0.45, s * 0.14, Math.PI, 0); g.stroke();
  } else switch (type) {
    case 'survive': circle(m, m, s * 0.34); line(m, m, m, s * 0.3); line(m, m, s * 0.68, m); break;
    case 'quota': circle(m, m, s * 0.26); line(m, s * 0.1, m, s * 0.34); line(m, s * 0.66, m, s * 0.9); line(s * 0.1, m, s * 0.34, m); line(s * 0.66, m, s * 0.9, m); break;
    case 'clear': for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; line(m + Math.cos(a) * s * 0.14, m + Math.sin(a) * s * 0.14, m + Math.cos(a) * s * 0.38, m + Math.sin(a) * s * 0.38); } break;
    case 'gates': circle(s * 0.22, m, s * 0.08, true); circle(s * 0.78, m, s * 0.08, true); g.globalAlpha = 0.7; line(s * 0.3, m, s * 0.7, m); g.globalAlpha = 1; line(m, s * 0.2, m, s * 0.34); line(m, s * 0.66, m, s * 0.8); break;
    case 'hold': circle(m, m, s * 0.34); circle(m, m, s * 0.12, true); break;
    case 'protect': g.beginPath(); g.moveTo(m, s * 0.8); g.bezierCurveTo(s * 0.1, s * 0.5, s * 0.22, s * 0.16, m, s * 0.34); g.bezierCurveTo(s * 0.78, s * 0.16, s * 0.9, s * 0.5, m, s * 0.8); g.fill(); break;
    case 'order': for (let i = 0; i < 3; i++) circle(s * (0.22 + i * 0.28), s * (0.72 - i * 0.22), s * 0.09, i === 0); break;
    case 'hunt': g.beginPath(); g.moveTo(s * 0.12, m); g.quadraticCurveTo(m, s * 0.18, s * 0.88, m); g.quadraticCurveTo(m, s * 0.82, s * 0.12, m); g.stroke(); circle(m, m, s * 0.1, true); break;
    case 'combo': line(s * 0.14, s * 0.78, s * 0.36, s * 0.52, s * 0.52, s * 0.66, s * 0.84, s * 0.22); line(s * 0.62, s * 0.22, s * 0.84, s * 0.22, s * 0.84, s * 0.44); break;
    case 'collect': circle(s * 0.28, s * 0.62, s * 0.1, true); circle(m, s * 0.36, s * 0.1, true); circle(s * 0.72, s * 0.62, s * 0.1, true); break;
    // ESCORT: a small heart on a dotted path; HILLS: two rings in a row, the first filled
    case 'escort': for (let i = 0; i < 4; i++) circle(s * (0.14 + i * 0.12), s * 0.74, s * 0.03, true); g.beginPath(); g.moveTo(s * 0.68, s * 0.72); g.bezierCurveTo(s * 0.44, s * 0.52, s * 0.52, s * 0.28, s * 0.68, s * 0.4); g.bezierCurveTo(s * 0.84, s * 0.28, s * 0.92, s * 0.52, s * 0.68, s * 0.72); g.fill(); break;
    case 'hills': circle(s * 0.3, s * 0.62, s * 0.18); circle(s * 0.3, s * 0.62, s * 0.08, true); circle(s * 0.72, s * 0.38, s * 0.18); line(s * 0.44, s * 0.52, s * 0.58, s * 0.46); break;
    // v202 DEMOLISH: a mound with a crack down it; LURE: a drain, turning in
    case 'demolish': g.beginPath(); g.arc(m, s * 0.7, s * 0.34, Math.PI, 0); g.closePath(); g.stroke(); line(m, s * 0.36, s * 0.42, s * 0.5, s * 0.56, s * 0.58, m, s * 0.7); break;
    case 'lure': g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i * 0.33, r = s * (0.38 - i * 0.0085); g[i ? 'lineTo' : 'moveTo'](m + Math.cos(a) * r, m + Math.sin(a) * r); } g.stroke(); break;
    // v204 CARRY: beads in a row behind an arrow home
    case 'carry': circle(s * 0.16, s * 0.66, s * 0.07, true); circle(s * 0.36, s * 0.66, s * 0.07, true); circle(s * 0.58, s * 0.64, s * 0.11, true); line(s * 0.3, s * 0.36, s * 0.82, s * 0.36, s * 0.68, s * 0.22); line(s * 0.82, s * 0.36, s * 0.68, s * 0.5); break;
    case 'boss': line(s * 0.16, s * 0.74, s * 0.16, s * 0.32, s * 0.36, s * 0.5, m, s * 0.24, s * 0.64, s * 0.5, s * 0.84, s * 0.32, s * 0.84, s * 0.74, s * 0.16, s * 0.74); break;
    case 'gauntlet': for (let i = 0; i < 3; i++) g.fillRect(s * (0.18 + i * 0.24), s * (0.62 - i * 0.18), s * 0.16, s * (0.18 + i * 0.18)); break;
    default: circle(m, m, s * 0.3);
  }
  c.className = 'glyph';
  return c;
}

// v199: a world's boss as its tile shows it: its own shape, flat, in one colour with its eyes cut out
export function bossGlyph(kind, { size = 30, color = '#e8e6f0' } = {}) {
  const { c, g } = canvas(size, size), s = size;
  g.scale(s / 30, s / 30); g.fillStyle = g.strokeStyle = color; g.lineCap = g.lineJoin = 'round'; g.lineWidth = 2;
  const shape = (d) => g.fill(new Path2D(d)), line = (d, w = 2) => { g.lineWidth = w; g.stroke(new Path2D(d)); };
  const cut = (...eyes) => { g.globalCompositeOperation = 'destination-out'; for (const [x, y, r] of eyes) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); } g.globalCompositeOperation = 'source-over'; };
  switch (kind) {
    case 'curbking': shape('M4 25C3 14 8 10 15 10S27 14 26 25Z'); shape('M8 10L8 3L12 7L15 2L18 7L22 3L22 10Z'); cut([11, 17, 1.8], [19, 17, 1.8]); break;
    case 'pike': shape('M1 15C7 8 17 8 23 13L29 8L27 15L29 22L23 17C17 22 7 22 1 15Z'); cut([8, 13.5, 1.6]); break;
    case 'blister': shape('M15 5A10 10 0 1 1 14.9 5Z'); cut([15, 15, 6.6]); shape('M15 11A4 4 0 1 1 14.9 11Z'); break;
    case 'angler': shape('M4 18C5 11 13 9 20 12L28 8L26 18L28 27L20 23C13 27 5 25 4 18Z'); line('M12 11C11 4 5 3 3 7', 1.6); shape('M3 6A2.2 2.2 0 1 1 2.9 6Z'); cut([10, 16, 1.7]); break;
    case 'berg': shape('M2 26L7 13L11 16L16 3L21 13L24 10L28 26Z'); cut([12, 20, 1.7], [18, 20, 1.7]); break;
    case 'kettle': shape('M6 25C3 17 7 11 15 11S26 17 23 25Z'); shape('M22 17L29 11L27 20Z'); line('M9 11C9 4 21 4 21 11', 2); cut([12, 18, 1.7], [18, 18, 1.7]); break;
    case 'omega': shape('M15 1L20 8L28 10L23 16L25 25L15 21L5 25L7 16L2 10L10 8Z'); cut([15, 13.5, 3.4]); break;
    default: shape('M4 25C3 14 8 8 15 8S27 14 26 25Z'); cut([11, 17, 1.8], [19, 17, 1.8]);
  }
  c.className = 'glyph boss';
  return c;
}
