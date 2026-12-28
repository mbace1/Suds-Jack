// THE PLACES (js/places.js): every painted place is a stop on the map, has both of its cuts and the person the
// door card says; and none is shown until the switch is on.  node toko-move/test/places.mjs
import { existsSync, readFileSync } from 'node:fs';
import { DOORS, doorAt } from '../js/boxes.js';
import { buildRealHelsinki } from '../js/real-helsinki.js';
import * as J from '../js/journey.js';
import { NIGHT, SNOW, PLACES, PLACE_SCENES, placeAt, showPlaces, walkPlace } from '../js/places.js';
import { BOX_IDS, PAINTED, boxPicture } from '../js/box-art.js';
let bad = 0, n = 0; const ok = (what, yes, more = '') => { n++; if (!yes) bad++; console.log(`  ${yes ? 'ok  ' : 'FAIL'} ${what}${yes ? '' : ' ' + more}`); };
const net = J.network(buildRealHelsinki(JSON.parse(readFileSync(new URL('../cities/helsinki.json', import.meta.url), 'utf8')))), ids = Object.keys(PLACES);
ok(`every place on the map (${ids.length}), each a stop in the city`, ids.length === 23 && ids.every(id => net.nodes.has(id)), ids.filter(id => !net.nodes.has(id)).join());
const gone = ids.flatMap(id => ['916', '169'].map(f => `scenes/places/${f}/${id}.webp`)).filter(f => !existsSync(new URL(`../${f}`, import.meta.url)));
ok('each in both shapes', !gone.length, gone.join());
ok('each with the courier\'s face inside both pictures', Object.values(PLACE_SCENES).every(s => ['916', '169'].every(f => s.face[f].slice(0, 2).every(v => v > 0 && v < 1))));
ok('each has a person at its door', ids.every(id => DOORS[doorAt(id)]), ids.filter(id => !DOORS[doorAt(id)]).join());
showPlaces(true); ok('on: by day, in the sun, light rain and fog', ids.every(id => ['clear', 'rain'].every(w => placeAt(id, w))));
ok('in the snow: its own painting, both shapes', SNOW.length === ids.length && ids.every(id => placeAt(id, 'snow') === (SNOW.includes(id) ? `at-snow-${id}` : null)) && SNOW.every(id => PLACE_SCENES[`m-at-snow-${id}`] && ['916', '169'].every(f => existsSync(new URL(`../scenes/places/${f}/snow/${id}.webp`, import.meta.url)))));
ok('the night ones: both shapes, and the others keep the street', NIGHT.every(id => placeAt(id, 'night') === `at-night-${id}` && PLACE_SCENES[`m-at-night-${id}`] && ['916', '169'].every(f => existsSync(new URL(`../scenes/places/${f}/night/${id}.webp`, import.meta.url)))) && ids.filter(id => placeAt(id, 'night')).length === NIGHT.length);
ok('the walk, in both shapes, by day, at night and in the snow', ['walk', 'night/walk', 'snow/walk'].every(w => ['916', '169'].every(f => existsSync(new URL(`../scenes/places/${f}/${w}.webp`, import.meta.url)))) && walkPlace('rain') === 'at-walk' && PLACE_SCENES[`m-${walkPlace('night')}`] && PLACE_SCENES[`m-${walkPlace('snow')}`] && PLACE_SCENES['m-at-walk']);
// the boxes ask the copy of places.js they import, token and all
const same = await import(`../js/${readFileSync(new URL('../js/box-art.js', import.meta.url), 'utf8').match(/places\.js\?v=\d+/)[0]}`); same.showPlaces(true);
ok('the six painted boxes', BOX_IDS.every(id => PAINTED.has(id) && existsSync(new URL(`../scenes/boxes/${id}.webp`, import.meta.url)) && /<img/.test(boxPicture(id))));
showPlaces(false); same.showPlaces(false); ok('off: nothing', ids.every(id => !placeAt(id, 'clear') && !placeAt(id, 'night')) && !walkPlace('clear') && BOX_IDS.every(id => /<svg/.test(boxPicture(id))));
console.log(`places: ${n - bad} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
