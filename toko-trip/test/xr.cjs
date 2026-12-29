// Toko Trip — the headset gate.
//
//   node toko-trip/test/xr.cjs
//
// smoke.cjs says it cannot drive XR, and that gap hid the worst bug this
// island has had: on a browser with WebGPU on, ENTER VR started a session
// that never drew anything. This presses ENTER VR on an emulated Quest 3
// (Meta's IWER, MIT, test/vendor/) with WebGPU available, exactly the browser
// a real Quest has. It proves the session starts, presents and advances. It
// proves nothing about comfort, frame rate or how the place looks in stereo.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const QUEST = 'Mozilla/5.0 (X11; Linux x86_64; Quest 3) AppleWebKit/537.36 (KHTML, like Gecko) OculusBrowser/154.0 Chrome/154.0 VR Safari/537.36';
let fail = 0;
const check = (label, ok) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}`); if (!ok) fail++; };

(async () => {
  const server = http.createServer((q, r) => {
    let p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, p);
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(r);
  }).listen(0);
  const browser = require('./clock.cjs')(await chromium.launch({ args: ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan', '--ignore-gpu-blocklist'] }));

  // twice: once announcing itself as a Quest, once as a headset we have never
  // heard of, which has to be recognised by asking rather than by its name
  const run = async (name, userAgent) => {
    const page = await browser.newPage({ viewport: { width: 640, height: 360 }, userAgent });
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.addInitScript({ path: path.join(__dirname, 'vendor', 'iwer.min.js') });
    await page.addInitScript(() => {
      const d = new IWER.XRDevice(IWER.metaQuest3);
      d.installRuntime({ forceInstall: true, polyfillLayers: true });
      window.__xrd = d;
      const ask = navigator.xr.requestSession.bind(navigator.xr);
      navigator.xr.requestSession = (m, o) => { window.__xrMode = m; return ask(m, o); };
    });
    await page.goto(`http://127.0.0.1:${server.address().port}/toko-trip/`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__tt && window.__tt.debug, null, { timeout: 50000 });
    const adapter = await page.evaluate(async () => !!(await navigator.gpu?.requestAdapter()));
    check(`${name}: this browser really has WebGPU, so the trap is armed`, adapter);
    check(`${name}: and the island did not take it`, await page.evaluate(() => !window.__tt.renderer.backend.isWebGPUBackend));
    await page.waitForFunction(() => /ENTER VR/.test(document.querySelector('#XRButton')?.textContent || ''), null, { timeout: 10000 }).catch(() => {});
    check(`${name}: the button says ENTER VR`, await page.evaluate(() => /ENTER VR/.test(document.querySelector('#XRButton')?.textContent || '')));
    await page.evaluate(() => document.querySelector('#XRButton')?.click());
    const on = await page.waitForFunction(() => window.__tt.renderer.xr.isPresenting, null, { timeout: 30000 }).then(() => true, () => false);
    check(`${name}: ENTER VR presents`, on);
    check(`${name}: in VR, not in passthrough`, await page.evaluate(() => window.__xrMode === 'immersive-vr'));
    const f0 = await page.evaluate(() => window.__tt.renderer.info.frame);
    const ran = await page.waitForFunction(f => window.__tt.renderer.info.frame > f + 2, f0, { timeout: 25000 }).then(() => true, () => false);
    check(`${name}: and the island keeps drawing in there`, ran);
    if (name === 'Quest') {
      // hold on the sand: it draws, and does not take you there. Press: it does.
      const hand = await page.evaluate(async () => { const T = window.__tt, d = T.debug, x = window.__xrd, c = x.controllers.right, wait = n => new Promise(r => { const f = T.renderer.info.frame, go = () => T.renderer.info.frame > f + n ? r() : setTimeout(go, 15); go(); });
        const aim = async (yaw, pitch) => { c.position.set(0.25, 1.25, -0.1); const a = yaw / 2, b = pitch / 2; c.quaternion.set(Math.sin(b) * Math.cos(a), Math.sin(a) * Math.cos(b), -Math.sin(a) * Math.sin(b), Math.cos(a) * Math.cos(b)); await wait(3); };
        const u = () => d.controllers.map(o => o.userData).find(o => o.src?.handedness === 'right'); let ok = false, yaw = 0;
        for (yaw = -1.2; yaw > -2.6 && !ok; yaw -= 0.2) { await aim(yaw, -0.42); const h = u()?.hit; ok = !!h && h.face?.normal.y > 0.7 && d.onSand(h.point.x, h.point.z) && h.object.geometry.attributes.position.count > 1000; }
        yaw += 0.2; if (!ok) return { ok }; const at = () => T.camera.position.clone().fromArray(T.xrAt().pos), a = at(), m = d.touch.state.marks;
        c.updateButtonValue('trigger', 1); await wait(2); await new Promise(r => setTimeout(r, 420)); await aim(yaw + 0.03, -0.42); await aim(yaw + 0.07, -0.42); const drew = d.touch.state.marks - m; c.updateButtonValue('trigger', 0); await wait(3); await new Promise(r => setTimeout(r, 500)); await wait(2); const b = at();
        await aim(yaw, -0.42); c.updateButtonValue('trigger', 1); await wait(1); c.updateButtonValue('trigger', 0); await wait(2); await new Promise(r => setTimeout(r, 900)); await wait(3); const e = at(); return { ok, drew, stayed: a.distanceTo(b), went: b.distanceTo(e) }; });
      check(`${name}: hold the trigger on the sand and it draws (${hand.drew} marks) and leaves you where you are (${hand.stayed?.toFixed(2)} m)`, hand.ok && hand.drew > 1 && hand.stayed < 0.1);
      check(`${name}: press it and you go there (${hand.went?.toFixed(2)} m)`, hand.went > 0.8);
    }
    check(`${name}: with nothing thrown${errors.length ? ` — ${errors[0].slice(0, 140)}` : ''}`, !errors.length);
    await page.close();
  };
  await Promise.all([run('Quest', QUEST), run('unknown headset', QUEST.replace('OculusBrowser/154.0 ', '').replace('Quest 3', 'HMD'))]);
  await browser.close(); server.close();
  console.log(fail ? `\n${fail} failed` : '\nall headset checks passed');
  process.exit(fail ? 1 : 0);
})();
