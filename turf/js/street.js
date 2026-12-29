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
 * pieces. `f` is how many source pixels make one step of the breaking, so a
 * finely painted prop breaks in the same sized pieces. The result is padded by
 * SPILL * f left and right, and UNDER * f below.
 */
export function wreck(src, w, h, foot, seed, stage, f = 1) {
  const rnd = dice(seed + STAGES.indexOf(stage) * 977), side = SPILL * f, W = w + side * 2, H = h + UNDER * f, line = Math.max(1, Math.round(f * 0.7));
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
      if ((x - from) % (3 * f) === 0) level = deep + (rnd() - 0.5) * (stage === 'rubble' ? 0.26 : 0.16);
      const edge = stage === 'rubble' ? 1 : Math.min(1, Math.min(x - from, to - x) / (iw * 0.1) + 0.3);
      cut[x] = Math.round(top + ih * level * edge);
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!solid(x, y) || y < cut[x]) continue;
      const lip = cut[x] >= 0 && (y < cut[x] + line || y < cut[x - line] || y < cut[x + line]);
      if (lip) put(x + side, y, INK); else put(x + side, y, at(x, y), stage === 'rubble' && y < cut[x] + 3 * f ? 1.25 : 1);
    }
    if (stage === 'worn') {
      let x = Math.round((from + to) / 2), y = cut[Math.min(w - 1, x)];
      for (let i = 0; i < ih * 0.5; i++, y++) { for (let q = 0; q < line; q++) if (solid(x + q, y)) put(x + q + side, y, INK); if (rnd() < 0.6) x += rnd() < 0.5 ? -1 : 1; }
    }
  }

  // Pieces: patches of the piece itself, turned, in the same hard outline.
  const n = stage === 'worn' ? 3 : stage === 'rubble' ? 7 : 11, spread = stage === 'debris' ? 0.95 : 1.15;
  const bits = [];
  for (let i = 0; i < n; i++) {
    const a = (i + rnd() * 0.8) / n * Math.PI * 2, d = stage === 'debris' ? 0.25 + rnd() * 0.75 : 0.75 + rnd() * 0.35;
    const reach = Math.min(w / 2 + side - 5 * f, 24 * f);
    bits.push({ x: Math.round((left + right) / 2 + side + Math.cos(a) * reach * d * spread), y: Math.round(foot - f + Math.sin(a) * 9 * f * d), r: (2 + Math.floor(rnd() * 3)) * f });
  }
  bits.sort((p, q) => p.y - q.y);
  for (const b of bits) {
    // Behind a piece that still stands, a bit is hidden by it.
    if (stage !== 'debris' && b.y < foot - 3 * f && Math.abs(b.x - side - (left + right) / 2) < iw * 0.4) continue;
    let sx = left, sy = foot, tries = 40;
    do { sx = left + Math.floor(rnd() * iw); sy = top + Math.floor(rnd() * ih); } while (!solid(sx, sy) && tries--);
    const long = 1 + rnd() * 0.9, turn = rnd() < 0.5, lean = rnd() - 0.5;
    const inside = (x, y) => Math.abs(x + y * lean) <= b.r * long && Math.abs(y) <= b.r * 0.62;
    for (let y = -b.r - line; y <= b.r + line; y++) for (let x = -b.r * 2 - line; x <= b.r * 2 + line; x++) {
      if (inside(x, y)) {
        const px = turn ? sx + y : sx + x, py = turn ? sy + x : sy + y;
        put(b.x + x, b.y + y, solid(px, py) ? at(px, py) : solid(sx, sy) ? at(sx, sy) : INK, y < 0 ? 1.18 : 0.85);
      } else if (inside(x - line, y) || inside(x + line, y) || inside(x, y - line) || inside(x, y + line)) put(b.x + x, b.y + y, INK);
    }
  }
  return { data: out, w: W, h: H, foot };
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
// ── hazards ─────────────────────────────────────────────────────────
const FLAME = [['rgba(150,44,16,0.75)', 1], ['rgba(222,92,28,0.85)', 0.84], ['rgba(250,160,56,0.9)', 0.6], ['#ffe3a4', 0.34]];

// Flames, as thin tongues that lick to a point. `front` is the low row that burns
// in front of whoever is standing in it. `beat` is a whole number of held frames.
export function drawFlames(c, x, y, seed, beat, front) {
  const n = front ? 9 : 13, tall = front ? 6 : 16, base = y + (front ? 5.5 : 2), span = front ? 9 : 10, tongues = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1) * 2 - 1, own = Math.abs(Math.sin(i * 12.9 + seed)), wob = Math.sin(i * 2.1 + seed + beat * 1.7) * 0.5 + Math.sin(i * 3.7 - beat * 2.4 + seed * 3) * 0.5;
    tongues.push({ x: x + t * span, y: base - Math.abs(t) * (front ? 4 : 0.5) - own * 1.5, h: tall * (1 - t * t * 0.75) * (0.42 + own * 0.5 + 0.24 * wob), w: (front ? 1.5 : 2) + own * 0.9, lean: wob * 2 + (beat % 3 - 1) * 0.5 });
  }
  for (const [ink, k] of FLAME) {
    c.fillStyle = ink;
    for (const q of tongues) {
      const w = q.w * (0.35 + k * 0.65), h = q.h * k, tip = q.lean * k;
      c.beginPath(); c.moveTo(q.x - w * 0.6, q.y);
      c.bezierCurveTo(q.x - w * 1.5, q.y - h * 0.35, q.x - w * 0.2 - tip * 0.6, q.y - h * 0.6, q.x + tip, q.y - h);
      c.bezierCurveTo(q.x + tip * 0.2 + w * 0.5, q.y - h * 0.62, q.x + w * 1.5, q.y - h * 0.3, q.x + w * 0.6, q.y);
      c.quadraticCurveTo(q.x, q.y + w * 0.5, q.x - w * 0.6, q.y); c.fill();
    }
  }
  if (!front) for (let e = 0; e < 4; e++) {
    const k = ((beat * 0.13 + e * 0.29 + seed * 0.1) % 1 + 1) % 1;
    c.fillStyle = k < 0.6 ? '#ffb45c' : '#c8441c'; c.beginPath(); c.arc(x + Math.sin(e * 2.1 + seed + k * 3) * 8, y - 8 - k * 20, 0.35, 0, Math.PI * 2); c.fill();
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
  for (let i = 0; i < 22; i++) {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()), gx = x + Math.cos(a) * d * 12, gy = y + Math.sin(a) * d * 5.5, r = 0.6 + rnd() * 1.5, turn = rnd() * 6.28;
    const pts = [0, 1, 2].map(k => { const q = turn + k * 2.1 + rnd() * 0.7, l = r * (0.6 + rnd() * 0.7); return [Math.cos(q) * l, Math.sin(q) * l * 0.55]; });
    const shard = (ox, oy, ink) => { c.fillStyle = ink; c.beginPath(); pts.forEach(([u, v]) => c.lineTo(gx + ox + u, gy + oy + v)); c.closePath(); c.fill(); };
    shard(0.2, 0.35, 'rgba(6,8,12,0.65)');
    // One or two shards catch the light at a time.
    shard(0, 0, (i + beat) % 9 === 0 ? '#f4fbff' : i % 3 === 0 ? 'rgba(120,168,140,0.85)' : 'rgba(150,180,196,0.8)');
  }
}
