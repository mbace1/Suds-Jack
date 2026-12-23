// SLAY KALLIO on the big screen: cards played on the bridge, the bear, the topple.
// Fights are reached through window.__sk; every card is a real tap and every turn a real E.
const only = process.env.SHOT && process.env.SHOT.split(',').map(Number);

// the page's own CSS animations, stepped by the tape's clock
const css = (p, ms = 1000 / 30) => p.eval((ms) => {
  for (const a of document.getAnimations()) {
    if (!a.__t) { a.__t = 1; a.pause(); a.currentTime = 0; }
    const end = a.effect.getComputedTiming().endTime, t = a.currentTime + ms;
    if (t >= end && end !== Infinity) a.finish(); else a.currentTime = t;
  }
}, ms);
const pass = async (p, ms) => { for (let t = 0; t < ms; t += 33.4) { await css(p); await p.run(30); } };
// a fight, already going: who, seed, encounter, hour (0 day, 1 night), the hand, and the frame:
// c = [left, top, width] of the picture kept, h = where the hero stands
const fight = async (p, o) => {
  await p.eval((o) => {
    const s = window.__sk; s.setSpeed(0.55); s.start(o.who, o.seed || 1); s.debug.jumpTo(o.enc); s.flush(); s.setHour(o.hour); s.debug.hand(o.hand);
    document.querySelector('#hand').style.visibility = o.cards ? '' : 'hidden';
  }, o);
  await p.page.waitForTimeout(700);                                       // the backdrop loads in real time
  await pass(p, 900);
  await p.eval((o) => {
    const { hero, foes } = __sk.puppets(), W = innerWidth, H = innerHeight, k = o.c[2];
    hero.setHome(o.h ?? -1.65, 0, 0.1);
    (o.foes || []).forEach((x, i) => foes[i] && foes[i].setHome(x, 0, 0.05 - (i % 2) * 0.12));
    __sk.arena.camera.setViewOffset(W, H, o.c[0] * W, o.c[1] * H, k * W, k * H);
    (o.hp || []).forEach((n, i) => n && __sk.debug.setHp(i, n));
  }, o);
  await pass(p, 700);
};
const tap = (p, k) => p.page.keyboard.press(k);
// one act after the other, each as soon as the game will take it: [card, enemy] or 'e'
const acts = async (p, i, list) => {
  await css(p);
  if (i === 0) acts.n = 0;
  if (acts.n >= list.length || await p.eval(() => __sk.busy())) return;
  const a = list[acts.n++];
  if (a === 'e') return tap(p, 'e');
  await tap(p, String(a[0])); await p.eval((s) => __sk.tapEnemy(s), a[1]);
};

const shots = [
  { frames: 62, // the sledgehammer and the bin rats: two of them go over
    async setup(p) { await fight(p, { who: 'cart', seed: 5, enc: 1, hour: 0, hand: ['run_them_down', 'grit', 'strike', 'one_two'], hp: [4, 4], h: -0.85, foes: [0.1, 0.75, 1.35], c: [0.24, 0.17, 0.58] }); },
    frame: (p, i) => acts(p, i, [[1, 0], [1, 1], [1, 2]]) },
  { frames: 50, // what came out of the water, with the hand up
    async setup(p) { await fight(p, { who: 'busker', seed: 3, enc: 16, hour: 0, cards: true, hand: ['big_right', 'one_two', 'bottle_first', 'encore', 'busk'], hp: [30, 4], h: -1.2, foes: [-0.05, 0.62, 1.05, 1.45], c: [0.18, 0.2, 0.66] }); },
    frame: (p, i) => acts(p, i, [[1, 0], [1, 1], [1, 0]]) },
  { frames: 54, // the dog walker and the man somebody sent
    async setup(p) { await fight(p, { who: 'walker', seed: 6, enc: 33, hour: 0, hand: ['heel', 'one_two', 'slip_lead'], h: -0.8, foes: [0.5, 1.15], c: [0.33, 0.27, 0.42] }); },
    frame: (p, i) => acts(p, i, [[1, 0], 'e']) },
];

module.exports = {
  async ready(p) {
    await p.page.waitForFunction(() => window.__sk, null, { timeout: 60000 });
    await p.page.waitForTimeout(2500);
    await p.hide('#top, #end, #energy, #card-inspect, #banner, #played, #labels');
  },
  shots: only ? only.map((i) => shots[i]) : shots,
  still: 28,
};
