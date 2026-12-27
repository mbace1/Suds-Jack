// THE ZOMBIES (v4.5, js/zombies.js) in bare node: out on NIGHT and only once the box has been opened, on the map before
// they are met, never a surprise a button could have told you of, twice a night at the most, and their story a step a night.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildRealHelsinki } from '../js/real-helsinki.js';
const { FI } = await import('../js/lang.js'), J = await import('../js/journey.js'), Z = await import('../js/zombies.js'), X = await import('../js/secrets.js'), Runs = await import('../js/runs.js'), { BOTS, play } = await import('./bots.mjs');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log(`ok   ${m}`); };
const net = J.network(buildRealHelsinki(JSON.parse(fs.readFileSync(new URL('../cities/helsinki.json', import.meta.url), 'utf8')))), NIGHT = Runs.withDetours(Runs.BY_ID.night);
const mem = secrets => ({ runs: 6, ticket: 2, dispatch: 4, secrets }), OPEN = X.REVEALED;

// ── the words ──
ok(Z.ZOMBIE_LINES.every(([en, fi]) => en && fi && FI.get(en) === fi), `every line is said in Finnish too (${Z.ZOMBIE_LINES.length})`);
{ const by = {}; for (const [en, fi] of [...X.SECRET_LINES, ...Z.ZOMBIE_LINES]) (by[en] ||= new Set()).add(fi); ok(Object.values(by).every(s => s.size === 1), 'and one English line is never two Finnish ones'); }
const cards = [...Z.STORY.map((_, i) => Z.storyCard(i)), ...Z.metCards()], says = o => (o.risk ? [o.risk.win.say, o.risk.lose.say] : [o.say]);
{ const long = cards.flatMap(c => [[c.text, 112], ...c.options.flatMap(o => [[o.label, 34], ...says(o).map(t => [t, 112])])]).flatMap(([t, m]) => [[t, m], [FI.get(t), m + 12]]).filter(([t, m]) => t.length > m); ok(!long.length, `short enough to be read at a stop ${long.map(x => `${x[0].length}/${x[1]} ${x[0]}`).join(' | ')}`); }
ok(!/\b(heroin|cocaine|fentanyl|opi\w+|needle|syringe|inject\w*|dose|blood|heroiini|kokaiini|neula|ruisku|annos|veri)\b/i.test(JSON.stringify(Z.ZOMBIE_LINES)), 'no drug is named, nothing is taken, nobody bleeds');
ok(cards.every(c => c.options.length === 3 && !c.options[0].tier && !c.options[0].risk && !c.options[1].tier && c.options[2].tier && !c.options[2].risk), 'three buttons: a sure one first, the third the special one');
ok(cards.every(c => c.options.every(o => !o.lost && !o.risk?.lose?.lost && !o.risk?.lose?.strike && !(o.pay < 1))), 'they never take the parcel, or a strike');

// ── who meets them ──
const others = [...Runs.RUNS, ...Runs.BESIDE].filter(r => r.skin !== 'night').map(r => Runs.withDetours(r));
ok(others.length && others.every(r => !J.newRun(net, r, 5, { memory: mem({ order: X.WHOLE }) }).mob), 'no other run has any');
ok([undefined, mem({}), mem({ order: OPEN - 1 })].every(memory => !J.newRun(net, NIGHT, 5, memory ? { memory } : {}).mob) && J.newRun(net, NIGHT, 5, { memory: mem({ order: OPEN }) }).mob, 'and on NIGHT they come out the night after the lid does');
for (let k = 0; k < 60; k++) { const s = J.newRun(net, NIGHT, 300 + k, { memory: mem({ order: OPEN }) }); assert.ok(s.mob.at !== s.at && net.nodes.has(s.mob.at)); }
ok(true, 'they never start where you do');
{ const ids = [...net.nodes.keys()]; ok(ids.every(a => ids.every(b => { let m = { at: a, due: 0 }, i = 0; const d = Z.stepsFrom(net, b).get(a); while (m.at !== b && i++ < 30) m = Z.walked(net, m, m.due, b); return i === d; })), 'from any stop they reach any other, by the shortest way'); }

// ── whole nights, three kinds of courier ──
let met = 0, nights = 0, flags = 0, routes = 0, ways = 0, broken = 0, most = 0, same = true; const seen = new Set();
for (const bot of ['careful', 'nosy', 'greedy']) for (let k = 0; k < 70; k++) {
  const secrets = k % 2 ? { order: OPEN } : { order: X.WHOLE, zombies: X.TOLD }, run = () => { let m = 0; const log = [];
    const { s } = play(J, net, NIGHT, 4000 + k, BOTS[bot], { memory: mem(secrets), after: (r, s, c, i) => { log.push(c.id || c.kind, i, s.clock); if (c.mob) { m++; seen.add(c.id); }
      if (c.kind === 'route') { routes++; const f = c.options.filter(o => o.mob).length; if (f) { flags++; if (f < c.options.length) ways++; } } } }); return { m, log: log.join(), s }; };
  const a = run(); nights++; met += a.m; most = Math.max(most, a.m); if (k < 6) same &&= run().log === a.log; if (a.s.phase !== 'end') broken++; }
ok(!broken && same, `${nights} nights end, and the same seed is the same night`);
ok(most === Z.MOST && met / nights > .6 && met / nights < 1.6, `about one meeting a night (${(met / nights).toFixed(2)}), never more than ${Z.MOST}`);
ok(flags / routes > .12 && flags / routes < .45 && ways / flags > .7, `a warning on ${(flags / routes * 100).toFixed(0)}% of the choices, and another way out of ${(ways / flags * 100).toFixed(0)}% of those`);
ok(seen.size >= Z.MET.length, `everybody is about (${seen.size} of ${cards.length} cards seen)`);

// ── what the button says is what happens ──
{ let told = 0, wrong = 0, sprung = 0, quiet = 0, due = null; const into = c => (c.options.some(o => o.mob) ? c.options.findIndex(o => o.mob) : 0);
  for (let k = 0; k < 120; k++) { due = null; play(J, net, NIGHT, 9000 + k, into, { memory: mem({ order: OPEN }), watch: c => {   // somebody who walks into them whenever a button offers it
    if (due && c.kind === 'story' && !c.mob && due.story++ < 2) return;                    // whatever happens on the way comes first
    if (due) { if (due.told) { told++; if (!c.mob) wrong++; } else if (c.mob) sprung++; else quiet++; due = null; } },
    after: (r, s, c, i) => { const o = c.options[i]; if (c.kind === 'route' && s.phase !== 'end' && o.hop?.kind !== 'wait' && !o.stakes?.odds) due = { told: !!o.mob, story: 0 }; else if (s.phase === 'end') due = null; } }); }
  ok(told > 60 && !wrong, `"zombies there" means zombies there (${told} times, ${wrong} wrong)`);
  ok(sprung / (sprung + quiet) < .1, `and a way that did not say so is seldom one (${sprung} of ${sprung + quiet}: they caught up while something else took its time)`); }

// ── their story ──
{ let secrets = { order: OPEN }, steps = []; for (let k = 0; k < 40 && (secrets.zombies | 0) < X.TOLD; k++) { const was = secrets.zombies | 0; const { s } = play(J, net, NIGHT, 700 + k, BOTS.careful, { memory: mem(secrets), watch: c => { if (/^zombie\d/.test(c.id || '')) steps.push(c.id); } }); secrets = { ...secrets, ...(s.keep.secrets || {}) }; assert.ok((secrets.zombies | 0) - was <= 1); }
  ok(steps.join() === 'zombie1,zombie2,zombie3' && secrets.zombies === X.TOLD, 'their story is told in order, a step a night');
  ok(X.knownOf({ zombies: X.TOLD - 1 }) === 0 && X.knownOf({ zombies: X.TOLD }) === 1, 'and it is known when it has all been told'); }
console.log(`zombies: ${n} checks`);
