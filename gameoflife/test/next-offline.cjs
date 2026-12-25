// The Game of Life 2.0 with no signal.  node gameoflife/test/next-offline.cjs
// Loads once, stops the server, and plays. Also: a sweep by another game, an
// older story opened out there, a new version arriving, and a broken one.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), { createHash } = require('crypto');
const ROOT = path.resolve(__dirname, '..', '..'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.woff2': 'font/woff2' };
let bad = 0, change = {}; const ok = (n, v) => { console.log(`  ${v ? 'ok  ' : 'FAIL'} ${n}`); if (!v) bad++; };
const sha = b => 'sha256-' + createHash('sha256').update(b).digest('base64');
function serve(port = 0) { const s = http.createServer((q, r) => { const u = decodeURI(q.url.split('?')[0]).replace(/\/$/, '/index.html'); fs.readFile(path.join(ROOT, u), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(u)] || 'text/plain' }); r.end(change[u] ? change[u](b.toString()) : b); }); }); return new Promise(ok => s.listen(port, () => ok(s))); }
const stop = s => new Promise(r => { s.close(r); s.closeAllConnections(); });
const ready = p => p.waitForFunction(() => window.__next, null, { timeout: 15000 });
const saved = (p, n = 200) => p.evaluate(async n => { const S = navigator.serviceWorker; for (let i = 0; i < n; i++) { const k = (await caches.keys()).filter(k => k.startsWith('gol')); if (S.controller && k.some(x => x.startsWith('gol2-')) && k.some(x => x.startsWith('gol-')) && (await (await caches.open(k.find(x => x.startsWith('gol-')))).keys()).length > 35) return k; await new Promise(r => setTimeout(r, 100)); } return null; }, n);

(async () => {
  let s = await serve(); const port = s.address().port, U = `http://localhost:${port}/gameoflife/next/`, b = await chromium.launch();
  const visit = async () => { const x = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await x.newPage(), E = []; p.on('pageerror', e => E.push(String(e))); return { x, p, E }; };
  const away = async () => { const { x, p, E } = await visit();
    await p.goto(U + '?sw=1'); await ready(p); await p.evaluate(() => caches.open('someone-elses')); ok('saved after one visit, older stories too', await saved(p));
    // another game on the same site clears everything it did not save itself
    await p.evaluate(async () => { for (const k of await caches.keys()) if (k.startsWith('gol2-')) await caches.delete(k); }); await p.reload(); await ready(p);
    ok('mends itself after another game sweeps the site', await p.evaluate(async () => { const n = Object.keys; for (let i = 0; i < 100; i++) { const k = (await caches.keys()).find(k => k.startsWith('gol2-')); if (k && (await (await caches.open(k)).keys()).length > 20) return true; await new Promise(r => setTimeout(r, 100)); } })); ok('and leaves other games alone', await p.evaluate(() => caches.has('someone-elses')));
    await stop(s); await x.setOffline(true); await p.goto(U); await ready(p); ok('opens with no signal', await p.evaluate(() => __next.mode === 'front'));
    ok('its letters came along', await p.evaluate(async () => { await document.fonts.load('16px Dot', 'Aあ'); return [...document.fonts].every(f => f.status === 'loaded'); }));
    const ids = await p.evaluate(() => __next.PLACES.map(q => q.id)); let n = 0; for (const id of ids) { await p.goto('about:blank'); await p.goto(U + '#' + id); await ready(p); await p.evaluate(() => __next.begin()); await p.waitForTimeout(120); if (await p.evaluate(id => __next.world.place.id === id && __next.mode === 'walk', id)) n++; } ok(`all ${ids.length} places open with no signal`, n === ids.length);
    await p.goto(U + '?sw=1'); await ready(p); await p.click('#more'); ok('the almanac says it is kept', await p.waitForFunction(() => { if (document.querySelector('#kept')) return true; document.querySelector('#page header button').click(); document.querySelector('#more').click(); }, null, { timeout: 10000, polling: 300 }).then(() => true, () => false));
    await p.goto(U + '../index.html#berry'); ok('an older story opens with no signal', await p.waitForFunction(() => document.querySelector('.exp-text')?.textContent.length > 10, null, { timeout: 8000 }).then(() => true, () => false)); ok('no errors ' + E.join(), !E.length); await x.close(); };
  await away(); s = await serve(port);

  const { x, p, E } = await visit(), W = '/gameoflife/next/words.js', SW = '/gameoflife/next/sw.js', mark = t => t + '\nglobalThis.__new = 1;\n';
  await p.goto(U + '?sw=1'); await ready(p); const [first] = (await saved(p)).filter(k => k.startsWith('gol2-')), old = sha(fs.readFileSync(ROOT + W));
  change = { [SW]: t => t.replace(old, sha('something else')).replace(first, 'gol2-broken') }; await p.goto(U + '?sw=1'); await ready(p); await p.waitForTimeout(1500); await p.goto(U + '?sw=1'); await ready(p); ok('a half-arrived version is refused, the old one stays', await p.evaluate(async f => (await (await caches.open(f)).keys()).length > 20 && !window.__new, first));
  change = { [W]: mark, [SW]: t => t.replace(old, sha(mark(fs.readFileSync(ROOT + W, 'utf8')))).replace(first, 'gol2-newer') }; await p.goto(U + '?sw=1'); await ready(p); ok('a visit is never changed half way', await p.evaluate(() => !window.__new)); await p.evaluate(async f => { for (let i = 0; i < 100 && await caches.has(f); i++) await new Promise(r => setTimeout(r, 100)); }, first); await p.goto(U + '?sw=1'); await ready(p); ok('the new version is there the next time', await p.evaluate(() => window.__new === 1)); ok('no errors ' + E.join(), !E.length);
  await b.close(); await stop(s); console.log(bad ? `${bad} FAILED` : 'offline: all passed'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('FAILED', e); process.exit(1); });
