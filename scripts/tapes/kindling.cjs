// KINDLING: things ticked off the list and the camp fire standing up beside a small
// monster; a fight on the road; the camp under the moon. The save is written before the
// page loads, and the part of the app that matters is laid over the whole frame.
// The monster is the mossling: the first one, Ember, does not draw at the camp (its
// picture is an SVG that points at a second file, which a browser will not load).
const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const save = (species, more = {}) => {
  const t = day(new Date(Date.now() - 4 * 3600e3)), pet = { id: 'cy88yacv', species, name: 'Ember', born: t, bondXp: 400 };
  return { v: 1, updatedAt: Date.now(), tasks: ['water', 'outside', 'moved', 'ate', 'tidied', 'said'].map((id) => ({ id, text: id, category: 'daily' })),
    sheet: { date: t, done: ['water', 'outside', 'moved', 'ate', 'tidied', 'said'], paid: ['water', 'outside', 'moved', 'ate', 'tidied', 'said'], bonus: [], mood: null, breaths: 0 },
    fuel: 5, kept: 9, days: 9, streak: 9, best: 9, lastKept: t, journal: [], sound: false, seen: true, companion: pet, roster: [pet], lineage: [],
    found: ['moss sprig', 'old charm', 'ice shard', 'round stone'].map((name, i) => ({ id: 'f' + i, name, kind: name, date: t })),
    unlocked: ['ember', 'mossling', 'mossknight', 'ashling'], kindlingPending: false, awaitingHatch: false, egg: null, combat: null, walk: null, encounters: { wins: 0, losses: 0 },
    walkedOnce: true, roadEcho: null, regionEchoes: {}, regionMemories: {}, oldGateOpened: false, rivals: {}, ...more };
};
// one part of the app over the whole frame: `w` app pixels wide, everything else dark
const LENS = `
  #lens { position: fixed !important; z-index: 99990; left: 0; top: 0; margin: 0 !important; max-width: none !important; min-height: 0 !important; max-height: none !important; padding: 0 !important;
    width: var(--w) !important; height: calc(var(--w) * .5625) !important; aspect-ratio: auto !important; transform: scale(calc(960 / var(--n))) !important; transform-origin: 0 0; background: #0a0d12; border: 0 !important; border-radius: 0 !important; }
  #lens::after { box-shadow: inset 0 0 3.6rem #0000004d !important; }   /* the app's own edge shade, in proportion */
  #lens canvas, #lens img { image-rendering: pixelated; }
  #lens [class*="inset-x-4"], #lens [class*="inset-x-4"] *, #lens #words > :not(#duel), #lens #words > :not(#duel) * { visibility: hidden !important; }
  body *:not(#lens, #lens *) { visibility: hidden !important; } #lens { visibility: visible !important; } #words { position: absolute !important; inset: 0; }
  #duel { position: absolute; left: 4%; right: 4%; bottom: 5%; margin: 0 !important; background: none !important; border: 0 !important; box-shadow: none !important; backdrop-filter: none !important; }
  #duel p { display: none; } #duel > * > .w-28 { width: 150px; height: 150px; }`;
const load = async (p, s, tab, find, w) => {
  await p.page.addInitScript((v) => { localStorage.setItem('kindlingState', v); Object.defineProperty(window, 'devicePixelRatio', { get: () => 2 }); }, JSON.stringify(s));
  await p.page.reload({ waitUntil: 'commit' });
  const btn = p.page.getByRole('button', { name: 'Walk', exact: true });
  await btn.waitFor({ timeout: 60000 });
  if (tab) await btn.click();
  await p.page.waitForTimeout(1500);
  await p.page.addStyleTag({ content: LENS.replace(/var\(--w\)/g, w + 'px').replace('var(--n)', w) });
  await p.eval(find);
  await p.page.waitForTimeout(500);
};
const shots = {
  // the list ticked off, line by line, and the fire standing up
  camp: {
    frames: 66,
    async setup(p) {
      const s = save('mossling'); s.sheet.done = ['said']; s.sheet.paid = ['said'];
      await load(p, s, '', () => { document.querySelector('[data-camp-scene]').id = 'lens'; }, 330);
      await p.page.addStyleTag({ content: '#lens { transform: translate(-60px, -324px) scale(4.655) !important; }' });
    },
    async frame(p, i) { if (i % 12 === 4 && i < 52) await p.eval((k) => [...document.querySelectorAll('button')].find((b) => b.textContent.startsWith(['water', 'outside', 'moved', 'ate'][k])).click(), (i - 4) / 12); },
  },
  // a moss knight holds the road
  fight: {
    frames: 56,
    async setup(p) {
      await load(p, save('mossling', { combat: { enemy: 'mossknight', pathId: 'road', playerHp: 30, playerMax: 30, enemyHp: 40, enemyMax: 48, telegraph: 'strike', log: ['.'], result: null, nerve: 3, nerveMax: 3, pattern: 'steady', chargeVerb: null, chargePhase: null, round: 1, rivalId: null, rivalPhase: 0, rivalPhases: 1, rivalName: null } }), 'Walk', () => {
        const pic = [...document.querySelectorAll('img')].find((e) => /clean\.svg/.test(e.src)); pic.parentElement.id = 'lens'; pic.nextElementSibling.style.opacity = '.15'; pic.style.opacity = '1';
        const words = pic.nextElementSibling.nextElementSibling; words.id = 'words'; [...words.children].find((e) => e.className.includes('items-end')).id = 'duel';
      }, 400);
    },
    async frame(p, i) { if (i % 20 === 3) await p.eval((k) => [...document.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') || '').toLowerCase().startsWith(k))?.click(), ['skill', 'strike', 'skill'][(i - 3) / 20]); },
  },
  // home again, the whole camp under the moon
  home: {
    frames: 42,
    async setup(p) { await load(p, save('mossling'), '', () => { document.querySelector('[data-camp-scene]').id = 'lens'; }, 330); },
  },
};
for (const s of Object.values(shots)) { const f = s.setup; s.setup = async (p) => { await f(p); await p.hold(); await p.run(150); }; }
const only = process.env.SHOT && process.env.SHOT.split(',');
module.exports = {
  path: 'Suds-Jack/kindling/',      // the built app only runs at its published address: serve the tree there
  async ready(p) { await p.page.route('**/Suds-Jack/**', (r) => r.continue({ url: r.request().url().replace('/Suds-Jack/', '/') })); },
  shots: Object.entries(shots).filter(([k]) => !only || only.includes(k)).map(([, s]) => s),
  still: 58,
};
