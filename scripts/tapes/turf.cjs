// TURF on the big screen: the knife and the pistol, a run across the yard, and the other side's turn.
// All in The Underpass: Leopard and Gunner are the two with a full set of drawn moves.
// Each shot is a real encounter with the pieces already close; every blow is a real order through window.__turf.
const only = process.env.SHOT && process.env.SHOT.split(',').map(Number);

// the page's own CSS transitions, stepped by the tape's clock
const css = (p, ms = 1000 / 30) => p.eval((ms) => {
  for (const a of document.getAnimations()) {
    if (!a.__t) { a.__t = 1; a.pause(); a.currentTime = 0; }
    const end = a.effect.getComputedTiming().endTime, t = a.currentTime + ms;
    if (t >= end && end !== Infinity) a.finish(); else a.currentTime = t;
  }
}, ms);
const pass = async (p, ms) => { for (let t = 0; t < ms; t += 1000 / 30) { await css(p); await p.run(30); } };

// at: who stands where, by unit id (enemies: their order in the encounter), [x, y, hp]
const stage = async (p, o) => {
  await p.page.addStyleTag({ content: `#stage { transform: scale(${o.scale || 2}) !important; }` });
  await p.eval((o) => {
    const T = window.__turf;
    T.setSequenceIndex(o.map); T.boot(o.seed || 1);
    const s = T.state(), us = s.units, foes = us.filter((u) => u.faction === 'enemy');
    window.who = (k) => (typeof k === 'number' ? foes[k] : us.find((u) => u.faction === 'player' && (u.id === k || u.defId === k || u.name.toLowerCase() === k)));
    for (const [k, [x, y, hp]] of Object.entries(o.at)) { const u = who(isNaN(k) ? k : +k); u.x = x; u.y = y; if (hp) u.hp = hp; }
    for (const u of us) u.momentum = o.mom ?? 2;
    const [k, nx, ny] = o.nudge || ['denny', 2, 9]; if (who(k)) __turf.move(who(k).uid, nx, ny);     // any order makes the other side plan again
  }, o);
  // the yard is redrawn in pixels by a worker, in real time
  for (let i = 0; i < 120 && !await p.eval(() => document.querySelector('#plate').classList.contains('cut')); i++) await p.page.waitForTimeout(250);
  await p.page.waitForTimeout(500);
  await pass(p, 300);
  if (o.sel) await p.eval((k) => __turf.select(who(k).uid), o.sel);
  await look(p, o.look, false);
  await pass(p, 200);
};
// the lens on a tile (the game's own camera)
const look = (p, [x, y], glide = true) => p.eval(([x, y, g]) => { const L = __turf.layout(), P = (q, r) => [L.originX + (q - r) * 16, L.originY + (q + r) * 8]; const [a, b] = P(x, y); __turf.camera().centerOn(a, b - 17, g); }, [x, y, glide]);
const hit = (p, a, b) => p.eval(([a, b]) => JSON.stringify(__turf.attack(who(a).uid, who(b).uid)), [a, b]).then((r) => process.env.LOG && console.log(a, b, r));

const go = async (p, i, list) => { await css(p); for (const [f, a, b] of list) if (f === i) await hit(p, a, b); };
const shots = [
  { frames: 42, // the knife, then the pistol
    setup: (p) => stage(p, { map: 4, seed: 3, mom: 0, at: { leopard: [6, 7], gunner: [9, 5], denny: [1, 9], 1: [7, 7], 0: [2, 0], 2: [0, 1] }, look: [7.4, 6.2] }),
    async frame(p, i) { await go(p, i, [[1, 'leopard', 1], [22, 'gunner', 1]]); if (i === 21) await look(p, [7.2, 5.4]); } },
  { frames: 40, // across the yard
    setup: (p) => stage(p, { map: 4, seed: 5, mom: 0, at: { leopard: [8, 9], gunner: [6, 9], denny: [1, 9], 0: [7, 7], 1: [5, 7], 2: [0, 1] }, look: [6.6, 7.6] }),
    async frame(p, i) { await go(p, i, [[0, 'leopard', 0], [18, 'gunner', 1]]); if (i === 17) await look(p, [5.8, 7.2]); } },
  { frames: 74, // their turn
    async setup(p) { await stage(p, { map: 4, seed: 2, mom: 0, at: { leopard: [6, 7], gunner: [8, 7], denny: [1, 9], 0: [3, 6], 1: [10, 6], 2: [6, 4] }, look: [6.4, 7] }); await p.eval(() => __turf.endTurn()); await pass(p, 560); },
    frame: (p) => css(p) },
  { frames: 60, // The Yard, where all of them have drawn moves: three blows from three people
    setup: (p) => stage(p, { map: 0, seed: 4, mom: 0, scale: 1.7, nudge: ['reed', 5, 1], at: { vex: [2, 3], knuckle: [2, 0], reed: [6, 1], 0: [2, 1], 1: [12, 7], 2: [4, 1], 3: [12, 8], 4: [11, 8] }, look: [2.7, 0.5] }),
    frame: (p, i) => go(p, i, [[1, 'vex', 0], [13, 'reed', 2], [24, 'knuckle', 2]]) },
];

module.exports = {
  async ready(p) {
    await p.page.waitForFunction(() => window.__turf && !document.querySelector('#titleStart').disabled, null, { timeout: 60000 });
    await p.page.addStyleTag({ content: '#topbar, #bottombar, #zoombar, #offscreen, #toast { display: none !important; } #stage { transform: scale(2); }' });
    await p.page.click('#titleStart');
    for (let i = 0; i < +(process.env.Z || 4); i++) await p.eval(() => document.querySelector('#zoomIn').dispatchEvent(new PointerEvent('pointerup', { bubbles: true })));
    await p.page.waitForTimeout(1500);
  },
  shots: only ? only.map((i) => shots[i]) : [0, 3, 2].map((i) => shots[i]),
  still: 144,
};
