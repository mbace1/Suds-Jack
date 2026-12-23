// NIGHT SHIFT on the big screen: a rescue in the rain courtyard, played through its own buttons.
const only = process.env.SHOT && process.env.SHOT.split(',').map(Number);
const DT = 1000 / 30;
const css = (p, ms = DT) => p.eval((ms) => {
  for (const a of document.getAnimations()) {
    if (!a.__t) { a.__t = 1; a.pause(); }
    const end = a.effect.getComputedTiming().endTime, t = (a.currentTime || 0) + ms;
    if (t >= end && end !== Infinity) a.finish(); else a.currentTime = t;
  }
}, ms);
// the buttons ignore a second press within a quarter second, so the clock moves on before each
const click = (p, sel) => p.eval((sel) => { if (window.__held) __tape.step(300, false); const b = document.querySelector(sel); if (!b || b.disabled) return false; b.click(); return true; }, sel);
const busy = (p) => p.eval(() => window.fightModule.metrics().busy);
const settle = async (p) => { for (let i = 0; i < 400 && await busy(p); i++) { await css(p, 100); await p.eval(() => __tape.step(100)); } };
const pick = (p, id) => click(p, `#roster [data-unitid="${id}"]`);
const ready = async (p, id, action, sel) => { await pick(p, id); await click(p, `[data-action="${action}"]`); return click(p, sel); };
const move = async (p, id, cell) => { const ok = await ready(p, id, 'move', `#choices [data-cell="${cell}"]`); await click(p, '#commit-preview'); return ok; };
const hit = async (p, id, target) => { const ok = await ready(p, id, 'attack', `#choices [data-target="${target}"]`); await click(p, '#commit-preview'); return ok; };

const mission = async (p, id, word) => { await pick(p, id); return p.eval((w) => { __tape.step(300, false); const b = [...document.querySelectorAll('#mission-actions button')].find((e) => !e.disabled && new RegExp(w, 'i').test(e.textContent)); if (!b) { console.log('none'); return [...document.querySelectorAll('#mission-actions button')].map((e) => e.textContent).join('|') || 'none'; } b.click(); return true; }, word); };

// the arena is drawn larger than the picture and slid about under it: ids are who to hold in frame
const W = 960, H = 540, BIG = 1.75;
let cam = null;
const follow = async (p, ids, { scale = 1, ease = 0.12, dy = 0, cut = false } = {}) => {
  if (cut) cam = null;
  const t = await p.eval((ids) => { const q = window.fightModule.view().points.filter((v) => ids.includes(v.id)); return [q.reduce((a, v) => a + (v.head.x + v.feet.x) / 2, 0) / q.length, q.reduce((a, v) => a + (v.head.y + v.feet.y) / 2, 0) / q.length]; }, ids);
  const k = cam ? ease : 1; cam = cam || [0, 0, scale];
  cam = [cam[0] + (t[0] - cam[0]) * k, cam[1] + (t[1] + dy - cam[1]) * k, cam[2] + (scale - cam[2]) * k];
  const hold = (v, half, size) => Math.max(half, Math.min(size - half, v));   // never past the edge of the drawing
  const at = [hold(cam[0], W / 2 / cam[2], W * BIG), hold(cam[1], H / 2 / cam[2], H * BIG), cam[2]];
  await p.eval(([x, y, s, w, h]) => { document.querySelector('#arena').style.transform = `translate(${w / 2 - x * s}px, ${h / 2 - y * s}px) scale(${s})`; }, [...at, W, H]);
};
const say = (what, ok) => { if (ok !== true) console.log(what, ok); };

const shots = [
  { frames: 62, speed: 1.15, // the bat, then the shot that ends it
    async setup(p) {
      say('m0', await move(p, 'crew-0', '1,3')); await settle(p);
      say('m1', await move(p, 'crew-1', '2,5')); await settle(p);
      say('h1', await hit(p, 'crew-1', 'rival-1')); await settle(p);
      say('m2', await move(p, 'crew-2', '3,5')); await settle(p);
      await click(p, '#end'); await settle(p);
      say('h0', await hit(p, 'crew-0', 'rival-0'));
      await follow(p, ['crew-0', 'rival-0'], { cut: true });
    },
    async frame(p, i) {
      await css(p);
      if (i > 28 && !p.shot && !await busy(p)) { p.shot = 1; say('h1b', await hit(p, 'crew-1', 'rival-0')); }
      await follow(p, p.shot ? ['crew-0', 'rival-0', 'crew-1'] : ['crew-0', 'rival-0']);
    } },
  { frames: 48, speed: 1.15, // the knife runs in
    async setup(p) { await settle(p); say('m2b', await move(p, 'crew-2', '3,6')); await follow(p, ['crew-2', 'rival-1'], { cut: true }); },
    async frame(p, i) { await css(p); if (!p.cut && !await busy(p)) { p.cut = 1; say('h2', await hit(p, 'crew-2', 'rival-1')); } await follow(p, ['crew-2', 'rival-1']); } },
  { frames: 50, // help him up
    async setup(p) { await settle(p); await click(p, '#end'); await settle(p); say('help', await mission(p, 'crew-1', 'help')); for (let k = 0; k < 6; k++) { await css(p, 100); await p.run(100); } await follow(p, ['crew-1', 'crew-5'], { cut: true }); },
    async frame(p, i) { await css(p); await follow(p, ['crew-1', 'crew-5'], i > 16 ? { scale: 0.575, ease: 0.09 } : {}); } },
];

module.exports = {
  async ready(p) {
    await p.page.waitForFunction(() => window.fightModule && document.querySelector('#crew-deploy') && !window.fightModule.metrics().busy, null, { timeout: 60000 });
    await p.page.addStyleTag({ content: `#arena{position:fixed!important;left:0!important;top:0!important;width:${W * BIG}px!important;height:${H * BIG}px!important;max-width:none!important;max-height:none!important;transform-origin:0 0;z-index:1}` });
    await click(p, '#crew-deploy');
    await p.page.waitForTimeout(1200);
    for (let i = 0; i < 4; i++) { await click(p, '#zoomin'); await p.page.waitForTimeout(320); }
  },
  async start(p) { await p.eval(() => { window.__held = true; }); await p.hide('header,#mission-bar,#panel,#labels,.arcade-home,.arcade-touch,.arcade-toko,.toko-signature'); },
  shots: only ? only.map((i) => shots[i]) : shots,
  still: 39,
};
