// two/giant.js — the one that owns the disc. The skull you have been shooting all along, the size of a
// house, with both hands on the edge. A hand comes down where you stand and breaks the plate it hits;
// then it is held up in front of you. Shoot a hole in the palm and dash through it. With both hands gone
// it has only its mouth left, and a mouth is a way in.
import * as M from './exact.js';
import { V3, UP, sub, len, dot, norm, cross, mad, clamp, dist, dirLocal, toLocal, toWorld } from './vec.js';
import { T, DISC } from './tune.js';

const G = T.giant, flat = v => norm(V3(v.x, 0, v.z)), mix = (a, b, k) => V3(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k), ease = k => k * k * (3 - 2 * k);
/** A hand's axes from where its palm looks and where its fingers point; the left one is the right one in a mirror. */
function pose(n, u, side) { const z = norm(n); let x = cross(u, z); x = len(x) < 1e-3 ? V3(1, 0, 0) : norm(x); const y = cross(z, x); return [x.x * side, x.y * side, x.z * side, y.x, y.y, y.z, z.x, z.y, z.z]; }
const face = (dir, tip = 0) => { const z = norm(mad(dir, UP, tip)), x = norm(cross(UP, z)), y = cross(z, x); return [x.x, x.y, x.z, y.x, y.y, y.z, z.x, z.y, z.z]; };

/** It climbs up out of the lava on the sun's side of the disc. */
export function rise(s) {
  const a = Math.PI, g = s.giant = { id: ++s.id, kind: 'giant', a, s: G.scale, p: V3(0, -22, -G.home), m: null, state: 'rise', clock: G.rise, t: 0, gape: 0, hot: 0, r: s.kinds.skull.r * G.scale, hands: [], turn: 0, which: 0, plan: 0, bites: 0, born: s.t, breath: 3, V: s.kinds.skull.V, flinch: 0, off: 0 };
  frame(g, s); for (const side of [-1, 1]) hand(s, g, side); s.emit('giant', { p: V3(0, 2, -DISC) }); return true;
}
function hand(s, g, side) {
  const i = s.slot('palm'); if (i < 0) return null; const K = T.palm, b = { id: ++s.id, kind: 'palm', slot: i, side, g, s: K.scale, r: s.kinds.palm.r * K.scale, p: spot(g, side, 'deep').p, n: V3(0, -1, 0), u: V3(0, 1, 0), m: null, hot: 0, stun: 0, born: 0, lost: 0, line: null, hole: null, held: false, flare: 0, state: 'rise', clock: G.rise * 0.8 + (side > 0 ? 0.35 : 0) };
  b.m = pose(b.n, b.u, side); g.hands.push(b); s.bigs.push(b); return b;
}
function frame(g, s) { g.in = V3(-M.sin(g.a), 0, -M.cos(g.a)); g.side = cross(UP, g.in); }
/** Places a hand goes back to: over the edge, up in front of you, and down in the dark. */
function spot(g, side, where) {
  const a = g.a + side * (where === 'grip' ? 0.66 : 0.60) * -1, R = where === 'grip' ? DISC - 0.7 : where === 'deep' ? DISC + 3 : G.show, o = V3(M.sin(a), 0, M.cos(a)), p = mad(V3(0, where === 'grip' ? 1.3 : where === 'deep' ? -9 : 5.1, 0), o, R);
  return where === 'grip' ? { p, n: norm(mad(V3(0, -1, 0), o, 0.30)), u: norm(mad(V3(-o.x, 0, -o.z), UP, -0.10)) } : { p, n: V3(-o.x, 0, -o.z), u: UP };
}

export function giant(s, dt) {
  const g = s.giant; if (!g) return; g.t += dt; g.hot = Math.max(0, g.hot - dt * 4); g.flinch = Math.max(0, g.flinch - dt); g.clock -= dt; const e = s.eye, mad_ = g.hands.length < 2 ? 1 : 0;   // one hand left: it hurries
  // the head: it leans over the edge, and its eyes stay on you
  let R = G.home, y = G.y + M.sin(g.t * 0.8) * 0.25, open = 0.10, tip = -0.06;
  if (g.state === 'rise') { const k = ease(clamp(1 - g.clock / G.rise, 0, 1)); y = -22 + (G.y + 22) * k; open = 0.5 * M.sin(k * Math.PI); if (g.clock <= 0) { g.state = 'fight'; g.turn = 0.4; s.emit('bellow', { p: { ...g.p } }); } }
  else if (g.state === 'fight') {
    if (g.breath < 0.9) open = 0.55; if (!g.hands.length) { g.state = 'gasp'; g.clock = G.gasp + 0.9; g.bites = 0; s.emit('gasp', { p: { ...g.p }, first: true }); }
    else { g.turn -= dt; if (g.turn <= 0) command(s, g, mad_); }
    if ((g.breath -= dt) <= 0) { g.breath = G.breath; const z = V3(g.m[6], g.m[7], g.m[8]), m = mouth(g); s.emit('breath', { p: m }); for (let i = 0; i < G.brood; i++) s.skullAt(mad(m, g.side, (i - (G.brood - 1) / 2) * 1.5), mad(V3(g.side.x * (i - 1.5) * 2, 3 + i % 2, g.side.z * (i - 1.5) * 2), z, 9)); }
  }
  // no hands left: it breathes in, and you with it. Then it bites.
  else if (g.state === 'gasp') { open = 1; R = G.home - 1.6; tip = -0.06 - 0.20 * g.gape; y += G.up * g.gape; const k = clamp(1 - g.clock / G.gasp, 0, 1); if (!s.p.thread && g.gape > 0.4) { const d = flat(sub(mouth(g), e)); s.p.v = mad(s.p.v, d, G.pull * (0.5 + 0.5 * k) * dt); } if (g.clock <= 0) { g.state = 'bite'; g.clock = G.bite; g.to = V3(clamp(e.x, -7, 7), 0, 0); s.emit('lunge', { p: mouth(g) }); } }
  else if (g.state === 'bite') { const k = clamp(1 - g.clock / G.bite, 0, 1); R = G.home - 1.6 - G.reach * k; open = k > 0.7 ? 0 : 1; tip = -0.22; y += G.up * (1 - k * 0.55); if (g.clock <= 0) { g.state = 'daze'; g.clock = G.daze; g.bites++; s.emit('snap', { p: mouth(g) }); } }
  else if (g.state === 'daze') { R = G.home - 1.6 - G.reach; open = 0.02; tip = -0.22; y += G.up * 0.45; if (g.clock <= 0) { g.state = 'back'; g.clock = 1.1; } }
  else if (g.state === 'back') { R = G.home - 1.6 - G.reach * ease(clamp(g.clock / 1.1, 0, 1)); open = 0.3; y += G.up * 0.45 * clamp(g.clock / 1.1, 0, 1); if (g.clock <= 0) { if (g.bites >= G.bites) { g.state = 'fight'; g.turn = 1.6; const h = hand(s, g, g.bites % 2 ? 1 : -1); if (h) h.clock = 1.4; } else { g.state = 'gasp'; g.clock = G.gasp; s.emit('gasp', { p: { ...g.p } }); } } }
  g.gape += (open - g.gape) * Math.min(1, dt * (g.state === 'bite' ? 26 : 5)); g.jaw = g.gape * G.jaw;
  g.off += ((g.state === 'bite' || g.state === 'daze' ? g.to?.x || 0 : clamp(e.x * 0.3, -3, 3)) - g.off) * Math.min(1, dt * (g.state === 'bite' ? 9 : 0.8));
  const at = mad(mad(V3(0, y, 0), g.in, -R), g.side, g.off * dot(g.side, V3(1, 0, 0))), sway = M.sin(g.t * 0.9) * 0.03 + (g.flinch > 0 ? M.sin(g.t * 40) * 0.02 : 0); g.p = at; const to = flat(sub(e, at)), d = norm(mix(g.in, to, 0.45)); g.m = face(V3(d.x, 0, d.z), tip + sway);
  for (const b of g.hands) if (b.dead) b.gone = true; if (g.hands.some(b => b.gone)) { g.hands = g.hands.filter(b => !b.gone); g.turn = Math.max(g.turn, 1.4); s.emit('maimed', { p: { ...g.p }, left: g.hands.length }); g.flinch = 0.8; }
}
export const mouth = g => toWorld(g, V3(0, -0.40, 0.62));

/** Whose turn it is. Every blow is followed by the same hand held up to you: that is your turn. */
function command(s, g, fast) {
  const free = g.hands.filter(b => b.state === 'grip' && !b.hole); if (!free.length || g.hands.some(b => b.state !== 'grip' && b.state !== 'open')) { g.turn = 0.15; return; }
  const b = free[g.which++ % free.length], sweep = g.plan++ % 3 === 2; b.state = sweep ? 'draw' : 'lift'; b.clock = (sweep ? G.draw : G.lift) * (fast ? 0.82 : 1); b.long = b.clock; b.mark = null; g.turn = 0.5;
  if (sweep) { const e = s.p.feet, k = clamp(e.x * g.in.x + e.z * g.in.z, -4.5, 6.5); b.way = { from: b.side, deep: k }; s.emit('draw', { p: { ...b.p } }); } else s.emit('lift', { p: { ...b.p } });
}

/** One hand, one step. Moves are aims it hurries towards, except the blow itself, which is a straight line. */
export function palmStep(s, b, dt) {
  const g = b.g, e = s.eye, f = s.p.feet; let to = null, k = 5; b.clock -= dt; b.fell = false; b.flare += ((b.state === 'show' || b.state === 'open' ? 1 : b.state === 'lift' || b.state === 'draw' ? 0.6 : 0) - b.flare) * Math.min(1, dt * 5);
  if (b.hole && b.state !== 'open') { b.state = 'open'; b.mark = null; } if (!b.hole && b.state === 'open') { b.state = 'grip'; g.turn = Math.min(g.turn, 0.3); }
  if (g.state !== 'rise' && g.state !== 'fight' && b.state !== 'open') b.state = 'grip';
  const see = () => { const q = spot(g, b.side, 'show'), n = flat(sub(e, q.p)); q.n = norm(mad(n, UP, clamp((e.y - q.p.y) * 0.05, -0.25, 0.1))); return q; };
  if (b.state === 'rise') { to = b.clock > 0.8 ? spot(g, b.side, 'deep') : spot(g, b.side, 'grip'); if (b.clock > 0.8 && b.clock < 1.5) { to = spot(g, b.side, 'grip'); to.p.y = 6; } k = 6; if (b.clock <= 0) { b.state = 'grip'; s.emit('grab', { p: { ...b.p } }); } }
  else if (b.state === 'grip') to = spot(g, b.side, 'grip');
  else if (b.state === 'lift') {   // the shadow follows you, then stays where it is
    if (!b.mark || b.clock > G.lock) { const r = M.hypot(f.x, f.z), m = Math.min(1, 9.2 / (r || 1)); b.mark = V3(f.x * m, 0, f.z * m); }
    to = { p: mad(mad(b.mark, UP, 8.2), g.in, -1.2), n: V3(0, -1, 0), u: g.in }; k = 7;
    if (b.clock <= 0) { b.state = 'fall'; b.clock = G.fall; b.from = { ...b.p }; }
  } else if (b.state === 'fall') {
    const q = clamp(1 - b.clock / G.fall, 0, 1), at = mad(mad(b.mark, UP, s.disc.top(b.mark.x, b.mark.z) + 0.8), g.in, -0.4); b.p = mix(b.from, at, q * q); b.n = V3(0, -1, 0); b.u = g.in; b.fell = true;
    if (q >= 1) { b.state = 'down'; b.clock = G.down; const at0 = b.mark; b.mark = null; blow(s, b, at0); }
  } else if (b.state === 'down') { if (b.clock <= 0) show(b); }
  else if (b.state === 'draw') { to = { p: mad(mad(V3(0, 0.95, 0), g.in, b.way.deep), g.side, b.way.from * (DISC + 3.5)), n: V3(0, -1, 0), u: g.in }; k = 5; if (b.clock <= 0) { b.state = 'sweep'; b.clock = (DISC + 3.5) * 2 / G.sweep; s.emit('sweep', { p: { ...b.p } }); } }
  else if (b.state === 'sweep') { b.p = mad(b.p, g.side, -b.way.from * G.sweep * dt); b.p.y = G.low + (M.hypot(b.p.x, b.p.z) < DISC + 1 ? Math.max(0, s.disc.top(b.p.x, b.p.z)) : 0); b.fell = true; if (b.clock <= 0) show(b); }
  else if (b.state === 'show') { to = see(); if (M.hypot(b.p.x - to.p.x, b.p.z - to.p.z) > 4) to.p.y = 8; k = 6; if (b.clock <= 0) b.state = 'grip'; }
  else if (b.state === 'open') { to = see(); k = 4; }
  if (to) { const q = Math.min(1, dt * k); b.p = mix(b.p, to.p, q); b.n = norm(mix(b.n, to.n, Math.min(1, dt * k * 1.1))); b.u = norm(mix(b.u, to.u, Math.min(1, dt * k * 1.1))); }
  const shake = b.stun > 0 ? M.sin(b.born * 34) * 0.05 * clamp(b.stun, 0, 1) : 0; b.m = pose(b.n, V3(b.u.x + shake * b.side, b.u.y, b.u.z + shake), b.side);
}
function show(b) { b.state = 'show'; b.clock = G.open; }

/** The hand has come down: the plate under it goes, and the one across from it is thrown up. */
function blow(s, b, at) {
  const D = s.disc, k = D.plate(at.x, at.z), f = s.p.feet; s.emit('smash', { p: V3(at.x, D.top(at.x, at.z), at.z), k });
  if (k) { if (D.down < G.broken) D.send(s, k, -1.7, G.crack, 7.5); D.send(s, (k + 2) % 6 + 1, 0.95, 0.5, 6); }
  else for (const q of [1, 3, 5]) D.send(s, (q + (s.stats.shots % 2)) % 6 + 1, 0.8, 0.45 + q * 0.06, 5);
  const d = M.hypot(f.x - at.x, f.z - at.z); if (d < 6.5 && f.y < 0.6 && !s.p.thread) { const q = 1 - d / 6.5; s.p.v = mad(s.p.v, d > 0.1 ? V3((f.x - at.x) / d, 0, (f.z - at.z) / d) : g0, 9 * q); }
  for (const q of s.skulls) { const L = M.hypot(q.p.x - at.x, q.p.z - at.z); if (L < 5 && q.p.y < 3.5 && q.stun <= 0) s.toss(q, V3((q.p.x - at.x) / (L || 1) * 4, 9, (q.p.z - at.z) / (L || 1) * 4), 1.6); }
}
const g0 = V3(0, 0, 1);

/** Down the throat: in at the teeth, out through the crown, over the top and home. */
export function swallow(s, g) {
  const e = s.eye, m = mouth(g), back = toWorld(g, V3(0, -0.12, -0.05)), top = toWorld(g, V3(0, 0.62, 0.10)), h = mad(mad(top, UP, 3), g.in, 6), p1 = mad(V3(g.off * 0.5, 9.5, 0), g.in, -5.5), p2 = mad(V3(0, 3.2, 0), g.in, 0.5);
  return { path: [e, m, back, top, h, p1, p2], i: 0, giant: g, ax: norm(sub(m, e)), speed: G.ride, cut: false };
}
/** What the head does to a shot, and to you. */
export const headRay = (g, o, d, tmax) => { const q = toLocal(g, o); if (M.hypot(q.x, q.y, q.z) * g.s - g.r > tmax) return -1; const e = dirLocal(g, d), t = g.V.march(q.x, q.y, q.z, e.x, e.y, e.z, tmax / g.s, 0.003, 90); return t < 0 ? -1 : t * g.s; };
export const headNear = (g, c) => { const q = toLocal(g, c); return g.V.sample(q.x, q.y, q.z) * g.s; };
export { dist };
