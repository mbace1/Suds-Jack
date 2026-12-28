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
//   desk      1440 x 900   a desktop's window (v176: everything written drawn 1.3 times larger)
//   full      1920 x 1080  a monitor, itch.io's fullscreen (v176: 1.5 times larger)
//
// in English, Finnish and Japanese. A menu FITS when its panel is inside the screen and does not scroll. The
// week's cards joined in v170, with two more rules: no line cut off with "…", no button's name over two lines.
//
// v169, IN THE FRAME: the game as a 960 x 540 frame on a longer page that scrolls, as itch.io's is. In a run the
// keys the game plays with (the arrows, Space), Page Up/Down, Home, End and the mouse wheel must not scroll that
// page, and a click on the page around the frame pauses the run. On the title the wheel is still the page's.
//
// v172, THE KEYS: in the menus at itch's size, an arrow goes to the button that lies that way where the buttons
// stand in two columns, Tab's focus and the gold ring are one ring, and a direction held on a pad repeats.
// v173: and the menus answer with a sound: a tick for the ring moved by a key, a note for a press and for back.
// v177: and the mouse is a crosshair over the floor in a run, the arrow everywhere else.
// v174, WHILE IT LOADS (--boot): three dots on the page until the game's first frame; a fault hides them.
// v179, THE CALENDAR (--cal): RECORDS' month page says what the saves say, turns between the months that have
// anything on them, goes back the way it came, is written when a room and a run end, and keeps a day's stamp
// after the day's own saves are let go.
// v182, THE GRAPHICS LOST (--lost): the browser takes the WebGL context in the middle of a run; the run pauses and
// stays paused, and the fault box says so in the game's words with RELOAD under them.
//
//   NODE_PATH=$(npm root -g) node test/itch.cjs            # every size, three languages
//   NODE_PATH=$(npm root -g) node test/itch.cjs --shots /tmp/out   # and a picture of each
//   NODE_PATH=$(npm root -g) node test/itch.cjs --frame    # IN THE FRAME alone (--fit: the sizes alone, --keys: THE KEYS alone)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png' };
const SHOTS = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : null;
const SIZES = { itch: [960, 540], sideways: [844, 390], small: [667, 375], laptop: [1366, 650], upright: [390, 844], desk: [1440, 900], full: [1920, 1080] };
const DESK = ['itch', 'laptop', 'desk', 'full'];   // v171: these two are a desktop's (a mouse, no touch screen); the other three a phone's
// each screen: what brings it up, run in the page (`t` is __toko)
const PRE = `const t = __toko, nap = (ms) => new Promise((r) => setTimeout(r, ms)), until = async (f) => { for (let i = 0; i < 150 && !f(); i++) await nap(100); };`;
const SCREENS = {
  title: `t.toMenu(); await nap(300);`,
  // v198: and with every row it can have: START AT and CONTINUE both
  titleAll: `const H = t.ui.h, c = H.continueInfo, s = H.startAtInfo; H.continueInfo = () => ({ world: 4, score: 123450, from: 2 }); H.startAtInfo = () => ({ at: 4, reached: 9, bestFrom: 48210 }); t.toMenu(); await nap(300); H.continueInfo = c; H.startAtInfo = s;`,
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
// v179: RECORDS' CALENDAR — as a new player finds it (this month, nothing on it, no month to turn to), and full:
// a month of six weeks with every mark on it and a month to turn to each way (the saves put in by hand, shown on a
// day of the test's choosing, and taken out again)
const CAL_SAVES = `const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('toko2.stamps', { '2026-06-10': 'B', '2026-07-31': 'Cr', '2026-08-01': 'S', '2026-08-03': 'Ar+', '2026-08-04': '-r', '2026-08-05': 'F', '2026-08-06': 'D', '2026-08-07': 'B', '2026-08-08': 'C', '2026-08-09': '-r+',
    '2026-08-10': 'S', '2026-08-11': 'S', '2026-08-12': 'A', '2026-08-13': 'A', '2026-08-14': 'Sr+', '2026-08-15': 'B', '2026-08-16': 'A', '2026-08-17': 'Ar', '2026-08-31': 'S', '2026-09-02': 'A' });
  put('toko2.week.2026-07-27', { best: 0, tries: 1, grade: 'F' }); put('toko2.week.2026-08-03', { best: 90000, tries: 2, grade: 'A' }); put('toko2.week.2026-08-10', { best: 120000, tries: 1, grade: 'S' }); put('toko2.week.2026-08-17', { best: 30000, tries: 3, grade: 'D' });`;
const CAL_CLEAR = `for (const k of ['toko2.stamps', 'toko2.week.2026-07-27', 'toko2.week.2026-08-03', 'toko2.week.2026-08-10', 'toko2.week.2026-08-17']) localStorage.removeItem(k);`;
SCREENS.calendar = `t.toMenu(); await nap(150); t.ui.openOptions(() => {}, { records: true }); t.ui.h.onRecords(); t.ui.h.onCalendar(); await nap(250);`;
SCREENS.calendarFull = `t.toMenu(); await nap(150); t.ui.openOptions(() => {}, { records: true }); t.ui.h.onRecords(); ${CAL_SAVES} t.calendar('2026-08', '2026-09-20'); ${CAL_CLEAR} await nap(250);`;
// v195: A CAMPAIGN ROOM GOT THROUGH — its card at its fullest, both ways it can be full: the first clear of a world's
// last room (its three parts, the world crowned, a new world opened), and a replay that bettered the grade; the least
// it says (a D under the best there was); and a room died in, whose F now says what getting through was worth. The
// saves are put in by hand and taken out again
const ROOM_IDS = [...fs.readFileSync(path.join(__dirname, '../js/tuning.js'), 'utf8').matchAll(/rooms: \[(\{ id: '[^\]]*)\]/g)].flatMap((m) => [...m[1].matchAll(/id: '([^']+)'/g)].map((x) => x[1]));   // v201: a room by its name, so a new one in front of it moves nothing
const AT = (id) => { const i = ROOM_IDS.indexOf(id); if (i < 0) throw new Error(`no room ${id}`); return i; };
const CAMP = (i, g, before, more = '', end = '') => `const all = t.tuning.campaign.worlds.flatMap((w) => w.rooms.map((r) => r.id)), id = all[${i}]; { const p = Object.fromEntries(all.map((x, k) => [x, { grade: 'S', pts: 1000 }]).filter((x, k) => k < ${i})); ${before} localStorage.setItem('toko2.campaign', JSON.stringify(p)); }
  await t.room(id); await until(() => t.state === 'play'); await nap(200); t.world.over = true; ${end} t.world.score = 23800; t.world.roomResult = { id, grade: '${g}', outcome: '${g === 'F' ? 'dead' : 'clear'}', score: 23800, kills: 21, why: ${g === 'F' ? "'died'" : 'null'} ${more} }; t.finish(); localStorage.removeItem('toko2.campaign'); await nap(700);`;
const PARTS = ', parts: { play: 21900, time: 3100, cut: 12.4, hits: 2, lost: 1200 }', LEFT = PARTS.replace('cut: 12.4', 'left: 31');
SCREENS.cleared = CAMP(AT('kerb'), 'S', '', LEFT);
SCREENS.clearedUp = CAMP(AT('weir'), 'S', "p[id] = { grade: 'C', pts: 900 }; p[all[all.indexOf(id) + 1]] = { grade: 'C', pts: 900 };", PARTS);
SCREENS.clearedLow = CAMP(3, 'D', "p[id] = { grade: 'S', pts: 412000 };");
// v199: a world's boss that has just taken its fifth F: NEXT, into the next world, beside RETRY; and the campaign's end
SCREENS.bossDoor = CAMP(AT('kerb'), 'F', "p[id] = { grade: 'F', fails: 4 };", '', "t.world.hero.alive = false; t.world.killedBy = 'curbking';");
SCREENS.ending = `t.toMenu(); await t.endingPreview(false); await nap(400);`;
SCREENS.roomFail = CAMP(3, 'F', '', '', "t.world.hero.alive = false; t.world.killedBy = 'hoppa';");
const PROBE = `(() => { const m = document.getElementById('menu'), r = m.getBoundingClientRect();
  const fb = m.querySelector('.focus')?.getBoundingClientRect();
  return { hidden: m.hidden, seen: !!fb && fb.top >= r.top && fb.bottom <= r.bottom, next: m.querySelector('.item.next .sub')?.textContent, screen: m.dataset.screen, first: { SEURAAVA: 'NEXT', 次へ: 'NEXT' }[m.querySelector('.focus .label')?.textContent] ?? m.querySelector('.focus .label')?.textContent, scroll: m.scrollHeight - m.clientHeight, off: r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1,
    cut: [...m.querySelectorAll('.label, .sub, h2, .mode, dd, dt, .to, .news span, .tag')].filter((e) => e.getBoundingClientRect().width > 0 && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible').map((e) => e.textContent.slice(0, 40)),
    // v195: a tag on a button (NEW WORLD) never lies over the button's own words
    over: [...m.querySelectorAll('.item .tag')].flatMap((g) => { const box = (e) => { const r = document.createRange(); r.selectNodeContents(e); return [...r.getClientRects()]; }, G = box(g); return [...g.parentElement.querySelectorAll('.label, .sub')].filter((e) => box(e).some((a) => G.some((b) => a.left < b.right + 2 && b.left < a.right + 2 && a.top < b.bottom && b.top < a.bottom))).map((e) => g.textContent + ' / ' + e.textContent); }),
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
  const ONLY = process.argv.includes('--frame') ? 'frame' : process.argv.includes('--fit') ? 'fit' : process.argv.includes('--keys') ? 'keys' : process.argv.includes('--boot') ? 'boot' : process.argv.includes('--cal') ? 'cal' : process.argv.includes('--says') ? 'says' : process.argv.includes('--pad') ? 'pad' : process.argv.includes('--lost') ? 'lost' : '';   // one part alone
  for (const lang of ONLY === 'frame' || ONLY === 'keys' || ONLY === 'boot' || ONLY === 'cal' || ONLY === 'says' || ONLY === 'pad' || ONLY === 'lost' ? [] : process.argv.includes('--lang') ? [process.argv[process.argv.indexOf('--lang') + 1]] : ['en', 'fi', 'ja']) for (const desk of process.argv.includes('--mouse') ? [true] : process.argv.includes('--touch') ? [false] : [true, false]) {
    const ctx = await browser.newContext({ viewport: { width: 960, height: 540 }, hasTouch: !desk, deviceScaleFactor: 1 });
    await ctx.addInitScript((l) => { try { localStorage.setItem('toko2.lang', l); } catch {} }, lang);
    // v177: every mouse event the page is handed, to tell one nobody sent (see the hint check below)
    await ctx.addInitScript(() => { window.__mice = []; for (const k of ['mousemove', 'mousedown']) addEventListener(k, (e) => window.__mice.push(`${k} ${e.clientX},${e.clientY}`), true); });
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
      const hands = () => page.evaluate(`(async () => { ${PRE} t.toMenu(); await nap(300); const src = document.querySelector('#menu .hint')?.dataset.src; t.ui.openOptions(() => {}, { records: true }); await nap(250);
        const r = { src, mice: window.__mice.slice(0, 4), rows: document.querySelectorAll('#menu .list.set .item.setting').length, keys: document.querySelectorAll('#menu .list.set .keys').length }; t.toMenu(); return r; })()`);
      // v177: headless Chromium now and then hands a new page a mouse move at 0,0 that nobody sent (seen in v176's
      // gate: trusted, 0.6 s after the load, and only when the machine is quick enough for the game to be listening).
      // A mouse move rightly turns the hint to the keys, and no phone has a pointer to send one. So a phone's page
      // that was handed a mouse event before this point is loaded again, up to three times; the check below is made on
      // a page that got none, or fails saying what it got
      let h = await hands();
      for (let tries = 0; !desk && h.mice.length && tries < 3; tries++) {
        await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => !!window.__toko?.ready, null, { timeout: 90000 }).catch(() => {}); await page.waitForTimeout(1000);
        console.log(`· a phone ${lang}: the page was handed ${h.mice.join(' and ')}, which the test did not send; loaded again (${tries + 1})`);
        h = await hands();
      }
      const who = `${desk ? 'a desktop' : 'a phone'} ${lang}`;
      check(h.src === (desk ? 'keys' : 'touch'), `${who}: the title's hint is for the ${desk ? 'keys' : 'thumbs'} before any input (it is for "${h.src}"${h.mice.length ? `; the page was handed ${h.mice.join(' and ')}, which the test did not send` : ''})`);
      check(desk ? h.rows === 5 && h.keys === 2 : h.rows === 8 && h.keys === 0, `${who}: SETTINGS has ${desk ? 'five rows and how the keys and a pad play' : 'eight rows, the thumb sticks\' two and VIBRATION among them'} (${h.rows} rows, ${h.keys} paragraphs)`);   // v181: seven, and VIBRATION on a phone that can buzz
    }
    for (const [size, [width, height]] of Object.entries(SIZES)) {
      if (DESK.includes(size) !== desk) continue;
      await page.setViewportSize({ width, height }); await page.waitForTimeout(200);
      for (const [name, code] of Object.entries(SCREENS)) {
        at = `${size} ${width}x${height} ${lang} ${name}`;
        let s; try { await page.evaluate(`(async () => { ${PRE} ${code} })()`); s = await page.evaluate(PROBE); } catch (e) { check(false, `${at}: ${String(e).slice(0, 160)}`); continue; }
        if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${size}-${lang}-${name}.png`) });
        check(!s.hidden, `${at}: the panel is up`);
        if (name === 'bossDoor') check(['RETRY', 'YRITÄ UUDESTAAN', 'リトライ'].includes(s.first) && (s.next ?? '').startsWith(String(AT('kerb') + 2)), `${at}: a boss's fifth F: RETRY in focus, and NEXT opens the next world ("${s.first}", "${s.next}")`);
        if (name.startsWith('cleared')) check(s.screen === 'cleared' && s.first === 'NEXT', `${at}: the cleared room's card, NEXT in focus (${s.screen}, "${s.first}")`);
        check(!s.off, `${at}: the panel is inside the screen`);
        // RECORDS is a log (the last dozen rooms and runs): it may be longer than the screen, and scrolls
        // v199: nor do seven worlds of rooms fit a phone held upright: that grid scrolls, opened at the room that is next
        if (name === 'campaign' && size === 'upright') check(s.seen, `${at}: the grid opens on a tile that is in sight`);
        else if (name !== 'records') check(s.scroll <= 1, `${at}: the panel shows whole (it scrolls by ${s.scroll}px)`);
        // v170: no line cut off with "…", and no button's name broken over two lines
        check(!s.cut.length, `${at}: no line is cut off ("${s.cut.slice(0, 2).join('", "')}")`);
        check(!s.over.length, `${at}: no tag lies over its button's words ("${s.over.join('", "')}")`);
        check(!s.broke.length, `${at}: no button's name breaks over two lines ("${s.broke.slice(0, 2).join('", "')}")`);
        // a thumb's 44 px on the sizes a thumb plays at
        if (size !== 'itch' && size !== 'laptop') check(!s.small.length, `${at}: every button is 44px tall or more (${s.small.slice(0, 3).join(', ')}${s.small.length > 3 ? ` and ${s.small.length - 3} more` : ''})`);
      }
      // v176: on a big screen everything written is drawn larger (the title's 460 px column and the version's 13 px
      // line are the measure); on every other size it is the size it was
      at = `${size} ${width}x${height} ${lang} the scale`;
      await page.evaluate(`(async () => { ${PRE} ${SCREENS.title} })()`);
      const big = await page.evaluate(() => ({ menu: document.getElementById('menu').getBoundingClientRect().width, hud: +getComputedStyle(document.getElementById('hud')).zoom, font: parseFloat(getComputedStyle(document.getElementById('ver')).fontSize), ver: document.getElementById('ver').getBoundingClientRect().height }));
      const want = size === 'full' ? 1.5 : size === 'desk' ? 1.3 : 1;
      check(big.hud === want, `${at}: the HUD is drawn ${want} times its size (${big.hud})`);
      if (size === 'laptop' || size === 'desk' || size === 'full') check(Math.abs(big.menu - 460 * want) < 3, `${at}: the title's column is ${460 * want} px wide (${Math.round(big.menu)})`);
    }
    check(!errs.length, `${lang} ${desk ? 'desktop' : 'phone'}: no page error (${errs.slice(0, 3).join(' | ')})`);
    await ctx.close();
  }
  // v172: THE KEYS AND A PAD in the menus. Where the buttons stand in two columns a direction goes to the button
  // that lies that way; Tab's focus and the gold ring are one ring; a direction held on a pad repeats
  if (!ONLY || ONLY === 'keys') {
    const ctx = await browser.newContext({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
    await ctx.addInitScript(() => { try { localStorage.setItem('toko2.lang', 'en'); } catch {}
      window.__pad = { connected: true, id: 'a pad', index: 0, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), timestamp: 0 };
      navigator.getGamepads = () => (window.__padOn ? [window.__pad] : []); });
    const page = await ctx.newPage(), errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(url, { waitUntil: 'load' });
    await page.waitForFunction(() => !!window.__toko?.ready, null, { timeout: 90000 }).catch(() => {});
    await page.waitForTimeout(800);
    const show = (name) => page.evaluate(`(async () => { ${PRE} ${SCREENS[name]} })()`);
    const at = () => page.evaluate(() => __toko.ui.buttons[__toko.ui.focusIndex]?.querySelector('.label')?.textContent ?? '');
    const go = async (from, ...keys) => { await page.evaluate((l) => __toko.ui._focusOn(l), from); for (const k of keys) { await page.keyboard.press(k); await page.waitForTimeout(40); } return at(); };
    const leads = async (where, from, keys, to) => { const got = await go(from, ...keys); check(got === to, `the keys, ${where}: ${keys.map((k) => k.replace('Arrow', '').toUpperCase()).join(', ')} from ${from} is ${to} (it is "${got}")`); };
    await show('title');
    await leads('the title in two columns', 'ARCADE', ['ArrowRight'], 'CAMPAIGN');
    await leads('the title in two columns', 'CAMPAIGN', ['ArrowLeft'], 'ARCADE');
    await leads('the title in two columns', 'HARD', ['ArrowRight'], 'TODAY');
    await leads('the title in two columns', 'ARCADE', ['ArrowLeft'], 'ARCADE');
    await leads('the title in two columns', 'SETTINGS', ['ArrowRight'], 'SETTINGS');
    await leads('the title in two columns', 'ARCADE', ['ArrowDown', 'ArrowDown'], 'HISTORY OF TWIN-STICK');   // v198: its row, under HARD where the screen is short
    await leads('the title in two columns', 'ARCADE', ['ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown'], 'SETTINGS');   // DOWN alone still walks it all
    await leads('the title in two columns', 'SETTINGS', ['ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowUp'], 'ARCADE');
    await leads('the title in two columns', 'SETTINGS', ['ArrowDown'], 'CAMPAIGN');   // off the foot of the last column: round to its head
    await show('settings');
    await leads('SETTINGS in two columns', 'VOLUME', ['ArrowRight'], 'REDUCE MOTION');
    await leads('SETTINGS in two columns', 'INTRO VOICE', ['ArrowDown'], 'RECORDS');
    await leads('SETTINGS in two columns', 'RECORDS', ['ArrowRight'], 'BACK');
    await leads('SETTINGS in two columns', 'BACK', ['ArrowUp'], 'LANGUAGE');
    await show('pause');
    await leads('a pause, two by two', 'RESUME', ['ArrowDown'], 'SETTINGS');
    await leads('a pause, two by two', 'RESUME', ['ArrowRight'], 'RESTART');
    await leads('a pause, two by two', 'QUIT', ['ArrowUp'], 'RESTART');
    await leads('a pause, two by two', 'QUIT', ['ArrowLeft'], 'SETTINGS');
    // Tab: one ring. The browser's focus is on the button the gold ring is on, and draws no ring of its own
    await show('title');
    await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.waitForTimeout(60);
    let tab = await page.evaluate(() => ({ gold: __toko.ui.focusIndex, dom: __toko.ui.buttons.indexOf(document.activeElement), rings: [...document.querySelectorAll('#menu button')].filter((b) => getComputedStyle(b).outlineStyle !== 'none').length }));
    check(tab.dom >= 0 && tab.gold === tab.dom, `the keys: Tab's focus and the gold ring are on one button (focus on ${tab.dom}, the ring on ${tab.gold})`);
    check(tab.rings === 1, `the keys: one ring in the menu after Tab (${tab.rings})`);
    await page.keyboard.press('ArrowRight'); await page.waitForTimeout(60);
    tab = await page.evaluate(() => ({ gold: __toko.ui.focusIndex, dom: __toko.ui.buttons.indexOf(document.activeElement) }));
    check(tab.gold === tab.dom, `the keys: an arrow after Tab takes the browser's focus with the ring (focus on ${tab.dom}, the ring on ${tab.gold})`);
    await page.evaluate(() => document.activeElement?.blur?.());
    // v173: the menus answer — a tick when the keys move the ring, a note for a button pressed and one for back
    await show('title');
    const heard = () => page.evaluate(() => ['move', 'pick', 'back'].map((k) => __toko.counts['ui.' + k] || 0));
    const sounds = async (what, act, want) => { const a = await heard(); await act(); await page.waitForTimeout(150); const b = await heard(), got = b.map((n, i) => n - a[i]).join(' ');
      check(got === want, `the menus' sounds: ${what} (ticks, presses, backs: ${got}; wanted ${want})`); };
    await page.evaluate(() => __toko.ui._focusOn('ARCADE'));
    await sounds('RIGHT to CAMPAIGN is one tick', () => page.keyboard.press('ArrowRight'), '1 0 0');
    await sounds('RIGHT again, with nothing that way, is silent', () => page.keyboard.press('ArrowRight'), '0 0 0');
    await sounds('Escape on the title, with nowhere back, is silent', () => page.keyboard.press('Escape'), '0 0 0');
    await sounds('the mouse over a button is silent', async () => { await page.mouse.move(280, 350); await page.mouse.move(700, 350); }, '0 0 0');
    await page.evaluate(() => __toko.ui._focusOn('SETTINGS'));
    await sounds('Enter on SETTINGS is one press', () => page.keyboard.press('Enter'), '0 1 0');
    await sounds('Escape out of SETTINGS is one back', () => page.keyboard.press('Escape'), '0 0 1');
    await page.evaluate(() => __toko.ui._focusOn('SETTINGS')); await page.keyboard.press('Enter'); await page.waitForTimeout(150);
    await sounds('a click on BACK is one back', () => page.evaluate(() => __toko.ui.buttons.find((b) => b.querySelector('.label')?.textContent === 'BACK').click()), '0 0 1');
    // v177: the mouse is a crosshair over the floor while a run is in play, and the arrow in a menu and a pause
    const cursor = () => page.evaluate(() => getComputedStyle(document.elementFromPoint(480, 300)).cursor);
    await show('title'); await page.mouse.move(480, 300);
    let cur = await cursor();
    check(cur !== 'crosshair', `the mouse: on the title it is not a crosshair (${cur})`);
    await page.evaluate(() => __toko.ui.h.onStart('arcade')); await page.waitForFunction(() => __toko.state === 'play', null, { timeout: 20000 }).catch(() => {});
    cur = await cursor();
    check(cur === 'crosshair', `the mouse: over the floor in a run it is a crosshair (${cur})`);
    cur = await page.evaluate(() => getComputedStyle(document.getElementById('pausebtn')).cursor);
    check(cur === 'pointer', `the mouse: over the run's MENU button it is the hand (${cur})`);
    await page.evaluate(() => __toko.ui.h.onPause()); await page.waitForTimeout(200);
    cur = await page.evaluate(() => getComputedStyle(document.body).cursor);
    check(cur !== 'crosshair', `the mouse: in a pause it is not a crosshair (${cur})`);
    // v178: the share line's week strip reads the grades kept for the week's days (js/main.js weekSoFar): a week of
    // saves put in by hand (Monday S, Tuesday C, Wednesday F, Friday A, and the Monday after, which is another week's)
    {
      const strip = await page.evaluate(() => { const put = (d, g) => localStorage.setItem(`toko2.daily.room.${d}`, JSON.stringify({ best: 100, tries: 1, grade: g }));
        put('2026-11-30', 'S'); put('2026-12-01', 'C'); put('2026-12-02', 'F'); put('2026-12-04', 'A'); put('2026-12-07', 'S');
        const r = [__toko.weekStrip('2026-12-03'), __toko.weekStrip('2026-12-06')];
        for (const d of ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-04', '2026-12-07']) localStorage.removeItem(`toko2.daily.room.${d}`);
        return r; });
      check(strip[0] === '🟩🟨⬛⬛🟩⬛⬛' && strip[1] === strip[0], `the share line's week strip is the week's kept grades, Monday first, whichever day of it is asked (${strip.join(' / ')})`);
    }
    // a phone held upright has one column: every direction is back or on a button, as before
    await page.setViewportSize({ width: 390, height: 844 }); await show('title');
    await leads('the title in one column', 'ARCADE', ['ArrowRight'], 'HARD');
    await leads('the title in one column', 'ARCADE', ['ArrowUp'], 'SETTINGS');
    await leads('the title in one column', 'SETTINGS', ['ArrowDown'], 'ARCADE');
    await page.setViewportSize({ width: 960, height: 540 });
    // a pad: DOWN tapped is one step, DOWN held is a step and then more
    await show('campaign');
    await page.evaluate(() => { const u = __toko.ui, d = u._dir.bind(u); window.__steps = 0; u._dir = (...a) => { window.__steps++; return d(...a); }; window.__padOn = true; });
    await page.waitForTimeout(300);
    const press = async (ms) => { await page.evaluate(() => { window.__steps = 0; __pad.buttons[13] = { pressed: true, value: 1 }; }); await page.waitForTimeout(ms); await page.evaluate(() => { __pad.buttons[13] = { pressed: false, value: 0 }; }); await page.waitForTimeout(250); return page.evaluate(() => window.__steps); };
    const tap = await press(150), held = await press(1200);
    check(tap === 1, `a pad: DOWN tapped is one step in a menu (${tap})`);
    check(held >= 3 && held <= 9, `a pad: DOWN held for 1.2 s is a step, a wait, then more (${held} steps)`);
    // v195: a cleared room's card by the keys and a pad: NEXT has the focus though a key or a stick is still held from the
    // fight, RETRY and ROOMS lie under it, Escape goes to the rooms with the next room's tile in focus, NEXT plays it
    await page.evaluate(() => { window.__padOn = true; __pad.axes[1] = 1; });
    await show('clearedLow');
    const kept = await at(), up = await page.evaluate(() => __toko.ui.screen);
    await page.evaluate(() => { __pad.axes[1] = 0; window.__padOn = false; });
    check(up === 'cleared' && kept === 'NEXT', `a cleared room: a stick held since the fight leaves the ring on NEXT (${up}, "${kept}")`);
    const hold = await page.evaluate(() => { for (const code of ['KeyS', 'Space']) dispatchEvent(new KeyboardEvent('keydown', { code, repeat: true, cancelable: true })); return [__toko.ui.screen, __toko.state]; });
    check(hold.join() === 'cleared,over' && await at() === 'NEXT', `a cleared room: S and Space held since the fight press nothing (${hold.join()}, "${await at()}")`);
    await leads('a cleared room', 'NEXT', ['ArrowDown'], 'RETRY');
    await leads('a cleared room', 'RETRY', ['ArrowRight'], 'ROOMS');
    await leads('a cleared room', 'ROOMS', ['ArrowUp'], 'NEXT');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => __toko.ui.screen === 'rooms', null, { timeout: 20000 }).catch(() => {});
    const grid = await page.evaluate(() => ({ screen: __toko.ui.screen, state: __toko.state, tile: document.querySelector('#menu .tile.focus')?.dataset.id, line: !!document.querySelector('#menu .played') }));
    check(grid.screen === 'rooms' && grid.state === 'menu' && grid.tile && !grid.line, `a cleared room: Escape goes to the rooms, a tile in focus and the result not said twice (${JSON.stringify(grid)})`);
    await show('clearedUp'); await page.keyboard.press('Enter');
    await page.waitForFunction(() => __toko.state === 'play', null, { timeout: 20000 }).catch(() => {});
    const went = await page.evaluate(() => ({ state: __toko.state, room: __toko.world.room?.id, want: __toko.tuning.campaign.worlds.flatMap((w) => w.rooms.map((r) => r.id)) }));
    went.want = went.want[AT('weir') + 1];
    check(went.state === 'play' && went.room === went.want, `a cleared room: Enter on NEXT plays the next room (${JSON.stringify(went)})`);
    // v199: a boss's fifth F, and the way on: Enter on NEXT is the next world's first room
    await show('bossDoor'); await page.keyboard.press('ArrowDown');
    // THE CAMPAIGN'S ENDING: OMEGA beaten, it plays over the floor with the HUD off; a press ends it; left alone it ends itself
    for (const how of ['left alone', 'a key pressed']) {
      await page.evaluate(`(async () => { ${PRE} localStorage.removeItem('toko2.campaign'); await t.room('the-core'); await until(() => t.state === 'play'); t.loop(false); t.world.hero.invinc = 1e9; t.advance(35); t.frameAt(performance.now(), 0.03); const hudOf = () => document.getElementById('hud').textContent; window.__six = hudOf(); t.world.hero.invinc = 1e9; t.advance(27.5); t.frameAt(performance.now(), 0.03); window.__omega = hudOf(); t.world.hero.invinc = 1e9; t.frameAt(performance.now(), 0.03); const n = t.world.events.length; t.killBosses(); for (const e of t.world.events.slice(n)) t.event(e); t.advance(0.1); })()`);
      const E = await page.evaluate(`(() => { const t = __toko; let n = performance.now(), s = 0; const go = () => { n += 100; t.frameAt(n, 0.1); s += 0.1; }; go(); while (!t.ending && s < 6) go(); const from = s, r = { from, state: t.state, hud: document.getElementById('hud')?.hidden };
        if (${how === 'left alone'}) { while (t.ending && s < 30) go(); } else { go(); r.on = !!t.ending; const e = new KeyboardEvent('keydown', { code: 'Enter', key: 'Enter' }); Object.defineProperty(e, 'timeStamp', { value: performance.now() + 5000 }); dispatchEvent(e); go(); }
        r.took = +(s - from).toFixed(1); r.screen = t.ui.screen; r.after = t.state; r.credit = document.querySelector('#menu .credit b')?.textContent; r.saved = JSON.parse(localStorage.getItem('toko2.campaign') || '{}')['the-core']?.grade; localStorage.removeItem('toko2.campaign'); t.loop(true); return r; })()`);
      // v200: the HUD counted OMEGA as a seventh of six stages (v199 said GAUNTLET 7/6)
      const [six, omega] = await page.evaluate(() => [window.__six, window.__omega]);
      check(/ 4\/6/.test(six) && /OMEGA/.test(omega) && !/\d\/6/.test(omega), `THE CORE's HUD: the stage out of six, then OMEGA by name ("${six}" then "${omega}")`);
      check(E.from >= 2.5 && E.from < 4.5 && E.state === 'dying' && E.screen === 'ending' && E.after === 'over' && E.credit === 'Toko' && /[SABCD]/.test(E.saved ?? '') && (how === 'left alone' ? E.took > 4 && E.took < 9 : E.on && E.took < 0.5),
        `the campaign's ending, ${how}: OMEGA's death, then the ending, then the end screen (${JSON.stringify(E)})`);
    }
    check(!errs.length, `the keys: no page error (${errs.slice(0, 2).join(' | ')})`);
    await ctx.close();
  }
  // v174: WHILE IT LOADS. The page shows three dots until the game's first frame: with the game's script held back
  // they are on screen, in the middle, from 0.4 s; they are gone when the game is up; a fault hides them
  if (!ONLY || ONLY === 'boot') {
    for (const [name, w, h] of [['itch', 960, 540], ['upright', 390, 844]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
      const page = await ctx.newPage(), errs = [];
      page.on('pageerror', (e) => errs.push(e.message));
      let held = true;
      await page.route('**/js/main.js*', async (r) => { for (let i = 0; i < 100 && held; i++) await new Promise((k) => setTimeout(k, 100)); r.continue().catch(() => {}); });
      page.goto(url, { waitUntil: 'commit' }).catch(() => {});
      await page.waitForSelector('#loading', { state: 'attached', timeout: 20000 }).catch(() => {});
      await page.waitForTimeout(1500);
      const d = await page.evaluate(() => { const l = document.getElementById('loading'); if (!l) return null; const r = l.getBoundingClientRect(); return { opacity: +getComputedStyle(l).opacity, x: r.left + r.width / 2, y: r.top + r.height / 2, dots: l.children.length, menu: !document.getElementById('menu').hidden }; });
      check(d && d.opacity === 1 && d.dots === 3 && !d.menu, `while it loads, ${name}: three dots are on the page before the game is (${JSON.stringify(d)})`);
      check(d && Math.abs(d.x - w / 2) < 2 && Math.abs(d.y - h / 2) < 2, `while it loads, ${name}: the dots are in the middle of the screen (${d && Math.round(d.x)}, ${d && Math.round(d.y)})`);
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `loading-${name}.png`) });
      if (name === 'itch') {   // a fault while it loads: the box speaks, the dots go
        const f = await page.evaluate(() => { window.dispatchEvent(new ErrorEvent('error', { message: 'a test fault' })); const l = document.getElementById('loading'); return { box: !document.getElementById('fault').hidden, dots: !!l && !l.hidden }; });
        check(f.box && !f.dots, `while it loads: a fault shows its box and hides the dots (${JSON.stringify(f)})`);
        held = false; await ctx.close(); continue;
      }
      held = false;
      await page.waitForFunction(() => !!window.__toko?.ready, null, { timeout: 90000 }).catch(() => {});
      await page.waitForTimeout(300);
      const after = await page.evaluate(() => ({ dots: !!document.getElementById('loading'), menu: !document.getElementById('menu').hidden }));
      check(!after.dots && after.menu, `while it loads, ${name}: the dots are gone when the title is up (${JSON.stringify(after)})`);
      check(!errs.length, `while it loads, ${name}: no page error (${errs.slice(0, 2).join(' | ')})`);
      await ctx.close();
    }
  }
  // v179: THE CALENDAR
  if (!ONLY || ONLY === 'cal') {
    const ctx = await browser.newContext({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
    await ctx.addInitScript(() => { try { if (!localStorage.getItem('toko2.lang')) localStorage.setItem('toko2.lang', 'en'); } catch {} });
    const page = await ctx.newPage(), errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    const boot = async () => { await page.goto(url, { waitUntil: 'load' }); await page.waitForFunction(() => !!window.__toko?.ready, null, { timeout: 90000 }).catch(() => {}); await page.waitForTimeout(800); };
    await boot();
    const run = (code) => page.evaluate(`(async () => { ${PRE} ${code} })()`);
    const read = () => page.evaluate(() => {
      const m = document.getElementById('menu'), q = (s) => m.querySelector(s);
      const day = (d) => { const c = q(`.cal [data-day="${d}"]`); return c ? `${c.querySelector('.g')?.textContent ?? ''}${c.querySelector('.up') ? '•' : ''}${c.classList.contains('on') ? '' : ' (blank)'}${c.classList.contains('now') ? ' now' : ''}${c.classList.contains('ahead') ? ' ahead' : ''}` : null; };
      return { screen: m.dataset.screen, month: q('.month')?.textContent ?? null, days: m.querySelectorAll('.cal .day:not(.out)').length, rows: m.querySelectorAll('.cal .wk').length, head: [...m.querySelectorAll('.cal .wd')].map((e) => e.textContent).join(' '),
        day: Object.fromEntries(['2026-08-01', '2026-08-02', '2026-08-03', '2026-08-04', '2026-08-05', '2026-08-06', '2026-08-09', '2026-08-31', '2026-09-02', '2026-09-20', '2026-09-21'].map((d) => [d.slice(5), day(d)])),
        wk: [...m.querySelectorAll('.cal .wk')].map((e) => `${e.dataset.week.slice(5)}:${e.textContent}`).join(' '), btns: [...m.querySelectorAll('button .label')].map((e) => e.textContent), ring: q('.item.focus .label')?.textContent ?? null };
    });
    const open = `t.toMenu(); await nap(150); t.ui.openOptions(() => { t.ui.h.onTitle(); }, { records: true }); await nap(100); t.ui.h.onRecords(); await nap(100);`;
    // what the page says: a six-week month with every mark on it, on a day in the month after
    await run(`${open} ${CAL_SAVES} t.calendar('2026-08', '2026-09-20'); await nap(200);`);
    let c = await read();
    check(c.screen === 'calendar' && c.month === 'AUGUST 2026', `the calendar: its page is the month asked for (${c.screen}, "${c.month}")`);
    check(c.days === 31 && c.rows === 6 && c.head === 'M T W T F S S WK', `the calendar: August 2026 is 31 days in six weeks, Monday first, the week's grade last (${c.days} days, ${c.rows} weeks, "${c.head}")`);
    check(c.day['08-01'] === 'S' && c.day['08-05'] === 'F' && c.day['08-06'] === 'D' && c.day['08-31'] === 'S', `the calendar: a day's room grade is on its day (${JSON.stringify(c.day)})`);
    check(c.day['08-03'] === 'A•' && c.day['08-04'] === '–' && c.day['08-09'] === '–•', `the calendar: a gold dot where the day's run was bettered, a dash where only the run was played (3rd "${c.day['08-03']}", 4th "${c.day['08-04']}", 9th "${c.day['08-09']}")`);
    check(c.day['08-02'] === ' (blank)', `the calendar: a day not played is blank ("${c.day['08-02']}")`);
    check(c.wk === '07-27:F 08-03:A 08-10:S 08-17:D 08-24: 08-31:', `the calendar: each week's gauntlet grade ends its row, and a week not played has none (${c.wk})`);
    check(c.btns.join(' | ') === '◄ JULY | SEPTEMBER ► | BACK', `the calendar: the months each side to turn to, and BACK (${c.btns.join(' | ')})`);
    await run(`t.calendar('2026-09', '2026-09-20'); await nap(200);`);
    c = await read();
    check(c.day['09-20'] === ' (blank) now' && c.day['09-21'] === ' (blank) ahead' && c.day['09-02'] === 'A', `the calendar: today is marked and the days after it are faint (2nd "${c.day['09-02']}", 20th "${c.day['09-20']}", 21st "${c.day['09-21']}")`);
    check(c.btns.join(' | ') === '◄ AUGUST | BACK', `the calendar: no month to turn to after this one (${c.btns.join(' | ')})`);
    await run(`t.calendar('2031-01', '2026-09-20'); await nap(150);`); const late = (await read()).month;
    await run(`t.calendar('2020-01', '2026-09-20'); await nap(150);`); c = await read();
    check(late === 'SEPTEMBER 2026' && c.month === 'JUNE 2026' && c.btns.join(' | ') === 'JULY ► | BACK', `the calendar: a month asked for outside what there is, is the nearest there is ("${late}", "${c.month}", ${c.btns.join(' | ')})`);
    // turning with the keys: the ring stays on the way it is turning while there is a month left that way
    await run(`${open} t.calendar('2026-08', '2026-09-20'); await nap(150);`);   // opened afresh, the ring is on the first of them
    await page.keyboard.press('Enter'); await page.waitForTimeout(200); c = await read();
    check(c.month === 'JULY 2026' && c.ring === '◄ JUNE', `the calendar: Enter on the month before turns to it, the ring on the month before that ("${c.month}", ring on "${c.ring}")`);
    await page.keyboard.press('Enter'); await page.waitForTimeout(200); c = await read();
    check(c.month === 'JUNE 2026' && c.btns[0] === 'JULY ►' && c.ring === 'JULY ►', `the calendar: at the first month there is none before it, and the ring is on the way on ("${c.month}", ${c.btns.join(' | ')}, ring on "${c.ring}")`);
    // back the way it came: the calendar to RECORDS (the ring on CALENDAR), RECORDS to SETTINGS, SETTINGS to the title
    const seen = [];
    for (let i = 0; i < 3; i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(250); const r = await read(); seen.push(i < 2 ? `${r.screen}:${r.ring}` : r.screen); }
    check(seen.join(' > ') === 'records:CALENDAR > options:RECORDS > title', `the calendar: Escape goes back to RECORDS (the ring on CALENDAR), then SETTINGS (the ring on RECORDS), then the title (${seen.join(' > ')})`);
    await run(`${open}`); const walk = [];
    for (const label of ['CALENDAR', 'BACK', 'BACK']) { await page.evaluate((l) => [...document.querySelectorAll('#menu button')].find((b) => b.querySelector('.label')?.textContent === l).click(), label); await page.waitForTimeout(250); walk.push((await read()).screen); }
    check(walk.join(' > ') === 'calendar > records > options', `the calendar: its button in RECORDS opens it, BACK is RECORDS, and RECORDS' BACK is SETTINGS still (${walk.join(' > ')})`);
    await run(CAL_CLEAR);
    // a new player's: this month, nothing on it, no month to turn to
    await run(`${open} t.ui.h.onCalendar(); await nap(200);`); c = await read();
    const marks = await page.evaluate(() => document.querySelectorAll('#menu .cal .day.on, #menu .cal .wk.on').length);
    check(c.screen === 'calendar' && marks === 0 && c.btns.join(' | ') === 'BACK', `the calendar: with nothing played it is this month, blank, with BACK alone (${marks} marks, ${c.btns.join(' | ')})`);
    // written as it is played: TODAY'S ROOM's grade (the best of the day's), then the day's run, then the run bettered
    const stamp = () => page.evaluate(() => { try { return JSON.parse(localStorage.getItem('toko2.stamps') || '{}')[__toko.dayOf()] ?? null; } catch { return 'unreadable'; } });
    const room = (g, out) => run(`await t.loadToday(); t.ui.h.onTodayRoom(); await until(() => t.state === 'play'); t.world.over = true; t.world.roomResult = { id: t.world.room.id, grade: '${g}', outcome: '${out}', score: 9000, kills: 9 }; t.finish(); await nap(300);`);
    const daily = (score) => run(`t.toMenu(); await nap(150); t.ui.h.onDaily(); await until(() => t.state === 'play'); t.world.score = ${score}; t.world.hero.alive = false; t.world.over = true; t.finish(); await nap(300);`);
    const said = [];
    if (await page.evaluate(() => __toko.loadToday().then((r) => !!r))) {
      await room('C', 'clear'); said.push(await stamp()); await room('A', 'clear'); said.push(await stamp()); await room('F', 'dead'); said.push(await stamp());
      check(said.join(' ') === 'C A A', `the calendar: TODAY'S ROOM stamps the day with the best grade of the day's tries (C, then A, then F: ${said.join(' ')})`);
    } else { said.push('none'); check(true, 'the calendar: no room today (the days ran out), nothing to stamp'); }
    const g = said.at(-1) === 'none' ? '-' : 'A';
    await daily(5000); const one = await stamp(); await daily(4000); const two = await stamp(); await daily(7000); const three = await stamp();
    check(one === `${g}r` && two === `${g}r` && three === `${g}r+`, `the calendar: the day's run is stamped, and gets its dot only when a later try beats the day's best (${one}, ${two}, ${three})`);
    await run(`${open} t.ui.h.onCalendar(); await nap(200);`);
    const now = await page.evaluate(() => { const c = document.querySelector('#menu .cal .day.now'); return c ? `${c.querySelector('.g')?.textContent ?? ''}${c.querySelector('.up') ? '•' : ''}` : null; });
    check(now === `${g === '-' ? '–' : g}•`, `the calendar: today's cell shows what was just played ("${now}")`);
    // a day kept past its own saves: a room and a run from 45 days ago, saved before there was a calendar, and one from
    // yesterday. After the next start the old day's saves are gone and its stamp is not; yesterday keeps both
    const days = await page.evaluate(() => { const d = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10), old = d(45), yes = d(1);
      localStorage.removeItem('toko2.stamps');
      localStorage.setItem(`toko2.daily.room.${old}`, JSON.stringify({ best: 700, tries: 2, grade: 'B' })); localStorage.setItem(`toko2.daily.arcade.${old}`, JSON.stringify({ best: 900, tries: 3 }));
      localStorage.setItem(`toko2.daily.room.${yes}`, JSON.stringify({ best: 500, tries: 1, grade: 'C' })); return { old, yes }; });
    await boot();
    const kept = await page.evaluate(({ old, yes }) => { const s = JSON.parse(localStorage.getItem('toko2.stamps') || '{}');
      return { old: s[old] ?? null, yes: s[yes] ?? null, oldSaves: [`toko2.daily.room.${old}`, `toko2.daily.arcade.${old}`].filter((k) => localStorage.getItem(k) !== null).length, yesSave: localStorage.getItem(`toko2.daily.room.${yes}`) !== null }; }, days);
    check(kept.old === 'Br' && kept.oldSaves === 0, `the calendar: a day 45 days back keeps its stamp when its own saves are let go ("${kept.old}", ${kept.oldSaves} of its saves left)`);
    check(kept.yes === 'C' && kept.yesSave, `the calendar: a day still kept is stamped from its save, and the save stays ("${kept.yes}", save ${kept.yesSave ? 'kept' : 'gone'})`);
    await boot();
    const again = await page.evaluate(({ old, yes }) => { const s = JSON.parse(localStorage.getItem('toko2.stamps') || '{}'); return `${s[old]} ${s[yes]}`; }, days);
    check(again === 'Br C', `the calendar: a second start changes nothing (${again})`);
    // the other two languages: the month, the weekdays and the months to turn to are theirs
    for (const [lang, month, head, btns] of [['fi', 'ELOKUU 2026', 'M T K T P L S VK', '◄ HEINÄKUU | SYYSKUU ► | TAKAISIN'], ['ja', '2026年8月', '月 火 水 木 金 土 日 週', '◄ 7月 | 9月 ► | 戻る']]) {
      await page.evaluate((l) => localStorage.setItem('toko2.lang', l), lang); await boot();
      await run(`${open} ${CAL_SAVES} t.calendar('2026-08', '2026-09-20'); ${CAL_CLEAR} await nap(200);`); c = await read();
      check(c.month === month && c.head === head && c.btns.join(' | ') === btns, `the calendar in ${lang}: the month, the weekdays and the months to turn to ("${c.month}", "${c.head}", ${c.btns.join(' | ')})`);
    }
    check(!errs.length, `the calendar: no page error (${errs.slice(0, 2).join(' | ')})`);
    await ctx.close();
  }
  // v180: WHAT A RUN SAYS BACK — the × popping as the heat climbs and flashing cold on a hit, LIFE BACK, BANKED and
  // POT LOST, with no announcer (as every player has it); and the game's own REDUCE MOTION holding the HUD still
  if (!ONLY || ONLY === 'says') {
    const ctx = await browser.newContext({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
    await ctx.addInitScript(() => { try { if (!localStorage.getItem('toko2.lang')) localStorage.setItem('toko2.lang', 'en'); } catch {} });
    const page = await ctx.newPage(), errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(url, { waitUntil: 'load' }); await page.waitForFunction(() => !!window.__toko?.ready, null, { timeout: 90000 }).catch(() => {}); await page.waitForTimeout(800);
    const run = (code) => page.evaluate(`(async () => { ${PRE} ${code} })()`);
    // an event handed over while a run is in play, and what the HUD shows straight after
    const says = (e) => run(`if (t.state !== 'play') { t.start('arcade'); await until(() => t.state === 'play'); await nap(300); }
      t.world.hero.grace = 600;   // v182: nobody is playing, and a line said once is waited for: the hero is not to die meanwhile
      const m = document.getElementById('mult'), b = document.getElementById('banner'), v = document.getElementById('vignette');
      m.classList.remove('pop', 'cold'); b.hidden = true; v.classList.remove('on');
      t.event(${JSON.stringify(e)});
      return { state: t.state, voice: t.ui.h.optionsState().announcer, pop: m.classList.contains('pop'), cold: m.classList.contains('cold'), mult: m.textContent, banner: b.hidden ? null : b.textContent, vig: v.classList.contains('on'),
        anim: { mult: getComputedStyle(m).animationName, banner: getComputedStyle(b).animationName, vig: getComputedStyle(v).animationName } };`);
    // v181: the first ×2 in a browser says how heat works, once. v182: it waits for the band, comes back if a banner
    // took the band before it was read, and only then counts as said; and a world's rule is said the same way
    const HINT = 'CLOSE, FAST KILLS HEAT THE ×', SLIP = 'THE FLOOR IS SLICK';
    const until_ = (cond, ms) => run(`const b = document.getElementById('banner'), t0 = performance.now(); while (performance.now() - t0 < ${ms}) { if (${cond}) return Math.round(performance.now() - t0); await nap(50); } return -1;`);
    const shown = (text, ms = 15000) => until_(`!b.hidden && b.textContent === ${JSON.stringify(text)}`, ms);
    let r = await says({ type: 'heat', mult: 2, up: true });
    const first = await shown(HINT);
    const taken = await run(`t.ui.banner('WAVE 2', 0.3); await nap(60); return { banner: document.getElementById('banner').textContent, kept: localStorage.getItem('toko2.hintHeat') };`);
    const again = await shown(HINT);
    check(first >= 0 && taken.banner === 'WAVE 2' && taken.kept !== '1' && again >= 0, `what a run says: the first ×2 in a browser says how heat works, and says it again when a banner took the band before it was read (shown after ${first} ms; taken by "${taken.banner}", kept "${taken.kept}"; back after ${again} ms)`);
    const read = await until_(`localStorage.getItem('toko2.hintHeat') === '1'`, 30000), gone = await until_('b.hidden', 30000);
    r = await says({ type: 'heat', mult: 2, up: true }); const twice = await shown(HINT, 2500);
    check(read >= 0 && gone >= 0 && twice === -1 && !r.pop, `what a run says: read, the heat line is kept as said and the next ×2 does not say it (read after ${read} ms, the band free after ${gone} ms, said again: ${twice >= 0})`);
    await says({ type: 'ruleTurn', kind: null }); await says({ type: 'ruleTurn', kind: 'slip' });
    const rule = await shown(SLIP, 30000), ruleRead = await until_(`localStorage.getItem('toko2.hintRule.slip') === '1'`, 30000); await until_('b.hidden', 30000);
    const st = await run(`return t.state;`); await says({ type: 'ruleTurn', kind: 'slip' }); const ruleTwice = await shown(SLIP, 6000);
    check(rule >= 0 && ruleRead >= 0 && st === 'play' && ruleTwice === -1, `what a run says: a world's rule is said the first time it is met, and not the second (shown after ${rule} ms, read after ${ruleRead} ms, the run still in ${st}, said again: ${ruleTwice >= 0})`);
    // v185: the first near miss says that it pays, once; two near misses in a frame ask once
    await says({ type: 'graze', x: 0, z: 0 }); await says({ type: 'graze', x: 0, z: 0 });
    const graze = await shown('A NEAR MISS PAYS', 30000), grazeRead = await until_(`localStorage.getItem('toko2.hintGraze') === '1'`, 30000); await until_('b.hidden', 30000);
    await says({ type: 'graze', x: 0, z: 0 }); const grazeTwice = await shown('A NEAR MISS PAYS', 5000);
    check(graze >= 0 && grazeRead >= 0 && grazeTwice === -1, `what a run says: the first near miss says that it pays, and the next does not (shown after ${graze} ms, read after ${grazeRead} ms, said again: ${grazeTwice >= 0})`);
    r = await says({ type: 'heat', mult: 3, up: true });
    check(r.state === 'play' && r.voice === false, `what a run says: a run is in play and the announcer is off, as every player has it (${r.state}, announcer ${r.voice})`);
    check(r.pop && r.anim.mult === 'heat-pop', `what a run says: the × pops as the heat climbs to ×3 (pop ${r.pop}, animation ${r.anim.mult})`);
    r = await says({ type: 'heat', mult: 2, up: true });
    check(!r.pop && !r.cold, `what a run says: no pop for ×2, as it was written (pop ${r.pop})`);
    r = await says({ type: 'heat', mult: 1, up: false });
    check(!r.pop && !r.cold, `what a run says: heat that only cools on its own does not flash (pop ${r.pop}, cold ${r.cold})`);
    r = await says({ type: 'heat', mult: 1, up: false, hit: true });
    check(r.cold && r.mult === '×1' && r.anim.mult === 'heat-cold', `what a run says: a hit that throws the heat away flashes the × cold at ×1 (cold ${r.cold}, "${r.mult}", animation ${r.anim.mult})`);
    r = await says({ type: 'heal', lives: 3, n: 1 }); const one = r.banner;
    r = await says({ type: 'heal', lives: 3, n: 2 });
    check(one === 'A LIFE BACK +1' && r.banner === 'LIVES BACK +2' && r.anim.banner === 'pop', `what a run says: a life back, and lives back, in the banner ("${one}", "${r.banner}", animation ${r.anim.banner})`);
    r = await says({ type: 'bank', n: 12500 }); const bank = r.banner;
    r = await says({ type: 'potLost', n: 3400 });
    check(bank === 'BANKED +12,500' && r.banner === 'POT LOST −3,400', `what a run says: the pot banked and the pot lost ("${bank}", "${r.banner}")`);
    r = await says({ type: 'hurt', lives: 2, by: 'test' });
    check(r.vig && r.anim.vig === 'vig', `what a run says: a hit reddens the edge of the screen (on ${r.vig}, animation ${r.anim.vig})`);
    // the last life: the one dot left is red and beats; with two left it does not
    const lives = (n) => run(`if (t.state !== 'play') { t.start('arcade'); await until(() => t.state === 'play'); await nap(300); }
      t.world.hero.lives = ${n}; await nap(250); const l = document.getElementById('lives'), d = l.querySelector('i');
      return { n: l.children.length, last: l.classList.contains('last'), anim: d ? getComputedStyle(d).animationName : null, red: d ? getComputedStyle(d).backgroundColor : null };`);
    const two = await lives(2), last = await lives(1);
    check(two.n === 2 && !two.last && last.n === 1 && last.last && last.anim === 'last-life' && last.red === 'rgb(255, 90, 74)', `what a run says: the last life's dot is red and beats, and two lives are as they were (two: ${JSON.stringify(two)}; one: ${JSON.stringify(last)})`);
    // REDUCE MOTION, the game's own switch: all of it is still said, and none of it moves
    await run(`if (!t.ui.h.optionsState().reduceMotion) t.ui.h.onMotion(); await nap(100);`);
    const calm = await page.evaluate(() => document.documentElement.classList.contains('calm'));
    r = await says({ type: 'heat', mult: 4, up: true }); const pop = r.anim.mult;
    r = await says({ type: 'heat', mult: 1, up: false, hit: true }); const cold = `${r.anim.mult} "${r.mult}"`;
    r = await says({ type: 'bank', n: 800 }); const ban = `${r.anim.banner} "${r.banner}"`;
    const still = await lives(1);
    r = await says({ type: 'hurt', lives: 1, by: 'test' });
    check(still.last && still.anim === 'none' && still.red === 'rgb(255, 90, 74)', `what a run says: under REDUCE MOTION the last life's dot is red and still (${JSON.stringify(still)})`);
    check(calm && pop === 'none' && cold === 'none "×1"' && ban === 'none "BANKED +800"' && r.anim.vig === 'none', `what a run says: under REDUCE MOTION the × and the banner still say it and nothing pops or flashes (calm ${calm}; pop ${pop}; cold ${cold}; banner ${ban}; edge ${r.anim.vig})`);
    await run(`if (t.ui.h.optionsState().reduceMotion) t.ui.h.onMotion(); t.toMenu(); await nap(150);`);
    check(!errs.length, `what a run says: no page error (${errs.slice(0, 2).join(' | ')})`);
    await ctx.close();
    // v187: a gel hit on the last step of a run does not stand white until the results (the sim stops, and only a step
    // counted its flash down). While the run is in play the flash is the sim's: a held run keeps it, so the check can fail
    {
      const c2 = await browser.newContext({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
      const p2 = await c2.newPage(); await p2.goto(url, { waitUntil: 'load' }); await p2.waitForFunction(() => !!window.__toko?.ready, null, { timeout: 90000 }).catch(() => {}); await p2.waitForTimeout(800);
      const fl = await p2.evaluate(`(async () => { ${PRE} t.showcase(['globbo', 'redd', 'prism'], { heroZ: 0.5 }); const w = t.world, full = t.tuning.gel.flash;
        const frames = async (n) => { for (let i = 0; i < n; i++) await new Promise((r) => requestAnimationFrame(r)); };
        const white = () => w.gels.map((g) => { const m = t.actors.views.get(g.id)?.mat; return m?.emissive ? +Math.min(m.emissive.r, m.emissive.g, m.emissive.b).toFixed(2) : -1; });
        t.idle(0.5); for (const g of w.gels) g.flash = full; await frames(3); const held = white(); await nap(400); const kept = w.gels.every((g) => g.flash === full);
        w.hero.alive = false; w.over = true; t.hold = false; let left = -1, t0 = performance.now(); while (performance.now() - t0 < 1300) { await frames(1); if (w.gels.every((g) => !(g.flash > 0))) { left = Math.round(performance.now() - t0); break; } }
        await frames(2); return { held, kept, left, after: white(), state: t.state }; })()`);
      check(fl.held.every((v) => v > 0.1) && fl.kept && fl.left >= 0 && fl.after.every((v) => v < 0.05), `what a run shows: a gel hit on a run's last step loses its white before the results (held ${fl.held}, over in ${fl.left} ms, then ${fl.after}, ${fl.state})`);
      await c2.close();
    }
    // v186: a tag over a gate at the arena's side is whole on the screen (it hung 7 px off a desk's edge, 15 off an
    // upright phone's); with the keeping switched off (label.edge 0) it hangs off again, so the check can fail
    {
      const c2 = await browser.newContext({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
      await c2.addInitScript(() => { try { localStorage.removeItem('toko2.gateUsed'); } catch (e) {} });
      const p2 = await c2.newPage(); await p2.goto(url, { waitUntil: 'load' }); await p2.waitForFunction(() => !!window.__toko?.ready, null, { timeout: 90000 }).catch(() => {}); await p2.waitForTimeout(800);
      const tag = (side, edge) => p2.evaluate(`(async () => { ${PRE} if (t.state !== 'play') { t.showcase([], { heroZ: 0 }); await until(() => t.state === 'play'); }
        const w = t.world, k = w.pk, h = w.hero; t.hold = true; t.tuning.pickups.label.edge = ${edge}; k.gateUsed = false; k.gates.length = 0; k.on = true;
        const x = ${side} * (w.hx - 0.6);
        k.gates.push({ id: k.nextId++, x, z: 0, px: x, pz: 0, angle: 0, ax: 0, az: 1, risk: false, green: true, alive: true, cd: 0, retireT: null, drift: false, dx: 0, dz: 0 });
        h.x = h.px = x * 0.5; h.z = h.pz = 2.5; h.grace = 600;
        t.hold = false; for (let i = 0; i < 5; i++) await new Promise((r) => requestAnimationFrame(r)); t.hold = true;
        const v = t.actors.pickups.gates.find((g) => g.hint.visible); if (!v) return null;
        const cam = t.actors.camera, sp = v.hint, p = sp.position.clone(), c = p.clone().project(cam);
        const R = p.clone().add(new p.constructor().setFromMatrixColumn(cam.matrixWorld, 0).multiplyScalar(sp.scale.x / 2)).project(cam), hw = Math.abs(R.x - c.x);
        return { left: Math.round((c.x - hw + 1) / 2 * innerWidth), right: Math.round((c.x + hw + 1) / 2 * innerWidth) }; })()`);
      const kept = [await tag(-1, 0.96), await tag(1, 0.96)], was = [await tag(-1, 0), await tag(1, 0)];
      await p2.evaluate('__toko.tuning.pickups.label.edge = 0.96');
      const on = (b) => !!b && b.left >= 0 && b.right <= 960;
      check(kept.every(on) && !was.some(on), `what a run shows: DASH THROUGH! over a gate at the arena's side is whole on the screen, and hangs off it with the keeping off (kept ${JSON.stringify(kept)}; off ${JSON.stringify(was)})`);
      await c2.close();
    }
    // v189: a browser that blocks a framed game's saves (as Safari may): what is won still counts while the game is
    // open (room 1 cleared opens room 2), the title says nothing is kept, and nothing throws
    {
      const c2 = await browser.newContext({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
      await c2.addInitScript(() => { const no = () => { throw new DOMException('blocked', 'SecurityError'); }; Object.defineProperty(window, 'localStorage', { get: no }); });
      const p2 = await c2.newPage(), e2 = []; p2.on('pageerror', (e) => e2.push(e.message));
      await p2.goto(url, { waitUntil: 'load' }); await p2.waitForFunction(() => !!window.__toko?.ready, null, { timeout: 90000 }).catch(() => {}); await p2.waitForTimeout(800);
      const got = await p2.evaluate(`(async () => { ${PRE} t.toMenu(); await nap(200); const m = document.getElementById('menu'), says = /KEEPS NO SAVES/.test(m.textContent), scroll = m.scrollHeight - m.clientHeight;
        const before = await t.opensRooms(); await t.room('first-light'); await until(() => t.state === 'play'); t.world.over = true; t.world.roomResult = { id: t.world.room.id, grade: 'A', outcome: 'clear', score: 9000, kills: 18 }; t.finish(); await nap(200);
        return { says, scroll, before, after: await t.opensRooms() }; })()`).catch((e) => ({ error: String(e).slice(0, 200) }));
      check(got.says && got.scroll <= 0 && got.before === 1 && got.after === 2 && !e2.length, `saves blocked: the title says so, fits, and a room cleared opens the next (${JSON.stringify(got)}${e2.length ? `; page error: ${e2[0]}` : ''})`);
      await c2.close();
    }
    // v183: the curtain's kind and the pod's family in the language played in; English as it always was
    for (const [lang, want] of [['en', 'DIAG CURTAIN! | SPREAD POD | SHOTGUN POD LV2!'], ['fi', 'VINOVERHO! | HAJAKAPSELI | HAULIKKOKAPSELI LV2!'], ['ja', '斜めのカーテン！ | スプレッドポッド | ショットガンポッド LV2！']]) {
      const c2 = await browser.newContext({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
      await c2.addInitScript((l) => { try { localStorage.setItem('toko2.lang', l); } catch {} }, lang);
      const p2 = await c2.newPage(), e2 = []; p2.on('pageerror', (e) => e2.push(e.message));
      await p2.goto(url, { waitUntil: 'load' }); await p2.waitForFunction(() => !!window.__toko?.ready, null, { timeout: 90000 }).catch(() => {}); await p2.waitForTimeout(800);
      const got = await p2.evaluate(`(async () => { ${PRE} t.start('arcade'); await until(() => t.state === 'play'); await nap(300); t.world.hero.grace = 600;
        const b = document.getElementById('banner'), out = [];
        for (const e of [{ type: 'curtainWarn', style: 'diag', t: 1.1 }, { type: 'weapon', fam: 'spread', level: 1 }, { type: 'weapon', fam: 'shotgun', level: 2, up: true }]) { t.event(e); out.push(b.hidden ? null : b.textContent); }
        return out.join(' | '); })()`);
      check(got === want && !e2.length, `what a run says: the curtain's kind and the pod's family in ${lang} ("${got}"${e2.length ? `; page error: ${e2[0]}` : ''})`);
      await c2.close();
    }
  }
  // v181: A PAD IN A RUN — it rumbles on a hit and on the last one, the run pauses when it goes, and SETTINGS has
  // VIBRATION where something can buzz. The pad is a made-up one whose rumble writes down what it was asked for
  if (!ONLY || ONLY === 'pad') {
    const ctx = await browser.newContext({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
    await ctx.addInitScript(() => { try { localStorage.setItem('toko2.lang', 'en'); } catch {}
      window.__rumbles = [];
      window.__pad = { connected: true, id: 'a pad', index: 0, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), timestamp: 0,
        vibrationActuator: { playEffect: (type, p) => { window.__rumbles.push(`${type} ${p.duration} ${p.strongMagnitude} ${p.weakMagnitude}`); return Promise.resolve('complete'); } } };
      navigator.getGamepads = () => (window.__padOn ? [window.__pad] : []); });
    const page = await ctx.newPage(), errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(url, { waitUntil: 'load' }); await page.waitForFunction(() => !!window.__toko?.ready, null, { timeout: 90000 }).catch(() => {}); await page.waitForTimeout(800);
    const run = (code) => page.evaluate(`(async () => { ${PRE} ${code} })()`);
    const play = `if (t.state === 'paused') t.ui.h.onResume(); if (t.state !== 'play') { t.start('arcade'); await until(() => t.state === 'play'); await nap(300); } t.world.hero.lives = 3;`;
    const felt = (e) => run(`${play} __rumbles.length = 0; t.event(${JSON.stringify(e)}); await nap(60); return { source: t.machines.input.source, rumbles: [...__rumbles] };`);
    const rows = () => run(`t.toMenu(); await nap(150); t.ui.openOptions(() => {}, { records: true }); await nap(250); return [...document.querySelectorAll('#menu .setting, #menu button')].map((b) => b.textContent.replace(/\s+/g, ' ').trim()).filter((x) => /VIBRATION/.test(x));`);
    // no pad: a hit rumbles nothing, and a desktop's SETTINGS has no VIBRATION
    let r = await felt({ type: 'hurt', lives: 2, by: 'test' });
    check(r.rumbles.length === 0, `a pad in a run: with no pad a hit rumbles nothing (${r.rumbles.join(' | ')})`);
    let rws = await rows();
    check(rws.length === 0, `a pad in a run: a desktop with no pad has no VIBRATION in SETTINGS (${rws.join(' | ')})`);
    // the pad picked up: the left stick pushed, so the pad is what is played on
    await run(`${play} window.__padOn = true; __pad.axes[0] = 1; await nap(300); __pad.axes[0] = 0; await nap(100);`);
    r = await felt({ type: 'hurt', lives: 2, by: 'test' });
    check(r.source === 'pad' && r.rumbles.join(' | ') === 'dual-rumble 120 0.55 0.35', `a pad in a run: a hit rumbles the pad in the hands (played on ${r.source}; ${r.rumbles.join(' | ')})`);
    r = await felt({ type: 'over' });
    check(r.rumbles.join(' | ') === 'dual-rumble 420 1 0.7', `a pad in a run: the last hit rumbles longer and harder (${r.rumbles.join(' | ')})`);
    r = await felt({ type: 'kill', r: 0.5, x: 0, z: 0, kind: 'drop' });
    check(r.rumbles.length === 0, `a pad in a run: a kill does not rumble (${r.rumbles.join(' | ')})`);
    // v182: the d-pad walks: right and up held, the hero goes that way, as far along one as the other
    const walked = await run(`${play} const h = t.world.hero, x0 = h.x, z0 = h.z; __pad.buttons[15].pressed = true; __pad.buttons[12].pressed = true; await nap(700); __pad.buttons[15].pressed = false; __pad.buttons[12].pressed = false; await nap(100);
      return { dx: h.x - x0, dz: h.z - z0, source: t.machines.input.source };`);
    check(walked.source === 'pad' && walked.dx > 0.3 && walked.dz < -0.3 && Math.abs(walked.dx + walked.dz) < 0.4 * walked.dx, `a pad in a run: the d-pad walks the hero, right and up at once on the diagonal (moved ${walked.dx.toFixed(2)}, ${walked.dz.toFixed(2)}; played on ${walked.source})`);
    // the pad goes: the run pauses; with the keys in the hands it does not
    const gone = await run(`${play} window.__padOn = false; dispatchEvent(new Event('gamepaddisconnected')); await nap(150); return t.state;`);
    check(gone === 'paused', `a pad in a run: the run pauses when the pad it is played on goes (${gone})`);
    await run(`${play}`); await page.keyboard.down('KeyD'); await page.waitForTimeout(250); await page.keyboard.up('KeyD');
    const keys = await run(`const src = t.machines.input.source; dispatchEvent(new Event('gamepaddisconnected')); await nap(150); return src + ' ' + t.state;`);
    check(/^(?!pad).+ play$/.test(keys), `a pad in a run: a pad unplugged while the keys play pauses nothing (played on, state: ${keys})`);
    // SETTINGS' VIBRATION with a pad that can rumble: on, off (kept, and a hit then rumbles nothing), on again (one to feel)
    await run(`${play} window.__padOn = true; __pad.axes[0] = 1; await nap(300); __pad.axes[0] = 0; await nap(100);`);
    rws = await rows(); const on = rws.join(' | ');
    await run(`__rumbles.length = 0; t.ui.h.onHaptics(); await nap(150);`);
    const off = await run(`return { row: [...document.querySelectorAll('#menu .setting, #menu button')].map((b) => b.textContent.replace(/\s+/g, ' ').trim()).filter((x) => /VIBRATION/.test(x)).join(' | '), kept: localStorage.getItem('toko2.haptics'), rumbles: __rumbles.length };`);
    r = await felt({ type: 'hurt', lives: 2, by: 'test' });
    check(/VIBRATION.*ON/.test(on) && /VIBRATION.*OFF/.test(off.row) && off.kept === '0' && off.rumbles === 0 && r.rumbles.length === 0, `a pad in a run: VIBRATION is in SETTINGS with a pad, and off is kept and rumbles nothing ("${on}" then "${off.row}", kept "${off.kept}", a hit: ${r.rumbles.length} rumbles)`);
    const back = await run(`__rumbles.length = 0; t.ui.h.onHaptics(); await nap(150); return { kept: localStorage.getItem('toko2.haptics'), rumbles: [...__rumbles] };`);
    check(back.kept === '1' && back.rumbles.length === 1, `a pad in a run: turned on again it gives one rumble to feel (kept "${back.kept}", ${back.rumbles.join(' | ')})`);
    await run(`t.toMenu(); await nap(150);`);
    check(!errs.length, `a pad in a run: no page error (${errs.slice(0, 2).join(' | ')})`);
    await ctx.close();
  }
  if (!ONLY || ONLY === 'lost') {
    // a browser of its own (v183), so a context taken from one page cannot be felt by the parts after it. (Tried as
    // the cause of IN THE FRAME's wheel check failing in whole runs from v182 on; it was not: see that check)
    const mine = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
    const ctx = await mine.newContext({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
    await ctx.addInitScript(() => { try { localStorage.setItem('toko2.lang', 'en'); } catch {} });
    const page = await ctx.newPage(), errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(url, { waitUntil: 'load' }); await page.waitForFunction(() => !!window.__toko?.ready, null, { timeout: 90000 }).catch(() => {}); await page.waitForTimeout(800);
    const run = (code) => page.evaluate(`(async () => { ${PRE} ${code} })()`);
    const r = await run(`t.start('arcade'); await until(() => t.state === 'play'); await nap(300); t.world.hero.grace = 600;
      const f = document.getElementById('fault'), gl = t.renderer.backend.gl, ext = gl && gl.getExtension('WEBGL_lose_context');
      if (!ext) return { ext: false };
      const clean = f.hidden; ext.loseContext(); await until(() => t.state === 'paused'); await nap(300);
      const paused = t.state, tick = t.world.tick, text = f.hidden ? '' : f.textContent, button = f.querySelector('button')?.textContent ?? null;
      t.ui.h.onResume(); await nap(500);
      return { ext: true, clean, paused, after: t.state, ticks: t.world.tick - tick, first: text.split('\\n')[0], three: /Device Lost/.test(text), button };`);
    check(r.ext, `the graphics lost: this browser can lose its WebGL context for the test (WEBGL_lose_context)`);
    check(r.clean && r.paused === 'paused', `the graphics lost: the run pauses when the browser takes the context (the fault box was empty before: ${r.clean}; then ${r.paused})`);
    check(r.first === 'The browser stopped drawing the game: it took the graphics back. Reload to play on.' && r.three && r.button === 'RELOAD', `the graphics lost: the fault box says so in the game's words, three's own message under them, and RELOAD ("${r.first}", three's ${r.three}, button "${r.button}")`);
    check(r.after === 'paused' && r.ticks <= 2, `the graphics lost: a resume is paused again, and nothing is played unseen (${r.after}, ${r.ticks} ticks)`);
    check(!errs.length, `the graphics lost: no page error (${errs.slice(0, 2).join(' | ')})`);
    await ctx.close(); await mine.close();
  }
  // v169: in the frame
  if (!ONLY || ONLY === 'frame') {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }), errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(url.replace(/\/\?.*$/, '/host'), { waitUntil: 'load' });
    const frame = page.frames().find((f) => f.url().includes('index.html'));
    await frame.waitForFunction(() => !!window.__toko?.ready, null, { timeout: 90000 }).catch(() => {});
    await page.waitForTimeout(1000);
    const scrolled = async (act) => { await page.evaluate(() => scrollTo(0, 0)); await act(); await page.waitForTimeout(250); return page.evaluate(() => scrollY); };
    const state = () => frame.evaluate(() => __toko.state);
    await page.mouse.click(640, 200);   // into the frame (on the logo): the keys are the game's
    // v183: the page is given up to 3 s to have scrolled (it was one look after 250 ms, and in three whole runs from
    // v182 on, never alone, the look came back 0), and says what the game was doing if it has not
    await page.evaluate(() => scrollTo(0, 0)); await page.mouse.move(640, 300); await page.mouse.wheel(0, 300);
    let wheelY = 0, wheelMs = 0; for (const t0 = Date.now(); (wheelMs = Date.now() - t0) < 3000 && !(wheelY = await page.evaluate(() => scrollY)); ) await page.waitForTimeout(50);
    const onTitle = await frame.evaluate(() => `${__toko.state}, screen ${document.getElementById('menu').dataset.screen}`).catch((e) => `no answer: ${e.message}`);
    check(wheelY > 0, `in the frame, on the title: the wheel still scrolls the page around the game (${wheelY} px after ${wheelMs} ms; the game: ${onTitle})`);
    await frame.evaluate(() => __toko.ui.h.onStart('arcade')); await frame.waitForFunction(() => __toko.state === 'play', null, { timeout: 20000 }).catch(() => {});
    check(await state() === 'play', 'in the frame: ARCADE starts');
    await frame.evaluate(() => { const t = __toko; if (t.state === 'play' && t.world?.hero.alive) t.world.hero.grace = 600; });
    // a run nobody steers ends in a few seconds, and a key pressed after its end is the browser's again: so each
    // key is pressed in a run that is in play before the press and still in play after it (tried again if not)
    // v184: and the hero nobody steers is guarded while it is (v183's gate: a click that should have paused a run
    // found it "dying")
    const guard = () => frame.evaluate(() => { const t = __toko; if (t.state === 'play' && t.world?.hero.alive) t.world.hero.grace = 600; });
    const play = async () => { if (await state() !== 'play') { await frame.evaluate(() => __toko.ui.h.onStart('arcade')); await frame.waitForFunction(() => __toko.state === 'play', null, { timeout: 20000 }).catch(() => {}); } await guard(); };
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
    // v177: the wheel as the keys above, in a run in play before it and still in play after it. It was turned once after
    // play(), and a run that ended in between failed this check once in v173's gate, under load
    let wheeled = null;
    for (let tries = 0; tries < 4 && wheeled === null; tries++) {
      await play();
      const y = await scrolled(async () => { await page.mouse.move(640, 300); await page.mouse.wheel(0, 300); });
      if (await state() === 'play') wheeled = y;
    }
    check(wheeled === 0, `in the frame, in a run: the wheel does not scroll the page around the game (it moved ${wheeled}px)`);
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
