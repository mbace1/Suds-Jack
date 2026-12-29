// THE REAL STOPS (v6.14, js/stops.js): every ride the game can offer calls at HSL's own stops, in order. Bare node.
//   node toko-move/test/stops.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildRealHelsinki } from '../js/real-helsinki.js';
const T = await import('../js/stops.js'), J = await import('../js/journey.js'), { HopBoard } = await import('../js/hopboard.js');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log(`ok   ${m}`); };
const pack = JSON.parse(readFileSync(new URL('../cities/helsinki.json', import.meta.url), 'utf8')), net = J.network(buildRealHelsinki(pack));
const path = hop => HopBoard.prototype.hopPath.call({ net, transit: { layers: pack.lines } }, hop);
const of = (line, i, k) => { const hop = { kind: 'ride', from: line.nodes[i], to: line.nodes[k], line }; return T.stopsAlong(pack, line.sourceId, path(hop), net.name(hop.from), net.name(hop.to)); };
const real = new Set(pack.stops.map(s => T.cleanName(s.name))); let legs = 0, mids = 0, most = 0, bad = [], back = 0;
for (const line of net.lines) for (let i = 0; i < line.nodes.length; i++) for (let k = 0; k < line.nodes.length; k++) { if (i === k || line.nodes[i] === line.nodes[k]) continue; const s = of(line, i, k), m = s.slice(1, -1); legs++; mids += m.length; most = Math.max(most, m.length);
  if (s.some((x, j) => j && !(x.at > s[j - 1].at)) || m.some(x => !real.has(x.name)) || new Set(s.map(x => x.name)).size !== s.length) bad.push(`${line.label} ${s.map(x => x.name).join('>')}`);
  if (of(line, k, i).map(x => x.name).reverse().join() === s.map(x => x.name).join()) back++; }
ok(!bad.length, `every ride's stops are real, in order, none twice (${legs} rides, ${(mids / legs).toFixed(1)} stops between on average, ${most} at most) ${bad.slice(0, 3)}`);
ok(back === legs, 'the way back calls at the same stops');
const tram7 = net.lines.find(l => l.label === '7' && l.nodes.includes('rautatientori') && l.nodes.includes('senaatintori')), names = of(tram7, tram7.nodes.indexOf('rautatientori'), tram7.nodes.indexOf('senaatintori')).map(s => s.name);
ok(names.join() === 'Rautatientori,Aleksanterinkatu,Senaatintori', `the 7 from the station to the square: ${names.join(' › ')}`);
ok(![...real].some(x => /\(M\)|metroasema|´| p\.$|term\./.test(x)), 'no stop is called what only a timetable calls it');
const four = [{ at: 0 }, { at: .3 }, { at: .8 }, { at: 1 }];
ok(T.nextOf(four, 0) === 1 && T.nextOf(four, .3) === 2 && T.nextOf(four, 1) === 3 && T.callNear(four).at === .3 && T.callNear([four[0], four[3]]) === null, 'the next one, and the one where something happens');
ok(T.paceAt(four, .3) < .2 && T.paceAt(four, .55) === 1, 'the tram slows for a stop, and only there');
console.log(`stops: ${n} checks passed`);
