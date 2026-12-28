// 2007, after Super Stardust HD
import {
  TAU, rng, R, setR, rr, cv, tone, sfx, g, box, disc, oval, line, put, word, gel, jel, mk,
  add, chunks, hurt, aimOf, near, carve, thumb, noise, vn, blink, STOPS, rend, shatter, clamp, hyp, lerp, fl, ri,
  C2, once,
} from './core.js?v=200';
{
  // the planet: six faces of ground, lit once a frame through a table of the ball's own directions
  const PN = 176,
    PQ = 2.05,
    ground = () =>
      once('pl7', () => {
        const F = [],
          N = 160,
          f = (x, y, z, k, o) => {
            const w = z * k + o + 8,
              a = fl(w),
              t = w - a,
              u = t * t * (3 - 2 * t);
            return lerp(vn(x * k + o + a * 17.3, y * k + a * 9.7), vn(x * k + o + a * 17.3 + 17.3, y * k + a * 9.7 + 9.7), u);
          },
          ht = (x, y, z) =>
            f(x + 1.3, y + 1.3, z + 1.3, 2.1, 3) * 0.6 +
            f(x + 1.3, y + 1.3, z + 1.3, 5.3, 31) * 0.27 +
            f(x + 1.3, y + 1.3, z + 1.3, 13, 17) * 0.13;
        const pits = (() => {
            const q = rng(41);
            return Array.from({ length: 34 }, () => {
              const z = q() * 2 - 1,
                a = q() * TAU,
                k = Math.sqrt(1 - z * z);
              return [k * Math.cos(a), k * Math.sin(a), z, 0.07 + q() ** 3 * 0.3];
            });
          })(),
          hole = (x, y, z) => {
            let h = 0;
            for (const [a, b, c, w] of pits) {
              const d = 1 - (x * a + y * b + z * c),
                k = Math.sqrt(2 * Math.max(0, d)) / w;
              if (k < 1.35)
                h += k < 1 ? (Math.max(k * k, 0.2) - 0.75) * 0.21 * (0.35 + w * 2) : ((1.35 - k) / 0.35) ** 2 * 0.0525 * (0.35 + w * 2);
            }
            return h;
          };
        for (let q = 0; q < 6; q++) {
          const d = new Uint8Array(N * N * 4),
            ax = fl(q / 2),
            sg = q % 2 ? -1 : 1;
          for (let j = 0; j < N; j++)
            for (let i = 0; i < N; i++) {
              const a = ((i + 0.5) / N) * 2 - 1,
                b = ((j + 0.5) / N) * 2 - 1,
                v = [0, 0, 0];
              v[ax] = sg;
              v[(ax + 1) % 3] = a;
              v[(ax + 2) % 3] = b;
              const l = Math.hypot(...v),
                x = v[0] / l,
                y = v[1] / l,
                z = v[2] / l,
                H = (x, y, z) => {
                  const k = 1 / Math.hypot(x, y, z);
                  return ht(x * k, y * k, z * k) + f(x * k + 5, y * k + 5, z * k + 5, 9, 70) * 0.07 + hole(x * k, y * k, z * k);
                },
                h = H(x, y, z),
                up = H(x + 0.011, y + 0.013, z + 0.006),
                m = clamp(1 + (h - up) * 19, 0.42, 1.7),
                g2 = f(x + 2, y + 2, z + 2, 26, 5),
                t = clamp((h - 0.26) / 0.5, 0, 1),
                t2 = f(x + 4, y + 4, z + 4, 1.4, 50),
                c = [lerp(30, 116, t) + g2 * 14 + t2 * 16, lerp(27, 98, t) + g2 * 13 + t2 * 2, lerp(36, 90, t) + g2 * 13 + (1 - t2) * 16],
                p = (j * N + i) * 4;
              for (let t = 0; t < 3; t++) d[p + t] = clamp(c[t] * m, 0, 255);
              d[p + 3] = 34;
            }
          F.push(d);
        }
        const pts = [];
        for (let y = 0; y < PN * 2; y++)
          for (let x = 0; x < PN * 2; x++) {
            const u = (x + 0.5) / PN - 1,
              v = (y + 0.5) / PN - 1,
              q = u * u + v * v;
            if (q >= 1) continue;
            const w = Math.sqrt(1 - q),
              li = clamp(u * -0.34 + v * -0.5 + w * 0.8, 0, 1),
              rim = (1 - w) ** 3,
              hx = u * -0.18 + v * -0.27 + w * 0.945;
            pts.push(y * PN * 2 + x, u, v, w, 0.14 + li * 1.02, rim, Math.max(0, hx) ** 90 * 190 + Math.max(0, hx) ** 14 * 26);
          }
        return { F, N, pts: new Float32Array(pts) };
      });
  const globe = (B) => {
    const { F, N, pts } = ground(),
      c = once('pc7', () => cv(PN * 2, PN * 2)),
      q = C2(c),
      im = once('pi7', () => q.createImageData(PN * 2, PN * 2)),
      D = im.data,
      [a, b, e] = B;
    for (let i = 0; i < pts.length; i += 7) {
      const u = pts[i + 1],
        v = pts[i + 2],
        w = pts[i + 3],
        x = u * a[0] + v * a[1] + w * a[2],
        y = u * b[0] + v * b[1] + w * b[2],
        z = u * e[0] + v * e[1] + w * e[2],
        X = x < 0 ? -x : x,
        Y = y < 0 ? -y : y,
        Z = z < 0 ? -z : z;
      let f, s, t;
      if (X >= Y && X >= Z) {
        f = x > 0 ? 0 : 1;
        s = y / X;
        t = z / X;
      } else if (Y >= Z) {
        f = y > 0 ? 2 : 3;
        s = z / Y;
        t = x / Y;
      } else {
        f = z > 0 ? 4 : 5;
        s = x / Z;
        t = y / Z;
      }
      const P = ((((t + 1) * 0.5 * N * 0.99999) | 0) * N + (((s + 1) * 0.5 * N * 0.99999) | 0)) * 4,
        T = F[f],
        L = pts[i + 4],
        r = pts[i + 5],
        sp = (pts[i + 6] * T[P + 3]) / 255,
        o = pts[i] * 4;
      D[o] = T[P] * L + r * 60 + sp;
      D[o + 1] = T[P + 1] * L + r * 120 + sp;
      D[o + 2] = T[P + 2] * L + r * 165 + sp;
      D[o + 3] = 255;
    }
    q.putImageData(im, 0, 0);
    return c;
  };
  // the shield it is all played on: a net over the ball, turning with it, lit where something has just landed or gone off
  const net = () =>
    once('net7', () => {
      const L = [],
        n = 9,
        k = 5;
      for (let ax = 0; ax < 3; ax++)
        for (const sg of [1, -1])
          for (let i = 0; i <= n; i++)
            for (const w of [1, 2]) {
              if (i === n) continue;
              const a = Math.tan((((i / n) * 2 - 1) * Math.PI) / 4),
                l = [];
              for (let j = 0; j <= n * 1; j++) {
                const b = Math.tan((((j / n) * 2 - 1) * Math.PI) / 4),
                  v = [0, 0, 0];
                v[ax] = sg;
                v[(ax + w) % 3] = a;
                v[(ax + 3 - w) % 3] = b;
                const m = Math.hypot(...v);
                l.push(v[0] / m, v[1] / m, v[2] / m);
              }
              L.push(l);
            }
      return L;
    });
  const shield = (s, cx, cy) => {
    const [a, b, e] = s.ax,
      dim = new Path2D(),
      mid = new Path2D(),
      lit = s.fl.map(() => new Path2D());
    for (const l of net()) {
      let px,
        py,
        pz = -1;
      for (let i = 0; i < l.length; i += 3) {
        const u = l[i],
          v = l[i + 1],
          w = l[i + 2],
          x = u * a[0] + v * b[0] + w * e[0],
          y = u * a[1] + v * b[1] + w * e[1],
          z = u * a[2] + v * b[2] + w * e[2];
        if (z > 0.02 && pz > 0.02) {
          const X = cx + x * RD,
            Y = cy + y * RD,
            Q = z > 0.72 ? dim : mid;
          Q.moveTo(px, py);
          Q.lineTo(X, Y);
          s.fl.forEach((h, k) => {
            const d = 1 - (x * h.p[0] + y * h.p[1] + z * h.p[2]);
            if (d < h.r * h.r) {
              lit[k].moveTo(px, py);
              lit[k].lineTo(X, Y);
            }
          });
        }
        px = cx + x * RD;
        py = cy + y * RD;
        pz = z;
      }
    }
    g.lineWidth = 1;
    g.strokeStyle = 'rgba(120,205,235,.13)';
    g.stroke(dim);
    g.strokeStyle = 'rgba(130,215,245,.27)';
    g.stroke(mid);
    s.fl.forEach((h, k) => {
      g.globalAlpha = Math.min(1, h.l * 1.8);
      g.strokeStyle = h.c;
      g.lineWidth = 1.8;
      g.stroke(lit[k]);
    });
    g.globalAlpha = 1;
  };
  // an asteroid: flat facets round a lump of 2.0 jelly, so the shell breaks and the inside shows
  const rock7 = (m, px, sd) => {
    const P = once(`rk${m}${px}${sd}`, () => pic7(m, px, sd));
    return jel(P[0], 2, P[1]);
  };
  const pic7 = (m, px, sd) => {
    const r0 = R;
    setR(rng(sd));
    const C = [
        [
          [92, 74, 66],
          [255, 120, 40],
        ],
        [
          [214, 152, 34],
          [255, 226, 90],
        ],
        [
          [120, 186, 226],
          [110, 240, 255],
        ],
      ][m],
      n = Math.round(px),
      c = cv(n, n),
      k = cv(n, n),
      fc = [],
      bumps = [0, 1, 2, 3, 4].map((i) => [i + 2, rr(0.02, 0.085), rr(0, 6)]);
    for (let i = 0; i < 15 + m * 3; i++) {
      const a = rr(0, TAU),
        d = Math.sqrt(R()) * 0.95;
      fc.push([Math.cos(a) * d, Math.sin(a) * d, rr(-0.32, 0.32), rr(-0.32, 0.32), rr(0.86, 1.14)]);
    }
    const paintIt = (q, core) => {
      const im = q.createImageData(n, n);
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          const u = ((x + 0.5) / n) * 2.12 - 1.06,
            v = ((y + 0.5) / n) * 2.12 - 1.06,
            l = hyp(u, v),
            t = Math.atan2(v, u);
          let e = 0.9;
          for (const [f, am, ph] of bumps) e += Math.sin(t * f + ph) * am;
          if (l > e) continue;
          const i = (y * n + x) * 4,
            z = Math.sqrt(Math.max(0, 1 - (l / e) ** 2));
          let b = 9,
            b2 = 9,
            F = fc[0];
          for (const p of fc) {
            const d = (p[0] - u) ** 2 + (p[1] - v) ** 2;
            if (d < b) {
              b2 = b;
              b = d;
              F = p;
            } else if (d < b2) b2 = d;
          }
          const nx = u / e + F[2],
            ny = v / e + F[3],
            nz = z + 0.15,
            nl = Math.hypot(nx, ny, nz),
            li = Math.max(0, (nx * -0.42 + ny * -0.6 + nz * 0.68) / nl);
          if (core) {
            const w = 0.62 + z * 0.55 + vn(x * 0.16, y * 0.16) * 0.2,
              hi = Math.max(0, li - 0.86) * 5;
            for (let j = 0; j < 3; j++) im.data[i + j] = clamp(C[1][j] * w + hi * 160, 0, 255);
          } else {
            const ed = Math.sqrt(b2) - Math.sqrt(b),
              gr = 0.86 + vn(x * 0.5, y * 0.5) * 0.28,
              w = (0.2 + li * 1.15) * F[4] * gr * (ed < 0.035 ? (m === 2 ? 1.5 : m === 1 ? 1.35 : 0.5) : 1),
              hi = m ? Math.max(0, li - 0.88) ** 1.2 * (m === 1 ? 900 : 1100) : 0,
              rim = Math.max(0, 1 - z * 2.6) * Math.max(0, u * 0.5 + v * 0.7) * 90;
            for (let j = 0; j < 3; j++) im.data[i + j] = clamp(C[0][j] * w + hi + rim * [0.35, 0.7, 1][j], 0, 255);
            if (m === 0 && ed < 0.03) {
              im.data[i] = clamp(im.data[i] + 90 * z, 0, 255);
              im.data[i + 1] = clamp(im.data[i + 1] + 26 * z, 0, 255);
            }
          }
          im.data[i + 3] = 255;
        }
      q.putImageData(im, 0, 0);
    };
    paintIt(C2(c), false);
    paintIt(C2(k), true);
    setR(r0);
    return [c, k];
  };
  const C7 = [480, 338],
    RD = 352,
    M7 = [
      { n: 'ROCK', c: '#ff7a30', k: 'splitta', L: { hue: -84, sat: 1.3, dark: 0.62 } },
      { n: 'GOLD', c: '#ffd23a', k: 'magna', L: {} },
      { n: 'ICE', c: '#6fe4ff', k: 'globbo', L: { hue: 8, dark: 1.12 } },
    ],
    SZ = [0, 40, 70, 112];
  const T7 = (p, a, t) => {
    const c = Math.cos(t),
      n = Math.sin(t),
      d = (a[0] * p[0] + a[1] * p[1] + a[2] * p[2]) * (1 - c),
      x = a[1] * p[2] - a[2] * p[1],
      y = a[2] * p[0] - a[0] * p[2],
      z = a[0] * p[1] - a[1] * p[0];
    const q = [p[0] * c + x * n + a[0] * d, p[1] * c + y * n + a[1] * d, p[2] * c + z * n + a[2] * d],
      l = Math.hypot(...q);
    p[0] = q[0];
    p[1] = q[1];
    p[2] = q[2];
  };
  const ball = () => {
      const z = rr(-1, 1),
        a = rr(0, TAU),
        q = Math.sqrt(1 - z * z);
      return [q * Math.cos(a), q * Math.sin(a), z];
    },
    unit = (q) => {
      const l = Math.hypot(...q) || 1;
      return q.map((v) => v / l);
    };
  STOPS.push({
    year: 2007,
    name: 'SMALL WORLD',
    after: 'Super Stardust HD',
    rule: 'THREE BEAMS, THREE KINDS OF ROCK. SPACE SWAPS.',
    td: 'The asteroids are jelly: the right beam bites deep, and a rock breaks where you broke it.',
    hd: 1,
    wave: 'triangle',
    secs: 36,
    make() {
      const s = mk(C7[0], C7[1], {
        ax: [
          [1, 0, 0],
          [0, 1, 0],
          [0, 0, 1],
        ],
        lv: [1, 1, 1],
        tk: [],
        fl: [],
        nt: 1,
        beam: 0,
        rk: [],
        sh: [],
        land: [],
        next: 0.2,
        stars: Array.from({ length: 150 }, () => [rr(0, 960), rr(0, 300), rr(0.6, 2)]),
      });
      return s;
    },
    rock(s, p, size, m, o = {}) {
      const a = ball(),
        d = a[0] * p[0] + a[1] * p[1] + a[2] * p[2],
        w = unit(a.map((v, i) => v - p[i] * d));
      const r = { p: [...p], w, v: rr(0.1, 0.24) + (3 - size) * 0.06, m, z: 0, pw: 1, j: rock7(m, SZ[size], ri(1, 4)), ...o };
      s.rk.push(r);
      return r;
    },
    step(s, dt, I) {
      const spark = (x, y, c, n, v) => {
        for (let i = 0; i < n; i++) {
          const a = rr(0, TAU),
            q = v * rr(0.1, 1);
          s.p.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, z: 0, vz: 0, l: rr(0.3, 1.1), c: i % 3 ? c : '#fff', r: rr(1, 2.6) });
        }
      };
      const h = s.h,
        mm = hyp(I.mx, I.my),
        k = mm > 1 ? 1 / mm : 1;
      if (I.act && !s.held) {
        s.beam = (s.beam + 1) % 3;
        sfx(400 + s.beam * 200, 700 + s.beam * 200, 0.1, 0.06);
      }
      s.held = I.act;
      const vx = I.mx * k * 235,
        vy = I.my * k * 235;
      if (mm > 0.2) {
        h.fx = I.mx;
        h.fy = I.my;
        h.lean = Math.atan2(vy, vx);
      }
      const sp = hyp(vx, vy),
        ax = sp > 1 ? [vy / sp, -vx / sp, 0] : null,
        all = (p, w) => {
          if (ax) {
            T7(p, ax, (sp / RD) * dt);
            if (w) T7(w, ax, (sp / RD) * dt);
          }
        };
      for (const l of s.ax) all(l);
      for (const q of s.fl) {
        all(q.p);
        q.l -= dt;
      }
      s.fl = s.fl.filter((q) => q.l > 0).slice(-5);
      for (const t of s.tk) {
        all(t.p);
        t.l -= dt;
        t.x = C7[0] + t.p[0] * RD;
        t.y = C7[1] + t.p[1] * RD;
        if (t.p[2] > 0.5 && hyp(t.x - C7[0], t.y - C7[1]) < 34) {
          t.l = -1;
          s.lv[t.m] = Math.min(3, s.lv[t.m] + 1);
          s.beam = t.m;
          add(s, 1000, C7[0], C7[1] - 44, `${M7[t.m].n} BEAM ${s.lv[t.m]}`);
          spark(C7[0], C7[1], M7[t.m].c, 40, 420);
          sfx(400, 1600, 0.35, 0.09);
        }
      }
      s.tk = s.tk.filter((t) => t.l > 0);
      h.a = aimOf(I);
      if (I.fire && h.cd <= 0) {
        h.cd = 0.05;
        const L = s.lv[s.beam];
        for (const o of s.beam === 0
          ? Array.from({ length: 2 + L * 2 }, (_, i) => (i - (1 + L * 2) / 2) * 0.075)
          : s.beam === 1
            ? [1, 2, 3].slice(0, L).flatMap((k) => [Math.sin(s.t * 20 + k) * 0.09 * k, -Math.sin(s.t * 20 + k) * 0.09 * k])
            : Array.from({ length: 4 + L * 2 }, (_, i) => (i - (3 + L * 2) / 2) * 0.12)) {
          s.sh.push({
            p: unit([Math.cos(h.a) * 0.06, Math.sin(h.a) * 0.06, 1]),
            w: [-Math.sin(h.a + o), Math.cos(h.a + o), 0],
            l: (s.beam === 2 ? 0.42 : 0.62) + L * 0.04,
            m: s.beam,
          });
        }
        sfx([300, 500, 900][s.beam], 120, 0.05, 0.02);
      }
      for (const b of s.sh) {
        T7(b.p, b.w, 2.9 * dt);
        all(b.p, b.w);
        b.l -= dt;
        if (b.l < 0) b.dead = true;
      }
      s.next -= dt;
      if (s.next < 0 && s.rk.length < 24) {
        s.next = Math.max(0.7, 1.9 - s.t * 0.05);
        for (let i = 0; i < 2; i++) {
          const a = rr(0, TAU),
            q = rr(0.4, 0.95);
          this.rock(s, [Math.cos(a) * Math.sin(q), Math.sin(a) * Math.sin(q), Math.cos(q)], 3, ri(0, 2), { z: 280 });
        }
      }
      for (const r of [...s.rk]) {
        const z0 = 1 + r.z / 300;
        r.x = C7[0] + r.p[0] * RD * z0;
        r.y = C7[1] + r.p[1] * RD * z0;
        if (r.z > 0) {
          r.z -= 330 * dt;
          if (r.z <= 0) {
            r.z = 0;
            s.shake = 6;
            s.fl.push({ p: [...r.p], r: 0.5, l: 0.8, c: M7[r.m].c });
            spark(r.x, r.y, M7[r.m].c, 26, 260);
            sfx(90, 30, 0.3, 0.08);
          }
          all(r.p, r.w);
          continue;
        }
        T7(r.p, r.w, r.v * dt);
        all(r.p, r.w);
        if (r.p[2] < 0.05) continue;
        const rad = Math.max(r.j.w, r.j.h) * 0.5;
        for (const b of s.sh)
          if (!b.dead && !r.dead && b.p[2] > 0) {
            const x = C7[0] + b.p[0] * RD,
              y = C7[1] + b.p[1] * RD;
            if (hyp(x - r.x, y - r.y) > rad + 6) continue;
            const right = b.m === r.m,
              z = b.p[2],
              a = Math.atan2(b.w[2] * b.p[0] - b.w[0] * z, b.w[1] * z - b.w[2] * b.p[1]);
            if (!carve(s, r, { x, y, a }, right ? 6.5 + s.lv[b.m] : 3, { up: 0, v: 3 })) continue;
            b.dead = true;
            spark(x, y, M7[r.m].c, right ? 5 : 2, 260);
            if (r.j.n < r.j.n0 * 0.66) {
              const m = M7[r.m],
                small = r.j.n0 < 700;
              add(s, right ? 400 : 100, r.x, r.y, right ? undefined : 'WRONG BEAM');
              spark(r.x, r.y, m.c, small ? 40 : 90, small ? 330 : 520);
              s.fl.push({ p: [...r.p], r: small ? 0.26 : 0.4, l: 0.5, c: m.c });
              sfx(right ? 200 : 110, 40, 0.2, 0.07);
              if (small) {
                r.dead = true;
                shatter(s, r, { up: 0, v: 5 });
              } else {
                if (r.j.n0 > 4500 && --s.nt <= 0) {
                  s.nt = 2;
                  s.tk.push({ p: [...r.p], m: r.m, l: 9 });
                }
                const w = rend(s, r, a),
                  kick = (q, g2) => {
                    q.j.n0 = q.j.n;
                    q.p = unit([
                      (q.x - C7[0]) / RD,
                      (q.y - C7[1]) / RD,
                      Math.sqrt(Math.max(0.05, 1 - ((q.x - C7[0]) / RD) ** 2 - ((q.y - C7[1]) / RD) ** 2)),
                    ]);
                    q.w = unit([-Math.sin(a + g2), Math.cos(a + g2), 0.01]);
                    q.v = rr(0.3, 0.5);
                  };
                if (w) {
                  kick(r, -1.2);
                  kick(w, 1.2);
                  s.rk.push(w);
                } else r.j.n0 = r.j.n * 1.2;
              }
            }
          }
        if (!r.dead && r.p[2] > 0.5 && hyp(r.x - C7[0], r.y - C7[1]) < rad * 0.72 + 9) hurt(s, { v: 300 });
      }
      s.rk = s.rk.filter((r) => !r.dead && r.j.n > 20);
      s.sh = s.sh.filter((b) => !b.dead);
      for (const p of [...s.p, ...s.ch]) {
        p.x -= vx * dt;
        p.y -= vy * dt;
      }
    },
    bot(s) {
      const f = s.rk.filter((r) => r.p[2] > 0.35 && r.z < 60).map((r) => ({ x: r.x, y: r.y, r: Math.max(r.j.w, r.j.h) * 0.42, m: r.m })),
        n = near(f, ...C7),
        tk = near(
          s.tk.filter((t) => t.p[2] > 0.4 && t.x),
          ...C7,
        ),
        I = thumb(s, tk ? tk.e : n && n.d > 190 ? n.e : { x: C7[0] + Math.cos(s.t) * 90, y: C7[1] + Math.sin(s.t) * 90 }, f, {
          see: 130,
          fear: 1.6,
          aim: f,
        });
      s.ba = (s.ba ?? 0) - 1;
      if (n && n.e.m !== s.beam && s.ba < 0) {
        I.act = true;
        s.ba = 12;
      }
      return I;
    },
    draw(s) {
      const [cx, cy] = C7;
      box(0, 0, 960, 540, '#0a0408');
      const nb = once('n07', () =>
        noise(240, 135, (x, y) => {
          const v =
            Math.max(0, vn(x * 0.022 + 7, y * 0.022 + 3) * 0.6 + vn(x * 0.06, y * 0.06 + 9) * 0.28 + vn(x * 0.16, y * 0.16) * 0.12 - 0.36) *
            2.2;
          return [v * 128, v * 12, v * 44];
        }),
      );
      g.drawImage(nb, 0, 0, 960, 540);
      for (const [x, y, r] of s.stars) box(x, y, r, r, r > 1.6 ? '#fff' : '#7f93c9');
      const at = g.createRadialGradient(cx, cy, RD - 4, cx, cy, RD + 42);
      at.addColorStop(0, 'rgba(120,205,235,.5)');
      at.addColorStop(0.25, 'rgba(70,140,190,.2)');
      at.addColorStop(1, 'rgba(40,60,120,0)');
      disc(cx, cy, RD + 42, at);
      g.imageSmoothingEnabled = true;
      g.drawImage(globe(s.ax), cx - RD, cy - RD, RD * 2, RD * 2);
      const hz = g.createRadialGradient(cx, cy, RD * 0.93, cx, cy, RD + 3);
      hz.addColorStop(0, 'rgba(120,205,235,0)');
      hz.addColorStop(0.8, 'rgba(130,210,240,.4)');
      hz.addColorStop(1, 'rgba(170,230,250,0)');
      disc(cx, cy, RD + 3, hz);
      shield(s, cx, cy);
      for (const r of s.rk.filter((r) => r.p[2] > -0.1 && r.x).sort((a, b) => a.p[2] - b.p[2])) {
        const q = (0.6 + 0.4 * Math.max(0, r.p[2])) * (1 + r.z / 500);
        if (r.z > 0) {
          g.strokeStyle = M7[r.m].c;
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(cx + r.p[0] * RD, cy + r.p[1] * RD, 34 + r.z * 0.16, 0, TAU);
          g.stroke();
        } else oval(r.x + 8, r.y + 11, r.j.w * 0.4 * q, r.j.h * 0.38 * q, 'rgba(0,4,20,.42)');
        put(r.j.c, r.x, r.y, { w: r.j.w * q });
      }
      chunks(s);
      for (const t of s.tk)
        if (t.p[2] > 0 && t.x && (t.l > 2 || fl(t.l * 8) % 2)) {
          const c = M7[t.m].c,
            y = t.y - 12 - Math.sin(s.t * 5) * 4,
            q = Math.cos(s.t * 3);
          oval(t.x + 4, t.y + 12, 13, 6, 'rgba(0,4,20,.5)');
          g.strokeStyle = 'rgba(255,255,255,.75)';
          g.lineWidth = 2;
          g.beginPath();
          g.arc(t.x, y, 23 + Math.sin(s.t * 7) * 2, 0, TAU);
          g.stroke();
          g.fillStyle = tone(c, 0.35);
          g.beginPath();
          for (let i = 0; i < 6; i++) g.lineTo(t.x + Math.cos(i * 1.047) * 18, y + Math.sin(i * 1.047) * 18);
          g.closePath();
          g.fill();
          g.strokeStyle = c;
          g.lineWidth = 3;
          g.stroke();
          word('+', t.x, y + 1, 26, '#fff');
        }
      g.globalCompositeOperation = 'lighter';
      for (const b of s.sh) {
        const [x, y, z] = b.p;
        if (z < 0) continue;
        const X = cx + x * RD,
          Y = cy + y * RD,
          d = [b.w[1] * z - b.w[2] * y, b.w[2] * x - b.w[0] * z],
          c = M7[b.m].c,
          L = b.m === 0 ? 16 : 26;
        g.globalAlpha = 0.35;
        line(X, Y, X - d[0] * L, Y - d[1] * L, c, (b.m === 1 ? 13 : 10) + s.lv[b.m] * 2);
        g.globalAlpha = 1;
        line(X, Y, X - d[0] * L, Y - d[1] * L, c, b.m === 1 ? 5 : 3.4);
        line(X, Y, X - d[0] * L * 0.7, Y - d[1] * L * 0.7, '#fff', 1.4);
      }
      for (const p of s.p) {
        g.globalAlpha = Math.min(1, p.l * 2.4);
        line(p.x, p.y, p.x - p.vx * 0.03, p.y - p.vy * 0.03, p.c, p.r);
      }
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
      if (!blink(s)) {
        oval(cx + 6, cy + 12, 17, 9, 'rgba(0,4,20,.55)');
        for (const o2 of [-9, 9])
          line(
            cx - Math.sin(s.h.a) * o2 + Math.cos(s.h.a) * 8,
            cy + Math.cos(s.h.a) * o2 + Math.sin(s.h.a) * 8,
            cx - Math.sin(s.h.a) * o2 + Math.cos(s.h.a) * 23,
            cy + Math.cos(s.h.a) * o2 + Math.sin(s.h.a) * 23,
            '#c9d6ea',
            5,
          );
        put(gel('hero', 'c', 92, {}), cx, cy, { w: 40 });
      }
      g.strokeStyle = 'rgba(190,225,255,.5)';
      g.lineWidth = 1.5;
      g.beginPath();
      g.arc(cx, cy, 27, 0, TAU);
      g.stroke();
      const f = '300 $px "Archivo",system-ui,sans-serif';
      M7.forEach((m, i) => {
        const x = 418 + i * 62,
          on = i === s.beam;
        box(x - 26, 512, 52, 5, on ? m.c : 'rgba(255,255,255,.2)');
        word(m.n, x, 500, on ? 14 : 11, on ? '#fff' : '#9fb4d6', 'center', f);
        for (let k = 0; k < 3; k++) box(x - 17 + k * 13, 521, 9, 4, k < s.lv[i] ? m.c : 'rgba(255,255,255,.16)');
      });
      word(s.score.toLocaleString('en'), 24, 28, 26, '#eaf5ff', 'left', f);
      word('PLANET 1  PHASE 2', 936, 26, 15, '#a9cdf5', 'right', f);
      for (const p of s.pop) word(p.t, p.x, p.y, 17, p.t[0] === 'W' ? '#ff9a9a' : '#fff', 'center', f);
    },
  });
}
