#!/usr/bin/env node
// Render Toko newscaster clips: NODE_PATH=$(npm root -g) node render.mjs <outdir> [--clips a,b] [--colors PINK,LIME] [--layouts desk,slot,head] [--still t]
// Serves the repo root; each clip → PNG frames → mp4 (desk), webm with alpha + green mp4 (slot, head).
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module'; import { execFileSync } from 'node:child_process';
const require = createRequire(import.meta.url), HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../../../../..');
const argv = process.argv.slice(2), OUT = path.resolve(argv[0]), arg = (n, d) => { const i = argv.indexOf('--' + n); return i >= 0 ? argv[i + 1] : d; };
const CLIPS = arg('clips', 'open,idle,nod,wow,think,laugh,nope,throw,back,outro').split(','), COLORS = arg('colors', 'PINK').split(','), LAYOUTS = arg('layouts', 'desk').split(','), STILL = arg('still', null), EXTRA = arg('query', ''), TAG = arg('tag', '');   // --query 'mask=white' --tag white
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.woff': 'font/woff', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(ROOT)) { r.writeHead(403); r.end(); return; }
  fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
await new Promise((res) => srv.listen(0, res));
const { chromium } = require('playwright');
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ff = (...a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a]);
try {
  for (const layout of LAYOUTS) for (const color of COLORS) for (const clip of CLIPS) {
    if (layout === 'slot' && !['idle', 'nod', 'wow', 'laugh', 'think', 'nope'].includes(clip)) continue;
    if (layout === 'head' && !['idle', 'nod', 'wow', 'laugh', 'think', 'nope'].includes(clip)) continue;
    const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } }); page.on('console', (m) => { if (m.type() === 'error') console.error('page:', m.text()); });
    await page.goto(`http://localhost:${srv.address().port}/radiofree/studio/art-motion/gl/tokoclips/index.html?clip=${clip}&color=${color}&layout=${layout}${EXTRA ? '&' + EXTRA : ''}`);
    await page.waitForFunction('window.__ready || window.__failed', null, { timeout: 120000 });
    const fail = await page.evaluate('window.__failed'); if (fail) throw new Error(fail);
    const info = await page.evaluate('({ frames: __clip.frames, fps: __clip.fps })'), name = `gl-toko-${layout}-${color.toLowerCase()}${TAG ? '-' + TAG : ''}-${clip}`, dir = path.join(OUT, '_frames', name);
    fs.mkdirSync(dir, { recursive: true });
    if (STILL !== null) { const b = await page.evaluate(`__clip.frame(${Math.round(+STILL * info.fps)})`); fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(b.split(',')[1], 'base64')); await page.close(); console.log('still', name); continue; }
    const t0 = Date.now();
    for (let i = 0; i < info.frames; i++) { const b = await page.evaluate(`__clip.frame(${i})`); fs.writeFileSync(path.join(dir, `f${String(i).padStart(4, '0')}.png`), Buffer.from(b.split(',')[1], 'base64')); }
    await page.close();
    const src = ['-framerate', String(info.fps), '-i', path.join(dir, 'f%04d.png')], sub = path.join(OUT, layout, color.toLowerCase()); fs.mkdirSync(sub, { recursive: true });
    if (layout === 'desk') ff(...src, '-c:v', 'libx264', '-crf', '18', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(sub, name + '.mp4'));
    else { ff(...src, '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-b:v', '0', '-crf', '24', '-auto-alt-ref', '0', path.join(sub, name + '-alpha.webm'));
      ff(...src, '-f', 'lavfi', '-i', `color=c=0x00ff00:s=${layout === 'head' ? '720x720' : '1080x1920'}:r=${info.fps}`, '-filter_complex', '[1][0]overlay=shortest=1:format=auto', '-c:v', 'libx264', '-crf', '16', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(sub, name + '-green.mp4')); }
    fs.rmSync(dir, { recursive: true, force: true });
    console.log(name, info.frames, 'frames', ((Date.now() - t0) / 1000).toFixed(0) + 's');
  }
} finally { await browser.close(); srv.close(); fs.rmSync(path.join(OUT, '_frames'), { recursive: true, force: true }); }
