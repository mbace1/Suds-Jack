// A controller in a fight (TURF 2.0), built round a DualSense. hub/pad.js gives
// menus their presses and directions; a fight also wants the sticks as sticks
// and the triggers held, which that reader rounds off.
//
// Buttons by the standard mapping: 0 cross 1 circle 2 square 3 triangle, 4/5
// L1/R1, 6/7 L2/R2, 9 Options, 12-15 the d-pad. Create and Options are held for
// the arcade's own Home (hub/shell.js), so both here answer a SHORT press.
const DEAD = 0.18, FIRST = 330, NEXT = 120, SHORT = 500;
const stick = (a, b) => { const l = Math.hypot(a, b); if (l < DEAD) return [0, 0]; const k = Math.min(1, (l - DEAD) / (1 - DEAD)) / l; return [a * k, b * k]; };

/** @param on {active, press(i), step(dx,dy), left(x,y,dt), leftEnd(), right(x,y,dt), look(held)} */
export function watchBattlePad(on) {
  let raf = 0, last = 0, moving = false, looking = false, armed = false, next = 0, held = '';
  const down = new Map();
  const tick = now => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const pads = navigator.getGamepads ? [...navigator.getGamepads()] : [], p = pads.find(q => q && q.connected);
    if (!p) { if (looking) on.look(looking = false); down.clear(); return; }
    const is = i => { const b = p.buttons[i]; return !!b && (b.pressed || b.value > 0.45); };
    // The press that closed a menu is not the first order of the fight.
    if (!on.active()) { armed = false; if (looking) on.look(looking = false); return; }
    if (!armed) { if (p.buttons.some((b, i) => is(i))) return; armed = true; down.clear(); }
    for (let i = 0; i < p.buttons.length; i++) {
      const d = is(i), at = down.get(i);
      if (d && at === undefined) { down.set(i, now); if (i !== 9 && i !== 6 && i < 12 && i !== 8) on.press(i); }
      else if (!d && at !== undefined) { down.delete(i); if ((i === 9 || i === 8) && now - at < SHORT) on.press(i); }
    }
    if (is(6) !== looking) on.look(looking = is(6));
    const dx = is(14) ? -1 : is(15) ? 1 : 0, dy = is(12) ? -1 : is(13) ? 1 : 0, key = `${dx},${dy}`;
    if (key === '0,0') held = ''; else if (key !== held) { held = key; next = now + FIRST; on.step(dx, dy); } else if (now > next) { next = now + NEXT; on.step(dx, dy); }
    const [lx, ly] = stick(p.axes[0] || 0, p.axes[1] || 0), [rx, ry] = stick(p.axes[2] || 0, p.axes[3] || 0);
    if (lx || ly) { moving = true; on.left(lx, ly, dt); } else if (moving) { moving = false; on.leftEnd(); }
    if (rx || ry) on.right(rx, ry, dt);
  };
  raf = requestAnimationFrame(tick);
  return { stop() { cancelAnimationFrame(raf); } };
}
