// Makes pills, rooms and waves from a random source. Pure: same numbers in, same things out.
import { EFFECTS, LIMITS, SCOPES, FAMILIES } from '../content/effects.js?v=15';
import { MAX_LEVEL } from '../content/parts.js?v=15';
const ENDS = ['ol', 'ex', 'ine', 'azil', 'um', 'ozan', 'ifex', 'adril', 'opal', 'ix', 'andra', 'exin'];
const int = (r, n) => Math.floor(r() * n) % n;
export function applyEffect(m, k, a) { const f = EFFECTS[k]; if (f.do) f.do(m, a); return limit(m); }
export function limit(m) { for (const q in LIMITS) m[q] = Math.max(LIMITS[q][0], Math.min(LIMITS[q][1], m[q])); return m; }
// An effect that would change nothing any more is never offered.
export function usable(k, m, parts) { if (EFFECTS[k].bird && !m.bird) return false; if (EFFECTS[k].part) return (parts[k] || 0) < MAX_LEVEL; const a = JSON.stringify(m); return JSON.stringify(applyEffect({ ...m }, k, 0.5)) !== a; }
export function makePill(r, m, parts, scope, depth = 0) {
  const got = [], groups = new Set(), left = (s, f = () => true) => Object.keys(EFFECTS).filter(k => { const e = EFFECTS[k]; return e.scope === s && !e.only && f(e) && !got.some(q => q.k === k) && !groups.has(e.vs || k) && usable(k, m, parts); });
  const add = list => { if (!list.length) return false; const k = list[int(r, list.length)]; got.push({ k, a: Math.round(r() * 100) / 100 }); groups.add(EFFECTS[k].vs || k); return true; };
  const mystery = scope !== 'deal' && depth > 0 && r() < 0.14, fair = e => !e.bad;
  if (scope === 'all') for (const s of SCOPES) add(left(s));
  else if (scope === 'deal') { add(left('gun', fair)); add(left('hero', fair)); add(left('gun', fair)); got.push({ k: 'price', a: 0 }); }
  else { add(left(scope)); if (r() < Math.min(0.75, 0.3 + depth * 0.04)) add(left(scope, e => !e.bad)); }
  if (mystery) { add(left('gun', fair)); for (const q of got) q.a = Math.max(q.a, 0.8); } // unknown, so it had better be worth it
  // Trouble is always paid for.
  if (scope !== 'deal') { const bad = got.filter(q => EFFECTS[q.k].bad).length, good = got.length - bad; for (let i = good; i < bad + (scope === 'all' ? 1 : 0); i++) add(left(r() < 0.5 ? 'gun' : 'hero', e => !e.bad)) || add(left('hero', e => !e.bad)); }
  if (!got.length) got.push({ k: 'layout', a: r() });
  const scopes = SCOPES.filter(s => got.some(q => EFFECTS[q.k].scope === s)), stem = EFFECTS[got[0].k].stem, end = ENDS[int(r, ENDS.length)];
  const names = Object.keys(FAMILIES), family = names[int(r, names.length)], F = FAMILIES[family], hue = Math.round(F.hue[0] + r() * (F.hue[1] - F.hue[0])), hue2 = Math.round(8 + ((hue - 8 + 60 + r() * 150) % 270));
  return { name: stem.replace(/[aeiou]$/, '') + end, scope: scopes.length === 4 ? 'all' : scope, scopes, family, mystery, effects: got, hue, hue2, seed: int(r, 1e6), growth: { type: F.growths[int(r, F.growths.length)], n: 1 + int(r, 3), size: 0.7 + r() * 0.7 } };
}
// Rooms: a few ideas about where blocks go, each with free numbers.
export function makeRoom(r, radius, pads) {
  const blocks = [], box = (x, z, w, d, h) => { if (Math.hypot(Math.abs(x) + w / 2, Math.abs(z) + d / 2) > radius - 2.4) return; if (blocks.some(b => Math.abs(b.x - x) < (b.w + w) / 2 + 2.2 && Math.abs(b.z - z) < (b.d + d) / 2 + 2.2)) return; blocks.push({ x, z, w, d, h, h0: h, ph: r() * 6.283 }); }, kind = int(r, 6);
  if (kind === 0) { const n = 5 + int(r, 6), q = radius * (0.45 + r() * 0.2), w = 1.4 + r() * 1.6, h = 1.2 + r() * 2.2; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + 0.3; box(Math.cos(a) * q, Math.sin(a) * q, w, w, h); } }
  else if (kind === 1) { const n = 3 + int(r, 3), gap = 5.5 + r() * 2, turn = r() < 0.5; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const u = (i - (n - 1) / 2) * gap, v = s * (4 + r() * 6), l = 4 + r() * 6; turn ? box(v, u, l, 1.4, 1.3 + r()) : box(u, v, 1.4, l, 1.3 + r()); } }
  else if (kind === 2) { const w = 3 + r() * 3; box(0, 0, w, w, 2.6 + r()); for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) box(x * (w + 3.6), z * (w + 3.6), 3, 3, 1.1 + r() * 0.5); for (const x of [-1, 1]) for (const z of [-1, 1]) box(x * radius * 0.52, z * radius * 0.52, 2, 2, 1.3 + r() * 2); }
  else if (kind === 3) { const g = 5 + r() * 1.5; for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) if (r() < 0.42) box(x * g, z * g, 1.6 + r(), 1.6 + r(), 0.8 + r() * 2.4); }
  else if (kind === 4) for (const x of [-1, 1]) for (const z of [-1, 1]) { const w = 5 + r() * 3; box(x * radius * 0.42, z * radius * 0.42, w, w, 1 + r() * 0.8); box(x * radius * 0.42, z * -0.001, 1.4, 3, 2.1); }
  else for (let i = 0; i < 26; i++) { const a = r() * 6.283, q = Math.sqrt(r()) * radius; box(Math.cos(a) * q, Math.sin(a) * q, 1.4 + r() * 5, 1.4 + r() * 5, 0.9 + r() * 2); }
  const list = []; for (let i = 0; i < 80 && list.length < pads; i++) { const a = r() * 6.283, q = 4 + r() * (radius - 8), x = Math.cos(a) * q, z = Math.sin(a) * q; if (!blocks.some(b => Math.abs(x - b.x) < b.w / 2 + 1.3 && Math.abs(z - b.z) < b.d / 2 + 1.3) && !list.some(p => Math.hypot(p.x - x, p.z - z) < 5)) list.push({ x, z }); }
  return { radius, blocks, pads: list, kind };
}
const COST = { runner: 1, hopper: 1.5, spitter: 1.8, warden: 2.6, diver: 1.6, lobber: 2, sniper: 2.2, roller: 2.2, moth: 1.6, ray: 2.3 }, FIRST = ['runner', 'hopper', 'spitter', 'warden'];
export function makeWave(r, n, kinds = FIRST) { let money = 4.6 + n * 1.15; const out = []; while (money > 0.9 && out.length < 13) { let can = kinds.filter(k => COST[k] <= money + 0.1 && !(k === 'sniper' && out.filter(o => o === k).length > 1)); if (!can.length) can = ['runner']; const k = can[int(r, can.length)]; out.push(k); money -= COST[k]; } return out; }
