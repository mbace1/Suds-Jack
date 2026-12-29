// Toko Trip — the ridge's gate.
//
//   node toko-trip/test/ridge.cjs [siteRoot] [flat,looks,phone,headset]
//
// Driven off `window.__ridge` state, never the wall clock. The frame it shares
// with the wood (place/) has most of its checks in wood.cjs; these are the
// ridge's own: the edge you cannot walk off, the one wind that everything here
// listens to, the cloud, what flies, and the door home.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const QUEST = 'Mozilla/5.0 (X11; Linux x86_64; Quest 3) AppleWebKit/537.36 (KHTML, like Gecko) OculusBrowser/154.0 Chrome/154.0 VR Safari/537.36';
const PARTS = ['sky', 'land', 'near', 'green', 'aloft', 'sound'], CALLS = 30, TRIS = 460000, QUEST_TRIS = 240000;
let pass = 0, fail = 0; const report = {};
const checker = name => { const out = report[name] = []; return (label, ok) => { out.push(`${ok ? 'PASS' : 'FAIL'}  ${name}: ${label}`); ok ? pass++ : fail++; }; };
(async () => {
  const lost = new Set();
  const server = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { lost.add(p); r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
  const base = `http://127.0.0.1:${server.address().port}/toko-trip/ridge/`, first = e => e.length ? ` — ${e.length}: ${e[0].slice(0, 200)}` : '';
  const browser = require('./clock.cjs')(await chromium.launch({ args: ['--ignore-gpu-blocklist'] }));
  const helpers = () => {
    // what is on the canvas after a real frame: three refreshes its shared numbers once per browser frame
    window.__shot = async () => { const W = window.__ridge, raf = () => new Promise(r => requestAnimationFrame(r)), c = document.createElement('canvas'); c.width = 96; c.height = 54; const g = c.getContext('2d'); W.step(1 / 60, 1); await raf(); W.step(1 / 60, 1); await raf(); W.step(1 / 60, 1); g.drawImage(W.renderer.domElement, 0, 0, 96, 54);
      const d = g.getImageData(0, 0, 96, 54).data, at = (x, y) => [0, 1, 2].map(i => d[(y * 96 + x) * 4 + i]); let s = 0, s2 = 0, blue = 0; const n = d.length / 4; for (let i = 0; i < d.length; i += 4) { const v = (d[i] + d[i + 1] + d[i + 2]) / 3; s += v; s2 += v * v; if (d[i + 2] > 90 && d[i + 2] > d[i] * 1.5) blue++; }
      // points of light: bluer than the ring of pixels around them, however lit the rest is
      // counted at full size, because shrinking the picture averages a pinprick away
      const e = document.createElement('canvas'), w = e.width = 640, h = e.height = 360, q = e.getContext('2d'); q.drawImage(W.renderer.domElement, 0, 0, w, h); const f = q.getImageData(0, 0, w, h).data; let points = 0;
      for (let y = 3; y < h - 3; y++) for (let x = 3; x < w - 3; x++) { const B = (i, j) => f[((y + j) * w + x + i) * 4 + 2]; let ring = 0; for (const [i, j] of [[3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, 2], [2, -2], [-2, -2]]) ring += B(i, j) / 8; if (B(0, 0) > ring + 70) points++; }
      return { points, mean: s / n, dev: Math.sqrt(Math.max(0, s2 / n - (s / n) ** 2)), blue, mid: at(48, 27) }; };
    window.__go = (secs, dt = 0.05) => { for (let i = 0; i < Math.round(secs / dt); i++) window.__ridge.move.update(dt, null); };
  };
  const open = async (query, opts = {}, before) => { const ctx = await browser.newContext({ viewport: { width: 640, height: 360 }, ...opts }), page = await ctx.newPage(), errors = []; page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error' || (m.type() === 'warning' && /shader|THREE|program/i.test(m.text()))) errors.push(m.text()); }); await page.addInitScript(helpers); if (before) await before(page); await page.goto(base + query, { waitUntil: 'commit' }); return { ctx, page, errors }; };
  const ready = page => Promise.race([page.waitForFunction(() => window.__ridge?.ready, null, { timeout: 60000 }).then(() => true, () => false), new Promise(done => page.once('pageerror', () => setTimeout(() => done(page.evaluate(() => !!window.__ridge?.ready).catch(() => false)), 300)))]);

  async function flat() {
    const check = checker('flat'), { ctx, page, errors } = await open('');
    if (!await ready(page)) { check(`the cave opens${first(errors)}`, false); return ctx.close(); }
    const st = await page.evaluate(() => { __ridge.pause(); return { errs: __ridge.errors, parts: Object.keys(__ridge.parts), s: __ridge.move.state(), v: __ridge.lookState().v }; });
    check(`the ridge opens with all its parts${first(st.errs)}`, !st.errs.length && PARTS.every(p => st.parts.includes(p)));
    check('you start seated at dawn, facing the cloud', Math.hypot(st.s.x, st.s.z) < 0.01 && Math.abs(st.s.eye[1] - 1.2) < 0.03 && Math.abs(st.s.yaw) < 0.01 && st.v === 0);

    const place = await page.evaluate(() => { const F = __ridge.field, M = __ridge.move, k = M.keys, out = {};
      out.floor = Math.abs(F.groundHeight(0, 0)); out.says = [M.canStand(0, 1), M.canStand(0, F.RAIL.z - 0.3), M.canStand(F.PINE.x, F.PINE.z), M.canStand(F.TABLE.x, F.TABLE.z), M.canStand(0, 14)];
      out.low = 9; out.far = 0; out.over = 0; for (let i = 0; i < 16; i++) { M.hold(0, 1.2, 0); M.face(i / 16 * 6.283, 0); k.KeyW = true; for (let j = 0; j < 100; j++) { __go(0.1, 0.1); const f = M.foot; out.low = Math.min(out.low, F.land(f.x, f.z)); out.far = Math.max(out.far, Math.hypot(f.x, f.z)); if (f.z < F.RAIL.z) out.over++; } k.KeyW = false; }
      // nothing of the net may come up through the boards, and the boards reach their own edges
      out.poke = 0; for (let x = F.DECK.x0; x <= F.DECK.x1; x += 0.1) for (let z = F.DECK.z0; z <= F.DECK.z1; z += 0.1) if (F.land(x, z) > -0.03) out.poke++;
      const drop = []; for (const d of [6, 12, 20, 30]) drop.push(F.land(0, -d)); out.drop = drop; out.sea = F.SEA; return out; });
    check(`the real floor is the deck (${place.floor.toFixed(3)} m), and no grass comes up through it (${place.poke})`, place.floor < 0.01 && !place.poke);
    check(`in front it falls away to a sea of cloud ${-place.sea} m down (${place.drop.map(v => v.toFixed(0))})`, place.drop[3] < -15 && place.sea < -25);
    check(`you can stand on the deck, not through the rail, the pine or the table (${place.says})`, place.says.join() === 'true,false,false,false,false');
    check(`walking any way for ten seconds never goes over the edge (lowest ground ${place.low.toFixed(1)} m, ${place.far.toFixed(1)} m out, ${place.over} past the rail)`, !place.over && place.low > -3 && place.far < 10);

    const green = await page.evaluate(() => { const F = __ridge.field, M = __ridge.move, p = __ridge.parts.green.bushes.geometry.attributes.position; let deck = 0, view = 0; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (x > F.DECK.x0 && x < F.DECK.x1 && z > F.DECK.z0 && z < F.DECK.z1 && y > 0) deck++; if (z < F.RAIL.z && Math.abs(x) < -z && y > 1.2 + (F.RAIL.y - 1.2) * z / F.RAIL.z) view++; } return { n: F.BUSHES.length, deck, view, through: F.BUSHES.filter(b => M.canStand(b.x, b.z)).length }; });
    check(`${green.n} bushes round the deck: none grows through it (${green.deck}), none hides the cloud over the rail (${green.view}), none can be walked through (${green.through})`, green.n >= 12 && !green.deck && !green.view && !green.through);

    // one wind: a gust is a thing that travels, and the shader and the sound are told the same thing
    const wind = await page.evaluate(() => { const F = __ridge.field, W = F.WIND, was = F.uTime.value, A = [], B = []; for (let s = 0; s < 240; s += 0.25) { F.uTime.value = 5000 + s; F.windUpdate(5000 + s); A.push(F.gustAt(-W.x * 20, -W.z * 20)); B.push(F.gustAt(0, 0)); }
      const mean = a => a.reduce((p, c) => p + c, 0) / a.length, ma = mean(A), mb = mean(B); let best = -1, lead = 0; for (let L = -40; L <= 40; L++) { let c = 0; for (let i = 40; i < A.length - 40; i++) c += (A[i] - ma) * (B[i + L] - mb); if (c > best) { best = c; lead = L * 0.25; } } F.uTime.value = was; for (const q of F.GUSTS) q.x = -1000; F.windUpdate(1e4); for (const q of F.GUSTS) q.x = -1000;
      return { calm: Math.min(...B), full: Math.max(...B), still: B.filter(g => g < 0.35).length / B.length, lead }; });
    check(`the wind comes and goes (${wind.calm.toFixed(2)} to ${wind.full.toFixed(2)}, still ${Math.round(wind.still * 100)}% of the time)`, wind.calm < 0.25 && wind.full > 0.6 && wind.full <= 1.6 && wind.still > 0.25);
    check(`and it travels: a gust twenty metres upwind reaches you ${wind.lead} s later`, wind.lead > 0.5 && wind.lead < 10);

    const fleet = await page.evaluate(() => { const W = __ridge, F = W.field, A = W.parts.aloft; let hit = 0, over = 0, dip = 0, near = 1e9; for (const c of A.fleet) { let up = 0, down = 0; const k0 = c.k; for (let s = 0; s < 60; s++) { c.k = s / 60; const u = (s / 60 - 0.5) * 2 * c.span, x = c.x + F.WIND.x * u, z = c.z + F.WIND.z * u, y = F.SEA - 22 + (c.top - F.SEA + 22) * Math.pow(Math.sin(Math.PI * c.k), 0.75); if (y - 14 > F.SEA && F.land(x, z) > y - 13.5) hit++; up = Math.max(up, y); down = Math.min(down, y); near = Math.min(near, Math.hypot(x, z)); } c.k = k0; if (up > 5) over++; if (down < F.SEA - 15) dip++; } return { n: A.fleet.length, hit, over, dip, near }; });
    check(`${fleet.n} balloons rise out of the cloud and sink back into it, none through a mountain (${fleet.hit}), the closest ${fleet.near.toFixed(0)} m off`, fleet.n >= 5 && !fleet.hit && fleet.over === fleet.n && fleet.dip === fleet.n && fleet.near > 25);

    const paper = await page.evaluate(() => { const W = __ridge, F = W.field, T = W.THREE, A = W.parts.aloft, out = []; for (let i = 0; i < 5; i++) { W.move.sit(); const p = A.throwGlider({ origin: new T.Vector3(0, 1.2, 0), direction: new T.Vector3((i - 2) * 0.16, 0.12, -1).normalize() }); let secs = 0, top = -99; for (; secs < 150 && p.live; secs += 0.1) { A.update(0.1, 0); top = Math.max(top, p.x.y); if (!isFinite(p.x.y)) return { bad: true }; } out.push({ secs: Math.round(secs), z: Math.round(p.x.z), y: Math.round(p.x.y), top: +top.toFixed(1), rest: p.rest > 0 || p.x.y > F.SEA + 2 }); } return { out, live: A.pool.filter(p => p.live).length }; });
    check(`a paper glider flies out over the drop and down into the cloud (${paper.bad ? 'lost' : paper.out.map(p => `${p.secs} s to ${-p.z} m`).join(', ')})`, !paper.bad && !paper.live && paper.out.filter(p => p.secs > 7 && p.z < -12).length >= 3);
    await page.evaluate(() => { __ridge.move.sit(); __go(2); __ridge.move.face(0, 0.1); __go(1); }); await page.mouse.click(320, 150);
    check('a click on the air lets one go', await page.evaluate(() => __ridge.parts.aloft.pool.some(p => p.live)));
    check('and it can be heard', await page.waitForFunction(() => __ridge.parts.sound.state === 'running', null, { timeout: 5000 }).then(() => true, () => false));

    const cost = await page.evaluate(() => { const W = __ridge; let calls = 0, tris = 0; for (const v of [0, 1]) { W.look(v); for (const yaw of [0, 1.57, 3.14, -1.57]) { W.view(0, 1.2, 0, yaw, 0, 95); W.step(1 / 60, 2); const i = W.info(); calls = Math.max(calls, i.calls); tris = Math.max(tris, i.tris); } } let lights = 0; W.scene.traverse(o => { if (o.isLight) lights++; }); return { calls, tris, lights }; });
    check(`${cost.calls} draw calls (${CALLS} allowed), ${Math.round(cost.tris / 1000)}k triangles (${TRIS / 1000}k allowed), ${cost.lights} lights`, cost.calls <= CALLS && cost.tris <= TRIS && !cost.lights);
    const door = await page.evaluate(() => { const c = __ridge.cards[0], F = __ridge.field; return { cove: document.getElementById('cove').href, hub: document.querySelector('.arcade-home')?.href, at: Math.hypot(c.getWorldPosition(new __ridge.THREE.Vector3()).x, c.getWorldPosition(new __ridge.THREE.Vector3()).z), up: c.getWorldPosition(new __ridge.THREE.Vector3()).y - F.groundHeight(c.position.x, c.position.z) }; });
    check('there is a way back to the cove, and one to the arcade', door.cove === base.replace('ridge/', '') && door.hub === base.replace('toko-trip/ridge/', ''));
    check(`and a postcard of the cove at hand height (${door.at.toFixed(2)} m away)`, door.at < 1.3 && door.up > 0.5 && door.up < 0.95);
    check(`no page errors${first(errors)}`, !errors.length);
    // the card is a door: point at it and go
    await page.evaluate(() => { const W = __ridge, c = W.cards[0].getWorldPosition(new W.THREE.Vector3()); W.move.sit(); __go(2); const e = W.camera.position; W.move.face(Math.atan2(-(c.x - e.x), -(c.z - e.z)), Math.atan2(c.y - e.y, Math.hypot(c.x - e.x, c.z - e.z))); __go(3); });
    await page.route('**/toko-trip/', r => r.fulfill({ status: 200, contentType: 'text/html', body: '<title>cove</title>' }));
    await page.mouse.click(320, 180); check('a click on it takes you there', await page.waitForURL(base.replace('ridge/', ''), { timeout: 8000 }).then(() => true, () => false));
    await ctx.close();
  }
  async function looks() {
    const check = checker('looks'), { ctx, page, errors } = await open('');
    if (!await ready(page)) { check(`it opens${first(errors)}`, false); return ctx.close(); }
    await page.evaluate(() => __ridge.pause());
    const pic = await page.evaluate(async () => { const W = __ridge, out = {}, F = W.field; W.look(0); W.view(0, 1.2, 0, 0, 0.05, 80); out.dawn = await __shot(); W.look(1); out.night = await __shot(); W.look(0.5); out.mid = await __shot(); W.look(0); W.view(0, 1.4, -1, 0.12, -0.12, 38); out.sea = await __shot();
      // looking straight down over the rail: ground or cloud, never the hole in the middle of the net
      W.view(2.6, 1.5, 1.2, 0, -1.4, 60); out.edge = await __shot(); return out; });
    check(`dawn is a picture (mean ${pic.dawn.mean.toFixed(0)}, spread ${pic.dawn.dev.toFixed(0)})`, pic.dawn.mean > 70 && pic.dawn.dev > 30);
    check(`night is much darker, with stars and lit places (mean ${pic.night.mean.toFixed(0)}, ${pic.night.points} points)`, pic.night.mean < pic.dawn.mean * 0.45 && pic.night.mean > 5 && pic.night.points > 12);
    check(`half way is not a hole (mean ${pic.mid.mean.toFixed(0)})`, pic.mid.mean > 15);
    check(`the cloud has light and shade in it, and is not burnt white (mean ${pic.sea.mean.toFixed(0)}, spread ${pic.sea.dev.toFixed(0)})`, pic.sea.dev > 14 && pic.sea.mean < 225);

    check(`no page errors${first(errors)}`, !errors.length); await ctx.close();
  }
  async function phone() {
    const check = checker('phone'), { ctx, page, errors } = await open('?look=night', { reducedMotion: 'reduce', viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true });
    if (!await ready(page)) { check(`it opens${first(errors)}`, false); return ctx.close(); }
    const r = await page.evaluate(() => { __ridge.pause(); const b = [...document.querySelectorAll('#chrome a, #chrome button.t')].map(e => e.getBoundingClientRect()); return { v: __ridge.lookState().v, wind: __ridge.field.uWind.value, wide: document.documentElement.scrollWidth, small: Math.min(...b.map(q => q.height)), out: b.some(q => q.right > 391 || q.left < 0) }; });
    check('?look=night starts under the stars', r.v === 1); check('asked for less motion, the wind drops', r.wind < 0.5);
    check(`it fits a phone (${r.wide} wide, buttons ${r.small} high)`, r.wide <= 390 && r.small >= 44 && !r.out); check(`no page errors${first(errors)}`, !errors.length); await ctx.close();
  }
  async function headset() {
    const check = checker('headset'), { ctx, page, errors } = await open('', { userAgent: QUEST, viewport: { width: 480, height: 270 } }, async p => { await p.addInitScript({ path: path.join(__dirname, 'vendor', 'iwer.min.js') }); await p.addInitScript(() => { const d = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true, polyfillLayers: true }); window.__xrd = d; d.stereoEnabled = true; d.position.set(0.7, 1.18, 0.4); d.quaternion.set(0, Math.sin(0.55), 0, Math.cos(0.55)); }); });
    if (!await ready(page)) { check(`it opens${first(errors)}`, false); return ctx.close(); }
    const q = await page.evaluate(() => { const W = __ridge; W.pause(); let most = 0; for (const yaw of [0, 3.14]) { W.view(0, 1.2, 0, yaw, 0, 100); W.step(1 / 60, 2); most = Math.max(most, W.info().tris); } W.move.sit(); W.step(0.05, 20); W.pause(false); document.documentElement.classList.remove('bare'); W.renderer.backend.state.currentDrawbuffers = new Map(); return { most, tier: W.field.TIER.name }; });
    check(`on a Quest it draws ${Math.round(q.most / 1000)}k triangles an eye (${QUEST_TRIS / 1000}k allowed)`, q.tier === 'quest' && q.most <= QUEST_TRIS);
    await page.waitForFunction(() => /ENTER VR/.test(document.querySelector('#XRButton')?.textContent || ''), null, { timeout: 10000 }).catch(() => {}); await page.evaluate(() => document.querySelector('#XRButton')?.click());
    check('ENTER VR presents', await page.waitForFunction(() => __ridge.renderer.xr.isPresenting, null, { timeout: 30000 }).then(() => true, () => false));
    check('and puts you in the seat, facing the cloud', await page.waitForFunction(() => { const s = __ridge.move.state(); return s.sat && s.veil === 0 && Math.hypot(s.head[0], s.head[2]) < 0.05 && Math.abs(s.gaze) < 0.05; }, null, { timeout: 40000 }).then(() => true, () => false));
    // point the right hand at a thing in the world; the seat offset is undone by hand
    const point = to => page.evaluate(to => { const W = __ridge, R = __xrd.controllers.right, s = W.move.state().xr, T = W.THREE, real = p => new T.Vector3(p[0] - s.x, p[1] - s.y, p[2] - s.z).applyAxisAngle(new T.Vector3(0, 1, 0), -s.yaw), from = real([0.2, 0.95, -0.15]), at = real(to === 'card' ? W.cards[0].getWorldPosition(new W.THREE.Vector3()).toArray() : to), m = new T.Matrix4().lookAt(from, at, new T.Vector3(0, 1, 0)), k = new T.Quaternion().setFromRotationMatrix(m); R.position.set(from.x, from.y, from.z); R.quaternion.set(k.x, k.y, k.z, k.w); }, to);
    const pull = async () => { await page.evaluate(() => __xrd.controllers.right.updateButtonValue('trigger', 1)); await page.waitForFunction(f => __ridge.renderer.info.frame > f + 2, await page.evaluate(() => __ridge.renderer.info.frame), { timeout: 20000 }).catch(() => {}); };
    const frames = async n => page.waitForFunction(f => __ridge.renderer.info.frame > f, await page.evaluate(n => __ridge.renderer.info.frame + n, n), { timeout: 20000 }).catch(() => {});
    await point([0, 2.4, -12]); await frames(2); await pull(); await page.evaluate(() => __xrd.controllers.right.updateButtonValue('trigger', 0));
    check('the trigger, pointed at the air, throws a glider', await page.waitForFunction(() => __ridge.parts.aloft.pool.some(p => p.live), null, { timeout: 15000 }).then(() => true, () => false));
    await point('card'); await frames(2); await pull();
    check('pointed at the postcard, it lights up', await page.evaluate(() => !!__ridge.move.hit.card && __ridge.cards[0].userData.tone.value > 0.9));
    await page.route('**/toko-trip/', r => r.fulfill({ status: 200, contentType: 'text/html', body: '<title>cove</title>' })); await page.evaluate(() => { __ridge.renderer.xr.getSession().addEventListener('end', () => sessionStorage.setItem('ended', '1')); __xrd.controllers.right.updateButtonValue('trigger', 0); });
    const gone = await page.waitForURL(base.replace('ridge/', ''), { timeout: 25000 }).then(() => true, () => false);
    check('and letting go takes you back to the cove, out of the session first', gone && await page.evaluate(() => sessionStorage.getItem('ended') === '1')); check(`nothing thrown in there${first(errors)}`, !errors.length); await ctx.close();
  }
  const t0 = Date.now(), all = { flat, looks, phone, headset }, want = (process.argv[3] || Object.keys(all).join()).split(',');
  await Promise.all(want.map(n => all[n]().catch(e => checker(n + ' stopped')(String(e.message || e).slice(0, 300), false))));
  await browser.close(); server.close(); for (const k in report) for (const l of report[k]) console.log(l);
  const g = checker('files'); g(`every file asked for is there${[...lost].length ? ' — ' + [...lost].slice(0, 4) : ''}`, ![...lost].length); console.log(report.files[0]);
  console.log(fail ? `\n${fail} failed, ${pass} passed` : `\nall ${pass} checks passed`, `(${((Date.now() - t0) / 1000).toFixed(0)} s)`); process.exit(fail ? 1 : 0);
})();
