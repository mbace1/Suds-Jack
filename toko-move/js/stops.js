// Toko Move v6.14 — THE REAL STOPS (owner, 2026-12-28: "travel along real tram routes, not just from location to
// location"). The rides always followed HSL's own track, but between two of the game's places nothing had a name.
// The pack has every stop of every line, so a ride calls at each of them now: where it is along the track, and
// what it is called. Pure: no DOM. test/stops.mjs holds it.
const KX = Math.cos(60.18 * Math.PI / 180);
const d2 = (a, b) => (a[0] - b[0]) ** 2 + ((a[1] - b[1]) * KX) ** 2;
const len = p => { let m = 0; for (let i = 1; i < p.length; i++) m += Math.sqrt(d2(p[i - 1], p[i])); return m; };
// HSL calls a metro station "Kampin metroasema"; its platform says Kamppi
const METRO = { 'Kampin': 'Kamppi', 'Rautatientorin': 'Rautatientori', 'Helsingin yliopiston': 'Helsingin yliopisto', 'Hakaniemen': 'Hakaniemi', 'Sörnäisten': 'Sörnäinen', 'Kalasataman': 'Kalasatama', 'Kulosaaren': 'Kulosaari', 'Herttoniemen': 'Herttoniemi', 'Siilitien': 'Siilitie', 'Itäkeskuksen': 'Itäkeskus', 'Ruoholahden': 'Ruoholahti', 'Lauttasaaren': 'Lauttasaari', 'Koivusaaren': 'Koivusaari' };
export const cleanName = n => { const s = String(n || '').replace(/´/g, "'"), m = /^(.*) metroasema$/.exec(s); return m ? METRO[m[1]] || m[1] : s.replace(/ \(M\)$/, '').replace(/^Kalasatama\/Leonkatu$/, 'Leonkatu').replace(/ siirt\.puutarha$/, ' siirtolapuutarha').replace(/ term\.$/, ' terminaali').replace(/ p\.$/, ' puisto').replace(/^Aleksant\. /, 'Aleksanterin ').replace(/^Munkkin\. puistotie$/, 'Munkkiniemen puistotie'); };

// `path` is the hop's own track ([[lat, lon]…], hopboard.js hopPath). Each stop of the line that lies on it, in the
// order you pass them: { name, at: 0…1 along the track }. The two ends carry the game's own names for them.
export function stopsAlong(pack, sourceId, path, from, to) {
  const line = pack?.lines?.find(l => l.id === sourceId), ends = [{ name: from, at: 0 }, { name: to, at: 1 }]; if (!line || !(path?.length > 1)) return ends;
  if (!pack.byStop) Object.defineProperty(pack, 'byStop', { value: new Map(pack.stops.map(s => [s.id, s])), enumerable: false });
  const run = [0]; for (let i = 1; i < path.length; i++) run.push(run[i - 1] + Math.sqrt(d2(path[i - 1], path[i]))); const all = run.at(-1) || 1, near = (120 / 111320) ** 2;
  const on = line.stops.map(id => pack.byStop.get(id)).filter(Boolean).map(s => { let bi = 0, bd = Infinity; path.forEach((p, i) => { const d = d2(p, [s.lat, s.lon]); if (d < bd) { bd = d; bi = i; } }); return { name: cleanName(s.name), at: run[bi] / all, d: bd, i: bi }; })
    .filter(s => s.d < near && s.i > 0 && s.i < path.length - 1).sort((a, b) => a.at - b.at);
  // the end stops themselves, and a stop the pack has twice, are one stop; two calls are never closer than two trams are long
  const gap = (60 / 111320) / all, mid = []; for (const s of on) { if (s.at < gap || s.at > 1 - gap || s.name === from || s.name === to) continue; const p = mid.at(-1); if (p && (s.at - p.at < gap || s.name === p.name)) continue; mid.push({ name: s.name, at: s.at }); }
  return [ends[0], ...mid, ends[1]];
}
// the next stop from t (0…1), as an index into the list; the last one once you are there
export const nextOf = (stops, t) => { const i = stops.findIndex(s => s.at > t + 1e-6); return i < 0 ? stops.length - 1 : i; };
// where on the ride a thing happens: at the real stop nearest the middle, where somebody can step on
export const callNear = (stops, t = .5) => stops.slice(1, -1).reduce((b, s) => (!b || Math.abs(s.at - t) < Math.abs(b.at - t) ? s : b), null);
// how fast the window goes by: slow into a stop and out of it, and still while the doors are open
export const paceAt = (stops, t) => { let d = 1; for (const s of stops) d = Math.min(d, Math.abs(s.at - t)); const gap = Math.min(.06, .5 / Math.max(1, stops.length)); return Math.max(.12, Math.min(1, d / gap)); };
export const lengthOf = len;
