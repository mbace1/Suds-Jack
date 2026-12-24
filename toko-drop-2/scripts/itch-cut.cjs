// itch-cut.cjs — joins itch-film.cjs's shots into the trailer: the title song, every shot's own sounds, the logo and "Toko"
// (the owner, 23 Dec 2026: the only credit) over the end. Needs ffmpeg.
//   NODE_PATH=$(npm root -g) node scripts/itch-cut.cjs . <shotsdir> <out.mp4>
const path = require('path'), http = require('http'), fs = require('fs'), { execFileSync } = require('child_process'); const { chromium } = require('playwright');
const ROOT = path.resolve(process.argv[2]), SH = path.resolve(process.argv[3]), OUT = path.resolve(process.argv[4]), FPS = 30;
const ORDER = ['carve', 'carve2', 'laser', 'shotgun', 'burst', 'flood', 'pincer', 'w2', 'w3', 'w5', 'w6', 'w7', 'w8', 'stamp', 'cal', 'omega', 'end'];
const LIM = { carve: 54, carve2: 54, cal: 60, omega: 128 }, SKIP = { stamp: 18 };
const work = path.join(path.dirname(OUT), 'cut'); fs.rmSync(work, { recursive: true, force: true }); fs.mkdirSync(work, { recursive: true });
let n = 0; const ev = [], at = {};
for (const s of ORDER) { const d = path.join(SH, s), fr = fs.readdirSync(d).filter((f) => f.endsWith('.jpg')).sort().slice(SKIP[s] ?? 0, LIM[s] ?? 999), k0 = SKIP[s] ?? 0; at[s] = n / FPS;
  for (const e of JSON.parse(fs.readFileSync(path.join(d, 'events.json')))) if (e.f >= k0 && e.f - k0 < fr.length) ev.push({ t: (n + e.f - k0) / FPS, e: e.e }); fr.forEach((f) => fs.symlinkSync(path.join(d, f), path.join(work, String(n++).padStart(5, '0') + '.jpg'))); }
const D = n / FPS; console.log(`${n} frames, ${D} s, ${ev.length} sounds`, Object.entries(at).map(([k, v]) => `${k} ${v.toFixed(1)}`).join('  '));
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; fs.readFile(path.join(ROOT, p), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.html') ? 'text/html' : p.endsWith('.json') ? 'application/json' : 'application/octet-stream' }); r.end(b); }); });
server.listen(0, async () => {
  const browser = await chromium.launch(); const page = await browser.newPage(); page.on('pageerror', (e) => console.log('PAGE', e.message));
  await page.route('**/blank.html', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' })); await page.goto(`http://127.0.0.1:${server.address().port}/blank.html`);
  const script = [{ at: 0, level: 3 }, { at: at.flood, level: 4 }, { at: at.stamp, level: 2 }, { at: at.cal, level: 3 }, { at: at.omega, level: 4 }, { at: at.end, level: 4 }];
  const enc = `const b64 = (b) => { let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); };`;
  fs.writeFileSync(path.join(work, 'song.wav'), Buffer.from(await page.evaluate(`(async () => { ${enc} const { renderMusicWav } = await import('/js/music.js?v=197'); return b64(await renderMusicWav('title', { seconds: ${D + 1}, script: ${JSON.stringify(script)} })); })()`), 'base64'));
  fs.writeFileSync(path.join(work, 'sfx.f32'), Buffer.from(await page.evaluate(`(async () => { ${enc} const { Sound } = await import('/js/audio.js?v=197'); const ev = ${JSON.stringify(ev)}, rate = 44100, ctx = new OfflineAudioContext(1, Math.ceil(${D + 1} * rate), rate), s = new Sound(); s.attach(ctx);
    const by = new Map(); for (const x of ev) { const k = Math.round(x.t * 30); (by.get(k) ?? by.set(k, []).get(k)).push(x.e); }
    for (const [k, es] of by) ctx.suspend(k / 30 + 0.002).then(() => { for (const e of es) s.event(e); ctx.resume(); });
    const b = await ctx.startRendering(); return b64(new Uint8Array(b.getChannelData(0).buffer)); })()`), 'base64'));
  await browser.close(); server.close();
  const f = `[0:v]fade=t=in:st=0:d=0.2,fade=t=out:st=${(D - 0.5).toFixed(2)}:d=0.5[v0];[3:v]scale=560:-1,format=rgba,fade=t=in:st=${(at.end + 0.6).toFixed(2)}:d=0.4:alpha=1[lg];[v0][lg]overlay=(W-w)/2:(H-h)/2-90:shortest=1,`
    + `drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf:text='FREE IN YOUR BROWSER':fontsize=34:fontcolor=white:borderw=3:bordercolor=black@0.8:x=(w-tw)/2:y=h*0.68:enable='gte(t,${(at.end + 1.2).toFixed(2)})',`
    + `drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf:text='Toko':fontsize=40:fontcolor=0xffb468:borderw=3:bordercolor=black@0.8:x=(w-tw)/2:y=h*0.77:enable='gte(t,${(at.end + 1.2).toFixed(2)})',format=yuv420p[v];`
    + `[1:a]aformat=channel_layouts=stereo[m];[2:a]aformat=channel_layouts=stereo,volume=${process.env.SFX || 0.8}[x];[m][x]amix=inputs=2:normalize=0,atrim=0:${D},loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000,afade=t=in:st=0:d=0.1,afade=t=out:st=${(D - 1).toFixed(2)}:d=1[a]`;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', path.join(work, '%05d.jpg'), '-i', path.join(work, 'song.wav'), '-f', 'f32le', '-ar', '44100', '-ac', '1', '-i', path.join(work, 'sfx.f32'), '-loop', '1', '-framerate', '30', '-t', String(D), '-i', path.join(ROOT, 'scripts/itch-logo-1x.png'),
    '-filter_complex', f, '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'medium', '-crf', '24', '-c:a', 'aac', '-b:a', '192k', '-t', String(D), '-movflags', '+faststart', OUT]);
  console.log(`✔ ${OUT} ${(fs.statSync(OUT).size / 1e6).toFixed(1)} MB`);
});
