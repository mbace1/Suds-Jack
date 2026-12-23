// When did a cabinet last move? The floor is ordered on scripts/versions.mjs's
// answer, so this builds a small site with a history and asks it.
//   node test/versions-dates.mjs
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const HERE = import.meta.dirname;
const root = mkdtempSync(path.join(tmpdir(), 'versions-dates-'));
const put = (f, s) => { mkdirSync(path.join(root, path.dirname(f)), { recursive: true }); writeFileSync(path.join(root, f), s); };
const git = (when, ...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...a],
  { cwd: root, stdio: 'pipe', env: { ...process.env, GIT_AUTHOR_DATE: when, GIT_COMMITTER_DATE: when } });
const commit = (day, msg) => { const at = `${day}T12:00:00Z`; git(at, 'add', '-A'); git(at, 'commit', '-qm', msg); };

const GAMES = ['one', 'two', 'three', 'four', 'five'];
const page = (n, body = '') => `<script type="module" src="../hub/shell.js?v=${n}"></script>\n<script type="module" src="js/main.js?v=1"></script>\n${body}`;
const shell = n => { for (const g of GAMES) put(`${g}/index.html`, page(n)); };

let ok = 0, bad = 0;
const check = (name, pass) => { console.log(`${pass ? '  ok  ' : ' FAIL '} ${name}`); if (pass) ok++; else bad++; };

try {
  git('2026-01-01T12:00:00Z', 'init', '-q');
  put('hub/games.js', `export const GAMES = ${JSON.stringify([
    ...GAMES.map(id => ({ id, title: id, path: `${id}/` })),
    { id: 'paged', title: 'paged', path: 'paged/act1.html' },
  ])};\n`);
  for (const g of GAMES) { put(`${g}/VERSIONS.md`, '## v1 — 2026-01-01\n'); put(`${g}/js/main.js`, 'export const a = 1;\n'); }
  put('five/VERSIONS.md', '# no dated heading\n');
  put('paged/act1.html', 'one\n'); put('paged/VERSIONS.md', '## v3 — 2026-01-01\n');
  shell(1);
  put('hub/versions.json', JSON.stringify(Object.fromEntries([...GAMES, 'paged'].map(id => [id, { v: '1', n: 1000 }]))));
  commit('2026-01-01', 'the site');

  // a game's own release, with the shell's new number written into every page
  shell(2); put('one/js/main.js', 'export const a = 2;\n');
  commit('2026-02-01', 'one v2');
  // a narrow one
  put('two/js/main.js', 'export const a = 3;\n');
  commit('2026-03-01', 'two v2');
  // a site-wide pass that touches no game's own code
  shell(3); for (const g of GAMES) put(`${g}/sw.js`, `const LIST = ['../toko/js/a.js?v=3'];\n`);
  commit('2026-04-01', 'the shell moves');
  // a page of a cabinet whose path names a file
  put('paged/act1.html', 'two\n');
  commit('2026-05-01', 'paged v3');

  execFileSync('node', [path.join(HERE, '..', 'scripts', 'versions.mjs'), root, '--dates'], { stdio: 'pipe' });
  const v = JSON.parse(readFileSync(path.join(root, 'hub/versions.json'), 'utf8'));
  check('a release inside a commit that touches every folder counts for its own game', v.one.d === '2026-02-01T12:00');
  check('and for nobody else in it', v.three.d === '2026-01-01T12:00' || v.three.d === '2026-01-01');
  check('a narrow release counts', v.two.d === '2026-03-01T12:00');
  check('a new shared number and a worker\'s list are not an update', !Object.values(v).some(x => x.d?.startsWith('2026-04')));
  check('a path that names a page is read from its folder', v.paged.d === '2026-05-01T12:00');
  check('no version number was moved', Object.values(v).every(x => x.v === '1' && x.n === 1000));
} finally { rmSync(root, { recursive: true, force: true }); }

console.log(`\n${ok} passed, ${bad} failed`);
process.exit(bad ? 1 : 0);
