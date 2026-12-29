// Toko Trip — the lake's gate.
//
//   node toko-trip/test/lake.cjs [siteRoot] [flat,looks,phone,headset]
//
// Driven off `window.__lake` state, never the wall clock. The lake's own
// checks: boards you cannot walk off, one shower that the water, the air, the
// roof and the ear all agree about, a light put on the lake, and the door home.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const QUEST = 'Mozilla/5.0 (X11; Linux x86_64; Quest 3) AppleWebKit/537.36 (KHTML, like Gecko) OculusBrowser/154.0 Chrome/154.0 VR Safari/537.36';
const PARTS = ['sky', 'land', 'water', 'near', 'rain', 'life', 'sound'], CALLS = 30, TRIS = 460000, QUEST_TRIS = 240000;
let pass = 0, fail = 0; const report = {};
const checker = name => { const out = report[name] = []; return (label, ok) => { out.push(`${ok ? 'PASS' : 'FAIL'}  ${name}: ${label}`); ok ? pass++ : fail++; }; };
(async () => {
  const lost = new Set();
  const server = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { lost.add(p); r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
  const base = `http://127.0.0.1:${server.address().port}/toko-trip/lake/`, first = e => e.length ? ` — ${e.length}: ${e[0].slice(0, 200)}` : '';
  const browser = require('./clock.cjs')(await chromium.launch({ args: ['--ignore-gpu-blocklist'] }));
  const helpers = () => {
    // what is on the canvas after a real frame: three refreshes its shared numbers once per browser frame
    window.__shot = async () => { const W = window.__lake, raf = () => new Promise(r => requestAnimationFrame(r)), c = document.createElement('canvas'); c.width = 96; c.height = 54; const g = c.getContext('2d'); W.step(1 / 60, 1); await raf(); W.step(1 / 60, 1); await raf(); W.step(1 / 60, 1); g.drawImage(W.renderer.domElement, 0, 0, 96, 54);
      const d = g.getImageData(0, 0, 96, 54).data, at = (x, y) => [0, 1, 2].map(i => d[(y * 96 + x) * 4 + i]); let s = 0, s2 = 0, blue = 0; const n = d.length / 4; for (let i = 0; i < d.length; i += 4) { const v = (d[i] + d[i + 1] + d[i + 2]) / 3; s += v; s2 += v * v; if (d[i + 2] > 90 && d[i + 2] > d[i] * 1.5) blue++; }
      // points of light: bluer than the ring of pixels around them, however lit the rest is
      // counted at full size, because shrinking the picture averages a pinprick away
      const e = document.createElement('canvas'), w = e.width = 640, h = e.height = 360, q = e.getContext('2d'); q.drawImage(W.renderer.domElement, 0, 0, w, h); const f = q.getImageData(0, 0, w, h).data; let points = 0;
      for (let y = 3; y < h - 3; y++) for (let x = 3; x < w - 3; x++) { const B = (i, j) => f[((y + j) * w + x + i) * 4 + 2]; let ring = 0; for (const [i, j] of [[3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, 2], [2, -2], [-2, -2]]) ring += B(i, j) / 8; if (B(0, 0) > ring + 70) points++; }
      return { points, mean: s / n, dev: Math.sqrt(Math.max(0, s2 / n - (s / n) ** 2)), blue, mid: at(48, 27), low: at(48, 50) }; };
    window.__go = (secs, dt = 0.05) => { for (let i = 0; i < Math.round(secs / dt); i++) window.__lake.move.update(dt, null); };
  };
  const open = async (query, opts = {}, before) => { const ctx = await browser.newContext({ viewport: { width: 640, height: 360 }, ...opts }), page = await ctx.newPage(), errors = []; page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error' || (m.type() === 'warning' && /shader|THREE|program/i.test(m.text()))) errors.push(m.text()); }); await page.addInitScript(helpers); if (before) await before(page); await page.goto(base + query, { waitUntil: 'commit' }); return { ctx, page, errors }; };
  const ready = page => Promise.race([page.waitForFunction(() => window.__lake?.ready, null, { timeout: 60000 }).then(() => true, () => false), new Promise(done => page.once('pageerror', () => setTimeout(() => done(page.evaluate(() => !!window.__lake?.ready).catch(() => false)), 300)))]);

  async function flat() {
    const check = checker('flat'), { ctx, page, errors } = await open('');
    if (!await ready(page)) { check(`the lake opens${first(errors)}`, false); return ctx.close(); }
    const st = await page.evaluate(() => { __lake.pause(); return { errs: __lake.errors, parts: Object.keys(__lake.parts), s: __lake.move.state(), v: __lake.lookState().v }; });
    check(`the lake opens with all its parts${first(st.errs)}`, !st.errs.length && PARTS.every(p => st.parts.includes(p)));
    check('you start seated in the morning, facing the lake', Math.hypot(st.s.x, st.s.z) < 0.01 && Math.abs(st.s.eye[1] - 1.2) < 0.03 && Math.abs(st.s.yaw) < 0.01 && st.v === 0);

    const place = await page.evaluate(() => { const F = __lake.field, M = __lake.move, k = M.keys, out = { wet: 0, end: 0 };
      out.says = [M.canStand(0, -1), M.canStand(0, F.DECK.z0 - 0.2), M.canStand(F.POSTS[0][0], F.POSTS[0][1]), M.canStand(F.TABLE.x, F.TABLE.z), M.canStand(0, F.WALL.z), M.canStand(8, 1.05), M.canStand(8, 2), M.canStand(16, 0)];
      for (let i = 0; i < 16; i++) { M.hold(0, 1.2, 0); M.face(i / 16 * 6.283, 0); k.KeyW = true; for (let j = 0; j < 80; j++) { __go(0.1, 0.1); if (!F.onBoards(M.foot.x, M.foot.z)) out.wet++; } k.KeyW = false; }
      // along the gangway to the end of the pier, on the keys
      M.hold(2.0, 1.2, 1.05); M.face(-Math.PI / 2, 0); k.KeyW = true; for (let j = 0; j < 300; j++) __go(0.1, 0.1); k.KeyW = false; out.end = M.foot.x; if (!F.onBoards(M.foot.x, M.foot.z)) out.wet++;
      out.snag = F.SNAGS.filter(s => F.onBoards(s.x, s.z)).length; return out; });
    check(`you can stand on the boards, the gangway and the pier; not in the lake, a post, the table or the wall (${place.says})`, place.says.join() === 'true,false,false,false,false,true,false,true');
    check(`walking any way for eight seconds never puts you in the water (${place.wet})`, !place.wet);
    check(`the gangway goes all the way out (${place.end.toFixed(1)} m)`, place.end > 16.5);

    // ONE shower: what the shader is told is what the ear and the boards are told
    const rain = await page.evaluate(() => { const W = __lake, F = W.field, R = F.RAIN; R.live = false; R.head = -5000; R.damp = 0; const out = { calm: F.rainAt(0, 0) }; W.cards.find(c => c.name === 'the chime').userData.go(); out.called = R.live; out.first = R.head; const at = { far: null, here: null, gone: null, dry: null }; let t = 0, most = 0, damp = 0, gust = 0;
      for (; t < 400; t += 0.1) { F.weather(0.1, F.uTime.value + t); if (at.far === null && F.rainAt(-F.DIR.x * 200, -F.DIR.y * 200) > 0.5) at.far = t; if (at.here === null && R.here > 0.5) at.here = t; if (at.here !== null && at.gone === null && R.here < 0.05) at.gone = t; most = Math.max(most, R.here); damp = Math.max(damp, R.damp); if (at.here === null) gust = Math.max(gust, R.gust); if (at.gone !== null && R.damp < 0.1) { at.dry = t; break; } }
      return { ...out, at, most, damp, gust, uHead: F.uHead.value === R.head, live: R.live }; });
    check(`ringing the chime calls a shower (it starts ${-rain.first} m off, and the shader has the same edge: ${rain.uHead})`, rain.called && rain.calm === 0 && rain.first < -200 && rain.uHead);
    check(`it crosses the lake: over the water at ${rain.at.far?.toFixed(0)} s, on you at ${rain.at.here?.toFixed(0)} s, past at ${rain.at.gone?.toFixed(0)} s, with a breath of wind before it (${rain.gust.toFixed(2)})`, rain.at.far < rain.at.here && rain.at.here < rain.at.gone && rain.at.gone - rain.at.here > 25 && rain.at.gone < 180 && rain.gust > 0.3);
    check(`and the boards are wet after it, and dry again (${rain.at.dry?.toFixed(0)} s)`, rain.damp > 0.8 && rain.at.dry > rain.at.gone + 5);

    const lights = await page.evaluate(() => { const W = __lake, F = W.field, T = W.THREE, L = W.parts.life, out = {}, ray = (x, y, z) => ({ origin: new T.Vector3(0, 1.2, 0), direction: new T.Vector3(x, y, z).normalize() }); F.RAIN.live = false; F.RAIN.head = -5000; F.uHead.value = -5000;
      out.sky = !!L.float(ray(0, 0.2, -1)); out.deck = !!L.float(ray(0, -1, -1)); out.boat = !!L.float(ray(-4.1, -1.56, -2)); const b = L.float(ray(0.3, -0.25, -1)); out.on = !!b?.live; if (!b) return out; out.near = Math.hypot(b.x, b.z); const z0 = b.z; for (let i = 0; i < 1200; i++) L.update(0.05, 100 + i * 0.05); out.went = z0 - b.z; out.lit = b.lit; out.slot = Math.abs(b.slot.y - b.z) < 1e-6;
      F.RAIN.live = true; F.RAIN.head = 300; F.uHead.value = 300; for (let i = 0; i < 400; i++) L.update(0.05, 200 + i * 0.05); out.after = b.lit; F.RAIN.live = false; F.RAIN.head = -5000; F.uHead.value = -5000; for (let i = 0; i < 9; i++) L.float(ray(0.1 * i - 0.4, -0.2, -1)); out.most = L.boats.filter(q => q.live).length; return out; });
    check(`pointing at the water puts a light on it, not at the sky, the boards or the boat (${lights.near?.toFixed(1)} m off)`, lights.on && !lights.sky && !lights.deck && !lights.boat && lights.near < 8);
    check(`it drifts out (${lights.went?.toFixed(1)} m in a minute), still lit, with its light on the water under it`, lights.went > 1.5 && lights.went < 20 && lights.lit > 0.9 && lights.slot);
    check(`rain puts it out, and there are never more than ${lights.most}`, lights.after < 0.05 && lights.most <= 6);

    const homes = await page.evaluate(() => { const W = __lake, N = W.parts.near; W.look(0); for (let i = 0; i < 60; i++) N.update(0.1, i * 0.1); const day = N.lights.slice(1).filter(v => v > 0.5).length; W.look(1); for (let i = 0; i < 60; i++) N.update(0.1, i * 0.1); const night = N.lights.slice(1).filter(v => v > 0.5).length; for (let i = 0; i < 1200; i++) N.update(0.1, i * 0.1); const late = N.lights.slice(1).filter(v => v > 0.5).length; W.look(0); return { day, night, late, n: N.lights.length - 1 }; });
    check(`${homes.n} neighbours: ${homes.day} windows lit by day, ${homes.night} in the evening, ${homes.late} when the generators have stopped`, !homes.day && homes.night === homes.n && !homes.late);
    const bird = await page.evaluate(() => { const W = __lake, L = W.parts.life, F = W.field; W.look(0); L.cross(); let hit = 0, near = 1e9, seen = 0; for (let i = 0; i < 1000; i++) { L.update(0.05, 1000 + i * 0.05); for (const b of L.birds) if (b.o.visible) { seen++; const p = b.o.position; near = Math.min(near, p.length()); if (F.TOWERS.some(T => Math.hypot(p.x - T.x, p.z - T.z) < T.R * 0.6 && p.y < T.H * 0.7)) hit++; } } return { hit, near, seen, gone: L.birds.every(b => !b.o.visible) }; });
    check(`two hornbills cross the bay and go (${bird.near.toFixed(0)} m off at the closest, through a tower ${bird.hit} times)`, bird.seen > 200 && bird.gone && bird.near > 30 && !bird.hit);
    await page.evaluate(() => { for (const b of __lake.parts.life.boats) b.live = false; __lake.move.sit(); __go(2); __lake.move.face(0, -0.22); __go(1); }); await page.mouse.click(320, 180);
    check('a click on the lake puts a light there', await page.evaluate(() => __lake.parts.life.boats.some(b => b.live)));
    check('and it can be heard', await page.waitForFunction(() => __lake.parts.sound.state === 'running', null, { timeout: 5000 }).then(() => true, () => false));
    const ear = await page.evaluate(async () => { const W = __lake, F = W.field, S = W.parts.sound, wait = s => new Promise(r => setTimeout(r, s * 1000)), at = async h => { F.RAIN.live = h !== null; F.RAIN.head = h ?? -5000; F.RAIN.here = F.rainAt(0, 0); F.RAIN.damp = h > 0 ? 1 : 0; for (let i = 0; i < 14; i++) { S.update(0.1); await wait(0.1); } return S.levels(); }; const none = await at(null), far = await at(-120), over = await at(250); F.RAIN.live = false; F.RAIN.head = -5000; F.RAIN.here = F.RAIN.damp = 0; return { none, far, over }; });
    check(`rain is heard over the water first and on the thatch after (${ear.far.front.toFixed(3)}/${ear.far.thatch.toFixed(3)}, then ${ear.over.front.toFixed(3)}/${ear.over.thatch.toFixed(3)}), and with none there is no hiss (${ear.none.front.toFixed(3)})`, ear.none.front < 0.004 && ear.none.water < 0.004 && ear.far.front > 0.03 && ear.far.thatch < 0.02 && ear.over.thatch > 0.1);

    const cost = await page.evaluate(() => { const W = __lake; let calls = 0, tris = 0; for (const v of [0, 1, 2]) { const R = W.field.RAIN; R.live = v === 2; R.head = v === 2 ? 240 : -5000; R.due = 1e9; W.look(v % 2); for (const yaw of [0, 1.57, 3.14, -1.57]) { W.view(0, 1.2, 0, yaw, 0, 95); W.step(1 / 60, 2); const i = W.info(); calls = Math.max(calls, i.calls); tris = Math.max(tris, i.tris); } } let lights = 0; W.scene.traverse(o => { if (o.isLight) lights++; }); return { calls, tris, lights }; });
    check(`${cost.calls} draw calls (${CALLS} allowed), ${Math.round(cost.tris / 1000)}k triangles (${TRIS / 1000}k allowed), ${cost.lights} lights`, cost.calls <= CALLS && cost.tris <= TRIS && !cost.lights);
    const door = await page.evaluate(() => { const c = __lake.cards[0], F = __lake.field; return { cove: document.getElementById('cove').href, hub: document.querySelector('.arcade-home')?.href, at: Math.hypot(c.getWorldPosition(new __lake.THREE.Vector3()).x, c.getWorldPosition(new __lake.THREE.Vector3()).z), up: c.getWorldPosition(new __lake.THREE.Vector3()).y }; });
    check('there is a way back to the cove, and one to the arcade', door.cove === base.replace('lake/', '') && door.hub === base.replace('toko-trip/lake/', ''));
    check(`and a postcard of the cove at hand height (${door.at.toFixed(2)} m away)`, door.at < 1.3 && door.up > 0.5 && door.up < 0.95);
    check(`no page errors${first(errors)}`, !errors.length);
    // the card is a door: point at it and go
    await page.evaluate(() => { const W = __lake, c = W.cards[0].getWorldPosition(new W.THREE.Vector3()); W.move.sit(); __go(2); const e = W.camera.position; W.move.face(Math.atan2(-(c.x - e.x), -(c.z - e.z)), Math.atan2(c.y - e.y, Math.hypot(c.x - e.x, c.z - e.z))); __go(3); });
    await page.route('**/toko-trip/', r => r.fulfill({ status: 200, contentType: 'text/html', body: '<title>cove</title>' }));
    await page.mouse.click(320, 180); check('a click on it takes you there', await page.waitForURL(base.replace('lake/', ''), { timeout: 20000 }).then(() => true, () => false));
    await ctx.close();
  }
  async function looks() {
    const check = checker('looks'), { ctx, page, errors } = await open('');
    if (!await ready(page)) { check(`it opens${first(errors)}`, false); return ctx.close(); }
    await page.evaluate(() => __lake.pause());
    const pic = await page.evaluate(async () => { const W = __lake, out = {}, F = W.field, R = F.RAIN; const sky = h => { R.live = h !== null; R.due = 1e9; R.head = h ?? -5000; R.damp = h > 0 ? 1 : 0; for (let i = 0; i < 20; i++) W.step(0.25, 1); if (h !== null) R.head = h; }; sky(null); W.look(0); W.view(0, 1.2, 0, 0, 0, 80); out.level = await __shot(); W.view(0, 1.2, 0, 0, 0.04, 80); out.day = await __shot(); W.look(1); out.night = await __shot(); W.look(0.5); out.mid = await __shot(); W.look(0);
      W.view(0, 1.4, -2.4, 0.15, 0.30, 30); out.clear = await __shot(); W.view(0, 1.4, -2.4, 0.15, -0.20, 30); out.water = await __shot(); sky(240); out.wet = R.over; W.view(0, 1.4, -2.4, 0.15, 0.30, 30); out.rain = await __shot(); sky(null); return out; });
    check(`looking exactly level, as you do when it opens, the boards are still there (${pic.level.low.map(Math.round)} like ${pic.day.low.map(Math.round)})`, pic.level.low.every((v, i) => Math.abs(v - pic.day.low[i]) < 40) && pic.level.low[0] > pic.level.low[2] + 15);
    check(`morning is a picture (mean ${pic.day.mean.toFixed(0)}, spread ${pic.day.dev.toFixed(0)})`, pic.day.mean > 60 && pic.day.dev > 30);
    check(`night is much darker (mean ${pic.night.mean.toFixed(0)})`, pic.night.mean < pic.day.mean * 0.5 && pic.night.mean > 5);
    check(`half way is not a hole (mean ${pic.mid.mean.toFixed(0)})`, pic.mid.mean > 15);
    check(`the lake is green and holds the towers (${pic.water.mid.map(Math.round)}, spread ${pic.water.dev.toFixed(0)})`, pic.water.mid[1] > pic.water.mid[0] + 12 && pic.water.dev > 8);
    check(`under the shower the towers go grey (spread ${pic.clear.dev.toFixed(0)}, then ${pic.rain.dev.toFixed(0)})`, pic.wet > 0.8 && pic.rain.dev < pic.clear.dev * 0.6);
    check(`no page errors${first(errors)}`, !errors.length); await ctx.close();
  }
  async function phone() {
    const check = checker('phone'), { ctx, page, errors } = await open('?look=night', { reducedMotion: 'reduce', viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true });
    if (!await ready(page)) { check(`it opens${first(errors)}`, false); return ctx.close(); }
    const r = await page.evaluate(() => { __lake.pause(); const b = [...document.querySelectorAll('#chrome a, #chrome button.t')].map(e => e.getBoundingClientRect()); return { v: __lake.lookState().v, wind: __lake.field.uWind.value, wide: document.documentElement.scrollWidth, small: Math.min(...b.map(q => q.height)), out: b.some(q => q.right > 391 || q.left < 0) }; });
    check('?look=night starts by lamplight', r.v === 1); check('asked for less motion, the wind drops', r.wind < 0.5);
    check(`it fits a phone (${r.wide} wide, buttons ${r.small} high)`, r.wide <= 390 && r.small >= 44 && !r.out); check(`no page errors${first(errors)}`, !errors.length); await ctx.close();
  }
  async function headset() {
    const check = checker('headset'), { ctx, page, errors } = await open('', { userAgent: QUEST, viewport: { width: 480, height: 270 } }, async p => { await p.addInitScript({ path: path.join(__dirname, 'vendor', 'iwer.min.js') }); await p.addInitScript(() => { const d = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true, polyfillLayers: true }); window.__xrd = d; d.stereoEnabled = true; d.position.set(0.7, 1.18, 0.4); d.quaternion.set(0, Math.sin(0.55), 0, Math.cos(0.55)); }); });
    if (!await ready(page)) { check(`it opens${first(errors)}`, false); return ctx.close(); }
    const q = await page.evaluate(() => { const W = __lake; W.pause(); let most = 0; for (const yaw of [0, 3.14]) { W.view(0, 1.2, 0, yaw, 0, 100); W.step(1 / 60, 2); most = Math.max(most, W.info().tris); } W.move.sit(); W.step(0.05, 20); W.pause(false); document.documentElement.classList.remove('bare'); W.renderer.backend.state.currentDrawbuffers = new Map(); return { most, tier: W.field.TIER.name }; });
    check(`on a Quest it draws ${Math.round(q.most / 1000)}k triangles an eye (${QUEST_TRIS / 1000}k allowed)`, q.tier === 'quest' && q.most <= QUEST_TRIS);
    await page.waitForFunction(() => /ENTER VR/.test(document.querySelector('#XRButton')?.textContent || ''), null, { timeout: 10000 }).catch(() => {}); await page.evaluate(() => document.querySelector('#XRButton')?.click());
    check('ENTER VR presents', await page.waitForFunction(() => __lake.renderer.xr.isPresenting, null, { timeout: 30000 }).then(() => true, () => false));
    check('and puts you in the seat, facing the lake', await page.waitForFunction(() => { const s = __lake.move.state(); return s.sat && s.veil === 0 && Math.hypot(s.head[0], s.head[2]) < 0.05 && Math.abs(s.gaze) < 0.05; }, null, { timeout: 40000 }).then(() => true, () => false));
    // point the right hand at a thing in the world; the seat offset is undone by hand
    const point = to => page.evaluate(to => { const W = __lake, R = __xrd.controllers.right, s = W.move.state().xr, T = W.THREE, real = p => new T.Vector3(p[0] - s.x, p[1] - s.y, p[2] - s.z).applyAxisAngle(new T.Vector3(0, 1, 0), -s.yaw), from = real([0.2, 0.95, -0.15]), at = real(to === 'card' ? W.cards[0].getWorldPosition(new W.THREE.Vector3()).toArray() : to), m = new T.Matrix4().lookAt(from, at, new T.Vector3(0, 1, 0)), k = new T.Quaternion().setFromRotationMatrix(m); R.position.set(from.x, from.y, from.z); R.quaternion.set(k.x, k.y, k.z, k.w); }, to);
    const pull = async () => { await page.evaluate(() => __xrd.controllers.right.updateButtonValue('trigger', 1)); await page.waitForFunction(f => __lake.renderer.info.frame > f + 2, await page.evaluate(() => __lake.renderer.info.frame), { timeout: 20000 }).catch(() => {}); };
    const frames = async n => page.waitForFunction(f => __lake.renderer.info.frame > f, await page.evaluate(n => __lake.renderer.info.frame + n, n), { timeout: 20000 }).catch(() => {});
    await point([0.4, 0.75, -6]); await frames(2); await pull(); await page.evaluate(() => __xrd.controllers.right.updateButtonValue('trigger', 0));
    check('the trigger, pointed at the lake, puts a light on it', await page.waitForFunction(() => __lake.parts.life.boats.some(p => p.live), null, { timeout: 15000 }).then(() => true, () => false));
    await point(await page.evaluate(() => { const c = __lake.field.CHIME; return [c.x, c.y - 0.16, c.z]; })); await frames(2); await pull(); await page.evaluate(() => __xrd.controllers.right.updateButtonValue('trigger', 0));
    check('and pointed at the chime, it rings and a shower starts out', await page.waitForFunction(() => __lake.field.RAIN.live, null, { timeout: 15000 }).then(() => true, () => false));
    await point('card'); await frames(2); await pull();
    check('pointed at the postcard, it lights up', await page.evaluate(() => !!__lake.move.hit.card && __lake.cards[0].userData.tone.value > 0.9));
    await page.route('**/toko-trip/', r => r.fulfill({ status: 200, contentType: 'text/html', body: '<title>cove</title>' })); await page.evaluate(() => { __lake.renderer.xr.getSession().addEventListener('end', () => sessionStorage.setItem('ended', '1')); __xrd.controllers.right.updateButtonValue('trigger', 0); });
    const gone = await page.waitForURL(base.replace('lake/', ''), { timeout: 25000 }).then(() => true, () => false);
    check('and letting go takes you back to the cove, out of the session first', gone && await page.evaluate(() => sessionStorage.getItem('ended') === '1')); check(`nothing thrown in there${first(errors)}`, !errors.length); await ctx.close();
  }
  const t0 = Date.now(), all = { flat, looks, phone, headset }, want = (process.argv[3] || Object.keys(all).join()).split(',');
  await Promise.all(want.map(n => all[n]().catch(e => checker(n + ' stopped')(String(e.message || e).slice(0, 300), false))));
  await browser.close(); server.close(); for (const k in report) for (const l of report[k]) console.log(l);
  const g = checker('files'); g(`every file asked for is there${[...lost].length ? ' — ' + [...lost].slice(0, 4) : ''}`, ![...lost].length); console.log(report.files[0]);
  console.log(fail ? `\n${fail} failed, ${pass} passed` : `\nall ${pass} checks passed`, `(${((Date.now() - t0) / 1000).toFixed(0)} s)`); process.exit(fail ? 1 : 0);
})();
