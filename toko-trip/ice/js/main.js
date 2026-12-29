// THE ICE. A chair out on a frozen northern lake: a low sun, a sauna on the shore,
// and at night the lights. Its ground, and the parts it is made of; the frame is
// place/place.js.
import * as F from './field.js?v=1';
import { paint, uFlame } from './light.js?v=1';
import { openPlace } from '../../place/place.js?v=7';
let last = -1;

await openPlace({
  name: 'the ice', handle: '__ice', field: F, far: 2400, card: [-0.66, -0.94],
  parts: ['sky', 'land', 'near', 'aloft', 'sound'],
  load: p => import(`./${p}.js?v=1`),
  ready() { paint(last = F.LOOK.v); },
  each(dt, t) { F.windUpdate(t); F.AURORA.v = F.AURORA.u.value = F.auroraAt(t); uFlame.value = 0.92 + 0.05 * Math.sin(t * 3.1) + 0.04 * Math.sin(t * 7.7 + 1) - 0.12 * Math.max(0, F.gustAt(-2, -4) - 0.3); if (F.LOOK.v !== last) paint(last = F.LOOK.v); },
  onStep(parts, x, z) { parts.sound?.footstep?.(F.shore(x, z) > 0 ? 'snow' : 'ice'); },
  onTap(parts, ray) { parts.aloft?.cast?.(ray, (...a) => parts.sound?.chirp?.(...a)); },
});
