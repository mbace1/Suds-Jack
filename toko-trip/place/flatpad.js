// A controller on an ordinary screen: left stick walks, right stick looks,
// ✕ / A touches what the dot in the middle is on, △ / Y opens the cards,
// ○ / B goes back to the seat. In a headset the hands do all of this, and this
// file says nothing there: a browser does not list those among the gamepads.
import { rumble } from '../../hub/rumble.js?v=1';

const DEAD = 0.14;
const ease = v => { const a = Math.abs(v); return a < DEAD ? 0 : Math.sign(v) * Math.pow((a - DEAD) / (1 - DEAD), 1.5); };

export function createFlatPad() {
  const out = { mx: 0, my: 0, lx: 0, ly: 0, touch: false, cards: false, seat: false, live: false };
  // the off switch, quiet in the corner, there only while a controller is
  if (document.body && !document.getElementById('rumble')) rumble.button(document.body.lastElementChild, { css: 'position:fixed;right:max(14px,env(safe-area-inset-right));top:calc(max(12px,env(safe-area-inset-top)) + 58px);z-index:60;min-height:44px;padding:0 16px;border-radius:22px;border:1px solid rgba(255,255,255,.35);background:rgba(8,12,22,.72);color:#fff;font:13px/1 inherit;letter-spacing:.06em;cursor:pointer;opacity:.55;', when: () => !document.hidden });
  const was = {}; let last = -1e9, walked = 0, dot = null;
  return {
    out,
    /** once a frame. `quiet` (a headset is on, a panel is open) reads nothing */
    read(quiet = false) {
      out.mx = out.my = out.lx = out.ly = 0; out.touch = out.cards = out.seat = false;
      const p = quiet ? null : [...(navigator.getGamepads?.() || [])].find(g => g && g.connected && g.mapping === 'standard');
      if (p) {
        out.mx = ease(p.axes[0] || 0); out.my = ease(p.axes[1] || 0); out.lx = ease(p.axes[2] || 0); out.ly = ease(p.axes[3] || 0);
        for (const [name, i] of [['touch', 0], ['seat', 1], ['cards', 3]]) { const d = !!p.buttons[i]?.pressed; out[name] = d && was[name] === false; was[name] = d; }
        if (out.mx || out.my || out.lx || out.ly || out.touch || out.cards) last = performance.now();
        if (out.touch) rumble.play('tap');
      }
      out.live = !!p && performance.now() - last < 6000;
      if (out.live && !dot) { dot = document.createElement('i'); dot.setAttribute('aria-hidden', 'true'); dot.style.cssText = 'position:fixed;left:50%;top:50%;width:6px;height:6px;margin:-3px;border-radius:50%;background:#fff;box-shadow:0 0 0 1.5px rgba(0,0,0,.35);opacity:.75;pointer-events:none;z-index:5'; document.body.append(dot); }
      if (dot) dot.hidden = !out.live, dot.style.display = out.live ? '' : 'none';
      return out;
    },
    /** metres walked with the stick: a soft step in the hands every stride */
    walk(d) { walked += d; if (walked > 0.72) { walked = 0; rumble.play('soft', 0.5); } },
  };
}
