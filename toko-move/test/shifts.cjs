// CAN A SHIFT BE WON, as a number.
//
// Nothing in this project had ever finished a shift. The gates certify that a
// job can be taken, a tram caught, a miss counted; none of them asks whether
// three deliveries fit in three thousand ticks, and the one time a person
// tried (v2.34, by hand, twice) the answer was 0/3 both times. This drives the
// real game — the real timetable, the real challenge, the real mobility
// controller — through the same commands the buttons call, and reports how
// often a shift ends ALL DELIVERED and where the others die.
//
// The fleet and the offers are deterministic (hashes, not rolls), so one bot
// playing one policy is ONE shift, not a sample. The variation that matters is
// the player's: which of three jobs, which of three plans, whether to wait or
// walk. So the bot is a family — a handful of named policies, plus RANDOM-BUT-
// SANE bots seeded 1..N that choose among the offered options the way a
// player who reads the panel might — and the report is a distribution.
//
// Time is stepped with flow.runTicks(1) between decisions, never the wall
// clock: a shift runs in well under a second and 200 of them in minutes.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const GATE = process.argv.includes('--gate');
const SURVEY = process.argv.includes('--survey');   // play the whole day with no target: how many deliveries does a day hold?
const N = Number(process.argv.find(a => /^\d+$/.test(a)) || (GATE ? 40 : 200));
const server = http.createServer((req, res) => {
  let p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
  if (!fs.existsSync(p)) { res.writeHead(404); return res.end('no'); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

// One shift, inside the page. `policy` is {job, plan, seed}: job/plan name a
// rule or 'random' (drawn from a seeded rng so a run can be replayed).
const playShift = async (page, policy) => page.evaluate(async (policy) => {
  const tm = window.__tm, flow = tm.flow, ch = tm.challenge, mob = tm.mobility, city = tm.city;
  if (policy.target) ch.targetOverride = policy.target;
  const { routeChoices } = globalThis.__tmRouteChoiceCore;
  const DAY = flow.clock.ticksPerDay;
  let s = (policy.seed * 2654435761) >>> 0;
  const rnd = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  const pick = arr => arr[Math.floor(rnd() * arr.length)];
  const layerFor = line => tm.transit.layers.find(x => x.id === line.sourceId);
  const idxOf = (layer, id) => { const n = city.resolved[id]; let bi = 0, bd = Infinity;
    for (let i = 0; i < layer.path.length; i++) { const q = layer.path[i], d = (q[0] - n.lat) ** 2 + (q[1] - n.lon) ** 2; if (d < bd) { bd = d; bi = i; } } return bi; };
  const dirOf = (layer, a, b) => { const i = idxOf(layer, a), j = idxOf(layer, b); return i === j ? null : (j > i ? 1 : -1); };
  const arrival = choice => { const leg = choice.legs[0], layer = layerFor(leg.line); if (!layer) return { ready: false, eta: null };
    const idx = idxOf(layer, leg.from), dir = dirOf(layer, leg.from, leg.to);
    const near = tm.liveNetwork.nearestTo(layer, idx, flow.clock.tick, 2.2, dir);
    if (near) return { ready: true, eta: 0, vehicle: near.vehicle };
    return { ready: false, eta: tm.liveNetwork.nextArrival(layer, idx, flow.clock.tick, dir), vehicle: null }; };
  const log = [], timeline = [], catchFamilies = {}, marketSeen = new Set();
  let waitTicks = 0, rideTicks = 0, chosen = null, chosenAt = 0, lastKind = null, catches = 0, transfers = 0, drops = 0, marketDrops = 0, marketOffered = 0, walks = 0;
  const say = (k, x) => log.push(`${flow.clock.tick}: ${k} ${x || ''}`.trim());
  const paid = [];
  { const realSay = ch.say; ch.say = m => { if (/^DROPPED/.test(String(m))) log.push(`${flow.clock.tick}: DROPPED ${m}`); if (/ \+\d+/.test(String(m))) paid.push(String(m).slice(0, 60)); return realSay?.(m); }; }

  // Which job. 'first' = the one the dispatcher lists first (Loop 47 puts the
  // reachable one there on job 1); 'cheapest' = lowest door-to-door estimate;
  // 'random' = any of the three.
  const chooseJob = () => { const offers = ch.offers; if (!offers.length) return null;
    if (policy.job === 'first') return offers[0];
    // v2.47: a week is paid in money, so the player the rent is set against reads the fee too — pay per minute of plan.
    if (policy.job === 'rate') return offers.map(o => ({ o, r: (o.value || 0) / Math.max(1, tm.planCostFrom?.(o.stops[0], o.stops[1]) ?? 1e9) })).sort((a, b) => b.r - a.r)[0].o;
    if (policy.job === 'cheapest') return offers.map(o => ({ o, c: tm.planCostFrom?.(o.stops[0], o.stops[1]) ?? 1e9 })).sort((a, b) => a.c - b.c)[0].o;
    return pick(offers); };
  // Which plan, from the three the panel would show. 'soonest' = catch the
  // first thing coming; 'total' = lowest door-to-door including the transfer
  // wait (what the panel prints); 'random' = any.
  const choosePlan = choices => { if (!choices.length) return null;
    const priced = choices.map(c => { const a = arrival(c), e = tm.planEstimateOf?.(c) || {}; return { c, a, total: e.total ?? 1e9, wait: a.eta ?? 1e9 }; });
    if (policy.plan === 'soonest') return priced.sort((x, y) => x.wait - y.wait)[0].c;
    if (policy.plan === 'total') return priced.sort((x, y) => x.total - y.total)[0].c;
    return pick(choices); };

  let eventsSeen = 0, eventCost = 0, handoffs = 0, ditherSince = null;
  while (flow.clock.tick < DAY && !ch.complete) {
    // Events: 'help' takes the first option, 'skip' the free one, 'random' either.
    if (tm.events?.pending) { const opts = tm.events.options(); const free = opts.findIndex(o => !o.cost);
      const i = policy.events === 'help' ? 0 : policy.events === 'skip' ? Math.max(0, free) : (rnd() < 0.5 ? 0 : Math.max(0, free));
      const r = tm.events.choose(i); eventsSeen++; eventCost += r.cost || 0; say('EVENT', `${opts[i]?.label}`); }
    const st = mob.status();
    if (st.kind !== lastKind) { timeline.push([flow.clock.tick, st.kind]); lastKind = st.kind; }
    if (!ch.active) {
      if (policy.dither) { if (ditherSince == null) ditherSince = flow.clock.tick;
        if (flow.clock.tick - ditherSince < policy.dither) { flow.runTicks(1); continue; } }
      const job = chooseJob(); if (job) { const wasHandoff = !!job.handoff && flow.clock.tick <= job.bonusUntil; const r = ch.acceptOffer(job.id); if (!r.error && wasHandoff) handoffs++; say('JOB', `${job.stops[0]}>${job.stops[1]} ${job.cargo} limit ${job.limit}${wasHandoff ? ' HANDOFF' : ''} ${r.error || ''}`); chosen = null; ditherSince = null; } }
    else if (st.kind === 'getoff') { const r = mob.getOff(); say('OFF', `${st.at} ${st.transfer ? 'transfer' : 'deliver'} ${r.error || ''}`); if (st.transfer) transfers++; chosen = null; }
    else if (st.kind === 'waiting') { waitTicks++;
      const from = ch.currentFrom(), to = ch.currentTo();
      const choices = routeChoices(city, from, to, 3, globalThis.__tmRouteChoiceCore.allowFor?.(ch.cargoRule?.()), mob.passed?.());   // what the panel shows, not what the network has
      // Commit to a plan once, the way a player standing at a stop does, and
      // re-choose only if it has been more than 60 ticks with nothing lit.
      if (!chosen || flow.clock.tick - chosenAt > 60) { chosen = choosePlan(choices); chosenAt = flow.clock.tick;
        if (chosen) say('PLAN', `${chosen.legs.map(l => l.line.label).join('>')} wait ${arrival(chosen).eta}`); }
      // ON YOUR WAY: what the chosen line passes. 'yes' takes every drop on
      // the chosen line, 'random' flips a coin per offer, 'no' ignores them.
      if (chosen && policy.along && policy.along !== 'no' && tm.alongOffers) {
        for (const o of tm.alongOffers()) { if (o.market) marketSeen.add(o.id); if (o.line !== chosen.legs[0].line.label) continue;
          if (policy.along === 'yes' || rnd() < 0.5) { const r = ch.acceptAlong(o); if (!r.error) { drops++; if (o.market) marketDrops++; say('DROP-TAKEN', `${o.stops[1]} on ${o.line}${o.market ? ' MARKET' : ''}`); } } } }
      // WALKING, and why this had to be built (v2.42). Every number this file
      // has printed came from a bot that could not walk, so QUIET SUNDAY — the
      // day that takes trams away and gives the pavement back — measured as a
      // 25-point loss with the compensation invisible. A mechanic the harness
      // cannot pursue is a mechanic nobody can balance (TURF's cache, twice).
      // The rule is the one a player uses: walk when walking there and catching
      // from THERE beats standing here, by enough to be worth the legs.
      if (policy.walk === 'smart' && mob.canWalk?.() && tm.planCostFrom) {
        const dest = ch.currentTo(), stay = tm.planCostFrom(ch.currentFrom(), dest);
        let best = null;
        for (const w of mob.walks()) { const after = tm.planCostFrom(w.to, dest);
          if (after == null) continue; const total = w.cost + after;
          if (stay == null || total < stay - 30) { if (!best || total < best.total) best = { w, total }; } }
        if (best) { const r = mob.beginWalk(best.w); if (!r?.error) { walks++; chosen = null; say('WALK', `${best.w.to} ${best.w.cost}t saves ${stay == null ? '?' : stay - best.total}t`); } } }
      if (chosen) { const a = arrival(chosen); if (a.ready) { const r = mob.catchChoice(chosen, a.vehicle); if (!r.error) { catches++; const f = String(chosen.legs[0].line.label || '').match(/^(M?\d+)/); const k = f ? f[1] : chosen.legs[0].line.label; catchFamilies[k] = (catchFamilies[k] || 0) + 1; say('CATCH', chosen.legs[0].line.label); } else say('CATCH-FAIL', r.error); } }
    }
    else if (st.kind === 'riding') rideTicks++;
    flow.runTicks(1);
  }
  const dropped = log.filter(l => / DROPPED/.test(l)).length;
  return { won: ch.complete, delivered: ch.index, eventsSeen, eventCost, holds: (tm.events?.holds || []).length,
    day: tm.cityDay?.id || 'none', shift: tm.shiftSeed, marketDrops, marketOffered: marketSeen.size, walks, cityHolds: (tm.cityDirector?.holds || []).length,
    catchesByFamily: catchFamilies,
    walkFactor: tm.walkFactor || 1, fleet: tm.liveNetwork?.vehicles.length || 0,
    bestStreak: ch.bestStreak || 0, tips: ch.tips || 0, paid, bonuses: ch.bonuses || 0, goodwill: ch.goodwill || 0, handoffs,
    rivalDelivered: tm.rival?.delivered || 0, rivalTook: tm.rival?.taken.length || 0, visited: tm.visited ? tm.visited.size : 0, tick: flow.clock.tick, score: ch.score, late: ch.late, drops, dropped,
    waitTicks, rideTicks, catches, transfers, lastKind, activeJob: ch.active ? `${ch.active.stops[0]}>${ch.active.stops[1]}` : null,
    leg: ch.leg, log, timeline };
}, policy);

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  // FLEET=count:3 | headway:10,5 — swap the fleet before the shift starts, so
  // provisioning can be measured against the same jobs and the same policies.
  const FLEET = process.env.FLEET || '';
  const token = (fs.readFileSync(path.join(__dirname, '..', 'js', 'main-v212.js'), 'utf8').match(/live-network\.js\?v=(\d+)/) || [])[1];
  // WHICH DAY, AND WHICH SHIFT. The page picks a shift number at random and
  // draws a city day from it (v2.42), so a bot that did not pin both would be
  // unrepeatable. Every bot pins the shift to its own policy seed — so bot 7
  // always plays shift 7 — and DAY= names the city day. The DEFAULT IS none,
  // an ordinary day, because every number this file has ever printed was
  // measured on one and a control that moves is not a control.
  const DAY = process.env.DAY || 'none';
  const WALK = process.env.WALK || 'smart';   // 'no' reproduces every number printed before v2.42
  // `shift` and `day` on a policy override both (v2.45): the dailies play the
  // real date seeds with their DRAWN day, which is what a player meets.
  const boot = async (policy = {}) => { await page.goto(`${base}/toko-move/?shift=${policy.shift ?? policy.seed ?? 1}&day=${policy.day ?? DAY}${policy.run ? `&run=${policy.run}` : ''}${policy.kit?.length ? `&kit=${policy.kit.join(',')}` : ''}${policy.weather ? `&weather=${policy.weather}` : ''}${policy.rush ? `&rush=${policy.rush}` : ''}`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__tm?.mobility && window.__tm?.liveNetwork && globalThis.__tmRouteChoiceCore, null, { timeout: 30000 });
    if (FLEET) await page.evaluate(async ({ FLEET, token }) => {
      const { LiveNetwork } = await import(`./js/live-network.js?v=${token}`);
      const [kind, arg] = FLEET.split(':'), tm = window.__tm;
      const opts = { ticksPerDay: tm.flow.clock.ticksPerDay };
      if (kind === 'count') opts.vehiclesPerLine = Number(arg);
      else { const [t, m] = arg.split(',').map(Number); opts.headwayMinutes = { TRAM: t, SUBWAY: m }; }
      tm.liveNetwork = new LiveNetwork(tm.transit, opts);
    }, { FLEET, token });
    await page.click('#play'); await page.waitForTimeout(100); };
  if (FLEET) console.log(`fleet: ${FLEET}`);
  console.log(`day: ${DAY}`);
  const named = [
    { name: 'first job · soonest tram', job: 'first', plan: 'soonest', seed: 1 },
    { name: 'first job · best total', job: 'first', plan: 'total', seed: 1 },
    { name: 'cheapest job · soonest tram', job: 'cheapest', plan: 'soonest', seed: 1 },
    { name: 'cheapest job · best total', job: 'cheapest', plan: 'total', seed: 1 },
    { name: 'cheapest · total · every drop', job: 'cheapest', plan: 'total', seed: 1, along: 'yes' },
    { name: 'dawdler · reads the whole board', job: 'cheapest', plan: 'total', seed: 1, along: 'yes', dither: 400 },
    { name: 'first · soonest · every drop', job: 'first', plan: 'soonest', seed: 1, along: 'yes' },
  ];
  const results = [];
  // ON_SHIFT=N (with its DRAWN day) puts every bot on one board — the way to
  // ask whether a daily a sensible player lost is unwinnable, or just a board
  // where the cheapest job is the wrong one to take.
  const ON_SHIFT = process.env.ON_SHIFT ? Number(process.env.ON_SHIFT) : null;
  const run = async (policy, label) => { if (ON_SHIFT && policy.shift == null) policy = { ...policy, shift: ON_SHIFT, day: 'draw' }; await boot(policy); const r = await playShift(page, policy); results.push({ label, policy, ...r }); return r; };
  // THE RUNS (v2.73, runs.js). `--runs=N` plays N fresh shifts of each run —
  // MORNING, DAY, AFTERNOON, NIGHT — with a sensible player and a naive one, on the
  // run's own rules (its city day and weather drawn where the run draws them),
  // every run opened in the save first so the bot is never sent back to MORNING by
  // a lock. Prints how often each run is COMPLETED (every job delivered), how
  // often on time, and the spread of completed scores the par is set from.
  const RUNS_N = Number((process.argv.find(a => a.startsWith('--runs=')) || '').split('=')[1] || 0);
  if (RUNS_N) {
    await page.goto(`${base}/toko-move/js/runs.js`);
    await page.evaluate(() => localStorage.setItem('tokoMoveRuns', JSON.stringify({ easy: { done: true }, medium: { done: true }, hard: { done: true }, night: { done: true } })));
    const players = [
      { name: 'sensible', job: 'cheapest', plan: 'total', along: 'yes', walk: 'smart', events: 'skip' },
      { name: 'naive', job: 'first', plan: 'soonest', walk: 'no', events: 'help' },
    ];
    const rows = [];
    for (const id of ['easy', 'medium', 'hard', 'night']) for (const pl of players) {
      const got = [];
      for (let k = 1; k <= RUNS_N; k++) {
        const r = await run({ ...pl, seed: k, shift: 100 + k * 37, day: 'draw', run: id }, `${id} ${pl.name} ${k}`);
        const target = await page.evaluate(() => window.__tm.challenge.target);
        got.push({ won: r.delivered >= target, delivered: r.delivered, target, late: r.late, score: r.score });
      }
      const won = got.filter(g => g.won), onTime = won.filter(g => !g.late), sc = won.map(g => g.score).sort((a, b) => a - b), q = f => sc.length ? sc[Math.min(sc.length - 1, Math.floor(f * sc.length))] : 0;
      rows.push({ id, player: pl.name, won: won.length, onTime: onTime.length, n: got.length, p50: q(0.5), p70: q(0.7) });
      console.log(`  ${id.padEnd(6)} ${pl.name.padEnd(8)} completed ${String(won.length).padStart(2)}/${got.length} · on time ${onTime.length} · completed scores p50 ${q(0.5)} p70 ${q(0.7)} · delivered ${got.map(g => g.delivered).join('')}`);
    }
    globalThis.__runRows = rows;
    await browser.close(); server.close(); return;   // --runs measures the ladder and nothing else
  }
  // THE DAILIES (v2.45). A daily is one board for everybody, so a daily a
  // sensible player cannot win is broken for everybody at once. This plays the
  // NEXT N calendar days on their real seeds and drawn city days with the
  // cheapest-job policy, and the gate holds every one of them winnable.
  const DAILIES = Number((process.argv.find(a => a.startsWith('--dailies=')) || '').split('=')[1] || (GATE ? 14 : 0));
  const dailyRows = [];
  if (DAILIES) {
    const { dateKey, dailySeed, dailyNumber } = await import(path.join(__dirname, '..', 'js', 'daily.js'));
    console.log(`THE NEXT ${DAILIES} DAILIES — cheapest job, best total, on their own seeds and drawn days`);
    for (let i = 0; i < DAILIES; i++) {
      const d = new Date(); d.setDate(d.getDate() + i); const key = dateKey(d);
      const r = await run({ job: 'cheapest', plan: 'total', seed: 1, shift: dailySeed(key), day: 'draw', along: 'yes', walk: 'smart' }, `daily ${key}`);
      const dayName = await page.evaluate(() => window.__tm.cityDay?.id || 'none');
      dailyRows.push({ key, n: dailyNumber(key), won: r.won, delivered: r.delivered, score: r.score, tick: r.tick, day: dayName });
      console.log(`  ${r.won ? 'WIN ' : 'LOSS'} daily ${String(dailyNumber(key)).padStart(3)} ${key} ${dayName.padEnd(9)} ${r.delivered}/3 at tick ${r.tick} · score ${r.score}`);
    }
    const w = dailyRows.filter(r => r.won).length;
    console.log(`  ${w} of ${DAILIES} dailies won by a sensible player · scores ${Math.min(...dailyRows.map(r => r.score))}–${Math.max(...dailyRows.map(r => r.score))}\n`);
  }
  // THE WEEK (v2.47). Five shifts on a week's own seeds and weekday deck, with
  // the regulars wiped at each Monday — the week keeps its own standing, and a
  // bot that carried one week's regulars into the next would be measuring a
  // tip nobody can earn. Prints what a week pays two kinds of player, which is
  // what RENT is set from.
  const WEEKS = Number((process.argv.find(a => a.startsWith('--weeks=')) || '').split('=')[1] || 0);
  if (WEEKS) {
    const W = await import(path.join(__dirname, '..', 'js', 'week.js'));
    const players = [
      { name: 'earner', job: 'rate', plan: 'total', along: 'yes', walk: 'smart' },
      { name: 'sensible', job: 'cheapest', plan: 'total', along: 'yes', walk: 'smart' },
      { name: 'naive', job: 'first', plan: 'soonest', walk: 'no' },
    ];
    const totals = {};
    for (const pl of players) {
      totals[pl.name] = [];
      for (let w = 1; w <= WEEKS; w++) {
        await page.goto(`${base}/toko-move/js/week.js`); await page.evaluate(() => localStorage.removeItem('tokoMoveRegulars'));
        const days = W.weekDays(w); let sum = 0; const row = [];
        for (let i = 0; i < W.LENGTH; i++) {
          const r = await run({ ...pl, seed: w * 10 + i, shift: W.shiftSeedFor(w, i), day: days[i] }, `week ${w} ${W.DAY_NAMES[i]}`);
          const e = W.euros(r.score); sum += e; row.push(`${days[i].slice(0, 4)} ${r.delivered}/3 €${e}`);
        }
        totals[pl.name].push(sum);
        console.log(`  ${pl.name.padEnd(8)} week ${String(w).padStart(3)} €${String(sum).padStart(4)} · ${row.join(' · ')}`);
      }
    }
    for (const [name, t] of Object.entries(totals)) { const s2 = t.slice().sort((a, b) => a - b), q = f => s2[Math.min(s2.length - 1, Math.floor(f * s2.length))];
      console.log(`  ${name}: weeks €${s2[0]}–€${s2[s2.length - 1]} · median €${q(0.5)} · 25% €${q(0.25)} · 75% €${q(0.75)} · pays €${W.RENT}: ${t.filter(x => x >= W.RENT).length}/${t.length}`); }
    for (const rent of [300, 350, 400, 450, 500, 550, 600, 650, 700])
      console.log(`  rent €${rent}: ${Object.entries(totals).map(([n, t]) => `${n} ${Math.round(100 * t.filter(x => x >= rent).length / t.length)}%`).join(' · ')}`);
    if (!GATE) { await browser.close(); server.close(); return; }
  }
  // THE KIT (v2.48). --kits=N plays N weeks with one item held all week, for
  // every item and for none, all on the same weeks with the same player: the
  // column minus the none column is what that item is worth. --kitweeks=N plays
  // N weeks the way the game is played — an offer of three each night, the
  // best-valued one taken (KIT_ORDER, from --kits) — which is what the rent
  // has to be set against once kit exists.
  const KITS = Number((process.argv.find(a => a.startsWith('--kits=')) || '').split('=')[1] || 0);
  const KITWEEKS = Number((process.argv.find(a => a.startsWith('--kitweeks=')) || '').split('=')[1] || 0);
  if (KITS || KITWEEKS || process.argv.some(a => a.startsWith('--wx='))) {
    const W = await import(path.join(__dirname, '..', 'js', 'week.js'));
    const K = await import(path.join(__dirname, '..', 'js', 'kit.js'));
    const X = await import(path.join(__dirname, '..', 'js', 'weather.js'));
    // The game's week has no ?day= in its URL, so every morning draws its own
    // weather — including the ordinary ones the bot pins with day=none, which
    // on its own would force clear. WX=clear reproduces the pre-v2.49 columns.
    const wxFor = (w, i) => process.env.WX || X.drawWeather(W.shiftSeedFor(w, i)).id;
    const player = { job: 'rate', plan: 'total', along: 'yes', walk: 'smart' };
    const week = async (w, kitFor, pl = player) => { await page.goto(`${base}/toko-move/js/week.js`); await page.evaluate(() => localStorage.removeItem('tokoMoveRegulars'));
      const days = W.weekDays(w); let sum = 0;
      for (let i = 0; i < W.LENGTH; i++) { const r = await run({ ...pl, seed: w * 10 + i, shift: W.shiftSeedFor(w, i), day: days[i], kit: kitFor(i), weather: wxFor(w, i), rush: process.env.RUSH || 'on' }, `kit week ${w}`); sum += W.euros(r.score); walked += r.walks || 0; if (process.env.DIAG) console.log(`    ${process.env.WX || '-'} w${w}d${i} fleet ${r.fleet} tick ${r.tick} drops ${r.drops}/${r.dropped} late ${r.late} streak ${r.bestStreak} tips ${r.tips} bonuses ${r.bonuses} score ${r.score}`); if (process.env.DIAG === '2') for (const p of r.paid || []) console.log(`       ${p}`); }
      return sum; };
    let walked = 0;
    if (KITS) {
      const only = process.env.KIT_COLS ? process.env.KIT_COLS.split(',') : null;
      const cols = [null, ...K.KIT.map(k => k.id).filter(id => !only || only.includes(id))], out = {};
      for (const id of cols) { out[id || 'none'] = []; walked = 0;
        for (let w = 1; w <= KITS; w++) out[id || 'none'].push(await week(w, () => (id ? [id] : [])));
        const t = out[id || 'none'], mean = t.reduce((a, b) => a + b, 0) / t.length;
        const d = id ? t.map((x, i) => x - out.none[i]) : null, dm = d ? d.reduce((a, b) => a + b, 0) / d.length : 0, sd = d ? Math.sqrt(d.reduce((a, b) => a + (b - dm) ** 2, 0) / d.length) : 0;
        console.log(`  ${(id || 'none').padEnd(9)} mean week €${mean.toFixed(0)}${id ? ` · worth €${dm.toFixed(0)} ± ${(sd / Math.sqrt(d.length)).toFixed(0)} a week (paired)` : ''} · ${walked} walks`); }
    }
    // --wx=N: N no-kit weeks with one weather held all week, for each weather,
    // on the same weeks: what a morning of each costs the fee-reading player.
    const WXN = Number((process.argv.find(a => a.startsWith('--wx=')) || '').split('=')[1] || 0);
    if (WXN) { const out = {};
      for (const x of X.WEATHER) { out[x.id] = []; const keep = process.env.WX; process.env.WX = x.id;
        for (let w = 1; w <= WXN; w++) out[x.id].push(await week(w, () => []));
        if (keep === undefined) delete process.env.WX; else process.env.WX = keep;
        const t = out[x.id], mean = t.reduce((a, b) => a + b, 0) / t.length, d = x.id === 'clear' ? null : t.map((v, i) => v - out.clear[i]);
        const dm = d ? d.reduce((a, b) => a + b, 0) / d.length : 0, sd = d ? Math.sqrt(d.reduce((a, b) => a + (b - dm) ** 2, 0) / d.length) : 0;
        console.log(`  ${x.id.padEnd(6)} mean week €${mean.toFixed(0)}${d ? ` · ${dm >= 0 ? '+' : ''}€${dm.toFixed(0)} ± ${(sd / Math.sqrt(d.length)).toFixed(0)} a week against clear (paired)` : ''}`); } }
    if (KITWEEKS) {
      const ORDER = (process.env.KIT_ORDER || K.KIT.map(k => k.id).join(',')).split(',');
      const players = [{ name: 'earner', ...player }, { name: 'sensible', job: 'cheapest', plan: 'total', along: 'yes', walk: 'smart' }, { name: 'naive', job: 'first', plan: 'soonest', walk: 'no' }];
      for (const pl of players) { const t = [];
        for (let w = 1; w <= KITWEEKS; w++) { const owned = [];
          t.push(await week(w, i => { if (i > 0) { const o = K.offers(w, i, owned); owned.push(o.slice().sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b))[0]); } return owned.slice(); }, pl)); }
        const s2 = t.slice().sort((a, b) => a - b);
        console.log(`  ${pl.name.padEnd(8)} with kit: median €${s2[Math.floor(s2.length / 2)]} · ${[300, 350, 400, 450, 500].map(r => `€${r} ${Math.round(100 * t.filter(x => x >= r).length / t.length)}%`).join(' · ')}`); }
    }
    if (!GATE) { await browser.close(); server.close(); return; }
  }
  console.log('NAMED POLICIES');
  for (const p of named) { const r = await run(p, p.name);
    console.log(`  ${r.won ? 'WIN ' : 'LOSS'} ${p.name.padEnd(30)} ${r.delivered} delivered at tick ${r.tick} · wait ${r.waitTicks} ride ${r.rideTicks} · catches ${r.catches} transfers ${r.transfers} · drops taken ${r.drops} made ${r.dropped} · ended ${r.lastKind}${r.activeJob ? ' on ' + r.activeJob : ''}`); }
  if (SURVEY) {
    console.log(`\nSURVEY × ${N} — random-but-sane bots, whole day, no target`);
    const got = [], scores = [], drops = [];
    for (let i = 1; i <= N; i++) { const r = await run({ job: 'random', plan: 'random', seed: i, along: 'random', target: 99 }, `survey ${i}`); got.push(r.delivered + r.dropped); scores.push(r.score); drops.push(r.dropped); if (i % 25 === 0) process.stdout.write(`  ${i}… `); }
    got.sort((a, b) => a - b); const hist = {}; for (const g of got) hist[g] = (hist[g] || 0) + 1;
    console.log(`\n  deliveries + drops per day: ${Object.entries(hist).map(([k, v]) => `${k}:${v}`).join(' ')}`);
    for (const t of [3, 4, 5, 6, 7, 8]) console.log(`  target ${t} → ${(got.filter(g => g >= t).length / N * 100).toFixed(0)}% would finish`);
    console.log(`  mean score ${(scores.reduce((a, b) => a + b, 0) / N).toFixed(0)} · mean drops made ${(drops.reduce((a, b) => a + b, 0) / N).toFixed(1)}`);
    await browser.close(); server.close(); return;
  }
  console.log(`\nRANDOM-BUT-SANE BOTS × ${N}`);
  let wins = 0; const byDelivered = [0, 0, 0, 0, 0, 0, 0], endedIn = {}, t0 = Date.now();
  for (let i = 1; i <= N; i++) { const r = await run({ job: 'random', plan: 'random', seed: i, along: 'random', events: 'random', walk: WALK }, `random ${i}`);
    if (r.won) wins++; byDelivered[Math.min(6, r.delivered)]++; endedIn[r.lastKind] = (endedIn[r.lastKind] || 0) + 1;
    if (i % 25 === 0) process.stdout.write(`  ${i}… `); }
  console.log(`\n  win rate ${(wins / N * 100).toFixed(1)}% · deliveries 0/1/2/3/4/5/6+: ${byDelivered.join(' / ')} · ended while ${JSON.stringify(endedIn)} · ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  const rnd = results.filter(r => r.policy.job === 'random');
  const avg = k => (rnd.reduce((a, r) => a + r[k], 0) / rnd.length).toFixed(0);
  {const days=new Set(rnd.map(r=>r.day));console.log(`  day played: ${[...days].join(',')} · fleet ${rnd[0]?.fleet} vehicles · walk ×${rnd[0]?.walkFactor} · city holds ${avg('cityHolds')} · market drops offered ${avg('marketOffered')} taken ${avg('marketDrops')}`);}
  console.log(`  mean score ${avg('score')} · walks taken ${avg('walks')} · catches on crowded families ${(() => { const fam = {}; for (const r of rnd) for (const [k, v] of Object.entries(r.catchesByFamily || {})) fam[k] = (fam[k] || 0) + v;
    const total = Object.values(fam).reduce((a, b) => a + b, 0) || 1; return Object.entries(fam).sort((x, y) => y[1] - x[1]).map(([f, v]) => `${f}:${(v / total * 100).toFixed(1)}%`).join(' '); })()}`);
  console.log(`  mean waiting ${avg('waitTicks')}t · riding ${avg('rideTicks')}t · catches ${avg('catches')} · transfers ${avg('transfers')} · drops taken ${avg('drops')} made ${avg('dropped')} · events answered ${avg('eventsSeen')} (cost ${avg('eventCost')}t) · holds ${avg('holds')}\n  best streak ${avg('bestStreak')} · tips ${avg('tips')} · goodwill ${avg('goodwill')} · hand-offs taken ${avg('handoffs')}\n  rival delivered ${avg('rivalDelivered')} · jobs they took from you ${avg('rivalTook')} · stops visited ${avg('visited')}`);
  // First-job anatomy: how long from shift start to the first delivery.
  const firstDelivery = rnd.map(r => { const l = r.log.find(x => / OFF .* deliver| DROPPED/.test(x)); return l ? Number(l.split(':')[0]) : null; }).filter(x => x != null);
  firstDelivery.sort((a, b) => a - b);
  const q = p => firstDelivery[Math.floor(p * (firstDelivery.length - 1))];
  console.log(`  first delivery lands at tick: min ${q(0)} · median ${q(.5)} · p90 ${q(.9)} · max ${q(1)} (${firstDelivery.length} of ${rnd.length} ever delivered once)`);
  fs.writeFileSync(path.join(__dirname, '..', 'shifts.out.json'), JSON.stringify(results.map(r => ({ ...r, timeline: r.timeline, log: r.log.slice(0, 60) })), null, 1));
  console.log(`  full logs → toko-move/shifts.out.json`);
  await browser.close(); server.close();
  // AS A GATE. Measured at v2.35: random-but-sane 63.5% over 200 (sd ≈ 3.4),
  // the cheapest-job policies won at tick 858. The floors sit far enough below
  // that a red here is the fleet or the dispatcher, not the dice: 40% for the
  // random bots at N=40 (sd ≈ 7.6, so three below), and the cheapest-job bot
  // must WIN, since a shift a sensible player cannot finish is the bug this
  // file exists to catch.
  if (GATE) {
    let fail = 0; const ok = (c, m) => { c ? 0 : fail++; console.log(`${c ? 'ok  ' : 'FAIL'}  ${m}`); };
    const rate = wins / N * 100;
    ok(rate >= 40, `random-but-sane bots win at least 40% of shifts (${rate.toFixed(1)}%)`);
    // The dawdler is left out of this one claim (v2.63): it idles 400 ticks
    // before every job BY DESIGN — 40% of the shift — and exists for the rival
    // check below. Whether it still has time for three depends on the deal: on
    // 20 shifts it finishes 19 on v2.62 and 18 on v2.63, and shift 1 is one of
    // the two the Laajasalo reshuffle made long. Every player who does not
    // idle must still finish.
    const best = results.filter(r => r.policy.job === 'cheapest' && !r.policy.dither);
    ok(best.every(r => r.won), `a player who takes the cheapest job finishes the shift (${best.map(r => r.delivered + '/3').join(', ')})`);
    ok(byDelivered[0] === 0, `no bot ends a shift with nothing delivered (${byDelivered[0]} did)`);
    const made = rnd.reduce((a, r) => a + r.dropped, 0);
    ok(made > 0, `drops on the way are offered, taken and handed over (${made} across ${rnd.length} bots)`);
    const answered = rnd.reduce((a, r) => a + r.eventsSeen, 0), held = rnd.reduce((a, r) => a + r.holds, 0);
    ok(answered >= rnd.length, `events fire and get answered — at least one a shift on average (${answered} across ${rnd.length} bots)`);
    ok(held >= rnd.length * 0.5, `disruptions happen (${held} holds across ${rnd.length} bots)`);
    const chained = rnd.filter(r => r.bestStreak >= 2).length, took = rnd.reduce((a, r) => a + r.handoffs, 0);
    ok(chained >= rnd.length * 0.5, `an on-time chain is reachable — half the bots get to ×1.25 or better (${chained} of ${rnd.length})`);
    ok(took > 0, `hand-offs are offered at the door and taken (${took} across ${rnd.length} bots)`);
    const rivalWorked = rnd.filter(r => r.rivalDelivered > 0).length;
    ok(rivalWorked === rnd.length, `the other courier works every shift (${rivalWorked} of ${rnd.length})`);
    // A decisive player never loses a job to them, which is the design — so
    // the only bot that can measure the claim is one that dawdles, and the
    // random bots must show it costs a decisive one nothing.
    const dawdler = results.find(r => r.policy.dither), decisive = rnd.reduce((a, r) => a + r.rivalTook, 0);
    ok(dawdler && dawdler.rivalTook > 0, `a courier who reads the whole board loses one (${dawdler?.rivalTook ?? 0} taken)`);
    ok(decisive === 0, `and a decisive one loses none (${decisive} across ${rnd.length} bots)`);
    if (dailyRows.length) { const lost = dailyRows.filter(r => !r.won);
      ok(lost.length === 0, `every one of the next ${dailyRows.length} dailies is winnable by a player who takes the cheapest job${lost.length ? ' — lost: ' + lost.map(r => `${r.key} (${r.day}, ${r.delivered}/3)`).join(', ') : ''}`); }
    console.log(`\nshifts: ${(dailyRows.length ? 11 : 10) - fail} passed, ${fail} failed`);
    process.exit(fail ? 1 : 0);
  }
});
