// Films one trailer shot from the real game on a clock we control: every frame is drawn in full, however slow the machine,
// and the game's own sounds are rendered to a matching wav.
//   node shoot.cjs <shot> <out dir> <three.module.js> [width 1440] [every nth frame 1] [first frame to draw 0, to finish a shot that was cut off]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../..'), [, , name, out, three, W = 1440, nth = 1, from = 0] = process.argv, FPS = 30, H = W * 3 / 4;
const LENGTH = { hatch: 3, grow: 3, wild: 3, canyon: 2.5, stomp: 1.5, boss: 3, slide: 3.5, meadow: 2.5, clouds: 4, climb: 2.5, giant: 3, title: 3.5 };
(async () => {
  const srv = http.createServer((q, r) => { let f = path.join(root, q.url.split('?')[0]); if (f.endsWith('/')) f += 'index.html'; if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(fs.readFileSync(f)); }).listen(0);
  const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), c = await br.newContext({ viewport: { width: +W, height: H } }), p = await c.newPage();
  p.on('pageerror', e => { console.error(name, e.message); process.exit(1); }); await c.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ path: three, contentType: 'text/javascript' })); await c.route('https://fonts.g*/**', r => r.abort());
  await p.addInitScript(([secs, seed]) => {
    let now = 0, id = 0, raf = [], timers = [], n = seed; Math.random = () => { n = (n * 16807 + 11) % 2147483647; return n / 2147483647; }; performance.now = () => now; window.requestAnimationFrame = f => { raf.push(f); return ++id; };
    window.tick = ms => { now += ms; timers = timers.filter(q => q.at > now || (q.f(), false)); const l = raf; raf = []; l.forEach(f => f(now)); };
    window.setTimeout = (f, ms = 0) => { timers.push({ f, at: now + ms }); return ++id; };
    window.roll = () => { window.t0 = now; }; const off = window.offline = new OfflineAudioContext(1, 48000 * (secs + 1.5), 48000); window.t0 = Infinity;
    window.AudioContext = class { state = 'running'; sampleRate = 48000; destination = off.destination; get currentTime() { return t0 === Infinity ? 1e6 : (now - t0) / 1000; } createOscillator() { return off.createOscillator(); } createGain() { return off.createGain(); } createBuffer(...a) { return off.createBuffer(...a); } createBufferSource() { return off.createBufferSource(); } createBiquadFilter() { return off.createBiquadFilter(); } resume() {} };
  }, [LENGTH[name], 77 + name.length * 31]);
  await p.goto(`http://localhost:${srv.address().port}/`); while (!await p.evaluate(() => !!window.__roust)) await new Promise(r => setTimeout(r, 50)); await p.addScriptTag({ path: path.join(__dirname, 'shots.js') });
  await p.evaluate(n => stageShot(n), name); fs.mkdirSync(path.join(out, name), { recursive: true }); const N = Math.round(LENGTH[name] * FPS), t = Date.now();
  for (let i = 0; i < N; i++) { const d = await p.evaluate(([i, take]) => shootFrame(i, take), [i, i % nth === 0 && i >= from]); if (d) fs.writeFileSync(path.join(out, name, String(i).padStart(4, '0') + '.jpg'), Buffer.from(d.slice(23), 'base64')); }
  const wav = await p.evaluate(async () => { const a = (await offline.startRendering()).getChannelData(0), b = new Uint8Array(a.buffer); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); }); fs.writeFileSync(path.join(out, name + '.f32'), Buffer.from(wav, 'base64'));
  console.log(name, N, 'frames', ((Date.now() - t) / 1000).toFixed(0) + ' s'); await br.close(); srv.close();
})().catch(e => { console.error(name, e.message); process.exit(1); });
