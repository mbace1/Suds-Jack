// Flowsnow 2.0's slice in a browser: node flowsnow/two/test/smoke.cjs
// The rides are driven off the game's own clock, never the wall's.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css' };
const SHOTS = process.env.SHOTS; let pass = 0, fail = 0;
const ok = (n, c, d = '') => { c ? pass++ : fail++; console.log(`  ${c ? 'ok  ' : 'FAIL'} ${n}${d === '' ? '' : ' → ' + d}`); };
const server = http.createServer((q, r) => { let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html'); if (!p.startsWith(ROOT) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Access-Control-Allow-Origin': '*' }); fs.createReadStream(p).pipe(r); });
server.listen(0, async () => {
  const url = `http://localhost:${server.address().port}/flowsnow/two/?hold=1`, b = await chromium.launch();
  const open = async (opt, extra = '') => { const c = await b.newContext(opt), p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); }); await p.goto(url + extra); await p.waitForFunction(() => window.__f2, null, { timeout: 20000 }); return { p, errs, c }; };
  const shot = async (p, n) => { if (SHOTS) { await p.evaluate(() => __f2.draw()); await p.screenshot({ path: path.join(SHOTS, `two-${n}.png`) }); } };
  // a whole ride by the tests' own pilot, in slices so a slow machine can breathe
  const ride = (p, way, to = 1e9) => p.evaluate(async ([way, to]) => { const { Pilot } = await import('./test/pilot.mjs'), F = __f2, P = new Pilot(way); F.halt(); for (let n = 0; n < 60 * 80 && F.mode === 'play' && -F.s.z < to; n++) { const c = P.read(F.s, F.lamps, 1 / 60); F.step(1 / 60, { lean: c.lean, tuck: c.press ? 1 : 0 }); } return { mode: F.mode, d: -F.s.z, taken: F.lamps.taken, tail: F.lamps.tail.length, falls: F.s.tumbles, air: F.s.airBest }; }, [way, to]);

  const desk = (async () => {
    const { p, errs } = await open({ viewport: { width: 960, height: 540 } });
    ok('it boots clean, shaders and all', !errs.length, errs[0] ?? ''); ok('on the title', await p.isVisible('#title') && !(await p.isVisible('#carry')));
    await p.keyboard.down('Space'); await p.waitForFunction(() => __f2.mode === 'play'); await p.waitForTimeout(250);
    ok('a press starts it, and is not itself a press', await p.evaluate(() => __f2.s.press === 0 && __f2.s.tumbles === 0)); await p.keyboard.up('Space');
    await p.waitForTimeout(120); await p.keyboard.down('Space'); ok('the next one is', await p.waitForFunction(() => __f2.s.press === 1, null, { timeout: 8000 }).then(() => true, () => false)); await p.keyboard.up('Space');
    await p.keyboard.down('ArrowRight'); ok('and the arrow leans', await p.waitForFunction(() => __f2.s.edge > 0.3, null, { timeout: 8000 }).then(() => true, () => false)); await p.keyboard.up('ArrowRight');
    await p.evaluate(() => { __f2.halt(); __f2.start(); }); let r = await ride(p, 'right', 300); await shot(p, 'ridge');
    const drawn = await p.evaluate(() => { const F = __f2, c = document.getElementById('game'), read = () => { F.draw(); const t = document.createElement('canvas'); t.width = 240; t.height = 135; const x = t.getContext('2d'); x.drawImage(c, 0, 0, 240, 135); return x.getImageData(0, 0, 240, 135).data; };
      const diff = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 14) n++; return n / (a.length / 4); };
      F.draw(); const info = F.renderer.info.render, out = { calls: info.calls, tris: info.triangles, left: F.deform.dirty.length }, a = read();
      F.plume.visible = false; const np = read(); F.plume.visible = true; out.plume = diff(a, np);
      const keep = F.deform.d.slice(); F.deform.clear(); F.ground.upload(); out.groove = diff(a, read()); F.deform.d.set(keep); F.deform.all = true; F.ground.upload(); out.back = diff(a, read()); return out; });
    ok('the groove is on the screen, not only in the numbers', drawn.groove > 0.01 && drawn.back < 0.002, `${(drawn.groove * 100).toFixed(1)}% of the picture`);
    ok('and the plume, without taking the picture over', drawn.plume > 0.0005 && drawn.plume < 0.12, `${(drawn.plume * 100).toFixed(1)}%`);
    ok('inside its budget', drawn.calls <= 40 && drawn.tris <= 300000 && drawn.left === 0, `${drawn.calls} draws, ${Math.round(drawn.tris / 1000)}k triangles`);
    r = await ride(p, 'right', 482); await shot(p, 'jump'); ok('off the big jump, in the air', !(await p.evaluate(() => __f2.s.grounded)));
    r = await ride(p, 'right'); ok('down the ridge to the village', r.mode === 'arrive' && !r.falls && r.air > 2, `${r.taken} lanterns, ${r.air.toFixed(1)} s of air`);
    const end = await p.evaluate(() => { const F = __f2; for (let k = 0; k < 40 && F.mode !== 'done'; k++) F.step(0.5); const g = F.lamps; return { mode: F.mode, home: g.home, tail: g.tail.length, lit: g.lit.reduce((a, c) => a + c), text: document.getElementById('lit').textContent }; });
    ok('every lantern carried is a window lit, and that is what it says', end.mode === 'done' && end.lit === r.tail && end.tail === 0 && (end.text.includes(String(end.lit)) || end.lit === 32), `${end.lit}: "${end.text}"`);
    await shot(p, 'village'); await p.click('#again'); ok('and you can go again', await p.evaluate(() => __f2.mode === 'play' && __f2.lamps.taken === 0 && -__f2.s.z < 20)); ok('nothing complained the whole way', !errs.length, errs[0] ?? '');
  })();
  const phone = (async () => {
    const { p, errs } = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: 'fi-FI' }, '&q=low');
    ok('a phone gets it in Finnish, inside the glass', (await p.textContent('#press')) === 'paina ja laske' && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.documentElement.lang === 'fi'));
    await p.touchscreen.tap(300, 500); ok('a thumb starts it', await p.waitForFunction(() => __f2.mode === 'play', null, { timeout: 8000 }).then(() => true, () => false));
    const cdp = await p.context().newCDPSession(p), touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
    await p.waitForTimeout(150); await touch('touchStart', [{ x: 300, y: 600, id: 1 }]); ok('the right thumb presses', await p.waitForFunction(() => __f2.s.press === 1 || !__f2.s.grounded, null, { timeout: 8000 }).then(() => true, () => false));
    await touch('touchStart', [{ x: 300, y: 600, id: 1 }, { x: 90, y: 600, id: 2 }]); await touch('touchMove', [{ x: 300, y: 600, id: 1 }, { x: 180, y: 600, id: 2 }]); ok('while the left one steers', await p.waitForFunction(() => __f2.s.edge > 0.3, null, { timeout: 8000 }).then(() => true, () => false)); await touch('touchEnd', []);
    await p.evaluate(() => { __f2.halt(); __f2.start(); }); const r = await ride(p, 'left'); ok('down the deep line to the village', r.mode === 'arrive' && !r.falls, `${r.taken} lanterns`); ok('and the phone never complained', !errs.length, errs[0] ?? '');
  })();
  // somebody else's page: no storage, no pads. It has to run there too, and once it did not
  const framed = (async () => {
    const p = await b.newPage({ viewport: { width: 480, height: 320 } }), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.route('**/frame', r => r.fulfill({ contentType: 'text/html', body: `<iframe sandbox="allow-scripts" style="border:0;width:470px;height:300px" src="${url.replace('hold=1', 'q=low')}"></iframe>` }));
    await p.goto(new URL('/frame', url).href); const f = p.frames()[1]; await f.waitForFunction(() => window.__f2, null, { timeout: 20000 });
    await f.click('#game'); ok('it runs inside a locked frame', await f.waitForFunction(() => __f2.mode === 'play' && -__f2.s.z > 12, null, { timeout: 20000 }).then(() => true, () => false) && !errs.length, errs[0] ?? '');
  })();
  await Promise.all([desk, phone, framed]).catch(e => ok('the harness got through', false, e.message.slice(0, 300)));
  await b.close(); server.close(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
});
