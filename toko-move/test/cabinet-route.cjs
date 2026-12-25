// THE ROUTE A PLAYER ACTUALLY TAKES: the hub floor, the Toko Move cabinet, its
// PLAY link, and the game booting on the other side.
//
// Every deploy this lane has made verified the game at its own URL and the
// cabinet's presence in the catalogue. Neither of those is the route. On
// 2026-09-06 the cabinet was reported missing from the hub: it was there, at
// position 20 of 24, describing the superseded Mini Metro lane through a
// runtime patch that still said v2.24 two releases later. A check that opens
// the game directly cannot see any of that.
//
// This is the `suds-hub-release` skill's rule — "verify the exact Hub/cabinet
// route in a browser, through title/menu into gameplay" — made runnable.
//
//   node toko-move/test/cabinet-route.cjs [rootDir]
//
// Defaults to this checkout; point it at a gh-pages worktree to verify a deploy
// before pushing it.
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  let p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
  if (!fs.existsSync(p)) { res.writeHead(404); return res.end('no'); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => { if (cond) { pass++; console.log(`  ok   ${name}`); } else { fail++; console.log(`  FAIL ${name}${extra ? ' — ' + extra : ''}`); } };

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = [];
  page.on('pageerror', e => errs.push(String(e).slice(0, 160)));
  page.on('response', r => { if (r.status() >= 400) errs.push(`HTTP ${r.status()} ${r.url().replace(base, '')}`); });

  await page.goto(`${base}/`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__hub?.games?.length, null, { timeout: 15000 }).catch(() => {});
  // The version is FETCHED (hub/versions.json) and painted onto the card when
  // it lands; on the deployed floor — 26 cabinets, the counter, the power-on —
  // that is later than on this branch's, and a single sample read the card
  // before it. Wait for a version to appear, then read; the timeout leaves the
  // check to fail honestly if none ever does.
  await page.waitForFunction(() => /v\d+\.\d+/.test(document.getElementById('cab-tokomove')?.innerText || ''), null, { timeout: 8000 }).catch(() => {});

  // ---- the cabinet is on the floor, and findable ------------------------
  const cab = await page.evaluate(() => {
    const g = (window.__hub?.games || []);
    const i = g.findIndex(x => x.id === 'tokomove');
    const el = document.getElementById('cab-tokomove');
    const r = el?.getBoundingClientRect();
    const text = el?.innerText || '';
    return { i, total: g.length, present: !!el, y: r ? Math.round(r.y + scrollY) : null,
             text, entry: i < 0 ? null : g[i] };
  });
  ok('the catalogue has a Toko Move cabinet', cab.i >= 0);
  ok('and it renders a card on the floor', cab.present);
  // Buried is the same as absent for finding one. Six cabinets is roughly two
  // rows on a desktop floor and the first screen on a phone.
  ok(`it is near the top of the floor (#${cab.i + 1} of ${cab.total})`, cab.i >= 0 && cab.i < 6);

  // ---- the card describes THIS game, not the lane it replaced -----------
  const t = cab.text.toLowerCase();
  ok('the card does not describe the superseded line-drawing lane',
    !/drag stop to stop|drag from stop|draw a line/.test(t), cab.text.slice(0, 90));
  for (const word of ['courier', 'tram']) ok(`the card says what you do ("${word}")`, t.includes(word));
  ok('the card carries a version', /v\d+\.\d+/.test(cab.text), cab.text.slice(0, 60));

  // ---- and the version it shows is the one that will load ---------------
  const shown = (cab.text.match(/v(\d+\.\d+)/) || [])[1];
  // v3.0: the bare address is the card journey (play.js); the real-time game
  // behind ?classic carries the same number
  const built = fs.readFileSync(path.join(ROOT, 'toko-move/js/play.js'), 'utf8').match(/BUILD_VERSION\s*=\s*'([^']+)'/)?.[1];
  ok(`the cabinet's version matches the build (${shown} vs ${built})`, shown === built);

  // ---- the way HOME, which a hand-deploy renumbers and nobody notices ---
  // `hub/shell.js` is the site's own module: the HOME button and the hold on
  // Start. Every cabinet asks for it with a `?v=` token, and the site-wide
  // deploy script rewrites all of them together. A hand-deploy does not, so
  // this lane shipped `?v=17` onto a site running `?v=35` five releases
  // running (v2.22..v2.26) and another lane had to repair it. The token is
  // the whole bug: a cabinet pinned to an old shell serves an old HOME button
  // out of cache forever while every other cabinet gets the new one.
  //
  // The invariant is agreement, not a number — this checkout and the deploy
  // worktree are legitimately on different tokens. So: whatever the rest of
  // the floor asks for, ask for that.
  const shellTok = f => (fs.readFileSync(f, 'utf8').match(/hub\/shell\.js\?v=(\d+)/) || [])[1];
  const mine = shellTok(path.join(ROOT, 'toko-move/index.html'));
  const others = {};
  for (const d of fs.readdirSync(ROOT, { withFileTypes: true })) {
    if (!d.isDirectory() || d.name === 'toko-move') continue;
    const f = path.join(ROOT, d.name, 'index.html');
    if (!fs.existsSync(f)) continue;
    const v = shellTok(f);
    if (v) others[v] = (others[v] || 0) + 1;
  }
  const ranked = Object.entries(others).sort((a, b) => b[1] - a[1]);
  const [modal, count] = ranked[0] || [];
  ok('the cabinet asks for the shared HOME shell at all', !!mine, 'no ../hub/shell.js in index.html');
  ok('and hub/shell.js is really in this tree', fs.existsSync(path.join(ROOT, 'hub/shell.js')));
  if (modal) ok(`its shell token matches the rest of the floor (?v=${mine} vs ?v=${modal} on ${count} cabinets)`,
    mine === modal, ranked.map(([v, n]) => `v${v}\u00d7${n}`).join(' '));

  // ---- THE ROUTE: press Play and land in the game -----------------------
  const play = page.locator('#cab-tokomove a', { hasText: 'PLAY' }).first();
  const has = await play.count();
  ok('the cabinet has a Play link', has > 0);
  if (has) {
    await play.click();
    // The arcade HOLDS this navigation: pressing Play can run the Toko sting
    // first (once per browser) and only then send you through. So the URL is
    // asserted AFTER the game has come up, not after the click — checking it
    // early reported the hub's own address and called a working route broken.
    const booted = await page.waitForFunction(() => window.__tm3 && !document.getElementById('play')?.disabled, null, { timeout: 25000 })
      .then(() => true).catch(() => false);
    ok('Play lands on the game', /toko-move/.test(page.url()), page.url().replace(base, ''));
    ok('and the game boots through it', booted);
    if (booted) {
      const start = await page.locator('#play').textContent().catch(() => '');
      ok('the start button is ready, not a load failure', /START/i.test(start || ''), start);
      await page.click('#play').catch(() => {});
      await page.waitForSelector('#v3panel .eventOpt', { timeout: 15000 }).catch(() => {});
      const live = await page.evaluate(() => ({ v: window.__tm3.version, kind: window.__tm3.card()?.kind,
        buttons: document.querySelectorAll('#v3panel .eventOpt').length }));
      ok('pressing START deals the first card', ['bag', 'dispatch'].includes(live.kind), String(live.kind));
      ok('and it can be answered, three ways (v3.18)', live.buttons === 3, `${live.buttons} buttons`);
      ok(`the running build is ${built}`, live.v === built, live.v);
    }
  }

  ok('no console or network errors on the whole route', errs.length === 0, errs.slice(0, 3).join(' | '));

  console.log(`\n  cabinet route: ${pass} passed, ${fail} failed  (${ROOT})`);
  await browser.close();
  server.close();
  process.exit(fail ? 1 : 0);
});
