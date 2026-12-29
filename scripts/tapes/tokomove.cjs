// TOKO MOVE on the big screen: trams, the street, the ride. Each shot is a real shift on a known
// seed, played (unfilmed) by tapping its cards until the moment wanted, then filmed as it goes on.
const only = process.env.SHOT && process.env.SHOT.split(',').map(Number);

// one step of the game with its CSS animations and transitions on the same clock
const step = (p, ms) => p.eval((ms) => {
  for (const a of document.getAnimations()) {
    if (!a.__t) { a.__t = 1; a.pause(); a.currentTime = a.currentTime || 0; }
    const end = a.effect.getComputedTiming().endTime, t = a.currentTime + ms;
    if (t >= end && end !== Infinity) a.finish(); else a.currentTime = t;
  }
}, ms);
const look = (p) => p.eval(() => {
  const g = window.__tm3, q = (s) => document.querySelector(s);
  return { busy: g.busy(), scene: g.scene(), line: q('.evLine')?.textContent || '', card: q('#v3panel .eventCard')?.dataset.card || '',
    btn: !!q('#v3panel .eventOpt:not([disabled])'), sign: q('#v3panel .v3sign')?.textContent || '', glow: !!q('#v3tram.glow'), end: !q('#end').hidden,
    m: q('#v3frame .L.moment')?.dataset.moment || '', land: q('#v3frame .L.land')?.dataset.land || '', tram: q('#v3tram')?.hidden === false ? q('#v3tram').dataset.model || '' : '' };
});
const tap = (p, pick) => p.eval((pick) => {
  const bs = [...document.querySelectorAll('#v3panel .eventOpt:not([disabled])')], b = (pick != null && bs[pick]) || bs.find((e) => e.querySelector('.evStk em')) || bs[0];
  if (b) b.click();
}, pick);
const done = { easy: { done: true, stars: 2, plays: 2 }, medium: { done: true, plays: 1 }, hard: { done: true, plays: 1 } };

async function open(p, url) {
  await p.eval((d) => localStorage.setItem('tokoMoveRuns', JSON.stringify(d)), done);
  await p.page.goto(p.page.url().split('?')[0] + url, { waitUntil: 'load' });
  await p.page.waitForFunction(() => window.__tm3 && !document.getElementById('play').disabled, null, { timeout: 60000 });
  await p.hide('.arcade-home, .arcade-touch, .arcade-toko, .toko-signature, #hud, #v3panel, #v3panel *, #v3top, #v3top *, #v3sound');
  await p.hold();
  await p.eval(() => document.getElementById('play').click());
}
// play on, unfilmed, until the moment wanted
async function seek(p, until, pick) {
  let since = 0;
  for (let i = 0; i < 1500; i++) {
    const s = await look(p);
    if (until(s)) return;
    if (s.end) break;
    if (s.btn && !s.busy) { if ((since += 100) >= 300) { await tap(p, pick); since = 0; } } else since = 0;
    await step(p, 100); await p.eval(() => __tape.step(100));
  }
  console.log('never got there');
}
// on a wide screen the picture makes room for the cards, and there are no cards here: slide it back over the gap
const fill = (p) => p.eval(() => { const c = document.querySelector('#v3frame').parentElement; c.style.translate = '0'; const f = c.firstElementChild.getBoundingClientRect(); c.style.translate = `${Math.max(0, innerWidth - f.right)}px 0`; });
const frame = async (p) => { await step(p, 1000 / 30); await fill(p); };
const past = async (p, ms) => { for (let t = 0; t < ms; t += 1000 / 30) { await frame(p); await p.run(30); } };   // past the dissolve

const at = (m) => (s) => s.m === m;
const shots = [
  { frames: 40, frame, async setup(p) { await open(p, '?run=hard&seed=7&written'); await seek(p, (s) => s.scene === 'stop' && s.tram); await past(p, 450); } },   // a tram comes in, in the snow
  { frames: 40, frame, async setup(p) { await seek(p, (s) => s.scene === 'tram'); await past(p, 800); } },                                     // the ride
  { frames: 30, frame, async setup(p) { await seek(p, at('at-snow-kauppatori')); await past(p, 400); } },                                      // the door by the winter harbour
  { frames: 30, frame, async setup(p) { await open(p, '?run=easy&seed=1003&written'); await seek(p, at('at-kauppatori')); await past(p, 400); } },   // the same harbour in summer
  { frames: 30, frame, async setup(p) { await seek(p, (s) => s.scene === 'metro'); await past(p, 800); } },                                    // and aboard the metro
];

module.exports = {
  shots: only ? only.map((i) => shots[i]) : shots,
  still: 96,
};
