// THE STREET, AS PICTURES (v48): what cover looks like once it has been hit,
// and the three hazards. Broken cover is cut out of the piece's own drawing, so
// every prop in the game breaks and none of them needed new art.
//
// The pixel half (`wreck`, `rim`) is pure and takes RGBA arrays, so a bare-node
// gate can hold it. The drawing half takes a canvas context.

const INK = [14, 15, 20];
export function dice(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const tileSeed = (x, y) => (x * 73856093) ^ (y * 19349663) ^ 0x5bd1e995;

// Room around the piece for what falls off it, in cut pixels.
export const SPILL = 14, UNDER = 9;
export const STAGES = ['worn', 'rubble', 'debris'];

/**
 * A battered copy of a prop. `src` is its RGBA cut, w by h, standing on row
 * `foot`. `worn` has a bite out of the top and a crack under it; `rubble` is
 * the lower part with a broken edge and pieces round it; `debris` is only the
 * pieces. The result is padded by SPILL left, right, and UNDER below.
 */
export function wreck(src, w, h, foot, seed, stage) {
  const rnd = dice(seed + STAGES.indexOf(stage) * 977), W = w + SPILL * 2, H = h + UNDER;
  const out = new Uint8ClampedArray(W * H * 4);
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && src[(y * w + x) * 4 + 3] > 127;
  const put = (x, y, c, k = 1) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 4;
    out[i] = c[0] * k; out[i + 1] = c[1] * k; out[i + 2] = c[2] * k; out[i + 3] = 255;
  };
  const at = (x, y) => { const i = (y * w + x) * 4; return [src[i], src[i + 1], src[i + 2]]; };
  let left = w, right = -1, top = h;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (solid(x, y)) { left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); }
  const iw = Math.max(1, right - left + 1), ih = Math.max(1, foot - top + 1);

  // Where the broken edge runs, per column: above it is gone.
  const cut = new Array(w).fill(-1);
  if (stage !== 'debris') {
    const from = stage === 'rubble' ? left : Math.round(left + iw * (0.15 + rnd() * 0.4));
    const to = stage === 'rubble' ? right : Math.round(from + iw * 0.36);
    const deep = stage === 'rubble' ? 0.56 : 0.24;
    let level = deep;
    for (let x = from; x <= Math.min(right, to); x++) {
      if ((x - from) % 3 === 0) level = deep + (rnd() - 0.5) * (stage === 'rubble' ? 0.26 : 0.16);
      const edge = stage === 'rubble' ? 1 : Math.min(1, Math.min(x - from, to - x) / (iw * 0.1) + 0.3);
      cut[x] = Math.round(top + ih * level * edge);
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!solid(x, y) || y < cut[x]) continue;
      const lip = cut[x] >= 0 && (y === cut[x] || y < cut[x - 1] || y < cut[x + 1]);
      if (lip) put(x + SPILL, y, INK); else put(x + SPILL, y, at(x, y), stage === 'rubble' && y < cut[x] + 3 ? 1.25 : 1);
    }
    if (stage === 'worn') {
      let x = Math.round((from + to) / 2), y = cut[Math.min(w - 1, x)];
      for (let i = 0; i < ih * 0.5; i++, y++) { if (solid(x, y)) put(x + SPILL, y, INK); if (rnd() < 0.6) x += rnd() < 0.5 ? -1 : 1; }
    }
  }

  // Pieces: patches of the piece itself, turned, in the same hard outline.
  const n = stage === 'worn' ? 3 : stage === 'rubble' ? 7 : 11, spread = stage === 'debris' ? 0.95 : 1.15;
  const bits = [];
  for (let i = 0; i < n; i++) {
    const a = (i + rnd() * 0.8) / n * Math.PI * 2, d = stage === 'debris' ? 0.25 + rnd() * 0.75 : 0.75 + rnd() * 0.35;
    const reach = Math.min(w / 2 + SPILL - 5, 24);
    bits.push({ x: Math.round((left + right) / 2 + SPILL + Math.cos(a) * reach * d * spread), y: Math.round(foot - 1 + Math.sin(a) * 9 * d), r: 2 + Math.floor(rnd() * 3) });
  }
  bits.sort((p, q) => p.y - q.y);
  for (const b of bits) {
    // Behind a piece that still stands, a bit is hidden by it.
    if (stage !== 'debris' && b.y < foot - 3 && Math.abs(b.x - SPILL - (left + right) / 2) < iw * 0.4) continue;
    let sx = left, sy = foot, tries = 40;
    do { sx = left + Math.floor(rnd() * iw); sy = top + Math.floor(rnd() * ih); } while (!solid(sx, sy) && tries--);
    const long = 1 + rnd() * 0.9, turn = rnd() < 0.5, lean = rnd() - 0.5;
    const inside = (x, y) => Math.abs(x + y * lean) <= b.r * long && Math.abs(y) <= b.r * 0.62;
    for (let y = -b.r - 1; y <= b.r + 1; y++) for (let x = -b.r * 2 - 1; x <= b.r * 2 + 1; x++) {
      if (inside(x, y)) {
        const px = turn ? sx + y : sx + x, py = turn ? sy + x : sy + y;
        put(b.x + x, b.y + y, solid(px, py) ? at(px, py) : solid(sx, sy) ? at(sx, sy) : INK, y < 0 ? 1.18 : 0.85);
      } else if (inside(x - 1, y) || inside(x + 1, y) || inside(x, y - 1) || inside(x, y + 1)) put(b.x + x, b.y + y, INK);
    }
  }
  return { data: out, w: W, h: H, foot };
}

/**
 * A line of light round a figure, one pixel outside its dark outline, so two
 * people standing in each other's way stay two people. Works per cell of a
 * sheet: nothing bleeds into the next drawing. Mutates and returns `data`.
 */
export function rim(data, w, h, cellW, cellH, colour) {
  const on = new Uint8Array(w * h);
  for (let i = 0; i < on.length; i++) {
    const j = i * 4;
    on[i] = data[j + 3] > 127 ? 1 : 0;
    // A few edge pixels kept the magenta the drawings were made on. Nobody
    // wears that colour: it goes to the grey underneath it.
    if (on[i] && data[j] - data[j + 1] > 60 && data[j + 2] - data[j + 1] > 60) data[j] = data[j + 2] = data[j + 1];
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (on[i]) continue;
    const cx = x % cellW, cy = y % cellH;
    // Lit from above: the crown and both sides, not under the shoes.
    if ((cx > 0 && on[i - 1]) || (cx < cellW - 1 && on[i + 1]) || (cy < cellH - 1 && on[i + w])) {
      data[i * 4] = colour[0]; data[i * 4 + 1] = colour[1]; data[i * 4 + 2] = colour[2]; data[i * 4 + 3] = colour[3];
    }
  }
  return data;
}

// Louder paint for a louder street: more colour and a lifted middle, darks kept
// dark so the drawing's own line still holds the shape together.
export function pop(data, sat = 1.3, lift = 1.16) {
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue;
    const r = data[i], g = data[i + 1], b = data[i + 2], l = r * 0.3 + g * 0.59 + b * 0.11;
    const k = 1 + (lift - 1) * Math.min(1, l / 60);
    data[i] = (l + (r - l) * sat) * k; data[i + 1] = (l + (g - l) * sat) * k; data[i + 2] = (l + (b - l) * sat) * k;
  }
  return data;
}
// One more pixel of dark line round every drawing on a sheet, inside its cell.
export function outline(data, w, h, cellW = w, cellH = h) {
  const on = new Uint8Array(w * h);
  for (let i = 0; i < on.length; i++) on[i] = data[i * 4 + 3] > 127 ? 1 : 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (on[i]) continue;
    const cx = x % cellW, cy = y % cellH;
    if ((cx > 0 && on[i - 1]) || (cx < cellW - 1 && on[i + 1]) || (cy < cellH - 1 && on[i + w]) || (cy > 0 && on[i - w])) {
      data[i * 4] = INK[0]; data[i * 4 + 1] = INK[1]; data[i * 4 + 2] = INK[2]; data[i * 4 + 3] = 255;
    }
  }
  return data;
}

// ── hazards ─────────────────────────────────────────────────────────
const px = (c, x, y, w, h, ink) => { c.fillStyle = ink; c.fillRect(Math.round(x * 2) / 2, Math.round(y * 2) / 2, w, h); };
const FLAME = ['#7d2413', '#d2481f', '#f58a2e', '#ffd98a'];

// Flames, as columns one board pixel wide. `front` is the low row that burns in
// front of whoever is standing in it. `beat` is a whole number of held frames.
export function drawFlames(c, x, y, seed, beat, front) {
  const span = front ? 9 : 11, tall = front ? 6 : 15, base = y + (front ? 5 : 1);
  for (let i = -span; i <= span; i++) {
    const n = Math.sin(i * 0.9 + seed + beat * 1.7) * 0.5 + Math.sin(i * 2.3 - beat * 2.4 + seed * 3) * 0.5;
    const env = 1 - (i / (span + 1)) ** 2, hgt = Math.max(1, tall * env * (0.62 + 0.38 * n));
    const foot = base - Math.abs(i) * (front ? 0.38 : -0.1);
    FLAME.forEach((ink, k) => {
      const s = [1, 0.74, 0.46, 0.2][k];
      if (k && Math.abs(i) > span * (1 - k * 0.2)) return;
      px(c, x + i, foot - hgt * s, 1, hgt * s, ink);
    });
  }
  if (!front) for (let e = 0; e < 3; e++) {
    const k = ((beat * 0.13 + e * 0.37 + seed * 0.1) % 1 + 1) % 1;
    px(c, x + Math.sin(e * 2.1 + seed + k * 3) * 8, y - 8 - k * 18, 1, 1, k < 0.6 ? FLAME[2] : FLAME[1]);
  }
}

export function drawScorch(c, x, y) {
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.translate(x, y); c.scale(1, 0.5);
  const g = c.createRadialGradient(0, 0, 2, 0, 0, 34);
  g.addColorStop(0, 'rgba(255,120,40,0.34)'); g.addColorStop(1, 'rgba(255,90,30,0)');
  c.fillStyle = g; c.fillRect(-34, -34, 68, 68);
  c.restore();
}

// Steps going down out of the light, toward the lower right.
export function drawStairs(c, x, y, tw, th) {
  c.save();
  c.beginPath(); c.moveTo(x, y - th / 2); c.lineTo(x + tw / 2, y); c.lineTo(x, y + th / 2); c.lineTo(x - tw / 2, y); c.closePath();
  c.fillStyle = '#050608'; c.fill(); c.clip();
  const n = 5, inks = ['#5d6169', '#454951', '#2f3239', '#1d1f25', '#101116'];
  for (let i = 0; i < n; i++) {
    // Strip i of the tile along +x, dropped a little further each time.
    const a = i / n, b = (i + 1) / n, drop = i * 1.5;
    const p = (u, v) => [x + (u - v) * tw / 2, y - th / 2 + (u + v) * th / 2 + drop];
    const q = [p(a, 0), p(b, 0), p(b, 1), p(a, 1)];
    c.beginPath(); q.forEach(([qx, qy], j) => (j ? c.lineTo(qx, qy) : c.moveTo(qx, qy))); c.closePath();
    c.fillStyle = inks[i]; c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.75)'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(...q[1]); c.lineTo(...q[2]); c.stroke();
  }
  c.restore();
}
// The rail round its two far sides: the thing you see from across a yard.
export function drawRail(c, x, y, tw, th) {
  const pts = [[x - tw / 2 + 1, y], [x, y - th / 2 + 0.5], [x + tw / 2 - 1, y]], up = 9;
  for (const [ink, lw] of [['#0e0f14', 2.5], ['#8b929c', 1]]) {
    c.strokeStyle = ink; c.lineWidth = lw; c.lineJoin = 'round';
    for (const h of [up, up * 0.5]) { c.beginPath(); pts.forEach(([a, b], i) => (i ? c.lineTo(a, b - h) : c.moveTo(a, b - h))); c.stroke(); }
    for (const [a, b] of pts) { c.beginPath(); c.moveTo(a, b); c.lineTo(a, b - up); c.stroke(); }
  }
}

export function drawGlass(c, x, y, seed, beat) {
  const rnd = dice(seed);
  for (let i = 0; i < 13; i++) {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()), gx = x + Math.cos(a) * d * 12, gy = y + Math.sin(a) * d * 5.5, big = rnd() < 0.45;
    const green = i % 3 === 0;
    px(c, gx, gy + 0.5, big ? 3 : 2, 1, 'rgba(8,10,14,0.6)');
    px(c, gx, gy - (big ? 1 : 0.5), big ? 2.5 : 1.5, big ? 1.5 : 1, green ? '#5f9a78' : '#8fb4c6');
    // One or two shards catch the light at a time.
    if ((i + beat) % 9 === 0) { px(c, gx + 0.5, gy - 1.5, 1, 1, '#ffffff'); } else px(c, gx, gy - (big ? 1 : 0.5), 1, 0.5, green ? '#b5e0c4' : '#dcf0f8');
  }
}
