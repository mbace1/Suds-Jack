// TOKO MIDORI GAMES — the logotype and the lockups.
//
// A condensed squarish grotesque, tight, in three lines that stack almost
// solid, with the face to its left. That pairing — face, gap, three lines, ™ —
// is the primary lockup: the thing that goes on a title screen, a cartridge,
// or a business card.
//
// The logotype is DRAWN, not set — see wordmark.js. It only ever says three
// words, so those words are outlines rather than a font, which is how a
// logotype works anyway and keeps the kit's no-external-assets promise.

import { TOKO, TYPE, VOICE, SHEET } from './palette.js';
import { fillMaster, masterBounds, drawMasterBadge } from './master.js';
import { drawBadge, svgBadge } from './face.js';
import { drawWord, widthOf, drawBlock, svgBlock, LOGO, M as WM } from './wordmark.js';

// Nothing is substituted any more — the letterforms are ours and are drawn.
// Kept as an export because the board still asks.
export const substituted = () => false;

function font(size) {
  return `${TYPE.weight} ${size}px ${TYPE.family}`;
}

// ── the logotype ─────────────────────────────────────────────────────────

// Three lines, stacked tight. Returns the block's measured size.
//
// The three lines are the OWNER'S BLOCK (wordmark.js LOGO, traced from their
// original): Toko set larger, Midori and Games under it, all three flush on
// both sides. It stands as tall as three lines of `size` at the old leading,
// so every caller keeps its layout. The original carries no ™, so neither does
// the block unless asked (`tm: true`).
export function drawLogotype(ctx, x, y, size, opts = {}) {
  const { color = TOKO.INK, lines = VOICE.lines, align = 'left' } = opts;
  if (lines.length === VOICE.lines.length && lines.every((l, i) => l === VOICE.lines[i])) {
    const h = size * (1 + 2 * 1.06), w = LOGO.w * h / LOGO.h;
    const bx = align === 'center' ? x - w / 2 : x;
    drawBlock(ctx, bx, y, h, color);
    if (opts.tm) drawWord(ctx, 'TM', bx + w + size * 0.07, y + h - size * 0.62, size * 0.30, color);
    return { w, h };
  }
  const tm = opts.tm ?? false;   // the original has no ™
  // The drawn glyphs fill 0..cap exactly, so `size` IS the cap height and the
  // leading has to clear 1.0. TYPE.lineHeight is 0.92 because it was written
  // for a font, whose em box is taller than its caps — used here it laps the
  // three lines over each other.
  const lh = size * 1.06;
  const widths = lines.map(l => widthOf(l) * size / WM.cap);
  const block = Math.max(...widths);

  lines.forEach((ln, i) => {
    const w = widths[i];
    const lx = align === 'center' ? x - w / 2 : x;
    drawWord(ctx, ln, lx, y + size + i * lh, size, color);
  });

  if (tm) {
    // the ™ is drawn from the logotype's own T and M rather than borrowed from
    // a system font — it is the only mark that sits beside the words
    const s2 = size * 0.30;
    const last = widths[widths.length - 1];
    const lx = align === 'center' ? x - last / 2 : x;
    drawWord(ctx, 'TM', lx + last + size * 0.07,
      y + size + (lines.length - 1) * lh - size * 0.62, s2, color);
  }

  return { w: block, h: size + (lines.length - 1) * lh };
}

// One line: "Toko Midori Games". For anywhere too short to stack.
export function drawLogotypeLine(ctx, x, y, size, opts = {}) {
  return drawLogotype(ctx, x, y, size, { ...opts, lines: [VOICE.company] });
}

// ── THE LOGO ─────────────────────────────────────────────────────────────
// The owner's own arrangement, off master/logo-original.png: the face on a
// disc, and the three lines beside it, in ONE colour. `h` is the disc's
// height. Numbers are that file's pixels over the disc's 1005 — not taste.
// `ink` is what shows through the disc, so give it the colour of the ground.
export const LOGO_AT = { disc: 1005, x: 1060, y: 49, block: 921.7, w: 2048 };
export function drawLogo(ctx, x, y, h, opts = {}) {
  const { color = TOKO.MAGENTA, ink = TOKO.PAPER, face } = opts;
  const k = h / LOGO_AT.disc;
  drawBadge(ctx, x + h / 2, y + h / 2, h / 2, { ground: color, ink, face });
  drawBlock(ctx, x + LOGO_AT.x * k, y + LOGO_AT.y * k, LOGO_AT.block * k, color);
  return { w: LOGO_AT.w * k, h };
}
export function svgLogo({ color = TOKO.MAGENTA, ink = TOKO.PAPER, px = 1 } = {}) {
  const inner = (svg) => svg.replace(/^<svg[^>]*>(<title>.*?<\/title>)?/, '').replace(/<\/svg>$/, '');
  const { w, disc, x, y, block } = LOGO_AT, k = block / LOGO.h;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${disc}" width="${Math.round(w * px)}" height="${Math.round(disc * px)}" role="img" aria-label="Toko Midori Games">`
    + `<title>Toko Midori Games</title><g transform="scale(${disc / 100})">${inner(svgBadge({ ground: color, ink }))}</g>`
    + `<g transform="translate(${x} ${y}) scale(${k.toFixed(5)})">${inner(svgBlock({ color }).svg)}</g></svg>`;
}

// ── the primary lockup ───────────────────────────────────────────────────
// Face, gap, three lines. `h` is the height of the FACE, and the logotype is
// sized to stand the same height beside it — which is the relationship in the
// master artwork and the only one that looks right.
//
// THE FACE IS THE MASTER (owner, 2026-09-27: "the toko faces and logos should
// use the recent Toko" — as Helsinki Free Radio, Toko Live, the sticker and the
// counter already do). It was face.js's GEO face, measured off the artwork by
// eye before the original was supplied and traced (master.js); the lockup and
// the sticker sheet were the last two things still drawing it.
export function drawLockup(ctx, x, y, h, opts = {}) {
  const { color = TOKO.INK, ground = null } = opts;
  const b = masterBounds();
  const faceW = h * (b.w / b.h);

  if (ground) {
    ctx.save();
    ctx.fillStyle = ground;
    ctx.fillRect(x - h * 0.12, y - h * 0.12, faceW + h * 3.2, h + h * 0.24);
    ctx.restore();
  }

  fillMaster(ctx, x, y, faceW, { color });

  const gap = h * 0.14;
  const size = h / 3.2;                        // three lines ≈ the face's height
  const block = drawLogotype(ctx, x + faceW + gap, y, size, { color });
  return { w: faceW + gap + block.w, h: Math.max(h, block.h) };
}

// ── the sticker sheet ────────────────────────────────────────────────────
// The one documented place the brand leaves black-and-magenta. It is a print
// run — badges, pins, vinyl — not a palette.
export function drawSheet(ctx, x, y, cols, r, gap, opts = {}) {
  const { sheet = SHEET, ground = null } = opts;
  const pitch = r * 2 + gap;
  if (ground) {
    const rows = Math.ceil(sheet.length / cols);
    ctx.save();
    ctx.fillStyle = ground;
    ctx.fillRect(x, y, cols * pitch - gap + gap, rows * pitch - gap + gap);
    ctx.restore();
  }
  sheet.forEach((s, i) => {
    const cx = x + (i % cols) * pitch + r;
    const cy = y + Math.floor(i / cols) * pitch + r;
    drawMasterBadge(ctx, cx, cy, r, { ground: s.bg, ink: s.ink });
  });
  return {
    w: cols * pitch - gap,
    h: Math.ceil(sheet.length / cols) * pitch - gap,
  };
}

// ── the credit line ──────────────────────────────────────────────────────
// 美鳥十湖 — the artist, as they sign a business card. The kanji needs a CJK
// face; if the machine has none it renders as boxes, so callers that cannot
// risk that should use `artistRomaji`.
export function drawCredit(ctx, x, y, size, opts = {}) {
  const { color = TOKO.INK, kanji = true } = opts;
  ctx.save();
  ctx.fillStyle = color;
  ctx.textBaseline = 'alphabetic';
  ctx.font = `${size * 0.42}px ${TYPE.family}`;
  ctx.fillText(VOICE.role, x, y);
  ctx.font = kanji
    ? `${size}px 'Hiragino Sans', 'Yu Gothic', 'Noto Sans JP', ${TYPE.family}`
    : font(size);
  ctx.fillText(kanji ? VOICE.artist : VOICE.artistRomaji, x, y + size * 1.15);
  ctx.font = `${size * 0.38}px ${TYPE.family}`;
  ctx.fillText(VOICE.artistRomaji, x, y + size * 1.72);
  ctx.restore();
}
