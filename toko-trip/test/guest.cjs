// Toko Trip — Dustwake, from its card in the cove and back, in one session.
//   node toko-trip/test/guest.cjs [root] [path to a checkout of Sharez] [shut|play|again,...]
// The game is not in this repository (place/guest.js opens it where it is
// published), so without a checkout this says so and checks only the card.
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), SHAREZ = path.resolve(process.argv[3] || process.env.SHAREZ || path.join(ROOT, '..', 'mbace1', 'sharez')), WANT = (process.argv[4] || 'shut,play,again').split(','), have = fs.existsSync(path.join(SHAREZ, 'dustwake/index.html'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png', '.woff2': 'font/woff2' };
const QUEST = 'Mozilla/5.0 (X11; Linux x86_64; Quest 3) AppleWebKit/537.36 (KHTML, like Gecko) OculusBrowser/154.0 Chrome/154.0 VR Safari/537.36', SHOT = process.env.SHOT;
let fail = 0; const check = (l, ok) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${l}`); if (!ok) fail++; };
(async () => {
  let shut = false;                                 // the arcade next door, closed
  const server = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; const f = p.startsWith('/Sharez/') ? (shut ? '' : path.join(SHAREZ, p.slice(8))) : path.join(ROOT, p.replace(/^\/Suds-Jack/, '')); if (!f || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
  const browser = require('./clock.cjs')(await chromium.launch({ args: ['--ignore-gpu-blocklist'] })), errors = [];
  const page = await browser.newPage({ viewport: { width: 480, height: 270 }, userAgent: QUEST });
  page.on('pageerror', e => errors.push(String(e.stack || e))); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); else if (process.env.SAY && m.type() === 'warning') console.log('   warn', m.text().slice(0, 600)); });
  await page.addInitScript({ path: path.join(__dirname, 'vendor', 'iwer.min.js') });
  // One headset for both pages, as on a real one: the frame uses the page's.
  await page.addInitScript(() => {
    localStorage.setItem('dustwake2', JSON.stringify({ quality: 'low', music: 0 }));
    if (window !== top) { for (const k of Object.getOwnPropertyNames(top)) if (/^XR/.test(k) && k !== 'XRButton') try { window[k] = top[k]; } catch (e) { /* a fixed one */ } WebGL2RenderingContext.prototype.makeXRCompatible = async () => {}; return; }
    for (const K of [WebGL2RenderingContext, WebGLRenderingContext]) { const own = Function.prototype[Symbol.hasInstance]; Object.defineProperty(K, Symbol.hasInstance, { value: o => own.call(K, o) || o?.constructor?.name === K.name }); }
    const d = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true, polyfillLayers: true });
    // The emulator's layers part keeps the first frame callback it is ever given
    // and calls that one for good. A headset calls whoever asked; so does this.
    { const P = XRSession.prototype, raf = P.requestAnimationFrame, list = new Map(); let n = 0, out = false;
      const pump = (t, x) => { out = false; const now = [...list.values()]; list.clear(); for (const f of now) f(t, x); };
      P.requestAnimationFrame = function (f) { list.set(++n, f); if (!out) { out = true; raf.call(this, pump); } return n; }; P.cancelAnimationFrame = function (i) { list.delete(i); }; }
    window.__xrd = d; d.stereoEnabled = true; d.position.set(0.6, 1.18, 0.5);
  });
  await page.goto(`http://127.0.0.1:${server.address().port}/Suds-Jack/toko-trip/`, { waitUntil: 'domcontentloaded' });
  const until = (f, a, ms = 60000) => page.waitForFunction(f, a, { timeout: ms }).then(() => true, () => false);
  await until(() => window.__tt?.debug);
  check('Dustwake has a card on the shelf, and one among those that come when you call', await page.evaluate(() => { const d = __tt.debug, c = __tt.deck.cards.map(o => o.userData.place); return d.rayTargets.includes(d.dustCard) && !!d.dustCard.material.map && c.length === 7 && c.includes('dustwake') && c.includes('ice'); }));
  if (!have) console.log(`skip  no checkout of Sharez at ${SHAREZ}: the game itself was not opened`);
  else {
    await until(() => /ENTER VR/.test(document.querySelector('#XRButton')?.textContent || ''));
    await page.evaluate(() => { __tt.renderer.backend.state.currentDrawbuffers = new Map(); document.querySelector('#XRButton').click(); });
    await until(() => __tt.renderer.xr.isPresenting && __tt.travel.dark.v < 0.02);
    const look = () => page.evaluate(() => [__tt.renderer.toneMapping, __tt.renderer.toneMappingExposure, __tt.renderer.shadowMap.enabled, __tt.renderer.shadowMap.type, __tt.renderer.xr.getSession().renderState.depthFar].join()), was = await look();
    await page.evaluate(() => { const s = window.__one = __tt.renderer.xr.getSession(); window.__lay = (s.renderState.layers?.length ? s.renderState.layers[0] : s.renderState.baseLayer); window.__ended = 0; s.addEventListener('end', () => __ended++); });
    const here = () => page.evaluate(() => { const s = __tt.renderer.xr.getSession(); return s === __one && !__ended && (s.renderState.layers?.length ? s.renderState.layers[0] : s.renderState.baseLayer) === __lay; });
    // the arcade is closed today: the card brings you home, still in the headset
    if (WANT.includes('shut')) { shut = true; await page.evaluate(() => __tt.debug.goDust());
    check('if the game cannot be fetched you are back in the cove, still in here', await until(() => __tt.travel.failed && __tt.travel.at === 'home' && __tt.travel.dark.v < 0.02) && await here() && !(await page.evaluate(() => document.querySelectorAll('iframe').length))); }
    shut = false; errors.length = 0;
    for (const turn of [1, 2]) {
      if (!WANT.includes(turn === 1 ? 'again' : 'play')) continue;
      const t0 = Date.now(), sec = () => ((Date.now() - t0) / 1000).toFixed(0); let tell = process.env.SAY && setInterval(async () => console.log('   ', sec(), await page.evaluate(() => [__tt.travel.at, __tt.travel.load.toFixed(2), __tt.travel.place?.lent, __tt.travel.place?.drawn].join()).catch(e => e.message.slice(0, 60))), 5000); await page.evaluate(() => __tt.debug.goDust());
      const on = await until(() => __tt.travel.at === 'dustwake' && __tt.travel.place.drawn > 2, null, 100000);
      clearInterval(tell);
      const dw = on ? await page.evaluate(() => { const w = __tt.travel.place.window, s = __one; return { vr: w.document.getElementById('vrBtn') !== null, title: !w.document.getElementById('title').classList.contains('hide'), mine: (s.renderState.layers?.length ? s.renderState.layers[0] : s.renderState.baseLayer) !== __lay, frame: __tt.renderer.info.frame }; }) : {};
      check(`${turn}: the card opens the game in the session you are in (${sec()} s here)`, on && dw.title && dw.mine && !(await page.evaluate(() => __ended)));
      if (!on) { console.log(await page.evaluate(() => [__tt.travel.at, __tt.travel.failed].join())); console.log(errors.slice(0, 4).join('\n')); break; }
      const d0 = await page.evaluate(() => __tt.travel.place.drawn); await until(n => __tt.travel.place.drawn > n + 2, d0);
      check(`${turn}: it draws, and the cove waits`, await page.evaluate(f => __tt.renderer.info.frame === f, dw.frame));
      if (SHOT && turn === 2) await page.screenshot({ path: SHOT });
      if (turn === 2) {                             // play a little, then the way out through its own menu
        const btn = (h, id, v) => page.evaluate(([h, id, v]) => __xrd.controllers[h].updateButtonValue(id, v), [h, id, v]), G = f => page.evaluate(f);
        await G(() => { const w = __tt.travel.place.window; w.document.getElementById('goBtn')._go(); });
        const plays = await until(() => { const d = __tt.travel.place.window.document; return d.getElementById('title').classList.contains('hide') && !d.getElementById('hud').classList.contains('hide'); });
        check('2: a chapter starts', plays);
        const say = await page.evaluate(() => { const w = __tt.travel.place.window, seen = window.__said = new Set(), P = w.CanvasRenderingContext2D.prototype, f = P.fillText; P.fillText = function (s, ...a) { seen.add(s); return f.call(this, s, ...a); }; return true; });
        await btn('left', 'y-button', 1); const paused = say && await until(() => !__tt.travel.place.window.document.getElementById('pause').classList.contains('hide'), null, 30000); await btn('left', 'y-button', 0);
        check('2: Y is its pause, and the board has a way out', paused && await until(() => __said.has('LEAVE VR'), null, 20000));
      }
      await page.evaluate(() => __one.end());        // what its LEAVE does
      const back = await until(() => __tt.travel.at === 'home' && __tt.travel.dark.v < 0.02);
      check(`${turn}: leaving it is the cove again, in the same session, on the cove's own picture`, back && await here()); if (!back) { console.log(await page.evaluate(() => [__tt.travel.at, __tt.travel.failed].join())); break; }
      check(`${turn}: lit as you left it`, await look() === was);
      check(`${turn}: and the game has gone home, sound and all`, await until(() => !document.querySelectorAll('iframe').length, null, 8000));
      const f0 = await page.evaluate(() => __tt.renderer.info.frame); check(`${turn}: the cove goes on`, await until(f => __tt.renderer.info.frame > f + 4, f0));
    }
    if (WANT.includes('again')) {      // another place straight after: nothing of the guest is in the way
    await page.evaluate(() => __tt.debug.goLake()); check('and the other cards still work', await until(() => __tt.travel.at === 'lake' && __place.move.state().veil < 0.02)); }
  }
  check(`nothing thrown${errors.length ? ' — ' + errors.slice(0, 3).join(' | ').slice(0, 900) : ''}`, !errors.length);
  await browser.close(); server.close(); console.log(fail ? `\n${fail} failed` : '\nall guest checks passed'); process.exit(fail ? 1 : 0);
})();
