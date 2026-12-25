#!/usr/bin/env node
// history.cjs — HISTORY OF TWIN-STICK (v198, js/history/): the whole reel in the real page, headless. Every stop is played
// to its end by its own bot and drawn; the title's row opens it and BACK, Esc and a pad's B close it; taking hold, letting
// go and the arrows do what they say; the last stop is the game itself, a press starts a real run, and quiet goes back to
// the title; no save is written by any of it; the three languages have every line; and on a phone nothing stands outside
// the screen.
//
//   NODE_PATH=$(npm root -g) node test/history.cjs           all of it (about a minute)
//   NODE_PATH=$(npm root -g) node test/history.cjs stops|flow|phones
const { chromium } = require('playwright');
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const ROOT = path.join(__dirname, '..'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const only = process.argv[2];
let bad = 0;
const check = (ok, msg) => { console.log(`${ok ? '✔' : '✗'} ${msg}`); if (!ok) bad++; };
const server = http.createServer((q, r) => {
  let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith(path.sep)) p += 'index.html';
  fs.readFile(p, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); r.end(e ? '' : d); });
});
(async () => {
  await new Promise((ok) => server.listen(0, ok));
  const url = `http://localhost:${server.address().port}/?webgl&nointro`;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const page = async (o = {}, init = {}) => {
    const c = await browser.newContext({ viewport: { width: 640, height: 360 }, ...o }), p = await c.newPage(), errs = [];
    p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    await p.addInitScript((saves) => { for (const k in saves) localStorage.setItem(k, saves[k]);
      window.__pad = null; navigator.getGamepads = () => [window.__pad]; }, init);
    await p.goto(url, { waitUntil: 'load' }); await p.waitForFunction(() => window.__toko?.ready, null, { timeout: 90000 });
    return { p, errs, saves: () => p.evaluate(() => JSON.stringify(Object.entries(localStorage).sort())),
      open: async () => { await p.evaluate(() => { const u = __toko.ui; u._focusOn(document.querySelector('#menu .item.setting .label') && u.buttons.map((b) => b.querySelector('.label')?.textContent).find((l) => /TWIN|ツイン/.test(l))); u._pick(); });
        await p.waitForSelector('#reel', { timeout: 60000 }); }, done: () => c.close() };
  };
  const R = '__toko.reel.debug';

  const stops = async () => {
    const t = await page(); await t.open();
    const list = await t.p.evaluate(`${R}.STOPS.map((s) => [s.year, s.after])`);
    check(list.length === 13 && list[0][0] === 1982 && list[12][0] === 2017, `thirteen homages, ${list[0][0]} to ${list[12][0]}`);
    for (const [i, [year, after]] of list.entries()) {
      const r = await t.p.evaluate(`(() => { const d = ${R}; d.hold = true; d.go(${i}); d.step(110); let n = 0, most = 0; const S = d.STOPS[${i}], s = d.state, t0 = performance.now();
        while (d.at === ${i} && n < 4200 && !s.over && s.t < S.secs - 0.05) { d.step(20); d.grab(); d.release(); n += 20; most = Math.max(most, s.e.length); if (n % 400 === 0) d.draw(); }
        d.draw(); const c = document.querySelector('#reel canvas'), px = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; const seen = new Set(); for (let k = 0; k < px.length; k += 4004) seen.add(px[k] >> 4 << 8 | px[k + 1] >> 4 << 4 | px[k + 2] >> 4);
        return { t: s.t, score: s.score, colours: seen.size, most, ms: performance.now() - t0 }; })()`);
      check(r.t > 8 && r.score > 0 && r.colours > 5, `${year}, after ${after}: played through by its bot (${r.t.toFixed(0)} s, ${r.score} points) and drawn (${r.colours} colours)`);
    }
    check(!t.errs.length, `no page error in any stop${t.errs.length ? `: ${t.errs[0]}` : ''}`);
    await t.done();
  };

  const flow = async () => {
    const t = await page({}, { 'toko2.lang': 'en', 'toko2.best.arcade': '1234', 'toko2.motion': 'on' }), { p } = t;
    await p.waitForTimeout(500); const before = await t.saves();
    const gone = () => p.evaluate(() => !document.getElementById('reel') && !document.getElementById('demobar') && __toko.ui.screen === 'title' && __toko.ui.buttons[__toko.ui.focusIndex]?.textContent.includes('HISTORY'));
    await t.open(); await p.keyboard.press('Escape'); check(await gone(), 'Esc: back on the title, on its own row');
    await t.open(); await p.click('#reel .back'); check(await gone(), 'BACK: the same');
    await t.open();
    const pad = (b, on) => p.evaluate(([b, on]) => { window.__pad ??= { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), mapping: 'standard', id: 'test' }; if (b != null) __pad.buttons[b] = { pressed: on, value: +on }; }, [b, on]);
    await pad(); await p.waitForTimeout(150); await pad(15, true); await p.waitForTimeout(150); await pad(15, false);
    check(await p.evaluate(`${R}.at`) === 1, 'a pad: the d-pad\'s right is the next year');
    await p.evaluate(`${R}.step(110)`); await pad(0, true); await p.waitForTimeout(150); await pad(0, false);
    check(await p.evaluate(`${R}.mine`), 'a pad: A takes hold');
    await pad(1, true); await p.waitForTimeout(400); check(await gone(), 'a pad: B, still held, is one BACK'); await pad(1, false); await p.evaluate(() => { window.__pad = null; });
    await t.open(); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowLeft');
    check(await p.evaluate(`${R}.at`) === 1, 'the arrows, while it is watched: a year on, and back');
    await p.evaluate(`${R}.hold = true; ${R}.step(110)`);
    await p.keyboard.press('KeyD'); check(await p.evaluate(`${R}.mine`), 'WASD takes hold');
    await p.evaluate(`${R}.step(60 * 5)`); check(await p.evaluate(`${R}.mine`), 'five quiet seconds: still yours');
    await p.evaluate(`${R}.step(80)`); check(!(await p.evaluate(`${R}.mine`)), 'and after six it plays itself again');
    const at = await p.evaluate(`${R}.at`); await p.evaluate(`${R}.step(60 * 12 + 5)`); check(await p.evaluate(`${R}.at`) === at + 1, 'twelve seconds watched, and it is the next year');
    check(await p.evaluate(`(() => { ${R}.go(3); ${R}.step(110); ${R}.state.shake = 9; ${R}.step(1); return ${R}.state.shake; })()`) === 0, 'REDUCE MOTION: nothing shakes');
    // the last stop: the game itself
    await p.evaluate(`${R}.go(${R}.end); ${R}.hold = false`); await p.waitForSelector('#demobar', { timeout: 20000 }); await p.waitForTimeout(2500);
    let d = await p.evaluate(() => ({ state: __toko.state, reel: !!__toko.reel, demo: !!__toko.demo, boss: __toko.world.gels.some((g) => g.isBoss), lives: __toko.world.hero.lives }));
    check(d.state === 'play' && !d.reel && d.demo && d.boss && d.lives === 3, `after 2017 this game plays itself, a boss in front of it (${JSON.stringify(d)})`);
    await p.evaluate(() => { dispatchEvent(new Event('blur')); }); check(await p.evaluate(() => __toko.state) === 'play', 'and nothing pauses it');
    await p.keyboard.press('KeyJ'); await p.waitForTimeout(500);
    d = await p.evaluate(() => ({ state: __toko.state, demo: !!__toko.demo, world: __toko.world.world, score: __toko.world.score, mode: __toko.world.mode, bar: !!document.getElementById('demobar') }));
    check(d.state === 'play' && !d.demo && !d.bar && d.world === 1 && d.mode === 'arcade', `anything pressed is a run of your own, from its start (${JSON.stringify(d)})`);
    await p.evaluate(() => { __toko.ui.h.onPause(); }); const moved = await t.saves();
    check(moved === before, `no save was written by the reel or by the game showing itself${moved === before ? '' : ` (${before} → ${moved})`}`);
    await p.evaluate(() => { __toko.world.recorded = true; __toko.ui.h.onMenu(); __toko.showDemo(); }); await p.waitForTimeout(300);
    await p.evaluate(() => { __toko.demo.t = 999; }); await p.waitForTimeout(400); check(await gone(), 'left alone, it goes back to the title');
    const v = await p.evaluate(() => __toko.flow.violations.length); check(!v, `no move of the flow that is not declared (${v})`);
    check(!t.errs.length, `no page error${t.errs.length ? `: ${t.errs[0]}` : ''}`);
    await t.done();
  };

  const phones = async () => {
    const { TEXT } = await import(path.join(ROOT, 'js/history/text.js')), years = Object.keys(TEXT.en), ok = [];
    for (const l of ['fi', 'ja']) for (const k of years) if (typeof TEXT[l][k] !== typeof TEXT.en[k] || !TEXT[l][k] || (typeof TEXT.en[k] === 'object' && Object.keys(TEXT[l][k]).join() !== Object.keys(TEXT.en[k]).join()) || (Array.isArray(TEXT.en[k]) && TEXT[l][k][0].includes('{act}') !== TEXT.en[k][0].includes('{act}'))) ok.push(`${l} ${k}`);
    check(!ok.length, `every line in the three languages${ok.length ? `: not ${ok}` : ''}`);
    const M = (await import(path.join(ROOT, 'js/tuning/music.js')).catch(() => ({}))), songs = JSON.stringify(M);
    const used = [...fs.readFileSync(path.join(ROOT, 'js/history/reel.js'), 'utf8').match(/const SONG = \{([^}]*)\}/)[1].matchAll(/'(\w+)'/g)].map((m) => m[1]);
    check(used.length === 13 && used.every((s) => songs.includes(`"${s}"`)), 'every year\'s song is one of the game\'s');
    for (const [w, h, lang] of [[390, 844, 'fi'], [360, 640, 'ja'], [740, 360, 'fi']]) {
      const t = await page({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true }, { 'toko2.lang': lang }), { p } = t;
      const over = await p.evaluate(() => { const m = document.getElementById('menu'); return m.scrollHeight - m.clientHeight; });
      check(over <= 0, `${w}×${h} ${lang}: the title fits without a scroll (${over} px over)`);
      await t.open(); const out = [];
      for (const i of [0, 2, 8, 11]) {
        await p.evaluate(`${R}.hold = true; ${R}.release(); ${R}.go(${i}); ${R}.step(110); ${R}.draw()`);
        for (const mine of [false, true]) {
          if (mine) await p.touchscreen.tap(w / 2, h / 2);
          const r = await p.evaluate(`[${R}.mine, [...document.querySelectorAll('#reel button, #reel canvas, #reel .say')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1); }).map((e) => e.className || e.tagName),
            [...document.querySelectorAll('#reel button')].filter((b) => { const a = b.getBoundingClientRect(), c = document.querySelector('#reel canvas').getBoundingClientRect(); return a.width && a.left < c.right - 2 && a.right > c.left + 2 && a.top < c.bottom - 2 && a.bottom > c.top + 2; }).map((b) => b.className)]`);
          if (r[0] !== mine) out.push(`stop ${i}: a tap did not take hold`); if (r[1].length) out.push(`stop ${i}: outside: ${r[1]}`); if (r[2].length) out.push(`stop ${i}: over the picture: ${r[2]}`);
        }
      }
      check(!out.length, `${w}×${h} ${lang}: a tap takes hold, everything is on the screen and no button is on the picture${out.length ? `: ${out.join('; ')}` : ''}`);
      check(!t.errs.length, `${w}×${h} ${lang}: no page error${t.errs.length ? `: ${t.errs[0]}` : ''}`);
      await t.done();
    }
  };
  const parts = { stops, flow, phones };
  await Promise.all(Object.keys(parts).filter((k) => !only || k === only).map((k) => parts[k]().catch((e) => check(false, `${k}: ${e.message.split('\n')[0]}`))));
  await browser.close(); server.close();
  console.log(bad ? `✗ history: ${bad} failed` : '✔ history: all of it'); process.exit(bad ? 1 : 0);
})();
