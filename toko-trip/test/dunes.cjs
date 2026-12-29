// Toko Trip — the dunes' gate.
//
//   node toko-trip/test/dunes.cjs [siteRoot] [flat,looks,phone,headset]
//
// Driven off `window.__dunes` state, never the wall clock. The dunes' own
// questions: is a crest an edge and the lee side the angle sand rests at, does
// the sun reach the rug, does everything agree where the wind is, does a face
// slide and sing when you ask, do your feet leave a mark, and the door home.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const QUEST = 'Mozilla/5.0 (X11; Linux x86_64; Quest 3) AppleWebKit/537.36 (KHTML, like Gecko) OculusBrowser/154.0 Chrome/154.0 VR Safari/537.36';
const PARTS = ['sky', 'land', 'near', 'oasis', 'aloft', 'sound'], CALLS = 30, TRIS = 460000, QUEST_TRIS = 240000;
let pass = 0, fail = 0; const report = {};
const checker = name => { const out = report[name] = []; return (label, ok) => { out.push(`${ok ? 'PASS' : 'FAIL'}  ${name}: ${label}`); ok ? pass++ : fail++; }; };
(async () => {
  const lost = new Set();
  const server = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { lost.add(p); r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
  const base = `http://127.0.0.1:${server.address().port}/toko-trip/dunes/`, first = e => e.length ? ` — ${e.length}: ${e[0].slice(0, 200)}` : '';
  const browser = require('./clock.cjs')(await chromium.launch({ args: ['--ignore-gpu-blocklist'] }));
  const helpers = () => {
    // what is on the canvas after a real frame: three refreshes its shared numbers once per browser frame
    window.__shot = async () => { const W = window.__dunes, raf = () => new Promise(r => requestAnimationFrame(r)), c = document.createElement('canvas'); c.width = 96; c.height = 54; const g = c.getContext('2d'); W.step(1 / 60, 1); await raf(); W.step(1 / 60, 1); await raf(); W.step(1 / 60, 1); g.drawImage(W.renderer.domElement, 0, 0, 96, 54);
      const d = g.getImageData(0, 0, 96, 54).data, at = (x, y) => [0, 1, 2].map(i => d[(y * 96 + x) * 4 + i]); let s = 0, s2 = 0, blue = 0; const n = d.length / 4; for (let i = 0; i < d.length; i += 4) { const v = (d[i] + d[i + 1] + d[i + 2]) / 3; s += v; s2 += v * v; if (d[i + 2] > 90 && d[i + 2] > d[i] * 1.5) blue++; }
      // points of light: bluer than the ring of pixels around them, however lit the rest is
      // counted at full size, because shrinking the picture averages a pinprick away
      const e = document.createElement('canvas'), w = e.width = 640, h = e.height = 360, q = e.getContext('2d'); q.drawImage(W.renderer.domElement, 0, 0, w, h); const f = q.getImageData(0, 0, w, h).data; let points = 0;
      for (let y = 3; y < h - 3; y++) for (let x = 3; x < w - 3; x++) { const B = (i, j) => f[((y + j) * w + x + i) * 4 + 2]; let ring = 0; for (const [i, j] of [[3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, 2], [2, -2], [-2, -2]]) ring += B(i, j) / 8; if (B(0, 0) > ring + 70) points++; }
      return { points, mean: s / n, dev: Math.sqrt(Math.max(0, s2 / n - (s / n) ** 2)), blue, mid: at(48, 27), low: at(48, 50) }; };
    window.__go = (secs, dt = 0.05) => { for (let i = 0; i < Math.round(secs / dt); i++) window.__dunes.move.update(dt, null); };
  };
  const open = async (query, opts = {}, before) => { const ctx = await browser.newContext({ viewport: { width: 640, height: 360 }, ...opts }), page = await ctx.newPage(), errors = []; page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error' || (m.type() === 'warning' && /shader|THREE|program/i.test(m.text()))) errors.push(m.text()); }); await page.addInitScript(helpers); if (before) await before(page); await page.goto(base + query, { waitUntil: 'commit' }); return { ctx, page, errors }; };
  const ready = page => Promise.race([page.waitForFunction(() => window.__dunes?.ready, null, { timeout: 60000 }).then(() => true, () => false), new Promise(done => page.once('pageerror', () => setTimeout(() => done(page.evaluate(() => !!window.__dunes?.ready).catch(() => false)), 300)))]);

  async function flat() {
    const check = checker('flat'), { ctx, page, errors } = await open('');
    if (!await ready(page)) { check(`the dunes open${first(errors)}`, false); return ctx.close(); }
    const st = await page.evaluate(() => { __dunes.pause(); return { errs: __dunes.errors, parts: Object.keys(__dunes.parts), s: __dunes.move.state(), v: __dunes.lookState().v }; });
    check(`the dunes open with all their parts${first(st.errs)}`, !st.errs.length && PARTS.every(p => st.parts.includes(p)));
    check('you start seated at last light, facing down the trough', Math.hypot(st.s.x, st.s.z) < 0.01 && Math.abs(st.s.eye[1] - 1.2) < 0.03 && Math.abs(st.s.yaw) < 0.01 && st.v === 0);

    const sand = await page.evaluate(() => { const F = __dunes.field, out = { steep: 0, sharp: 9, over: 0 }; for (let k = -1; k < 3; k++) for (let v = -60; v < 240; v += 7) { const u = F.crest(k, v), h = q => F.groundHeight(...F.xz(q, v)), up = (h(u - 0.2) - h(u - 1.2)), down = h(u + 0.2) - h(u + 1.2); if (Math.hypot(u, v) < 14) continue; out.steep = Math.max(out.steep, down); out.sharp = Math.min(out.sharp, up + down); if (h(u + 0.5) > h(u) || h(u - 0.5) > h(u)) out.over++; }
      out.seat = F.groundHeight(0, 0); out.lit = F.sunlit(0, 0.3, 0); out.shade = F.sunlit(F.POOL.x, F.POOL.y, F.POOL.z); out.pool = F.groundHeight(F.POOL.x, F.POOL.z) < F.POOL.y - 0.5;
      // the sheet you see is the ground you stand on
      const T = __dunes.THREE, ray = new T.Raycaster(); let off = 0; for (let i = 0; i < 40; i++) { const a = i * 2.4, r = 1 + i * 0.32, x = Math.sin(a) * r, z = Math.cos(a) * r; ray.set(new T.Vector3(x, 60, z), new T.Vector3(0, -1, 0)); const hit = ray.intersectObject(__dunes.parts.land.mesh)[0]; off = Math.max(off, hit ? Math.abs(hit.point.y - F.groundHeight(x, z)) : 9); } out.off = off; return out; });
    check(`every crest is the highest line of its dune, and an edge (${sand.over} are not; the ground turns by at least ${sand.sharp.toFixed(2)} in a step)`, sand.over === 0 && sand.sharp > 0.45);
    check(`the lee side lies at the angle sand rests at (${(Math.atan(sand.steep) * 57.3).toFixed(0)} degrees)`, sand.steep > 0.55 && sand.steep < 0.72);
    check(`the last sun reaches the rug, over a low place in the crest (${sand.lit.toFixed(2)}), and not the pool (${sand.shade.toFixed(2)})`, sand.lit > 0.8 && sand.shade < 0.2);
    check(`the rug is flat and level with your floor (${sand.seat.toFixed(3)}), and the sand you see is where your feet are (${(sand.off * 100).toFixed(1)} cm at most)`, Math.abs(sand.seat) < 0.02 && sand.off < 0.03);

    const wind = await page.evaluate(async () => { const F = __dunes.field; F.uTime.value = 1000; for (const g of F.GUSTS) g.x = -1000; const calm = F.gustAt(0, 0, 1000); F.blow(1, 6); const at = (x, z) => { for (let s = 0; s < 40; s += 0.1) if (F.gustAt(x, z, 1000 + s) > 0.6) return s; return 99; }; return { calm, left: at(-40, -20), here: at(0, 0), right: at(40, 20), after: F.gustAt(0, 0, 1060) }; });
    check(`a gust comes from the left and passes (${wind.left.toFixed(1)}, ${wind.here.toFixed(1)}, ${wind.right.toFixed(1)} s), and between them it is still (${wind.calm.toFixed(2)}, ${wind.after.toFixed(2)})`, wind.left < wind.here - 2 && wind.here < wind.right - 2 && wind.calm < 0.2 && wind.after < 0.2);

    const herd = await page.evaluate(() => { const W = __dunes, F = W.field, A = W.parts.aloft, T = W.THREE, M = new T.Matrix4(), p = new T.Vector3(), out = { off: 0, n: 0 }; W.look(0); A.update(0.01); const a = A.where(); for (let i = 0; i < 1200; i++) A.update(0.1); out.went = a - A.where(); for (let i = 0; i < A.herd.count; i++) { A.herd.getMatrixAt(i, M); p.setFromMatrixPosition(M); if (M.elements[5] < 0.5) continue; out.n++; out.off = Math.max(out.off, Math.abs(p.y - F.groundHeight(p.x, p.z))); } W.look(1); A.update(0.1); out.night = A.herd.visible; W.look(0); return out; });
    check(`a string of ${herd.n} camels walks the crest (${herd.went.toFixed(0)} m in two minutes), feet on the sand (${herd.off.toFixed(2)} m), and is gone by night`, herd.n >= 3 && herd.went > 80 && herd.off < 0.1 && !herd.night);

    // your feet, then a face
    const steps = await page.evaluate(async () => { const W = __dunes, M = W.move, k = M.keys, tr = W.parts.land.touch; const m0 = tr.state.marks; M.hold(-0.9, 1.2, -0.2); M.face(0, 0); k.KeyW = true; for (let j = 0; j < 60; j++) __go(0.1, 0.1); k.KeyW = false; const n = tr.state.marks - m0; let deep = 0; for (let x = -1.2; x < -0.6; x += 0.02) for (let z = -5; z < -1.6; z += 0.02) deep = Math.min(deep, tr.heightAt(x, z)); let rug = 0; for (let x = -1.2; x < -0.6; x += 0.03) for (let z = -1; z < 1; z += 0.03) rug = Math.min(rug, tr.heightAt(x, z)); return { n, deep, rug, z: M.foot.z }; });
    check(`walking leaves footprints in the sand (${steps.n}, ${(steps.deep * -100).toFixed(1)} cm deep) and none on the rug`, steps.n >= 4 && steps.deep < -0.02 && steps.rug === 0);
    await page.evaluate(() => { const W = __dunes, F = W.field; for (const s of F.SLIDES) s.z = -1e4; W.move.sit(); __go(2); W.move.face(0.02, 0.085); __go(1); }); await page.mouse.click(320, 180);
    const face = await page.evaluate(() => { const F = __dunes.field, T = __dunes.THREE, s = F.SLIDES.find(q => q.z > -1e3), ray = (x, y, z) => ({ origin: new T.Vector3(0, 1.2, 0), direction: new T.Vector3(x, y, z).normalize() }), at = r => { const p = F.meet(r); return p && F.steep(p.x, p.z); }; return { on: !!s, u: s && s.x - F.crest(F.cell(s.x + 0.5, s.y), s.y), sky: at(ray(0, 0.6, -1)), near: at(ray(0, -0.6, -1)) }; });
    check(`a click on the steep face lets it go, near the top (${face.u?.toFixed(1)} m under the crest); not the sky, not the sand by you`, face.on && face.u > 0 && face.u < 12 && !face.sky && !face.near);
    check('and it can be heard', await page.waitForFunction(() => __dunes.parts.sound.state === 'running', null, { timeout: 5000 }).then(() => true, () => false));
    const ear = await page.evaluate(async () => { const W = __dunes, F = W.field, S = W.parts.sound, wait = s => new Promise(r => setTimeout(r, s * 1000)), at = async g => { for (const q of F.GUSTS) q.x = -1000; if (g) { F.blow(1, 60); F.GUSTS.forEach(q => { if (q.x > -999) q.x -= 20; }); } for (let i = 0; i < 14; i++) { S.update(0.1); await wait(0.1); } return Math.max(...S.levels()); }; const still = await at(false), blow = await at(true), said = S.said; for (const q of F.GUSTS) q.x = -1000; S.hum({ x: 1, y: 8, z: -80 }); return { still, blow, sang: S.said - said }; });
    check(`with no wind there is no hiss (${ear.still.toFixed(4)}), in a gust there is (${ear.blow.toFixed(3)}), and the dune sings`, ear.still < 0.002 && ear.blow > 0.02 && ear.sang === 1);

    const cost = await page.evaluate(() => { const W = __dunes; let calls = 0, tris = 0; for (const v of [0, 1]) { W.look(v); for (const yaw of [0, 1.57, 3.14, -1.57]) { W.view(0, 1.2, 0, yaw, 0, 95); W.step(1 / 60, 2); const i = W.info(); calls = Math.max(calls, i.calls); tris = Math.max(tris, i.tris); } } let lights = 0; W.scene.traverse(o => { if (o.isLight) lights++; }); W.look(0); return { calls, tris, lights }; });
    check(`${cost.calls} draw calls (${CALLS} allowed), ${Math.round(cost.tris / 1000)}k triangles (${TRIS / 1000}k allowed), ${cost.lights} lights`, cost.calls <= CALLS && cost.tris <= TRIS && !cost.lights);
    const door = await page.evaluate(() => { const c = __dunes.cards[0], F = __dunes.field; return { cove: document.getElementById('cove').href, hub: document.querySelector('.arcade-home')?.href, at: Math.hypot(c.getWorldPosition(new __dunes.THREE.Vector3()).x, c.getWorldPosition(new __dunes.THREE.Vector3()).z), up: c.getWorldPosition(new __dunes.THREE.Vector3()).y }; });
    check('there is a way back to the cove, and one to the arcade', door.cove === base.replace('dunes/', '') && door.hub === base.replace('toko-trip/dunes/', ''));
    check(`and a postcard of the cove at hand height (${door.at.toFixed(2)} m away)`, door.at < 1.3 && door.up > 0.5 && door.up < 0.95);
    check(`no page errors${first(errors)}`, !errors.length);
    // the card is a door: point at it and go
    await page.evaluate(() => { const W = __dunes, c = W.cards[0].getWorldPosition(new W.THREE.Vector3()); W.move.sit(); __go(2); const e = W.camera.position; W.move.face(Math.atan2(-(c.x - e.x), -(c.z - e.z)), Math.atan2(c.y - e.y, Math.hypot(c.x - e.x, c.z - e.z))); __go(3); });
    await page.route('**/toko-trip/', r => r.fulfill({ status: 200, contentType: 'text/html', body: '<title>cove</title>' }));
    await page.mouse.click(320, 180); check('a click on it takes you there', await page.waitForURL(base.replace('dunes/', ''), { timeout: 20000 }).then(() => true, () => false));
    await ctx.close();
  }
  async function looks() {
    const check = checker('looks'), { ctx, page, errors } = await open('');
    if (!await ready(page)) { check(`it opens${first(errors)}`, false); return ctx.close(); }
    await page.evaluate(() => __dunes.pause());
    const pic = await page.evaluate(async () => { const W = __dunes, out = {}, F = W.field; for (const g of F.GUSTS) g.x = -1000; W.look(0); W.view(0, 1.2, 0, 0, 0.04, 80); out.day = await __shot(); W.look(1); out.night = await __shot(); W.look(0.5); out.mid = await __shot(); W.look(1); W.view(0, 1.2, 0, 0, -0.42, 60); out.fire = await __shot(); W.look(0);
      W.view(1, 1.5, -1.5, 0, -0.30, 30); out.sand = await __shot(); W.view(0, 1.2, 0, 0.02, 0.05, 20); out.face = await __shot(); const T = W.THREE, p = F.meet({ origin: new T.Vector3(0, 1.2, 0), direction: new T.Vector3(-0.02, 0.085, -1).normalize() }); F.letGo(p.x, p.z); for (let i = 0; i < 40; i++) W.step(0.2, 1); F.uTime.value; out.slid = await __shot(); return out; });
    check(`last light is a picture (mean ${pic.day.mean.toFixed(0)}, spread ${pic.day.dev.toFixed(0)})`, pic.day.mean > 60 && pic.day.dev > 22);
    check(`night is much darker (mean ${pic.night.mean.toFixed(0)}), and has a fire in it (${pic.fire.mid.map(Math.round)})`, pic.night.mean < pic.day.mean * 0.55 && pic.night.mean > 5 && pic.fire.mid[0] > pic.fire.mid[2] + 40);
    check(`half way is not a hole (mean ${pic.mid.mean.toFixed(0)})`, pic.mid.mean > 15);
    check(`the sand is apricot in the sun (${pic.sand.mid.map(Math.round)})`, pic.sand.mid[0] > pic.sand.mid[1] + 25 && pic.sand.mid[1] > pic.sand.mid[2] + 20);
    check(`a slide leaves its mark on the face (spread ${pic.face.dev.toFixed(1)}, then ${pic.slid.dev.toFixed(1)}; middle ${pic.face.mid.map(Math.round)}, then ${pic.slid.mid.map(Math.round)})`, Math.abs(pic.slid.mean - pic.face.mean) > 0.15 || pic.slid.dev > pic.face.dev + 0.3);
    check(`no page errors${first(errors)}`, !errors.length); await ctx.close();
  }
  async function phone() {
    const check = checker('phone'), { ctx, page, errors } = await open('?look=night', { reducedMotion: 'reduce', viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true });
    if (!await ready(page)) { check(`it opens${first(errors)}`, false); return ctx.close(); }
    const r = await page.evaluate(() => { __dunes.pause(); const b = [...document.querySelectorAll('#chrome a, #chrome button.t')].map(e => e.getBoundingClientRect()); return { v: __dunes.lookState().v, wind: __dunes.field.uWind.value, wide: document.documentElement.scrollWidth, small: Math.min(...b.map(q => q.height)), out: b.some(q => q.right > 391 || q.left < 0) }; });
    check('?look=night starts by the fire', r.v === 1); check('asked for less motion, the wind drops', r.wind < 0.5);
    check(`it fits a phone (${r.wide} wide, buttons ${r.small} high)`, r.wide <= 390 && r.small >= 44 && !r.out); check(`no page errors${first(errors)}`, !errors.length); await ctx.close();
  }
  async function headset() {
    const check = checker('headset'), { ctx, page, errors } = await open('', { userAgent: QUEST, viewport: { width: 480, height: 270 } }, async p => { await p.addInitScript({ path: path.join(__dirname, 'vendor', 'iwer.min.js') }); await p.addInitScript(() => { const d = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true, polyfillLayers: true }); window.__xrd = d; d.stereoEnabled = true; d.position.set(0.7, 1.18, 0.4); d.quaternion.set(0, Math.sin(0.55), 0, Math.cos(0.55)); }); });
    if (!await ready(page)) { check(`it opens${first(errors)}`, false); return ctx.close(); }
    const q = await page.evaluate(() => { const W = __dunes; W.pause(); let most = 0; for (const yaw of [0, 3.14]) { W.view(0, 1.2, 0, yaw, 0, 100); W.step(1 / 60, 2); most = Math.max(most, W.info().tris); } W.move.sit(); W.step(0.05, 20); W.pause(false); document.documentElement.classList.remove('bare'); W.renderer.backend.state.currentDrawbuffers = new Map(); return { most, tier: W.field.TIER.name }; });
    check(`on a Quest it draws ${Math.round(q.most / 1000)}k triangles an eye (${QUEST_TRIS / 1000}k allowed)`, q.tier === 'quest' && q.most <= QUEST_TRIS);
    await page.waitForFunction(() => /ENTER VR/.test(document.querySelector('#XRButton')?.textContent || ''), null, { timeout: 10000 }).catch(() => {}); await page.evaluate(() => document.querySelector('#XRButton')?.click());
    check('ENTER VR presents', await page.waitForFunction(() => __dunes.renderer.xr.isPresenting, null, { timeout: 30000 }).then(() => true, () => false));
    check('and puts you in the seat, facing down the trough', await page.waitForFunction(() => { const s = __dunes.move.state(); return s.sat && s.veil === 0 && Math.hypot(s.head[0], s.head[2]) < 0.05 && Math.abs(s.gaze) < 0.05; }, null, { timeout: 40000 }).then(() => true, () => false));
    // point the right hand at a thing in the world; the seat offset is undone by hand
    const point = to => page.evaluate(to => { const W = __dunes, R = __xrd.controllers.right, s = W.move.state().xr, T = W.THREE, real = p => new T.Vector3(p[0] - s.x, p[1] - s.y, p[2] - s.z).applyAxisAngle(new T.Vector3(0, 1, 0), -s.yaw), from = real([0.2, 0.95, -0.15]), at = real(to === 'card' ? W.cards[0].getWorldPosition(new W.THREE.Vector3()).toArray() : to), m = new T.Matrix4().lookAt(from, at, new T.Vector3(0, 1, 0)), k = new T.Quaternion().setFromRotationMatrix(m); R.position.set(from.x, from.y, from.z); R.quaternion.set(k.x, k.y, k.z, k.w); }, to);
    const pull = async () => { await page.evaluate(() => __xrd.controllers.right.updateButtonValue('trigger', 1)); await page.waitForFunction(f => __dunes.renderer.info.frame > f + 2, await page.evaluate(() => __dunes.renderer.info.frame), { timeout: 20000 }).catch(() => {}); };
    const frames = async n => page.waitForFunction(f => __dunes.renderer.info.frame > f, await page.evaluate(n => __dunes.renderer.info.frame + n, n), { timeout: 20000 }).catch(() => {});
    await point([0.2 + 0.02 * 60, 0.95 + 0.085 * 60, -60]); await frames(2); await pull(); await page.evaluate(() => __xrd.controllers.right.updateButtonValue('trigger', 0));
    const near = await page.evaluate(() => { const s = __dunes.move.state(); return Math.hypot(s.head[0], s.head[2]); });
    check(`the trigger, pointed at the steep face, lets it go, and leaves you where you sit (${near.toFixed(2)} m)`, near < 0.1 && await page.waitForFunction(() => __dunes.field.SLIDES.some(s => s.z > -1e3), null, { timeout: 15000 }).then(() => true, () => false));
    await point('card'); await frames(2); await pull();
    check('pointed at the postcard, it lights up', await page.evaluate(() => !!__dunes.move.hit.card && __dunes.cards[0].userData.tone.value > 0.9));
    await page.route('**/toko-trip/', r => r.fulfill({ status: 200, contentType: 'text/html', body: '<title>cove</title>' })); await page.evaluate(() => { __dunes.renderer.xr.getSession().addEventListener('end', () => sessionStorage.setItem('ended', '1')); __xrd.controllers.right.updateButtonValue('trigger', 0); });
    const gone = await page.waitForURL(base.replace('dunes/', ''), { timeout: 25000 }).then(() => true, () => false);
    check('and letting go takes you back to the cove, out of the session first', gone && await page.evaluate(() => sessionStorage.getItem('ended') === '1')); check(`nothing thrown in there${first(errors)}`, !errors.length); await ctx.close();
  }
  const t0 = Date.now(), all = { flat, looks, phone, headset }, want = (process.argv[3] || Object.keys(all).join()).split(',');
  await Promise.all(want.map(n => all[n]().catch(e => checker(n + ' stopped')(String(e.message || e).slice(0, 300), false))));
  await browser.close(); server.close(); for (const k in report) for (const l of report[k]) console.log(l);
  const g = checker('files'); g(`every file asked for is there${[...lost].length ? ' — ' + [...lost].slice(0, 4) : ''}`, ![...lost].length); console.log(report.files[0]);
  console.log(fail ? `\n${fail} failed, ${pass} passed` : `\nall ${pass} checks passed`, `(${((Date.now() - t0) / 1000).toFixed(0)} s)`); process.exit(fail ? 1 : 0);
})();
