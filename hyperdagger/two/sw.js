// Hyper Dagger 2.0, offline. It answers for this folder only.
// The network first, because no file here carries a version in its name: whoever is online always gets the newest page,
// whole. What was fetched last is kept, and is what you play when there is no network. The world board is never kept.
// test/offline.cjs fails when a file is missing from this list, or is on it and does not exist.
const CACHE = 'hyperdagger-two-1', FILES = [
  './',
  './index.html',
  './js/board.js',
  './js/bodies.js',
  './js/disc.js',
  './js/ears.js',
  './js/exact.js',
  './js/foes.js',
  './js/fx.js',
  './js/fx2.js',
  './js/fx3.js',
  './js/giant.js',
  './js/main.js',
  './js/palm.js',
  './js/reel.js',
  './js/render.js',
  './js/road.js',
  './js/sea.js',
  './js/season1.js',
  './js/season2.js',
  './js/season3.js',
  './js/shaders.js',
  './js/shaders2.js',
  './js/shaders3.js',
  './js/shelf.js',
  './js/sim.js',
  './js/sky3.js',
  './js/sound.js',
  './js/steel.js',
  './js/tune.js',
  './js/vec.js',
  './js/volume.js',
  './js/watch.js',
  './js/words.js',
  './manifest.webmanifest',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png',
  './matter/brute.json',
  './matter/dread.json',
  './matter/kinds.json',
  './matter/link.json',
  './matter/maw.json',
  './matter/skull.json',
  './matter/spider.json',
  './matter/squid.json',
  '../js/audio.js?v=85',
  '../js/input.js?v=112',
  '../js/tuning.js?v=85',
  '../../toko/js/signature.js?v=10',
  '../../toko/js/glitch.js',
  '../../toko/js/master.js',
  '../../toko/js/palette.js',
  '../../toko/js/surface.js',
  '../../toko/js/util.js',
];
const get = (c, list) => c.addAll(list.map(f => new Request(f, { cache: 'reload' })));
/** Two other games on this site throw away every cache but their own when they update. So each visit looks, and fetches what is gone. */
const mend = async () => { const c = await caches.open(CACHE), have = new Set((await c.keys()).map(k => k.url)); await get(c, FILES.filter(f => !have.has(new URL(f, location.href).href))); };
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => get(c, FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(all => Promise.all(all.filter(k => k.startsWith('hyperdagger-two-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || u.origin !== location.origin) return;
  const page = q.mode === 'navigate', key = page ? new URL('./index.html', location.href).href : q.url;
  e.respondWith(fetch(q, { cache: 'no-cache' }).then(r => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(key, copy)).then(() => page && mend()).catch(() => {})); } return r; }).catch(() => caches.open(CACHE).then(c => c.match(key)).then(r => r || Response.error())));
});
