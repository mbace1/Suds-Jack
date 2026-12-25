// history/core.js — what every stop of HISTORY OF TWIN-STICK shares (v198): the dice, the drawing in an original's own
// pixels, the gels redrawn in a year's own hand, bodies that are really carved, hits, rooms on tiles, and the bot's thumb.
// Nothing here touches the game's own sim, scores or saves: the reel is a small game of its own, loaded when it is opened.
import { GEL_KINDS } from './gels.js?v=199';

const TAU = Math.PI * 2,
  clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
  hyp = Math.hypot,
  lerp = (a, b, t) => a + (b - a) * t,
  fl = Math.floor;
const rng = (a) => () => {
  a |= 0;
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
let R = rng(7);
const setR = (r) => {
  R = r;
};
const rr = (a, b) => a + R() * (b - a),
  ri = (a, b) => fl(rr(a, b + 1)),
  pick = (a) => a[fl(R() * a.length)];
const cv = (w, h) => {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  },
  C2 = (c) => c.getContext('2d', { willReadFrequently: true });
const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const tone = (h, k) =>
  '#' +
  rgb(h)
    .map((v) =>
      clamp(Math.round(k <= 1 ? v * k : v + (255 - v) * (k - 1)), 0, 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
const cache = new Map(),
  once = (k, f) => {
    if (!cache.has(k)) cache.set(k, f());
    return cache.get(k);
  };
const MINT = '#6ff5d0';

// ---- sound: one short voice an event
let AC = null,
  OUT = null,
  soundOn = false,
  wave = 'square';
const setAudio = (ctx, out) => {
    AC = ctx;
    OUT = out;
  },
  setSound = (v) => {
    soundOn = v;
  },
  setWave = (v) => {
    wave = v;
  };
const sfx = (f, to, len, vol = 0.05, w = wave) => {
  if (!AC || !soundOn) return;
  const t = AC.currentTime,
    o = AC.createOscillator(),
    a = AC.createGain();
  o.type = w;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len);
  a.gain.setValueAtTime(vol, t);
  a.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(a).connect(OUT);
  o.start(t);
  o.stop(t + len);
};

// ---- drawing. World units are the original's own pixels; K is buffer pixels a unit; CAM the view's top left corner
let g = null,
  K = 1;
const CAM = { x: 0, y: 0 },
  setG = (ctx, k) => {
    g = ctx;
    if (k) K = k;
  };
// REDUCE MOTION: no shake, no swaying floor, no flashing colours (reel.js sets it as it opens)
let CALM = false;
const setCalm = (v) => {
  CALM = v;
};
const world = () => g.setTransform(K, 0, 0, K, -CAM.x * K, -CAM.y * K);
const box = (x, y, w, h, c) => {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
};
const dot = (x, y, w, h, c) => {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), w, h);
};
const disc = (x, y, r, c) => {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, Math.max(0, r), 0, TAU);
  g.fill();
};
const oval = (x, y, a, b, c) => {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, Math.max(0, a), Math.max(0, b), 0, 0, TAU);
  g.fill();
};
const line = (x, y, u, v, c, w = 1) => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(u, v);
  g.stroke();
};
const put = (c, x, y, o = {}) => {
  const w = o.w ?? c.width,
    h = o.h ?? c.height * (w / c.width);
  if (o.a) {
    g.save();
    g.translate(x, y);
    g.rotate(o.a);
    g.drawImage(c, -w / 2, -h / 2, w, h);
    g.restore();
  } else if (o.flip) {
    g.save();
    g.translate(x, y);
    g.scale(-1, 1);
    g.drawImage(c, -w / 2, -h / 2, w, h);
    g.restore();
  } else if (K === 1) g.drawImage(c, Math.round(x - w / 2), Math.round(y - h / 2), Math.round(w), Math.round(h));
  else g.drawImage(c, x - w / 2, y - h / 2, w, h);
};
const word = (t, x, y, size, c, al = 'center', font = '800 $px "Archivo",system-ui,sans-serif') => {
  g.font = font.replace('$', size);
  g.textAlign = al;
  g.textBaseline = 'middle';
  g.fillStyle = c;
  g.fillText(t, x, y);
};
// a 5 x 7 letter, as every arcade board had one
const F57 =
  '0000000000 00005F0000 0007000700 147F147F14 242A7F2A12 2313086462 3649562050 0008070300 001C224100 0041221C00 2A1C7F1C2A 08083E0808 0080703000 0808080808 0000606000 2010080402 3E5149453E 00427F4000 7249494946 2141494D33 1814127F10 2745454539 3C4A494931 4121110907 3649494936 464949291E 0000140000 0040340000 0008142241 1414141414 0041221408 0201590906 3E415D594E 7C1211127C 7F49494936 3E41414122 7F4141413E 7F49494941 7F09090901 3E41415173 7F0808087F 00417F4100 2040413F01 7F08142241 7F40404040 7F021C027F 7F0408107F 3E4141413E 7F09090906 3E4151215E 7F09192946 2649494932 03017F0103 3F4040403F 1F2040201F 3F4038403F 6314081463 0304780403 6159494D43'.split(
    ' ',
  );
const txt = (t, x, y, c, o = {}) => {
  t = String(t);
  const s = o.s ?? 1,
    fat = o.fat ? 1 : 0,
    adv = (6 + fat) * s,
    w = t.length * adv - s;
  if (o.al === 'c') x -= w / 2;
  else if (o.al === 'r') x -= w;
  x = Math.round(x);
  y = Math.round(y);
  for (const [dx, dy, col] of [...(o.sh ? [[s * (o.sd ?? 1), s * (o.sd ?? 1), o.sh]] : []), [0, 0, c]]) {
    for (let i = 0; i < t.length; i++) {
      const m = F57[t.charCodeAt(i) - 32];
      if (!m) continue;
      for (let a = 0; a < 5; a++) {
        const b = parseInt(m.slice(a * 2, a * 2 + 2), 16);
        for (let r = 0; r < 7; r++)
          if ((b >> r) & 1) {
            g.fillStyle = Array.isArray(col) ? col[Math.min(col.length - 1, fl((r / 7) * col.length))] : col;
            g.fillRect(x + dx + i * adv + a * s, y + dy + r * s, s * (1 + fat), s);
          }
      }
    }
  }
  return w;
};
const art = (rows, pal) => {
  const c = cv(rows[0].length, rows.length),
    q = C2(c);
  rows.forEach((r, y) =>
    [...r].forEach((ch, x) => {
      if (pal[ch]) {
        q.fillStyle = pal[ch];
        q.fillRect(x, y, 1, 1);
      }
    }),
  );
  return c;
};

// ---- the gels, in a year's own hand. px: how wide; o: { lv levels a channel, di dither, ol outline colour, sat, hue, dark, grey, pal }
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.47);
let ATLAS = null;
const setAtlas = (im) => {
  ATLAS = im;
};

const gel = (kind, view, px, o = {}) =>
  once(`${kind}${view}${px}${JSON.stringify(o)}`, () => {
    const n = GEL_KINDS.indexOf(kind) * 2 + (view === 't' ? 1 : 0),
      N = 112,
      pad = o.ol ? Math.ceil(o.ow ?? 1) : 0,
      W = Math.round(px) + pad * 2;
    let src = cv(N, N);
    C2(src).drawImage(ATLAS, (n % 8) * N, fl(n / 8) * N, N, N, 0, 0, N, N);
    for (let w = N; w / 2 > px; w /= 2) {
      const h = cv(w / 2, w / 2),
        q = C2(h);
      q.imageSmoothingEnabled = true;
      q.drawImage(src, 0, 0, w / 2, w / 2);
      src = h;
    }
    const c = cv(W, W),
      q = C2(c);
    q.imageSmoothingEnabled = true;
    if (o.sat || o.hue || o.dark || o.grey)
      q.filter = `saturate(${o.sat ?? 1}) hue-rotate(${o.hue ?? 0}deg) brightness(${o.dark ?? 1}) grayscale(${o.grey ?? 0})`;
    q.drawImage(src, pad, pad, px, px);
    q.filter = 'none';
    const im = q.getImageData(0, 0, W, W),
      d = im.data,
      pal = o.pal?.map(rgb),
      hard = !!(o.lv || pal || o.ol);
    for (let y = 0; y < W; y++)
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        if (hard) d[i + 3] = d[i + 3] > 120 ? 255 : 0;
        if (!d[i + 3]) continue;
        const b = o.di ? BAYER[(y % 4) * 4 + (x % 4)] * o.di : 0;
        if (pal) {
          let m = 1e9,
            w = pal[0];
          for (const p of pal) {
            const e = (d[i] + b * 60 - p[0]) ** 2 + (d[i + 1] + b * 60 - p[1]) ** 2 + (d[i + 2] + b * 60 - p[2]) ** 2;
            if (e < m) {
              m = e;
              w = p;
            }
          }
          d[i] = w[0];
          d[i + 1] = w[1];
          d[i + 2] = w[2];
        } else if (o.lv) for (let j = 0; j < 3; j++) d[i + j] = clamp((Math.round((d[i + j] / 255) * o.lv + b) / o.lv) * 255, 0, 255);
      }
    if (o.ol) {
      const L = rgb(o.ol),
        a0 = new Uint8Array(W * W);
      for (let i = 0; i < W * W; i++) a0[i] = d[i * 4 + 3] > 100 ? 1 : 0;
      const w = o.ow ?? 1,
        wi = Math.ceil(w);
      for (let y = 0; y < W; y++)
        for (let x = 0; x < W; x++)
          if (!a0[y * W + x]) {
            let hit = false;
            for (let v = -wi; v <= wi && !hit; v++)
              for (let u = -wi; u <= wi; u++)
                if (u * u + v * v <= w * w + 0.3 && a0[(y + v) * W + x + u] && x + u >= 0 && x + u < W && y + v >= 0 && y + v < W) {
                  hit = true;
                  break;
                }
            if (hit) {
              const i = (y * W + x) * 4;
              d[i] = L[0];
              d[i + 1] = L[1];
              d[i + 2] = L[2];
              d[i + 3] = 255;
            }
          }
    }
    q.putImageData(im, 0, 0);
    return c;
  });
const white = (c) => {
  const k = (c.__w ??= (() => {
    const w = cv(c.width, c.height),
      q = C2(w);
    q.drawImage(c, 0, 0);
    q.globalCompositeOperation = 'source-in';
    q.fillStyle = '#fff';
    q.fillRect(0, 0, w.width, w.height);
    return w;
  })());
  return k;
};

// ---- 2.0's promise: a body is really cut. A jel is a picture whose pixels have a depth; a shot digs one level down in a
// round, a pixel dug through is gone, and what no longer hangs together falls off as its own piece
const jel = (c, depth = 2, core) => {
  const j = { w: c.width, h: c.height, c: cv(c.width, c.height), depth };
  j.q = C2(j.c);
  j.q.drawImage(c, 0, 0);
  j.o = j.q.getImageData(0, 0, j.w, j.h);
  j.im = j.q.getImageData(0, 0, j.w, j.h);
  j.d = new Uint8Array(j.w * j.h);
  j.n = 0;
  for (let i = 0; i < j.d.length; i++)
    if (j.o.data[i * 4 + 3] > 90) j.n++;
    else j.d[i] = 99;
  j.n0 = j.n;
  if (core) {
    j.core = core;
    j.co = C2(core).getImageData(0, 0, j.w, j.h);
  }
  return j;
};
const paint = (j, x0 = 0, y0 = 0, x1 = j.w, y1 = j.h) => {
  const { w, h, d, im, o, depth } = j;
  for (let y = Math.max(0, y0); y < Math.min(h, y1); y++)
    for (let x = Math.max(0, x0); x < Math.min(w, x1); x++) {
      const i = y * w + x,
        p = i * 4,
        k = d[i];
      if (k >= depth) {
        im.data[p + 3] = 0;
        continue;
      }
      const up = y ? d[i - w] : 99,
        lf = x ? d[i - 1] : 99,
        dn = y < h - 1 ? d[i + w] : 99,
        rt = x < w - 1 ? d[i + 1] : 99;
      let m = [1, 0.66, 0.46, 0.34][k] ?? 1,
        a = 0;
      if (k) {
        if (up < k || lf < k) m *= 0.7;
        if (dn < k || rt < k) {
          a = 70;
          m *= 1.15;
        }
      } else if ((dn > 0 && dn < 99) || (rt > 0 && rt < 99) || (up > 0 && up < 99) || (lf > 0 && lf < 99)) a = 60;
      if (k && j.co) {
        m = k === 1 ? 1 : 0.72;
        if (up < k || lf < k) m *= 0.62;
        if (dn < k || rt < k) m *= 1.25;
        a = 0;
      }
      const src = k && j.co ? j.co : o;
      for (let t = 0; t < 3; t++) im.data[p + t] = clamp(src.data[p + t] * m + a, 0, 255);
      im.data[p + 3] = o.data[p + 3];
    }
  j.q.putImageData(im, 0, 0);
};
const solidAt = (j, x, y) => {
  const u = fl(x + j.w / 2),
    v = fl(y + j.h / 2);
  return u >= 0 && v >= 0 && u < j.w && v < j.h && j.d[v * j.w + u] < j.depth;
};
const dig = (j, x, y, r, by = 1) => {
  const u = x + j.w / 2,
    v = y + j.h / 2,
    ph = R() * 6;
  for (let b = fl(v - r - 1); b <= v + r + 1; b++)
    for (let a = fl(u - r - 1); a <= u + r + 1; a++) {
      if (a < 0 || b < 0 || a >= j.w || b >= j.h) continue;
      const t = Math.atan2(b - v, a - u),
        q = r * (1 + 0.16 * Math.sin(t * 3 + ph) + 0.1 * Math.sin(t * 5 - ph));
      if ((a + 0.5 - u) ** 2 + (b + 0.5 - v) ** 2 < q * q) {
        const i = b * j.w + a;
        if (j.d[i] < j.depth) {
          j.d[i] = Math.min(99, j.d[i] + by);
          if (j.d[i] >= j.depth) j.n--;
        }
      }
    }
  const w = loose(j);
  paint(j, fl(u - r - 3), fl(v - r - 3), Math.ceil(u + r + 3), Math.ceil(v + r + 3));
  return w;
};
const slit = (j, a, off = 0, w = 1.4) => {
  const c = Math.cos(a),
    n = Math.sin(a);
  for (let y = 0; y < j.h; y++)
    for (let x = 0; x < j.w; x++)
      if (Math.abs(-(x + 0.5 - j.w / 2) * n + (y + 0.5 - j.h / 2) * c - off) < w && j.d[y * j.w + x] < j.depth) {
        j.d[y * j.w + x] = 99;
        j.n--;
      }
  const l = loose(j);
  paint(j);
  return l;
};
const loose = (j) => {
  const { w, h, d, depth } = j,
    id = new Int32Array(w * h),
    parts = [],
    st = [];
  for (let s = 0; s < w * h; s++) {
    if (id[s] || d[s] >= depth) continue;
    const me = parts.length + 1;
    let n = 0,
      x0 = w,
      y0 = h,
      x1 = 0,
      y1 = 0;
    st.push(s);
    id[s] = me;
    while (st.length) {
      const i = st.pop(),
        x = i % w,
        y = (i - x) / w;
      n++;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      if (x && !id[i - 1] && d[i - 1] < depth) {
        id[i - 1] = me;
        st.push(i - 1);
      }
      if (x < w - 1 && !id[i + 1] && d[i + 1] < depth) {
        id[i + 1] = me;
        st.push(i + 1);
      }
      if (y && !id[i - w] && d[i - w] < depth) {
        id[i - w] = me;
        st.push(i - w);
      }
      if (y < h - 1 && !id[i + w] && d[i + w] < depth) {
        id[i + w] = me;
        st.push(i + w);
      }
    }
    parts.push({ n, x0, y0, x1, y1, me });
  }
  if (parts.length < 2) return [];
  parts.sort((a, b) => b.n - a.n);
  paint(j);
  const out = [];
  for (const p of parts.slice(1)) {
    const c = cv(p.x1 - p.x0 + 1, p.y1 - p.y0 + 1),
      q = C2(c),
      im = q.createImageData(c.width, c.height);
    for (let y = p.y0; y <= p.y1; y++)
      for (let x = p.x0; x <= p.x1; x++) {
        const i = y * w + x;
        if (id[i] !== p.me) continue;
        const t = ((y - p.y0) * c.width + x - p.x0) * 4;
        for (let k = 0; k < 4; k++) im.data[t + k] = j.im.data[i * 4 + k];
        d[i] = 99;
        j.n--;
      }
    q.putImageData(im, 0, 0);
    out.push({ c, n: p.n, x: (p.x0 + p.x1 + 1) / 2 - w / 2, y: (p.y0 + p.y1 + 1) / 2 - h / 2 });
  }
  return out;
};

// ---- what every stop shares
const mk = (x, y, o = {}) => ({
  t: 0,
  h: { x, y, r: 6, inv: 1.2, cd: 0, fx: 1, fy: 0, dash: 0, dcd: 0, vx: 0, vy: 0, a: 0 },
  e: [],
  b: [],
  eb: [],
  p: [],
  ch: [],
  k: [],
  pop: [],
  score: 0,
  lost: 0,
  mult: 1,
  kills: 0,
  shake: 0,
  over: false,
  ...o,
});
const add = (s, n, x, y, t) => {
  s.score += n;
  if (x != null) s.pop.push({ x, y, t: t ?? String(n), l: 0.9 });
};
const bits = (s, x, y, cs, n, v, o = {}) => {
  for (let i = 0; i < n; i++) {
    const a = o.a != null ? o.a + rr(-1, 1) * (o.w ?? 0.5) : rr(0, TAU),
      k = v * rr(0.2, 1);
    s.p.push({
      x,
      y,
      vx: Math.cos(a) * k,
      vy: Math.sin(a) * k,
      z: 0,
      vz: rr(0.3, 1) * (o.up ?? v),
      l: rr(0.3, 0.9) * (o.life ?? 1),
      c: Array.isArray(cs) ? pick(cs) : cs,
      r: rr(o.r0 ?? 1, o.r ?? 2),
    });
  }
};
const lump = (s, w, x, y, vx, vy, o = {}) =>
  s.ch.push({ c: w.c ?? w, x, y, z: o.z ?? 0, vx, vy, vz: o.up ?? 60, a: 0, va: rr(-6, 6), l: o.l ?? 1.4, k: o.k ?? 1 });
const tick = (s, dt, G = 260) => {
  s.t += dt;
  s.shake = Math.max(0, s.shake - 24 * dt);
  const h = s.h;
  h.inv -= dt;
  h.cd -= dt;
  h.dash -= dt;
  h.dcd -= dt;
  for (const p of s.p) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 1 - 2 * dt;
    p.vy *= 1 - 2 * dt;
    p.z += p.vz * dt;
    p.vz -= G * dt;
    if (p.z < 0) {
      p.z = 0;
      p.vz *= -0.35;
    }
    p.l -= dt;
  }
  s.p = s.p.filter((p) => p.l > 0).slice(-500);
  for (const c of s.ch) {
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.z += c.vz * dt;
    c.vz -= G * dt;
    if (c.z < 0) {
      c.z = 0;
      c.vz *= -0.4;
      c.vx *= 0.6;
      c.vy *= 0.6;
      c.va *= 0.5;
      if (s.stain && Math.abs(c.vz) > 8) s.stain(c);
    }
    c.a += c.va * dt;
    c.l -= dt;
  }
  s.ch = s.ch.filter((c) => c.l > 0).slice(-90);
  for (const p of s.pop) {
    p.l -= dt;
    p.y -= 14 * dt;
  }
  s.pop = s.pop.filter((p) => p.l > 0);
  for (const b of s.b) {
    b.px = b.x;
    b.py = b.y;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.l -= dt;
    if (b.l < 0) b.dead = true;
  }
  for (const b of s.eb) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.l -= dt;
    if (b.l < 0) b.dead = true;
  }
};
const sweep = (s) => {
  for (const k of ['e', 'b', 'eb', 'k']) s[k] = s[k].filter((o) => !o.dead);
};
const chunks = (s, k = 1) => {
  for (const c of s.ch) {
    g.globalAlpha = 1;
    const w = c.c.width * c.k * Math.min(1, c.l * 2.5);
    if (w > 0.6) put(c.c, c.x, c.y - c.z, { w, a: c.a });
  }
};
const shot = (s, x, y, a, v, o = {}) =>
  s.b.push({ x, y, px: x, py: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 2, d: 1, l: 1.2, a, ...o });
const spit = (s, x, y, a, v, o = {}) => s.eb.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 2.5, l: 5, ...o });
const hurt = (s, o = {}) => {
  const h = s.h;
  if (h.inv > 0 || h.dash > 0) return false;
  s.lost++;
  s.mult = 1;
  s.kills = 0;
  h.inv = 2;
  s.shake = o.shake ?? 5;
  bits(s, h.x, h.y, ['#ffffff', '#e8eef2'], 16, o.v ?? 120);
  sfx(300, 40, 0.5, 0.12);
  for (const e of s.e) {
    const d = hyp(e.x - h.x, e.y - h.y) || 1,
      D = o.push ?? 40;
    if (d < D && !e.still && !e.big) {
      e.x += ((e.x - h.x) / d) * (D - d);
      e.y += ((e.y - h.y) / d) * (D - d);
    }
  }
  return true;
};
const walk = (s, I, dt, v, b, solid) => {
  const h = s.h,
    m = hyp(I.mx, I.my),
    k = m > 1 ? 1 / m : 1;
  h.vx = I.mx * k * v;
  h.vy = I.my * k * v;
  if (m > 0.2) {
    h.fx = I.mx / m;
    h.fy = I.my / m;
  }
  const nx = h.x + h.vx * dt,
    ny = h.y + h.vy * dt;
  if (!solid || !solid(nx, h.y, h.r)) h.x = nx;
  if (!solid || !solid(h.x, ny, h.r)) h.y = ny;
  if (b) {
    h.x = clamp(h.x, b[0] + h.r, b[2] - h.r);
    h.y = clamp(h.y, b[1] + h.r, b[3] - h.r);
  }
};
const dashing = (s, I, dt, v, len, wait, b, solid) => {
  const h = s.h;
  if (I.act && h.dcd <= 0) {
    const m = hyp(I.mx, I.my);
    h.dash = len;
    h.dcd = wait;
    h.dx = m > 0.2 ? I.mx / m : h.fx;
    h.dy = m > 0.2 ? I.my / m : h.fy;
    h.trail = [];
    sfx(300, 900, 0.14, 0.05);
  }
  if (h.dash > 0) {
    const nx = h.x + h.dx * v * dt,
      ny = h.y + h.dy * v * dt;
    if (!solid || !solid(nx, h.y, h.r)) h.x = nx;
    if (!solid || !solid(h.x, ny, h.r)) h.y = ny;
    if (b) {
      h.x = clamp(h.x, b[0] + h.r, b[2] - h.r);
      h.y = clamp(h.y, b[1] + h.r, b[3] - h.r);
    }
    h.trail.push([h.x, h.y]);
    return true;
  }
  return false;
};
const aimOf = (I) => Math.atan2(I.ay, I.ax),
  touch = (a, b, r = 0) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 < (a.r + b.r + r) ** 2,
  turn = (a, b) => ((((b - a + Math.PI * 3) % TAU) + TAU) % TAU) - Math.PI;
const near = (l, x, y, ok) => {
  let b = null,
    m = 1e9;
  for (const e of l) {
    if (ok && !ok(e)) continue;
    const d = hyp(e.x - x, e.y - y);
    if (d < m) {
      m = d;
      b = e;
    }
  }
  return b && { e: b, d: m };
};
const herd = (s, e, tx, ty, v, dt, gap, wall) => {
  const d = hyp(tx - e.x, ty - e.y) || 1;
  let x = (tx - e.x) / d,
    y = (ty - e.y) / d;
  for (const o of s.e)
    if (o !== e) {
      const q = hyp(e.x - o.x, e.y - o.y);
      if (q < gap) {
        x += ((e.x - o.x) / (q + 0.5)) * 0.8;
        y += ((e.y - o.y) / (q + 0.5)) * 0.8;
      }
    }
  const nx = e.x + x * v * dt,
    ny = e.y + y * v * dt;
  if (!wall || !wall(nx, e.y, e.r * 0.7)) e.x = nx;
  if (!wall || !wall(e.x, ny, e.r * 0.7)) e.y = ny;
  e.a = Math.atan2(y, x);
  return d;
};
// a shot meets a carved body: dig where it lands, drop what comes loose. pw: the body's units a jel pixel
const carve = (s, e, b, r, o = {}) => {
  const pw = e.pw ?? 1,
    n0 = e.j.n;
  let lx = (b.x - e.x) / pw,
    ly = (b.y - e.y + (e.lift ?? 0)) / pw;
  const ux = Math.cos(b.a) * 1.5,
    uy = Math.sin(b.a) * 1.5;
  let ok = false;
  for (let i = 0; i < 9; i++) {
    if (solidAt(e.j, lx, ly)) {
      ok = true;
      break;
    }
    lx += ux;
    ly += uy;
  }
  if (!ok) return 0;
  const off = dig(e.j, lx + ux * 1.4, ly + uy * 1.4, r, o.by ?? 1);
  for (const w of off)
    if (w.n > 5)
      lump(
        s,
        w,
        e.x + w.x * pw,
        e.y - (e.lift ?? 0) + w.y * pw,
        Math.cos(b.a) * rr(20, 60) * (o.v ?? 1),
        Math.sin(b.a) * rr(20, 60) * (o.v ?? 1),
        { k: pw, up: o.up ?? 70 },
      );
  return Math.max(1, n0 - e.j.n);
};

// a thumb for the demo: go to the goal, lean away from what is close, shoot what is nearest
const thumb = (s, goal, danger, o = {}) => {
  const h = s.h;
  let x = 0,
    y = 0;
  if (goal) {
    const d = hyp(goal.x - h.x, goal.y - h.y);
    if (d > 2) {
      x = (goal.x - h.x) / d;
      y = (goal.y - h.y) / d;
    }
  }
  for (const e of danger) {
    const dx = h.x - e.x,
      dy = h.y - e.y,
      d = hyp(dx, dy) - (e.r || 0),
      D = o.see ?? 45;
    if (d < D) {
      const k = (D / Math.max(3, d) - 1) * (o.fear ?? 0.8);
      x += (dx / (d + 1)) * k - (dy / (d + 1)) * k * 0.45;
      y += (dy / (d + 1)) * k + (dx / (d + 1)) * k * 0.45;
    }
  }
  const b = o.box;
  if (b) {
    const M = o.edge ?? 26;
    x += Math.max(0, 1 - (h.x - b[0]) / M) * 1.6 - Math.max(0, 1 - (b[2] - h.x) / M) * 1.6;
    y += Math.max(0, 1 - (h.y - b[1]) / M) * 1.6 - Math.max(0, 1 - (b[3] - h.y) / M) * 1.6;
  }
  const m = hyp(x, y);
  if (m > 1) {
    x /= m;
    y /= m;
  }
  const n = near(o.aim ?? s.e, h.x, h.y, o.ok);
  return { mx: x, my: y, ax: n ? n.e.x - h.x : h.fx, ay: n ? n.e.y - h.y : h.fy, fire: !!n && n.d < (o.range ?? 400), act: false };
};

// ---- rooms on tiles
const carveMap = (w, h, rooms) => {
  const m = Array.from({ length: h }, () => Array(w).fill(1));
  for (const [x, y, a, b, v = 0] of rooms) for (let j = y; j < y + b; j++) for (let i = x; i < x + a; i++) m[j][i] = v;
  return m;
};
const cell = (m, T, x, y) => m[fl(y / T)]?.[fl(x / T)] ?? 1,
  walls = (m, T) => (x, y, r) =>
    cell(m, T, x - r, y - r) === 1 || cell(m, T, x + r, y - r) === 1 || cell(m, T, x - r, y + r) === 1 || cell(m, T, x + r, y + r) === 1;
const sees = (m, T, a, b) => {
  const d = hyp(b.x - a.x, b.y - a.y),
    n = Math.ceil(d / (T * 0.3));
  for (let i = 1; i < n; i++) if (cell(m, T, lerp(a.x, b.x, i / n), lerp(a.y, b.y, i / n)) === 1) return false;
  return true;
};
const field = (m, T, x, y) => {
  const w = m[0].length,
    h = m.length,
    d = Array.from({ length: h }, () => Array(w).fill(999)),
    q = [[fl(x / T), fl(y / T)]];
  if (!d[q[0][1]]) return d;
  d[q[0][1]][q[0][0]] = 0;
  for (let i = 0; i < q.length; i++) {
    const [a, b] = q[i];
    for (const [u, v] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ])
      if ((m[b + v]?.[a + u] ?? 1) !== 1 && d[b + v][a + u] > d[b][a] + 1) {
        d[b + v][a + u] = d[b][a] + 1;
        q.push([a + u, b + v]);
      }
  }
  return d;
};
const down = (d, T, x, y) => {
  const a = fl(x / T),
    b = fl(y / T);
  let m = d[b]?.[a] ?? 999,
    t = null;
  for (const [u, v] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ])
    if ((d[b + v]?.[a + u] ?? 999) < m) {
      m = d[b + v][a + u];
      t = { x: (a + u + 0.5) * T, y: (b + v + 0.5) * T };
    }
  return t;
};
const follow = (s, w, h, vw, vh) => {
  CAM.x = clamp(s.h.x - vw / 2, 0, Math.max(0, w - vw));
  CAM.y = clamp(s.h.y - vh / 2, 0, Math.max(0, h - vh));
  if (K === 1) {
    CAM.x = Math.round(CAM.x);
    CAM.y = Math.round(CAM.y);
  }
};
const noise = (w, h, f) => {
  const c = cv(w, h),
    q = C2(c),
    im = q.createImageData(c.width, c.height);
  for (let y = 0; y < c.height; y++)
    for (let x = 0; x < c.width; x++) {
      const v = f(x, y),
        i = (y * c.width + x) * 4;
      im.data[i] = v[0];
      im.data[i + 1] = v[1];
      im.data[i + 2] = v[2];
      im.data[i + 3] = v[3] ?? 255;
    }
  q.putImageData(im, 0, 0);
  return c;
};
const vn = (() => {
  const T = Array.from({ length: 4096 }, rng(99));
  const at = (x, y) => T[((x & 63) * 64 + (y & 63)) & 4095];
  return (x, y) => {
    const a = fl(x),
      b = fl(y),
      u = x - a,
      v = y - b,
      s = u * u * (3 - 2 * u),
      t = v * v * (3 - 2 * v);
    return lerp(lerp(at(a, b), at(a + 1, b), s), lerp(at(a, b + 1), at(a + 1, b + 1), s), t);
  };
})();
const blink = (s) => s.h.inv > 0 && s.t > 1.2 && fl(s.t * 14) % 2;
const STOPS = [];
// ---- a big jelly: a gel picture that is dug, dropped in lumps and cut in two. pw: units a jel pixel
const big = (kind, view, px, look, o = {}) => ({
  big: true,
  j: jel(o.pic ?? gel(kind, view, px, look), o.depth ?? 2),
  r: px * 0.4 * (o.pw ?? 1),
  pw: 1,
  a: 0,
  look,
  ...o,
});
const rend = (s, e, a) => {
  const off = slit(e.j, a, 0, 1.2);
  if (!off.length || off[0].n < e.j.n0 * 0.1) return null;
  const crop = (j, x, y, w, h) => {
      if (!j.core) return undefined;
      const c = cv(w, h);
      C2(c).drawImage(j.core, -x, -y);
      return c;
    },
    w = off[0],
    n = {
      ...e,
      j: jel(
        w.c,
        e.j.depth,
        crop(e.j, Math.round(w.x + e.j.w / 2 - w.c.width / 2), Math.round(w.y + e.j.h / 2 - w.c.height / 2), w.c.width, w.c.height),
      ),
      x: e.x + w.x * e.pw,
      y: e.y + w.y * e.pw,
      half: true,
    };
  n.r = Math.max(w.c.width, w.c.height) * 0.4 * e.pw;
  const m = e.j;
  let y0 = m.h,
    y1 = 0,
    x0 = m.w,
    x1 = 0;
  for (let y = 0; y < m.h; y++)
    for (let x = 0; x < m.w; x++)
      if (m.d[y * m.w + x] < m.depth) {
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
      }
  const c = cv(x1 - x0 + 1, y1 - y0 + 1);
  C2(c).drawImage(m.c, -x0, -y0);
  e.x += ((x0 + x1 + 1) / 2 - m.w / 2) * e.pw;
  e.y += ((y0 + y1 + 1) / 2 - m.h / 2) * e.pw;
  e.j = jel(c, m.depth, crop(m, x0, y0, c.width, c.height));
  e.half = true;
  e.r = Math.max(c.width, c.height) * 0.4 * e.pw;
  sfx(700, 90, 0.35, 0.1, 'sawtooth');
  return n;
};
const shatter = (s, e, o = {}) => {
  for (let i = 0; i < (o.n ?? 3); i++) {
    const a = rr(0, 3.1);
    for (const w of slit(e.j, a, rr(-5, 5), 0.8))
      if (w.n > 4)
        lump(s, w, e.x + w.x * e.pw, e.y + w.y * e.pw, w.x * rr(1.5, 4) * (o.v ?? 1), w.y * rr(1.5, 4) * (o.v ?? 1), {
          k: e.pw,
          up: o.up ?? 80,
          l: rr(1, 1.8),
        });
  }
  lump(s, { c: e.j.c }, e.x, e.y, 0, 0, { k: e.pw, up: 50, l: 1 });
};
const spin = (e, dt) => {
  e.hit = (e.hit ?? 0) - dt;
};

export {
  TAU, rng, R, setR, rr, cv, rgb, tone, cache, MINT, AC, setAudio,
  sfx, g, CAM, CALM, setCalm, world, box, dot, disc, oval, line, put,
  word, F57, txt, art, BAYER, ATLAS, setAtlas, gel, white, jel, paint, solidAt,
  dig, slit, loose, mk, add, bits, lump, tick, sweep, chunks, shot, spit,
  hurt, walk, dashing, aimOf, near, herd, carve, thumb, carveMap, cell, sees, field,
  down, follow, noise, vn, blink, STOPS, big, rend, shatter, spin, clamp, hyp,
  lerp, fl, ri, pick, C2, once, OUT, soundOn, wave, setSound, setWave, K,
  setG, touch, turn, walls,
};
