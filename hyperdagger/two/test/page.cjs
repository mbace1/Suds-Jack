// NODE_PATH=$(npm root -g) node hyperdagger/two/test/page.cjs [desk|thumbs|pad|hole]
// The real page through real input: a mouse and keys, two thumbs, and a DualSense after a tap on the glass.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..', '..'), missing = []; let bad = 0;
const ok = (c, n, note = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, note === '' ? '' : `(${note})`); };
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json' };
const srv = http.createServer((q, r) => { let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html'); if (!fs.existsSync(p)) { if (!q.url.includes('favicon')) missing.push(q.url); r.writeHead(404); return r.end(); } r.setHeader('Content-Type', TYPES[path.extname(p)] || 'application/octet-stream'); fs.createReadStream(p).pipe(r); });
const G = f => `(() => { const t = window.__two; return ${f}; })()`;

(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${srv.address().port}/hyperdagger/two/index.html`, errors = [];
  const b = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const open = async (o, init) => { const c = await b.newContext(o), p = await c.newPage(); p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.text())) errors.push(m.text().slice(0, 200)); }); if (init) await p.addInitScript(init); await p.goto(url); await p.waitForFunction(() => window.__two && !document.getElementById('card').hidden, null, { timeout: 40000 }); return { c, p }; };
  const until = (p, f, ms = 12000) => p.waitForFunction(G(f), null, { timeout: ms }).then(() => true, () => false);

  const desk = async () => {
    const { p } = await open({ viewport: { width: 480, height: 300 } });
    ok(await p.locator('#go').isVisible() && await p.locator('#title').textContent() !== '', 'desk: the title says what to do');
    await p.click('#go'); ok(await until(p, "t.state === 'play'"), 'desk: Start starts'); await p.mouse.move(240, 150); await p.mouse.down(); ok(await until(p, 't.sim.stats.shots > 5'), 'desk: holding the mouse shoots'); await p.mouse.up();
    const x = await p.evaluate(G('t.sim.p.feet.x')); await p.keyboard.down('KeyD'); ok(await until(p, `t.sim.p.feet.x > ${x} + .5`), 'desk: D moves right'); await p.keyboard.up('KeyD');
    await p.keyboard.down('Space'); ok(await until(p, 't.sim.p.feet.y > .2'), 'desk: Space jumps'); await p.keyboard.up('Space'); await p.keyboard.down('ShiftLeft'); ok(await until(p, 't.sim.p.dashCd > 0 || t.sim.p.dashT > 0'), 'desk: Shift dashes'); await p.keyboard.up('ShiftLeft');
    await p.keyboard.press('KeyP'); ok(await until(p, "t.state === 'pause'"), 'desk: P pauses'); const t0 = await p.evaluate(G('t.sim.t')); await p.waitForTimeout(500); ok(await p.evaluate(G('t.sim.t')) === t0, 'desk: the clock stops in pause'); await p.click('#view'); ok(await p.evaluate(G('t.opt.wide')) === true, 'desk: the view switch works in pause'); await p.click('#go'); ok(await until(p, "t.state === 'play'"), 'desk: Go on goes on');
    // left alone it ends by itself, by the rules, and says so
    ok(await until(p, "t.state === 'over'", 40000), 'desk: left alone, the run ends'); ok(/seconds/.test(await p.locator('#title').textContent()) && /frames a second/.test(await p.locator('#rFps').textContent()), 'desk: the result shows time and frame rate', await p.locator('#title').textContent()); await p.click('#go'); ok(await until(p, "t.state === 'play' && t.sim.t < 3 && t.sim.p.hits === 3"), 'desk: Again is a fresh run');
  };
  const thumbs = async () => {
    const { c, p } = await open({ viewport: { width: 560, height: 300 }, hasTouch: true, isMobile: true }), cdp = await c.newCDPSession(p), send = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'thumbs: nothing sticks out sideways'); const box = await p.locator('#go').boundingBox(); ok(box.height >= 44 && box.y + box.height <= 300, 'thumbs: Start is big enough and on the screen', `${Math.round(box.y)}+${Math.round(box.height)}`); await p.touchscreen.tap(box.x + 20, box.y + 20); ok(await until(p, "t.state === 'play'"), 'thumbs: a tap starts');
    const L = { x: 110, y: 200, id: 1 }, R = { x: 450, y: 200, id: 2 }; await send('touchStart', [L]); await send('touchStart', [L, R]); await send('touchMove', [{ ...L, x: 145 }, R]); const x = await p.evaluate(G('t.sim.p.feet.x')); ok(await until(p, 't.sim.stats.shots > 3'), 'thumbs: holding the right thumb shoots'); ok(await until(p, `t.sim.p.feet.x > ${x} + .4`), 'thumbs: the left thumb moves'); await send('touchEnd', []);
    await send('touchStart', [{ ...R, id: 3 }]); await send('touchEnd', []); ok(await until(p, 't.sim.p.feet.y > .1'), 'thumbs: a tap jumps');
  };
  const pad = async () => {
    const { p } = await open({ viewport: { width: 560, height: 300 }, hasTouch: true, isMobile: true }, () => { const g = { id: 'DualSense Wireless Controller', index: 0, connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 18 }, () => ({ pressed: false, touched: false, value: 0 })) }; window.__pad = (i, v) => { g.buttons[i] = { pressed: v > .5, touched: v > 0, value: v }; }; window.__axes = a => { g.axes = a; }; navigator.getGamepads = () => [g, null, null, null]; });
    await p.touchscreen.tap(500, 60); ok(await until(p, "document.getElementById('hands').textContent.includes('R2')"), 'pad: the title names the DualSense buttons'); await p.evaluate(() => __pad(0, 1)); ok(await until(p, "t.state === 'play'"), 'pad: ✕ starts, after a tap on the glass'); await p.evaluate(() => __pad(0, 0)); await p.waitForTimeout(400);
    await p.evaluate(() => __pad(7, 1)); ok(await until(p, 't.sim.stats.shots > 3'), 'pad: R2 shoots, after a tap on the glass'); await p.evaluate(() => { __pad(7, 0); __axes([1, 0, 0, 0]); }); const x = await p.evaluate(G('t.sim.p.feet.x')); ok(await until(p, `t.sim.p.feet.x > ${x} + .4`), 'pad: the left stick moves'); const y = await p.evaluate(G('t.view().cam[6]')); await p.evaluate(() => __axes([0, 0, 1, 0])); ok(await until(p, `Math.abs(t.view().cam[6] - ${y}) > .2`), 'pad: the right stick turns'); await p.evaluate(() => __axes([0, 0, 0, 0]));
    await p.evaluate(() => __pad(0, 1)); ok(await until(p, 't.sim.p.feet.y > .1'), 'pad: ✕ jumps'); await p.evaluate(() => { __pad(0, 0); __pad(1, 1); }); ok(await until(p, 't.sim.p.dashCd > 0 || t.sim.p.dashT > 0 || t.sim.p.slam'), 'pad: ○ dashes'); await p.evaluate(() => { __pad(1, 0); __pad(9, 1); }); ok(await until(p, "t.state === 'pause'"), 'pad: Options pauses');
  };
  /** The rule and the picture are the same bytes: cut the sculpt in the rules, and the sun shows through it on the screen. */
  const hole = async () => {
    const { p } = await open({ viewport: { width: 320, height: 200 } }, () => { window.__TWO_MANUAL = true; });
    const r = await p.evaluate(async () => { const { facing } = await import('./js/sim.js'), t = window.__two, s = t.sim, k = s.kinds.brute; t.perf.scale = 1; t.size(); s.reset(3); s.brutes.push({ id: 1, slot: 0, p: { x: 1.2, y: 4.5, z: -6 }, m: facing({ x: 0, y: 0, z: 1 }), s: .96, r: k.r, state: 'stalk', flare: 0, hot: 0, lost: 0, hole: null, at: { x: 0, y: 0, z: 0 } }); t.set({ play: 1, time: 2 }); t.look(-.0998, .2626);   /* straight at the sun, which stands behind it */ t.fx.step(.016, s);
      const gl = t.ren.gl, at = () => { t.paint(); const w = t.ren.canvas.width, h = t.ren.canvas.height, q = new Uint8Array(4 * 36); gl.readPixels((w >> 1) - 3, (h >> 1) - 3, 6, 6, gl.RGBA, gl.UNSIGNED_BYTE, q); let a = 0; for (let i = 0; i < q.length; i += 4) a += q[i] + q[i + 1] + q[i + 2]; return Math.round(a / 36 / 3); };
      const shut = at(), e = s.eye, V = s.slots[0].V, L = q => ({ x: (q.x - 1.2) / .96, y: (q.y - 4.5) / .96, z: (q.z + 6) / .96 }), d = [.0962, .2596, -.9610], P = u => L({ x: e.x + d[0] * u, y: e.y + d[1] * u, z: e.z + d[2] * u }), a = P(8), c = P(17); V.cutCapsule(a.x, a.y, a.z, c.x, c.y, c.z, .8, .1, 1); s.slots[0].dirty = [0, 0, 0, V.nx - 1, V.ny - 1, V.nz - 1]; return { shut, cut: at() }; });
    ok(r.cut > 225 && r.shut < 190, 'hole: cut in the rules, seen on the screen', `brightness ${r.shut} -> ${r.cut}`);
  };
  const only = process.argv[2], parts = [desk, thumbs, pad, hole].filter(f => !only || f.name === only);
  await Promise.all(parts.map(f => f().catch(e => ok(false, f.name || 'part', e.message.slice(0, 200)))));
  ok(errors.length === 0, 'no page errors', errors.slice(0, 3).join(' | ')); ok(missing.length === 0, 'no missing files', missing.join(' ')); await b.close(); srv.close(); console.log(bad ? `${bad} failed` : 'all good'); process.exit(bad ? 1 : 0);
})();
