// NIGHT's own cards (v4.3) in a real browser: a whole shift from the title to the end card, every word on the title,
// under MORE and on the end card readable (WCAG AA, 4.5:1), and the street the night one all the way.
//   NODE_PATH=$(npm root -g) node toko-move/test/late.cjs
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '../..'), T = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.webp': 'image/webp', '.css': 'text/css' };
const faint = () => {
  const L = c => { const a = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * a[0] + .7152 * a[1] + .0722 * a[2]; }, P = s => (s.match(/[\d.]+/g) || []).map(Number), bad = [];
  for (const e of document.querySelectorAll('.veil:not([hidden]) .card *')) {
    if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) || !e.getClientRects().length || e.closest('.locked')) continue;
    let b = e, bg = null; while (b) { const c = P(getComputedStyle(b).backgroundColor); if (c.length === 3 || c[3] > .9) { bg = c; break; } b = b.parentElement; } if (!bg) continue;
    const x = L(P(getComputedStyle(e).color).slice(0, 3)), y = L(bg.slice(0, 3)), r = (Math.max(x, y) + .05) / (Math.min(x, y) + .05); if (r < 4.5) bad.push(`${e.textContent.trim().slice(0, 30)} ${r.toFixed(1)}`); }
  return bad; };
(async () => {
  const sv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f.endsWith('/') ? f + 'index.html' : f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'text/html' }); r.end(d || ''); }); }).listen(0);
  const b = await chromium.launch(), out = [], ok = (c, m) => { out.push(!!c); console.log(`  ${c ? 'ok  ' : 'FAIL'} ${m}`); };
  await Promise.all([['en', 390, 844], ['fi', 844, 390]].map(async ([lang, width, height]) => {
    const c = await b.newContext({ viewport: { width, height }, reducedMotion: 'reduce' }), p = await c.newPage(), errs = [], at = `${lang} ${width}×${height}`; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => localStorage.setItem('tokoMoveRuns', JSON.stringify({ easy: { done: true, stars: 2, best: 90, plays: 2 }, medium: { done: true, stars: 2, best: 150, plays: 2 }, hard: { done: true, stars: 3, best: 200, plays: 2 } })));
    await p.goto(`http://localhost:${sv.address().port}/toko-move/?run=night&seed=7&lang=${lang}`); await p.waitForFunction(() => document.querySelector('#title.late') && /START|ALOITA/.test(document.querySelector('#play').textContent) && !document.querySelector('#play').disabled);
    let bad = await p.evaluate(faint); ok(!bad.length, `${at}: the title can be read ${bad.join(' | ')}`);
    ok(!await p.locator('[data-run="hardlife"]').count(), `${at}: the parked moped run is not on it`);
    await p.click('#moreBtn'); bad = await p.evaluate(faint); ok(!bad.length, `${at}: and what is under MORE ${bad.join(' | ')}`); await p.click('#moreBtn');
    await p.click('#play'); const seen = new Set();
    for (let i = 0; i < 400 && await p.evaluate(() => document.querySelector('#end').hidden); i++) {
      for (const u of await p.evaluate(() => { const o = [...document.querySelectorAll('#v3panel .eventOpt')]; o[0]?.click(); return [...document.querySelectorAll('#v3frame .L.street:not(.tram),#v3frame .L.courier')].map(e => e.style.backgroundImage); })) seen.add(u);
      await p.waitForTimeout(120); }
    ok(await p.isVisible('#end') && seen.size && [...seen].every(u => /-night/.test(u)), `${at}: a whole shift, and only ever the night street`);
    await p.evaluate(() => document.querySelectorAll('#end details').forEach(d => { d.open = true; })); bad = await p.evaluate(faint); ok(!bad.length, `${at}: the end card can be read ${bad.join(' | ')}`);
    // a courier with three hints behind them (v4.4): the lid opens, the answer stays the box's, and the drawer keeps it
    await p.evaluate(() => { localStorage.setItem('tokoMoveMemory', JSON.stringify({ ticket: 2, dispatch: 4, secrets: { order: 3, nine: 1 } })); });
    await p.goto(`http://localhost:${sv.address().port}/toko-move/?run=night&seed=11&lang=${lang}`); await p.waitForFunction(() => document.querySelector('#title.late') && /START|ALOITA/.test(document.querySelector('#play').textContent) && !document.querySelector('#play').disabled);
    const goal = await p.textContent("#titleGoal"); ok(/1\/18/.test(goal), `${at}: the title counts what you know (${goal.slice(-24)})`);
    await p.click('#play'); let box = null, told = 0;
    for (let i = 0; i < 400 && await p.evaluate(() => document.querySelector('#end').hidden); i++) {
      const q = await p.evaluate(() => { const c = document.querySelector('#v3panel .eventCard'), b = document.querySelector('#v3hush .coldBox'), pan = document.querySelector('#v3panel').getBoundingClientRect(), hit = (a, z) => a.left < z.right - 1 && a.right > z.left + 1 && a.top < z.bottom - 1 && a.bottom > z.top + 1;
        const r = { id: c?.dataset.card, box: b && { icon: b.dataset.icon, clear: !hit(b.getBoundingClientRect(), pan), r: b.getBoundingClientRect().toJSON() }, known: !!document.querySelector('#v3panel .known') }; document.querySelector('#v3panel .eventOpt')?.click(); return r; });
      if (q.id === 'order4') box = q.box; if (q.known) told++; await p.waitForTimeout(120); }
    ok(box?.icon === 'heart' && box.clear && box.r.left >= 0 && box.r.top >= 0 && box.r.right <= width, `${at}: the lid is open, in full view above the card ${JSON.stringify(box)}`);
    ok(told && await p.evaluate(() => { const m = JSON.parse(localStorage.tokoMoveMemory).secrets, d = document.querySelector('#end .secrets'); return m.order === 4 && /\d\/18/.test(d.textContent) && !!d.querySelector('.theDrawing'); }), `${at}: it is told, saved, and drawn on the end card`);
    bad = await p.evaluate(faint); ok(!bad.length, `${at}: and that can be read ${bad.join(' | ')}`);
    // the zombies (v4.5): a button that leads to them says so, readably, and the map has them in it; met, they stand round you
    await p.evaluate(() => { localStorage.setItem('tokoMoveMemory', JSON.stringify({ ticket: 2, dispatch: 4, secrets: { order: 5, zombies: 2 } })); });
    await p.goto(`http://localhost:${sv.address().port}/toko-move/?run=night&seed=7002&lang=${lang}`); await p.waitForFunction(() => document.querySelector('#title.late') && /START|ALOITA/.test(document.querySelector('#play').textContent) && !document.querySelector('#play').disabled);
    await p.click('#play'); let warned = 0, crowd = null, dim = [], lost = 0;
    for (let i = 0; i < 400 && await p.evaluate(() => document.querySelector('#end').hidden); i++) {
      const q = await p.evaluate(() => { const L = c => { const a = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * a[0] + .7152 * a[1] + .0722 * a[2]; }, P = s => (s.match(/[\d.]+/g) || []).map(Number);
        const bad = [...document.querySelectorAll('#v3panel .evSub .mob')].map(e => { const x = L(P(getComputedStyle(e).color)), y = L(P(getComputedStyle(e.closest('.eventOpt')).backgroundColor)); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }).filter(r => r < 4.5);
        const card = document.querySelector('#v3panel .eventCard'), o = [...document.querySelectorAll('#v3panel .eventOpt')], z = [...document.querySelectorAll('#v3frame .L.zombie')], r = { n: document.querySelectorAll('#v3panel .evSub .mob').length, bad, id: card?.dataset.card || '', z: z.length, urls: z.map(e => e.style.backgroundImage) };
        (o.find(e => e.querySelector('.mob')) || o[0])?.click(); return r; });
      if (q.n) warned++; dim.push(...q.bad); if (/^z/.test(q.id)) { crowd = q; } else if (q.id && q.z) lost++; await p.waitForTimeout(120); }
    ok(warned && !dim.length, `${at}: a way that leads to the zombies says so, and can be read (${warned}) ${dim.join()}`);
    ok(crowd?.z === 6 && crowd.urls.every(u => /zombie-\w+-night/.test(u)) && !lost, `${at}: and there they stand, only while they are met ${JSON.stringify([crowd?.id, crowd?.z, lost])}`);
    const pics = await p.evaluate(us => Promise.all(us.map(u => new Promise(r => { const i = new Image(); i.onload = () => r(i.naturalWidth); i.onerror = () => r(0); i.src = u.slice(5, -2); }))), crowd?.urls || []); ok(pics.length && pics.every(x => x === 150), `${at}: every one of them drawn`);
    // the police (v5.1): a blue light, a card that says what it costs; open the bag and it is BUSTED, and the night goes on
    await p.evaluate(() => { localStorage.setItem('tokoMoveMemory', JSON.stringify({ ticket: 2, dispatch: 4, secrets: { order: 5, goods: 2 } })); });
    await p.goto(`http://localhost:${sv.address().port}/toko-move/?run=night&seed=1&lang=${lang}`); await p.waitForFunction(() => document.querySelector('#title.late') && /START|ALOITA/.test(document.querySelector('#play').textContent) && !document.querySelector('#play').disabled);
    await p.click('#play'); let cops = null, bust = null, after = 0;
    for (let i = 0; i < 1200 && !after && await p.evaluate(() => document.querySelector('#end').hidden); i++) {
      const q = await p.evaluate(() => { const st = document.querySelector('#v3'), o = document.querySelector('#v3panel .eventOpt:not(:disabled)'), r = document.querySelector('#v3panel .v3rev'), x = { id: document.querySelector('#v3panel .eventCard')?.dataset.card || '', on: st.classList.contains('cops') && st.classList.contains('hush'), lamp: !!document.querySelector('#v3panel [data-icon="police"]'), first: o?.innerText || '', rev: r ? r.querySelector('.tag')?.textContent + ' ' + (r.querySelector('.strike')?.textContent || '') : '', opt: !!o }; o?.click(); return x; });
      if (q.id === 'police' && q.opt) cops = q; else if (cops && !bust && q.rev) bust = q.rev; else if (cops && bust && q.opt) after = q.on ? -1 : 1; await p.waitForTimeout(40); }
    ok(cops?.on && cops.lamp && /a strike|yksi virhe/.test(cops.first), `${at}: the police stop you in a blue light, and the button says what it costs ${JSON.stringify(cops)}`);
    ok(/BUSTED|JÄIT KIINNI/.test(bust || '') && /1/.test(bust) && after === 1, `${at}: open the bag and that is a strike; then the light is off and the next job is up (${bust})`);
    ok(!errs.length, `${at}: no errors ${errs.join(' | ')}`);
  }));
  await b.close(); sv.close(); const n = out.filter(x => !x).length; console.log(`late: ${out.length - n} passed, ${n} failed`); process.exit(n ? 1 : 0);
})();
