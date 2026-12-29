// offline.cjs [FOLDER] [--check] : what the trip is made of → FILES, LATER and KEEP in sw.js.
// Walks from the pages, not from a list kept by hand. Run it after the version tokens are set.
const fs = require('fs'), path = require('path'), crypto = require('crypto'), D = path.resolve(process.argv.slice(2).find(a => a[0] !== '-') || path.join(__dirname, '..')), rd = f => fs.readFileSync(path.join(D, f), 'utf8');
const PLACES = [...rd('place/travel.js').match(/MAIN = \{([^}]*)\}/)[1].matchAll(/(\w+): (\d+)/g)].map(m => [m[1], m[2]]);
const files = new Map(), pages = ['index.html', 'chair-lab.html', ...PLACES.map(([p]) => `${p}/index.html`)], seen = new Set();
function add(from, ref) {
  const [p, q = ''] = ref.split('?'), f = path.posix.normalize(path.posix.join(path.posix.dirname(from), p)); if (f.startsWith('..') || f === 'sw.js') return;
  if (!fs.existsSync(path.join(D, f)) || fs.statSync(path.join(D, f)).isDirectory()) return; files.set(f + (q && '?' + q), f); walk(f);
}
function walk(f) {
  if (seen.has(f)) return; seen.add(f); if (!/\.(js|css|html)$/.test(f)) return; const s = rd(f).replace(/^\s*\/\/.*$/gm, '');
  if (f.endsWith('.html')) { const map = s.match(/<script type="importmap">([\s\S]*?)<\/script>/); if (map) for (const v of Object.values(JSON.parse(map[1]).imports)) if (!v.endsWith('/')) add(f, v); }
  if (f.startsWith('vendor/')) return;
  for (const m of s.matchAll(/["'(]([./\w-]+\.(?:js|css|bin|webmanifest|png|glb|mp3)(?:\?v=\d+)?)["')]/g)) if (/^\.|\//.test(m[1]) || /\.(webmanifest|png)$/.test(m[1])) add(f, m[1]);
  for (const m of s.matchAll(/`\.\/\$\{p\}(\.js\?v=\d+)`/g)) for (const n of s.match(/parts: \[([^\]]*)\]/)[1].match(/\w+/g)) add(f, './' + n + m[1]);
}
for (const p of pages) walk(p); for (const [p, v] of PLACES) add('index.html', `${p}/js/main.js?v=${v}`); if (fs.existsSync(path.join(D, 'manifest.webmanifest'))) for (const i of JSON.parse(rd('manifest.webmanifest')).icons) add('manifest.webmanifest', i.src);
const all = [...pages.map(p => [p === 'index.html' ? './' : p.replace(/index\.html$/, ''), p]), ...[...files].filter(([, f]) => !f.endsWith('.html')).map(([u, f]) => ['./' + u, f])].sort((a, b) => a[0] < b[0] ? -1 : 1);
const late = all.filter(([, f]) => f.endsWith('.mp3')), now = all.filter(([, f]) => !f.endsWith('.mp3')), h = crypto.createHash('sha1'); for (const [u, f] of all) h.update(u).update(fs.readFileSync(path.join(D, f)));
const list = a => `[\n${a.map(([u]) => `  '${u}',`).join('\n')}\n]`, was = rd('sw.js');
let s = was.replace(/const KEEP = '[^']*'/, `const KEEP = 'toko-trip-${h.digest('hex').slice(0, 10)}'`).replace(/const FILES = \[[^\]]*\]/, () => `const FILES = ${list(now)}`).replace(/const LATER = \[[^\]]*\]/, () => `const LATER = ${list(late)}`);
const size = a => (a.reduce((n, [, f]) => n + fs.statSync(path.join(D, f)).size, 0) / 1e6).toFixed(1);
if (process.argv.includes('--check')) { console.log(s === was ? 'sw.js is up to date' : 'sw.js is stale: run node toko-trip/tools/offline.cjs'); process.exit(s === was ? 0 : 1); }
fs.writeFileSync(path.join(D, 'sw.js'), s); console.log(now.length, 'files,', size(now), 'MB, and', late.length, 'later,', size(late), 'MB');
