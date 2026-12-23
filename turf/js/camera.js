// The camera — zoom, pan, and follow.
//
// WHY THIS EXISTS. Through v24 the board was always fitted whole into the
// stage, which sounds right and is wrong on a phone: a wide grid (backlot is
// 11 tiles across) is width-bound in portrait, so the fit lands at ~1.0-1.3x
// and a 32px tile arrives as a 32px tile. The owner's verdict on that build
// was "things are hard to see", and no amount of trimming SIDE_MARGIN fixes
// it — fitting the whole board and making it legible are simply different
// requests once the screen is narrow enough.
//
// So the board is allowed to be BIGGER than the viewport now, and this owns
// what that costs: somewhere to look, and a way to look elsewhere.
//
// NO SECOND rAF. anim.js owns the only animation loop in this game and that
// rule has already saved this repo from leaked loops more than once. The
// follow here is a CSS transition on `transform` — the browser's own
// compositor does the easing, there is no per-frame work, and a drag simply
// switches the transition off for its duration. A camera that cost a rAF
// while nothing was moving would be a worse camera.

// The smallest a tile is allowed to be on screen, in CSS pixels. 32 (the
// source TILE_W) is what v24 shipped and what got called hard to see; 46
// puts a unit's head and its HP bar comfortably apart at arm's length, and
// is close to the 44px touch floor the rest of this repo builds to.
export const MIN_TILE_W = 46;
// Follow duration. Long enough to read as a camera move rather than a cut,
// short enough that four enemies acting in sequence do not become a wait.
const FOLLOW_MS = 260;
// How far a pointer may travel and still count as a tap. Below this, the
// gesture belongs to input.js (select/move/attack); above it, it was a pan
// and the tap that ends it must be swallowed, or every drag would also
// order a move.
const DRAG_SLOP = 10;

export function createCamera({ stage, canvas, getLayout, getScale, onZoom, onView }) {
  let imp = { x: 0, y: 0, scale: 1 };
  let tx = 0, ty = 0;              // current pan, in CSS pixels
  let dragging = false, panned = false;
  let startX = 0, startY = 0, baseX = 0, baseY = 0;

  // How much slack there is to pan into, per axis. Zero when the board fits:
  // a board smaller than its viewport must not be draggable, or the player
  // can shove it off screen and has no way to know how to get it back.
  function limits() {
    const l = getLayout(), s = getScale();
    if (!l) return { x: 0, y: 0 };
    return {
      x: Math.max(0, (l.width * s - stage.clientWidth) / 2),
      y: Math.max(0, (l.height * s - stage.clientHeight) / 2),
    };
  }

  function clamp() {
    const lim = limits();
    tx = Math.min(lim.x, Math.max(-lim.x, tx));
    ty = Math.min(lim.y, Math.max(-lim.y, ty));
  }

  // ONE transform, written to the stage as a custom property, and BOTH the
  // board and the encounter plate under it read it (`transform: var(--cam)`).
  // The plate is seated on the board's own diamond (main.js's fitPlate), so
  // a pan that moved only the canvas would slide the grid off the yard it
  // was carefully placed on — one property keeps them a single object.
  function apply(animate) {
    // An impact is COMPOSED here rather than written by whoever caused it.
    // Two writers of --cam is the class of bug this repo keeps paying for (a
    // number in one file disagreeing with a number in another), and a shake
    // that fought the pan would drag the board off the yard the plate is
    // seated on. A shake must also never be TRANSITIONED — a 140ms ease over
    // a 16ms offset is a smear, not a hit.
    const t = animate && !imp.x && !imp.y ? `transform ${FOLLOW_MS}ms ease-out` : 'none';
    canvas.style.transition = t;
    const sc = imp.scale !== 1 ? ` scale(${imp.scale.toFixed(4)})` : '';
    // The impact arrives in BOARD pixels and is scaled here, where the CSS
    // scale already lives — a body is 29 board pixels whatever the zoom, so a
    // shake measured against it has to be scaled the same way the board is or
    // it means something different on every screen.
    // Sub-pixel on purpose: rounding a 0.4px shake to zero is no shake at all,
    // while the PAN is rounded because a fractional pan resamples the board.
    const sc0 = getScale() || 1;
    // A push goes toward `imp.at` (board pixels), not the middle of the board:
    // holding one point still under a scale is the same scale plus a shift.
    // The plate shares this transform and this origin, so it goes along.
    const l = getLayout(), push = imp.scale - 1, at = push && imp.at && l;
    const ox = (Math.round(tx) + imp.x * sc0 - (at ? push * (imp.at.x - l.width / 2) * sc0 : 0)).toFixed(2);
    const oy = (Math.round(ty) + imp.y * sc0 - (at ? push * (imp.at.y - l.height / 2) * sc0 : 0)).toFixed(2);
    stage.style.setProperty('--cam', `translate(${ox}px, ${oy}px)${sc}`);
    const plate = stage.querySelector('#plate');
    if (plate) {
      plate.style.transition = t;
      // A PUNCH MUST SCALE BOTH ABOUT THE SAME POINT. The board and the plate
      // are different elements of different sizes, and their element centres
      // sit ~126px apart even though the plate's FLOOR QUAD is seated exactly
      // on the board's diamond (v33's fitPlate). A common `scale()` about each
      // element's own centre therefore slides the yard out from under the grid
      // by (s-1) times that separation — measured, ~3.8px at the kill tier's
      // 3%, which is the one thing v33 exists to prevent. So the plate is given
      // the BOARD's centre as its transform-origin, in its own local
      // coordinates, and the two scale as one object again.
      if (imp.scale !== 1) {
        const bx = canvas.offsetLeft + canvas.offsetWidth / 2 - plate.offsetLeft;
        const by = canvas.offsetTop + canvas.offsetHeight / 2 - plate.offsetTop;
        plate.style.transformOrigin = `${bx.toFixed(1)}px ${by.toFixed(1)}px`;
      } else if (plate.style.transformOrigin) {
        plate.style.transformOrigin = '';
      }
    }
    // A pan repaints nothing — the canvas is translated by the compositor —
    // so anything pinned to the VIEWPORT rather than to the board has to be
    // told. That is the off-screen markers: they live on the stage, not on
    // the canvas, precisely so they do not slide away with the board they
    // are pointing at.
    if (onView) onView();
  }

  // The current impact offset, fed each frame by main.js from the animator.
  // Held rather than pushed so `apply` stays the only writer of --cam.
  function setImpact(next) {
    const changed = next.x !== imp.x || next.y !== imp.y || next.scale !== imp.scale;
    imp = next;
    if (changed) apply(false);
  }

  // Put a board point in the middle of the viewport, as near as the clamp
  // allows. Takes BOARD coordinates (render.js's toScreen output), so callers
  // never deal in CSS pixels.
  function centerOn(bx, by, animate = true) {
    const l = getLayout(), s = getScale();
    if (!l) return;
    tx = (l.width / 2 - bx) * s;
    ty = (l.height / 2 - by) * s;
    clamp();
    apply(animate);
  }

  function recenter() { clamp(); apply(false); }

  // ── drag to pan ────────────────────────────────────────────────────
  // On the STAGE, not the canvas: at high zoom the canvas overflows its
  // container, and the part of the viewport a thumb naturally lands on may
  // be stage rather than board. Capture phase so the gesture is recognised
  // before input.js sees the pointer at all.
  function onDown(evt) {
    const lim = limits();
    if (!lim.x && !lim.y) return;   // nothing to pan; leave the event alone
    dragging = true; panned = false;
    const p = point(evt);
    startX = p.x; startY = p.y; baseX = tx; baseY = ty;
  }
  function onMove(evt) {
    if (!dragging) return;
    const p = point(evt);
    const dx = p.x - startX, dy = p.y - startY;
    if (!panned && Math.hypot(dx, dy) < DRAG_SLOP) return;
    panned = true;
    evt.preventDefault();
    tx = baseX + dx; ty = baseY + dy;
    clamp(); apply(false);
  }
  function onUp() { dragging = false; }
  function point(evt) {
    const t = evt.touches && evt.touches[0];
    return t ? { x: t.clientX, y: t.clientY } : { x: evt.clientX, y: evt.clientY };
  }

  // ── pinch and wheel ────────────────────────────────────────────────
  // Zoom is not the camera's to hold — it belongs to the FIT (main.js's
  // fitCanvas), because a bigger tile changes the canvas's CSS size, not
  // its transform. What the camera owns is the GESTURE, since it already
  // has the stage's pointers in the capture phase and has to know when a
  // second finger cancels the pan it thought was starting.
  const pointers = new Map();
  let pinchBase = 0;
  function pinchDistance() {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  }
  function onPointerDownZoom(evt) {
    if (evt.pointerType === 'mouse') return;
    pointers.set(evt.pointerId, { x: evt.clientX, y: evt.clientY });
    if (pointers.size === 2) {
      pinchBase = pinchDistance();
      dragging = false;      // a second finger means this was never a pan
      panned = true;         // and it must not land as a tap either
    }
  }
  function onPointerMoveZoom(evt) {
    if (!pointers.has(evt.pointerId)) return;
    pointers.set(evt.pointerId, { x: evt.clientX, y: evt.clientY });
    if (pointers.size !== 2 || !pinchBase || !onZoom) return;
    const d = pinchDistance();
    // Applied in steps rather than continuously: fitCanvas re-lays out the
    // canvas on every change, so a raw per-move ratio would relayout on
    // every frame of the gesture for a difference nobody can see.
    if (Math.abs(d / pinchBase - 1) < 0.08) return;
    evt.preventDefault();
    onZoom(d / pinchBase);
    pinchBase = d;
  }
  function onPointerUpZoom(evt) {
    pointers.delete(evt.pointerId);
    if (pointers.size < 2) pinchBase = 0;
  }
  function onWheel(evt) {
    if (!onZoom) return;
    evt.preventDefault();
    onZoom(evt.deltaY < 0 ? 1.12 : 1 / 1.12);
  }

  stage.addEventListener('pointerdown', onPointerDownZoom, true);
  stage.addEventListener('pointermove', onPointerMoveZoom, { capture: true, passive: false });
  stage.addEventListener('pointerup', onPointerUpZoom, true);
  stage.addEventListener('pointercancel', onPointerUpZoom, true);
  stage.addEventListener('wheel', onWheel, { passive: false });

  stage.addEventListener('pointerdown', onDown, true);
  stage.addEventListener('pointermove', onMove, true);
  stage.addEventListener('pointerup', onUp, true);
  stage.addEventListener('pointercancel', onUp, true);
  stage.addEventListener('touchstart', onDown, { capture: true, passive: true });
  stage.addEventListener('touchmove', onMove, { capture: true, passive: false });
  stage.addEventListener('touchend', onUp, true);

  // WHAT IS ACTUALLY ON SCREEN, in board coordinates. Once the board is
  // allowed to be bigger than the stage (v25's zoom floor, and the player's
  // own zoom from v34) "is that rival visible" stops being answerable from
  // the state alone, and a game whose promise is that you can see every
  // enemy's plan owes the player a way to know what it is not showing them.
  // Derived from the stage's own box and the current pan, so it is right
  // during a drag as well as after one.
  function viewRect() {
    const l = getLayout(), s = getScale();
    if (!l || !s) return null;
    // The canvas is centred in the stage and then translated by (tx, ty);
    // its own top-left in board space is therefore the inverse of both.
    const halfW = stage.clientWidth / 2, halfH = stage.clientHeight / 2;
    const cx = l.width / 2 - tx / s, cy = l.height / 2 - ty / s;
    return { x0: cx - halfW / s, y0: cy - halfH / s, x1: cx + halfW / s, y1: cy + halfH / s };
  }

  return {
    setImpact,
    centerOn,
    recenter,
    viewRect,
    // True when the gesture that just ended was a pan. input.js asks this
    // and skips its tap handling — a drag must never also order a move.
    consumedDrag: () => panned,
    clearDrag: () => { panned = false; },
    canPan: () => { const l = limits(); return !!(l.x || l.y); },
    destroy() {
      stage.removeEventListener('pointerdown', onPointerDownZoom, true);
      stage.removeEventListener('pointermove', onPointerMoveZoom, true);
      stage.removeEventListener('pointerup', onPointerUpZoom, true);
      stage.removeEventListener('pointercancel', onPointerUpZoom, true);
      stage.removeEventListener('wheel', onWheel);
      stage.removeEventListener('pointerdown', onDown, true);
      stage.removeEventListener('pointermove', onMove, true);
      stage.removeEventListener('pointerup', onUp, true);
      stage.removeEventListener('pointercancel', onUp, true);
      stage.removeEventListener('touchstart', onDown, true);
      stage.removeEventListener('touchmove', onMove, true);
      stage.removeEventListener('touchend', onUp, true);
    },
  };
}
