// itch.cjs — the game as itch.io shows it (v168), and every other short screen.
//
// itch.io plays the game in a frame of 960 x 540 (itch/README.md, the owner's embed settings). That is shorter than
// any desktop window the menus were laid out on and taller than a phone held sideways, and until v168 it stood
// between the two layouts: the title, SETTINGS, the campaign and a room's result were each cut off at the bottom of
// the frame. This gate holds every menu to its screen at the sizes people play at:
//
//   itch       960 x 540   the itch.io frame
//   sideways   844 x 390   a phone held sideways
//   small      667 x 375   a small phone held sideways
//   laptop    1366 x 650   a 1366 x 768 laptop's browser window
//   upright    390 x 844   a phone held upright
//
// in English, Finnish and Japanese. A menu FITS when its panel is inside the screen and does not scroll. The
// week's result is the one card allowed to scroll (it lists five rooms; v168 leaves it as it was).
//
//   NODE_PATH=$(npm root -g) node test/itch.cjs            # every size, three languages
//   NODE_PATH=$(npm root -g) node test/itch.cjs --shots /tmp/out   # and a picture of each
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png' };
const SHOTS = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : null;
const SIZES = { itch: [960, 540], sideways: [844, 390], small: [667, 375], laptop: [1366, 650], upright: [390, 844] };
// each screen: what brings it up, run in the page (`t` is __toko)
const PRE = `const t = __toko, nap = (ms) => new Promise((r) => setTimeout(r, ms)), until = async (f) => { for (let i = 0; i < 150 && !f(); i++) await nap(100); };`;
const SCREENS = {
  title: `t.toMenu(); await nap(300);`,
  settings: `t.toMenu(); await nap(150); t.ui.openOptions(() => {}, { records: true }); await nap(250);`,
  records: `t.toMenu(); await nap(150); t.ui.h.onRecords(); await nap(250);`,
  today: `await t.loadToday(); await t.loadWeek(); t.toMenu(); await nap(150); t.ui.h.onToday(); await nap(300);`,
  campaign: `t.toMenu(); await nap(150); t.ui.h.onCampaign(); await nap(1200);`,
  pause: `t.showcase(['globbo'], { heroZ: 0.5 }); await nap(300); t.ui.h.onPause(); await nap(300);`,
  // an ARCADE run's end: the gel that got you, the numbers, AGAIN
  over: `t.showcase(['globbo'], { heroZ: 0.5 }); await nap(200); t.world.score = 48210; t.world.killedBy = 'globbo'; t.world.hero.alive = false; t.world.over = true; t.finish(); await nap(400);`,
  // TODAY'S ROOM, cleared: the numbers, the grade lines, RETRY, SHARE, TODAY
  roomEnd: `await t.loadToday(); t.ui.h.onTodayRoom(); await until(() => t.state === 'play'); t.world.over = true; t.world.roomResult = { id: t.world.room.id, grade: 'B', outcome: 'clear', score: 33000, kills: 21 }; t.finish(); await nap(400);`,
  // and died in: the gel's card on top of all that
  roomDead: `await t.loadToday(); t.ui.h.onTodayRoom(); await until(() => t.state === 'play'); t.world.hero.alive = false; t.world.killedBy = 'hoppa'; t.world.over = true; t.world.roomResult = { id: t.world.room.id, grade: 'F', outcome: 'dead', score: 900, kills: 2, why: 'died' }; t.finish(); await nap(400);`,
};
const PROBE = `(() => { const m = document.getElementById('menu'), r = m.getBoundingClientRect();
  return { hidden: m.hidden, screen: m.dataset.screen, scroll: m.scrollHeight - m.clientHeight, off: r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1,
    small: [...m.querySelectorAll('button')].filter((b) => b.getBoundingClientRect().height > 0 && b.getBoundingClientRect().height < 43.5).map((b) => Math.round(b.getBoundingClientRect().height) + 'px ' + (b.textContent || '').slice(0, 16)) }; })()`;
const server = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!f.startsWith(ROOT)) { r.writeHead(403); r.end(); return; }
  fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] ?? 'application/octet-stream' }); r.end(b); });
});
let failed = 0, passed = 0;
const check = (ok, what) => { if (ok) passed++; else { failed++; console.log(`✘ ${what}`); } };
server.listen(0, '127.0.0.1', async () => {
  const url = `http://127.0.0.1:${server.address().port}/?webgl&nointro`;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  for (const lang of ['en', 'fi', 'ja']) {
    const ctx = await browser.newContext({ viewport: { width: 960, height: 540 }, hasTouch: true, deviceScaleFactor: 1 });
    await ctx.addInitScript((l) => { try { localStorage.setItem('toko2.lang', l); } catch {} }, lang);
    const page = await ctx.newPage(), errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(url, { waitUntil: 'load' });
    await page.waitForFunction(() => !!window.__toko?.ready, null, { timeout: 90000 }).catch(() => {});
    await page.waitForTimeout(1000);
    for (const [size, [width, height]] of Object.entries(SIZES)) {
      await page.setViewportSize({ width, height }); await page.waitForTimeout(200);
      for (const [name, code] of Object.entries(SCREENS)) {
        const at = `${size} ${width}x${height} ${lang} ${name}`;
        let s; try { await page.evaluate(`(async () => { ${PRE} ${code} })()`); s = await page.evaluate(PROBE); } catch (e) { check(false, `${at}: ${String(e).slice(0, 160)}`); continue; }
        if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${size}-${lang}-${name}.png`) });
        check(!s.hidden, `${at}: the panel is up`);
        check(!s.off, `${at}: the panel is inside the screen`);
        check(s.scroll <= 1, `${at}: the panel shows whole (it scrolls by ${s.scroll}px)`);
        // a thumb's 44 px on the sizes a thumb plays at
        if (size !== 'itch' && size !== 'laptop') check(!s.small.length, `${at}: every button is 44px tall or more (${s.small.slice(0, 3).join(', ')}${s.small.length > 3 ? ` and ${s.small.length - 3} more` : ''})`);
      }
    }
    check(!errs.length, `${lang}: no page error (${errs.slice(0, 2).join(' | ')})`);
    await ctx.close();
  }
  console.log(`${failed ? '✘' : '✔'} itch gate: ${passed} checks passed${failed ? `, ${failed} failed` : ''}`);
  await browser.close(); server.close(); process.exit(failed ? 1 : 0);
});
