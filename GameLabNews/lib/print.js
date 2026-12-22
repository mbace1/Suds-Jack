// The GLN print look, shared by every episode: one flat ink on coloured paper, a line that boils on a three-drawing cycle,
// grain, pictures held for two frames, no easing and no fades. film({ ground, dur, draw }) sets up window.film for render.mjs.
export const W = 1080, H = 1920, FPS = 30, INK = '#121212', PAPER = '#f6f1e4', TAU = Math.PI * 2;
const here = new URL('.', import.meta.url).href, FONT = here + '../episodes/00-trailer/fonts/';
for (const [n, f, w] of [['Inter', 'inter-latin-200-normal', 200], ['Inter', 'inter-latin-500-normal', 500], ['Inter', 'inter-latin-900-normal', 900], ['Plex', 'ibm-plex-mono-latin-500-normal', 500]]) { const x = new FontFace(n, `url(${FONT}${f}.woff2)`, { weight: String(w) }); document.fonts.add(await x.load()); }
export const rnd = (i) => { const h = Math.sin(i * 127.1 + 3.7) * 43758.5453; return h - Math.floor(h); }, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const [out, o] = canvas(W, H), [art, g] = canvas(W, H); document.body.append(out); export { g };
document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0">' + [3, 11, 27].map((s, i) => `<filter id="b${i}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="${s}"/><feDisplacementMap in="SourceGraphic" scale="7" xChannelSelector="R" yChannelSelector="G"/></filter>`).join('') + '</svg>');
const grain = (() => { const [c, x] = canvas(540, 960), d = x.createImageData(540, 960); for (let i = 0; i < 540 * 960; i++) d.data[i * 4 + 3] = rnd(i * 0.731) ** 3 * 58; x.putImageData(d, 0, 0); return c; })();
export const T = (s, x, y, z, { w = 900, f = 'Inter', col = INK, al = 'left', tr = -z * 0.03 } = {}) => { g.font = `${w} ${z}px ${f}`; g.fillStyle = col; g.textAlign = al; g.letterSpacing = tr + 'px'; g.fillText(s, x, y); const m = g.measureText(s).width; g.letterSpacing = '0px'; return m; };
const width = (s, z) => { g.font = `900 ${z}px Inter`; g.letterSpacing = -z * 0.03 + 'px'; const m = g.measureText(s).width; g.letterSpacing = '0px'; return m; }, fit = (s, z, max) => Math.min(z, z * max / width(s, z));
export const mark = (x = 60, y = 190, z = 70, col = INK) => { T('gamelab', x, y, z, { tr: -z * 0.043, col }); const m = T('news', x, y + z * 0.9, z, { w: 200, tr: -z * 0.043, col }); g.fillStyle = col; g.beginPath(); g.arc(x + m + z * 0.11, y + z * 0.83, z * 0.093, 0, 7); g.fill(); };
// two lines, the second reversed out of an ink bar. Each shrinks to fit the 960 px column
export const words = (a, b, ground, y = 1480, z = 100) => { const za = fit(a, z, 960), zb = fit(b, z, 890), yb = y + 128; T(a, 60, y, za); const m = width(b, zb); g.fillStyle = INK; g.fillRect(60, yb - zb * 0.9, m + 54, zb * 1.24); T(b, 86, yb, zb, { col: ground }); };
export const source = (s) => T(s, 60, 1800, 25, { w: 500, f: 'Plex', tr: 0 });
export function film({ ground, dur, draw }) {
  const review = new URLSearchParams(location.search).get('review') !== '0';
  const frame = (i) => { const t = Math.floor(i / 2) * 2 / FPS; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = ground; g.fillRect(0, 0, W, H); draw(t); if (review) T('REVIEW CUT · NO VOICE YET', 1020, 60, 22, { w: 500, f: 'Plex', al: 'right', tr: 0 });
    o.fillStyle = ground; o.fillRect(0, 0, W, H); o.filter = `url(#b${Math.floor(i / 5) % 3})`; o.drawImage(art, -10, -18, W + 20, H + 36); o.filter = 'none'; o.save(); if (Math.floor(i / 5) % 2) { o.translate(W, 0); o.scale(-1, 1); } o.drawImage(grain, 0, 0, W, H); o.restore(); return out; };
  window.film = { fps: FPS, frames: Math.round(dur * FPS), frame: (i, type = 'image/jpeg') => frame(i).toDataURL(type, 0.95) }; frame(0); window.ready = true; }
