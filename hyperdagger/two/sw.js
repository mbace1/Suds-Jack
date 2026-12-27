// Hyper Dagger 2.0, offline. It answers for this folder only.
// The network first, because no file here carries a version in its name: whoever is online always gets the newest page,
// whole. What was fetched last is kept, and is what you play when there is no network. The world board is never kept.
// test/offline.cjs fails when a file is missing from this list, or is on it and does not exist.
const CACHE = 'hyperdagger-two-1', FILES = [
  './',
  './index.html',
  './js/board.js',
  './js/bodies.js',
  './js/ears.js',
  './js/exact.js',
  './js/foes.js',
  './js/fx.js',
  './js/fx2.js',
  './js/fx3.js',
  './js/main.js',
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
];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(all => Promise.all(all.filter(k => k.startsWith('hyperdagger-two-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || u.origin !== location.origin) return;
  const page = q.mode === 'navigate', key = page ? new URL('./index.html', location.href).href : q.url;
  e.respondWith(fetch(q).then(r => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(key, copy))); } return r; }).catch(() => caches.open(CACHE).then(c => c.match(key)).then(r => r || Response.error())));
});
