// Toko Trip — the cave's gate.
//
//   node toko-trip/test/cave.cjs [siteRoot] [flat,phone,headset]
//
// Driven off `window.__cave` state, never the wall clock. The frame it shares
// with the wood (place/) has most of its checks in wood.cjs; these are the
// cave's own: the light, the water, where a foot may go, and the door home.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const QUEST = 'Mozilla/5.0 (X11; Linux x86_64; Quest 3) AppleWebKit/537.36 (KHTML, like Gecko) OculusBrowser/154.0 Chrome/154.0 VR Safari/537.36';
const PARTS = ['rock', 'water', 'life', 'lamps', 'sound'], CALLS = 30, TRIS = 420000, QUEST_TRIS = 300000;
let pass = 0, fail = 0; const report = {};
const checker = name => { const out = report[name] = []; return (label, ok) => { out.push(`${ok ? 'PASS' : 'FAIL'}  ${name}: ${label}`); ok ? pass++ : fail++; }; };
(async () => {
  const lost = new Set();
  const server = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { lost.add(p); r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
  const base = `http://127.0.0.1:${server.address().port}/toko-trip/cave/`, first = e => e.length ? ` — ${e.length}: ${e[0].slice(0, 200)}` : '';
  const browser = require('./clock.cjs')(await chromium.launch({ args: ['--ignore-gpu-blocklist'] }));
  const helpers = () => {
    // what is on the canvas after a real frame: three refreshes its shared numbers once per browser frame
    window.__shot = async () => { const W = window.__cave, raf = () => new Promise(r => requestAnimationFrame(r)), c = document.createElement('canvas'); c.width = 96; c.height = 54; const g = c.getContext('2d'); W.step(1 / 60, 1); await raf(); W.step(1 / 60, 1); await raf(); W.step(1 / 60, 1); g.drawImage(W.renderer.domElement, 0, 0, 96, 54);
      const d = g.getImageData(0, 0, 96, 54).data, at = (x, y) => [0, 1, 2].map(i => d[(y * 96 + x) * 4 + i]); let s = 0, s2 = 0, blue = 0; const n = d.length / 4; for (let i = 0; i < d.length; i += 4) { const v = (d[i] + d[i + 1] + d[i + 2]) / 3; s += v; s2 += v * v; if (d[i + 2] > 90 && d[i + 2] > d[i] * 1.5) blue++; }
      // points of light: bluer than the ring of pixels around them, however lit the rest is
      // counted at full size, because shrinking the picture averages a pinprick away
      const e = document.createElement('canvas'), w = e.width = 640, h = e.height = 360, q = e.getContext('2d'); q.drawImage(W.renderer.domElement, 0, 0, w, h); const f = q.getImageData(0, 0, w, h).data; let points = 0;
      for (let y = 3; y < h - 3; y++) for (let x = 3; x < w - 3; x++) { const B = (i, j) => f[((y + j) * w + x + i) * 4 + 2]; let ring = 0; for (const [i, j] of [[3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, 2], [2, -2], [-2, -2]]) ring += B(i, j) / 8; if (B(0, 0) > ring + 70) points++; }
      return { points, mean: s / n, dev: Math.sqrt(Math.max(0, s2 / n - (s / n) ** 2)), blue, mid: at(48, 27) }; };
    window.__go = (secs, dt = 0.05) => { for (let i = 0; i < Math.round(secs / dt); i++) window.__cave.move.update(dt, null); };
  };
  const open = async (query, opts = {}, before) => { const ctx = await browser.newContext({ viewport: { width: 640, height: 360 }, ...opts }), page = await ctx.newPage(), errors = []; page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error' || (m.type() === 'warning' && /shader|THREE|program/i.test(m.text()))) errors.push(m.text()); }); await page.addInitScript(helpers); if (before) await before(page); await page.goto(base + query, { waitUntil: 'commit' }); return { ctx, page, errors }; };
  const ready = page => Promise.race([page.waitForFunction(() => window.__cave?.ready, null, { timeout: 60000 }).then(() => true, () => false), new Promise(done => page.once('pageerror', () => setTimeout(() => done(page.evaluate(() => !!window.__cave?.ready).catch(() => false)), 300)))]);

  async function flat() {
    const check = checker('flat'), { ctx, page, errors } = await open('');
    if (!await ready(page)) { check(`the cave opens${first(errors)}`, false); return ctx.close(); }
    const st = await page.evaluate(() => { __cave.pause(); return { errs: __cave.errors, parts: Object.keys(__cave.parts), s: __cave.move.state(), v: __cave.lookState().v }; });
    check(`the cave opens with all its parts${first(st.errs)}`, !st.errs.length && PARTS.every(p => st.parts.includes(p)));
    check('you start seated at noon, facing the pool', Math.hypot(st.s.x, st.s.z) < 0.01 && Math.abs(st.s.eye[1] - 1.2) < 0.03 && Math.abs(st.s.yaw) < 0.01 && st.v === 0);

    // what the stone passes on (v40)
    const from = require('fs').readFileSync(require('path').join(__dirname, '..', 'cave', 'light', 'cave.from'), 'utf8'), now = await page.evaluate(`(${require('../tools/print.cjs')})([window.__cave.parts.rock.rock, window.__cave.parts.rock.bed])`);
    check(`the baked light was made from the rock as it stands (${now}); if not, run tools/bakecave.cjs`, now === from);
    const second = await page.evaluate(async () => { const { GRID: G } = await import(performance.getEntriesByType('resource').map(r => r.name).find(n => n.includes('/cave/js/bounce.js'))), W = __cave, B = W.bounce, half = W.THREE.DataUtils.fromHalfFloat;
      const at = (x, y, z) => { const [i, j, k] = [x, y, z].map((v, q) => Math.floor((v - G.min[q]) / G.size[q] * G.n[q])), c = ((k * G.n[1] + j) * G.n[0] + i) * 4; return [0, 1, 2, 3].map(q => half(B.data[c + q])); };
      const out = { ready: B.ready, isle: at(0.7, 1.5, -9.6), seat: at(0, 1.2, 0), left: at(-7, 0.6, -8), right: at(7, 0.6, -10), fall: at(0.6, 1.4, 4.0) }; return out; });
    check(`the day comes back off the lit rock (${second.isle[0].toFixed(4)}) more than at the seat (${second.seat[0].toFixed(4)})`, second.ready && second.isle[0] > second.seat[0] * 2 && second.seat[0] > 0);
    check('blue comes back on the left, pink on the right, and the flood by the stone waterfall', second.left[1] > second.left[2] * 2 && second.right[2] > second.right[1] * 2 && second.fall[3] > second.isle[3] * 2);

    // the electric lights: on when you arrive, worked by the box, and laid where the rock meets the water
    const el = await page.evaluate(async () => { const W = __cave, L = W.parts.lamps, F = W.field, out = { on: L.on, card: W.cards.includes(L.box) }; L.set(true); L.box.userData.go(); W.step(0.05, 40); out.off = L.level; L.box.userData.go(); let was = 0, n = 0, most = 0; for (let i = 0; i < 500; i++) { W.move.update; L.update(0.01); const v = L.now.neon; if (v > 0.2 && was <= 0.2) n++; was = v; most = Math.max(most, L.level); } out.flashes = n; out.up = most;
      const tint = async () => { await __shot(); const c = document.createElement('canvas'), w = c.width = 320, h = c.height = 180, g = c.getContext('2d'); W.step(1 / 60, 1); g.drawImage(W.renderer.domElement, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data; let a = 0, b = 0; for (let i = 0; i < d.length; i += 4) { const [R, G, B] = [d[i], d[i + 1], d[i + 2]]; if (B > 110 && B > R * 1.7 && (i / 4) % w < w / 3) a++; if (R > 110 && R > G * 1.7 && B > G * 1.15) b++; } return [a, b]; };
      W.look(1); W.view(0, 1.2, -2.6, 0, 0, 90); L.set(true); out.lit = await tint(); L.set(false); out.unlit = await tint(); L.set(true); W.look(0);
      out.worst = 0; out.dry = 0; for (const [a, b] of F.LINE.lengths) for (let i = a; i <= b; i++) { const p = F.LINE.at(i); if (!F.inside(p.x, p.y, p.z) || F.bedHeight(p.x, p.z) > F.WATER + 0.05) out.dry++; if (i > a) out.worst = Math.max(out.worst, p.distanceTo(F.LINE.at(i - 1))); } out.rock = Math.min(...F.LINE.lengths.flat().map(i => { const p = F.LINE.at(i); return Math.hypot(p.x - F.ISLE.x, p.z - F.ISLE.z); })); return out; });
    check(`the neon is on when you arrive, and the yellow box puts it out and back (${el.off.toFixed(2)}, ${el.up.toFixed(2)})`, el.on && el.card && el.off < 0.05 && el.up > 0.95);
    check(`it stutters awake without strobing (${el.flashes} times)`, el.flashes >= 2 && el.flashes <= 3);
    check(`it is blue on your left and pink on your right (${el.lit}; ${el.unlit} with it off)`, el.lit[0] > 80 && el.lit[1] > 80 && el.unlit[1] < 10 && el.lit[0] > el.unlit[0] * 3);
    check(`the line keeps to the water's edge, all in one sweep (${el.dry} points buried, longest step ${el.worst.toFixed(2)} m, ${el.rock.toFixed(1)} m clear of the rock in the middle)`, !el.dry && el.worst < 0.3 && el.rock > 3);

    const place = await page.evaluate(() => { const F = __cave.field, M = __cave.move, k = M.keys, out = {};
      out.floor = Math.abs(F.groundHeight(0, 0)); out.pool = F.groundHeight(-2.5, -6); out.roof = F.roofAt(0, 0);
      const lit = F.HOLE, d = Math.hypot(lit.x - F.SUN.x / F.SUN.y * lit.y - F.ISLE.x, lit.z - F.SUN.z / F.SUN.y * lit.y - F.ISLE.z); out.aim = d;
      out.says = [M.canStand(0, 1), M.canStand(-2.5, -6), M.canStand(F.COLUMNS[1].x, F.COLUMNS[1].z), M.canStand(0, 12), M.canStand(F.ISLE.x, F.ISLE.z)];
      out.wet = 0; out.wall = 0; for (let i = 0; i < 16; i++) { M.hold(0, 1.2, 0); M.face(i / 16 * 6.283, 0); k.KeyW = true; for (let j = 0; j < 90; j++) { __go(0.1, 0.1); if (F.groundHeight(M.foot.x, M.foot.z) < F.WATER) out.wet++; if (!F.inside(M.foot.x, 1.2, M.foot.z)) out.wall++; } k.KeyW = false; }
      // the stones, walked one after another
      M.hold(0.9, 1.2, -1.6); let low = 9; for (const s of [...F.STONES, { x: F.ISLE.x + 0.3, z: F.ISLE.z + 0.9 }]) for (let j = 0; j < 40 && Math.hypot(s.x - M.foot.x, s.z - M.foot.z) > 0.12; j++) { M.face(Math.atan2(-(s.x - M.foot.x), -(s.z - M.foot.z)), 0); k.KeyW = true; __go(0.05, 0.05); k.KeyW = false; low = Math.min(low, M.foot.y); }
      out.across = Math.hypot(M.foot.x - F.ISLE.x, M.foot.z - F.ISLE.z); out.low = low; return out; });
    check(`the real floor is the cave's floor (${place.floor.toFixed(3)} m), with a pool ${(-place.pool).toFixed(1)} m down and ${place.roof.toFixed(1)} m overhead`, place.floor < 0.01 && place.pool < -1 && place.roof > 3);
    check(`the light through the roof lands on the rock (${place.aim.toFixed(2)} m off)`, place.aim < 0.1);
    check('you can stand on the shelf and the rock, not in the pool, a column or the wall', place.says.join() === 'true,false,false,false,true');
    check(`walking any way for nine seconds never ends in the water or the wall (${place.wet}, ${place.wall})`, !place.wet && !place.wall);
    check(`the stones take you across, dry (${place.across.toFixed(2)} m from the middle, lowest ${place.low.toFixed(2)} m)`, place.across < 1.6 && place.low > -0.3);

    const pic = await page.evaluate(async () => { const W = __cave, out = {}; W.parts.lamps.set(false); W.look(0);      // the two hours by their own light
      W.view(0, 1.2, 0, 0, 0.05, 80); out.noon = await __shot(); W.look(1); out.night = await __shot(); W.look(0.5); out.mid = await __shot();
      // straight down into the pool, for what it mirrors; and the rock under the shaft against rock beside it
      const F = W.field, h = 1.0; W.look(0); W.view(F.ISLE.x - 0.3, 2.6, F.ISLE.z + 0.1, 0, -1.4, 20); out.lit = (await __shot()).mid; W.view(-0.5, 1.6, 0.9, 0, -1.4, 20); out.dark = (await __shot()).mid;
      W.look(1); W.view(-2.2, 1.4, -5.0, 0, -0.8, 60); out.glass = await __shot(); W.parts.water.pool.visible = false; out.bare = await __shot(); W.parts.water.pool.visible = true; W.look(0); W.parts.lamps.set(true); return out; });
    const sum = c => c[0] + c[1] + c[2];
    check(`noon is a picture (mean ${pic.noon.mean.toFixed(0)}, spread ${pic.noon.dev.toFixed(0)})`, pic.noon.mean > 25 && pic.noon.dev > 18);
    check(`the shaft lights what it falls on (${sum(pic.lit)} against ${sum(pic.dark)})`, sum(pic.lit) > sum(pic.dark) * 1.6);
    check(`night is darker, with ${pic.night.blue} blue lights in it`, pic.night.mean < pic.noon.mean * 0.6 && pic.night.blue > 25 && pic.noon.blue < pic.night.blue / 2);
    check(`half way is not a hole (mean ${pic.mid.mean.toFixed(0)})`, pic.mid.mean > 5);
    check(`the pool holds the glow-worms (${pic.glass.points} points of light with the water, ${pic.bare.points} without)`, pic.glass.points > 400 && pic.glass.points > pic.bare.points * 3);

    const wet = await page.evaluate(() => { const W = __cave, F = W.field, D = W.parts.life.wet, n0 = D.fell; W.step(0.05, 400); const seen = F.RINGS.filter(r => r.z > 0), tip = D.from.every(d => F.groundHeight(d.p.x, d.p.z) < F.WATER && d.p.y > F.WATER + 1); return { fell: D.fell - n0, rings: seen.length, tip, here: seen.every(r => F.bedHeight(r.x, r.y) < F.WATER) }; });
    check(`drops fall off the stones overhead, and each one rings the pool (${wet.fell} in twenty seconds)`, wet.fell >= 9 && wet.rings === 6 && wet.tip && wet.here);
    await page.evaluate(() => { __cave.move.sit(); __go(2); __cave.move.face(0, -0.2); __go(1); for (const r of __cave.field.RINGS) r.set(0, 0, -100, 0); }); await page.mouse.click(300, 230);
    check('a click on the water drops a pebble in it', await page.evaluate(() => __cave.field.RINGS.some(r => r.w > 1.5 && __cave.field.bedHeight(r.x, r.y) < __cave.field.WATER)));
    check('and it can be heard', await page.waitForFunction(() => __cave.parts.sound.state === 'running', null, { timeout: 5000 }).then(() => true, () => false));

    const cost = await page.evaluate(() => { const W = __cave; let calls = 0, tris = 0; for (const v of [0, 1]) { W.look(v); for (const yaw of [0, 1.57, 3.14, -1.57]) { W.view(0, 1.2, 0, yaw, 0, 95); W.step(1 / 60, 2); const i = W.info(); calls = Math.max(calls, i.calls); tris = Math.max(tris, i.tris); } } let lights = 0; W.scene.traverse(o => { if (o.isLight) lights++; }); return { calls, tris, lights }; });
    check(`${cost.calls} draw calls (${CALLS} allowed), ${Math.round(cost.tris / 1000)}k triangles (${TRIS / 1000}k allowed), ${cost.lights} lights`, cost.calls <= CALLS && cost.tris <= TRIS && !cost.lights);
    const door = await page.evaluate(() => { const c = __cave.cards[0], F = __cave.field; return { cove: document.getElementById('cove').href, hub: document.querySelector('.arcade-home')?.href, at: Math.hypot(c.getWorldPosition(new __cave.THREE.Vector3()).x, c.getWorldPosition(new __cave.THREE.Vector3()).z), up: c.getWorldPosition(new __cave.THREE.Vector3()).y - F.groundHeight(c.position.x, c.position.z) }; });
    check('there is a way back to the cove, and one to the arcade', door.cove === base.replace('cave/', '') && door.hub === base.replace('toko-trip/cave/', ''));
    check(`and a postcard of the cove at hand height (${door.at.toFixed(2)} m away)`, door.at < 1.3 && door.up > 0.5 && door.up < 0.95);
    check(`no page errors${first(errors)}`, !errors.length);
    // the card is a door: point at it and go
    await page.evaluate(() => { const W = __cave, c = W.cards[0].getWorldPosition(new W.THREE.Vector3()); W.move.sit(); __go(2); const e = W.camera.position; W.move.face(Math.atan2(-(c.x - e.x), -(c.z - e.z)), Math.atan2(c.y - e.y, Math.hypot(c.x - e.x, c.z - e.z))); __go(3); });
    await page.route('**/toko-trip/', r => r.fulfill({ status: 200, contentType: 'text/html', body: '<title>cove</title>' }));
    await page.mouse.click(320, 180); check('a click on it takes you there', await page.waitForURL(base.replace('cave/', ''), { timeout: 8000 }).then(() => true, () => false));
    await ctx.close();
  }
  async function phone() {
    const check = checker('phone'), { ctx, page, errors } = await open('?look=night', { reducedMotion: 'reduce', viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true });
    if (!await ready(page)) { check(`it opens${first(errors)}`, false); return ctx.close(); }
    const r = await page.evaluate(() => { __cave.pause(); const b = [...document.querySelectorAll('#chrome a, #chrome button.t')].map(e => e.getBoundingClientRect()); return { v: __cave.lookState().v, wind: __cave.field.uWind.value, wide: document.documentElement.scrollWidth, small: Math.min(...b.map(q => q.height)), out: b.some(q => q.right > 391 || q.left < 0) }; });
    check('?look=night starts with the glow-worms', r.v === 1); check('asked for less motion, the air drops', r.wind < 0.5);
    check(`it fits a phone (${r.wide} wide, buttons ${r.small} high)`, r.wide <= 390 && r.small >= 44 && !r.out); check(`no page errors${first(errors)}`, !errors.length); await ctx.close();
  }
  async function headset() {
    const check = checker('headset'), { ctx, page, errors } = await open('', { userAgent: QUEST, viewport: { width: 480, height: 270 } }, async p => { await p.addInitScript({ path: path.join(__dirname, 'vendor', 'iwer.min.js') }); await p.addInitScript(() => { const d = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true, polyfillLayers: true }); window.__xrd = d; d.stereoEnabled = true; d.position.set(0.7, 1.18, 0.4); d.quaternion.set(0, Math.sin(0.55), 0, Math.cos(0.55)); }); });
    if (!await ready(page)) { check(`it opens${first(errors)}`, false); return ctx.close(); }
    const q = await page.evaluate(() => { const W = __cave; W.pause(); let most = 0; for (const yaw of [0, 3.14]) { W.view(0, 1.2, 0, yaw, 0, 100); W.step(1 / 60, 2); most = Math.max(most, W.info().tris); } W.move.sit(); W.step(0.05, 20); W.pause(false); document.documentElement.classList.remove('bare'); W.renderer.backend.state.currentDrawbuffers = new Map(); return { most, tier: W.field.TIER.name }; });
    check(`on a Quest it draws ${Math.round(q.most / 1000)}k triangles an eye (${QUEST_TRIS / 1000}k allowed)`, q.tier === 'quest' && q.most <= QUEST_TRIS);
    await page.waitForFunction(() => /ENTER VR/.test(document.querySelector('#XRButton')?.textContent || ''), null, { timeout: 10000 }).catch(() => {}); await page.evaluate(() => document.querySelector('#XRButton')?.click());
    check('ENTER VR presents', await page.waitForFunction(() => __cave.renderer.xr.isPresenting, null, { timeout: 30000 }).then(() => true, () => false));
    check('and puts you in the seat, facing the pool', await page.waitForFunction(() => { const s = __cave.move.state(); return s.sat && s.veil === 0 && Math.hypot(s.head[0], s.head[2]) < 0.05 && Math.abs(s.gaze) < 0.05; }, null, { timeout: 40000 }).then(() => true, () => false));
    // point the right hand at a thing in the world; the seat offset is undone by hand
    const point = to => page.evaluate(to => { const W = __cave, R = __xrd.controllers.right, s = W.move.state().xr, T = W.THREE, real = p => new T.Vector3(p[0] - s.x, p[1] - s.y, p[2] - s.z).applyAxisAngle(new T.Vector3(0, 1, 0), -s.yaw), from = real([0.2, 0.95, -0.15]), at = real(to === 'card' ? W.cards[0].getWorldPosition(new W.THREE.Vector3()).toArray() : to), m = new T.Matrix4().lookAt(from, at, new T.Vector3(0, 1, 0)), k = new T.Quaternion().setFromRotationMatrix(m); R.position.set(from.x, from.y, from.z); R.quaternion.set(k.x, k.y, k.z, k.w); }, to);
    const pull = async () => { await page.evaluate(() => __xrd.controllers.right.updateButtonValue('trigger', 1)); await page.waitForFunction(f => __cave.renderer.info.frame > f + 2, await page.evaluate(() => __cave.renderer.info.frame), { timeout: 20000 }).catch(() => {}); };
    const frames = async n => page.waitForFunction(f => __cave.renderer.info.frame > f, await page.evaluate(n => __cave.renderer.info.frame + n, n), { timeout: 20000 }).catch(() => {});
    await point([-2.2, 0.6, -5.4]); await frames(2); await page.evaluate(() => { for (const r of __cave.field.RINGS) r.set(0, 0, -100, 0); }); await pull(); await page.evaluate(() => __xrd.controllers.right.updateButtonValue('trigger', 0));
    check('the trigger, pointed at the water, drops a pebble', await page.waitForFunction(() => __cave.field.RINGS.some(r => r.w > 1.5), null, { timeout: 15000 }).then(() => true, () => false));
    await point([-1.52, 0.45, -1.30]); await frames(2); await pull(); await page.evaluate(() => __xrd.controllers.right.updateButtonValue('trigger', 0));
    check('pointed at the yellow box, it puts the neon out', await page.waitForFunction(() => !__cave.parts.lamps.on && __cave.parts.lamps.now.neon < 0.05, null, { timeout: 15000 }).then(() => true, () => false));
    await point('card'); await frames(2); await pull();
    check('pointed at the postcard, it lights up', await page.evaluate(() => !!__cave.move.hit.card && __cave.cards[0].userData.tone.value > 0.9));
    await page.route('**/toko-trip/', r => r.fulfill({ status: 200, contentType: 'text/html', body: '<title>cove</title>' })); await page.evaluate(() => { __cave.renderer.xr.getSession().addEventListener('end', () => sessionStorage.setItem('ended', '1')); __xrd.controllers.right.updateButtonValue('trigger', 0); });
    const gone = await page.waitForURL(base.replace('cave/', ''), { timeout: 25000 }).then(() => true, () => false);
    check('and letting go takes you back to the cove, out of the session first', gone && await page.evaluate(() => sessionStorage.getItem('ended') === '1')); check(`nothing thrown in there${first(errors)}`, !errors.length); await ctx.close();
  }
  const t0 = Date.now(), all = { flat, phone, headset }, want = (process.argv[3] || Object.keys(all).join()).split(',');
  await Promise.all(want.map(n => all[n]().catch(e => checker(n + ' stopped')(String(e.message || e).slice(0, 300), false))));
  await browser.close(); server.close(); for (const k in report) for (const l of report[k]) console.log(l);
  const g = checker('files'); g(`every file asked for is there${[...lost].length ? ' — ' + [...lost].slice(0, 4) : ''}`, ![...lost].length); console.log(report.files[0]);
  console.log(fail ? `\n${fail} failed, ${pass} passed` : `\nall ${pass} checks passed`, `(${((Date.now() - t0) / 1000).toFixed(0)} s)`); process.exit(fail ? 1 : 0);
})();
