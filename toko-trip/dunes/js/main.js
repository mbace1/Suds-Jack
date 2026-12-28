// THE SINGING DUNES. A rug on the shoulder of a dune, at last light and under
// all the stars there are. Its ground, and the parts it is made of; the frame is
// place/place.js.
import * as F from './field.js?v=1';
import { paint } from './light.js?v=1';
import { openPlace } from '../../place/place.js?v=4';
let last = -1, px = 0, pz = 0;

await openPlace({
  name: 'the dunes', handle: '__dunes', field: F, far: 2400, card: [-0.62, -0.98],
  parts: ['sky', 'land', 'near', 'oasis', 'aloft', 'sound'],
  load: p => import(`./${p}.js?v=1`),
  ready(parts) { paint(last = F.LOOK.v); },
  each(dt, t) { F.windUpdate(t); if (F.LOOK.v !== last) paint(last = F.LOOK.v); },
  onStep(parts, x, z) { const soft = !(x > F.RUG.x0 && x < F.RUG.x1 && z > F.RUG.z0 && z < F.RUG.z1); parts.sound?.footstep?.(soft ? 'sand' : 'rug'); if (soft) parts.land?.step(x, z, Math.atan2(x - px, z - pz)); px = x; pz = z; },
  onTap(parts, ray) { const at = F.meet(ray); if (at && F.steep(at.x, at.z)) { F.letGo(at.x, at.z); parts.sound?.hum?.(at); } },
});
