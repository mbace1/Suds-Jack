// THE CAMERA (TURF 2.0). It has two seats and it chooses between them:
//
//   close  on whoever you are playing, a person about a hand tall on a tablet
//   wide   everybody in the fight, for reading the rivals' plans
//
// and it goes wide by itself when the plan in your hand would be answered by
// somebody outside the close picture: the promise is that you see every
// consequence first, and a camera must not break it.
//
// The board is one canvas moved by one CSS transform, so a camera move costs
// the compositor and never a repaint. There is no second animation loop.
import { TILE_W, TILE_H, SPRITE_H, toScreen } from './render.js?v=36';

const MOVE_MS = 340, DRAG_SLOP = 10;
const NEAR = 1.22;          // how much closer the close seat is than the wide one
const NEAR_FLOOR = 1.95;    // a phone cannot show everybody AND be readable
// One drawn pixel is half a board unit, and it should cover a whole number of
// the screen's own. A small screen cannot afford steps that big, so below 2 it
// takes finer ones.
const DPR = Math.max(1, Math.round((typeof devicePixelRatio === 'number' && devicePixelRatio) || 1));
const stepAt = z => (z >= 2.6 ? Math.min(1, 2 / DPR) : 1 / DPR / 2);
const snap = z => Math.round(z / stepAt(z)) * stepAt(z);

/**
 * @param insets () => ({top,right,bottom,left}) how much of the stage the
 *   screen furniture covers, in CSS pixels; the camera composes in the rest.
 */
export function createCamera({ stage, canvas, behind = null, layout, insets, onView, onZoom, near = 1 }) {
  let imp = { x: 0, y: 0, scale: 1 }, z = 2, x = layout.width / 2, y = layout.height / 2, seat = 'wide';
  let userNear = near, still = null;
  for (const el of [canvas, behind]) if (el) { el.style.width = `${layout.width}px`; el.style.height = `${layout.height}px`; }

  // The part of the stage nothing is lying on.
  function free() {
    const i = insets(), w = stage.clientWidth, h = stage.clientHeight;
    return { x: i.left, y: i.top, w: Math.max(80, w - i.left - i.right), h: Math.max(80, h - i.top - i.bottom) };
  }
  const fitOf = (box, f) => Math.min(f.w / box.w, f.h / box.h);
  function clamp() {
    const f = free(), hw = f.w / 2 / z, hh = f.h / 2 / z, pad = 10;
    const hold = (v, half, len) => (len + pad * 2 <= half * 2 ? len / 2 : Math.min(len + pad - half, Math.max(half - pad, v)));
    x = hold(x, hw, layout.width); y = hold(y, hh, layout.height);
    cover();
  }
  // A place is a picture, so its edge never shows while there is picture to show instead.
  function cover() {
    if (!layout.place) return;
    const f = free(), one = (v, at, half, whole, len) => {
      const lo = (at + half) / z, hi = len - (whole - at - half) / z;   // nearest the middle may sit to either end
      return lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v));
    };
    x = one(x, f.x, f.w / 2, stage.clientWidth, layout.width); y = one(y, f.y, f.h / 2, stage.clientHeight, layout.height);
  }
  function apply(animate) {
    clearTimeout(still);
    canvas.style.transition = animate && !imp.x && !imp.y && imp.scale === 1 ? `transform ${MOVE_MS}ms cubic-bezier(.2,.75,.25,1)` : 'none';
    const f = free(), s = z * imp.scale;
    // A push grows about the point that was hit, not the middle of the board.
    const at = imp.scale !== 1 && imp.at, push = imp.scale - 1;
    const cx = x + (at ? (imp.at.x - x) * push / imp.scale : 0), cy = y + (at ? (imp.at.y - y) * push / imp.scale : 0);
    const tx = f.x + f.w / 2 - cx * s + imp.x * z, ty = f.y + f.h / 2 - cy * s + imp.y * z;
    const px = v => (imp.x || imp.y || imp.scale !== 1 ? v.toFixed(2) : Math.round(v));
    canvas.style.transform = `translate(${px(tx)}px, ${px(ty)}px) scale(${+s.toFixed(4)})`;
    if (behind) { behind.style.transition = canvas.style.transition; behind.style.transform = canvas.style.transform; }
    onView && onView();
    if (animate) still = setTimeout(() => onView && onView(), MOVE_MS + 30);
  }
  function setImpact(next) {
    const changed = next.x !== imp.x || next.y !== imp.y || next.scale !== imp.scale;
    imp = next; if (changed) apply(false);
  }

  // Tiles to a box in board units: heads and plates above, feet and tile below.
  function boxOf(tiles) {
    const ps = tiles.map(t => toScreen(layout, t.x, t.y));
    const x0 = Math.min(...ps.map(p => p.x)) - TILE_W * 0.6, x1 = Math.max(...ps.map(p => p.x)) + TILE_W * 0.6;
    const y0 = Math.min(...ps.map(p => p.y)) - SPRITE_H - 16, y1 = Math.max(...ps.map(p => p.y)) + TILE_H * 0.7;
    return { w: x1 - x0, h: y1 - y0, x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
  }
  let everyone = null;
  // A place is a picture of somewhere: never so close that it stops being one.
  const most = units => (layout.place ? Math.max(1.6, free().w / units) : Infinity);
  const wideZ = () => { const fit = Math.min(everyone ? fitOf(boxOf(everyone), free()) : 2, most(400)); const s = Math.floor(fit / stepAt(fit) + 0.02) * stepAt(fit); return s >= 0.75 ? s : Math.max(0.5, fit); };
  const nearZ = () => Math.max(snap(Math.max(wideZ() * NEAR, NEAR_FLOOR) * userNear), wideZ());

  /** Everybody in the fight, and whatever it is about. */
  function wide(tiles, animate = true) {
    everyone = tiles; seat = 'wide'; z = wideZ();
    const b = boxOf(tiles); x = b.x; y = b.y; hold(b); cover(); apply(animate);
  }
  // Clamping to the block may not push somebody out of a picture framed for them.
  function hold(b) {
    clamp(); const f = free(), hw = f.w / 2 / z, hh = f.h / 2 / z;
    x = Math.min(b.x - b.w / 2 + hw, Math.max(b.x + b.w / 2 - hw, x));
    y = Math.min(b.y - b.h / 2 + hh, Math.max(b.y + b.h / 2 - hh, y));
  }
  /** Close on these tiles, or wide when they do not fit close. */
  function close(tiles, animate = true) {
    const b = boxOf(tiles), n = nearZ();
    if (tiles.length > 1 && fitOf(b, free()) < n - 0.01) { if (everyone) wide(everyone, animate); return false; }
    seat = 'close'; z = n;
    // Lean toward the middle of the block, so somebody at its edge is not
    // shown against a screenful of empty sky.
    x = b.x + (layout.width / 2 - b.x) * 0.34; y = b.y + (layout.height / 2 - b.y) * 0.2;
    hold({ ...b, w: b.w + 40, h: b.h + 30 }); cover(); apply(animate); return true;
  }
  /** Only as much as it takes to keep this tile in the picture. */
  function keep(tile, animate = true) {
    const p = toScreen(layout, tile.x, tile.y), f = free(), mx = Math.min(f.w * 0.3, 150) / z, my = Math.min(f.h * 0.3, 130) / z;
    const hw = f.w / 2 / z - mx, hh = f.h / 2 / z - my, ox = x, oy = y;
    x = Math.min(p.x + hw, Math.max(p.x - hw, x)); y = Math.min(p.y + hh, Math.max(p.y - hh, y)); clamp();
    if (Math.abs(ox - x) + Math.abs(oy - y) > 0.5) apply(animate);
  }
  function pan(dx, dy) { x += dx / z; y += dy / z; clamp(); apply(false); }
  function zoomBy(m) {
    if (seat === 'close' || m > 1) {
      if (seat !== 'close') { seat = 'close'; z = nearZ(); apply(true); return; }
      const n = Math.min(1.7, Math.max(0.75, userNear * m));
      if (m < 1 && nearZ() <= wideZ() + 0.01) { if (everyone) wide(everyone); return; }
      userNear = n; z = nearZ(); clamp(); apply(true); onZoom && onZoom(userNear);
    }
  }

  // ── dragging, pinching, the wheel ────────────────────────────────
  const pointers = new Map();
  let start = null, panned = false, pinch = 0;
  const spread = () => { const [a, b] = [...pointers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  const on = (type, fn, opts) => { stage.addEventListener(type, fn, opts); offs.push(() => stage.removeEventListener(type, fn, opts)); };
  const offs = [];
  on('pointerdown', e => {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) { start = { x: e.clientX, y: e.clientY, bx: x, by: y }; panned = false; }
    if (pointers.size === 2) { pinch = spread(); panned = true; }
  }, true);
  on('pointermove', e => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const d = spread(); if (Math.abs(d / pinch - 1) < 0.12) return;
      zoomBy(d / pinch); pinch = d; return;
    }
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    if (!panned && Math.hypot(dx, dy) < DRAG_SLOP) return;
    panned = true; x = start.bx - dx / z; y = start.by - dy / z; clamp(); apply(false);
  }, true);
  const up = e => { pointers.delete(e.pointerId); };
  on('pointerup', up, true); on('pointercancel', up, true); on('pointerleave', up, true);
  on('wheel', e => { e.preventDefault(); zoomBy(e.deltaY < 0 ? 1.12 : 1 / 1.12); }, { passive: false });

  return {
    setImpact, wide, close, keep, pan,
    seat: () => seat, scale: () => z,
    refit: () => { if (seat === 'wide' && everyone) wide(everyone, false); else { z = nearZ(); clamp(); apply(false); } },
    // A stage point from a board point, and back.
    toStage(bx, by) { const f = free(); return { x: f.x + f.w / 2 + (bx - x) * z, y: f.y + f.h / 2 + (by - y) * z }; },
    toBoard(cx, cy) { const r = stage.getBoundingClientRect(), f = free(); return { px: x + (cx - r.left - f.x - f.w / 2) / z, py: y + (cy - r.top - f.y - f.h / 2) / z }; },
    free,
    consumedDrag: () => panned, clearDrag: () => { panned = false; },
    destroy() { clearTimeout(still); offs.forEach(f => f()); },
  };
}
