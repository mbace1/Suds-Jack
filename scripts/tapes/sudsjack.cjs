// SUDS JACK on the arcade's screen: a float through a ring, then the closed web,
// a dive on a full charge that turns everything sharp to gold, and the catching of it.
// A small bot plays with the game's own keys; between the cuts it plays on
// unfilmed. Same seed, same clock: every take is the same run.
//   SCOUT=1200 prints what happens when, for choosing the cuts.
const until = (p, at) => p.eval((at) => { while (window.n < at) { bot(); __tape.step(1000 / 30); } }, at);
const film = (from, frames) => ({ frames, setup: (p) => until(p, from), async frame(p) { await p.eval(() => { bot(); }); } });
const CUTS = (process.env.CUTS || '366:48,764:142').split(',').map((c) => c.split(':').map(Number));

module.exports = {
  url: '?q=high',
  async ready(p) {
    await p.page.addInitScript(() => {
      window.__sudzSeed = 77; window.n = 0;
      const held = {}, key = (code, on) => { if (!!held[code] === on) return; held[code] = on; window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, bubbles: true, cancelable: true })); };
      window.bot = () => {          // goes for the gold ring wherever it hangs: holds, floats, taps, dives
        window.n++; const s = __sudz.state(), D = __sudz.debug, me = D.player, v = 0.17 + Math.min(0.196, (s.wave - 1) * 0.028), shut = s.shut, up = me.z * 0.62;
        const wrap = (d) => shut ? ((d + 13.5) % 9) - 4.5 : d, T = D.things().filter((t) => t.alive && t.depth < 0.92), tt = (t) => (0.88 - t.depth) / v;
        if (window.n % 2 === 0) {
          const lit = T.find((t) => t.lit); let best = -1e9, go = me.lane;
          for (let l = 0; l < (shut ? 9 : 8.01); l += 0.5) {
            let w = -Math.abs(wrap(l - me.lane)) * 0.25; if (lit) w -= Math.abs(wrap(l - lit.lane)) * (tt(lit) < 2 ? 1.5 : 0.5);
            for (const t of T) { const near = Math.abs(wrap(t.lane - l)), k = tt(t); if (k < 0.05 || k > 1.3) continue; if (t.gold) { if (near < 0.8) w += 3 / (0.4 + k); continue; } if ((t.kind === 'spike' || (t.kind === 'crawler' && me.onGround && k < 0.6)) && near < 0.95 && !(up > 1.8 && k < 0.3)) w -= 20 / (1 + k * 2); if (t.kind === 'orb' && near < 0.6) w += 0.7; }
            if (w > best) { best = w; go = l; }
          }
          const d = wrap(go - me.lane); key('ArrowLeft', d < -0.2); key('ArrowRight', d > 0.2);
          const mine = T.filter((t) => Math.abs(wrap(t.lane - me.lane)) < 0.9 && !t.gold), rich = T.filter((t) => t.gold && Math.abs(wrap(t.lane - me.lane)) < 1.2), sharp = T.filter((t) => !t.gold && t.kind !== 'orb' && t.kind !== 'boost' && t.depth > 0.2).length, danger = mine.some((t) => (t.kind === 'crawler' || t.kind === 'spike') && tt(t) < 0.26 && tt(t) > 0.02);
          const hi = lit && lit.up > 1.5 && Math.abs(wrap(lit.lane - me.lane)) < 2.6 ? lit : mine.find((t) => t.kind === 'orb' && t.up > 1.5);
          if (me.onGround) key('Space', !!(danger || (s.suds >= 1 && sharp >= 3) || rich.some((t) => t.up > 1 && tt(t) < 0.4) || (hi && tt(hi) < 0.42 && tt(hi) > 0.05)));
          else {
            const want = hi || mine.find((t) => t.kind === 'orb' && tt(t) < 1 && t.up > 0.8), under = mine.some((t) => t.kind === 'crawler' && tt(t) < 0.25 && tt(t) > -0.05), low = lit && lit.up < 1 && tt(lit) < 0.5 && up > 1.4, wall = mine.some((t) => t.kind === 'spike' && tt(t) < 0.5);
            if (s.suds >= 1 && sharp >= 3 && up > 1.2) { key('Space', false); key('ArrowDown', true); key('ArrowDown', false); }
            else if (low && !wall) { key('Space', false); key('ArrowDown', true); key('ArrowDown', false); }
            else if (want && me.vz < 0 && want.up > up + 0.7 && s.air > 0.2) { key('Space', false); key('Space', true); }
            else key('Space', !!(want || under || wall));
          }
        }
        return [window.n, s.mode, s.wave, s.score, s.multiplier, s.lives, +me.lane.toFixed(1), +me.z.toFixed(1), +s.suds.toFixed(2), T.filter((t) => t.gold).length, s.shut ? 1 : 0];
      };
    });
    await p.page.reload({ waitUntil: 'load' });
    await p.page.waitForFunction(() => window.__sudzView, null, { polling: 100, timeout: 60000 });
    await p.hide('#hud, #build, #banner, #sound, #pops, .arcade-home, .arcade-touch, .arcade-toko, .toko-signature');
  },
  async start(p) {
    await p.press('Enter', 60);
    if (process.env.SCOUT) {
      const log = await p.eval((f) => { const out = [], D = __sudz.debug, view = window.__sudzView; let q = null; window.__sudzView = { frame() {}, unlock() {}, duck() {} }; for (let i = 0; i < f; i++) { const s = bot(); if (q && (s[3] - q[3] > 0 || s[5] !== q[5] || s[1] !== q[1])) out.push(`${s[0]} w${s[2]} +${s[3] - q[3]} x${s[4]} l${s[5]} lane${s[6]} z${s[7]} suds${s[8]} gold${s[9]} shut${s[10]}`); q = s; __tape.step(1000 / 30); if (s[1] !== 'play') break; } window.__sudzView = view; return out; }, +process.env.SCOUT);
      console.log(log.join('\n')); process.exit(0);
    }
  },
  shots: CUTS.map(([from, frames]) => film(from, frames)),
  still: 168,
};
