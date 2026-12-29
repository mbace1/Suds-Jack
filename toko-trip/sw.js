// TOKO TRIP WITH NO SIGNAL. Everything the cove and its cards are made of is put by the
// first time you come, so afterwards it opens in a cabin, on a train or a plane.
//
//   pages         the network first, for as long as it takes to notice there is none
//   everything    from what was put by. A new release is a new KEEP, which is fetched
//   else          whole before it is used, so it is never half of one and half of another
//
// FILES and KEEP are written by tools/offline.cjs. The gate fails if they are stale.
const KEEP = 'toko-trip-cfb4042ecd';
const FILES = [
  './',
  './cave/js/bounce.js?v=8',
  './cave/js/field.js?v=8',
  './cave/js/lamps.js?v=8',
  './cave/js/life.js?v=8',
  './cave/js/light.js?v=8',
  './cave/js/main.js?v=11',
  './cave/js/rock.js?v=8',
  './cave/js/sound.js?v=8',
  './cave/js/water.js?v=8',
  './cave/light/cave.bin?v=1',
  './cove/js/bounce.js?v=1',
  './cove/js/ear.js?v=3',
  './cove/js/fire.js?v=3',
  './cove/js/jungle.js?v=5',
  './cove/js/plants.js?v=6',
  './cove/js/props.js?v=5',
  './cove/js/rain.js?v=3',
  './cove/js/shade.js?v=5',
  './cove/js/shore.js?v=8',
  './cove/js/sky.js?v=6',
  './cove/js/solid.js?v=6',
  './cove/js/touch.js?v=1',
  './cove/js/weather.js?v=2',
  './cove/js/wind.js?v=4',
  './cove/light/nook.bin?v=1',
  './dunes/js/aloft.js?v=5',
  './dunes/js/field.js?v=5',
  './dunes/js/land.js?v=5',
  './dunes/js/light.js?v=5',
  './dunes/js/main.js?v=6',
  './dunes/js/near.js?v=5',
  './dunes/js/oasis.js?v=5',
  './dunes/js/sky.js?v=5',
  './dunes/js/sound.js?v=5',
  './ice/js/aloft.js?v=1',
  './ice/js/field.js?v=1',
  './ice/js/land.js?v=1',
  './ice/js/light.js?v=1',
  './ice/js/main.js?v=1',
  './ice/js/near.js?v=1',
  './ice/js/sky.js?v=1',
  './ice/js/sound.js?v=1',
  './icon-192.png',
  './icon-512.png',
  './lake/js/field.js?v=7',
  './lake/js/land.js?v=7',
  './lake/js/life.js?v=7',
  './lake/js/light.js?v=7',
  './lake/js/main.js?v=9',
  './lake/js/near.js?v=7',
  './lake/js/rain.js?v=7',
  './lake/js/sky.js?v=7',
  './lake/js/sound.js?v=7',
  './lake/js/stone.js?v=7',
  './lake/js/water.js?v=7',
  './manifest.webmanifest',
  './place/cards.js?v=4',
  './place/deck.js?v=4',
  './place/eye.js?v=1',
  './place/figures.js?v=1',
  './place/flatpad.js?v=1',
  './place/guest.js?v=1',
  './place/heaven.js?v=1',
  './place/lie.js?v=1',
  './place/make.js?v=5',
  './place/move.js?v=6',
  './place/now.js?v=2',
  './place/place.css?v=1',
  './place/place.js?v=7',
  './place/rest.js?v=1',
  './place/skydata.js?v=1',
  './place/stars.js?v=1',
  './place/travel.js?v=11',
  './place/wand.js?v=1',
  './ridge/js/aloft.js?v=8',
  './ridge/js/field.js?v=8',
  './ridge/js/green.js?v=8',
  './ridge/js/land.js?v=8',
  './ridge/js/light.js?v=8',
  './ridge/js/main.js?v=10',
  './ridge/js/near.js?v=8',
  './ridge/js/sky.js?v=8',
  './ridge/js/sound.js?v=8',
  './ridge/js/stone.js?v=8',
  './vendor/jsm/loaders/GLTFLoader.js?v=188',
  './vendor/jsm/utils/BufferGeometryUtils.js',
  './vendor/jsm/utils/BufferGeometryUtils.js?v=188',
  './vendor/jsm/utils/SkeletonUtils.js',
  './vendor/jsm/utils/SkeletonUtils.js?v=188',
  './vendor/jsm/webxr/VRButton.js?v=188',
  './vendor/three-mesh-bvh.module.js',
  './vendor/three.core.min.js',
  './vendor/three.core.min.js?v=188',
  './vendor/three.module.min.js',
  './vendor/three.module.min.js?v=188',
  './vendor/three.nodes.min.js',
  './vendor/three.nodes.min.js?v=188',
  './vendor/three.webgpu.min.js?v=188',
  './wood/js/field.js?v=5',
  './wood/js/ground.js?v=5',
  './wood/js/light.js?v=5',
  './wood/js/main.js?v=9',
  './wood/js/near.js?v=5',
  './wood/js/sound.js?v=5',
  './wood/js/trees.js?v=5',
  './wood/js/winter.js?v=5',
  'cave/',
  'chair-lab.html',
  'dunes/',
  'ice/',
  'lake/',
  'ridge/',
  'wood/',
];
// the records: a lot to carry, so they come after, and nothing waits for them
const LATER = [
  './audio/deep-blue-sea-blues.mp3',
  './audio/titanic-blues.mp3',
];

const at = u => new URL(u, self.registration.scope).href, fresh = u => new Request(u, { cache: 'no-cache' });
// The arcade next door lends us a few files, and their numbers are not ours to know:
// ask our own files which ones they mean, and those which they need in turn.
async function shell(c) {
  const seen = new Set(), walk = async u => { if (seen.has(u)) return; seen.add(u); const r = await fetch(fresh(u)); if (!r.ok) return; await c.put(u, r.clone()); await refs(await r.text(), u); };
  const refs = async (s, u) => { for (const m of s.replace(/^\s*\/\/.*$/gm, '').matchAll(/(?:from|import|src=)\s*\(?\s*['"](\.[^'"]+\.js[^'"]*)['"]/g)) { const v = new URL(m[1], u); if (/\/hub\/[\w-]+\.js$/.test(v.pathname)) await walk(v.href); } };
  for (const f of FILES) if (/(\/|\.js(\?.*)?)$/.test(f) && !f.includes('vendor/')) await refs(await (await c.match(at(f))).text(), at(f));
}
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(KEEP); await c.addAll(FILES.map(u => fresh(at(u)))); await shell(c).catch(() => {}); await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('toko-trip-') && k !== KEEP) await caches.delete(k);
  await self.clients.claim(); const c = await caches.open(KEEP);
  (async () => { for (const u of LATER) if (!await c.match(at(u))) await c.add(at(u)).catch(() => {}); })();
})()));

// a record is asked for in pieces, and what is put by is whole
async function piece(req, whole) {
  const m = /bytes=(\d+)-(\d*)/.exec(req.headers.get('range') || ''); if (!m) return whole;
  const b = await whole.blob(), from = +m[1], to = m[2] ? Math.min(+m[2], b.size - 1) : b.size - 1; if (from >= b.size) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${b.size}` } });
  return new Response(b.slice(from, to + 1), { status: 206, headers: { 'Content-Type': whole.headers.get('Content-Type') || 'audio/mpeg', 'Content-Length': to - from + 1, 'Content-Range': `bytes ${from}-${to}/${b.size}`, 'Accept-Ranges': 'bytes' } });
}
const soon = (p, ms) => new Promise((ok, no) => { const t = setTimeout(() => no(new Error('slow')), ms); p.then(v => { clearTimeout(t); ok(v); }, x => { clearTimeout(t); no(x); }); });
self.addEventListener('fetch', e => {
  const { request: q } = e, u = new URL(q.url); if (q.method !== 'GET' || u.origin !== location.origin) return;
  const own = u.href.startsWith(self.registration.scope);
  if (q.mode === 'navigate') {
    if (!own) return;
    u.search = ''; u.hash = ''; if (u.pathname.endsWith('/index.html')) u.pathname = u.pathname.slice(0, -10);
    e.respondWith((async () => { const c = await caches.open(KEEP), net = fetch(q);
      try { const r = await soon(net, 4000); if (r.ok || r.type === 'opaqueredirect') return r; throw new Error(r.status); } catch (x) { return await c.match(u.href) ?? net; } })());
    return;
  }
  if (!own && !/\/hub\/[\w-]+\.js$/.test(u.pathname)) return;
  u.searchParams.delete('visit');         // travel.js asks again for a place it has been to
  e.respondWith((async () => { const c = await caches.open(KEEP), hit = await c.match(u.href); if (hit) return piece(q, hit); return fetch(q); })());
});
