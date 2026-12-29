// The Game of Life 2.0, with no network at all.
// FILES is written by `node gameoflife/next/pack.mjs`, never by hand: every file
// the page asks for, and its fingerprint. A new version is saved whole or not at
// all, so nobody meets half of an old game and half of a new one.
const FILES = {
  '../js/i18n.js?v=43': 'sha256-jApZ4YRMujR2C6VQ/zQZfGONFKjJYEhgNcclouu8e/0=',
  '../js/nature.js?v=43': 'sha256-WZ5vQqiWy2uiBGSqIzQ3lKoLxm2LL6qBn8AcTWArWxA=',
  '../js/poems.js?v=43': 'sha256-ypUpWXoipMqJpj73AA+wAdLdd9K8WkuVsSVeyT79eRY=',
  '../js/storage.js?v=43': 'sha256-EHeK6pB/vfW2wBNVb3FjysiZK2kL/448BMMiEsin6dg=',
  'buf.js': 'sha256-LyYHQyQ13Z7JaIk8ePV/MkZDP4nk6UxLJoGAATokXzQ=',
  'fonts/dotgothic16-japanese-400-normal.woff2': 'sha256-oELjfRo2eY9ane6auB0vxCBJUK4XKbhW5NIoM6YZl+4=',
  'fonts/dotgothic16-latin-400-normal.woff2': 'sha256-0pq/gXRj/bp+nof8lUz6K2DqZTTop5xG6Fig3FqmpvY=',
  'icon-180.png': 'sha256-uRapHBWNahSDO3nJg6eFBbPIZJeIksewicdB+uahVAk=',
  'icon-192.png': 'sha256-hE7VspCEGGrMRjNA0GEnUcwGtEUqejhM79Y/aWuwFDQ=',
  'icon-512.png': 'sha256-OKVERJ6z2BsH73ZVUIwLYN0ezxKpoNwnBR9JaBfN4OM=',
  'index.html': 'sha256-y5wD2fysALscuOXKuyKeRQHYjAlUL0V50pULOI4RE98=',
  'living.js': 'sha256-TcOi/vXcvA+9iLoTTAaFlcLE8DYI1ruYQgmBPj19ejo=',
  'main.js': 'sha256-VDzeDXn3GPk7a7EgM1H0xgAh/xQDo5ofTwA+/wIZUA0=',
  'manifest.webmanifest': 'sha256-tN4WoF1NysUmVIPFizl9tDaMaH7MriaqeIWDhmLZHuo=',
  'music.js': 'sha256-oGbpKkQu0uXxx0qbovwUH+/GCws/MwbOf+8vpIwsTqo=',
  'own.js': 'sha256-4RTfFPOPgy2NDDcN+ZYjQnDlU4jTGtSmiEqCEpMO2dk=',
  'places.js': 'sha256-nzMHRNdhhmXtJDzy+hNFo0ixSmb5pva5iMD18eyDMuY=',
  'pocket.js': 'sha256-MZh2KbUGWXjkCpit31dTmsXxQUSGybHRNhYRI6xEqbA=',
  'scenes-city.js': 'sha256-tu9s1xDirZY+B5eUWDXYQ6JKsRsDJ+OVXmWPjhur9+U=',
  'scenes-farm.js': 'sha256-fOD2WlROgi5Y5pH4WUaDGyrm3n5/Q+2xawV82RAu1SE=',
  'scenes-north.js': 'sha256-RXccBhJ1JMwqwNC2l5ucm9KH9YFR9jsFbZXboobpjVo=',
  'scenes-quiet.js': 'sha256-hZXMCw+6c98YoEx7w1JyrbKfXTxdaIkpsm6PHk9ZmxU=',
  'scenes-road.js': 'sha256-pE4DGKqAbjDLE8Xt3lqGO+YYTs6jvrDoVELGWaiNArk=',
  'scenes-slow.js': 'sha256-l6Y4YZcV2AxEBCmJcsWvklB2iKNZR5zWSHfne9mbv9Q=',
  'scenes-warm.js': 'sha256-109VhrJJLYrOp3Ghzt0MSCVwX2P3Rv4YIysI4x41UBE=',
  'scenes.js': 'sha256-C6mK1lGHHAjxSnQyLerfQy3VKoQZR9IwYo7j7e52SlU=',
  'style.css': 'sha256-xdpnmsnGDcU2mKYwi0w2EakFRpvn9rV+kdndrISAwe0=',
  'words.js': 'sha256-bRbs3xIOsHbNrdhcceoHly+HqV6jgG4h9HiU03Gk89k=',
  'world.js': 'sha256-sKqvBz7S+g/8gNeo/hezBwFkbTm06fN/AcTvszxjlwk=',
};
const CACHE = 'gol2-ecd22fa1c5';
const full = f => new URL(f, location).href;
const save = async (c, f) => { const r = await fetch(full(f), { cache: 'reload', integrity: FILES[f] }); if (!r.ok) throw new Error(f); await c.put(full(f), r); };
async function fill() { const c = await caches.open(CACHE), have = new Set((await c.keys()).map(r => r.url)); await Promise.all(Object.keys(FILES).filter(f => !have.has(full(f))).map(f => save(c, f))); }

addEventListener('install', e => e.waitUntil(fill()));
// only our own old copies: this address is shared with other games
addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('gol2-') && k !== CACHE) await caches.delete(k); await clients.claim(); })()));
addEventListener('message', e => { if (e.data === 'go') skipWaiting(); if (e.data === 'check') e.waitUntil(fill().then(() => true, () => false).then(ok => e.ports[0].postMessage(ok))); });
addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || u.origin !== location.origin) return;
  const home = full('index.html'), page = q.mode === 'navigate', front = page && (u.pathname === new URL('./', location).pathname || u.pathname === new URL(home).pathname);
  e.respondWith((async () => { const c = await caches.open(CACHE), hit = await c.match(front ? home : q); if (hit) return hit; try { return await fetch(q); } catch (err) { const h = page && await c.match(home); if (h) return h; throw err; } })());
});
