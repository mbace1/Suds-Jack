// NODE_PATH=$(npm root -g) node gameoflife/next/render.cjs <out dir> [twelve|six|<place> [en|fi|ja]]
// Plays the trailer in a headless browser: frames to video.mp4 (silent), and
// what happened when to events.json, which sound.mjs turns into the score.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const root = path.join(__dirname, '..'), dir = process.argv[2] || '.', type = { '.js': 'text/javascript', '.html': 'text/html' };
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(root, path.normalize(q.url.split('?')[0])), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': type[path.extname(q.url.split('?')[0])] || 'application/octet-stream' }); r.end(b || ''); })).listen(0);
  const br = await chromium.launch(), p = await br.newPage(); p.on('pageerror', e => { console.error(String(e)); process.exit(1); });
  await p.goto(`http://127.0.0.1:${srv.address().port}/next/trailer.html${process.argv[3] ? `?set=${process.argv[3]}&lang=${process.argv[4] || 'en'}` : ''}`); await p.waitForFunction(() => window.frames_, null, { polling: 100, timeout: 20000 });
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', '180x320', '-r', '30', '-i', '-', '-vf', 'scale=1080:1920:flags=neighbor,format=yuv420p', '-c:v', 'libx264', '-preset', 'fast', '-crf', '17', '-tune', 'animation', path.join(dir, 'video.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] });
  let n = 0, ev; for (;;) { const r = await p.evaluate(() => window.frames_(30)); if (!r.n || n > 2400) break; ev = r.events; n += r.n; if (!ff.stdin.write(Buffer.from(r.data, 'base64'))) await new Promise(f => ff.stdin.once('drain', f)); }
  ff.stdin.end(); await new Promise(f => ff.on('close', f)); fs.writeFileSync(path.join(dir, 'events.json'), JSON.stringify({ length: n / 30, events: ev })); console.log(n / 30, 's'); console.log(ev.map(e => e.join(' ')).join(', ')); await br.close(); srv.close();
})();
