// Collect every project's version number into one file the arcade can read.
//
//   node scripts/versions.mjs [siteRoot]      -> writes <siteRoot>/hub/versions.json
//
// Toko Drop has kept a real version system for a long time: a VERSIONS.md log
// with a `## vN — date` entry per release, and a `?v=N` cache-bust token
// carried across its module graph by scripts/bump-version.sh. The two numbers
// are deliberately different — the token tracks every module-graph change, the
// version is the public release number.
//
// This extends that to the whole floor without touching the tooling that
// already works. It does not invent numbers or ask each project to declare
// one: it reads what is already there, in that order of preference.
//
//   1. <game>/VERSIONS.md   the first `## vN` heading — the public number
//   2. <game>/index.html    the `?v=N` module token — what a project has
//                           before anyone starts writing a log for it
//
// Run it at deploy time. A project that gains a VERSIONS.md later starts
// reporting its release number instead of its token, with no other change.

import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(process.argv[2] ?? path.join(HERE, '..'));

const { GAMES } = await import(pathToFileURL(path.join(ROOT, 'hub', 'games.js')).href);

// DECIMAL VERSIONS (2026-08-14). A heading may be `## v15` or `## v15.2`:
// the integer is a milestone, the decimal an increment on it. Both are read
// here, and both come back as a PAIR:
//
//   { v: '15.2',  n: 15002 }
//         ^label        ^sort key
//
// Two numbers rather than one, because a single one cannot do both jobs.
// A string cannot be compared (`'15.10' > '15.9'` is false, lexically), and
// a float cannot be displayed (`15.10` and `15.1` are the same number, and
// `15.0` prints as `15`). The label is what a reader sees; the key is what
// the hub's "this moved" diff sorts on. minor is capped at 999.
//
// A SERIES-LETTER heading is read too — `# C.19 — Night Shift` is release 19
// of Option C, and the cabinet already launches it with `release=19`. Left
// unread, the only number anyone could put on that cabinet was typed by hand
// into versions.json, which is the third-place-a-number-lives problem this
// file exists to remove; and with no log, --repair would have offered the
// page's `?v=4` CACHE TOKEN instead. `## vN` still wins when a log has both.
function topOf(file) {
  if (!existsSync(file)) return null;
  const src = readFileSync(file, 'utf8');
  const m = src.match(/^##\s*v(\d+)(?:\.(\d+))?/m)
    ?? src.match(/^#{1,2}\s*[A-Z]\.(\d+)(?:\.(\d+))?\b/m);
  if (!m) return null;
  return ver(m[1], m[2]);
}

function ver(major, minor) {
  const M = Number(major), mn = minor === undefined ? null : Number(minor);
  if (!Number.isFinite(M)) return null;
  return {
    v: mn === null ? String(M) : `${M}.${minor}`,
    n: M * 1000 + Math.min(999, mn ?? 0),
  };
}

// Toko Drop's log lives at the site root rather than inside its folder — it
// was there before there was a floor to be one of. Rather than move a file
// another release process writes to, read the root log's own H1 and give it to
// the project it names.
function rootLogOwner() {
  const f = path.join(ROOT, 'VERSIONS.md');
  if (!existsSync(f)) return null;
  const h1 = readFileSync(f, 'utf8').match(/^#\s*(.+?)\s*(?:—|-|$)/m);
  if (!h1) return null;
  const norm = t => t.toLowerCase().replace(/[^a-z0-9]/g, '');
  const owner = GAMES.find(g => norm(g.title) === norm(h1[1]));
  return owner ? { id: owner.id, v: topOf(f) } : null;   // v is the {v,n} pair
}

// The cabinet's own folder first, then its PROJECT's. A catalogue path can
// point deep into a project — optionc-lab opens `piritori-c17/web/crew-run/`
// while its log is `piritori-c17/VERSIONS.md` — and a log anywhere in the
// project is a better answer than a cache token next to the page.
function fromLog(dir) {
  const top = path.join(ROOT, path.relative(ROOT, dir).split(path.sep)[0]);
  for (const d of dir === top ? [dir] : [dir, top]) {
    const r = topOf(path.join(d, 'VERSIONS.md'));
    if (r) return { ...r, from: 'VERSIONS.md' };
  }
  return null;
}

function fromToken(dir) {
  const f = path.join(dir, 'index.html');
  if (!existsSync(f)) return null;
  const html = readFileSync(f, 'utf8');
  // the game's own entry module, not the shared shell one level up
  const tokens = [...html.matchAll(/src="(?!\.\.\/)[^"]*?\?v=(\d+)"/g)].map(m => Number(m[1]));
  if (!tokens.length) return null;
  // a token is an integer by design (see the header): it tracks module-graph
  // churn, not releases, so it has no minor part to carry
  return { ...ver(Math.max(...tokens)), from: 'cache token' };
}

// Not every project on the floor is a cabinet. The brand — the mark, the
// sting, the signature and the counter at the top of the hub — ships like one
// and breaks like one, so it gets a number the same way. It is named here
// rather than found by scanning, because "a directory with a VERSIONS.md in
// it" would sweep up anything anybody ever left lying around.
const EXTRA = [
  { id: 'toko', path: 'toko/' },
  // Toko Live is the room's HOST, injected onto the floor by
  // hub/toko-cabinet-dom.js rather than named in the catalogue — so it is
  // not in GAMES and would never be numbered, which is how its release
  // number came to live as a hand-typed DOM string.
  { id: 'tokolive', path: 'toko-live/' },
];

// ── WHEN a cabinet last moved (owner, 2026-11-11: "always keep most recently
// updated at the top of hub") ──────────────────────────────────────────────
// A number says WHAT shipped, not WHEN, and the floor is sorted by when. Two
// witnesses, and the later one wins:
//
//   the log    the date on its newest heading (`## v62 — 2026-11-11`), the
//              day somebody said a release happened
//   git        the newest commit that touched the cabinet's folder, which
//              catches a deploy whose log line never moved
//
// A commit that touches more than WIDE top-level folders is not evidence
// about any one of them BY ITSELF: a deploy that moves one shared token
// (hub/shell.js?v=N) rewrites every game's index.html, and counting those
// would sort the floor by the last time somebody deployed anything.
//
// It is not evidence of NOTHING either, and throwing it away whole was a
// fault (2026-12-23): once the deploy tool renumbered the shell on every run,
// the release of the game itself arrived in exactly such a commit. TURF v45
// shipped that way on the 23rd and stayed filed under its log's date, 29
// September. So a wide commit is read folder by folder: it counts for a
// cabinet when that cabinet's own files really changed, with the ?v= tokens
// taken out and its docs, its page's shared hub/toko lines and its offline
// worker's list left out.
const WIDE = 3;   // a commit touching more top-level folders than this is read folder by folder
const ISO = /\b(20\d\d-\d\d-\d\d)\b/;
function logDate(file) {
  if (!existsSync(file)) return null;
  const head = readFileSync(file, 'utf8').split('\n')
    .find(l => /^##\s*v\d/.test(l) || /^#{1,2}\s*[A-Z]\.\d/.test(l));
  const m = head && head.match(ISO);
  return m ? m[1] : null;
}
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] });
let inGit = true;
try { git('rev-parse', '--git-dir'); } catch { inGit = false; }

// each commit's files, asked for once: thirty cabinets walk the same history
const FILES = new Map();
function filesOf(sha) {
  if (!FILES.has(sha)) {
    let files = [];
    try { files = git('diff-tree', '--no-commit-id', '--name-only', '-r', '--root', sha).split('\n').filter(Boolean); } catch { /* unreadable: no evidence */ }
    FILES.set(sha, files);
  }
  return FILES.get(sha);
}

// Did this commit change the cabinet, or only a number it shares with every
// other one? `files` are its files under one folder.
const TOKEN = /\?v=[\w.]+/g;
const SHARED = /(?:^|[^\w])(?:\.\.\/)+(?:hub|toko)\//;   // ../hub/shell.js, ../toko/js/signature.js
function reallyMoved(sha, files) {
  const own = files.filter(f => !f.endsWith('.md') && path.basename(f) !== 'sw.js');
  if (!own.length) return false;
  let patch = '';
  try { patch = git('diff-tree', '--no-commit-id', '-p', '-U0', '-r', sha, '--', ...own); } catch { return false; }
  for (const part of patch.split(/^diff --git /m).slice(1)) {
    // a picture or a model has no lines to compare: it is new bytes, so it moved
    if (/^(?:Binary files |GIT binary patch)/m.test(part)) return true;
    const side = mark => part.split('\n')
      .filter(l => l[0] === mark && !l.startsWith(mark.repeat(3)) && !SHARED.test(l))
      .map(l => l.slice(1).replace(TOKEN, '').trim()).join('\n');
    if (side('+') !== side('-')) return true;
  }
  return false;
}

// `since` is the log's own date. The later of the two witnesses wins, so a
// commit from before that day cannot change the answer. What comes back is the
// minute (UTC), not only the day: five cabinets shipped on 2026-12-23, and a
// bare day left the top of the floor to catalogue order. A minute sorts after
// its own bare day as text, which is how hub.js compares them.
function gitDate(dir, since) {
  if (!inGit) return null;
  const rel = path.relative(ROOT, dir) || '.';
  let lines = [];
  try { lines = git('log', '--no-merges', '-n', '300', '--format=%H %ct %p', '--', rel).trim().split('\n').filter(Boolean); }
  catch { return null; }
  for (const line of lines) {
    const [sha, secs, parent] = line.split(' ');
    const when = new Date(secs * 1000).toISOString().slice(0, 16);
    if (since && when.slice(0, 10) < since) return null;
    const files = filesOf(sha);
    // a commit that only touched this cabinet's docs (a plan, a handoff) is
    // not an update anybody playing it would notice
    const mine = files.filter(f => rel === '.' || f === rel || f.startsWith(rel + '/'));
    if (!mine.length || mine.every(f => f.endsWith('.md'))) continue;
    // no parent is the first commit, or the edge of a shallow clone, where
    // every file looks new
    const wide = new Set(files.map(f => f.split('/')[0])).size > WIDE;
    if (wide && (!parent || !reallyMoved(sha, mine))) continue;
    return when;
  }
  return null;
}
function dateOf(dir, logFile) {
  const top = path.join(ROOT, path.relative(ROOT, dir).split(path.sep)[0]);
  const fromLog = logFile ? logDate(logFile)
    : (logDate(path.join(dir, 'VERSIONS.md')) ?? logDate(path.join(top, 'VERSIONS.md')));
  const fromGit = gitDate(top, fromLog);
  const all = [fromLog, fromGit].filter(Boolean).sort();
  return all.length ? all.at(-1) : null;
}

const rootLog = rootLogOwner();
const out = {};
const dates = {};   // apart from `out`: a build with no log and no token still moved on a day
const dirs = {};
const missing = [];
for (const g of [...GAMES, ...EXTRA]) {
  // A catalogue `path` is a URL, not a directory: Flash Prince's is
  // `flashprince/#flooded-city`, because the cabinet deep-links into the game.
  // Joining that onto ROOT asks for a folder named `#flooded-city`, which is
  // never there — so the cabinet was reported as unsourceable on every run
  // while its log sat in plain sight one level up, and the number in
  // versions.json (v68, correct) was flagged as drift nobody could fix.
  // It can also name a page: Piritori opens `piritori/act1.html`, so the
  // project is the folder that page is in.
  let dir = path.join(ROOT, g.path.split(/[#?]/)[0]);
  if (existsSync(dir) && statSync(dir).isFile()) dir = path.dirname(dir);
  if (!existsSync(dir) || !statSync(dir).isDirectory()) { missing.push(`${g.id} (not here)`); continue; }
  const owned = rootLog && rootLog.id === g.id && rootLog.v
    ? { v: rootLog.v.v, n: rootLog.v.n, from: 'VERSIONS.md' } : null;
  const found = owned ?? fromLog(dir) ?? fromToken(dir);
  const d = dateOf(dir, owned ? path.join(ROOT, 'VERSIONS.md') : null);
  if (d) dates[g.id] = d;
  if (!found) { missing.push(`${g.id} (no log, no token)`); continue; }
  out[g.id] = d ? { ...found, d } : found;
  dirs[g.id] = { dir, root: !!owned };
}

const dest = path.join(ROOT, 'hub', 'versions.json');

// --dates refreshes ONLY the `d` of each entry and leaves every number alone,
// so it is the one write that is safe on the deployed tree (see --check
// below for why a plain regeneration there is not). The daily job runs it.
if (process.argv.includes('--dates')) {
  const was = existsSync(dest) ? JSON.parse(readFileSync(dest, 'utf8')) : {};
  const moved = [];
  for (const [id, w] of Object.entries(was)) {
    const d = dates[id];
    if (d && d !== w.d) { moved.push(`${id}: ${w.d ?? '-'} -> ${d}`); w.d = d; }
  }
  if (moved.length) writeFileSync(dest, JSON.stringify(was, null, 2) + '\n');
  console.log(`${path.relative(process.cwd(), dest)}: ${moved.length} date(s) changed`);
  for (const m of moved) console.log('  ' + m);
  process.exit(0);
}

// --check reports instead of writing, and this is not a nicety. On the DEPLOYED
// tree a regeneration is destructive: gh-pages does not carry every project's
// log, so the run reads a token or nothing and quietly moves cabinets — eight
// of them on the last attempt, most of them BACKWARDS. Four separate deploys
// have now hand-edited around that and written "worth someone's attention" in
// the commit message. So a deploy runs --check, which says what disagrees and
// changes nothing, and only a tree that owns every log runs the writer.
if (process.argv.includes('--check')) {
  const was = existsSync(dest) ? JSON.parse(readFileSync(dest, 'utf8')) : {};
  const bad = [];
  for (const [id, r] of Object.entries(out)) {
    const w = was[id];
    if (!w) { bad.push(`${id}: absent from versions.json, tree says v${r.v}`); continue; }
    // A number differing is only news when the tree can SOURCE it. Where the
    // tree has no log, versions.json is the better authority — that is the
    // deployed case, and overwriting it is the bug this flag exists to stop.
    if (r.from === 'VERSIONS.md' && String(w.v) !== String(r.v)) {
      // WHICH WAY it disagrees is the whole diagnosis, and it decides the fix.
      //
      // The log AHEAD of versions.json means the log is right: a release
      // shipped and nobody moved the number. Safe to take.
      //
      // The log BEHIND means the opposite — the code shipped and its log did
      // not travel with it, so the log is a stale copy and taking it would
      // move the cabinet BACKWARDS. The arcade tags what moved by diffing
      // these numbers against the ones you last saw, so a number going
      // backwards is worse than one standing still. That is the direction a
      // plain regeneration took eight cabinets in, and why this flag exists.
      const dir = r.n > w.n ? 'log is AHEAD — take it' : 'log is BEHIND — it did not travel with the deploy, do NOT take it';
      bad.push(`${id}: versions.json v${w.v}, its log says v${r.v}  (${dir})`);
    }
  }
  // `inRepo: false` says the cabinet's source lives in another repository —
  // toko-drop-godot and piritori-godot are both built elsewhere and their
  // numbers are written here by hand. A tree that cannot source one of those
  // is not drifting, it is doing exactly what the flag says, and reporting it
  // every run trains people to read past the list.
  const elsewhere = new Set(GAMES.filter(g => g.inRepo === false).map(g => g.id));
  for (const [id, w] of Object.entries(was)) {
    if (!out[id] && elsewhere.has(id)) continue;
    if (!out[id]) bad.push(`${id}: in versions.json (v${w.v}) but the tree cannot source it`);
    else if (w.from === 'VERSIONS.md' && out[id].from !== 'VERSIONS.md') {
      bad.push(`${id}: versions.json claims a log this tree does not have`);
    }
  }
  // --repair takes the safe half: a log AHEAD of the file, and a cabinet the
  // file never knew about. It never moves a number backwards and never
  // invents a source, so the half that needs a person is left for a person —
  // which is the difference between this and the regeneration that has been
  // reverted four times.
  if (bad.length && process.argv.includes('--repair')) {
    const fixed = [];
    for (const [id, r] of Object.entries(out)) {
      const w = was[id];
      if (!w) { was[id] = r; fixed.push(`${id}: added at v${r.v}`); continue; }
      if (r.from === 'VERSIONS.md' && r.n > w.n) {
        fixed.push(`${id}: v${w.v} -> v${r.v}`);
        was[id] = r;
      }
    }
    if (fixed.length) {
      writeFileSync(dest, JSON.stringify(was, null, 2) + '\n');
      console.log(`${path.relative(process.cwd(), dest)}: repaired ${fixed.length}`);
      for (const f of fixed) console.log('  ' + f);
    }
    const left = bad.filter(b => /BEHIND|does not have/.test(b));
    if (left.length) {
      console.log('  left alone, these need a person:');
      for (const l of left) console.log('    ' + l);
    }
    process.exit(0);
  }

  if (bad.length) {
    console.error(`${path.relative(process.cwd(), dest)} disagrees with the tree:`);
    for (const b of bad) console.error('  ' + b);
    process.exit(1);
  }
  console.log(`${path.relative(process.cwd(), dest)}: agrees with the tree (${Object.keys(out).length} projects)`);
  process.exit(0);
}

writeFileSync(dest, JSON.stringify(out, null, 2) + '\n');

const shown = Object.entries(out).map(([id, r]) => `${id} v${r.v} (${r.from})`);
console.log(`${path.relative(process.cwd(), dest)}: ${shown.length} projects`);
for (const line of shown) console.log('  ' + line);
if (missing.length) console.log('  no version for: ' + missing.join(', '));
