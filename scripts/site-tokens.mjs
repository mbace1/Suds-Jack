// The ?v= numbers, for edits made on the deployed tree itself.
//
//   node scripts/site-tokens.mjs <siteRoot> [base=origin/gh-pages] [--dry]
//
// deploy-hub.mjs numbers what this branch sends. A card, a cover or a coin-run
// line is edited on the site's own copy, and there the numbers were moved by
// hand: one forgotten and a returning visitor keeps the old file.
//
// So: every module whose bytes differ from `base` and that still carries the
// number it had there goes one up, in every file that asks for it. That changes
// those files too, so it goes round again until nothing moves. The arcade's
// worker gets a new cache name if its list changed. Nothing is committed.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const args = process.argv.slice(2), dry = args.includes('--dry');
const [root, base = 'origin/gh-pages'] = args.filter(a => a !== '--dry');
if (!root) { console.error('usage: node scripts/site-tokens.mjs <siteRoot> [base] [--dry]'); process.exit(2); }

const git = (...a) => { try { return execFileSync('git', ['-C', root, ...a], { encoding: 'latin1', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return ''; } };
const plain = t => t.replace(/\r\n/g, '\n');
const REF = /(['"`(])((?:\.{1,2}\/|\/)?[\w./-]+\.(?:js|css|mjs))\?v=(\d+)(?=['"`)])/g;
// the short URL is the front page with a <base>, so its links start at the root
const where = (f, ref) => path.posix.normalize(path.posix.join(f === 'AnotherHUB/index.html' ? '' : path.posix.dirname(f), ref));

const files = git('ls-files', '*.js', '*.html', '*.mjs').split('\n')
  .filter(f => f && !/(^|\/)(vendor|test)\//.test(f) && fs.existsSync(path.join(root, f)));
const now = new Map(files.map(f => [f, fs.readFileSync(path.join(root, f), 'latin1')]));
const was = new Map(files.map(f => [f, git('show', `${base}:${f}`)]));
const old = f => { if (!was.has(f)) was.set(f, git('show', `${base}:${f}`)); return was.get(f); };
const bytes = f => now.get(f) ?? (fs.existsSync(path.join(root, f)) ? fs.readFileSync(path.join(root, f), 'latin1') : null);

const refs = from => {
  const out = new Map();
  for (const f of files) for (const m of from.get(f).matchAll(REF)) {
    const p = where(f, m[2]);
    if (!out.has(p)) out.set(p, []);
    out.get(p).push({ f, v: Number(m[3]) });
  }
  return out;
};

const before = refs(was);
for (let moved = true; moved;) {
  moved = false;
  for (const [p, list] of refs(now)) {
    const cur = bytes(p), then = old(p);
    if (cur === null || !then || !before.has(p) || plain(cur) === plain(then)) continue;
    const top = Math.max(...before.get(p).map(r => r.v));
    if (list.every(r => r.v > top)) continue;
    const next = Math.max(top + 1, ...list.map(r => r.v));
    for (const f of new Set(list.map(r => r.f))) {
      now.set(f, now.get(f).replace(REF, (all, q, ref) => where(f, ref) === p ? `${q}${ref}?v=${next}` : all));
    }
    console.log(`${p}  ${top} -> ${next}  in ${list.length}`);
    moved = true;
  }
}

const cache = /const VERSION = 'v(\d+)'/, sw = now.get('sw.js'), swWas = was.get('sw.js');
if (sw && swWas && sw !== swWas && sw.match(cache)?.[1] === swWas.match(cache)?.[1]) {
  now.set('sw.js', sw.replace(cache, (_, n) => `const VERSION = 'v${Number(n) + 1}'`));
  console.log('sw.js  a new cache name');
}

let n = 0;
for (const f of files) {
  if (now.get(f) === fs.readFileSync(path.join(root, f), 'latin1')) continue;
  n++;
  if (!dry) fs.writeFileSync(path.join(root, f), now.get(f), 'latin1');
}
console.log(`${n} file(s) ${dry ? 'would change' : 'written'}`);
