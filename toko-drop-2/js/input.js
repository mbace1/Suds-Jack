// input.js — touch, keys + mouse, and pad, reduced to one frame of input,
// as 1.x read them (js/input.js at v268; docs/port-1x/player-controls.md
// §6, §8.1, §10-§13).
//
// Touch is 1.x's twin-stick: a touch on the left half of the screen is a
// floating move stick (analog, no deadzone, full at 60 px), a touch on the
// right half a floating aim stick that aims and fires past 15 px. How the
// aim stick dashes is OPTIONS' DASH BY (`dashBy`): LIFT, 1.x's (and since v124
// the default again, owner 2026-11-09: "The dash needs to be better, more like
// in v. 1.x"), dashes on every let-go of it, a tap included — 1.x's own dash,
// where you walk; FLICK (v18-v123's, owner 2026-10-23) dashes only on a flick
// of it, as long and as fast as the flick (js/flick.js reads it, hero.js
// dashPlan prices it). The system cancelling the touch is no dash in either.
// A second finger on a side already held is ignored; the
// side is decided where the thumb lands. The top-centre strip is the pause
// button.
// Keys: WASD / arrows move (normalised), Space dashes when it is RELEASED (1.x
// since its first prototype), Esc pauses. 1.x paused on Esc's keyup
// (input.js:48); here it is the keydown, because the pause menu (ui.js)
// takes Esc on keydown to resume and a keyup pause would then pause the run
// again on the same press. P is a second pause key, 2.0's own. The mouse
// aims where it points and fires while any button is held. Pad: the left
// stick moves and the right stick aims and fires past a radial deadzone (the
// raw values beyond it, as 1.x), A / RB / RT dash, Start pauses.
//
// The three are MERGED the way 1.x merged them (input.js:170-208), not
// switched: a pad stick that is pushed wins, then a touch stick that is held,
// then the keys and the mouse. `source` is what the HUD reads (which hint,
// whether to draw the sticks); each frame's `out.source` says which device
// the aim came from, so main.js knows when to cast the mouse ray.
//
// Output is in SCREEN terms (x right, y down); main.js turns it into the
// world, because only it knows where the camera is. `dash` is false, true
// (a button: 1.x's own dash) or a flick's gesture { kind: 'flick', sL, sV,
// dirX, dirY }, its direction in screen axes too.
import { TUNING } from './tuning.js?v=189';
import { analyseTouch } from './flick.js?v=189';

const I = TUNING.input;
// the standard Gamepad mapping, bound as 1.x bound it (input.js:135-150)
const PAD_DASH = [0, 5, 7];        // A / Cross, RB / R1, RT / R2, one edge for the three
const PAD_PAUSE = 9;               // Start / Options
const PAD_UP = 12, PAD_DOWN = 13, PAD_LEFT = 14, PAD_RIGHT = 15;   // the d-pad, in the standard mapping

export class Input {
  // v171: has this device a touch screen (the thumb sticks' settings are for one), and what it starts on
  static hasTouch() { return typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0; }
  static startsOn() { return !Input.hasTouch() && typeof matchMedia === 'function' && matchMedia('(pointer: fine)').matches ? 'keys' : 'touch'; }
  constructor(target) {
    this.left = { active: false, id: null, ox: 0, oy: 0, dx: 0, dy: 0, hist: [], wander: 0 };
    this.right = { active: false, id: null, ox: 0, oy: 0, dx: 0, dy: 0, hist: [], wander: 0 };
    this.lastGesture = null;     // the aim stick's last let-go as flick.js read it (the ?fps readout, the tests)
    this.dashBy = 'lift';        // v124: 'lift' (1.x: every let-go of the aim stick dashes) or 'flick' (main.js sets it from OPTIONS)
    this.resetCounts();
    this.keys = new Set();
    this.mouse = { x: 0, y: 0, down: false, seen: false };
    this.pad = { mx: 0, my: 0, ax: 0, ay: 0 };
    // v171: what is in the player's hands before they have touched anything. A device with no touch screen and a
    // mouse starts on the keys (it started on 'touch' everywhere, so a desktop's title, itch.io's included, said
    // "LEFT THUMB MOVES" until the first key or mouse move, and only then on its next redraw). A touch, a key, the
    // mouse or a pad still moves it, as before
    this.source = Input.startsOn();
    // v86 (OPTIONS): the stick's size and the dead zones, and LEFT-HANDED, which
    // swaps the halves — a touch on the left half aims, one on the right moves
    this.stickRadius = I.stickRadius; this.aimDead = I.aimDeadzone; this.padDead = I.padDeadzone; this.swap = false;
    this.follow = I.follow;   // v156: the sticks' centres follow the thumb (main.js sets it from ?dev's STICK FOLLOW)
    this._dash = false;          // edges, consumed by read()
    this._pause = false;
    this._space = false;         // Space went down during play, so its release is a dash
    this._padDash = false;       // last poll's buttons, for the edges
    this._padPause = false;
    this.enabled = false;        // menus have the screen until play starts
    this._live = false;          // enabled at the last read too: the press that started the run is not a dash
    try { this.haptics = localStorage.getItem('toko2.haptics') !== '0'; } catch { this.haptics = true; }   // opt-out (haptics.js:13)

    const opt = { passive: false };
    const ui = (e) => e.target?.closest?.('button, .menu, #pausebtn');
    target.addEventListener('touchstart', (e) => { if (ui(e)) return; e.preventDefault(); this._touch(e, 'start'); }, opt);
    target.addEventListener('touchmove', (e) => { if (ui(e)) return; e.preventDefault(); this._touch(e, 'move'); }, opt);
    target.addEventListener('touchend', (e) => { if (ui(e)) return; e.preventDefault(); this._touch(e, 'end'); }, opt);
    target.addEventListener('touchcancel', (e) => { if (ui(e)) return; e.preventDefault(); this._touch(e, 'cancel'); }, opt);

    // v169: the keys the game plays with never scroll the page it is framed in. On itch.io the game is a frame on
    // a longer page, and a run steered with the arrow keys scrolled that page 40 px a press (only Space was kept
    // back; a menu keeps its own arrows, ui.js). Page Up/Down, Home and End scroll it too, so in a run they do
    // nothing; in a menu they stay the browser's, as a player may be reading the page under the frame
    const OURS = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']), PAGE = new Set(['PageUp', 'PageDown', 'Home', 'End']);
    addEventListener('keydown', (e) => {
      if (OURS.has(e.code) || (this.enabled && PAGE.has(e.code))) e.preventDefault();
      if (e.code === 'Space') { if (!e.repeat && this.enabled) this._space = true; }
      if (e.repeat) return;
      this.keys.add(e.code); this.source = 'keys';
      // in a menu the menu has Esc (ui.js); here it only pauses a run in play
      if ((e.code === 'Escape' || e.code === 'KeyP') && this.enabled) this._pause = true;
    });
    addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      if (e.code === 'Space' && this._space) { this._space = false; this._dash = true; }   // 1.x input.js:46
    });
    // let go of everything when the page loses focus or is hidden (a phone
    // switching apps hides the page; 1.x reset on neither: trap T11)
    addEventListener('blur', () => this.reset());
    addEventListener('visibilitychange', () => { if (typeof document !== 'undefined' && document.hidden) this.reset(); });
    // a tap anywhere, a menu button included, is the touch scheme; and a
    // phone follows every tap with mouse events of its own, which would turn
    // the hints to WASD and the mouse (v50: the title said "WASD MOVES" on a
    // phone), so a mouse event this soon after a touch is not a mouse
    this._touchT = -1e9;
    addEventListener('touchstart', () => { this.source = 'touch'; this._touchT = performance.now(); }, { capture: true, passive: true });
    const fromTouch = (e) => e.sourceCapabilities?.firesTouchEvents || performance.now() - this._touchT < 1200;
    target.addEventListener('mousemove', (e) => { if (fromTouch(e)) return; this.mouse.x = e.clientX; this.mouse.y = e.clientY; this.mouse.seen = true; this.source = 'keys'; });
    // any button fires (1.x input.js:51-52)
    target.addEventListener('mousedown', (e) => { if (ui(e) || fromTouch(e)) return; this.mouse.down = true; this.mouse.seen = true; this.source = 'keys'; });
    addEventListener('mouseup', () => { this.mouse.down = false; });
    // v169: and in a run the wheel does not scroll the page the game is framed in (a mouse that aims and fires is
    // a finger's width from its wheel). In a menu the wheel is the browser's: it scrolls a long panel, then the page
    addEventListener('wheel', (e) => { if (this.enabled) e.preventDefault(); }, { passive: false });
    target.addEventListener('contextmenu', (e) => { if (this.enabled) e.preventDefault(); });   // the right button is a trigger in play
  }

  // the aim stick's let-gos since the run began, as flick.js read them, for the
  // play record (v63): a NEAR flick was fast somewhere in its stroke and did
  // not dash (it slowed before the lift, or was short) — the flicks a thumb
  // meant and the reader did not take
  resetCounts() { this.letGos = { flick: 0, near: 0, release: 0, tap: 0 }; }

  _release(s) { s.active = false; s.id = null; s.dx = 0; s.dy = 0; s.hist = []; s.wander = 0; }

  // keys, buttons and sticks let go of; a stick let go of this way is no dash
  reset() {
    this.keys.clear(); this.mouse.down = false; this._space = false;
    this._dash = false; this._pause = false;   // v125: an edge not yet read goes with the rest (it was safe only because read() runs every frame)
    this._release(this.left); this._release(this.right);
  }

  _touch(e, kind) {
    this.source = 'touch';
    for (const t of e.changedTouches) {
      if (kind === 'start') {
        if (!this.enabled) continue;
        // the pause strip is mapped to no stick, so its finger never moves one (trap T5)
        if (t.clientY < I.pauseStripHeight && Math.abs(t.clientX - innerWidth / 2) < I.pauseStripHalfWidth) { this._pause = true; continue; }
        const s = (t.clientX < innerWidth / 2) !== this.swap ? this.left : this.right;
        if (s.active) continue;
        Object.assign(s, { active: true, id: t.identifier, ox: t.clientX, oy: t.clientY, dx: 0, dy: 0, hist: [{ x: t.clientX, y: t.clientY, t: e.timeStamp }], wander: 0 });
      } else {
        const s = this.left.id === t.identifier ? this.left : this.right.id === t.identifier ? this.right : null;
        if (!s) continue;
        if (kind === 'move') {
          s.dx = t.clientX - s.ox; s.dy = t.clientY - s.oy;
          // v156: FOLLOW (TUNING.input.follow): past its limit the stick's centre is dragged along behind the thumb.
          // `left` is always the move stick (a LEFT-HANDED swap only changes which half of the screen it starts on)
          if (this.follow) {
            const d = Math.hypot(s.dx, s.dy), lim = s === this.left ? this.stickRadius : Math.max(this.aimDead + 1, I.followAim);
            if (d > lim) { const k = 1 - lim / d; s.ox += s.dx * k; s.oy += s.dy * k; s.dx = t.clientX - s.ox; s.dy = t.clientY - s.oy; }
          }
          s.wander = Math.max(s.wander, Math.hypot(s.dx, s.dy));
          s.hist.push({ x: t.clientX, y: t.clientY, t: e.timeStamp });
          // the touchdown and the last 2 × strokeMs are all a flick can need
          while (s.hist.length > 3 && s.hist[1].t < e.timeStamp - 2 * I.flick.strokeMs) s.hist.splice(1, 1);
        } else {
          if (s === this.right && kind === 'end') this._letGo(s, t, e.timeStamp);
          this._release(s);
        }
      }
    }
  }

  // the aim stick let go. LIFT (1.x, input.js:106): every let-go is 1.x's own dash, where you walk. FLICK: a flick
  // dashes, as far and as fast as it was flicked; anything else is the thumb coming off the glass. The gesture is
  // read either way, for the play record
  _letGo(s, t, stamp) {
    const F = I.flick;
    s.hist.push({ x: t.clientX, y: t.clientY, t: stamp });
    const g = analyseTouch(s.hist, F, this.stickRadius);
    g.wander = Math.max(g.wander, s.wander);
    g.lenPx = g.L * this.stickRadius; g.pxPerMs = (g.V * this.stickRadius) / 1000;   // for the ?fps readout, in the units a thumb knows
    if (g.kind === 'tap' && s.wander > F.tapPx) g.kind = 'release';
    this.lastGesture = g;
    this.letGos[g.kind === 'release' && g.V >= F.peakFloor ? 'near' : g.kind]++;
    if (this.dashBy === 'lift') this._dash = true;
    else if (g.kind === 'flick' || (g.kind === 'tap' && F.tap)) this._dash = g.kind === 'flick' ? g : true;
  }

  // One frame of input. `heroScreen` is where the hero is on screen (a
  // fallback mouse aim, before main.js casts its ray); the result is in
  // screen axes, x right, y down.
  read(heroScreen) {
    const out = { mx: 0, my: 0, ax: 0, ay: 0, aim: false, fire: false, dash: false, pause: false, source: this.source };
    const live = this.enabled && this._live;
    this._live = this.enabled;
    this._pollPad();
    const P = this.pad, R = this.stickRadius, L = this.left, Rt = this.right;

    // move: the pad's stick, else the touch stick, else the keys (input.js:170-191)
    if (P.mx || P.my) {
      const l = Math.hypot(P.mx, P.my), k = l > 1 ? 1 / l : 1;
      out.mx = P.mx * k; out.my = P.my * k;
    } else if (L.active) {
      const l = Math.hypot(L.dx, L.dy), k = l > R ? R / l : 1;
      out.mx = (L.dx * k) / R; out.my = (L.dy * k) / R;
    } else {
      const k = this.keys;
      const x = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
      const y = (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) - (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0);
      const l = Math.hypot(x, y);
      if (l > 0) { out.mx = x / l; out.my = y / l; }
    }

    // aim, which is also the trigger: the pad's stick, else the touch stick,
    // else the mouse while a button is held (input.js:197-208, main.js:9228-9237)
    if (P.ax || P.ay) {
      const l = Math.hypot(P.ax, P.ay);
      out.ax = P.ax / l; out.ay = P.ay / l; out.aim = out.fire = true; out.source = 'pad';
    } else if (Rt.active) {
      const l = Math.hypot(Rt.dx, Rt.dy);
      if (l >= this.aimDead) { out.ax = Rt.dx / l; out.ay = Rt.dy / l; out.aim = out.fire = true; }
      out.source = 'touch';
    } else if (this.mouse.seen) {
      out.source = 'keys';
      out.fire = this.mouse.down;
      if (heroScreen) {
        const dx = this.mouse.x - heroScreen.x, dy = this.mouse.y - heroScreen.y, d = Math.hypot(dx, dy);
        if (d > 0) { out.ax = dx / d; out.ay = dy / d; out.aim = true; }
      }
    }

    out.dash = live && this._dash; out.pause = live && this._pause;
    this._dash = false; this._pause = false;
    if (!this.enabled) { out.mx = out.my = 0; out.aim = out.fire = false; }
    return out;
  }

  // The pad is polled (the Gamepad API has no events for sticks), once a
  // frame (1.x pollGamepad, input.js:121-156): a stick inside the radial
  // deadzone is still, past it the RAW values (no rescale from the edge, so
  // the slowest walk is a fifth of full speed); the three dash buttons are
  // one edge, so holding one and pressing another is not a second dash.
  _pollPad() {
    const P = this.pad;
    P.mx = P.my = P.ax = P.ay = 0;
    const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
    let p = null;
    for (const x of pads) if (x && x.connected) { p = x; break; }
    if (!p) { this._padDash = this._padPause = false; return; }
    const dz = this.padDead;
    const lx = p.axes[0] || 0, ly = p.axes[1] || 0, rx = p.axes[2] || 0, ry = p.axes[3] || 0;
    if (Math.hypot(lx, ly) > dz) { P.mx = lx; P.my = ly; }
    if (Math.hypot(rx, ry) > dz) { P.ax = rx; P.ay = ry; }
    const btn = (i) => !!p.buttons[i]?.pressed;
    // v182: the d-pad walks too, at full speed in its eight directions, when the left stick is at rest (a pad
    // with no sticks, a fight stick wired as one, a hand that would rather): it only moved the menus
    if (!P.mx && !P.my) {
      const dx = (btn(PAD_RIGHT) ? 1 : 0) - (btn(PAD_LEFT) ? 1 : 0), dy = (btn(PAD_DOWN) ? 1 : 0) - (btn(PAD_UP) ? 1 : 0);
      if (dx || dy) { const n = Math.hypot(dx, dy); P.mx = dx / n; P.my = dy / n; }
    }
    const dash = PAD_DASH.some(btn), pause = btn(PAD_PAUSE);
    if (dash && !this._padDash) this._dash = true;
    if (pause && !this._padPause) this._pause = true;
    this._padDash = dash; this._padPause = pause;
    if (P.mx || P.my || P.ax || P.ay || dash || pause) this.source = 'pad';
  }

  // 1.x's buzz (haptics.js; Android Chrome only, a silent no-op elsewhere),
  // for main.js to hand the sim's events to: a short one for a hit, a
  // shaped one for the last.
  feel(e) {
    if (!this.haptics) return;
    const hit = e.type === 'hurt' && e.lives > 0, over = e.type === 'over';
    if (!hit && !over) return;
    // v181: a pad in the hands rumbles for the same two moments (a phone's buzz reaches no pad, and a pad-only
    // player never got one: see below)
    if (this.source === 'pad') { const R = TUNING.heroLook.rumble; if (R.on) this.rumble(over ? R.death : R.hit); return; }
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
    // Chrome refuses (and logs) a buzz before the page has had a tap or a
    // click; a pad press is not one, so a pad-only player never gets here
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    const V = TUNING.heroLook.haptics;
    navigator.vibrate(over ? V.death : V.hit);
  }
  // v181: the first connected pad that can rumble, or null (Gamepad.vibrationActuator: Chrome, Edge, Safari)
  static rumblePad() {
    const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of pads) if (p && p.connected && typeof p.vibrationActuator?.playEffect === 'function') return p;
    return null;
  }
  // a rumble [ms, strong 0–1, weak 0–1]; a pad that cannot, or a page not in front, is left alone
  rumble([ms, strong, weak]) {
    const p = Input.rumblePad();
    if (!p) return false;
    try { Promise.resolve(p.vibrationActuator.playEffect('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: strong, weakMagnitude: weak })).catch(() => {}); } catch { return false; }
    return true;
  }
}
