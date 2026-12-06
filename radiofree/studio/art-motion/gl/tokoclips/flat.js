// GL NEWS · Toko the newscaster, FLAT (owner, 6 Dec: "It's not looking good. Maybe more 2d looking, more crt filter. Try
// other colors. For toko mask as well"). The same clips and the same seam as clips.js (window.__clip), drawn in 2D:
// the house register — a Master System sprite is a FLAT FILL INSIDE A HARD BLACK LINE, so the shape lives in the
// silhouette; a 2600 sky is a stack of flat bars with hard seams. Then the picture goes through a real CRT: bloom,
// scanlines, an aperture grille, barrel curvature, a vignette and the rounded glass.
//   flat.html?clip=&layout=desk|slot|head&accent=HEX&suit=HEX&disc=HEX&ink=HEX[&crt=0][&green=1]
import { drawMasterBadge } from '../../../../../toko/js/master.js';

const Q = new URLSearchParams(location.search), CLIP = Q.get('clip') || 'idle', LAYOUT = Q.get('layout') || 'desk';
const hx = (k, d) => '#' + (Q.get(k) || d).replace('#', '');
const ACC = hx('accent', '4cb7e2'), SUIT = hx('suit', 'b58d5c'), DISC = hx('disc', 'f1eee6'), INK = hx('ink', '4cb7e2'), CRT = Q.get('crt') !== '0';
const W = LAYOUT === 'head' ? 720 : 1080, H = LAYOUT === 'head' ? 720 : 1920, FPS = 30, TAU = Math.PI * 2, LINE = '#07080c';
const FONT_DIR = '../../am/' + encodeURIComponent('代码工程') + '/lib/fonts/';
document.fonts.add(await new FontFace('Anton-400', `url(${FONT_DIR}Anton-400.woff)`).load());
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
const ease = { out: (k) => 1 - Math.pow(1 - clamp(k), 3), io: (k) => { k = clamp(k); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; },
  back: (k) => { k = clamp(k); const s = 1.9; return 1 + (s + 1) * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2); } };
const bump = (t, t0, d) => { const k = (t - t0) / d; return k <= 0 || k >= 1 ? 0 : Math.sin(k * Math.PI); };
// colour arithmetic, for the one shade step a flat palette gets
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, k) => { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], k)).toString(16).padStart(2, '0')).join(''); };
const dark = (h, k = 0.32) => mix(h, '#000000', k), light = (h, k = 0.25) => mix(h, '#ffffff', k);

// ------------------------------------------------------------------ the acting (the same clips as clips.js)
const blink = (t, at) => 1 - 0.94 * bump(t, at, 0.16);
const talk = (t) => 1 + 0.07 * Math.max(0, Math.sin(t * TAU * 3.0)) * (0.5 + 0.5 * Math.sin(t * TAU * 0.75 + 1));
const CLIPS = {
  idle:  { dur: 4.0, pose: (t) => ({ yaw: 0.10 * Math.sin(t * TAU / 4), pitch: 0.05 * Math.sin(t * TAU / 2), roll: 0.03 * Math.sin(t * TAU / 4 + 1), squash: blink(t, 2.6), grin: talk(t), y: 0.012 * Math.sin(t * TAU * 1.5) }) },
  open:  { dur: 3.0, pose: (t) => ({ lights: clamp((t - 0.25) / 0.2) * (t < 0.7 ? (Math.floor(t * 30) % 3 ? 1 : 0.35) : 1), y: lerp(-1.5, 0, ease.back((t - 0.8) / 0.5)), pop: 1 + 0.08 * bump(t, 1.25, 0.3), squash: blink(t, 1.9), grin: 1 + 0.1 * clamp((t - 1.3) / 0.3), yaw: 0.25 * (1 - ease.out((t - 0.8) / 1.0)), pitch: -0.05 }) },
  nod:   { dur: 2.0, pose: (t) => ({ pitch: 0.28 * (bump(t, 0.25, 0.45) + bump(t, 0.8, 0.45)), grin: 1.08, squash: blink(t, 1.45), yaw: 0.04 }) },
  wow:   { dur: 2.4, pose: (t) => ({ squash: t < 0.32 ? 1 - 0.94 * clamp(t / 0.12) : 1 + 0.16 * (1 - clamp((t - 0.32) / 1.2)), pop: 1 + 0.14 * ease.back((t - 0.32) / 0.25) * (1 - 0.5 * clamp((t - 1.2) / 1.0)), pitch: -0.2 * ease.out((t - 0.32) / 0.3), grin: 0.86, roll: 0.05 * Math.sin(t * 9) * (1 - clamp(t / 1.2)), y: 0.05 * ease.out((t - 0.32) / 0.3) }) },
  think: { dur: 2.6, pose: (t) => ({ roll: 0.26 * ease.io(t / 0.5) * (1 - ease.io((t - 2.1) / 0.4)), yaw: -0.22 * ease.io(t / 0.7), pitch: -0.08, squash: 0.55 + 0.1 * Math.sin(t * 2), grin: 0.9 }) },
  laugh: { dur: 2.4, pose: (t) => ({ y: 0.05 * Math.abs(Math.sin(t * TAU * 2.5)) * (1 - clamp((t - 1.8) / 0.5)), grin: 1.16 + 0.05 * Math.sin(t * TAU * 5), squash: 0.42, roll: 0.07 * Math.sin(t * TAU * 2.5), pitch: -0.1 }) },
  nope:  { dur: 2.2, pose: (t) => ({ yaw: 0.42 * Math.sin(clamp((t - 0.2) / 1.4) * TAU * 2) * (1 - clamp((t - 1.2) / 0.5)), grin: 0.84, squash: 0.7, pitch: 0.06 }) },
  throw: { dur: 1.6, pose: (t) => ({ pitch: -0.42 * ease.io(t / 0.5), yaw: 0.12 * ease.io(t / 0.5), grin: 1.08, squash: blink(t, 0.15), y: 0.03 * ease.io(t / 0.5), whip: ease.io((t - 0.8) / 0.7), flash: clamp((t - 1.25) / 0.3) }) },
  back:  { dur: 1.4, pose: (t) => ({ flash: 1 - clamp(t / 0.3), whip: 1 - ease.out(t / 0.7), pitch: -0.42 * (1 - ease.out((t - 0.3) / 0.6)), grin: 1.05, squash: blink(t, 1.0) }) },
  outro: { dur: 3.0, pose: (t) => ({ grin: 1.12, pop: 1 + 0.08 * bump(t, 0.3, 0.35), squash: t > 1.2 && t < 1.5 ? 0.08 : 1, roll: 0.1 * bump(t, 1.15, 0.5), lights: 1 - 0.8 * ease.io((t - 1.7) / 0.9), y: -0.02 * ease.io((t - 1.7) / 1.0) }) },
};
const C = CLIPS[CLIP] || CLIPS.idle, DUR = C.dur;

const out = document.createElement('canvas'); out.width = W; out.height = H; document.body.appendChild(out); out.style.width = '100%';
const g = out.getContext('2d');
const R = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const ink = (lw = 10) => { g.lineWidth = lw; g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = LINE; };
const shape = (pts, fill, lw = 10) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = fill; g.fill(); if (lw) { ink(lw); g.stroke(); } };

// ------------------------------------------------------------------ Toko: the flat badge in a hard black ring
function head(cx, cy, r, p) {
  g.save(); g.translate(cx, cy); g.rotate(p.roll || 0); const sx = 1 - Math.abs(p.yaw || 0) * 0.35, sy = 1 - Math.abs(p.pitch || 0) * 0.25; g.scale(sx * (p.pop || 1), sy * (p.pop || 1));
  g.beginPath(); g.arc(0, 0, r + 9, 0, TAU); g.fillStyle = LINE; g.fill();
  drawMasterBadge(g, (p.yaw || 0) * r * 0.5, (p.pitch || 0) * r * 0.6, r, { ground: DISC, ink: INK, squash: p.squash ?? 1, grin: p.grin ?? 1 });
  g.beginPath(); g.arc(-r * 0.32, -r * 0.42, r * 0.22, 0, TAU); g.fillStyle = 'rgba(255,255,255,.16)'; g.fill();   // one hard highlight: plastic, not paint
  g.restore();
}

// ------------------------------------------------------------------ the anchor: one silhouette, two tones of cloth
function anchor(cx, deskY, s, p) {
  const lift = (p.y || 0) * 480 * s, top = deskY - 430 * s + lift, sw = 330 * s, ox = (p.yaw || 0) * 30 * s;
  g.save(); g.translate(cx + ox, 0);
  const SH = dark(SUIT, 0.3), LP = dark(SUIT, 0.18);
  // the jacket: padded 80s shoulders that fall straight into the arms, cut off by the desk
  shape([[-sw, deskY + 20], [-sw - 8 * s, top + 120 * s], [-sw + 30 * s, top + 40 * s], [-sw + 120 * s, top + 8 * s], [-90 * s, top - 6 * s], [90 * s, top - 6 * s], [sw - 120 * s, top + 8 * s], [sw - 30 * s, top + 40 * s], [sw + 8 * s, top + 120 * s], [sw, deskY + 20]], SUIT, 12 * s);
  // the arm on the shadow side, as ONE flat darker tone
  shape([[sw - 120 * s, top + 70 * s], [sw - 10 * s, top + 120 * s], [sw - 6 * s, deskY + 20], [sw - 140 * s, deskY + 20]], SH, 0);
  ink(6 * s); g.beginPath(); g.moveTo(-sw + 130 * s, top + 80 * s); g.lineTo(-sw + 150 * s, deskY); g.moveTo(sw - 130 * s, top + 80 * s); g.lineTo(sw - 150 * s, deskY); g.stroke();   // where the arms meet the body
  // shirt and tie
  shape([[-78 * s, top - 4 * s], [78 * s, top - 4 * s], [0, top + 230 * s]], '#efe9dd', 8 * s);
  shape([[-26 * s, top + 4 * s], [26 * s, top + 4 * s], [17 * s, top + 44 * s], [-17 * s, top + 44 * s]], ACC, 7 * s);
  shape([[-17 * s, top + 44 * s], [17 * s, top + 44 * s], [36 * s, top + 196 * s], [0, top + 238 * s], [-36 * s, top + 196 * s]], ACC, 7 * s);
  shape([[0, top + 44 * s], [17 * s, top + 44 * s], [36 * s, top + 196 * s], [0, top + 238 * s]], dark(ACC, 0.25), 0);
  // wide notched lapels, in the second tone
  for (const sx of [-1, 1]) shape([[sx * 82 * s, top - 4 * s], [sx * 150 * s, top - 2 * s], [sx * 192 * s, top + 150 * s], [sx * 150 * s, top + 168 * s], [sx * 186 * s, top + 196 * s], [sx * 4 * s, top + 330 * s], [sx * 4 * s, top + 244 * s]], LP, 9 * s);
  g.restore();
  head(cx + ox * 1.6, top - 150 * s, 168 * s, p);
}

// ------------------------------------------------------------------ the set
function studio(t, p, L) {
  const SLOT = LAYOUT === 'slot', wh = p.whip || 0;
  g.save(); g.translate(0, wh * 1300);
  // the sky behind everything: hard bars toward the accent, never a gradient
  const bars = 9; for (let i = 0; i < bars; i++) { g.fillStyle = mix('#05060b', dark(ACC, 0.55), (i / (bars - 1)) * 0.75 * L); g.fillRect(0, -1400 + i * ((H + 1400) / bars), W, (H + 1400) / bars + 1); }
  // above the frame, for the whip: a gantry of lamps
  for (let i = 0; i < 6; i++) { const x = 90 + i * 180; shape([[x - 50, -1180], [x + 50, -1180], [x + 70, -1060], [x - 70, -1060]], '#1b1f2c', 8); g.beginPath(); g.arc(x, -1050, 34, 0, Math.PI); g.fillStyle = light(ACC, 0.6); g.fill(); }
  // the screen wall: a hard frame and a grid of cells in the accent
  const wx = 70, wy = SLOT ? 820 : 260, ww = W - 140, whh = SLOT ? 700 : 900, r = R(11);
  shape([[wx, wy], [wx + ww, wy], [wx + ww, wy + whh], [wx, wy + whh]], '#0b0d15', 12);
  const cw = 64, cols = Math.floor((ww - 40) / cw), rows = Math.floor((whh - 40) / cw);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const on = r() < 0.36, ph = r() * TAU, sp = 0.4 + r(); if (!on) continue; const a = 0.5 + 0.5 * Math.sin(t * sp * 2 + ph);
    g.fillStyle = a > 0.6 ? ACC : dark(ACC, 0.55); g.globalAlpha = L; g.fillRect(wx + 24 + x * cw, wy + 24 + ((y * cw + t * 20) % (rows * cw)), cw - 14, cw - 14); g.globalAlpha = 1; }
  // the sign
  if (!SLOT) { shape([[250, 70], [830, 70], [830, 220], [250, 220]], '#0b0d15', 12); g.font = '400 128px Anton-400'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#f1eee6'; g.fillText('GL', 380, 150); g.fillStyle = ACC; g.fillText('NEWS', 625, 150); }
  // the anchor, then the desk over him
  const deskY = SLOT ? 1500 : 1430, s = SLOT ? 0.82 : 1;
  if ((p.y || 0) > -1.2) anchor(W / 2, deskY, s, p);
  shape([[-20, deskY], [W + 20, deskY], [W + 20, deskY + 60], [-20, deskY + 60]], '#2a3044', 12);   // the top
  shape([[40, deskY + 60], [W - 40, deskY + 60], [W - 40, H + 40], [40, H + 40]], '#141826', 12);   // the front
  g.fillStyle = L > 0.2 ? ACC : dark(ACC, 0.5); g.fillRect(40, deskY + 150, W - 80, 22);
  g.fillStyle = light('#2a3044', 0.15); g.fillRect(-20, deskY + 6, W + 40, 10);
  shape([[150, deskY - 14], [330, deskY - 22], [338, deskY - 2], [158, deskY + 4]], '#d8d1bf', 7);   // the papers
  g.restore();
  if (L < 1) { g.fillStyle = `rgba(0,0,0,${(1 - L) * 0.85})`; g.fillRect(0, 0, W, H); }
}

// ------------------------------------------------------------------ the tube
const small = document.createElement('canvas');
function tube(t) {
  // bloom: a small blurred copy added back
  small.width = W / 8; small.height = H / 8; const sc = small.getContext('2d'); sc.filter = 'blur(3px)'; sc.drawImage(out, 0, 0, small.width, small.height);
  g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.62; g.imageSmoothingEnabled = true; g.drawImage(small, 0, 0, W, H); g.restore();
  // everything else in ONE pixel pass on the CPU (canvas compositing tricks rendered black under SwiftShader):
  // barrel curvature, the red and blue guns two pixels apart, an aperture grille, scanlines, vignette, rounded glass
  const src = g.getImageData(0, 0, W, H).data, dst = g.createImageData(W, H), d = dst.data, K = 0.12, CR = 90, f = Math.floor(t * 30), wob = (y) => Math.sin(y * 0.013 + t * 7) * 1.6 + (Math.abs(((t * 0.21) % 1.2) * H - y) < 26 ? Math.sin(y * 0.9 + f) * 9 : 0);
  for (let y = 0; y < H; y++) {
    const v = y / (H - 1) * 2 - 1, scan = (y + (f & 1)) % 6 >= 3 ? 0.42 : 1, wx = wob(y);   // heavier lines that crawl a row a frame, and a wobble with a torn band
    for (let x = 0; x < W; x++) {
      const u = x / (W - 1) * 2 - 1, i = (y * W + x) * 4;
      const su = u * (1 + K * v * v), sv = v * (1 + K * u * u);   // where this point of the glass looks into the flat picture
      const sx = Math.round((su + 1) / 2 * (W - 1) + wx), sy = Math.round((sv + 1) / 2 * (H - 1));
      const ex = Math.min(x, W - 1 - x), ey = Math.min(y, H - 1 - y);
      let inside = sx >= 5 && sx < W - 5 && sy >= 0 && sy < H && ex > 6 && ey > 6;
      if (inside && ex < CR && ey < CR) { const dx = CR - ex, dy = CR - ey; inside = dx * dx + dy * dy < CR * CR; }
      if (!inside) { d[i] = d[i + 1] = d[i + 2] = 0; d[i + 3] = 255; continue; }
      const j = (sy * W + sx) * 4, rr = u * u * 0.55 + v * v * 0.45, vig = 1 - 0.9 * Math.min(1, Math.max(0, rr - 0.18) / 0.82);
      const m = x % 3, k = scan * vig * 1.32;   // a slot mask: each column favours one gun
      d[i] = src[j + 16] * k * (m === 0 ? 1.08 : 0.8); d[i + 1] = src[j + 1] * k * (m === 1 ? 1.08 : 0.8); d[i + 2] = src[j - 14] * k * (m === 2 ? 1.08 : 0.8); d[i + 3] = 255;
    }
  }
  g.putImageData(dst, 0, 0);
  // a slow roll bar and grain, on the glass
  const rb = ((t * 0.35) % 1.4 - 0.2) * H; const gr = g.createLinearGradient(0, rb - 120, 0, rb + 120); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,.09)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, rb - 120, W, 240);
  const gl = g.createRadialGradient(W * 0.28, H * 0.16, 10, W * 0.28, H * 0.16, W * 0.6); gl.addColorStop(0, 'rgba(255,255,255,.08)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.fillRect(0, 0, W, H);   // the room on the glass
  const r = R(1 + Math.floor(t * 30)); g.fillStyle = 'rgba(255,255,255,.09)'; for (let i = 0; i < 6000; i++) g.fillRect(70 + r() * (W - 140), 70 + r() * (H - 140), 2, 2);
}

let frame;
if (LAYOUT === 'head') {
  frame = (t) => { const p = C.pose(Math.floor(t * 12) / 12); g.clearRect(0, 0, W, H); head(W / 2, H / 2 - (p.y || 0) * 300, 300, p);
    if (CRT) { g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(0,0,0,.35)'; for (let y = 0; y < H; y += 5) g.fillRect(0, y + 3, W, 2); g.restore(); }
    return out; };
} else {
  frame = (t) => {
    const p = C.pose(Math.floor(t * 12) / 12), L = p.lights ?? 1;   // on twos, like the clay
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); studio(t, p, L);
    if (p.flash) { g.fillStyle = ACC; g.globalAlpha = clamp(p.flash); g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    if (LAYOUT === 'slot') { const x = 60, y = 250, w = 960, h = 540; shape([[x - 20, y - 20], [x + w + 20, y - 20], [x + w + 20, y + h + 20], [x - 20, y + h + 20]], '#141826', 12); g.fillStyle = ACC; g.fillRect(x - 8, y - 8, w + 16, h + 16); }
    if (CRT) tube(t);
    if (LAYOUT === 'slot') { const x = 60, y = 250, w = 960, h = 540; if (Q.get('green') === '1') { g.fillStyle = '#00ff00'; g.fillRect(x, y, w, h); } else g.clearRect(x, y, w, h); }
    return out;
  };
}
window.__clip = { fps: FPS, frames: Math.round(DUR * FPS), dur: DUR, w: W, h: H, clips: Object.keys(CLIPS), frame(i) { return frame(i / FPS).toDataURL('image/png'); } };
window.__ready = true;
