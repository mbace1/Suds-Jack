// Toko Trip — the gate.
//
//   node toko-trip/test/smoke.cjs [shore,seat,cards]
//
// Everything here is driven off game state through `window.__tt`, never off
// the wall clock: a sandbox with no GPU renders this at a handful of frames a
// second, and a test that waits for seconds is a test that fails on a slow
// machine and passes on a fast one for the same broken code.
//
// Entering VR is test/xr.cjs's job, on an emulated headset. What this one
// checks is everything up to and including the interaction
// logic: the terrain function, the teleport clamp, the moods, the book, the
// radio and its attribution, the way home. What it cannot check is the part
// that needs eyes and a head, and it does not pretend to.

const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.mp3': 'audio/mpeg', '.png': 'image/png',
};

let pass = 0, fail = 0;
const check = (label, ok) => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}`);
  ok ? pass++ : fail++;
};

(async () => {
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, p);
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('no'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  }).listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;

  const browser = require('./clock.cjs')(await chromium.launch());
  const errors = [];
  // Three visitors at once, each through a third of the list: nothing here is
  // timed, and a visitor starts from a fresh page, so no third needs another.
  const visitor = async () => {
    const page = await (await browser.newContext({ viewport: { width: 560, height: 392 } })).newPage();
    page.on('pageerror', e => errors.push(String(e)));
    page.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.text())) errors.push(m.text()); });
    await page.goto(`${base}/toko-trip/`, { waitUntil: 'domcontentloaded' });
    const booted = await Promise.race([page.waitForFunction(() => window.__tt && window.__tt.renderer, null, { timeout: 120000 }).then(() => true, () => false),
      new Promise(done => page.once('pageerror', () => setTimeout(() => done(page.evaluate(() => !!window.__tt).catch(() => false)), 1500)))]);
    check('the island boots and exposes __tt', booted);
    if (!booted) throw new Error('it did not open: ' + errors.slice(0, 2));
    return page;
  };
  const parts = {};

  parts.shore = async () => {
  const page = await visitor();
  // ── it boots ──
  const scene = await page.evaluate(() => {
    let meshes = 0, points = 0, lights = 0, casters = 0;
    window.__tt.scene.traverse(o => {
      if (o.isMesh) meshes++;
      if (o.isPoints) points++;
      if (o.isLight) lights++;
      if (o.castShadow) casters++;
    });
    return { meshes, points, lights, casters, tier: window.__tt.TIER };
  });
  // point clouds: the foam line and the fireflies. The foam was two clouds
  // until v7 folded them into one line that follows the water's reach.
  check(`the scene is populated (${scene.meshes} meshes, ${scene.points} clouds)`,
    scene.meshes > 15 && scene.points >= 2);
  check(`things cast shadows (${scene.casters})`, scene.casters > 3);
  check(`a quality tier was chosen (${scene.tier.name})`,
    scene.tier.fb > 0 && scene.tier.shadow >= 1024 && scene.tier.seg >= 100);

  // ── the terrain, which is one function everything else asks ──
  const land = await page.evaluate(() => {
    const g = window.__tt.groundHeight, c = window.__tt.chair;
    // walk out along the direction the chair FACES
    const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
    const ahead = [2, 4, 6, 8].map(d => +g(c.p[0] + fx * d, c.p[2] + fz * d).toFixed(3));
    // and out the back, which climbs to the trees
    const behind = [4, 6, 8, 10, 12, 14].map(d => +g(-fx * d, -fz * d).toFixed(3));
    return { pad: +g(0, 0).toFixed(3), ahead, behind, far: +g(0, 24).toFixed(2) };
  });
  check(`the pad under the chair is level (${land.pad})`, Math.abs(land.pad - 0.92) < 0.02);
  // THE REGRESSION THIS GATE EXISTS FOR: the chair once faced inland, which
  // sat you with your back to the cove. Assert it behaviourally — a few steps
  // in front of the seat there must be water.
  check(`the chair faces the water (${land.ahead.join(' ')})`, land.ahead.some(h => h < -0.1));
  check('and the cove is water the whole way out, not a puddle',
    land.ahead[land.ahead.length - 1] < -0.1);
  // never a cliff between samples, and uphill all told
  const steps = land.behind.slice(1).map((h, i) => Math.abs(land.behind[i] - h));
  check(`the land climbs gently behind (${land.behind.join(' ')})`,
    steps.every(s => s < 0.75) && land.behind[0] < land.behind[land.behind.length - 1]);
  check(`and the sea bed is deep further out (${land.far})`, land.far < -1);

  // ── the teleport clamp asks that same function ──
  const tp = await page.evaluate(() => {
    const can = window.__tt.debug.canTeleport, c = window.__tt.chair;
    const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
    return { water: can(fx * 8, fz * 8), sand: can(-fx * 8, -fz * 8), far: can(0, 40) };
  });
  check('you cannot teleport into the cove', tp.water === false);
  check('you can teleport onto the beach', tp.sand === true);
  check('and not off the edge of the world', tp.far === false);

  // ── collision: the island's geometry, not its height field ──
  // The reason this exists is one sentence: a height field has one answer per
  // column, and the jetty deck and the water under it are the same column.
  // sea level MOVES now, so every clamp below it does too — pin the tide to
  // high water (where the clock starts) or these read differently every run
  await page.evaluate(() => window.__tt.debug.setTide(0.25));
  const col0 = await page.evaluate(() => window.__tt.debug.collide());
  check(`collision is built on real geometry (${col0.solids} solids, ${col0.trees} bounds trees)`,
    col0.solids >= 3 && col0.trees === col0.solids);
  // You stand ON the deck now, not in it: the planks are ~5.5 cm of real
  // geometry laid on the pad, and the height field has never known about
  // them. That gap IS the feature, so assert the gap rather than the pad.
  const pad = await page.evaluate(() => ({
    geom: window.__tt.debug.standY(0, 0, 0),
    field: window.__tt.groundHeight(0, 0) - 0.92,
  }));
  check(`you stand on the deck, not in it (geometry ${pad.geom.toFixed(3)} over field ${pad.field.toFixed(3)})`,
    pad.geom > pad.field + 0.02 && pad.geom < pad.field + 0.15);

  // THE POINT OF THE WHOLE COMMIT: somewhere the geometry carries you and the
  // height field refuses. Found by sweep rather than by a coordinate, because
  // the jetty is COMPUTED from the inlet spine — a literal here would be the
  // one thing in the cove that did not move when the cove was reshaped.
  const overWater = await page.evaluate(() => {
    const d = window.__tt.debug, g = window.__tt.groundHeight, out = [];
    for (let x = -12; x <= 12; x += 0.5) for (let z = -4; z <= 20; z += 0.5) {
      const s = d.standY(x, z, 0), analytic = g(x, z) - 0.92;
      if (s !== null && analytic < -0.94 && s > analytic + 0.25) out.push(+s.toFixed(1));
    }
    const byH = {};
    for (const y of out) byH[y] = (byH[y] || 0) + 1;
    const deck = Object.entries(byH).sort((a, b) => b[1] - a[1])[0] ?? [null, 0];
    return { total: out.length, deckY: +deck[0], deckN: deck[1] };
  });
  check(`the jetty carries you where the height field refuses (${overWater.deckN} cells at y ${overWater.deckY})`,
    overWater.deckN >= 8);
  check(`and it is a deck, not scattered rock (${overWater.deckN} of ${overWater.total} at one height)`,
    overWater.deckN / overWater.total > 0.5);
  // the highest tide, on the top of the swell, with the tallest breaker on it
  const dry = await page.evaluate(() => { const d = window.__tt.debug, c = d.clutter().at(-3); return d.standY(c.x, c.z, 0) + 0.92 - 0.05 - (d.tide().amp + 0.057 + 0.10 * 1.35); });
  check(`no wave comes up through the jetty's boards (${(dry * 100).toFixed(1)} cm clear)`, dry > 0);
  check('you can teleport onto it', await page.evaluate(() => {
    const d = window.__tt.debug, g = window.__tt.groundHeight;
    for (let x = -12; x <= 12; x += 0.5) for (let z = -4; z <= 20; z += 0.5) {
      if (d.standY(x, z, 0) !== null && g(x, z) - 0.92 < -0.94 && d.canTeleport(x, z)) return true;
    }
    return false;
  }));

  // and solid things are solid — with a control, because a wall test that
  // says yes everywhere is not a wall test
  const bump = await page.evaluate(() => {
    const d = window.__tt.debug, c = window.__tt.chair;
    const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
    const m = d.tryMove(c.p[0] - fx * 1.2, c.p[2] - fz * 1.2, c.p[0] + fx * 0.3, c.p[2] + fz * 0.3, 0);
    return {
      chair: d.wallBetween(c.p[0] - fx * 1.2, c.p[2] - fz * 1.2, c.p[0] + fx * 0.2, c.p[2] + fz * 0.2, 0),
      sand: d.wallBetween(-fx * 6, -fz * 6, -fx * 7.5, -fz * 7.5, 0),
      gotThrough: Math.hypot(m.x - c.p[0], m.z - c.p[2]) < 0.5,
    };
  });
  check('the chair is something you bump into', bump.chair === true);
  check('and open sand is not', bump.sand === false);
  check('so you cannot walk through the chair', bump.gotThrough === false);

  // ── the tide ──
  // The island's one clock, and the only thing on it that happens because
  // time passed rather than because you pressed something. What makes it a
  // mechanic rather than a texture is that the things it moves are the things
  // the rest of the island already reads: the water, the break, the sound,
  // and where you are allowed to walk.
  const band = await page.evaluate(() => window.__tt.debug.foamBand());
  const amp = await page.evaluate(() => window.__tt.debug.tide().amp);
  check(`the foam band spans the whole tide (${band.lo}…${band.hi} over ±${amp}, ${band.n} points)`,
    band.lo < -amp && band.hi > amp);

  const sweep = {};
  for (const [name, phase] of [['low', 0.75], ['mid', 0.0], ['high', 0.25]]) {
    sweep[name] = await page.evaluate(async (ph) => {
      const d = window.__tt.debug;
      d.setTide(ph); d.retuneSurf();
      // water.position.y is written by the render loop, not by setTide, so
      // read it AFTER a frame — waiting on frames rather than on the clock,
      // because this sandbox draws two or three a second
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const t = d.tide(), c = window.__tt.chair;
      const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
      let reach = 0;
      for (let r = 0; r <= 14; r += 0.1) { if (d.standY(fx * r, fz * r, 0) !== null) reach = r; else break; }
      return { level: t.level, waterY: t.waterY, seaY: t.seaY, foam: d.foamReach(),
        reach: +reach.toFixed(1), surf: Math.hypot(t.surfAt[0][0], t.surfAt[0][1]) };
    }, phase);
  }
  check(`the water rides it (${sweep.low.waterY} → ${sweep.high.waterY})`,
    sweep.high.waterY - sweep.low.waterY > amp);
  check(`the break walks with it (${sweep.low.foam} → ${sweep.high.foam})`,
    sweep.high.foam - sweep.low.foam > amp);
  // THE PAYOFF, and the thing that makes it a mechanic: at low water there is
  // more beach, and you are allowed to stand on it.
  check(`low water uncovers beach you can walk on (${sweep.high.reach} m → ${sweep.low.reach} m)`,
    sweep.low.reach > sweep.high.reach + 1);
  check(`and the surf comes from the waterline, so it moves too (${sweep.high.surf.toFixed(1)} → ${sweep.low.surf.toFixed(1)} m out)`,
    sweep.low.surf > sweep.high.surf + 0.5);

  // still means still — a rate of zero has to actually hold, or "hold" is a
  // label on a thing that drifts
  const held = await page.evaluate(async () => {
    const d = window.__tt.debug;
    d.setComfort('time', 0);
    d.setTide(0.1);
    const a = d.tide().level;
    await new Promise(r => setTimeout(r, 600));
    const b = d.tide().level;
    d.setComfort('time', 1);
    return { a, b, rate: d.comfort().time };
  });
  check(`still holds the tide (${held.a} → ${held.b})`, Math.abs(held.a - held.b) < 1e-6);
  check(`and the slate names the rate (${held.rate})`, typeof held.rate === 'string');

  // ── the shore ──
  // The sea, the foam and the sand are one module on one clock. What is gated
  // is what you would SEE, read back off the canvas, because a shader that is
  // wrong still reports every uniform correctly.
  const px = await page.evaluate(async () => {
    const t = window.__tt, d = t.debug, cv = t.renderer.domElement, c = document.createElement('canvas');
    c.width = c.height = 48; const g = c.getContext('2d', { willReadFrequently: true });
    // three refreshes its lights and shared uniforms once per real frame, so
    // a picture taken without waiting for one is a picture of the last hour
    const look = async (x, z, ry, p, h, part = 0.4) => { d.stand(x, z, ry, p, h); for (let i = 0; i < 2; i++) { d.step(1 / 60); await new Promise(r => requestAnimationFrame(r)); } d.step(1 / 60);
      const s = Math.min(cv.width, cv.height) * part; g.drawImage(cv, (cv.width - s) / 2, (cv.height - s) / 2, s, s, 0, 0, 48, 48); return g.getImageData(0, 0, 48, 48).data; };
    const mean = a => { const m = [0, 0, 0]; for (let i = 0; i < a.length; i += 4) for (let k = 0; k < 3; k++) m[k] += a[i + k] / (a.length / 4); return m.map(v => +v.toFixed(1)); };
    const lum = m => 0.21 * m[0] + 0.72 * m[1] + 0.07 * m[2];
    const move = (a, b) => { let s = 0; for (let i = 0; i < a.length; i += 4) s += Math.abs(a[i + 1] - b[i + 1]); return +(s / (a.length / 4)).toFixed(2); };
    // open beach, clear of palms and props: one spot by the water, one well above it
    const at = (lo, hi) => { let best = null, far = 0; for (let x = -9; x <= 9; x += 0.4) for (let z = 3; z <= 11; z += 0.4) { const h = t.groundHeight(x, z); if (h < lo || h > hi) continue;
      let clear = 9; for (const p of d.clutter()) clear = Math.min(clear, Math.hypot(p.x - x, p.z - z)); if (clear > far) { far = clear; best = [x, z]; } } return best; };
    d.capture(true); d.setComfort('time', 0); d.setTide(0.25); t.setMood(2, true); for (let i = 0; i < 3; i++) d.step(1 / 60);
    const out = { tide: d.tide().level }, wet = at(out.tide + 0.04, out.tide + 0.09), dry = at(0.8, 1.0), bed = at(out.tide - 0.42, out.tide - 0.25);
    out.wet = lum(mean(await look(...wet, 0, -1.5, 1.2, 0.2))); out.dry = lum(mean(await look(...dry, 0, -1.5, 1.2, 0.2)));
    const a = (await look(...bed, 0, -0.9, 1.2)).slice(); for (let i = 0; i < 20; i++) d.step(1 / 30); out.moved = move(a, await look(...bed, 0, -0.9, 1.2));
    const sky = {}; for (const [n, i] of [['midday', 2], ['golden', 0], ['dusk', 1]]) { t.setMood(i, true); d.step(1 / 60); d.step(1 / 60); sky[n] = mean(await look(0, 0, Math.PI * 0.9, 0.45, 1.2)); sky[n + 'Sea'] = mean(await look(0, 9, Math.PI + 0.4, -0.12, 1.2)); }
    out.sky = sky; d.capture(false); t.setMood(0, true); d.setComfort('time', 1); d.goChair(); return out;
  });
  check(`wet sand is darker than dry (${px.wet.toFixed(0)} < ${px.dry.toFixed(0)})`, px.wet < px.dry * 0.86);
  check(`the water moves on its own (${px.moved} levels in two thirds of a second)`, px.moved > 1.5);
  check(`the three hours have three skies (${['midday', 'golden', 'dusk'].map(k => px.sky[k].map(Math.round)).join(' · ')})`,
    px.sky.midday[2] > px.sky.midday[0] + 15 && px.sky.golden[0] - px.sky.golden[2] > px.sky.midday[0] - px.sky.midday[2] + 25
    && px.sky.dusk[1] < px.sky.golden[1] * 0.7);
  check(`and the sea takes its colour from whichever it is under (${['midday', 'golden', 'dusk'].map(k => px.sky[k + 'Sea'].map(Math.round)).join(' · ')})`,
    px.sky.middaySea[2] > px.sky.middaySea[0] && px.sky.duskSea[1] < px.sky.goldenSea[1] * 0.7
    && px.sky.goldenSea[0] / px.sky.goldenSea[2] > px.sky.middaySea[0] / px.sky.middaySea[2] + 0.2);

  // the one clock: the run-up the sand dries from is the run-up the sea makes
  const shore = await page.evaluate(() => { const d = window.__tt.debug, r = []; for (let t = 0; t < 32; t += 0.25) r.push(d.reachAt(t, 2, 6)); return { ...d.shore(), lo: Math.min(...r), hi: Math.max(...r), step: Math.max(...r.map((v, i) => i ? Math.abs(v - r[i - 1]) : 0)) }; });
  check(`a wave runs up the beach and all the way back (${shore.lo.toFixed(3)} … ${shore.hi.toFixed(3)} m)`,
    shore.lo < 0.005 && shore.hi > shore.reach * 0.95 && shore.step < shore.reach * 0.35);
  check(`the sand is damp above the water, never below it (${shore.damp} > ${shore.sea})`, shore.damp > shore.sea);

  // caustics are sunlight that got through the surface: none on dry sand,
  // less in deep water, and almost none from a low sun
  const caus = await page.evaluate(async () => {
    const d = window.__tt.debug, c = d.caustics(), out = { dry: c.at(-0.1), shallow: c.at(0.3), deep: c.at(4) };
    for (const [n, i] of [['midday', 2], ['golden', 0], ['dusk', 1]]) {
      window.__tt.setMood(i, true);
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      out[n] = d.caustics().live;
    }
    window.__tt.setMood(0, true);
    return out;
  });
  check(`caustics fall under water, not on dry sand (dry ${caus.dry} · shallow ${caus.shallow} · deep ${caus.deep})`,
    caus.dry === 0 && caus.shallow > 0.5 && caus.deep < 0.1);
  check(`and they follow the sun, not the sky (midday ${caus.midday.toFixed(2)} · golden ${caus.golden.toFixed(2)} · dusk ${caus.dusk.toFixed(2)})`,
    caus.midday > caus.golden && caus.golden > caus.dusk);

  // THE WATER MOVES (v19). One map sliding at 1.7 cm/s was the owner's
  // "still". Ripples of different size, travelling in different directions
  // at tens of centimetres a second.
  const rip = await page.evaluate(async () => {
    const d = window.__tt.debug, r0 = d.ripple();
    await new Promise(r => setTimeout(r, 1200));
    await new Promise(r => requestAnimationFrame(r));
    return { r0, r1: d.ripple() };
  });
  {
    const { r0, r1 } = rip, spd = v => Math.hypot(v[0], v[1]);
    const cms = [spd(r0.va) * r0.a, spd(r0.vb) * r0.b].map(v => Math.round(v * 100));
    const cosAB = (r0.va[0] * r0.vb[0] + r0.va[1] * r0.vb[1]) / (spd(r0.va) * spd(r0.vb));
    check(`the ripples travel at water speed, not glass speed (${cms.join(' / ')} cm/s)`, cms.every(v => v >= 8 && v <= 40));
    check(`and cross rather than run parallel (cos ${cosAB.toFixed(2)})`, Math.abs(cosAB) < 0.6);
    check(`on a clock the render loop moves (${(r1.time - r0.time).toFixed(2)} s)`, r1.time > r0.time + 0.2);
  }

  // ── the day ──
  // The sky on the same clock as the sea. What matters is that the three
  // moods tuned by eye are still EXACTLY what you see at their holds — the day
  // is new, the three pictures are not — and that sitting still from boot
  // plays the composition it was set up to: sunset while the water goes out,
  // dusk at low water.
  const exact = await page.evaluate(() => {
    const d = window.__tt.debug, out = [];
    for (const [i, ph] of [[0, 0.30], [1, 0.55], [2, 0.06]]) {
      d.setDay(ph);
      out.push({ i, fog: d.day().fog, tuned: d.moodFog(i), hold: d.day().hold });
    }
    return out;
  });
  check(`every hold is exactly its tuned mood (${exact.map(e => e.fog === e.tuned ? 'ok' : e.fog + '≠' + e.tuned).join(' ')})`,
    exact.every(e => e.fog === e.tuned && e.hold === e.i));

  const between = await page.evaluate(() => {
    const d = window.__tt.debug;
    d.setDay(0.42);                                  // golden → dusk, mid-way
    return { day: d.day(), gold: d.moodFog(0), dusk: d.moodFog(1) };
  });
  check(`and between them it is a blend, not a cut (${between.gold} → ${between.day.fog} → ${between.dusk})`,
    between.day.hold === -1 && between.day.fog !== between.gold && between.day.fog !== between.dusk);

  // THE COMPOSITION. From boot, sitting still: golden hour on high water,
  // then dusk on LOW water — where the cave will open.
  const comp = await page.evaluate(() => {
    const d = window.__tt.debug;
    d.setDay(0.30); d.setTide(0.25);                  // exactly how the island boots
    const boot = { mood: d.day().hold, tide: d.tide().level };
    const later = d.advance(0.25 * d.day().period);   // sit through the sunset
    return { boot, later, mood: d.day().hold, tide: d.tide().level, amp: d.tide().amp };
  });
  check(`the island opens at golden hour on high water (tide ${comp.boot.tide})`,
    comp.boot.mood === 0 && comp.boot.tide > comp.amp * 0.9);
  check(`and sitting through the sunset brings dusk at LOW water (tide ${comp.tide})`,
    comp.mood === 1 && comp.tide < -comp.amp * 0.9);

  // the totem skips time forward, never back — a day that ran backwards
  // would be a slider, not a day
  const skip = await page.evaluate(() => {
    const d = window.__tt.debug;
    d.setDay(0.30);
    const before = d.day().phase;
    window.__tt.setMood(1, true);                    // what the totem does next
    const after = d.day();
    return { before, after: after.phase, hold: after.hold };
  });
  check(`the totem skips ahead to the next dusk (${skip.before} → ${skip.after})`,
    skip.hold === 1 && skip.after > skip.before);

  const stillDay = await page.evaluate(async () => {
    const d = window.__tt.debug;
    d.setComfort('time', 0);
    d.setDay(0.42);
    const a = d.day().phase;
    await new Promise(r => setTimeout(r, 600));
    const b = d.day().phase;
    d.setComfort('time', 1);
    window.__tt.setMood(0, true);
    return { a, b };
  });
  check(`and still holds the sun as well as the sea (${stillDay.a} → ${stillDay.b})`,
    stillDay.a === stillDay.b);

  // ── what is behind you, and beside you ──
  const ground = await page.evaluate(() => {
    const d = window.__tt.debug, J = d.jungle(), out = {}, yaw = window.__tt.chair.yaw, bx = -Math.sin(yaw), bz = -Math.cos(yaw), at = r => [bx * r, bz * r];
    out.seat = d.jungleAt(0, 0); out.behind = [8, 12, 18].map(r => d.jungleAt(...at(r))); out.sea = [6, 14].map(r => d.jungleAt(...at(-r)));
    out.trees = J.trees; out.plants = J.plants; out.tris = J.tris; out.rise = window.__tt.groundHeight(...at(26)) - window.__tt.groundHeight(...at(6));
    // the way in: a path no plant stands on, and an end to it
    let clear = 9; for (const p of J.placed) if (d.pathGap(p.x, p.z) < 0.3 && d.inland(p.x, p.z) < 9) clear = Math.min(clear, d.pathGap(p.x, p.z));
    out.clear = clear; out.tries = 0; out.deep = 0; out.wet = 0;
    for (let i = 0; i < 40; i++) { let x = 0, z = -2.6, y = d.standY(x, z, 1) ?? 0; const a = Math.PI + yaw + (i - 20) * 0.05; for (let k = 0; k < 120; k++) { const m = d.tryMove(x, z, x + Math.sin(a) * 0.2, z + Math.cos(a) * 0.2, y); if (!m.moved) break; x = m.x; z = m.z; y = m.y; } out.deep = Math.max(out.deep, d.inland(x, z)); if (!d.within(x, z)) out.tries++; }
    // boulders: at the sides, not in the view, and solid
    const B = d.boulderSpots; out.stones = B.length; out.inView = B.filter(b => { const [x, z] = b, along = -(x * bx + z * bz), off = Math.abs(x * bz - z * bx); return along > 0 && off < along * 0.35 && along < 20 && window.__tt.groundHeight(x, z) > -0.4; }).length;
    return out;
  });
  check(`behind the chair it is jungle (${ground.behind.map(v => v.toFixed(2))}), and out to sea it is not`, ground.seat < 0.05 && ground.behind[1] > 0.6 && ground.behind[2] > 0.8 && ground.sea.every(v => v === 0));
  check(`with ${ground.trees} trees and ${ground.plants} plants, on rising ground (${ground.rise.toFixed(1)} m)`, ground.trees >= 9 && ground.plants >= 80 && ground.rise > 3);
  check(`there is a way in between them, and it ends (${ground.deep.toFixed(1)} m deep at most)`, ground.deep > 5 && ground.deep < 12.5 && ground.tries === 0);
  check(`${ground.stones} boulders stand to the sides, none in the way of the view (${ground.inView})`, ground.stones >= 8 && ground.inView === 0);
  const cards = await page.evaluate(() => { const d = window.__tt.debug, a = d.woodCard?.position, b = d.caveCard.position, c = window.__tt.chair.p; return { ray: d.rayTargets.includes(d.caveCard), apart: a ? Math.hypot(a.x - b.x, a.z - b.z) : null, reach: Math.hypot(b.x - c[0], b.z - c[2]), left: typeof d.cave }; });
  check(`the cave is a postcard on the table now (${cards.reach.toFixed(2)} m from the seat), and gone from the water`, cards.ray && cards.reach < 1.3 && (cards.apart === null || cards.apart > 0.15) && cards.left === 'undefined');
  await page.evaluate(() => window.__tt.debug.setTide(0.25));

  };

  // ── what you do to it (v35) ──
  parts.touch = async () => {
  const page = await visitor();
  const line = await page.evaluate(() => {
    const T = window.__tt, d = T.debug, t = d.touch, cy = T.chair.yaw ?? 0, S = Math.sin(cy), C = Math.cos(cy); window.__at = (u, f) => [S * f + C * u, C * f - S * u];
    const go = (id, u0, u1, f) => { for (let k = 0; k <= 20; k++) t.draw(id, ...window.__at(u0 + (u1 - u0) * k / 20, f)); t.lift(id); };
    let f = null, n = 0; for (let y = -4; y < 2 && f === null; y += 0.1) { const all = [-3.6, -3.3, -3, -2.7].every(u => d.onSand(...window.__at(u, y)) && T.groundHeight(...window.__at(u, y)) > 0.55); n = all ? n + 1 : 0; if (n > 4) f = y - 0.2; }
    window.__f = f; go('a', -3.6, -2.7, f); const once = t.heightAt(...window.__at(-3.1, f)); let rim = 0; for (let k = 0; k < 0.13; k += 0.01) rim = Math.max(rim, t.heightAt(...window.__at(-3.1, f + k)));
    go('a', -3.6, -2.7, f); return { f, once, twice: t.heightAt(...window.__at(-3.1, f)), rim };
  });
  check(`a line in the sand is a groove (${(line.once * 100).toFixed(1)} cm) with a rim (${(line.rim * 100).toFixed(1)} cm)`, line.once < -0.015 && line.rim > 0.004);
  check('going over it again does not dig a well', Math.abs(line.twice - line.once) < 1e-6);
  // and the card has it: a second line, drawn frames after the first, was once kept and never shown
  const shown = await page.evaluate(async () => { const T = window.__tt, d = T.debug, t = d.touch, wait = () => new Promise(r => { const go = () => t.state.due ? requestAnimationFrame(go) : requestAnimationFrame(() => requestAnimationFrame(r)); go(); }), f = window.__f - 0.6; await wait();
    for (const u of [-3.5, -3.1, -2.7]) { for (let k = 0; k < 4; k++) t.draw('q', ...window.__at(u + k * 0.03, f)); t.lift('q'); await wait(); }
    const gl = T.renderer.backend.gl, fb = gl.createFramebuffer(), old = gl.getParameter(gl.FRAMEBUFFER_BINDING), px = new Uint8Array(4), out = []; gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T.renderer.backend.get(t.sandT).textureGPU, 0);
    for (const u of [-3.5, -3.1, -2.7]) { const [x, z] = window.__at(u + 0.045, f); gl.readPixels(Math.floor((x + 8.96) / 0.035), Math.floor((z + 1 + 8.96) / 0.035), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); out.push(px[2]); } gl.bindFramebuffer(gl.FRAMEBUFFER, old); gl.deleteFramebuffer(fb); return out; });
  check(`and every line reaches the picture, not only the first (${shown.join(', ')}; 128 is flat)`, shown.every(v => v < 90));
  const tide = await page.evaluate(() => { const T = window.__tt, t = T.debug.touch, p = window.__at(-3.1, window.__f), g = T.groundHeight(...p), run = sea => { for (let k = 0; k < 400; k++) t.update(1 / 60, T.renderer, sea, () => 0); return t.heightAt(...p); }; return { dry: run(g - 0.2), wet: run(g + 0.05) }; });
  check(`dry sand keeps it (${(tide.dry * 100).toFixed(1)} cm), and the sea takes it (${(tide.wet * 100).toFixed(2)} cm)`, tide.dry < -0.013 && Math.abs(tide.wet) < 0.002);
  const ring = await page.evaluate(() => { const T = window.__tt, d = T.debug, t = d.touch, p = window.__at(0, 7), far = window.__at(1.2, 7); t.drop(...p); let there = 0, first = 0; for (let k = 0; k < 160; k++) { t.update(1 / 60, T.renderer, 0, () => 0); if (k === 5) first = Math.abs(t.waveAt(...far)); there = Math.max(there, Math.abs(t.waveAt(...far))); } let n = 0; while (t.state.awake && n++ < 2400) t.update(1 / 60, T.renderer, 0, () => 0); return { first, there, slept: !t.state.awake, after: n / 60 }; });
  check(`a drop runs out in a ring (${(ring.there * 1000).toFixed(1)} mm, a metre off) and the water goes back to sleep (${ring.after.toFixed(0)} s)`, ring.first < 1e-4 && ring.there > 0.0008 && ring.slept);
  // a mouse held still on the sand draws; a quick press on the sea does not walk
  const spot = await page.evaluate(async () => { const T = window.__tt, d = T.debug, frames = n => new Promise(r => { const go = k => k ? requestAnimationFrame(() => go(k - 1)) : r(); go(n); });
    const see = async f => { d.walkTo(...window.__at(-3.1, window.__f - 2.2), T.chair.yaw + Math.PI, f); await frames(4); }; await see(-0.5); const c = T.camera, v = c.position.clone(); v.set(...[window.__at(-3.1, window.__f)[0], d.gyAt(...window.__at(-3.1, window.__f)), window.__at(-3.1, window.__f)[1]]).project(c); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, marks: d.touch.state.marks, z: v.z }; });
  await page.mouse.move(spot.x, spot.y); await page.mouse.down(); await page.waitForFunction(m => window.__tt.debug.touch.state.marks > m, spot.marks, { timeout: 20000 }).catch(() => {});
  await page.mouse.move(spot.x + 40, spot.y + 6, { steps: 4 }); await page.waitForTimeout(500);
  const held = await page.evaluate(() => { const c = window.__tt.camera; return { ...window.__tt.debug.touch.state, yaw: c.rotation.y }; }); await page.mouse.up();
  check(`a mouse held still on the sand draws (${held.marks - spot.marks} marks), and lets go`, held.marks - spot.marks > 2 && held.lines > 0 && await page.evaluate(() => window.__tt.debug.touch.state.lines === 0));
  const steps = await page.evaluate(() => { const d = window.__tt.debug, a = d.touch.state.marks; d.feetUpdate(...window.__at(-3.1, window.__f), 0); const b = d.touch.state.marks; for (let k = 1; k <= 6; k++) d.feetUpdate(...window.__at(-3.1 + k * 0.05, window.__f), 0); const c = d.touch.state.marks; for (let k = 1; k <= 3; k++) d.feetUpdate(...window.__at(-3.1, window.__f - k * 0.4), 0); return [b - a, c - b, d.touch.state.marks - c]; });
  check(`you leave prints as you go (${steps[2]} in 1.2 m), and none for shifting your weight`, steps[2] >= 2 && steps[1] === 0);
  const deckP = await page.evaluate(() => { const d = window.__tt.debug; return { deck: d.onSand(0, 0), wet: d.shoreHit.length }; });
  check('and none on the deck', !deckP.deck);
  };
  // ── bounced light (v40) ──
  parts.light = async () => {
  const page = await visitor();
  await page.waitForFunction(() => window.__tt.debug.BOUNCE.mixes > 0, null, { timeout: 30000 }).catch(() => {});
  const from = fs.readFileSync(path.join(__dirname, '..', 'cove', 'light', 'nook.from'), 'utf8'), print = require('../tools/print.cjs');
  const now = await page.evaluate(`(${print})([window.__tt.debug.bake.statics])`);
  check(`the baked light was made from the seat as it stands (${now}); if not, run tools/bakecove.cjs`, now === from);
  const l = await page.evaluate(() => { const T = window.__tt, d = T.debug, B = d.BOUNCE, G = d.bake.GRID, half = d.bake.THREE.DataUtils.fromHalfFloat; d.capture(true);
    const at = (x, y, z) => { const [i, j, k] = [x, y, z].map((v, q) => Math.floor((v - G.min[q]) / G.size[q] * G.n[q])), c = ((k * G.n[1] + j) * G.n[0] + i) * 4; return { seen: B.sky[c + 3] / 255, up: (B.sky[c + 1] - 128) / 255, back: [0, 1, 2].map(q => half(B.back[c + q])), fire: half(B.back[c + 3]) }; };
    const settle = () => { d.step(0.02); for (let i = 0; i < 40; i++) d.tickBounce(); };
    const hour = m => { d.shade.paint(m === 0 ? 1 : 0, m === 1 ? 1 : 0, m === 2 ? 1 : 0, new d.bake.THREE.Vector3(...[].concat(T.MOODS[m].sunDir.toArray?.() || T.MOODS[m].sunDir)), 0); for (let i = 0; i < 40; i++) d.tickBounce(); const u = d.shade.C.up.value.g, out = []; for (const [x, z] of [[2.8, -0.4], [2.8, 1.0], [2.6, 2.4], [-2.6, 2.6]]) { const p = at(x, 0.35, z), s = Math.min(1, p.seen + p.up); out.push((u * s + p.back[1] * (1 - s)) / u); } return out.sort((a, b) => a - b); };
    const n0 = B.mixes, open = [0, 1, 2].map(hour), top = at(0.0, 1.5, -1.6), under = at(0.0, 0.18, 0.05), fire = at(-0.80, 0.35, -1.1), far = at(2.6, 0.5, 2.6), n1 = B.mixes; for (let i = 0; i < 40; i++) d.tickBounce();
    return { on: B.on.value, open, top, under, fire, far, turned: n1 - n0, idle: B.mixes - n1 }; });
  check(`it is there and on; the hours recolour it (${l.turned}) and nothing is redone in between (${l.idle})`, l.on === 1 && l.turned >= 2 && l.idle === 0);
  check(`open sand gets about the light it had before, at every hour (${l.open.map(o => o.map(v => v.toFixed(2)).join(' ')).join(' | ')})`, l.open.every(o => o[0] > 0.7 && o[3] < 1.35));
  check(`under the chair sees less sky (${l.under.seen.toFixed(2)}) than the air above the deck (${l.top.seen.toFixed(2)})`, l.under.seen < l.top.seen * 0.7 && l.top.up > 0.1);
  check(`the fire comes off what is near it (${l.fire.fire.toFixed(3)}), not off the far sand (${l.far.fire.toFixed(3)})`, l.fire.fire > 0.05 && l.far.fire < l.fire.fire * 0.35);
  await page.close();
  };
  // ── weather (v38) ──
  parts.weather = async () => {
  const page = await visitor();
  const w = await page.evaluate(() => { const T = window.__tt, d = T.debug, R = d.RAIN, S = d.STORM, C = d.shade.C, go = (sec, o = {}) => { for (let k = 0; k < sec * 10; k++) d.weather(0.1, 1000 + (n += 0.1), { sun: { x: 0.34, y: 0.16, z: 0.93 }, night: 0, ...o }); }; let n = 0; d.capture(true);
    R.live = false; R.head = -5000; R.due = 1e9; go(1, { still: true }); const dry = [R.here, R.over, R.damp];
    R.due = 5; go(20, { still: true }); const held = R.live; go(16); const came = R.live, far = [d.rainAt(0, 330), d.rainAt(0, 0)];
    d.step(0.02); const lit = C.sun.value.r; while (R.head < 60) go(0.5); const early = [R.here, R.over]; while (R.head < 200) go(0.5); d.step(0.02); const on = [R.here, R.over, R.damp, C.sun.value.r / lit, d.rain.streaks.visible, R.bow];
    while (R.head < 560) go(0.5); const bow = R.bow, left = [R.here, R.damp]; go(0.1, { sun: { x: 0.25, y: 0.86, z: 0.4 } }); const noon = R.bow; go(0.1, { night: 1 }); const night = R.bow; while (R.live) go(0.5); const gone = [R.here, R.over, R.bow, R.due]; go(120); d.step(0.02);
    const back = C.sun.value.r / lit; R.due = 1e9; S.next = 1; const c0 = S.count; go(3); const day = S.count - c0; go(60, { night: 1 }); const flashes = S.count - c0, gaps = S.beats.slice(1).map((b, i) => b[0] / (i + 1));
    return { dry, held, came, far, early, on, bow, left, noon, night, gone, back, damp: R.damp, day, flashes, gap: Math.min(1, ...gaps) }; });
  check('it is dry until a shower is due, and time standing still sends none', w.dry.every(v => v === 0) && !w.held && w.came);
  check(`a shower starts out at sea (${w.far[0].toFixed(2)} there, ${w.far[1]} here)`, w.far[0] > 0.3 && w.far[1] === 0);
  check(`then it rains here (${w.on[0].toFixed(2)}), dark (${w.on[1].toFixed(2)}), the boards wet (${w.on[2].toFixed(2)}), the sun down to ${w.on[3].toFixed(2)}`, w.on[0] > 0.95 && w.on[1] > 0.95 && w.on[2] > 0.8 && w.on[3] < 0.35 && w.on[4] && w.on[5] === 0);
  check(`when it leaves there is a bow (${w.bow.toFixed(2)}), at a low sun only (noon ${w.noon.toFixed(2)}, night ${w.night.toFixed(2)})`, w.bow > 0.9 && w.noon < 0.02 && w.night === 0 && w.left[0] === 0 && w.left[1] > 0.4);
  check(`and the light comes all the way back (${w.back.toFixed(3)}), dry (${w.damp.toFixed(2)}), the next one minutes off (${w.gone[3].toFixed(0)} s)`, Math.abs(w.back - 1) < 0.01 && w.damp === 0 && w.gone[0] === 0 && w.gone[3] > 200);
  check(`far lightning only after dark (${w.day} by day, ${w.flashes} in a minute of night), its beats ${w.gap.toFixed(2)} s apart or more`, w.day === 0 && w.flashes >= 2 && w.flashes <= 6 && w.gap > 0.333);
  const f = await page.evaluate(() => { const T = window.__tt, d = T.debug, F = d.hearthFire, go = (sec, night) => { for (let k = 0; k < sec * 10; k++) { d.shade.U.night.value = night; F.update(0.1, k / 10, T.camera); } }; d.RAIN.live = false; d.RAIN.damp = 0; go(900, 0); const low = F.state.heat; go(60, 1); const night = F.state.heat; const hit = { object: F.hit, point: F.hit.position }; d.actOn(hit); go(4, 1); const fed = F.state.heat, light = F.light.intensity; d.RAIN.damp = 1; go(30, 1); const wet = F.state.heat; d.RAIN.damp = 0; go(30, 1); const again = F.state.heat;
    const [x, y, z] = d.fireSpot, near = d.clutter().filter(c => Math.hypot(c.x - x, c.z - z) < 0.6).length; return { low, night, fed, light, wet, again, y, near, ray: d.rayTargets.includes(F.hit), from: Math.hypot(x - T.chair.p[0], z - T.chair.p[2]) }; });
  check(`the fire burns down (${f.low.toFixed(2)}), keeps in after dark (${f.night.toFixed(2)}), and takes more wood when you point at it (${f.fed.toFixed(2)})`, f.ray && f.low < 0.3 && f.night > 0.45 && f.fed > f.night + 0.2 && f.light > 2);
  check(`rain gets it down to smoke (${f.wet.toFixed(2)}) and it comes back (${f.again.toFixed(2)})`, f.wet < 0.2 && f.again > 0.5);
  check(`it stands on dry sand (${f.y.toFixed(2)} m) within warmth of the chair (${f.from.toFixed(1)} m), clear of everything`, f.y > 0.6 && f.from > 1.2 && f.from < 2.4 && f.near === 0);
  const ear = await page.evaluate(async () => { const d = window.__tt.debug; d.audioStart(); const a = window.__tt.debug.ear.levels(); return a && Object.values(a).every(v => v === 0); });
  check('and in the dry the rain makes no sound at all', ear === true);
  };
  parts.seat = async () => {
  const page = await visitor();
  // ── the moods ──
  const moods = await page.evaluate(() => {
    const out = [];
    for (let i = 0; i < window.__tt.MOODS.length; i++) {
      window.__tt.setMood(i, true);
      out.push({
        i: window.__tt.mood,
        name: window.__tt.MOODS[i].name,
        fog: window.__tt.debug.day().fog,
      });
    }
    window.__tt.setMood(0, true);
    return out;
  });
  check(`there are ${moods.length} moods and each one selects`,
    moods.every((m, i) => m.i === i) && moods.length >= 3);
  check(`and each repaints the world (${moods.map(m => m.fog).join(' ')})`,
    new Set(moods.map(m => m.fog)).size === moods.length);

  // ── the book ──
  const bookRun = [];
  const pageCount = await page.evaluate(() => window.__tt.debug.book().pages);
  for (let i = 0; i < Math.ceil(pageCount / 2) + 1; i++) {
    bookRun.push(await page.evaluate(() => {
      window.__tt.debug.bookAct();
      return window.__tt.debug.book();
    }));
  }
  check('the book opens on the first page', bookRun[0].open === true && bookRun[0].page === 0);
  check('and turns two pages at a time', bookRun[1].open === true && bookRun[1].page === 2);
  check('and shuts itself at the end rather than running off it',
    bookRun[bookRun.length - 1].open === false && bookRun[bookRun.length - 1].page === 0);

  // ── the radio, and the credit it is required to carry ──
  const list = await page.evaluate(() => window.__tt.debug.PLAYLIST);
  const unattributed = list.filter(t => !t.title || !t.artist || !t.note || !t.source);
  check(`every track names its artist and why it is free to play${unattributed.length ? ` — ${unattributed.map(t => t.file)}` : ''}`,
    list.length > 0 && unattributed.length === 0);
  const dead = [];
  for (const t of list) {
    if (/^https?:/.test(t.file)) continue;             // an off-site URL is not ours to check
    const r = await page.request.get(`${base}/toko-trip/${t.file}`);
    if (!r.ok()) dead.push(t.file);
  }
  check(`and every track file is really there${dead.length ? ` — ${dead}` : ''}`, dead.length === 0);

  // pressing it must say something IMMEDIATELY — decoding a 78 takes seconds,
  // and a button that looks dead for three of them gets pressed twice
  const firstPress = await page.evaluate(() => {
    window.__tt.debug.radioToggle();
    return window.__tt.debug.radio();
  });
  check('pressing the radio shows a card at once, before the record decodes',
    firstPress.on === true && firstPress.plaque === true);
  const cycle = [firstPress];
  for (let i = 0; i < list.length + 1; i++) {
    cycle.push(await page.evaluate(() => {
      window.__tt.debug.radioToggle();
      return window.__tt.debug.radio();
    }));
  }
  check(`the radio walks every track then its own bed then off (${cycle.map(c => c.track).join(' ')})`,
    cycle[cycle.length - 1].on === false && cycle[cycle.length - 1].plaque === false);

  // ── comfort, and the slate that sets it ──
  // These are the dials that can only be judged with the headset on, so the
  // thing worth gating is that they can be MOVED with the headset on: one
  // mesh, four rows read off a UV, and a menu read off a UV is one bad
  // divisor away from every tap moving the wrong setting.
  const comfort0 = await page.evaluate(() => window.__tt.debug.comfort());
  check(`comfort starts on its defaults (${comfort0.speed} · ${comfort0.turn} · edges ${comfort0.vig} · sound ${comfort0.sound})`,
    comfort0.speed === 'easy' && comfort0.turn === 'snap 30'
    && comfort0.vig === 1 && comfort0.sound === 1);
  check('the slate is a ray target',
    await page.evaluate(() => window.__tt.debug.rayTargets.includes(window.__tt.debug.slate)));
  const vig = await page.evaluate(() => window.__tt.debug.vignette());
  check(`the vignette is open while you stand still (${vig.opacity})`, vig.on === false);
  // it must hang off the HEAD: a vignette parented to the world is a black
  // ring you walk out of, which is worse than not having one
  check('and it is a mesh on the camera, not a post pass', await page.evaluate(() => {
    let found = false;
    window.__tt.camera.traverse(o => { if (o.isMesh && o.renderOrder === 999) found = true; });
    return found;
  }));

  await page.waitForFunction(() => window.__tt.debug.perf().fps > 0, null, { timeout: 60000 })
    .catch(() => {});
  const perf = await page.evaluate(() => window.__tt.debug.perf());
  check(`the frame cost is measurable (${perf.fps} fps · ${perf.ms} ms · ${perf.calls} draws · ${perf.backend})`,
    perf.fps > 0 && perf.calls > 0 && perf.tris > 0);
  check('and it is off until it is asked for', perf.on === false);

  const rows = await page.evaluate(() => {
    const d = window.__tt.debug, seen = [];
    d.slateAct(0);
    const perfOn = d.perf().on;
    for (const row of [1, 1, 1, 2, 3, 4, 5]) { d.slateAct(row); seen.push(d.comfort()); }
    return { perfOn, seen };
  });
  check('the top row turns the readout on from inside the headset', rows.perfOn === true);
  check(`GLIDE cycles and wraps (${rows.seen.slice(0, 3).map(c => c.speed).join(' ')})`,
    rows.seen[0].speed === 'brisk' && rows.seen[1].speed === 'gentle' && rows.seen[2].speed === 'easy');
  check(`TURN cycles (${rows.seen[3].turn})`, rows.seen[3].turn === 'snap 45');
  check(`EDGES toggles (${rows.seen[4].vig})`, rows.seen[4].vig === 0);
  check(`SOUND toggles (${rows.seen[5].sound})`, rows.seen[5].sound === 0);
  check(`TIME cycles (${rows.seen[6].time})`, rows.seen[6].time !== rows.seen[5].time);
  // and one row must not move another: the UV divisor is the whole menu
  check('and one row moves one dial',
    rows.seen[6].speed === 'easy' && rows.seen[6].turn === 'snap 45'
    && rows.seen[6].vig === 0 && rows.seen[6].sound === 0);
  check('and SOUND really silences everything, not just the surf',
    await page.evaluate(() => window.__tt.debug.air().master) === 0);
  await page.evaluate(() => window.__tt.debug.setComfort('sound', 1));
  check('and turning it back on restores it',
    await page.evaluate(() => window.__tt.debug.air().master) === 1);

  // ── the soundscape ──
  // The point of it is that it comes from SOMEWHERE. A bed panned to the
  // middle of your head is a soundtrack; the surf has to be at the water,
  // so that walking down the beach walks into it.
  const air = await page.evaluate(() => window.__tt.debug.air());
  check(`the sound started with the island (${air.surf.length} surf emitters, ${air.wind.length} in the crowns)`,
    air.started === true && air.surf.length >= 4 && air.wind.length >= 1);
  // "on the waterline" used to mean groundHeight ~ 0, which was true only
  // while sea level was a constant. The waterline is at the TIDE now, and
  // that is the invariant worth asserting.
  const tideNow = await page.evaluate(() => window.__tt.debug.tide().level);
  const offshore = air.surf.filter(v => Math.abs(v.ground - tideNow) > 0.12);
  check(`and every surf emitter sits on the waterline, wherever the tide has put it (tide ${tideNow.toFixed(3)})${offshore.length ? ` — ${offshore.map(v => v.ground)}` : ''}`,
    offshore.length === 0);
  check(`and they are spread round the island, not stacked (${air.surf.map(v => v.at[0]).join(' ')})`,
    new Set(air.surf.map(v => v.at.join(','))).size === air.surf.length);
  // the wash must breathe with the tide that is drawn, not on its own clock
  const breath = await page.evaluate(async () => {
    const d = window.__tt.debug, out = [];
    for (let i = 0; i < 24; i++) {
      out.push(d.air().surf[0].gain);
      await new Promise(r => setTimeout(r, 220));
    }
    return out;
  });
  check(`the wash breathes with the visible tide (${Math.min(...breath).toFixed(3)}…${Math.max(...breath).toFixed(3)})`,
    Math.max(...breath) - Math.min(...breath) > 0.02);
  // the mood mixes the air: dusk goes quiet and dark, midday brightens it
  const airByMood = await page.evaluate(() => {
    const out = [];
    for (let i = 0; i < window.__tt.MOODS.length; i++) {
      window.__tt.setMood(i, true);
      out.push(window.__tt.debug.air().cut);
    }
    window.__tt.setMood(0, true);
    return out;
  });
  check(`and each mood mixes it differently (cut ${airByMood.join(' ')})`,
    new Set(airByMood).size === airByMood.length);
  check('a gull can cry without throwing', await page.evaluate(() => {
    try { window.__tt.debug.gullCry(); return true; } catch (e) { return false; }
  }));
  // THE WIND IS GUSTS (v19). A steady hiss from three crowns at head height
  // was the owner's "annoying": between gusts the air must be SILENT, and a
  // gust must come and go on its own. Driven through gustUpdate with a big
  // step rather than waited for — the sandbox runs at two frames a second.
  // ONE WIND (v36): it crosses. The bay has it before the chair, the chair before the trees.
  const cross = await page.evaluate(() => { const d = window.__tt.debug, out = []; d.gustNow(-11); for (let k = 0; k < 150; k++) { d.gustUpdate(0.15); out.push([d.gustAt(0, 50), d.gustAt(0, 0), d.gustAt(0, -20)]); } const first = i => out.findIndex(o => o[i] > 0.4) * 0.15, L = d.leaves.list; const at = L.map(l => [l.x, l.z]); d.gustNow(1); for (let k = 0; k < 120; k++) { d.gustUpdate(0.02); d.leaves.update(0.02); } let moved = 0; L.forEach((l, i) => { if (Math.hypot(l.x - at[i][0], l.z - at[i][1]) > 0.2) moved++; }); d.gustUpdate(40); d.gustUpdate(0.01); for (let k = 0; k < 400; k++) d.leaves.update(0.02); return { first: [first(0), first(1), first(2)], moved, still: L.every(l => Math.hypot(l.vx, l.vz) < 0.05 && l.y === 0) }; });
  check(`a breeze crosses the bay, the beach and the trees in turn (${cross.first.map(v => v.toFixed(1)).join(', ')} s)`, cross.first[0] > 0 && cross.first[1] > cross.first[0] + 4 && cross.first[2] > cross.first[1] + 2);
  check(`and takes the dry leaves with it (${cross.moved} of 34), which come to rest`, cross.moved > 8 && cross.still);
  const wind = await page.evaluate(async () => {
    const d = window.__tt.debug, frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    d.gustNow(); d.gustUpdate(2.6);
    const peak = d.air().gust;
    await frame();
    const loud = d.air().wind;
    d.gustUpdate(30);
    await frame();
    const after = d.air();
    return { peak, loud, quiet: after.wind, gust: after.gust, next: after.nextGust };
  });
  check(`a gust rises and the crowns rustle with it (gust ${wind.peak}, ${wind.loud.join(' ')})`,
    wind.peak > 0.9 && wind.loud.some(g => g > 0.02) && wind.loud.every(g => g < 0.06));
  check(`and between gusts the air is silent, not a fan in the next room (${wind.quiet.join(' ')}, next in ${wind.next} s)`,
    wind.gust === 0 && wind.quiet.every(g => g === 0) && wind.next >= 5);

  // ── the way back, the same one every cabinet carries ──
  const home = await page.goto(`${base}/toko-trip/`, { waitUntil: 'domcontentloaded' })
    .then(() => page.waitForSelector('.arcade-home', { timeout: 60000 }).then(() => true, () => false));
  check('the island carries the arcade home button', home);
  // the settings were tuned once, in a headset, and must still be there the
  // next visit — otherwise every session starts by tuning them again
  await page.waitForFunction(() => window.__tt && window.__tt.debug, null, { timeout: 120000 })
    .catch(() => {});
  const kept = await page.evaluate(() => window.__tt.debug.comfort());
  check(`and remembers what you set (${kept.speed} · ${kept.turn} · edges ${kept.vig} · sound ${kept.sound})`,
    kept.speed === 'easy' && kept.turn === 'snap 45' && kept.vig === 0 && kept.sound === 1);

  };

  parts.cards = async () => {
  const page = await visitor();
  // ── the postcard (v20) ──
  // The testing hook: the side table says what is new, one tap takes you
  // there at the right hour, and one more sends a verdict home. Everything
  // below is the card's contract with the person holding the headset.
  await page.waitForFunction(() => window.__tt.debug.news().sendable, null, { timeout: 30000 }).catch(() => {});
  const news0 = await page.evaluate(() => { window.__tt.debug.resetNews(); return window.__tt.debug.news(); });
  check(`the postcard leads with the newest thing (${news0.card}; ${news0.fresh.join(', ')})`,
    news0.fresh.length > 20);
  check('and it can reach the arcade\'s feedback transport', news0.sendable === true);
  check('the postcard is something you can point at',
    await page.evaluate(() => window.__tt.debug.rayTargets.includes(window.__tt.debug.postcard)));
  const frames = n => page.evaluate(n => new Promise(r => {
    const go = k => k ? requestAnimationFrame(() => go(k - 1)) : r();
    go(n);
  }), n);
  // cards that only point at a picture or a sky are walked past here, each checked for fitting its paper
  for (let i = 0; i < 9 && await page.evaluate(() => window.__tt.debug.news().card !== 'hour'); i++) {
    const c = await page.evaluate(async () => { const d = window.__tt.debug, was = d.news().card, fits = d.postcard.userData.fits, ph = d.day().phase; d.feedbackOff(); d.postcardAct(); await new Promise(r => { const go = k => k ? requestAnimationFrame(() => go(k - 1)) : r(); go(5); }); const moved = Math.abs(d.day().phase - ph); await d.verdictAct({ uv: { x: 0.2, y: 0.5 } }); return { was, fits, moved, next: d.news().card }; });
    check(`the ${c.was} card fits its paper, leaves the hour alone and moves on (${c.next})`, c.fits && c.moved < 0.02 && c.next !== c.was);
  }
  // the next is about the hour: it faces you out to sea and leaves the sun alone
  const hour = await page.evaluate(async () => { const tt = window.__tt, d = tt.debug, fits = d.postcard.userData.fits, was = d.day().phase; d.feedbackOff(); d.postcardAct(); await new Promise(r => { const go = k => k ? requestAnimationFrame(() => go(k - 1)) : r(); go(5); });
    const v = tt.camera.getWorldDirection(tt.camera.position.clone()), moved = Math.abs(d.day().phase - was), r = await d.verdictAct({ uv: { x: 0.2, y: 0.5 } }); return { fits, z: v.z, moved, text: r && r.text, next: d.news().card }; });
  check(`the newest card leaves the hour as it is (${hour.moved.toFixed(4)}) and moves on (${hour.next})`, hour.fits && hour.moved < 0.02 && /hour/.test(hour.text) && hour.next === 'glow');
  // the light's is about the cave: its picture on the shelf
  const glow = await page.evaluate(async () => { const tt = window.__tt, d = tt.debug, fits = d.postcard.userData.fits; d.feedbackOff(); d.postcardAct(); await new Promise(r => { const go = k => k ? requestAnimationFrame(() => go(k - 1)) : r(); go(5); });
    const c = tt.camera, v = c.getWorldDirection(c.position.clone()), to = d.caveCard.position.clone().sub(c.position); to.y = v.y = 0; const r = await d.verdictAct({ uv: { x: 0.2, y: 0.5 } }); return { fits, facing: v.normalize().dot(to.normalize()), text: r && r.text, next: d.news().card }; });
  check(`the light's card turns you to the cave's picture (${glow.facing.toFixed(2)}) and moves on (${glow.next})`, glow.fits && glow.facing > 0.9 && /glow/.test(glow.text) && glow.next === 'weather');
  // the rain's turns you out to sea and calls a shower that is not here yet
  const wet = await page.evaluate(async () => { const tt = window.__tt, d = tt.debug, fits = d.postcard.userData.fits; d.feedbackOff(); d.postcardAct(); await new Promise(r => { const go = k => k ? requestAnimationFrame(() => go(k - 1)) : r(); go(5); });
    const v = tt.camera.getWorldDirection(tt.camera.position.clone()), live = d.RAIN.live, sea = d.rainAt(0, 180), here = d.rainAt(0, 0); const r = await d.verdictAct({ uv: { x: 0.2, y: 0.5 } }); d.RAIN.live = false; d.RAIN.head = -5000; d.RAIN.due = 1e9; return { fits, out: v.z, live, sea, here, text: r && r.text, next: d.news().card }; });
  check(`the rain's card turns you out to sea (${wet.out.toFixed(2)}), where it is raining (${wet.sea.toFixed(2)}) and not yet here (${wet.here}), and moves on (${wet.next})`, wet.fits && wet.live && wet.out > 0.8 && wet.sea > 0.9 && wet.here === 0 && /weather/.test(wet.text) && wet.next === 'dunes');
  // then to the dunes' picture on the shelf
  const dunes = await page.evaluate(async () => { const tt = window.__tt, d = tt.debug, fits = d.postcard.userData.fits; d.feedbackOff(); d.postcardAct(); await new Promise(r => { const go = k => k ? requestAnimationFrame(() => go(k - 1)) : r(); go(5); });
    const c = tt.camera, v = c.getWorldDirection(c.position.clone()), to = d.dunesCard.position.clone().sub(c.position); to.y = v.y = 0; const r = await d.verdictAct({ uv: { x: 0.2, y: 0.5 } }); return { fits, facing: v.normalize().dot(to.normalize()), text: r && r.text, next: d.news().card, gap: Math.min(d.dunesCard.position.distanceTo(d.lakeCard.position), d.dunesCard.position.distanceTo(d.iceCard.position), d.iceCard.position.distanceTo(d.dustCard.position)), ray: d.rayTargets.includes(d.dunesCard) && d.rayTargets.includes(d.iceCard) }; });
  check(`the dunes' card turns you to its picture (${dunes.facing.toFixed(2)}, ${dunes.gap.toFixed(2)} m from the next), and moves on (${dunes.next})`, dunes.fits && dunes.ray && dunes.facing > 0.95 && dunes.gap > 0.17 && /dunes/.test(dunes.text) && dunes.next === 'breeze');
  // the wind's turns you out to sea and sends it
  const air = await page.evaluate(async () => { const tt = window.__tt, d = tt.debug, fits = d.postcard.userData.fits; d.feedbackOff(); d.postcardAct(); await new Promise(r => { const go = k => k ? requestAnimationFrame(() => go(k - 1)) : r(); go(5); });
    const v = tt.camera.getWorldDirection(tt.camera.position.clone()), far = d.gustAt(0, 45); d.gustUpdate(5.5); const sea = d.gustAt(0, 45), here = d.gustAt(0, 0); const r = await d.verdictAct({ uv: { x: 0.2, y: 0.5 } }); return { fits, out: v.z, far, sea, here, text: r && r.text, next: d.news().card }; });
  check(`the wind's card turns you out to sea (${air.out.toFixed(2)}), where it is blowing first (${air.sea.toFixed(2)} there, ${air.here.toFixed(2)} here), and moves on (${air.next})`, air.fits && air.out > 0.8 && air.sea > 0.3 && air.here === 0 && /breeze/.test(air.text) && air.next === 'touch');
  // the newest turns you to the sand beside the deck
  const drawn = await page.evaluate(async () => { const tt = window.__tt, d = tt.debug, fits = d.postcard.userData.fits; d.feedbackOff(); d.postcardAct(); await new Promise(r => { const go = k => k ? requestAnimationFrame(() => go(k - 1)) : r(); go(5); });
    const c = tt.camera, v = c.getWorldDirection(c.position.clone()); let sand = 0; for (let k = 1.5; k < 6; k += 0.25) if (d.onSand(c.position.x + v.x * k, c.position.z + v.z * k)) sand++;
    const r = await d.verdictAct({ uv: { x: 0.2, y: 0.5 } }); return { fits, sand, text: r && r.text, next: d.news().card }; });
  check(`the sand's card turns you to sand you can draw on (${drawn.sand} of 18 steps), and moves on (${drawn.next})`, drawn.fits && drawn.sand > 5 && /touch/.test(drawn.text) && drawn.next === 'closeup');
  // the cove's own turns you to the trees behind the chair
  const close = await page.evaluate(async () => { const tt = window.__tt, d = tt.debug, fits = d.postcard.userData.fits; d.feedbackOff(); d.postcardAct(); await new Promise(r => { const go = k => k ? requestAnimationFrame(() => go(k - 1)) : r(); go(5); });
    const v = tt.camera.getWorldDirection(tt.camera.position.clone()), r = await d.verdictAct({ uv: { x: 0.2, y: 0.5 } }); return { fits, back: -v.z, text: r && r.text, next: d.news().card }; });
  check(`the cove's card turns you to the jungle (${close.back.toFixed(2)}), and moves on (${close.next})`, close.fits && close.back > 0.8 && /closeup/.test(close.text) && close.next === 'towers');
  // the lake's turns you to its picture
  const towers = await page.evaluate(async () => { const tt = window.__tt, d = tt.debug; d.feedbackOff(); d.postcardAct(); await new Promise(r => { const go = k => k ? requestAnimationFrame(() => go(k - 1)) : r(); go(5); });
    const c = tt.camera, v = c.getWorldDirection(c.position.clone()), to = d.lakeCard.position.clone().sub(c.position); to.y = v.y = 0; const r = await d.verdictAct({ uv: { x: 0.2, y: 0.5 } }); return { facing: v.normalize().dot(to.normalize()), text: r && r.text, next: d.news().card }; });
  check(`the lake's card turns you to its picture (${towers.facing.toFixed(2)}), and moves on (${towers.next})`, towers.facing > 0.95 && /towers/.test(towers.text) && towers.next === 'dustwake');
  // the one before is another game: turned to its picture, and named whole
  const dust = await page.evaluate(async () => { const tt = window.__tt, d = tt.debug, fits = [d.postcard.userData.fits]; d.feedbackOff(); d.postcardAct(); await new Promise(r => { const go = k => k ? requestAnimationFrame(() => go(k - 1)) : r(); go(5); });
    const c = tt.camera, v = c.getWorldDirection(c.position.clone()), to = d.dustCard.position.clone().sub(c.position); to.y = v.y = 0; const r = await d.verdictAct({ uv: { x: 0.2, y: 0.5 } }); fits.push(d.postcard.userData.fits); return { facing: v.normalize().dot(to.normalize()), text: r && r.text, next: d.news().card, fits }; });
  check(`Dustwake's card turns you to its picture (${dust.facing.toFixed(2)}), and moves on (${dust.next})`, dust.facing > 0.95 && /dustwake/.test(dust.text) && dust.next === 'heights');
  check('a long title on the news card is set smaller, not cut off', dust.fits.every(Boolean));
  // the ridge's turns you to its picture on the shelf
  const heights = await page.evaluate(async () => { const tt = window.__tt, d = tt.debug; d.feedbackOff(); d.postcardAct(); await new Promise(r => { const go = k => k ? requestAnimationFrame(() => go(k - 1)) : r(); go(5); });
    const c = tt.camera, v = c.getWorldDirection(c.position.clone()), to = d.ridgeCard.position.clone().sub(c.position); to.y = v.y = 0; const r = await d.verdictAct({ uv: { x: 0.2, y: 0.5 } }); return { facing: v.normalize().dot(to.normalize()), text: r && r.text, next: d.news().card }; });
  check(`the ridge's card turns you to its picture (${heights.facing.toFixed(2)}), and moves on (${heights.next})`, heights.facing > 0.95 && /heights/.test(heights.text) && heights.next === 'cave');
  // and the cave's
  const carved = await page.evaluate(async () => { const tt = window.__tt, d = tt.debug; d.feedbackOff(); d.postcardAct(); await new Promise(r => { const go = k => k ? requestAnimationFrame(() => go(k - 1)) : r(); go(5); });
    const c = tt.camera, v = c.getWorldDirection(c.position.clone()), to = d.caveCard.position.clone().sub(c.position); to.y = v.y = 0; const r = await d.verdictAct({ uv: { x: 0.2, y: 0.5 } }); return { facing: v.normalize().dot(to.normalize()), text: r && r.text, next: d.news().card }; });
  check(`the cave's card turns you to its picture (${carved.facing.toFixed(2)}), and moves on (${carved.next})`, carved.facing > 0.95 && /cave/.test(carved.text) && carved.next === 'wood');
  // and the wood's to its own, the first on the shelf
  const woods = await page.evaluate(async () => { const tt = window.__tt, d = tt.debug; d.feedbackOff(); d.postcardAct(); await new Promise(r => { const go = k => k ? requestAnimationFrame(() => go(k - 1)) : r(); go(5); });
    const c = tt.camera, v = c.getWorldDirection(c.position.clone()), to = d.woodCard.position.clone().sub(c.position); to.y = v.y = 0; const r = await d.verdictAct({ uv: { x: 0.2, y: 0.5 } }); return { facing: v.normalize().dot(to.normalize()), text: r && r.text, next: d.news().card }; });
  check(`the wood's card turns you to its picture (${woods.facing.toFixed(2)}), and moves on (${woods.next})`, woods.facing > 0.95 && /wood/.test(woods.text) && woods.next === 'travel');
  // the travel one points at the shelf too: tapped, answered, and out of the way
  const going = await page.evaluate(async () => { const d = window.__tt.debug; d.feedbackOff(); d.postcardAct(); await new Promise(r => { const go = k => k ? requestAnimationFrame(() => go(k - 1)) : r(); go(5); }); const r = await d.verdictAct({ uv: { x: 0.2, y: 0.5 } }); return { text: r && r.text, next: d.news().card }; });
  check(`the travel card is answered, and moves on (${going.next})`, /travel/.test(going.text) && going.next === 'lake');
  // the lake's card turns you to its picture, at the far end of the shelf
  const lake = await page.evaluate(async () => { const tt = window.__tt, d = tt.debug; d.feedbackOff(); d.postcardAct(); await new Promise(r => { const go = k => k ? requestAnimationFrame(() => go(k - 1)) : r(); go(5); });
    const c = tt.camera, v = c.getWorldDirection(c.position.clone()), to = d.lakeCard.position.clone().sub(c.position); to.y = v.y = 0; const r = await d.verdictAct({ uv: { x: 0.2, y: 0.5 } }); return { facing: v.normalize().dot(to.normalize()), text: r && r.text, next: d.news().card, gap: d.lakeCard.position.distanceTo(d.ridgeCard.position), ray: d.rayTargets.includes(d.lakeCard) }; });
  check(`the lake's card turns you to its picture (${lake.facing.toFixed(2)}, ${lake.gap.toFixed(2)} m from the next), and moves on (${lake.next})`, lake.ray && lake.facing > 0.95 && lake.gap > 0.17 && /lake/.test(lake.text) && lake.next === 'neon');
  // the neon's card turns you to the cave's picture, and the next in line comes up
  const neon = await page.evaluate(async () => { const tt = window.__tt, d = tt.debug; d.feedbackOff(); d.postcardAct(); await new Promise(r => { const go = k => k ? requestAnimationFrame(() => go(k - 1)) : r(); go(5); });
    const c = tt.camera, v = c.getWorldDirection(c.position.clone()), to = d.caveCard.position.clone().sub(c.position); to.y = v.y = 0; const r = await d.verdictAct({ uv: { x: 0.2, y: 0.5 } }); return { facing: v.normalize().dot(to.normalize()), text: r && r.text, next: d.news().card }; });
  check(`the neon's card turns you to the cave's (${neon.facing.toFixed(2)}), and moves on (${neon.next})`, neon.facing > 0.95 && /neon/.test(neon.text) && neon.next === 'ridge');
  // the ridge's card turns you to the shelf the picture cards stand on
  const shelf = await page.evaluate(async () => {
    const tt = window.__tt, d = tt.debug; d.feedbackOff(); d.postcardAct();
    await new Promise(r => { const go = k => k ? requestAnimationFrame(() => go(k - 1)) : r(); go(5); });
    const c = tt.camera, v = c.getWorldDirection(c.position.clone()), to = d.ridgeCard.position.clone().sub(c.position); to.y = v.y = 0;
    const r = await d.verdictAct({ uv: { x: 0.2, y: 0.5 } }), all = [d.woodCard, d.caveCard, d.ridgeCard].map(o => o.position);
    return { facing: v.normalize().dot(to.normalize()), text: r && r.text, next: d.news().card, gap: Math.min(all[0].distanceTo(all[1]), all[1].distanceTo(all[2])), ray: d.rayTargets.includes(d.ridgeCard) };
  });
  check(`the ridge's card turns you to the shelf of cards (${shelf.gap.toFixed(2)} m apart), and moves on (${shelf.next})`, shelf.ray && shelf.facing > 0.95 && shelf.gap > 0.17 && /ridge/.test(shelf.text) && shelf.next === 'jungle');
  // the jungle's card turns you round to face it
  const back = await page.evaluate(async () => {
    const tt = window.__tt, d = tt.debug; d.feedbackOff(); d.postcardAct();
    await new Promise(r => { const go = k => k ? requestAnimationFrame(() => go(k - 1)) : r(); go(5); });
    const c = tt.camera, v = c.getWorldDirection(c.position.clone()), r = await d.verdictAct({ uv: { x: 0.2, y: 0.5 } });
    return { at: d.jungleAt(c.position.x + v.x * 9, c.position.z + v.z * 9), away: v.x * Math.sin(tt.chair.yaw) + v.z * Math.cos(tt.chair.yaw), text: r && r.text, next: d.news().card };
  });
  check(`the jungle's card turns you round to face it (${back.at.toFixed(2)} jungle ahead), and moves on (${back.next})`, back.at > 0.5 && back.away < -0.8 && /jungle/.test(back.text) && back.next === 'cove');
  // the cove's own card: golden hour, on the beach, and a verdict moves it on
  const first = await page.evaluate(async () => {
    const d = window.__tt.debug; d.feedbackOff(); d.postcardAct();
    await new Promise(r => { const go = k => k ? requestAnimationFrame(() => go(k - 1)) : r(); go(5); });
    const mood = window.__tt.mood, r = await d.verdictAct({ uv: { x: 0.2, y: 0.5 } });
    return { mood, text: r && r.text, next: d.news().card };
  });
  check(`the new cove is shown at golden hour, and the card moves on (${first.next})`, first.mood === 0 && /cove/.test(first.text) && first.next === 'seafire');
  // and the picture card beside it is a door
  const door = await page.evaluate(() => { const d = window.__tt.debug; return { ray: d.rayTargets.includes(d.woodCard), pic: !!d.woodCard.material.map, away: d.woodCard.position.distanceTo(d.postcard.position) }; });
  check(`the card from the wood lies beside it (${door.away.toFixed(2)} m apart)`, door.ray && door.pic && door.away > 0.12 && door.away < 0.5);
  const wood = await page.request.get(new URL('wood/index.html', page.url()).href);
  check(`and the wood is there to go to (${wood.status()})`, wood.status() === 200);
  const cavern = await page.request.get(new URL('cave/index.html', page.url()).href);
  check(`and so is the cave (${cavern.status()})`, cavern.status() === 200);
  const above = await page.request.get(new URL('ridge/index.html', page.url()).href);
  check(`and the ridge (${above.status()})`, above.status() === 200);
  const raft = await page.request.get(new URL('lake/index.html', page.url()).href);
  check(`and the lake (${raft.status()})`, raft.status() === 200);
  const rug = await page.request.get(new URL('dunes/index.html', page.url()).href);
  check(`and the dunes (${rug.status()})`, rug.status() === 200);
  const ice = await page.request.get(new URL('ice/index.html', page.url()).href);
  check(`and the ice (${ice.status()})`, ice.status() === 200);
  await page.evaluate(() => window.__tt.debug.postcardAct());
  await frames(5);
  const visit = await page.evaluate(() => {
    const tt = window.__tt, d = tt.debug, cam = tt.camera;
    const dir = cam.getWorldDirection(cam.position.clone());
    const vp = d.verdict.position;
    return {
      mood: tt.mood, news: d.news(), fire: d.fire(),
      at: [cam.position.x, cam.position.z], ground: tt.groundHeight(cam.position.x, cam.position.z),
      tide: d.tide().level, toBoard: dir.x * (vp.x - cam.position.x) + dir.z * (vp.z - cam.position.z),
    };
  });
  check(`tapping it takes you to dusk (${visit.mood})`, visit.mood === 1);
  check(`onto the beach, dry, just above the water (ground ${visit.ground.toFixed(2)} over tide ${visit.tide.toFixed(2)})`,
    visit.ground > visit.tide && visit.ground < visit.tide + 0.6);
  check(`facing the question, which stands in the sand (${visit.toBoard.toFixed(2)})`,
    visit.news.verdictUp === true && visit.news.verdictFor === 'seafire' && visit.toBoard > 0.5);
  check(`and the surf is glowing blue (fire ${visit.fire.seaFire}, tint ${visit.fire.tint.join(' ')})`,
    visit.fire.seaFire > 0.6 && visit.fire.tint[2] > visit.fire.tint[0] * 1.5);
  const aim = await page.evaluate(() => {
    // straight out to sea — the way the visit faced you — not at the board,
    // which stands off to one side and can have sand under the ray
    const tt = window.__tt, d = tt.debug, c = tt.camera.position;
    const dx = Math.sin(tt.chair.yaw) * 1.5, dz = Math.cos(tt.chair.yaw) * 1.5;
    return {
      sea: d.sparkAt(c.x, c.y, c.z, dx, -0.45, dz),           // out past the shallows, into the water
      sand: d.sparkAt(c.x, c.y, c.z, -dx * 0.2, -1, -dz * 0.2), // at your own feet
      sky: d.sparkAt(c.x, c.y, c.z, dx, 0.3, dz),
    };
  });
  check(`pointing at the sea lights it (${aim.sea} flecks), the sand and the sky do not (${aim.sand}, ${aim.sky})`,
    aim.sea > 0 && aim.sand === 0 && aim.sky === 0);
  const said = await page.evaluate(async () => {
    const d = window.__tt.debug;
    d.feedbackOff();                                   // kept locally, sent nowhere
    const before = d.feedbackKept().length;
    const r = await d.verdictAct({ uv: { x: 0.2, y: 0.5 } });
    return { r, kept: d.feedbackKept().length - before, last: d.feedbackKept()[0], news: d.news() };
  });
  check(`one tap is a verdict (${said.r && said.r.text})`,
    said.r && said.r.rating === 5 && /seafire/.test(said.r.text) && /more of this/.test(said.r.text));
  check(`and it goes through the arcade's feedback, filed under this cabinet (${said.r && said.r.how})`,
    said.kept === 1 && said.last.game === 'tokotrip' && said.last.kind === 'try');
  check(`then the board goes and the card moves on (${said.news.card}; tried ${said.news.tried.join(',')})`,
    said.news.verdictUp === false && said.news.card === 'sea' && said.news.tried.includes('seafire'));
  const noon = await page.evaluate(async () => {
    const d = window.__tt.debug;
    d.postcardAct();
    await new Promise(r => { const go = k => k ? requestAnimationFrame(() => go(k - 1)) : r(); go(5); });
    const tt = window.__tt, c = tt.camera.position;
    const r = await d.verdictAct({ uv: { x: 0.8, y: 0.5 } });
    return { mood: tt.mood, fire: d.fire().seaFire, spark: d.sparkAt(c.x, c.y, c.z, Math.sin(tt.chair.yaw) * 1.5, -0.9, Math.cos(tt.chair.yaw) * 1.5), r };
  });
  check(`the ripple visit is at golden hour, where the surf does not glow (fire ${noon.fire}, ${noon.spark} flecks)`,
    noon.mood === 0 && noon.fire < 0.25 && noon.spark === 0);
  check('and the right half says no', noon.r && noon.r.rating === 1 && /not this/.test(noon.r.text));
  const done = await page.evaluate(() => window.__tt.debug.news());
  check(`and when everything is tried the card says so rather than nagging (${done.card}, glow ${done.glow})`,
    done.card === null && done.fresh.length === 0);
  await page.evaluate(() => { window.__tt.debug.resetNews(); window.__tt.debug.goChair(); window.__tt.setMood(0, true); });

  // ── the first sit (v21) ──
  // The first headset session puts a board in front of the chair. It says
  // how to step and sit, then how to call the postcards, and goes — once per browser. Driven through its update with
  // the seated flag set by hand: there is no head in a flat browser.
  const sit1 = await page.evaluate(() => {
    const d = window.__tt.debug, c = window.__tt.chair;
    d.welcomeStart();
    const s0 = d.firstSit();
    d.welcomeUpdate(8);
    const s1 = d.firstSit();
    d.welcomeUpdate(1);
    const s2 = d.firstSit();
    d.welcomeUpdate(10);
    const s3 = d.firstSit();
    const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
    const ahead = (s0.at[0] - c.p[0]) * fx + (s0.at[2] - c.p[2]) * fz;
    return { s0, s1, s2, s3, ahead, target: d.rayTargets.includes(d.welcome) };
  });
  check(`the first sit stands a board in front of the chair (${sit1.ahead.toFixed(2)} m ahead, step ${sit1.s0.step})`,
    sit1.s0.up && sit1.s0.step === 0 && sit1.ahead > 0.8 && sit1.ahead < 2 && sit1.target);
  check(`then it says how to call the postcards (step ${sit1.s1.step})`, sit1.s1.step === 1);
  check(`and stays long enough to read (step ${sit1.s2.step})`, sit1.s2.step === 1 && sit1.s2.up);
  check(`then it goes, and does not come back (done v${sit1.s3.done})`, sit1.s3.up === false && sit1.s3.done >= 21);
  const perfVerdict = await page.evaluate(async () => {
    const d = window.__tt.debug;
    d.resetNews(); d.feedbackOff(); d.postcardAct();
    await new Promise(r => { const go = k => k ? requestAnimationFrame(() => go(k - 1)) : r(); go(5); });
    const r = await d.verdictAct({ uv: { x: 0.2 } });
    d.resetNews(); d.goChair();
    return r;
  });
  check(`a verdict carries the frame with it (${perfVerdict && perfVerdict.text.split(' · ').slice(-1)[0]})`,
    perfVerdict && perfVerdict.perf && typeof perfVerdict.perf.fps === 'number' && perfVerdict.perf.tier && /fps/.test(perfVerdict.text));

  // ── the prop door ──
  // The door's whole point is that it cannot fail quietly, so most of what is
  // worth gating here is the REFUSAL: each rule is proved against a synthetic
  // file, which is how the contract gets tested without a broken .glb being
  // committed to prove it.
  const props = await page.evaluate(() => window.__tt.debug.props());
  const named = ['chair', 'radio', 'cove'].map(id => props.slots.find(s => s.id === id));
  check(`the three named slots are declared (${named.map(s => s && s.id).join(' ')})`,
    named.every(s => s && s.tris > 0 && Array.isArray(s.span) && s.span.length === 3));
  check(`and each says how it is seated (${named.map(s => s && s.fit).join(' ')})`,
    named.every(s => ['ground', 'shelf', 'origin'].includes(s.fit)));
  // the enabling change: a chair file has nothing to replace unless the
  // code-built chair is its own object rather than baked into the static merge
  check('the chair is its own object, so a file can take its place',
    props.chairStandIn === true);
  check('a clean boot raises no cage and no banner',
    props.cages === 0 && props.banner === '');

  const probe = await page.evaluate(() => {
    const d = window.__tt.debug;
    return {
      ok: d.propProbe('chair'),
      animated: d.propProbe('chair', { clips: 2 }),
      skinned: d.propProbe('chair', { skinned: true }),
      fat: d.propProbe('chair', { tris: 99999 }),
      cm: d.propProbe('chair', { size: [120, 160, 130] }),
      tiny: d.propProbe('chair', { size: [0.012, 0.016, 0.013] }),
    };
  });
  check(`a conforming file passes (${probe.ok.tris} tris, ${probe.ok.dim.join('x')} m)`,
    probe.ok.why.length === 0);
  check(`animation is refused — props are static (${probe.animated.why[0] ?? 'NOT REFUSED'})`,
    probe.animated.why.some(w => /animation/i.test(w)));
  check(`a skinned mesh is refused (${probe.skinned.why[0] ?? 'NOT REFUSED'})`,
    probe.skinned.why.some(w => /skinned/i.test(w)));
  check(`over budget is refused (${probe.fat.why[0] ?? 'NOT REFUSED'})`,
    probe.fat.why.some(w => /triangles/i.test(w)));
  // the units mistake, both directions — the commonest export bug there is,
  // and the one that looks exactly like a prop nobody placed
  check(`a centimetre export is refused (${probe.cm.why[0] ?? 'NOT REFUSED'})`,
    probe.cm.why.some(w => /units/i.test(w)));
  check(`and so is one a hundred times too small (${probe.tiny.why[0] ?? 'NOT REFUSED'})`,
    probe.tiny.why.some(w => /units/i.test(w)));

  // and a failure has to be SEEN: a cage in the world and a line on the page
  const failed = await page.evaluate(() => {
    window.__tt.debug.propFail('radio', 'forced by the gate');
    const p = window.__tt.debug.props();
    // a cage is twelve unfogged magenta EDGES — not a wireframe mesh, which
    // is what it was before the edges read better. Assert the thing, not the
    // material flag the thing used to carry.
    let cage = false;
    window.__tt.scene.traverse(o => {
      if (o.isLineSegments && o.material?.fog === false) cage = true;
    });
    return { cages: p.cages, banner: p.banner, cage };
  });
  check(`a failed prop stands in the world as a cage (${failed.cages})`,
    failed.cages === 1 && failed.cage === true);
  check(`and says so on the page ("${failed.banner.slice(0, 40)}…")`,
    /PROP FAILED\s+radio/.test(failed.banner));

  // provenance: CC0 asks for nothing, everything else is credited in world
  const credit = await page.evaluate(() => {
    const d = window.__tt.debug;
    const zero = d.creditProp('Rowboat', 'Someone', 'CC0');
    const by = d.creditProp('Lantern', 'Someone Else', 'CC-BY 4.0');
    return { zero, by, lines: d.credits() };
  });
  check('CC0 is not credited, because it asks for nothing', credit.zero === false);
  check(`CC-BY is credited in world (${credit.lines[0] ?? 'NOTHING'})`,
    credit.by === true && credit.lines.some(l => /Lantern.*Someone Else.*CC-BY/.test(l)));

  // ── the way home ──
  check('there is a sign, and it is a ray target',
    await page.evaluate(() => !!window.__tt.debug.sign
      && window.__tt.debug.rayTargets.includes(window.__tt.debug.sign)));
  await page.evaluate(() => window.__tt.debug.goHome());
  await page.waitForFunction(() => document.querySelector('#cabinets .cab'), null, { timeout: 20000 })
    .catch(() => {});
  check(`the sign takes you to the arcade (${new URL(page.url()).pathname})`,
    new URL(page.url()).pathname === '/' || page.url().endsWith('/index.html'));
  check('and the arcade is really there when you land',
    await page.locator('#cabinets .cab').count() > 0);

  // ── the calibration tool ──
  const lab = await browser.newPage();
  const labErrors = [];
  lab.on('pageerror', e => labErrors.push(String(e)));
  await lab.goto(`${base}/toko-trip/chair-lab.html`, { waitUntil: 'domcontentloaded' });
  await lab.waitForFunction(() => window.__ttlab, null, { timeout: 30000 }).catch(() => {});
  check('chair-lab boots', await lab.evaluate(() => !!window.__ttlab));
  const labSays = await lab.evaluate(() => document.getElementById('status')?.textContent ?? '');
  // no headset in a sandbox: it must SAY so rather than sit there looking broken
  check(`and says why it cannot calibrate here ("${labSays.slice(0, 46)}…")`,
    /not (supported|available)/i.test(labSays));
  check('chair-lab throws nothing', labErrors.length === 0);
  await lab.close();

  };

  const want = (process.argv[2] || Object.keys(parts).join()).split(',');
  await Promise.all(want.map(n => parts[n]().catch(e => check(`${n} stopped: ${String(e.message || e).slice(0, 300)}`, false))));
  check(`zero page errors${errors.length ? ` — ${errors.slice(0, 2)}` : ''}`, errors.length === 0);

  await browser.close();
  server.close();

  console.log(`\n${fail === 0 ? 'all' : `${pass}/${pass + fail}`} toko-trip checks passed${fail ? ` — ${fail} FAILED` : ''}`);
  process.exit(fail === 0 ? 0 : 1);
})();
