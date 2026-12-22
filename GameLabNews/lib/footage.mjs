#!/usr/bin/env node
// Official trailer clips for an episode, from Steam. node lib/footage.mjs episodes/01-so-they-dug
// Reads <episode>/footage.json: { "clips": { "name": [["<app id>", "<movie id>", start, seconds], ...] } }  (a clip may be several shots)
// Writes <episode>/footage/<name>/0001.jpg ... at 30 a second, 1014 px high. The folder is ignored by git: do not commit it.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const EP = path.resolve(process.argv[2]), OUT = path.join(EP, 'footage'), SRC = path.join(OUT, '_src'), { clips } = JSON.parse(fs.readFileSync(path.join(EP, 'footage.json'))); fs.mkdirSync(SRC, { recursive: true });
const get = (u) => execFileSync('curl', ['-sfL', '-m', '90', '-A', 'gamelabnews-research/1.0', u], { maxBuffer: 1 << 30 }), apps = {};
function movie(app, id) { const f = path.join(SRC, `${id}.mp4`); if (fs.existsSync(f)) return f; apps[app] ??= JSON.parse(get(`https://store.steampowered.com/api/appdetails?appids=${app}&l=english&cc=us`))[app].data.movies; const master = apps[app].find((m) => String(m.id) === String(id)).hls_h264, L = get(master).toString().split('\n');
  const best = L.map((l, i) => [+(l.match(/RESOLUTION=\d+x(\d+)/)?.[1] ?? 0), L[i + 1]]).filter(([h]) => h && h <= 1080).sort((a, b) => b[0] - a[0])[0][1], u = new URL(best, master), pl = get(u.href).toString(), map = pl.match(/#EXT-X-MAP:URI="([^"]+)"/)?.[1], segs = [...(map ? [map] : []), ...pl.split('\n').filter((l) => l && l[0] !== '#')];
  fs.writeFileSync(f, Buffer.concat(segs.map((s) => get(new URL(s, u).href)))); return f; }
for (const [name, shots] of Object.entries(clips)) { const d = path.join(OUT, name); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); let n = 1;
  for (const [app, id, at, sec] of shots) { const c = Math.round(sec * 30); execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-ss', String(at), '-i', movie(app, id), '-vf', 'fps=30,scale=-2:1014:flags=area', '-frames:v', String(c), '-start_number', String(n), '-q:v', '2', path.join(d, '%04d.jpg')]); n += c; } console.log(name, n - 1, 'frames', ((n - 1) / 30).toFixed(2), 's'); }
