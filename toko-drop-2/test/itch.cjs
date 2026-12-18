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
// week's cards joined in v170, with two more rules: no line cut off with "…", no button's name over two lines.
//
// v169, IN THE FRAME: the game as a 960 x 540 frame on a longer page that scrolls, as itch.io's is. In a run the
// keys the game plays with (the arrows, Space), Page Up/Down, Home, End and the mouse wheel must not scroll that
// page, and a click on the page around the frame pauses the run. On the title the wheel is still the page's.
//
//   NODE_PATH=$(npm root -g) node test/itch.cjs            # every size, three languages
//   NODE_PATH=$(npm root -g) node test/itch.cjs --shots /tmp/out   # and a picture of each
//   NODE_PATH=$(npm root -g) node test/itch.cjs --frame    # IN THE FRAME alone (--fit: the sizes alone)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png' };
const SHOTS = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : null;
const SIZES = { itch: [960, 540], sideways: [844, 390], small: [667, 375], laptop: [1366, 650], upright: [390, 844] };
const DESK = ['itch', 'laptop'];   // v171: these two are a desktop's (a mouse, no touch screen); the other three a phone's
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
  // v170: THIS WEEK — between two rooms, and the chain broken in its fourth room (the five rooms listed)
  weekStep: `await t.loadWeek(); t.ui.h.onWeek(); await until(() => t.state === 'play'); t.world.hero.lives = 2; t.world.over = true; t.world.roomResult = { id: t.world.room.id, grade: 'B', outcome: 'clear', score: 14200, kills: 18 }; t.finish(); await nap(400);`,
  weekEnd: `await t.loadWeek(); t.ui.h.onWeek(); await until(() => t.state === 'play'); for (let i = 0; i < 3; i++) { t.world.over = true; t.world.roomResult = { id: t.world.room.id, grade: 'A', outcome: 'clear', score: 21000, kills: 18 }; t.finish(); await nap(250); t.ui.h.onWeekNext(); await until(() => t.state === 'play'); } t.world.hero.lives = 0; t.world.hero.alive = false; t.world.killedBy = 'hoppa'; t.world.over = true; t.world.roomResult = { id: t.world.room.id, grade: 'F', outcome: 'dead', score: 900, kills: 2, why: 'died' }; t.finish(); await nap(400);`,
};
const PROBE = `(() => { const m = document.getElementById('menu'), r = m.getBoundingClientRect();
  return { hidden: m.hidden, screen: m.dataset.screen, scroll: m.scrollHeight - m.clientHeight, off: r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1,
    cut: [...m.querySelectorAll('.label, .sub, h2, .mode, dd')].filter((e) => e.getBoundingClientRect().width > 0 && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible').map((e) => e.textContent.slice(0, 40)),
    broke: [...m.querySelectorAll('.item .label')].filter((e) => e.getBoundingClientRect().height > (parseFloat(getComputedStyle(e).fontSize) || 17) * 1.9).map((e) => e.textContent.slice(0, 40)),
    small: [...m.querySelectorAll('button')].filter((b) => b.getBoundingClientRect().height > 0 && b.getBoundingClientRect().height < 43.5).map((b) => Math.round(b.getBoundingClientRect().height) + 'px ' + (b.textContent || '').slice(0, 16)) }; })()`;
const HOST = `<!doctype html><body style="margin:0;background:#222;color:#999"><div style="height:80px">a page around the game</div><iframe src="/index.html?webgl&nointro" width="960" height="540" style="border:0;display:block;margin:0 auto" allowfullscreen></iframe><div style="height:2400px">and under it</div></body>`;
const server = http.createServer((q, r) => {
  if (q.url === '/host') { r.writeHead(200, { 'content-type': 'text/html' }); r.end(HOST); return; }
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
  const ONLY = process.argv.includes('--frame') ? 'frame' : process.argv.includes('--fit') ? 'fit' : '';   // one part alone
  for (const lang of ONLY === 'frame' ? [] : process.argv.includes('--lang') ? [process.argv[process.argv.indexOf('--lang') + 1]] : ['en', 'fi', 'ja']) for (const desk of [true, false]) {
    const ctx = await browser.newContext({ viewport: { width: 960, height: 540 }, hasTouch: !desk, deviceScaleFactor: 1 });
    await ctx.addInitScript((l) => { try { localStorage.setItem('toko2.lang', l); } catch {} }, lang);
    const page = await ctx.newPage(), errs = [];
    let at = 'boot';   // where the walk is, so a page error says which screen threw it
    page.on('pageerror', (e) => errs.push(`${e.message} [${at}] ${(e.stack || '').split('\n').slice(1, 4).map((l) => l.trim().replace(/https?:\/\/[^/]+\//, '')).join(' < ')}`));
    await page.goto(url, { waitUntil: 'load' });
    await page.waitForFunction(() => !!window.__toko?.ready, null, { timeout: 90000 }).catch(() => {});
    await page.waitForTimeout(1000);
    // v171: what is in the player's hands before they touch anything — a desktop's title says how the keys play
    // (it said "LEFT THUMB MOVES"), a phone's how the thumbs do; SETTINGS has the thumb sticks' two rows on a phone
    // and how the keys and a pad play on a desktop
    {
      const h = await page.evaluate(`(async () => { ${PRE} t.toMenu(); await nap(300); const src = document.querySelector('#menu .hint')?.dataset.src; t.ui.openOptions(() => {}, { records: true }); await nap(250);
        const r = { src, rows: document.querySelectorAll('#menu .list.set .item.setting').length, keys: document.querySelectorAll('#menu .list.set .keys').length }; t.toMenu(); return r; })()`);
      const who = `${desk ? 'a desktop' : 'a phone'} ${lang}`;
      check(h.src === (desk ? 'keys' : 'touch'), `${who}: the title's hint is for the ${desk ? 'keys' : 'thumbs'} before any input (it is for "${h.src}")`);
      check(desk ? h.rows === 5 && h.keys === 2 : h.rows === 7 && h.keys === 0, `${who}: SETTINGS has ${desk ? 'five rows and how the keys and a pad play' : 'seven rows, the thumb sticks\' two among them'} (${h.rows} rows, ${h.keys} paragraphs)`);
    }
    for (const [size, [width, height]] of Object.entries(SIZES)) {
      if (DESK.includes(size) !== desk) continue;
      await page.setViewportSize({ width, height }); await page.waitForTimeout(200);
      for (const [name, code] of Object.entries(SCREENS)) {
        at = `${size} ${width}x${height} ${lang} ${name}`;
        let s; try { await page.evaluate(`(async () => { ${PRE} ${code} })()`); s = await page.evaluate(PROBE); } catch (e) { check(false, `${at}: ${String(e).slice(0, 160)}`); continue; }
        if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${size}-${lang}-${name}.png`) });
        check(!s.hidden, `${at}: the panel is up`);
        check(!s.off, `${at}: the panel is inside the screen`);
        // RECORDS is a log (the last dozen rooms and runs): it may be longer than the screen, and scrolls
        if (name !== 'records') check(s.scroll <= 1, `${at}: the panel shows whole (it scrolls by ${s.scroll}px)`);
        // v170: no line cut off with "…", and no button's name broken over two lines
        check(!s.cut.length, `${at}: no line is cut off ("${s.cut.slice(0, 2).join('", "')}")`);
        check(!s.broke.length, `${at}: no button's name breaks over two lines ("${s.broke.slice(0, 2).join('", "')}")`);
        // a thumb's 44 px on the sizes a thumb plays at
        if (size !== 'itch' && size !== 'laptop') check(!s.small.length, `${at}: every button is 44px tall or more (${s.small.slice(0, 3).join(', ')}${s.small.length > 3 ? ` and ${s.small.length - 3} more` : ''})`);
      }
    }
    check(!errs.length, `${lang} ${desk ? 'desktop' : 'phone'}: no page error (${errs.slice(0, 3).join(' | ')})`);
    await ctx.close();
  }
  // v169: in the frame
  if (ONLY !== 'fit') {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }), errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(url.replace(/\/\?.*$/, '/host'), { waitUntil: 'load' });
    const frame = page.frames().find((f) => f.url().includes('index.html'));
    await frame.waitForFunction(() => !!window.__toko?.ready, null, { timeout: 90000 }).catch(() => {});
    await page.waitForTimeout(1000);
    const scrolled = async (act) => { await page.evaluate(() => scrollTo(0, 0)); await act(); await page.waitForTimeout(250); return page.evaluate(() => scrollY); };
    const state = () => frame.evaluate(() => __toko.state);
    await page.mouse.click(640, 200);   // into the frame (on the logo): the keys are the game's
    check(await scrolled(async () => { await page.mouse.move(640, 300); await page.mouse.wheel(0, 300); }) > 0, 'in the frame, on the title: the wheel still scrolls the page around the game');
    await frame.evaluate(() => __toko.ui.h.onStart('arcade')); await frame.waitForFunction(() => __toko.state === 'play', null, { timeout: 20000 }).catch(() => {});
    check(await state() === 'play', 'in the frame: ARCADE starts');
    // a run nobody steers ends in a few seconds, and a key pressed after its end is the browser's again: so each
    // key is pressed in a run that is in play before the press and still in play after it (tried again if not)
    const play = async () => { if (await state() !== 'play') { await frame.evaluate(() => __toko.ui.h.onStart('arcade')); await frame.waitForFunction(() => __toko.state === 'play', null, { timeout: 20000 }).catch(() => {}); } };
    for (const k of ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Space', 'PageDown', 'End', 'Home', 'PageUp']) {
      let moved = null;
      for (let tries = 0; tries < 4 && moved === null; tries++) {
        await play();
        const y0 = await page.evaluate((up) => { scrollTo(0, up ? 400 : 0); return scrollY; }, k === 'ArrowUp' || k === 'PageUp' || k === 'Home');
        await page.keyboard.down(k); await page.waitForTimeout(200); await page.keyboard.up(k); await page.waitForTimeout(150);
        const y1 = await page.evaluate(() => scrollY);
        if (await state() === 'play' || (await state()) === 'paused') moved = y1 - y0;
      }
      check(moved === 0, `in the frame, in a run: ${k} does not scroll the page around the game (it moved ${moved}px)`);
    }
    await play();
    check(await scrolled(async () => { await page.mouse.move(640, 300); await page.mouse.wheel(0, 300); }) === 0, 'in the frame, in a run: the wheel does not scroll the page around the game');
    await play();
    await page.mouse.click(60, 680); await page.waitForTimeout(500);   // the page around the frame
    const st = await state();
    check(st === 'paused', `in the frame, in a run: a click on the page around the game pauses the run (it is "${st}")`);
    check(!errs.length, `in the frame: no page error (${errs.slice(0, 2).join(' | ')})`);
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'frame.png') });
    await page.close();
  }
  console.log(`${failed ? '✘' : '✔'} itch gate: ${passed} checks passed${failed ? `, ${failed} failed` : ''}`);
  await browser.close(); server.close(); process.exit(failed ? 1 : 0);
});
