// A floor: rooms on a grid, joined where they touch. Grown the way Isaac does it: a cell that
// would touch two rooms is skipped, which leaves winding paths with dead ends for special rooms.
export const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // north is -z, then clockwise
const int = (r, n) => Math.floor(r() * n) % n, key = (x, z) => `${x},${z}`;
export function makeFloor(r, n) {
  for (;;) {
    const cells = new Map([['0,0', { x: 0, z: 0, d: 0 }]]), want = Math.min(13, 7 + Math.ceil(n / 2)), near = (x, z) => DIRS.filter(([a, b]) => cells.has(key(x + a, z + b))).length;
    for (let i = 0; i < 400 && cells.size < want; i++) { const list = [...cells.values()], from = list[int(r, list.length)], [a, b] = DIRS[int(r, 4)], x = from.x + a, z = from.z + b; if (cells.has(key(x, z)) || near(x, z) > 1 || Math.abs(x) > 4 || Math.abs(z) > 4) continue; cells.set(key(x, z), { x, z, d: from.d + 1 }); }
    const list = [...cells.values()], ends = list.filter(c => c.d > 0 && near(c.x, c.z) === 1).sort((p, q) => q.d - p.d);
    if (cells.size < want || ends.length < 3 || ends[0].d < 3) continue;
    const rooms = list.map(c => ({ x: c.x, z: c.z, type: c.d ? 'fight' : 'start', seed: int(r, 1e6), waves: n > 2 && r() < 0.35 ? 3 : 2, reward: ['pill', 'pill', 'pill', 'heal', 'ink', 'gear', 'ink'][int(r, 7)], cleared: false, seen: false, items: [] })), at = c => rooms.find(q => q.x === c.x && q.z === c.z);
    at(ends[0]).type = 'boss'; at(ends[0]).waves = 1; at(ends[1]).type = 'treasure'; at(ends[2]).type = 'shop';
    // The hidden room sits in the empty cell that touches the most rooms, never the boss.
    let best = null, bn = 0; for (const c of list) for (const [a, b] of DIRS) { const x = c.x + a, z = c.z + b; if (cells.has(key(x, z))) continue; const t = DIRS.map(([u, v]) => rooms.find(q => q.x === x + u && q.z === z + v)).filter(Boolean); if (t.some(q => q.type === 'boss')) continue; if (t.length > bn) { bn = t.length; best = { x, z }; } }
    if (!best) continue;
    rooms.push({ ...best, type: 'secret', seed: int(r, 1e6), waves: 0, reward: null, cleared: false, seen: false, found: false, items: [] });
    return { n, seed: int(r, 1e6), rooms };
  }
}
export const neighbour = (floor, room, i) => floor.rooms.find(q => q.x === room.x + DIRS[i][0] && q.z === room.z + DIRS[i][1]);
const A = ['Gor', 'Blu', 'Mog', 'Zar', 'Oth', 'Krum', 'Vex', 'Nub', 'Yol', 'Drab', 'Phlo', 'Ugg'], B = ['bla', 'ma', 'go', 'thu', 'li', 'ro', 'za', 'nu'], C = ['x', 'th', 'dor', 'gus', 'lok', 'mp', 'rr', 'zz'];
export const bossName = seed => A[seed % 12] + B[(seed >> 4) % 8] + C[(seed >> 7) % 8];
