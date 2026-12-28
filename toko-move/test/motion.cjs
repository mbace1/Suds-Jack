// PICTURE FIRST (v4.1). The owner's notes on v4.0: "Text area sometimes blocks images", "Smooth movements from
// art to map and in map movement". Plays real shifts with motion on and measures both:
//   · at every settled stop card the courier stands clear of the card, and the picture fills all the card leaves free
//   · the map opens from the corner map (its window grows, never jumps), and a hop's camera moves in small steps
//   · asked for less motion, the board is one still frame per hop
//   NODE_PATH=$(npm root -g) node toko-move/test/motion.cjs
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp' };
let pass = 0, fail = 0; const ok = (name, cond) => { cond ? pass++ : fail++; console.log(`  ${cond ? 'ok  ' : 'FAIL'} ${name}`); };
const server = http.createServer((q, r) => { let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(d || ''); }); });
const picture = page => page.evaluate(() => { const s = document.getElementById('v3').getBoundingClientRect(), b = e => { const r = e?.getBoundingClientRect(); return r && r.width ? { l: r.left, t: r.top, r: r.right, b: r.bottom } : null; };
  return { w: s.width, h: s.height, card: b(document.getElementById('v3panel')), courier: b(document.querySelector('#v3frame .L.courier')), frame: b(document.getElementById('v3frame')), scene: window.__tm3.scene() }; });
async function shift(browser, base, view, seed, reduce) {
  const ctx = await browser.newContext({ viewport: view, hasTouch: true, reducedMotion: reduce ? 'reduce' : 'no-preference' }), page = await ctx.newPage(), errs = []; await page.addInitScript(() => localStorage.setItem('tokoMoveRuns', JSON.stringify({ easy: { done: true, stars: 2, plays: 1 } }))); page.on('pageerror', e => errs.push(String(e)));
  await page.goto(`${base}/toko-move/?run=medium&seed=${seed}`); await page.waitForFunction(() => window.__tm3 && !document.getElementById('play').disabled); await page.click('#play');
  const out = { cards: 0, hid: [], bare: [], cams: [], opened: null, errs }, name = `${view.width}×${view.height}`, wide = view.width > view.height;
  // the board's view, every frame it is drawn whole: [time, west, north, width] (while it grows out of the corner
  // its window is a part of it, and that movement has its own check)
  await page.evaluate(() => { const L = window.__cam = []; let last = ''; (function f() { const v = document.getElementById('v3board').classList.contains('on') && !document.getElementById('v3board').style.clipPath && window.__tm3.busy() && window.__tm3.board().view; const k = v ? [v.w, v.n, v.e - v.w].map(x => x.toFixed(6)).join() : ''; if (v && k !== last) L.push([performance.now(), v.w, v.n, v.e - v.w]); if (!v && last) L.push(null); last = k; requestAnimationFrame(f); })(); });
  const until = Date.now() + 38000; let n = -1;
  while (Date.now() < until && !await page.evaluate(() => !document.getElementById('end').hidden)) {
    const s = await page.evaluate(() => ({ go: !window.__tm3.busy() && document.querySelectorAll('#v3panel .eventOpt').length, n: window.__tm3.state()?.log.length, kind: window.__tm3.card()?.kind, walk: (window.__tm3.card()?.options || []).findIndex(o => o.hop?.kind === 'walk') }));
    if (!s.go || s.n === n) { await page.waitForTimeout(60); continue; } n = s.n;
    await page.waitForTimeout(650); const p = await picture(page); out.cards++;
    const picking = await page.evaluate(() => document.getElementById('v3').classList.contains('picking'));   // (v6.0) picking a box is the app's own screen, whole
    if (picking) { if (p.card.t > 1 || p.card.b < p.h - 1) out.bare.push('the box screen is not whole'); }
    else if (p.card && p.courier && (wide ? p.courier.r > p.card.l : p.courier.b > p.card.t)) out.hid.push(`${JSON.stringify(p.courier)} under ${JSON.stringify(p.card)}`);
    if (p.frame && (p.frame.l > 1 || p.frame.t > 1 || (wide ? p.frame.r < p.card.l - 1 || p.frame.b < p.h - 1 : p.frame.b < p.card.t - 1 || p.frame.r < p.w - 1))) out.bare.push(`${s.kind} ${JSON.stringify(p.frame)}`);
    if (!out.opened && !reduce && await page.isVisible('#v3mini')) {   // (v6.0: on the way and at the door; the way itself is chosen on the whole map)
      const grown = page.evaluate(() => new Promise(done => { const el = document.getElementById('v3board'), g = [], t0 = performance.now(); (function f() { const m = (el.style.clipPath.match(/[\d.]+px/g) || []).map(parseFloat); if (el.classList.contains('on')) g.push(m.length >= 4 ? (innerWidth - m[1] - m[3]) * (innerHeight - m[0] - m[2]) / innerWidth / innerHeight : 1); const dt = performance.now() - t0; if (dt < 900 || (g[g.length - 1] !== 1 && dt < 4000)) requestAnimationFrame(f); else done(g); })(); }));
      await page.tap('#v3mini'); out.opened = await grown; await page.tap('#v3board'); await page.waitForTimeout(700); }
    await page.click(`#v3panel .eventOpt[data-i="${out.opened || reduce ? Math.max(0, s.walk) : 0}"]`, { timeout: 1500 }).catch(() => {}); }
  out.cams = await page.evaluate(() => window.__cam); await ctx.close(); return { ...out, name };
}
server.listen(0, async () => {
  const base = `http://localhost:${server.address().port}`, browser = await chromium.launch();
  try {
    // a DAY with somebody asking for an errand: the one card that has the corner map beside it (v6.0)
    const { seedFor } = await import(require('url').pathToFileURL(path.join(ROOT, 'toko-move/test/seeds.mjs')).href), seed = seedFor('errand');
    const [a, b, c] = await Promise.all([shift(browser, base, { width: 390, height: 844 }, seed), shift(browser, base, { width: 844, height: 390 }, seed), shift(browser, base, { width: 390, height: 844 }, seed, true)]);
    for (const r of [a, b]) {
      ok(`${r.name}: the courier is never behind the card (${r.cards} cards) ${r.hid[0] || ''}`, r.cards >= 4 && !r.hid.length);
      ok(`${r.name}: the picture fills all the card leaves free ${r.bare[0] || ''}`, !r.bare.length);
      const g = r.opened || [], steps = g.filter((x, i) => !i || x !== g[i - 1]);
      ok(`${r.name}: the map grows out of the corner map (${steps.length} sizes, from ${(100 * (g[0] || 0)).toFixed(0)}% to ${(100 * (g[g.length - 1] || 0)).toFixed(0)}%)`, steps.length >= 6 && g[0] < 0.25 && g[g.length - 1] === 1 && steps.every((x, i) => !i || x >= steps[i - 1]));
      // a camera move, as a speed: the share of the picture it slides by, a tenth of a second
      let worst = 0, moves = 0; r.cams.forEach((q, i) => { const p = r.cams[i - 1]; if (!p || !q) return; moves++; worst = Math.max(worst, Math.hypot(q[1] - p[1], q[2] - p[2]) / q[3] / Math.max(0.1, (q[0] - p[0]) / 100)); });
      ok(`${r.name}: the camera follows the walk without a jump (${moves} frames moved, the worst step ${(100 * worst).toFixed(1)}% of the picture)`, moves >= 20 && worst < 0.35);
    }
    const views = new Set(c.cams.filter(Boolean).map(v => v.slice(1).join())), hops = c.cams.filter(v => !v).length;
    ok(`less motion: the map holds still while you walk (${views.size} views in ${hops} hops)`, hops >= 1 && views.size <= hops * 2);
    ok(`no page errors ${[a, b, c].flatMap(r => r.errs)[0] || ''}`, ![a, b, c].some(r => r.errs.length));
  } catch (e) { fail++; console.log(`  FAIL threw: ${e.stack}`); }
  await browser.close(); server.close(); console.log(`\n  motion: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
});
