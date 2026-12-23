// PAJATSO on the big screen: a coin round the rail, one that rattles along the
// windows, and the 7:00 that opens the pot.
//
// The machine's own dice decide where a coin goes, so for each shot a dice seed
// that gives the wanted flight is looked for first on a copy of the machine,
// then handed to the real one, and the real lever is pulled.

const only = process.env.SHOT && process.env.SHOT.split(',');

// one coin: the dice, the pull, and the lens. `at` is how long the coin has been
// going when the shot opens; lens = [x, y, width shown, from the side], a to b,
// and `with` is how much of the coin's own travel the lens takes along.
const coin = (o) => async (p) => {
  await p.eval(async (o) => {
    const { makeRng } = await import('./js/rng.js?v=11'), { Pajatso } = await import('./js/classic/game.js?v=11');
    let a = 5; Math.random = () => (a = (a * 48271) % 2147483647) / 2147483647;
    const g = __pj.game, v = __pj.view, copy = new Pajatso({ seed: o.seed });
    while (g.phase === 'flight') __pj.debug.advance(0.2);
    v.clearTray(); __pj.debug.setCoins(30);
    g.pot.splice(0, 99, ...o.pot); v.shown = null; v.markT = 0;
    g.rng = g.board.rng = copy.rng;
    const look = Object.getPrototypeOf(v.camera).lookAt;
    window.__lens = [...o.a];
    v.camera.lookAt = function () { const [x, y, w, side] = __lens, d = w / 2 / 0.4764; this.position.set(x + side, y + 1, Math.sqrt(d * d - side * side)); look.call(this, x, y, 0); };
  }, o);
  await p.run(200);
  await p.eval((o) => __pj.debug.pull(o.power), o);
  await p.run(o.at);
};
const lens = (n, o) => async (p, i) => {
  const u = i / (n - 1), e = u * u * (3 - 2 * u), at = o.b.map((v, k) => o.a[k] + (v - o.a[k]) * e);
  await p.eval(([l, k]) => { const c = __pj.game.board.coins[0]; if (c) window.__c = [c.x, c.y]; const q = window.__c || [l[0], l[1]]; __lens = [l[0] + (q[0] - l[0]) * k, l[1] + (q[1] - l[1]) * k, l[2], l[3]]; }, [at, o.with * (1 - (o.leave ? e : 0))]);
};
const shot = (o) => ({ frames: o.n, speed: o.speed, setup: coin(o), frame: lens(o.n, o) });
const POT = [3, 5, 6, 8, 10, 13, 15, 12, 10, 8, 6, 4, 3];

const shots = [
  // round the rail, over the top and along the windows
  shot({ n: 45, seed: 363, power: 0.45, at: 330, pot: POT, a: [0, 66, 44, -6], b: [0, 56, 38, 6], with: 0.35 }),
  // the machine on its wall, another coin on the way
  shot({ n: 28, seed: 31, power: 0.85, at: 330, pot: POT, a: [3, 47, 118, 34], b: [2, 52, 92, 22], with: 0 }),
  // the 7:00
  shot({ n: 32, seed: 145, power: 0.25, at: 830, pot: POT, a: [1.5, 56, 32, 8], b: [1.5, 51, 23, 3], with: 0 }),
  // and the middle column of the pot comes down
  shot({ n: 48, seed: 145, power: 0.25, at: 1200, pot: POT, a: [1.5, 17, 46, -8], b: [1.5, 5, 40, 2], with: 0, speed: 0.8 }),
];

module.exports = {
  async ready(p) {
    await p.page.waitForFunction(() => window.__pj, null, { timeout: 60000 });
    await p.page.waitForTimeout(1500);
    await p.page.addStyleTag({ content: 'body > *:not(#gl) { visibility: hidden !important; } body > * * { visibility: hidden !important; }' });
  },
  async start(p) { await p.eval(() => __pj.debug.begin()); await p.run(300); },
  shots: only ? only.map((i) => shots[i]) : shots,
  still: 11,
};
