// offline.cjs ROOT : come once, lose the signal, and everything still opens.
// The server is really closed, and what the pages ask for after that is counted.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), T = path.join(ROOT, 'toko-trip'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.mp3': 'audio/mpeg' };
let pass = 0, fail = 0; const check = (n, ok) => { ok ? pass++ : fail++; console.log(ok ? 'PASS ' : 'FAIL ', n); };
let served = 0; const server = http.createServer((q, r) => { let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { served++; r.writeHead(e ? 404 : 200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(e ? '' : d); }); });
const quiet = p => p.waitForTimeout(1200);
(async () => {
  let ok = true; try { execFileSync('node', [path.join(__dirname, '..', 'tools', 'offline.cjs'), T, '--check']); } catch (e) { ok = false; } check('the list in sw.js is what the trip is made of (or: node toko-trip/tools/offline.cjs)', ok);
  const m = JSON.parse(fs.readFileSync(path.join(T, 'manifest.webmanifest'))); check('it can be kept as an app: a name, a start and icons that are there', m.name && m.start_url && m.icons.every(i => fs.existsSync(path.join(T, i.src)) && fs.readFileSync(path.join(T, i.src)).readUInt32BE(16) === parseInt(i.sizes)));
  await new Promise(r => server.listen(0, r)); const base = `http://localhost:${server.address().port}/toko-trip/`, b = await chromium.launch({ args: ['--ignore-gpu-blocklist'] }), ctx = await b.newContext({ viewport: { width: 480, height: 300 }, reducedMotion: 'reduce' }); await ctx.addInitScript(() => { window.__tripClock = 'off'; });
  const first = await ctx.newPage(); await first.goto(base + '?sw=1', { waitUntil: 'commit' });
  let kept = 0; for (let i = 0; i < 120 && !kept; i++) { await first.waitForTimeout(500); kept = await first.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); if (!r?.active || !navigator.serviceWorker.controller) return 0; const k = (await caches.keys()).filter(k => k.startsWith('toko-trip-')), all = await (await caches.open(k[0])).keys(); return all.filter(q => q.url.endsWith('.mp3')).length === 2 ? all.length : 0; }).catch(() => 0); }
  check(`one visit puts it all by (${kept} files)`, kept > 100); await first.close();
  await ctx.setOffline(true); server.close(); server.closeAllConnections(); served = 0;
  const pages = process.argv[3] ? process.argv[3].split(',').map(p => p === 'cove' ? '' : p + '/') : ['', 'wood/', 'cave/', 'ridge/', 'lake/', 'dunes/', 'ice/'], one = async p => {
    const page = await ctx.newPage(), bad = []; page.on('pageerror', e => bad.push(String(e))); page.on('requestfailed', r => bad.push(r.url())); page.on('response', r => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); });
    try { await page.goto(base + p, { waitUntil: 'commit' }); await page.waitForFunction(() => window.__place?.ready || window.__tt?.lieBack, null, { timeout: 30000 }); await quiet(page);
      const home = await page.evaluate(() => !!document.querySelector('.arcade-home')), errs = await page.evaluate(() => (window.__place?.errors || []).map(String)); check(`no signal: ${p || 'the cove'} opens, way home and all${bad[0] ? ' — ' + bad[0].slice(0, 160) : ''}`, home && !bad.length && !errs.length);
      if (!p) { const r = await page.evaluate(async () => { const r = await fetch('audio/titanic-blues.mp3', { headers: { range: 'bytes=100-199' } }); return [r.status, (await r.arrayBuffer()).byteLength, r.headers.get('content-range')]; }); check(`the radio has its records, a piece at a time (${r.join(', ')})`, r[0] === 206 && r[1] === 100); }
    } catch (e) { console.log('     ', await Promise.race([page.evaluate(() => JSON.stringify({ t: document.title, sw: !!navigator.serviceWorker.controller, p: Object.keys(window.__place || {}), load: document.body?.innerText.slice(0, 200) })).catch(String), new Promise(r => setTimeout(r, 3000, 'no answer'))]), bad.slice(0, 4).join(' | ')); check(`no signal: ${p || 'the cove'} opens — ${String(e).slice(0, 120)} ${bad[0] || ''}`, false); } await page.close(); };
  for (let i = 0; i < pages.length; i += 2) await Promise.all(pages.slice(i, i + 2).map(one));
  check('and nothing was asked of the server', served === 0); await b.close(); console.log(`\n${fail} failed, ${pass} passed`); process.exit(fail ? 1 : 0);
})();
