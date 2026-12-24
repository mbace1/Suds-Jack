// TOKO MIDORI GAMES — the brand overview.
//
// Everything here is drawn by the same modules a game imports; nothing on this
// page is a picture of the brand, it IS the brand, running. If a mark looks
// wrong here it is wrong everywhere — which is the point of building the page
// out of the shipping code instead of screenshots.
//
// ONE COLOUR IS WORN AT A TIME, by the page as well as by the mark: tapping one
// of the ten puts it on the masthead, the marks, the logo, the 3D Toko and the
// files you download. `worn` is the only place it is held.

import { Surface } from './surface.js';
import { TOKO, TEN, SHEET, cssVars } from './palette.js';
import {
  drawFace, drawIcon, drawBadge, drawHead, drawCluster, bounds,
  svgFace, svgBadge, svgHead, faviconHref,
} from './face.js';
import { drawLogo, svgLogo, drawLockup, drawLogotypeLine, drawSheet, LOGO_AT } from './lockup.js';
import { hit, tear, split, scanlines, carrier } from './glitch.js';
import { blink, drift, rng } from './util.js';
import { playSting } from './sting.js';
import { mountChat } from './chat.js';

const $ = s => document.querySelector(s);
const el = (tag, cls, txt) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (txt != null) n.textContent = txt;
  return n;
};
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

cssVars();
// Optional on purpose: this line used to be a bare assignment, the head lost
// its <link> in a rewrite, and board.js died on it, taking every section below
// with it. A tab icon may not cost the page.
const _fav = $('#favicon'); if (_fav) _fav.href = faviconHref();

let worn = TEN[0];
const wear = [];                                   // what else changes with the colour

// how the mark is at time t: a blink and a breath, the two things it can do
const rest = (t, offset = 0, every = 7.5) => ({
  squash: 1 - blink(t, { every, offset }) * 0.92,
  grin: 1 + drift(t, { phase: offset / 9 }) * 0.007,
});
const FACE = bounds();
// the face, as large as fits, in the middle of a box
function faceIn(ctx, x, y, w, h, opts) {
  const k = Math.min(w / FACE.w, h / FACE.h);
  drawFace(ctx, x + (w - FACE.w * k) / 2, y + (h - FACE.h * k) / 2, FACE.w * k, opts);
}

function card(parent, title, note, cls = '') {
  const c = el('div', 'card');
  const shot = el('div', 'shot ' + cls);
  c.append(shot, el('h3', null, title));
  if (note) c.appendChild(el('p', 'meta', note));
  parent.appendChild(c);
  return shot;
}

// ── the top: the owner's logo, reversed out of whatever is being worn ─────
{
  const h = 300, w = Math.ceil(h * LOGO_AT.w / LOGO_AT.disc);
  const s = new Surface($('#masthead'), w, h, { fluid: true, label: 'Toko Midori Games' });
  s.loop((t) => { s.clear(); drawLogo(s.ctx, 0, 0, h, { color: TOKO.PAPER, ink: worn.hex, face: rest(t, 1.4) }); });
}

// ── the face ─────────────────────────────────────────────────────────────
{
  const g = $('#marks'), W = 260, H = 180;
  const shot = (title, note, cls, label, draw) => {
    const s = new Surface(card(g, title, note, cls), W, H, { fluid: true, label });
    s.loop((t) => draw(s, t));
  };
  shot('The mark', 'One colour on paper. For anything printed.', 'paper', 'The face on white', (s, t) => {
    s.clear(TOKO.PAPER); faceIn(s.ctx, 30, 22, W - 60, H - 44, { color: worn.hex, ...rest(t, 1.2) });
  });
  shot('Reversed', 'White on black. The usual way on a screen.', '', 'The face reversed out of black', (s, t) => {
    s.clear(TOKO.INK); faceIn(s.ctx, 30, 22, W - 60, H - 44, { color: TOKO.PAPER, ...rest(t, 3.4) });
  });
  shot('The badge', 'On a disc. Stickers, pins, and the corner of a game.', 'paper', 'The badge', (s, t) => {
    s.clear(TOKO.PAPER); drawBadge(s.ctx, W / 2, H / 2, 74, { ground: worn.hex, face: rest(t, 0.6) });
  });
  shot('The icon', 'On a rounded square. Apps and profile pictures.', 'paper', 'The icon', (s, t) => {
    s.clear(TOKO.PAPER); drawIcon(s.ctx, (W - 146) / 2, (H - 146) / 2, 146, { ground: worn.hex, face: rest(t, 5) });
  });
  shot('How small', 'Never under 44 pixels. Smaller and the eyes close up.', '', 'The badge at 96, 64 and 44 pixels', (s) => {
    s.clear(TOKO.INK);
    drawBadge(s.ctx, 66, H / 2, 48, { ground: TOKO.MAGENTA });
    drawBadge(s.ctx, 156, H / 2, 32, { ground: TOKO.MAGENTA });
    drawBadge(s.ctx, 222, H / 2, 22, { ground: TOKO.MAGENTA });
  });
  shot('Room to breathe', 'Leave one eye of space on every side.', 'paper', 'The clear space round the face', (s) => {
    const w = 118, h = w * FACE.h / FACE.w, x = (W - w) / 2, y = (H - h) / 2, e = w * 0.265;   // an eye is about 0.265 of the face
    s.clear(TOKO.PAPER);
    s.ctx.strokeStyle = '#9a9aa2'; s.ctx.lineWidth = 1; s.ctx.setLineDash([4, 4]);
    s.ctx.strokeRect(x - e, y - e, w + e * 2, h + e * 2); s.ctx.setLineDash([]);
    drawFace(s.ctx, x, y, w, { color: worn.hex });
  });
}

// ── the ten ──────────────────────────────────────────────────────────────
{
  const g = $('#ten');
  const name = (c) => c.id[0].toUpperCase() + c.id.slice(1);
  for (const c of TEN) {
    const b = el('button', 'swatch');
    b.type = 'button';
    b.setAttribute('aria-pressed', String(c === worn));
    b.setAttribute('aria-label', `${name(c)}, ${c.hex.toUpperCase()}`);
    const s = new Surface(b, 150, 96, { fluid: true });
    s.clear(TOKO.PAPER);
    s.ctx.fillStyle = c.hex; s.ctx.fillRect(0, 0, 75, 96);
    faceIn(s.ctx, 13, 20, 49, 56, { color: TOKO.PAPER });
    faceIn(s.ctx, 88, 20, 49, 56, { color: c.hex });
    const cap = el('span'); cap.append(el('b', null, name(c)), el('i', null, c.hex.toUpperCase()));
    b.appendChild(cap);
    b.addEventListener('click', () => {
      worn = c;
      for (const o of g.children) o.setAttribute('aria-pressed', String(o === b));
      for (const f of wear) f();
    });
    g.appendChild(b);
  }
  wear.push(() => {
    $('#hero').style.setProperty('--worn', worn.hex);
    $('#takes-in').textContent = `in ${worn.id}`;
  });
}

// ── the files ────────────────────────────────────────────────────────────
{
  const give = (name, blob) => {
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };
  // a PNG is the same drawing at print size, on nothing. What shows through the
  // disc is cut out of it, so the logo sits on any ground
  const png = (w, h, draw) => new Promise((ok) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); c.toBlob(ok, 'image/png');
  });
  const FILES = [
    ['Logo', 'toko-logo', () => svgLogo({ color: worn.hex }), () => png(2048, 1005, (x) => drawLogo(x, 0, 0, 1005, { color: worn.hex }))],
    ['Face', 'toko-face', () => svgFace({ color: worn.hex, px: 10 }), () => png(1400, 1248, (x) => drawFace(x, 0, 0, 1400, { color: worn.hex }))],
    ['Badge', 'toko-badge', () => svgBadge({ ground: worn.hex, px: 40 }), () => png(1024, 1024, (x) => drawBadge(x, 512, 512, 512, { ground: worn.hex }))],
    ['Head', 'toko-head', () => svgHead({ ground: worn.hex, px: 40 }), () => png(1000, 1320, (x) => drawHead(x, 0, 0, 1000, { ground: worn.hex }))],
  ];
  const row = $('#files');
  for (const [label, file, svg, bmp] of FILES) {
    const pair = el('span', 'file'); pair.appendChild(el('b', null, label));
    for (const kind of ['SVG', 'PNG']) {
      const b = el('button', null, kind);
      b.setAttribute('aria-label', `Download the ${label.toLowerCase()} as ${kind}`);
      b.addEventListener('click', async () => {
        const name = `${file}-${worn.id}.${kind.toLowerCase()}`;
        give(name, kind === 'SVG' ? new Blob([svg()], { type: 'image/svg+xml' }) : await bmp());
      });
      pair.appendChild(b);
    }
    row.appendChild(pair);
  }
}

// ── the logo ─────────────────────────────────────────────────────────────
{
  const g = $('#lockups'), W = 420, H = 230;
  const h = 150, w = h * LOGO_AT.w / LOGO_AT.disc;
  const logo = (title, note, cls, color, ground) => {
    const s = new Surface(card(g, title, note, cls), W, H, { fluid: true, label: `The logo: ${title}` });
    s.loop((t) => {
      const gr = ground();
      s.clear(gr);
      drawLogo(s.ctx, (W - w) / 2, (H - h) / 2, h, { color: color(), ink: gr, face: rest(t, title.length) });
    });
  };
  logo('The logo', 'The original: one colour on white.', 'paper', () => worn.hex, () => TOKO.PAPER);
  logo('Reversed', 'White on the colour.', '', () => TOKO.PAPER, () => worn.hex);
  logo('On black', 'Magenta on black, for posters and title cards.', '', () => TOKO.MAGENTA, () => TOKO.INK);
  {
    const s = new Surface(card(g, 'Without the disc', 'The bare face, where a circle would fight the layout.', 'paper'), W, H, { fluid: true, label: 'The logo without the disc' });
    s.loop(() => { s.clear(TOKO.PAPER); drawLockup(s.ctx, 66, 62, 112, { color: worn.hex }); });
  }
  {
    const s = new Surface(card(g, 'One line', 'For places too short to stack.', 'paper'), W, H, { fluid: true, label: 'Toko Midori Games on one line' });
    s.loop(() => { s.clear(TOKO.PAPER); drawLogotypeLine(s.ctx, W / 2, H / 2 - 18, 33, { color: worn.hex, align: 'center' }); });
  }
}

// ── in the round ─────────────────────────────────────────────────────────
// three.js is most of a megabyte, so it is fetched when a stage comes into
// view and not before, and drawn at a stop-motion rate: clay is held for a
// twelfth of a second and re-lumped a little on each held drawing, which is
// what makes it clay. A page that cannot have WebGL keeps the flat badge.
for (const [id, style] of [['clay', 'clay'], ['enamel', 'enamel']]) {
  const box = $('#' + id), S = 520;
  const flat = new Surface(box, S, S, { fluid: true, label: `Toko in ${id}` });
  const paintFlat = () => { flat.clear(); drawBadge(flat.ctx, S / 2, S / 2, S * 0.4, { ground: worn.hex }); };
  paintFlat(); wear.push(paintFlat);
  let toko = null, asked = false, seen = false, timer = 0, frame = 0;
  const step = style === 'clay' ? 1000 / 12 : 1000 / 30;
  const draw = () => {
    const t = frame * step / 1000;
    const pic = toko.render({
      yaw: Math.sin(t * 0.55) * 0.42, pitch: Math.sin(t * 0.37 + 1) * 0.08, roll: Math.sin(t * 0.29) * 0.03,
      ...rest(t, style === 'clay' ? 2 : 4), boil: Math.floor(t * 4) % 3, ground: worn.hex, key: '#ffffff', pop: 0.94,
    });
    flat.clear(); flat.ctx.drawImage(pic, 0, 0, S, S);
    frame++;
  };
  const run = () => { clearInterval(timer); timer = 0; if (toko && seen && !still && !document.hidden) timer = setInterval(draw, step); };
  new IntersectionObserver(async ([e]) => {
    seen = e.isIntersecting;
    if (seen && !asked) {
      asked = true;
      try {
        const { makeToko3D } = await import('./toko3d.js');
        toko = await makeToko3D(S, { style });
        wear.push(draw); draw();
        box.dataset.live = '1';
      } catch { toko = null; }                      // the flat badge is still there
    }
    run();
  }, { rootMargin: '120px' }).observe(box);
  document.addEventListener('visibilitychange', run);
}

// ── the personas ─────────────────────────────────────────────────────────
// Toko in a place, never a new character: BRAND.md §2c. Stereotypes of a way
// of living, not of people. Each owns one of the ten.
{
  const by = Object.fromEntries(TEN.map(c => [c.id, c.hex]));
  const LIVES = [
    ['Kallio Toko', 'magenta', 'A flat in Helsinki, a dog, and gadgets that misfire. The original.'],
    ['Mökki Toko', 'cyan', 'A cottage by a lake in Savo. Low tech, and content.'],
    ['Tokyo Toko', 'purple', 'One small room at one in the morning. Three screens, 99 unread.'],
    ['Kyoto Toko', 'green', 'A farmhouse in the hills, a hearth, a phone with a dial.'],
  ];
  LIVES.forEach(([title, c, note], i) => {
    const s = new Surface(card($('#personas'), title, note, 'bare'), 200, 200, { fluid: true, label: title });
    s.loop((t) => { s.clear(); drawBadge(s.ctx, 100, 100, 92, { ground: by[c], face: rest(t, i * 2.3, 8 + i * 0.7) }); });
  });
}

// ── the one, and the clusters ────────────────────────────────────────────
{
  const W = 760, H = 322, M = TOKO.MAGENTA;
  const s = new Surface($('#heads'), W, H, { fluid: true, label: 'The one, the clusters, and the members' });
  // the crowd never moves, so its few hundred faces are painted once
  const crowd = document.createElement('canvas'), k = s.dpr;
  crowd.width = 230 * k; crowd.height = 304 * k;
  const cx = crowd.getContext('2d'); cx.scale(k, k); drawCluster(cx, 0, 0, 230, { ground: M });
  s.loop((t) => {
    s.clear(TOKO.PAPER);
    drawHead(s.ctx, 10, 9, 230, { ground: M, faceOpts: rest(t, 1.1) });
    s.ctx.drawImage(crowd, 268, 9, 230, 304);
    // the members: one stamp, nine times, and each keeps its own time
    for (let i = 0; i < 9; i++) {
      drawHead(s.ctx, 530 + (i % 3) * 78, 9 + Math.floor(i / 3) * 108, 66,
        { ground: M, faceOpts: rest(t, i * 1.7, 6 + (i % 4)) });
    }
  });
}

// ── how he moves ─────────────────────────────────────────────────────────
{
  const s = new Surface($('#rest'), 300, 200, { fluid: true, label: 'Toko at rest, blinking' });
  s.loop((t) => { s.clear(TOKO.INK); drawBadge(s.ctx, 150, 100, 70, { ground: worn.hex, face: rest(t, 6.6, 5) }); });
}
{
  const W = 300, H = 200;
  const s = new Surface($('#lab'), W, H, { fluid: true, label: 'The glitch, live' });
  const ui = { int: $('#s-int'), tear: $('#s-tear'), split: $('#s-split'), seed: $('#s-seed') };
  const out = { int: $('#o-int'), tear: $('#o-tear'), split: $('#o-split'), seed: $('#o-seed') };
  s.loop((t) => {
    s.clear(TOKO.INK);
    faceIn(s.ctx, 40, 24, W - 80, H - 48, { color: TOKO.PAPER });
    const seed = +ui.seed.value, k = +ui.int.value / 100;
    if (k > 0) hit(s.ctx, W, H, k, { seed, t, scan: false });
    if (+ui.tear.value) tear(s.ctx, W, H, { bands: 4, amount: +ui.tear.value, seed });
    if (+ui.split.value) split(s.ctx, W, H, { dx: +ui.split.value });
    carrier(s.ctx, W, H, { y: (t * 60) % (H + 8), height: 3, alpha: 0.2 });
    scanlines(s.ctx, W, H, { darkness: 0.12, gap: 3, phase: t * 20 });
    out.int.value = k.toFixed(2);
    out.tear.value = ui.tear.value; out.split.value = ui.split.value; out.seed.value = ui.seed.value;
  });
}
// Two openings, two buttons. They say the same thing; which one belongs in
// front of a game is settled by watching them back to back.
$('#b-sting').addEventListener('click', () => { playSting({ style: 'draw' }); });
$('#b-sting-goo').addEventListener('click', () => { playSting({ style: 'goo' }); });

// ── yes and no ───────────────────────────────────────────────────────────
// The wrong ones are drawn too: a rule you can see is one nobody has to read.
{
  const W = 180, H = 130, M = TOKO.MAGENTA;
  const say = (host, yes, text, label, draw) => {
    const f = el('figure', yes ? 'yes' : 'no');
    const s = new Surface(f, W, H, { fluid: true, label: `${yes ? 'Yes' : 'No'}: ${label || text}` });
    draw(s.ctx, s);
    const c = el('figcaption'); c.append(el('b', null, yes ? 'Yes ' : 'No '), text);
    f.appendChild(c); $(host).appendChild(f);
  };
  const at = [46, 26, W - 92, H - 52];
  // something busy for the face to sit on: a photograph's worth of leaves and
  // sky, light patches included, because light patches are what eat a white face
  const busy = (ctx) => {
    const r = rng(7), c = ['#40604a', '#7d8f57', '#b9c7c9', '#e4e2d6', '#2b3a44', '#8a6a4b', '#a9b98a', '#f0ece0'];
    ctx.fillStyle = c[4]; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 260; i++) {
      ctx.save(); ctx.translate(r() * W, r() * H); ctx.rotate(r() * 6.3);
      ctx.fillStyle = c[Math.floor(r() * c.length)];
      ctx.beginPath(); ctx.ellipse(0, 0, 6 + r() * 15, 3 + r() * 6, 0, 0, 6.3); ctx.fill(); ctx.restore();
    }
  };
  say('#dos', true, 'white on one colour', '', (ctx, s) => { s.clear(M); faceIn(ctx, ...at, { color: '#fff' }); });
  say('#dos', true, 'one colour on white', '', (ctx, s) => { s.clear('#fff'); faceIn(ctx, ...at, { color: TEN[2].hex }); });
  say('#dos', true, 'a badge on a busy picture', '', (ctx) => { busy(ctx); drawBadge(ctx, W / 2, H / 2, 46, { ground: M }); });

  say('#donts', false, 'shadow', '', (ctx, s) => { s.clear(M); const [x, y, w, h] = at; faceIn(ctx, x + 5, y + 5, w, h, { color: '#000' }); faceIn(ctx, x, y, w, h, { color: '#fff' }); });
  say('#donts', false, 'two colours in one face', '', (ctx, s) => { s.clear(M); faceIn(ctx, ...at, { color: '#fff', only: ['mouthOuter', 'mouthInner'] }); faceIn(ctx, ...at, { color: TEN[2].hex, only: ['eyeL', 'eyeR'] }); });
  say('#donts', false, 'stretching', '', (ctx, s) => { s.clear(M); ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(1.7, 0.72); faceIn(ctx, -44, -39, 88, 78, { color: '#fff' }); ctx.restore(); });
  say('#donts', false, 'gradient', '', (ctx) => { const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, M); g.addColorStop(1, TEN[2].hex); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); faceIn(ctx, ...at, { color: '#fff' }); });
  say('#donts', false, 'straight on a busy picture', '', (ctx) => { busy(ctx); faceIn(ctx, ...at, { color: '#fff' }); });
  say('#donts', false, 'drawing it again by eye', '', (ctx, s) => {      // the shapes we used before the original arrived
    s.clear(M); ctx.strokeStyle = '#fff'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    const arc = (x, y, r, a, b) => { ctx.beginPath(); ctx.arc(x, y, r, a, b); ctx.stroke(); };
    arc(90, 66, 40, 0.07, Math.PI - 0.07); arc(90, 66, 16, 0.17, Math.PI - 0.17);
    for (const x of [64, 116]) { arc(x, 40, 13.5, Math.PI, 0); for (const d of [-13.5, 13.5]) { ctx.beginPath(); ctx.moveTo(x + d, 40); ctx.lineTo(x + d, 52); ctx.stroke(); } }
  });
}

// ── the counter ──────────────────────────────────────────────────────────
// mounted INSIDE its slot rather than after it, because on this page the
// anchor is the demo box itself. Exposed so the gate (and a console) can walk
// the tree by topic id rather than by hunting for buttons by their wording.
globalThis.__tokoChat = mountChat($('#chat-demo'), { where: 'in' });

// ── the footer: the whole sheet, small ───────────────────────────────────
{
  const r = 14, gap = 8, cols = 10, w = cols * (r * 2 + gap), h = 2 * (r * 2 + gap);
  const s = new Surface($('#credit-badge'), w, h, { fluid: true, label: 'The sticker sheet' });
  s.canvas.id = 'sheet';
  drawSheet(s.ctx, 0, 0, cols, r, gap, { sheet: SHEET });
}
for (const f of wear) f();
