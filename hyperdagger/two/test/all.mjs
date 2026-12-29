// NODE_PATH=$(npm root -g) node hyperdagger/two/test/all.mjs [rules|road|page1|page2|page3] [--at=1]
// Every gate of 2.0, in the groups GitHub runs side by side. Without a name it runs them all.
// A test that no group runs is a failure here, so a new one cannot be forgotten.
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), parts = (file, n, ...more) => Array.from({ length: n }, (_, i) => [file, ...more, `--part=${i}/${n}`]), page = (...names) => names.map(n => ['page.cjs', n]);
export const GROUPS = {
  rules: [['words.mjs'], ['words.mjs', '--prove'], ['board.mjs'], ['board.mjs', '--prove'], ['reel.mjs'], ['reel.mjs', '--prove'], ...['sim.mjs', 'sea.mjs'].flatMap(f => [[f], [f, '--prove'], [f, '--curve']])],
  road: [...parts('road.mjs', 3), ...parts('road.mjs', 4, '--prove'), ...parts('road.mjs', 5, '--curve')],
  page1: page('desk', 'thumbs', 'pad', 'surf,ears', 'card,hole', 'loud,tiles', 'giant', 'seasons'),
  page2: page('sealoud,seatiles', 'door', 'convoy,gaze', 'torn,roadtiles', 'roadears,roadloud'),
  page3: [...page('replay,finish', 'refused,world', 'tongues'), ['offline.cjs'], ['sound.cjs'], ['sound.cjs', '--prove']],
};
const HELP = ['all.mjs', 'bot.mjs', 'bots.mjs', 'driver.mjs', 'leeway.mjs', 'sailor.mjs'];   // players and arithmetic, not gates
const every = Object.values(GROUPS).flat(), lost = fs.readdirSync(here).filter(f => /\.[cm]js$/.test(f) && !HELP.includes(f) && !every.some(s => s[0] === f));
const asked = new Set(every.filter(s => s[0] === 'page.cjs').flatMap(s => s[1].split(','))), list = /, all = \{([^}]*)\}, parts/.exec(fs.readFileSync(path.join(here, 'page.cjs'), 'utf8'))?.[1].split(',').map(s => s.split(':')[0].trim());
if (!list) lost.push('the list of parts in page.cjs'); else lost.push(...list.filter(p => !asked.has(p)).map(p => 'page.cjs ' + p), ...[...asked].filter(p => !list.includes(p)).map(p => `page.cjs has no ${p}`));
const want = process.argv.slice(2).filter(a => !a.startsWith('--')), at = Number(process.argv.find(a => a.startsWith('--at='))?.slice(5)) || (want.length && !want.some(g => g.startsWith('page')) ? 2 : 1), odd = want.filter(g => !GROUPS[g]);
if (lost.length || odd.length) { console.log(lost.length ? `FAIL no group runs: ${lost.join(', ')}` : `FAIL no such group: ${odd.join(', ')}`); process.exit(1); }
// a page is played in real time, so its groups go one at a time unless you ask: two at once starve each other on a small machine
const todo = (want.length ? want : Object.keys(GROUPS)).flatMap(g => GROUPS[g]), red = [];
const run = s => new Promise(done => { const t = Date.now(), p = spawn(process.execPath, [path.join(here, s[0]), ...s.slice(1)]); let out = ''; const stop = setTimeout(() => { out += '\nstopped after ten minutes'; p.kill('SIGKILL'); }, 600e3); p.stdout.on('data', d => out += d); p.stderr.on('data', d => out += d); p.on('close', code => { clearTimeout(stop); const good = code === 0; if (!good) red.push(s.join(' ')); console.log(`${good ? 'ok  ' : 'FAIL'} ${s.join(' ')}  ${((Date.now() - t) / 1000).toFixed(0)} s${good ? '' : '\n' + out.trimEnd().replace(/^/gm, '     ')}`); done(); }); });
await Promise.all(Array.from({ length: at }, async () => { while (todo.length) await run(todo.shift()); }));
console.log(red.length ? `${red.length} failed: ${red.join(' | ')}` : 'all good'); process.exit(red.length ? 1 : 0);
