// The game in a real browser: the lobby, a real key press into a real run,
// the pause, a whole river to the results screen.
//   NODE_PATH=$(npm root -g) node tooberz/test/smoke.cjs
// Everything long is driven with __tz.debug.advance(n) — sim steps, not wall
// clock — because a software-rendered frame can take most of a second.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  let f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});

let fails = 0, n = 0;
const ok = (c, msg) => { n++; console.log((c ? '  ok   ' : '  FAIL ') + msg); if (!c) fails++; };

(async () => {
  await new Promise(r => server.listen(0, r));
  const base = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('response', r => { if (r.status() >= 400 && /tooberz/.test(r.url())) errs.push(r.status() + ' ' + r.url()); });

  await page.goto(base + '/tooberz/?seed=3', { waitUntil: 'load' });
  await page.waitForFunction(() => window.__tz && window.__tz.mode === 'lobby', null, { timeout: 90000 });
  const vis = id => page.evaluate(i => { const e = document.getElementById(i); return !!e && getComputedStyle(e).display !== 'none'; }, id);

  ok(await vis('lobby') && !(await vis('hud')) && !(await vis('cards')), 'boots to the lobby, with no HUD over it');
  ok(await page.evaluate(() => __tz.sim.tubers.length === 4 && __tz.sim.tubers.every(t => t.bot)), 'the lobby river has four CPU tubers on it');
  const s0 = await page.evaluate(() => { __tz.debug.advance(120); return __tz.sim.leadS; });
  ok(s0 > 10, 'and they are actually going somewhere');
  ok(await page.evaluate(() => {
    const c = document.querySelector('#world canvas'), g = document.createElement('canvas'); g.width = 64; g.height = 36;
    __tz.view.update(0);
    const x = g.getContext('2d'); x.drawImage(c, 0, 0, 64, 36);
    const d = x.getImageData(0, 0, 64, 36).data, seen = new Set();
    for (let i = 0; i < d.length; i += 4) seen.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4));
    return seen.size > 12;
  }), 'the canvas is painted with a scene, not a flat colour');
  ok(await page.locator('.seat').count() === 4, 'four seats are offered');

  // sit down with a REAL key, and let the lobby count itself down
  await page.keyboard.press('Space');
  await page.waitForFunction(() => __tz.seats.length === 1, null, { timeout: 15000 });
  ok(await page.locator('.seat.in').count() === 1, 'SPACE takes the first seat');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => __tz.seats.length === 2, null, { timeout: 15000 });
  ok(true, 'ENTER takes the second, on the same keyboard');
  await page.waitForFunction(() => __tz.mode === 'play', null, { timeout: 60000 });
  ok(await vis('hud') && await vis('cards') && !(await vis('lobby')), 'the lobby drops everyone into a run');
  ok(await page.evaluate(() => { const t = __tz.sim.tubers; return t.length === 4 && !t[0].bot && !t[1].bot && t[2].bot && t[3].bot; }), 'two humans and two CPU tubers');
  ok(await page.locator('.tag').count() === 2, 'each human wears a name tag');

  // through the countdown, then real keys drive the real path
  await page.evaluate(() => __tz.debug.advance(60 * 3 + 30));
  ok(await page.evaluate(() => __tz.sim.phase === 'run'), 'three, two, one, go');
  await page.keyboard.down('KeyA');
  await page.waitForTimeout(300);
  const mv = await page.evaluate(() => { const i = __tz.input.read('kb1', {}, false); return i.mx; });
  ok(mv === -1, 'holding A reads as paddling left');
  const u0 = await page.evaluate(() => { const p = __tz.sim.tubers[0].rider.translation(); return p.x - __tz.R.cx(-p.z); });
  await page.evaluate(() => __tz.debug.advance(90));
  const u1 = await page.evaluate(() => { const p = __tz.sim.tubers[0].rider.translation(); return p.x - __tz.R.cx(-p.z); });
  await page.keyboard.up('KeyA');
  ok(u1 < u0 - 0.8, `and the tube goes left (${u0.toFixed(1)} → ${u1.toFixed(1)})`);

  await page.keyboard.down('Space');
  await page.waitForTimeout(200);
  await page.evaluate(() => __tz.debug.advance(70));
  const ch = await page.evaluate(() => __tz.sim.tubers[0].charge);
  ok(ch === 1, 'holding SPACE pulls the sling back');
  const sh0 = await page.evaluate(() => __tz.sim.tubers[0].stats.shots);
  await page.keyboard.up('Space');
  await page.waitForTimeout(200);
  await page.evaluate(() => __tz.debug.advance(2));
  ok(await page.evaluate(k => __tz.sim.tubers[0].stats.shots === k + 1, sh0), 'letting go fires it');

  // pause really stops the river
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => __tz.mode === 'pause', null, { timeout: 15000 });
  const t0 = await page.evaluate(() => __tz.sim.clock);
  await page.waitForTimeout(700);
  ok(await vis('pause') && await page.evaluate(t => __tz.sim.clock === t, t0), 'ESC pauses, and the river holds still');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => __tz.mode === 'play', null, { timeout: 15000 });
  ok(true, 'ESC again resumes');

  // the rest of the river: the two idle humans are carried and rescued along
  const end = await page.evaluate(() => {
    let k = 0;
    while (__tz.sim.phase !== 'done' && k < 60 * 400) { __tz.debug.advance(60); k += 60; }
    const s = __tz.sim;
    return { phase: s.phase, time: s.time, finished: s.finished, team: s.teamScore(), bad: s.tubers.some(t => !Number.isFinite(t.rider.translation().y)) };
  });
  ok(end.phase === 'done' && !end.bad, `the run ends (${end.time.toFixed(0)}s, ${end.finished}/4 across the line, team ${end.team})`);
  ok(end.finished >= 2, 'the CPU tubers finish');
  await page.waitForFunction(() => __tz.mode === 'results', null, { timeout: 30000 });
  ok(await vis('results') && await page.locator('#res-table tr').count() === 5, 'the results table lists all four');
  ok(await page.evaluate(() => +localStorage.getItem('tooberzBest') > 0 || __tz.sim.teamScore() === 0), 'the team best is kept');
  await page.keyboard.press('Space');
  await page.waitForFunction(() => __tz.mode === 'lobby', null, { timeout: 15000 });
  ok(await page.evaluate(() => __tz.seats.length === 2), 'and the couch is still seated for the next river');

  ok(await page.evaluate(() => !!document.querySelector('[data-hub-shell], #hub-shell, .hub-shell') || [...document.querySelectorAll('a,button')].some(e => /hub|home/i.test(e.textContent + (e.getAttribute('aria-label') || '')))), 'the way back to the arcade is on the page');
  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));

  // portrait still frames the river
  await page.setViewportSize({ width: 420, height: 800 });
  await page.waitForTimeout(400);
  ok(await page.evaluate(() => __tz.view.camera.aspect < 1 && document.documentElement.scrollWidth <= innerWidth), 'a tall window reframes without overflowing');

  await browser.close(); server.close();
  console.log(fails ? `\n${fails} of ${n} FAILED` : `\nall ${n} smoke checks passed`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
