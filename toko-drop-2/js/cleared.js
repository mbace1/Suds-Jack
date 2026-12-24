// cleared.js — what the card of a cleared campaign room says, and its stamp. The words are worked out here with no
// page (test/cleared.mjs); js/ui.js cleared() lays them out, js/main.js finish() brings the card up.
import { TUNING } from './tuning.js?v=196';
import { tiersFor, isOpen, better } from './sim/director/campaign.js?v=196';

const T = TUNING, UP = { D: 'C', C: 'B', B: 'A', A: 'S' };
const past = (g) => !!g && g !== 'F';

// v155: the grade above a room's result and the points it still needed; null at S, or with no lines. An F is a room
// not got through, never a matter of points (v157), so it says what getting through would have been worth: `pass`,
// the grade its points already stand at (a D under C), with the points to the one above that. The week's F is a chain
// broken part way, whose points are not all in: nothing to say
export function nextGrade(room) {
  const H = room?.level ? tiersFor(room, room.level) : null, s = room?.value;
  if (!H || s == null || room.grade === 'S') return null;
  const failed = room.grade === 'F';
  if (failed && room.week) return null;
  const at = failed ? ['S', 'A', 'B', 'C'].find((g) => s >= H[g]) ?? 'D' : room.grade;
  const g = UP[at] ?? null, need = g ? Math.ceil(H[g] - s) : 0;
  if (!failed) return g && need > 0 ? { grade: g, need } : null;
  return { grade: need > 0 ? g : null, need: Math.max(0, need), pass: at };
}

// what a clear changed. `rooms`: the campaign's, in order; `before` and `after`: this route's progress either side of
// it; `normal`: the normal route's, for a HARD room; `all`: every room open already (the testers' ?unlock=all)
export function clearNews({ id, grade, value, rooms, before, after, normal = null, all = false }) {
  const i = rooms.findIndex((r) => r.id === id), old = before?.[id], world = rooms[i]?.world;
  const next = rooms[i + 1], open = next && (all || isOpen(i + 1, after, normal));
  const allS = (p) => rooms.every((r) => r.world !== world || p?.[r.id]?.grade === 'S');
  const opened = !!open && !all && !isOpen(i + 1, before, normal);
  return {
    first: !past(old?.grade),
    from: past(old?.grade) && better(grade, old.grade) ? old.grade : null,
    newBest: past(old?.grade) && old.pts != null && value > old.pts,
    best: past(old?.grade) ? { grade: old.grade, pts: old.pts ?? null } : null,
    crown: allS(after) && !allS(before),
    next: open ? { id: next.id, index: next.index, world: next.world, opened, newWorld: opened && next.world !== world } : null,
  };
}

// ── the stamp ─────────────────────────────────────────────────────
// a splat for one grade, always the same one, from dice of its own: a body that is not quite round, arms of goo run out
// of it and gathered into a bead at the end, and the drops thrown clear. A list of outlines and round spots
export function splat(grade) {
  const C = T.cleared, L = C.looks[grade] ?? C.looks.D, [w, h] = C.box, cx = w / 2, cy = h / 2, R = L.r;
  let s = grade.charCodeAt(0) * C.dice;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }, mix = ([a, b], k) => a + (b - a) * k;
  const f = (v) => v.toFixed(1), at = (a, r, side = 0) => [cx + Math.cos(a) * r - Math.sin(a) * side, cy + Math.sin(a) * r + Math.cos(a) * side];
  const p2 = (...q) => q.map((p) => `${f(p[0])} ${f(p[1])}`).join(' ');
  const wob = [2, 3, 5].map((n) => ({ n, k: C.wobble * (0.5 + 0.5 * rnd()) / Math.sqrt(n), a: rnd() * Math.PI * 2 }));
  const body = (a) => R * (1 + wob.reduce((n, o) => n + o.k * Math.sin(o.n * a + o.a), 0));
  const N = 72, paths = [`M${Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2; return p2(at(a, body(a))); }).join('L')}Z`], beads = [], drops = [];
  // the box is a band, wider than it is high: what goes up or down goes less far
  const fit = (a, r, pad) => Math.min(r, (cy - pad) / Math.max(1e-3, Math.abs(Math.sin(a))));
  // most arms are short and fat, a few are long: even ones, all beaded, read as a germ and not as goo
  const arms = Array.from({ length: L.arms }, (_, i) => {
    const a = ((i + (rnd() - 0.5) * 1.1) / L.arms) * Math.PI * 2, bead = R * mix(C.bead, rnd()), far = fit(a, R * (1 + mix(L.reach, rnd() ** 2.2)), bead + 8);
    const r0 = R * 0.6, b = R * mix(C.root, rnd()), n = bead * C.neck, bow = bead * (rnd() - 0.5) * 2;
    paths.push(`M${p2(at(a, r0, -b))}Q${p2(at(a, R * 1.04, bow - n * 1.5), at(a, far, -n))}L${p2(at(a, far, n))}Q${p2(at(a, R * 1.04, bow + n * 1.5), at(a, r0, b))}Z`);
    const [x, y] = at(a, far); beads.push({ x, y, r: bead });
    return { a, far: far + bead };
  });
  for (let i = 0; i < L.drops; i++) {
    const a = ((i + 0.5 + (rnd() - 0.5) * 0.8) / L.drops) * Math.PI * 2, r = mix(L.dot, rnd() ** 1.6);
    const [x, y] = at(a, 0).map((v, k) => v + (k ? Math.sin(a) * Math.min(R * mix(L.fly, rnd()), cy - r - 3) : Math.cos(a) * R * mix(L.fly, rnd())));
    if (arms.some((m) => Math.abs(Math.atan2(Math.sin(a - m.a), Math.cos(a - m.a))) < 0.25 && Math.hypot(x - cx, y - cy) < m.far + r + 3) || Math.hypot(x - cx, y - cy) < R * 1.25 + r) continue;   // not on an arm, nor on the body
    if (drops.some((d) => Math.hypot(d.x - x, d.y - y) < d.r + r + 3)) continue;
    drops.push({ x, y, r, a: Math.atan2(y - cy, x - cx) });
  }
  return { paths, beads, drops, r: R, cx, cy, w, h };
}

const NS = 'http://www.w3.org/2000/svg';
const node = (tag, at, kids = []) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(at)) e.setAttribute(k, v); e.append(...kids); return e; };
const dark = (hex, k) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k)).toString(16).padStart(2, '0')).join('')}`;

// the stamp as a drawing: flat goo with a darker under-edge and two glints, the letter in ink on it (index.html moves
// it: `.stamp .splat`, `.drop`, `.letter`). `still`: already landed
export function stampEl(grade, color, still = false) {
  const C = T.cleared, S = splat(grade), under = dark(color, C.shade), size = S.r * C.letter, id = `stamp-${grade}`;
  const deg = (a) => ((a * 180) / Math.PI).toFixed(0);
  const drops = S.drops.map((d) => node('g', { class: 'drop', style: `--dx:${(S.cx - d.x).toFixed(1)}px;--dy:${(S.cy - d.y).toFixed(1)}px` }, [
    node('ellipse', { cx: d.x.toFixed(1), cy: (d.y + d.r * 0.22).toFixed(1), rx: (d.r * 1.25).toFixed(1), ry: d.r.toFixed(1), fill: under, transform: `rotate(${deg(d.a)} ${d.x.toFixed(1)} ${d.y.toFixed(1)})` }),
    node('ellipse', { cx: d.x.toFixed(1), cy: d.y.toFixed(1), rx: (d.r * 1.15).toFixed(1), ry: (d.r * 0.85).toFixed(1), fill: color, transform: `rotate(${deg(d.a)} ${d.x.toFixed(1)} ${d.y.toFixed(1)})` })]));
  const glint = (x, y, rx, ry) => node('ellipse', { cx: S.cx + x * S.r, cy: S.cy + y * S.r, rx: rx * S.r, ry: ry * S.r, fill: '#fff', opacity: C.light, transform: `rotate(-38 ${S.cx + x * S.r} ${S.cy + y * S.r})` });
  const goo = () => [...S.paths.map((d) => node('path', { d })), ...S.beads.map((b) => node('circle', { cx: b.x.toFixed(1), cy: b.y.toFixed(1), r: b.r.toFixed(1) }))];
  const svg = node('svg', { class: `stamp g${grade}${still ? ' still' : ''}`, viewBox: `0 0 ${S.w} ${S.h}`, role: 'img', 'aria-label': grade, style: `--drop:${C.drop}s;--spread:${C.spread}s;--from:${C.from};--tilt:${C.tilt}deg` }, [
    ...drops,
    node('g', { class: 'splat' }, [
      node('clipPath', { id }, goo()),
      node('g', { fill: under }, goo()),
      node('g', { 'clip-path': `url(#${id})` }, [node('g', { fill: color, transform: 'translate(-2 -4)' }, goo())]),
      glint(-0.56, -0.6, 0.19, 0.08), glint(-0.79, -0.3, 0.06, 0.042)]),
    node('g', { class: 'letter' }, [node('text', { x: S.cx, y: (S.cy + size * 0.36).toFixed(1), 'text-anchor': 'middle', 'font-size': size.toFixed(1), fill: C.ink })]),
  ]);
  svg.querySelector('text').textContent = grade;
  return svg;
}
