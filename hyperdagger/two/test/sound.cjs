// NODE_PATH=$(npm root -g) node hyperdagger/two/test/sound.cjs [ember|sea|road] [--prove]
// Forty seconds of a real run in the real page, with its sound worked out faster than real time and measured.
// Danger is measured above 200 Hz, because that is where a tablet's speaker begins.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..', '..'), TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json' }, prove = process.argv.includes('--prove'), only = process.argv.slice(2).filter(a => !a.startsWith('--')), errors = []; let bad = 0;
const ok = (c, n, note = '') => { if (prove && c !== null) c = !c; if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', prove ? 'goes red without its feature: ' + n : n, note === '' ? '' : `(${note})`); };
const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.setHeader('Content-Type', TYPES[path.extname(p)] || 'application/octet-stream'); fs.createReadStream(p).pipe(r); });
const LISTEN = async ({ id, prove }) => {
  const t = window.__two, kit = t.kit, SECS = 40, HZ = 44100, S = { ember: t.S1, sea: t.S2, road: t.S3 }[id]; await t.begin(S); const [file, name] = { ember: ['bot', 'player'], sea: ['sailor', 'sailor'], road: ['driver', 'driver'] }[id], make = (await import(`./test/${file}.mjs`))[name];
  let ctx; window.AudioContext = function () { ctx = new OfflineAudioContext(2, HZ * SECS, HZ); const go = ctx.resume.bind(ctx); ctx.go = go; ctx.resume = () => Promise.resolve(); return ctx; };
  /** The same ride every time; `f` changes the desk before it begins. Hits do not end it. */
  const run = async (f, flow) => {
    kit.ctx = kit._drone = kit._music = kit.vol = null; t.ears.v = null; kit.ensure(); t.start(true); f?.(kit); const bot = make({ err: .05, turn: 8, react: .15, care: .9, knack: 1, seed: 4 }), marks = []; let k = 0;
    const tick = () => { for (let i = 0; i < 3; i++) { const s = t.sim; s.over = null; s.p.hits = 3; t.tape.frame(s, 1 / 60, bot(s, 1 / 60)); if (flow !== undefined) s.flow = flow; for (const e of s.events) marks.push([ctx.currentTime, e.type, e.kind, e.mine]); t.advance(1 / 60); } }, next = () => { if (++k < SECS * 20 - 2) ctx.suspend(k / 20).then(() => { tick(); next(); ctx.go(); }); };
    next(); const b = await ctx.startRendering(); return { L: b.getChannelData(0), R: b.getChannelData(1), marks };
  };
  const db = x => 20 * Math.log10(Math.max(1e-6, x)), rms = (d, a = 0, z = d.length) => { let s = 0; for (let i = a; i < z; i++) s += d[i] * d[i]; return Math.sqrt(s / (z - a)); }, both = (o, a, z) => Math.max(rms(o.L, a, z), rms(o.R, a, z));
  const high = d => { const a = Math.exp(-2 * Math.PI * 200 / HZ); let src = d; for (let n = 0; n < 2; n++) { const o = new Float32Array(d.length); let y = 0, was = 0; for (let i = 0; i < d.length; i++) { y = a * (y + src[i] - was); was = src[i]; o[i] = y; } src = o; } return src; }, tablet = o => ({ ...o, L: high(o.L), R: high(o.R) });
  if (prove) { if (prove === 1) { kit.loudly = f => f(); } }
  const all = await run(prove ? k => { k.vol.disconnect(); k.vol.connect(k.ctx.destination); k.vol.gain.cancelScheduledValues(0); k.vol.gain.value = 9; k.levels = () => {}; } : null); delete kit.levels; let peak = 0; for (const d of [all.L, all.R]) for (const v of d) if (Math.abs(v) > peak) peak = Math.abs(v);
  const crowd = tablet(await run(k => { k.front.disconnect(); k.mus.disconnect(); })), front = tablet(await run(k => { k.step.disconnect(); })), kinds = {}, over = [];
  for (const [at, e, kind, mine] of front.marks) { if (!'omen rise roar wind leap breath dive2 wave warn charge2 creak horn gate gap gust hurt'.split(' ').includes(e) || e === 'omen' && kind === 'skull' || mine === false) continue; const a = Math.floor((at + .02) * HZ), z = a + HZ / 4; if (z > front.L.length) continue; const d = db(both(front, a, z)) - db(both(crowd, a, z)); over.push(d); kinds[e] = Math.min(kinds[e] ?? 99, Math.round(d)); }
  const song = k => { k.front.disconnect(); k.master.disconnect(); }, still = db(both(await run(k => { song(k); if (prove) { k.song = { ...k.song, always: k.song.always ? 0 : .5 }; } }, 0))), full = db(both(await run(song, 1)));
  const none = db(both(await run(k => { if (!prove) k.levels({ sound: 0, music: 1 }); }))), dry = db(both(await run(k => { song(k); if (!prove) k.levels({ sound: 1, music: 0 }); }, 1))); over.sort((a, b) => a - b);
  return { peak, loud: db(Math.hypot(rms(all.L), rms(all.R)) / Math.SQRT2), n: over.length, least: over[0], mid: over[over.length >> 1], kinds, still, full, none, dry, pushed: !!S.road };
};
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const b = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), t0 = Date.now();
  await Promise.all(['ember', 'sea', 'road'].filter(id => !only.length || only.includes(id)).map(async id => {
    const c = await b.newContext({ viewport: { width: 200, height: 120 } }), p = await c.newPage(); p.on('pageerror', e => errors.push(e.message)); await p.addInitScript(() => { window.__TWO_MANUAL = true; }); await p.goto(`http://127.0.0.1:${srv.address().port}/hyperdagger/two/index.html`); await p.waitForFunction(() => window.__two && !document.getElementById('card').hidden, null, { timeout: 40000 });
    const r = await p.evaluate(LISTEN, { id, prove: prove ? 1 : 0 }), f = x => x.toFixed(1);
    ok(r.peak < .985, `${id}: it never clips`, 'peak ' + r.peak.toFixed(2)); ok(Math.abs(r.loud + 20) < 2, `${id}: as loud as the other seasons`, f(r.loud) + ' dB'); ok(r.n >= 3 && r.mid > 6 && r.least > 0, `${id}: what is about to kill you is louder than everything else`, `${r.n} warnings, ${f(r.mid)} dB over the crowd, least ${f(r.least)}: ${JSON.stringify(r.kinds)}`);
    ok(r.pushed ? r.still > -45 && r.full > r.still + 3 : r.still < -70 && r.full > -45, r.pushed ? `${id}: the bass never stops, and flow brings the rest` : `${id}: the music is earned`, `${f(r.still)} dB with no flow, ${f(r.full)} with all of it`); ok(r.none < -90 && r.dry < -90, `${id}: off is off, for the sound and for the music`, `${f(r.none)}, ${f(r.dry)} dB`); await c.close();
  }));
  if (!prove) ok(!errors.length, 'no errors on the page', errors.slice(0, 3).join(' | ')); console.log(bad ? `${bad} failed` : 'all good', ((Date.now() - t0) / 1000).toFixed(0) + ' s'); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
