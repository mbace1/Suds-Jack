// THE SIDE TRACKS ON A PHONE (v4.0), played by touch through the real title: the errand
// is asked for with both ways on the map and both times in words; yes puts a chip up and
// Turn back is always the third button; a lost parcel is one strike and says so; and the
// end card draws the shift as a line, every mark named, and hands over the picture.
// The shifts are found, not remembered (test/seeds.mjs), so a change of network moves them.
//
//   NODE_PATH=$(npm root -g) node toko-move/test/detours.cjs [rootDir]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), url = require('url');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  let p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
  if (!fs.existsSync(p)) { res.writeHead(404); return res.end('no'); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => { if (cond) { pass++; console.log(`  ok   ${name}`); } else { fail++; console.log(`  FAIL ${name}${extra ? ' — ' + extra : ''}`); } };
const look = page => page.evaluate(() => {
  const g = window.__tm3, S = g.state(), c = g.card(), q = id => document.getElementById(id), box = e => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, in: r.left >= -0.5 && r.right <= innerWidth + 0.5 && r.top >= -0.5 && r.bottom <= innerHeight + 0.5 }; };
  return { n: S.log.length, state: g.machine().state, on: !!S.detour?.on, busy: g.busy(), end: !q('end').hidden, strikes: S.strikes, mini: q('v3mini').hidden ? null : box(q('v3mini')), panel: box(q('v3panel')), tags: g.sideTags(),
    chip: q('v3side').hidden ? '' : q('v3side').innerText.replace(/\s+/g, ' ').trim(), side: c ? c.options.map(o => ({ late: !!o.way?.late })) : [], wide: document.documentElement.scrollWidth > innerWidth + 1,
    rev: document.querySelector('.v3rev')?.innerText.replace(/\s+/g, ' ') || '', b: [...document.querySelectorAll('#v3panel .eventOpt')].map(e => ({ t: e.innerText.replace(/\s+/g, ' ').trim(), clip: e.scrollWidth > e.clientWidth + 1, ...box(e) })) };
});

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}`, { seedFor } = await import(url.pathToFileURL(path.join(ROOT, 'toko-move/test/seeds.mjs')).href);
  const browser = await chromium.launch(), saved = { easy: { done: true, stars: 2, plays: 1 }, medium: { done: true, stars: 1, plays: 1 } };
  const open = async (run, seed, view, lang, runs) => { const ctx = await browser.newContext({ viewport: view, hasTouch: true, isMobile: true, reducedMotion: 'reduce', acceptDownloads: true }), page = await ctx.newPage(), errs = [];
    page.on('pageerror', e => errs.push(String(e).slice(0, 200))); page.on('response', r => { if (r.status() >= 400) errs.push(`HTTP ${r.status()} ${r.url()}`); });
    await page.addInitScript(r => localStorage.setItem('tokoMoveRuns', JSON.stringify(r)), runs);
    await page.goto(`${base}/toko-move/?run=${run}&seed=${seed}&lang=${lang}`, { waitUntil: 'load' }); await page.waitForFunction(() => window.__tm3 && !document.getElementById('play').disabled, null, { timeout: 30000 }); await page.tap('#play'); return { ctx, page, errs }; };
  // plays by touch until `until` says so; `pick` is given what is on screen
  const drive = async (page, pick, seen, until) => { let last = -1, at = 0; const t0 = Date.now(), v = page.viewportSize();
    while (Date.now() - t0 < 110000) { const s = await look(page); if (s.end) return s; if (await seen(s) || until(s)) return s;
      if (s.b.length && !s.busy && (s.n !== last || Date.now() - at > 900)) { last = s.n; at = Date.now(); await page.waitForTimeout(460); await page.tap(`#v3panel .eventOpt[data-i="${pick(s)}"]`, { timeout: 1500 }).catch(() => {}); }
      else if (!s.b.length || s.busy) await page.touchscreen.tap(v.width * 0.3, v.height * 0.5);
      await page.waitForTimeout(50); } return look(page); };
  try {
    await Promise.all([(async () => {
      // ── asked, yes, and turned back (the English one)
      const { ctx, page, errs } = await open('medium', seedFor('errand'), { width: 390, height: 844 }, 'en', { easy: saved.easy });
      let offer = null, way = null, back = null;
      await drive(page, s => s.state === 'detour' ? 1 : s.on ? 2 : 0, async s => { if (s.busy || !s.b.length) return false;
        if (s.state === 'detour' && !offer) { await page.waitForTimeout(400); offer = await look(page); } if (s.on && s.state === 'route' && !way) { await page.waitForTimeout(400); way = await look(page); } if (way && !s.on && s.state !== 'detour') back = s; return !!back; }, () => false);
      ok(`an errand is asked for, with both ways in minutes (${offer?.b.map(b => b.t).join(' | ')})`, !!offer && /\d+ min to the drop/.test(offer.b[0].t) && /\+€\d+.*\d+ min that way/.test(offer.b[1].t) && offer.b.length === 3);
      ok('the corner map is up while it is asked, with both times on it, clear of the card', !!offer?.mini && offer.tags === 2 && offer.mini.y + offer.mini.h <= Math.min(...offer.b.map(b => b.y)));
      ok(`yes puts the errand's chip up (${way?.chip})`, /^◆ .+ €\d+$/.test(way?.chip || ''));
      ok('the third button on the way is Turn back, a thumb high', /^Turn back/.test(way?.b[2]?.t || '') && way.b[2].h >= 44 && way.b[2].in);
      ok('and turning back takes the chip down, free', !!back && back.chip === '' && back.strikes === 0);
      ok(`no page errors ${errs.join(' | ')}`, !errs.length); await ctx.close();
    })(), (async () => {
      // ── the whole of a shift that goes wrong, on the smallest phone, in Finnish
      const { ctx, page, errs } = await open('hard', seedFor('lost'), { width: 360, height: 640 }, 'fi', saved); const bad = new Set(); let before = 0, after = 0, lost = '', opened = '', word = false, places = 0;
      const s = await drive(page, s => s.state === 'detour' ? 1 : s.state === 'place' ? 2 : 0, async s => {
        if (/KADONNUT/.test(s.rev) && !lost) { lost = s.rev; after = s.strikes; } if (!lost) before = s.strikes; if (/AVATTU PYSYVÄSTI/.test(s.rev)) opened = s.rev; if (s.wide) bad.add('sideways scroll');
        if (s.b.length && !s.busy) { if (s.state === 'place') places++; for (const b of s.b) if (b.clip) bad.add(`clipped: ${b.t}`); if (s.state === 'detour' || s.state === 'place' || s.on) for (const b of s.b) if (/\b(min to|that way|opens|or nothing|too late|a strike|parcel gone|Turn back|on the clock)\b/.test(b.t)) bad.add(`English: ${b.t}`); } return false; }, () => false);
      ok(`a parcel lost at the errand is one strike, and says so (${lost.slice(0, 120)})`, /KADONNUT/.test(lost) && lost.includes(`VIRHE ${after}/3`) && after === before + 1, `${before} → ${after}`);
      ok(`and what the first visit opened is said (${opened.slice(-60)})`, !!opened);
      ok(`nothing clipped, nothing left in English, no sideways scroll at 360 px (${places} looks at a place) ${[...bad].slice(0, 3).join(' | ')}`, !bad.size && places > 0);
      ok('the shift ends', s.end);
      const l = await page.evaluate(() => { const L = window.__tm3.line, c = document.getElementById('lineCv'), hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h; document.getElementById('lineBox').scrollIntoView({ block: 'center' });
        return { marks: L.marks.map(m => m.how), tags: L.tags.map(t => t.text), over: L.tags.some((t, i) => L.tags.some((u, j) => j > i && hit(t, u))), out: [...L.tags, ...L.path.map(p => ({ x: p.x, y: p.y, w: 0, h: 0 }))].some(t => t.x < 0 || t.y < 0 || t.x + t.w > c.width || t.y + t.h > c.height) }; });
      ok(`the shift is a line, a name for every mark, none over another (${l.tags.join(' · ')})`, l.tags.length === l.marks.length && l.marks.includes('lost') && !l.over && !l.out && !/\b(LOST|LATE|SOLD|turned back)\b/.test(l.tags.join(' ')));
      const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), page.tap('#lineSave')]), f = fs.readFileSync(await dl.path());
      ok(`the picture saves, ${f.readUInt32BE(16)} × ${f.readUInt32BE(20)}, ${Math.round(f.length / 1024)} KB`, f.readUInt32BE(16) === 1080 && f.readUInt32BE(20) === 1350 && f.length > 40000);
      await page.tap('#lineBox'); const big = await page.waitForSelector('#linePic img', { timeout: 5000 }); ok('a tap opens it whole', await big.evaluate(e => e.complete || new Promise(r => { e.onload = () => r(true); }))); await page.tap('#linePic .btn'); ok('and closes it', !(await page.$('#linePic')));
      ok(`no page errors ${errs.join(' | ')}`, !errs.length); await ctx.close();
    })()]);
    // ── sideways: the card never covers the map
    { const { ctx, page, errs } = await open('medium', seedFor('errand'), { width: 844, height: 390 }, 'en', { easy: saved.easy }); let o = null;
      await drive(page, () => 0, async s => { if (s.state === 'detour' && !s.busy && s.b.length) { await page.waitForTimeout(400); o = await look(page); } return !!o; }, () => false);
      ok('sideways, the map is beside the card and every button is on the screen', !!o?.mini && o.mini.x + o.mini.w <= o.panel.x && o.b.every(b => b.in && b.h >= 40)); ok(`no page errors ${errs.join(' | ')}`, !errs.length); await ctx.close(); }
  } catch (e) { fail++; console.log('  FAIL threw — ' + e.message.slice(0, 400)); }
  await browser.close(); server.close();
  console.log(`\n  side tracks on a phone: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
});
