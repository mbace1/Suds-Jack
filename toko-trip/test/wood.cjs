// Toko Trip — the wood's gate.
//
//   node toko-trip/test/wood.cjs [siteRoot] [flat,window,phone,broken,headset]
//
// Driven off `window.__wood` state, never the wall clock: movement and the
// change of light are advanced by a number of seconds and then read. Four
// pages run at once, then the last, which is an emulated Quest 3 (test/vendor/, as in
// xr.cjs) that presses ENTER VR. None of this says anything about comfort,
// frame rate on a headset, or whether the place is worth sitting in.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const QUEST = 'Mozilla/5.0 (X11; Linux x86_64; Quest 3) AppleWebKit/537.36 (KHTML, like Gecko) OculusBrowser/154.0 Chrome/154.0 VR Safari/537.36';
const PARTS = ['light', 'ground', 'trees', 'near', 'winter', 'sound'];
// The headset is what the triangle limit is for, and it draws them once per eye.
// A desktop has no such trouble: its limit only catches something running away.
const CALLS = 70, TRIS = 600000, QUEST_TRIS = 420000;
let pass = 0, fail = 0;
const report = {};
const checker = name => { const out = report[name] = []; return (label, ok) => { out.push(`${ok ? 'PASS' : 'FAIL'}  ${name}: ${label}`); ok ? pass++ : fail++; }; };

(async () => {
  const server = http.createServer((q, r) => {
    let p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, p);
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(r);
  }).listen(0);
  const base = `http://127.0.0.1:${server.address().port}/toko-trip/wood/`;
  const browser = require('./clock.cjs')(await chromium.launch({ args: ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan', '--ignore-gpu-blocklist'] }));

  // what the canvas holds right after a frame: mean brightness and spread
  const helpers = () => {
    window.__shot = () => {
      const W = window.__wood, c = document.createElement('canvas'); c.width = 64; c.height = 36;
      const g = c.getContext('2d'); W.step(1 / 60, 1); g.drawImage(W.renderer.domElement, 0, 0, 64, 36);
      const d = g.getImageData(0, 0, 64, 36).data; let s = 0, s2 = 0; const n = d.length / 4;
      for (let i = 0; i < d.length; i += 4) { const v = (d[i] + d[i + 1] + d[i + 2]) / 3; s += v; s2 += v * v; }
      return { mean: s / n, dev: Math.sqrt(Math.max(0, s2 / n - (s / n) ** 2)) };
    };
    window.__go = (secs, dt = 0.05) => { for (let i = 0; i < Math.round(secs / dt); i++) window.__wood.move.update(dt, null); };
  };
  const open = async (query, opts = {}, before) => {
    const ctx = await browser.newContext({ viewport: { width: 640, height: 360 }, ...opts });
    const page = await ctx.newPage(), errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    page.on('console', m => { if (m.type() === 'error' || (m.type() === 'warning' && /shader|THREE|program/i.test(m.text()))) errors.push(m.text()); });
    await page.addInitScript(helpers);
    if (before) await before(page);
    await page.goto(base + query, { waitUntil: 'commit' });
    return { ctx, page, errors };
  };
  // a page that throws before it is ready never will be: say so now
  const ready = page => Promise.race([
    page.waitForFunction(() => window.__wood && window.__wood.ready, null, { timeout: 100000 }).then(() => true, () => false),
    new Promise(done => page.once('pageerror', () => setTimeout(() => done(page.evaluate(() => !!window.__wood?.ready).catch(() => false)), 300)))]);
  const first = e => e.length ? ` — ${e.length}: ${e[0].slice(0, 200)}` : '';

  // ── 1. the place, on a flat screen ──
  async function flat() {
    const check = checker('flat');
    let free; const gate = new Promise(r => { free = r; });
    const { ctx, page, errors } = await open('', {}, async p => {
      await p.addInitScript(() => { try { if (!localStorage.getItem('tokoTrip.comfort')) localStorage.setItem('tokoTrip.comfort', JSON.stringify({ speed: 2, turn: 1, vig: 1, sound: 1, time: 1 })); } catch (e) {} });
      await p.route('**/js/main.js*', async r => { await gate; await r.continue(); });
    });
    await page.waitForSelector('#loadline');
    const wait = await page.evaluate(() => { const l = document.getElementById('load'), s = getComputedStyle(l); return { on: s.opacity === '1' && l.offsetHeight > 0, said: document.getElementById('loadline').textContent.trim(), painted: s.backgroundImage !== 'none' }; });
    check(`while it loads there is something to look at ("${wait.said}")`, wait.on && wait.painted && wait.said.length > 0);
    free();
    if (!await ready(page)) { check(`the wood opens${first(errors)}`, false); return ctx.close(); }
    check('the wood opens', true);
    const st = await page.evaluate(() => ({ errs: __wood.errors.map(e => e.slice(0, 200)), parts: Object.keys(__wood.parts), gpu: !!__wood.renderer.backend.isWebGPUBackend, s: __wood.move.state(), look: __wood.lookState() }));
    for (const p of PARTS) check(`part ${p} is in${st.parts.includes(p) ? '' : ` — ${st.errs.find(e => e.startsWith(p + ':')) || 'no error given'}`}`, st.parts.includes(p));
    check(`nothing else went wrong on the way in${first(st.errs.filter(e => !PARTS.some(p => e.startsWith(p + ':'))))}`, st.errs.every(e => PARTS.some(p => e.startsWith(p + ':'))));
    check('it runs on WebGL2 even where the browser has WebGPU', !st.gpu);
    check('you start seated, facing the low sun, in the afternoon', Math.hypot(st.s.x, st.s.z) < 0.01 && Math.abs(st.s.eye[1] - 1.2) < 0.02 && Math.abs(st.s.yaw) < 0.01 && st.look.v === 0);

    await page.evaluate(() => __wood.pause());
    // both looks draw, and one of them is night
    const pic = await page.evaluate(() => { const W = __wood; W.look(0); W.step(0.05, 6); const a = __shot(); W.look(1); W.step(0.05, 6); const b = __shot(); W.look(0.5); W.step(0.05, 2); const m = __shot(); W.look(0); W.step(0.05, 2); return { a, b, m }; });
    check(`the afternoon is a picture (mean ${pic.a.mean.toFixed(0)}, spread ${pic.a.dev.toFixed(0)})`, pic.a.dev > 8 && pic.a.mean > 25);
    check(`the lantern night is another, and darker (mean ${pic.b.mean.toFixed(0)}, spread ${pic.b.dev.toFixed(0)})`, pic.b.dev > 3 && pic.b.mean > 2 && pic.b.mean < pic.a.mean * 0.7);
    check(`and half way between is not a hole (mean ${pic.m.mean.toFixed(0)})`, pic.m.mean > 3 && pic.m.dev > 2);

    // the light changes on a key and on the button, over about twelve seconds
    await page.keyboard.press('KeyL');
    const ease = await page.evaluate(() => { const W = __wood, v = []; const to = W.lookState().to; for (let i = 0; i < 26; i++) { v.push(W.lookState().v); W.step(0.25, 2); } return { to, v, u: W.field.LOOK.u.value }; });
    const secs = ease.v.findIndex(v => v >= 1) * 0.5;
    check(`L turns the afternoon into the lantern night, slowly (${secs} s)`, ease.to === 1 && secs >= 11 && secs <= 13 && ease.u === 1);
    check('it never jumps or goes back', ease.v.every((v, i) => !i || (v >= ease.v[i - 1] && v - ease.v[i - 1] < 0.1)));
    await page.evaluate(() => document.getElementById('look').click());
    check('the button on the page takes it back', await page.evaluate(() => { __wood.step(0.25, 50); return __wood.lookState().v === 0 && document.getElementById('look').getAttribute('aria-checked') === 'false'; }));

    // walking
    const walk = await page.evaluate(() => {
      const W = __wood, M = W.move, F = W.field, k = M.keys, out = {}, dist = s => Math.hypot(M.foot.x - s.x, M.foot.z - s.z);
      M.hold(0, 1.2, 0); M.face(0, 0); const n0 = M.state().steps;
      k.KeyW = true; __go(1); out.w = M.state(); out.edge = M.vignette.visible; k.KeyW = false; __go(4); out.rest = M.vignette.visible;
      out.stand = W.camera.position.y - F.groundHeight(M.foot.x, M.foot.z); out.steps = M.state().steps - n0;
      // straight at the big pine beside the seat, and at the stone
      out.hit = [F.TREES.find(t => t.kind === 'pine' && Math.abs(t.x - 2.5) < 0.01), F.STONE].map(t => {
        const s = F.SOLIDS.find(o => o.x === t.x && o.z === t.z), a = Math.atan2(t.x, t.z);
        M.hold(t.x - Math.sin(a) * 2.2, 1, t.z - Math.cos(a) * 2.2); M.face(a + Math.PI, 0);
        let near = 9; k.KeyW = true; for (let i = 0; i < 40; i++) { __go(0.1, 0.1); near = Math.min(near, dist(s)); } k.KeyW = false;
        return { near, r: s.r };
      });
      // every trunk from every side, in one stride of a slow frame
      out.through = 0;
      for (const s of F.SOLIDS) { if (Math.hypot(s.x, s.z) > F.WALK_R - 1) continue; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, p = M.walk(s.x + Math.cos(a) * 1.5, s.z + Math.sin(a) * 1.5, -Math.cos(a) * 1.5, -Math.sin(a) * 1.5); if (F.SOLIDS.some(o => Math.hypot(p.x - o.x, p.z - o.z) < o.r - 0.01) && M.canStand(s.x + Math.cos(a) * 1.5, s.z + Math.sin(a) * 1.5)) out.through++; } }
      out.far = 0; out.reach = 0; out.gap = 0;
      for (let i = 0; i < 12; i++) { M.hold(0, 1.2, 0); M.face(i / 12 * 6.283, 0); k.KeyW = true; __go(14, 0.1); k.KeyW = false; __go(1.5); const r = Math.hypot(M.foot.x, M.foot.z);
        out.far = Math.max(out.far, r); if (r > F.WALK_R - 0.5) out.reach++; out.gap = Math.max(out.gap, Math.abs(M.foot.y - F.groundHeight(M.foot.x, M.foot.z))); }
      const pine = F.TREES.find(t => t.kind === 'pine'), said = [M.go(pine.x, pine.z), M.go(0, -F.WALK_R - 1), M.go(0.4, -3)]; __go(2);
      out.go = { said, x: M.foot.x, z: M.foot.z };
      return out;
    });
    check(`W walks into the picture at the cove's own setting (${(-walk.w.z).toFixed(2)} m in a second)`, walk.w.z < -2.3 && walk.w.z > -3 && Math.abs(walk.w.x) < 0.3);
    check(`you stand up as you leave the seat (${walk.stand.toFixed(2)} m)`, Math.abs(walk.stand - 1.6) < 0.05);
    check('the edges close while you move and open when you stop', walk.edge && !walk.rest);
    check(`and it leaves footsteps (${walk.steps})`, walk.steps >= 3 && walk.steps <= 5);
    check(`a trunk and the stone stop you (${walk.hit.map(h => `${h.near.toFixed(2)} of ${h.r.toFixed(2)}`).join(', ')})`, walk.hit.every(h => h.near >= h.r - 0.01 && h.near < h.r + 0.3));
    check(`no trunk can be walked through, from any side (${walk.through})`, walk.through === 0);
    check(`the wood ends at ${walk.far.toFixed(2)} m, whichever way you go`, walk.far <= 17.001 && walk.reach >= 8);
    check(`your feet are on the ground there (${walk.gap.toFixed(3)} m off)`, walk.gap < 0.03);
    check('you can step to open ground, not into a tree or out of the wood', walk.go.said.join() === 'false,false,true' && Math.abs(walk.go.x - 0.4) < 0.02 && Math.abs(walk.go.z + 3) < 0.02);
    await page.keyboard.press('KeyC');
    check('C puts you back in the seat', await page.evaluate(() => { __go(2); const s = __wood.move.state(); return Math.hypot(s.x, s.z) < 0.01 && Math.abs(s.eye[1] - 1.2) < 0.02 && s.veil === 0; }));
    await page.mouse.move(300, 200); await page.mouse.down(); await page.mouse.move(420, 200, { steps: 4 }); await page.mouse.up();
    check('a drag turns your head, with the wood under the pointer', await page.evaluate(() => { __go(1); const y = __wood.move.state().yaw; return y > 0.1 && y < 0.8; }));

    // the budget, looking every way a sitter can, in both looks
    const cost = await page.evaluate(() => {
      const W = __wood, out = [];
      for (const v of [0, 1, 0.5]) { W.look(v); W.view(0, 1.2, 0, 0, 0.05, 80); W.step(0.05, 45); W.step(0.02, 1);
        for (const [yaw, pitch] of [[0, 0.05], [1.57, 0], [3.14, 0], [-1.57, 0], [0, 0.8], [0, -0.7]]) { W.view(0, 1.2, 0, yaw, pitch, 95); let i = null; for (let n = 0; n < 2; n++) { W.step(1 / 60, 2); const j = W.info(); if (!i || j.calls < i.calls) i = j; } out.push({ v, yaw, pitch, ...i }); }      // the steady frame, not one that redraws the shadow map
      }
      return out;
    });
    const c = cost.reduce((a, b) => b.calls > a.calls ? b : a), t = cost.reduce((a, b) => b.tris > a.tris ? b : a);
    const grown = await page.evaluate(() => { const F = __wood.field, S = F.SPRUCES; return { n: S.length,
      seat: Math.min(...S.map(t => Math.hypot(t.x, t.z))), path: Math.min(...S.map(t => F.pathDist(t.x, t.z))),
      sun: S.filter(t => t.z < 0 && Math.abs(t.x + t.z * Math.tan(F.SUN_AZ)) < 2).length, off: Math.max(...S.map(t => Math.abs(t.y - F.groundHeight(t.x, t.z)))) }; });
    check(`${grown.n} young spruces stand on the ground, clear of the seat (${grown.seat.toFixed(1)} m), the path (${grown.path.toFixed(1)} m) and the sun`,
      grown.n > 40 && grown.seat > 7 && grown.path > 1.5 && grown.sun === 0 && grown.off < 1e-6);
    check(`at most ${c.calls} draw calls (${CALLS} allowed; look ${c.v}, yaw ${c.yaw})`, c.calls > 0 && c.calls <= CALLS);
    check(`at most ${Math.round(t.tris / 1000)}k triangles (${TRIS / 1000}k allowed; look ${t.v}, yaw ${t.yaw})`, t.tris > 0 && t.tris <= TRIS);
    const sh = await page.evaluate(() => { let n = 0; __wood.scene.traverse(o => { if (o.isLight && o.castShadow) n++; }); return { n, live: __wood.renderer.shadowMap.autoUpdate !== false && (() => { let a = false; __wood.scene.traverse(o => { if (o.isLight && o.castShadow && o.shadow.autoUpdate) a = true; }); return a; })() }; });
    check(`one light casts shadows at most, and its map is still (${sh.n})`, sh.n <= 1 && !sh.live);

    // nobody looking
    const idle = await page.evaluate(async () => { const W = __wood, two = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))); W.pause(false); await two(); W.rest(true); const a = W.t; await two(); const b = W.t; W.rest(false); await two(); return { a, b, c: W.t }; });
    check('hidden, nothing runs; shown, it goes on without a jump', idle.a === idle.b && idle.c > idle.b && idle.c - idle.b < 0.6);
    const page1 = await page.evaluate(() => ({ cove: document.getElementById('cove').href, hub: document.querySelector('.arcade-home')?.href, look: document.getElementById('look').getBoundingClientRect().height, keys: Object.keys(localStorage).filter(k => k.startsWith('tokoTrip')), comfort: localStorage.getItem('tokoTrip.comfort') }));
    check('there is a way back to the cove, and one to the arcade', page1.cove === base.replace('wood/', '') && page1.hub === base.replace('toko-trip/wood/', ''));
    check("the cove's comfort settings are read and left as they were", page1.keys.join() === 'tokoTrip.comfort' && JSON.parse(page1.comfort).speed === 2 && JSON.parse(page1.comfort).turn === 1);
    check(`no page errors${first(errors)}`, !errors.length);
    await ctx.close();
  }

  // ── 2. left open on a desk, at night ──
  async function windowed() {
    const check = checker('window');
    const { ctx, page, errors } = await open('?window=1&look=night&only=light,ground');
    if (!await ready(page)) { check(`it opens${first(errors)}`, false); return ctx.close(); }
    const r = await page.evaluate(() => {
      const W = __wood, M = W.move, c = W.camera, seen = []; W.pause(); const v = W.lookState().v;
      M.keys.KeyW = true;
      for (let i = 0; i < 240; i++) { __go(1, 0.25); seen.push([c.position.x, c.position.y, c.position.z, c.rotation.y, c.rotation.x]); }
      const span = k => Math.max(...seen.map(s => s[k])) - Math.min(...seen.map(s => s[k]));
      let jump = 0; for (let i = 1; i < seen.length; i++) jump = Math.max(jump, Math.abs(seen[i][3] - seen[i - 1][3]));
      const vis = s => { const e = document.querySelector(s); return !!e && getComputedStyle(e).display !== 'none'; };
      return { v, x: span(0), y: span(1), yaw: span(3), jump, at: Math.max(...seen.map(s => Math.hypot(s[0], s[2]))), chrome: ['#chrome', '.arcade-home', '#how', '#XRButton'].filter(vis) };
    });
    check('?look=night starts there', r.v === 1);
    check(`the camera breathes and drifts (${(r.y * 100).toFixed(1)} cm, ${(r.yaw * 57.3).toFixed(0)} degrees over four minutes)`, r.y > 0.01 && r.y < 0.08 && r.yaw > 0.1 && r.yaw < 0.5);
    check(`very slowly (${(r.jump * 57.3).toFixed(2)} degrees a second at most)`, r.jump < 0.02);
    check('and never leaves the seat, whatever is pressed', r.at < 0.15);
    check(`there is nothing on the page but the wood${r.chrome.length ? ` — ${r.chrome}` : ''}`, !r.chrome.length);
    check(`no page errors${first(errors)}`, !errors.length);
    await ctx.close();
  }

  // ── 3. somebody who has asked for less motion, on a phone ──
  async function phone() {
    const check = checker('phone');
    const { ctx, page, errors } = await open('?window=1&only=light,ground', { reducedMotion: 'reduce', viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true });
    if (!await ready(page)) { check(`it opens${first(errors)}`, false); return ctx.close(); }
    const r = await page.evaluate(() => { const c = __wood.camera; __wood.pause(); __go(1); const a = c.position.toArray().join() + c.rotation.y; __go(60, 0.25); return { same: a === c.position.toArray().join() + c.rotation.y, wind: __wood.field.uWind.value, wide: document.documentElement.scrollWidth }; });
    check('asked for less motion, the camera holds still and the wind drops', r.same && r.wind < 0.5);
    check(`and nothing is wider than the phone (${r.wide})`, r.wide <= 390);
    check(`no page errors${first(errors)}`, !errors.length);
    await ctx.close();
  }

  // ── 4. a part that is gone, and a part that throws ──
  async function broken() {
    const check = checker('broken');
    const { ctx, page } = await open('?only=light,near,winter', {}, async p => {
      await p.route('**/wood/js/near.js*', r => r.fulfill({ status: 404, body: '' }));
      await p.route('**/wood/js/winter.js*', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: 'export async function create() { throw new Error("on purpose"); }' }));
    });
    const ok = await ready(page);
    check('one part missing and one throwing do not stop the page', ok);
    if (ok) {
      const r = await page.evaluate(() => { __wood.pause(); const s = __shot(); return { errs: __wood.errors.map(e => e.split(':')[0]), parts: Object.keys(__wood.parts), s, open: true }; });
      check(`both are named (${r.errs})`, r.errs.includes('near') && r.errs.includes('winter'));
      check(`and the rest is there and drawn (${r.parts})`, r.parts.includes('light') && r.s.dev > 5);
    }
    await ctx.close();
  }

  // ── 5. the headset ──
  async function headset() {
    const check = checker('headset');
    const { ctx, page, errors } = await open('', { userAgent: QUEST, viewport: { width: 480, height: 270 } }, async p => {
      await p.addInitScript({ path: path.join(__dirname, 'vendor', 'iwer.min.js') });
      await p.addInitScript(() => {
        const d = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true, polyfillLayers: true }); window.__xrd = d; d.stereoEnabled = true;
        // the sitter is not where the room says zero is, and faces the wrong way
        d.position.set(0.7, 1.18, 0.4); d.quaternion.set(0, Math.sin(0.55), 0, Math.cos(0.55));
        const ask = navigator.xr.requestSession.bind(navigator.xr); navigator.xr.requestSession = (m, o) => { window.__xrMode = m; return ask(m, o); };
      });
    });
    if (!await ready(page)) { check(`it opens${first(errors)}`, false); return ctx.close(); }
    check('this browser has WebGPU, so the trap is armed, and the wood did not take it', await page.evaluate(async () => !!(await navigator.gpu?.requestAdapter()) && !__wood.renderer.backend.isWebGPUBackend));
    check('it knows it is on a Quest and draws less', await page.evaluate(() => __wood.field.TIER.name === 'quest' && __wood.field.TIER.density < 1));
    const qt = await page.evaluate(() => { const W = __wood; let most = 0; W.pause();
      for (const v of [0, 1]) { W.look(v); W.step(0.05, 45); for (const yaw of [0, 1.57, 3.14, -1.57]) { W.view(0, 1.2, 0, yaw, 0, 100); W.step(1 / 60, 2); W.step(1 / 60, 2); most = Math.max(most, W.info().tris); } }
      W.look(0); W.move.sit(); W.step(0.05, 20); W.pause(false); document.documentElement.classList.remove('bare'); return most; });
    check(`at most ${Math.round(qt / 1000)}k triangles an eye (${QUEST_TRIS / 1000}k allowed)`, qt > 0 && qt <= QUEST_TRIS);
    // The emulator's framebuffer is null, which no headset's is, and this three
    // files it in a WeakMap: every frame would throw where nobody can see it.
    await page.evaluate(() => { __wood.renderer.backend.state.currentDrawbuffers = new Map(); });
    const btn = await page.waitForFunction(() => /ENTER VR/.test(document.querySelector('#XRButton')?.textContent || '') && document.querySelector('#XRButton').offsetHeight > 40, null, { timeout: 10000 }).then(() => true, () => false);
    check('the button says ENTER VR', btn);
    await page.evaluate(() => document.querySelector('#XRButton')?.click());
    const on = await page.waitForFunction(() => __wood.renderer.xr.isPresenting, null, { timeout: 60000 }).then(() => true, () => false);
    check('ENTER VR presents', on && await page.evaluate(() => window.__xrMode === 'immersive-vr'));
    const f0 = await page.evaluate(() => __wood.renderer.info.frame);
    check('and the wood keeps drawing in there', await page.waitForFunction(f => __wood.renderer.info.frame > f + 3, f0, { timeout: 40000 }).then(() => true, () => false));
    await page.waitForFunction(() => __wood.move.state().sat && __wood.move.state().veil === 0, null, { timeout: 40000 }).catch(() => {});
    // read straight after a headset frame, before the canvas is cleared
    const eyes = await page.evaluate(() => new Promise(done => {
      const R = __wood.renderer, draw = R.render;
      R.render = function (...a) {
        R.render = draw; draw.apply(R, a);      // put back first: the shadow map is a render inside this one
        const gl = R.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(w * h * 4);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); window.__eyes = { w, h, px };
        const half = x0 => { let m = 0, m2 = 0, n = 0; for (let y = 0; y < h; y += 3) for (let x = x0; x < x0 + w / 2; x += 3) { const v = px[(y * w + x) * 4 + 1]; m += v; m2 += v * v; n++; } return Math.round(Math.sqrt(m2 / n - (m / n) ** 2)); };
        done({ l: half(0), r: half(w >> 1), views: R.xr.getCamera().cameras.length });
      };
    }));
    check(`there is a picture for each eye (spread ${eyes.l}, ${eyes.r})`, eyes.views === 2 && eyes.l > 8 && eyes.r > 8);
    // From here the loop is held and the walk is advanced by hand, on the last
    // pose the headset gave.
    const r = await page.evaluate(() => {
      const W = __wood, M = W.move, F = W.field, d = window.__xrd, out = {}; W.pause();
      const L = d.controllers.left, R = d.controllers.right, near = (a, b, e) => Math.abs(a - b) < e;
      __go(1); out.seat = M.state();
      L.updateAxes('thumbstick', 0, -1); __go(1); out.fwd = M.state(); L.updateAxes('thumbstick', 0, 0); __go(1);
      const a = M.state(); R.updateAxes('thumbstick', 1, 0); __go(0.1); R.updateAxes('thumbstick', 0, 0); __go(0.5); const b = M.state();
      out.snap = a.gaze - b.gaze; out.slip = Math.hypot(a.head[0] - b.head[0], a.head[2] - b.head[2]);
      const s = F.SOLIDS[1 + F.TREES.filter(t => t.r > 0.04).findIndex(t => t.kind === 'pine' && near(t.x, 2.5, 0.01))];
      out.solid = M.go(s.x, s.z); M.go(s.x, s.z + 1.6); __go(1.5); out.there = M.state().head; out.want = [s.x, s.z + 1.6];
      R.updateAxes('thumbstick', -1, 0); __go(0.1); R.updateAxes('thumbstick', 0, 0); __go(0.5);       // face −z again
      let least = 9; L.updateAxes('thumbstick', 0, -1); for (let i = 0; i < 30; i++) { __go(0.1); const h = M.state().head; least = Math.min(least, Math.hypot(h[0] - s.x, h[2] - s.z)); } L.updateAxes('thumbstick', 0, 0);
      out.least = least; out.r = s.r;
      return out;
    });
    check(`the sitter is put in the seat, facing the sun, wherever they really sit (${r.seat.head.map(v => v.toFixed(2))}, ${(r.seat.gaze * 57.3).toFixed(0)} degrees)`, Math.hypot(r.seat.head[0], r.seat.head[2]) < 0.02 && Math.abs(r.seat.gaze) < 0.02 && Math.abs(r.seat.head[1] - 1.18) < 0.02 && r.seat.veil === 0);
    check(`the left stick glides where they look (${r.fwd.head[2].toFixed(2)} m)`, r.fwd.head[2] < -1.5 && r.fwd.head[2] > -2.2 && Math.abs(r.fwd.head[0]) < 0.2);
    check(`the right stick snaps ${(r.snap * 57.3).toFixed(0)} degrees and does not move them (${(r.slip * 100).toFixed(1)} cm)`, Math.abs(r.snap - Math.PI / 6) < 0.01 && r.slip < 0.01);
    check('they can step beside a pine, not into it', r.solid === false && Math.hypot(r.there[0] - r.want[0], r.there[2] - r.want[1]) < 0.02);
    check(`and it stops them (${r.least.toFixed(2)} of ${r.r.toFixed(2)})`, r.least >= r.r - 0.02 && r.least < r.r + 0.3);
    // the hands, through real frames
    await page.evaluate(() => { __wood.pause(false); const R = __xrd.controllers.right; R.position.set(0.7, 1.0, 0.2); R.quaternion.set(-0.2, 0, 0, 0.98); R.updateButtonValue('trigger', 1); });
    const aimed = await page.waitForFunction(() => __wood.move.arc.visible, null, { timeout: 20000 }).then(() => true, () => false);
    const n0 = await page.evaluate(() => { const n = __wood.move.state().steps; __xrd.controllers.right.updateButtonValue('trigger', 0); __wood.toggles0 = __wood.lookState().to; return n; });
    await page.waitForFunction(() => !__wood.move.arc.visible, null, { timeout: 20000 }).catch(() => {});
    check('holding the trigger shows where, letting go puts it away', aimed && await page.evaluate(() => !__wood.move.arc.visible) && n0 >= 0);
    await page.evaluate(() => __xrd.controllers.left.updateButtonValue('squeeze', 1));
    const lit = await page.waitForFunction(() => __wood.lookState().to !== __wood.toggles0, null, { timeout: 40000 }).then(() => true, () => false);
    await page.evaluate(() => __xrd.controllers.left.updateButtonValue('squeeze', 0));
    check('a long hold of a grip changes the light', lit);
    await page.evaluate(() => __wood.renderer.xr.getSession().end());
    const out = await page.waitForFunction(() => !__wood.renderer.xr.isPresenting, null, { timeout: 60000 }).then(() => true, () => false);
    const f1 = await page.evaluate(() => __wood.renderer.info.frame);
    check('taking it off gives the page back', out && await page.waitForFunction(f => __wood.renderer.info.frame > f + 1, f1, { timeout: 20000 }).then(() => true, () => false));
    check(`nothing thrown in there${first(errors)}`, !errors.length);
    await ctx.close();
  }

  const t0 = Date.now(), all = { flat, window: windowed, phone, broken, headset }, want = (process.argv[3] || Object.keys(all).join()).split(',');
  const run = list => Promise.all(list.map(n => all[n]().catch(e => checker(n + ' stopped')(String(e.message || e).slice(0, 300), false))));
  // the headset has the machine to itself: it is the one that times out when crowded
  await run(want.filter(n => n !== 'headset')); await run(want.filter(n => n === 'headset'));
  await browser.close(); server.close();
  for (const k in report) for (const l of report[k]) console.log(l);
  console.log(fail ? `\n${fail} failed, ${pass} passed` : `\nall ${pass} checks passed`, `(${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  process.exit(fail ? 1 : 0);
})();
