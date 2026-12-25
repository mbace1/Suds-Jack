// Renders the trailer (film.html, js/slayer/film.js). Not a gate.
//   NODE_PATH=$(npm root -g) node pajatso/test/film.cjs sound out.wav
//   ... film.cjs sheet outDir [every=15]            small stills, to look at
//   ... film.cjs frames outDir from to [scale=2]    the real thing, one worker
// then: ffmpeg -framerate 30 -i out/%05d.jpg -i out.wav -c:v libx264 -pix_fmt yuv420p ...
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..'), MIME = { '.html': 'text/html', '.js': 'text/javascript' };
const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] ?? 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
const [, , mode, out, a, b, c] = process.argv;
(async () => {
  await new Promise(r => server.listen(0, r));
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const scale = mode === 'frames' ? Number(c ?? 2) : 0.5;
  const p = await (await browser.newContext({ viewport: { width: 540, height: 960 }, deviceScaleFactor: scale })).newPage();
  p.on('pageerror', e => { console.error(e.message); process.exit(1); }); p.setDefaultTimeout(0);
  await p.goto(`http://localhost:${server.address().port}/pajatso/film.html`); await p.waitForFunction(() => window.__ready);
  if (mode === 'sound') { fs.writeFileSync(out, Buffer.from(await p.evaluate(() => __sound()), 'base64')); }
  else {
    fs.mkdirSync(out, { recursive: true });
    const total = await p.evaluate(() => __film.cut.frames), every = mode === 'sheet' ? Number(a ?? 15) : 1, from = mode === 'sheet' ? 0 : Number(a), to = mode === 'sheet' ? total : Math.min(total, Number(b));
    if (from === 0) console.log(await p.evaluate(() => __film.cut.cuts.map(k => `${k.f0} ${k.secs.toFixed(2)}s step ${k.from}`).join(' | ') + ` = ${__film.cut.secs}s`));
    for (let f = from; f < to; f += every) {
      await p.evaluate(f => { while (__film.f <= f) __film.next(); __draw(); }, f);
      await p.screenshot({ path: path.join(out, `${String(f).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 95 });
      if (mode === 'frames' && (f - from) % 50 === 0) console.log(f, new Date().toISOString().slice(11, 19));
    }
  }
  await browser.close(); server.close();
})().catch(e => { console.error(String(e).slice(0, 600)); process.exit(1); });
