// node scripts/tape.cjs <cabinet id> [--draft] [--keep] [--site <root>]
//
// Films a game for the arcade's big screen and its cover: writes
// hub/tapes/<id>.mp4 (a few seconds of real play, silent, 640x360) and
// hub/tapes/<id>.jpg (the still shown before it, and instead of it for people
// who asked for less motion). hub/attract.js plays them.
//
//   NODE_PATH=$(npm root -g) node scripts/tape.cjs turf --site ../site
//
// --site is the tree the games are read from (an unpacked gh-pages: that is the
// only place every cabinet exists). The address comes from that tree's
// hub/games.js. What to film is a small script, scripts/tapes/<id>.cjs:
//
//   module.exports = {
//     url: '?seed=6',                 // added to the cabinet's path
//     async before(page, root) { ... }, // optional, before the page loads (page.route)
//     async ready(p) { ... },         // real time still runs: wait for loading
//     async start(p) { ... },         // the clock is held: get past the menus
//     shots: [                        // one after the other, cut hard
//       { frames: 90, async setup(p) {}, async frame(p, i) {} },
//     ],
//     still: 40,                      // which frame becomes the still
//   };
//
// The page runs on a fake clock: one filmed frame is exactly 1/30 s of the
// game's time however long it took to draw, so a slow machine still films
// smooth motion. The clock covers performance.now, Date, setTimeout,
// setInterval and requestAnimationFrame. (A game driven by a CSS animation or a
// video will not follow it.)
//
// Helpers: p.page (the Playwright page), p.run(ms) let time pass unfilmed,
// p.press(key, ms), p.down(key), p.up(key), p.eval(fn, arg),
// p.pad({ a, b, x, y, lb, rb, lt, rt, start, axes: [lx, ly, rx, ry] }) holds a
// fake standard gamepad in that state (p.pad(null) unplugs it),
// p.hide('css selector') hides words that would be unreadable on a small screen.
//
// The rig is the Sharez disk's (tools/tape.cjs there); a fix to one is a fix to
// both. Needs playwright and ffmpeg. --draft films every third frame, quickly.

const http = require('node:http'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');

const REPO = path.resolve(__dirname, '..'), args = process.argv.slice(2), at = args.indexOf('--site');
const ROOT = path.resolve(at >= 0 ? args.splice(at, 2)[1] : REPO), id = args.find((a) => !a.startsWith('--')) || '';
const draft = args.includes('--draft'), keep = args.includes('--keep');
const W = 960, H = 540, FPS = 30, MAX = 600 * 1024, OUT = path.join(REPO, 'hub/tapes');
if (!id || !fs.existsSync(path.join(__dirname, 'tapes', `${id}.cjs`))) { console.log('usage: node scripts/tape.cjs <cabinet id> --site <root>   (needs scripts/tapes/<id>.cjs)'); process.exit(1); }
const tape = require(path.join(__dirname, 'tapes', `${id}.cjs`));

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});

// runs before the program does: the clock, and a gamepad that can be set
function fake() {
  const real = { raf: window.requestAnimationFrame.bind(window), to: window.setTimeout.bind(window) };
  let now = 0, n = 0, held = false, t0 = performance.now();
  const wall0 = Date.now(), rnow = performance.now.bind(performance), queue = new Map(), frames = new Map();
  const time = () => (held ? now : rnow() - t0);
  performance.now = time;
  const RD = Date;
  window.Date = class extends RD { constructor(...a) { if (a.length) super(...a); else super(wall0 + time()); } static now() { return wall0 + time(); } };
  window.setTimeout = (fn, ms = 0, ...a) => { if (!held) return real.to(fn, ms, ...a); const k = 1e6 + ++n; queue.set(k, { at: now + Math.max(0, +ms || 0), fn, a }); return k; };
  window.setInterval = ((si) => (fn, ms = 0, ...a) => { if (!held) return si(fn, ms, ...a); const k = 1e6 + ++n; queue.set(k, { at: now + Math.max(1, +ms || 1), fn, a, every: Math.max(1, +ms || 1) }); return k; })(window.setInterval.bind(window));
  for (const c of ['clearTimeout', 'clearInterval']) { const o = window[c].bind(window); window[c] = (k) => { if (!queue.delete(k)) o(k); }; }
  // before the clock is held, callbacks run live but are remembered, so the
  // loop a program already started is picked up when time stops being real
  window.requestAnimationFrame = (fn) => { const k = 1e6 + ++n; frames.set(k, fn); if (!held) real.raf(() => { if (!held && frames.delete(k)) fn(time()); }); return k; };
  window.cancelAnimationFrame = (k) => { frames.delete(k); };
  window.__tape = {
    hold() { now = time(); held = true; },
    step(ms, raf = true) {
      const end = now + ms;
      for (;;) {
        let best = null, key;
        for (const [k, q] of queue) if (q.at <= end && (!best || q.at < best.at)) { best = q; key = k; }
        if (!best) break;
        now = Math.max(now, best.at);
        if (best.every) best.at += best.every; else queue.delete(key);
        if (typeof best.fn === 'function') best.fn(...best.a);
      }
      now = end;
      if (raf) { const go = [...frames.values()]; frames.clear(); for (const f of go) f(now); }
    },
  };
  let pad = null;
  window.__pad = (s) => {
    if (!s) { pad = null; return; }
    const names = ['a', 'b', 'x', 'y', 'lb', 'rb', 'lt', 'rt', 'select', 'start', 'ls', 'rs', 'up', 'down', 'left', 'right', 'home'];
    const fresh = !pad;
    pad = { id: 'Tape Pad (STANDARD GAMEPAD)', index: 0, connected: true, mapping: 'standard', timestamp: time(), axes: s.axes || [0, 0, 0, 0], buttons: names.map((k) => ({ pressed: !!s[k], touched: !!s[k], value: +(s[k] || 0) })) };
    if (fresh) { const e = new Event('gamepadconnected'); e.gamepad = pad; window.dispatchEvent(e); }
  };
  navigator.getGamepads = () => (pad ? [pad] : []);
}

(async () => {
  const { GAMES } = await import(require('node:url').pathToFileURL(path.join(ROOT, 'hub/games.js')).href);
  const game = GAMES.find((g) => g.id === id) || { path: `${id}/` };
  await new Promise((r) => server.listen(0, r));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `tape-${id}-`));
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  page.on('pageerror', (e) => console.log('page error:', e.message.slice(0, 200)));
  await page.addInitScript(fake);
  if (tape.before) await tape.before(page, ROOT);        // before the page loads: files a game fetches from elsewhere
  await page.goto(`http://127.0.0.1:${server.address().port}/${tape.path || game.path}${tape.url || ''}`, { waitUntil: 'load' });
  const p = {
    page, W, H, FPS,
    eval: (fn, a) => page.evaluate(fn, a),
    run: async (ms) => { for (let t = 0; t < ms; t += 1000 / FPS) await page.evaluate((d) => __tape.step(d), 1000 / FPS); },
    down: (k) => page.keyboard.down(k), up: (k) => page.keyboard.up(k),
    press: async (k, ms = 100) => { await page.keyboard.down(k); await p.run(ms); await page.keyboard.up(k); },
    pad: (s) => page.evaluate((x) => __pad(x), s),
    hide: (css) => page.addStyleTag({ content: `${css} { visibility: hidden !important; }` }),
    hold: () => page.evaluate(() => __tape.hold()),
  };
  await p.hide('.arcade-home, .arcade-touch, .arcade-toko, .toko-signature');
  if (tape.ready) await tape.ready(p);                    // real time still runs here: wait for loading
  await p.hold();
  if (tape.start) await tape.start(p);
  let n = 0; const every = draft ? 3 : 1, t0 = Date.now();
  for (const shot of tape.shots) {
    if (shot.setup) await shot.setup(p);
    for (let i = 0; i < shot.frames; i++) {
      if (shot.frame) await shot.frame(p, i);
      await page.evaluate((d) => __tape.step(d), (1000 / FPS) * (shot.speed || 1));
      if (n % every === 0) await page.screenshot({ path: path.join(dir, `${String(n / every).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 94 });
      n++;
    }
  }
  await browser.close(); server.close();
  console.log(`${n} frames, ${(n / FPS).toFixed(1)} s of tape, filmed in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  const out = path.join(dir, draft ? 'draft.mp4' : 'tape.mp4'), pic = path.join(dir, 'tape.jpg');
  const ff = (...a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a]);
  for (let crf = 26; ; crf += 2) {
    ff('-framerate', String(FPS / every), '-i', path.join(dir, '%05d.jpg'), '-vf', 'scale=640:360:flags=area', '-c:v', 'libx264', '-preset', 'slow', '-crf', String(crf), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', out);
    const size = fs.statSync(out).size;
    if (size <= MAX || crf >= 38) { console.log(`${path.basename(out)}  ${(size / 1024).toFixed(0)} KB (crf ${crf})`); break; }
  }
  if (!draft) {                                           // both files at once, and only when both are finished
    ff('-i', path.join(dir, `${String(Math.min(tape.still || 0, n - 1)).padStart(5, '0')}.jpg`), '-vf', 'scale=640:360:flags=area', '-q:v', '5', pic);
    fs.mkdirSync(OUT, { recursive: true }); fs.copyFileSync(out, path.join(OUT, `${id}.mp4`)); fs.copyFileSync(pic, path.join(OUT, `${id}.jpg`));
    // what there is to play, for the page: read off the folder, never typed
    fs.writeFileSync(path.join(OUT, 'tapes.json'), JSON.stringify(fs.readdirSync(OUT).filter((f) => f.endsWith('.mp4')).map((f) => f.slice(0, -4)).sort()) + '\n');
  }
  if (keep || draft) console.log(`frames: ${dir}`); else fs.rmSync(dir, { recursive: true, force: true });
})().catch((e) => { console.error(e); process.exit(1); });
