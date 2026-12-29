// ABOVE THE CLOUDS. A deck on a mountain ridge, at dawn and at night. Its
// ground, and the parts it is made of; the frame is place/place.js.
import * as F from './field.js?v=8';
import { paint } from './light.js?v=8';
import { openPlace } from '../../place/place.js?v=7';
let last = 9;
const look = () => { const k = F.LOOK.v - F.NOON.v; if (k !== last) { last = k; paint(F.LOOK.v, F.NOON.v); } };

await openPlace({
  name: 'the ridge', handle: '__ridge', field: F, far: 1500, card: [-0.55, -0.98],
  parts: ['sky', 'land', 'near', 'green', 'aloft', 'sound'],
  load: p => import(`./${p}.js?v=8`),
  // the balloons and the paper know when they make a sound; the sound knows how
  ready(parts) { look(); parts.aloft?.listen((what, at, secs) => parts.sound?.[what]?.(at, secs)); },
  each(dt, t) { F.windUpdate(t); look(); },
  onStep(parts, x, z) { parts.sound?.footstep?.(F.groundHeight(x, z) === 0 ? 'board' : 'grass'); },
  // point out over the railing and let go: a paper glider
  onTap(parts, ray) { parts.aloft?.throwGlider?.(ray); },
});
