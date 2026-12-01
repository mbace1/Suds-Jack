// A minimal stand-in for the two engine globals the house papercut kits read (U and PAINT), so a papercut film can
// render as a PIPELINE page film without the third-party huashu engine. Ours; only what rfa/rfm/rfp_kit call.
window.U = (() => {
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
  const rng = (s) => { s = (Math.floor(Math.abs(s)) % 2147483646) + 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };
  return { clamp, lerp, rng };
})();
window.PAINT = (() => {
  const CACHE = {}, PAT = {};
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const cached = (key, w, h, fn) => { if (CACHE[key]) return CACHE[key]; const c = canvas(w, h); fn(c.getContext('2d')); return (CACHE[key] = c); };
  // film grain: a full-frame canvas of coloured specks
  const grain = (key, amt = 0.05, rgb = [80, 60, 20], a = 0.12) => cached('grain_' + key, 1080, 1920, (g) => {
    const r = U.rng(key.length * 97 + 11), n = Math.floor(1080 * 1920 * amt * 0.08);
    for (let i = 0; i < n; i++) { const k = r(); g.fillStyle = k < 0.5 ? `rgba(${rgb.join(',')},${a})` : `rgba(255,250,235,${a * 0.6})`; g.fillRect(r() * 1080, r() * 1920, 1 + r() * 2, 1 + r() * 2); } });
  // a dot pattern for halftone shading
  const dotPattern = (c, key, step, rad, col) => { const k = `${key}_${step}_${rad}_${col}`; if (!PAT[k]) { const t = canvas(Math.ceil(step), Math.ceil(step)), g = t.getContext('2d'); g.fillStyle = col; g.beginPath(); g.arc(step / 2, step / 2, rad, 0, Math.PI * 2); g.fill(); PAT[k] = t; } return c.createPattern(PAT[k], 'repeat'); };
  // a grey source turned into a 45° halftone of one colour
  const halftoneGray = (g, src, x, y, w, h, cell = 8, col = '#151311', gain = 1) => {
    const d = src.getContext('2d').getImageData(0, 0, src.width, src.height).data; g.fillStyle = col;
    for (let yy = 0; yy < h; yy += cell) for (let xx = 0; xx < w; xx += cell) { const i = ((Math.min(src.height - 1, yy | 0)) * src.width + Math.min(src.width - 1, xx | 0)) * 4, v = 1 - (d[i] + d[i + 1] + d[i + 2]) / 765;
      const r = Math.min(cell * 0.7, cell * 0.62 * Math.sqrt(Math.max(0, v * gain))); if (r > 0.3) { g.beginPath(); g.arc(x + xx + cell / 2, y + yy + cell / 2, r, 0, Math.PI * 2); g.fill(); } } };
  return { canvas, cached, grain, dotPattern, halftoneGray };
})();
