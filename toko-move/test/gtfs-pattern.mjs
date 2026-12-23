// The packer picks the way a line goes on most weekdays, not its longest trip
// (owner, 2026-12-23: a normal weekday network, never HSL's diversions).
//   node toko-move/test/gtfs-pattern.mjs
import { packFromGtfs, weekdaysOf } from '../../scripts/gtfs.mjs';

let fail = 0, pass = 0;
const ok = (n, c, x = '') => { if (c) { pass++; console.log(`  ok   ${n}`); } else { fail++; console.log(`  FAIL ${n} ${x}`); } };
const T = s => Buffer.from(s.trim() + '\n');
// line 4: NORMAL a-b-c, sixty weekday trips; a DIVERSION a-x-y-b-c for one week,
// longer; a SUNDAY way a-d-c with more trips than either; and the way back
const feed = (extra = {}) => {
  const trips = ['route_id,service_id,trip_id,direction_id,shape_id'], times = ['trip_id,stop_sequence,stop_id'];
  const add = (id, service, dir, shape, stops) => { trips.push(`R4,${service},${id},${dir},${shape}`); stops.forEach((s, i) => times.push(`${id},${i + 1},${s}`)); };
  for (let i = 0; i < 3; i++) add(`n${i}`, 'WK', 0, 'normal', ['a', 'b', 'c']);
  for (let i = 0; i < 3; i++) add(`v${i}`, 'DIV', 0, 'divert', ['a', 'x', 'y', 'b', 'c']);
  for (let i = 0; i < 90; i++) add(`s${i}`, 'SUN', 0, 'sunday', ['a', 'd', 'c']);
  add('back', 'WK', 1, 'return', ['c', 'b', 'a']);
  const m = new Map(Object.entries({
    'routes.txt': T('route_id,route_short_name,route_long_name,route_type\nR4,4,A - C,0'),
    'trips.txt': T(trips.join('\n')), 'stop_times.txt': T(times.join('\n')),
    'stops.txt': T('stop_id,stop_name,stop_lat,stop_lon\na,A,60.1,24.9\nb,B,60.11,24.9\nc,C,60.12,24.9\nd,D,60.13,24.9\nx,X,60.14,24.9\ny,Y,60.15,24.9'),
    // 2026-10-05 is a Monday; four weeks. The diversion is its second week.
    'calendar.txt': T('service_id,monday,tuesday,wednesday,thursday,friday,saturday,sunday,start_date,end_date\nWK,1,1,1,1,1,0,0,20261005,20261101\nSUN,0,0,0,0,0,0,1,20261005,20261101'),
    'calendar_dates.txt': T('service_id,date,exception_type\n' + [12, 13, 14, 15, 16].flatMap(d => [`WK,202610${d},2`, `DIV,202610${d},1`]).concat('DIV,20261017,1').join('\n')),
    ...extra }));
  for (const [k, v] of m) if (!v) m.delete(k);
  return m;
};
const way = p => p.lines[0].stops.join('');
const net = packFromGtfs(feed(), { modes: ['TRAM'] });
ok('the line goes the way it goes on most weekdays', way(net) === 'abc', way(net));
ok('the old rule took the diversion, because it is longer', way(packFromGtfs(feed(), { modes: ['TRAM'], pattern: 'longest' })) === 'axybc');
const w = net.patterns[0].ways;
ok('and it says what it weighed: 3 trips x 15 days, against 3 x 5', w[0].weight === 45 && w.find(x => x.shape === 'divert').weight === 15, JSON.stringify(w));
ok('ninety Sunday trips weigh nothing', w.find(x => x.shape === 'sunday').weight === 0);
const get = name => { const f = feed().get(name).toString().trim().split('\n').map(r => r.split(',')), h = f.shift(); return { rows: f, at: (r, k) => r[h.indexOf(k)] }; };
const d = weekdaysOf(feed(), get);
ok('a removed day is not a day, and an added Saturday is not a weekday', d.get('WK') === 15 && d.get('DIV') === 5 && d.get('SUN') === 0, JSON.stringify([...d]));
ok('a feed with no calendar falls back to the longest', way(packFromGtfs(feed({ 'calendar.txt': null, 'calendar_dates.txt': null }), { modes: ['TRAM'] })) === 'axybc');
ok('a feed with only calendar_dates still counts', packFromGtfs(feed({ 'calendar.txt': null }), { modes: ['TRAM'] }).lines.length === 1);
console.log(`\ngtfs pattern: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
