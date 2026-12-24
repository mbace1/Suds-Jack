// THE LAKE. A raft house among limestone towers: morning, night, and a shower
// that comes over the water and goes. Its field, and the parts it is made of;
// the frame is place/place.js.
import * as F from './field.js?v=1';
import { paint, uMist } from './light.js?v=1';
import { openPlace } from '../../place/place.js?v=2';
let was = '';

await openPlace({
  name: 'the lake', handle: '__lake', field: F, far: 2400, card: [-0.62, -0.98],
  parts: ['sky', 'land', 'water', 'near', 'rain', 'life', 'sound'],
  load: p => import(`./${p}.js?v=1`),
  ready(parts) {
    // the lake's mirror: the whole bay once by day and once by night
    paint(0); uMist.value = 1; parts.water?.look(0); paint(1); parts.water?.look(1); paint(F.LOOK.v);
    parts.life?.listen((what, ...a) => parts.sound?.[what]?.(...a)); parts.near?.ring(() => parts.sound?.chime?.());
  },
  each(dt, t) { F.weather(dt, t); const k = F.LOOK.v.toFixed(3) + F.RAIN.over.toFixed(3); if (k !== was) { was = k; paint(F.LOOK.v, F.RAIN.over); uMist.value = 1 - 0.55 * F.RAIN.over + 0.25 * F.RAIN.damp; } },
  onStep(parts, x, z) { parts.sound?.footstep?.(); },
  onTap(parts, ray, at) { parts.life?.float?.(ray, at); },
});

const chime = window.__lake.parts.near?.chime; if (chime) window.__lake.cards.push(chime);
addEventListener('keydown', e => { if (e.code === 'KeyR' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) (chime?.userData.go ?? F.callRain)(); });
