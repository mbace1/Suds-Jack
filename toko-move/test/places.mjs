// THE PLACES (js/places.js): every painted place is a stop on the map, has both of its cuts and the person the
// door card says; and none is shown until the switch is on.  node toko-move/test/places.mjs
import { existsSync, readFileSync } from 'node:fs';
import { DOORS, doorAt } from '../js/boxes.js';
import { buildRealHelsinki } from '../js/real-helsinki.js';
import * as J from '../js/journey.js';
import { PLACES, PLACE_SCENES, placeAt, showPlaces } from '../js/places.js';
let bad = 0, n = 0; const ok = (what, yes, more = '') => { n++; if (!yes) bad++; console.log(`  ${yes ? 'ok  ' : 'FAIL'} ${what}${yes ? '' : ' ' + more}`); };
const net = J.network(buildRealHelsinki(JSON.parse(readFileSync(new URL('../cities/helsinki.json', import.meta.url), 'utf8')))), ids = Object.keys(PLACES);
ok(`sixteen places or more (${ids.length}), each a stop in the city`, ids.length >= 16 && ids.every(id => net.nodes.has(id)), ids.filter(id => !net.nodes.has(id)).join());
const gone = ids.flatMap(id => ['916', '169'].map(f => `scenes/places/${f}/${id}.webp`)).filter(f => !existsSync(new URL(`../${f}`, import.meta.url)));
ok('each in both shapes', !gone.length, gone.join());
ok('each with the courier\'s face inside both pictures', Object.values(PLACE_SCENES).every(s => ['916', '169'].every(f => s.face[f].slice(0, 2).every(v => v > 0 && v < 1))));
ok('each has a person at its door', ids.every(id => DOORS[doorAt(id)]), ids.filter(id => !DOORS[doorAt(id)]).join());
showPlaces(true); ok('on: by day, in the sun, light rain and fog', ids.every(id => ['clear', 'rain'].every(w => placeAt(id, w))));
ok('and never at night or in the snow: those keep the street', ids.every(id => !placeAt(id, 'night') && !placeAt(id, 'snow')));
showPlaces(false); ok('off: nothing', ids.every(id => !placeAt(id, 'clear')));
console.log(`places: ${n - bad} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
