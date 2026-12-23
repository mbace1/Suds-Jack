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
  const browser = await chromium.launch({ args: ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan', '--ignore-gpu-blocklist'] });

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
    const on = await page.waitForFunction(() => window.__tt.renderer.xr.isPresenting, null, { timeout: 15000 }).then(() => true, () => false);
    check(`${name}: ENTER VR presents`, on);
    check(`${name}: in VR, not in passthrough`, await page.evaluate(() => window.__xrMode === 'immersive-vr'));
    const f0 = await page.evaluate(() => window.__tt.renderer.info.frame);
    const ran = await page.waitForFunction(f => window.__tt.renderer.info.frame > f + 2, f0, { timeout: 25000 }).then(() => true, () => false);
    check(`${name}: and the island keeps drawing in there`, ran);
    check(`${name}: with nothing thrown${errors.length ? ` — ${errors[0].slice(0, 140)}` : ''}`, !errors.length);
    await page.close();
  };
  await Promise.all([run('Quest', QUEST), run('unknown headset', QUEST.replace('OculusBrowser/154.0 ', '').replace('Quest 3', 'HMD'))]);
  await browser.close(); server.close();
  console.log(fail ? `\n${fail} failed` : '\nall headset checks passed');
  process.exit(fail ? 1 : 0);
})();
