// WHAT TIME IT IS WHERE YOU ARE. Every place asks this once it opens and once in a
// while after, so an evening visit is an evening. The hour is your own clock; how
// high the sun stands at that hour, and what the date means, belong to the place:
// five o'clock in December is night in the wood and an hour before sunset in the cove.
//
// ?at=2026-06-21T23:00 pretends (and runs on from there); ?at=off, or
// window.__tripClock = 'off', is a place that keeps its own time, as before v41.
const asked = new URLSearchParams(location.search).get('at') ?? window.__tripClock ?? '', born = Date.now(), from = asked && asked !== 'off' ? new Date(asked) : null;
export const CLOCK = asked !== 'off';
export const now = () => from && !isNaN(from) ? new Date(from.getTime() + Date.now() - born) : new Date();

const smooth = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
export const dayOfYear = d => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 1)) / 864e5) + 1;
/** hours by the sun: summer time taken back off, so noon is noon */
export function sunHour(d) {
  const y = d.getFullYear(), std = Math.max(new Date(y, 0, 1).getTimezoneOffset(), new Date(y, 6, 1).getTimezoneOffset());
  return (d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600 + (d.getTimezoneOffset() - std) / 60 + 24) % 24;
}
/** degrees the sun stands over the horizon at latitude `lat` */
export function sunAlt(d, lat) {
  const r = Math.PI / 180, tilt = -23.44 * Math.cos(2 * Math.PI * (dayOfYear(d) + 10) / 365.25) * r, a = (sunHour(d) - 12) * 15 * r;
  return Math.asin(Math.sin(lat * r) * Math.sin(tilt) + Math.cos(lat * r) * Math.cos(tilt) * Math.cos(a)) / r;
}
/** 0 by day, 0.5 with the sun just gone, 1 when it is dark */
export const nightAt = (d, lat) => { const a = sunAlt(d, lat); return a > -3 ? 0.5 * (1 - smooth(-3, 4, a)) : 0.5 + 0.5 * (1 - smooth(-13, -5, a)); };
/** 1 with the sun high, 0 while it is low enough to be golden */
export const noonAt = (d, lat) => smooth(9, 26, sunAlt(d, lat));
/** snow lying in the south of Finland: from the middle of December into April */
export function snowAt(d) { const n = dayOfYear(d), late = n > 200 ? smooth(335, 356, n) : 1 - smooth(82, 103, n); return late; }
/** the cove's wet half of the year, May to October: 0 dry, 1 wet */
export function wetAt(d) { const n = dayOfYear(d); return smooth(115, 150, n) * (1 - smooth(290, 325, n)); }
