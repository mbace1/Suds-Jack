// Toko Move v3.12–v3.13 — THE MOMENTS (the owner's approved exterior art,
// PR #632: 29 scenes, art/approved-exteriors/APPROVED-ART.json is the inventory;
// all 29 are in the game: the demonstration, HELD until the owner signed the
// march off, is the halt on Mannerheimintie since v3.16).
//
// Illustrations of the job itself, each standing full frame at the beat it
// draws, under the panel that beat already has:
//   · a job is TAKEN — a handover where you are: the station at Rautatientori,
//     the canal at Ruoholahti, the market quay at the harbour stops, the
//     lakeside park at the park stops; anywhere else a kiosk hatch, a bench,
//     or the tram stop
//   · a job is DELIVERED — the same places at the drop, else a doorway, a
//     cyclist at the steps, or the bench
//   · a tram is BOARDED (after it has pulled in) — a tram stop, five ways
//   · a metro is BOARDED — at Kalasatama, the open-air platform (four ways:
//     of the game's 23 places only Kalasatama has an outdoor metro); anywhere
//     else, the stairs down
//   · (v3.13) a CARD has its scene while it is played: the tourist and her map
//     (the `map` card), the sealed parcel between the kiosk and the tram
//     (`sealed`), the lady who saved you a seat (`granny2`, aboard); and a
//     CHOICE its consequence: walking the lady across (`granny`, the first
//     option) is the crossing
//   · (v3.13) SNOW has its own: a walk or a delivery on a snowy day is the
//     courier on the snowy steps
// The rest of the art is sunny (the owner: "Sunny ones work, rain doesn't"),
// so it stands by day on a clear day; the night shift and the other weather
// keep the game's own scenes. The saved seat is inside a tram, so it stands by
// day in any weather. Five scenes were approved in landscape only and no
// portrait was made of them; a phone held upright picks from the others.
//
// A beat picks from its pool by the thing itself (the drop, the ride), so the
// same drop is always the same picture and the next one, likely, is not.
//
// `face` is where the push-in starts and `keep` what a cropped screen holds in
// view, as fractions of each format. The four open-perspectives scenes carry
// their pack's crop boxes and courier faces instead (sources/compose.py,
// crop-metadata.json — test/moments.mjs holds them to it).
// Pure: no DOM.
const BOTH = ['169', '916'], WIDE = ['169'];
export const MOMENTS = {
  // the open-perspectives pack (measured on its masters)
  kiosk:     { src: ['sunny-open-perspectives', 'kiosk'], fmts: BOTH, at: [377, 319], crop: { '169': [0, 200, 1024, 776], '916': [260, 0, 836, 1024] } },
  doorway:   { src: ['sunny-open-perspectives', 'doorway'], fmts: BOTH, at: [528, 180], keep: [528, 330], crop: { '169': [0, 64, 1024, 640], '916': [240, 0, 816, 1024] } },
  cyclist:   { src: ['sunny-open-perspectives', 'cyclist'], fmts: BOTH, at: [470, 560], keep: [760, 520], crop: { '169': [0, 152, 1024, 728], '916': [272, 0, 848, 1024] } },
  'metro-open': { src: ['sunny-open-perspectives', 'metro'], fmts: BOTH, at: [434, 597], keep: [633, 597], crop: { '169': [0, 248, 1024, 824], '916': [380, 0, 956, 1024] } },
  // the rest, framed by eye on a phone (fractions per format; the middle if not said)
  bench:     { src: ['sunny-open-backgrounds', 'bench'], fmts: BOTH },
  'tram-open': { src: ['sunny-open-backgrounds', 'tram'], fmts: BOTH },
  'tram-stop': { src: ['sunny-new-locations', 'tram'], fmts: BOTH, keep: { '916': [.45, .55] } },
  'tram-quiet': { src: ['sunny-minimal-comparisons', 'tram'], fmts: BOTH, keep: { '916': [.45, .55] } },
  'metro-east': { src: ['sunny-new-locations', 'metro'], fmts: BOTH, keep: { '916': [.62, .5] } },
  'metro-quiet': { src: ['sunny-minimal-comparisons', 'metro'], fmts: BOTH, keep: { '916': [.62, .5] } },
  park:      { src: ['sunny-new-locations', 'park'], fmts: BOTH },
  kalasatama: { src: ['sunny-city-arrivals', 'kalasatama'], fmts: BOTH, keep: { '916': [.42, .55] } },
  station:   { src: ['sunny-city-arrivals', 'station'], fmts: BOTH },
  canal:     { src: ['sunny-city-arrivals', 'canal'], fmts: BOTH },
  ferry:     { src: ['sunny-dual-crop-v2', 'harbour'], fmts: BOTH },
  // approved in landscape only
  'stop-handoff': { src: ['outdoor-weather-tests', 'tram'], fmts: WIDE },
  'harbour-handoff': { src: ['outdoor-weather-tests', 'harbour'], fmts: WIDE },
  'metro-stairs': { src: ['outdoor-weather-tests', 'metro'], fmts: WIDE },
  stairs:    { src: ['sunny-camera-studies', '03-elevated-metro'], fmts: WIDE },
  quay:      { src: ['sunny-camera-studies', '04-close-quay'], fmts: WIDE },
  // v3.13: encounters, weather and choice/consequence (both formats each)
  tourist:   { src: ['encounters-weather-studies', 'tourist'], fmts: BOTH },
  wind:      { src: ['encounters-weather-studies', 'wind'], fmts: BOTH },
  snow:      { src: ['encounters-weather-studies', 'snow'], fmts: BOTH },
  crossing:  { src: ['choice-consequence-studies', 'crossing'], fmts: BOTH },
  'saved-seat': { src: ['choice-consequence-studies', 'saved-seat'], fmts: BOTH, keep: { '916': [.6, .5] } },
  'sealed-place': { src: ['choice-consequence-studies', 'sealed-place'], fmts: BOTH },
  // v3.14: the wallet, handed in at the kiosk (the mission card's first option)
  wallet:    { src: ['encounters-weather-studies', 'wallet'], fmts: BOTH },
  // v3.16: the march on Mannerheimintie, the owner's go (2026-11-08: "For central
  // lines, especially around Mannerheimintie. The congress building area")
  demonstration: { src: ['choice-consequence-studies', 'demonstration'], fmts: BOTH },
};
// approved, and NOT in the game yet — each waiting on a decision that is not the art's
// (the demonstration was held here until the owner signed the march off, v3.16)
export const HELD = { platform: [['sunny-dual-crop-v2', 'platform'], 'v4.2: its tram is the size of a matchstick, and it came right after the big tram drove up the street (v4.1).'] };
const frac = (m, fmt, p) => { const [x0, y0, x1, y1] = m.crop[fmt]; return [+((p[0] - x0) / (x1 - x0)).toFixed(3), +((p[1] - y0) / (y1 - y0)).toFixed(3)]; };
export const faceIn = (id, fmt) => { const m = MOMENTS[id]; return m.crop ? frac(m, fmt, m.at) : (m.face?.[fmt] || m.keep?.[fmt] || [.5, .5]); };
// what a cropped screen keeps in view: the face, unless the scene says otherwise
// (the cyclist's portrait has the courier's back at one edge and her face at the
// other: a phone keeps her face and the parcel; sideways, the doorway keeps the
// courier's middle, so his parcel is not on the frame's edge; the metro's
// portrait keeps the courier at its edge and the cab's front)
export const keepIn = (id, fmt) => { const m = MOMENTS[id]; return m.crop ? frac(m, fmt, m.keep || m.at) : (m.keep?.[fmt] || faceIn(id, fmt)); };

// ── the pools ───────────────────────────────────────────────────────────────
const HARBOUR = ['kauppatori', 'olympiaterminaali', 'katajanokka', 'lansiterminaali'];
const PARKS = ['ooppera', 'meilahti', 'arabia', 'kapyla'];
// a handover that has a place of its own (the station's granite, the canal's
// bridge, the market quay and the ferry, the lakeside reeds of Töölönlahti and
// Vanhankaupunginlahti)
export const HANDOFF_AT = { rautatientori: ['station'], ruoholahti: ['canal'],
  ...Object.fromEntries(HARBOUR.map(p => [p, ['harbour-handoff', 'quay', 'ferry']])), ...Object.fromEntries(PARKS.map(p => [p, ['park']])) };
// (v6.0) at the door somebody with a name opens (boxes.js), so there a place shows its own person or nobody: Anneli at
// the station, Riikka by the canal, the ferry from above. The rest wait for places.js
export const OWN_AT = { rautatientori: ['station'], ruoholahti: ['canal'], ...Object.fromEntries(HARBOUR.map(p => [p, ['ferry']])) };
export const doorMoment = (at, fmt, sky) => (sky === 'clear' ? pick(OWN_AT[at], fmt, at) : null);
export const PICKUP = ['kiosk', 'bench', 'stop-handoff'];
export const DELIVERY = ['doorway', 'cyclist', 'bench'];
export const BOARD_TRAM = ['tram-stop', 'tram-quiet', 'tram-open', 'stop-handoff', 'wind'];
export const BOARD_METRO_KALASATAMA = ['metro-open', 'metro-east', 'metro-quiet', 'kalasatama'];
export const BOARD_METRO = ['metro-stairs', 'stairs'];
// the old trams are their own pictures (the museum tram, the Nr I and II): the art draws today's
const OLD = new Set(['museum', 'nr1', 'nr2']);

// FNV-1a, then a final mix: FNV's low bits barely move for keys that differ
// only at the end (rides from one stop picked two of four pictures)
const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return h >>> 0; };
export function pick(pool, fmt, key) { const can = (pool || []).filter(id => MOMENTS[id]?.fmts.includes(fmt)); return can.length ? can[hash(key) % can.length] : null; }
const place = (at, generic, fmt, key) => pick(HANDOFF_AT[at], fmt, key) || pick(generic, fmt, key);
// `sky` is the hour and the weather: 'night', or the day's 'clear' | 'rain' | 'snow' | 'fog'
export const pickupMoment = (at, job, fmt, sky) => (sky === 'clear' && job ? place(at, PICKUP, fmt, `${at}|${job.to}|${job.cargo}`) : null);
export const deliveryMoment = (d, fmt, sky) => (!d ? null : sky === 'clear' ? place(d.to, DELIVERY, fmt, `${d.to}|${d.contents}`) : sky === 'snow' ? pick(['snow'], fmt, d.to) : null);
export const walkMoment = (hop, fmt, sky) => (sky === 'snow' && hop?.kind === 'walk' ? pick(['snow'], fmt, hop.to) : null);
// a card's scene while it is played, and a choice's consequence
export const CARD_SCENE = { map: ['tourist', 'clear'], sealed: ['sealed-place', 'clear'], granny2: ['saved-seat', 'day'] };
export const CHOICE_SCENE = { granny: { 'Walk her across': 'crossing' }, wallet: { 'Hand it in at the kiosk': 'wallet' } };
const under = (want, sky) => (want === 'day' ? sky !== 'night' : sky === want);
export const cardMoment = (id, fmt, sky) => { const c = CARD_SCENE[id]; return c && under(c[1], sky) ? pick([c[0]], fmt, id) : null; };
// a halt with a cause of its own (v3.16): the march, drawn from above on any day
export const HALT_SCENE = { march: ['demonstration', 'day'] };
export const haltMoment = (cause, fmt, sky) => { const c = HALT_SCENE[cause]; return c && under(c[1], sky) ? pick([c[0]], fmt, cause) : null; };
export const choiceMoment = (id, label, fmt, sky) => { const m = CHOICE_SCENE[id]?.[label]; return m && sky === 'clear' ? pick([m], fmt, id) : null; };
export function boardMoment(hop, fmt, sky) {
  if (sky !== 'clear' || hop?.kind !== 'ride' || OLD.has(hop.model)) return null;
  const key = `${hop.from}|${hop.to}|${hop.line?.id || ''}`;
  if (hop.model === 'metro') return pick(hop.from === 'kalasatama' ? BOARD_METRO_KALASATAMA : BOARD_METRO, fmt, key);
  return pick(BOARD_TRAM, fmt, key);
}
