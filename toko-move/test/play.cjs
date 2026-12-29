// THE CARD JOURNEY, PLAYED (v3.0; owner, 2026-11-02: "more curated narrative
// roguelike with fun choices and minimalistic visuals" — signed off as
// turn-based card hops, the scenes as the main view with the board between
// moments, and a slim job strip).
//
// A new player arrives at the bare address on a phone and plays MORNING the way
// a person does: START, then tap a card's first button every time, and tap
// the screen to hurry a hop along. Nothing moves the courier but those taps;
// the save is SEEDED only to stand a player further up the ladder, and `?seed`
// only pins which shift is dealt so the gate sees the same one every run.
//
// It holds, on the screen:
//   · the bare address is the journey (no real-time game behind it), the ladder
//     on the title with MORNING open, and `?classic` is still the real-time game
//   · every moment is ONE card: a face, a line, at most two 44px buttons each
//     with a price, inside the screen; the HUD pill's clock is the run's clock
//   · a stop is the stop scene, a ride is the tram interior with its in-car
//     display, a hop is the board — the courier riding a real line
//   · the strip names the job and where it goes; the corner MAP opens the board
//   · MORNING played out completes, gives stars and opens DAY; NEXT goes there
//   · AFTERNOON halts a line (the card says so, the stop's tram pulses), NIGHT is
//     23:00 in the night car, and all of it reads in Finnish and sideways
//   · ACT 1 (v3.1, ACT1.md): a button shows its stakes with the odds as a word,
//     a choice is followed by its reveal, the pill counts euros and a drop
//     names what was inside; the shift's weather is said and falls on the
//     stop; a tram ride pulls in at the stop as one of the six models with the
//     line's number on its chip; a key station stands behind its landmark and
//     every stop has its plate; NIGHT's tram with no number glows
//
//   NODE_PATH=$(npm root -g) node toko-move/test/play.cjs [rootDir]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');

const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  let p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
  if (!fs.existsSync(p)) { res.writeHead(404); return res.end('no'); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
// PLAY_PART=2/3 plays every third section, starting at the second: three copies side by side are the
// whole gate in a third of the time. Without it, all of them.
const RELEASE = fs.readFileSync(path.join(ROOT, 'toko-move/VERSIONS.md'), 'utf8').match(/^## v(\d+\.\d+)/m)[1];   // the log's top entry
const [PART, PARTS] = (process.env.PLAY_PART || '1/1').split('/').map(Number); let section = 0;
const mine = () => section++ % PARTS === PART - 1;
let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => { if (cond) { pass++; console.log(`  ok   ${name}`); } else { fail++; console.log(`  FAIL ${name}${extra ? ' — ' + extra : ''}`); } };
const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: 'en-US' };
const SIDEWAYS = { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, locale: 'en-US' };
const seedRuns = (ctx, runs) => ctx.addInitScript(r => { try { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('tokoMoveRuns', JSON.stringify(r)); sessionStorage.setItem('seeded', '1'); } } catch {} }, runs);
const ready = page => page.waitForFunction(() => window.__tm3 && !document.getElementById('play').disabled, null, { timeout: 30000 });

// What the screen shows, read the way a person reads it.
// the top row: the pill must clear the arcade's HUB button and ♪, at any width
const topRow = page => page.evaluate(() => { const r = e => e?.getBoundingClientRect(), pill = r(document.getElementById('v3pill')), snd = r(document.getElementById('v3sound')), home = r(document.querySelector('.arcade-home'));
  const hit = (a, c) => !!a && !!c && a.width > 0 && c.width > 0 && a.left < c.right && c.left < a.right && a.top < c.bottom && c.top < a.bottom;
  return { home: hit(pill, home), snd: hit(pill, snd), w: Math.round(pill.width), left: Math.round(pill.left), right: Math.round(pill.right), hasHome: !!home?.width, t: document.getElementById('v3pill').style.transform }; });
// The honest numbers (v3.31), read off one card: the strip's clock against the job's, each button's
// price against the option's, the way to the drop against the model's, and the contrast of the new words.
const numbers = page => page.evaluate(() => {
  const s = window.__tm3.state(), c = window.__tm3.card(), bad = []; if (!s || !c) return { bad, late: 0, way: 0 };
  const btns = [...document.querySelectorAll('#v3panel .eventOpt')], mss = x => `${Math.floor(x / 60)}:${String(Math.floor(x) % 60).padStart(2, '0')}`;
  const rgb = v => (v.match(/[\d.]+/g) || []).map(Number), lum = v => { const [r, g, b] = rgb(v).slice(0, 3).map(n => (n /= 255) <= 0.03928 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contrast = (e, box) => { const cs = getComputedStyle(box), bg = rgb(cs.backgroundColor)[3] === 0 ? 'rgb(233,248,252)' : cs.backgroundColor, a = lum(getComputedStyle(e).color), b = lum(bg); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
  const strip = document.getElementById('v3strip'), left = strip.querySelector('.left');
  if (s.job && !strip.hidden && left) {
    const own = s.job.limit - (s.clock - s.job.startedAt), hers = s.job.rival && s.clock <= s.job.rival.until ? s.job.rival.until - s.clock : Infinity, race = hers < own, l = Math.min(own, hers), want = mss(Math.abs(l)), to = strip.querySelector('b');
    if (race !== left.classList.contains('race')) bad.push(`the strip shows the wrong clock (${left.textContent})`);
    if (to.clientWidth < Math.min(to.scrollWidth, 44)) bad.push(`the strip hides where it goes (${to.textContent}: ${to.clientWidth} px)`);
    if (!(race ? [`beat her ${want}`, `ehdi ensin ${want}`] : l < 0 ? [`late by ${want}`, `myöhässä ${want}`] : [`${want} left`, `${want} jäljellä`]).includes(left.textContent)) bad.push(`the strip says "${left.textContent}" with ${l} s`);
    if (left.getBoundingClientRect().right > strip.getBoundingClientRect().right) bad.push('the strip cuts its clock off');
    if (contrast(left, strip) < 4.5) bad.push(`the strip's clock is hard to read (${contrast(left, strip).toFixed(1)})`); }
  let late = 0, way = 0;
  c.options.forEach((o, i) => { const b = btns[i]; if (!b) return;
    // v4.1: one line and one number — a way there says its minutes to the drop, anything else that costs time says that
    const num = b.querySelector('.evNum')?.textContent || '', sub = b.querySelector('.evSub')?.textContent || '', v = b.querySelector('.evSub :is(.ok,.no):not(.time)')?.textContent || '', cost = o.price < 60 ? `−${Math.ceil(o.price)} s` : `−${Math.ceil(o.price / 60)} min`;
    if (!o.hop && o.price > 0 ? num !== cost && !sub.includes(cost) : /−\d+ (s|min)/.test(num) && !o.stakes) bad.push(`"${o.label}" costs ${o.price} s and says "${num}" "${sub}"`);
    if (/\d:\d\d/.test(num)) bad.push(`"${o.label}" says "${num}"`);
    if (b.querySelectorAll('.evNum').length > 1) bad.push(`"${o.label}" has more than one number`);
    for (const e of b.querySelectorAll('.evNum, .evSub, .evClue, .evSub b, .evSub em, .evSub .p')) { const on = rgb(getComputedStyle(e).backgroundColor)[3] === 0 ? b : e; if (contrast(e, on) < 4.5) bad.push(`"${e.textContent}" on ${on.className} is ${contrast(e, on).toFixed(1)}:1`); }   // (v5.0) a chip stands on its own ground
    if (!o.way || !o.hop && c.kind !== 'halt') { if (v && !o.way) bad.push(`"${o.label}": a verdict it should not say (${v})`); return; } way++;
    const left1 = s.job ? s.job.limit - (s.clock - s.job.startedAt) : Infinity, word = o.way.total == null ? null : o.way.ends ? /^(the shift ends first|vuoro päättyy ensin)$/ : o.way.late ? /^\d+ min (late|myöhässä)$/ : o.way.her ? /^(she gets there first|hän ehtii ensin)$/ : /^(\d+ min to spare|just in time|\d+ min pelivaraa|juuri ajoissa)$/;
    if (word ? !word.test(v) : v) bad.push(`"${o.label}" late ${o.way.late}, says "${v}"`);
    if (o.way.late) late++;
    if (o.way.total == null || !o.hop) return;
    const said = Number(num.match(/^(\d+) min$/)?.[1]), up = Math.ceil(o.way.total / 60);
    if (o.way.late ? said !== up : !(said <= up && said >= up - 1 && (said * 60 <= left1 || said === 1))) bad.push(`"${o.label}" is ${o.way.total} s, says "${num}"`); });
  return { bad, late, way };
});
const look = page => page.evaluate(() => {
  const end = document.getElementById('end'), panel = document.getElementById('v3panel');
  const btns = [...panel.querySelectorAll('.eventOpt:not([disabled])')];
  const vw = innerWidth, vh = innerHeight, r = e => e.getBoundingClientRect();
  const s = window.__tm3.state();
  return {
    end: !!end && !end.hidden, busy: window.__tm3.busy(), scene: window.__tm3.scene(), board: document.getElementById('v3board').classList.contains('on'),
    kind: window.__tm3.card()?.kind || null, cardId: panel.querySelector('.eventCard')?.dataset.card || '', line: panel.querySelector('.evLine')?.textContent || '', sign: panel.querySelector('.v3sign')?.textContent || '',
    stamp: panel.querySelector('.v3stamp')?.textContent || '',
    buttons: btns.map(b => { const q = r(b); return { t: b.textContent, h: q.height, inside: q.left >= 0 && q.right <= vw + 0.5 && q.top >= 0 && q.bottom <= vh + 0.5 }; }),
    clock: document.getElementById('v3clock').textContent, strip: document.getElementById('v3strip').hidden ? '' : document.getElementById('v3strip').textContent,
    mini: !document.getElementById('v3mini').hidden, halt: document.getElementById('v3').classList.contains('halt'),
    night: document.getElementById('v3').classList.contains('night'), dots: document.getElementById('v3dots').textContent,
    want: s ? (() => { const m = (window.__tm3.run.startHour ?? 7) * 60 + Math.floor(s.clock / 60); return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; })() : null,
    overflow: document.documentElement.scrollWidth > vw + 1 || document.getElementById('v3').scrollTop !== 0,
    eur: document.getElementById('v3eur').textContent, stakes: btns.map(b => [b.querySelector('.evNum')?.textContent, ...[...b.querySelectorAll('.evSub .p')].map(e => e.textContent)].filter(Boolean).join(' · ').replace(/\s+/g, ' ')),
    rev: panel.querySelector('.v3rev')?.textContent || '', wx: document.getElementById('v3wx').className,
    tram: (() => { const t = document.getElementById('v3tram'); return t && !t.hidden ? { model: t.dataset.model, chip: document.getElementById('v3chip').textContent, glow: t.classList.contains('glow') } : null; })(),
    land: document.querySelector('#v3frame .L.land')?.dataset.land || null, plate: document.querySelector('#v3here:not([hidden]) b')?.textContent || '',
    car: (() => { for (const e of document.querySelectorAll('#v3frame .L')) { const m = getComputedStyle(e).backgroundImage.match(/(02-car(?:-[a-z]+)?)\.webp/); if (m) return m[1]; } return null; })(),
    layers: [...document.querySelectorAll('#v3frame .L')].map(e => (e.style.backgroundImage.match(/scenes\/([a-z]+)\/(?:\d+\/)?([0-9a-z-]+)\.webp/) || []).slice(1).join('/')).filter(Boolean),
    card: window.__tm3.card()?.id || null,
  };
});
// Play by tapping: the first button of every card; tap the scene to hurry a
// hop or a stamp along. Returns everything it saw.
async function playOut(page, { maxSteps = 600, pick = () => 0, onCard = null, onStep = null } = {}) {
  const seen = { scenes: new Set(), kinds: new Set(), boards: 0, signs: [], stamps: [], cards: [], bad: [], clocks: [], strips: [], end: false, reveals: new Set(), trams: [], lands: new Set(), plates: new Set(), wx: new Set(), stakes: [], cars: new Set(), layers: new Set(), ways: 0, lates: 0 };
  for (let i = 0; i < maxSteps; i++) {
    const s = await look(page);
    if (onStep) await onStep(s);
    seen.scenes.add(s.scene); if (s.board) seen.boards++; if (s.sign) seen.signs.push(s.sign); if (s.stamp) seen.stamps.push(s.stamp);
    if (s.rev) seen.reveals.add(s.rev); if (s.tram) seen.trams.push(s.tram); if (s.car) seen.cars.add(s.car); for (const l of s.layers) seen.layers.add(l); if (s.land) seen.lands.add(s.land); if (s.plate) seen.plates.add(s.plate); seen.wx.add(s.wx); seen.stakes.push(...s.stakes);
    if (s.overflow) seen.bad.push('the page scrolled or overflowed');
    if (s.end) { seen.end = true; break; }
    if (!s.busy && s.buttons.length) {
      // the card comes in with the picture (.42 s): measure where it SETTLES, not mid-entrance
      if (s.buttons.some(b => !b.inside)) { await page.waitForTimeout(700); Object.assign(s, await look(page)); if (!s.buttons.length) continue; }
      seen.kinds.add(s.kind); seen.cards.push(s); if (s.strip) seen.strips.push(s.strip);
      if (s.buttons.length !== 3 && s.kind !== 'route' && !(s.buttons.length === 2 && (s.kind === 'door' || /KIOSK|KIOSKI/.test(s.text || '')))) seen.bad.push(`${s.kind} has ${s.buttons.length} buttons`);   // v3.18: three at every choice (a sealed dead end may have one)
      if (s.buttons.some(b => b.h < 44 || !b.inside)) seen.bad.push(`${s.kind}: a button under 44px or off screen ${JSON.stringify(s.buttons)}`);
      const n = await numbers(page); seen.bad.push(...n.bad.map(x => `${s.kind}: ${x}`)); seen.ways += n.way; seen.lates += n.late;
      seen.clocks.push([s.clock, s.want]);
      if (onCard) await onCard(s);
      await page.tap(`#v3panel .eventOpt[data-i="${pick(s)}"]`, { timeout: 2000 }).catch(e => seen.bad.push('tap: ' + String(e).slice(0, 80)));
      await page.waitForTimeout(120); continue;
    }
    // hurry the hop / the stamp: a tap on the scene, not on a button
    await page.touchscreen.tap(Math.round(page.viewportSize().width * 0.2), Math.round(page.viewportSize().height * 0.45)).catch(() => {});
    await page.waitForTimeout(140);
  }
  return seen;
}

// START, and past the packing (v5.0: the day's runs open on it) to the first job
async function begin(page) {
  await page.tap('#play'); await page.waitForSelector('#v3panel .eventOpt', { timeout: 15000 });
  if (await page.evaluate(() => window.__tm3.card()?.kind === 'bag')) { await page.waitForTimeout(450); await page.tap('#v3panel .eventOpt[data-i="0"]');
    await page.waitForFunction(() => window.__tm3.card()?.kind !== 'bag' && !window.__tm3.busy() && document.querySelector('#v3panel .eventOpt:not([disabled])'), null, { timeout: 15000 }); }
}

server.listen(0, '127.0.0.1', async () => {
  const { seedFor } = await import(require('url').pathToFileURL(path.join(__dirname, 'seeds.mjs')).href);
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const watch = page => { const errs = []; page.on('pageerror', e => errs.push(String(e).slice(0, 160))); page.on('response', r => { if (r.status() >= 400) errs.push(`HTTP ${r.status()} ${r.url().replace(base, '')}`); }); return errs; };
  try {
    // ── a new player, MORNING, on a phone
    if (mine()) {
      const ctx = await browser.newContext(PHONE), page = await ctx.newPage(), errs = watch(page);
      await page.goto(`${base}/toko-move/`, { waitUntil: 'load' }); await ready(page);
      const t = await page.evaluate(() => ({ classic: !!window.__tm, v: window.__tm3.version, hero: document.querySelector('.versionHero')?.textContent || '', run: window.__tm3.run.id,
        runs: [...document.querySelectorAll('#mutRow .run[data-run]')].map(r => ({ id: r.dataset.run, open: !r.classList.contains('locked'), lit: r.classList.contains('on') })),
        goal: document.getElementById('titleGoal').textContent, play: document.getElementById('play').textContent,
        links: ['dailyLink', 'weekLink', 'liveLink'].filter(id => { const e = document.getElementById(id); return e && !e.hidden && getComputedStyle(e).display !== 'none'; }) }));
      ok(`the bare address is the card journey, not the real-time game (v${t.v})`, !t.classic && t.v === RELEASE && t.hero.includes(`v${RELEASE}`));
      ok(`it is Act 1, in Helsinki (${await page.evaluate(() => document.getElementById('titleWhen').textContent)})`, await page.evaluate(() => /^Act 1 · Helsinki · 07:00/.test(document.getElementById('titleWhen').textContent)));
      const next = await page.evaluate(() => ({ lines: [...document.querySelectorAll('#title .opensNext')].map(e => e.textContent), locks: document.querySelectorAll('#title .locked').length }));
      ok(`a new player's ladder is MORNING, open and lit, and one line on what it opens (${next.lines.join(' | ')}; ${next.locks} locked rows)`, t.runs.map(r => r.id).join() === 'easy' && t.runs[0].open && t.runs[0].lit && t.run === 'easy' && next.lines.join() === 'DAY opens when MORNING is done' && next.locks === 0);
      ok(`the goal and the button (${t.goal} · ${t.play})`, /^Three boxes before 08:15/.test(t.goal) && t.play === 'START SHIFT');
      ok(`no daily, week or LIVE before NIGHT (${t.links})`, !t.links.length);
      // the same address with a pinned shift, so the gate sees the same one
      await page.goto(`${base}/toko-move/?run=easy&seed=${seedFor('first')}`, { waitUntil: 'load' }); await ready(page);
      await page.tap('#play'); await page.waitForTimeout(250);
      const fc = await look(page);
      ok(`the shift opens on its weather (${fc.stamp})`, /CLEAR/.test(fc.stamp) && /Dry streets\./.test(fc.stamp));
      ok(`the first stop is named on its plate, with nothing pasted behind the street (${fc.plate})`, !fc.land && fc.plate === 'LASIPALATSI');
      await page.waitForSelector('#v3panel .eventOpt', { timeout: 15000 });
      // (v6.0) a first shift has nothing to pack yet: the first card is the boxes themselves
      const first = await look(page);
      const clues = await page.evaluate(() => [...document.querySelectorAll('#v3panel .evClue')].map(e => e.textContent));
      ok(`then asks which box: three, each with where it goes, what it does from the outside, its time and its money (${first.line} · ${clues.join(' / ')})`, first.kind === 'plan' && first.buttons.length === 3 && first.buttons.every(b => /^To .+min away.+you have \d+/.test(b.t.replace(/\s+/g, ' ')) && b.h >= 90) && clues.length === 3);
      ok('and the card says which step it is, and which box of how many', await page.evaluate(() => /PICK A BOX/.test(document.querySelector('#v3panel .evStep').textContent) && /BOX 1 OF 3/.test(document.querySelector('#v3panel .evStep').textContent)));
      ok(`the HUD pill: the run's clock, three empty jobs, no money yet (${first.clock} ${first.dots} ${first.eur})`, first.clock === '07:00' && first.dots === '○○◆' && first.eur === '€0');
      ok(`each box says what it pays (${first.stakes})`, first.stakes.every(x => /^€\d+/.test(x)));
      // ── sound (v3.2): the house kit's toggle on the journey, top-right, and a real mute
      const snd = await page.evaluate(() => { const r = e => e?.getBoundingClientRect(), b = r(document.getElementById('v3sound')), pill = r(document.getElementById('v3pill')), home = r(document.querySelector('.arcade-home'));
        const hit = (a, c) => !!a && !!c && a.left < c.right && c.left < a.right && a.top < c.bottom && c.top < a.bottom;
        return { w: b?.width, h: b?.height, right: b ? innerWidth - b.right : null, pressed: document.getElementById('v3sound')?.getAttribute('aria-pressed'), pill: hit(b, pill), home: hit(b, home), level: window.__tm3.audio.level() }; });
      ok(`a sound toggle, 44px, top-right, clear of the pill and the HUB button (${snd.w}×${snd.h}, ${snd.right}px from the edge)`, snd.w >= 44 && snd.h >= 44 && snd.right < 20 && !snd.pill && !snd.home && snd.pressed === 'true');
      await page.tap('#v3sound'); await page.waitForTimeout(100);
      const off = await page.evaluate(() => ({ pressed: document.getElementById('v3sound').getAttribute('aria-pressed'), kept: localStorage.getItem('tokoMoveSound'), level: window.__tm3.audio.level() }));
      await page.tap('#v3sound'); await page.waitForTimeout(100);
      const back = await page.evaluate(() => ({ pressed: document.getElementById('v3sound').getAttribute('aria-pressed'), kept: localStorage.getItem('tokoMoveSound'), level: window.__tm3.audio.level() }));
      ok(`♪ mutes at once and the choice is kept, the same key as ?classic (${off.pressed}/${off.kept}/${off.level} → ${back.pressed}/${back.kept}/${back.level})`, off.pressed === 'false' && off.kept === 'off' && off.level === 0 && back.pressed === 'true' && back.kept === 'on' && back.level > 0);
      // (v6.0) the app is the whole screen: the box drawn beside each, no strip, no corner map
      ok('it is the whole screen, each box with its picture', await page.evaluate(() => document.getElementById('v3').classList.contains('picking') && document.querySelectorAll('#v3panel .evBox .boxPic').length === 3 && document.getElementById('v3panel').getBoundingClientRect().top <= 1));
      // a box taken: the way is chosen on the map, and the map is the screen
      await page.tap('#v3panel .eventOpt[data-i="0"]');
      for (let i = 0; i < 80; i++) { const t = await look(page); if (t.kind === 'route' && !t.busy && t.buttons.length) break; await page.waitForTimeout(250); }
      await page.waitForTimeout(900); const way = await look(page);
      const map = await page.evaluate(() => { const S = window.__tm3.state(), c = window.__tm3.card(), P = document.getElementById('v3panel').getBoundingClientRect().top, at = window.__tm3.xy;
        return { on: document.getElementById('v3board').classList.contains('on'), mini: !document.getElementById('v3mini').hidden, ends: [at(S.at), at(S.job.to)], card: P, ways: c.options.map(o => o.hop.hops.at(-1).to), to: S.job.to }; });
      ok(`the way is chosen on the map: it is the screen, both ends above the card, no corner map (${way.buttons.map(b => b.t).join(' | ')})`, way.kind === 'route' && map.on && !map.mini && map.ends.every(p => p.x > 8 && p.x < 382 && p.y > 84 && p.y < map.card - 6), JSON.stringify(map));
      ok('and every way goes all the way to the door', map.ways.length > 0 && map.ways.every(id => id === map.to));
      // MORNING, played out by tapping
      const seen = await playOut(page);
      ok(`MORNING played by tapping only reaches the end (${seen.cards.length} cards)`, seen.end);
      ok(`every card keeps the grammar: three priced 44px buttons on screen, no scroll ${seen.bad.slice(0, 2).join(' | ')}`, !seen.bad.length);
      ok(`boxes, ways, people on the way and somebody at the door (${[...seen.kinds]})`, ['plan', 'route', 'story', 'door'].every(k => seen.kinds.has(k)));
      const offClock = seen.clocks.filter(([a, b]) => a !== b);
      ok(`the pill's clock is the run's clock at every card (${seen.clocks.length} read)`, !offClock.length, JSON.stringify(offClock.slice(0, 3)));
      ok(`the stop and the tram interior were both on screen (${[...seen.scenes]})`, seen.scenes.has('stop') && seen.scenes.has('tram'));
      ok(`a ride shows the in-car display (${seen.signs[0] || 'none'})`, seen.signs.length > 0 && seen.signs.every(s => /NEXT STOP|YOU GET OFF AT/.test(s)));
      { const b = await page.evaluate(() => { const s = window.__tm3.state(); return { n: s.bag.length, eur: Object.values(s.bagEur).reduce((a, x) => a + x, 0), shown: [...document.querySelectorAll('.bagRow>span')].map(e => e.textContent), fresh: document.querySelectorAll('.newThing').length }; });
        ok(`the end card says what each thing brought (${b.shown}), and what is new in the bag (${b.fresh})`, b.shown.length === b.n && b.n >= 2 && b.eur > 0 && b.fresh >= 1); }
      const hops = await page.evaluate(() => window.__tm3.boards);
      ok(`hops were played on the board (${hops} hops; counted, since a hurried tap skips each in a frame)`, hops > 0);
      const rides = await page.evaluate(() => window.__tm3.rides || 0);
      ok(`a ride is played inside the car, the corner map following it (v3.19; ${rides} rides)`, rides > 0);
      ok(`the strip names the job and where it goes (${seen.strips[0]})`, seen.strips.length && seen.strips.every(s => /→/.test(s) && /\d+:\d\d left$|late by \d+:\d\d$/.test(s)));
      ok(`every drop is stamped with what it paid, and the door says what was inside (${seen.stamps.find(s => /DELIVERED/.test(s))})`, seen.stamps.some(s => /DELIVERED/.test(s) && /\+€\d+/.test(s)) && seen.cards.some(c => c.kind === 'door' && /Inside: \S/.test(c.line)));
      const risky = seen.stakes.find(x => /(^| · )[1-9] in \d+.* · if not: .+/.test(x));
      ok(`a risky button shows its odds, and what happens if not (${risky})`, !!risky);
      ok(`a choice is followed by its reveal (${[...seen.reveals][0]})`, seen.reveals.size >= 2);
      const tr = seen.trams.find(t => t.model && /^\d+$/.test(t.chip));
      ok(`a tram ride pulls in at the stop as a model, with the line's number on its chip (${JSON.stringify(tr)})`, !!tr && ['artic', 'nr2plus', 'vario', 'nr2', 'nr1', 'museum'].includes(tr.model));
      ok(`every stop has its plate (${[...seen.plates].join(', ')})`, seen.plates.size >= 2);
      const heard = await page.evaluate(() => [...new Set(window.__tm3.audio.log.map(e => e.name))]);
      const need = ['forecast', 'deal', 'tap', 'stamp', 'end'], missing = need.filter(n => !heard.includes(n));
      ok(`the run is heard: the forecast, a card dealt, a tap, the stamp, the end (${heard.join(' ')})`, !missing.length, `missing ${missing}`);
      ok('a tram rings in, and a hop is heard on the rails or underfoot', heard.some(n => n === 'bell' || n === 'museum') && heard.some(n => n === 'ride' || n === 'walk'));
      ok('a delivery is heard as one (or as late)', heard.includes('deliver') || heard.includes('late'));
      const eur = await page.evaluate(() => document.getElementById('endStats').textContent);
      ok(`the end card says what was earned, in euros, and what you carried (${(eur.match(/earned €\d+/) || [])[0]})`, /earned €[1-9]\d*/.test(eur) && /WHAT YOU CARRIED/.test(eur) && (eur.match(/· (delivered|sold)/g) || []).length >= 3);
      const card = await page.evaluate(() => ({ t: document.getElementById('endTitle').textContent, stars: document.querySelector('.runStars')?.textContent || '', opened: [...document.querySelectorAll('.runOpened')].map(e => e.textContent), next: document.getElementById('nextRun')?.textContent || null, again: document.getElementById('again').textContent }));
      ok(`MORNING COMPLETE with stars (${card.t} ${card.stars})`, card.t === 'MORNING COMPLETE' && /^★+☆*$/.test(card.stars) && card.stars.length === 3);
      ok(`DAY opens, and NEXT goes there (${card.opened} · ${card.next})`, card.opened.includes('DAY IS OPEN') && card.next === 'NEXT · DAY');
      ok(`trying again is a new shift (${card.again})`, /MORNING AGAIN · A NEW SHIFT/.test(card.again));
      // the end card is read before NEXT is pressed: a tap in the moment after
      // a skip is swallowed on purpose (play.js), so a hurried tap can never
      // press what appeared under it
      await page.waitForTimeout(700);
      await Promise.all([page.waitForNavigation(), page.tap('#nextRun')]); await ready(page);
      const m = await page.evaluate(() => ({ run: window.__tm3.run.id, lit: document.querySelector('#mutRow .run.on')?.dataset.run, stars: document.querySelector('#mutRow .run[data-run="easy"] .runS')?.textContent || '', url: location.search }));
      ok(`NEXT opens DAY on the journey, lit, MORNING wearing its stars (${m.run} ${m.url} ${m.stars})`, m.run === 'medium' && m.lit === 'medium' && /★/.test(m.stars) && !/classic/.test(m.url));
      ok('no page or network errors (MORNING)', !errs.length, errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
    // ── AFTERNOON halts a line
    if (mine()) {
      const ctx = await browser.newContext(PHONE); await seedRuns(ctx, { easy: { done: true, plays: 1 }, medium: { done: true, plays: 1 } });
      const page = await ctx.newPage(), errs = watch(page);
      await page.goto(`${base}/toko-move/?run=hard&seed=${seedFor('halt')}`, { waitUntil: 'load' }); await ready(page);
      ok('after DAY, AFTERNOON is open', await page.evaluate(() => window.__tm3.run.id === 'hard'));
      await begin(page);
      let halt = null;
      await playOut(page, { maxSteps: 600, onCard: async s => { if (s.kind === 'halt' && !halt) { await page.waitForTimeout(1100); halt = await look(page); } }, pick: s => 0 }).catch(() => {});
      ok(`the halt is a card that names the line, and the stop's tram pulses (${halt?.line})`, !!halt && /is halted/.test(halt.line) && halt.halt && halt.scene === 'stop' && halt.tram && /^\d+$/.test(halt.tram.chip));
      const hw = await page.evaluate(() => window.__tm3.state().weather);
      ok(`AFTERNOON's shift is snow or rain, and it falls on the stop (${hw})`, ['snow', 'rain'].includes(hw) && (halt?.wx || '').includes(`${hw} on`));
      const beds = await page.evaluate(() => window.__tm3.audio.log.filter(e => /^bed:/.test(e.name)).map(e => e.name));
      ok(`and it is heard: a ${hw} bed under the stop, quiet inside the car (${beds.slice(0, 4).join(' ')})`, beds.includes(`bed:${hw}`) && beds.includes('bed:none'));
      ok(`and the ways out are priced, a taxi the special third (${halt?.buttons.map(b => b.t).join(' / ')})`, !!halt && halt.buttons.length === 3 && /Find another way/.test(halt.buttons[0].t) && /Wait it out/.test(halt.buttons[1].t) && /Taxi to /.test(halt.buttons[2].t));
      ok('no page or network errors (HARD)', !errs.length, errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
    // ── NIGHT: 23:00, the night car
    if (mine()) {
      const ctx = await browser.newContext(PHONE); await seedRuns(ctx, { easy: { done: true, plays: 1 }, medium: { done: true, plays: 1 }, hard: { done: true, plays: 1 } });
      const page = await ctx.newPage(), errs = watch(page);
      await page.goto(`${base}/toko-move/?run=night&seed=${seedFor('ghost')}`, { waitUntil: 'load' }); await ready(page);
      const t = await page.evaluate(() => ({ when: document.getElementById('titleWhen').textContent, goal: document.getElementById('titleGoal').textContent }));
      ok(`NIGHT on the title: 23:00, five boxes before 01:00 (${t.when} · ${t.goal})`, /23:00/.test(t.when) && /^Five boxes before 01:00/.test(t.goal));
      await begin(page);
      let ghost = null;
      const seen = await playOut(page, { maxSteps: 300, onCard: async s => { if (/no number/.test(s.line) && !ghost) { await page.waitForTimeout(1200); ghost = await look(page); } },
        pick: s => { if (s.kind !== 'route') return 0; const i = s.buttons.findIndex(b => !/^Walk/.test(b.t)); return i < 0 ? 0 : i; } });
      ok(`the tram with no number pulls in: the museum tram, no number on it, glowing (${JSON.stringify(ghost?.tram)})`, ghost?.tram?.model === 'museum' && ghost.tram.chip === '' && ghost.tram.glow);
      const c = seen.cards[0];
      ok(`the night stage: the pill reads after eleven, five jobs (${c?.clock} ${c?.dots})`, !!c && /^23:/.test(c.clock) && c.dots === '○○○○◆' && c.night);
      const nt = await topRow(page);
      ok(`the night's wider pill clears the HUB button and ♪ (${nt.left}–${nt.right}px ${nt.t || 'centred'})`, nt.hasHome && !nt.home && !nt.snd);
      ok(`a ride at night is the night car (${[...seen.scenes]})`, seen.scenes.has('night') && !seen.scenes.has('tram') && !seen.scenes.has('metro'));
      ok(`and the night shift keeps its stops: the sunny moments are day pictures (${[...seen.scenes].filter(x => x.startsWith('m-') && !x.startsWith('m-at-night-')).join(', ') || 'none'})`, ![...seen.scenes].some(x => x.startsWith('m-') && !x.startsWith('m-at-night-')));
      ok('the night hums under the city', await page.evaluate(() => window.__tm3.audio.log.some(e => e.name === 'bed:night')));
      ok('no page or network errors (NIGHT)', !errs.length, errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
    // ── the old trams from inside (v3.3): an MORNING that rides the museum tram and an old Nr (seeds.mjs finds it)
    // (&written: the shift as v3.21 dealt it, so the trams it rides are the ones named)
    if (mine()) {
      const ctx = await browser.newContext(PHONE), page = await ctx.newPage(), errs = watch(page);
      await page.goto(`${base}/toko-move/?run=easy&seed=${seedFor('oldTrams')}&written`, { waitUntil: 'load' }); await ready(page);
      // every car the frame ever holds, written down as it is drawn: a hurried ride can come and go between two looks
      await page.evaluate(() => { window.__cars = new Set(); new MutationObserver(() => { for (const e of document.querySelectorAll('#v3frame .L')) { const m = getComputedStyle(e).backgroundImage.match(/(02-car(?:-[a-z]+)?)\.webp/); if (m) window.__cars.add(m[1]); } }).observe(document.getElementById('v3frame'), { childList: true, subtree: true, attributes: true }); });
      await begin(page);
      const seen = await playOut(page, { maxSteps: 260 }); for (const c of await page.evaluate(() => [...window.__cars])) seen.cars.add(c);
      // the in-car sign names the model too, but a hurried tap skips it in a frame; the tram at the stop stays
      const models = [...new Set(seen.trams.map(t => t.model))];
      ok(`the museum tram is wood and brass inside (${[...seen.cars].join(' ')} · at the stop: ${models.join(', ')})`, seen.cars.has('02-car-museum') && models.includes('museum'));
      ok('and an Nr II is its 1970s self inside', seen.cars.has('02-car-old'));
      ok('every interior layer it asked for was there (no 404s)', !errs.length, errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
    // ── more interiors (v3.11): the metro by day, the rush car, and the weather in the window.
    // DAY 1162 is a rainy day that rides the metro and is dealt the crush aboard it;
    // DAY 1027 rides a tram in the rain and is dealt the crush there. (&written since
    // v3.22: the written deck only, so these seeds deal the cards they always did)
    if (mine()) for (const [seed, car] of [[1162, 'metro'], [1027, 'tram']]) {
      const ctx = await browser.newContext(PHONE); await seedRuns(ctx, { easy: { done: true } });
      const page = await ctx.newPage(), errs = watch(page);
      await page.goto(`${base}/toko-move/?run=medium&seed=${seed}&written`, { waitUntil: 'load' }); await ready(page);
      await begin(page);
      // the card is up a beat before the car behind it fills (the scene cross-fades in .2 s): look once it has
      let crush = 'never dealt';
      const seen = await playOut(page, { maxSteps: 70, onCard: async c => { if (c.card === 'crush') { await page.waitForTimeout(500); crush = (await look(page)).layers.join(' '); } } }), L = seen.layers;
      if (car === 'metro') {
        ok(`a metro ride by day is the metro car, a tunnel for its window (${[...L].filter(l => l.startsWith('metro')).join(' ')})`, L.has('metro/02-car') && L.has('metro/01-outside-tile'));
        ok('and a tunnel has no rain in it', ![...L].some(l => /^metro\/01-outside-tile-/.test(l)));
      } else ok(`a rainy day rains in the tram's window too (${[...L].filter(l => l.includes('outside')).join(' ')})`, L.has('tram/01-outside-tile-rain') && !L.has('tram/01-outside-tile'));
      ok(`the crush card fills the ${car} (${crush})`, crush.includes(`${car}/03-people-rush`) && crush.includes(`${car}/04-courier-rush`));
      ok(`no page or network errors (${car} interiors)`, !errs.length, errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
    // ── the moments (v3.12, the owner's approved art, PR #632): a clear MORNING day (seeds.mjs)
    // takes jobs, boards trams, delivers, and boards the metro at Kalasatama, each
    // beat with its picture (&written: the shift as v3.21 dealt it, so the route
    // these pictures are on is the one named)
    if (mine()) {
      const M = await import(require('url').pathToFileURL(require('path').join(__dirname, '../js/moments.js')).href);
      const PL = await import(require('url').pathToFileURL(require('path').join(__dirname, '../js/places.js')).href);   // (v6.6) and the places
      const ctx = await browser.newContext(PHONE), page = await ctx.newPage(), errs = watch(page);
      await page.goto(`${base}/toko-move/?run=easy&seed=${seedFor('moments')}&written`, { waitUntil: 'load' }); await ready(page);
      await begin(page);
      const seen = await playOut(page, { maxSteps: 400 }), ms = [...seen.scenes].filter(x => x.startsWith('m-')).map(x => x.slice(2));
      const among = pool => ms.some(m => pool.includes(m)), hand = [...Object.values(M.HANDOFF_AT).flat()];
      ok(`a run on a clear day is told in the new pictures: ${ms.length} of them (${ms.join(', ')})`, ms.length >= 4 && ms.every(m => PL.PLACE_SCENES[`m-${m}`] || M.MOMENTS[m]?.fmts.includes('916')));
      ok('a job taken is handed over (a kiosk, a bench, or a place of its own)', among([...M.PICKUP, ...hand]));
      ok('a delivery is at a door, with a cyclist, at the bench or at a place of its own', among([...M.DELIVERY, ...hand]));
      ok('a tram boarded is a tram stop', among(M.BOARD_TRAM));
      ok('the metro boarded at Kalasatama stands at its open-air platform', among(M.BOARD_METRO_KALASATAMA));
      ok(`and the run still ends (${seen.cards.length} cards)`, seen.end);
      ok('no page or network errors (moments)', !errs.length, errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
    // ── a card's own scene, and a choice's consequence (v3.13): MORNING 1152 deals the
    // tourist and her map, then the lady at the crossing (walked across), then the
    // seat she saved
    if (mine()) {
      const ctx = await browser.newContext(PHONE), page = await ctx.newPage(), errs = watch(page);
      await page.goto(`${base}/toko-move/?run=easy&seed=1152&written`, { waitUntil: 'load' }); await ready(page);
      await begin(page);
      const seen = await playOut(page, { maxSteps: 400 }), ms = [...seen.scenes].filter(x => x.startsWith('m-')).map(x => x.slice(2));
      ok(`the tourist's card is played in front of her and her map (${ms.join(', ')})`, ms.includes('tourist'));
      ok('walking the lady across is the crossing', ms.includes('crossing'));
      ok('and the seat she saved you is her callback\'s scene', ms.includes('saved-seat'));
      ok('no page or network errors (card scenes)', !errs.length, errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
    // ── missions (v3.14): the title lists them (the first open after MORNING), and LOST AND
    // FOUND plays through: the wallet handed in at the kiosk, a perk drafted between jobs,
    // the owner aboard, the end card with the build
    if (mine()) {
      const ctx = await browser.newContext(PHONE); await seedRuns(ctx, { easy: { done: true, stars: 2, plays: 1 } });
      const page = await ctx.newPage(), errs = watch(page);
      await page.goto(`${base}/toko-move/`, { waitUntil: 'load' }); await ready(page);
      const list = await page.evaluate(() => [...document.querySelectorAll('[data-mission]')].map(e => `${e.dataset.mission}:${e.tagName === 'A' ? 'open' : 'locked'}`));
      ok(`the title lists the missions, the first open after MORNING (${list.join(' ')})`, list[0] === 'aino:open' && list.slice(1).every(x => x.endsWith('locked')) && list.length >= 4);
      // v3.17: the missions on the map — a pin where each starts, and a tap on the open one plays it
      await page.tap('#moreBtn');   // v4.1: the missions are behind MORE
      await page.waitForFunction(() => document.getElementById('missionMap')?.dataset.pins, null, { timeout: 15000 });
      const pins = (await page.evaluate(() => document.getElementById('missionMap').dataset.pins)).split(' ').map(x => { const [id, state, px, py] = x.split(':'); return { id, state, x: +px, y: +py }; });
      ok(`the map pins every mission where it starts, AINO'S MORNING open (${pins.map(p => p.id + ':' + p.state).join(' ')})`, pins.length === list.length && pins.find(p => p.id === 'aino')?.state === 'open' && pins.filter(p => p.state === 'locked').length === list.length - 1);
      await page.$eval('#missionMap', e => e.scrollIntoView({ block: 'start' })); await page.waitForTimeout(200);
      const box = await (await page.$('#missionMap')).boundingBox(), aino = pins.find(p => p.id === 'aino');
      await page.touchscreen.tap(box.x + aino.x, box.y + aino.y); await page.waitForURL(/mission=aino/, { timeout: 5000 }).catch(() => {});
      ok(`a tap on the open pin plays it (${page.url().replace(base, '')})`, /\?mission=aino/.test(page.url()));
      await page.goto(`${base}/toko-move/?mission=wallet&seed=11`, { waitUntil: 'load' }); await ready(page);
      const t = await page.evaluate(() => ({ when: document.getElementById('titleWhen').textContent, play: document.getElementById('play').textContent }));
      ok(`?mission=wallet is the errand (${t.when} · ${t.play})`, /LOST AND FOUND/.test(t.when) && t.play === 'START THE ERRAND');
      await begin(page);
      let perkCard = null;
      const seen = await playOut(page, { maxSteps: 400, onCard: async c => { if (c.kind === 'perk' && !perkCard) perkCard = c.buttons.map(b => b.t).join(' | '); } });
      const ms = [...seen.scenes].filter(x => x.startsWith('m-')).map(x => x.slice(2)), res = await page.evaluate(() => window.__tm3.result);
      ok(`the wallet is handed in at the kiosk, in its picture (${ms.join(', ')})`, ms.includes('wallet'));
      ok(`between jobs a perk is drafted from two, or the cash (${perkCard})`, !!perkCard && perkCard.split(' | ').length === 3 && /Keep the cash/.test(perkCard));
      ok(`and the errand ends on its card, with the build (${JSON.stringify(res)})`, seen.end && res?.mode === 'mission' && res.perks.length >= 1);
      ok('no page or network errors (missions)', !errs.length, errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
    // v3.15: a fork in EAST OF THE BRIDGE (two errands, one card), and THE LAST TRAM at night
    if (mine()) {
      const ctx = await browser.newContext(PHONE), page = await ctx.newPage(), errs = watch(page);
      await page.goto(`${base}/toko-move/?mission=east&seed=4`, { waitUntil: 'load' }); await ready(page);
      await begin(page);
      let fork = null;
      const seen = await playOut(page, { maxSteps: 400, onCard: async c => { if (!fork && /Two errands/.test(c.line)) fork = c.buttons.map(b => b.t.replace(/\+\d+:\d\d.*/, '').trim()); } });
      ok(`a fork is two errands and a coin on one card (${fork?.join(' / ')})`, fork?.length === 3 && fork.slice(0, 2).every(b => /→/.test(b)) && /Toss a coin/.test(fork[2]));
      ok('and the errand goes on to its end', seen.end);
      await page.goto(`${base}/toko-move/?mission=lasttram&seed=2`, { waitUntil: 'load' }); await ready(page);
      await begin(page);
      const night = await playOut(page, { maxSteps: 400 });
      ok(`THE LAST TRAM is the night shift: the night car, no sunny moments (${[...night.scenes].join(', ')})`, night.end && night.scenes.has('night') && ![...night.scenes].some(x => x.startsWith('m-') && !x.startsWith('m-at-night-')) && night.clocks.some(([c]) => /^23:/.test(c)));
      ok('no page or network errors (fork, night)', !errs.length, errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
    // v3.16: the march on Mannerheimintie: a DAY shift (seeds.mjs) where it holds the 4 by the Parliament House
    if (mine()) {
      const ctx = await browser.newContext(PHONE); await seedRuns(ctx, { easy: { done: true, stars: 2, plays: 1 } });
      const page = await ctx.newPage(), errs = watch(page);
      await page.goto(`${base}/toko-move/?run=medium&seed=${seedFor('march')}`, { waitUntil: 'load' }); await ready(page);
      await begin(page);
      let march = null;
      const seen = await playOut(page, { maxSteps: 400, onCard: async c => { if (!march && c.kind === 'halt') march = { line: c.line, scene: c.scene }; } });
      ok(`the march holds a Mannerheimintie line, drawn from above (${JSON.stringify(march)})`, /^A march on Mannerheimintie, by the Parliament House\. The (1|2|4|10) is halted\.$/.test(march?.line || '') && march.scene === 'm-demonstration');
      ok('and the shift goes on round it to its end', seen.end);
      ok('no page or network errors (the march)', !errs.length, errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
    // v3.17: today's errand — one mission a day, the same for everyone, its first finish stands
    if (mine()) {
      const ctx = await browser.newContext(PHONE); await seedRuns(ctx, { easy: { done: true, stars: 2, plays: 1 } });
      const page = await ctx.newPage(), errs = watch(page);
      await page.goto(`${base}/toko-move/`, { waitUntil: 'load' }); await ready(page);
      const link = await page.evaluate(() => { const a = document.getElementById('errandLink'); return a ? { t: a.textContent, h: a.getAttribute('href') } : null; });
      ok(`the missions offer today's errand (${link?.t})`, !!link && /^TODAY'S ERRAND · /.test(link.t) && link.h === '?errand');
      await page.goto(`${base}/toko-move/?errand&date=2026-11-08`, { waitUntil: 'load' }); await ready(page);
      const t = await page.evaluate(() => ({ when: document.getElementById('titleWhen').textContent, goal: document.getElementById('titleGoal').textContent, play: document.getElementById('play').textContent }));
      ok(`?errand is the day's mission (${t.when})`, /^Errand \d+ · 8 Nov · THE LAST TRAM$/.test(t.when) && /same errand for everyone/.test(t.goal) && t.play === 'START THE ERRAND');
      await begin(page);
      const seen = await playOut(page, { maxSteps: 400 }), res = await page.evaluate(() => window.__tm3.result);
      ok(`it ends on the errand's card, its line to send, and it stands (${JSON.stringify(res)})`, seen.end && res?.mode === 'errand' && res.first === true && /^Toko Move · Errand \d+ · 8 Nov\nTHE LAST TRAM [🟩🟨🟥⬛]{3} · €\d+/u.test(res.text));
      await page.goto(`${base}/toko-move/?errand&date=2026-11-08`, { waitUntil: 'load' }); await ready(page);
      ok('the title then shows what stands for the day', await page.evaluate(() => /TODAY'S STANDS/.test(document.getElementById('mutRow').textContent)));
      ok('no page or network errors (the errand)', !errs.length, errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
    // v3.20: the two machines, read as one (__tm3.machine(), body[data-ui], body[data-state]), and a
    // shift played from the keyboard alone: 1, 2, 3 answer whatever card is waiting
    if (mine()) {
      const ctx = await browser.newContext(PHONE), page = await ctx.newPage(), errs = watch(page);
      await page.goto(`${base}/toko-move/?run=easy&seed=1009`, { waitUntil: 'load' }); await ready(page);
      const t = await page.evaluate(() => [document.body.dataset.ui, window.__tm3.machine().ui]);
      ok(`the title is a state of the screen (${t})`, t[0] === 'title' && t[1] === 'title');
      await begin(page); await page.waitForTimeout(500);
      const m0 = await page.evaluate(() => ({ ...window.__tm3.machine(), body: [document.body.dataset.ui, document.body.dataset.state] }));
      ok(`the first card is the run's plan state, waiting, with where it may go (${m0.state} · ${m0.ui} → ${m0.next.join(' ')})`, m0.state === 'plan' && m0.ui === 'card' && m0.body.join() === 'card,plan' && m0.next.includes('route') && m0.options.length === 3 && !m0.problems.length);
      const seen = new Set(), problems = [];
      for (let i = 0; i < 400; i++) { const m = await page.evaluate(() => window.__tm3.machine()); seen.add(`${m.ui}:${m.state}`); problems.push(...m.problems); if (m.ui === 'end') break;
        if (m.ui === 'card') { await page.keyboard.press(String(1 + (i % 3))); await page.waitForTimeout(140); } else await page.waitForTimeout(220); }
      const uis = new Set([...seen].map(x => x.split(':')[0]));
      ok(`a shift is played from the keyboard alone, 1·2·3, to its end card (${[...seen].join(' ')})`, uis.has('card') && uis.has('moving') && uis.has('end') && await page.evaluate(() => !document.getElementById('end').hidden));
      ok('and nothing the machine checks breaks on the way', !problems.length, problems.slice(0, 3).join(' | '));
      ok('no page or network errors (the machines)', !errs.length, errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
    // v3.21: the play log — a shift played is written down on this device, one left mid-way is a QUIT
    // with the state it was left in, and the title offers the readout to copy back
    if (mine()) {
      const ctx = await browser.newContext(PHONE), page = await ctx.newPage(), errs = watch(page);
      await page.goto(`${base}/toko-move/?run=easy&seed=1009`, { waitUntil: 'load' }); await ready(page);
      ok('a new device has no play log on its title', await page.evaluate(() => !document.getElementById('playsBtn')));
      await begin(page);
      await playOut(page, { maxSteps: 400, pick: s => s.buttons.length > 2 ? 2 : 0 });
      const one = await page.evaluate(() => window.__tm3.plays());
      ok(`a shift played is written down: its choices, how long each took, the third taken (${one.picks} choices, third ${one.third.taken}/${one.third.offered})`, one.ended === 1 && one.picks > 5 && one.third.taken > 0 && Object.values(one.states).some(v => v.medianMs > 0));
      await page.goto(`${base}/toko-move/?run=easy&seed=1009`, { waitUntil: 'load' }); await ready(page);
      await begin(page); await page.waitForTimeout(500);
      await page.goto(`${base}/toko-move/?run=easy&seed=1009`, { waitUntil: 'load' }); await ready(page);
      const two = await page.evaluate(() => window.__tm3.plays());
      ok(`a shift left mid-way is a QUIT, with the state it was left in (${JSON.stringify(two.quitAt)})`, two.ended === 2 && two.quits === 1 && two.quitAt.plan === 1);
      const t = await page.evaluate(() => { document.getElementById('playsBtn').click(); return { b: document.getElementById('playsBtn').textContent, box: !document.getElementById('playsBox').hidden, txt: document.querySelector('.playsText').textContent }; });
      ok(`the title offers the readout to copy back (${t.b}: ${t.txt.split('\n')[0]})`, t.b === 'YOUR PLAY LOG · 2' && t.box && /^Toko Move play log · v[\d.]+ · 2 shifts \(1 left early\)/.test(t.txt) && /Third option taken/.test(t.txt));
      ok('no page or network errors (the play log)', !errs.length, errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
    // ── story arcs (v3.4, ACT1.md §10): a second run meets the app's story, and the city remembers
    if (mine()) {
      const ctx = await browser.newContext(PHONE); await seedRuns(ctx, { easy: { done: true, stars: 2, plays: 1 } });
      const page = await ctx.newPage(), errs = watch(page);
      await page.goto(`${base}/toko-move/?run=easy&seed=1002`, { waitUntil: 'load' }); await ready(page);
      const before = await page.evaluate(() => localStorage.getItem('tokoMoveMemory'));
      await page.tap('#play'); await page.waitForSelector('#v3panel .eventOpt', { timeout: 15000 }); await page.waitForTimeout(450);
      // v5.0: the bag is packed first, with the last job over it; then the job
      const pack = await page.evaluate(() => ({ why: window.__tm3.card().why, last: document.querySelector('#v3panel .lastJob')?.textContent || '', rule: document.querySelector('#v3panel .bossRule')?.textContent || '', things: document.querySelectorAll('#v3panel .evThing svg').length, chosen: window.__tm3.card().options[0].thing, dots: document.getElementById('v3dots').textContent }));
      ok(`the shift opens on what goes in the bag: three things, and the last job with its rule (${pack.last} · ${pack.rule} · ${pack.dots})`, pack.why === 'pack' && pack.things === 3 && /^THE LAST BOX/.test(pack.rule) && pack.rule.length > 8 && pack.dots === '○○◆');
      await page.tap('#v3panel .eventOpt[data-i="0"]'); await page.waitForFunction(() => window.__tm3.card()?.kind === 'plan' && !window.__tm3.busy() && document.querySelector('#v3panel .eventOpt:not([disabled])'), null, { timeout: 15000 });
      const held = await page.evaluate(() => { const b = document.getElementById('v3bag').getBoundingClientRect(), p = document.getElementById('v3panel').getBoundingClientRect(); return { ids: [...document.querySelectorAll('#v3bag .bt')].map(e => e.dataset.thing), gap: p.top - b.bottom, seen: b.width > 30 }; });
      ok(`and the thing stands on the card's edge, in sight (${held.ids}, ${Math.round(held.gap)} px)`, held.ids.join() === pack.chosen && held.seen && held.gap >= 0 && held.gap < 30);
      let met = null;
      const seen = await playOut(page, { onCard: async c => { if (!met && /Don't shake the blue one\.|Letters today\.|by hand\. She asked|one for the east/.test(c.line)) met = c; } });
      const kept = await page.evaluate(() => JSON.parse(localStorage.getItem('tokoMoveMemory') || '{}'));
      ok(`a second run opens with the app’s own story, a card like any other (${met?.line})`, !!met && met.kind === 'story' && met.buttons.length === 3);
      ok(`and the city remembers it after the run (${before} → ${JSON.stringify(kept)})`, seen.end && !before && kept.dispatch === 1);
      ok('no page or network errors (arcs)', !errs.length, errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
    // ── the rival and the sealed parcel (v3.5, ACT1.md §11): a fourth run of DAY
    if (mine()) {
      const ctx = await browser.newContext(PHONE); await seedRuns(ctx, { easy: { done: true, stars: 2, plays: 2 }, medium: { plays: 1 } });
      const page = await ctx.newPage(), errs = watch(page);
      await page.goto(`${base}/toko-move/?run=medium&seed=1002`, { waitUntil: 'load' }); await ready(page);
      await begin(page);
      const seen = await playOut(page, { pick: s => s.kind === 'plan' ? 2 : 0 });   // (v6.0) they are the third box
      const plan = re => { for (const c of seen.cards) if (c.kind === 'plan') { const i = c.buttons.findIndex(b => re.test(b.t)); if (i >= 0) return { line: c.buttons[i].t, stakes: c.stakes[i] }; } return null; }, sealed = plan(/A box with no address/), race = plan(/Race her to /);
      ok(`a fourth run deals a sealed parcel, and its stop is hidden on the strip (${sealed?.line} · ${seen.strips.find(x => /RIDE THE/.test(x)) || 'no RIDE THE strip'})`, !!sealed && seen.strips.some(x => /RIDE THE \S+/.test(x)));
      ok(`DAY deals a race, her time on the button (${race?.line})`, !!race && /beat \d\d:\d\d/.test(race.line || ''));
      const note = await page.evaluate(() => JSON.parse(localStorage.getItem('tokoMoveNotebook') || '[]'));
      ok(`the race is settled on the stamp, and the sealed drop writes the notebook (${note[0]})`, seen.stamps.some(x => /You beat the other courier|The other courier got there first/.test(x)) && note.length >= 1 && seen.stamps.some(x => x.includes(note[0].split(' · ').slice(1).join(' · '))));
      ok('no page or network errors (rival, sealed)', !errs.length, errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
    // ── the daily and the week on the journey (v3.6, ACT1.md §12)
    if (mine()) {
      const ctx = await browser.newContext(PHONE), page = await ctx.newPage(), errs = watch(page);
      await page.goto(`${base}/toko-move/?daily&date=2026-11-04`, { waitUntil: 'load' }); await ready(page);
      const t = await page.evaluate(() => ({ mode: window.__tm3.mode, when: document.getElementById('titleWhen').textContent, goal: document.getElementById('titleGoal').textContent, classic: !!window.__tm }));
      ok(`?daily is the journey now: today's shift for everyone (${t.when} · ${t.goal.slice(0, 40)})`, t.mode === 'daily' && !t.classic && /^Daily \d+ · 4 Nov/.test(t.when) && /same shift for everyone/.test(t.goal));
      await begin(page);
      const seen = await playOut(page);
      const end = await page.evaluate(() => ({ title: document.getElementById('endTitle').textContent, stats: document.getElementById('endStats').textContent, rec: JSON.parse(localStorage.getItem('tokoMoveDaily') || '{}')['2026-11-04'], share: document.getElementById('shareText')?.textContent || '' }));
      ok(`the daily ends on its grid, stands as the day's result, and has a line to send (${end.share.split('\n').slice(0, 2).join(' / ')})`, seen.end && /^DAILY \d+/.test(end.title) && /day's result/.test(end.stats) && !!end.rec && /^Toko Move · Daily \d+ · 4 Nov\n[🟩🟨⬛]+ · €\d+/.test(end.share));
      // a second finish the same day is practice: the first stands
      await page.goto(`${base}/toko-move/?daily&date=2026-11-04`, { waitUntil: 'load' }); await ready(page);
      const stands = await page.evaluate(() => document.getElementById('mutRow').textContent);
      ok(`and the title says what stands (${stands.slice(0, 40)})`, /TODAY'S STANDS/.test(stands) && /practice/.test(stands));
      // the week: seeded at Friday with four days banked, Friday decides the rent
      await page.evaluate(() => { const days = ['none', 'none', 'match', 'market', 'helsinki']; const sh = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY'].map((name, i) => ({ name, day: days[i], score: 1000, euros: 100, results: ['ok', 'ok', 'ok', 'ok'], drops: 0, tips: 0, left: false, trail: [] }));
        localStorage.setItem('tokoMoveWeek4', JSON.stringify({ seed: 4242, day: 4, days, shifts: sh, started: null, live: null, kit: [], nights: {}, rent: 1800, bag: ['ticket', 'socks'] })); });
      await page.goto(`${base}/toko-move/?week`, { waitUntil: 'load' }); await ready(page);
      const wt = await page.evaluate(() => ({ mode: window.__tm3.mode, when: document.getElementById('titleWhen').textContent, goal: document.getElementById('titleGoal').textContent, strip: document.querySelector('.weekStrip')?.textContent || '' }));
      ok(`?week is the journey now: Friday, €400 banked of the bag's own rent (${wt.when} · ${wt.goal})`, wt.mode === 'week' && /^Week 4242 · FRIDAY/.test(wt.when) && /€400 of the €1800 rent/.test(wt.goal) && /MON€100/.test(wt.strip));
      await begin(page);
      const held = await page.evaluate(() => window.__tm3.state().bag);
      ok(`(v6.19) and last night's bag is still in the bag (${held.join(', ')})`, held.includes('ticket') && held.includes('socks'));
      const wk = await playOut(page);
      const fri = await page.evaluate(() => ({ stats: document.getElementById('endStats').textContent, again: document.getElementById('again').textContent, w: JSON.parse(localStorage.getItem('tokoMoveWeek4') || 'null'), classic: localStorage.getItem('tokoMoveWeek') }));
      ok(`Friday closes the week on the rent (${(fri.stats.match(/RENT PAID[^·]*· €\d+ over|SHORT €\d+ ON THE RENT/) || [])[0]} · ${fri.again})`, wk.end && /RENT PAID|SHORT/.test(fri.stats) && fri.w?.day === 5 && fri.again === 'A NEW WEEK');
      ok('and a ?classic week is never touched', fri.classic === null);
      ok('no page or network errors (daily, week)', !errs.length, errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
    // ── a 320px phone: the pill still clears both corners, scaled if it must be
    if (mine()) {
      const ctx = await browser.newContext({ ...PHONE, viewport: { width: 320, height: 640 } }); await seedRuns(ctx, { easy: { done: true }, medium: { done: true }, hard: { done: true } });
      const page = await ctx.newPage(), errs = watch(page);
      await page.goto(`${base}/toko-move/?run=night&seed=60`, { waitUntil: 'load' }); await ready(page);
      await begin(page); await page.waitForTimeout(400);
      const t = await topRow(page), scale = Number((t.t.match(/scale\(([\d.]+)\)/) || [])[1] || 1);
      ok(`on a 320px phone the night pill clears the HUB button and ♪ (${t.left}–${t.right}px, ×${scale})`, t.hasHome && !t.home && !t.snd && scale >= 0.6);
      ok('no page or network errors (320px)', !errs.length, errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
    // ── the title says what the game is, on every size (v3.31): the pitch and the goal stand above START
    // unscrolled, START is on the first screen, and the credits are at the card's foot, whole and legible
    await Promise.all([[390, 844], [320, 568], [844, 390], [1280, 720]].flatMap(([w, h]) => ['new', 'easy'].map(async who => {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 1000, isMobile: w < 1000, locale: 'en-US' }); if (who === 'easy') await seedRuns(ctx, { easy: { done: true, stars: 1, best: 40, plays: 1 } });
      const page = await ctx.newPage(); await page.goto(`${base}/toko-move/`, { waitUntil: 'load' }); await ready(page); await page.waitForTimeout(500);
      const t = await page.evaluate(() => {
        const card = document.querySelector('#title .card'), r = e => e.getBoundingClientRect(), c = r(card), seen = e => { const q = r(e), x = q.left + 6; return q.height > 0 && q.top >= c.top && q.bottom <= Math.min(c.bottom, innerHeight) && [q.top + 2, q.bottom - 2].every(y => e.contains(document.elementFromPoint(x, y))); };
        const pitch = document.querySelector('#title .cardBody p'), goal = document.getElementById('titleGoal'), p = r(document.getElementById('play')), cr = document.getElementById('credits');
        const out = { pitch: seen(pitch) && /^Mystery boxes, all over Helsinki/.test(pitch.textContent), goal: seen(goal), start: p.top >= 0 && p.bottom <= Math.min(c.bottom, innerHeight), locks: document.querySelectorAll('#title .locked').length };
        card.scrollTop = 1e6; const cs = getComputedStyle(cr);
        return { ...out, credits: seen(cr) && /HSL/.test(cr.textContent) && /© OpenStreetMap contributors, ODbL 1\.0/.test(cr.textContent) && /City of Helsinki/.test(cr.textContent), size: parseFloat(cs.fontSize), solid: cs.opacity === '1' }; });
      ok(`${w}×${h}, ${who === 'new' ? 'a new player' : 'after MORNING'}: the pitch, the goal and START on the first screen, the credits at the foot`, t.pitch && t.goal && t.start && t.credits && t.size >= 11 && t.solid && (who === 'new' ? !t.locks : t.locks >= 2), JSON.stringify(t));
      await ctx.close(); })));
    // ── a route card with a drop you cannot make (v3.31): a MORNING with one (seeds.mjs), answered last every time, on a small
    // phone and sideways; every card's numbers are held by playOut, and here the late words must turn up
    if (mine()) for (const [name, view] of [['320px', { ...PHONE, viewport: { width: 320, height: 568 } }], ['sideways', SIDEWAYS]]) {
      const ctx = await browser.newContext(view), page = await ctx.newPage(), errs = watch(page);
      await page.goto(`${base}/toko-move/?run=easy&seed=${seedFor('lateWay')}`, { waitUntil: 'load' }); await ready(page);
      await begin(page);
      const seen = await playOut(page, { maxSteps: 400, pick: s => s.buttons.length - 1 });
      ok(`${name}: ${seen.ways} route buttons say the way to the drop, ${seen.lates} of them late, and the card still fits ${seen.bad.slice(0, 2).join(' | ')}`, seen.ways >= 6 && seen.lates >= 1 && !seen.bad.length);
      ok(`no page or network errors (honest numbers, ${name})`, !errs.length, errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
    // ── in Finnish
    if (mine()) {
      const ctx = await browser.newContext(PHONE), page = await ctx.newPage(), errs = watch(page);
      await page.goto(`${base}/toko-move/?run=easy&seed=1185&lang=fi`, { waitUntil: 'load' }); await ready(page);
      const t = await page.evaluate(() => ({ play: document.getElementById('play').textContent, body: document.querySelector('#title .cardBody p').textContent, goal: document.getElementById('titleGoal').textContent }));
      ok(`the title in Finnish (${t.play} · ${t.goal})`, t.play === 'ALOITA VUORO' && /^Yllätyslaatikoita ympäri Helsinkiä/.test(t.body) && /^Kolme laatikkoa ennen kello 8\.15/.test(t.goal));
      await begin(page);
      const seen = await playOut(page, { maxSteps: 400 });
      const words = seen.cards.map(c => c.line + ' ' + c.buttons.map(b => b.t).join(' ')).join(' | ');
      const misses = await page.evaluate(() => [...(window.__tmLang?.misses || [])]);
      ok(`a whole MORNING run in Finnish reaches the end (${seen.cards.length} cards)`, seen.end);
      ok(`the sign in the car says what comes after the next stop in Finnish (${seen.signs.find(x => /sitten/.test(x)) || 'none'})`, !seen.signs.some(x => /then /.test(x)));
      const how = await page.evaluate(() => document.getElementById('endStats').textContent);
      ok('the end card says its parcels were delivered, not that they delivered', /toimitettu/.test(how) && !/toimitti/.test(how));
      ok(`the cards speak Finnish (${seen.cards.slice(0, 3).map(c => c.line).join(' | ')})`, /laatikko/.test(words) && /→/.test(words) && !/\b(box|Walk to|min away|to spare)/.test(words));
      ok(`nothing the journey says is missing from the table (${misses.slice(0, 4).join(' | ')})`, !misses.length);
      ok('no page or network errors (Finnish)', !errs.length, errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
    // ── sideways: START on screen, the card beside the scene
    if (mine()) {
      const ctx = await browser.newContext(SIDEWAYS), page = await ctx.newPage(), errs = watch(page);
      await page.goto(`${base}/toko-move/?run=easy&seed=1111`, { waitUntil: 'load' }); await ready(page);
      const st = await page.evaluate(() => { const r = document.getElementById('play').getBoundingClientRect(); return r.bottom <= innerHeight && r.top >= 0; });
      ok('a phone held sideways shows START without scrolling', st);
      // (v3.27) and so does a returning player's title: the long shift open beside the four, the missions' map
      { const c2 = await browser.newContext(SIDEWAYS); await seedRuns(c2, { easy: { done: true, stars: 1, best: 40, plays: 1 } }); const p2 = await c2.newPage();
        await p2.goto(`${base}/toko-move/?run=medium&seed=1111`, { waitUntil: 'load' }); await ready(p2);
        const s2 = await p2.evaluate(() => { const r = document.getElementById('play').getBoundingClientRect(), rows = new Set([...document.querySelectorAll('#mutRow .runChips .run')].map(x => Math.round(x.getBoundingClientRect().top))); return { fits: r.bottom <= innerHeight && r.top >= 0, bottom: Math.round(r.bottom), h: innerHeight, card: Math.round(document.querySelector('#title .card').getBoundingClientRect().height), rows: rows.size, short: document.querySelector('[data-run="long"] .runNs')?.offsetParent !== null, extra: [...document.querySelectorAll('#title .card > *')].filter(e => e.getClientRects().length).map(e => (e.id || e.className || e.tagName) + ':' + Math.round(e.getBoundingClientRect().height)).join(' ') }; });
        ok(`and so does a returning player's, with the long shift open (${JSON.stringify(s2)})`, s2.fits && s2.rows >= 1 && s2.rows <= 2 && s2.short);
        await c2.close(); }
      await begin(page);
      const seen = await playOut(page, { maxSteps: 60 });
      ok(`sideways, every card fits beside the scene ${seen.bad.slice(0, 2).join(' | ')}`, !seen.bad.length && seen.cards.length >= 4);
      ok('no page or network errors (sideways)', !errs.length, errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
    // ── the board, polished (v3.8): it stands on the ground — the sea filled
    // where sea.js says the sea is, paper where the land is — read off the
    // pixels at real places across the whole frame of the first hop
    if (mine()) {
      const ctx = await browser.newContext(PHONE), page = await ctx.newPage(), errs = watch(page);
      await page.goto(`${base}/toko-move/?run=easy&seed=${seedFor('shore')}`, { waitUntil: 'load' }); await ready(page);
      const info0 = await page.evaluate(() => window.__tm3.board());
      ok(`the board stands on the ground: a solved sea, ${info0.streets} streets, ${info0.marks} landmarks`, info0.ground && info0.sea >= 1 && info0.islands >= 40 && info0.streets > 1000 && info0.marks >= 6);
      await page.tap('#play');
      // (watched frame by frame in the page: a short walk can come and go between two looks from out here)
      const onBoard = () => window.__tm3.busy() && !!window.__tm3.board().view && document.getElementById('v3board').classList.contains('on');
      for (let i = 0; i < 40; i++) { const s = await look(page); if (!s.busy && s.buttons.length) await page.tap('#v3panel .eventOpt[data-i="0"]').catch(() => {});
        if (await page.waitForFunction(onBoard, null, { timeout: 1500, polling: 'raf' }).then(() => true, () => false)) break; }
      await page.waitForTimeout(700);   // the board has opened
      const { seaRings, isSea } = await import(require('url').pathToFileURL(path.join(ROOT, 'toko-move/js/sea.js')).href);
      const water = JSON.parse(fs.readFileSync(path.join(ROOT, 'toko-move/cities/ground/helsinki-water.json'), 'utf8')), sea = seaRings(water), bb = water.boundingBox;
      // (v4.1: the camera moves while it is read, so the view and its pixels are taken in one breath)
      const { pts, px, ms } = await page.evaluate(bb => { const { view, ms } = window.__tm3.board(), pts = []; if (view) for (let i = 1; i < 12; i++) for (let j = 2; j < 20; j++) { const lat = view.n + (view.s - view.n) * j / 22, lon = view.w + (view.e - view.w) * i / 12;
        if (lat > bb.s + 0.003 && lat < bb.n - 0.003 && lon > bb.w + 0.004 && lon < bb.e - 0.004) pts.push([lat, lon]); } return { pts, px: window.__tm3.probe(pts), ms }; }, bb), blue = c => !!c && c[2] - c[0] > 12;
      const wet = pts.map((p, k) => [isSea(sea, p[0], p[1], water.areas), blue(px[k])]), sw = wet.filter(w => w[0]), sl = wet.filter(w => !w[0]);
      const hitW = sw.filter(w => w[1]).length / Math.max(1, sw.length), hitL = sl.filter(w => !w[1]).length / Math.max(1, sl.length);
      ok(`where the sea is, the board paints water (${sw.length} sea points, ${(100 * hitW).toFixed(0)}% blue; ${sl.length} land points, ${(100 * hitL).toFixed(0)}% not) · base drawn in ${ms?.toFixed(0)} ms`, sw.length >= 8 && sl.length >= 30 && hitW >= 0.85 && hitL >= 0.9);
      ok('no page or network errors (the board)', !errs.length, errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
    // ── the long shift (v3.26): open beside DAY once MORNING is done, its rules on the title,
    // and its dots grow with the jobs instead of counting down to a last one
    if (mine()) for (const lang of ['en', 'fi']) {
      const ctx = await browser.newContext(PHONE); await seedRuns(ctx, { easy: { done: true, stars: 1, best: 40, plays: 1 } });
      const page = await ctx.newPage(), errs = watch(page);
      await page.goto(`${base}/toko-move/?lang=${lang}`, { waitUntil: 'load' }); await ready(page);
      const row = await page.evaluate(() => { const a = document.querySelector('#mutRow [data-run="long"]'); return a ? { open: a.tagName === 'A', text: a.textContent } : null; });
      ok(`${lang}: the long shift is listed and open once MORNING is done (${row?.text})`, row?.open && (lang === 'en' ? /LONG.*∞/.test(row.text) : /PITKÄ.*∞/.test(row.text)));
      await page.goto(`${base}/toko-move/?run=long&seed=7&lang=${lang}`, { waitUntil: 'load' }); await ready(page);
      const goal = await page.evaluate(() => document.getElementById('titleGoal')?.textContent || '');
      ok(`${lang}: its title says how it ends (${goal.slice(0, 70)}…)`, lang === 'en' ? /^Boxes keep coming until 10:00\. Three late ones and it is over\. Stars at 5, 11, 17 boxes\.$/.test(goal) : /^Laatikoita tulee kello 10\.00 asti\. .*Tähdet: 5, 11 ja 17 laatikkoa\.$/.test(goal));
      if (lang === 'en') {
        await begin(page);
        let done = 0; for (let i = 0; i < 160 && done < 2; i++) { const t = await look(page); if (t.end) break;
          done = await page.evaluate(() => window.__tm3.state().done); if (t.buttons.length && !t.busy) await page.tap('#v3panel .eventOpt[data-i="0"]').catch(() => {}); await page.waitForTimeout(250); }
        const dots = await page.evaluate(() => document.getElementById('v3dots').textContent);
        ok(`the dots are the jobs so far and the one under way, with no last one (${done} done: "${dots}")`, done >= 2 && dots.replace(/[^●○]/g, '').length === done + 1);
      }
      ok(`no page or network errors (the long shift, ${lang})`, !errs.length, errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
    // ── the long shift's end (v3.30): a LONG shift (seeds.mjs) that taps out at five jobs and three late drops — one star.
    // The end card names the two trade-offs that star opens and offers the result as a line to send; and the
    // next shift's draft pool has them
    if (mine()) {
      const ctx = await browser.newContext(PHONE); await seedRuns(ctx, { easy: { done: true, stars: 1, best: 40, plays: 1 } });
      const page = await ctx.newPage(), errs = watch(page);
      await page.goto(`${base}/toko-move/?run=long&seed=${seedFor('longOne')}`, { waitUntil: 'load' }); await ready(page);
      await begin(page);
      const seen = await playOut(page, { maxSteps: 600, pick: s => ['plan', 'fork', 'route'].includes(s.kind) ? s.buttons.length - 1 : 0 });
      const end = await page.evaluate(() => ({ t: document.getElementById('endTitle').textContent, stars: document.querySelector('.runStars')?.textContent || '', opened: [...document.querySelectorAll('.runOpened')].map(e => e.textContent),
        grid: document.querySelector('#endStats .dailyGrid')?.textContent || '', btn: document.getElementById('shareLong')?.textContent || '', text: window.__tm3.result?.text || '', gained: window.__tm3.result?.gained || [] }));
      ok(`the long shift ends on its jobs and its stars (${end.t} ${end.stars})`, seen.end && end.t === '5 BOXES' && end.stars === '★☆☆');
      ok(`its first star opens two trade-offs for every draft after it (${end.opened.join(' | ')})`, end.gained.join() === 'thermos,charm' && end.opened.includes('A NEW PERK: A THERMOS') && end.opened.includes('A NEW PERK: CHARM'));
      ok(`and the result is a line to send (${end.text.split('\n').slice(0, 2).join(' / ')})`, /^Toko Move · The Long Shift · 5 boxes ★☆☆\n[🟩🟨]{5} · €\d+/u.test(end.text) && end.btn === 'COPY THE RESULT' && /^[🟩🟨]{5}$/u.test(end.grid));
      await page.goto(`${base}/toko-move/?run=easy&seed=3`, { waitUntil: 'load' }); await ready(page);
      await begin(page);
      const pool = await page.evaluate(() => window.__tm3.state().run.perkPool);
      ok(`the next shift drafts from them too (${pool.join(', ')})`, pool.join() === 'shoes,pass,map,thermos,charm');
      ok('no page or network errors (the long shift\'s end)', !errs.length, errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
    // ── the day (v3.23) and the area (v3.24): MORNING 7 is the Helsinki Festival with its drops east
    // of the bridge, said on the shift's first card, in both languages
    if (mine()) for (const [lang, want] of [['en', 'HELSINKI FESTIVAL · TIPS +€2 · FULLER TRAMS · DROPS EAST OF THE BRIDGE'], ['fi', 'HELSINGIN JUHLAVIIKOT · TIPIT +2 € · TÄYDEMMÄT RATIKAT · KOHTEET SILLAN ITÄPUOLELLA']]) {
      const ctx = await browser.newContext(PHONE), page = await ctx.newPage(), errs = watch(page);
      await page.goto(`${base}/toko-move/?run=easy&seed=7&lang=${lang}`, { waitUntil: 'load' }); await ready(page);
      await page.tap('#play'); await page.waitForTimeout(700);
      const at = await page.evaluate(() => (document.querySelector('#v3panel .wxDay')?.innerText || '').toUpperCase());
      ok(`${lang}: the shift opens on what kind of day it is, with its weather (${at})`, at === want);
      await page.waitForSelector('#v3panel .eventOpt', { timeout: 15000 }); await page.waitForTimeout(450);
      await page.tap('#v3panel .eventOpt[data-i="0"]'); await page.waitForTimeout(400);
      let later = ''; for (let i = 0; i < 12 && !later; i++) { const t = await look(page); if (t.end) break; later = await page.evaluate(() => /FESTIVAL|JUHLAVIIKOT/.test(document.querySelector('#v3panel')?.textContent || '') ? 'again' : ''); if (t.buttons.length && !t.busy) await page.tap('#v3panel .eventOpt[data-i="0"]').catch(() => {}); await page.waitForTimeout(300); }
      ok(`${lang}: and never on a card`, !later);
      ok(`no page or network errors (the day, ${lang})`, !errs.length, errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
    // ── nothing stands still (v3.28): a moment keeps drifting after its push, a card's buttons come in
    // one after another, the day's line is drawn in, the end card's stars land one at a time; and with
    // reduced motion asked for, none of it runs
    if (mine()) for (const calm of [false, true]) {
      const ctx = await browser.newContext({ ...PHONE, reducedMotion: calm ? 'reduce' : 'no-preference' }), page = await ctx.newPage(), errs = watch(page);
      await page.goto(`${base}/toko-move/?run=easy&seed=7`, { waitUntil: 'load' }); await ready(page);
      const title = await page.evaluate(() => getComputedStyle(document.getElementById('title')).animationName);
      await page.tap('#play'); const day = await page.waitForSelector('#v3panel .wxDay', { timeout: 15000 }).then(e => e.evaluate(x => getComputedStyle(x).animationName));
      await page.waitForSelector('#v3panel .eventOpt', { timeout: 15000 });
      const first = await page.evaluate(() => ({ opts: [...document.querySelectorAll('#v3panel .eventOpt')].map(b => { const c = getComputedStyle(b); return [c.animationName, parseFloat(c.animationDelay)]; }) }));
      let moment = null;
      const seen = await playOut(page, { maxSteps: 400, onStep: async () => { if (!moment) moment = await page.evaluate(() => document.getElementById('v3').classList.contains('moment') ? getComputedStyle(document.getElementById('v3frame')).animationName : null); } });
      const stars = await page.evaluate(() => { const e = document.querySelector('.runStars'); return e ? { n: e.querySelectorAll('.st').length, text: e.textContent, anim: getComputedStyle(e.querySelector('.st')).animationName } : null; });
      if (!calm) {
        ok(`a moment keeps drifting in on the courier after its push (${moment})`, /v3push/.test(moment || '') && /v3breathe/.test(moment || ''));
        ok(`a card's buttons come in one after another (${first.opts.map(o => o.join(' ')).join(' · ')})`, first.opts.length === 3 && first.opts.every(o => o[0] === 'v3opt') && first.opts[0][1] < first.opts[1][1] && first.opts[1][1] < first.opts[2][1]);
        ok(`the day's line is drawn in (${day}), and the title's picture drifts (${title})`, day === 'v3day' && title === 'v3title');
        ok(`the end card's stars land one at a time, and still read as stars (${stars?.text})`, seen.end && stars?.n === 3 && /^[★☆]{3}$/.test(stars.text) && stars.anim === 'v3star');
      } else ok(`with reduced motion asked for, none of it runs (${[moment, first.opts[0]?.[0], day, title, stars?.anim].join(' ')})`, [moment, first.opts[0]?.[0], day, title, stars?.anim].every(a => a === 'none') && seen.end);
      ok(`no page or network errors (motion${calm ? ', calm' : ''})`, !errs.length, errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
    // ── cards made from modules (v3.22): the same seed without &written deals made
    // cards among the written ones, three buttons on the phone, and in Finnish too
    if (mine()) for (const lang of ['en', 'fi']) {
      const ctx = await browser.newContext(PHONE), page = await ctx.newPage(), errs = watch(page);
      await page.goto(`${base}/toko-move/?run=easy&seed=1175&lang=${lang}`, { waitUntil: 'load' }); await ready(page);
      await begin(page);
      const seen = await playOut(page, { maxSteps: 400 }), made = seen.cards.filter(c => c.cardId.startsWith('m:'));
      ok(`${lang}: a shift deals cards made from modules (${made.map(c => c.cardId).join(', ') || 'none'})`, made.length >= 1 && seen.end);
      ok(`${lang}: each with three buttons on the screen`, made.every(c => c.buttons.length === 3 && c.buttons.every(b => b.inside)));
      if (lang === 'fi') ok(`and its line is Finnish (${made[0]?.line.slice(0, 60)})`, made.every(c => c.line.length > 20 && !/\b(the|is|with|has|your|and|of|to)\b/i.test(c.line)));
      ok(`no page or network errors (made cards, ${lang})`, !errs.length, errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
    // ── scenarios in the scene (v3.9): a stop card's subject stands in the
    // scene while it is played (MORNING seed 1000 deals the vappu student second)
    if (mine()) {
      const ctx = await browser.newContext(PHONE), page = await ctx.newPage(), errs = watch(page);
      await page.goto(`${base}/toko-move/?run=easy&seed=1000&written`, { waitUntil: 'load' }); await ready(page);
      await page.tap('#play');
      const actorNow = () => page.evaluate(() => { const el = document.querySelector('#v3frame .L.actor:not(.out)'); return el ? { id: el.dataset.actor, bg: getComputedStyle(el).backgroundImage } : null; });
      let met = null, after = null, card = '';
      for (let i = 0; i < 400; i++) { const s = await look(page); card = await page.evaluate(() => document.querySelector('#v3panel .eventCard')?.dataset.card || '');
        if (!met && card === 'vappu' && !s.busy && s.buttons.length) { await page.waitForTimeout(500); met = await actorNow(); await page.tap('#v3panel .eventOpt[data-i="1"]').catch(() => {}); await page.waitForTimeout(300); continue; }
        if (met && card && card !== 'vappu' && !s.busy && s.buttons.length) { after = await actorNow(); break; }
        if (s.end) break;
        if (!s.busy && s.buttons.length) { await page.tap('#v3panel .eventOpt[data-i="0"]').catch(() => {}); await page.waitForTimeout(250); } else await page.waitForTimeout(40); }
      ok(`the student in the white cap stands at the stop while the vappu card is played (${met?.id || 'nobody'})`, met?.id === 'vappu' && /actor-vappu\.webp/.test(met.bg));
      ok(`and is gone once the card is answered (next: ${card}, actor ${after?.id || 'none'})`, !!met && after?.id !== 'vappu');
      ok('no page or network errors (scenarios)', !errs.length, errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
    // ── ?classic is still the real-time game
    if (mine()) {
      const ctx = await browser.newContext(PHONE), page = await ctx.newPage(), errs = watch(page);
      await page.goto(`${base}/toko-move/?classic`, { waitUntil: 'load' });
      const up = await page.waitForFunction(() => window.__tm?.flow && !document.getElementById('play').disabled, null, { timeout: 30000 }).then(() => true, () => false);
      ok('?classic boots the real-time game it always was', up && await page.evaluate(() => !window.__tm3 && !!document.getElementById('map')));
      ok('no page or network errors (classic)', !errs.length, errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
  } catch (e) { ok('the gate ran to the end', false, String(e).slice(0, 300)); }
  console.log(`\n  play: ${pass} passed, ${fail} failed`);
  await browser.close(); server.close(); process.exit(fail ? 1 : 0);
});
