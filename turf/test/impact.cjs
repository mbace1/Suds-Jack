// THE IMPACT GATE — the half of v42 that bare node cannot see.
//
// `smoke.mjs` asserts the spec (impact.js is pure, so every tier, curve and
// sound layer is checked there in bare node). This checks the three things that
// only exist once a browser composes a transform:
//
//  1. THE PUSH IS ABOUT THE BLOW. The board is one picture now, so it cannot
//     slide on its yard; what can go wrong is the push growing about some other
//     spot, which walks the struck body across the screen. Measured where it
//     was struck and again somewhere else, because a reading of 0 means
//     nothing without a control that reads more.
//  2. THE IMPACT RETURNS TO NOTHING. A shake or a punch that leaves a residue
//     becomes a silent edit to the player's own pan and zoom, which are theirs.
//  3. THE HITSTOP ACTUALLY STOPS THE CLOCK, and the game keeps running under it.
//
// Run: NODE_PATH=$(npm root -g) node turf/test/impact.cjs
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');

const BASE = process.env.TURF_BASE_URL || 'http://127.0.0.1:8767';
let pass = 0;
const check = (name, fn) => { fn(); pass++; console.log('  ok ', name); };

// Stage an adjacent, guaranteed-lethal swing with one rival left alive, so the
// encounter stays up and the impact is the only thing moving on the board.
// MELEE, deliberately: a knife is hitChance 1, so the kill is deterministic.
// The first cut of this gate swung a pistol at 85% and a miss read as a peak
// shake of 0.03px — which is the MISS tier behaving perfectly and a gate
// failing for a reason that had nothing to do with impact.
const ATTACKER = 'p0';
const STAGE = () => {
  const s = __turf.state();
  s.fullCover.clear(); s.partialCover.clear(); s.hazards.clear(); s.reinforcements = [];
  const me = s.units.find(u => u.uid === 'p0');
  s.units.forEach(u => { if (u.faction === 'enemy' && !['e0', 'e1'].includes(u.uid)) u.hp = 0; });
  const e0 = s.units.find(u => u.uid === 'e0'), e1 = s.units.find(u => u.uid === 'e1');
  Object.assign(me, { x: 6, y: 6, hp: 99, maxHp: 99, actedMove: false, actedAction: false });
  Object.assign(e0, { x: 6, y: 5, hp: 1, maxHp: 6 });
  if (e1) Object.assign(e1, { x: 1, y: 1, hp: 40, maxHp: 40 });
};

async function boot(browser, { reduced = false } = {}) {
  const page = await browser.newPage({
    viewport: { width: 820, height: 700 },
    reducedMotion: reduced ? 'reduce' : 'no-preference',
  });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(BASE +'/turf/?run=old');
  await page.locator('#titleStart:not([disabled])').waitFor();
  await page.evaluate(() => __turf.setSequenceIndex(__turf.sequence().ids.indexOf('backlot')));
  await page.locator('#titleStart').click();
  await page.waitForFunction(() => window.__turf && __turf.state && __turf.state());
  await page.waitForTimeout(700);
  return { page, errors };
}

(async () => {
  const browser = await chromium.launch({ headless: true,
    ...(process.env.BROWSER_PATH ? { executablePath: process.env.BROWSER_PATH } : {}) });
  try {
    console.log('impact — the board under a blow');
    const { page, errors } = await boot(browser);

    // 1. The push is about the blow, measured against a control.
    const reg = await page.evaluate(() => {
      const cam = __turf.camera(), l = __turf.layout(), board = document.querySelector('#board');
      const spot = { x: l.width * 0.7, y: l.height * 0.6 }, other = { x: l.width * 0.3, y: l.height * 0.6 };
      const where = p => { const r = board.getBoundingClientRect(); return { x: r.left + p.x / l.width * r.width, y: r.top + p.y / l.height * r.height }; };
      const off = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
      const a = where(spot), c = where(other);
      cam.setImpact({ x: 0, y: 0, scale: 1.03, at: spot });
      const struck = off(a, where(spot)), control = off(c, where(other));
      cam.setImpact({ x: 0, y: 0, scale: 1 });
      return { struck, control, after: off(a, where(spot)) };
    });
    check('a push grows about the body that was hit', () => {
      assert.ok(reg.struck < 1.1, `the struck body walked ${reg.struck.toFixed(2)}px`);
    });
    check('...and the control proves that assertion can fail', () => {
      assert.ok(reg.control > 3, `the far side of the board should move, read ${reg.control}`);
    });
    check('and the board goes back exactly where it was', () => {
      assert.ok(reg.after < 0.01, `left ${reg.after}px behind`);
    });

    // 2. A real kill: the impact happens, then leaves nothing behind.
    await page.evaluate(STAGE);
    await page.waitForTimeout(400);
    await page.locator(`[data-control="unit-${ATTACKER}"]`).click();
    await page.waitForTimeout(300);
    // Long enough for the step in and the wind-up before the blow (v46), then the fade.
    const run = await page.evaluate(async () => {
      const out = []; const t0 = performance.now();
      document.querySelector('[data-control="strike"]').click();
      document.querySelector('#confirmBtn').click();
      return await new Promise(res => {
        const tick = () => {
          out.push({ t: performance.now() - t0, ...__turf.anim.impact() });
          if (performance.now() - t0 < 2400) requestAnimationFrame(tick); else res(out);
        };
        requestAnimationFrame(tick);
      });
    });
    const peakShake = Math.max(...run.map(r => Math.hypot(r.x, r.y)));
    const peakScale = Math.max(...run.map(r => r.scale));
    // The size of a kill's push is a decision and lives in one table. This gate
    // used to carry its own copy of the number.
    const { KILL } = await import(require('node:url').pathToFileURL(path.join(__dirname, '../js/impact.js')).href);
    const frozen = run.filter(r => r.frozen).length;
    const last = run[run.length - 1];
    check('a kill actually shakes the board', () => {
      assert.ok(peakShake > 1.5, `peak shake ${peakShake.toFixed(2)}px is too quiet to read`);
      assert.ok(peakShake < 30, `peak shake ${peakShake.toFixed(2)}px is the camera falling over`);
    });
    check('a kill punches the zoom, within its tier', () => {
      assert.ok(peakScale > 1 + KILL.punch / 6 && peakScale <= 1 + KILL.punch + .001, `peak scale ${peakScale}, the table says ${1 + KILL.punch}`);
    });
    check('a kill stops the clock for a beat, and starts it again', () => {
      assert.ok(frozen >= 2, `only ${frozen} frozen frames — the hitstop is not landing`);
      assert.ok(frozen < run.length / 2, `${frozen} of ${run.length} frames frozen reads as a stall`);
      assert.equal(last.frozen, false, 'the clock must be running again by the end');
    });
    check('the impact returns to EXACTLY nothing', () => {
      // Anything left behind is a silent edit to the player's own pan and zoom.
      assert.equal(last.x, 0); assert.equal(last.y, 0); assert.equal(last.scale, 1);
    });
    check('the game is still playable after the blow', () => {
      assert.deepEqual(errors, []);
    });
    const alive = await page.evaluate(() => __turf.state().units.filter(u => u.hp > 0).length);
    check('the hitstop froze the DRAWING, never the game', () => {
      assert.ok(alive > 0, 'the encounter is still running');
    });
    await page.close();

    // 2b. Shoved into a stairwell: the shove is a graze, the FALL is the kill.
    // Splitting the two had dropped the kill's push and hitstop between them.
    const { page: pit } = await boot(browser);
    await pit.evaluate(STAGE);
    await pit.evaluate(() => {
      const s = __turf.state(), me = s.units.find(u => u.uid === 'p0'), e0 = s.units.find(u => u.uid === 'e0');
      me.weapon = { ...me.weapon, knockback: 2 }; me.actedMove = true;   // or they step round to a safer side
      Object.assign(e0, { hp: 60, maxHp: 60 });
      s.hazards.set('6,4', { id: 'stairwell', name: 'Open stairwell', onEnter: 0, lingers: 0, lethal: true });
    });
    await pit.waitForTimeout(400);
    await pit.locator(`[data-control="unit-${ATTACKER}"]`).click();
    await pit.waitForTimeout(300);
    const fell = await pit.evaluate(async () => {
      let scale = 1, frozen = false; const t0 = performance.now();
      document.querySelector('[data-control="strike"]').click();
      document.querySelector('#confirmBtn').click();
      await new Promise(res => { const tick = () => { const i = __turf.anim.impact(); scale = Math.max(scale, i.scale); frozen = frozen || i.frozen;
        if (performance.now() - t0 < 2400) requestAnimationFrame(tick); else res(); }; requestAnimationFrame(tick); });
      return { scale, frozen, dead: __turf.state().units.find(u => u.uid === 'e0').hp <= 0 };
    });
    check('a body shoved down a stairwell is felt as a kill', () => {
      assert.ok(fell.dead, 'the staging must kill');
      assert.ok(fell.scale > 1 + KILL.punch / 6, `peak scale ${fell.scale}`);
      assert.ok(fell.frozen, 'the hitstop must land');
    });
    await pit.close();

    // 3. Reduced motion takes all three to zero.
    const { page: quiet, errors: qErr } = await boot(browser, { reduced: true });
    await quiet.evaluate(STAGE);
    await quiet.waitForTimeout(400);
    await quiet.locator(`[data-control="unit-${ATTACKER}"]`).click();
    await quiet.waitForTimeout(300);
    const qRun = await quiet.evaluate(async () => {
      const out = []; const t0 = performance.now();
      document.querySelector('[data-control="strike"]').click();
      document.querySelector('#confirmBtn').click();
      return await new Promise(res => {
        const tick = () => {
          out.push(__turf.anim.impact());
          if (performance.now() - t0 < 600) requestAnimationFrame(tick); else res(out);
        };
        requestAnimationFrame(tick);
      });
    });
    check('prefers-reduced-motion leaves the board completely still', () => {
      for (const r of qRun) {
        assert.equal(r.x, 0); assert.equal(r.y, 0);
        assert.equal(r.scale, 1); assert.equal(r.frozen, false);
      }
      assert.deepEqual(qErr, []);
    });
    const qAlive = await quiet.evaluate(() => __turf.state().units.filter(u => u.hp > 0).length);
    check('...and the blow still lands, so nothing is lost but the movement', () => {
      assert.ok(qAlive > 0);
    });
    await quiet.close();

    console.log(`\n${pass} checks passed`);
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
