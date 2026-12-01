// nographics.cjs — what a browser without WebGPU sees (v165; DESIGN §8 E, "a desktop browser without WebGPU gets a
// fallback or a clear message"). Two boots, neither with ?webgl:
//   webgl2-only   navigator.gpu removed (an older browser): three falls back to WebGL 2 by itself — the title comes
//                 up as "· webgl2" with no fault and no page error
//   neither       no navigator.gpu and no WebGL 2 context: the fault box says ui.js's `noGraphics` sentence, and
//                 nothing throws (before v165: three's "Cannot read properties of null (reading
//                 'getSupportedExtensions')")
//
//   NODE_PATH=$(npm root -g) node test/nographics.cjs
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png' };
const NO_GPU = () => { Object.defineProperty(Navigator.prototype, 'gpu', { get: () => undefined, configurable: true }); };
const NO_WEBGL2 = () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return k === 'webgl2' ? null : g.call(this, k, ...a); }; };
const server = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!f.startsWith(ROOT)) { r.writeHead(403); r.end(); return; }
  fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] ?? 'application/octet-stream' }); r.end(b); });
});
let failed = 0;
const check = (ok, what) => { console.log(`${ok ? '✔' : '✘'} ${what}`); if (!ok) failed++; };
server.listen(0, '127.0.0.1', async () => {
  const url = `http://127.0.0.1:${server.address().port}/`, browser = await chromium.launch();
  const want = (await import(path.join(ROOT, 'js/ui.js'))).t('noGraphics');
  for (const [name, scripts] of [['webgl2-only', [NO_GPU]], ['neither', [NO_GPU, NO_WEBGL2]]]) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, locale: 'en-US' }), errs = [];
    for (const s of scripts) await page.addInitScript(s);
    page.on('pageerror', (e) => errs.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await page.goto(url, { waitUntil: 'load' });
    await page.waitForFunction(() => document.getElementById('backend')?.textContent || !document.getElementById('fault').hidden, null, { timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(1500);
    const s = await page.evaluate(() => ({ backend: document.getElementById('backend')?.textContent ?? '', fault: document.getElementById('fault').hidden ? '' : document.getElementById('fault').textContent }));
    if (name === 'webgl2-only') {
      check(s.backend.includes('webgl2'), `${name}: boots on WebGL 2 by itself (label "${s.backend.trim()}")`);
      check(!s.fault, `${name}: no fault box${s.fault ? ` ("${s.fault}")` : ''}`);
    } else {
      check(s.fault === want, `${name}: the fault box says the noGraphics sentence${s.fault === want ? '' : ` (it says "${s.fault}")`}`);
      check(!s.backend, `${name}: no backend claimed`);
    }
    check(!errs.length, `${name}: no page error${errs.length ? ` (${errs.join(' | ')})` : ''}`);
    await page.close();
  }
  await browser.close(); server.close();
  console.log(failed ? `✘ nographics: ${failed} failed` : '✔ nographics passed');
  process.exit(failed ? 1 : 0);
});
