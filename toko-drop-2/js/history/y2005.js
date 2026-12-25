// 2005, after Geometry Wars: Retro Evolved
import {
  TAU, rr, sfx, g, box, disc, word, mk, add, bits, sweep, shot, hurt, walk, aimOf, thumb, blink, STOPS,
  clamp, hyp, lerp, fl, pick, touch, turn,
} from './core.js?v=198';
{
  const B5 = [22, 40, 938, 522],
    NX = 62,
    NY = 33,
    sq = (n, r, k = 4) =>
      Array.from({ length: n }, (_, i) => {
        const t = ((i + 0.5) / n) * TAU,
          c = Math.cos(t),
          z = Math.sin(t),
          d = (Math.abs(c) ** k + Math.abs(z) ** k) ** (-1 / k);
        return [c * d * r, z * d * r];
      });
  // light, the way that board did it: every line drawn wide and faint, then thin and bright
  const neon = (pts, x, y, a, c, w = 2, open) => {
    const p = new Path2D(),
      C = Math.cos(a),
      Z = Math.sin(a);
    pts.forEach(([u, v], i) => p[i ? 'lineTo' : 'moveTo'](x + u * C - v * Z, y + u * Z + v * C));
    if (!open) p.closePath();
    g.strokeStyle = c;
    g.globalAlpha = 0.22;
    g.lineWidth = w * 4;
    g.stroke(p);
    g.globalAlpha = 1;
    g.lineWidth = w;
    g.stroke(p);
    g.globalAlpha = 0.6;
    g.strokeStyle = '#fff';
    g.lineWidth = w * 0.35;
    g.stroke(p);
    g.globalAlpha = 1;
  };
  const area = (p) => {
      let a = 0;
      for (let i = 0; i < p.length; i++) {
        const [x, y] = p[i],
          [u, v] = p[(i + 1) % p.length];
        a += x * v - u * y;
      }
      return Math.abs(a / 2);
    },
    mid = (p) => {
      let x = 0,
        y = 0;
      for (const [a, b] of p) {
        x += a;
        y += b;
      }
      return [x / p.length, y / p.length];
    },
    inside = (p, x, y) => {
      let c = false;
      for (let i = 0, j = p.length - 1; i < p.length; j = i++)
        if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
      return c;
    };
  const cutPoly = (p, x, y, a) => {
    const n = [-Math.sin(a), Math.cos(a)],
      sd = p.map(([u, v]) => (u - x) * n[0] + (v - y) * n[1]),
      A = [],
      B = [];
    for (let i = 0; i < p.length; i++) {
      const j = (i + 1) % p.length;
      (sd[i] >= 0 ? A : B).push(p[i]);
      if (sd[i] >= 0 !== sd[j] >= 0) {
        const t = sd[i] / (sd[i] - sd[j]),
          q = [lerp(p[i][0], p[j][0], t), lerp(p[i][1], p[j][1], t)];
        A.push(q);
        B.push([...q]);
      }
    }
    return [A, B];
  };
  STOPS.push({
    year: 2005,
    name: 'ELASTIC',
    after: 'Geometry Wars: Retro Evolved',
    rule: "DON'T GET HIT: THE MULTIPLIER IS EVERYTHING",
    td: 'Wire jellies: each shot slices a piece clean off, right where it passed.',
    hd: 1,
    wave: 'sine',
    secs: 36,
    box: B5,
    make() {
      const s = mk(480, 280, { next: 0.6, gr: Array.from({ length: NX * NY }, () => [0, 0, 0, 0]), wave: 0 });
      s.h.r = 12;
      return s;
    },
    shove(s, x, y, f, r) {
      const cx = (x - 22) / 15.27,
        cy = (y - 40) / 15.4,
        q = Math.ceil(r / 15);
      for (let j = Math.max(1, fl(cy) - q); j <= Math.min(NY - 2, fl(cy) + q); j++)
        for (let i = Math.max(1, fl(cx) - q); i <= Math.min(NX - 2, fl(cx) + q); i++) {
          const n = s.gr[j * NX + i],
            dx = 22 + i * 15.27 - x,
            dy = 40 + j * 15.4 - y,
            d = hyp(dx, dy);
          if (d < r) {
            const k = (f * (1 - d / r)) / (d + 8);
            n[2] += dx * k;
            n[3] += dy * k;
          }
        }
    },
    pop(s, e, c, n = 26) {
      s.kills++;
      s.mult = [0, 12, 30, 60, 100, 150].filter((v) => s.kills >= v).length;
      add(s, 50 * s.mult, e.x, e.y);
      for (let i = 0; i < n; i++) {
        const a = rr(0, TAU),
          v = rr(80, 480);
        s.p.push({ x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, z: 0, vz: 0, l: rr(0.4, 1.1), c: i % 4 ? c : '#fff', r: 1 });
      }
      this.shove(s, e.x, e.y, 150, 120);
      sfx(300, 70, 0.14, 0.05, 'triangle');
    },
    step(s, dt, I) {
      const h = s.h;
      walk(s, I, dt, 265, B5);
      if (hyp(I.mx, I.my) > 0.2) h.a += turn(h.a, Math.atan2(I.my, I.mx)) * Math.min(1, dt * 12);
      if (I.fire && h.cd <= 0) {
        h.cd = 0.075;
        const a = aimOf(I);
        const gl = s.score > 60000 ? 3 : s.score > 16000 ? 2 : s.score > 2500 ? 1 : 0;
        if (gl > (s.gl ?? 0)) {
          s.gl = gl;
          add(s, 0, h.x, h.y - 30, ['', 'TRIPLE', 'SIDE GUNS', 'FIVE WIDE'][gl]);
          s.up = 0.5;
          this.shove(s, h.x, h.y, 240, 200);
          sfx(400, 1600, 0.35, 0.08, 'triangle');
        }
        s.up = (s.up ?? 0) - dt;
        for (const o of [
          [-0.03, 0.03],
          [-0.06, 0, 0.06],
          [-0.06, 0, 0.06, -1.57, 1.57],
          [-0.14, -0.07, 0, 0.07, 0.14, -1.57, 1.57],
        ][s.gl ?? 0])
          shot(s, h.x + Math.cos(a) * 14, h.y + Math.sin(a) * 14, a + o, 760, { r: 5 });
        sfx(700, 400, 0.04, 0.02, 'triangle');
      }
      s.next -= dt;
      if (s.next < 0 && s.e.length < 95) {
        s.next = Math.max(0.3, 1.0 - s.t * 0.024);
        s.wave++;
        const c = pick([
            [36, 54],
            [924, 54],
            [36, 508],
            [924, 508],
          ]),
          k = s.wave % 9 === 4 ? 'w' : s.wave % 5 === 2 ? 'J' : s.t < 5 ? 'p' : pick(['d', 'd', 'g', 'p']),
          n = k === 'w' || k === 'J' ? 1 : 5 + fl(s.t / 5);
        for (let i = 0; i < n; i++) {
          const o =
            k === 'w' || k === 'J'
              ? { x: rr(160, 800), y: rr(120, 440) }
              : { x: clamp(c[0] + rr(-34, 34), 36, 924), y: clamp(c[1] + rr(-34, 34), 54, 508) };
          if (hyp(o.x - h.x, o.y - h.y) < 130) continue;
          s.e.push({
            ...o,
            k,
            r: k === 'J' ? 52 : k === 'w' ? 20 : 13,
            vx: rr(-60, 60),
            vy: rr(-60, 60),
            a: 0,
            hp: 9,
            g: 0,
            born: 0.5,
            va: rr(-0.5, 0.5),
            poly: k === 'J' ? sq(20, 54) : null,
            a0: 0,
          });
        }
      }
      const wells = s.e.filter((e) => e.k === 'w' && e.on);
      for (const e of s.e) {
        e.born -= dt;
        if (e.born > 0) continue;
        const d = hyp(h.x - e.x, h.y - e.y) || 1,
          u = (h.x - e.x) / d,
          v = (h.y - e.y) / d;
        if (e.k === 'd') {
          e.vx = lerp(e.vx, u * 128, dt * 4);
          e.vy = lerp(e.vy, v * 128, dt * 4);
        } else if (e.k === 'g') {
          let x = u * 142,
            y = v * 142;
          for (const b of s.b) {
            const q = hyp(b.x - e.x, b.y - e.y);
            if (q < 70) {
              x += ((e.x - b.x) / q) * 260;
              y += ((e.y - b.y) / q) * 260;
            }
          }
          e.vx = lerp(e.vx, x, dt * 5);
          e.vy = lerp(e.vy, y, dt * 5);
          e.a += dt * 2;
        } else if (e.k === 'p') {
          e.a += dt * 6;
        } else if (e.k === 'J') {
          e.vx = lerp(e.vx, u * 46, dt);
          e.vy = lerp(e.vy, v * 46, dt);
          e.a += e.va * dt;
        } else if (e.k === 'w') {
          e.vx *= 0.97;
          e.vy *= 0.97;
          if (e.on) {
            this.shove(s, e.x, e.y, -46, 130 + e.g * 6);
            if (e.g > 12) {
              e.dead = true;
              for (let i = 0; i < 14; i++)
                s.e.push({ x: e.x, y: e.y, k: 'c', r: 6, vx: Math.cos(i) * 260, vy: Math.sin(i) * 260, a: 0, born: 0.25 });
              this.pop(s, e, '#ff5030', 90);
              s.shake = 9;
            }
          }
        } else if (e.k === 'c') {
          e.vx = lerp(e.vx, u * 250, dt * 1.6);
          e.vy = lerp(e.vy, v * 250, dt * 1.6);
        }
        for (const w of wells)
          if (w !== e && e.k !== 'c') {
            const q = hyp(w.x - e.x, w.y - e.y);
            if (q < 210) {
              const f = (30000 / (q + 30)) * dt;
              e.vx += ((w.x - e.x) / q) * f;
              e.vy += ((w.y - e.y) / q) * f;
              if (q < 20 && e.k !== 'J' && e.k !== 'w') {
                e.dead = true;
                w.g++;
              }
            }
          }
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        if (e.x < 34 || e.x > 926) {
          e.vx *= -1;
          e.x = clamp(e.x, 34, 926);
        }
        if (e.y < 52 || e.y > 510) {
          e.vy *= -1;
          e.y = clamp(e.y, 52, 510);
        }
        const hit = e.poly
          ? (() => {
              const c = Math.cos(-e.a),
                z = Math.sin(-e.a),
                x = h.x - e.x,
                y = h.y - e.y;
              return inside(e.poly, x * c - y * z, x * z + y * c);
            })()
          : touch(e, h, -7);
        if (hit && hurt(s, { push: 0 })) {
          this.shove(s, h.x, h.y, 400, 260);
          for (const o of s.e)
            if (hyp(o.x - h.x, o.y - h.y) < 230 && o.k !== 'J') {
              o.dead = true;
            }
        }
      }
      for (const w of wells) {
        const q = hyp(w.x - h.x, w.y - h.y);
        if (q < 200) {
          h.x += ((w.x - h.x) / q) * 70 * dt;
          h.y += ((w.y - h.y) / q) * 70 * dt;
        }
        for (const b of s.b) {
          const q = hyp(w.x - b.x, w.y - b.y);
          if (q < 150) {
            b.vx += ((w.x - b.x) / q) * 1500 * dt;
            b.vy += ((w.y - b.y) / q) * 1500 * dt;
            b.a = Math.atan2(b.vy, b.vx);
          }
        }
      }
      for (const b of s.b) {
        this.shove(s, b.x, b.y, 20, 46);
        if (b.x < 24 || b.x > 936 || b.y < 42 || b.y > 520) {
          b.dead = true;
          bits(s, b.x, b.y, '#ffe080', 5, 160);
          continue;
        }
        for (const e of [...s.e])
          if (!b.dead && !e.dead && !(e.born > 0)) {
            if (e.k === 'J') {
              const c = Math.cos(-e.a),
                z = Math.sin(-e.a),
                x = b.x - e.x,
                y = b.y - e.y,
                lx = x * c - y * z,
                ly = x * z + y * c;
              if (!inside(e.poly, lx, ly)) continue;
              b.dead = true;
              const la = b.a - e.a + rr(-0.35, 0.35),
                [A, B] = cutPoly(e.poly, lx, ly, la);
              if (A.length < 3 || B.length < 3) continue;
              const [bg, sm] = area(A) > area(B) ? [A, B] : [B, A],
                set = (o, p, sg) => {
                  const [mx, my] = mid(p),
                    C = Math.cos(e.a),
                    Z = Math.sin(e.a);
                  o.x = e.x + mx * C - my * Z;
                  o.y = e.y + mx * Z + my * C;
                  o.poly = p.map(([u, v]) => [u - mx, v - my]);
                  o.r = Math.sqrt(area(p) / 3.14);
                };
              const n = -Math.sin(b.a),
                m2 = Math.cos(b.a),
                sg = sm === A ? 1 : -1,
                small = { k: 'J', vx: e.vx + n * sg * 90, vy: e.vy + m2 * sg * 90, a: e.a, va: rr(-3, 3), born: 0, hp: 1 };
              set(small, sm, 1);
              const ox = e.x,
                oy = e.y;
              set(e, bg, -1);
              add(s, 25 * s.mult);
              sfx(900, 300, 0.07, 0.04, 'triangle');
              bits(s, b.x, b.y, '#ffd23a', 5, 200);
              if (area(sm) > 260) s.e.push(small);
              else this.pop(s, small, '#ffd23a', 10);
              if (area(bg) < 260) {
                e.dead = true;
                this.pop(s, e, '#ffd23a', 14);
              }
            } else if (touch(b, e, 3)) {
              b.dead = true;
              if (e.k === 'w') {
                if (!e.on) {
                  e.on = true;
                  e.hp = 9;
                } else if (--e.hp <= 0) {
                  e.dead = true;
                  this.pop(s, e, '#ff5030', 60);
                  add(s, 150 * s.mult);
                }
                continue;
              }
              e.dead = true;
              this.pop(s, e, { d: '#30c8ff', g: '#40ff50', p: '#c050ff', c: '#4080ff' }[e.k]);
            }
          }
      }
      const G = s.gr;
      for (let j = 1; j < NY - 1; j++)
        for (let i = 1; i < NX - 1; i++) {
          const n = G[j * NX + i],
            a = G[j * NX + i - 1],
            b = G[j * NX + i + 1],
            c = G[(j - 1) * NX + i],
            d = G[(j + 1) * NX + i];
          n[2] = (n[2] + ((a[0] + b[0] + c[0] + d[0]) / 4 - n[0]) * 16 - n[0] * 3.4) * 0.94;
          n[3] = (n[3] + ((a[1] + b[1] + c[1] + d[1]) / 4 - n[1]) * 16 - n[1] * 3.4) * 0.94;
        }
      for (const n of G) {
        n[0] = clamp(n[0] + n[2] * dt, -44, 44);
        n[1] = clamp(n[1] + n[3] * dt, -44, 44);
      }
      sweep(s);
    },
    bot(s) {
      const a = s.t * 0.8;
      return thumb(
        s,
        { x: 480 + Math.cos(a) * 230, y: 280 + Math.sin(a * 1.3) * 140 },
        s.e.filter((e) => !(e.born > 0)),
        { box: B5, edge: 80, see: 120, fear: 0.9, ok: (e) => !(e.born > 0) },
      );
    },
    draw(s) {
      const h = s.h;
      box(0, 0, 960, 540, '#020208');
      const P = (i, j) => {
        const n = s.gr[j * NX + i];
        return [22 + i * 15.27 + n[0], 40 + j * 15.4 + n[1]];
      };
      const minor = new Path2D(),
        major = new Path2D();
      for (let j = 0; j < NY; j++) {
        const p = j % 4 ? minor : major;
        for (let i = 0; i < NX; i++) {
          const [x, y] = P(Math.min(i, NX - 1), j);
          p[i ? 'lineTo' : 'moveTo'](Math.min(938, x), y);
        }
      }
      for (let i = 0; i < NX; i++) {
        const p = i % 4 ? minor : major;
        for (let j = 0; j < NY; j++) {
          const [x, y] = P(i, j);
          p[j ? 'lineTo' : 'moveTo'](Math.min(938, x), y);
        }
      }
      g.strokeStyle = 'rgba(48,72,220,.5)';
      g.lineWidth = 1;
      g.stroke(minor);
      g.strokeStyle = 'rgba(84,116,255,.85)';
      g.lineWidth = 1.7;
      g.stroke(major);
      g.globalCompositeOperation = 'lighter';
      neon(
        [
          [0, 0],
          [916, 0],
          [916, 482],
          [0, 482],
        ],
        22,
        40,
        0,
        '#a8b8ff',
        2,
      );
      for (const e of s.e) {
        const k = e.born > 0 ? 1 + e.born * 4 : 1;
        if (e.born > 0) g.globalAlpha = 0.5;
        if (e.k === 'd') {
          const w = 1 + Math.sin(s.t * 9 + e.x) * 0.22;
          neon(
            [
              [0, (-14 / w) * k],
              [11 * w * k, 0],
              [0, (14 / w) * k],
              [-11 * w * k, 0],
            ],
            e.x,
            e.y,
            0,
            '#28c0ff',
            2.4,
          );
        } else if (e.k === 'g') {
          const r = 11 * k;
          neon(
            [
              [-r, -r],
              [r, -r],
              [r, r],
              [-r, r],
            ],
            e.x,
            e.y,
            e.a,
            '#38ff48',
            2.2,
          );
          neon(
            [
              [-r, 0],
              [0, -r],
              [r, 0],
              [0, r],
            ],
            e.x,
            e.y,
            e.a,
            '#38ff48',
            1.4,
          );
        } else if (e.k === 'p') {
          for (let i = 0; i < 4; i++)
            neon(
              [
                [0, 0],
                [12 * k, 0],
                [12 * k, 10 * k],
              ],
              e.x,
              e.y,
              e.a + (i * TAU) / 4,
              '#c048ff',
              2,
            );
        } else if (e.k === 'c') neon(sq(8, 6, 2), e.x, e.y, 0, '#4878ff', 2);
        else if (e.k === 'w') {
          const r = 17 + e.g * 1.6 + Math.sin(s.t * 14) * (e.on ? 3 : 0.5);
          neon(sq(20, r, 2), e.x, e.y, 0, '#ff3a28', 3.4);
          if (e.on)
            for (let i = 0; i < 9; i++) {
              const a = s.t * 5 + i * 0.7,
                d = r + 14 + ((i * 13 + s.t * 60) % 40);
              neon(
                [
                  [0, 0],
                  [7, 3],
                ],
                e.x + Math.cos(a) * d,
                e.y + Math.sin(a) * d,
                a + 1.6,
                '#ff9050',
                1.4,
                true,
              );
            }
        } else if (e.k === 'J') {
          for (const [q, w] of [
            [1, 3],
            [0.62, 1.4],
            [0.28, 1],
          ])
            neon(
              e.poly.map(([u, v]) => {
                const b = 1 + Math.sin(s.t * 7 + Math.atan2(v, u) * 2) * 0.05;
                return [u * q * b, v * q * b];
              }),
              e.x,
              e.y,
              e.a,
              '#ffc820',
              w,
            );
          g.fillStyle = 'rgba(255,190,30,.14)';
          g.save();
          g.translate(e.x, e.y);
          g.rotate(e.a);
          g.beginPath();
          e.poly.forEach(([u, v], i) => g[i ? 'lineTo' : 'moveTo'](u, v));
          g.fill();
          g.restore();
        }
        g.globalAlpha = 1;
      }
      for (const p of s.p) {
        g.strokeStyle = p.c;
        g.globalAlpha = Math.min(1, p.l * 2);
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(p.x, p.y);
        g.lineTo(p.x - p.vx * 0.05, p.y - p.vy * 0.05);
        g.stroke();
      }
      g.globalAlpha = 1;
      for (const b of s.b)
        neon(
          [
            [8, 0],
            [-4, -3.4],
            [-7, 0],
            [-4, 3.4],
          ],
          b.x,
          b.y,
          b.a,
          '#ffe060',
          1.6,
        );
      if (!blink(s)) {
        neon(
          [
            [0, -14],
            [7, -8],
            [11, 0],
            [9, 8],
            [0, 12],
            [-9, 8],
            [-11, 0],
            [-7, -8],
          ],
          h.x,
          h.y,
          h.a + Math.PI / 2,
          '#ffffff',
          2.6,
        );
        g.globalCompositeOperation = 'source-over';
        disc(h.x - 4, h.y, 2.2, '#fff');
        disc(h.x + 4, h.y, 2.2, '#fff');
      }
      g.globalCompositeOperation = 'source-over';
      for (const p of s.pop) word(p.t, p.x, p.y, 13, '#b8ffb0', 'center', '700 $px "Archivo",system-ui,sans-serif');
      const L = '#8dff7a',
        f = '600 $px "Archivo",system-ui,sans-serif';
      word(s.score.toLocaleString('en'), 26, 20, 21, L, 'left', f);
      word(`x${s.mult}`, 480, 20, 22, L, 'center', f);
      word('255,000', 934, 20, 21, L, 'right', f);
    },
  });
}
