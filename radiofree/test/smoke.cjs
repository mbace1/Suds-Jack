#!/usr/bin/env node
// Radio Free Helsinki — the gate.
//
//   node radiofree/test/smoke.cjs                    (serves ./ on a free port)
//   RFH_URL=https://mbace1.github.io/Suds-Jack/radiofree/ node radiofree/test/smoke.cjs
//
// Drives a real browser. Prefers Playwright (NODE_PATH=/opt/node22/lib/node_modules
// picks up a global install); falls back to puppeteer / puppeteer-core + CHROMIUM,
// the same convention `plates.cjs` uses.
//
// What it is FOR: this app has no build step, so nothing else notices when a
// cache token drifts, a module stops being precached, an art key stops
// existing, or a shot class quietly stops answering the interface main.js
// drives it through. Every check below is something that has actually broken.

'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const RF = path.join(ROOT, 'radiofree');

let fails = 0, checks = 0;
const ok = (name, cond, detail = '') => {
  checks++;
  if (cond) { console.log('  ok   ' + name); return true; }
  fails++;
  console.log('  FAIL ' + name + (detail ? '\n         ' + detail : ''));
  return false;
};

// ── a static server, so the gate does not depend on the network ──────────
const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.webmanifest': 'application/manifest+json', '.css': 'text/css',
};
function serve() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p.endsWith('/')) p += 'index.html';
      const file = path.join(ROOT, p);
      if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
        res.writeHead(404); res.end('nope'); return;
      }
      res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => resolve({ srv, port: srv.address().port }));
  });
}

async function launch() {
  try {
    const { chromium } = require('playwright');
    const browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 400, height: 840 } });
    return { browser, page, kind: 'playwright' };
  } catch { /* fall through */ }
  let pptr;
  try { pptr = require('puppeteer'); }
  catch {
    try { pptr = require('puppeteer-core'); }
    catch { return null; }
  }
  const opts = { args: ['--no-sandbox'] };
  if (process.env.CHROMIUM) opts.executablePath = process.env.CHROMIUM;
  const browser = await pptr.launch(opts);
  const page = await browser.newPage();
  await page.setViewport({ width: 400, height: 840 });
  return { browser, page, kind: 'puppeteer' };
}

// ── the checks that never open a browser ─────────────────────────────────
let wireFiles = [];
async function staticChecks() {
  console.log('\nshell');
  const sw = fs.readFileSync(path.join(RF, 'sw.js'), 'utf8');
  const html = fs.readFileSync(path.join(RF, 'index.html'), 'utf8');

  // WHITESPACE-TOLERANT ON PURPOSE. sw.js was reformatted to
  // `const VERSION='v61';` and these two patterns stopped matching, so the five
  // shell checks below graded against `undefined` and reported red for a reason
  // that had nothing to do with the shell. A gate that cannot read its own
  // subject is worse than no gate: it produces a failure everyone learns to
  // scroll past.
  // TOLERANT OF A SUFFIX TOO. `deploy-hub.mjs` stamps its own number onto this
  // worker when the arcade shell is deployed, so the live file reads
  // `VERSION='v62-hub66'` — which the previous pattern did not match either,
  // and would have put this check back to grading against `undefined` the first
  // time anybody deployed the hub. The cache NAME may carry whatever the site
  // wants; what has to agree with the module tokens is the number in front.
  const v = (sw.match(/const V\s*=\s*[`'"]\?v=(\d+)[`'"]/) || [])[1];
  const ver = (sw.match(/const VERSION\s*=\s*['"`]v(\d+)[-\w]*['"`]/) || [])[1];
  ok('sw.js VERSION and V agree', v && ver && v === ver, `VERSION=v${ver} V=?v=${v}`);

  // Only radiofree's own tokens; ../hub and ../toko keep their own versions.
  const own = [...html.matchAll(/(?:src|href)="(?:js|sw)[^"]*\?v=(\d+)"/g)].map(m => m[1]);
  ok('index.html tokens match sw.js', own.length > 0 && own.every(t => t === v),
     `page=${[...new Set(own)].join(',')} sw=${v}`);

  const modules = fs.readdirSync(path.join(RF, 'js')).filter(f => f.endsWith('.js'))
    .map(f => f.replace(/\.js$/, ''));
  // the LIST THAT MAPS TO ./js/ — sw.js also spreads a list of ../toko
  // modules, and matching the first spread grades this against the wrong one
  const jsSpread = sw.match(/\.\.\.\[([^\]]+)\]\s*\n?\s*\.map\([^)]*`\.?\/?js\//);
  const listed = (jsSpread || [, ''])[1]
    .split(',').map(s => s.trim().replace(/'/g, '')).filter(Boolean);
  const missing = modules.filter(m => !listed.includes(m));
  const dead = listed.filter(m => !modules.includes(m));
  ok('the precache names every module in js/', missing.length === 0, 'missing: ' + missing.join(', '));
  ok('the precache names no module that is gone', dead.length === 0, 'dead: ' + dead.join(', '));

  // Every leaf import has to carry the same token — a module fetched under two
  // tokens is loaded TWICE, and two copies of PixelScreen is not one class.
  const bad = [];
  for (const f of fs.readdirSync(path.join(RF, 'js'))) {
    if (!f.endsWith('.js')) continue;
    const src = fs.readFileSync(path.join(RF, 'js', f), 'utf8');
    for (const m of src.matchAll(/from '\.\/[\w.]+\.js\?v=(\d+)'/g)) {
      if (m[1] !== v) bad.push(`${f} → ?v=${m[1]}`);
    }
  }
  ok('every local import carries the shipping token', bad.length === 0, bad.join('; '));

  const wire = JSON.parse(fs.readFileSync(path.join(RF, 'wire.json'), 'utf8'));
  ok('wire.json parses and carries bulletins',
     Array.isArray(wire.stories) && wire.stories.length > 0,
     `${wire.stories && wire.stories.length} stories`);

  // The daily job writes a new episode every morning and never touches code, so
  // the worker has to treat the whole `wire/` directory as content. Served
  // cache-first, `wire/index.json` is a list of broadcasts frozen on the day the
  // app was installed — the job would run, the file would land, and no installed
  // copy would ever learn an episode existed.
  // same whitespace trap as VERSION above: `const isWire=u=>...` all on one line
  const isWire = (sw.match(/isWire\s*=\s*\(?u\)?\s*=>\s*([\s\S]*?);/) || [, ''])[1];
  ok('the worker treats every wire/ file as content, not shell',
     /wire\.json/.test(isWire) && /\/wire\//.test(isWire), isWire.replace(/\s+/g, ' '));
  ok('the precache names no dated episode',
     !/wire\/\d{4}-\d{2}-\d{2}\.json/.test(sw),
     'a named episode list is a list of yesterdays once the job runs daily');
  ok('install caches whatever the index points at', /precacheNewest/.test(sw));

  // THE ONE DEPENDENCY. mediabunny is vendored (no CDN — the app's rule) and
  // fetched by <script> the first time somebody exports. It must NOT be in the
  // precache: 683 KB for a button most listeners never press would double the
  // offline shell. And kokoro-js must not appear anywhere in the shell at all —
  // it is a held prototype behind a flag, and the flag is the whole point.
  ok('the encoder is vendored, not fetched from a CDN',
     fs.existsSync(path.join(RF, 'vendor', 'mediabunny-1.58.1.min.js'))
       && !/cdn\.[a-z]+\.[a-z]+\/[^'"]*mediabunny/.test(fs.readFileSync(path.join(RF, 'js', 'export.js'), 'utf8')));
  ok('the encoder is not in the offline shell', !/vendor\//.test(sw), 'vendor/ named in sw.js');
  ok('the TTS model is not in the offline shell', !/kokoro|huggingface|onnx/i.test(sw));
  ok('index.html loads no third-party script', !/<script[^>]+src="https?:/.test(html));

  // EVERY EPISODE ON DISK HAS TO BE AIRABLE. The daily job validates what it
  // generates, but nothing validated an episode a person committed by hand —
  // and that is exactly how `2026-09-01` shipped: seven bulletins carrying no
  // `{{...|...}}` in any language, rejected by `loadWire`, silently skipped, and
  // the station served a twelve-day-old morning to everybody who opened it. The
  // app degrading gracefully is what made it invisible. So every episode in
  // `wire/` is graded here, and the NEWEST is called out on its own, because
  // that is the one a reader actually gets.
  const { validateWire, LANGS } = await import(require('url').pathToFileURL(path.join(RF, 'js', 'wire.js')).href);
  const { PANEL_KEYS, BROLL_KEYS, NUMERIC_PANELS } =
    await import(require('url').pathToFileURL(path.join(RF, 'js', 'visuals.js')).href);

  // Copy written for a reader, matched against a number written for a panel.
  // Thin spaces and a Finnish decimal comma are the same number as a dot and
  // no space, so the haystack is normalised rather than the needle widened.
  const digitsOf = (str) => String(str)
    .replace(/(\d)[\s\u00a0\u202f,.](?=\d\d\d(?!\d))/g, '$1')   // 1 200 / 1,200 → 1200
    .replace(/(\d),(\d)/g, '$1.$2');                              // 12,4 → 12.4
  const trimZero = (v) => String(Math.round(v * 100) / 100);
  const hasNumber = (hay, want) => {
    const esc = want.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(?:^|[^\\d.])${esc}(?![\\d])`).test(hay);
  };
  const { SECTOR_COLOR } = await import(require('url').pathToFileURL(path.join(RF, 'js', 'palette.js')).href);
  const index = JSON.parse(fs.readFileSync(path.join(RF, 'wire', 'index.json'), 'utf8'));
  const eps = (index.episodes || []).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d));
  ok('the index lists at least one morning', eps.length > 0, JSON.stringify(eps));
  wireFiles = eps.map(d => ['wire/' + d + '.json', path.join(RF, 'wire', d + '.json')]);
  wireFiles.push(['wire.json', path.join(RF, 'wire.json')]);
  const unairable = [], loose = [], offFigures = [];
  for (const [label, file] of wireFiles) {
    if (!fs.existsSync(file)) { unairable.push(`${label}: missing`); continue; }
    let parsed;
    try { parsed = JSON.parse(fs.readFileSync(file, 'utf8')); }
    catch (e) { unairable.push(`${label}: ${e.message}`); continue; }
    const v = validateWire(parsed, { panelKeys: PANEL_KEYS, brollKeys: BROLL_KEYS,
                                     sectorIds: Object.keys(SECTOR_COLOR) });
    if (!v.ok) unairable.push(`${label}: ${v.errors.length} problems — ${v.errors[0]}`);
    // Strict is the AUTHORING bar, and it is deliberately higher than the
    // airing one: the browser must keep playing a wire whose graphic it can
    // only half-illustrate, but nobody may commit one.
    const strictV = validateWire(parsed, {
      panelKeys: PANEL_KEYS, brollKeys: BROLL_KEYS,
      sectorIds: Object.keys(SECTOR_COLOR),
      numericPanels: NUMERIC_PANELS, strict: true,
    });
    if (!strictV.ok) loose.push(`${label}: ${strictV.errors[0]}`);
    // ── and the numbers on the panel have to be the bulletin's ──────
    for (const st of (parsed.stories || [])) {
      if (!Array.isArray(st.figures) || !st.figures.length) continue;
      const hay = LANGS.map(l => {
        const c = (parsed.copy && parsed.copy[l] && parsed.copy[l][st.id]) || null;
        if (!c) return '';
        return [c.head, c.slug, c.decodeNote, c.tell, ...(c.lines || [])].join(' ');
      }).map(digitsOf);
      for (const f of st.figures) {
        for (const key of ['claim', 'plain']) {
          const want = trimZero(f[key]);
          // a fall of 92 is written "92" as often as "-92"
          const alts = want.startsWith('-') ? [want, want.slice(1)] : [want];
          if (!hay.some(h => alts.some(a => hasNumber(h, a)))) {
            offFigures.push(`${label} "${st.id}": the panel will print ${want}`
              + `${f.unit || ''} and no language's copy says ${want}`);
          }
        }
      }
    }
  }
  ok('every episode on disk would actually air', unairable.length === 0,
     unairable.join('\n         '));
  ok('the NEWEST episode is the one that airs',
     !unairable.some(u => u.startsWith('wire/' + eps[0])), eps[0]);
  ok('every numeric panel is given the bulletin\'s own figures', loose.length === 0,
     loose.join('\n         '));
  // The defect this whole pass exists for: a chart captioned with some other
  // morning's arithmetic. A figure the copy never says is one the listener
  // cannot check, which is the station arguing with itself on air.
  ok('a panel never prints a number its bulletin does not say', offFigures.length === 0,
     offFigures.slice(0, 6).join('\n         '));

  // The gate runs on BOTH trees — the source repo and a gh-pages checkout before
  // a deploy is believed — so it has to know which one it is standing in, and
  // `.github` exists is not the answer: the deployed site carries one stray
  // workflow left behind by somebody else's deploy, which made this block grade
  // the site for a job the site is not supposed to have and fail every deploy.
  // The root `test/` tree is the honest marker — the source repo has it and
  // gh-pages deliberately ships no test dirs at its root. On the source tree a
  // missing job still fails, which is the case worth catching.
  const authoring = fs.existsSync(path.join(ROOT, 'test', 'hub-smoke.cjs'));
  const wf = path.join(ROOT, '.github', 'workflows', 'radiofree-wire.yml');
  if (authoring && ok('the daily job exists', fs.existsSync(wf))) {
    const y = fs.readFileSync(wf, 'utf8');
    ok('it runs the generator and then the app\'s own validator',
       y.includes('tools/generate-wire.mjs') && y.includes('tools/validate-wire.mjs'));
    ok('it publishes to gh-pages, which is the branch a listener reads',
       /push origin gh-pages/.test(y));
  }
}

// The generator writes the copy nobody proof-reads before it airs, so the two
// editorial rules that would fail SILENTLY are checked here over fixtures: copy
// that reads perfectly and is either undecodable or is still wearing the real
// company's name off the source headline.
async function generatorChecks() {
  console.log('\ngenerator');
  const g = await import(require('url').pathToFileURL(path.join(RF, 'tools', 'generate-wire.mjs')).href);

  const rss = `<rss><channel>
    <item><title>Nokia Oyj cuts 340 jobs at its Espoo site</title><link>x</link>
      <description><![CDATA[The review was run by Deloitte &amp; co.]]></description></item>
  </channel></rss>`;
  const items = g.parseFeed(rss, 'fixture');
  ok('the feed parser reads a title, a link and an unescaped summary',
     items.length === 1 && items[0].title.startsWith('Nokia Oyj')
     && items[0].summary.includes('Deloitte & co'), JSON.stringify(items[0] || {}));

  const names = g.sourceNames(items);
  // it led the headline, which is where a company name usually is — the first
  // draft of this check skipped the first word and let exactly this through
  ok('a name that OPENS the headline is still caught', names.includes('Nokia'), names.join(', '));
  ok('a place is not a name', !names.some(n => /Espoo/.test(n)), names.join(', '));

  const story = (id, tech, line, lineFi, lineJa) => ({
    id, visual: 'chart2', broll: 'harbour', figures: [],
    en: { slug: 'S', head: 'h', lines: [line], technique: tech, decodeNote: 'n', tell: 't' },
    fi: { slug: 'S', head: 'h', lines: [lineFi], technique: tech + ' FI', decodeNote: 'n', tell: 't' },
    ja: { slug: 'S', head: 'h', lines: [lineJa], technique: tech + ' JA', decodeNote: 'n', tell: 't' },
  });
  const two = '{{a|the first plain reading}} and {{b|the second}}';
  const bad = g.assemble({ stories: [
    story('a', 'AGENTLESS PASSIVE', `Nokia ${two}.`, `Nokia ${two}.`, `Nokia ${two}。`),
    story('b', 'AGENTLESS PASSIVE', '{{one|only one span}}.', '{{one|vain yksi}}.', '{{一|ひとつだけ}}。'),
  ] }, '2026-07-31');
  const v = g.check(bad, names);
  ok('a lifted company name is an error, not a warning',
     v.errors.some(e => /"Nokia" is lifted/.test(e)), v.errors.join(' | ').slice(0, 120));
  ok('a bulletin with one decode span is rejected',
     v.errors.some(e => /copy\.en\.b: 1 decode span/.test(e)));
  ok('two bulletins may not share a technique',
     v.errors.some(e => /already used by a/.test(e)));

  const good = g.assemble({ stories: [
    story('a', 'AGENTLESS PASSIVE', `Rack & Ruin Oy ${two}.`, `Rack & Ruin Oy ${two}.`, `Rack & Ruin Oy ${two}。`),
    story('b', 'MISSING DENOMINATOR', `Piggies and Birds Inc ${two}.`, `Piggies and Birds Inc ${two}.`, `Piggies and Birds Inc ${two}。`),
  ] }, '2026-07-31');
  const vg = g.check(good, names);
  ok('an invented cast passes', vg.ok, vg.errors.join(' | '));
  ok('the episode it assembles is dated and filed',
     good.date === '2026-07-31' && good.stories.every(s => s.filed === '2026-07-31'));
}

// The rotation is a pure function over the wire, so it is checked here rather
// than by publishing six fixture wires and reloading a browser at each one.
// The three behaviours below are the whole contract an external author leans
// on when they file a bulletin or archive one.
async function rotationChecks() {
  console.log('\nrotation');
  const { rotate, validateWire } = await import(
    require('url').pathToFileURL(path.join(RF, 'js', 'wire.js')).href);

  const S = (id, sector, filed, retired) => ({
    id, sector, visual: 'chart', broll: 'katu',
    ...(filed ? { filed } : {}), ...(retired !== undefined ? { retired } : {}),
  });
  const sectors = [{ id: 'GAMING' }, { id: 'INDUSTRY' }, { id: 'DEFENCE' }];
  const wire = { sectors, stories: [
    S('back-a', 'GAMING'), S('back-b', 'DEFENCE'),
    S('mon-def', 'DEFENCE', '2026-07-27'), S('mon-game', 'GAMING', '2026-07-27'),
    S('tue-ind', 'INDUSTRY', '2026-07-28'),
    S('gone', 'GAMING', '2026-07-28', true),
  ] };

  const r = rotate(wire);
  ok('a bulletin filed today lands at the TOP',
     r.shown[0].id === 'tue-ind', r.shown.map(x => x.id).join(' → '));
  ok('inside one day the bands keep their order',
     r.shown[1].id === 'mon-game' && r.shown[2].id === 'mon-def',
     r.shown.map(x => x.id).join(' → '));
  ok('undated bulletins are the backlog and sit at the bottom, in file order',
     r.shown.slice(-2).map(x => x.id).join(',') === 'back-a,back-b',
     r.shown.map(x => x.id).join(' → '));
  ok('a retired bulletin leaves the rotation',
     !r.shown.some(x => x.id === 'gone') && r.archived.includes('gone'));

  const k = rotate({ ...wire, keep: 3 });
  ok('keep cuts from the BOTTOM — the oldest go first',
     k.shown.length === 3 && k.archived.includes('back-b') && k.archived.includes('back-a'),
     k.shown.map(x => x.id).join(' → ') + ' | archived ' + k.archived.join(','));

  const mini = (over) => validateWire({
    version: 1,
    sectors: [{ id: 'GAMING', freq: '1', call: 'K' }],
    stories: [{ id: 'x', sector: 'GAMING', visual: 'chart', broll: 'katu', ...over }],
    copy: { en: {}, fi: {}, ja: {} },
  });
  ok('a filing date that is not a real date is rejected',
     mini({ filed: '2026-02-31' }).errors.some(e => /filed must be/.test(e)));
  ok('retiring every bulletin is an error, not an empty feed',
     mini({ retired: true }).errors.some(e => /empty broadcast/.test(e)));
}

async function main() {
  console.log('Radio Free Helsinki — gate');
  await staticChecks();
  await rotationChecks();
  await generatorChecks();

  const drv = await launch();
  if (!drv) {
    console.log('\nno browser driver (playwright / puppeteer) — static checks only');
    process.exit(fails ? 1 : 0);
  }
  const { browser, page } = drv;

  let srv = null, base = process.env.RFH_URL;
  if (!base) {
    const s = await serve();
    srv = s.srv;
    base = `http://127.0.0.1:${s.port}/radiofree/`;
  }

  const errs = [];
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  // the first stack frame too: "f is not defined" with no file behind it cost
  // a search of every module for a bare f
  page.on('pageerror', e => errs.push('PAGEERROR ' + e.message + ' @ ' + String(e.stack || '').split('\n').slice(1, 3).join(' ').trim()));

  const go = (fn, ...a) => page.evaluate(fn, ...a);
  const wait = ms => new Promise(r => setTimeout(r, ms));

  await page.goto(base, { waitUntil: 'networkidle0' in page ? 'networkidle0' : 'networkidle' })
    .catch(() => page.goto(base));
  await wait(900);

  // The wire is fetched ON TUNE-IN, not at boot, so that tuning in is
  // genuinely tuning in — read it after, or it always reports 'none'.
  await go(() => window.__rfh.debug.tuneIn());
  await wait(1400);

  console.log('\nthe wire');
  const wire = await go(() => window.__rfh.debug.wire());
  // 'episode' is a dated broadcast out of wire/, 'network' the single-file
  // fallback for a shell cached before episodes existed, 'off-air' the baked-in
  // station identification — and shipping that silently is why this check is here.
  ok('the wire is FETCHED, not the baked-in station identification',
     wire.source === 'episode' || wire.source === 'network', JSON.stringify(wire));
  ok('a dated episode is what actually played', wire.source === 'episode',
     JSON.stringify(wire));
  ok('the wire validated clean', !wire.errors || wire.errors.length === 0,
     (wire.errors || []).join('; '));

  const rot = await go(() => __rfh.debug.rotation());
  const onScreen = await go(() =>
    [...document.querySelectorAll('.post:not(.sign-off)')].map(a => a.dataset.id));
  ok('the feed is exactly what the rotation says aired, in that order',
     rot.onAir.map(x => x.id).join(',') === onScreen.join(','),
     `rotation ${rot.onAir.length} vs feed ${onScreen.length}`);
  ok('nothing archived is on screen',
     !rot.archived.some(id => onScreen.includes(id)), rot.archived.join(','));

  // ── episodes ─────────────────────────────────────────────────────
  console.log('\nepisodes');
  const eps = await go(() => ({ list: __rfh.debug.episodes(), at: __rfh.debug.episode() }));
  ok('the index lists more than one morning', eps.list.length >= 2, JSON.stringify(eps.list));
  ok('no date asked for plays the NEWEST', eps.at === eps.list[0], JSON.stringify(eps));
  ok('the archive picker is on screen with a choice to make',
     await go(() => { const a = document.getElementById('archive');
                      return !!a && !a.hidden && a.querySelectorAll('option').length >= 2; }));

  // ── the pictures are actually lit ────────────────────────────────
  // THE CHECK THAT WOULD HAVE CAUGHT IT. `sceneweather.js` painted an opaque
  // near-black rectangle over the whole frame at dusk — `shade()` multiplies, it
  // is not an alpha — and every one of the thirteen ambient scenes rendered at a
  // mean luminance of 1.1/255 against 13-19 with the pass working. Nothing else
  // in the suite could see it: the DOM was correct, the canvas was the right
  // size, the console was clean, and the feed was a black rectangle. It only
  // fires at dusk/night/dawn off the Helsinki clock, so it also passed anyone
  // who happened to look at midday. Art needs a ruler, and this is the cheapest
  // honest one: a picture nobody can see is a picture that is not there.
  console.log('\nthe pictures are lit');
  const lum = await go(async () => {
    const { PixelScreen } = await import('./js/screen.js');
    const { drawAmbient, AMBIENT_KEYS } = await import('./js/ambient.js');
    const out = {};
    // Every scene, at four points around the clock, because the grade this
    // exists to police is the one that only runs after dark.
    const HOURS = [3, 9, 15, 21];
    for (const key of AMBIENT_KEYS) {
      let worst = 999;
      for (const h of HOURS) {
        const when = new Date(Date.UTC(2026, 0, 15, h, 0, 0));
        const scr = new PixelScreen(null, 128, 152);
        drawAmbient(key, scr, 3.1, 0, null, 1, when);
        const cv = document.createElement('canvas');
        cv.width = scr.canvas.width; cv.height = scr.canvas.height;
        const cx = cv.getContext('2d');
        cx.drawImage(scr.canvas, 0, 0);
        const d = cx.getImageData(0, 0, cv.width, cv.height).data;
        let sum = 0, n = 0, max = 0;
        for (let i = 0; i < d.length; i += 4) {
          const L = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
          sum += L; n++; if (L > max) max = L;
        }
        worst = Math.min(worst, Math.round(max));
        out[key] = Math.min(out[key] === undefined ? 999 : out[key], +(sum / n).toFixed(1));
      }
      out[key] = { mean: out[key], max: worst };
    }
    return out;
  });
  // A FLOOR, NOT A TARGET, and the numbers are set to catch the failure rather
  // than to enforce a brightness. Measured on the real set: blacked out, every
  // scene reads mean 1.1 / max 29; working, they run mean 13-19 with the two
  // dimmest — `rooftops` and `merihaka`, both of which are meant to be a dark
  // roofline at night and were checked by eye — at max 83-88. So the bar sits
  // between the two with room on both sides. Raising it further would be this
  // gate having an opinion about art, which is not its job.
  const dark = Object.entries(lum).filter(([, m]) => m.mean < 5 || m.max < 60);
  ok('every ambient scene has a picture in it at every hour', dark.length === 0,
     dark.map(([k, m]) => `${k} mean ${m.mean} max ${m.max}`).join('; '));

  console.log('\nthe cut package');
  ok('a post opens on its own footage',
     (await go(() => __rfh.debug.shot())).type === 'broll');

  const seen = new Set();
  for (let i = 0; i < 34; i++) {
    seen.add((await go(() => __rfh.debug.shot())).type);
    await wait(500);
  }
  ok('the frame cuts through all three registers — footage, studio, graphic',
     seen.has('broll') && seen.has('anchor') && seen.has('graphic'),
     [...seen].join(','));

  // Both drawn shots are lazy, and the graphic doubles the exposure: two
  // canvases per post across seventeen posts is the same wall from further off.
  const canvases = () => go(() =>
    document.querySelectorAll('canvas.anchor-cv, canvas.graphic-cv').length);
  ok('at most one post owns drawn canvases', (await canvases()) <= 2,
     String(await canvases()));

  // A fixed 9:16 buffer under object-fit: cover took the station chrome off
  // both edges on any phone taller than 16:9 — which is most of them.
  const fit = await go(() => {
    const c = document.querySelector('canvas.anchor-cv');
    const r = c.getBoundingClientRect();
    return { buf: c.width / c.height, box: r.width / r.height };
  });
  ok('the studio buffer matches the frame, so nothing is cropped',
     Math.abs(fit.buf - fit.box) < 0.02, JSON.stringify(fit));

  // The typewriter is OFF on this build — the copy is set, not typed — so
  // reader.update() only ever returns a decaying zero. main.js warns about
  // exactly this: with nothing else, Toko's face sits dead and nothing notices.
  // Measured off the value, not the pixels; the blink and the sway move that
  // band too, so a pixel diff cannot tell a reading face from a still one.
  await go(() => __rfh.debug.cutTo('anchor'));
  await wait(700);
  const mouth = [];
  for (let i = 0; i < 80; i++) { mouth.push(await go(() => __rfh.debug.mouth())); await wait(70); }
  const peak = Math.max(...mouth), shut = mouth.filter(v => v < 0.05).length;
  ok('Toko is reading — the mouth opens', peak > 0.25, `peak ${peak.toFixed(3)}`);
  ok('...and shuts between phrases, so it is speech and not chewing',
     shut >= 3, `${shut}/${mouth.length} closed frames`);

  console.log('\ndecode');
  await go(() => __rfh.debug.cutTo('broll'));
  await go(() => __rfh.debug.toggleDecode());
  await wait(400);
  ok('DECODE cuts home to the graphic — the shot that decodes',
     (await go(() => __rfh.debug.shot())).type === 'graphic');
  await wait(9000);
  ok('DECODE holds it — the cut stops while the plain reading is up',
     (await go(() => __rfh.debug.shot())).type === 'graphic');
  // The panels mix green -> amber on a 0..1 `decode`, which is what re-bases
  // the chart and hollows the tower. If that stays 0 the picture is still
  // arguing the spin while the words next to it have been struck out.
  const dk = await go(() => {
    const p = __rfh.debug.pkg && __rfh.debug.pkg();
    return p && p.graphic ? p.graphic.decodeK : null;
  });
  ok('the graphic itself decodes, not just the words', dk !== null && dk > 0.9,
     String(dk));
  const plain = await go(() => document.querySelectorAll('.post.live .plain').length);
  ok('the plain readings are showing', plain > 0, String(plain));

  // ── export ──────────────────────────────────────────────────────
  // The export steps the live package into a canvas and hands it to WebCodecs
  // through mediabunny. Headless Chromium has no H.264, so this rung of the
  // ladder is AV1-in-MP4 — the point is that the file exists, is a video, and
  // carries exactly the frames its plan says. A desktop Chrome lands on 'avc'.
  // `seconds` is a TARGET the film's reading budgets compress toward (never
  // below 55%), so a one-second target is the shortest film the copy allows.
  console.log('\nexport');
  const exp = await go(() => __rfh.debug.exportMp4(undefined, { seconds: 1, fps: 10, noDownload: true }));
  ok('a bulletin renders to a video file through the app\'s own button path',
     exp && !exp.error && exp.bytes > 2000, JSON.stringify(exp));
  ok('the file is a video container with a real codec in it',
     exp && /^video\//.test(exp.type || '') && ['avc', 'av1', 'vp9', 'hevc', 'vp8'].includes(exp.codec),
     JSON.stringify(exp));
  ok('it carries exactly the frames its plan says', exp && exp.frames === Math.round(exp.seconds * 10),
     JSON.stringify({ frames: exp && exp.frames, seconds: exp && exp.seconds }));
  ok('a one-second target is the copy\'s shortest film, not a one-second file',
     exp && exp.seconds >= 10 && exp.scale <= 0.5501, JSON.stringify({ seconds: exp && exp.seconds, scale: exp && exp.scale }));
  ok('DECODE fired inside the clip, as a cut', exp && exp.revealed > 0, String(exp && exp.revealed));
  ok('the live loop resumed after the export',
     await go(async () => { const a = __rfh.debug.beat(); await new Promise(r => setTimeout(r, 900)); return __rfh.debug.shot() !== null; }));
  ok('every post has the export button, and clean mode has none',
     await go(() => document.querySelectorAll('.post:not(.sign-off) .export-btn').length
                    === document.querySelectorAll('.post:not(.sign-off)').length));
  ok('the encoder library reached the page by script tag, once',
     await go(() => document.querySelectorAll('script[src*="mediabunny"]').length === 1
                    && typeof window.Mediabunny === 'object'));

  // ── the held prototype ──────────────────────────────────────────
  // Without the flag nothing about TTS is loaded or fetched. With it, the app
  // still boots and still reads in text if the model never arrives — which,
  // with no network here, is exactly what happens.
  console.log('\ntts (held)');
  const ttsOff = await go(() => __rfh.debug.tts());
  ok('without the flag the prototype is off and unloaded', ttsOff && !ttsOff.enabled && !ttsOff.loaded, JSON.stringify(ttsOff));
  ok('and nothing from a model CDN was ever requested',
     await go(() => !performance.getEntriesByType('resource').some(r => /jsdelivr|huggingface|kokoro/i.test(r.name))));
  const tp = await browser.newPage();
  const terr = [];
  tp.on('pageerror', e => terr.push(e.message));
  await tp.goto(base + '?tts=kokoro', { waitUntil: 'load' });
  await wait(600);
  await tp.evaluate(() => window.__rfh.debug.tuneIn());
  await wait(2500);
  const ttsOn = await tp.evaluate(() => ({ s: __rfh.debug.tts(), posts: document.querySelectorAll('.post').length, shot: __rfh.debug.shot() }));
  ok('with the flag the app still boots and reads', ttsOn.posts > 1 && ttsOn.shot !== null && terr.length === 0,
     JSON.stringify(ttsOn) + ' ' + terr.join('; '));
  ok('and reports the prototype as enabled rather than pretending it is off', ttsOn.s && ttsOn.s.enabled, JSON.stringify(ttsOn.s));
  await tp.close();

  console.log('\nstate');
  await go(() => __rfh.debug.go(1));
  await wait(900);
  ok('the next post opens on its own footage',
     (await go(() => __rfh.debug.shot())).type === 'broll');
  ok('the drawn canvases are released when a post goes idle',
     (await canvases()) <= 2, String(await canvases()));

  await go(() => __rfh.debug.go(-1));
  await wait(900);
  const back = await go(() => ({ shot: __rfh.debug.shot().type, dec: __rfh.state.decoded }));
  ok('coming back to a decoded post re-opens on the graphic',
     back.shot === 'graphic' && back.dec, JSON.stringify(back));

  await go(() => __rfh.debug.setLang('fi'));
  await wait(1200);
  ok('a language switch rebuilds the feed with the machinery intact',
     !!(await go(() => __rfh.debug.shot())));
  await go(() => __rfh.debug.setLang('en'));
  await wait(600);

  // The decoded set persists across visits, so once bulletins start being
  // archived a returning listener's set outgrows the feed — the sign-off has to
  // count against what AIRED or it reads "14/12".
  // ── dead air: one more stop past the sign-off (RFH_DEAD_AIR.md) ──
  // A best planted on this machine above a drop's line must dig its secret up;
  // one below the line must not. The games are never opened: dead air only
  // ever READS the bests the cabinets already write.
  console.log('\ndead air');
  await go(() => { localStorage.setItem('hyperDaggerHi', '61.4'); localStorage.setItem('tokoDropHi', '120'); localStorage.removeItem('rfhDeadAir'); });
  await go((n) => __rfh.debug.go(n), 99);
  await wait(1200);
  const da = await go(() => ({
    state: __rfh.state, hash: location.hash,
    drops: document.querySelectorAll('.post.dead-air .dead-drop').length,
    got: document.querySelectorAll('.post.dead-air .dead-drop.got').length,
    secrets: [...document.querySelectorAll('.post.dead-air .dead-secret .dead-title')].map(h => h.textContent),
    fresh: document.querySelectorAll('.post.dead-air .dead-secret.fresh').length,
    go: [...document.querySelectorAll('.post.dead-air .dead-go')].map(a => a.getAttribute('href')),
    card: document.querySelectorAll('.post.dead-air .dead-card').length,
  }));
  ok('dead air is the last stop on the dial', !!(da.state && da.state.deadair), JSON.stringify(da.state));
  ok('...and deep-links as #dead-air', da.hash === '#dead-air', da.hash);
  ok('every drop is listed', da.drops === 3, String(da.drops));
  ok('a best past the line digs its secret up, and only that one',
     da.got === 1 && da.secrets.length === 1 && /Pasila/.test(da.secrets[0]) && da.fresh === 1, JSON.stringify(da));
  ok('the drops not yet dug link into their cabinets', da.go.length === 2 && da.go.every(h => /^\.\.\/[a-z-]+\/\?drop=/.test(h)), JSON.stringify(da.go));
  ok('a dug secret can be saved as a card', da.card === 1, String(da.card));
  // The handler is an Ink story (ink/handler.*.ink): with one secret dug he
  // offers four things to say — who, why, the secret, and goodbye — and
  // answering one is a conversation, not a page that resets.
  await page.waitForFunction(() => document.querySelectorAll('.post.dead-air .dead-ask').length > 0, null, { timeout: 8000 }).catch(() => {});
  const asks = await go(() => [...document.querySelectorAll('.post.dead-air .dead-ask')].map(b => b.textContent));
  ok('the handler talks back: one question per secret dug, plus who, why and goodbye',
     asks.length === 4 && asks.some(a => /Pasila/.test(a)), JSON.stringify(asks));
  await go(() => [...document.querySelectorAll('.post.dead-air .dead-ask')].find(b => /Pasila/.test(b.textContent)).click());
  await wait(200);
  const after = await go(() => ({
    text: document.querySelector('.post.dead-air .dead-handler').innerText,
    asks: [...document.querySelectorAll('.post.dead-air .dead-ask')].map(b => b.textContent),
    you: (document.querySelector('.post.dead-air .dead-you') || {}).textContent,
  }));
  ok('...asking about a secret gets an answer and takes the question away',
     /night shift/.test(after.text) && after.you === 'The woman in Pasila.' && after.asks.length === 3 && !after.asks.some(a => /Pasila/.test(a)),
     JSON.stringify(after.asks));
  await go(() => [...document.querySelectorAll('.post.dead-air .dead-ask')].pop().click());
  await wait(200);
  const bye = await go(() => ({
    text: document.querySelector('.post.dead-air .dead-handler').innerText,
    asks: document.querySelectorAll('.post.dead-air .dead-ask').length,
  }));
  ok('...and goodbye ends it', bye.asks === 0 && /Leave the dial/.test(bye.text), bye.text.slice(-80));
  for (const lang of ['fi', 'ja']) {
    await go((l) => __rfh.debug.setLang(l), lang);
    await wait(900);
    const dl = await go(() => ({ s: __rfh.state, text: (document.querySelector('.post.dead-air') || {}).innerText || '' }));
    ok(`dead air speaks ${lang}`, dl.s && dl.s.deadair && dl.text.length > 200 && !/You found the gap|Most people tune/.test(dl.text),
       dl.text.slice(0, 120));
  }
  await go((l) => __rfh.debug.setLang(l), 'en');
  await wait(900);

  console.log('\nsign-off');
  await go((n) => __rfh.debug.go(n), 99);
  await wait(900);
  await go((n) => __rfh.debug.go(n), -1);
  await wait(1200);
  const off = await go(() => {
    const head = document.querySelector('.post.sign-off .tally-head');
    return { state: __rfh.state, head: head ? head.textContent : null };
  });
  ok('the sign-off closes the feed', !!(off.state && off.state.signoff),
     JSON.stringify(off.state));
  const m = (off.head || '').match(/(\d+)\s*\/\s*(\d+)/);
  ok('the tally counts against what aired', m && Number(m[1]) <= Number(m[2]),
     off.head);

  // ── clean mode ───────────────────────────────────────────────────
  // The clip export loads `?clean`, and the contract is not that DECODE is
  // hidden — it is that DECODE was never built. Checked against the DOM and
  // against the page's own text, because a struck span that is display:none
  // still puts its words in textContent.
  console.log('\ndate routing');
  for (const [q, want, label] of [
    ['?date=' + eps.list[1], eps.list[1], 'an older date plays that morning'],
    ['?date=1999-01-01', eps.list[0], 'an unknown date falls back to the newest, never a blank screen'],
  ]) {
    const dp = await browser.newPage();
    const derr = [];
    dp.on('pageerror', e => derr.push(e.message));
    await dp.goto(base + q, { waitUntil: 'load' });
    await wait(600);
    await dp.evaluate(() => window.__rfh.debug.tuneIn());
    await wait(1600);
    const got = await dp.evaluate(() => ({ at: __rfh.debug.episode(),
                                           posts: document.querySelectorAll('.post').length }));
    ok(label, got.at === want && got.posts > 1, JSON.stringify(got) + ' wanted ' + want);
    ok(label + ' — without throwing', derr.length === 0, derr.join(' | '));
    await dp.close();
  }

  console.log('\nclean mode');
  const cp = await browser.newPage();
  const cerrs = [];
  cp.on('pageerror', e => cerrs.push(e.message));
  await cp.goto(base + '?clean', { waitUntil: 'load' });
  await cp.waitForTimeout(700);
  await cp.evaluate(() => window.__rfh.debug.tuneIn());
  await cp.waitForTimeout(1600);
  const cl = await cp.evaluate(() => ({
    on: !!__rfh.clean,
    nodes: document.querySelectorAll('.spun, .plain, .decode-box, .decode-btn').length,
    posts: document.querySelectorAll('.post').length,
    text: document.body.innerText,
    said: __rfh.debug.broadcast(),
  }));
  ok('?clean reports itself', cl.on);
  ok('clean builds the feed', cl.posts > 1, String(cl.posts));
  ok('not one decode node exists in a clean render', cl.nodes === 0, String(cl.nodes));
  // the plain readings of the live post must be absent from the page text
  const plains = await cp.evaluate(() => {
    const w = __rfh.debug.wireData();
    const id = __rfh.state.id;
    return (w.copy.en[id].lines.join(' ').match(/\{\{[^|{}]*\|([^{}]*)\}\}/g) || [])
      .map(m => m.split('|')[1].slice(0, -2));
  });
  ok('no plain reading appears anywhere in the clean text',
     plains.length > 0 && !plains.some(x => cl.text.includes(x)),
     plains.filter(x => cl.text.includes(x)).join(' | '));
  ok('the broadcast field still carries the words', cl.said.length > 0,
     JSON.stringify(cl.said).slice(0, 60));
  ok('clean mode throws nothing', cerrs.length === 0, cerrs.join(' | '));
  await cp.close();

  console.log('\nconsole');
  ok('zero console errors', errs.length === 0, errs.join(' | '));

  console.log(`\n${checks - fails}/${checks} passed`);
  await browser.close();
  if (srv) srv.close();
  process.exit(fails ? 1 : 0);
}

main().catch(e => { console.error(e); process.exit(1); });
