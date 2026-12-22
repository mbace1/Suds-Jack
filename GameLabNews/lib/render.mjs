#!/usr/bin/env node
// NODE_PATH=$(npm root -g) node lib/render.mjs episodes/01-so-they-dug <out dir> [--stills 1,2.5] [--jobs 4] [--from s --to s] [--review 0]
// Renders frames, then <out dir>/picture.mp4. --from/--to (seconds) renders a part, so a long film can be done in pieces; frames already there are kept.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright'), ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, OUT = path.resolve(a[1]), FR = path.join(OUT, 'frames');
fs.mkdirSync(FR, { recursive: true }); const TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }); await new Promise((k) => srv.listen(0, k));
const b = await chromium.launch(), open = async () => { const p = await b.newPage(); p.on('pageerror', (e) => { console.error('page:', e.message); process.exitCode = 1; }); await p.goto(`http://localhost:${srv.address().port}/${a[0]}/film.html?review=${opt('review', '1')}`); await p.waitForFunction(() => window.ready, null, { timeout: 20000 }); return p; };
const save = async (p, i, f, type) => fs.writeFileSync(f, Buffer.from((await p.evaluate(([i, y]) => window.film.frame(i, y), [i, type])).split(',')[1], 'base64')), name = (i) => path.join(FR, `f${String(i).padStart(4, '0')}.jpg`);
try { const p0 = await open(), { fps, frames } = await p0.evaluate(() => ({ fps: film.fps, frames: film.frames }));
  if (opt('stills')) for (const t of opt('stills').split(',')) await save(p0, Math.round(t * fps), path.join(OUT, `still-${t}.png`), 'image/png');
  else { const J = +opt('jobs', 4), ps = [p0], lo = Math.round(opt('from', 0) * fps), hi = Math.min(frames, Math.round(opt('to', 1e6) * fps)); while (ps.length < J) ps.push(await open());
    await Promise.all(ps.map(async (p, j) => { for (let i = lo + j; i < hi; i += J) if (!fs.existsSync(name(i))) await save(p, i, name(i), 'image/jpeg'); }));
    const have = fs.readdirSync(FR).length; console.log(`${have}/${frames} frames`); if (have === frames) execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', String(fps), '-i', path.join(FR, 'f%04d.jpg'), '-c:v', 'libx264', '-crf', '19', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(OUT, 'picture.mp4')]); }
} finally { await b.close(); srv.close(); }
