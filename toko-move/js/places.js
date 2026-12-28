// THE PLACES (v6.0): where you are, one whole painting each, with the person who lives there and the courier just
// arrived (PR #769; art/ART-REQUEST-LOCATIONS.md, tools/cut_places.py). Step 4 of a box: the same picture is the
// arrival and the door. They are sunny: by day, and in light rain or fog, which the game lays over
// them itself. The night and the snow have their own (below).
// On for everybody since v6.6 (the owner's yes, 2026-12-28), with the painted boxes and the walk. ?places=off takes them
// down for that one visit, to compare. Pure: no DOM.
export const ON = true;
const at = (x, y) => ({ x, y });                          // the courier's face on the 1024 px master
export const PLACES = {
  eira: at(338, 508), hakaniemi: at(390, 526), hietalahti: at(327, 460), kallionkirkko: at(465, 620), kamppi: at(334, 533), katajanokka: at(347, 486),
  kauppatori: at(313, 452), lansiterminaali: at(297, 468), lasipalatsi: at(377, 498), olympiaterminaali: at(321, 472), ooppera: at(307, 476), senaatintori: at(439, 592),
  meilahti: at(342, 467), messukeskus: at(324, 476), pasila: at(346, 556), sornainen: at(326, 459),
  arabia: at(334, 498), kapyla: at(370, 491), kruunuvuori: at(296, 482), laajasalo: at(322, 434),
  kalasatama: at(404, 586), rautatientori: at(523, 449), ruoholahti: at(518, 401),   // (v6.9) from sunny-city-arrivals, so they keep their place in the rain too
};
// on foot between two stops (step 3): the courier alone, and the card says who turns up
const WALK = at(519, 468);
const CROP = { '916': [224, 0, 576, 1024], '169': [0, 200, 1024, 576] };
// where the person stands too far to the right for the middle of the picture, a phone's cut starts further in (tools/cut_places.py SLIDE)
const SLIDE = { rautatientori: 340, ruoholahti: 400 }, ASIDE = { ruoholahti: 180 };
const part = (p, fmt, dx = 0, dy = 0, id = '') => { const [x0, y, w, h] = CROP[fmt], x = fmt === '916' ? SLIDE[id] ?? x0 : x0; return [+((p.x + dx - x) / w).toFixed(3), +((p.y + dy - y) / h).toFixed(3)]; };
let on = ON;
export const showPlaces = v => { on = v; };
export const showing = () => on;
// `ask` is the address's ?places, or null
export const wantPlaces = ask => (ask === 'off' ? false : ON || ask !== null);
// THE SAME PLACES AFTER ELEVEN (PR #773): nothing has moved but the light. On since v6.10 for the
// first three, for all of them since v6.11; the walk too. Zombies keep the night street
export const NIGHT = ['rautatientori', 'ruoholahti', 'senaatintori', 'lasipalatsi', 'kamppi', 'sornainen', 'kallionkirkko', 'arabia', 'hakaniemi', 'hietalahti', 'kapyla', 'kruunuvuori', 'olympiaterminaali', 'laajasalo', 'eira', 'kalasatama', 'katajanokka', 'kauppatori', 'lansiterminaali', 'meilahti', 'messukeskus', 'ooppera', 'pasila'];
// AND IN THE SNOW, by day (PR #773): the ones painted so far. The others, the walk and a snowy night keep the street
export const SNOW = ['kamppi', 'rautatientori', 'hakaniemi', 'hietalahti', 'kalasatama', 'kallionkirkko', 'kapyla', 'laajasalo', 'meilahti', 'olympiaterminaali', 'ooppera', 'ruoholahti', 'sornainen'];
const OWN = { night: NIGHT, snow: SNOW };
export const placeAt = (id, sky) => (!on || !PLACES[id] ? null : !OWN[sky] ? `at-${id}` : OWN[sky].includes(id) ? `at-${sky}-${id}` : null);
export const walkPlace = sky => (!on || sky === 'snow' ? null : sky === 'night' ? 'at-night-walk' : 'at-walk');
// the scenes, as play.js keeps them: where a push-in starts, and what a cropped screen holds in view (both of them)
const sceneOf = (id, p) => ({ layers: [], face: { '916': part(p, '916', 0, 0, id), '169': part(p, '169') }, focus: { '916': part(p, '916', ASIDE[id] ?? 120, 10, id), '169': part(p, '169', ASIDE[id] ?? 120, 30) } });
export const PLACE_SCENES = Object.fromEntries([...Object.entries({ ...PLACES, walk: WALK }).map(([id, p]) => [`m-at-${id}`, { moment: `at-${id}`, place: id, ...sceneOf(id, p) }]),
  ...Object.entries({ night: [...NIGHT, 'walk'], snow: SNOW }).flatMap(([sky, ids]) => ids.map(id => [`m-at-${sky}-${id}`, { moment: `at-${sky}-${id}`, place: `${sky}/${id}`, ...sceneOf(id, PLACES[id] || WALK) }]))]);
