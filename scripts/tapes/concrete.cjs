// CONCRETE: a flip out of the quarter pipe, a rail with sparks, and a flip
// onto the low rail. The skater is stood in the run-up with placeAt; every trick is a
// real key press and the physics does the rest.

const view = (p, orbit, pitch = 0) => p.eval(([o, h]) => {      // turn the lens to an angle, not by one
  const g = __concrete.game, dt = 1 / 30; window.__o = window.__o || [0, 0];
  g.look((window.__o[0] - o) / dt / 2, (h - window.__o[1]) / dt / 3); window.__o = [o, h];
}, [orbit, pitch]);
const still = (p) => p.eval(() => __concrete.game.look(0, 0));
const place = (p, ...a) => p.eval((b) => __concrete.debug.placeAt(...b), a);
const zoom = (p, k, y = 52) => p.eval(([a, b]) => { const c = document.querySelector('#world canvas'); c.style.transform = `scale(${a})`; c.style.transformOrigin = `50% ${b}%`; }, [k, y]);
const tap = async (p, k) => { await p.down(k); await p.up(k); };

const shots = {
  // the long rail, and a flip off the end of it
  rail: {
    frames: 39,
    async setup(p) { await zoom(p, 1.9, 64); await place(p, 10, 6, Math.PI, 11); await view(p, 2.3, -1); await p.run(34); await still(p); await p.run(200); await tap(p, 'l'); await p.run(930); },
    async frame(p, i) { if (i === 11) await tap(p, ' '); if (i === 14) await tap(p, 'j'); },
  },
  // up the quarter pipe: flip, then a grab over the lip. He turns round at the
  // top and the chase lens would swing through him, so it is held where it is
  pipe: {
    frames: 66,
    async setup(p) { await zoom(p, 1.7, 58); await place(p, 3, -14, Math.PI, 17.5); await view(p, 0.7, -1); await p.run(34); await still(p); await p.run(830); },
    async frame(p, i) {
      const up = await p.eval(() => document.getElementById('world').dataset.vert === 'true');
      if (up && !this.t) { this.t = i; await view(p, 0.7 - Math.PI, -1); } else await still(p);
      if (this.t && i === this.t + 2) await tap(p, 'j');
      if (this.t && i === this.t + 20) await tap(p, 'k');
    },
  },
  // straight at the lens: flip onto the low rail and ride it out
  low: {
    frames: 51,
    async setup(p) { await zoom(p, 1.8, 62); await place(p, -10, 17, Math.PI, 11); await view(p, 2.75, -1); await p.run(34); await still(p); await p.run(760); },
    async frame(p, i) { if (i === 4) await tap(p, ' '); if (i === 7) await tap(p, 'j'); if (i === 16) await tap(p, 'l'); if (i === 45) await tap(p, ' '); },
  },
};

module.exports = {
  url: '?quality=desktop&skater=thps&look=modern&reflections=on',
  async ready(p) {
    if (process.env.FAST) await p.page.setViewportSize({ width: 480, height: 270 });   // quicker drafts
    await p.page.waitForFunction(() => window.__concrete && !document.getElementById('start').disabled, null, { timeout: 80000 });
    await p.hide('header, .score, .timer, .intro, .trick, .level, .speed, footer, .touch, .shade');
  },
  async start(p) { await p.press('Enter', 60); await p.run(100); },
  shots: (process.env.SHOT || 'pipe,rail,low').split(',').map((k) => shots[k]),
  still: 21,
};
