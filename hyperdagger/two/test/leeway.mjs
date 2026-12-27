// How long you have to press jump. A jump is known arithmetic, so it is worked out for every spot instead of played.
import { T } from '../js/tune.js';
import { Sea } from '../js/sea.js';
const V = T.jumpV, G = -T.gravity / 2, DT = .01;
/** The wave's front is at (x, z) now and you run at (vx, vz): the longest run of milliseconds in which one press works, and two. */
export function leeway(sea, kind, x, z, vx, vz, side = 0) {
  sea.crests = []; const c = sea.add(kind, side); c.front = x * c.d.x + z * c.d.z; sea.read(c, x, z); const need = sea.base + sea.H * c.K.clear, from = t => sea.land.floor(x - vx * t, z - vz * t), here = sea.land.floor(x, z);
  let one = 0, two = 0, run = 0; for (let t = 0; t < .72; t += DT) { const h = from(t) + V * t - G * t * t; if (h >= need && h >= here - .7) { run += DT; one = Math.max(one, run); } else run = 0; }
  for (let gap = .22; gap <= .5; gap += .04) { run = 0; for (let t = gap; t < 1.5; t += DT) { const u = t - gap, h = from(t) + V * gap - G * gap * gap + V * u - G * u * u; if (h >= need) { run += DT; two = Math.max(two, run); } else run = 0; } }
  return { one: one * 1000, two: two * 1000 };
}
const WAYS = [[0, 0], [0, -T.speed], [0, T.speed], [T.speed, 0], [T.speed * .7, T.speed * .7]];
/** Every dry square metre, standing and running four ways, as long as you ran on dry land. */
export function everywhere(kind, level, side = 0, step = 1) {
  const sea = new Sea(), out = []; sea.level = level; const dry = (x, z) => sea.land.floor(x, z) > Math.max(level, 0) - .02;
  for (let x = -16; x <= 16; x += step) for (let z = -16; z <= 16; z += step) if (dry(x, z)) for (const [vx, vz] of WAYS) if ([.2, .4, .6, .8].every(t => dry(x - vx * t, z - vz * t))) { const l = leeway(sea, kind, x, z, vx, vz, side); out.push({ x, z, vx, vz, ...l, ms: Math.max(l.one, l.two) }); } return out;
}
