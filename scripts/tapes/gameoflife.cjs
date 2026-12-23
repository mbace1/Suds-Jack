// THE GAME OF LIFE: the first balloon leaves Paris (the picture on the cover),
// a broken tea bowl is mended with gold, the galloping horse of 1878, and a
// wood of aspens that is one tree.
// The picture fills the frame; the story text under it is left out.

const tap = (p, x, y) => p.eval(([x, y]) => {           // tap a place in the 192x128 picture
  const c = document.querySelector('.exp .pixel-screen'), r = c.getBoundingClientRect(), [u, v] = __gol.debug.unwarp(x / 192, y / 128);
  c.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: r.left + u * r.width, clientY: r.top + v * r.height }));
}, [x, y]);
const press = (p, n = 0) => p.eval((k) => document.querySelectorAll('.exp-buttons .btn')[k].click(), n);
const open = async (p, id) => { await lens(p, 30, 64); await p.eval((i) => __gol.debug.start(i), id); };   // tiny while it is wound forward: quicker
// `wide` pixels across, with picture row `row` in the middle of the frame
const lens = async (p, wide, row, col = 96) => {
  await p.eval(([w, r, c]) => {
    let s = document.getElementById('lens'); if (!s) { s = document.createElement('style'); s.id = 'lens'; document.head.append(s); }
    s.textContent = `.exp .pixel-screen { position: fixed !important; z-index: 99999; width: ${w}px !important; height: ${w * 2 / 3}px !important; max-width: none !important; max-height: none !important; left: ${480 - w * c / 192}px; top: ${270 - w * r / 192}px; margin: 0 !important; border: 0 !important; }
      .exp, .screen-wrap { transform: none !important; animation: none !important; overflow: visible !important; }`;
  }, [wide, row, col]);
};
const SHARDS = [[34, 54], [63, 98], [107.5, 38], [141.5, 94], [166.5, 64]];

const shots = {
  // the rope is cut and Paris drops away
  balloon: {
    frames: 50,
    async setup(p) { await open(p, 'tether'); await p.run(300); await press(p); await p.run(200); await lens(p, 1330, 61); },
    async frame(p, i) { if (i && i < 19 && i % 6 === 0) await press(p); },
  },
  bowl: {
    frames: 43,
    async setup(p) { await open(p, 'seam'); await p.run(100); await lens(p, 1270, 75); await tap(p, ...SHARDS[0]); await tap(p, ...SHARDS[4]); },
    async frame(p, i) {
      if (i === 3) await tap(p, ...SHARDS[1]); if (i === 7) await tap(p, ...SHARDS[3]); if (i === 11) await tap(p, ...SHARDS[2]);
      if (i === 13) { await p.run(550); await press(p, 1); }
    },
  },
  // the stills spun into a gallop again (his run past the cameras is left out: he is drawn facing the other way)
  horse: {
    frames: 30,
    async setup(p) { await open(p, 'glass'); await press(p, 0); await p.run(2800); await press(p, 1); await p.run(200); await lens(p, 1330, 72); },
  },
  // four aspens picked, and the ground shows they are one tree
  aspens: {
    frames: 56,
    async setup(p) { await open(p, 'pando'); await press(p); for (let x = 10; x < 190; x += 14) await tap(p, x, 60); await p.run(950); await lens(p, 1010, 73); },
  },
};
const only = process.env.SHOT && process.env.SHOT.split(',');
module.exports = {
  async ready(p) { await p.page.waitForFunction(() => window.__gol, null, { timeout: 60000 }); },
  shots: Object.entries(shots).filter(([k]) => !only || only.includes(k)).map(([, s]) => s),
  still: 14,
};
