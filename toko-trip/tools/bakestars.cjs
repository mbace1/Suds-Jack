// bakestars.cjs DATA : the real night sky → place/skydata.js
// DATA is the `data` folder of the npm package d3-celestial (BSD-3-Clause, © 2015 Olaf Frohn): every
// star the eye can see (stars.6.json, from the Hipparcos catalogue), and the lines people draw between
// them. Kept to six bytes a star and nine a line, brightest first, so a headset can stop early.
const fs = require('fs'), path = require('path'), D = process.argv[2], read = f => JSON.parse(fs.readFileSync(path.join(D, f)));
const ra = v => Math.round(((v + 360) % 360) / 360 * 65535) & 65535, dec = v => Math.round(v / 90 * 32767);
const S = read('stars.6.json').features.map(f => ({ p: f.geometry.coordinates, m: +f.properties.mag, c: +f.properties.bv || 0 })).sort((a, b) => a.m - b.m), sb = Buffer.alloc(S.length * 6);
S.forEach((s, i) => { sb.writeUInt16LE(ra(s.p[0]), i * 6); sb.writeInt16LE(dec(s.p[1]), i * 6 + 2); sb[i * 6 + 4] = Math.round((s.m + 2) * 30); sb[i * 6 + 5] = Math.round((Math.min(2.2, Math.max(-0.4, s.c)) + 0.4) * 98); });
const N = read('constellations.json').features, L = read('constellations.lines.json').features, names = [], seg = [];
for (const f of L) { const n = N.find(q => q.id === f.id); if (!n) throw new Error('no name for ' + f.id); const k = names.length; names.push([(n.properties.la || n.properties.name).replace('Maior', 'Major'), n.properties.en]);
  for (const line of f.geometry.coordinates) for (let i = 1; i < line.length; i++) seg.push([k, line[i - 1], line[i]]); }
const lb = Buffer.alloc(seg.length * 9); seg.forEach(([k, a, b], i) => { lb[i * 9] = k; lb.writeUInt16LE(ra(a[0]), i * 9 + 1); lb.writeInt16LE(dec(a[1]), i * 9 + 3); lb.writeUInt16LE(ra(b[0]), i * 9 + 5); lb.writeInt16LE(dec(b[1]), i * 9 + 7); });
fs.writeFileSync(path.join(__dirname, '..', 'place', 'skydata.js'), `// MADE BY tools/bakestars.cjs, do not edit. Star and constellation data from d3-celestial,
// Copyright (c) 2015 Olaf Frohn, BSD-3-Clause: the full notice is in skydata-LICENSE.txt.
export const STARS = '${sb.toString('base64')}';
export const LINES = '${lb.toString('base64')}';
export const NAMES = ${JSON.stringify(names)};
`);
console.log(S.length, 'stars,', seg.length, 'lines,', names.length, 'figures');
