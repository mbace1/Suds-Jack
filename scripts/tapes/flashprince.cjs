// FLASH PRINCE on the big screen: a leap in the jungle, a gunfight in the rain,
// a leap over the spikes and up by the fingertips.
//
// The man is driven with the real keys. Each shot opens a room through
// window.__fp, stands him before the moment, and the picture is cropped in on
// him so he reads at cover size.

const only = process.env.SHOT && process.env.SHOT.split(',');

const open = (o) => async (p) => {
  for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyX', 'ShiftLeft']) await p.up(k);
  await p.eval((o) => {
    let a = 7; Math.random = () => (a = (a * 48271) % 2147483647) / 2147483647;
    const s = __fp.stage, h = s.hero;
    s.defeated.clear(); s.enterRoom(o.room);
    h.reset(o.x, o.y ?? 176); h.health = 3; h.go('stand'); h.face = o.face ?? 1;
    s.lootFlash = s.routeHint = s.hint = s.combatHint = 0;
    const c = document.getElementById('screen');
    c.style.transformOrigin = '0 0';
    window.__crop = (z, x, y) => { const hw = 160 / z, hh = 96 / z; x = Math.max(hw * 1.067, Math.min(320 - hw * 1.067, x)); y = Math.max(hh, Math.min(192 - hh, y)); c.style.transform = ''; const r = c.getBoundingClientRect(), u = Math.min(r.width / 320, r.height / 192), ox = r.left + (r.width - 320 * u) / 2, oy = r.top + (r.height - 192 * u) / 2;
      const w = innerWidth / 2 - (ox - r.left + x * u) * z, v = innerHeight / 2 - (oy - r.top + y * u) * z; c.style.transform = `translate(${w - r.left}px, ${v - r.top}px) scale(${z})`; };
  }, o);
  await p.run(o.settle ?? 100);
  for (const k of o.go || []) await p.down(k);
  await p.run(o.lead ?? 0);
  if (o.shot) { await p.up('KeyE'); await p.press('KeyX', 67); await p.run(500); }
};
// keys by frame; the crop eases from a to b
const go = (n, map, a, b = a) => async (p, i) => {
  for (const k of map[i] || []) await (k[0] === '+' ? p.down(k.slice(1)) : p.up(k.slice(1)));
  const u = i / (n - 1), e = u * u * (3 - 2 * u);
  await p.eval((c) => __crop(...c), a.map((v, k) => v + (b[k] - v) * e));
};

const R = 'ArrowRight', L = 'ArrowLeft', U = 'ArrowUp', X = 'KeyX';
const shots = [
  // the leap falls short; he catches the lip and pulls himself up
  { frames: 48, setup: open({ room: 3, x: 20, y: 128, go: [R], lead: 720 }), frame: go(48, { 0: ['+' + U], 3: ['-' + U], 24: ['-' + R], 25: ['+' + U], 32: ['-' + U] }, [2, 90, 100], [2, 150, 128]) },
  // the keeper of the garden: its spore taken on the shield, and a shot back
  { frames: 50, setup: open({ room: 18, x: 116, go: ['KeyE'], lead: 600, shot: true }), frame: go(50, { 9: ['+ShiftLeft'], 35: ['-ShiftLeft'], 38: ['+' + X], 40: ['-' + X] }, [1.9, 165, 140]) },
  // box to box in the rain, under the wheel
  { frames: 29, setup: open({ room: 14, x: 50, y: 144, go: [R], lead: 480 }), frame: go(29, { 0: ['+' + U], 4: ['-' + U] }, [1.5, 110, 106], [1.5, 160, 106]) },
  // over the teeth
  { frames: 30, setup: open({ room: 12, x: 60, y: 128, go: [R], lead: 600 }), frame: go(30, { 0: ['+' + U], 4: ['-' + U] }, [1.62, 115, 122], [1.62, 165, 122]) },
];

module.exports = {
  async ready(p) { await p.page.waitForFunction(() => window.__fp, null, { timeout: 60000 }); await p.page.waitForTimeout(2000); },
  async start(p) { await p.eval(() => { const s = __fp.stage; s.hero.character = 'conrad'; s.mode = 'free'; s.chrome = () => {}; }); },
  shots: only ? only.map((i) => shots[i]) : shots,
  still: 87,
};
