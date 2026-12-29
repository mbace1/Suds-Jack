// Toko Trip — the ice's gate.
//
//   node toko-trip/test/ice.cjs [siteRoot] [flat,looks,phone,headset]
//
// Driven off `window.__ice` state, never the wall clock. The ice's own questions:
// is it flat and where your feet are, does the near ice show the sky you would
// see, does a stone skip and sing each time it strikes, do the lights come at
// night only, is it silent between, and the door home.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const QUEST = 'Mozilla/5.0 (X11; Linux x86_64; Quest 3) AppleWebKit/537.36 (KHTML, like Gecko) OculusBrowser/154.0 Chrome/154.0 VR Safari/537.36';
const PARTS = ['sky', 'land', 'near', 'aloft', 'sound'], CALLS = 34, TRIS = 620000, QUEST_TRIS = 260000;
let pass = 0, fail = 0; const report = {};
const checker = name => { const out = report[name] = []; return (label, ok) => { out.push(`${ok ? 'PASS' : 'FAIL'}  ${name}: ${label}`); ok ? pass++ : fail++; }; };
(async () => {
  const lost = new Set();
  const server = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { lost.add(p); r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
  const base = `http://127.0.0.1:${server.address().port}/toko-trip/ice/`, first = e => e.length ? ` — ${e.length}: ${e[0].slice(0, 200)}` : '';
  const browser = require('./clock.cjs')(await chromium.launch({ args: ['--ignore-gpu-blocklist'] }));
  const helpers = () => {
    // what is on the canvas after a real frame: three refreshes its shared numbers once per browser frame
    window.__shot = async () => { const W = window.__ice, raf = () => new Promise(r => requestAnimationFrame(r)), c = document.createElement('canvas'); c.width = 96; c.height = 54; const g = c.getContext('2d'); W.step(1 / 60, 1); await raf(); W.step(1 / 60, 1); await raf(); W.step(1 / 60, 1); g.drawImage(W.renderer.domElement, 0, 0, 96, 54);
      const d = g.getImageData(0, 0, 96, 54).data, at = (x, y) => [0, 1, 2].map(i => d[(y * 96 + x) * 4 + i]); let s = 0, s2 = 0, blue = 0; const n = d.length / 4; for (let i = 0; i < d.length; i += 4) { const v = (d[i] + d[i + 1] + d[i + 2]) / 3; s += v; s2 += v * v; if (d[i + 2] > 90 && d[i + 2] > d[i] * 1.5) blue++; }
      // points of light: bluer than the ring of pixels around them, however lit the rest is
      // counted at full size, because shrinking the picture averages a pinprick away
      const e = document.createElement('canvas'), w = e.width = 640, h = e.height = 360, q = e.getContext('2d'); q.drawImage(W.renderer.domElement, 0, 0, w, h); const f = q.getImageData(0, 0, w, h).data; let points = 0;
      for (let y = 3; y < h - 3; y++) for (let x = 3; x < w - 3; x++) { const B = (i, j) => f[((y + j) * w + x + i) * 4 + 2]; let ring = 0; for (const [i, j] of [[3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, 2], [2, -2], [-2, -2]]) ring += B(i, j) / 8; if (B(0, 0) > ring + 70) points++; }
      return { points, mean: s / n, dev: Math.sqrt(Math.max(0, s2 / n - (s / n) ** 2)), blue, mid: at(48, 27), low: at(48, 50) }; };
    window.__go = (secs, dt = 0.05) => { for (let i = 0; i < Math.round(secs / dt); i++) window.__ice.move.update(dt, null); };
  };
  const open = async (query, opts = {}, before) => { const ctx = await browser.newContext({ viewport: { width: 640, height: 360 }, ...opts }), page = await ctx.newPage(), errors = []; page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error' || (m.type() === 'warning' && /shader|THREE|program/i.test(m.text()))) errors.push(m.text()); }); await page.addInitScript(helpers); if (before) await before(page); await page.goto(base + query, { waitUntil: 'commit' }); return { ctx, page, errors }; };
  const ready = page => Promise.race([page.waitForFunction(() => window.__ice?.ready, null, { timeout: 60000 }).then(() => true, () => false), new Promise(done => page.once('pageerror', () => setTimeout(() => done(page.evaluate(() => !!window.__ice?.ready).catch(() => false)), 300)))]);

  async function flat() {
    const check = checker('flat'), { ctx, page, errors } = await open('');
    if (!await ready(page)) { check(`the ice opens${first(errors)}`, false); return ctx.close(); }
    const st = await page.evaluate(() => { __ice.pause(); return { errs: __ice.errors, parts: Object.keys(__ice.parts), s: __ice.move.state(), v: __ice.lookState().v }; });
    check(`the ice opens with all its parts${first(st.errs)}`, !st.errs.length && PARTS.every(p => st.parts.includes(p)));
    check('you start seated in the low sun, facing down the lake', Math.hypot(st.s.x, st.s.z) < 0.01 && Math.abs(st.s.eye[1] - 1.2) < 0.03 && Math.abs(st.s.yaw) < 0.01 && st.v === 0);

    const lake = await page.evaluate(() => { const W = __ice, F = W.field, T = W.THREE, out = { off: 0, bare: 0 }; out.seat = F.groundHeight(0, 0); out.behind = F.shore(0, 16); out.ahead = F.shore(0, -140); out.sauna = F.shore(F.SAUNA.x, F.SAUNA.z); let far = 0; for (let a = 0; a < 6.28; a += 0.02) for (let r = 1; r < F.WALK_R; r += 0.5) { const x = Math.sin(a) * r, z = Math.cos(a) * r; if (F.shore(x, z) < 0 && F.groundHeight(x, z) !== 0) out.off++; far = Math.max(far, F.groundHeight(x, z)); } out.far = far; out.hole = F.SOLIDS.some(q => q.x === F.HOLE.x && q.r > F.HOLE.w);
      const ray = new T.Raycaster(); let gap = 0; for (let i = 0; i < 60; i++) { const a = i * 2.4, r = 14 + i * 0.9, x = Math.sin(a) * r, z = Math.cos(a) * r; if (F.shore(x, z) < 2) continue; ray.set(new T.Vector3(x, 60, z), new T.Vector3(0, -1, 0)); const h = ray.intersectObject(W.parts.land.mesh)[0]; gap = Math.max(gap, h ? Math.abs(h.point.y - F.groundHeight(x, z)) : 9); } out.gap = gap; return out; });
    check(`you sit on the ice, level with your floor, a shore behind you (${lake.behind.toFixed(1)} m in) and ice ahead (${lake.ahead.toFixed(0)})`, lake.seat === 0 && lake.off === 0 && lake.behind > 0 && lake.ahead < -30);
    check(`the sauna stands on land (${lake.sauna.toFixed(1)} m in), nobody can step in the hole, and the snow you see is where your feet are (${(lake.gap * 100).toFixed(1)} cm at most)`, lake.sauna > 2 && lake.hole && lake.gap < 0.12);
    const wind = await page.evaluate(async () => { const F = __ice.field; F.uTime.value = 1000; for (const g of F.GUSTS) g.x = -1000; const calm = F.gustAt(0, 0, 1000); F.blow(1, 6); const at = (x, z) => { for (let s = 0; s < 40; s += 0.1) if (F.gustAt(x, z, 1000 + s) > 0.6) return s; return 99; }; return { calm, left: at(-40, -20), here: at(0, 0), right: at(40, 20), after: F.gustAt(0, 0, 1060) }; });
    check(`a gust comes from the left and passes (${wind.left.toFixed(1)}, ${wind.here.toFixed(1)}, ${wind.right.toFixed(1)} s), and between them it is still (${wind.calm.toFixed(2)}, ${wind.after.toFixed(2)})`, wind.left < wind.here - 2 && wind.here < wind.right - 2 && wind.calm < 0.2 && wind.after < 0.2);

    // a stone: where it goes, how often it strikes, and that it stops
    const cast = await page.evaluate(() => { const W = __ice, T = W.THREE, A = W.parts.aloft, F = W.field, heard = [], ray = { origin: new T.Vector3(0, 1.2, 0), direction: new T.Vector3(0.12, -0.05, -1).normalize() }, p = A.stones.throw(ray, (at, k, thud) => heard.push([Math.hypot(at.x, at.z), k, thud])); let under = 0; for (let i = 0; i < 900 && p.live; i++) { A.stones.update(0.05); under = Math.min(under, p.o.position.y); } return { n: heard.length, falling: heard.every((h, i) => !i || h[1] <= heard[i - 1][1] + 1e-6), out: heard.every((h, i) => !i || h[0] > heard[i - 1][0]), live: p.live, at: Math.hypot(p.o.position.x, p.o.position.z), under, tap: !!F.sight(ray), near: !!F.sight({ origin: ray.origin, direction: new T.Vector3(0, -0.6, -1).normalize() }), sky: !!F.sight({ origin: ray.origin, direction: new T.Vector3(0, 0.6, -1).normalize() }) }; });
    check(`a stone skips (${cast.n} times, each softer and farther), slides, and stops (${cast.at.toFixed(0)} m out)`, cast.n >= 4 && cast.falling && cast.out && !cast.live && cast.at > 15 && cast.under >= 0);
    check('far ice is for stones, the ice by you is for stepping on', cast.tap && !cast.near && !cast.sky);
    await page.evaluate(() => { __ice.move.sit(); __go(2); __ice.move.face(0.05, -0.06); __go(1); for (const p of __ice.parts.aloft.stones.pool) p.o.visible = false; }); await page.mouse.click(320, 180);
    check('a click on the far ice throws one', await page.evaluate(() => __ice.parts.aloft.stones.pool.some(p => p.o.visible)));
    check('and it can be heard', await page.waitForFunction(() => __ice.parts.sound.state === 'running', null, { timeout: 5000 }).then(() => true, () => false));
    const ear = await page.evaluate(async () => { const W = __ice, F = W.field, S = W.parts.sound, wait = s => new Promise(r => setTimeout(r, s * 1000)), at = async g => { for (const q of F.GUSTS) q.x = -1000; if (g) { F.blow(1, 60); F.GUSTS.forEach(q => { if (q.x > -999) q.x -= 20; }); } for (let i = 0; i < 14; i++) { S.update(0.1); await wait(0.1); } return Math.max(...S.levels()); }; const still = await at(false), blow = await at(true), said = S.said; for (const q of F.GUSTS) q.x = -1000; S.chirp(new W.THREE.Vector3(3, 0, -30), 0.8, false); const one = S.said - said; S.sing(); return { still, blow, one, sang: S.said - said - one }; });
    check(`with no wind there is no hiss (${ear.still.toFixed(4)}), in a gust there is (${ear.blow.toFixed(3)}), a stone chirps once a strike, and the lake sings by itself (${ear.sang})`, ear.still < 0.002 && ear.blow > 0.01 && ear.one === 1 && ear.sang >= 1);

    const cost = await page.evaluate(() => { const W = __ice; let calls = 0, tris = 0; for (const v of [0, 1]) { W.look(v); for (const yaw of [0, 1.57, 3.14, -1.57]) { W.view(0, 1.2, 0, yaw, 0, 95); W.step(1 / 60, 2); const i = W.info(); calls = Math.max(calls, i.calls); tris = Math.max(tris, i.tris); } } let lights = 0; W.scene.traverse(o => { if (o.isLight) lights++; }); W.look(0); return { calls, tris, lights }; });
    check(`${cost.calls} draw calls (${CALLS} allowed), ${Math.round(cost.tris / 1000)}k triangles (${TRIS / 1000}k allowed), ${cost.lights} lights`, cost.calls <= CALLS && cost.tris <= TRIS && !cost.lights);
    const door = await page.evaluate(() => { const c = __ice.cards[0], F = __ice.field; return { cove: document.getElementById('cove').href, hub: document.querySelector('.arcade-home')?.href, at: Math.hypot(c.getWorldPosition(new __ice.THREE.Vector3()).x, c.getWorldPosition(new __ice.THREE.Vector3()).z), up: c.getWorldPosition(new __ice.THREE.Vector3()).y }; });
    check('there is a way back to the cove, and one to the arcade', door.cove === base.replace('ice/', '') && door.hub === base.replace('toko-trip/ice/', ''));
    check(`and a postcard of the cove at hand height (${door.at.toFixed(2)} m away)`, door.at < 1.3 && door.up > 0.5 && door.up < 0.95);
    check(`no page errors${first(errors)}`, !errors.length);
    // the card is a door: point at it and go
    await page.evaluate(() => { const W = __ice, c = W.cards[0].getWorldPosition(new W.THREE.Vector3()); W.move.sit(); __go(2); const e = W.camera.position; W.move.face(Math.atan2(-(c.x - e.x), -(c.z - e.z)), Math.atan2(c.y - e.y, Math.hypot(c.x - e.x, c.z - e.z))); __go(3); });
    await page.route('**/toko-trip/', r => r.fulfill({ status: 200, contentType: 'text/html', body: '<title>cove</title>' }));
    await page.mouse.click(320, 180); check('a click on it takes you there', await page.waitForURL(base.replace('ice/', ''), { timeout: 20000 }).then(() => true, () => false));
    await ctx.close();
  }
  async function looks() {
    const check = checker('looks'), { ctx, page, errors } = await open('');
    if (!await ready(page)) { check(`it opens${first(errors)}`, false); return ctx.close(); }
    await page.evaluate(() => __ice.pause());
    const pic = await page.evaluate(async () => { const W = __ice, out = {}, F = W.field; for (const g of F.GUSTS) g.x = -1000; F.auroraAt; W.look(0); W.view(0, 1.2, 0, 0, 0.0, 80); out.day = await __shot(); W.look(1); out.night = await __shot(); W.look(0.5); out.mid = await __shot();
      const green = async () => { const c = document.createElement('canvas'); c.width = 96; c.height = 54; await __shot(); const g = c.getContext('2d'); W.step(1 / 60, 1); g.drawImage(W.renderer.domElement, 0, 0, 96, 54); const d = g.getImageData(0, 0, 96, 54).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 1] > d[i] + 22 && d[i + 1] > d[i + 2] + 8) n++; return n; };
      W.view(0, 1.2, 0, -0.35, 0.45, 90); W.look(1); out.up = await green(); W.look(0); out.upDay = await green(); W.look(1); W.view(2.2, 1.2, -1.5, -0.2, -0.55, 80); out.down = await green(); W.look(1); const s = F.SAUNA; W.view(-6.5, 1.6, -5.5, 0.98, 0.0, 40); out.window = await __shot(); W.look(0); return out; });
    check(`the low sun is a picture (mean ${pic.day.mean.toFixed(0)}, spread ${pic.day.dev.toFixed(0)})`, pic.day.mean > 60 && pic.day.dev > 22);
    check(`night is much darker (mean ${pic.night.mean.toFixed(0)}), and not black`, pic.night.mean < pic.day.mean * 0.55 && pic.night.mean > 5);
    check(`half way is not a hole (mean ${pic.mid.mean.toFixed(0)})`, pic.mid.mean > 15);
    check(`the lights are in the sky at night (${pic.up} of 5184), not by day (${pic.upDay}), and in the ice under it (${pic.down})`, pic.up > 250 && pic.upDay === 0 && pic.down > 20);
    check(`no page errors${first(errors)}`, !errors.length); await ctx.close();
  }
  async function phone() {
    const check = checker('phone'), { ctx, page, errors } = await open('?look=night', { reducedMotion: 'reduce', viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true });
    if (!await ready(page)) { check(`it opens${first(errors)}`, false); return ctx.close(); }
    const r = await page.evaluate(() => { __ice.pause(); const b = [...document.querySelectorAll('#chrome a, #chrome button.t')].map(e => e.getBoundingClientRect()); return { v: __ice.lookState().v, wind: __ice.field.uWind.value, wide: document.documentElement.scrollWidth, small: Math.min(...b.map(q => q.height)), out: b.some(q => q.right > 391 || q.left < 0) }; });
    check('?look=night starts under the lights', r.v === 1); check('asked for less motion, the wind drops', r.wind < 0.5);
    check(`it fits a phone (${r.wide} wide, buttons ${r.small} high)`, r.wide <= 390 && r.small >= 44 && !r.out); check(`no page errors${first(errors)}`, !errors.length); await ctx.close();
  }
  async function headset() {
    const check = checker('headset'), { ctx, page, errors } = await open('', { userAgent: QUEST, viewport: { width: 480, height: 270 } }, async p => { await p.addInitScript({ path: path.join(__dirname, 'vendor', 'iwer.min.js') }); await p.addInitScript(() => { const d = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true, polyfillLayers: true }); window.__xrd = d; d.stereoEnabled = true; d.position.set(0.7, 1.18, 0.4); d.quaternion.set(0, Math.sin(0.55), 0, Math.cos(0.55)); }); });
    if (!await ready(page)) { check(`it opens${first(errors)}`, false); return ctx.close(); }
    const q = await page.evaluate(() => { const W = __ice; W.pause(); let most = 0; for (const yaw of [0, 3.14]) { W.view(0, 1.2, 0, yaw, 0, 100); W.step(1 / 60, 2); most = Math.max(most, W.info().tris); } W.move.sit(); W.step(0.05, 20); W.pause(false); document.documentElement.classList.remove('bare'); W.renderer.backend.state.currentDrawbuffers = new Map(); return { most, tier: W.field.TIER.name }; });
    check(`on a Quest it draws ${Math.round(q.most / 1000)}k triangles an eye (${QUEST_TRIS / 1000}k allowed)`, q.tier === 'quest' && q.most <= QUEST_TRIS);
    await page.waitForFunction(() => /ENTER VR/.test(document.querySelector('#XRButton')?.textContent || ''), null, { timeout: 10000 }).catch(() => {}); await page.evaluate(() => document.querySelector('#XRButton')?.click());
    check('ENTER VR presents', await page.waitForFunction(() => __ice.renderer.xr.isPresenting, null, { timeout: 30000 }).then(() => true, () => false));
    check('and puts you in the seat, facing down the lake', await page.waitForFunction(() => { const s = __ice.move.state(); return s.sat && s.veil === 0 && Math.hypot(s.head[0], s.head[2]) < 0.05 && Math.abs(s.gaze) < 0.05; }, null, { timeout: 40000 }).then(() => true, () => false));
    // point the right hand at a thing in the world; the seat offset is undone by hand
    const point = to => page.evaluate(to => { const W = __ice, R = __xrd.controllers.right, s = W.move.state().xr, T = W.THREE, real = p => new T.Vector3(p[0] - s.x, p[1] - s.y, p[2] - s.z).applyAxisAngle(new T.Vector3(0, 1, 0), -s.yaw), from = real([0.2, 0.95, -0.15]), at = real(to === 'card' ? W.cards[0].getWorldPosition(new W.THREE.Vector3()).toArray() : to), m = new T.Matrix4().lookAt(from, at, new T.Vector3(0, 1, 0)), k = new T.Quaternion().setFromRotationMatrix(m); R.position.set(from.x, from.y, from.z); R.quaternion.set(k.x, k.y, k.z, k.w); }, to);
    const pull = async () => { await page.evaluate(() => __xrd.controllers.right.updateButtonValue('trigger', 1)); await page.waitForFunction(f => __ice.renderer.info.frame > f + 2, await page.evaluate(() => __ice.renderer.info.frame), { timeout: 20000 }).catch(() => {}); };
    const frames = async n => page.waitForFunction(f => __ice.renderer.info.frame > f, await page.evaluate(n => __ice.renderer.info.frame + n, n), { timeout: 20000 }).catch(() => {});
    await point([3, 0, -30]); await frames(2); await pull(); await page.evaluate(() => __xrd.controllers.right.updateButtonValue('trigger', 0));
    const threw = await page.waitForFunction(() => __ice.parts.aloft.stones.pool.some(p => p.o.visible), null, { timeout: 15000 }).then(() => true, () => false), near = await page.evaluate(() => { const s = __ice.move.state(); return Math.hypot(s.head[0], s.head[2]); });
    check(`the trigger, pointed at the far ice, throws a stone, and leaves you where you sit (${near.toFixed(2)} m)`, near < 0.1 && threw);
    await point('card'); await frames(2); await pull();
    check('pointed at the postcard, it lights up', await page.evaluate(() => !!__ice.move.hit.card && __ice.cards[0].userData.tone.value > 0.9));
    await page.route('**/toko-trip/', r => r.fulfill({ status: 200, contentType: 'text/html', body: '<title>cove</title>' })); await page.evaluate(() => { __ice.renderer.xr.getSession().addEventListener('end', () => sessionStorage.setItem('ended', '1')); __xrd.controllers.right.updateButtonValue('trigger', 0); });
    const gone = await page.waitForURL(base.replace('ice/', ''), { timeout: 25000 }).then(() => true, () => false);
    check('and letting go takes you back to the cove, out of the session first', gone && await page.evaluate(() => sessionStorage.getItem('ended') === '1')); check(`nothing thrown in there${first(errors)}`, !errors.length); await ctx.close();
  }
  const t0 = Date.now(), all = { flat, looks, phone, headset }, want = (process.argv[3] || Object.keys(all).join()).split(',');
  await Promise.all(want.map(n => all[n]().catch(e => checker(n + ' stopped')(String(e.message || e).slice(0, 300), false))));
  await browser.close(); server.close(); for (const k in report) for (const l of report[k]) console.log(l);
  const g = checker('files'); g(`every file asked for is there${[...lost].length ? ' — ' + [...lost].slice(0, 4) : ''}`, ![...lost].length); console.log(report.files[0]);
  console.log(fail ? `\n${fail} failed, ${pass} passed` : `\nall ${pass} checks passed`, `(${((Date.now() - t0) / 1000).toFixed(0)} s)`); process.exit(fail ? 1 : 0);
})();
