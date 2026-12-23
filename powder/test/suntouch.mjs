// The sun test on a phone held upright: start, drive, die, restart by touch.
import { open, OUT } from './_browser.mjs';
const { page: p, errors, close } = await open({ q: 'low', query: 'sun=1', width: 412, height: 860, settle: 1500, mobile: true });
const cdp = await p.context().newCDPSession(p);
const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
let bad = 0; const say = (n, ok, t = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', n, t); };
const mode = () => p.evaluate(() => __pw.state.mode);
await p.screenshot({ path: `${OUT}/suntouch-menu.png` });
await touch('touchStart', [{ x: 200, y: 700 }]); await touch('touchEnd', []);
await p.waitForTimeout(300); say('a tap starts', await mode() === 'race');
await touch('touchStart', [{ x: 100, y: 700 }]); await touch('touchMove', [{ x: 100, y: 640 }]);
await p.waitForTimeout(4000); await p.screenshot({ path: `${OUT}/suntouch-race.png` });
const d = await p.evaluate(() => { __pw.sun.lead = 20; __pw.sun.ice = 0.85; return { z: __pw.player.pos.z, deg: __pw.sun.deg }; });
say('left thumb drives west', d.z < -20, JSON.stringify(d));
await p.waitForFunction(() => __pw.state.mode === 'over', null, { timeout: 25000 }).catch(() => {});
say('the night ends the run', await mode() === 'over', await p.evaluate(() => document.querySelector('#msg b')?.textContent));
await touch('touchMove', [{ x: 104, y: 650 }]); await touch('touchEnd', []);
await touch('touchStart', [{ x: 100, y: 700 }]); await touch('touchEnd', []);
say('a thumb still down does not restart it', await mode() === 'over');
await p.waitForTimeout(1200); await p.screenshot({ path: `${OUT}/suntouch-over.png` });
await touch('touchStart', [{ x: 200, y: 700 }]); await touch('touchEnd', []); await p.waitForTimeout(200);
say('the next tap goes again, from the start', await mode() === 'race' && await p.evaluate(() => __pw.sun.leg === 0 && __pw.sun.deg > 9));
// into the hub, and on
await p.evaluate(() => { const g = __pw, h = g.sun.hub; g.debug.tp(h.x, h.z + 40); });
await p.waitForFunction(() => __pw.state.mode === 'over', null, { timeout: 8000 }).catch(() => {});
say('the hub ends the leg', await p.evaluate(() => document.querySelector('#msg b')?.textContent === 'HUB REACHED'));
await p.waitForTimeout(1200); await p.screenshot({ path: `${OUT}/suntouch-hub.png` });
await touch('touchStart', [{ x: 200, y: 700 }]); await touch('touchEnd', []); await p.waitForTimeout(400);
const n = await p.evaluate(() => ({ leg: __pw.sun.leg, z: Math.round(__pw.player.pos.z), hub: Math.round(__pw.sun.hub.z), deg: +__pw.sun.deg.toFixed(1), hull: __pw.player.damage }));
say('leg two starts at the hub, sun four degrees down', n.leg === 1 && n.z < -4300 && n.deg < 6.5 && n.hub < n.z, JSON.stringify(n));
if (errors.length) { bad++; console.log('PAGE ERRORS', errors); }
await close(); process.exit(bad ? 1 : 0);
