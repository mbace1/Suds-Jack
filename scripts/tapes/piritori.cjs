// PIRITORI: Toko behind his noodle counter, then a night fight in the rain courtyard:
// the crew's shot and the rivals' answer, played through the game's own buttons with
// the words hidden and the picture let out over the whole frame.
const COUNTER = `
  body *:not(.scene-viewport, .scene-viewport *) { visibility: hidden !important; }
  .scene-viewport, .scene-viewport * { visibility: visible !important; }
  .scene-viewport { position: fixed !important; z-index: 9999; left: 0; top: 0; transform: scale(1.5); transform-origin: 420px 12px; width: 960px !important; height: 1250px !important; max-height: none !important; max-width: none !important; }
  .scene-viewport > * { width: 100% !important; height: 100% !important; max-height: none !important; }`;
const YARD = `
  #labels, .combat-callout, #fight-toast { visibility: hidden !important; }
  body *:not(#arena, #arena *) { visibility: hidden !important; }
  #arena { position: fixed !important; z-index: 9999; visibility: visible !important; width: 1500px !important; height: 844px !important; max-width: none !important; max-height: none !important; left: var(--x, -215px); top: var(--y, -190px); }
  #arena:not([data-camera=aim]) { transform: scale(1.25); transform-origin: 618px 250px; }   /* close enough to read on a phone */
  #arena[data-camera=aim] { left: -250px; }
  #arena canvas { visibility: visible !important; }`;
const yard = async (p, view) => {
  await p.page.goto(p.page.url().replace(/piritori\/.*/, 'piritori/crew-run/?arena=courtyard'), { waitUntil: 'commit' });
  await p.page.waitForFunction(() => window.crewRun && document.getElementById('crew-deploy'), null, { timeout: 60000 });
  await p.page.waitForTimeout(1500);
  await p.eval(() => document.getElementById('crew-deploy').click());
  await p.page.waitForTimeout(1500);
  await p.page.addStyleTag({ content: YARD });
  await p.eval((v) => { dispatchEvent(new Event('resize')); if (v) document.querySelector(`[data-camera-preset="${v}"]`).click(); for (let i = 0; i < 6; i++) document.getElementById('zoomin').click(); }, view);
  await p.page.waitForTimeout(1200);
  await p.hold(); await p.run(400);
};
const click = (p, sel) => p.eval((s) => document.querySelector(s)?.click(), sel);
const order = async (p, who, what, where) => { await click(p, `[data-unitid=${who}]`); await click(p, `[data-action=${what}]`); await click(p, where); await click(p, '#commit-preview'); };

module.exports = {
  path: 'piritori/', url: '?encounter=enc-toko-quiet-voice',
  async ready(p) {
    await p.page.waitForFunction(() => window.__ptv3 && document.querySelector('canvas.toko-stage'), null, { timeout: 60000 });
    await p.page.addStyleTag({ content: COUNTER }); await p.page.waitForTimeout(1500);
  },
  shots: [
    { frames: 45, speed: 1.5 },
    // she runs up the yard and fires
    { frames: 68,
      async setup(p) { await yard(p); },
      async frame(p, i) {
        if (i === 0) await order(p, 'crew-1', 'move', '[data-cell="2,2"]');
        if (i === 24) { await click(p, '[data-unitid=crew-1]'); await click(p, '[data-action=attack]'); await click(p, '[data-target]:not([disabled])'); await click(p, '#aim-preview'); await p.run(700); }
        if (i === 34) await click(p, '#commit-preview');
      } },
    // and they come back at her
    { frames: 66, speed: 1.5, async frame(p, i) { if (i === 0) { await p.run(900); await click(p, '#end'); } } },
  ].filter((s, i) => !process.env.SHOT || process.env.SHOT.includes(i)),
  still: 12,
};
