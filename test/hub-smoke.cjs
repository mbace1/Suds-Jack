// The arcade hub — headless smoke test.
//   node test/hub-smoke.cjs
// Needs the `playwright` package resolvable (a global install is fine:
// NODE_PATH=<global node_modules>) and a Playwright-managed Chromium.
//
// Covers:
//  - the page loads with zero console/page errors
//  - one cabinet per catalogue entry, each with a Play link and a Feedback button
//  - every Play link that this branch can see actually resolves (200)
//  - every marquee is painted, not a blank canvas
//  - feedback: an empty note records nothing; a real one reaches the endpoint,
//    an unreachable endpoint queues it, and the queue drains on the next visit
//  - the panel closes on Escape and on the backdrop, and gives focus back
//  - WCAG AA on every text colour, 44px on every control

const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.md': 'text/plain',
};

// stand-ins for the form endpoint: /collect takes the note, /collect-broken
// always fails, so the outbox path can be exercised too
const collected = [];
// paths the server should answer with a stand-in game page (filled in from the
// catalogue once it has been read — see the on-screen button check)
const STUB = new Set();
const server = http.createServer((req, res) => {
  // GitHub Pages serves this repo at /Suds-Jack/, not at the root, and a
  // cabinet is allowed to know that: Kindling is built by another repo with an
  // absolute base, because TanStack takes the router's basepath from it — the
  // page renders "Not Found" anywhere else however the assets are written. So
  // the harness answers on BOTH, the way production does, instead of reporting
  // a working cabinet as a wall of 404s.
  const url = req.url.split('?')[0].replace(/^\/Suds-Jack(?=\/|$)/, '') || '/';
  if (url === '/collect' || url === '/collect-broken') {
    let body = '';
    req.on('data', c => { body += c; });
    req.on('end', () => {
      const ok = url === '/collect';
      if (ok) { try { collected.push(JSON.parse(body)); } catch { /* ignore */ } }
      res.writeHead(ok ? 200 : 500, {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': '*',
      });
      res.end('{}');
    });
    return;
  }
  // A stand-in for a game that lives only on the deployed site. Half the
  // catalogue is not on this branch, so the only way to test the shell against
  // one of them is to serve a page the shape of one: a canvas, and the single
  // script tag that is the whole integration.
  if (STUB.has(url)) {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(`<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width, initial-scale=1">
<style>html,body{margin:0;height:100%;background:#000}canvas{width:100%;height:100%;display:block}</style>
</head><body><canvas></canvas>
<script type="module" src="../hub/shell.js?v=8"></script></body></html>`);
    return;
  }
  let p = path.join(ROOT, url === '/' ? 'index.html' : url);
  if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
  fs.readFile(p, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
    res.end(data);
  });
});

let failures = 0;
function check(name, cond) {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}`);
  if (!cond) failures++;
}

(async () => {
  await new Promise(r => server.listen(0, r));
  const base = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch();

  // The sting plays ONCE PER BROWSER when the first game is launched, and it
  // is a full-screen takeover for three seconds. Mark it as already seen in
  // general-purpose contexts and test the real first-Play path at the end.
  const seenSting = ctx => ctx.addInitScript(() => {
    try { localStorage.setItem('tokoSting', '1'); } catch { /* private mode */ }
  });

  const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
  await seenSting(page.context());

  // Two kinds of noise are not defects. The 500 from /collect-broken is this
  // test's own stub failing on purpose. And once this suite started opening
  // the game pages to check their home button, three.js started being fetched
  // from the jsDelivr CDN — which a sandboxed or offline runner cannot reach.
  // Anything served from this test's own origin still counts.
  const errors = [];
  let navigating = 0;
  const realGoto = page.goto.bind(page);
  page.goto = async (...args) => { navigating++; try { return await realGoto(...args); } finally { navigating--; } };
  const mine = url => !url || url.startsWith(base);
  // A cabinet marked `inRepo: false` is carried by the gh-pages site and not by
  // this branch, so a miss on its path is the catalogue being honest, not a
  // broken link — the same reason the link-resolution check below only walks
  // the local ones. Filled in once the catalogue has been read.
  let offRepo = [];
  const notCarriedHere = url =>
    mine(url) && offRepo.some(pathname => url.replace(base, '').replace(/^\//, '').startsWith(pathname));
  const expected = (text, url) =>
    /collect-broken/.test(text + url) || notCarriedHere(url) ||
    (!mine(url) && /Failed to load resource/i.test(text));
  // An error is only actionable if you know WHICH PAGE was open when it
  // arrived. This gate walks two dozen cabinets and reports at the very end,
  // so an unstamped message ("TypeError: Failed to fetch") named neither the
  // game nor the moment and cost a session to place.
  const note = text => {
    // A page still loading when the gate walks on has its requests ABORTED, and
    // an abort arrives as "Failed to fetch" from whatever was mid-flight — for
    // a long time that was toko-move's boot fetch of the HSL pack, reported at
    // the very end of a run against a page the gate had left minutes earlier.
    // It is not a fault a player can ever see: nobody navigates away from a
    // game a tenth of a second after opening it. Only abort-shaped messages
    // are dropped, and only while a navigation this gate started is in flight.
    if (navigating && /Failed to fetch|Failed to load resource|ERR_ABORTED/i.test(text)) return;
    errors.push(`${text}  [on ${page.url().replace(base, '') || '/'}]`);
  };
  page.on('console', m => {
    if (m.type() === 'error' && !expected(m.text(), m.location().url)) note(m.text());
  });
  page.on('pageerror', e => note(String(e)));
  // A bare "404 (Not Found)" from the console names nothing, and a gate that
  // reports an unactionable failure costs more than it saves. Record the URL
  // alongside it so the next person knows which file is missing.
  page.on('response', r => {
    if (r.status() >= 400 && !expected('Failed to load resource', r.url())) {
      note(`HTTP ${r.status()} ${r.url()}`);
    }
  });

  await page.goto(`${base}/index.html`, { waitUntil: 'networkidle' });

  // ── the floor ──
  const catalogue = await page.evaluate(() => __hub.games);
  const active = await page.evaluate(() => __hub.active);
  const archived = await page.evaluate(() => __hub.archived);
  const sketches = await page.evaluate(() => __hub.sketches);
  // the page renders the live floor first, then the archive — so that, not the
  // catalogue order, is the order the cabinets appear in
  const games = [...active, ...archived];
  offRepo = games.filter(g => g.inRepo === false && g.path).map(g => g.path.replace(/^\//, ''));
  // The controller launch below can select a deployment-only cabinet (for
  // example Pajatso). Serve its existing stand-in before that navigation,
  // not only when the later one-button checks happen to register a stub.
  for (const pathname of offRepo) STUB.add(`/${pathname.split(/[?#]/)[0]}`);

  // THE HOST. Toko Live is injected onto the floor by hub/toko-cabinet-dom.js
  // rather than coming out of the catalogue, and that is deliberate: he is the
  // room's host, not one of the games. Two consequences the counts below have
  // to respect — he is a `.cab` that no catalogue entry accounts for, and he
  // carries NO Feedback button because his feedback is internal, taken in
  // conversation inside the cabinet itself. So every per-game count is scoped
  // to the cabinets the catalogue actually rendered. Before this, six checks
  // failed at once for the single reason that the floor held one more cabinet
  // than the catalogue named.
  const HOST = '#cab-tokolive';
  const CAB = `.cab:not(${HOST})`;
  check('the host is on the floor, exactly once',
    await page.locator(HOST).count() === 1);
  check('the host keeps his feedback inside the cabinet, not on the card',
    await page.locator(`${HOST} .btn.ghost`).count() === 0);
  check('the host is not counted as one of the games',
    !games.some(g => g.id === 'tokolive'));
  const visible = catalogue.filter(g => !g.secret);
  check('the catalogue is not empty', games.length >= 8);
  check('every entry declares a status',
    catalogue.every(g => ['active', 'extra', 'archived'].includes(g.status)));
  // ...minus the ones that are not on the floor until the code is entered
  const secret = catalogue.filter(g => g.secret);
  check('active and archived account for the whole catalogue',
    games.length === catalogue.length - secret.length);
  check('a secret cabinet is not on the floor',
    secret.length > 0 && !games.some(g => g.secret));
  check('and it is not rendered either',
    (await page.$$('#cab-brand')).length === 0);
  // the code, typed the way a person types it
  for (const k of ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown',
    'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']) {
    await page.keyboard.press(k);
  }
  await page.waitForTimeout(120);
  check('the code puts it on the floor', (await page.$$('#cab-brand')).length === 1);
  check('and its marquee is painted', await page.evaluate(() => {
    const c = document.querySelector('#cab-brand canvas');
    if (!c) return false;
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    const seen = new Set();
    for (let i = 0; i < d.length; i += 4) seen.add(`${d[i]},${d[i + 1]},${d[i + 2]}`);
    return seen.size > 2;
  }));
  // Back to a locked floor. The unlock is a real state change on a shared
  // page, and left standing it added a cabinet to every count below — which is
  // how seven later checks failed at once the first time this ran.
  await page.goto(`${base}/index.html`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__hub);
  check('one cabinet per game', await page.locator(CAB).count() === games.length);
  check('the live floor holds only what is being worked on',
    await page.locator(`#cabinets ${CAB}`).count() === active.length && active.length > 0);
  check('the archive holds the rest', await page.locator(`#archived ${CAB}`).count() === archived.length);
  check('the archive is still playable, not hidden — bar anything not up',
    await page.locator('#archived .btn.play').count()
      === archived.filter(g => g.live !== false).length);
  check('the archive names itself',
    (await page.locator('#archive-block .count').textContent()).toLowerCase().match(/extras|archived/) !== null);
  // the archive holds things that were set down as well as things that were
  // finished, and not all of them are still up — the heading must not promise
  // a Play button that the not-up state deliberately removed
  const archiveHead = await page.locator('#archive-block .count').textContent();
  check('and does not promise every archived cabinet is playable',
    archived.every(g => g.live !== false) || !/still playable/i.test(archiveHead));
  // a cabinet can say where it stands without losing its Play button
  const noted = games.filter(g => g.note && g.live !== false);
  check('a playable cabinet can still carry a state note',
    await page.locator(`${CAB} .note`).count() === noted.length);
  check('every cabinet that has something behind it offers Play',
    await page.locator(`${CAB} .btn.play`).count() === games.filter(g => g.live !== false).length);
  check('every cabinet offers Feedback', await page.locator(`${CAB} .btn.ghost`).count() === games.length);
  check('the sketch shelf is there too', await page.locator('.shelf .sketch-link').count() === sketches.length);
  check('the page names itself', (await page.title()).includes('Suds Jack'));

  // every Play button points at its catalogue path, in the order rendered.
  // A pinned cabinet carries ?release=N, and N is READ from versions.json
  // rather than typed here — a release number typed into a fourth file is a
  // fourth file to forget (v34 shipped with three different answers).
  const relVers = JSON.parse(require('node:fs').readFileSync(require('node:path').join(ROOT, 'hub/versions.json'), 'utf8'));
  const pinned = new Set(['slaykallio']);
  await page.waitForFunction(() => [...document.querySelectorAll('a[data-game="slaykallio"]')].some(a => a.href.includes('?release=')));
  const hrefs = await page.locator(`${CAB} .btn.play`).evaluateAll(ns => ns.map(n => n.getAttribute('href')));
  check('Play opens the game it is under, pinned to the release the log names',
    hrefs.join() === games.filter(g => g.live !== false)
      .map(g => pinned.has(g.id) && relVers[g.id] ? `${g.path}?release=${relVers[g.id].v}` : g.path).join());

  // not every button has to work yet — but a button that cannot work must say
  // so rather than pointing at a 404
  const notUp = games.filter(g => g.live === false);
  check('a cabinet with nothing behind it has no Play link',
    await page.locator(`${CAB} .btn.play`).count() === games.length - notUp.length);
  check('it shows a dead button instead', await page.locator(`${CAB} .btn.dead`).count() === notUp.length);
  check('and that button cannot be pressed',
    await page.locator('.cab .btn.dead[disabled]').count() === notUp.length);
  check('its marquee is not a link either',
    await page.locator('.cab.dark a.marquee').count() === 0);
  check('but feedback on it is still open',
    await page.locator('.cab.dark .btn.ghost').count() === notUp.length);
  if (notUp.length) {
    check('and it says why it is not up',
      (await page.locator('.cab.dark .controls').first().textContent()).length > 8);
  }

  // and the ones this branch carries actually resolve — a hub whose buttons
  // 404 is worse than no hub.
  const local = [...games, ...sketches].filter(g => g.inRepo && g.live !== false);
  const dead = [];
  for (const g of local) {
    const r = await page.request.get(`${base}/${g.path}`);
    if (!r.ok()) dead.push(`${g.id} ${r.status()}`);
  }
  check(`every link this branch can see resolves${dead.length ? ` — ${dead}` : ''}`, dead.length === 0);
  // A complete source checkout now contains the deployed catalogue. Keep the
  // assertion explicit so a future import cannot accidentally reintroduce
  // production-only links into main. `deployedOnly: true` is the one
  // standing exception — a game whose entry says, in code, that it lives
  // only on the deployed site on purpose (Piritori's Godot build: a 63MB
  // WASM artefact main does not carry). Anything else missing from the
  // source tree still fails loudly.
  const away = games.filter(g => !g.inRepo && !g.deployedOnly);
  check('the complete source tree carries every visible cabinet', away.length === 0,
    away.length ? away.map((g) => g.id).join(', ') : '');

  // a marquee that draws nothing is a black rectangle nobody notices
  const blank = await page.evaluate(() => {
    const out = [];
    document.querySelectorAll('.cab .art').forEach((c, i) => {
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      const seen = new Set();
      for (let p = 0; p < d.length; p += 4) seen.add(`${d[p]},${d[p + 1]},${d[p + 2]}`);
      if (seen.size < 4) out.push(`${i}:${seen.size}`);
    });
    return out;
  });
  check(`every marquee is painted${blank.length ? ` — ${blank}` : ''}`, blank.length === 0);

  // ...and it is the marquee that cabinet ASKED for. `drawMarquee` falls back
  // to `gel` for a key it does not know, which is right at runtime and silent:
  // a renamed drawing paints a different game's blob and every check above
  // still passes. Only one direction is asserted — the site's catalogue
  // carries cabinets this tree does not (Toko Trip's `cove`), so an art
  // function with no entry here is not evidence of anything.
  const orphans = await page.evaluate(async () => {
    const art = await import('/hub/art.js');
    const keys = new Set(Object.keys(art.ART));
    return (window.__hub.games || []).filter(g => g.art && !keys.has(g.art)).map(g => `${g.id}:${g.art}`);
  });
  check(`every cabinet's marquee key is a real drawing${orphans.length ? ` — ${orphans}` : ''}`, orphans.length === 0);

  // ── feedback: the empty note ──
  await page.locator(CAB).first().locator('.btn.ghost').click();
  check('the panel opens on the game it was asked from',
    (await page.locator('.sheet h2').textContent()).includes(games[0].title));
  check('the rating offers five steps', await page.locator('.pip').count() === 5);
  await page.locator('.sheet .btn.play').click();      // Send, having said nothing
  check('an empty note closes without ceremony', await page.locator('.scrim').count() === 0);
  check('and nothing is recorded for it', (await page.evaluate(() => __hub.feedback.archive())).length === 0);

  // ── three languages, at the top ──
  const lang = await page.evaluate(async () => {
    const i = await import('./hub/i18n.js?v=1');
    const en = i.keysOf('en');
    const missing = {};
    for (const l of ['fi', 'ja']) {
      const have = new Set(i.keysOf(l));
      missing[l] = en.filter(k => !have.has(k));
    }
    // a game's own copy lives in the catalogue, so check it the same way: every
    // field it says in English it should say in the other two
    const FIELDS = ['tagline', 'lineage', 'controls', 'note'];
    const thin = [];
    for (const g of [...__hub.games, ...__hub.sketches]) {
      for (const l of ['fi', 'ja']) {
        for (const f of FIELDS) {
          // lineage is mostly proper nouns and may legitimately not translate
          if (g[f] && f !== 'lineage' && !g[l]?.[f]) thin.push(`${g.id}.${l}.${f}`);
        }
      }
    }
    return { count: en.length, missing, thin };
  });
  check(`the hub says ${lang.count} things, and says them in Finnish${lang.missing.fi.length ? ` — missing ${lang.missing.fi.slice(0, 3)}` : ''}`,
    lang.missing.fi.length === 0);
  check(`and in Japanese${lang.missing.ja.length ? ` — missing ${lang.missing.ja.slice(0, 3)}` : ''}`,
    lang.missing.ja.length === 0);
  check(`every cabinet carries its own words in all three${lang.thin.length ? ` — ${lang.thin.slice(0, 3)}` : ''}`,
    lang.thin.length === 0);

  check('the language row is at the top of the page',
    await page.locator('header .lang-row .lang-btn').count() === 3);
  const langBoxes = await page.$$eval('.lang-btn', bs => bs.map(b => {
    const r = b.getBoundingClientRect();
    return { code: b.textContent, w: Math.round(r.width), h: Math.round(r.height), name: b.getAttribute('aria-label') };
  }));
  check(`by code, with the full name kept as the accessible name (${langBoxes.map(b => b.name)})`,
    langBoxes.every(b => b.code.length === 2 && b.name && b.name.length > 2));
  check('and each is a 44px target', langBoxes.every(b => b.w >= 44 && b.h >= 44));

  const before = await page.locator('#floor-head').textContent();
  // …and the FIRST cabinet's English words, to compare against after the
  // switch. This used to keyword-match the Finnish (`paja|Vektorinen|Selain`),
  // which meant the gate went red the moment another lane rewrote that one
  // game's tagline — which is exactly what happened when Suds Jack v5 landed.
  // A test of the language switch should not be a test of anybody's copy.
  const beforeTag = await page.locator('.cab .tagline').first().textContent();
  await page.locator('.lang-btn[data-lang="fi"]').click();
  const fi = await page.evaluate(() => ({
    head: document.getElementById('floor-head').textContent,
    lang: document.documentElement.lang,
    play: document.querySelector('.cab .btn.play')?.textContent,
    tagline: document.querySelector('.cab .tagline')?.textContent,
    active: document.querySelector('.lang-btn.active')?.dataset.lang,
  }));
  check(`switching relabels the page's own words ("${fi.head}")`, fi.head !== before && fi.head.length > 0);
  check(`and the cabinets' words with them ("${fi.play?.trim()}")`, /PELAA|Pelaa/i.test(fi.play ?? ''));
  // the switch has to reach the CATALOGUE, not just the page furniture: the
  // cabinet's own tagline must change, and must be the fi one the catalogue
  // holds for that cabinet rather than any old different string.
  {
    const wanted = await page.evaluate(() => {
      // a cabinet names itself as `cab-<id>` (hub.js line 35)
      const id = (document.querySelector('.cab')?.id || '').replace(/^cab-/, '');
      const g = __hub.games.find((x) => x.id === id);
      return g?.fi?.tagline ?? null;
    });
    check('and the games\' own copy',
      !!fi.tagline && fi.tagline.trim() !== (beforeTag ?? '').trim()
      && (!wanted || fi.tagline.trim() === wanted.trim()));
  }
  // a page claiming lang="en" while showing Finnish lies to every screen reader
  // and translation tool that asks it
  check('<html lang> follows', fi.lang === 'fi');
  check('and the row marks which one is on', fi.active === 'fi');

  await page.reload({ waitUntil: 'networkidle' });
  check('the choice survives a reload',
    await page.evaluate(() => document.documentElement.lang) === 'fi');
  await page.locator('.lang-btn[data-lang="ja"]').click();
  check('and Japanese is there too',
    /プレイ/.test(await page.locator('.cab .btn.play').first().textContent()));
  await page.locator('.lang-btn[data-lang="en"]').click();
  check('and back to English', (await page.locator('#floor-head').textContent()) === before);

  // ── the offline shell's list ──
  // A precache list is a copy of the page's module graph, and a copy drifts:
  // this caught feedback.js at ?v=7 in sw.js while the page had already moved
  // to ?v=9, which is a hub that loads online and is blank on a plane. There is
  // no build step to generate it, so it is checked instead.
  //
  // It asks the WALKER, not a second pattern of its own. The first version of
  // this check matched `hub/*.js` out of index.html and hub.js — which is the
  // hand-kept list with extra steps all over again: the counter at the top of
  // the page is twelve modules under toko/ and not one of them was looked at,
  // and hub-entry.js's dynamic imports were invisible to it. So it green-lit a
  // worker pinned at `hub/hub.js?v=46` while the page asked for `?v=81`,
  // because withShell's LF-only regex had never matched a CRLF sw.js and no
  // deploy had ever written the list it printed. Comparing the walk against
  // what is actually in the file is the only form of this check that can see
  // a generator that silently does nothing.
  const swSrc = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const { shellOf } = await import('../scripts/sw-shell.mjs');
  const walked = shellOf(ROOT, f => {
    try { return fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch { return null; }
  });
  // `\r?$` — sw.js has MIXED endings, so a bare `$` reads some lines and not
  // others, and a check that silently sees two thirds of a list is worse than
  // one that sees none.
  const listed = [...swSrc.matchAll(/^ {2}'\.\/([^'\r]*)',\r?$/gm)].map(m => m[1])
    .filter(u => u !== '' && u !== 'index.html');
  const absent = walked.filter(u => !listed.includes(u));
  const extra = listed.filter(u => !walked.includes(u));
  check(`the offline shell IS the page's module graph (${walked.length})`
    + `${absent.length ? ` — missing ${absent}` : ''}${extra.length ? ` — stale ${extra}` : ''}`,
    absent.length === 0 && extra.length === 0);

  // The live floor deliberately removed search/tag chrome and the randomizer;
  // their stale tests previously timed out after the production baseline was
  // brought back into source.
  check('the retired find-a-game controls stay off the floor',
    await page.locator('#find-box, .tag-btn, #surprise').count() === 0);
  setHashless: { await page.goto(`${base}/index.html`, { waitUntil: 'networkidle' }); }

  // ── one cabinet, by name ──
  // The point of the second form is a link you can paste to a playtester that
  // puts them in front of the box — getting somebody in front of the box is
  // upstream of getting a note at all.
  const pick = games[2];
  await page.goto(`${base}/index.html#${pick.id}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(200);
  check(`a link to one cabinet lands on it (#${pick.id})`,
    await page.evaluate(id => document.querySelector('.cab.sel')?.id === `cab-${id}`, pick.id));

  await page.goto(`${base}/index.html#${pick.id}/feedback`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.sheet', { timeout: 5000 });
  check('and the /feedback form opens its note panel straight away',
    (await page.locator('.sheet h2').textContent()).includes(pick.title));
  await page.keyboard.press('Escape');

  // a link to something that is no longer listed must not leave a dead address
  // in the bar for the next person who copies it
  await page.goto(`${base}/index.html#no-such-game`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(200);
  check('a link to a cabinet that is gone clears itself', !page.url().includes('#'));

  // the title carries the address, so copy-link works without a share button
  await page.goto(`${base}/index.html`, { waitUntil: 'networkidle' });
  const hrefsById = await page.$$eval('.cab', cs =>
    cs.map(c => [c.id, c.querySelector('.cab-link')?.getAttribute('href')]));
  check('every cabinet title is its own link',
    hrefsById.every(([id, href]) => href === `#${id.replace(/^cab-/, '')}`));

  // ── what you have already tried ──
  check('nothing is marked before you have played anything',
    await page.locator('.tried').count() === 0);
  // Play is a real link, so clicking it here would navigate away before the
  // mark could be read. A capture listener cancels the navigation and the
  // cabinet's own bubble listener still runs — which is the thing under test.
  await page.evaluate(() => {
    const a = document.querySelector('.cab:not(#cab-tokolive) .btn.play');
    a.addEventListener('click', e => e.preventDefault(), true);
    a.click();
  });
  await page.waitForTimeout(150);
  check('pressing Play marks that cabinet tried', await page.locator('.tried').count() === 1);
  const tally = await page.locator('#floor-head').textContent();
  check(`and the heading keeps a tally (${tally.split('·')[1]?.trim()})`, /1/.test(tally));
  check('it survives a reload', await (async () => {
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(200);
    return await page.locator('.tried').count() === 1;
  })());
  // …and so does the TALLY, once versions.json has landed. The heading is shared
  // with the "moved since you were last here" count, and making that one safe to
  // run twice first shipped as a blanket reset of the heading — which erased
  // "N tried" on every visit where nothing had moved. Read after the fetch, or
  // this passes on the frame before the bug happens.
  await page.waitForFunction(() => [...document.querySelectorAll('.ver')].some(v => v.textContent),
    null, { timeout: 5000 });
  await page.waitForTimeout(150);
  const kept = await page.locator('#floor-head').textContent();
  check(`and the tally survives the version numbers landing (${kept.split('·')[1]?.trim()})`, /1/.test(kept));
  // the floor does not reorder itself around it — moving the covers under
  // somebody who just learned where they were costs more than it gives
  const floorOrder = await page.$$eval('.cab:not(#cab-tokolive)', cs => cs.map(c => c.id));
  check('and the floor does not rearrange itself',
    floorOrder[0] === `cab-${games[0].id}` && floorOrder[1] === `cab-${games[1].id}`);
  await page.evaluate(() => localStorage.removeItem('sudsJackHubPlayed'));

  // ── the floor's shape, and whether a note knows which one it saw ──
  check('the status line offers three shapes',
    await page.locator('.layout-row .opt-btn').count() === 3);
  check('and each is a 44px target', (await page.$$eval('.layout-row .opt-btn', bs =>
    bs.map(b => b.getBoundingClientRect()))).every(r => r.width >= 44 && r.height >= 44));

  const rackCols = await page.evaluate(() => __hub.debug.columns());
  check(`the rack puts several across at this width (${rackCols})`, rackCols > 1);

  await page.locator('.layout-row .opt-btn[data-layout="wide"]').click();
  const wide = await page.evaluate(() => ({
    cols: __hub.debug.columns(),
    art: !!document.querySelector('.cab .art')?.getBoundingClientRect().width,
    w: Math.round(document.querySelector('.cab .art').getBoundingClientRect().width),
  }));
  check(`wide gives the cover the row to itself (${wide.w}px)`, wide.cols === 1 && wide.w > 380);

  await page.locator('.layout-row .opt-btn[data-layout="list"]').click();
  const list = await page.evaluate(() => ({
    cols: __hub.debug.columns(),
    marquee: document.querySelector('.cab .marquee')?.getBoundingClientRect().height ?? 0,
    plays: document.querySelectorAll('.cab .btn.play').length,
    tall: Math.round(document.getElementById('cabinets').getBoundingClientRect().height),
  }));
  check(`list drops the covers entirely and keeps every Play (${list.plays})`,
    list.marquee === 0 && list.plays > 0);
  // The budget scales with the catalogue: a fixed ceiling made LISTING A NEW
  // GAME a gate failure (it tripped at 17 cabinets), which is a rule that
  // teaches people either to ignore red or to stop listing. What the check is
  // actually for survives — a list ROW going fat still fails it.
  check(`and fits the floor in about a row's height per game (${list.tall}px for ${list.plays})`,
    list.tall < list.plays * 60);

  await page.reload({ waitUntil: 'networkidle' });
  check('the shape survives a reload',
    await page.evaluate(() => document.documentElement.dataset.layout) === 'list');

  // and the note carries it. A note about a layout nobody can tell you was in
  // force is a note about nothing.
  await page.evaluate(u => __hub.feedback.setEndpoint(u), `${base}/collect`);
  await page.locator(CAB).first().locator('.btn.ghost').click();
  await page.locator('.fb-text').fill('the covers are the reason I came');
  await page.locator('.sheet .btn.play').click();
  await page.waitForFunction(() => document.querySelector('.fb-said'), null, { timeout: 5000 });
  const ctx = collected[collected.length - 1];
  check(`a note records the shape and language it was written in (${ctx?.layout}/${ctx?.lang})`,
    ctx?.layout === 'list' && ctx?.lang === 'en');
  await page.locator('.sheet .btn.ghost').click();
  collected.length = 0;
  await page.evaluate(() => { __hub.debug.setLayout('rack'); localStorage.removeItem('sudsJackHub'); });

  // ── feedback: what the note is ABOUT ──
  // The kinds are ordered per project, and that ordering is the question each
  // project is asking — so it has to survive, not quietly fall back to a fixed
  // list the day someone renames an id.
  const taxo = await page.evaluate(async () => {
    const t = await import('./hub/topics.js?v=11');
    const bare = t.KINDS.map(k => k.id).join();
    const led = Object.fromEntries(__hub.games.map(g => [g.id, t.kindsFor(g.id).map(k => k.id)]));
    const gaps = [];
    for (const g of __hub.games) {
      for (const k of t.KINDS) if (!t.chipsFor(g.id, k.id).length) gaps.push(`${g.id}:${k.id}`);
    }
    return { bare, led, gaps, moved: Object.values(led).filter(o => o.join() !== bare).length };
  });
  check(`every project gets a full set of kinds`,
    Object.values(taxo.led).every(o => o.length === taxo.bare.split(',').length));
  check(`and most of them lead with their own question (${taxo.moved} of ${games.length})`,
    taxo.moved >= games.length - 1);
  check(`every project-and-kind pair offers a suggestion${taxo.gaps.length ? ` — ${taxo.gaps.slice(0, 3)}` : ''}`,
    taxo.gaps.length === 0);

  // ── feedback: a real note, to a working endpoint ──
  await page.evaluate(u => __hub.feedback.setEndpoint(u), `${base}/collect`);
  await page.locator(CAB).nth(1).locator('.btn.ghost').click();
  const kindLabels = await page.$$eval('.kind', bs => bs.map(b => b.textContent));
  const wanted = await page.evaluate(async id => {
    const t = await import('./hub/topics.js?v=11');
    return t.kindsFor(id).map(k => k.label);
  }, games[1].id);
  check(`the panel offers the kinds in this cabinet's order (${kindLabels[0]})`,
    kindLabels.join() === wanted.join());
  await page.locator('.kind').first().click();
  check('picking one brings up its suggestions', await page.locator('.chip').count() > 0);
  const chipText = await page.locator('.chip').first().textContent();
  await page.locator('.chip').first().click();
  // a suggestion is a starting point, not a vote: it must land in the box and
  // leave the sending to you
  check(`a suggestion fills the box rather than sending ("${chipText}")`,
    (await page.inputValue('.fb-text')) === chipText && collected.length === 0);
  await page.locator('.pip').nth(3).click();
  await page.locator('.fb-text').fill('the second wave is a wall');
  await page.locator('.sheet .btn.play').click();
  await page.waitForFunction(() => document.querySelector('.fb-said')?.textContent.includes('workshop'), null, { timeout: 5000 });
  check('a real note is thanked for', true);
  check('the note reached the endpoint', collected.length === 1);
  check('it carries the game, the rating and the words',
    collected[0].game === games[1].id && collected[0].rating === 4 &&
    collected[0].text.includes('wall') && collected[0].source === 'hub');
  check(`and what it is about, so it can be sorted (${collected[0].kind})`,
    collected[0].kind === (await page.evaluate(async id => {
      const t = await import('./hub/topics.js?v=11');
      return t.kindsFor(id)[0].id;
    }, games[1].id)));
  check('and it is kept locally too', (await page.evaluate(() => __hub.feedback.archive())).length === 1);
  await page.locator('.sheet .btn.ghost').click();
  check('the panel closes when it is done', await page.locator('.scrim').count() === 0);

  // ── feedback: an endpoint that will not answer ──
  await page.evaluate(u => __hub.feedback.setEndpoint(u), `${base}/collect-broken`);
  await page.locator('.cab').nth(2).locator('.btn.ghost').click();
  await page.locator('.pip').nth(0).click();
  await page.locator('.fb-text').fill('held note');
  await page.locator('.sheet .btn.play').click();
  await page.waitForFunction(() => document.querySelector('.fb-said')?.textContent.includes('Held'), null, { timeout: 5000 });
  check('an undeliverable note is held, not lost', (await page.evaluate(() => __hub.feedback.outbox())).length === 1);
  check('and the player is told so, not thanked', true);
  await page.locator('.sheet .btn.ghost').click();

  // ── reading back what you have already said ──
  // Two notes on the device now: one delivered, one stuck. A feedback channel
  // you cannot read back is a suggestion box nailed shut, so the archive is
  // visible, and it has to be HONEST about which of the two is which.
  check('the status line offers the notes once there are any',
    await page.locator('#notes-link').count() === 1);
  check('and says how many', /2/.test(await page.locator('#notes-link').textContent()));
  await page.locator('#notes-link').click();
  await page.waitForSelector('.note-list');
  const rows = await page.$$eval('.note-row', ns => ns.map(n => ({
    what: n.querySelector('.note-what').textContent,
    state: n.querySelector('.note-state').textContent,
    held: n.querySelector('.note-state').classList.contains('held'),
    text: n.querySelector('.note-text')?.textContent ?? '',
    meta: n.querySelector('.note-meta').textContent,
  })));
  check(`both notes are listed, newest first (${rows.length})`,
    rows.length === 2 && rows[0].text === 'held note');
  check('the stuck one is marked held and the sent one is not',
    rows[0].held === true && rows[1].held === false);
  check(`each says what it was about (${rows[1].what})`, rows.every(r => r.what.trim().length > 2));
  check(`and which shape of the floor it was written in (${rows[0].meta})`,
    rows.every(r => /rack|wide|list/.test(r.meta)));

  // the held one can be pushed from here rather than waiting for a next visit
  await page.evaluate(u => __hub.feedback.setEndpoint(u), `${base}/collect`);
  await page.locator('.sheet .btn.play').click();
  await page.waitForFunction(() => !document.querySelector('.note-state.held'), null, { timeout: 5000 });
  check('sending the held ones from here clears them', collected.length === 2);
  check('and the panel says so without a reload',
    await page.locator('.note-state.held').count() === 0);

  // and the whole record can be thrown away — the other half of keeping
  // something on somebody's machine. Two presses, the second is the confirm.
  const forget = page.locator('.sheet .btn.ghost').first();
  await forget.click();
  check('forgetting asks once', /again|uudestaan|もう一度/.test(await forget.textContent()));
  await forget.click();
  check('and then does it', (await page.evaluate(() => __hub.feedback.archive())).length === 0);
  check('the link goes away with the last note',
    await page.locator('#notes-link').count() === 0);
  await page.locator('.sheet .btn.ghost').last().click();

  // put the two back so the rest of the suite still has its fixtures
  collected.length = 0;
  await page.evaluate(u => __hub.feedback.setEndpoint(u), `${base}/collect`);
  await page.evaluate(() => __hub.feedback.send({ game: 'tokodrop', kind: 'balance', rating: 4, text: 'the second wave is a wall', ts: Date.now() }));
  await page.evaluate(u => __hub.feedback.setEndpoint(u), `${base}/collect-broken`);
  await page.evaluate(() => __hub.feedback.send({ game: 'hyperdagger', kind: 'bug', rating: 1, text: 'held note', ts: Date.now() + 1 }));

  // the outbox drains once something answers again
  await page.evaluate(u => __hub.feedback.setEndpoint(u), `${base}/collect`);
  const drained = await page.evaluate(() => __hub.feedback.flush());
  check('the outbox drains when the endpoint comes back', drained === 1);
  check('the held note arrives too', collected.length === 2 && collected[1].text === 'held note');
  check('and it leaves the outbox', (await page.evaluate(() => __hub.feedback.outbox())).length === 0);
  check('every note is still kept locally', (await page.evaluate(() => __hub.feedback.archive())).length === 2);

  // ── the panel behaves like a modal ──
  await page.locator(CAB).first().locator('.btn.ghost').click();
  await page.keyboard.press('Escape');
  check('Escape closes the panel', await page.locator('.scrim').count() === 0);
  await page.locator(CAB).first().locator('.btn.ghost').click();
  await page.mouse.click(20, 20);        // the dark outside it
  check('the backdrop closes the panel', await page.locator('.scrim').count() === 0);
  check('and the keyboard goes back where it was',
    await page.evaluate(() => document.activeElement?.textContent.includes('Feedback')));

  // ── the floor everything else in this repo holds ──
  await page.locator(CAB).first().locator('.btn.ghost').click();
  const a11y = await page.evaluate(() => {
    const lum = (c) => {
      const [r, g, b] = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const parse = (s) => (s.match(/\d+/g) || [0, 0, 0]).slice(0, 3).map(Number);
    // A translucent wash — the hover highlight — is not a background: it lets
    // what is behind it through, and reading it as opaque white made a hovered
    // button look like grey-on-white and fail. Only near-opaque layers count.
    const bgOf = (el) => {
      for (let n = el; n && n !== document.documentElement; n = n.parentElement) {
        const b = getComputedStyle(n).backgroundColor;
        if (!b || /transparent/.test(b)) continue;
        const a = b.startsWith('rgba') ? parseFloat(b.split(',')[3]) : 1;
        if (a >= 0.5) return parse(b);
      }
      return [11, 11, 15];
    };
    const ratio = (a, b) => {
      const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
      return (l1 + 0.05) / (l2 + 0.05);
    };
    const dim = [], small = [];
    for (const el of document.querySelectorAll('body *')) {
      const cs = getComputedStyle(el);
      // visibility is inherited, so this skips whole hidden subtrees — a thing
      // nobody can see is neither unreadable nor a small tap target. It also
      // stops a collapsed panel reporting its controls at their SCALED size:
      // the counter shuts with a scaleY(.86), and 44px measured 38.
      if (cs.display === 'none' || cs.visibility === 'hidden'
        || el.classList.contains('sr-only')) continue;
      if ([...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) {
        const size = parseFloat(cs.fontSize);
        const large = size >= 24 || (size >= 18.66 && parseInt(cs.fontWeight, 10) >= 700);
        const r = ratio(parse(cs.color), bgOf(el));
        if (r < (large ? 3 : 4.5)) dim.push(`${el.className || el.tagName} "${el.textContent.trim().slice(0, 16)}" ${r.toFixed(2)}:1`);
      }
      if (el.matches('button, a, input, textarea')) {
        const b = el.getBoundingClientRect();
        if (b.width && (b.width < 44 || b.height < 44)) small.push(`${el.className || el.tagName} ${Math.round(b.width)}x${Math.round(b.height)}`);
      }
    }
    return { dim, small };
  });
  check(`every text colour clears WCAG AA${a11y.dim.length ? ' — ' + a11y.dim.join(', ') : ''}`, a11y.dim.length === 0);
  check(`every control is a 44px target${a11y.small.length ? ' — ' + a11y.small.join(', ') : ''}`, a11y.small.length === 0);
  await page.keyboard.press('Escape');

  // The row grows with the screen, but the marquee is the thing worth looking
  // at, so each step up is only allowed where it still renders large. Both are
  // measured: the column count AND the width a marquee actually gets.
  const cols = () => page.evaluate(() =>
    getComputedStyle(document.getElementById('cabinets')).gridTemplateColumns.split(' ').length);
  const marqueeWidth = () => page.evaluate(() =>
    document.querySelector('.cab .art').getBoundingClientRect().width);
  // 2 / 3 / 4 (owner, 2026-11-11: "smaller, 4 across"). A phone gets two rather than one because one cabinet to a
  // screen turns the floor into a scroll, and comparing two games you cannot
  // see at once is not comparing. The floor a marquee must clear is therefore
  // per step, not one number: a phone's 157px is small and legible, and a
  // desktop shrinking to that would mean the ladder had gone wrong.
  const ladder = [
    [390, 2, 150, 'a phone'], [800, 2, 300, 'a tablet upright'],
    [960, 3, 260, 'a small laptop'], [1180, 4, 230, 'a wide iPad'],
    [1600, 4, 300, 'a large desktop'],
  ];
  const wrong = [], thumbs = [];
  for (const [w, want, floor, what] of ladder) {
    await page.setViewportSize({ width: w, height: 900 });
    await page.waitForTimeout(80);
    const got = await cols();
    if (got !== want) wrong.push(`${what} ${w}px: ${got} not ${want}`);
    const mw = await marqueeWidth();
    if (mw < floor) thumbs.push(`${what} ${Math.round(mw)}px < ${floor}`);
  }
  check(`the row grows 2-3-4 with the screen${wrong.length ? ` — ${wrong}` : ''}`, wrong.length === 0);
  check(`and no step shrinks the marquee past what it can carry${thumbs.length ? ` — ${thumbs}` : ''}`,
    thumbs.length === 0);
  await page.setViewportSize({ width: 1100, height: 900 });

  // a phone, held upright: two to a row, and nothing runs off the side. Two
  // rather than one because one cabinet to a screen turns the floor into a
  // scroll, and you cannot compare two games you cannot see at once.
  await page.setViewportSize({ width: 390, height: 780 });
  await page.waitForTimeout(120);
  check('and two cabinets to a row on a phone', await cols() === 2);
  const phoneArt = await page.evaluate(() =>
    Math.round(document.querySelector('.cab .art').getBoundingClientRect().width));
  check(`the marquee is still big enough to read (${phoneArt}px)`, phoneArt >= 150);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check(`nothing overflows a phone (${overflow}px)`, overflow <= 0);

  // ── the short URL ──
  // AnotherHUB/ is the same page one level down, kept identical apart from a
  // <base> so its relative links still resolve against the site root. Two
  // copies of a page drift; this fails loudly the moment they do.
  const rootHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const shortHtml = fs.readFileSync(path.join(ROOT, 'AnotherHUB', 'index.html'), 'utf8');
  check('the short URL carries a <base> to the site root', /<base href="\.\.\/"/.test(shortHtml));
  check('and is otherwise the same page (no drift)',
    shortHtml.replace(/ {2}<!-- the short URL[\s\S]*?<base href="\.\.\/" \/>\n/, '') === rootHtml);

  await page.goto(`${base}/AnotherHUB/`, { waitUntil: 'networkidle' });
  check('the short URL renders the same floor',
    await page.locator(`#cabinets ${CAB}`).count() === active.length);
  const shortHrefs = await page.locator(`${CAB} .btn.play`).evaluateAll(ns => ns.map(n => n.href));
  check('and its Play links point back up at the games, not into itself',
    shortHrefs.every(h => !h.includes('/AnotherHUB/')));
  const deadShort = [];
  for (const g of local) {
    const r = await page.request.get(shortHrefs.find(h => new URL(h).pathname.endsWith(g.path)) ?? `${base}/${g.path}`);
    if (!r.ok()) deadShort.push(g.id);
  }
  check(`every link resolves from the short URL too${deadShort.length ? ` — ${deadShort}` : ''}`,
    deadShort.length === 0);

  // ── the version each project is on ──
  const versions = JSON.parse(fs.readFileSync(path.join(ROOT, 'hub', 'versions.json'), 'utf8'));
  const unversioned = games.filter(g => g.inRepo && !versions[g.id]);
  const honestlyUnversioned = unversioned.every(g => {
    const dir = path.join(ROOT, g.path.split(/[#?]/)[0]);
    const log = path.join(dir, 'VERSIONS.md');
    const html = path.join(dir, 'index.html');
    if (fs.existsSync(log)) return false;
    const src = fs.existsSync(html) ? fs.readFileSync(html, 'utf8') : '';
    return !/src="(?!\.\.\/)[^"]*?\?v=\d+"/.test(src);
  });
  check(`unversioned cabinets are missing both a log and their own token (${unversioned.map(g => g.id)})`,
    honestlyUnversioned);
  // Versions are DECIMAL from 2026-08-14: `v` is the LABEL a reader sees
  // ("15.1") and `n` is the sort key (15001). Both are asserted, because
  // the pair is the whole point — the label cannot be compared and the key
  // cannot be displayed, so a build that drops either one is broken in a
  // way that shows up as either a wrong number or a wrong "this moved".
  check('every version came from a log or a real cache token',
    Object.values(versions).every(v => /^\d+(\.\d+)?$/.test(String(v.v))
      && Number.isInteger(v.n) && v.n > 0
      && ['VERSIONS.md', 'cache token'].includes(v.from)));
  check('every version label agrees with its sort key',
    Object.values(versions).every(v => {
      const [maj, min] = String(v.v).split('.');
      return v.n === Number(maj) * 1000 + Math.min(999, Number(min ?? 0));
    }));

  // ── THE CABINET CONTRACT ───────────────────────────────────────────────
  // Everything above proves the floor RENDERS. These three prove it is not
  // quietly wrong, and each one is here because it was found broken on `main`
  // by hand rather than by this gate — which had grown very good at catching a
  // page that fails to load and blind to a page that loads a lie.
  {
    // 1. ONE SHELL, one token. `hub/shell.js` is shared by every cabinet and
    //    scripts/deploy-hub.mjs renumbers it across all of them together, so
    //    two different numbers means one page is pinned to a stale home button
    //    and will keep serving it out of cache. `powder/` sat on ?v=17 while
    //    twenty-three others were on ?v=37.
    const shells = new Map();
    for (const g of games.filter(g => g.inRepo && g.live !== false)) {
      const html = path.join(ROOT, g.path.split(/[#?]/)[0], 'index.html');
      if (!fs.existsSync(html)) continue;
      const m = fs.readFileSync(html, 'utf8').match(/hub\/shell\.js\?v=(\d+)/);
      if (m) shells.set(g.id, m[1]);
    }
    const tokens = [...new Set(shells.values())];
    const odd = tokens.length < 2 ? [] : (() => {
      const top = tokens.map(t => [t, [...shells.values()].filter(v => v === t).length])
        .sort((a, b) => b[1] - a[1])[0][0];
      return [...shells].filter(([, v]) => v !== top).map(([id, v]) => `${id}@v${v}`);
    })();
    check(`every cabinet asks for the same hub/shell.js (${tokens.join(', ')})${odd.length ? ` — stale: ${odd}` : ''}`,
      odd.length === 0);

    // 2. THE NUMBER ON THE CABINET IS THE NUMBER IN THE LOG. versions.json is
    //    generated, so it goes stale silently the moment a game ships without
    //    the generator being run — the floor then advertises a release that is
    //    not the one behind the Play button. Found at flashprince (3 vs 7) and
    //    turf (32 vs 34). Same parse as scripts/versions.mjs's topOf().
    const behind = [];
    for (const g of games.filter(g => g.inRepo)) {
      const log = path.join(ROOT, g.path.split(/[#?]/)[0], 'VERSIONS.md');
      if (!fs.existsSync(log)) continue;
      const m = fs.readFileSync(log, 'utf8').match(/^##\s*v(\d+)(?:\.(\d+))?/m);
      if (!m) continue;
      const label = m[2] === undefined ? m[1] : `${m[1]}.${m[2]}`;
      const shown = versions[g.id]?.v;
      if (shown !== undefined && String(shown) !== label) behind.push(`${g.id}: json v${shown}, log v${label}`);
    }
    check(`versions.json agrees with every log${behind.length ? ` — ${behind.join('; ')}` : ''}`,
      behind.length === 0);

    // 3. NO ORPHANED HUB MODULE. `hub/toko-cabinet.js` sat unreferenced next to
    //    the `toko-cabinet-dom.js` that actually ships — two implementations of
    //    one feature, and the dead one still imported games.js and art.js at
    //    their own ?v= tokens, which is the module-instance split CLAUDE.md
    //    warns about waiting for somebody to wire it up.
    const reach = new Set();
    const follow = f => {
      if (reach.has(f) || !fs.existsSync(path.join(ROOT, f))) return;
      reach.add(f);
      const src = fs.readFileSync(path.join(ROOT, f), 'utf8');
      for (const re of [/from\s*'([^']+)'/g, /import\(\s*'([^']+)'/g, /^\s*import\s+'([^']+)'/gm,
        /(?:src|href)="([^"]+)"/g]) {
        for (const m of src.matchAll(re)) {
          const bare = m[1].split('?')[0];
          if (!/\.(js|css)$/.test(bare) || /^(https?:|data:|\/\/)/.test(bare)) continue;
          follow(path.posix.normalize(path.posix.join(path.posix.dirname(f), bare)));
        }
      }
    };
    // From the hub page AND from every cabinet's page: `shell.js` and
    // `padkeys.js` live in hub/ but are reached only from a GAME's index.html,
    // so a walk that starts at the arcade alone calls the home button orphaned.
    follow('index.html');
    for (const g of games.filter(g => g.inRepo)) follow(`${g.path}index.html`);
    const orphans = fs.readdirSync(path.join(ROOT, 'hub'))
      .filter(f => /\.(js|css)$/.test(f) && !reach.has(`hub/${f}`));
    check(`every module in hub/ is reachable from the page${orphans.length ? ` — orphaned: ${orphans}` : ''}`,
      orphans.length === 0);
  }

  await page.reload({ waitUntil: 'networkidle' });
  // not every cabinet has a number — the first one is a game that lives only
  // on the deployed site — so wait for any of them to fill, not for the first
  await page.waitForFunction(
    () => [...document.querySelectorAll('.ver')].some(n => n.textContent), null, { timeout: 5000 });
  // versions.json is fetched, so the numbers land a tick after the floor does.
  // Waiting for them beats sampling mid-flight and calling it a missing version.
  await page.waitForFunction(
    n => document.querySelectorAll('.cab .ver').length >= n, games.length, { timeout: 10000 }
  ).catch(() => {});
  const shown = await page.locator(`${CAB} .ver`).evaluateAll(ns =>
    ns.map(n => [n.dataset.game, n.textContent]).filter(([, t]) => t));
  // versions.json is not a list of cabinets: scripts/versions.mjs also numbers
  // projects that ship like one and are not on the floor (toko/ — the mark,
  // the sting, the badge and the counter). Count the entries that ARE
  // cabinets, or adding one silently fails a check about the rack.
  const numbered = Object.keys(versions).filter(id => games.some(g => g.id === id));
  check(`the cabinets show a version (${shown.length} of ${games.length})`,
    shown.length === numbered.length);
  check('and it is the number the generator found',
    shown.every(([id, text]) => text === `v${versions[id].v}`));
  check('a project with a VERSIONS.md reports its release number, not its token',
    versions.gameoflife.from === 'VERSIONS.md');

  // THE NEWEST FIRST (owner, 2026-11-11). Each entry carries `d`, its last
  // update; once versions.json lands, both floors re-sort on it, ties keeping
  // catalogue order. Read the DOM, not __hub, because the order is what you see.
  await page.waitForFunction(() => window.__hub && document.querySelector('#cabinets .cab'));
  for (const rack of ['#cabinets', '#archived']) {
    const ids = await page.$$eval(`${rack} ${CAB}`, ns => ns.map(n => n.id.replace(/^cab-/, '')));
    const ds = ids.map(id => (versions[id] && versions[id].d) || '');
    check(`${rack} is newest first (${ds.filter(Boolean).length} dated)`,
      ds.every((d, i) => i === 0 || ds[i - 1] >= d));
  }

  // ── what moved since you were last here ──
  // A first visit has nothing to compare against, and marking all twelve as new
  // would say nothing while looking like it said something.
  check('a first visit is not told everything is new',
    await page.locator('.fresh').count() === 0);

  // A visitor who was here when the numbers were lower. The snapshot is planted
  // by an init script rather than by evaluate(): navigating away fires
  // pagehide, which is exactly when the page writes its OWN snapshot, so an
  // evaluate-then-reload would be clobbered by the code under test.
  const older = { tokodrop: 1, hyperdagger: 1, gameoflife: 1 };
  const back = await browser.newContext({ viewport: { width: 1100, height: 900 } });
  await seenSting(back);
  await back.addInitScript(seed => {
    try { localStorage.setItem('sudsJackHubSeen', seed); } catch { /* private mode */ }
  }, JSON.stringify(older));
  const rp = await back.newPage();
  await rp.goto(`${base}/index.html`, { waitUntil: 'networkidle' });
  await rp.waitForFunction(() => document.querySelectorAll('.ver').length
    && [...document.querySelectorAll('.ver')].some(v => v.textContent), null, { timeout: 5000 });
  const marks = await rp.$$eval('.fresh', ns =>
    ns.map(n => [n.closest('.cab').querySelector('.ver').dataset.game, n.textContent]));
  const ids = marks.map(m => m[0]);
  check(`coming back marks what moved (${ids.length}: ${ids.slice(0, 4)})`, ids.length > 0);
  check('the three it had already seen at a lower number are among them',
    Object.keys(older).every(id => !versions[id] || ids.includes(id)));
  check('and a project it had never seen reads as new, not updated',
    marks.every(([id, label]) => (id in older) ? label !== 'new' : label === 'new'));
  const head = await rp.locator('#floor-head').textContent();
  check(`the heading says how many (${head.split('·')[1]?.trim()})`, head.includes(String(ids.length)));
  check('and exactly one tag per cabinet, never two',
    marks.length === new Set(ids).size, `${marks.length} tags over ${new Set(ids).size} cabinets`);

  // ── and it stays one tag when the floor is REBUILT mid-fetch ──
  // Every `updated` tag used to be on screen twice, and neither the check above
  // nor a local server could see it. showVersions() ran on every render() and
  // started its own fetch; three ordinary things rebuild the floor (the WebXR
  // probe resolving, the konami unlock, a language switch), so two fetches were
  // in flight across a rack that had been thrown away and rebuilt, and BOTH
  // landed on the new cabinets. 46 tags over 26 cabinets, while the heading —
  // which counts one run — said 23.
  //
  // Reproducing it needs the fetch to be SLOW, which a loopback server is not,
  // so the route holds versions.json for 400ms: that is the window a real
  // network gives and the local one does not. It then switches language inside
  // that window, which is the most ordinary way a person opens it.
  await rp.route('**/versions.json*', async r => {
    await new Promise(x => setTimeout(x, 400));
    await r.continue();
  });
  await rp.goto(`${base}/index.html`, { waitUntil: 'commit' });
  await rp.waitForSelector('.lang-btn[data-lang="fi"]', { timeout: 5000 });
  await rp.locator('.lang-btn[data-lang="fi"]').click();
  await rp.waitForFunction(() => document.querySelectorAll('.fresh').length > 0,
    null, { timeout: 5000 });
  await rp.waitForTimeout(700);
  const twice = await rp.$$eval('.cab', ns => ns
    .map(c => [c.id, c.querySelectorAll('.fresh').length])
    .filter(([, n]) => n > 1));
  check(`a rebuild during the fetch does not double the tag${twice.length ? ` — ${twice.slice(0, 4).map(t => t.join(':'))}` : ''}`,
    twice.length === 0);
  const reHead = await rp.locator('#floor-head').textContent();
  const reTags = await rp.locator('.fresh').count();
  check(`and the heading's count still matches the tags (${reTags})`,
    reHead.includes(String(reTags)));
  await back.close();

  // ── a controller ──
  // No real pad in a headless browser, so stand one in front of the Gamepad
  // API and drive it. This is the whole point of pad.js being one module: the
  // arcade and every game read the same fake.
  // Back to a desktop first: the phone check above left a one-column grid, and
  // "down crosses a row" means something different in one column.
  await page.setViewportSize({ width: 1100, height: 900 });
  await page.goto(`${base}/index.html`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__hub?.attract);
  await page.evaluate(() => {
    window.__pad = { buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0], connected: true, id: 'stub' };
    navigator.getGamepads = () => [window.__pad];
    window.__hub.debug.padHint();
  });
  // A press that follows a link tears down the page mid-evaluate, which is the
  // press working — not a failure. Swallow that one error and let the
  // navigation assertion below be the judge.
  const tap = (i) => page.evaluate(async n => {
    window.__pad.buttons[n].pressed = true;
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    window.__pad.buttons[n].pressed = false;
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  }, i).catch(e => { if (!/context was destroyed|navigation/i.test(String(e))) throw e; });
  const push = (x, y) => page.evaluate(async ([dx, dy]) => {
    window.__pad.axes = [dx, dy, 0, 0];
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    window.__pad.axes = [0, 0, 0, 0];
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  }, [x, y]);

  check('a connected pad announces itself in the status line',
    await page.locator('#pad-hint').count() === 1);
  // the big screen is stop 0 and the cabinets follow it
  check('and takes the big screen', await page.evaluate(() => __hub.debug.selected() === 0 && document.getElementById('attract').classList.contains('sel')));
  const onScreen = await page.evaluate(() => __hub.attract.at);
  await push(1, 0);
  check('right turns it to another game, and stays on it', await page.evaluate(was => __hub.debug.selected() === 0 && __hub.attract.at !== was, onScreen));
  await push(0, 1);
  check('down goes to the first cabinet', await page.evaluate(() => __hub.debug.selected()) === 1);
  await push(0, -1);
  check('and up comes back to the screen', await page.evaluate(() => __hub.debug.selected()) === 0);
  await push(0, 1);
  await push(1, 0);
  check('right moves one cabinet along', await page.evaluate(() => __hub.debug.selected()) === 2);
  const liveCols = await cols();
  await push(0, 1);
  check(`down crosses a whole row of ${liveCols}, not one card`,
    await page.evaluate(() => __hub.debug.selected()) === 2 + liveCols);
  await push(-1, 0);
  check('left comes back', await page.evaluate(() => __hub.debug.selected()) === 1 + liveCols);
  check('the selection is real focus, so the keyboard agrees',
    await page.evaluate(() => document.activeElement.closest('.cab') === document.querySelectorAll('.cab')[__hub.debug.selected() - 1]));
  check('and it is visible without a mouse',
    await page.locator('.cab.sel').count() === 1);

  // Y opens the note panel for whatever is selected, and the pad can work it
  await tap(3);
  check('Y leaves a note on the selected cabinet', await page.locator('.scrim').count() === 1);
  await push(1, 0);
  check('the d-pad sets the rating', await page.locator('.pip.lit').count() > 0);
  await tap(1);
  check('B closes the panel', await page.locator('.scrim').count() === 0);

  // A plays: the cabinet's own Play link, followed for real
  const want = await page.evaluate(() => document.querySelectorAll('.cab')[__hub.debug.selected() - 1].querySelector('.btn.play').getAttribute('href'));
  await Promise.all([
    page.waitForURL(u => u.href.includes(want.replace(/\/$/, '')), { timeout: 8000 }).catch(() => {}),
    tap(0),
  ]);
  check(`A plays the selected cabinet (${want})`, page.url().includes(want.replace(/\/$/, '')));
  await page.goto(`${base}/index.html`, { waitUntil: 'networkidle' });

  // arrow keys do the same, for anyone who never picks up a pad
  await page.waitForFunction(() => window.__hub?.attract);
  await page.evaluate(() => __hub.debug.select(1));
  await page.keyboard.press('ArrowRight');
  check('the arrow keys move the same selection',
    await page.evaluate(() => __hub.debug.selected()) === 2);

  // ── the way back, on every game page ──
  const shelled = games.filter(g => g.inRepo && g.live !== false);
  // The two single-page checks below are about hub/shell.js, which is the SAME
  // file on every cabinet — so the page they use should be the lightest one,
  // not whichever game happens to sort first in the catalogue. It was
  // `shelled[0]`, which is Concrete, the heaviest boot on the floor: the hold
  // test intermittently read the gamepad before the page had settled and the
  // run also picked up a stray "Failed to fetch", so a game nobody was editing
  // could turn the arcade's gate red. Smallest entry page, decided by bytes so
  // it stays true as the floor changes.
  const light = [...shelled].sort((a, b) => {
    // `g.path` is a URL, not a folder: Flash Prince's is `flashprince/#flooded-city`,
    // and joining that asks for a directory named `#flooded-city`. It read as
    // Infinity, the lightest page on the floor dropped out, and the checks
    // below landed on Kindling — a React build that injects its HOME button
    // after hydration — and failed there instead of testing shell.js.
    const size = g => { try { return fs.statSync(path.join(ROOT, g.path.split(/[#?]/)[0], 'index.html')).size; }
                        catch { return Infinity; } };
    return size(a) - size(b);
  })[0] ?? shelled[0];
  const missing = [], badHref = [], small = [];
  for (const g of shelled) {
    await page.goto(`${base}/${g.path}`, { waitUntil: 'domcontentloaded' });
    // Wait for the button rather than sampling once, the same way the pad
    // bridge below does. Kindling cannot add it before hydration: its app
    // renders <html> itself, so React owns the document and deletes any body
    // child it did not render — the button was there at domcontentloaded and
    // gone a tick later, which read as a cabinet with no way home.
    const home = page.locator('.arcade-home');
    await home.waitFor({ state: 'attached', timeout: 6000 }).catch(() => {});
    if (await home.count() !== 1) { missing.push(g.id); continue; }
    const href = await home.getAttribute('href');
    // The site root, which is `/` here and `/Suds-Jack/` in production. A
    // cabinet that masks its URL to the deployed path — Kindling does, its
    // router basepath is baked in — makes the shell resolve home against
    // that, which is right there and looks wrong here.
    if (!['/', '/Suds-Jack/'].includes(new URL(href).pathname)) badHref.push(`${g.id}->${href}`);
    const box = await home.boundingBox();
    if (!box || box.height < 44) small.push(`${g.id} ${Math.round(box?.height ?? 0)}px`);
  }
  check(`every game carries the home button${missing.length ? ` — missing ${missing}` : ''}`, missing.length === 0);
  check(`and it points at the hub${badHref.length ? ` — ${badHref}` : ''}`, badHref.length === 0);
  check(`and it is a 44px target${small.length ? ` — ${small}` : ''}`, small.length === 0);

  // A tap, not a click. Several games preventDefault touchstart outside their
  // own UI so a stray thumb never nudges the ship — toko-drop does, and a
  // defaultPrevented touchstart means the browser never synthesises the click a
  // tap would produce. The button worked with a mouse and did nothing under a
  // thumb, which is exactly the shape of bug a headless click test misses.
  const touch = await browser.newContext({
    viewport: { width: 420, height: 780 }, hasTouch: true, isMobile: true,
  });
  const tp = await touch.newPage();
  await tp.goto(`${base}/${light.path}`, { waitUntil: 'domcontentloaded' });
  await tp.evaluate(() => {
    // Stand in for the game, faithfully: toko-drop swallows every touch that is
    // not in its own UI, in the CAPTURE phase and non-passive. That detail
    // matters — cancelling touchstart there also cancels the pointer stream, so
    // the element gets pointercancel and never pointerup. An earlier version of
    // this stub bubbled, which let a pointerup-only fix pass here and still fail
    // on the real page.
    addEventListener('touchstart', e => {
      if (!e.target.closest('#overlay')) e.preventDefault();
    }, { passive: false, capture: true });
  });
  await tp.waitForSelector('.arcade-home');
  const box = await tp.locator('.arcade-home').boundingBox();
  await tp.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  await tp.waitForTimeout(700);
  check('a tap gets home even when the game swallows touches',
    new URL(tp.url()).pathname === '/' || tp.url().endsWith('/index.html'));
  await touch.close();

  // ── the on-screen button, for one-button games ──
  // Tiny 2D's entire control is a held press. With a mouse that is discoverable
  // the moment you click; under a thumb there is nothing to say the screen is
  // the button. The catalogue's `touch` entry puts one on screen — and it must
  // hold the SAME key the pad holds, so a thumb and a controller are one code
  // path rather than two.
  const oneBtn = catalogue.filter(g => g.touch?.key);
  check(`the catalogue declares an on-screen button somewhere (${oneBtn.map(g => g.id)})`,
    oneBtn.length > 0);
  for (const g of oneBtn) {
    STUB.add(`/${g.path}`);
    const tctx = await browser.newContext({
      viewport: { width: 420, height: 780 }, hasTouch: true, isMobile: true,
    });
    const gp = await tctx.newPage();
    await gp.goto(`${base}/${g.path}`, { waitUntil: 'domcontentloaded' });
    await gp.waitForSelector('.arcade-touch');
    // the game listens on window for its own keys; record what actually arrives
    await gp.evaluate(() => {
      window.__keys = [];
      addEventListener('keydown', e => window.__keys.push(`down:${e.code}`));
      addEventListener('keyup', e => window.__keys.push(`up:${e.code}`));
    });
    const btn = gp.locator('.arcade-touch');
    check(`${g.id}: the button is on screen under a thumb`, await btn.isVisible());
    const b = await btn.boundingBox();
    check(`${g.id}: and it is a thumb-sized target (${Math.round(b.width)}px)`, b.width >= 64 && b.height >= 64);
    check(`${g.id}: and it sits where a thumb already is`,
      b.x + b.width > 420 * 0.5 && b.y + b.height > 780 * 0.6);

    // a real touch hold, not a synthesised click: press, stay down, let go
    const cdp = await tctx.newCDPSession(gp);
    const pt = [{ x: b.x + b.width / 2, y: b.y + b.height / 2, radiusX: 12, radiusY: 12, force: 1 }];
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt });
    await gp.waitForTimeout(120);
    const during = await gp.evaluate(() => window.__keys.slice());
    check(`${g.id}: holding it holds ${g.touch.key} down`, during.join() === `down:${g.touch.key}`);
    check(`${g.id}: and the button reads as pressed`,
      await gp.locator('.arcade-touch.down').count() === 1);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await gp.waitForTimeout(120);
    const after = await gp.evaluate(() => window.__keys.slice());
    check(`${g.id}: letting go releases it, once`,
      after.join() === `down:${g.touch.key},up:${g.touch.key}`);
    await tctx.close();

    // and it stays out of the way of anyone with a mouse, who found the
    // control by clicking on their first attempt
    await page.goto(`${base}/${g.path}`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.arcade-touch', { state: 'attached' });
    check(`${g.id}: and a mouse never sees it`,
      await page.locator('.arcade-touch').isVisible() === false);
  }

  // TOKO beside HOME, under a thumb, on a game that lays a table — the sticker
  // in the corner is inert on a touchscreen by design (it sits on the stick),
  // so this is the only way a phone reaches him without leaving the run. Never
  // on a mouse, and never on a game with no table to seat him at.
  {
    const tctx = await browser.newContext({
      viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true,
    });
    const tp = await tctx.newPage();
    await tp.goto(`${base}/slaykallio/`, { waitUntil: 'domcontentloaded' });
    const shown = await tp.waitForFunction(() => {
      const e = document.querySelector('.arcade-toko');
      return e && getComputedStyle(e).display !== 'none';
    }, null, { timeout: 15000 }).then(() => true, () => false);
    check('a thumb gets TOKO beside HOME on a game with a table', shown);
    if (shown) {
      const geo = await tp.evaluate(() => {
        const t = document.querySelector('.arcade-toko').getBoundingClientRect();
        const h = document.querySelector('.arcade-home').getBoundingClientRect();
        return { w: t.width, h: t.height, clear: t.left >= h.right };
      });
      check(`and it is a 44px target clear of HOME (${Math.round(geo.w)}x${Math.round(geo.h)})`,
        geo.w >= 44 && geo.h >= 44 && geo.clear);
      const bb = await tp.locator('.arcade-toko').boundingBox();
      await tp.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2);
      check('a tap seats him at the table, in the game',
        await tp.waitForFunction(() => document.querySelector('.toko-table .toko-chat.is-open'),
          null, { timeout: 30000 }).then(() => true, () => false)
        && /\/slaykallio\/$/.test(tp.url()));
    }
    // Toko Drop is signed but lays no table (owner's call), which is exactly
    // the case: a sticker, and still no TOKO button
    await tp.goto(`${base}/toko-drop/`, { waitUntil: 'domcontentloaded' });
    await tp.waitForTimeout(1500);
    check('no TOKO on a game with no table', await tp.locator('.arcade-toko').count() === 0);
    await tctx.close();
    const mp = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    await mp.goto(`${base}/slaykallio/`, { waitUntil: 'domcontentloaded' });
    await mp.waitForTimeout(2000);
    check('and a mouse never sees it — the sticker is the way there',
      await mp.locator('.arcade-toko').isVisible() === false);
    await mp.close();
  }

  // holding Start on a game page walks back to the arcade
  await page.goto(`${base}/${light.path}`, { waitUntil: 'networkidle' });
  // networkidle does not mean the shell module has RUN. Stub the pad before the
  // button exists and the first poll reads null, getComputedStyle throws, the
  // wait rejects on its own exception and the run reports both "the fill never
  // started" and a page error — one late module, two red checks, neither of
  // them about the thing being tested.
  await page.locator('.arcade-home .fill').waitFor({ state: 'attached', timeout: 6000 });
  await page.evaluate(() => {
    window.__pad = { buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0], connected: true, id: 'stub' };
    navigator.getGamepads = () => [window.__pad];
    window.__pad.buttons[9].pressed = true;
  });
  // Wait for the fill, do not sleep past it. A fixed 220ms raced the first
  // gamepad poll on a heavy page (three.js still settling) and reported 0 —
  // the assertion is that holding Start fills the button, not that it fills
  // inside a quarter of a second.
  // Null-safe on purpose: the hold ENDS in a navigation to the arcade, where
  // this element does not exist, so a predicate that dereferences it races its
  // own success and throws into the page.
  const filled = await page.waitForFunction(
    () => { const el = document.querySelector('.arcade-home .fill');
            return !!el && parseFloat(getComputedStyle(el).width) > 0; },
    null, { timeout: 3000 }).then(() => true).catch(() => false);
  check('holding Start starts filling the home button', filled);
  await page.waitForFunction(() => location.pathname === '/' || location.pathname.endsWith('/index.html'), null, { timeout: 4000 });
  check('and holding it long enough goes back to the arcade', true);

  // ── the pad bridge, for games with no pad code of their own ──
  const bridged = catalogue.filter(g => g.pad && g.pad !== 'native' && g.inRepo);
  for (const g of bridged) {
    await page.goto(`${base}/${g.path}`, { waitUntil: 'domcontentloaded' });
    // Wait for the handle rather than sampling once. Not every game loads the
    // shell from a top-level <script>: radiofree imports it dynamically once
    // its own boot is done, so at domcontentloaded there is nothing to read
    // and this reported an unbridged pad on a game whose pad works fine.
    const wired = await page.waitForFunction(
      () => !!window.__arcadeShell?.bridged, null, { timeout: 6000 })
      .then(() => true).catch(() => false);
    check(`${g.id} gets a pad bridged onto it`, wired);
    check(`${g.id} is matched to its own catalogue entry`,
      await page.evaluate(() => window.__arcadeShell?.game) === g.id);
  }
  // and a game that reads a pad itself is left completely alone
  // This fixture tests the shared shell's key bridge. Native-home cabinets
  // own their controller/HOME code; the all-cabinet HOME check above still
  // visits them, and their game repository runs their interaction gates.
  const native = catalogue.find(g => g.pad === 'native' && g.inRepo && g.hubHome !== 'native');
  if (native) {
    await page.goto(`${base}/${native.path}`, { waitUntil: 'domcontentloaded' });
    check(`${native.id} reads its own pad, so nothing is layered on it`,
      await page.evaluate(() => window.__arcadeShell.bridged) === null);
  }

  // The key bridge actually produces the key a game listens for.
  //
  // Every keys-bridged cabinet now lives on the deployed site rather than in
  // this repo (Drop Cabal used to be the one here, until it grew its own pad
  // reader — a crosshair needs an axis, so a keystroke could never carry it).
  // So drive `attachPad` directly with a stub binding, hosted on a page that
  // bridges nothing itself: whatever keys turn up are the bridge's own work,
  // with no second one to confuse them for.
  const host = native;
  await page.goto(`${base}/${host.path}`, { waitUntil: 'domcontentloaded' });
  await page.evaluate(async () => {
    window.__seen = [];
    addEventListener('keydown', e => window.__seen.push('down:' + e.code), true);
    addEventListener('keyup', e => window.__seen.push('up:' + e.code), true);
    window.__pad = { buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0], connected: true };
    navigator.getGamepads = () => [window.__pad];
    const { attachPad } = await import(new URL('../hub/padkeys.js?v=7', location.href).href);
    attachPad({ keys: { left: 'KeyA', right: 'KeyD', b0: 'Space' } });
  });
  await page.evaluate(async () => {
    window.__pad.axes = [1, 0, 0, 0];                      // stick right
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    window.__pad.axes = [0, 0, 0, 0];                      // let go
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    window.__pad.buttons[0].pressed = true;                // A
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    window.__pad.buttons[0].pressed = false;
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
  const seen = await page.evaluate(() => window.__seen);
  check(`the stick presses the game's own run key (${seen.filter(s => s.includes('KeyD')).length} events)`,
    seen.includes('down:KeyD'));
  check('and releases it when the stick comes back', seen.includes('up:KeyD'));
  check('A presses the roll key the game documents', seen.includes('down:Space'));
  // a face button is a key, so it must let go of it — Tiny 2D's whole game is
  // holding the press into the hill and releasing at the lip, which a button
  // that tapped and released a frame later could not play
  check('and lets go of it when the button comes up', seen.includes('up:Space'));
  const order = seen.filter(e => e.endsWith('Space'));
  check(`in that order, and once each (${order.join(' ')})`,
    order.join() === 'down:Space,up:Space');


  // ── the room ──
  // Atmosphere, and the whole promise is that none of it gets in the way. So
  // what is checked is mostly that it LEAVES: the boot veil clears itself, the
  // counters stay off the wall until there is something to count.
  await page.goto(`${base}/index.html`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__hub);
  await page.waitForTimeout(1000);
  check('the power-on veil takes itself off the page',
    (await page.$$('.power-on')).length === 0);

  // ── the intro ──
  // Once per TAB, so it has to be driven in a context that has not used its
  // one go yet — on the shared page above it played before the first check and
  // every assertion here would pass without ever running.
  {
    const boot = await browser.newContext({ viewport: { width: 1000, height: 700 } });
    const seen = sel => bp => bp.$$(sel).then(a => a.length > 0);
    const veil = seen('.power-on');

    let bp = await boot.newPage();
    await bp.goto(`${base}/index.html`, { waitUntil: 'commit' });
    // POLLED, not sampled. A bounding rect is the TRANSFORMED box, and the
    // veil mounts whenever the module finishes loading rather than at a fixed
    // offset from navigation — so any single moment catches the sweep somewhere
    // different, and a fixed 420ms read it at 956 of 1000px on one run and
    // failed. Waiting for it to land asserts the same thing without racing.
    await bp.waitForFunction(() => {
      const i = document.querySelector('.power-on i');
      return i && Math.abs(i.getBoundingClientRect().width - innerWidth) < 2;
    }, null, { timeout: 3000 });
    check('the intro opens across the whole screen', await bp.evaluate(() => {
      const i = document.querySelector('.power-on i');
      // the ELEMENT is the viewport — the sweep above proves the animation
      // reaches across it, this proves there is nothing narrower underneath
      return i.offsetWidth === innerWidth && i.offsetHeight === innerHeight;
    }));
    // one input, and the WHOLE thing goes — not one half of it
    await bp.keyboard.press('Escape');
    await bp.waitForTimeout(500);
    check('any key skips it from the first frame',
      !await veil(bp) && (await bp.$$('.toko-sting')).length === 0);
    check('and a skipped mark is still unseen next time',
      await bp.evaluate(() => !localStorage.getItem('tokoSting')));
    await bp.close();

    // a pasted link means somebody came for one thing
    bp = await boot.newPage();
    await bp.goto(`${base}/index.html#hyperdagger`, { waitUntil: 'commit' });
    await bp.waitForTimeout(260);
    check('a deep link gets no intro at all', !await veil(bp));
    await bp.close();
    await boot.close();

    // reduced motion gets no tube at all
    const still = await browser.newContext({
      viewport: { width: 1000, height: 700 }, reducedMotion: 'reduce',
    });
    bp = await still.newPage();
    await bp.goto(`${base}/index.html`, { waitUntil: 'commit' });
    await bp.waitForTimeout(500);
    check('reduced motion gets no tube', !await veil(bp));
    await bp.close();
    await still.close();
  }

  // ── the mark, in front of a game ──
  // A studio logo goes before the GAME, not before the menu. So Play holds the
  // navigation, plays it once per browser, and goes when it is done — and the
  // second Play is a plain link again.
  {
    const run = await browser.newContext({ viewport: { width: 1000, height: 700 } });
    const bp = await run.newPage();
    await bp.goto(`${base}/index.html`, { waitUntil: 'networkidle' });
    await bp.waitForFunction(() => window.__hub);
    check('an unintroduced browser has not seen the mark',
      await bp.evaluate(() => !localStorage.getItem('tokoSting')));

    await bp.click('#cab-dropcabal a.play');
    await bp.waitForSelector('.toko-sting', { timeout: 3000 });
    check('starting a game plays the mark first', true);
    check('and it records WHICH of the two was shown',
      ['draw', 'goo'].includes(await bp.evaluate(() => localStorage.getItem('tokoStingStyle'))));

    // One input puts it away AND lets you through — skipping the logo must not
    // strand you on the page you were leaving. Waited on by URL rather than by
    // a timeout, and matched on `.toko-sting` rather than [role="img"]: every
    // signed game carries a badge with that role, so looking for one found the
    // signature in the corner of the game just navigated to and called it the
    // sting still being on screen.
    // This assertion checks navigation; destination CDN loading is independent.
    await bp.keyboard.press('Escape');
    await bp.waitForURL('**/dropcabal/', { timeout: 4000, waitUntil: 'commit' });
    check('the mark is skippable and still takes you to the game',
      bp.url().endsWith('/dropcabal/'));

    // second time it is a plain link
    await bp.goto(`${base}/index.html`, { waitUntil: 'networkidle' });
    await bp.waitForFunction(() => window.__hub);
    await bp.click('#cab-tokodrop a.play');
    await bp.waitForURL('**/toko-drop/', { timeout: 4000, waitUntil: 'commit' });
    check('the next game start is a plain link, no mark',
      (await bp.$$('.toko-sting')).length === 0);
    await bp.close();
    await run.close();
  }

  // sound is off until asked, and says which it is
  check('sound is off on arrival',
    await page.$eval('.sound-row .opt-btn', b => b.getAttribute('aria-pressed') === 'false'));
  await page.click('.sound-row .opt-btn');
  check('and the toggle says so when it is on',
    await page.$eval('.sound-row .opt-btn', b => b.getAttribute('aria-pressed') === 'true'));
  await page.click('.sound-row .opt-btn');

  // The counters only exist once there is something to count. Cleared first:
  // the checks further up press Play for their own reasons, and this ran
  // against a machine that had already "played" nine things.
  await page.evaluate(() => {
    for (const k of ['sudsJackHubCredits', 'sudsJackHubTickets', 'sudsJackHubDays',
      'sudsJackHubPlayed', 'tokoDropHi']) localStorage.removeItem(k);
  });
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__hub);
  check('an untouched machine has no counters on the wall',
    (await page.$$('.wall-row')).length === 0);
  await page.evaluate(() => {
    __hub.debug.markPlayed('tokodrop');
    localStorage.setItem('tokoDropHi', '4242');
  });
  await page.waitForTimeout(60);
  check('pressing Play puts a credit on the wall',
    (await page.$eval('.wall-row', n => n.textContent)).includes('1 credit'));
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__hub);
  check('and a game you have played shows your best, off your own disk',
    (await page.$eval('#cab-tokodrop .best', n => n.textContent)).includes('4,242'));
  check('a game you have not played shows no score line at all',
    (await page.$$('#cab-skltr .best')).length === 0);

  // Chat may download before the asynchronously imported hub has initialized.
  // Delay only network delivery to reproduce that ordering on both entries.
  for (const entry of ['/', '/AnotherHUB/']) {
    const context = await browser.newContext();
    const startup = await context.newPage();
    const startupErrors = [];
    startup.on('pageerror', e => startupErrors.push(e.message));
    await startup.addInitScript(() => localStorage.setItem('tokoSting', '1'));
    await startup.route('**/hub/hub.js?v=*', async route => {
      await new Promise(resolve => setTimeout(resolve, 800));
      await route.continue();
    });
    await startup.goto(base + entry);
    await startup.waitForFunction(() => window.__hub?.chat, {}, { timeout: 10000 });
    await startup.reload();
    await startup.waitForFunction(() => window.__hub?.chat, {}, { timeout: 10000 });
    check(`chat waits for hub initialization on ${entry}, including reload`, startupErrors.length === 0);
    await context.close();
  }

  check(`zero console/page errors overall${errors.length ? ` — ${errors[0]}` : ''}`, errors.length === 0);

  await browser.close();
  server.close();
  console.log(failures ? `\n${failures} FAILED` : '\nall hub checks passed');
  process.exit(failures ? 1 : 0);
})();
