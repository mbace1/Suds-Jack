// TOKO MIDORI — the headless gate.
//
//   node toko/test/brand.cjs            (add --shots to also write screenshots)
//
// Needs the `playwright` package resolvable (a global install is fine:
// NODE_PATH=<global node_modules>) and a Playwright-managed Chromium — same
// arrangement as gameoflife/test/smoke.cjs.
//
// Covers the things that have actually gone wrong, or would be silent if they
// did:
//   · the brand board loads with zero console / page errors
//   · the face geometry is self-consistent: the eye's slots stay OPEN at the
//     shipping stroke weight (over-weighting it is the failure that actually
//     happened, and it silently turns the eyes into blobs)
//   · every mark puts ink down, and only ever in the two brand colours
//   · the SVG exporter emits well-formed SVG for the face and the badge
//   · the sting runs and removes itself, and skips on input
//   · the signature puts a 44px-clean badge on EVERY signed game, and the game
//     still boots clean with it attached
//   · nothing on the board is frozen on its first screen

const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const SHOTS = process.argv.includes('--shots');
const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.md': 'text/plain', '.json': 'application/json', '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
};

const SIGNED = ['toko-drop', 'paperboy', 'dropcabal', 'hyperdagger', 'flashprince'];
// Every game that says `sign({ table: true })`, and the catalogue id its PATH
// should resolve to. They are written down rather than discovered because the
// point of the check is that the pair agrees — Suds Jack's cabinet plays
// `sudz/`, not `sudsjack/`, and a table in the wrong folder files its notes
// under a cabinet nobody is standing in.
const TABLED = [
  ['hyperdagger', 'hyperdagger'], ['paperboy', 'paperboy'], ['dropcabal', 'dropcabal'],
  ['flashprince', 'flashprince'], ['flowsnow', 'flowsnow'], ['slaykallio', 'slaykallio'],
  ['eeri', 'eeri'], ['radiofree', 'radiofree'],
  // the folder and the id DISAGREE here, on purpose — this is the pair the
  // check exists for
  ['sudz', 'sudsjack'],
];

let pass = 0, fail = 0;
const ok = (name, cond, detail) => {
  if (cond) { pass++; console.log('  ok   ' + name); }
  else { fail++; console.log('  FAIL ' + name + (detail ? '  → ' + detail : '')); }
};

function serve() {
  const s = http.createServer((req, res) => {
    const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) {
      res.writeHead(404); return res.end('no');
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
    fs.createReadStream(p).pipe(res);
  });
  return new Promise(r => s.listen(0, '127.0.0.1', () => r({ s, port: s.address().port })));
}

(async () => {
  const { s, port } = await serve();
  const base = `http://127.0.0.1:${port}`;
  const browser = await chromium.launch();

  const newPage = async () => {
    const p = await browser.newPage({ viewport: { width: 1100, height: 900 } });
    p.__errs = [];
    // the page asks public news feeds for headlines; one of THEM being down or
    // blocked is not an error of ours. Our own files failing still is.
    p.on('console', m => {
      const from = (m.location() || {}).url || '';
      if (m.type() === 'error' && !(/^Failed to load resource/.test(m.text()) && from && !from.startsWith(base))) p.__errs.push('console: ' + m.text());
    });
    p.on('pageerror', e => p.__errs.push('pageerror: ' + e.message));
    return p;
  };

  // ── the board ──────────────────────────────────────────────────────────
  console.log('\nthe brand board');
  const page = await newPage();
  await page.goto(base + '/toko/index.html', { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);
  ok('loads with no errors', page.__errs.length === 0, page.__errs.join(' | '));

  const counts = await page.evaluate(() => ({
    marks: document.querySelectorAll('#marks canvas').length,
    lockups: document.querySelectorAll('#lockups canvas').length,
    masthead: document.querySelectorAll('#masthead canvas').length,
    sheet: document.querySelectorAll('canvas#sheet').length,
    duo: [...document.querySelectorAll('.duo > div')]
      .map(d => getComputedStyle(d).backgroundColor),
  }));
  ok('six mark cards rendered', counts.marks === 6, JSON.stringify(counts.marks));
  ok('five lockups rendered', counts.lockups === 5, String(counts.lockups));
  ok('masthead rendered', counts.masthead === 1);
  ok('the sticker sheet rendered', counts.sheet === 1);
  ok('the two colours are the two colours',
    counts.duo[0] === 'rgb(0, 0, 0)' && counts.duo[1] === 'rgb(240, 2, 127)',
    counts.duo.join(' / '));

  // ── the page is wearing one colour, and it is the one you picked ────────
  const worn = await page.evaluate(async () => {
    const { TEN } = await import('/toko/js/palette.js');
    const tiles = [...document.querySelectorAll('#ten button')];
    const hero = () => getComputedStyle(document.querySelector('#hero')).getPropertyValue('--worn').trim();
    const first = [hero(), tiles[0].getAttribute('aria-pressed')];
    tiles[3].click();
    const after = [hero(), document.querySelector('#takes-in').textContent, tiles.filter(b => b.getAttribute('aria-pressed') === 'true').length];
    return { n: tiles.length, ids: TEN.map(c => c.id), hex: TEN.map(c => c.hex), first, after };
  });
  ok('ten colours, and magenta is first', worn.n === 10 && worn.ids[0] === 'magenta' && new Set(worn.hex).size === 10);
  ok('the page starts in magenta', worn.first[0] === '#f0027f' && worn.first[1] === 'true', worn.first.join(' '));
  ok('tapping a colour puts it on the page', worn.after[0] === worn.hex[3] && worn.after[1].includes(worn.ids[3]) && worn.after[2] === 1,
    worn.after.join(' '));
  {
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#files .file:nth-child(1) button')]);
    const body = fs.readFileSync(await dl.path(), 'utf8');
    ok('and on the file you take', dl.suggestedFilename() === `toko-logo-${worn.ids[3]}.svg` && body.includes(worn.hex[3]), dl.suggestedFilename());
  }
  ok('no card spills out of its box', await page.evaluate(() => [...document.querySelectorAll('.shot canvas, .swatch canvas, figure canvas')]
    .every(c => c.getBoundingClientRect().width <= c.parentElement.getBoundingClientRect().width + 1)));
  ok('the rules are drawn, right and wrong', await page.evaluate(() =>
    document.querySelectorAll('#dos canvas').length === 3 && document.querySelectorAll('#donts canvas').length === 6));

  // ── the geometry ────────────────────────────────────────────────────────
  // One face: the owner's artwork, traced (master.js). face.js only places it.
  console.log('\nthe geometry');
  const geo = await page.evaluate(async () => {
    const [f, m, { TOKO }] = await Promise.all([
      import('/toko/js/face.js'), import('/toko/js/master.js'), import('/toko/js/palette.js')]);
    const box = (key) => {
      const p = m.MASTER[key]; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); }
      return { x0, x1, y0, y1 };
    };
    const L = box('eyeL'), R = box('eyeR'), M = box('mouthOuter'), I = box('mouthInner');
    const paint = (w, h, draw) => {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d', { willReadFrequently: true });
      x.fillStyle = '#000'; x.fillRect(0, 0, w, h); draw(x);
      return x.getImageData(0, 0, w, h).data;
    };
    const diff = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) > 40 || Math.abs(a[i + 1] - b[i + 1]) > 40) n++; return n / (a.length / 4); };
    // the badge at the smallest size a mark may be: is there still ground
    // showing between the two legs of an eye?
    const b44 = paint(44, 44, (x) => f.drawBadge(x, 22, 22, 22, {}));
    const k = 22 * m.BADGE_INK / m.masterBounds().w, at = (px, py) => {
      const X = Math.round(22 + (px - 350) * k), Y = Math.round(22 + (py - 350) * k), i = (Y * 44 + X) * 4;
      return b44[i + 1];                                    // green: 2 on magenta, 255 on ink
    };
    const svgDraw = (svg, w, h) => new Promise((done) => { const im = new Image(); im.onload = () => done(paint(w, h, (x) => x.drawImage(im, 0, 0, w, h))); im.src = 'data:image/svg+xml,' + encodeURIComponent(svg); });
    const { drawLogo, svgLogo } = await import('/toko/js/lockup.js');
    const near = { ground: TOKO.MAGENTA, ink: TOKO.PAPER };
    return {
      onlyOne: !('GEO' in f),
      asBadge: diff(paint(300, 300, (x) => f.drawBadge(x, 150, 150, 150, near)), paint(300, 300, (x) => m.drawMasterBadge(x, 150, 150, 150, near))),
      svgBadge: diff(paint(300, 300, (x) => f.drawBadge(x, 150, 150, 150, near)), await svgDraw(f.svgBadge(near), 300, 300)),
      svgHead: diff(paint(300, 396, (x) => f.drawHead(x, 0, 0, 300, near)), await svgDraw(f.svgHead(near), 300, 396)),
      svgLogo: diff(paint(1024, 503, (x) => drawLogo(x, 0, 0, 502.5, {})), await svgDraw(svgLogo({}), 1024, 503)),
      slot44: [L, R].map(e => at((e.x0 + e.x1) / 2, e.y0 + (e.y1 - e.y0) * 0.8)),
      mirror: Math.max(Math.abs((L.x0 + R.x1) / 2 - 350), Math.abs((M.x0 + M.x1) / 2 - 350), Math.abs((I.x0 + I.x1) / 2 - 350)),
      clear: Math.min(M.y0, I.y0) - Math.max(...[L, R].map(e => e.y0 + (e.y1 - e.y0) * 0.6)),
      bounds: f.bounds(),
    };
  });
  ok('there is one face, and the measurement by eye is gone', geo.onlyOne);
  ok('the badge is the traced master, pixel for pixel', geo.asBadge < 0.002, geo.asBadge.toFixed(4));
  ok('the eyes are still open at 44 pixels', geo.slot44.every(g => g < 120), geo.slot44.join(' '));
  ok('the mark is symmetric', geo.mirror < 3, geo.mirror.toFixed(2));
  ok('the mouth sits under the eyes', geo.clear > 0, geo.clear.toFixed(1));
  ok('the ink is wider than it is tall', geo.bounds.w > geo.bounds.h);

  // ── the ink ─────────────────────────────────────────────────────────────
  console.log('\nthe ink');
  const ink = await page.evaluate(async () => {
    const [{ TOKO }, f] = await Promise.all([
      import('/toko/js/palette.js'), import('/toko/js/face.js'),
    ]);
    const cv = document.createElement('canvas');
    cv.width = 400; cv.height = 300;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = TOKO.INK; ctx.fillRect(0, 0, 400, 300);
    f.drawFace(ctx, 20, 20, 360, { color: TOKO.MAGENTA });
    const d = ctx.getImageData(0, 0, 400, 300).data;
    let inked = 0, stray = 0;
    for (let i = 0; i < d.length; i += 4) {
      // antialiased edges blend the two, so only count pixels that are neither
      // endpoint nor a blend along the straight line between them
      const [r, g, bl] = [d[i], d[i + 1], d[i + 2]];
      if (r > 8 || g > 8 || bl > 8) inked++;
      const u = r / 240;
      if (u > 0.06 && (Math.abs(g - 2 * u) > 12 || Math.abs(bl - 127 * u) > 14)) stray++;
    }
    return { inked, stray };
  });
  ok('the face puts ink down', ink.inked > 4000, String(ink.inked));
  ok('no colour outside the two', ink.stray === 0, String(ink.stray));

  // ── SVG export ──────────────────────────────────────────────────────────
  // The file you hand a printer and the thing on screen, compared as pictures.
  console.log('\nthe svg exports');
  ok('the badge file is the badge', geo.svgBadge < 0.01, geo.svgBadge.toFixed(4));
  ok('the head file is the head', geo.svgHead < 0.01, geo.svgHead.toFixed(4));
  ok('the logo file is the logo', geo.svgLogo < 0.01, geo.svgLogo.toFixed(4));
  const svg = await page.evaluate(async () => {
    const f = await import('/toko/js/face.js');
    const doc = new DOMParser().parseFromString(f.svgFace({}), 'image/svg+xml');
    return { face: doc.querySelector('parsererror') ? -1 : doc.querySelectorAll('path').length, favicon: f.faviconHref().startsWith('data:image/svg+xml,') };
  });
  ok('the face file is four shapes', svg.face === 4, String(svg.face));
  ok('favicon is a data uri', svg.favicon);

  // ── nothing frozen on its first screen ─────────────────────────────────
  console.log('\nmotion');
  const moved = await page.evaluate(async () => {
    const cv = document.querySelector('#lab canvas');
    const grab = () => cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data.join();
    const a = grab();
    await new Promise(r => setTimeout(r, 420));
    return a !== grab();
  });
  ok('the lab is animating', moved);

  // ── the tempo ──────────────────────────────────────────────────────────
  // The house note is Comfortably Numb: heavy-lidded and unhurried. That is a
  // brand rule with numbers in it (BRAND.md §7), so it gets measured — left
  // untested, a "just a touch snappier" would walk it back one commit at a
  // time until Toko is blinking like a cursor.
  console.log('\nthe tempo');
  const tempo = await page.evaluate(async () => {
    const u = await import('/toko/js/util.js');
    const S = 2000, span = 8;
    let shut = 0, peak = 0, firstFull = -1, lastFull = -1;
    for (let i = 0; i < S; i++) {
      const t = i / S * span;
      const v = u.blink(t, { every: span, offset: 0, longEvery: 0 });
      peak = Math.max(peak, v);
      if (v > 0.999) { shut++; if (firstFull < 0) firstFull = t; lastFull = t; }
    }
    // where does it start closing, and where has it finished opening?
    let open0 = -1, open1 = -1;
    for (let i = 0; i < S; i++) {
      const t = i / S * span;
      const v = u.blink(t, { every: span, offset: 0, longEvery: 0 });
      if (open0 < 0 && v > 0.001) open0 = t;
      if (v > 0.001) open1 = t;
    }
    return {
      peak,
      dwell: lastFull - firstFull,
      closing: firstFull - open0,
      opening: open1 - lastFull,
      drift: Math.abs(u.drift(0)) < 0.001 && Math.abs(u.drift(2.25) - 1) < 0.01,
      // the glance: mostly shut, opening slower than it closes again
      glanceRests: u.glance(9.5, { every: 11 }) === 0,
      glanceOpens: u.glance(1.2, { every: 11 }) === 1,
    };
  });
  ok('the eyes actually close', tempo.peak > 0.999, tempo.peak.toFixed(3));
  ok('the lid dwells shut', tempo.dwell > 0.08, tempo.dwell.toFixed(3) + 's');
  ok('it opens slower than it closes', tempo.opening > tempo.closing * 1.5,
    `close ${tempo.closing.toFixed(2)}s / open ${tempo.opening.toFixed(2)}s`);
  ok('the drift is a slow breath', tempo.drift);
  ok('the eyes rest shut', tempo.glanceRests);
  ok('and do open', tempo.glanceOpens);

  ok('the chat types unhurriedly',
    await page.evaluate(async () => {
      const r = await fetch('/toko/js/chat.js').then(x => x.text());
      const m = r.match(/speed\s*=\s*(\d+)/);
      return m && +m[1] >= 30;
    }));

  // ── the counter ────────────────────────────────────────────────────────
  // The failure this guards against: the goodbye topic closes the panel from a
  // callback hung off the end of the typing animation, so SKIPPING the typing
  // used to leave the counter open forever.
  console.log('\nthe counter');
  ok('the bar is there and closed',
    await page.evaluate(() => {
      const b = document.querySelector('.toko-chat .tc-bar');
      return !!b && b.getAttribute('aria-expanded') === 'false';
    }));
  ok('the bar clears 44px',
    await page.evaluate(() => document.querySelector('.toko-chat .tc-bar').getBoundingClientRect().height >= 44));

  await page.click('.toko-chat .tc-bar');
  // Skip the greeting rather than sit through it. Waiting it out made this
  // gate depend on the WALL CLOCK: after midnight Toko opens with a different,
  // longer line and the wait expired. Clicking the log is the skip a player
  // has, and it is the same one at every hour.
  await page.waitForTimeout(150);
  await page.evaluate(() => document.querySelector('.toko-chat .tc-log').click());
  // wait for the menu rather than a fixed sleep — a fixed sleep here would
  // pass or fail on how fast the machine happens to be
  await page.waitForSelector('.toko-chat .tc-menu button', { timeout: 4000 });
  const chat = await page.evaluate(() => ({
    open: document.querySelector('.toko-chat').classList.contains('is-open'),
    greeted: document.querySelector('.toko-chat .tc-log').textContent.trim().length > 10,
    topics: document.querySelectorAll('.toko-chat .tc-menu button').length,
    tall: document.querySelector('.toko-chat .tc-panel').getBoundingClientRect().height > 200,
    taps: [...document.querySelectorAll('.toko-chat .tc-menu button')]
      .map(b => Math.round(b.getBoundingClientRect().height)),
    // Goodbye must survive the nine-slot cap. With the tree this size the
    // body alone can fill the menu, and a counter you cannot walk out of is
    // a trap with a caret in it.
    goodbye: [...document.querySelectorAll('.toko-chat .tc-menu button')]
      .some(b => /GO MAKE SOMETHING/.test(b.textContent)),
  }));
  ok('it opens', chat.open);
  ok('it grows into a panel', chat.tall);
  ok('Toko says something first', chat.greeted);
  ok('the topic menu is populated', chat.topics >= 4, String(chat.topics));
  ok('every topic clears 44px', chat.taps.every(h => h >= 44), chat.taps.join(' '));
  ok('you can always leave', chat.goodbye);

  // pressing 1 asks the first topic; asking WHO ARE YOU unlocks two more
  const before = chat.topics;
  await page.keyboard.press('1');
  await page.waitForTimeout(120);
  await page.keyboard.press('Enter');            // skip the typing
  await page.waitForSelector('.toko-chat .tc-menu button', { timeout: 4000 });
  const after = await page.evaluate(() => ({
    topics: document.querySelectorAll('.toko-chat .tc-menu button').length,
    asked: document.querySelectorAll('.toko-chat .tc-log .tc-you').length,
    answered: document.querySelectorAll('.toko-chat .tc-log .tc-me').length,
    menuBack: !document.querySelector('.toko-chat .tc-menu').hidden,
  }));
  ok('a number key asks a topic', after.asked === 1, String(after.asked));
  ok('enter skips the typing and the menu returns', after.menuBack);
  ok('Toko answered', after.answered >= 2, String(after.answered));
  ok('the tree opened up', after.topics > before - 1, `${before} → ${after.topics}`);

  // The recommendation. The board is NOT the arcade, so there is no catalogue
  // here — which is the case worth testing: it has to say so rather than throw.
  // Asked by id, not by finding its button: the menu is nine slots and some
  // topics are gated by the HOUR — at midnight "YOU ARE UP LATE." joins it and
  // pushes this one off, so hunting for the button made the gate pass or fail
  // on the wall clock (the same family as the greeting skip above).
  await page.evaluate(() => globalThis.__tokoChat.say('play'));
  await page.waitForTimeout(120);
  await page.keyboard.press('Enter');
  await page.waitForSelector('.toko-chat .tc-menu button', { timeout: 4000 });
  await page.waitForTimeout(200);
  ok('with no catalogue he says so instead of throwing',
    await page.evaluate(() => /CANNOT SEE THE FLOOR/.test(
      document.querySelector('.toko-chat .tc-log').textContent)));

  // ── he asks you back ───────────────────────────────────────────────────
  // The one topic that runs the other way: the menu becomes YOUR mouth for a
  // turn. What this guards is that it hands the menu back afterwards — a
  // conversation that gets stuck in answer mode is a dead end with a caret.
  await page.evaluate(() => globalThis.__tokoChat.say('me'));
  await page.waitForTimeout(120);
  await page.evaluate(() => document.querySelector('.toko-chat .tc-log').click());
  await page.waitForSelector('.toko-chat .tc-menu.is-yours button', { timeout: 4000 });
  ok('Toko can ask YOU something',
    await page.evaluate(() => globalThis.__tokoChat.asking()));
  await page.keyboard.press('1');
  await page.waitForTimeout(120);
  await page.evaluate(() => document.querySelector('.toko-chat .tc-log').click());
  await page.waitForTimeout(200);
  ok('answering him hands the menu back',
    await page.evaluate(() => !globalThis.__tokoChat.asking()
      && !document.querySelector('.toko-chat .tc-menu').classList.contains('is-yours')
      && document.querySelectorAll('.toko-chat .tc-menu button').length > 0));

  // ── the sticker ────────────────────────────────────────────────────────
  // He hands you a real file that is not a file: the badge, emitted from the
  // same arcs the canvas strokes, as an SVG data URI built on the spot.
  await page.evaluate(() => globalThis.__tokoChat.say('gift'));
  await page.waitForTimeout(120);
  await page.evaluate(() => document.querySelector('.toko-chat .tc-log').click());
  await page.waitForSelector('.toko-chat .tc-gift', { timeout: 4000 });
  const gift = await page.evaluate(() => {
    const a = document.querySelector('.toko-chat .tc-gift');
    return {
      download: a.download,
      svg: decodeURIComponent(a.href.replace(/^data:image\/svg\+xml;charset=utf-8,/, '')),
      tall: a.getBoundingClientRect().height >= 44,
    };
  });
  ok('he hands you a sticker', /\.svg$/.test(gift.download), gift.download);
  ok('the sticker is the mark, not an asset',
    /<svg/.test(gift.svg) && /<circle/.test(gift.svg) && /#F0027F/i.test(gift.svg));
  ok('the sticker link clears 44px', gift.tall);

  // Skip until he has actually finished. Every `after` hook — the note box,
  // the scoreboard, the sticker — hangs off the END of the typing, and one
  // click only skips the line in flight.
  const settle = async (pg = page) => {
    for (let i = 0; i < 10; i++) {
      await pg.waitForTimeout(90);
      await pg.evaluate(() => globalThis.__tokoChat.skip());
      await pg.waitForTimeout(90);
      if (!await pg.evaluate(() => globalThis.__tokoChat.busy())) break;
    }
    await pg.waitForTimeout(120);
  };

  // ── the parser ─────────────────────────────────────────────────────────
  // You can TYPE at him, which is the reason this thing is shaped like Police
  // Quest. Still not a language model — word overlap against a lookup — so
  // the thing worth guarding is that a MISS admits the miss instead of
  // confidently answering the wrong question.
  const typeAt = async (text) => {
    await page.fill('.toko-chat .tc-say-row input', text);
    await page.press('.toko-chat .tc-say-row input', 'Enter');
    await settle();
  };
  const logText = () => page.evaluate(() =>
    document.querySelector('.toko-chat .tc-log').textContent);

  await typeAt('why do you wear a mask');
  ok('typing at him reaches the right topic', /LOOK AT THE WORK/.test(await logText()));
  await typeAt('xyzzy plugh frobnicate');
  ok('and a miss says so rather than guessing',
    /DO NOT KNOW THAT ONE|SAY IT ANOTHER WAY|NOT A THING I HAVE|ON THE LIST/.test(await logText()));
  await typeAt('go make your own');
  ok('he answers the cry', /THERE IT IS/.test(await logText()));
  ok('the parser line clears 44px',
    await page.evaluate(() =>
      document.querySelector('.toko-chat .tc-say-row input').getBoundingClientRect().height >= 44));
  // the number keys must not fire while you are writing in a field, or
  // "3 CRASHES" picks topic three and throws the sentence away
  ok('number keys do not fire while you are typing',
    await page.evaluate(async () => {
      const i = document.querySelector('.toko-chat .tc-say-row input');
      i.focus(); i.value = '';
      const before = document.querySelectorAll('.toko-chat .tc-log .tc-you').length;
      i.dispatchEvent(new KeyboardEvent('keydown', { key: '1', bubbles: true }));
      await new Promise(r => setTimeout(r, 60));
      return document.querySelectorAll('.toko-chat .tc-log .tc-you').length === before;
    }));
  await page.evaluate(() => document.querySelector('.toko-chat .tc-say-row input').blur());

  // ── what the cabinets left on this machine ─────────────────────────────
  await page.evaluate(() => {
    localStorage.setItem('hyperDaggerHi', '41.7');
    localStorage.setItem('dropCabalHi', '128400');
  });
  await page.evaluate(() => globalThis.__tokoChat.say('seen'));
  await settle();
  const scores = await page.evaluate(() =>
    [...document.querySelectorAll('.toko-chat .tc-score')].map(n => n.textContent));
  ok('he reads the scores the games left here', scores.length === 2, scores.join(' | '));
  ok('and reads them right', /41\.7s/.test(scores[0] || '') && /128,400/.test(scores[1] || ''),
    scores.join(' | '));

  // ── the note you leave him ─────────────────────────────────────────────
  // The counter's whole reason for existing. Two rules matter: saying nothing
  // must record NOTHING, and he must never claim a delivery that did not
  // happen — so each transport status gets its own line.
  await page.evaluate(() => {
    globalThis.__hub = globalThis.__hub || {};
    globalThis.__hub.feedback = { sent: [], status: 'sent', send(e) { this.sent.push(e); return this.status; } };
  });
  await page.evaluate(() => globalThis.__tokoChat.say('note'));
  await settle();
  await page.waitForSelector('.toko-chat .tc-note textarea', { timeout: 4000 });
  // NOT just "is it 44px tall". It was 44px tall and unreachable: the box used
  // to be appended into .tc-log, which is capped and clipped, so the send
  // button scrolled below the fold — present, focusable, and invisible.
  // Somebody wrote a note and could not find the way to send it. So this
  // asks the page where the button actually IS, whether a hit test at its
  // centre lands on it, and then clicks it for real rather than through
  // evaluate(), which would have passed the whole time.
  const sendGeo = await page.evaluate(() => {
    const b = document.querySelector('.toko-chat .tc-note button');
    const panel = document.querySelector('.toko-chat .tc-panel');
    const r = b.getBoundingClientRect(), pr = panel.getBoundingClientRect();
    const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return {
      tall: r.height >= 44,
      inPanel: r.bottom <= pr.bottom + 1 && r.top >= pr.top - 1,
      hits: !!top && !!top.closest('.tc-note'),
    };
  });
  ok('the send button clears 44px', sendGeo.tall);
  ok('and is inside the visible panel, not below the fold', sendGeo.inPanel);
  ok('and a hit test at its centre lands on it', sendGeo.hits);
  // a REAL click at real coordinates — the previous evaluate().click() would
  // have kept passing while a player could not reach the button at all
  await page.click('.toko-chat .tc-note button', { timeout: 5000 });   // empty
  await settle();
  ok('saying nothing records nothing',
    await page.evaluate(() => globalThis.__hub.feedback.sent.length === 0
      && /WROTE NOTHING DOWN/.test(document.querySelector('.toko-chat .tc-log').textContent)));

  await page.evaluate(() => globalThis.__tokoChat.say('note'));
  await settle();
  await page.waitForSelector('.toko-chat .tc-note textarea', { timeout: 4000 });
  await page.fill('.toko-chat .tc-note textarea', 'the eyes look right now');
  await page.click('.toko-chat .tc-note button');
  await settle();
  const note = await page.evaluate(() => ({
    sent: globalThis.__hub.feedback.sent,
    said: document.querySelector('.toko-chat .tc-log').textContent,
    noted: JSON.parse(localStorage.getItem('tokoCounter') || '{}').noted,
  }));
  ok('a real note goes down the hub\'s own transport',
    note.sent.length === 1 && note.sent[0].note === 'the eyes look right now'
    && note.sent[0].game === 'toko-counter', JSON.stringify(note.sent));
  ok('and he says it landed', /IT LANDED/.test(note.said));
  ok('and remembers to mention it next time', note.noted === true);

  // an opaque no-cors POST is 'sent-blind', and he must NOT say it landed
  await page.evaluate(() => { globalThis.__hub.feedback.status = 'sent-blind'; });
  await page.evaluate(() => globalThis.__tokoChat.say('note'));
  await settle();
  await page.waitForSelector('.toko-chat .tc-note textarea', { timeout: 4000 });
  await page.fill('.toko-chat .tc-note textarea', 'second one');
  await page.click('.toko-chat .tc-note button');
  await settle();
  ok('a blind send is not reported as a landing',
    await page.evaluate(() => {
      const t = document.querySelector('.toko-chat .tc-log').textContent;
      return /CANNOT SEE THE OTHER END/.test(t) && !/IT LANDED[\s\S]*$/.test(t.split('SECOND ONE')[1] || '');
    }));

  // and with no hub at all it still writes it down rather than throwing
  await page.evaluate(() => { delete globalThis.__hub.feedback; });
  await page.evaluate(() => globalThis.__tokoChat.say('note'));
  await settle();
  await page.waitForSelector('.toko-chat .tc-note textarea', { timeout: 4000 });
  await page.fill('.toko-chat .tc-note textarea', 'third one');
  await page.click('.toko-chat .tc-note button');
  await settle();
  ok('with nowhere to send it he says exactly that',
    /WRITTEN DOWN ON YOUR MACHINE/.test(await logText()));

  // ── one cabinet at a time ──────────────────────────────────────────────
  // `askGames` is the his-question mechanic with the LIVE catalogue as the
  // options, so a cabinet added tomorrow is on the rack tonight — and one
  // with no line written for it yet falls back to its own tagline rather
  // than going missing.
  await page.evaluate(() => {
    globalThis.__hub = globalThis.__hub || {};
    globalThis.__hub.games = [
      { id: 'hyperdagger', title: 'Hyper Dagger', path: 'hyperdagger/', lineage: 'Devil Daggers × HYPERDEMON' },
      { id: 'newthing', title: 'New Thing', path: 'newthing/', tagline: 'a cabinet with no line written yet' },
    ];
  });
  await page.evaluate(() => globalThis.__tokoChat.say('about'));
  await settle();
  const rack = await page.evaluate(() =>
    [...document.querySelectorAll('.toko-chat .tc-menu.is-yours button')].map(b => b.textContent));
  ok('the rack is built from the live catalogue', rack.length === 2, rack.join(' | '));
  await page.keyboard.press('1');
  await settle();
  ok('picking one gets his line and a real link',
    await page.evaluate(() => {
      const t = document.querySelector('.toko-chat .tc-log').textContent;
      const a = [...document.querySelectorAll('.toko-chat .tc-go')].pop();
      return /SURVIVAL TIME IS THE ONLY SCORE/.test(t) && a.getAttribute('href') === 'hyperdagger/';
    }));
  ok('and the rack hands the menu back', await page.evaluate(() =>
    !globalThis.__tokoChat.asking()
    && document.querySelectorAll('.toko-chat .tc-menu button').length > 0));
  await page.evaluate(() => globalThis.__tokoChat.type('tell me about new thing'));
  await settle();
  ok('a cabinet with no line falls back to its tagline',
    /NO LINE WRITTEN YET/.test(await logText()));
  await page.evaluate(() => globalThis.__tokoChat.type('what about hyper dagger'));
  await settle();
  ok('a cabinet can be named straight at the parser',
    /SURVIVAL TIME IS THE ONLY SCORE/.test(await logText()));

  // The failure this guards: cabinets were matched on ANY title word over two
  // characters, so "SAY THE WHOLE THING" scored a hit on "The Game of Life"
  // through the word THE, and he answered about the wrong thing entirely with
  // total confidence — the one failure this parser is not allowed to have.
  await page.evaluate(() => {
    globalThis.__hub.games = [
      { id: 'gameoflife', title: 'The Game of Life', path: 'gameoflife/' },
      { id: 'hyperdagger', title: 'Hyper Dagger', path: 'hyperdagger/' },
    ];
  });
  await page.evaluate(() => globalThis.__tokoChat.type('say the whole thing'));
  await settle();
  ok('a stop word does not match a cabinet',
    /THE VERB FIRST[\s\S]*GO MAKE YOUR OWN/.test(await logText()));

  // Same failure one layer up, and it survived the stop-list fix: GAME is not
  // a stop word, so "WHAT MAKES A GOOD GAME?" was answered with the CABINET
  // The Game of Life. One ordinary title word is not a cabinet name — and
  // "ordinary" is asked of the corpus rather than hand-listed: a word Toko
  // already uses in a question of his own needs a second word to agree.
  await page.evaluate(() => globalThis.__tokoChat.type('what makes a good game'));
  await settle();
  ok('one common title word does not name a cabinet',
    /THE VERB\.?\s*$|RUN\. FIRE\./m.test(await logText())
    && !/▸ THE GAME OF LIFE[\s\S]*$/.test((await logText()).split('WHAT MAKES A GOOD GAME').pop()));
  // but a real name still gets there in one go
  await page.evaluate(() => globalThis.__tokoChat.type('the game of life'));
  await settle();
  ok('and a real cabinet name still does',
    /THE QUIET ONE|SENDING YOU|SIGNAL OFF|DO NOT SIGN/.test(await logText()));

  // The routing step, and the reason the counter can be the front door for
  // all of it: a note taken in front of a cabinet files under THAT GAME —
  // the same `game` field every other feedback surface here uses — and
  // carries what he was talking about when you wrote it. A note that says
  // "this is broken" is worth nothing without that.
  await page.evaluate(() => {
    globalThis.__hub.feedback = { sent: [], send(e) { this.sent.push(e); return 'sent'; } };
  });
  await page.evaluate(() => globalThis.__tokoChat.type('what about hyper dagger'));
  await settle();
  await page.click('.toko-chat .tc-tell');
  await page.waitForSelector('.toko-chat .tc-note textarea', { timeout: 4000 });
  await page.fill('.toko-chat .tc-note textarea', 'the serpent is unfair from behind');
  await page.click('.toko-chat .tc-note button');
  await settle();
  const filed = await page.evaluate(() => globalThis.__hub.feedback.sent[0]);
  ok('a note in front of a cabinet files under that cabinet',
    filed && filed.game === 'hyperdagger', JSON.stringify(filed));
  ok('and carries what he was talking about',
    filed && filed.topic === 'about:hyperdagger', String(filed && filed.topic));

  // ── somebody else's games ──────────────────────────────────────────────
  // The receipts for the mantra. Same rack mechanic as the cabinets, minus
  // the link — there is nowhere on this floor to send you for a game he did
  // not make, and a Play button that went somewhere would be a shop move.
  await page.evaluate(() => globalThis.__tokoChat.say('faves'));
  await settle();
  const rackF = await page.evaluate(() =>
    [...document.querySelectorAll('.toko-chat .tc-menu.is-yours button')].map(b => b.textContent));
  ok('he racks up what he plays', rackF.length >= 6, String(rackF.length));
  await page.keyboard.press('1');
  await settle();
  ok('picking one gets his line and the year',
    /THE DISKARMOR/.test(await logText())
    && await page.evaluate(() =>
      [...document.querySelectorAll('.toko-chat .tc-score')].some(n => /1986/.test(n.textContent))));
  ok('and it hands the menu back', await page.evaluate(() =>
    !globalThis.__tokoChat.asking()
    && document.querySelectorAll('.toko-chat .tc-menu button').length > 0));
  ok('no Play link for a game he did not make',
    await page.evaluate(() => {
      const a = [...document.querySelectorAll('.toko-chat .tc-go')].pop();
      return !a || !/RYGAR/i.test(a.textContent);
    }));
  await page.evaluate(() => globalThis.__tokoChat.type('chrono trigger'));
  await settle();
  ok('and naming one at the parser reaches it',
    /NO RANDOM BATTLES/.test(await logText()));

  // ── reading your own notes back ────────────────────────────────────────
  // Feedback you cannot see again is a suggestion box with a lock on it.
  await page.evaluate(() => {
    globalThis.__hub.feedback = {
      archive: () => [{ ts: Date.parse('2026-07-20'), note: 'the eyes look right now' }],
      send: () => 'sent',
    };
  });
  await page.evaluate(() => globalThis.__tokoChat.say('mine'));
  await settle();
  ok('he reads your own notes back to you',
    await page.evaluate(() => {
      const rows = [...document.querySelectorAll('.toko-chat .tc-score')].map(n => n.textContent);
      return rows.some(r => /2026-07-20/.test(r) && /eyes look right now/.test(r));
    }));
  await page.evaluate(() => { globalThis.__hub.feedback = { archive: () => [], send: () => 'sent' }; });
  await page.evaluate(() => globalThis.__tokoChat.say('mine'));
  await settle();
  ok('and says so when there are none', /THE BOX IS EMPTY/.test(await logText()));

  // ── and what changed because of it ─────────────────────────────────────
  // The other half of the note box: a suggestion box nobody answers stops
  // getting used. The log is hand-kept and never claims you asked — but it
  // does check whether you left a note about that cabinet, ONCE, because
  // said against every line it stops being an acknowledgement and becomes
  // flattery.
  await page.evaluate(() => {
    globalThis.__hub.feedback = {
      archive: () => [{ ts: Date.now(), game: 'hub', note: 'home button does nothing on my phone' }],
      send: () => 'sent',
    };
  });
  await page.evaluate(() => globalThis.__tokoChat.say('changed'));
  await settle();
  const chg = await page.evaluate(() => ({
    entries: document.querySelectorAll('.toko-chat .tc-score').length,
    yours: document.querySelectorAll('.toko-chat .tc-you-quiet').length,
    text: document.querySelector('.toko-chat .tc-log').textContent,
  }));
  ok('he reads out what actually changed', chg.entries >= 3, String(chg.entries));
  ok('and flags a game you noted about exactly once', chg.yours === 1, String(chg.yours));
  ok('the log never claims you asked for it',
    !/YOU ASKED FOR/i.test(chg.text) && !/BECAUSE YOU/i.test(chg.text));

  // ── the hour, and the menu it gates ────────────────────────────────────
  const clock = await page.evaluate(async () => {
    const d = await import('/toko/js/dialogue.js');
    const ids = h => d.menu(new Set(d.TOPICS.map(t => t.id)), new Set(), { hour: h })
      .map(t => t.id);
    return {
      night: ids(2).includes('late'),
      noon: ids(13).includes('late'),
      lateGreeting: d.greeting({ visits: 1, hour: 2 }).join(' '),
      dayGreeting: d.greeting({ visits: 1, hour: 13 }).join(' '),
      remembers: d.greeting({ visits: 4, hour: 13, last: 'mask' }).join(' '),
      // the back room is not opened by any one topic — you have to have dug
      shallow: ids(13).includes('back'),
      deep: d.menu(new Set(d.TOPICS.map(t => t.id)),
        new Set(d.TOPICS.slice(0, 10).map(t => t.id)), { hour: 13 }).map(t => t.id).includes('back'),
    };
  });
  ok('one topic only exists at night', clock.night && !clock.noon);
  ok('and he greets you differently at 2am', clock.lateGreeting !== clock.dayGreeting);
  ok('he remembers the last thing you asked', /MASK/.test(clock.remembers), clock.remembers);
  ok('the back room stays shut until you have dug', !clock.shallow && clock.deep);

  // fresh branches sort to the top, because the menu only shows nine and a
  // branch pushed off the bottom of the list that opened it is a dead branch
  ok('what he just opened comes first',
    await page.evaluate(async () => {
      const d = await import('/toko/js/dialogue.js');
      const ids = d.menu(new Set(d.TOPICS.map(t => t.id)), new Set(),
        { hour: 13, fresh: new Set(['clusters']) }).map(t => t.id);
      return ids[0] === 'clusters';
    }));

  // the tick: off until asked for, and remembered
  const snd = await page.evaluate(() => {
    const b = document.querySelector('.toko-chat .tc-snd');
    const before = b.textContent;
    b.click();
    return { before, after: b.textContent, pressed: b.getAttribute('aria-pressed'),
             stored: JSON.parse(localStorage.getItem('tokoCounter') || '{}').tick };
  });
  ok('the typing tick is off by default', /OFF/.test(snd.before), snd.before);
  ok('and can be switched on', /ON/.test(snd.after) && snd.pressed === 'true');
  ok('and is remembered', snd.stored === true);
  await page.evaluate(() => document.querySelector('.toko-chat .tc-snd').click());

  // the goodbye topic must close the counter even when its typing is skipped
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('.toko-chat .tc-menu button')]
      .find(x => /GO MAKE SOMETHING/.test(x.textContent));
    b.click();
  });
  await page.waitForTimeout(80);
  await page.evaluate(() => document.querySelector('.toko-chat .tc-log').click());
  await page.waitForTimeout(1200);
  ok('goodbye closes the counter even when skipped',
    await page.evaluate(() => !document.querySelector('.toko-chat').classList.contains('is-open')));

  await page.keyboard.press('Escape');
  ok('board still clean after the counter', page.__errs.length === 0, page.__errs.join(' | '));

  // ── three languages ────────────────────────────────────────────────────
  // The arcade is fi/en/ja, so the counter is. English is the source and a
  // pack overrides it by topic id; the two things worth guarding are that
  // NOTHING is left untranslated (a pack that half-lands reads worse than no
  // pack) and that a missing key falls back to English rather than blanking.
  const langs = await page.evaluate(async () => {
    const d = await import('/toko/js/dialogue.js');
    const out = {};
    for (const code of ['fi', 'ja']) {
      d.setLang(code);
      out[code] = {
        sameQ: d.TOPICS.filter(t => d.say(t).q === t.q).map(t => t.id),
        sameA: d.TOPICS.filter(t => d.say(t).a === t.a).map(t => t.id),
        greet: d.greeting({ visits: 1, hour: 13 }).join(' '),
        hint: d.u('HINT'),
        // his question's options come from the pack too
        opt: (() => {
          const me = d.TOPICS.find(t => t.id === 'me');
          return d.sayOption(me, 0).q !== me.asks[0].q;
        })(),
        // a key the pack does not define must fall back, not blank
        fallback: d.L('SCOREBOARD_MISSING_ON_PURPOSE') === undefined,
      };
    }
    d.setLang('en');
    out.en = { greet: d.greeting({ visits: 1, hour: 13 }).join(' '), hint: d.u('HINT') };
    return out;
  });
  for (const code of ['fi', 'ja']) {
    ok(`${code}: every topic is translated`,
      langs[code].sameQ.length === 0 && langs[code].sameA.length === 0,
      'q: ' + langs[code].sameQ.join(',') + ' a: ' + langs[code].sameA.join(','));
    ok(`${code}: the greeting and the chrome follow`,
      langs[code].greet !== langs.en.greet && langs[code].hint !== langs.en.hint);
    ok(`${code}: his own question's options follow`, langs[code].opt);
  }
  // The parser has to actually work in the language it claims to. Two things
  // went wrong here and both were silent:
  //   · the tokeniser matched /[A-Z']+/, which has no Ä or Ö in it, so
  //     "TIEDÄ" became "TIED" and every Finnish key with an umlaut was
  //     unmatchable — while the fragments left behind collided with unrelated
  //     topics and answered them confidently.
  //   · a KEYS entry with a space in it can never match a whitespace
  //     tokeniser, so it is dead weight that reads like coverage.
  const fi = await page.evaluate(async () => {
    const d = await import('/toko/js/dialogue.js');
    const { FI } = await import('/toko/js/dialogue.fi.js');
    d.setLang('fi');
    const hit = q => (d.find(q) || {}).id || null;
    const out = {
      multiword: Object.entries(FI.KEYS)
        .flatMap(([id, ws]) => ws.filter(w => /\s/.test(w)).map(w => id + ':' + w)),
      umlaut: hit('käytätkö tekoälyä'),
      mask: hit('miksi naamio'),
      mantra: hit('mikä tekee hyvän pelin'),
      // ordinary Finnish function words must NOT be enough to score a match
      noise: hit('en tiedä mitään'),
      noise2: hit('se on minun'),
    };
    d.setLang('en');
    return out;
  });
  ok('fi: no key has a space in it', fi.multiword.length === 0, fi.multiword.join(', '));
  ok('fi: umlauts survive the tokeniser', fi.umlaut === 'ai', String(fi.umlaut));
  ok('fi: it reaches the right topic', fi.mask === 'mask' && fi.mantra === 'mantra',
    `${fi.mask} / ${fi.mantra}`);
  ok('fi: function words alone do not score a match',
    fi.noise === null && fi.noise2 === null, `${fi.noise} / ${fi.noise2}`);

  // Every cabinet he has a line for must have it in ALL THREE, or a Finnish
  // player gets an English paragraph in the middle of a Finnish answer. A
  // cabinet with NO line anywhere is fine — that falls back to its tagline
  // by design — but a half-translated one is not.
  const notes = await page.evaluate(async () => {
    const d = await import('/toko/js/dialogue.js');
    const seen = {};
    for (const code of ['en', 'fi', 'ja']) { d.setLang(code); seen[code] = Object.keys(d.L('GAME_NOTES')); }
    d.setLang('en');
    return {
      missing: seen.en.filter(id => !seen.fi.includes(id) || !seen.ja.includes(id)),
      extra: [...seen.fi, ...seen.ja].filter(id => !seen.en.includes(id)),
      count: seen.en.length,
    };
  });
  ok('every cabinet line exists in all three languages',
    notes.missing.length === 0, notes.missing.join(', '));
  ok('and no pack invents a cabinet English does not have',
    notes.extra.length === 0, notes.extra.join(', '));

  // Same rule for the games he did not make: an entry present in English and
  // missing from a pack drops an English paragraph into a Finnish answer.
  const fav = await page.evaluate(async () => {
    const d = await import('/toko/js/dialogue.js');
    const seen = {};
    for (const code of ['en', 'fi', 'ja']) {
      d.setLang(code);
      seen[code] = d.L('FAVOURITES').map(f => f.id);
    }
    d.setLang('en');
    return { en: seen.en, missing: seen.en.filter(i => !seen.fi.includes(i) || !seen.ja.includes(i)) };
  });
  ok('every favourite exists in all three languages',
    fav.missing.length === 0, fav.missing.join(', '));

  // A DUPLICATE KEY in an object literal is not an error in JavaScript — the
  // later one silently wins. Flash Prince was written twice in all three
  // packs, once by hand and once by a tool, and the hand-written line was the
  // one being thrown away. Nothing catches that at runtime, so it is caught
  // here, by reading the source rather than the object.
  // Strings first, then braces. `{x}` and `{n}` are real interpolation marks
  // inside these files, so counting braces over raw source walks straight off
  // the end of a table; blanking string bodies (and comments) first makes the
  // depth honest. `a:` and `opens:` legitimately repeat across topics, which
  // is why this scopes to ONE named table at a time rather than the file.
  const blanked = (src) => {
    let out = '', i = 0;
    while (i < src.length) {
      const c = src[i];
      if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
      if (c === '/' && src[i + 1] === '*') { const e = src.indexOf('*/', i); i = e < 0 ? src.length : e + 2; continue; }
      if (c === "'" || c === '"' || c === '`') {
        const q = c; out += q; i++;
        while (i < src.length && src[i] !== q) { if (src[i] === '\\') i++; i++; }
        out += q; i++; continue;
      }
      out += c; i++;
    }
    return out;
  };
  const dupesIn = (src, table) => {
    const m = new RegExp('\\b' + table + '\\s*[:=]\\s*\\{').exec(src);
    if (!m) return [];
    let depth = 0, start = m.index + m[0].length - 1, end = src.length;
    for (let i = start; i < src.length; i++) {
      if (src[i] === '{') depth++;
      else if (src[i] === '}' && --depth === 0) { end = i; break; }
    }
    const body = src.slice(start + 1, end);
    const seen = new Set(), dup = [];
    let d = 0;
    for (const mm of body.matchAll(/[{}]|([A-Za-z_][A-Za-z0-9_]*)\s*:/g)) {
      if (mm[0] === '{') { d++; continue; }
      if (mm[0] === '}') { d--; continue; }
      if (d !== 0) continue;                       // nested object, not ours
      if (seen.has(mm[1])) dup.push(table + '.' + mm[1]);
      seen.add(mm[1]);
    }
    return dup;
  };
  const dupes = [];
  for (const file of ['dialogue.js', 'dialogue.fi.js', 'dialogue.ja.js']) {
    const src = blanked(fs.readFileSync(path.join(ROOT, 'toko', 'js', file), 'utf8'));
    for (const table of ['GAME_NOTES', 'KEYS', 'UI', 'T']) {
      for (const d of dupesIn(src, table)) dupes.push(file + ' ' + d);
    }
  }
  ok('no table declares the same key twice', dupes.length === 0, dupes.join(', '));

  // Japanese does not space its words, so the whitespace tokeniser sees one
  // long run and matches nothing. That pack sets `substring: true` and the
  // parser asks a different question — does this key APPEAR in what you
  // typed. The risk flips with it: a blunt matcher will happily answer
  // ANYTHING, so what is guarded here is that it still SAYS NO.
  const ja = await page.evaluate(async () => {
    const d = await import('/toko/js/dialogue.js');
    d.setLang('ja');
    const hit = q => (d.find(q) || {}).id || null;
    const out = {
      mask: hit('なぜ仮面をつけてるんだ'),
      mantra: hit('良いゲームとは何だ'),
      note: hit('言いたいことがある'),
      steal: hit('コードをもらってもいいか'),
      // unrelated Japanese, and a single character, must both come back empty
      weather: hit('今日はいい天気だ'),
      one: hit('あ'),
      empty: hit(''),
    };
    d.setLang('en');
    return out;
  });
  ok('ja: the parser reaches the right topic',
    ja.mask === 'mask' && ja.mantra === 'mantra' && ja.note === 'note' && ja.steal === 'steal',
    `${ja.mask} ${ja.mantra} ${ja.note} ${ja.steal}`);
  // NOTHING may be left in English once a pack is picked. The three CHANGED
  // entries added the day the badge became a door shipped English-only in
  // both packs, and nothing caught it: the counter falls back per key, which
  // is the right behaviour and also completely silent. scripts/ja-review.mjs
  // is what found them, and this is what stops it happening again.
  const leaks = await page.evaluate(async () => {
    const d = await import('/toko/js/dialogue.js');
    const CJK = /[\u3040-\u30ff\u3400-\u9fff]/;
    const out = { fi: [], ja: [] };
    for (const [lang, script] of [['fi', /[A-Za-z]/], ['ja', CJK]]) {
      d.setLang(lang);
      const has = v => script.test(JSON.stringify(v ?? ''));
      for (const t of d.TOPICS) {
        const said = d.say(t);
        if (!has(said.q)) out[lang].push(t.id + '.q');
        if (!has(said.a)) out[lang].push(t.id + '.a');
      }
      for (const k of ['GREETING', 'LATE', 'BACK_FROM', 'ASIDES', 'MISSES', 'NOTED',
        'CHANGED', 'GAME_NOTES', 'FAVOURITES']) {
        const v = d.L(k);
        if (Array.isArray(v)) v.forEach((row, i) => { if (!has(row)) out[lang].push(`${k}[${i}]`); });
        else if (v && typeof v === 'object') {
          for (const [id, val] of Object.entries(v)) if (!has(val)) out[lang].push(`${k}.${id}`);
        } else if (!has(v)) out[lang].push(k);
      }
    }
    d.setLang('en');
    return out;
  });
  ok(`nothing is left in English in the Japanese pack${leaks.ja.length ? ' — ' + leaks.ja.slice(0, 4) : ''}`,
    leaks.ja.length === 0);

  // A pack that is SHORTER than English is the other half of the same bug, and
  // the quieter half: L() hands back the pack's whole array, so five entries
  // added to CHANGED in English simply never appear in Finnish or Japanese —
  // nothing is untranslated, there is just less of it. That is exactly what
  // happened the day the owner's August entries landed.
  const parity = await page.evaluate(async () => {
    const d = await import('/toko/js/dialogue.js');
    d.setLang('en');
    const en = {
      CHANGED: d.L('CHANGED').length,
      FAVOURITES: d.L('FAVOURITES').length,
      GAME_NOTES: Object.keys(d.L('GAME_NOTES')).sort().join(),
    };
    const out = {};
    for (const lang of ['fi', 'ja']) {
      d.setLang(lang);
      out[lang] = {
        CHANGED: d.L('CHANGED').length,
        FAVOURITES: d.L('FAVOURITES').length,
        GAME_NOTES: Object.keys(d.L('GAME_NOTES')).sort().join(),
      };
    }
    d.setLang('en');
    return { en, ...out };
  });
  for (const lang of ['fi', 'ja']) {
    ok(`${lang}: every entry English has, the pack has too `
      + `(changed ${parity[lang].CHANGED}/${parity.en.CHANGED}, `
      + `faves ${parity[lang].FAVOURITES}/${parity.en.FAVOURITES})`,
      parity[lang].CHANGED === parity.en.CHANGED
      && parity[lang].FAVOURITES === parity.en.FAVOURITES
      && parity[lang].GAME_NOTES === parity.en.GAME_NOTES);
  }

  ok('ja: and still says no to what it does not know',
    ja.weather === null && ja.one === null && ja.empty === null,
    `${ja.weather} / ${ja.one} / ${ja.empty}`);

  // and the switch actually reaches the live counter, driven the way the hub
  // drives it — by putting the code on <html lang>
  // Compared before/against/after rather than matched against particular
  // Finnish words: by this point in the run most `once` topics are spent, so
  // WHICH topics are on the menu is not knowable from here — only that they
  // are no longer the same words.
  const menuText = () => page.evaluate(() =>
    [...document.querySelectorAll('.toko-chat .tc-menu button')].map(b => b.textContent).join('|'));
  // the goodbye test just closed it, and a closed counter deliberately does
  // NOT repaint on a language change — there is nothing on screen to repaint
  await page.evaluate(() => globalThis.__tokoChat.open());
  await page.waitForTimeout(250);
  const beforeLang = await menuText();
  await page.evaluate(() => { document.documentElement.lang = 'fi'; });
  await page.waitForTimeout(250);
  const afterLang = await menuText();
  ok('changing <html lang> repaints the menu',
    afterLang !== beforeLang && afterLang.length > 0, afterLang.slice(0, 60));
  ok('and the transcript is NOT rewritten under you',
    await page.evaluate(() =>
      /WHO ARE YOU\?|SO YOU ARE A HYPOCRITE/.test(
        document.querySelector('.toko-chat .tc-log').textContent)));
  await page.evaluate(() => { document.documentElement.lang = 'en'; });
  await page.waitForTimeout(200);

  // ── the cache-buster reaches the whole chain ───────────────────────────
  // The arcade imports chat.js with a ?v= on it. A STATIC import cannot carry
  // that token onward, so for a while the bust stopped at the first file: a
  // returning visitor mid-deploy got the new chat.js against a stale
  // dialogue.js, the named imports were not there, the module failed to link,
  // and the counter did not render at all. Nothing catches that at runtime —
  // by then there is no counter to ask.
  {
    const tp = await newPage();
    const seen = [];
    tp.on('request', r => {
      const u = r.url();
      if (u.includes('/toko/js/')) seen.push(u.split('/toko/js/')[1]);
    });
    await tp.goto(base + '/toko/_tokentest.html', { waitUntil: 'networkidle' });
    await tp.waitForTimeout(600);
    const tokened = n => seen.some(u => u === n + '?v=99');
    ok('the ?v= reaches the dialogue tree', tokened('dialogue.js'), seen.join(' '));
    ok('and both language packs',
      tokened('dialogue.fi.js') && tokened('dialogue.ja.js'), seen.join(' '));
    ok('and mountChat is still synchronous',
      await tp.evaluate(() => typeof globalThis.__hub.chat.open === 'function'));
    ok('with no errors', tp.__errs.length === 0, tp.__errs.join(' | '));
    await tp.close();
  }

  // ── the deep link ──────────────────────────────────────────────────────
  // `#toko` opens the counter, so a link can point at the conversation and
  // not just the page it sits on.
  {
    const dl = await newPage();
    await dl.goto(base + '/toko/index.html#toko', { waitUntil: 'networkidle' });
    await dl.waitForTimeout(500);
    ok('#toko opens the counter',
      await dl.evaluate(() => document.querySelector('.toko-chat').classList.contains('is-open')));
    ok('and nothing errored on the way in', dl.__errs.length === 0, dl.__errs.join(' | '));
    await dl.close();
  }

  // ── the counter on a phone ─────────────────────────────────────────────
  // The panel is capped and clips, and an AUTO grid row sizes to its content
  // and overflows that cap instead of letting the child scroll — which hid
  // the bottom four topics AND the way out on a 390px screen. Desktop could
  // not see it, because at 1100px the menu runs three columns and fits.
  {
    const ph = await browser.newPage({
      viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
    });
    ph.__errs = [];
    ph.on('pageerror', e => ph.__errs.push('pageerror: ' + e.message));
    await ph.goto(base + '/toko/index.html', { waitUntil: 'networkidle' });
    await ph.click('.toko-chat .tc-bar');
    await ph.waitForTimeout(150);
    await ph.evaluate(() => document.querySelector('.toko-chat .tc-log').click());
    await ph.waitForSelector('.toko-chat .tc-menu button');
    await ph.waitForTimeout(200);
    const m = await ph.evaluate(() => {
      const menu = document.querySelector('.toko-chat .tc-menu');
      const panel = document.querySelector('.toko-chat .tc-panel');
      const btns = [...menu.querySelectorAll('button')];
      return {
        clipped: menu.getBoundingClientRect().bottom > panel.getBoundingClientRect().bottom + 1,
        short: btns.filter(b => b.getBoundingClientRect().height < 44).length,
        reachable: menu.scrollHeight <= menu.clientHeight + 1
          || getComputedStyle(menu).overflowY === 'auto',
        leave: btns.some(b => /MAKE SOMETHING/.test(b.textContent)),
        wide: document.documentElement.scrollWidth > 390,
      };
    });
    ok('phone: the menu is not clipped by the panel', !m.clipped);
    ok('phone: every topic still clears 44px', m.short === 0, String(m.short));
    ok('phone: anything below the fold of the menu can be scrolled to', m.reachable);
    ok('phone: the way out is on the menu', m.leave);
    ok('phone: nothing overflows sideways', !m.wide);
    ok('phone: no errors', ph.__errs.length === 0, ph.__errs.join(' | '));
    await ph.close();
  }

  // ── the version ────────────────────────────────────────────────────────
  // The counter shows a number it carries in code, so it is right offline.
  // The log is what scripts/versions.mjs reads for hub/versions.json. If the
  // two drift, one of them is lying to somebody.
  console.log('\nthe version');
  {
    const src = fs.readFileSync(path.join(ROOT, 'toko/js/dialogue.js'), 'utf8');
    const code = src.match(/export const VERSION = (\d+)/);
    const log = fs.readFileSync(path.join(ROOT, 'toko/VERSIONS.md'), 'utf8')
      .match(/^##\s*v(\d+)/m);
    ok('dialogue.js states a version', !!code);
    ok('VERSIONS.md has a top entry', !!log);
    ok('the code and the log agree', code && log && code[1] === log[1],
      `code v${code && code[1]} · log v${log && log[1]}`);
    const shown = await page.textContent('.toko-chat .tc-ver').catch(() => null);
    ok('the counter shows it', shown === 'V' + (code && code[1]), String(shown));
  }

  // ── the badge is the way to the counter ────────────────────────────────
  // Signing a game is only half of it. The other half is that the signature
  // is the shortest path from "that boss is unfair" to saying so.
  console.log('\nthe badge, from inside a game');
  {
    // A game that passes nothing: the badge leaves for the arcade's counter.
    const p = await newPage();
    await p.goto(`${base}/paperboy/index.html`, { waitUntil: 'domcontentloaded' });
    await p.waitForTimeout(1200);
    await Promise.all([
      p.waitForNavigation({ waitUntil: 'domcontentloaded' }).catch(() => {}),
      p.click('.toko-signature'),
    ]);
    ok('clicking it leaves the game for the counter', /\/#toko$/.test(p.url()), p.url());
    await p.close();

    // A game that passes `open`: the badge opens him AT THE TABLE, in place,
    // over the paused run — the href stays for middle-click.
    //
    // In THIS game a cursor can never actually reach the badge: the menu
    // overlay (#msg, z 10) covers it (z 4), a run takes pointer lock so there
    // is no cursor, and the pause screen is #msg again. So the wiring is
    // proved by handing the badge the event it listens for, and the human
    // path — ASK TOKO on the pause screen — is proved with a real click.
    // In a try, because this needs a real run of a WebGL game: on a machine too
    // slow to start one it used to throw and take every check below with it.
    try {
    const q = await newPage();
    await q.goto(`${base}/hyperdagger/index.html`, { waitUntil: 'domcontentloaded' });
    await q.waitForFunction(() => window.__hd && window.__hd.toko, null, { timeout: 20000 });
    await q.waitForTimeout(1200);
    await q.evaluate(() => localStorage.setItem('hyperDaggerSeenTips', '1'));
    await q.click('#startBtn');          // the menu has a START button; a click beside it does nothing
    await q.waitForFunction(() => window.__hd.debug.getState().state === 'playing', null, { timeout: 10000 });
    await q.waitForTimeout(600);
    const before = q.url();
    await q.evaluate(() => document.querySelector('.toko-signature')
      .dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, button: 0 })));
    const seated = await q.waitForFunction(
      () => document.querySelector('.toko-table .toko-chat.is-open'), null, { timeout: 20000 })
      .then(() => true, () => false);
    ok('with `open` the badge seats him at the table instead', seated);
    ok('and the game is still the page', q.url() === before, q.url());
    ok('the href still points at the arcade counter',
      /\/#toko$/.test(await q.evaluate(() => document.querySelector('.toko-signature').href)));
    ok('he knows which game he is standing in', seated
      && await q.evaluate(() => window.__hd.toko.table().chat().from()) === 'hyperdagger');
    ok('and the run paused under him', await q.evaluate(() =>
      getComputedStyle(document.getElementById('msg')).display !== 'none'));
    // his own rule: one Esc steps out of the field, the next one leaves him —
    // and the table goes with him on the same press
    for (let i = 0; i < 3 && await q.evaluate(() => !!document.querySelector('.toko-table')); i++) {
      await q.keyboard.press('Escape'); await q.waitForTimeout(250);
    }
    ok('Esc leaves the table', await q.evaluate(() => !document.querySelector('.toko-table')));
    // the human path: ASK TOKO on the pause screen, by a real click. First
    // give the page back its cursor the way a real Esc does: the click that
    // started the run took POINTER LOCK, and a locked page delivers every
    // real mouse event to the canvas at (0,0) — which is a tap on the floor,
    // which resumes the run. (That is also why Playwright reported
    // "#msg intercepts pointer events" for a button elementFromPoint could see.)
    await q.evaluate(() => document.pointerLockElement && document.exitPointerLock());
    await q.waitForTimeout(150);
    await q.click('#tokoBtn');
    const seatedAgain = await q.waitForFunction(
      () => document.querySelector('.toko-table .toko-chat.is-open'), null, { timeout: 20000 })
      .then(() => true, () => false);
    ok('ASK TOKO on the pause screen seats him by a real click', seatedAgain);
    await q.close();
    } catch (e) { ok('Hyper Dagger starts a run under this test', false, e.message.split('\n')[0]); }

    // and under a thumb it is a picture again, because bottom-left is where
    // that game puts the left stick
    const t = await browser.newPage({
      viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
    });
    await t.goto(`${base}/hyperdagger/index.html`, { waitUntil: 'domcontentloaded' });
    await t.waitForTimeout(1200);
    const inert = await t.evaluate(() => {
      const el = document.querySelector('.toko-signature');
      return el && { tag: el.tagName, pe: getComputedStyle(el).pointerEvents,
        coarse: !matchMedia('(pointer: fine)').matches };
    });
    ok('the phone really is a coarse pointer', inert && inert.coarse, JSON.stringify(inert));
    ok('under a thumb the badge takes no input',
      inert && inert.tag === 'DIV' && inert.pe === 'none', JSON.stringify(inert));
    await t.close();
  }

  // ── he knows which cabinet you just left ───────────────────────────────
  // Walked in from a game, not typed in: the referrer names it, and the note
  // that follows files under that game rather than under "the counter".
  console.log('\narriving from a cabinet');
  {
    const p = await newPage();
    await p.goto(`${base}/hyperdagger/index.html`, { waitUntil: 'domcontentloaded' });
    await p.waitForTimeout(900);
    await p.evaluate(() => {
      const a = document.createElement('a');
      a.id = 'to-counter';
      a.href = '/toko/_fromtest.html';
      a.textContent = 'counter';
      a.style.cssText = 'position:fixed;top:0;right:0;z-index:99999;color:#fff';
      document.body.append(a);
    });
    await Promise.all([
      p.waitForNavigation({ waitUntil: 'networkidle' }),
      p.click('#to-counter'),
    ]);
    await p.waitForSelector('.toko-chat .tc-bar');
    ok('the counter names the cabinet you just left',
      /HYPER DAGGER/.test(await p.textContent('.toko-chat .tc-say')),
      await p.textContent('.toko-chat .tc-say'));
    ok('and says so when asked',
      await p.evaluate(() => globalThis.__hub.chat.from()) === 'hyperdagger');

    await p.click('.toko-chat .tc-bar');
    await p.waitForTimeout(150);
    await p.evaluate(() => document.querySelector('.toko-chat .tc-log').click());
    await p.waitForTimeout(150);
    const said = await p.textContent('.toko-chat .tc-log');
    ok('he opens on that game instead of a generic hello',
      /HYPER DAGGER/.test(said), said.trim().split('\n')[0]);
    ok('and offers to take a note about it', !!(await p.$('.toko-chat .tc-tell')));

    await p.click('.toko-chat .tc-tell');
    await p.fill('.toko-chat .tc-note textarea', 'the leviathan pull is unfair');
    await p.click('.toko-chat .tc-note button');
    await p.waitForTimeout(200);
    const sent = await p.evaluate(() => globalThis.__sent);
    ok('the note files under that cabinet', sent && sent.game === 'hyperdagger',
      JSON.stringify(sent));
    // the page started life inside hyperdagger, whose three.js comes off a
    // CDN this sandbox cannot reach — only errors naming our own files count
    const mine = p.__errs.filter(e => /toko\//.test(e));
    ok('nothing of ours errored on the way in', mine.length === 0, mine.join(' | '));
    await p.close();

    // Typed the address in, or came off a bookmark: no referrer, ordinary
    // greeting. It is a nicety, never a mechanism.
    const d = await newPage();
    await d.goto(`${base}/toko/_fromtest.html`, { waitUntil: 'networkidle' });
    ok('a cold arrival gets the ordinary cue',
      !/HYPER DAGGER/.test(await d.textContent('.toko-chat .tc-say')));
    ok('and names no cabinet', await d.evaluate(() => globalThis.__hub.chat.from()) === null);
    await d.close();
  }

  // ── the sting ──────────────────────────────────────────────────────────
  console.log('\nthe sting');
  await page.click('#b-sting');
  await page.waitForTimeout(500);
  ok('the sting is on screen', await page.evaluate(() => !!document.querySelector('div[role="img"] canvas')));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(600);
  ok('any key skips it and it removes itself',
    await page.evaluate(() => !document.querySelector('div[role="img"][style*="fixed"]')));
  ok('board still clean after the sting', page.__errs.length === 0, page.__errs.join(' | '));

  if (SHOTS) {
    fs.mkdirSync(path.join(ROOT, 'toko', 'test', 'shots'), { recursive: true });
    await page.screenshot({ path: path.join(ROOT, 'toko/test/shots/board.png'), fullPage: true });
  }
  await page.close();

  // ── every game that seats him at the table ─────────────────────────────
  // `sign({ table: true })` and nothing else: the badge opens the counter over
  // the game rather than leaving for the arcade, and toko/js/table.js works out
  // which cabinet it is standing in from the PATH — so this also catches a game
  // whose folder and catalogue entry have drifted apart.
  console.log('\nthe table, in every game that lays one');
  for (const [game, id] of TABLED) {
    const p = await newPage();
    const errs = [];
    p.on('pageerror', e => errs.push(String(e).slice(0, 120)));
    await p.goto(`${base}/${game}/index.html`, { waitUntil: 'domcontentloaded' });
    await p.waitForTimeout(1500);
    // the event the badge listens for. A real click is not always possible —
    // some of these cover their own corner with a title screen — and what is
    // under test is the wiring, not that game's z-index.
    await p.evaluate(() => document.querySelector('.toko-signature')
      .dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, button: 0 })));
    const seated = await p.waitForFunction(
      () => document.querySelector('.toko-table .toko-chat.is-open'), null, { timeout: 25000 })
      .then(() => true, () => false);
    ok(`${game}: the badge seats him at the table`, seated);
    if (seated) {
      const at = await p.evaluate(() => ({
        from: window.__tokoLastTable && window.__tokoLastTable.from,
        cat: (window.__hub && window.__hub.games || []).length,
        send: !!(window.__hub && window.__hub.feedback && window.__hub.feedback.send),
        focus: document.querySelector('.toko-table').contains(document.activeElement),
      }));
      ok(`${game}: he knows he is standing in ${id}`, at.from === id, String(at.from));
      ok(`${game}: the real catalogue and transport are there`, at.cat > 1 && at.send,
        `${at.cat} cabinets, send ${at.send}`);
      // a key typed at him must not also be a key in the game
      ok(`${game}: the table holds the focus`, at.focus);
      for (let i = 0; i < 3 && await p.evaluate(() => !!document.querySelector('.toko-table')); i++) {
        await p.keyboard.press('Escape'); await p.waitForTimeout(250);
      }
      ok(`${game}: Esc puts you back`, await p.evaluate(() => !document.querySelector('.toko-table')));
    }
    ok(`${game}: nothing of ours errored`,
      !errs.some(e => /toko|table|chat|signature/i.test(e)), errs.slice(0, 2).join(' | '));
    await p.close();
  }

  // ── every signed game ──────────────────────────────────────────────────
  for (const game of SIGNED) {
    console.log('\n' + game + ' (signed)');
    const p = await newPage();
    // three.js comes off a CDN; a sandbox with no egress must not fail the
    // signature check, so only errors that name our own files are fatal
    await p.goto(`${base}/${game}/index.html`, { waitUntil: 'domcontentloaded' });
    await p.waitForTimeout(1400);

    const sig = await p.evaluate(() => {
      const el = document.querySelector('.toko-signature');
      if (!el) return null;
      const cv = el.querySelector('canvas');
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
      let inked = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i] > 0) inked++;
      return {
        w: r.width, h: r.height, z: cs.zIndex, pe: cs.pointerEvents,
        art: cv.width + 'x' + cv.height, inked, tag: el.tagName,
        href: el.getAttribute('href'),
        offscreen: r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight,
      };
    });
    ok('the signature is attached', !!sig);
    if (sig) {
      ok('the badge has ink', sig.inked > 100, String(sig.inked));
      ok('it is at least 44px', Math.min(sig.w, sig.h) >= 44, `${sig.w}×${sig.h}`);
      ok('it sits under the HUD', sig.z === '4', sig.z);
      ok('it is on screen', !sig.offscreen);
      // With a cursor it is the way to the counter — the whole point of
      // signing a game is that you can say something about it from inside it.
      ok('with a cursor it is a link to the counter',
        sig.tag === 'A' && /\/#toko$/.test(sig.href || ''), sig.tag + ' ' + sig.href);
      ok('and it takes input', sig.pe === 'auto', sig.pe);
    }
    const mine = p.__errs.filter(e => /toko\//.test(e));
    ok('no errors from toko/', mine.length === 0, mine.join(' | '));
    if (SHOTS) await p.screenshot({ path: path.join(ROOT, `toko/test/shots/${game}.png`) });
    await p.close();
  }

  await browser.close();
  s.close();

  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
