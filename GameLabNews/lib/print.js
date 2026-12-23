// The GLN print look, shared by every episode. Four layers, back to front:
//   1 the coloured ground, and FOOTAGE (real clips, untouched)          footage(name, seconds, x, y)
//   2 the drawing, in one ink, through the boil filter (g)              where the drawing is erased, layer 1 shows
//   3 paper grain
//   4 CLEAN type: the logo, the caption and the source line (k)         never filtered (owner, 22 Dec)
// Pictures hold for two frames; nothing eases or fades. Safe area: everything that must be read sits between y 110 and 1610,
// because the Shorts, Reels and TikTok buttons and titles cover the rest.
export const W = 1080, H = 1920, FPS = 30, INK = '#121212', PAPER = '#f6f1e4', TAU = Math.PI * 2;
const here = new URL('.', import.meta.url).href, FONT = here + '../episodes/00-trailer/fonts/';
for (const [n, f, w] of [['Inter', 'inter-latin-200-normal', 200], ['Inter', 'inter-latin-500-normal', 500], ['Inter', 'inter-latin-900-normal', 900], ['Plex', 'ibm-plex-mono-latin-500-normal', 500]]) { const x = new FontFace(n, `url(${FONT}${f}.woff2)`, { weight: String(w) }); document.fonts.add(await x.load()); }
export const rnd = (i) => { const h = Math.sin(i * 127.1 + 3.7) * 43758.5453; return h - Math.floor(h); }, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const [out, o] = canvas(W, H), [art, g] = canvas(W, H), [type, k] = canvas(W, H); document.body.append(out); export { g, k };
document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0">' + [3, 11, 27].map((s, i) => `<filter id="b${i}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="${s}"/><feDisplacementMap in="SourceGraphic" scale="7" xChannelSelector="R" yChannelSelector="G"/></filter>`).join('') + '</svg>');
const grain = (() => { const [c, x] = canvas(540, 960), d = x.createImageData(540, 960); for (let i = 0; i < 540 * 960; i++) d.data[i * 4 + 3] = rnd(i * 0.731) ** 3 * 58; x.putImageData(d, 0, 0); return c; })();
export const T = (s, x, y, z, { w = 900, f = 'Inter', col = INK, al = 'left', tr = -z * 0.03, c = g } = {}) => { c.font = `${w} ${z}px ${f}`; c.fillStyle = col; c.textAlign = al; c.letterSpacing = tr + 'px'; c.fillText(s, x, y); const m = c.measureText(s).width; c.letterSpacing = '0px'; return m; };
const width = (s, z) => { k.font = `900 ${z}px Inter`; k.letterSpacing = -z * 0.03 + 'px'; const m = k.measureText(s).width; k.letterSpacing = '0px'; return m; }, fit = (s, z, max) => Math.min(z, z * max / width(s, z));
// Gameplay Laboratory's own logo (traced from their end card, lib/gl-logo.svg: 296 x 124 units) over a NEWS tag
const LOGO = new DOMParser().parseFromString(await (await fetch(here + 'gl-logo.svg')).text(), 'image/svg+xml'), LP = new Path2D(LOGO.querySelector('path').getAttribute('d')), DOT = ['cx', 'cy', 'r'].map((a) => +LOGO.querySelector('circle').getAttribute(a));
const GL = new URLSearchParams(location.search).get('brand') === 'gl';   // main GL's own channel: the logo alone, no NEWS tag
export const mark = (x, y, w, ground, col = INK, dot = '#FB5416') => { const s = w / 296; k.save(); k.translate(x, y); k.scale(s, s); k.fillStyle = col; k.fill(LP, 'evenodd'); k.fillStyle = dot; k.beginPath(); k.arc(...DOT, 0, 7); k.fill(); k.restore(); if (GL) return; const z = 50 * s, ty = y + 137 * s, m = width('news', z); k.fillStyle = col; k.fillRect(x + 2 * s, ty, m + 26 * s, z * 1.16); T('news', x + 15 * s, ty + z * 0.84, z, { col: ground, c: k }); };
// two lines, the second reversed out of an ink bar. Each shrinks to fit the column, which stops short of the like/share buttons
export const words = (a, b, ground, y = 1330, z = 98) => { const za = fit(a, z, 900), zb = fit(b, z, 850), yb = y + 124; T(a, 60, y, za, { c: k }); const m = width(b, zb); k.fillStyle = INK; k.fillRect(60, yb - zb * 0.9, m + 52, zb * 1.24); T(b, 85, yb, zb, { col: ground, c: k }); };
export const source = (s, credit) => { T(s, 60, 1550, 25, { w: 500, f: 'Plex', tr: 0, c: k }); if (credit) T(credit, 60, 1588, 25, { w: 500, f: 'Plex', tr: 0, c: k }); };
// ---- footage: frames cut by lib/footage.mjs into episodes/<x>/footage/<clip>/0001.jpg, 30 a second
const IMG = new Map(), COUNT = await fetch('footage/index.json').then((r) => r.ok ? r.json() : {}, () => ({})), short = new Set(); let NEED = [];
export const footage = (clip, sec, x, y, h, clip2d, place) => { let n = 1 + Math.floor(sec * FPS + 1e-6); if (n > COUNT[clip]) { if (!short.has(clip)) { short.add(clip); console.warn(`${clip}: the voice is longer than the clip, so its last frame is held. Add seconds in footage.json`); } n = COUNT[clip]; } const u = `footage/${clip}/${String(n).padStart(4, '0')}.jpg`, im = IMG.get(u); if (!im) { NEED.push(u); return; } if (im === 'none') { throw new Error('missing ' + u); } o.save(); if (clip2d) { o.beginPath(); clip2d(o); o.clip(); } if (place) o.drawImage(im, ...place(im.width, im.height)); else o.drawImage(im, x - im.width * h / im.height / 2, y, im.width * h / im.height, h); o.restore(); };
export function film({ ground, dur, draw, note = 'REVIEW CUT · NO VOICE YET' }) {
  const review = new URLSearchParams(location.search).get('review') !== '0';
  const paint = (t) => { for (const c of [g, k]) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H); } o.fillStyle = typeof ground === 'function' ? ground(t) : ground; o.fillRect(0, 0, W, H); draw(t); };
  const frame = async (i) => { const t = Math.floor(i / 2) * 2 / FPS; NEED = []; paint(t); if (NEED.length) { await Promise.all(NEED.map(async (u) => { const im = new Image(); im.src = u; try { await im.decode(); IMG.set(u, im); } catch { IMG.set(u, 'none'); } })); paint(t); if (IMG.size > 40) for (const u of [...IMG.keys()].slice(0, 20)) IMG.delete(u); }
    if (review) T(note, 1020, 60, 22, { w: 500, f: 'Plex', al: 'right', tr: 0, c: k });
    o.filter = `url(#b${Math.floor(i / 6) % 3})`; o.drawImage(art, -10, -18, W + 20, H + 36); o.filter = 'none'; o.save(); if (Math.floor(i / 6) % 2) { o.translate(W, 0); o.scale(-1, 1); } o.drawImage(grain, 0, 0, W, H); o.restore(); o.drawImage(type, 0, 0); return out; };
  window.film = { fps: FPS, frames: Math.round(dur * FPS), frame: async (i, type = 'image/jpeg') => (await frame(i)).toDataURL(type, 0.95) }; frame(0).then(() => { window.ready = true; }); }
// ---- shared furniture, used from episode 02 on
export const TOP = 330, BOT = 1206;                                                                      // the picture band
export const edges = (ground) => { g.fillStyle = ground; g.fillRect(-20, -20, W + 40, TOP + 20); g.fillRect(-20, BOT, W + 40, H); };
// a clip that fills the band. cx: which part of the wide frame to keep, 0 left to 1 right. Portrait clips (cut at 1080 wide) take cy the same way
export const fill = (clip, sec, cx = 0.5, cy = 0.5) => footage(clip, sec, 0, 0, 0, null, (w, h) => { const z = Math.max(W / w, (BOT - TOP + 24) / h), fw = w * z, fh = h * z; return [-(fw - W) * cx, TOP - 12 - (fh - (BOT - TOP + 24)) * cy, fw, fh]; });
export const stamp = (s, x, y, z, rot, { bg = INK, col = PAPER } = {}) => { g.save(); g.translate(x, y); g.rotate(rot); g.font = `900 ${z}px Inter`; g.letterSpacing = -z * 0.02 + 'px'; const m = g.measureText(s).width; g.letterSpacing = '0px'; g.fillStyle = bg; g.fillRect(-m / 2 - z * 0.3, -z * 0.72, m + z * 0.6, z * 1.44); g.strokeStyle = col; g.lineWidth = Math.max(3, z * 0.07); g.strokeRect(-m / 2 - z * 0.18, -z * 0.6, m + z * 0.36, z * 1.2); T(s, 0, z * 0.36, z, { al: 'center', col, tr: -z * 0.02 }); g.restore(); };
export const pick = (list, t) => list.filter(([at]) => t >= at).pop();
export const endcard = (ground, credits, art, line = 'One story at a time.', dot) => { T(line, 64, 300, 46, { w: 500, tr: -0.5, c: k }); mark(60, 370, 800, ground, INK, dot); g.fillStyle = INK; g.fillRect(-20, 1170, W + 40, H); art?.(); T('Sources in the description.', 64, 1390, 46, { w: 500, tr: -0.5, col: PAPER, c: k }); credits.forEach((c, i) => T(c, 64, 1450 + i * 38, 26, { w: 500, f: 'Plex', tr: 0, col: PAPER, c: k })); };
