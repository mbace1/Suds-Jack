// THE CAVE. A shelf to sit on at the edge of clear water, under a hole in the
// roof. Its ground, and the parts it is made of; the frame is place/place.js.
import * as F from './field.js?v=1';
import { paint } from './light.js?v=1';
import { openPlace } from '../../place/place.js?v=1';
let tips = [], pool = null, last = -1, S = null;
const snd = import('./sound.js?v=1').then(m => S = m);

await openPlace({
  name: 'the cave', handle: '__cave', field: F, far: 60, card: [0.80, -0.62],
  parts: ['rock', 'water', 'life', 'sound'],
  async load(p) {
    const m = await import(`./${p}.js?v=1`); await snd;
    return { async create(ctx) {
      const part = await m.create({ ...ctx, tips: () => tips, heard: (x, z, i) => S.heard(x, z, i) }) || {};
      if (p === 'rock') tips = part.tips; if (p === 'water') pool = part; return part;
    } };
  },
  // the water looks at the finished cave, once by noon and once by night
  ready() { if (!pool) return; const v = F.LOOK.v; for (const i of [1, 0]) { F.LOOK.u.value = i; paint(i); pool.look(i); } F.LOOK.u.value = v; paint(v); last = v; },
  each() { if (F.LOOK.v !== last) paint(last = F.LOOK.v); },
  onStep(parts, x, z) { S.footstep(); if (F.bedHeight(x, z) < F.WATER) F.ring(x + 0.1, z, 0.45); },
  // point at the water and let go: a pebble
  onTap(parts, ray, at) {
    if (!at) { if (ray.direction.y > -0.03) return; const k = (F.WATER - ray.origin.y) / ray.direction.y; at = { x: ray.origin.x + ray.direction.x * k, z: ray.origin.z + ray.direction.z * k }; }
    const { x, z } = at; if (F.bedHeight(x, z) > F.WATER || !F.inside(x, 0.2, z)) return; F.ring(x, z, 1.7); S.splash(x, z); },
});
