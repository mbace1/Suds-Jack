// The big screen (hub/attract.js) and the films it plays.
//   NODE_PATH=$(npm root -g) node test/attract.cjs
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp4': 'video/mp4', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  let p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
  if (!fs.existsSync(p)) { res.writeHead(404); return res.end(); }
  const b = fs.readFileSync(p), h = { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'accept-ranges': 'bytes' }, r = req.headers.range?.match(/(\d+)-(\d*)/);
  if (r) { const z = r[2] ? +r[2] : b.length - 1; res.writeHead(206, { ...h, 'content-range': `bytes ${r[1]}-${z}/${b.length}` }); return res.end(b.subarray(+r[1], z + 1)); }
  res.writeHead(200, h); res.end(b);
});
let failures = 0;
const check = (name, ok) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`); if (!ok) failures++; };
const seenSting = ctx => ctx.addInitScript(() => localStorage.setItem('tokoSting', '1'));

(async () => {
  await new Promise(r => server.listen(0, r));
  const base = `http://localhost:${server.address().port}`, browser = await chromium.launch();
  const { GAMES: games } = await import(path.join(ROOT, 'hub/games.js'));
  // THE BIG SCREEN. Real footage of real games, and never at the price of
  // anything else: no films, no network or no motion wanted all leave a floor
  // that works exactly as it did.
  {
    const dir = path.join(ROOT, 'hub/tapes');
    const listed = JSON.parse(fs.readFileSync(path.join(dir, 'tapes.json'), 'utf8'));
    const loose = fs.readdirSync(dir).filter(f => /\.(mp4|jpg)$/.test(f) && !listed.includes(f.replace(/\.\w+$/, '')));
    const short = listed.filter(id => !['mp4', 'jpg'].every(x => fs.existsSync(path.join(dir, `${id}.${x}`))));
    const heavy = listed.filter(id => fs.statSync(path.join(dir, `${id}.mp4`)).size > 900e3);
    check(`tapes.json names every film that is there, film and still both (${listed.length})${loose.concat(short).length ? ` — ${loose.concat(short)}` : ''}`, !loose.length && !short.length && listed.length > 0);
    // the site carries cabinets this branch does not, and their films travel with
    // the rest; what matters is that the screen never offers one it cannot open
    const away = listed.filter(id => !games.some(g => g.id === id));
    if (away.length) console.log(`      (not in this tree's catalogue, so not on its screen: ${away})`);
    check(`no film is over 900 KB${heavy.length ? ` — ${heavy}` : ''}`, !heavy.length);

    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await seenSting(ctx);
    const p = await ctx.newPage(), oops = [];
    p.on('pageerror', e => oops.push(e.message));
    await p.goto(base + '/');
    await p.waitForFunction(() => window.__hub?.attract && window.__hub.versions, null, { timeout: 15000 });
    const shown = await p.evaluate(() => __hub.attract.list);
    check(`only games on the floor are on the screen (${shown.length})`, shown.length > 0 && shown.every(id => games.some(g => g.id === id && g.live !== false)));
    const first = await p.evaluate(() => ({ at: __hub.attract.at, newest: __hub.attract.list[0], href: document.querySelector('.big-play').href, name: document.querySelector('.big-name').textContent }));
    check(`the big screen opens on the newest game that has a film (${first.at})`, first.at === first.newest);
    check('and its Play goes to that game', first.href.includes(games.find(g => g.id === first.at).path));
    check('the film plays', await p.waitForFunction(() => __hub.attract.video?.currentTime > 0.2, null, { timeout: 15000 }).then(() => true, () => false));
    check('one screen, one film', await p.evaluate(() => document.querySelectorAll('video').length === 0 && __hub.attract.floor.alive().length === 0));
    if (shown.length > 1) {
      await p.evaluate(() => __hub.attract.turn(1));
      check('turning it brings the next game, name and link with it', await p.evaluate(was => __hub.attract.at !== was.at && document.querySelector('.big-name').textContent !== was.name && document.querySelector('.big-play').href !== was.href, first));
    }
    await p.evaluate(() => __hub.debug.setLang('fi'));
    check('it speaks the page\'s language', /KOLIKKO/i.test(await p.textContent('.big-coin')));
    // the coin: a second press, before the run starts, is a change of mind
    await p.evaluate(() => __hub.debug.setLang('en'));
    await p.click('.big-coin'); await p.waitForTimeout(150); await p.click('.big-coin'); await p.waitForTimeout(900);
    check('a second press of the coin takes it back', await p.evaluate(() => !__hub.run.running()) && /COIN/i.test(await p.textContent('.big-coin')));
    await p.click('.big-coin');
    const five = await p.waitForFunction(() => __hub.run.running()?.log.map(x => x.g.id), null, { timeout: 15000 }).then(h => h.jsonValue(), () => []);
    check(`a coin starts a run of five different games (${five})`, five.length === 5 && new Set(five).size === 5);
    check('and the page behind it holds still', await p.evaluate(() => !document.querySelector('video') && __hub.attract.video === null));
    await p.goBack();
    check('the browser\'s Back leaves the run and not the arcade', await p.waitForFunction(() => window.__hub && !__hub.run.running() && !document.querySelector('.run'), null, { timeout: 8000 }).then(() => true, () => false) && new URL(p.url()).pathname === '/');
    // every game the run can draw is on the floor, says what to do in all three languages, and has its picture
    const roster = await p.evaluate(() => Object.entries(__hub.run.ROSTER).map(([id, r]) => ({ id, ok: r.do.length === 3 && r.do.every(Boolean) && typeof r.go === 'function' })));
    check('every game in the roster says what to do in three languages', roster.every(x => x.ok));
    const untried = await p.evaluate(() => { const g = __hub.active, r = g.filter(x => __hub.run.ROSTER[x.id]), seen = Object.fromEntries(r.slice(2).map(x => [x.id, 1])); return __hub.run.draw(g, seen).slice(0, 2).every(x => !seen[x.id]); });
    check('the ones you have not opened come first', untried);
    // two real games, two seconds each, all the way through
    const pair = ['sudsjack', 'flashprince'];
    await p.evaluate(ids => { __hub.feedback.setEndpoint(''); window.__over = 0; __hub.run.start({ games: ids.map(id => __hub.games.find(g => g.id === id)), t: __hub.t, lang: __hub.lang, href: g => g.path, played: __hub.debug.markPlayed, done: () => { window.__over++; }, seconds: 2 }); }, pair);
    check('the card says what to do before the game is up', (await p.textContent('.run-do')).length > 8);
    check('the first game is really being played when its clock starts', await p.waitForFunction(() => __hub.run.running()?.live && __hub.run.running().i === 0, null, { timeout: 25000 }).then(() => p.evaluate(() => document.querySelector('.run-game').contentWindow.__sudz.state().mode === 'play'), () => false));
    check('and the keyboard is the game\'s', await p.evaluate(() => document.activeElement === document.querySelector('.run-game')));
    check('time up brings the next one by itself', await p.waitForFunction(() => __hub.run.running()?.live && __hub.run.running().i === 1, null, { timeout: 25000 }).then(() => true, () => false));
    check('at the end it asks which was best', await p.waitForSelector('.run-ask', { timeout: 15000 }).then(() => p.$$eval('.run-pick', b => b.length === 2), () => false));
    const before = await p.evaluate(() => __hub.feedback.archive().length);
    await p.click('.run-pick');
    const got = await p.evaluate(() => __hub.feedback.archive()[0]);
    check('one tap answers, and it is kept as a note about that game', await p.evaluate(n => __hub.feedback.archive().length === n + 1, before) && pair.includes(got.game) && got.kind === 'run' && !('rating' in got));
    check('and offers the way back into it', /flashprince|sudz/.test(await p.getAttribute('.run-card.end .big-play', 'href')));
    await p.click('.run-card.end .big-row button:last-child');
    check('leaving puts the floor back', await p.evaluate(() => !document.querySelector('.run') && !document.documentElement.classList.contains('in-run') && window.__over === 1));
    check('and both are marked as tried', await p.evaluate(ids => ids.every(id => __hub.debug.played()[id]), pair));
    check(`and nothing broke on the way${oops.length ? ` — ${oops[0]}` : ''}`, !oops.length);
    await ctx.close();

    const calm = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 390, height: 844 } });
    await seenSting(calm);
    const q = await calm.newPage();
    await q.goto(base + '/');
    await q.waitForFunction(() => window.__hub?.attract, null, { timeout: 15000 });
    await q.waitForTimeout(600);
    check('with less motion asked for it is a picture, and nothing plays', await q.evaluate(() => !__hub.attract.video && !!__hub.attract.at));
    check('and it fits a phone', await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const wide = await q.evaluate(async () => { const out = []; for (const l of ['en', 'fi', 'ja']) { __hub.debug.setLang(l); const n = __hub.run.start({ games: [__hub.games.find(g => g.id === 'sudsjack')], t: __hub.t, lang: __hub.lang, href: () => 'about:blank', played() {}, done() {} }); await new Promise(r => setTimeout(r, 250)); out.push(...[...document.querySelectorAll('.run-bar .btn')].map(b => Math.round(b.getBoundingClientRect().right))); document.querySelector('.run-bar .btn:last-of-type').click(); await new Promise(r => setTimeout(r, 400)); } return out; });
    check(`on a phone the way out of a run is on the screen (${wide})`, wide.length === 6 && wide.every(x => x <= 390));
    await calm.close();

    const bare = await browser.newContext();
    await seenSting(bare);
    const r = await bare.newPage();
    await r.route('**/tapes.json', x => x.fulfill({ status: 404, body: '' }));
    await r.goto(base + '/');
    await r.waitForFunction(() => window.__hub);
    await r.waitForTimeout(500);
    check('with no films the floor is simply the floor', await r.evaluate(() => document.getElementById('attract').hidden && document.querySelectorAll('.cab').length > 5));
    await bare.close();
  }

  await browser.close(); server.close();
  console.log(failures ? `\n${failures} FAILED` : '\nall big-screen checks passed');
  process.exit(failures ? 1 : 0);
})().catch(e => { console.log('Error:', e.message); process.exit(1); });
