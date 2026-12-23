// SUDS JACK on the arcade's screen: down the bar, a launch off a wave of foam,
// grime stomped, the tank filled and the river washed.
// A small bot plays with the game's own keys; between the cuts it plays on
// unfilmed. Same seed, same clock: every take is the same run.
//   SCOUT=1200 prints what happens when, for choosing the cuts.
const until = (p, at) => p.eval((at) => { while (window.n < at) { bot(); __tape.step(1000 / 30); } }, at);
const film = (from, frames) => ({ frames, setup: (p) => until(p, from), async frame(p) { await p.eval(() => { bot(); }); } });
const CUTS = (process.env.CUTS || '60:66,330:66,600:66').split(',').map((c) => c.split(':').map(Number));

module.exports = {
  url: '?q=high',
  async ready(p) {
    await p.page.addInitScript(() => {
      window.__sudzSeed = 77; window.n = 0;
      const held = {}, key = (code, on) => { if (!!held[code] === on) return; held[code] = on; window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, bubbles: true, cancelable: true })); };
      window.bot = () => {
        window.n++; const s = __sudz.state(), D = __sudz.debug, me = D.player, T = D.things(), v = 0.17 + (s.wave - 1) * 0.026;
        if (window.n % 3 === 0) {
          const lit = T.find((t) => t.lit && t.depth < 0.9); let best = -1e9, go = me.lane;
          const wave = D.rows().find((r) => r.depth > 0.6 && r.depth < 0.8 && r.peak.includes(true));
          for (let L = 0; L <= 8; L += 0.5) {
            let w = -Math.abs(L - me.lane) * 0.25 - Math.abs(L - 4) * 0.04;
            if (lit) w -= Math.abs(L - lit.lane) * (lit.depth > 0.35 ? 1.2 : 0.4);
            if (wave && !(lit && lit.depth > 0.5)) w -= Math.abs(L - wave.peak.indexOf(true)) * 0.5;
            for (const t of T) { const near = Math.abs(t.lane - L); if (t.kind === 'spike' && t.depth > 0.55 && t.depth < 0.9 && near < 0.8) w -= 20; if (t.kind === 'orb' && t.depth > 0.55 && t.depth < 0.88 && near < 0.6) w += 0.8; }
            if (w > best) { best = w; go = L; }
          }
          window.go = go;
        }
        key('ArrowLeft', window.go < me.lane - 0.2); key('ArrowRight', window.go > me.lane + 0.2);
        const here = Math.round(me.lane), dart = T.some((t) => t.kind === 'dart' && Math.abs(t.lane - me.lane) < 1 && t.depth > 0.68 && t.depth < 0.92);
        const up = D.rows().some((r) => r.depth > 0.86 && r.depth < 0.9 && r.heights[here] > 0.5) || s.suds >= 1;
        key('Space', me.onGround && !dart && (up || T.some((t) => Math.abs(t.lane - me.lane) < 0.7 && t.depth < 0.87 && ((t.kind === 'crawler' && t.depth > 0.79 - v * 0.12) || (t.kind === 'orb' && t.up > 1 && t.depth > 0.8)))));
        return [window.n, s.mode, s.wave, s.score, s.multiplier, s.lives, +me.lane.toFixed(1), +me.z.toFixed(1), +s.suds.toFixed(2)];
      };
    });
    await p.page.reload({ waitUntil: 'load' });
    await p.page.waitForFunction(() => window.__sudzView, null, { polling: 100, timeout: 60000 });
    await p.hide('#hud, #build, #banner, #sound, #pops, .arcade-home, .arcade-touch, .arcade-toko, .toko-signature');
  },
  async start(p) {
    await p.press('Enter', 60);
    if (process.env.SCOUT) {
      const log = await p.eval((f) => { const out = [], D = __sudz.debug, view = window.__sudzView; let q = null; window.__sudzView = { frame() {}, unlock() {}, duck() {} }; for (let i = 0; i < f; i++) { const s = bot(); if (q && (s[3] - q[3] > 0 || s[5] !== q[5] || s[1] !== q[1])) out.push(`${s[0]} w${s[2]} +${s[3] - q[3]} x${s[4]} l${s[5]} lane${s[6]} z${s[7]} suds${s[8]}`); q = s; __tape.step(1000 / 30); if (s[1] !== 'play') break; } window.__sudzView = view; return out; }, +process.env.SCOUT);
      console.log(log.join('\n')); process.exit(0);
    }
  },
  shots: CUTS.map(([from, frames]) => film(from, frames)),
  still: 46,
};
