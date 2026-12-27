// Toko Move v4.1 — THE STREET (owner, 2026-12: "Last 2/3 of the video look great", the painted scenes;
// "We need more animations"). The stop is the owner's own tram picture now, cut into layers
// (tools/cut_street.py), so the tram can drive: it comes out from behind the corner house along its
// track and leaves past you. One picture, and a street of its own for every stop: the houses wear that
// stop's colours, and its landmark stands at the end of the street.
//   · clouds drift, the courier breathes, the tram is scaled about the point its rails meet at
//   · rain and snow are the same picture in that light (never painted rain: the owner's rule)
// (v6.0; owner: "There was meant to be a location screen that shows a generic tramstop with a visible landmark from that
// location to show that you're in a different spot") Every place is this one stop, and across the square, where the far
// house stood, is the thing you know the place by, as large as the picture lets it be (tools/cut_places.py). Painted ones
// drop in by name (art/ART-REQUEST-LOCATIONS.md): scenes/street/place-<stop>.webp and its box in street.json.
// The night (v4.3) is the same corner after eleven, lit by itself (tools/night_street.py): the lamp, the bar's
// sign, whoever is still up, and the tram's own light, which comes and goes with the tram. Pure: strings and numbers, no DOM.
export const DIR = 'scenes/street';
export const SPEC = { ar: 1, face: [.43, .673], focus: { '916': [.52, .5], '169': [.52, .5] }, focusEmpty: { '916': [.4, .5], '169': [.42, .4] }, focusActor: { '916': [.52, .66], '169': [.52, .72] } };
// at night the frame leans to the bar on the corner: it is what there is to look at
export const SPEC_NIGHT = { ...SPEC, focus: { '916': [.6, .5], '169': SPEC.focus['169'] }, focusEmpty: { '916': [.5, .5], '169': [.44, .41] } };
// where the rails meet, as fractions of the picture: the tram is scaled about it (transform-origin)
export const VANISH = [-298 / 1024, 196 / 1024];
// the line's number, on the tram's own sign over the windscreen
export const SIGN = [.7305, .5755, .062, .021];

// [the far house, the corner house, the near house]; a stop that is not listed wears the picture's own
const WALLS = {
  kallionkirkko: ['#f0c4b0', '#5c7a70', null], senaatintori: ['#e4e2cc', '#c79a3c', '#dfe3cf'], kamppi: [null, '#5b7396', null], pasila: ['#cfdde2', '#7d6a66', '#ecd2c8'],
  sornainen: [null, null, '#e9cdb6'], kapyla: ['#dce3c0', '#b8503f', '#ead9a0'], hakaniemi: ['#ecd0a0', '#8a6f9c', null], ooppera: ['#eadfcd', '#7f9a86', '#d9e2e4'],
  lasipalatsi: ['#ece6d2', '#4f8390', null], ruoholahti: ['#e9d9a4', '#a8674e', '#dbe2cf'], kruunuvuori: ['#d6e0e0', '#4f7d86', null], laajasalo: ['#dfe6cf', '#74906a', '#ecdcc0'], arabia: ['#e6c9ba', '#8c4b3d', '#efe0bd'], eira: ['#efcdbd', '#6f8f6d', '#e8dcb4'],
  meilahti: ['#dfe5d8', '#7a8ea6', null], messukeskus: ['#d8dfe4', '#99805f', '#e6e0d0'], hietalahti: ['#e9d4ac', '#516f86', '#ecd6cc'], katajanokka: ['#ead0b4', '#a4553f', '#dfe0c4'] };
export const wallsOf = at => WALLS[at] || [null, null, null];
// what you know the place by, said once when you get there: [English, Finnish]
export const KNOWN_BY = {
  arabia: ['the old china factory', 'vanha posliinitehdas'], eira: ['the pink villa', 'vaaleanpunainen huvila'], hakaniemi: ['the red market hall', 'punainen kauppahalli'], hietalahti: ['the shipyard cranes', 'telakan nosturit'],
  kalasatama: ['the tall towers', 'korkeat tornit'], kallionkirkko: ['the granite church', 'graniittikirkko'], kamppi: ['the wooden chapel', 'puinen kappeli'], kapyla: ['the wooden houses', 'puutalot'],
  katajanokka: ['the red cathedral', 'punainen katedraali'], kauppatori: ['the big wheel and the market', 'maailmanpyörä ja tori'], kruunuvuori: ['the tram bridge', 'ratikkasilta'], laajasalo: ['the rocks and the firs', 'kalliot ja kuuset'],
  lansiterminaali: ['the Tallinn ferry', 'Tallinnan lautta'], lasipalatsi: ['the white tower', 'valkoinen torni'], meilahti: ['the hospital', 'sairaala'], messukeskus: ['the fair hall and its flags', 'messuhalli ja sen liput'],
  olympiaterminaali: ['the Stockholm ferry', 'Tukholman laiva'], ooppera: ['the white opera house', 'valkoinen oopperatalo'], pasila: ['the dark towers', 'tummat tornit'], rautatientori: ['the station clock', 'aseman kello'],
  ruoholahti: ['the old cable factory', 'vanha kaapelitehdas'], senaatintori: ['the white cathedral', 'valkoinen tuomiokirkko'], sornainen: ['the old gasworks', 'vanha kaasutehdas'] };
export const walled = () => Object.keys(WALLS);

// which picture a stop stands in: 'legacy' (the drawn iso stop, for the museum tram) or 'street'
export function standsIn({ sky, model = null }) {
  if (sky === 'night') return { kind: 'street' };
  if (model === 'museum') return { kind: 'legacy' };
  return { kind: 'street' };
}
const css = o => Object.entries(o).map(([k, v]) => `${k}:${v}`).join(';'), pct = v => `${+(v * 100).toFixed(3)}%`;
const boxed = b => css({ left: pct(b[0]), top: pct(b[1]), width: pct(b[2]), height: pct(b[3]), right: 'auto', bottom: 'auto' });
const layer = (file, cls = '', style = '', extra = '') => `<div class="L ${cls}" style="background-image:url(${DIR}/${file}.webp)${style ? ';' + style : ''}"${extra}></div>`;
const wall = (name, colour) => (colour ? `<div class="L wall" style="background-color:${colour};-webkit-mask-image:url(${DIR}/wall-${name}.webp);mask-image:url(${DIR}/wall-${name}.webp)"></div>` : '');
const light = w => (w === 'rain' || w === 'snow' ? `-${w}` : '');
const placeHtml = (at, boxes) => (boxes?.place?.[at] ? layer(`place-${at}`, 'land', boxed(boxes.place[at]), ` data-land="${at}"`) : '');
export function streetHtml({ at, weather = 'clear', boxes = null, night = false, moon = false, twin = false, mob = false }) {
  if (night) return nightHtml({ at, weather, boxes, moon, twin, mob });
  const k = light(weather), [, red, near] = k === '-snow' ? [null, null, null] : wallsOf(at);
  return `<div class="L sky ${esc(weather)}"></div>${k ? '' : layer('clouds', 'clouds')}`
    + layer(`ground${k}`, 'ground') + placeHtml(at, boxes) + layer(`open${k}`, 'street') + wall('red', red)
    + `<div class="L tram street" id="v3tram" hidden style="background-image:url(${DIR}/tram.webp);transform-origin:${pct(VANISH[0])} ${pct(VANISH[1])}"><span class="chip" id="v3chip"></span></div>`
    + layer(`front${k}`, 'front') + wall('near', near)
    + layer('courier', 'courier', boxed([392 / 1024, 660 / 1024, 128 / 1024, 220 / 1024]));
}
// ── after eleven ──
// (v4.5) the zombies, round the courier: [who, the feet's x and y, how big, facing left], far ones first; the last two stand in front.
// Their pictures are 150 × 200 with the feet at 62, 192 (tools/night_zombies.py), and a flip turns about the feet
export const MOB = [['hood', 392, 716, .62, 1], ['coat', 206, 744, .7, 0], ['fold', 516, 772, .74, 1], ['hair', 350, 806, .86, 0], ['shoe', 566, 862, .95, 1], ['fold', 226, 852, .95, 0]];
const mobHtml = front => MOB.filter(z => (z[2] > 850) === front).map(([who, x, y, k, left], i) => layer(`zombie-${who}-night`, `zombie z${(i + (front ? 4 : 0)) % 6}${left ? ' left' : ''}`, at4(x - 62 * k, y - 192 * k, 150 * k, 200 * k))).join('');
const TWIN = [700, 640, 62];
const SIGNS = ['BAARI', 'GRILLI', 'KEBAB', 'SAUNA', 'KIOSKI', 'KARAOKE'], signOf = at => SIGNS[[...String(at)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % SIGNS.length];
const at4 = (x, y, w, h) => css({ left: pct(x / 1024), top: pct(y / 1024), width: pct(w / 1024), height: pct(h / 1024), right: 'auto', bottom: 'auto' });
function nightHtml({ at, weather, boxes, moon, twin, mob }) {
  const k = weather === 'snow' ? '-snow' : '', [, red, near] = wallsOf(at), word = signOf(at);
  return `<div class="L sky dark ${esc(weather)}"></div>${weather === 'clear' || moon ? `<div class="L stars"></div>` : ''}${moon ? `<div class="L moon" style="${at4(604, 78, 74, 74)}"></div>` : ''}`
    + layer(`ground-night${k}`, 'ground') + placeHtml(at, boxes) + layer(`open-night${k}`, 'street') + wall('red', red)
    + `<div class="L tv" style="${at4(897, 268, 36, 46)}"></div>`
    + `<svg class="L neon" style="${at4(874, 440, 150, 42)}" viewBox="0 0 150 42" aria-hidden="true"><text x="52" y="31" text-anchor="middle" textLength="${Math.min(98, word.length * 20)}" lengthAdjust="spacingAndGlyphs">${word}</text></svg>`
    + `<div class="L tram street" id="v3tram" hidden style="background-image:url(${DIR}/tram-night.webp),url(${DIR}/glow-night.webp);transform-origin:${pct(VANISH[0])} ${pct(VANISH[1])}"><span class="chip" id="v3chip"></span></div>`
    + layer(`front-night${k}`, 'front') + wall('near', near)
    // somebody in the lit window, now and then
    + `<svg class="L watcher" style="${at4(35, 34, 56, 84)}" viewBox="0 0 56 84" aria-hidden="true"><path d="M12 84 V62 q0 -14 12 -16 v-5 a12 13 0 1 1 9 0 v5 q12 2 12 16 V84Z"/></svg>`
    // (v4.4) once the last parcel is delivered there are two of you; the other one never sits down
    + (mob ? mobHtml(false) : '') + (twin ? layer('courier-night', 'courier twin', at4(TWIN[0], TWIN[1], TWIN[2], TWIN[2] * 220 / 128)) : '')
    + layer('courier-night', 'courier', boxed([392 / 1024, 660 / 1024, 128 / 1024, 220 / 1024])) + (mob ? mobHtml(true) : '');
}
const esc = s => String(s).replace(/[^a-z0-9-]/gi, '');
export const actorHtml = (id, boxes) => (boxes?.actor?.[id] ? layer(`actor-${id}`, 'actor', boxed(boxes.actor[id]), ` data-actor="${esc(id)}"`) : '');
// The drive, as distances: a tram that is D times as far as where it stops is 1/D as big. It slows in
// evenly, and gathers speed on its way out until its tail has left the picture.
export function driveFrames(dir, n = 14) {
  const out = [];
  for (let i = 0; i <= n; i++) { const t = i / n, D = dir === 'in' ? 1 + 6.5 * (1 - t) ** 2.2 : 1 - 0.69 * t ** 1.9; out.push({ transform: `scale(${(1 / D).toFixed(4)})`, offset: t }); }
  return out;
}
// the pictures a street needs, to have them in hand before it is shown
export const files = (at, weather, boxes, night = false, mob = false) => { if (night) { const s = weather === 'snow' ? '-snow' : ''; return [`ground-night${s}`, `open-night${s}`, `front-night${s}`, 'tram-night', 'glow-night', 'courier-night', ...(mob ? [...new Set(MOB.map(z => `zombie-${z[0]}-night`))] : []), ...(boxes?.place?.[at] ? [`place-${at}`] : [])].map(f => `${DIR}/${f}.webp`); }
  const k = light(weather), [, red, near] = wallsOf(at);
  return [...(k ? [] : ['clouds']), `ground${k}`, `open${k}`, `front${k}`, 'tram', 'courier', ...(boxes?.place?.[at] ? [`place-${at}`] : []), ...(red ? ['wall-red'] : []), ...(near ? ['wall-near'] : [])].map(f => `${DIR}/${f}.webp`); };
