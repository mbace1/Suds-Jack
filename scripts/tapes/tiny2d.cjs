// TINY 2D on the arcade's screen: down the hill, off the lip, a flip, and along
// the next slope into the sun. A small bot holds and lets go of the one button;
// between the cuts it rides on unfilmed. three.js comes from Hyper Dagger's copy
// (the same version the page asks the network for), and the lens sits nearer
// than the game's, whose rider is a speck on a small screen.
const only = process.env.SHOT && process.env.SHOT.split(',').map(Number);
const VIEW = 38;                                            // metres across at a standstill (the game: 50)

const ride = (p, x) => p.eval((x) => { while (__t2.skater.x < x) { __blind = __t2.skater.x < x - 14; bot(); __tape.step(1000 / 30); } __blind = false; }, x);
const film = (x, frames) => ({ frames, setup: (p) => ride(p, x), async frame(p, i) { const s = await p.eval(() => bot()); if (process.env.LOG && i % 3 === 0) console.log(i, s); } });
const shots = [film(1645, 84), film(3625, 88)];

module.exports = {
  async ready(p) {
    await p.page.route('https://cdn.jsdelivr.net/npm/three@0.167.0/**', async (r) => {
      const f = r.request().url().split('three@0.167.0/')[1], here = new URL(p.page.url()).origin;
      const q = await r.fetch({ url: `${here}/hyperdagger/vendor/${f.startsWith('build') ? 'three.module.min.js' : f.replace('examples/', '')}` });
      await r.fulfill({ status: q.status(), contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: await q.text() });
    });
    await p.page.route('**/tiny2d/js/main.js*', async (r) => {
      const q = await r.fetch(), js = (await q.text())
        .replace(/VIEW_W_MIN +=\s*50/, `VIEW_W_MIN = ${VIEW}`).replace(/VIEW_W_MAX +=\s*74/, `VIEW_W_MAX = ${VIEW * 1.3}`).replace(/VIEW_H_MIN +=\s*28/, 'VIEW_H_MIN = 10')
        .replace('  composer.render();', '  if (!window.__blind) composer.render();')
        .replace('skater.speed * 0.32, 4, 16) * (viewW / VIEW_W_MIN)', 'skater.speed * 0.32, 4, 16) * 0.55');
      await r.fulfill({ contentType: 'text/javascript', body: js });
    });
    await p.page.addInitScript(() => {
      __tape.hold();                                        // from the first frame, so every take is the same run
      let a = 3; Math.random = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
      const key = (code, on) => window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, bubbles: true, cancelable: true }));
      let down = false, air = 0;
      window.bot = () => {
        const s = __t2.skater, t = __t2.terrain; __t2.debug.setLight(40);
        // how long until the arc meets the ground, and how steep it is there
        let fall = 0; if (s.air) { let y = s.y, x = s.x, v = s.vy; while (fall < 3 && y > t.heightAt(x)) { fall += 0.03; v -= 34 * 0.03; x += s.vx * 0.03; y += v * 0.03; } }
        let hold;
        if (s.air) { air++; hold = !s.trick && air > 14 && fall < 0.5; if (air === 3 && fall > 0.42) key('KeyW', true), key('KeyW', false); }
        else { air = 0; let lip = 99, prev = t.sample(s.x).m; for (let d = 0.5; d < 60; d += 0.5) { const m = t.sample(s.x + d).m; if (prev > 0 && m <= 0) { lip = d; break; } prev = m; } hold = lip > Math.max(2, s.speed * 0.09); }
        if (hold !== down) { key('Space', hold); down = hold; }
        return [s.x | 0, s.speed | 0, s.air ? 'air' : 'ground', fall.toFixed(2), s.trick ? 'TRICK' : '', JSON.stringify(__t2.debug.stats().fever)].join(' ');
      };
    });
    await p.page.reload({ waitUntil: 'load' });
    await p.page.waitForFunction(() => window.__t2, null, { polling: 100, timeout: 30000 });
    await p.hide('#btnSound, #hud, #menu, #over, #toast, #fever, .arcade-home, .arcade-touch, .arcade-toko, .toko-signature');
  },
  async start(p) {
    await p.press('Enter', 60);
    if (process.env.SCOUT) {                                // where the big airs are, for choosing the cuts
      const log = await p.eval(([X, V]) => {
        __blind = true; const out = []; let run = '', from = 0, fast = 0, n = 0;
        while (__t2.skater.x < X) {
          bot(); __tape.step(1000 / 30); const s = __t2.skater, L = __t2.layers, a = L[0].mesh.position.y, d = (a - L[1].mesh.position.y - 5) / 0.18, camY = a + 6 - 0.84 * d + d, x = -0.26 * V;
          // the lens looks down a little, so a far hill sits higher in the picture than it is
          const sun = L.every((l) => { const m = l.mesh.position, up = 0.225 * (26 - m.z) - 5.85, side = 0.152 * (26 - m.z) - 3.95; return 0.975 * (m.y + l.profile((x - side) / 0.988 + m.x * l.f) - camY) + up < 0.3 * V * 9 / 16; }), h = s.y - __t2.terrain.heightAt(s.x);
          run += !sun ? '.' : s.air && h > 1 ? (s.trick ? 'T' : 'A') : s.speed > 25 ? 'g' : 's'; n++;
          if (run.length === 90) { out.push(`${from | 0}-${s.x | 0} ${run}`); run = ''; from = s.x; }
        }
        return out;
      }, [+process.env.SCOUT, VIEW * 1.2]);
      console.log(log.join('\n')); process.exit(0);
    }
  },
  shots: only ? only.map((i) => shots[i]) : shots,
  still: 91,
};
