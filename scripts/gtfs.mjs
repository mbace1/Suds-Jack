// Dependency-free GTFS ZIP + CSV reader used by Toko Move city-pack tools.
// Large agency feeds can contain CSV members whose inflated size exceeds
// Node's maximum single-string length, so large members are iterated row by
// row directly from their Buffer rather than converted to one giant string.

import { inflateRawSync } from 'node:zlib';

export function readZip(buf) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= 0 && i > buf.length - 66000; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('not a zip: no end-of-central-directory record');

  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const out = new Map();
  for (let n = 0; n < count; n++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('zip central directory is corrupt');
    const method = buf.readUInt16LE(p + 10);
    const compSize = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const localAt = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nameLen);
    const lNameLen = buf.readUInt16LE(localAt + 26);
    const lExtraLen = buf.readUInt16LE(localAt + 28);
    const start = localAt + 30 + lNameLen + lExtraLen;
    const raw = buf.subarray(start, start + compSize);
    if (method === 0) out.set(name, raw);
    else if (method === 8) out.set(name, inflateRawSync(raw));
    else throw new Error(`${name}: compression method ${method} is not supported`);
    p += 46 + nameLen + extraLen + commentLen;
  }
  return out;
}

function parseRow(text) {
  const row = [];
  let field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else quoted = false;
      } else field += c;
      continue;
    }
    if (c === '"') { quoted = true; continue; }
    if (c === ',') { row.push(field); field = ''; continue; }
    if (c === '\r' || c === '\n') continue;
    field += c;
  }
  row.push(field);
  return row;
}

export function parseCsv(text) {
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  const rows = [];
  let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else quoted = false;
      } else field += c;
      continue;
    }
    if (c === '"') { quoted = true; continue; }
    if (c === ',') { row.push(field); field = ''; continue; }
    if (c === '\n') { row.push(field); field = ''; rows.push(row); row = []; continue; }
    if (c === '\r') continue;
    field += c;
  }
  if (field.length || row.length) { row.push(field); rows.push(row); }
  const head = rows.shift() ?? [];
  const idx = new Map(head.map((h, i) => [h.trim(), i]));
  return {
    head,
    at: (r, name) => { const i = idx.get(name); return i === undefined ? undefined : r[i]; },
    has: name => idx.has(name),
    rows: rows.filter(r => r.length > 1),
  };
}

// Re-iterable CSV view over a Buffer. GTFS does not permit embedded newlines in
// fields in the HSL files used here; quoted commas/doubled quotes are handled by
// parseRow. Each line is decoded separately, so even a 500+ MB stop_times.txt
// never becomes one JavaScript string.
export function parseCsvBuffer(buf) {
  let start = 0;
  let nl = buf.indexOf(0x0a, start);
  if (nl < 0) nl = buf.length;
  let headText = buf.toString('utf8', start, nl);
  if (headText.charCodeAt(0) === 0xfeff) headText = headText.slice(1);
  const head = parseRow(headText);
  const idx = new Map(head.map((h, i) => [h.trim(), i]));
  const dataStart = Math.min(buf.length, nl + 1);
  const rows = {
    *[Symbol.iterator]() {
      let at = dataStart;
      while (at < buf.length) {
        let end = buf.indexOf(0x0a, at);
        if (end < 0) end = buf.length;
        if (end > at) {
          const row = parseRow(buf.toString('utf8', at, end));
          if (row.length > 1) yield row;
        }
        at = end + 1;
      }
    },
  };
  return {
    head,
    at: (r, name) => { const i = idx.get(name); return i === undefined ? undefined : r[i]; },
    has: name => idx.has(name),
    rows,
  };
}

export const ROUTE_TYPE = {
  0: 'TRAM', 1: 'SUBWAY', 2: 'RAIL', 3: 'BUS', 4: 'FERRY', 5: 'TRAM', 6: 'GONDOLA', 7: 'FUNICULAR', 11: 'BUS', 12: 'RAIL',
  100: 'RAIL', 109: 'RAIL', 200: 'BUS', 400: 'SUBWAY', 401: 'SUBWAY', 402: 'SUBWAY', 700: 'BUS', 900: 'TRAM', 1000: 'FERRY',
};
export const modeOf = t => ROUTE_TYPE[Number(t)] ?? 'OTHER';

export function simplify(pts, tol) {
  if (pts.length < 3 || tol <= 0) return pts.slice();
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    let worst = -1, at = -1;
    const [ax, ay] = pts[a], [bx, by] = pts[b];
    const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy;
    for (let i = a + 1; i < b; i++) {
      const [px, py] = pts[i];
      let d;
      if (len2 === 0) d = Math.hypot(px - ax, py - ay);
      else {
        let t = ((px - ax) * dx + (py - ay) * dy) / len2;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        d = Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
      }
      if (d > worst) { worst = d; at = i; }
    }
    if (worst > tol && at > 0) { keep[at] = 1; stack.push([a, at], [at, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

export function packFromGtfs(files, opts = {}) {
  const want = new Set((opts.modes ?? ['TRAM', 'SUBWAY']).map(m => m.toUpperCase()));
  const get = name => {
    const f = files.get(name) ?? files.get(name.replace(/^/, 'gtfs/'));
    if (!f) throw new Error(`the feed has no ${name}`);
    return f.length > 128 * 1024 * 1024 ? parseCsvBuffer(f) : parseCsv(f.toString('utf8'));
  };

  const routesCsv = get('routes.txt');
  const routes = new Map();
  for (const r of routesCsv.rows) {
    const mode = modeOf(routesCsv.at(r, 'route_type'));
    if (!want.has(mode)) continue;
    const id = routesCsv.at(r, 'route_id');
    routes.set(id, {
      id,
      name: (routesCsv.at(r, 'route_short_name') || routesCsv.at(r, 'route_long_name') || id).trim(),
      longName: (routesCsv.at(r, 'route_long_name') || '').trim(),
      mode,
      hex: routesCsv.at(r, 'route_color') ? '#' + routesCsv.at(r, 'route_color') : null,
    });
  }
  if (!routes.size) throw new Error(`no routes of ${[...want].join('/')} in this feed`);

  const tripsCsv = get('trips.txt');
  const tripRoute = new Map(), tripShape = new Map(), tripWay = new Map();
  for (const t of tripsCsv.rows) {
    const rid = tripsCsv.at(t, 'route_id');
    if (!routes.has(rid)) continue;
    const tid = tripsCsv.at(t, 'trip_id');
    tripRoute.set(tid, rid);
    const sh = tripsCsv.at(t, 'shape_id');
    if (sh) tripShape.set(tid, sh);
    tripWay.set(tid, { service: tripsCsv.at(t, 'service_id'), dir: tripsCsv.at(t, 'direction_id') || '' });
  }

  const stCsv = get('stop_times.txt');
  const calls = new Map();
  for (const s of stCsv.rows) {
    const tid = stCsv.at(s, 'trip_id');
    if (!tripRoute.has(tid)) continue;
    calls.set(tid, (calls.get(tid) ?? 0) + 1);
  }
  // WHICH TRIP STANDS FOR THE LINE. It was the longest one, so a diversion won
  // every time: it is longer because it goes round. The line is what it does on
  // most weekdays: trips are grouped by the way they go (shape and direction)
  // and each group weighs its trips times the Mondays to Fridays they run.
  // `pattern: 'longest'` is the old rule, kept for the feeds with no calendar.
  const days = opts.pattern === 'longest' ? null : weekdaysOf(files, get);
  const ways = new Map();
  for (const [tid, n] of calls) {
    const rid = tripRoute.get(tid), { service, dir } = tripWay.get(tid);
    const key = `${rid}|${dir}|${tripShape.get(tid) ?? n}`;
    let w = ways.get(key);
    if (!w) ways.set(key, w = { key, rid, tid, calls: n, weight: 0 });
    w.weight += days ? (days.get(service) ?? 0) : 0;
    if (n > w.calls || (n === w.calls && tid < w.tid)) { w.tid = tid; w.calls = n; }
  }
  const best = new Map(), report = new Map();
  for (const w of [...ways.values()].sort((a, b) => b.weight - a.weight || b.calls - a.calls || (a.key < b.key ? -1 : 1))) {
    if (!best.has(w.rid)) best.set(w.rid, w.tid);
    if (!report.has(w.rid)) report.set(w.rid, []);
    report.get(w.rid).push({ weight: w.weight, calls: w.calls, shape: tripShape.get(w.tid) ?? null });
  }
  const chosen = new Map([...best].map(([rid, tid]) => [tid, rid]));

  const seq = new Map();
  for (const s of stCsv.rows) {
    const tid = stCsv.at(s, 'trip_id');
    if (!chosen.has(tid)) continue;
    if (!seq.has(tid)) seq.set(tid, []);
    seq.get(tid).push([Number(stCsv.at(s, 'stop_sequence')), stCsv.at(s, 'stop_id')]);
  }

  const stopsCsv = get('stops.txt');
  const allStops = new Map(), parentOf = new Map();
  for (const s of stopsCsv.rows) {
    const id = stopsCsv.at(s, 'stop_id');
    const parent = (stopsCsv.at(s, 'parent_station') || '').trim();
    if (parent) parentOf.set(id, parent);
    allStops.set(id, {
      id,
      name: (stopsCsv.at(s, 'stop_name') || '').trim(),
      lat: Number(stopsCsv.at(s, 'stop_lat')),
      lon: Number(stopsCsv.at(s, 'stop_lon')),
      station: Number(stopsCsv.at(s, 'location_type') || 0) === 1,
    });
  }
  const station = id => {
    let cur = id;
    for (let hops = 0; hops < 8; hops++) {
      const up = parentOf.get(cur);
      if (!up || !allStops.has(up)) break;
      cur = up;
    }
    return cur;
  };

  const shapePts = new Map();
  if (files.has('shapes.txt') || files.has('gtfs/shapes.txt')) {
    const wanted = new Set([...chosen.keys()].map(tid => tripShape.get(tid)).filter(Boolean));
    if (wanted.size) {
      const shCsv = get('shapes.txt');
      for (const r of shCsv.rows) {
        const id = shCsv.at(r, 'shape_id');
        if (!wanted.has(id)) continue;
        if (!shapePts.has(id)) shapePts.set(id, []);
        shapePts.get(id).push([
          Number(shCsv.at(r, 'shape_pt_sequence')),
          Number(shCsv.at(r, 'shape_pt_lat')),
          Number(shCsv.at(r, 'shape_pt_lon')),
        ]);
      }
    }
  }

  const used = new Map(), lines = [];
  let slot = 0;
  for (const [tid, rid] of chosen) {
    const r = routes.get(rid);
    const ordered = (seq.get(tid) ?? []).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    const ids = [];
    for (const raw of ordered) {
      const sid = station(raw), st = allStops.get(sid);
      if (!st || !Number.isFinite(st.lat) || !Number.isFinite(st.lon)) continue;
      if (!used.has(sid)) used.set(sid, { id: sid, name: st.name, lat: st.lat, lon: st.lon, modes: [r.mode] });
      else if (!used.get(sid).modes.includes(r.mode)) used.get(sid).modes.push(r.mode);
      if (ids[ids.length - 1] !== sid) ids.push(sid);
    }
    if (ids.length < 2) continue;

    const raw = (shapePts.get(tripShape.get(tid)) ?? [])
      .sort((a, b) => a[0] - b[0])
      .map(([, lat, lon]) => [lat, lon])
      .filter(([lat, lon]) => Number.isFinite(lat) && Number.isFinite(lon));
    const path = raw.length > 1 ? simplify(raw, (opts.shapeTol ?? 8) / 111320) : null;
    lines.push({ id: r.id, name: r.name, longName: r.longName, mode: r.mode, hex: r.hex, colour: slot++, stops: ids, path });
  }

  // every way each line goes, most-run first: what a person reads to see
  // whether the line that was picked is the one people know
  const patterns = [...report].map(([rid, list]) => ({ route: rid, name: routes.get(rid).name, ways: list }));
  return { stops: [...used.values()], lines, patterns };
}

// How many Mondays to Fridays each service runs in the feed's own window:
// calendar.txt's weekly pattern, then calendar_dates.txt's additions and
// removals. Null when the feed has neither file.
export function weekdaysOf(files, get) {
  const has = n => files.has(n) || files.has('gtfs/' + n);
  if (!has('calendar.txt') && !has('calendar_dates.txt')) return null;
  const at = d => new Date(Date.UTC(+d.slice(0, 4), +d.slice(4, 6) - 1, +d.slice(6, 8)));
  const ymd = t => t.toISOString().slice(0, 10).replaceAll('-', '');
  const weekday = t => t.getUTCDay() >= 1 && t.getUTCDay() <= 5;
  const on = new Map(), of = id => { if (!on.has(id)) on.set(id, new Set()); return on.get(id); };
  if (has('calendar.txt')) {
    const c = get('calendar.txt'), names = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    for (const r of c.rows) {
      const set = of(c.at(r, 'service_id')), end = at(c.at(r, 'end_date'));
      for (let t = at(c.at(r, 'start_date')), n = 0; t <= end && n < 1000; t = new Date(+t + 864e5), n++)
        if (weekday(t) && c.at(r, names[t.getUTCDay()]) === '1') set.add(ymd(t));
    }
  }
  if (has('calendar_dates.txt')) {
    const c = get('calendar_dates.txt');
    for (const r of c.rows) {
      const d = c.at(r, 'date'), set = of(c.at(r, 'service_id'));
      if (!weekday(at(d))) continue;
      if (c.at(r, 'exception_type') === '2') set.delete(d); else set.add(d);
    }
  }
  return new Map([...on].map(([id, set]) => [id, set.size]));
}
