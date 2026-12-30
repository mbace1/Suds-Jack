// The board, drawn low-res and upscaled with image-rendering: pixelated —
// the same trick every canvas game in this repo uses (see dropcabal's 220px
// internal height). Game logic stays in plain (x,y) grid space (grid.js);
// everything here is a one-way projection of that state onto an isometric
// diamond grid, never fed back into it.
import { PAL } from './palette.js?v=14';
import { key } from './grid.js?v=9';
import { magOf, roundsLeft } from './ammo.js?v=3';
import { incomingArrivals, incomingThreats } from './combat.js?v=25';
import { drawStandee, footprint } from './standee.js?v=3';
import { mstCut } from './mstcut.js?v=3';
import { CELL_W, CELL_H, FOOT_X, FOOT_Y, STAND, FINE, sheetSrc } from './bodies.js?v=3';
import { wreck, pop, tileSeed, SPILL, drawFlames, drawScorch, drawStairs, drawRail, drawGlass, dice } from './street.js?v=3';
import { MST_ART, MST_PROPS } from './mstart.js?v=1';
import { blockSrc, dressing, WALL, DEPTH, RIM_BACK, RIM_FRONT, PLACES, RISE } from './slab.js?v=3';

export const TILE_W = 32, TILE_H = 16, UNIT_H = 18;
// The real on-board sprite height (drawUnitSprite) — taller than the old
// UNIT_H silhouette, so layout headroom and input.js's tap hit-box both key
// off this instead once every unit carries a `sprite`. UNIT_H stays as-is:
// still used for the one-frame procedural fallback and for prop sizing.
// A sprite is a BODY STANDING ON A TILE, so it is measured against the tile
// it stands on, not against how much detail the plate happens to carry. At
// 46 (the first cut) a 32-wide tile held a body 1.4 tiles across and nearly
// three tile-heights tall: the operators covered the grid they were standing
// on, a unit two rows back was hidden behind the one in front, and the owner
// called them "way too big" off a screenshot, then "10% too big" again at
// 32. 29 puts a head at one tile width — you can see which square anyone
// occupies, and the board reads as a board again.
export const SPRITE_H = 29;

// Clear sky round the block, for its outline and a badge that hangs over it.
const SKY = 14;

// A real character/prop image, cached across renders. render() is called
// synchronously and often (every state change) with no await anywhere in
// this file, so an image that isn't decoded yet just isn't drawn THIS call
// — its onload re-invokes render() with the last known (canvas, state,
// layout) once it's ready, and after that getImage returns it immediately
// from cache. Every caller (drawUnit, drawProp) already has a procedural
// fallback for exactly this one-call gap, so there's no loading flash of
// broken art — worst case is one frame of the old placeholder shape.
const imageCache = new Map();
/** Has every picture asked for so far arrived (or failed)? */
export const picturesIn = () => [...imageCache.values()].every(e => e.loaded || e.failed || (e.img && e.img.complete));

// THE FIGURES' LOOK (v45). 'mst' re-cuts every plate in Metal Slug Tactics'
// technique (mstcut.js: a real pixel grid, hard silhouette, flat bands, a
// 1px dark outline); 'painted' draws the plate as it was through v44. A
// comparison rather than a decision, so it is a switch — the same rule
// slaykallio's `figures`/`art` toggles follow.
// 'moving' (v46) is 'mst' with drawn animation for every fighter that has a
// sheet (bodies.js), and 'mst' for everyone who does not.
export const FIGURE_LOOKS = ['moving', 'mst', 'painted'];
let figureLook = 'moving';
// The cut is for looking at now. 58 pixels of a 276-pixel drawing is what made
// everybody soft and faceless on a tablet (owner, v50: "not sharp and not good
// looking"), so the game draws people and props at the size they were painted.
const pixelLook = () => figureLook === 'mst';
export function setFigureLook(v) { if (FIGURE_LOOKS.includes(v)) figureLook = v; }
export function getFigureLook() { return figureLook; }
// The figure's own pixel grid: how many pixels tall a standing body is.
// Chosen off a contact sheet at 29 / 44 / 58 / 87 (VERSIONS.md v45): 29 is
// the board's own grid and collapses a face to a blob (ART_REQUEST §2.4's
// "messy and low detail", again); 87 is the backing store 1:1 and reads as
// the painted plate with an outline; 58 is the first height at which a face,
// a weapon and a pair of trainers are all still a decision.
export const MST_H = 58;

// One cut per image per reference height, cached on the entry. A pose frame
// is cut at the height its CHARACTER'S idle is cut at, scaled by the frame's
// own ink, so a crouch stays shorter than a stand and every frame of one
// character shares a pixel size.
// An AUTHORED sprite (mstart.js) for this image, if one is listed: drawn as
// it is, nearest, on the figure grid — no cut. Its ink is scanned like any
// plate's, and it is flagged pixel so the draw turns smoothing off.
function authoredFor(src, table) {
  const file = src && src.split('/').pop();
  const path = file && table[file];
  if (!path) return null;
  const e = getImageEntry(path);
  if (!e.loaded) return null;
  e.pixel = true;
  return e;
}

function mstEntryFor(entry, refEntry) {
  if (!entry || !entry.loaded) return null;
  const ownH = entry.inkBottom - entry.inkTop + 1;
  const refH = refEntry && refEntry.loaded ? refEntry.inkBottom - refEntry.inkTop + 1 : ownH;
  return mstCutAt(entry, Math.max(8, Math.round(MST_H * ownH / refH)));
}
// Cut pixels per BOARD pixel. Props are cut at this same density as the
// figures, so a bin and the man standing beside it share one pixel grid —
// a painted prop beside a pixel figure is two art languages on one board,
// which is the mixed-register problem slaykallio v29 spent a version on.
export const MST_DENSITY = MST_H / SPRITE_H;
function mstCutAt(entry, nh, cover = 0.5) {
  if (!entry || !entry.loaded) return null;
  entry.mst = entry.mst || new Map();
  const ck = `${nh}|${cover}`;
  if (entry.mst.has(ck)) return entry.mst.get(ck);
  let out = null;
  try {
    const { img } = entry;
    const c = document.createElement('canvas');
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    const cx = c.getContext('2d');
    cx.drawImage(img, 0, 0);
    const src = cx.getImageData(0, 0, c.width, c.height).data;
    pop(src);
    const cut = mstCut(src, c.width, c.height,
      { left: entry.inkLeft, top: entry.inkTop, right: entry.inkRight, bottom: entry.inkBottom },
      { height: nh, colours: 18, punch: 0.35, cover });
    const o = document.createElement('canvas');
    o.width = cut.w; o.height = cut.h;
    o.getContext('2d').putImageData(new ImageData(cut.data, cut.w, cut.h), 0, 0);
    // drawStandee reads naturalWidth/Height off whatever it is handed.
    o.naturalWidth = cut.w; o.naturalHeight = cut.h;
    out = {
      img: o, loaded: true, pixel: true,
      inkTop: cut.pad, inkBottom: cut.pad + nh - 1,
      inkLeft: 0, inkRight: cut.w - 1,
    };
  } catch { out = null; }   // a tainted canvas or an old browser: draw the plate
  entry.mst.set(ck, out);
  return out;
}
let lastRenderArgs = null;
function getImage(src) {
  if (!src) return null;
  const entry = getImageEntry(src, true);
  return entry.loaded ? entry.img : null;
}
// Full entry (image + real ink bounds), for drawUnitSprite's feet anchor —
// see there for why the naive naturalHeight bottom is the wrong number to
// anchor a character's feet to.
function getImageEntry(src, whole = false) {
  let entry = imageCache.get(src);
  if (!entry) {
    const img = new Image();
    entry = { img, loaded: false, inkBottom: null, inkTop: null };
    img.onload = () => {
      entry.loaded = true;
      if (!whole) Object.assign(entry, scanInkBounds(img));
      if (lastRenderArgs) render(lastRenderArgs.canvas, lastRenderArgs.state, lastRenderArgs.layout, lastRenderArgs.anim);
    };
    img.src = src;
    imageCache.set(src, entry);
  }
  return entry;
}
// A `fit`-pipeline plate is padded to a fixed 192×288 canvas and centred —
// the character rarely fills it, so naturalHeight is NOT where the feet
// are (found as an on-board bug: sprites "floating" above their tile by
// however many transparent rows sit below the shoes — measured 7px to 64px
// of padding across the current roster, nowhere near constant enough to
// hardcode). One-time offscreen scan per image, cached on the entry
// alongside the Image itself. Falls back to the full natural bounds (the
// old, buggy behaviour) if canvas pixel access ever throws, rather than
// hard-failing the whole render.
function scanInkBounds(img) {
  try {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    const cctx = c.getContext('2d');
    cctx.drawImage(img, 0, 0);
    const { data } = cctx.getImageData(0, 0, c.width, c.height);
    let top = null, bottom = null, left = null, right = null;
    for (let y = 0; y < c.height; y++) {
      for (let x = 0; x < c.width; x++) {
        if (data[(y * c.width + x) * 4 + 3] > 40) {
          if (top === null) top = y;
          bottom = y;
          if (left === null || x < left) left = x;
          if (right === null || x > right) right = x;
        }
      }
    }
    if (top === null) return { inkTop: 0, inkBottom: img.naturalHeight - 1, inkLeft: 0, inkRight: img.naturalWidth - 1 };
    return { inkTop: top, inkBottom: bottom, inkLeft: left, inkRight: right };
  } catch {
    return { inkTop: 0, inkBottom: img.naturalHeight - 1, inkLeft: 0, inkRight: img.naturalWidth - 1 };
  }
}

// The board and the block it is cut from (slab.js), in board units.
export function computeLayout(grid, picture = null, z = null) {
  const place = picture && PLACES[picture];
  if (place) return { width: place.w, height: place.h, originX: place.ox, originY: place.oy, place, block: picture, z, cols: grid.cols, rows: grid.rows };
  const span = grid.cols + grid.rows, rim = RIM_BACK + RIM_FRONT;
  return {
    width: Math.ceil(span * (TILE_W / 2) + rim * TILE_W + SKY * 2),
    height: Math.ceil(span * (TILE_H / 2) + rim * TILE_H + WALL + DEPTH + SKY),
    originX: Math.round((grid.rows + rim) * (TILE_W / 2) + SKY),
    originY: Math.round(WALL + TILE_H + RIM_BACK * TILE_H),
  };
}

// The block this fight stands on, once it has arrived.
const slabFor = layout => (layout.block ? getImage(blockSrc(layout.block)) : null);

// How high the ground is here, between tiles too: a body on its way from a roof
// to a wagon comes down on the way, not at the end.
export function heightAt(layout, gx, gy) {
  if (!layout.z) return 0;
  const at = (x, y) => layout.z.get(`${Math.max(0, Math.min(layout.cols - 1, x))},${Math.max(0, Math.min(layout.rows - 1, y))}`) || 0;
  const x = Math.floor(gx), y = Math.floor(gy), u = gx - x, v = gy - y;
  if (!u && !v) return at(x, y);
  return (at(x, y) * (1 - u) + at(x + 1, y) * u) * (1 - v) + (at(x, y + 1) * (1 - u) + at(x + 1, y + 1) * u) * v;
}
export function toScreen(layout, gx, gy) {
  return {
    x: layout.originX + (gx - gy) * (TILE_W / 2),
    y: layout.originY + (gx + gy) * (TILE_H / 2) - (layout.z ? heightAt(layout, gx, gy) * RISE : 0),
  };
}

// Inverse of toScreen, rounded to the nearest tile — how a click becomes a
// grid coordinate. Not clamped to the board; callers check inBounds. With floors
// at different heights a point can lie on two tiles: the one in front has it.
export function screenToGrid(layout, px, py) {
  const flat = h => {
    const a = (px - layout.originX) / (TILE_W / 2), b = (py + h * RISE - layout.originY) / (TILE_H / 2);
    return { x: Math.round((a + b) / 2), y: Math.round((b - a) / 2) };
  };
  if (!layout.z) return flat(0);
  let best = null;
  for (const h of new Set([0, ...layout.z.values()])) {
    const t = flat(h);
    if (t.x < 0 || t.y < 0 || t.x >= layout.cols || t.y >= layout.rows || Math.abs(heightAt(layout, t.x, t.y) - h) > 0.01) continue;
    if (!best || t.x + t.y > best.x + best.y) best = t;
  }
  return best || flat(heightAt(layout, Math.max(0, flat(0).x), Math.max(0, flat(0).y)));
}

function pen(ctx) {
  const p = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  // lw defaults to 1 (the crisp pixel-art outline every prop/unit already
  // draws with) but interaction affordances — move/attack highlights, the
  // telegraph, the selection ring, the cursor — pass 2: a real playtest on
  // a phone found the board legible in screenshots but not on the actual
  // device, where a 1px stroke on a board this physically small all but
  // disappears. Everything decorative stays thin; everything the player
  // has to read to make a move gets to be twice as heavy.
  const diamond = (cx, cy, w, h, fill, edge, lw = 1) => {
    ctx.beginPath();
    ctx.moveTo(cx, cy - h / 2);
    ctx.lineTo(cx + w / 2, cy);
    ctx.lineTo(cx, cy + h / 2);
    ctx.lineTo(cx - w / 2, cy);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = lw * THIN; ctx.stroke(); }
  };
  const line = (x0, y0, x1, y1, c, dash, lw = 1) => {
    ctx.strokeStyle = c; ctx.lineWidth = lw * THIN;
    ctx.setLineDash(dash || []);
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.setLineDash([]);
  };
  const disc = (cx, cy, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); };
  // ctx itself, for the two callers (drawUnit, drawProp) that need
  // drawImage — the pixel-rect/diamond/line/disc helpers above cover
  // everything procedural, but a real sprite has no procedural equivalent.
  return { p, diamond, line, disc, ctx };
}

// Every mark on the street was weighed for chunky pixels; over a finer picture
// the same widths shout (v50).
const THIN = 0.62;

// Hazards, drawn into the floor rather than as depth-sorted objects: they ARE
// the tile, not something standing on it, so a unit must read as being IN the
// fire rather than behind it. Code-drawn — no art, house convention.
//
// Each one has to say what it costs at a glance, because a full-information
// game cannot hide the price of a tile. So they are told apart by SHAPE, not
// just colour: fire fills the tile and flickers upward, glass is a scatter of
// small hard shards, and the stairwell is a hole — the only one that reads as
// an absence, because it is the only one that is not survivable.
const HAZ = {
  // Deliberately RED-orange, not amber: PAL.TELEGRAPH is #f2b23a and the
  // attack highlight is warm too, so a yellower fire would sit in the same
  // band as "an enemy is going to hit this tile." Those two must never be
  // confusable — one is a standing property of the board, the other is a
  // promise about the next turn.
  fire: { fill: 'rgba(120,34,14,0.30)', edge: 'rgba(228,96,44,0.9)' },
  glass: { fill: 'rgba(150,180,196,0.16)', edge: 'rgba(190,220,235,0.55)' },
  stairwell: { fill: 'rgba(4,5,7,0.86)', edge: 'rgba(120,128,140,0.8)' },
};
// Held frames, not a smooth wave: the figures are drawn on twos and threes and
// the fire beside them should be too. Still under reduced motion.
const STILL = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const beatNow = ms => (STILL ? 0 : Math.floor(performance.now() / ms));
const hazardList = hazards => [...(hazards || [])].filter(([, h]) => !h.drop).map(([k, h]) => { const [x, y] = k.split(',').map(Number); return { x, y, id: h.id, seed: tileSeed(x, y) }; });
function drawHazards(g, layout, hazards) {
  for (const h of hazardList(hazards)) {
    const { x, y } = toScreen(layout, h.x, h.y);
    const s = HAZ[h.id] || HAZ.glass;
    if (h.id === 'fire') drawScorch(g.ctx, x, y);
    if (h.id === 'stairwell') drawStairs(g.ctx, x, y, TILE_W - 2, TILE_H - 1);
    g.diamond(x, y, TILE_W - 2, TILE_H - 1, h.id === 'stairwell' ? null : s.fill, s.edge, 1);
    if (h.id === 'glass') drawGlass(g.ctx, x, y, h.seed, beatNow(420));
  }
}
// The part of a hazard that stands up, sorted in with the bodies: flames behind
// and in front of whoever is in them, and the rail round the stairs.
function hazardDrawables(g, layout, hazards) {
  const out = [];
  for (const h of hazardList(hazards)) {
    const { x, y } = toScreen(layout, h.x, h.y), depth = h.x + h.y;
    if (h.id === 'fire') {
      const beat = beatNow(110), seed = (h.seed >>> 0) % 97;
      out.push({ depth: depth - 0.2, draw: () => drawFlames(g.ctx, x, y, seed, beat, false) });
      out.push({ depth: depth + 0.2, draw: () => drawFlames(g.ctx, x, y, seed + 5, beat, true) });
    } else if (h.id === 'stairwell') out.push({ depth: depth - 0.4, draw: () => drawRail(g.ctx, x, y, TILE_W - 2, TILE_H - 1) });
  }
  return out;
}

function drawHighlights(g, layout, state) {
  // Aiming replaces the ordinary overlays outright. Showing move range and
  // attack targets UNDER a set of firing positions is three meanings in one
  // colour field, and the player cannot tell which tap does what.
  if (state.aimTiles && state.aimTiles.length) return;
  if (!state.moveTiles) return;
  // OUTLINE THE REGION, DO NOT PAINT EVERY TILE IN IT. Owner, 2026-09-05:
  // "readability and comprehension in general is hard". A 0.48-alpha wash on
  // each of twenty reachable tiles, each with its own 2px border, was the
  // loudest thing on the board and it was covering the cover — the props a
  // player moves TOWARD were being obscured by the overlay saying they could
  // move there. Same information, a fifth of the ink: a faint fill inside,
  // and a hard edge drawn only where the region STOPS.
  const reach = new Set([...state.moveTiles.values()].map(t => `${t.x},${t.y}`));
  for (const { x: gx, y: gy } of state.moveTiles.values()) {
    const { x, y } = toScreen(layout, gx, gy);
    g.diamond(x, y, TILE_W - 2, TILE_H - 1, PAL.MOVE_FILL, null);
  }
  const hw = TILE_W / 2, hh = TILE_H / 2;
  for (const { x: gx, y: gy } of state.moveTiles.values()) {
    const { x, y } = toScreen(layout, gx, gy);
    // Each grid step maps to one edge of the diamond: +x runs to the lower
    // right, +y to the lower left. An edge is drawn only where the tile
    // across it is out of reach, so the border traces the boundary once
    // instead of every tile drawing its own box.
    if (!reach.has(`${gx + 1},${gy}`)) g.line(x + hw, y, x, y + hh, PAL.MOVE_HI_EDGE, null, 1.5);
    if (!reach.has(`${gx - 1},${gy}`)) g.line(x - hw, y, x, y - hh, PAL.MOVE_HI_EDGE, null, 1.5);
    if (!reach.has(`${gx},${gy + 1}`)) g.line(x, y + hh, x - hw, y, PAL.MOVE_HI_EDGE, null, 1.5);
    if (!reach.has(`${gx},${gy - 1}`)) g.line(x, y - hh, x + hw, y, PAL.MOVE_HI_EDGE, null, 1.5);
  }
  for (const uid of state.attackTiles || []) {
    const u = state.units.find(t => t.uid === uid);
    if (!u) continue;
    const { x, y } = toScreen(layout, u.x, u.y);
    g.diamond(x, y, TILE_W - 2, TILE_H, null, PAL.ATTACK_HI_EDGE, 2);
  }
}

// Full cover: 4 dense/tall props (crate-on-pallet, the park statue, the
// bike rack, the notice board). Partial: 4 shorter/lighter ones (barrier,
// bollard, bin, bench). A first pass split this 2/6 — with only 2 choices
// for full cover, a 5-6-tile encounter was guaranteed to repeat the same
// prop three times over ("the examples look ok, but have too many of the
// same objects"). Picked deterministically off the tile's own coordinates
// — same map every render, no per-frame flicker.
// Widened 4/4 -> 11/12 (2026-09), which is what the note above was asking for:
// the greedy assignment can only spread as far as the pool lets it, so with
// four options a six-tile encounter still had to repeat. Cover class per prop
// is declared in art-src/props/props.json — 'full' blocks line of sight,
// 'low' is half cover, and 'none' (the street lamp) is dressing that belongs
// in neither pool.
export const FULL_PROPS = ['crate', 'statue', 'noticeboard',
                    'dumpster', 'cabinet', 'skip', 'cylinders', 'pipes', 'tank', 'carwreck'];
export const PARTIAL_PROPS = ['barrier', 'bollard', 'bin', 'bench',
                       'hydrant', 'tyres', 'brazier', 'trolley', 'fence', 'sandbags', 'blocks', 'generator'];

// HOW BIG a prop draws, and this is the seam art-src/props/props.json was
// written to be. Every plate is normalised to 192x288 by the cutter — a fire
// hydrant and a burnt-out car are the same pixels on disk — so a target
// height per cover KIND (the old `tall ? 40 : 24`) drew the size of the FILE
// rather than the size of the object: a rubbish bin came out as tall as the
// bear statue, and the statue came out taller than the people beside it.
// props.json already carried `heightM`, the object's real height in metres,
// and nothing read it.
//
// It is mirrored here rather than fetched because render() is synchronous
// and called on every state change; a load that arrived a frame late would
// draw the whole street at the wrong size first. test/smoke.mjs asserts the
// two agree, so the mirror cannot drift from the manifest.
const PERSON_M = 1.8;
const PROP_HEIGHT_M = {
  // the original eight, off references/prop-sheet-1.png
  crate: 1.2, statue: 1.6, bikerack: 1.35, noticeboard: 2.0,
  barrier: 1.1, bollard: 0.9, bin: 1.15, bench: 1.0,
  // the street set added 2026-09, straight from props.json
  hydrant: 0.9, dumpster: 1.3, tyres: 1.1, lamp: 4.5, brazier: 0.9,
  cabinet: 1.8, trolley: 1.0, fence: 2.0, sandbags: 0.6, skip: 1.2,
  blocks: 1.0, cylinders: 1.5, generator: 1.1, pipes: 1.6, tank: 1.2,
  carwreck: 1.4,
};
// A person on this board draws at SPRITE_H, so that is what a metre is
// measured against — not UNIT_H, which is the procedural fallback's height
// and has not been the size of a body since units carried real plates.
export const PROP_H = Object.fromEntries(
  Object.entries(PROP_HEIGHT_M).map(([k, m]) => [k, Math.round(SPRITE_H * m / PERSON_M)]));

// "Use them sparingly" (owner, 2026-09-03). The bear statue is a LANDMARK —
// one on a board reads as a place, two read as a prop shop — and so are the
// tram-stop panel and the burnt-out car. The greedy spread below keeps
// repeats APART, and apart is not the same as rare: backlot was drawing the
// bear twice, four tiles from itself. Capped at one each per board; with an
// 11/12 pool the workaday props carry the rest without noticing.
export const RARE_PROPS = new Set(['statue', 'noticeboard', 'carwreck']);
// A (gx*7+gy*13)%pool.length hash was the first pass here — looked fine on
// the two or three tiles checked by eye, but backlot's real cover list
// hashes FIVE of its six full-cover tiles onto the same index ('crate',
// 'statue', 'bikerack', 'noticeboard'[3] five times), because 7 and 13
// happen to collapse onto one residue for that specific set of
// coordinates. Found from a screenshot, not by inspecting the formula —
// "the examples look ok, but have too many of the same objects" was
// right twice, once before the 2/6→4/4 pool rebalance and again here.
// Greedy instead: assign each cover tile, in order, whichever pool prop
// appears LEAST among already-assigned tiles within Manhattan distance 4
// — ties broken by array order, so it's still fully deterministic (same
// input cover list always assigns the same map, no per-frame flicker).
function assignPropArt(tiles, pool) {
  const chosen = [];
  const usedTotal = new Map();
  for (const t of tiles) {
    const nearbyCounts = pool.map(() => 0);
    for (let i = 0; i < chosen.length; i++) {
      const other = tiles[i];
      if (Math.abs(other.x - t.x) + Math.abs(other.y - t.y) <= 4) {
        nearbyCounts[pool.indexOf(chosen[i])]++;
      }
    }
    // Ties broken by a hash of the TILE, not by array order. Array order was
    // the original tie-break and it silently wasted the pool: every count
    // starts at zero, so the first tile always took pool[0] and later ties kept
    // falling to the lowest index. With a four-prop pool that was invisible.
    // With eleven it meant the eight props appended in 2026-09 were installed,
    // loaded, and NEVER DRAWN — a six-tile encounter never reached past the
    // original four. Found in a screenshot; every test was green.
    //
    // The hash only picks among candidates that are ALREADY equally least-used
    // nearby, so the greedy spread still holds even where the hash is poor —
    // which matters, because a plain (gx*7+gy*13) hash is what collapsed onto
    // one residue for backlot and started this whole note.
    // A landmark already spent on this board is out of the running before
    // the counts are even compared — but only while something else is left,
    // because a cover tile ALWAYS gets art: a tile the rules call cover and
    // the board draws bare is a lie about the board.
    let allowed = [];
    for (let i = 0; i < pool.length; i++) {
      if (RARE_PROPS.has(pool[i]) && (usedTotal.get(pool[i]) || 0) >= 1) continue;
      allowed.push(i);
    }
    if (!allowed.length) for (let i = 0; i < pool.length; i++) allowed.push(i);
    const lowest = Math.min(...allowed.map(i => nearbyCounts[i]));
    const candidates = allowed.filter(i => nearbyCounts[i] === lowest);
    const best = candidates[((t.x * 31 + t.y * 17) % candidates.length + candidates.length) % candidates.length];
    usedTotal.set(pool[best], (usedTotal.get(pool[best]) || 0) + 1);
    chosen.push(pool[best]);
  }
  return chosen;
}

// Procedural placeholder — a squat closed box (tall=full cover) or a
// shorter, lighter one (partial) — drawn only until the real prop image
// (propArt) has loaded, or if it fails to.
function drawPropFallback(g, layout, gx, gy, tall) {
  const { x, y } = toScreen(layout, gx, gy);
  const w = tall ? TILE_W * 0.62 : TILE_W * 0.5;
  const h = tall ? UNIT_H * 0.75 : UNIT_H * 0.36;
  const topFill = tall ? PAL.COVER_FULL : PAL.COVER_PARTIAL;
  const bodyFill = tall ? PAL.COVER_FULL_DK : PAL.COVER_PARTIAL_DK;
  const edge = tall ? PAL.COVER_FULL_EDGE : PAL.COVER_FULL_EDGE;
  const topY = y - h;
  g.p(x - w / 2, topY, w, h, bodyFill);
  g.diamond(x, topY, w, w * (TILE_H / TILE_W), topFill, edge);
  ctxStroke(g, x - w / 2, topY, x - w / 2, topY + h, edge);
  ctxStroke(g, x + w / 2, topY, x + w / 2, topY + h, edge);
  ctxStroke(g, x - w / 2, topY + h, x + w / 2, topY + h, edge);
}
function ctxStroke(g, x0, y0, x1, y1, c) { g.line(x0, y0, x1, y1, c); }

// A prop's height comes from its INK, never from its file. The street set
// added in 2026-09 is padded to a fixed 192x288 cell and the objects fill
// wildly different fractions of it — the burnt-out car's ink is 44% of its
// frame and the hydrant's is 96% — so scaling by naturalHeight would have
// drawn the car at less than half the size props.json says it is, while the
// hydrant came out right. Same trap drawUnitSprite already pays for with the
// character plates, and the same one-time scan answers it.
function drawProp(g, layout, gx, gy, tall, art, stage = null) {
  const { x, y } = toScreen(layout, gx, gy);
  const entry = getImageEntry(`art-src/sprites/props/${art}.png`);
  if (!entry.loaded) { drawPropFallback(g, layout, gx, gy, tall); return; }
  const targetH = PROP_H[art] || (tall ? 26 : 18);
  // v48: `figureLook !== 'mst'` here left every prop uncut from the day the
  // moving look became the default, a soft photograph beside pixel people.
  const cut = pixelLook() ? authoredFor(`${art}.png`, MST_PROPS) || mstCutAt(entry, Math.max(6, Math.round(targetH * MST_DENSITY)), 0.28) : null;
  if (stage) { drawWreck(g, entry, x, y, targetH, tileSeed(gx, gy), stage); return; }
  const e = cut || entry;
  const { img, inkTop, inkBottom, inkLeft, inkRight } = e;
  const scale = targetH / (inkBottom - inkTop + 1);
  const w = img.naturalWidth * scale, h = img.naturalHeight * scale;
  // The ink's own bottom sits on the tile, so a plate with a deep transparent
  // skirt does not float its object above the ground.
  const drawY = y - inkBottom * scale;
  const inkW = (inkRight - inkLeft + 1) * scale;
  g.diamond(x, y, inkW * 0.7, inkW * 0.7 * (TILE_H / TILE_W), 'rgba(0,0,0,0.3)', null); // ground shadow
  // Centred on the INK, not on the frame: several street plates are drawn
  // off-centre in their cell, and centring the frame stands them beside
  // their own tile.
  const inkCx = (inkLeft + inkRight + 1) / 2 * scale;
  const smooth = g.ctx.imageSmoothingEnabled;
  if (e.pixel) g.ctx.imageSmoothingEnabled = false;
  g.ctx.drawImage(img, x - inkCx, drawY, w, h);
  g.ctx.imageSmoothingEnabled = smooth;
}

// How many of a prop's own pixels make the half board unit street.js breaks things in.
const fineOf = (e, targetH) => Math.max(1, Math.round((e.inkBottom - e.inkTop + 1) / (targetH * 2)));

// A battered piece, on the same grid and the same ground line as the whole one.
function drawWreck(g, cut, x, y, targetH, seed, stage) {
  cut.wrecks = cut.wrecks || new Map();
  const id = `${stage}|${seed}`;
  let w = cut.wrecks.get(id);
  if (!w) {
    const { img } = cut, c = document.createElement('canvas');
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    const cx = c.getContext('2d'); cx.drawImage(img, 0, 0);
    const made = wreck(cx.getImageData(0, 0, c.width, c.height).data, c.width, c.height, cut.inkBottom, seed, stage, fineOf(cut, targetH));
    c.width = made.w; c.height = made.h;
    c.getContext('2d').putImageData(new ImageData(made.data, made.w, made.h), 0, 0);
    w = { img: c, ...made };
    cut.wrecks.set(id, w);
  }
  const scale = targetH / (cut.inkBottom - cut.inkTop + 1), spill = SPILL * fineOf(cut, targetH);
  if (stage !== 'debris') g.diamond(x, y, TILE_W * 0.66, TILE_H * 0.66, 'rgba(0,0,0,0.3)', null);
  g.ctx.drawImage(w.img, x - ((cut.inkLeft + cut.inkRight + 1) / 2 + spill) * scale, y - cut.inkBottom * scale, w.w * scale, w.h * scale);
}

// WHICH PROP STANDS WHERE, settled once per fight. It used to be worked out
// from the tiles that had cover at that moment, so breaking one bench would
// have turned three others into something else.
const streets = new WeakMap();
export function streetOf(state) {
  let m = streets.get(state);
  if (!m) {
    streets.set(state, m = new Map());
    for (const [set, pool] of [[state.fullCover, FULL_PROPS], [state.partialCover, PARTIAL_PROPS]]) {
      const tiles = [...set].map(k => { const [x, y] = k.split(',').map(Number); return { x, y }; });
      assignPropArt(tiles, pool).map((art, i) => state.coverArt?.[`${tiles[i].x},${tiles[i].y}`] || art).forEach((art, i) => m.set(`${tiles[i].x},${tiles[i].y}`, { ...tiles[i], art }));
    }
  }
  // Something put down since: the Barricade skill, and it is a barrier. On the
  // site of something broken it replaces the wreck.
  for (const k of state.partialCover) {
    const had = m.get(k);
    if (had && !had.gone) continue;
    const [x, y] = k.split(',').map(Number);
    m.set(k, { x, y, art: state.coverArt?.[k] || 'barrier' });
  }
  // A piece that moved on left nothing behind (combat.js moveCover).
  if (state.movers) {
    for (const k of state.fullCover) if (!m.has(k) || m.get(k).gone) { const [x, y] = k.split(',').map(Number); m.set(k, { x, y, art: state.coverArt?.[k] || 'crate' }); }
    for (const [k] of m) if (!state.fullCover.has(k) && !state.partialCover.has(k) && !state.debris.has(k)) m.delete(k);
  }
  for (const [k, p] of m) p.gone = !state.fullCover.has(k) && !state.partialCover.has(k);
  return m;
}

// Every piece as it should look THIS frame: the rules have already broken it,
// but the board shows it whole until the blow lands (anim.coverWas).
function coverNow(state, anim) {
  const out = [];
  for (const [k, p] of streetOf(state)) {
    const was = anim && anim.coverWas ? anim.coverWas(k) : null;
    const v = was || { hard: state.fullCover.has(k), low: state.partialCover.has(k), rubble: !!state.rubble?.has(k), wear: state.wear?.get(k) || 0 };
    out.push({ ...p, tall: v.hard, stage: !v.hard && !v.low ? 'debris' : v.rubble ? 'rubble' : v.wear ? 'worn' : null });
  }
  return out;
}

// Owner direction, 2026-08-31: "start replacing player characters with
// character model sprites." `unit.sprite` (units.json/enemies.json) is the
// full-body casting-sheet plate — a different field from `portrait`, which
// is the headshot the squad-row/selection-panel UI uses (a body reads fine
// full-size on the board; it read as a blob shrunk to a 34px UI icon, which
// is why that one got cropped to a head instead). Falls back to the
// original procedural silhouette for any unit that has no sprite yet, or
// for the one render call before an image finishes loading.
function drawUnit(g, layout, unit, isSelected, anim) {
  // The unit's TRUE tile is where every overlay belongs (the selection ring,
  // the tile shadow) — combat.js has already moved it there. Only the body
  // lags behind, by the animator's fractional-tile offset, so a walk reads as
  // travel while the board state stays honest about where the unit is.
  const { x: tileX, y: tileY } = toScreen(layout, unit.x, unit.y);
  const off = anim ? anim.offsetFor(unit) : null;
  const { x, y } = off ? toScreen(layout, unit.x + off.gx, unit.y + off.gy) : { x: tileX, y: tileY };
  const feetY = y - 2;

  // THE POSTURE. anim.js says how this body is moving; here it becomes a
  // transform about the FEET, which is the pivot every one of these motions
  // actually has — a figure leans from the ground, hops off it, and falls
  // over about it. Owner, 2026-09-06: motion in the physical object, few
  // frames. See anim.js's postureFor header for why the art contract
  // changed with it.
  const post = anim && anim.postureFor ? anim.postureFor(unit) : null;

  if (isSelected) g.diamond(tileX, tileY, TILE_W - 2, TILE_H - 1, null, PAL.SELECT_EDGE, 2);
  // The shadow is the CARD'S FOOTPRINT, not a fixed blob: a standee on its
  // feet throws a sliver the width of the card, and one lying on the floor
  // throws its whole length. That is most of what sells the thing as an
  // object standing on a surface rather than a picture pasted over one — and
  // it is why the topple lands instead of just fading out.
  const air = post ? Math.min(1, post.hop / 4) : 0;
  if (post) {
    // v45: with the card's thickness gone a standing figure's footprint is a
    // sliver, and a body with no shadow floats on a lit floor. A HARD oval
    // the width of the stance, Metal Slug Tactics' drop shadow — it grows
    // with the fall (the body lying along the floor) and fades in the air.
    const fp = footprint(TILE_W * 0.5, SPRITE_H, post.yaw, post.pitch, post.hop, 0);
    const sw = Math.max(TILE_W * 0.46, fp.w), sh = Math.max(TILE_H * 0.36, fp.h);
    g.ctx.fillStyle = `rgba(6,7,10,${0.42 - air * 0.16})`;
    g.ctx.beginPath(); g.ctx.ellipse(x, y, sw / 2, sh / 2, 0, 0, Math.PI * 2); g.ctx.fill();
  } else {
    g.diamond(x, y, TILE_W * 0.4, TILE_H * 0.35, 'rgba(0,0,0,0.35)', null);
  }
  // A real character sprite carries its OWN colours (a jacket, not a faction
  // paint job), so the cold-operator/warm-rival read the old flat silhouette
  // gave for free is gone once the sprite draws over it — replaced with a
  // faction-tinted ring at the feet, the one thing every unit still stands
  // on regardless of which sprite (or the procedural fallback) is drawing
  // above it. Same two house colours as everywhere else in this game.
  const factionColor = unit.faction === 'player' ? PAL.PLAYER
    : unit.faction === 'objective' ? PAL.OBJECTIVE_EDGE : PAL.ENEMY;
  g.diamond(x, y, TILE_W * 0.56, TILE_H * 0.56, null, factionColor, 1);

  // The animator answers with the current frame of whatever clip this unit is
  // playing, or null for the twelve characters that have no frame set yet —
  // those keep the single static plate they already had.
  const frame = anim ? anim.spriteFor(unit) : null;
  if (frame && frame.body) {
    const sheet = getImageEntry(sheetSrc(frame.body), true);
    if (sheet.loaded) { const wet = wading(layout, unit, off); if (wet) { g.ctx.save(); g.ctx.beginPath(); g.ctx.rect(x - 60, feetY - 90, 120, 84); g.ctx.clip(); }
      const turn = off && off.spin ? off.spin * Math.PI * 2 * (frame.mirror ? -1 : 1) : 0;
      if (turn) { g.ctx.save(); const my = feetY - (off.lift || 0) - SPRITE_H * 0.5; g.ctx.translate(x, my); g.ctx.rotate(turn); g.ctx.translate(-x, -my); if (off.falling) g.ctx.globalAlpha = Math.min(1, 2.4 * (1 - off.falling)); }
      drawBody(g, sheet, frame, x, feetY - (off && off.lift || 0), anim.flashFor(unit), unit.big); if (turn) g.ctx.restore(); if (wet) { g.ctx.restore(); g.ctx.strokeStyle = 'rgba(214,255,190,.8)'; g.ctx.lineWidth = 1; g.ctx.beginPath(); g.ctx.ellipse(x, feetY - 6, 9, 3, 0, 0, Math.PI * 2); g.ctx.stroke(); }
      return drawPlate(g, unit, anim, x, feetY - SPRITE_H); }
  }
  const src = frame && !frame.body ? frame.src : unit.sprite;
  let entry = src ? getImageEntry(src) : null;
  // The scale reference: this character's idle frame, so every pose of the
  // same character is drawn at ONE scale and a crouch stays shorter than a
  // stand. Falls back to the frame's own height until the idle has decoded,
  // and for the twelve characters whose sprite is a single static plate.
  const refEntry = frame && frame.refSrc ? getImageEntry(frame.refSrc) : null;
  let refH = refEntry && refEntry.loaded ? refEntry.inkBottom - refEntry.inkTop + 1 : null;
  // The MST cut replaces the entry wholesale: its own canvas, its own ink
  // bounds, and a reference height that IS the figure grid, so the scale
  // below maps MST_H pixels onto SPRITE_H board pixels for every character.
  const authored = pixelLook() ? authoredFor(src, MST_ART) : null;
  const mst = authored || (pixelLook() ? mstEntryFor(entry, refEntry) : null);
  if (mst) {
    entry = mst;
    // An authored frame of a posed character is drawn at the SAME scale as
    // its idle, so a crouch stays shorter than a stand (the cut does this by
    // construction; an authored set does it by being drawn on one grid).
    refH = MST_H;
  }
  // THE BODY IS A CARD. standee.js draws the plate as an extruded paper
  // standee under its own two angles — yaw about its vertical axis (showing
  // the cut edge), pitch about its feet (falling into the scene). The old
  // path is kept for the one render call before an image decodes and for
  // anything with no posture at all.
  let topY;
  if (post && entry && entry.loaded) {
    const contentH = entry.inkBottom - entry.inkTop + 1;
    topY = drawStandee(g.ctx, entry, {
      x: x + (post.lunge || 0), feetY,
      scale: SPRITE_H / (refH || contentH),
      mirror: frame && frame.mirror,
      yaw: post.yaw, pitch: post.pitch, lean: post.lean,
      hop: post.hop, squash: post.squash,
      thickness: 0,   // v45: no cardboard edge
      pixel: !!entry.pixel,
    });
  } else {
    topY = entry && entry.loaded
      ? drawUnitSprite(g, entry, x, feetY, frame && frame.mirror, refH)
      : drawUnitFallback(g, unit, x, feetY);
  }

  // Hit flash. Drawing the SAME image again in 'lighter' brightens exactly
  // the sprite's own pixels and leaves the transparent surround untouched —
  // clipped to the silhouette by construction, where a white fillRect would
  // paint a glowing box around the character. This is the only damage
  // feedback a unit without a `hit` frame gets, so it has to work for the
  // twelve characters that are still a single static plate.
  const flash = anim ? anim.flashFor(unit) : 0;
  if (flash > 0 && entry && entry.loaded) {
    const contentH = entry.inkBottom - entry.inkTop + 1;
    g.ctx.save();
    g.ctx.globalCompositeOperation = 'lighter';
    g.ctx.globalAlpha = flash * 0.7;
    // The SAME card, or the flash is a second upright copy of the sprite
    // lighting up beside a turned one.
    if (post) {
      drawStandee(g.ctx, entry, {
        x: x + (post.lunge || 0), feetY, scale: SPRITE_H / (refH || contentH),
        mirror: frame && frame.mirror,
        yaw: post.yaw, pitch: post.pitch, lean: post.lean,
        hop: post.hop, squash: post.squash,
        thickness: 0, pixel: !!entry.pixel,
      });
    } else {
      drawUnitSprite(g, entry, x, feetY, frame && frame.mirror);
    }
    g.ctx.restore();
  }

  drawPlate(g, unit, anim, x, topY);
}

// Everything that hangs over a fighter's head.
function drawPlate(g, unit, anim, x, topY) {
  if (unit.bare) return;   // the title's picture is a picture
  // HP bar — not over a body that is mid-death-clip, where it would read as
  // an empty track floating above a corpse.
  const hp = anim ? anim.hpFor(unit) : unit.hp;
  if (hp <= 0 || (anim && anim.isDying(unit))) return;
  // THE NAMEPLATE (v45). The role glyph used to be drawn at topY + 8, which
  // on every figure is the face or the chest — a black slash across the one
  // part of the art that says who this is. It lives on a plate above the
  // head now, the way Metal Slug Tactics carries a unit's state: a dark
  // frame, a faction-coloured cap holding the role glyph, and the HP track
  // ticked once per point so damage reads as a COUNT rather than a sliver.
  const hpY = topY - 6;
  const capC = unit.faction === 'player' ? PAL.PLAYER
    : unit.faction === 'objective' ? PAL.OBJECTIVE_EDGE : PAL.ENEMY;
  g.p(x - 10, hpY - 2, 20, 5, PAL.INK);
  g.p(x - 9, hpY - 1, 4, 3, capC);
  if (unit.role === 'melee') g.line(x - 8.4, hpY + 1.6, x - 5.6, hpY - 0.6, PAL.INK, null, 0.8);
  else if (unit.role === 'ranged') g.disc(x - 7, hpY + 0.5, 0.8, PAL.INK);
  else g.line(x - 8.5, hpY + 0.5, x - 5.5, hpY + 0.5, PAL.INK, null, 0.8);
  const trackX = x - 4, trackW = 13, frac = Math.max(0, hp / unit.maxHp);
  g.p(trackX, hpY - 1, trackW, 3, PAL.HP_TRACK);
  const hpColor = frac > 0.5 ? PAL.HP_GOOD : frac > 0.25 ? PAL.HP_MID : PAL.HP_BAD;
  g.ctx.fillStyle = hpColor;
  g.ctx.fillRect(trackX, hpY - 1, trackW * frac, 3);
  if (unit.maxHp > 1 && unit.maxHp <= 24) {
    // One backing pixel wide: at a board pixel the ticks would eat the bar.
    g.ctx.fillStyle = PAL.INK;
    const hair = 1 / SUPERSAMPLE;
    for (let i = 1; i < unit.maxHp; i++) g.ctx.fillRect(trackX + trackW * i / unit.maxHp - hair / 2, hpY - 1, hair, 3);
  }

  // Momentum pips, one per tile still carried, above the HP bar. This game
  // promises full information — an enemy's whole plan is on screen before it
  // acts — so a modifier that silently changes a hit chance and a damage
  // number cannot live in the rules only. If a unit is harder to shoot
  // because it just ran, the board has to say so, on that unit, at a glance.
  // Holding something other than what they are drawn with.
  if (unit.weapon && unit.drawnWith && unit.weapon.id !== unit.drawnWith) drawArm(g.ctx, unit.weapon.id, x + 17, hpY + 1, 12);
  // Free to send somebody on, this round.
  if (unit.rolls && !unit.passed && unit.weapon?.archetype === 'melee') { g.ctx.fillStyle = PAL.INK; g.ctx.fillRect(x - 17, hpY - 2, 6, 5); g.ctx.fillStyle = '#ffcf5a'; g.ctx.beginPath(); g.ctx.moveTo(x - 16, hpY - 1.2); g.ctx.lineTo(x - 12, hpY + 0.5); g.ctx.lineTo(x - 16, hpY + 2.2); g.ctx.fill(); }
  const mo = unit.momentum || 0;
  if (mo > 0) {
    const pipW = 2, gap = 1, total = mo * pipW + (mo - 1) * gap;
    for (let i = 0; i < mo; i++) {
      g.p(x - total / 2 + i * (pipW + gap), hpY - 5, pipW, 2, PAL.MOMENTUM);
    }
  }

  // Ammo, under the HP bar rather than over it, so the two pip rows sit on
  // opposite sides of the health and cannot be read as one strip. Spent
  // rounds stay drawn as dark slots: "one of three" and "one" are different
  // facts, and only the row that keeps its empty slots says which.
  const mag = magOf(unit.weapon);
  if (mag != null) {
    const pipW = 2, gap = 1, total = mag * pipW + (mag - 1) * gap;
    for (let i = 0; i < mag; i++) {
      g.p(x - total / 2 + i * (pipW + gap), hpY + 4, pipW, 2,
        i < roundsLeft(unit) ? PAL.AMMO : PAL.AMMO_SPENT);
    }
  }
}
// One drawing of an animated fighter, set down by its feet on the board's real
// pixels: a sprite resting between two pixels shimmers as it walks.
function drawBody(g, sheet, frame, x, feetY, flash, big = 1) {
  const c = g.ctx, s = SPRITE_H / STAND * big, snap = v => Math.round(v * SUPERSAMPLE) / SUPERSAMPLE;
  const sx = frame.col * CELL_W, sy = frame.row * CELL_H, top = FOOT_Y - Math.round(STAND * 0.45);
  const F = FINE, paint = () => {
    if (!frame.low) { c.drawImage(sheet.img, sx * F, sy * F, CELL_W * F, CELL_H * F, -FOOT_X * s, -FOOT_Y * s, CELL_W * s, CELL_H * s); return; }
    // The breath: everything above the belt a hair lower, over the legs.
    c.drawImage(sheet.img, sx * F, (sy + top) * F, CELL_W * F, (CELL_H - top) * F, -FOOT_X * s, (top - FOOT_Y) * s, CELL_W * s, (CELL_H - top) * s);
    c.drawImage(sheet.img, sx * F, sy * F, CELL_W * F, top * F, -FOOT_X * s, (0.6 - FOOT_Y) * s, CELL_W * s, top * s);
  };
  c.save();
  c.translate(snap(x), snap(feetY));
  if (frame.mirror) c.scale(-1, 1);
  paint();
  if (flash > 0) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = flash > 0.45 ? 0.85 : 0.3; paint(); }
  c.restore();
}

// Draws the real sprite, anchored so the character's actual FEET (entry's
// scanned ink bounds — see scanInkBounds) land on feetY, not the bottom of
// the source canvas, which is usually many transparent rows lower. Returns
// the y of the visible content's top (both callers use this for the HP bar
// / role marker so their position doesn't care which branch drew the body
// beneath them, or how much padding that source image happened to carry).
function drawUnitSprite(g, entry, x, feetY, mirror, refH) {
  const { img, inkTop, inkBottom } = entry;
  const contentH = inkBottom - inkTop + 1;
  // Scale off the character's reference height, not this frame's own, so a
  // shorter pose draws shorter instead of being inflated back to SPRITE_H.
  const scale = SPRITE_H / (refH || contentH);
  const w = img.naturalWidth * scale, h = img.naturalHeight * scale;
  const drawY = feetY - inkBottom * scale; // top of the FULL (padded) image, in screen space
  const smooth = g.ctx.imageSmoothingEnabled;
  if (entry.pixel) g.ctx.imageSmoothingEnabled = false;
  if (mirror) {
    // Mirroring is how two drawn facings cover the board's four directions
    // (anim.js's facingFor). Flip about the sprite's own centre line, not the
    // canvas origin, or the unit lands on the far side of the board.
    g.ctx.save();
    g.ctx.translate(x, 0);
    g.ctx.scale(-1, 1);
    g.ctx.drawImage(img, -w / 2, drawY, w, h);
    g.ctx.restore();
  } else {
    g.ctx.drawImage(img, x - w / 2, drawY, w, h);
  }
  g.ctx.imageSmoothingEnabled = smooth;
  return feetY - contentH * scale; // top of the actual visible content, not the padded canvas
}
function drawUnitFallback(g, unit, x, feetY) {
  // An objective is a THING, not a person. Falling through to the humanoid
  // silhouette drew the cache as a third gang member standing very still,
  // which is a readability bug in a game whose whole promise is that you can
  // tell what is on the board.
  if (unit.faction === 'objective') return drawObjectiveBody(g, x, feetY);
  const isPlayer = unit.faction === 'player';
  const body = isPlayer ? PAL.PLAYER : PAL.ENEMY;
  const dark = isPlayer ? PAL.PLAYER_DK : PAL.ENEMY_DK;
  const bodyH = UNIT_H * 0.6, headR = 3.4;
  // legs/body — a flat trapezoid silhouette, Master-System-style hard edge
  g.p(x - 4, feetY - bodyH, 8, bodyH, dark);
  g.p(x - 3, feetY - bodyH - 1, 6, bodyH * 0.55, body);
  g.disc(x, feetY - bodyH - headR - 1, headR, body); // head
  g.diamond(x, feetY - bodyH * 0.4, 9, bodyH + 5, null, PAL.INK); // outline
  return feetY - bodyH - headR * 2 - 2;
}

// A strapped crate: a flat box in a hard black line, banded so it reads as
// slats rather than a grey slab — the house register (Master System sprite:
// flat fill inside a hard outline, the shape lives in the silhouette).
// A ring plus a reticle above it, in the objective colour. The crate body
// alone was not enough: this board is FULL of crates as cover, and a
// screenshot of the depot showed the cache reading as scenery — the same
// class of mistake as an extraction pad you cannot see.
function drawObjectiveMark(g, layout, state) {
  for (const u of state.units) {
    if (u.faction !== 'objective' || u.hp <= 0) continue;
    const p = toScreen(layout, u.x, u.y);
    const y = p.y - SPRITE_H * 0.75;
    g.diamond(p.x, p.y, TILE_W - 6, TILE_H - 3, null, PAL.OBJECTIVE_EDGE, 2);
    g.line(p.x - 7, y, p.x - 3, y, PAL.OBJECTIVE_EDGE, null, 2);
    g.line(p.x + 3, y, p.x + 7, y, PAL.OBJECTIVE_EDGE, null, 2);
    g.line(p.x, y - 4, p.x, y - 1, PAL.OBJECTIVE_EDGE, null, 2);
    g.line(p.x, y + 1, p.x, y + 4, PAL.OBJECTIVE_EDGE, null, 2);
  }
}

function drawObjectiveBody(g, x, feetY) {
  const h = UNIT_H * 0.85, w = 15;
  g.p(x - w / 2, feetY - h, w, h, PAL.COVER_FULL_DK);
  g.p(x - w / 2 + 1, feetY - h + 1, w - 2, h * 0.45, PAL.COVER_FULL);
  g.p(x - w / 2, feetY - h * 0.55, w, 1.5, PAL.INK);          // strap
  g.p(x - 1, feetY - h, 2, h, PAL.INK);                        // centre seam
  g.diamond(x, feetY - h * 0.5, w + 2, h + 3, null, PAL.INK);  // outline
  return feetY - h - 2;
}

// The source-tile glyph names the weapon's archetype (GDD §4 requires the
// attack type itself be visible, not just "something will happen here"): a
// wedge for melee, a tight burst diamond for a short-range weapon (shotgun),
// a plain dot for a steady long-range one (handgun) — three silhouettes, no
// two of the enemy roster's weapons draw the same one.
function weaponGlyph(g, x, y, weapon) {
  if (weapon.archetype === 'melee') {
    g.p(x - 2, y, 4, 1, PAL.TELEGRAPH);
    g.p(x - 1, y - 1, 2, 1, PAL.TELEGRAPH);
    g.p(x, y - 2, 1, 1, PAL.TELEGRAPH);
  } else if (weapon.range <= 2) {
    g.p(x - 2, y - 2, 4, 4, PAL.TELEGRAPH);
  } else {
    g.disc(x, y, 1.5, PAL.TELEGRAPH);
  }
}

// The route, not just the destination. A diamond on the tile an enemy will
// end up on says WHERE; it does not say that this particular body is the one
// going there, and with four enemies telegraphing at once the board became a
// scatter of markers nobody could attribute. A line from the unit's own feet
// to its destination, with an arrowhead, is the attribution.
function drawIntentPath(g, from, to, colour) {
  const dx = to.x - from.x, dy = to.y - from.y;
  const len = Math.hypot(dx, dy);
  if (len < 2) return;
  g.line(from.x, from.y - 2, to.x, to.y - 2, colour, [2, 3], 1);
  // Arrowhead, drawn as two short strokes swept back from the destination
  // along the path — cheap, and it survives being 3px long on a phone.
  const ux = dx / len, uy = dy / len, h = 5;
  g.line(to.x, to.y - 2, to.x - ux * h - uy * h * 0.6, to.y - 2 - uy * h + ux * h * 0.6, colour, null, 1);
  g.line(to.x, to.y - 2, to.x - ux * h + uy * h * 0.6, to.y - 2 - uy * h - ux * h * 0.6, colour, null, 1);
}

// A ring under whoever is acting right now, plus a caret above it. Drawn
// under the units (render()'s order) so it never covers a face.
function drawSpotlight(g, layout, state) {
  if (!state.actingUid) return;
  const u = state.units.find(x => x.uid === state.actingUid);
  if (!u || u.hp <= 0) return;
  const p = toScreen(layout, u.x, u.y);
  g.diamond(p.x, p.y, TILE_W + 4, TILE_H + 2, null, PAL.ACTING, 2);
  g.diamond(p.x, p.y, TILE_W - 4, TILE_H - 2, null, PAL.ACTING, 1);
  const top = p.y - SPRITE_H - 10;
  g.line(p.x - 4, top, p.x, top + 4, PAL.ACTING, null, 2);
  g.line(p.x + 4, top, p.x, top + 4, PAL.ACTING, null, 2);
}

// While an ability is armed the board is in a different mode and has to look
// like it: the move/attack overlays are gone (input.js clears them) and these
// take their place. A player who cannot tell which mode the board is in will
// tap and find out, which in a game about committed decisions is the one
// thing the UI must never make them do.
function drawAbilityTargets(g, layout, state) {
  const tiles = state.abilityTiles;
  if (!tiles || !tiles.length) return;
  const mark = (x, y) => g.diamond(x, y, TILE_W - 4, TILE_H - 2,
    PAL.ABILITY_HI, PAL.ABILITY_HI_EDGE, 2);
  for (const t of tiles) {
    if (t.self) {
      const u = state.units.find(x => x.uid === state.selected);
      if (u) { const p = toScreen(layout, u.x, u.y); mark(p.x, p.y); }
    } else if (t.all) {
      for (const uid of t.all) {
        const u = state.units.find(x => x.uid === uid);
        if (u) { const p = toScreen(layout, u.x, u.y); mark(p.x, p.y); }
      }
    } else if (t.uid) {
      const u = state.units.find(x => x.uid === t.uid);
      if (u) { const p = toScreen(layout, u.x, u.y); mark(p.x, p.y); }
    } else {
      const p = toScreen(layout, t.x, t.y);
      mark(p.x, p.y);
    }
  }
}

// A held gun, drawn on the unit holding it. Overwatch is the only thing in
// this game that happens on somebody else's turn, so it is the only posture
// that has to survive being looked at after the player stops thinking about
// it — a bracket over the head, still there when the enemy phase starts.
function drawOverwatch(g, layout, state) {
  if (!state.overwatch || !state.overwatch.size) return;
  for (const uid of state.overwatch) {
    const u = state.units.find(x => x.uid === uid);
    if (!u || u.hp <= 0) continue;
    const p = toScreen(layout, u.x, u.y);
    const y = p.y - SPRITE_H - 12;
    g.line(p.x - 6, y + 3, p.x - 6, y, PAL.ABILITY_HI_EDGE, null, 1);
    g.line(p.x - 6, y, p.x + 6, y, PAL.ABILITY_HI_EDGE, null, 1);
    g.line(p.x + 6, y, p.x + 6, y + 3, PAL.ABILITY_HI_EDGE, null, 1);
    g.disc(p.x, y + 2, 1.6, PAL.ABILITY_HI_EDGE);
  }
}

// The odds, on the board, over every target the selected operator could
// actually hit. Not a hover tooltip: touch has no hover, and a number you
// have to go and ask for is not the same promise as a number that is simply
// there. This is the hole v24 opened — momentum silently moved a hit chance
// the board never showed — and closing it is `MST_PARITY.md` §2.1.
// The extraction pads, drawn under everything else that moves. A mission
// objective the board does not show is a hidden win condition, which in a
// full-information game is the one unforgivable kind — the same reason v22
// had to put the survive-N counter in the topbar.
function drawExtraction(g, layout, state) {
  if (!state.extract || !state.extract.size) return;
  for (const k of state.extract) {
    const [x, y] = k.split(',').map(Number);
    const p = toScreen(layout, x, y);
    g.diamond(p.x, p.y, TILE_W - 2, TILE_H - 1, PAL.OBJECTIVE, PAL.OBJECTIVE_EDGE, 2);
    // A chevron pointing off the board: "out is this way", which a coloured
    // tile alone does not say.
    g.line(p.x - 5, p.y + 2, p.x, p.y - 3, PAL.OBJECTIVE_EDGE, null, 2);
    g.line(p.x + 5, p.y + 2, p.x, p.y - 3, PAL.OBJECTIVE_EDGE, null, 2);
  }
}

// The firing positions on offer, each labelled with the odds it would give.
// This is what replaced walking the operator to a tile the engine picked:
// the player is choosing where to fight from, so the board has to show what
// each choice is worth — a menu of positions with no numbers on it would be
// a worse version of the automatic behaviour, not a better one.
function drawAimTiles(g, layout, state) {
  const tiles = state.aimTiles;
  if (!tiles || !tiles.length) return;
  tiles.forEach((t, i) => {
    const p = toScreen(layout, t.x, t.y);
    const from = state.plan && state.plan.from, best = from ? from.x === t.x && from.y === t.y : i === 0;
    g.diamond(p.x, p.y, TILE_W - 4, TILE_H - 2, PAL.AIM_HI, best ? PAL.AIM_BEST : PAL.AIM_EDGE, best ? 3 : 1.5);
  });
}

// The blow and what the shove adds, kept apart: "1+1" says why it is not 1.
const harmOf = f => (f.shots > 1 ? `${f.damage}x${f.shots}` : f.extra ? `${f.damage}+${f.extra}` : `${f.damage}`);

function drawForecasts(g, layout, state) {
  const fc = state.forecasts;
  if (!fc || !fc.size) return;
  // With a target in hand the board answers for that one alone, from the tile
  // that is actually in the plan.
  const plan = state.plan, only = plan && plan.forecast ? plan.targetUid || plan.target : null;
  for (const [uid, base] of fc) {
    if (only && uid !== only) continue;
    const f = only ? plan.forecast : base;
    const u = state.units.find(x => x.uid === uid);
    if (!u || u.hp <= 0) continue;
    const p = toScreen(layout, u.x, u.y);
    const y = p.y - SPRITE_H - 16;
    const pct = Math.round(f.chance * 100);
    // "70% · 4" — odds then damage, the two numbers a decision needs. A
    // lethal shot says so in words, because arithmetic against a health bar
    // is exactly the work the player should not be doing.
    const label = f.lethal ? `${pct}% KILL` : `${pct}% · ${harmOf(f)}`;
    g.ctx.save();
    g.ctx.font = 'bold 8px monospace';
    g.ctx.textAlign = 'center';
    const w = g.ctx.measureText(label).width + 6;
    g.ctx.fillStyle = 'rgba(7,8,11,0.82)';
    g.ctx.fillRect(p.x - w / 2, y - 8, w, 10);
    g.ctx.fillStyle = f.lethal ? PAL.FORECAST_LETHAL : PAL.FORECAST;
    g.ctx.fillText(label, p.x, y);
    g.ctx.restore();
  }
}

// Where the next rivals are coming in, marked a round before they land. A
// spawn the player could not see coming would break the promise the rest of
// this board keeps — so the tile is drawn, the arrival is named, and the
// round it lands on is on the marker.
function drawArrivals(g, layout, state) {
  const due = incomingArrivals(state);
  if (!due.length) return;
  for (const r of due) {
    const p = toScreen(layout, r.x, r.y);
    g.diamond(p.x, p.y, TILE_W - 4, TILE_H - 2, PAL.ARRIVAL, PAL.ARRIVAL_EDGE, 2);
    // A downward chevron: something is dropping in here.
    g.line(p.x - 5, p.y - 6, p.x, p.y - 1, PAL.ARRIVAL_EDGE, null, 2);
    g.line(p.x + 5, p.y - 6, p.x, p.y - 1, PAL.ARRIVAL_EDGE, null, 2);
  }
}

// The arrivals' labels, over the bodies — same split as the aim labels, and
// for the same reason a screenshot taught: a marker under a sprite is a
// marker nobody reads.
function drawArrivalLabels(g, layout, state) {
  const due = incomingArrivals(state);
  if (!due.length) return;
  for (const r of due) {
    const p = toScreen(layout, r.x, r.y);
    const def = (state.enemyDefs || []).find(e => e.id === r.enemy);
    const wait = r.round - state.round;
    const label = wait <= 0 ? `${def ? def.name : 'RIVAL'} ARRIVING` : `${def ? def.name : 'RIVAL'} · NEXT ROUND`;
    g.ctx.save();
    g.ctx.font = 'bold 8px monospace';
    g.ctx.textAlign = 'center';
    const w = g.ctx.measureText(label).width + 6;
    const y = p.y - TILE_H - 4;
    g.ctx.fillStyle = 'rgba(7,8,11,0.9)';
    g.ctx.fillRect(p.x - w / 2, y - 8, w, 11);
    g.ctx.strokeStyle = PAL.ARRIVAL_EDGE; g.ctx.lineWidth = 1;
    g.ctx.strokeRect(p.x - w / 2, y - 8, w, 11);
    g.ctx.fillStyle = PAL.ARRIVAL_EDGE;
    g.ctx.fillText(label, p.x, y);
    g.ctx.restore();
  }
}

// FOCUS. With five or six rivals telegraphing at once the board carries five
// or six paths, five or six rings and five or six glyphs, all in one colour
// at one weight — every frame correct and the whole unreadable. Selecting an
// operator now says which of those are AIMED AT THEM: the rest stay drawn,
// because a plan you cannot see is worse than a plan you have to squint at,
// but they drop back so the ones that matter to the decision you are making
// come forward. Nothing is hidden and nothing is added; only the weight
// changes, which is the one edit that cannot cost information.
function threatAlpha(state, intent) {
  if (!state.selected) return 1;
  return intent.targetUid === state.selected ? 1 : 0.28;
}

function drawTelegraph(g, layout, state) {
  for (const [uid, intent] of state.telegraph) {
    const enemy = state.units.find(u => u.uid === uid);
    if (!enemy || enemy.hp <= 0 || !intent.moveTo) continue;
    g.ctx.save();
    g.ctx.globalAlpha = threatAlpha(state, intent);
    const at = toScreen(layout, intent.moveTo.x, intent.moveTo.y);
    drawIntentPath(g, toScreen(layout, enemy.x, enemy.y), at, PAL.TELEGRAPH);
    if (intent.type === 'attack') {
      const target = state.units.find(u => u.uid === intent.targetUid);
      if (target) {
        const tp = toScreen(layout, target.x, target.y);
        // dash rhythm also carries range: tight for melee/short, long for a
        // steady handgun shot — one more read a glance can pick up.
        const dash = enemy.weapon.archetype === 'melee' ? [1, 1] : enemy.weapon.range <= 2 ? [3, 1] : [2, 2];
        g.line(at.x, at.y - UNIT_H * 0.4, tp.x, tp.y - UNIT_H * 0.3, PAL.TELEGRAPH, dash, 2);
        g.diamond(tp.x, tp.y, TILE_W - 6, TILE_H - 3, null, PAL.TELEGRAPH, 2);
        // Where it sends you, off the rival's own preview.
        const blow = (intent.preview || []).find(e => e.type === 'attack' && e.attackerUid === uid);
        drawShove(g, layout, blow && blow.forecast.shove, PAL.TELEGRAPH);
      }
      weaponGlyph(g, at.x, at.y - UNIT_H - 7, enemy.weapon);
    } else if (intent.type === 'reload') {
      // An open bracket over the destination — deliberately NOT the attack
      // marker, because the whole value of telegraphing a reload is that the
      // player can tell at a glance which rivals cannot hurt them this turn.
      g.diamond(at.x, at.y, TILE_W - 8, TILE_H - 4, null, PAL.AMMO, 2);
      g.line(at.x - 5, at.y - TILE_H * 0.9, at.x + 5, at.y - TILE_H * 0.9, PAL.AMMO, null, 2);
      g.line(at.x - 5, at.y - TILE_H * 0.9, at.x - 5, at.y - TILE_H * 0.9 + 3, PAL.AMMO, null, 2);
      g.line(at.x + 5, at.y - TILE_H * 0.9, at.x + 5, at.y - TILE_H * 0.9 + 3, PAL.AMMO, null, 2);
    } else if (intent.type === 'move') {
      g.disc(at.x, at.y, 1.5, PAL.TELEGRAPH);
    }
    g.ctx.restore();
  }
}

// The damage badge, over the operator it is coming to. Drawn after every
// telegraph so it sits on top of the paths and rings rather than under them,
// and drawn for the TOTAL rather than per attacker: two rivals each taking
// half your health is the case that kills you and the case a per-attack
// marker hides. LETHAL is spelled out because a number you have to compare
// against a health bar you also have to find is two reads, not one.
function drawThreatBadges(g, layout, state, threats) {
  for (const [uid, t] of threats) {
    const u = state.units.find(x => x.uid === uid);
    if (!u || u.hp <= 0) continue;
    // Only what is coming for the CREW. A rival about to be hit by another
    // rival is not a thing that happens, and a badge over an enemy would read
    // as damage you are about to deal.
    if (u.faction !== 'player') continue;
    const { x, y } = toScreen(layout, u.x, u.y);
    const text = t.lethal ? 'LETHAL' : `-${t.total}`;
    const top = y - SPRITE_H - 9;
    g.ctx.save();
    g.ctx.font = `bold ${t.lethal ? 7 : 8}px monospace`;
    const w = g.ctx.measureText(text).width + 6;
    g.ctx.fillStyle = 'rgba(7,8,11,0.85)';
    g.ctx.fillRect(x - w / 2, top - 7, w, 10);
    g.ctx.strokeStyle = PAL.TELEGRAPH;
    g.ctx.lineWidth = 1;
    g.ctx.strokeRect(x - w / 2, top - 7, w, 10);
    g.ctx.fillStyle = t.lethal ? PAL.HP_BAD : PAL.TELEGRAPH;
    g.ctx.textAlign = 'center';
    g.ctx.textBaseline = 'alphabetic';
    g.ctx.fillText(text, x, top + 1);
    g.ctx.restore();
  }
}

// A weapon-swap drop (combat.js's state.drops): a small pulseless marker on
// the floor tile — the weaponGlyph itself is the telegraph for WHICH weapon
// it is, same glyph language drawTelegraph already uses for an enemy's
// planned attack, so a player who has learned that vocabulary reads this one
// for free instead of a fourth icon language.
function drawDrop(g, layout, drop, weaponDefs) {
  const { x, y } = toScreen(layout, drop.x, drop.y);
  g.diamond(x, y, TILE_W * 0.5, TILE_H * 0.5, null, PAL.TELEGRAPH);
  if (drop.trinketId) {
    // A trinket has no weapon glyph to borrow, and inventing a per-item icon
    // would be a fifth icon language for five flat stat bumps. One mark for
    // "something small, worth picking up" is the honest amount of detail —
    // what it does is told in the toast when you take it.
    g.p(x - 3, y - 1, 6, 2, PAL.HP_GOOD);
    g.p(x - 1, y - 3, 2, 6, PAL.HP_GOOD);
    return;
  }
  const weapon = weaponDefs.find(w => w.id === drop.weaponId);
  if (weapon) drawArm(g.ctx, weapon.id, x, y - 5, 17);
}

// The keyboard/gamepad cursor (input.js) — a double-ringed reticle, visually
// distinct from the single-outline selected/move/attack highlights. Only
// drawn once a key or a pad has actually been used (input.js's cursorActive
// flag): a cursor nobody asked for is just noise for a mouse/touch player.
function drawCursor(g, layout, state) {
  if (!state.cursor) return;
  const { x, y } = toScreen(layout, state.cursor.x, state.cursor.y);
  g.diamond(x, y, TILE_W - 4, TILE_H, null, PAL.CURSOR);
  g.diamond(x, y, TILE_W - 12, TILE_H - 6, null, PAL.CURSOR);
}

// How many real pixels the canvas carries per board pixel. main.js sizes the
// backing store; this reads the factor back off it so every draw call below
// can keep working in plain board units and know nothing about it.
//
// WHY IT IS NOT 1. The character plates are 288px ILLUSTRATIONS (9-12k
// colours — art-src/sprites/README.md is explicit that they were cut for
// illustration fidelity, not retro pixel art). At SS=1 the board is ~320px
// wide, a plate is nearest-neighbour downscaled 6.3x to SPRITE_H, and then
// CSS magnifies that back up ~3x on a phone. The detail is thrown away once
// and the loss is then enlarged — which is what "very pixelated" was.
// Supersampling keeps the art's own resolution instead of discarding it.
// v50: 8 on a tablet or a desktop, so a person is 232 real pixels tall there,
// about what they were painted at. A phone cannot show that and gets 6.
const fine = () => (typeof screen === 'undefined' ? true : Math.min(screen.width, screen.height) * (globalThis.devicePixelRatio || 1) >= 1300 || Math.min(screen.width, screen.height) >= 700);
// A picture board is three times the size of a block, so it gets fewer to a unit.
export let SUPERSAMPLE = fine() ? 8 : 6;
const BLOCK_SS = SUPERSAMPLE;
export const sampleFor = layout => (SUPERSAMPLE = layout.place ? (fine() ? 5 : 4) : BLOCK_SS);

import { bridgeDue } from './floor.js?v=1';
import { drawArm } from './arms.js?v=1';

export function render(canvas, state, layout, anim = null) {
  lastRenderArgs = { canvas, state, layout, anim };
  const ctx = canvas.getContext('2d');
  const ss = canvas.width / layout.width || 1;
  ctx.setTransform(ss, 0, 0, ss, 0, 0);
  // Smoothing ON now that a downscale is gentle rather than brutal: at SS=3 a
  // plate lands at ~138px instead of 46, so averaging reads as detail. Tried
  // and rejected: a high-quality resample at SS=1 (LANCZOS-equivalent) rings
  // badly against the plates' hard alpha edge and speckles colour along the
  // silhouette — worse than the nearest-neighbour it replaced.
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  const g = pen(ctx);
  ctx.clearRect(0, 0, layout.width, layout.height);
  const slab = slabFor(layout);
  if (slab) ctx.drawImage(slab, 0, 0, layout.width, layout.height);
  // What is being weighed, not what is: the plan the player is looking at,
  // its ghost, and the rivals' answer to it (input.js, state.plan).
  const plan = state.turn === 'player' ? state.plan : null, view = afterPlan(state, plan);
  // Under the move/attack highlights: a highlight has to stay readable OVER a
  // hazard, since "can I reach that tile" and "what does it cost me" are two
  // different questions the player asks in that order.
  drawHazards(g, layout, state.hazards);
  drawExtraction(g, layout, state);
  drawArrivals(g, layout, state);
  drawObjectiveMark(g, layout, state);
  if (state.floor) drawPlace(g, layout, state);
  drawHighlights(g, layout, state);
  drawAimTiles(g, layout, state);
  drawAbilityTargets(g, layout, state);
  // Under the props and bodies, over the highlights: the ring belongs on the
  // ground the unit is standing on, not painted across its chest.
  drawSpotlight(g, layout, state);
  if (plan) drawPlanPath(g, layout, state, plan);

  const props = coverNow(state, anim);
  for (const p of props) if (p.stage === 'debris') drawProp(g, layout, p.x, p.y, false, p.art, 'debris');
  const drawables = [
    ...props.filter(p => p.stage !== 'debris').map(p => ({ depth: p.x + p.y, draw: () => drawProp(g, layout, p.x, p.y, p.tall, p.art, p.stage) })),
    ...hazardDrawables(g, layout, state.hazards),
    ...(layout.place ? [] : dressing(layout.block, state.grid.cols, state.grid.rows)).map(d => ({ depth: -9 + d.x * 0.01, draw: () => drawProp(g, layout, d.x, d.y, true, d.art) })),
    ...ghostOf(g, layout, state, plan),
    ...(state.drops || []).map(d => ({ depth: d.x + d.y, draw: () => drawDrop(g, layout, d, state.weaponDefs) })),
    // A unit at hp 0 keeps drawing for as long as its death clip is playing —
    // filtered on hp alone the corpse vanishes on the very frame the clip
    // starts, and the death animation is never seen at all.
    ...state.units.filter(u => (u.hp > 0 || (anim && (anim.isDying(u) || anim.hpFor(u) > 0))) && !(anim && anim.gone && anim.gone(u))).map(u => ({
      // The fallen lie under whoever stands on or behind their tile.
      depth: u.x + u.y - (u.hp > 0 ? 0 : 0.6),
      draw: () => drawUnit(g, layout, u, state.selected === u.uid, anim),
    })),
  ].sort((a, b) => a.depth - b.depth);
  for (const d of drawables) d.draw();
  // And again over whatever they would walk behind, thin enough to see through.
  if (plan) { ctx.save(); ctx.globalAlpha = 0.45; drawPlanPath(g, layout, state, plan); ctx.restore(); }
  if (anim) for (const f of anim.effects()) drawEffect(g, layout, f, state);

  // While a blow is being played out the picture is of the blow, and nothing else.
  const playing = !!(state.floor && anim && anim.busyFor && anim.busyFor() > 0);
  if (state.turn === 'player' && !playing) {
    drawTelegraph(g, layout, view);
    if (plan && plan.forecast) { if (plan.forecast.route) drawRoute(g, layout, state, plan.forecast); else drawShove(g, layout, plan.forecast.shove, PAL.AIM_BEST); }
    if (plan && plan.ways && plan.ways.length > 1) drawWays(g, layout, plan);
    if (state.floor) drawShields(g, layout, state);
    if (state.floor) drawTurning(g, layout, plan && plan.after ? plan.after.turning || [] : state.turning || [], view);
    drawThreatBadges(g, layout, view, plan && plan.after ? plan.after.threats : incomingThreats(state));
    drawForecasts(g, layout, state);
    drawArrivalLabels(g, layout, state);
    drawOverwatch(g, layout, state);
    drawCursor(g, layout, state);
  }

  // Damage numbers last, above every unit and overlay: a number that a
  // later-drawn sprite paints over is a number the player does not read.
  if (anim) for (const f of anim.floaters()) drawFloater(g, layout, f);
}

// What a blow throws off: a drawn star, hard-edged and gone in a few frames.
// A burst is a shape here, not a particle system. Points are [angle, reach].
const SPIKES = [1, 0.42, 0.74, 0.36, 0.92, 0.4, 0.66, 0.34, 1.05, 0.44, 0.78, 0.38, 0.88, 0.4, 0.7, 0.36];
function star(c, x, y, r, inks, turn = 0, wide = 1) {
  inks.forEach((ink, k) => {
    const q = r * [1.16, 1, 0.66, 0.34][k]; c.fillStyle = ink; c.beginPath();
    SPIKES.forEach((d, i) => { const a = turn + i / SPIKES.length * Math.PI * 2; c.lineTo(x + Math.cos(a) * q * d * wide, y + Math.sin(a) * q * d); });
    c.closePath(); c.fill();
  });
}
const FX_INKS = [PAL.INK, '#f08a34', '#ffd27a', '#fffbe8'];
// Bits of the thing that broke, thrown out and down. They land and stay down.
function drawChunks(g, layout, f, state) {
  const { x, y } = toScreen(layout, f.gx, f.gy), p = streetOf(state).get(`${f.gx},${f.gy}`);
  const entry = p && imageCache.get(`art-src/sprites/props/${p.art}.png`), rnd = dice(tileSeed(f.gx, f.gy) + 7);
  const inks = entry && entry.loaded ? chunkInks(entry) : ['#8a8f97', '#5a5f68'];
  for (let i = 0; i < f.n; i++) {
    const a = rnd() * Math.PI * 2, d = 8 + rnd() * 16, up = 10 + rnd() * 16, s = rnd() < 0.4 ? 2 : 1.5, land = Math.min(1, f.k * (1.1 + rnd() * 0.5));
    if (f.k > 0.75 && i % 2) continue;
    const cx = x + Math.cos(a) * d * land, cy = y + Math.sin(a) * d * 0.5 * land - 6 * (1 - land) - up * 4 * land * (1 - land);
    g.ctx.save(); g.ctx.translate(cx, cy); g.ctx.rotate(a * 3 + land * 5);
    g.ctx.fillStyle = PAL.INK; g.ctx.fillRect(-s * 0.8 - 0.3, -s * 0.5 - 0.3, s * 1.6 + 0.6, s + 0.6);
    g.ctx.fillStyle = inks[i % inks.length]; g.ctx.fillRect(-s * 0.8, -s * 0.5, s * 1.6, s); g.ctx.restore();
  }
}
function chunkInks(entry) {
  if (entry.inks) return entry.inks;
  const c = document.createElement('canvas'); c.width = 8; c.height = 8;
  const cx = c.getContext('2d', { willReadFrequently: true });
  cx.drawImage(entry.img, entry.inkLeft, entry.inkTop, entry.inkRight - entry.inkLeft + 1, entry.inkBottom - entry.inkTop + 1, 0, 0, 8, 8);
  const d = cx.getImageData(0, 0, 8, 8).data, out = [];
  for (let i = 0; i < 64; i += 5) if (d[i * 4 + 3] > 200) out.push(`rgb(${d[i * 4]},${d[i * 4 + 1]},${d[i * 4 + 2]})`);
  return (entry.inks = out.length ? out : ['#8a8f97']);
}

// WHERE THE SHOVE PUTS THEM (v48). An arrow from the body to where it will lie,
// arced when it is thrown over somebody, and a burst on whatever it hits.
function drawShove(g, layout, shove, ink) {
  if (!shove) return;
  const a = toScreen(layout, shove.from.x, shove.from.y), b = toScreen(layout, shove.to.x, shove.to.y), c = g.ctx;
  const hit = shove.crash && toScreen(layout, shove.crash.x, shove.crash.y);
  const end = hit && shove.crash.into !== 'low' ? { x: (b.x + hit.x) / 2, y: (b.y + hit.y) / 2 } : b;
  if (end.x !== a.x || end.y !== a.y) {
    const mid = { x: (a.x + end.x) / 2, y: (a.y + end.y) / 2 - (shove.thrown ? 26 : 0) };
    const ux = end.x - mid.x, uy = end.y - mid.y, l = Math.hypot(ux, uy) || 1, dx = ux / l, dy = uy / l;
    for (const [col, lw] of [[PAL.INK, 4.5], [ink, 2]]) {
      c.strokeStyle = col; c.lineWidth = lw * THIN; c.lineCap = 'round'; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(a.x, a.y); c.quadraticCurveTo(mid.x, mid.y, end.x, end.y); c.stroke();
      c.beginPath(); c.moveTo(end.x - dx * 6 - dy * 4, end.y - dy * 6 + dx * 4); c.lineTo(end.x, end.y); c.lineTo(end.x - dx * 6 + dy * 4, end.y - dy * 6 - dx * 4); c.stroke();
    }
    c.lineCap = 'butt'; c.lineJoin = 'miter';
  }
  if (hit) star(c, end.x, end.y, 7, [PAL.INK, ink, '#fffbe8']);
}
// ── New York: where a body goes, and what the place does ───────────
const wading = (layout, unit, off) => layout.wet && layout.wet.has(`${Math.round(unit.x + (off ? off.gx : 0))},${Math.round(unit.y + (off ? off.gy : 0))}`) && !(off && off.lift);
const PASS_INKS = ['#ffe9a8', '#ffb84a', '#ff7a4a', '#ff4a7a'];
function arrow(c, a, b, ink, lift, wide = 2.4) {
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - lift * 2 }, ux = b.x - mid.x, uy = b.y - mid.y, l = Math.hypot(ux, uy) || 1, dx = ux / l, dy = uy / l;
  c.lineCap = c.lineJoin = 'round';
  for (const [col, lw] of [[PAL.INK, wide * 2.1], [ink, wide]]) {
    c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(a.x, a.y); c.quadraticCurveTo(mid.x, mid.y, b.x, b.y); c.stroke();
    c.beginPath(); c.moveTo(b.x - dx * 6 - dy * 4, b.y - dy * 6 + dx * 4); c.lineTo(b.x, b.y); c.lineTo(b.x - dx * 6 + dy * 4, b.y - dy * 6 - dx * 4); c.stroke();
  }
  c.lineCap = 'butt'; c.lineJoin = 'miter';
  return { x: (a.x + 2 * mid.x + b.x) / 4, y: (a.y + 2 * mid.y + b.y) / 4 };
}
function tag(c, x, y, text, ink, back = 'rgba(7,8,11,.9)') {
  c.font = 'bold 8px ui-rounded, sans-serif'; c.textAlign = 'center'; const w = c.measureText(text).width + 7;
  c.fillStyle = back; c.beginPath(); c.roundRect(x - w / 2, y - 6, w, 11, 3); c.fill(); c.fillStyle = ink; c.fillText(text, x, y + 2.5);
}
function drawRoute(g, layout, state, f) {
  const c = g.ctx; let last = null;
  const at = t => { const p = toScreen(layout, t.x, t.y); return { x: p.x, y: p.y - 7 }; };
  f.route.forEach((leg, i) => {
    const ink = PASS_INKS[Math.min(i, 3)], next = f.route[i + 1], a = at(leg.from), b = at(next ? next.from : leg.to);
    if (a.x === b.x && a.y === b.y) return;
    const m = arrow(c, a, b, ink, i ? 13 : 7, 2.2 + i * 0.5); last = { ...b, to: leg.to };
    if (i) { c.fillStyle = PAL.INK; c.beginPath(); c.arc(m.x, m.y, 6.5, 0, 7); c.fill(); c.fillStyle = ink; c.beginPath(); c.arc(m.x, m.y, 5.2, 0, 7); c.fill(); c.fillStyle = PAL.INK; c.font = 'bold 8px sans-serif'; c.textAlign = 'center'; c.fillText(String(i), m.x, m.y + 2.8); }
  });
  if (!last) return;
  const hz = state.hazards.get(`${last.to.x},${last.to.y}`), crash = f.shove && f.shove.crash;
  if (hz && hz.lethal) tag(c, last.x, last.y - 10, hz.name.toUpperCase(), '#ffcf5a');
  else if (crash) star(c, last.x, last.y, 7, [PAL.INK, '#ff7a4a', '#fffbe8']);
}
// The other ways it could end: a dot on each, which is also what to tap.
function drawWays(g, layout, plan) {
  plan.ways.forEach((w, i) => {
    if (i === plan.way) return; const p = toScreen(layout, w.end.x, w.end.y);
    g.ctx.fillStyle = PAL.INK; g.ctx.beginPath(); g.ctx.arc(p.x, p.y, 5, 0, 7); g.ctx.fill(); g.ctx.fillStyle = w.forecast.lethal ? '#ff4a7a' : '#ffe9a8'; g.ctx.beginPath(); g.ctx.arc(p.x, p.y, 3.4, 0, 7); g.ctx.fill();
  });
}
// Taking cover, the way it is read everywhere else: a shield on the side that is
// covered, full behind something tall and half behind something low.
function drawShields(g, layout, state) {
  const u = state.units.find(q => q.uid === state.selected); if (!u || u.hp <= 0) return;
  const at = state.plan && state.plan.ghost || u, c = g.ctx;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const k = `${at.x + dx},${at.y + dy}`, hard = state.fullCover.has(k); if (!hard && !state.partialCover.has(k)) continue;
    const p = toScreen(layout, at.x, at.y), x = p.x + (dx - dy) * 11, y = p.y + (dx + dy) * 5.5 - 3, d = new Path2D(`M${x - 4} ${y - 5} L${x} ${y - 6.5} L${x + 4} ${y - 5} L${x + 4} ${y} Q${x + 3} ${y + 4} ${x} ${y + 5.5} Q${x - 3} ${y + 4} ${x - 4} ${y} Z`);
    c.lineJoin = 'round'; c.strokeStyle = PAL.INK; c.lineWidth = 3; c.stroke(d); c.fillStyle = '#274a66'; c.fill(d); c.save(); c.clip(d); c.fillStyle = '#8fe3ff'; c.fillRect(x - 5, hard ? y - 8 : y - 0.5, 10, 16); c.restore();
  }
}
// The water's way, the low bridge when it is due, and where moving cover goes next.
function drawPlace(g, layout, state) {
  const F = state.floor, c = g.ctx;
  if (F.water) for (const k of F.water.tiles) {
    const [x, y] = k.split(',').map(Number); if ((x + y) % 2) continue;
    const a = toScreen(layout, x - 0.18 * F.water.dx, y - 0.18 * F.water.dy), b = toScreen(layout, x + 0.18 * F.water.dx, y + 0.18 * F.water.dy);
    c.strokeStyle = 'rgba(230,255,210,.75)'; c.lineWidth = 1.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(a.x - 1, a.y - 4); c.lineTo(b.x, b.y); c.lineTo(a.x - 6, a.y + 1.5); c.stroke(); c.lineCap = 'butt';
  }
  const due = bridgeDue(state);
  if (due === 0) for (const [k, z] of F.z) if (z > F.bridge.above) { const [x, y] = k.split(',').map(Number), p = toScreen(layout, x, y); g.diamond(p.x, p.y, TILE_W - 3, TILE_H - 1.5, 'rgba(255,74,60,.2)', 'rgba(255,110,90,.55)', 1); }
  for (const m of state.movers || []) {
    const n = m.path[(m.i + 1) % m.path.length], p = toScreen(layout, n[0], n[1]);
    c.setLineDash([3, 2.5]); g.diamond(p.x, p.y, TILE_W - 5, TILE_H - 2.5, 'rgba(255,226,150,.1)', '#ffe296', 1.4); c.setLineDash([]);
  }
}
// Who will be moved when the round turns, and what it costs them.
function drawTurning(g, layout, list, view) {
  for (const t of list) {
    const u = view.units.find(q => q.uid === t.uid); if (!u || u.hp <= 0) continue;
    const a = toScreen(layout, t.from.x, t.from.y), b = toScreen(layout, t.x, t.y), ink = t.why === 'water' ? '#9dffb0' : '#ff8a6a';
    if (a.x !== b.x || a.y !== b.y) arrow(g.ctx, { x: a.x, y: a.y - 3 }, { x: b.x, y: b.y - 3 }, ink, 3, 1.8);
    if (u.faction === 'player' || t.killed) tag(g.ctx, b.x, b.y - 11, t.killed ? 'GONE' : t.damage ? `-${t.damage}` : 'CARRIED', t.killed ? '#ff6a5e' : ink);
  }
}

// ── the plan ───────────────────────────────────────────────────────
function afterPlan(state, plan) {
  if (!plan || !plan.after) return state;
  const to = plan.ghost;
  return { ...state, telegraph: plan.after.telegraph,
    units: to ? state.units.map(u => (u.uid === plan.uid ? { ...u, x: to.x, y: to.y } : u)) : state.units };
}
function drawPlanPath(g, layout, state, plan) {
  if (!plan.path || plan.path.length < 2) return;
  const c = g.ctx, pts = plan.path.map(t => toScreen(layout, t.x, t.y)), end = pts[pts.length - 1];
  for (const [col, lw] of [[PAL.INK, 5], ['#fff4cf', 2.5]]) {
    c.strokeStyle = col; c.lineWidth = lw * THIN; c.lineJoin = 'round'; c.lineCap = 'round';
    c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.stroke();
  }
  c.lineCap = 'butt'; c.lineJoin = 'miter';
  g.diamond(end.x, end.y, TILE_W - 3, TILE_H - 1.5, 'rgba(255,244,207,0.35)', '#fff4cf', 2);
}
// Where they would be standing, drawn through.
function ghostOf(g, layout, state, plan) {
  const u = plan && plan.ghost && state.units.find(x => x.uid === plan.uid);
  if (!u || (u.x === plan.ghost.x && u.y === plan.ghost.y)) return [];
  return [{ depth: plan.ghost.x + plan.ghost.y, draw: () => {
    g.ctx.save(); g.ctx.globalAlpha = 0.62;
    drawUnit(g, layout, { ...u, x: plan.ghost.x, y: plan.ghost.y }, false, lastRenderArgs.anim);
    g.ctx.restore();
  } }];
}

function drawEffect(g, layout, f, state) {
  if (f.kind === 'chunks') return drawChunks(g, layout, f, state);
  const at = toScreen(layout, f.gx, f.gy), c = g.ctx;
  if (f.kind === 'throw') {
    const b = toScreen(layout, f.to.x, f.to.y), x = at.x + (b.x - at.x) * f.k, y = at.y + (b.y - at.y) * f.k - SPRITE_H * 0.55;
    c.save(); c.translate(x, y); c.rotate(f.k * 14); drawArm(c, f.arm, 0, 0, f.arm === 'stars' ? 9 : 11); c.restore(); return;
  }
  if (f.kind === 'tracer') {
    const b = toScreen(layout, f.to.x, f.to.y); c.strokeStyle = `rgba(255,240,190,${1 - f.k})`; c.lineWidth = 1.6; c.beginPath(); c.moveTo(at.x + (b.x - at.x) * 0.2, at.y + (b.y - at.y) * 0.2 - SPRITE_H * 0.55); c.lineTo(b.x, b.y - SPRITE_H * 0.5); c.stroke(); return;
  }
  if (f.kind === 'slash') {
    c.save(); c.translate(at.x, at.y - SPRITE_H * 0.5); c.scale(f.dir, 1); c.rotate(-0.5); c.globalAlpha = 1 - f.k * f.k;
    for (const [ink, w] of [[PAL.INK, 6], ['#fffbe8', 3.6]]) { c.strokeStyle = ink; c.lineWidth = w * (1 - f.k * 0.7); c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, 13 + f.k * 3, -1.9, -1.9 + 2.9 * Math.min(1, f.k * 2.4)); c.stroke(); }
    c.restore(); return;
  }
  if (f.kind === 'gate') {
    const img = getImage(blockSrc(layout.place.gate)); if (!img) return;
    const p = toScreen({ ...layout, z: null }, 24 - f.k * 32, 1); c.drawImage(img, p.x - 100, p.y - 1.7 * RISE - 100, 200, 200); return;
  }
  if (f.kind === 'word') {
    const s = f.k < 0.18 ? 0.5 + f.k / 0.18 * 0.7 : 1.2 - Math.min(1, (f.k - 0.18) / 0.2) * 0.2;
    c.save(); c.translate(at.x, at.y - SPRITE_H - 16 - f.k * 8); c.rotate(-0.09); c.scale(s * (f.small ? 0.8 : 1), s * (f.small ? 0.8 : 1)); c.globalAlpha = f.k > 0.75 ? (1 - f.k) * 4 : 1; c.font = '900 13px ui-rounded, "Trebuchet MS", sans-serif'; c.textAlign = 'center'; c.lineJoin = 'round';
    c.strokeStyle = PAL.INK; c.lineWidth = 5; c.strokeText(f.text, 0, 0); c.fillStyle = f.ink || '#ffcf5a'; c.fillText(f.text, 0, 0); c.restore(); return;
  }
  if (f.kind === 'dust') {
    c.fillStyle = `rgba(150,142,132,${0.5 * (1 - f.k)})`;
    for (const [dx, dy, r] of [[-5, 0, 2.2], [4, 1, 2.6], [-1, -1, 1.8], [7, -1, 1.6], [-8, 1, 1.5]]) {
      c.beginPath(); c.ellipse(at.x + dx * (0.5 + f.k * 0.9), at.y - 1 + dy - f.k * 4, r * (0.6 + f.k), r * (0.45 + f.k * 0.7), 0, 0, Math.PI * 2); c.fill();
    }
    return;
  }
  const size = { spark: 6, burst: 12, muzzle: 8 }[f.kind];
  if (!size) return;
  // Two sizes, never a smooth zoom: it is drawn big, then it is breaking up.
  const cx = at.x + (f.kind === 'muzzle' ? f.dir * 14 : 0), cy = at.y - SPRITE_H * 0.55, late = f.k > 0.4;
  c.save(); c.globalAlpha = late ? 1 - (f.k - 0.4) / 0.6 : 1;
  star(c, cx, cy, size * (late ? 1.25 : 1), late ? FX_INKS.slice(0, 3) : FX_INKS, late ? 0.3 : 0, f.kind === 'muzzle' ? 1.5 : 1);
  c.restore();
}

// A hit's damage, rising and fading off the tile it landed on. Colour carries
// the outcome the same way the rest of this game does — the two faction
// colours are already spoken for, so a kill gets the HP bar's own BAD red and
// a miss gets muted ink, which is what a non-event should look like.
function drawFloater(g, layout, f) {
  const { x, y } = toScreen(layout, f.gx, f.gy);
  const rise = 16 + f.k * 20;
  const alpha = f.k < 0.15 ? f.k / 0.15 : 1 - (f.k - 0.15) / 0.85;
  const colour = f.kind === 'kill' ? PAL.HP_BAD : f.kind === 'miss' ? PAL.UI_DIM : '#ffffff';
  g.ctx.save();
  g.ctx.globalAlpha = Math.max(0, alpha);
  g.ctx.font = `bold ${f.kind === 'miss' ? 7 : 9}px monospace`;
  g.ctx.textAlign = 'center';
  g.ctx.lineWidth = 3;
  g.ctx.strokeStyle = PAL.INK;   // ink halo, so a number stays legible over any tile
  g.ctx.strokeText(f.text, x, y - SPRITE_H - rise);
  g.ctx.fillStyle = colour;
  g.ctx.fillText(f.text, x, y - SPRITE_H - rise);
  g.ctx.restore();
}
