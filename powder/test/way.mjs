// The way is a promise: follow the arrows and you get there, in one piece.
//
// A plain driver steers down the arrows, lifts for the bends and does nothing
// else, in both sleds, for a hundred seconds of the sim's own time. It must
// take gates, stay inside the strip the props are kept off (21 m), and never
// hit anything. Then the words: the three languages match line for line, the
// first message of a race is really on the glass, and nothing at all is fetched
// from another site.
//
//   NODE_PATH=$(npm root -g) node powder/test/way.mjs
import { open } from './_browser.mjs';

let bad = 0;
const ok = (yes, line) => { console.log((yes ? 'ok   ' : 'FAIL ') + line); if (!yes) bad++; };

const { page: p, close } = await open({ q: 'low', log: false });
const away = [];
p.on('request', r => { const u = r.url(); if (/^https?:/.test(u) && !u.includes('127.0.0.1') && !u.includes('localhost')) away.push(u); });
await p.reload({ waitUntil: 'load' });
await p.waitForFunction(() => window.__pw, null, { timeout: 80000 });
await p.waitForTimeout(500);

for (const sled of ['front', 'rear']) {
  const r = await p.evaluate(sled => {
    const G = window.__pw, W = z => G.route.wayX(z);
    G.debug.chassis(sled); G.debug.start();
    G.input.read = c => {
      const v = G.player, z = v.pos.z, look = 16 + v.speed * 0.75;
      const e = Math.atan2(W(z - look) - v.pos.x, look) - v.yaw;
      let top = 70;                                  // m/s the bends ahead allow
      for (let s = 0; s < 150; s += 10) {
        const a = Math.atan2(W(z - s - 12) - W(z - s), 12), b = Math.atan2(W(z - s - 36) - W(z - s - 24), 12);
        const k = Math.abs(b - a) / 24;
        if (k > 1e-3) top = Math.min(top, Math.sqrt(8 / k + 14 * s));
      }
      c.steer = Math.max(-1, Math.min(1, e * 2.6 - v.yawRate * 0.3));
      c.throttle = v.speed < top ? 1 : 0; c.brake = v.speed > top + 4;
      c.overdrive = false; c.lean = 0; c.pan = 0;
    };
    const v = G.player; let off = 0;
    for (let t = 0; t < 100 && G.state.mode === 'race'; t += 0.1) { G.debug.advance(12); off = Math.max(off, Math.abs(v.pos.x - W(v.pos.z))); }
    return { mode: G.state.mode, gates: G.state.gates, hull: +v.damage.toFixed(2), off: Math.round(off) };
  }, sled);
  ok(r.mode === 'race' && r.gates >= 5, `${sled}: ${r.gates} gates in 100 s, still racing`);
  ok(r.hull === 0, `${sled}: hull damage ${r.hull}`);
  ok(r.off < 21, `${sled}: never more than ${r.off} m from the arrows`);
}

const words = await p.evaluate(async () => {
  const src = [...performance.getEntriesByType('resource')].map(e => e.name).find(n => n.includes('/lang.js'));
  const { TABLES } = await import(src);
  window.__pw.debug.start();
  const b = document.getElementById('toast').getBoundingClientRect();
  return { keys: Object.values(TABLES).map(t => Object.keys(t).sort().join()), toast: b.width > 0 && b.height > 0 };
});
ok(new Set(words.keys).size === 1, 'English, Finnish and Japanese have the same lines');
ok(words.toast, 'the first message of a race is on the glass');
ok(away.length === 0, `nothing from another site ${away.slice(0, 2).join(' ')}`);
await close();
console.log(bad ? `${bad} failed` : 'the way holds');
process.exit(bad ? 1 : 0);
