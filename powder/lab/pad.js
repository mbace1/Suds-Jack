// The DualSense is the controller this is built for, on an iPad held sideways.
// Everything can be done from it: the menus, the machine, the view, the pause.
//
//   left stick   lean and steer         R2  power, by how far you pull
//   right stick  look round             L2  slow down; with a turn, a slash
//   cross or R1  boost                  triangle  cockpit or outside
//   right stick back still leans you back into the boost, forward presses the nose
//   options      pause                  L1  look behind you
//
// An iPad's browser gives a page the sticks and how far each trigger is pulled.
// It gives no rumble and no trigger resistance, so nothing may depend on them:
// rumble() is extra, for the browsers that have it.
import { InputManager } from '../js/input.js?v=11';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const B = { cross: 0, circle: 1, square: 2, triangle: 3, l1: 4, r1: 5, l2: 6, r2: 7, create: 8, options: 9, up: 12, down: 13, left: 14, right: 15 };
/** The four faces, drawn: no controller font has them. */
const FACE = { cross: '<path d="M6 6l8 8M14 6l-8 8"/>', circle: '<circle cx="10" cy="10" r="4.6"/>', square: '<path d="M5.8 5.8h8.4v8.4H5.8z"/>', triangle: '<path d="M10 5l5 8.6H5z"/>' }, LETTER = { cross: 'A', circle: 'B', square: 'X', triangle: 'Y', l1: 'LB', r1: 'RB', l2: 'LT', r2: 'RT', options: 'Menu' };

export class Controls extends InputManager {
  constructor() { super(); this.last = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys'; this.sony = true; this.was = {}; this.wait = false; this.say = {}; this.rumbleT = 0; this.onLast = null; this.back = 0;
    addEventListener('keydown', () => this.use('keys')); addEventListener('touchstart', () => this.use('touch'), { passive: true }); }
  use(k) { if (this.last !== k) { this.last = k; this.onLast?.(k); } }
  /** Whatever is held now does nothing until it is let go: the press that closed a menu is not the first boost. */
  drain() { this.wait = true; }
  pollGamepad() {
    let gp = null; for (const q of navigator.getGamepads?.() || []) if (q?.connected && (!gp || (q.mapping === 'standard' && gp.mapping !== 'standard'))) gp = q;
    const P = this._pad, had = this.gamepad; this.gp = gp; this.gamepad = !!gp;
    if (!gp) { P.steer = P.throttle = P.pan = P.lean = 0; P.brake = false; this.back = 0; this.was = {}; if (had) this.say.lost?.(); return; }
    this.sony = !/xbox|xinput|045e/i.test(gp.id);
    const v = i => gp.buttons[i]?.value || 0, on = i => !!gp.buttons[i]?.pressed, now = {};
    for (const k in B) now[k] = on(B[k]);
    // round, so a diagonal starts as soon as a straight push does
    const stick = (a, b, dz) => { const x = gp.axes[a] || 0, y = gp.axes[b] || 0, m = Math.hypot(x, y); if (m < dz) return [0, 0]; const k = Math.min(1, (m - dz) / (0.96 - dz)) / m; return [x * k, y * k]; };
    const [lx, ly] = stick(0, 1, 0.09), [rx, ry] = stick(2, 3, 0.14);
    if (Math.hypot(lx, ly) > 0.2 || Math.hypot(rx, ry) > 0.2 || Object.values(now).some(Boolean) || v(B.r2) > 0.1) this.use('pad');
    if (this.wait && !now.cross && !now.r1) this.wait = false;
    // the middle of the stick is for small corrections at speed, the rim for a full lean
    P.steer = Math.sign(lx) * Math.pow(Math.abs(lx), 1.45);
    P.throttle = clamp((v(B.r2) - 0.04) / 0.86, 0, 1); P.brake = v(B.l2) > 0.25;
    P.pan = Math.abs(rx) > Math.abs(ry) * 0.6 ? rx : 0; this.back = now.l1 ? 1 : 0;
    const lean = Math.abs(ry) > Math.abs(rx) ? ry : 0; P.lean = !this.wait && (now.cross || now.r1) ? 1 : Math.abs(lean) > 0.3 ? lean : 0;
    // menus: the pad's own arrows, or the stick, once per push
    const dir = now.left || lx < -0.6 ? 'left' : now.right || lx > 0.6 ? 'right' : now.up || ly < -0.6 ? 'up' : now.down || ly > 0.6 ? 'down' : '';
    const edge = k => now[k] && !this.was[k];
    if (this.menu?.()) { if (dir && dir !== this.was.dir) this.say.move?.(dir); if (edge('cross')) this.say.yes?.(); else if (edge('circle')) this.say.no?.(); else if (edge('options')) this.say.pause?.(); }
    else { if (edge('options')) this.say.pause?.(); if (edge('triangle')) this.onCam?.(); }
    this.was = { ...now, dir };
  }
  /** An answer in the hands, where the browser allows it. low: the machine. high: the snow. */
  rumble(low, high, ms, now = performance.now()) {
    const a = this.last === 'pad' && this.gp?.vibrationActuator; if (!a?.playEffect || low + high < 0.03) return;
    if (now < this.rumbleT && low + high < this.rumbleK) return; this.rumbleT = now + ms * 0.8; this.rumbleK = low + high;
    try { a.playEffect('dual-rumble', { duration: ms, strongMagnitude: clamp(low, 0, 1), weakMagnitude: clamp(high, 0, 1) })?.catch?.(() => {}); } catch { /* it has none */ }
  }
  /** A button's face, for a sentence. */
  face(k) { if (!this.sony) return `<kbd>${LETTER[k] || k}</kbd>`; return FACE[k] ? `<svg class="face" viewBox="0 0 20 20" role="img" aria-label="${k}"><circle class="ring" cx="10" cy="10" r="9"/>${FACE[k]}</svg>` : `<kbd>${k === 'options' ? 'Options' : k.toUpperCase()}</kbd>`; }
}

/** The button nearest in that direction, the way a console menu moves. */
export function step(from, dir, all) {
  const c = e => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }; const [x, y] = c(from), h = dir === 'left' || dir === 'right', s = dir === 'left' || dir === 'up' ? -1 : 1;
  let best = null, d = 1e9; for (const e of all) { if (e === from) continue; const [u, w] = c(e), a = (h ? u - x : w - y) * s, b = Math.abs(h ? w - y : u - x); if (a < 4 || (h && b > 20)) continue; const q = a + b * (h ? 3 : 0.4); if (q < d) { d = q; best = e; } } return best;
}
