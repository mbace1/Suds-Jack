// Toko Trip — there and back without taking the headset off.
//   node toko-trip/test/travel.cjs [root] [wood|cave|ridge|lake|dunes|ice,...]
// Presses B for the postcards, points at one, pulls the trigger, and does the
// same to come home, on an emulated Quest 3. One session throughout.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), ALL = ['wood', 'cave', 'ridge', 'lake', 'dunes', 'ice'], WANT = (process.argv[3] || ALL.join()).split(',');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const QUEST = 'Mozilla/5.0 (X11; Linux x86_64; Quest 3) AppleWebKit/537.36 (KHTML, like Gecko) OculusBrowser/154.0 Chrome/154.0 VR Safari/537.36';
let fail = 0; const check = (l, ok) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${l}`); if (!ok) fail++; };
(async () => {
  const read = f => fs.readFileSync(path.join(ROOT, 'toko-trip', f), 'utf8');
  const main = Object.fromEntries([...read('place/travel.js').match(/MAIN = \{([^}]*)\}/)[1].matchAll(/(\w+): (\d+)/g)].map(m => [m[1], m[2]]));
  check(`a card opens the version its own page would (${JSON.stringify(main)})`, ALL.every(p => read(p + '/index.html').includes(`main.js?v=${main[p]}"`)));
  // A module asked for by two tokens is two modules: the snow's tracks once went
  // to a copy of the ground nobody could see.
  const seen = {}, add = (f, v, by) => ((seen[f] = seen[f] || {})[v] = by), walk = d => fs.readdirSync(path.join(ROOT, 'toko-trip', d), { withFileTypes: true }).flatMap(e => e.isDirectory() ? (/vendor|test|audio|models/.test(e.name) ? [] : walk(path.join(d, e.name))) : /\.(js|html)$/.test(e.name) ? [path.join(d, e.name)] : []);
  for (const f of walk('.')) { const s = read(f), dir = path.dirname(f);
    for (const m of s.matchAll(/(\.{1,2}\/[\w./-]+\.js)\?v=(\d+)/g)) if (!/vendor|hub\/|toko\//.test(m[1])) add(path.normalize(path.join(dir, m[1])), m[2], f);
    for (const m of s.matchAll(/\.\/\$\{p\}\.js\?v=(\d+)/g)) for (const g of fs.readdirSync(path.join(ROOT, 'toko-trip', dir))) if (g !== 'main.js' && g.endsWith('.js')) add(path.join(dir, g), m[1], f); }
  const twice = Object.entries(seen).filter(([, v]) => Object.keys(v).length > 1).map(([f, v]) => `${f} ${JSON.stringify(v)}`), gone = Object.keys(seen).filter(f => !fs.existsSync(path.join(ROOT, 'toko-trip', f)));
  check(`every module is asked for by one version only (${Object.keys(seen).length} modules${twice.length || gone.length ? ': ' + [...twice, ...gone].join(', ') : ''})`, Object.keys(seen).length > 30 && !twice.length && !gone.length);
  const server = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
  const browser = require('./clock.cjs')(await chromium.launch({ args: ['--ignore-gpu-blocklist'] }));
  const page = await browser.newPage({ viewport: { width: 480, height: 270 }, userAgent: QUEST }), errors = [];
  page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript({ path: path.join(__dirname, 'vendor', 'iwer.min.js') });
  await page.addInitScript(() => { const d = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true, polyfillLayers: true }); window.__xrd = d; d.stereoEnabled = true; d.position.set(0.6, 1.18, 0.5); d.quaternion.set(0, Math.sin(0.5), 0, Math.cos(0.5)); });
  await page.goto(`http://127.0.0.1:${server.address().port}/toko-trip/`, { waitUntil: 'domcontentloaded' });
  const until = (f, a, ms = 40000) => page.waitForFunction(f, a, { timeout: ms }).then(() => true, () => false);
  await until(() => window.__tt?.debug); await until(() => /ENTER VR/.test(document.querySelector('#XRButton')?.textContent || ''));
  await page.evaluate(() => { __tt.renderer.backend.state.currentDrawbuffers = new Map(); document.querySelector('#XRButton').click(); });
  await until(() => __tt.renderer.xr.isPresenting); await page.evaluate(() => { window.__one = __tt.renderer.xr.getSession(); });
  check('the cove opens in the seat, facing the sea, wherever in the room you are', await until(() => { const a = __tt.xrAt(), c = __tt.chair; return __tt.travel.dark.v < 0.02 && Math.hypot(a.head[0] - c.p[0], a.head[2] - c.p[2]) < 0.15 && a.look[0] * Math.sin(c.yaw) + a.look[2] * Math.cos(c.yaw) > 0.98; }));
  // no foveation on the copy that reaches the eyes: it turned the forest to dots
  check('the picture reaches the eyes whole', await page.evaluate(() => { const l = __tt.renderer.xr._glProjLayer; return !l || !l.fixedFoveation; }));
  const button = (id, v) => page.evaluate(([id, v]) => __xrd.controllers.right.updateButtonValue(id, v), [id, v]);
  const call = async () => { await button('b-button', 1); const ok = await until(() => (__tt.travel.at === 'home' ? __tt.deck : __place.deck).open, null, 15000); await button('b-button', 0); return ok; };
  const aim = (name, staked) => page.evaluate(([name, staked]) => { const home = __tt.travel.at === 'home', T = __place0.THREE, xr = home ? { x: __tt.xrAt().pos[0], y: __tt.xrAt().pos[1], z: __tt.xrAt().pos[2], yaw: __tt.xrAt().yaw } : __place.move.state().xr, list = home ? __tt.deck.cards : staked ? __place.cards.slice(0, 1) : __place.deck.cards, c = list.find(o => o.userData.place === name), head = home ? __tt.xrAt().head : __place.move.state().head; c.updateWorldMatrix(true, false); const real = p => p.clone().sub(new T.Vector3(xr.x, xr.y, xr.z)).applyAxisAngle(new T.Vector3(0, 1, 0), -xr.yaw), at = real(c.getWorldPosition(new T.Vector3())), eye = real(new T.Vector3(...head)), from = eye.clone().add(new T.Vector3(0, -0.28, 0)); const k = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(from, at, new T.Vector3(0, 1, 0))), R = __xrd.controllers.right; R.position.set(from.x, from.y, from.z); R.quaternion.set(k.x, k.y, k.z, k.w); }, [name, staked]);
  await page.evaluate(async () => { window.__place0 = { THREE: await import('three') }; });
  const frames = async n => until(f => __tt.renderer.info.frame > f, await page.evaluate(n => __tt.renderer.info.frame + n, n), 15000);
  const pull = async () => { await button('trigger', 1); await frames(2); await button('trigger', 0); };
  const same = () => page.evaluate(() => __tt.renderer.xr.getSession() === window.__one);
  const look = () => page.evaluate(() => [__tt.renderer.toneMapping, __tt.renderer.toneMappingExposure, __tt.renderer.shadowMap.enabled, __tt.renderer.shadowMap.type].join()), was = await look();
  let staked = true;
  for (const n of WANT) {
    check(`B brings the postcards, in the cove (${n} next)`, await call()); await frames(3); await aim(n); await frames(2); await pull();
    const there = await until(n => __tt.travel.at === n && __place.move.state().sat && __place.move.state().veil < 0.02, n);
    check(`${n}: the card takes you there, in the same session`, there && await same()); if (!there) { console.log(await page.evaluate(() => [__tt.travel.at, __tt.travel.failed].join())); break; }
    check(`${n}: everything in it stands`, await page.evaluate(() => !__place.errors.length && __place.hosted));
    if (!staked) { check(`${n}: B brings them there too`, await call()); await frames(3); }
    await aim('cove', staked); await frames(2); await pull();
    const back = await until(() => __tt.travel.at === 'home' && __tt.travel.dark.v < 0.02);
    check(`${n}: ${staked ? 'the card at your hand' : 'the cove’s card in the rack'} takes you back to the cove`, back && await same()); if (!back) break;
    check(`${n}: and the cove is lit as you left it`, await look() === was); staked = !staked;
  }
  check(`nothing thrown on the way${errors.length ? ' — ' + errors[0].slice(0, 200) : ''}`, !errors.length);
  await browser.close(); server.close(); console.log(fail ? `\n${fail} failed` : '\nall travel checks passed'); process.exit(fail ? 1 : 0);
})();
