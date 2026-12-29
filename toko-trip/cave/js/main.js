// THE CAVE. A shelf to sit on at the edge of clear water, under a hole in the
// roof. Its ground, and the parts it is made of; the frame is place/place.js.
import * as F from './field.js?v=7';
import { paint, dark, electric } from './light.js?v=7';
import { loadBounce, BOUNCE } from './bounce.js?v=7';
import { openPlace } from '../../place/place.js?v=5';
let tips = [], pool = null, lamps = null, last = -1, S = null;
const second = loadBounce(), snd = import('./sound.js?v=7').then(m => S = m);

await openPlace({
  name: 'the cave', handle: '__cave', field: F, far: 60, card: [0.62, -0.95],
  parts: ['rock', 'water', 'life', 'lamps', 'sound'],
  async load(p) {
    const m = await import(`./${p}.js?v=7`); await snd; await second;      // the pool takes its picture of the lit cave, so the light is there first
    return { async create(ctx) {
      const part = await m.create({ ...ctx, tips: () => tips, heard: (x, z, i) => S.heard(x, z, i), said: on => S.relay(on) }) || {};
      if (p === 'rock') tips = part.tips; if (p === 'water') pool = part; if (p === 'lamps') lamps = part; return part;
    } };
  },
  // the water looks at the finished cave: by noon, by night, and by the lamps alone
  ready() { if (!pool) return; const v = F.LOOK.v; electric(0, 0, 0); F.LOOK.u.value = 0; dark(); if (lamps) { electric(1, 1, 1); pool.look(2); electric(0, 0, 0); } for (const i of [1, 0]) { F.LOOK.u.value = i; paint(i); pool.look(i); } F.LOOK.u.value = v; paint(v); last = v; },
  each() { if (F.LOOK.v !== last) paint(last = F.LOOK.v); if (lamps) pool?.lit(lamps.level); },
  onStep(parts, x, z) { S.footstep(); if (F.bedHeight(x, z) < F.WATER) F.ring(x + 0.1, z, 0.45); },
  // point at the water and let go: a pebble
  onTap(parts, ray, at) {
    if (!at) { if (ray.direction.y > -0.03) return; const k = (F.WATER - ray.origin.y) / ray.direction.y; at = { x: ray.origin.x + ray.direction.x * k, z: ray.origin.z + ray.direction.z * k }; }
    const { x, z } = at; if (F.bedHeight(x, z) > F.WATER || !F.inside(x, 0.2, z)) return; F.ring(x, z, 1.7); S.splash(x, z); },
});

// the yellow box is a thing to point at, the same as a postcard is
if (lamps) { window.__cave.cards.push(lamps.box); addEventListener('keydown', e => { if (e.code === 'KeyN' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) lamps.toggle(); }); }
window.__cave.bounce = BOUNCE;
