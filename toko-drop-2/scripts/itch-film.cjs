// itch-film.cjs — films the itch trailer's shots off the real game, 30 frames a second, one folder of pictures a shot
// (v197; itch-cut.cjs joins them). `carve`, `carve2`, `laser`, `shotgun` and `burst` are staged: placed enemies and a
// nearer camera; the rest is the bot playing. Slow in a sandbox without a GPU: about 1.5 s a frame.
//   NODE_PATH=$(npm root -g) node scripts/itch-film.cjs . <outdir> all|flood,pincer [seconds at most]
const path = require('path'), http = require('http'), fs = require('fs'); const { chromium } = require('playwright');
const ROOT = path.resolve(process.argv[2]), OUT = process.argv[3], WANT = process.argv[4] === 'all' ? null : process.argv[4].split(','), CAP = Number(process.argv[5] || 99);
const W = 1280, H = 720, FPS = 30, BAR = 2.4;   // the title song: 100 bpm, a bar is 72 frames
const V = '?v=197';
const BOT = (seed, skill = 'expert') => `const { think, SKILLS, prng } = await import('/scripts/bot.mjs'); const mem = { quarry: null, lineup: null, seen: new WeakMap(), rnd: prng(${seed} * 31 + 7) }; const bot = (w) => think(w, mem, SKILLS.${skill});`;
const start = (world, seed, think = 'bot') => `localStorage.setItem('toko2.reached.arcade', '9'); localStorage.setItem('toko2.startAt.arcade', '${world}'); t.capPlay(${think}, ${seed}); t.capBegin('arcade'); for (let i = 0; i < 100 && t.state !== 'play'; i++) await nap(100); if (t.state !== 'play') return t.state;`;
const ahead = (warm, busy = 6) => `t.world.hero.invinc = 1e9; t.advance(${warm}); { const n = () => t.world.gels.filter((g) => g.alive && g.state === 'active').length; for (let i = 0; i < 40 && n() < ${busy}; i++) t.advance(0.5); } t.world.hero.invinc = 0; t.world.hero.mercy = 0; clearBan();`;
const fight = (world, seed, warm, busy) => BOT(seed) + start(world, seed) + ahead(warm, busy);
// a directed shot: the hero alone (or with what `js` puts down), walked by a path of [from, to, mx, mz, dash]
const stage = (world, seed, at, plan, js = '') => `window.__plan = ${JSON.stringify(plan)}; window.__s = 0; const drive = () => { const s = window.__s; let mx = 0, mz = 0, dash = false; for (const [a, b, x, z, d] of window.__plan) if (s >= a && s < b) { mx = x; mz = z; dash = !!d && s - a < 1 / 31; } window.__s += 1 / 30; return { mx, mz, ax: mx || 1, az: mz, aim: false, fire: false, dash }; };`
  + start(world, seed, 'drive') + `{ const w = t.world, h = w.hero; h.invinc = 1e9; t.advance(1.2); w.director = { step() {} }; if (w.dir) w.dir.queue = []; for (const g of w.gels) g.alive = false; w.gels.length = 0; w.bullets.length = 0; h.x = h.px = ${at[0]} * w.hx; h.z = h.pz = ${at[1]} * w.hz; h.vx = h.vz = 0; ${js} t.advance(0.2); h.invinc = 0; h.mercy = 0; clearBan(); window.__s = -4 / 30; }`;
const STAMPS = `const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)); const G = ['B', 'Cr', 'A', '-r', 'B', 'A', 'Sr', 'C', 'Br', 'A', 'A', 'Sr+', 'B', '-r', 'A', 'S', 'Ar', 'B', 'S', 'Sr+', 'S']; const st = {}; G.forEach((g, i) => { st['2026-12-' + String(i + 1).padStart(2, '0')] = g; }); put('toko2.stamps', st);
  put('toko2.week.2026-11-30', { best: 60000, tries: 3, grade: 'B' }); put('toko2.week.2026-12-07', { best: 90000, tries: 2, grade: 'A' }); put('toko2.week.2026-12-14', { best: 120000, tries: 1, grade: 'S' });
  ['A', 'S', 'A', 'B', 'S', 'S'].forEach((g, i) => put('toko2.daily.room.2026-12-' + (15 + i), { best: 40000, tries: 1, grade: g }));`;

// a scene of its own: the floor emptied, `js` puts bodies down, `think` drives, the camera where the shot wants it
const scene = (world, seed, think, js) => `let __think = () => ({ mx: 0, mz: 0, ax: 1, az: 0, aim: true, fire: false, dash: false }); ` + start(world, seed, '(w) => __think(w)') + `{ const w = t.world, h = w.hero; h.invinc = 1e9; t.advance(1.2); w.director = { step() {} }; if (w.dir) w.dir.queue = []; for (const g of w.gels) g.alive = false; w.gels.length = 0; w.bullets.length = 0; w.posts.length = 0; if (w.pk) { w.pk.gates.length = 0; w.pk.on = false; } api = (await import('/js/sim/world.js${V}')).api; const T0 = w.time; ${js} __think = (w) => { const h = w.hero, s = w.time - T0; h.grace = 600; ${think} }; clearBan(); }`;
const aimAt = (x, z) => `{ const a = Math.atan2(${z} - h.z, ${x} - h.x); return { mx: 0, mz: 0, ax: Math.cos(a), az: Math.sin(a), aim: true, fire: true, dash: false }; }`;
// one big cube, cut from one side to the other and back at its waist, the bullets walking across it
const carve = (world, seed, kind, fam, sweep) => ({ cam: [[0.6, 6.6, 9.4], [0.6, 0.6, 0.1], 34], noHud: true, js: scene(world, seed, `const g = window.__big; h.x = h.px = -5.2; h.z = h.pz = 2.4; if (g) { g.vx = g.vz = 0; g.x = g.px = 1.4; g.z = g.pz = 0; } h.weapon = { fam: '${fam}', level: 2 }; const z = 0.1 + Math.sin(s * ${sweep}) * 1.5; ` + aimAt('1.4', 'z'), `h.x = h.px = -5.2; h.z = h.pz = 2.4; window.__big = api.spawn(w, '${kind}', 1.4, 0, { appear: false, size: 5 }); t.idle(0.3);`) });
// a weapon into a crowd
const crowd = (fam) => ({ bars: 0.5, noHud: true, cam: [[0.4, 8.4, 10], [0.4, 0.2, 0.9], 34], js: scene(1, 1300, `h.x = h.px = -5; h.z = h.pz = 0.6; h.weapon = { fam: '${fam}', level: 2 }; const f = w.gels.filter((g) => g.alive).sort((a, b) => a.x - b.x)[0]; for (const g of w.gels) { g.vx = g.vz = 0; } ` + aimAt('(f?.x ?? 9)', '(f?.z ?? 0.6)'),
  `h.x = h.px = -5; h.z = h.pz = 0.6; for (let i = 0; i < 24; i++) { const g = api.spawn(w, ['yela', 'redd', 'bubbla'][i % 3], -0.6 + (i >> 2) * 1.35 + (i % 4 % 2) * 0.6, 0.6 + (i % 4 - 1.5) * 1.05, { appear: false }); g.hp = g.maxHp = i % 5 ? 2 : 3; }`) });
// world 1's own wave `n`, from its first second, played by the bot
const wave = (n, seed, off) => BOT(seed, 'average') + start(1, seed) + `t.world.hero.invinc = 1e9; for (let i = 0; i < 1600 && t.world.wave < ${n}; i++) t.advance(0.1); t.advance(${off}); t.world.hero.invinc = 0; t.world.hero.mercy = 0; clearBan();`;
const shaped = (world, shape, seed, off) => BOT(seed, 'average') + start(world, seed) + `t.world.hero.invinc = 1e9; for (let i = 0; i < 3000 && t.world.dir.shape !== '${shape}'; i++) t.advance(0.1); window.__boss = 'wave ' + t.world.wave + ' ' + t.world.dir.shape; t.advance(${off}); t.world.hero.invinc = 0; t.world.hero.mercy = 0; clearBan();`;
const W9 = (world, seed, warm, name, busy = 9) => ({ bars: 0.5, cap: 'NINE WORLDS', sub: name, js: fight(world, seed, warm, busy) });
const SHOTS = {
  carve:  { bars: 1.5, cap: 'CUT THEM APART', ...carve(1, 1201, 'yela', 'rapid', 2.6) },
  carve2: { bars: 1, cap: 'CUT THEM APART', ...carve(2, 1202, 'hoppa', 'shotgun', 2.2) },
  laser:  { cap: 'LASER', sub: 'GOES THROUGH', ...crowd('laser') },
  shotgun:{ cap: 'SHOTGUN', sub: 'GET CLOSE', ...crowd('shotgun') },
  burst:  { cap: 'BURST', sub: 'THUMPS, THEN WAITS', ...crowd('burst') },
  flood:  { bars: 1, cap: 'FROM ONE SIDE', js: BOT(1004) + start(4, 1004) + `t.world.hero.invinc = 1e9; t.advance(18.7); t.world.hero.invinc = 0; t.world.hero.mercy = 0; clearBan();` },
  pincer: { bars: 1, cap: 'FROM BOTH', js: shaped(6, 'pincer', 1, 1.2) },
  w2: W9(2, 1002, 20, 'DRIVEWAY'), w3: W9(3, 1003, 22, 'SEWER'), w5: W9(5, 1005, 22, 'BOILER'), w6: W9(6, 6106, 16, 'RIVER'), w7: W9(7, 1017, 18, 'ICE'), w8: W9(8, 1008, 20, 'THE DEEP'),
  stamp:  { bars: 1.25, menu: true, cap: '', js: `t.capPlay(null, 5); await t.room('first-swarm'); for (let i = 0; i < 80 && t.state !== 'play'; i++) await nap(100); t.loop(false); { const w = t.world; w.hero.invinc = 1e9; let g = 0; while (w.dir.t < w.dir.duration - 0.35 && !w.over && g++ < 2000) { if (w.dir.t < w.dir.duration - 14) t.advance(0.1); else t.idle(0.1); } w.hero.invinc = 0; w.score = 288700; }`, each: `if (!t.world.over) t.world.hero.grace = 600;` },
  cal:    { bars: 1, side: true, cap: 'A NEW ROOM\nEVERY DAY', sub: 'A GAUNTLET\nEVERY WEEK', js: `t.toMenu(); await nap(150); t.ui.openOptions(() => {}, { records: true }); t.ui.h.onRecords(); ${STAMPS} t.calendar('2026-12', '2026-12-21'); await nap(250); t.loop(false); document.getElementById('menu').style.zoom = '1.3';` },
  omega:  { bars: 2, css: '#menu{display:none!important}', zoom: 1.7, on: 'boss', cap: 'NINE BOSSES', capTo: 3.1,
            js: BOT(9909) + start(9, 9909) + `t.world.hero.invinc = 1e9; t.advance(3); t.bossWave(); t.advance(4); for (let i = 0; i < 60 && !t.world.gels.some((g) => g.alive && g.isBoss && g.state === 'active'); i++) t.advance(0.25);
              { const w = t.world, g = w.gels.find((g) => g.isBoss); for (const o of w.gels) if (o !== g) o.alive = false; w.gels = [g]; w.director = { step() {} }; w.bullets.length = 0; w.gelBullets = 0; g.x = g.px = 0; g.z = g.pz = -1; const h = w.hero; h.x = h.px = -5; h.z = h.pz = 3; h.invinc = 0; h.grace = 600; window.__boss = g.kind + ' r ' + g.r.toFixed(2) + ' hp ' + g.hp; window.__at = { x: 0, z: -1 }; } clearBan();`,
            each: `if (!t.world.over) t.world.hero.grace = 600; if (i === 18) { const g = t.world.gels.find((g) => g.isBoss); window.__at = { x: g.x, z: g.z }; g.flash = 0; const w = t.world, n = w.events.length; t.killBosses(); for (const e of w.events.slice(n)) t.event(e); w.bullets.length = 0; t.world.won = true; t.world.over = true; }` },
  end:    { bars: 2, js: fight(9, 1109, 27, 8) },
};

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp' };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
server.listen(0, async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  for (const [name, sg] of Object.entries(SHOTS)) {
    if (WANT && !WANT.includes(name)) continue;
    const t0 = Date.now(), dir = path.join(OUT, name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    await ctx.addInitScript((l) => { try { localStorage.setItem('toko2.lang', l); } catch {} }, sg.lang || 'en');
    const page = await ctx.newPage(); page.on('pageerror', (e) => console.log(name, 'PAGE ERROR', e.message)); page.on('console', (m) => { if (m.type() === 'error') console.log(name, 'console', m.text().slice(0, 200)); });
    try {
      await page.goto(`http://127.0.0.1:${server.address().port}/?webgl&nointro${sg.q || ''}`, { waitUntil: 'load' }); await page.waitForFunction(() => !!window.__toko?.ready, null, { timeout: 120000 });
      await page.waitForFunction(() => { const a = __toko.actors; return !!a.warmQueue && a.warmQueue.length === 0 && !a.warmHeld; }, null, { timeout: 180000 }).catch(() => console.log(name, 'not warmed'));
      const st = await page.evaluate(`(async () => { const t = __toko, T = t.tuning, nap = (ms) => new Promise((r) => setTimeout(r, ms));
        const css = document.createElement('style'); css.textContent = '#ver,#fault,#sticks,#fps,#pausebtn{display:none!important}${sg.ban ? '' : '#banner{display:none!important}'}${sg.noHud ? '#hud{display:none!important}' : ''}'
          + '#tcap{position:fixed;left:50%;bottom:6.5%;transform:translateX(-50%);z-index:20;text-align:center;pointer-events:none;width:max-content;max-width:94vw}'
          + '#tcap .t{font-size:44px;line-height:1.15;letter-spacing:.12em;color:#fff;white-space:pre-line;text-shadow:0 0 2px #000,0 0 3px #000,0 2px 10px rgba(0,0,0,.85)}'
          + '#tcap .s{margin-top:6px;font-size:22px;letter-spacing:.2em;color:#ffb468;white-space:pre-line;text-shadow:0 0 2px #000,0 0 3px #000,0 1px 6px rgba(0,0,0,.85)}'
          + '#tcap.side{left:3.5%;bottom:auto;top:34%;transform:none;text-align:left;max-width:25vw}#tcap.side .t{font-size:32px}#tcap.side .s{font-size:19px;line-height:1.6;letter-spacing:.12em}'; css.textContent += ${JSON.stringify(sg.css || '')}; document.head.append(css);
        const c = document.createElement('div'); c.id = 'tcap'; c.className = '${sg.side ? 'side' : ''}'; c.innerHTML = '<div class="t"></div><div class="s"></div>'; document.body.append(c);
        const { TUNING } = await import('/js/tuning.js${V}'); TUNING.shake.amp = [0, 0, 0];
        const { Sound } = await import('/js/audio.js${V}'); const ev = window.__ev = []; window.__f = -1;
        Sound.prototype.event = function (e) { const o = {}; for (const k in e) if (typeof e[k] !== 'object' && typeof e[k] !== 'function') o[k] = e[k]; if (e.shot && typeof e.shot === 'object') o.shot = JSON.parse(JSON.stringify(e.shot)); ev.push({ f: window.__f, e: o }); };
        const clearBan = () => { t.ui.bannerEl.hidden = true; t.ui._bannerT = 0; };
        localStorage.setItem('toko2.hard', 'off'); t.nointro = true; let api; ${sg.pre || ''} ${sg.js}
        window.__emit = (await import('/js/sim/fire.js${V}')).emit;
        window.__cap = (a, b) => { c.querySelector('.t').textContent = a || ''; c.querySelector('.s').textContent = (b || '').replace('%STRIP%', t.weekStrip('2026-12-20')); };
        // the page's own CSS animations run on the film's clock, not the wall's (a frame takes most of a second here)
        const born = new WeakMap(); window.__anim = (now) => { for (const a of document.getAnimations()) { if (!born.has(a)) { born.set(a, now); a.pause(); } const d = a.effect?.getComputedTiming().endTime ?? 0, at = (now - born.get(a)) * 1000; if (at >= d) { try { a.finish(); } catch { a.currentTime = at; } } else a.currentTime = at; } };
        return (t.world ? 'world ' + t.world.world + ' gels ' + t.world.gels.length : 'screen') + ' ' + (window.__boss || ''); })()`);
      for (let i = 0; i < 4; i++) { await page.evaluate(`__toko.capFrame(${i / FPS})`); await page.waitForTimeout(700); }
      const N = Math.min(Math.round(sg.bars * 72), Math.round(CAP * FPS)); let last = '';
      for (let i = 0; i < N; i++) {
        const s = i / FPS, cap = sg.caps ? [...sg.caps].reverse().find((c) => s >= c[0]).slice(1) : s < (sg.capTo ?? 99) ? [sg.cap, sg.sub] : ['', ''], Z = sg.zoom || 1;
        last = await page.evaluate(`(() => { const t = __toko, T = t.tuning, i = ${i}; window.__f = i; __cap(${JSON.stringify(cap[0] || '')}, ${JSON.stringify(cap[1] || '')}); ${sg.each || ''}
          ${Z > 1 ? `t.renderer.setPixelRatio(${Math.min(2, Z)});` : ''} t.capFrame(${((i + 4) / FPS).toFixed(5)}); __anim(${s});
          ${sg.cam ? `{ const cam = window.__cam ??= new t.THREE.PerspectiveCamera(${sg.cam[2]}, ${W} / ${H}, 0.1, 200); cam.position.set(${sg.cam[0]}); cam.lookAt(${sg.cam[1]}); cam.updateMatrixWorld(); t.renderer.render(t.scene, cam); }` : ''}
          ${Z > 1 ? `{ const h = ${sg.on ? 'window.__at' : 't.world.hero'}, v = new t.THREE.Vector3(h.x, 0.4, h.z).project(t.camera), cv = t.renderer.domElement; window.__o ??= { x: v.x, y: v.y }; __o.x += (v.x - __o.x) * 0.12; __o.y += (v.y - __o.y) * 0.12; cv.style.transformOrigin = ((__o.x * 0.5 + 0.5) * innerWidth).toFixed(1) + 'px ' + ((0.5 - __o.y * 0.5) * innerHeight).toFixed(1) + 'px'; cv.style.transform = 'scale(${Z})'; }` : ''}
          return t.state + (t.world ? ' g' + t.world.gels.length : ''); })()`);
        await page.screenshot({ path: path.join(dir, String(i).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 93 });
      }
      const ev = await page.evaluate(() => window.__ev.filter((x) => x.f >= 0)); fs.writeFileSync(path.join(dir, 'events.json'), JSON.stringify(ev));
      const c = {}; for (const e of ev) c[e.e.type] = (c[e.e.type] || 0) + 1;
      console.log(`✔ ${name}: ${N} frames, ${Math.round((Date.now() - t0) / 1000)} s, ${st}, ended ${last}, ${JSON.stringify(c)}`);
    } catch (e) { console.log(`✘ ${name}: ${String(e.message).slice(0, 400)}`); }
    await ctx.close();
  }
  await browser.close(); server.close();
});
module.exports = { SHOTS };
