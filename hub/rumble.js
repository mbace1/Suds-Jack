// What a game feels like in the hands. One small mixer every cabinet shares.
//
//   import { rumble } from '../../hub/rumble.js?v=1';
//   rumble.follow(sfx, { hit: 'hit', land: v => ['thud', v / 20] });   // feel what you hear
//   rumble.bed(strong, weak);      // every frame: engine, snow, a coin on a rail
//   rumble.button(muteButton);     // RUMBLE ON/OFF beside the sound button
//
// The two motors are not two volumes of one thing. `strong` is the slow heavy
// one in the left grip, `weak` the fast fine one in the right. On a DualSense
// both are voice coils: they follow a pulse of 20 ms and a level of 0.05, so a
// tick can be a tick and a landing can fade. An older pad has spinning weights
// that do not start below a tenth, so those get a floor and no very short hits.
//
// The browser plays ONE effect at a time and a new one replaces it, so nothing
// here calls it directly: voices are summed on a 40 ms clock and one effect
// goes out. It runs only while there is something to feel, only while a pad is
// what is being played with, and it is on until somebody turns it off.

const KEY = 'arcadeRumble', TICK = 40;
let on = true; try { on = localStorage.getItem(KEY) !== 'off'; } catch { /* kept nowhere */ }

// [after ms, strong, weak, for ms, shape]. `hit` falls away, `flat` holds, `up` grows, `swell` does both
export const FEELS = {
  tick:   [[0, 0, .22, 22, 'flat']],
  tap:    [[0, .06, .4, 34, 'flat']],
  click:  [[0, .12, .55, 24, 'flat'], [60, 0, .25, 22, 'flat']],
  soft:   [[0, .22, .1, 90, 'hit']],
  thud:   [[0, .6, .22, 130, 'hit']],
  hit:    [[0, .7, .7, 60, 'flat'], [60, .45, .25, 130, 'hit']],
  heavy:  [[0, 1, .8, 90, 'flat'], [90, .75, .3, 330, 'hit']],
  hurt:   [[0, .95, .6, 110, 'flat'], [170, .6, .15, 240, 'hit']],
  clash:  [[0, .4, 1, 45, 'flat'], [45, .1, .6, 190, 'hit']],
  swish:  [[0, 0, .3, 110, 'swell']],
  lift:   [[0, .1, .35, 120, 'up']],
  coin:   [[0, 0, .5, 26, 'flat'], [70, 0, .7, 36, 'flat']],
  good:   [[0, .1, .4, 40, 'flat'], [90, .15, .6, 40, 'flat'], [180, .25, .85, 90, 'hit']],
  win:    [[0, .2, .5, 50, 'flat'], [110, .3, .65, 50, 'flat'], [220, .4, .8, 50, 'flat'], [340, .8, 1, 420, 'hit']],
  lose:   [[0, .8, .3, 200, 'hit'], [240, .55, .15, 220, 'hit'], [500, .35, 0, 380, 'hit']],
  heart:  [[0, .4, 0, 70, 'hit'], [170, .28, 0, 90, 'hit']],
  rise:   [[0, .5, .6, 420, 'up'], [420, .9, 1, 220, 'hit']],
  rattle: [[0, .4, .5, 40, 'flat'], [70, .3, .6, 40, 'flat'], [140, .45, .4, 40, 'flat'], [210, .25, .5, 40, 'flat']],
  rails:  [[0, .3, .1, 60, 'hit'], [90, .22, .05, 60, 'hit'], [520, .3, .1, 60, 'hit'], [610, .22, .05, 60, 'hit']],
};
const SHAPE = { flat: () => 1, hit: k => (1 - k) * (1 - k), up: k => k * k, swell: k => Math.sin(k * Math.PI) };

let voices = [], bedS = 0, bedW = 0, bedAt = -1e9, timer = 0, sent = 0, sentS = 0, sentW = 0;
let padAt = -1e9, handAt = -1e9, seen = false, fine = false, wasTouchpad = false;
const heard = new Map(), buttons = [];
const now = () => performance.now();
const pads = () => { try { return [...(navigator.getGamepads?.() || [])].filter(p => p && p.connected); } catch { return []; } };
const DUALSENSE = /dualsense|054c.*0(ce6|df2)|wireless controller/i;

// which pad is in somebody's hands: the last one with anything pressed or pushed
let held = null;
function look() {
  const list = pads(); let touchpad = false;
  for (const p of list) {
    if (p.buttons.some(b => b.pressed) || p.axes.slice(0, 4).some(a => Math.abs(a) > .35)) { padAt = now(); held = p.index; }
    if (p.buttons[17]?.pressed) touchpad = true;
  }
  if (list.length) for (const b of buttons) if (b.when) { let w = true; try { w = !!b.when(); } catch { /* not up yet */ } if (w !== b.shown) { b.shown = w; paint(); } }
  if (list.length && !seen) { seen = true; paint(); } else if (!list.length && seen) { seen = false; paint(); }
  // the touchpad's click is the off switch wherever the button is on screen
  if (touchpad && !wasTouchpad && buttons.some(b => b.el.offsetParent !== null || b.el.getClientRects().length)) setOn(!on);
  wasTouchpad = touchpad;
  return list.find(p => p.index === held) || null;
}
const inHand = () => padAt > handAt;
const live = typeof window !== 'undefined' && typeof document !== 'undefined';     // a game's rules are tested in bare Node
if (live) for (const type of ['keydown', 'pointerdown', 'touchstart']) addEventListener(type, e => { if (e.isTrusted) handAt = now(); }, { capture: true, passive: true });
if (live && navigator.getGamepads) setInterval(look, 60);

function send(p, s, w, ms) {
  const act = p.vibrationActuator; if (!act?.playEffect) return;
  try { act.playEffect('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: s, weakMagnitude: w })?.catch?.(() => {}); } catch { /* this one cannot */ }
}
function step() {
  timer = 0;
  const t = now(), p = pads().find(q => q.index === held);
  if (!on || !p || document.hidden || !inHand()) { voices = []; if (sentS || sentW) quiet(); return; }
  fine = DUALSENSE.test(p.id);
  let s = 0, w = 0, left = 0;
  if (t - bedAt < 160) { s = bedS; w = bedW; left = TICK; }
  voices = voices.filter(v => t < v.end);
  for (const v of voices) {
    if (t < v.at - 4) { left = Math.max(left, 1); continue; }
    const k = Math.min(1, Math.max(0, (t - v.at) / v.ms)), g = SHAPE[v.shape](k);
    s = Math.max(s, v.s * g) + Math.min(s, v.s * g) * .35; w = Math.max(w, v.w * g) + Math.min(w, v.w * g) * .35;
    left = Math.max(left, v.end - t);
  }
  const lift = x => (x < .02 ? 0 : fine ? Math.min(1, x) : Math.min(1, .12 + x * .88));
  s = lift(s); w = lift(w);
  // one long enough to reach the next tick; the last one only as long as it lasts
  if (s || w) { send(p, s, w, Math.max(fine ? 16 : 45, Math.min(TICK * 2.2, left > TICK ? TICK * 2.2 : left))); sent = t; }
  else if (sentS || sentW) quiet();
  sentS = s; sentW = w;
  if (voices.length || t - bedAt < 160) timer = setTimeout(step, TICK);
}
function quiet() { sentS = sentW = 0; const p = pads().find(q => q.index === held); try { p?.vibrationActuator?.reset?.()?.catch?.(() => {}); } catch { /* it stops by itself */ } }
const wake = soon => { if (!on || document.hidden || !inHand()) return; if (soon && now() - sent > 12) { clearTimeout(timer); step(); } else if (!timer) timer = setTimeout(step, TICK); };

/** a named feel or a list of pulses; `k` scales it (0..1.4) */
function play(what, k = 1) {
  if (!live || !on || !(k > .03)) return;
  if (!inHand()) look(); if (!inHand()) return;
  const t = now(), list = typeof what === 'string' ? FEELS[what] : what; if (!list) return;
  if (typeof what === 'string') { if (t - (heard.get(what) ?? -1e9) < 45) return; heard.set(what, t); }
  k = Math.min(1.4, k);
  for (const [after, s, w, ms, shape = 'hit'] of list) voices.push({ at: t + after, s: s * k, w: w * k, ms, end: t + after + ms, shape });
  if (voices.length > 24) voices.splice(0, voices.length - 24);
  wake(true);
}
/** the ground under everything: call it every frame, stop calling and it stops */
function bed(s, w) { if (!live) return; bedS = s || 0; bedW = w || 0; if (bedS > .015 || bedW > .015) { bedAt = now(); wake(false); } }

/** feel what you hear: every named method of a sound kit also plays its feel */
function follow(kit, map) {
  for (const name of Object.keys(map)) {
    const real = kit?.[name]; if (typeof real !== 'function') { console.warn('[rumble] no such sound:', name); continue; }
    kit[name] = function (...a) {
      try { const m = map[name], v = typeof m === 'function' ? m(...a) : m; if (Array.isArray(v) && typeof v[0] === 'string') play(v[0], v[1]); else if (v) play(v); } catch { /* never the reason a game stops */ }
      return real.apply(this, a);
    };
  }
  return kit;
}

const WORDS = { en: ['rumble on', 'rumble off', 'touchpad'], fi: ['tärinä päällä', 'tärinä pois', 'kosketuslevy'], ja: ['振動 オン', '振動 オフ', 'タッチパッド'] };
function paint() {
  const w = WORDS[(document.documentElement.lang || 'en').slice(0, 2)] || WORDS.en;
  const ds = pads().some(p => DUALSENSE.test(p.id));
  for (const { el, icon, shown } of buttons) {
    el.style.display = seen && shown ? '' : 'none';
    el.textContent = icon ? (on ? '≋' : '×') : w[on ? 0 : 1];
    el.setAttribute('aria-label', w[on ? 0 : 1]); el.setAttribute('aria-pressed', String(on));
    el.title = w[on ? 0 : 1] + (ds ? ` (${w[2]})` : '');
  }
}
function setOn(v) {
  on = !!v; try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* kept nowhere */ }
  if (on) { padAt = Math.max(padAt, handAt + 1); if (held === null) held = pads()[0]?.index ?? null; play('good'); } else { voices = []; bedAt = -1e9; quiet(); }
  paint();
}
/** RUMBLE ON/OFF next to `by` (the sound button) and dressed like it. There only while a pad
 *  is connected, and only while `when()` says so if it is given. */
function button(by, { icon = false, id = 'rumble', css = '', before = false, when = null } = {}) {
  if (!live || !by) return null;
  const el = document.createElement('button'); el.type = 'button'; el.id = id; el.className = by.className || ''; if (css) el.style.cssText = css;
  let last = 0;
  const press = e => { e.preventDefault(); e.stopPropagation(); if (now() - last < 350) return; last = now(); setOn(!on); };
  // pointerup and touchend, not click alone: many of these games cancel the touch that would have made one
  for (const type of ['pointerup', 'touchend', 'click']) el.addEventListener(type, press);
  for (const type of ['pointerdown', 'touchstart']) el.addEventListener(type, e => e.stopPropagation(), { passive: true });
  el.addEventListener('keydown', e => { if (e.code === 'Enter' || e.code === 'Space') press(e); });
  by[before ? 'before' : 'after'](el);
  buttons.push({ el, icon, when, shown: !when }); look(); paint();
  return el;
}
if (live) new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

export const rumble = { play, bed, follow, button, setOn, isOn: () => on, FEELS };
globalThis.__rumble = rumble;
