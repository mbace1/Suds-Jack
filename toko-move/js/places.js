// THE PLACES (v6.0): where you are, one whole painting each, with the person who lives there and the courier just
// arrived (PR #769; art/ART-REQUEST-LOCATIONS.md, tools/cut_places.py). Step 4 of a box: the same picture is the
// arrival and the door. They are sunny: by day, and in light rain or fog, which the game lays over
// them itself. The night and the snow keep the street.
// On for everybody since v6.6 (the owner's yes, 2026-12-28), with the painted boxes and the walk. ?places=off takes them
// down for that one visit, to compare. Pure: no DOM.
export const ON = true;
const at = (x, y) => ({ x, y });                          // the courier's face on the 1024 px master
export const PLACES = {
  eira: at(338, 508), hakaniemi: at(390, 526), hietalahti: at(327, 460), kallionkirkko: at(465, 620), kamppi: at(334, 533), katajanokka: at(347, 486),
  kauppatori: at(313, 452), lansiterminaali: at(297, 468), lasipalatsi: at(377, 498), olympiaterminaali: at(321, 472), ooppera: at(307, 476), senaatintori: at(440, 599),
  meilahti: at(342, 467), messukeskus: at(324, 476), pasila: at(346, 556), sornainen: at(326, 459),
  arabia: at(334, 498), kapyla: at(370, 491), kruunuvuori: at(296, 482), laajasalo: at(322, 434),
};
// on foot between two stops (step 3): the courier alone, and the card says who turns up
const WALK = at(519, 468);
const CROP = { '916': [224, 0, 576, 1024], '169': [0, 200, 1024, 576] };
const part = (p, fmt, dx = 0, dy = 0) => { const [x, y, w, h] = CROP[fmt]; return [+((p.x + dx - x) / w).toFixed(3), +((p.y + dy - y) / h).toFixed(3)]; };
let on = ON;
export const showPlaces = v => { on = v; };
export const showing = () => on;
// `ask` is the address's ?places, or null
export const wantPlaces = ask => (ask === 'off' ? false : ON || ask !== null);
export const placeAt = (id, sky) => (on && sky !== 'night' && sky !== 'snow' && PLACES[id] ? `at-${id}` : null);
export const walkPlace = sky => (on && sky !== 'night' && sky !== 'snow' ? 'at-walk' : null);
// the scenes, as play.js keeps them: where a push-in starts, and what a cropped screen holds in view (both of them)
export const PLACE_SCENES = Object.fromEntries(Object.entries({ ...PLACES, walk: WALK }).map(([id, p]) => [`m-at-${id}`, { moment: `at-${id}`, place: id, layers: [], face: { '916': part(p, '916'), '169': part(p, '169') }, focus: { '916': part(p, '916', 120, 10), '169': part(p, '169', 120, 30) } }]));
