// history/reel.js — HISTORY OF TWIN-STICK (v198; owner, 24-25 Dec 2026: "the games are real and this is an interactive
// homage reel", "a short mode and a demo for td2 0"). Thirteen real games from 1982 to 2017, each played by the droplet in
// that game's own look with one thing of 2.0's in it, and then 2.0 itself.
//
// It plays itself, twelve seconds a year, opening on the good part. Take hold and you are playing, right there, to the end
// of that stop; six quiet seconds and it plays on. After 2017 the screen is handed to the game itself (main.js showDemo),
// which plays on behind a line that says so until anything is pressed. A hit ends nothing, there is no grade and no best,
// and nothing here reads or writes a save.
//
// main.js loads this file when the title's row is pressed, never before. `open(o)` puts the reel over the game (which is
// not drawn meanwhile) and gives { close, song, debug }; `o` is what it needs from the game, named where it is read.
import { GEL_SRC } from './gels.js?v=198';
import { TEXT } from './text.js?v=198';
import {
  R, rng, setR, STOPS, CAM, CALM, setCalm, cache, cv, C2, clamp, hyp, tick, setG, g, world, box, word, soundOn, setSound, setWave, setAudio, setAtlas,
} from './core.js?v=198';
import './y1982.js?v=198';
import './y1985.js?v=198';
import './y1986.js?v=198';
import './y1990.js?v=198';
import './y1995.js?v=198';
import './y1998.js?v=198';
import './y2003.js?v=198';
import './y2005.js?v=198';
import './y2007.js?v=198';
import './y2011.js?v=198';
import './y2012.js?v=198';
import './y2016.js?v=198';
import './y2017.js?v=198';

const CLIP = 12;        // seconds a year is watched for
const IDLE = 6;         // quiet seconds before it plays itself again
const CARD = 1.7;       // seconds of the year's card
const DT = 1 / 60;
// where each year opens when it is watched: the seconds its bot has already played, so the first thing seen is the good part
const OPEN = { 1982: 1.5, 1985: 0.4, 1986: 17, 1990: 12.2, 1995: 5.5, 1998: 4.5, 2003: 12.8, 2005: 8, 2007: 3.5, 2011: 36, 2012: 2.4, 2016: 7.5, 2017: 1.7 };
// the game's own songs under it, one a year (tuning/music.js), at the level a fight has
const SONG = { 1982: 'grid', 1985: 'sewer', 1986: 'driveway', 1990: 'boiler', 1995: 'cistern', 1998: 'ice', 2003: 'river', 2005: 'core', 2007: 'grid', 2011: 'sewer', 2012: 'boiler', 2016: 'deep', 2017: 'core' };
const END = STOPS.length;   // past the last homage: the card of 2026, then the game
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

let sheet = null;   // the gels' picture, decoded once a page
const gels = () => (sheet ??= (async () => { const im = new Image(); im.src = GEL_SRC; await im.decode(); setAtlas(im); })());

export async function open(o) {
  await gels();
  const T = TEXT[o.lang] ?? TEXT.en, calm = !!o.calm;
  setCalm(calm);
  let raf = 0, last = 0, acc = 0, gone = false;
  let at = 0, S = null, s = null;           // the stop on screen and its state
  let mine = false, quiet = 0, seen = 0;    // is a person playing, for how long nothing was pressed, how long it was watched
  let card = 0, old = null, warm = null;    // the year's card (1 to 0), the picture it wipes over, the next stop being played ahead
  let source = o.source ?? 'keys';
  // the stage's own units: 16:9, as a screen is — or, on a phone held upright, the shape of the original's own picture,
  // so that an old 4:3 board (and 1986's, which stood on its end) fills the width it is given
  let W = 960, H = 540;

  // ── the page ───────────────────────────────────────────────────
  const root = el('div'); root.id = 'reel'; root.setAttribute('role', 'group'); root.setAttribute('aria-label', 'HISTORY OF TWIN-STICK');
  const press = (cls, txt, label, fn) => {
    const b = el('button', cls, txt); b.type = 'button'; if (label) b.setAttribute('aria-label', label);
    b.addEventListener('click', (e) => { e.stopPropagation(); b.blur(); o.ui?.(cls === 'back' ? 'back' : 'pick'); fn(); });
    return b;
  };
  const canvas = el('canvas'), out = canvas.getContext('2d'), view = el('div', 'view');
  const year = el('b', 'year'), title = el('b', 'title'), rule = el('span', 'rule'), adds = el('span', 'adds'), how = el('span', 'how');
  const prev = press('prev', '‹', T.prev, () => skip(-1)), next = press('next', '›', T.next, () => skip(1));
  const back = press('back', T.back, null, () => o.onBack());
  const turn = press('turn', T.take, null, () => (mine ? release() : grab()));
  const act = el('button', 'act'); act.type = 'button';
  const nav = el('div', 'nav'), say = el('div', 'say'), pads = el('div', 'pads');
  const nubs = [el('i', 'nub'), el('i', 'nub')];
  nav.append(prev, year, next); say.append(title, rule, adds, how); say.setAttribute('aria-live', 'polite'); view.append(canvas);
  root.append(nav, back, view, say, turn, act, pads, ...nubs);
  document.body.append(root);

  const word1 = () => (source === 'touch' ? `"${T.act[S.year] ?? ''}"` : source === 'pad' ? 'A' : T.space);
  let told = '';
  function label() {
    const key = [at, mine, source, card > 0].join();
    if (key === told) return; told = key;
    const real = at >= END, [r, a] = real ? ['', ''] : T[S.year];
    root.classList.toggle('mine', mine);
    root.dataset.source = source;
    year.textContent = real ? '2026' : S.year;
    title.textContent = real ? 'TOKO DROP 2.0' : S.after;
    rule.textContent = real ? T.real : r.replace('{act}', word1());
    adds.textContent = real ? '' : T.adds + a;
    how.textContent = real ? '' : T.how[source] ?? T.how.keys;
    turn.textContent = mine ? T.watch : T.take;
    turn.hidden = real; prev.disabled = at === 0; next.disabled = real;
    act.textContent = T.act[S?.year] ?? ''; act.hidden = real || !mine || !T.act[S.year];
  }
  // the picture's own size: what the screen shows of it, no more than 1280 wide (960 on glass: a phone draws it by hand)
  function size() {
    const tall = innerHeight > innerWidth, v = tall && at < END ? S?.view : null;
    W = v ? Math.round(H * v[0] / v[1]) : 960;
    view.style.height = tall ? `${Math.round(Math.min((innerWidth - 20) * H / W, innerHeight * 0.56))}px` : '';
    const r = view.getBoundingClientRect(), w = Math.min(r.width, r.height * W / H) || W;
    const cap = matchMedia('(pointer: coarse)').matches ? 960 : 1280, px = Math.round(clamp(w * (devicePixelRatio || 1), 480, cap) / 16) * 16;
    const py = Math.round(px * H / W);
    if (canvas.width !== px || canvas.height !== py) { canvas.width = px; canvas.height = py; }
    canvas.style.width = `${Math.floor(w)}px`; canvas.style.height = `${Math.floor(w * H / W)}px`;
  }

  // ── the stops ──────────────────────────────────────────────────
  const one = (stop, st, I) => { tick(st, DT, stop.grav); stop.step(st, DT, I); st.b = st.b.filter((b) => !b.dead); st.eb = st.eb.filter((b) => !b.dead); };
  const bot = (stop, st) => ({ act: false, ...stop.bot(st) });
  // the next year is played ahead a few milliseconds a frame, on dice of its own, silent, so its card lifts on the good part
  function prep(i) {
    warm = null;
    if (i >= END) return;
    const r0 = R; setR(rng(500 + i));
    warm = { i, s: STOPS[i].make(), n: Math.round(OPEN[STOPS[i].year] * 60) }; warm.R = R;
    setR(r0);
  }
  function cook(ms) {
    if (!warm || warm.n <= 0) return;
    const r0 = R, on = soundOn, cx = CAM.x, cy = CAM.y, t0 = performance.now();
    setR(warm.R); setSound(false);
    try {
      while (warm.n > 0 && performance.now() - t0 < ms) { one(STOPS[warm.i], warm.s, bot(STOPS[warm.i], warm.s)); warm.n = warm.s.over ? 0 : warm.n - 1; }
    } finally { warm.R = R; setR(r0); setSound(on); CAM.x = cx; CAM.y = cy; }
  }
  // go to a year. `ahead`: from where it was played ahead to; without it (a year asked for) from its first second
  function go(i, ahead = false) {
    old = null;
    if (S) { old = cv(canvas.width, canvas.height); C2(old).drawImage(canvas, 0, 0); }
    card = 1; at = i; seen = 0; quiet = 0; tapped = false;
    if (i >= END) { S = s = null; mine = false; warm = null; label(); size(); return; }
    S = STOPS[i]; CAM.x = CAM.y = 0; setWave(S.wave ?? 'sine');
    if (ahead && warm?.i === i) { cook(1e4); s = warm.s; setR(warm.R); if (s.over) s = S.make(); } else s = S.make();
    prep(i + 1); label(); size();
  }
  function skip(d) { const i = clamp(at + d, 0, END); if (i !== at) go(i); }
  function grab() { if (mine || at >= END) return false; mine = true; quiet = 0; label(); return true; }
  function release() { if (!mine) return; mine = false; seen = 0; label(); }
  function step(I) {
    if (card > 0) { card -= DT / CARD; if (card <= 0) { old = null; if (at >= END) { o.onReal(); return; } label(); } return; }
    if (!S) return;
    if (!mine && (seen += DT) > CLIP) { go(at + 1, true); return; }
    if (mine) { quiet = I.mx || I.my || I.fire || I.act ? 0 : quiet + DT; if (quiet > IDLE) release(); }
    one(S, s, mine ? I : bot(S, s));
    if (calm) s.shake = 0;
    if (s.over || s.t > S.secs) go(at + 1, !mine);
  }

  // ── drawing: a stop in its original's own pixels, laid on the stage ─
  const bufs = new Map();
  const buffer = (w, h) => { const k = `${w}x${h}`; if (!bufs.has(k)) bufs.set(k, cv(w, h)); return bufs.get(k); };
  const size0 = () => S.view ?? [W, H];
  const fit = () => { const [w, h] = size0(), k = Math.min(W / w, H / h); return { k, x: (W - w * k) / 2, y: (H - h * k) / 2, w: w * k, h: h * k }; };
  function draw() {
    const w = canvas.width, h = canvas.height, z = w / W;
    out.setTransform(1, 0, 0, 1, 0, 0); out.globalAlpha = 1; out.fillStyle = '#000'; out.fillRect(0, 0, w, h);
    if (S) {
      const F = fit(), n = S.hd === true ? 1 : S.hd, b = n ? buffer(Math.round(F.w * z * n), Math.round(F.h * z * n)) : buffer(...size0());
      CAM.x = CAM.y = 0; setG(C2(b), b.width / size0()[0]);
      g.imageSmoothingEnabled = !!n; world(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      S.draw(s);
      const q = calm ? 0 : s.shake * F.k * z * 0.5, jx = (Math.random() - 0.5) * q, jy = (Math.random() - 0.5) * q;
      out.imageSmoothingEnabled = !!n; out.save(); out.beginPath(); out.rect(F.x * z, F.y * z, F.w * z, F.h * z); out.clip();
      out.drawImage(b, F.x * z + jx, F.y * z + jy, F.w * z, F.h * z); out.restore();
    }
    setG(out, z); CAM.x = CAM.y = 0; world();
    if (W === 960) S?.bezel?.();   // what stood round the original's screen, where there is room for it
    if (card > 0) drawCard(w, h);
  }
  // the year, large, and the real game's name; the picture before it is wiped away under it (REDUCE MOTION: a cut)
  function drawCard(w, h) {
    const x = calm ? 0 : (1 - card) ** 1.6 * W, real = at >= END;
    if (calm || !old) box(x, 0, W - x, H, '#000');
    else { out.save(); out.beginPath(); out.rect(x, 0, W - x, H); out.clip(); out.setTransform(1, 0, 0, 1, 0, 0); out.drawImage(old, 0, 0, w, h); out.restore(); box(x, 0, W - x, H, 'rgba(0,0,0,.72)'); }
    if (!calm) box(x - 4, 0, 8, H, '#fff');
    const name = real ? 'TOKO DROP 2.0' : S.after.toUpperCase(), q = Math.min(1, W / 620), n = Math.min(42 * q, W * 0.94 / (name.length * 0.68)), small = W < 960 ? 26 : 20;
    word(real ? '2026' : String(S.year), W / 2, H / 2 - 38 * q, 170 * q, '#fff');
    word(name, W / 2, H / 2 + 76 * q, n, '#fff');
    word(real ? T.real : T.homage + S.name, W / 2, H / 2 + 76 * q + 24 + small, Math.min(small, W * 0.94 / ((T.homage + S?.name).length * 0.66)), '#ffde3b');
  }

  // ── hands: keys and mouse, two thumbs, a pad. As in the game: LEFT-HANDED swaps the thumbs, and its dead zones hold ─
  const keys = new Set(), mouse = { x: 0, y: 0, down: false, seen: false }, thumbs = new Map(), I0 = o.input ?? {};
  const radius = I0.stickRadius ?? 60, dead = I0.aimDead ?? 15, padDead = I0.padDead ?? 0.2;
  let tapped = false, tap = null, padWas = null;
  const by = (k) => { if (source !== k) { source = k; label(); } };
  const spot = (e) => { const r = canvas.getBoundingClientRect(); mouse.x = (e.clientX - r.left) / r.width * W; mouse.y = (e.clientY - r.top) / r.height * H; mouse.seen = true; };
  const WALK = ['KeyW', 'KeyA', 'KeyS', 'KeyD'], ARROWS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
  const on = [];
  const listen = (t, k, f, opt) => { t.addEventListener(k, f, opt); on.push(() => t.removeEventListener(k, f, opt)); };
  listen(window, 'keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Escape') { e.preventDefault(); if (!e.repeat) { o.ui?.('back'); o.onBack(); } return; }
    const button = e.target instanceof HTMLButtonElement;   // Tab's focus is on a button: Enter and Space are its own
    if (e.code === 'Space' || ARROWS.includes(e.code)) { if (!(button && e.code === 'Space')) e.preventDefault(); }
    by('keys');
    if (!mine) {
      if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { if (!e.repeat) skip(e.code === 'ArrowLeft' ? -1 : 1); return; }
      if (e.repeat || !(WALK.includes(e.code) || (!button && (e.code === 'Space' || e.code === 'Enter'))) || !grab()) return;
      if (!WALK.includes(e.code)) return;
    } else if (e.code === 'Space' && !e.repeat && !button) tapped = true;
    keys.add(e.code);
  });
  listen(window, 'keyup', (e) => keys.delete(e.code));
  const letGo = () => { keys.clear(); thumbs.clear(); mouse.down = false; nubs.forEach((n) => n.classList.remove('on')); };
  listen(window, 'blur', letGo);
  listen(root, 'contextmenu', (e) => e.preventDefault());
  listen(root, 'pointerdown', (e) => {
    o.wake?.();
    if (e.target.closest('button') || at >= END) return;
    if (e.pointerType === 'mouse') { by('keys'); spot(e); if (!mine) grab(); mouse.down = true; e.preventDefault(); return; }
    by('touch');
    if (!mine) { tap = { id: e.pointerId, x: e.clientX, y: e.clientY }; return; }
    hold(e);
  });
  function hold(e) {
    const left = e.clientX < innerWidth / 2, side = left !== !!I0.swap ? 'move' : 'aim';
    if ([...thumbs.values()].some((q) => q.side === side)) return;   // a second finger on a side already held is nothing
    thumbs.set(e.pointerId, { side, ox: e.clientX, oy: e.clientY, x: 0, y: 0 });
    try { root.setPointerCapture(e.pointerId); } catch { /* the finger is gone already */ }
    nub(e.pointerId);
  }
  function nub(id) {
    const q = thumbs.get(id); if (!q) return;
    const n = nubs[q.side === 'move' ? 0 : 1], l = Math.max(1, hyp(q.x, q.y) / radius);
    n.style.transform = `translate(${q.ox}px, ${q.oy}px)`; n.style.setProperty('--x', `${q.x / l}px`); n.style.setProperty('--y', `${q.y / l}px`); n.classList.add('on');
  }
  listen(root, 'pointermove', (e) => {
    if (e.pointerType === 'mouse') { spot(e); return; }
    const q = thumbs.get(e.pointerId); if (!q) return;
    q.x = e.clientX - q.ox; q.y = e.clientY - q.oy; nub(e.pointerId);
  });
  for (const k of ['pointerup', 'pointercancel']) listen(root, k, (e) => {
    if (e.pointerType === 'mouse') { mouse.down = false; return; }
    if (tap?.id === e.pointerId) { if (k === 'pointerup' && hyp(e.clientX - tap.x, e.clientY - tap.y) < 14) grab(); tap = null; }
    const q = thumbs.get(e.pointerId); if (q) { nubs[q.side === 'move' ? 0 : 1].classList.remove('on'); thumbs.delete(e.pointerId); }
  });
  listen(act, 'pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (mine) { tapped = true; quiet = 0; } });
  listen(act, 'click', (e) => { if (e.detail === 0 && mine) tapped = true; });   // from the keys (Tab, Enter): no pointer went down
  listen(window, 'resize', () => { size(); });

  const padNow = () => [...(navigator.getGamepads?.() ?? [])].find((p) => p && p.connected) ?? null;
  // the pad: B or Start is BACK, the d-pad's sides a year on or back, a stick or A takes hold. A button held as the reel
  // opened is not a press in it
  function pollPad() {
    const p = padNow(); if (!p) { padWas = null; return null; }
    const now = p.buttons.map((b) => b.pressed), was = padWas ?? now, edge = (i) => now[i] && !was[i];
    padWas = now;
    const [a = 0, b = 0, c = 0, d = 0] = p.axes, moved = hyp(a, b) > 0.4 || hyp(c, d) > 0.4;
    if (moved || now.some(Boolean)) by('pad');
    if (edge(1) || edge(9)) { o.ui?.('back'); o.onBack(); return null; }
    if (edge(14)) skip(-1); else if (edge(15)) skip(1);
    if (!mine) { if (moved || edge(0)) grab(); } else if (edge(0) || edge(5) || edge(7)) tapped = true;
    return p;
  }
  function hand(p) {
    const I = { mx: 0, my: 0, ax: 0, ay: 0, fire: false, act: tapped }, k = (c) => (keys.has(c) ? 1 : 0); tapped = false;
    I.mx = k('KeyD') - k('KeyA'); I.my = k('KeyS') - k('KeyW');
    I.ax = k('ArrowRight') - k('ArrowLeft'); I.ay = k('ArrowDown') - k('ArrowUp'); I.fire = !!(I.ax || I.ay);
    if (!I.fire && mouse.seen && source === 'keys') {
      const F = fit(), c = S.eye?.(s) ?? { x: 0, y: 0 }, x = (mouse.x - F.x) / F.k, y = (mouse.y - F.y) / F.k, q = S.unproject ? S.unproject(s, x, y) : { x: x + c.x, y: y + c.y };
      I.ax = q.x - s.h.x; I.ay = q.y - s.h.y; I.fire = mouse.down;
    }
    for (const q of thumbs.values()) {
      if (q.side === 'move') { I.mx = clamp(q.x / radius, -1, 1); I.my = clamp(q.y / radius, -1, 1); quiet = 0; } else if (hyp(q.x, q.y) > dead) { I.ax = q.x; I.ay = q.y; I.fire = true; }
    }
    if (p) {
      const [a = 0, b = 0, c = 0, d = 0] = p.axes;
      if (hyp(a, b) > padDead) { I.mx = a; I.my = b; }
      if (hyp(c, d) > padDead) { I.ax = c; I.ay = d; I.fire = true; }
    }
    if (!I.ax && !I.ay) { I.ax = s.h.fx; I.ay = s.h.fy; }
    return I;
  }

  // ── the loop. `debug.hold` stops it, for a test that steps by hand ─
  const debug = {
    hold: false, step(n = 1, I = null) { for (let i = 0; i < n && !gone; i++) step(I ?? { mx: 0, my: 0, ax: 1, ay: 0, fire: false, act: false }); }, draw, go, grab, release, skip, cook, STOPS,
    get at() { return at; }, get mine() { return mine; }, get card() { return card; }, get state() { return s; }, get warm() { return warm; }, get end() { return END; },
  };
  let wired = false;
  function frame(t) {
    if (gone) return;
    raf = requestAnimationFrame(frame);
    if (debug.hold) return;
    const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t;
    if (!wired) { const a = o.audio?.(); if (a) { setAudio(a.ctx, a.out); setSound(true); wired = true; } }
    if (document.hidden) return;
    const p = pollPad(); if (gone) return;
    acc += dt;
    const I = mine && s ? hand(p) : null;
    while (acc >= DT && !gone) { step(I ?? { mx: 0, my: 0, ax: 1, ay: 0, fire: false, act: false }); if (I) I.act = false; acc -= DT; }
    if (gone) return;
    draw();
    cook(3);
  }
  function close() {
    if (gone) return; gone = true;
    cancelAnimationFrame(raf); for (const f of on) f();
    setSound(false); setAudio(null, null);
    cache.clear(); bufs.clear(); warm = old = null;   // the pictures it drew for itself: a phone wants the room back
    root.remove();
  }
  go(0); size();
  raf = requestAnimationFrame((t) => { last = t; frame(t); });
  return { close, get song() { return S && at < END ? SONG[S.year] : null; }, debug, text: T };
}
