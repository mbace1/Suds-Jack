// Packs the game for the road.  node gameoflife/next/pack.mjs [--check]
// Walks everything index.html asks for and writes the list, with fingerprints,
// into sw.js. Run it after any change; the gate runs --check.
import { readFileSync as read, writeFileSync } from 'fs';
import { createHash } from 'crypto';
const at = f => new URL(f.split('?')[0], import.meta.url), seen = new Map(), print = f => 'sha256-' + createHash('sha256').update(read(at(f))).digest('base64');
const ASKS = { html: /(?:src|href)="([^"#]+)"/g, css: /url\(['"]?([^'")]+)/g, js: /(?:from\s*|import\s*\(?\s*)['"](\.[^'"]+)['"]/g, webmanifest: /"src":\s*"([^"]+)"/g };
function visit(f) {
  if (seen.has(f)) return; seen.set(f, print(f)); const re = ASKS[f.split('?')[0].split('.').pop()]; if (!re) return;
  const base = new URL(f, 'http://x/a/b/c/'); for (const [, g] of read(at(f), 'utf8').matchAll(re)) { const u = new URL(g, base), p = u.pathname; visit((p.startsWith('/a/b/c/') ? p.slice(7) : '../' + p.slice(5)) + u.search); }
}
visit('index.html'); const list = [...seen].sort(([a], [b]) => a < b ? -1 : 1), sw = at('sw.js'), was = read(sw, 'utf8');
const version = createHash('sha256').update(JSON.stringify(list)).digest('hex').slice(0, 10);
const is = was.replace(/const FILES = \{[\s\S]*?\};/, () => `const FILES = {\n${list.map(([f, h]) => `  '${f}': '${h}',`).join('\n')}\n};`).replace(/const CACHE = 'gol2-[^']*'/, `const CACHE = 'gol2-${version}'`);
if (process.argv.includes('--check')) { if (is !== was) { console.log('sw.js is behind the files it keeps: run node gameoflife/next/pack.mjs'); process.exit(1); } console.log(`pack: ${list.length} files, all as saved in sw.js`); }
else { writeFileSync(sw, is); console.log(`packed ${list.length} files as ${version}, ${(list.reduce((a, [f]) => a + read(at(f)).length, 0) / 1024).toFixed(0)} KB`); }
