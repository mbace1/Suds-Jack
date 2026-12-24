// ABOVE THE CLOUDS. A deck on a mountain ridge, at dawn and at night. Its
// ground, and the parts it is made of; the frame is place/place.js.
import * as F from './field.js?v=1';
import { paint } from './light.js?v=1';
import { openPlace } from '../../place/place.js?v=1';
let last = -1;

await openPlace({
  name: 'the ridge', handle: '__ridge', field: F, far: 1500, card: [-0.55, -0.98],
  parts: ['sky', 'land', 'near', 'green', 'aloft', 'sound'],
  load: p => import(`./${p}.js?v=1`),
  // the balloons and the paper know when they make a sound; the sound knows how
  ready(parts) { paint(last = F.LOOK.v); parts.aloft?.listen((what, at, secs) => parts.sound?.[what]?.(at, secs)); },
  each(dt, t) { F.windUpdate(t); if (F.LOOK.v !== last) paint(last = F.LOOK.v); },
  onStep(parts, x, z) { parts.sound?.footstep?.(F.groundHeight(x, z) === 0 ? 'board' : 'grass'); },
  // point out over the railing and let go: a paper glider
  onTap(parts, ray) { parts.aloft?.throwGlider?.(ray); },
});
