// An iPad on its side and a DualSense, and nothing else: no touch, no key.
// The pad is a stand-in, so this proves the wiring, not how it feels in the hands.
//   node powder/test/ipad.mjs [WxH] [xbox]
import { open, OUT } from './_browser.mjs';
const [size = '1180x820', brand = ''] = process.argv.slice(2), [W, H] = size.split('x').map(Number);
const { page: p, base, errors, close } = await open({ width: W, height: H, settle: 10, mobile: true });
let bad = 0; const say = (n, ok, t = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', n, typeof t === 'string' ? t : JSON.stringify(t)); };
await p.addInitScript(id => { const P = window.PAD = { id, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 18 }, () => ({ value: 0, pressed: false })), felt: 0, vibrationActuator: { playEffect(t, o) { P.felt = Math.max(P.felt, o.strongMagnitude + o.weakMagnitude); return Promise.resolve(); } } };
  window.PADON = false; navigator.getGamepads = () => PADON ? [P] : [null]; }, brand ? 'Xbox Wireless Controller' : 'DualSense Wireless Controller');
await p.goto(`${base}/powder/canyon.html?px=0.4&q=low`); await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
await p.evaluate(() => { const S = __sprint, raf = window.requestAnimationFrame; window.requestAnimationFrame = () => 0; S.pause(false); let t = performance.now();
  // the page's own loop, a frame at a time, so a slow computer plays the same race
  window.tick = (n, draw) => { for (let i = 0; i < n; i++) { t += 1000 / 60; const d = S.post.render; if (!draw || i < n - 1) S.post.render = () => {}; S.frame(t); S.post.render = d; } };
  window.hold = (b, v = 1) => { PAD.buttons[b] = { value: v, pressed: v > 0.1 }; }; window.tap = b => { hold(b); tick(3); hold(b, 0); tick(3); }; });
const q = f => p.evaluate(f), shot = async n => { await q(() => tick(1, true)); await p.screenshot({ path: `${OUT}/ipad-${W}-${n}.png` }); };
await q(() => { PADON = true; tick(4); tap(1); });
say('any button, and the page speaks controller', await q(() => document.body.dataset.with === 'pad' && /Left stick/.test(document.getElementById('card').innerText)));
if (brand) say('an Xbox pad gets its own letters', await q(() => /RT/.test(document.getElementById('card').innerText) && !document.querySelector('#card svg.face')));
await shot('title');
say('the card is on the screen', await q(() => { const r = document.getElementById('card').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }));
const rides = await q(() => { const out = []; tap(12); for (let i = 0; i < 2; i++) { tap(15); out.push(__sprint.player.ship.kind); } tap(14); tap(14); out.push(__sprint.player.ship.kind); return out; });
say('the arrows change the machine', rides.join() === 'runner,ray,board', rides);
say('cross joins the race, and is not a boost', await q(() => { tap(13); hold(0); tick(8); const S = __sprint; const ok = document.getElementById('card').hidden && !S.player.overdrive; hold(0, 0); tick(2); return ok; }));
const go = await q(() => { const S = __sprint; tick(110); hold(7, 0.5); tick(60); const half = S.player.n1; hold(7, 1); tick(90); return { mode: S.mode, half: +half.toFixed(2), full: +S.player.n1.toFixed(2), kph: Math.round(S.player.kph) }; });
say('R2 is power, by how far it is pulled', go.mode === 'race' && go.half > 0.3 && go.half < 0.75 && go.full > 0.9 && go.kph > 60, go);
const st = await q(() => { const S = __sprint, y = S.player.yaw; PAD.axes[0] = 0.5; tick(20); const soft = S.player.steerVis; PAD.axes[0] = 1; tick(20); const r = { soft: +soft.toFixed(2), full: +S.player.steerVis.toFixed(2), turned: +(S.player.yaw - y).toFixed(2), felt: +PAD.felt.toFixed(2) }; PAD.axes[0] = 0; return r; });
say('half a stick is a small correction, all of it a turn', st.turned > 0.1 && Math.abs(st.soft) < Math.abs(st.full) * 0.62, st); say('and the snow is in your hands, where it can be', st.felt > 0.1);
say('cross boosts', await q(() => { hold(0); tick(10); const o = __sprint.player.overdrive; hold(0, 0); tick(4); return o; }));
await shot('ride');
say('triangle is the cockpit', await q(() => { tap(3); return document.body.classList.contains('inside'); })); await shot('cockpit');
say('the screen is clear of buttons', await q(() => ![...document.querySelectorAll('#bar button')].some(b => b.offsetWidth)));
say('options stops everything', await q(() => { tap(9); const z = __sprint.player.pos.z; tick(30); return __sprint.halted && z === __sprint.player.pos.z; })); await shot('pause');
say('and circle rides on', await q(() => { tap(1); return !__sprint.halted; }));
say('a lost controller pauses', await q(() => { tick(5); PADON = false; tick(2); const h = __sprint.halted && /went away/.test(document.getElementById('card').innerText); PADON = true; tick(2); tap(0); return h && !__sprint.halted; }));
if (errors.length) { bad++; console.log('PAGE ERRORS', errors.map(String).slice(0, 4)); }
await close(); process.exit(bad ? 1 : 0);
