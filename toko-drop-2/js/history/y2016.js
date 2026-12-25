// 2016, after Enter the Gungeon
import {
  TAU, R, rr, cv, tone, MINT, sfx, g, box, dot, disc, oval, line, put, txt, gel, white, jel,
  solidAt, slit, mk, add, bits, lump, sweep, chunks, shot, spit, hurt, walk, dashing, aimOf, near, herd, carve, thumb,
  sees, vn, blink, STOPS, rend, shatter, clamp, hyp, fl, ri, C2, once, touch,
} from './core.js?v=200';
{
  const T = 16,
    B16 = [40, 58, 440, 236],
    G16 = { lv: 10, di: 0.3, ol: '#160c1c' },
    slab = () =>
      once('sl16', () => {
        const c = cv(46, 26),
          q = C2(c);
        for (let y = 0; y < 26; y++)
          for (let x = 0; x < 46; x++) {
            const e = Math.min(x, y, 45 - x, 25 - y);
            if (e < 0 || (e < 2 && (x < 2 || x > 43) && (y < 2 || y > 23))) continue;
            const r = vn(x * 0.3, y * 0.3) * 20;
            q.fillStyle =
              e < 1 ? '#4a1030' : y > 17 ? `rgb(${170 + r},${30 + r},90)` : e < 3 ? '#ffb0c8' : `rgb(${240},${84 + r},${134 + r})`;
            q.fillRect(x, y, 1, 1);
          }
        q.fillStyle = '#ffe0ea';
        q.fillRect(5, 5, 11, 2);
        q.fillRect(5, 5, 2, 5);
        return c;
      });
  const keg = () =>
    once('kg16', () => {
      const c = cv(20, 24),
        q = C2(c),
        b = (x, y, w, h, k) => {
          q.fillStyle = k;
          q.fillRect(x, y, w, h);
        };
      b(2, 1, 16, 22, '#2a0c30');
      b(1, 3, 18, 18, '#2a0c30');
      const K = ['#6a2c90', '#8a48c0', '#b070f0', '#a060e0', '#8a48c0', '#6a2c90', '#54207a', '#401860'];
      for (let i = 0; i < 8; i++) b(2 + i * 2, 3, 2, 18, K[i]);
      b(2, 7, 16, 2, '#d8d0f0');
      b(2, 16, 16, 2, '#d8d0f0');
      b(3, 1, 14, 5, '#c898ff');
      b(4, 2, 12, 2, '#e8d0ff');
      return c;
    });
  STOPS.push({
    year: 2016,
    name: 'TABLES',
    after: 'Enter the Gungeon',
    rule: 'SPACE ROLLS THROUGH BULLETS. HIDE WHILE IT LASTS.',
    td: 'Cover is slabs of jelly. Every bullet, theirs and yours, eats a hole in your hiding place.',
    view: [480, 270],
    wave: 'square',
    secs: 46,
    make() {
      const s = mk(100, 150, {
        sl: [
          ...[
            [146, 104],
            [146, 196],
            [318, 98],
            [318, 202],
            [234, 100],
            [234, 202],
            [388, 150],
          ].map(([x, y]) => ({ x, y, r: 20, pw: 1, w: 23, h: 13, j: jel(slab(), 2) })),
          ...[
            [60, 80],
            [80, 76],
            [420, 88],
            [62, 214],
            [404, 216],
            [424, 210],
            [190, 150],
            [282, 150],
            [356, 104],
            [178, 214],
          ].map(([x, y]) => ({ x, y, r: 10, pw: 1, w: 10, h: 12, keg: 1, j: jel(keg(), 1) })),
        ],
        wave: 0,
        wt: 0.6,
        dec: cv(480, 270),
      });
      s.h.r = 6;
      return s;
    },
    wall(s) {
      return (x, y, r) =>
        s.sl.some(
          (q) =>
            Math.abs(x - q.x) < q.w + r &&
            Math.abs(y - q.y) < q.h + r &&
            [
              [0, 0],
              [r, 0],
              [-r, 0],
              [0, r],
              [0, -r],
            ].some(([a, b]) => solidAt(q.j, x + a - q.x, y + b - q.y)),
        );
    },
    step(s, dt, I) {
      const h = s.h,
        W = this.wall(s);
      if (!dashing(s, I, dt, 250, 0.36, 0.62, B16)) walk(s, I, dt, 96, B16, W);
      h.a = hyp(I.ax, I.ay) > 0.1 ? aimOf(I) : h.a;
      if (I.fire && h.cd <= 0 && h.dash <= 0) {
        h.cd = s.gun ? 0.17 : 0.13;
        h.muz = 0.05;
        for (const o of s.gun ? [-0.2, -0.07, 0.07, 0.2] : [0])
          shot(s, h.x + Math.cos(h.a) * 13, h.y - 2 + Math.sin(h.a) * 13, h.a + o + rr(-0.05, 0.05), 300, {
            r: 3,
            l: 1.6,
            ric: s.gun ? 1 : 0,
          });
        s.shake = 1.4;
        sfx(420, 120, 0.07, 0.05);
      }
      h.muz = (h.muz ?? 0) - dt;
      if (s.wave === 1 && !s.e.length && !s.gun && !s.k.length) {
        s.k.push({ x: 240, y: 150, r: 12 });
        bits(s, 240, 150, ['#ffe080', '#fff'], 24, 90);
        sfx(300, 900, 0.3, 0.08);
      }
      for (const k of s.k)
        if (touch(k, h, 4)) {
          k.dead = true;
          s.gun = true;
          s.hold = 1.4;
          add(s, 0, h.x, h.y - 8, 'SPLASHER');
          bits(s, k.x, k.y, ['#ffe080', MINT, '#fff'], 40, 150);
          sfx(400, 1500, 0.4, 0.1);
        }
      s.hold = (s.hold ?? 0) - dt;
      if (!s.e.length && !s.k.length && s.wave < 3) {
        s.wt -= dt;
        if (s.wt < 0) {
          s.wave++;
          s.wt = 0.7;
          const f = (k, n) => {
            for (let i = 0; i < n; i++) {
              let x, y;
              do {
                x = rr(70, 420);
                y = rr(80, 220);
              } while (hyp(x - h.x, y - h.y) < 110 || W(x, y, 10));
              s.e.push({ k, x, y, r: 9, hp: { spittor: 3, fanner: 3, magna: 4 }[k], cd: rr(1, 2.2), born: 0.7, ph: rr(0, 6), v: 26 });
            }
          };
          if (s.wave === 1) {
            f('spittor', 6);
            f('fanner', 1);
          }
          if (s.wave === 2) {
            f('spittor', 5);
            f('fanner', 4);
            f('magna', 2);
          }
          if (s.wave === 3) {
            s.boss = {
              big: true,
              k: 'boss',
              x: 330,
              y: 146,
              r: 30,
              pw: 1,
              j: jel(gel('kettle', 'c', 84, G16), 3),
              cd: 1.4,
              n: 0,
              born: 0.7,
            };
            s.e.push(s.boss);
            s.shake = 8;
            sfx(60, 30, 0.8, 0.14);
          }
        }
      }
      const E = (x, y, a, v, o = {}) => spit(s, x, y, a, v, { r: 4, l: 6, ...o });
      for (const e of s.e) {
        e.born -= dt;
        if (e.born > 0) continue;
        e.cd -= dt;
        const A = Math.atan2(h.y - e.y, h.x - e.x),
          d = hyp(h.x - e.x, h.y - e.y);
        if (e.big) {
          e.x += Math.cos(s.t * 0.9) * 20 * dt;
          e.y += Math.sin(s.t * 1.3) * 22 * dt;
          const f = e.j.n / e.j.n0;
          if (e.cd < 0) {
            e.n++;
            const m = fl(e.n / 16) % 3;
            if (m === 0) {
              e.cd = 0.11;
              for (let i = 0; i < 3; i++) E(e.x, e.y, e.n * 0.21 + (i * TAU) / 3, 84);
            } else if (m === 1) {
              e.cd = 0.3;
              if (e.n % 4 === 0) for (let i = 0; i < 22; i++) if (i % 11 > 1) E(e.x, e.y, (i / 22) * TAU + A, 74);
            } else {
              e.cd = 0.16;
              for (const o of [-0.35, 0, 0.35]) E(e.x, e.y, A + o + Math.sin(e.n) * 0.12, 118);
            }
            sfx(300, 140, 0.05, 0.025);
          }
          if (Math.abs(e.x - h.x) < 32 && Math.abs(e.y - h.y) < 28) hurt(s, { push: 0 });
          continue;
        }
        if (d > 120 || !sees([[0]], 999, e, h)) herd(s, e, h.x, h.y, e.v, dt, 26, W);
        else if (d < 70) herd(s, e, e.x * 2 - h.x, e.y * 2 - h.y, e.v, dt, 26, W);
        e.x = clamp(e.x, 50, 430);
        e.y = clamp(e.y, 68, 228);
        if (e.cd < 0) {
          if (e.k === 'spittor') {
            e.cd = rr(1.1, 1.7);
            for (const v of [96, 116]) E(e.x, e.y, A, v);
          } else if (e.k === 'fanner') {
            e.cd = 2.2;
            for (let i = -3; i < 4; i++) E(e.x, e.y, A + i * 0.17, 96 - Math.abs(i) * 5);
          } else {
            e.cd = 2.8;
            for (let i = 0; i < 20; i++) E(e.x, e.y, (i / 20) * TAU, i % 2 ? 58 : 74);
          }
          e.kick = 0.12;
          sfx(260, 120, 0.09, 0.04);
        }
        if (touch(e, h, -5)) hurt(s, { push: 20 });
      }
      const eat = (b, a, r) => {
        for (const q of s.sl)
          if (hyp(b.x - q.x, b.y - q.y) < 32 && solidAt(q.j, b.x - q.x, b.y - q.y)) {
            carve(s, q, { x: b.x, y: b.y, a }, r, { up: 60 });
            bits(s, b.x, b.y, q.keg ? ['#a060e0', '#e8d0ff'] : ['#ff6a94', '#ffb0c8'], 5, 90);
            sfx(180, 110, 0.04, 0.03);
            if (q.j.n < q.j.n0 * (q.keg ? 0.55 : 0.22)) {
              q.dead = true;
              shatter(s, q);
            }
            return true;
          }
        return false;
      };
      for (const b of s.b) {
        if (b.x < 34 || b.x > 446 || b.y < 48 || b.y > 240) {
          if (b.ric-- > 0) {
            if (b.x < 34 || b.x > 446) b.vx *= -1;
            else b.vy *= -1;
            b.a = Math.atan2(b.vy, b.vx);
            b.x = clamp(b.x, 35, 445);
            b.y = clamp(b.y, 49, 239);
            continue;
          }
          b.dead = true;
          bits(s, b.x, b.y, '#ffe0a0', 4, 70);
          continue;
        }
        if (eat(b, b.a, 4)) {
          b.dead = true;
          continue;
        }
        for (const e of s.e)
          if (!b.dead && !e.dead && !(e.born > 0)) {
            if (e.big) {
              if (hyp(b.x - e.x, b.y - e.y) > 52 || !carve(s, e, b, s.gun ? 4.2 : 6.5, { up: 80 })) continue;
              b.dead = true;
              add(s, 10);
              bits(s, b.x, b.y, ['#ff8040', '#ffd080'], 5, 120);
              sfx(140, 80, 0.05, 0.04);
              if (e.j.n < e.j.n0 * 0.36) {
                e.dead = true;
                const w = rend(s, e, rr(-0.4, 0.4));
                if (w) shatter(s, w, { v: 3, up: 120 });
                shatter(s, e, { n: 4, v: 3, up: 120 });
                s.eb = [];
                add(s, 5000, e.x, e.y);
                s.shake = 10;
                bits(s, e.x, e.y, ['#ff8040', '#ffd080', '#c03010'], 60, 220, { r: 4 });
                sfx(80, 25, 0.9, 0.16);
                s.end = 1.8;
              }
            } else if (touch(b, e, 2)) {
              b.dead = true;
              e.hit = 0.07;
              bits(s, b.x, b.y, ['#fff'], 3, 80);
              if (--e.hp <= 0) {
                e.dead = true;
                add(s, 100, e.x, e.y);
                const j = jel(gel(e.k, 'c', 21, G16), 1);
                for (const w of slit(j, b.a)) lump(s, w, e.x, e.y, Math.cos(b.a) * 70, Math.sin(b.a) * 70, { up: 90 });
                lump(s, { c: j.c }, e.x, e.y, Math.cos(b.a) * 40, Math.sin(b.a) * 40, { up: 60 });
                const q = C2(s.dec);
                for (let i = 0; i < 24; i++) {
                  q.fillStyle = tone({ spittor: '#d04030', fanner: '#c04898', magna: '#d0a030' }[e.k], rr(0.3, 0.6));
                  q.fillRect((e.x + rr(-14, 14) * R()) | 0, (e.y + 6 + rr(-9, 9) * R()) | 0, ri(1, 4), ri(1, 3));
                }
                sfx(150, 40, 0.2, 0.08);
              }
            }
          }
      }
      if (s.end) {
        s.end -= dt;
        if (s.end < 0) s.over = true;
      }
      for (const q of s.eb) {
        if (q.x < 34 || q.x > 446 || q.y < 50 || q.y > 242) q.dead = true;
        else if (eat(q, Math.atan2(q.vy, q.vx), 4.6)) q.dead = true;
        else if (h.dash <= 0 && touch(q, h, -3)) {
          if (hurt(s, { push: 0 })) for (const o of s.eb) if (hyp(o.x - h.x, o.y - h.y) < 60) o.dead = true;
        }
      }
      for (const e of s.e) if (e.hit) e.hit -= dt;
      s.sl = s.sl.filter((q) => !q.dead);
      sweep(s);
    },
    bot(s) {
      const h = s.h,
        n = near(s.e, h.x, h.y),
        I = thumb(
          s,
          s.k[0]
            ? s.k[0]
            : n
              ? n.d > 150
                ? n.e
                : { x: 240 + Math.cos(s.t * 0.8) * 130, y: 148 + Math.sin(s.t * 0.8) * 60 }
              : { x: 120, y: 150 },
          [...s.eb, ...s.e],
          { box: B16, see: 40, fear: 1.1 },
        );
      const c = s.eb.filter((q) => {
        const dx = h.x - q.x,
          dy = h.y - q.y,
          d = hyp(dx, dy);
        return d < 30 && q.vx * dx + q.vy * dy > 0;
      });
      if (c.length && h.dcd <= 0) {
        I.act = true;
        const a = Math.atan2(c[0].vy, c[0].vx) + Math.PI * 0.75;
        I.mx = Math.cos(a);
        I.my = Math.sin(a);
        if (h.x < 80) I.mx = 1;
        if (h.x > 400) I.mx = -1;
      }
      if (hyp(h.x - (s.ox ?? 0), h.y - (s.oy ?? 0)) > 12) {
        s.ox = h.x;
        s.oy = h.y;
        s.still = 0;
      } else if (++s.still > 50) {
        s.still = 20;
        I.act = true;
        const a = s.t * 9;
        if (s.k[0]) {
          I.mx = s.k[0].x - h.x;
          I.my = s.k[0].y - h.y;
        } else {
          I.mx = Math.cos(a);
          I.my = Math.sin(a);
        }
      }
      return I;
    },
    draw(s) {
      const h = s.h;
      const room = once('r16', () => {
        const c = cv(480, 270),
          q = C2(c),
          b = (x, y, w, h, k) => {
            q.fillStyle = k;
            q.fillRect(x, y, w, h);
          };
        b(0, 0, 480, 270, '#0c0a14');
        for (let y = 0; y < 13; y++)
          for (let x = 0; x < 26; x++) {
            const X = 32 + x * T,
              Y = 48 + y * T,
              v = ((x * 7 + y * 13 + x * y) % 5) * 4;
            if (Y > 238) continue;
            b(X, Y, 16, 16, `rgb(${82 + v},${74 + v},${98 + v})`);
            b(X, Y, 16, 1, `rgb(${108 + v},${98 + v},${124 + v})`);
            b(X, Y, 1, 16, `rgb(${100 + v},${90 + v},${116 + v})`);
            b(X, Y + 15, 16, 1, '#3c3450');
            b(X + 15, Y, 1, 16, '#443c58');
            if ((x * 5 + y * 3) % 11 === 0) {
              b(X + 4, Y + 6, 5, 1, '#3c3450');
              b(X + 8, Y + 7, 1, 4, '#3c3450');
            }
          }
        b(168, 112, 144, 76, '#4a1424');
        b(171, 115, 138, 70, '#7c2038');
        q.strokeStyle = '#d8a048';
        q.strokeRect(174.5, 118.5, 131, 63);
        for (let i = 0; i < 9; i++) {
          b(182 + i * 14, 122, 4, 4, '#d8a048');
          b(182 + i * 14, 174, 4, 4, '#d8a048');
        }
        q.strokeStyle = '#a83850';
        for (const r of [14, 22]) {
          q.beginPath();
          q.ellipse(240, 150, r * 1.6, r, 0, 0, TAU);
          q.stroke();
        }
        for (const [x, y] of [
          [120, 128],
          [360, 190],
          [90, 170],
          [402, 122],
        ]) {
          b(x, y, 5, 2, '#d8d0c0');
          b(x - 1, y - 1, 2, 4, '#d8d0c0');
          b(x + 4, y - 1, 2, 4, '#d8d0c0');
        }
        for (const [x, y, w, h] of [
          [24, 236, 432, 16],
          [24, 20, 432, 10],
          [20, 20, 12, 232],
          [448, 20, 12, 232],
        ]) {
          b(x, y, w, h, '#2a2438');
          b(x, y, w, 2, '#6c6284');
        }
        for (let x = 32; x < 448; x += 1)
          for (let y = 28; y < 50; y++) {
            const r = fl((y - 28) / 6),
              k = (y - 28) % 6 === 5 || (x + (r % 2) * 7) % 14 === 0;
            q.fillStyle = k ? '#2c2440' : `rgb(${98 - y * 0.5},${82 - y * 0.5},${116 - y * 0.6})`;
            q.fillRect(x, y, 1, 1);
          }
        b(32, 49, 416, 5, 'rgba(0,0,0,.4)');
        for (const [x, w] of [
          [92, 36],
          [170, 36],
          [276, 38],
          [352, 36],
        ]) {
          b(x, 24, w, 26, '#2c1408');
          b(x + 1, 25, w - 2, 24, '#6a3c1c');
          for (const r of [27, 38]) {
            b(x + 2, r, w - 4, 9, '#1c0c08');
            for (let i = 0; i < w - 6; i += 3)
              b(
                x + 3 + i,
                r + 1 + ((i * 7) % 3),
                2,
                8 - ((i * 7) % 3),
                ['#c84040', '#4880c0', '#d8a840', '#60a860', '#8858b0'][(i * 3 + x + r) % 5],
              );
          }
          b(x, 24, w, 1, '#b07840');
        }
        for (const x of [70, 150, 330, 410]) {
          b(x - 3, 33, 6, 10, '#5a3a1c');
          b(x - 4, 32, 8, 2, '#c89040');
        }
        b(214, 26, 52, 24, '#3a2414');
        b(218, 29, 48, 21, '#7a4c24');
        for (let i = 0; i < 5; i++) b(222 + i * 9, 29, 1, 21, '#4a2c14');
        b(214, 26, 52, 2, '#c89040');
        for (const [x, y] of [
          [44, 222],
          [432, 222],
          [432, 66],
        ]) {
          b(x - 7, y - 9, 14, 17, '#3a2010');
          b(x - 6, y - 8, 12, 15, '#8a5428');
          b(x - 6, y - 4, 12, 2, '#a8a8b0');
          b(x - 6, y + 3, 12, 2, '#a8a8b0');
        }
        return c;
      });
      g.drawImage(room, 0, 0);
      g.drawImage(s.dec, 0, 0);
      g.globalCompositeOperation = 'lighter';
      for (const x of [70, 150, 330, 410]) {
        const r = 66 + Math.sin(s.t * 9 + x) * 4,
          w = g.createRadialGradient(x, 44, 0, x, 44, r);
        w.addColorStop(0, 'rgba(255,150,60,.42)');
        w.addColorStop(1, 'rgba(255,90,20,0)');
        g.fillStyle = w;
        g.fillRect(x - 74, 0, 148, 124);
      }
      g.globalCompositeOperation = 'source-over';
      for (const x of [70, 150, 330, 410]) {
        const f = fl(s.t * 9 + x) % 3;
        box(x - 2, 25 - f, 5, 8 + f, '#ff8020');
        box(x - 1, 28 - f, 3, 5 + f, '#ffe070');
      }
      const L = [
        ...s.k.map((k) => [
          k.y,
          () => {
            g.globalCompositeOperation = 'lighter';
            const w = g.createRadialGradient(k.x, k.y, 0, k.x, k.y, 44);
            w.addColorStop(0, 'rgba(255,210,90,.5)');
            w.addColorStop(1, 'rgba(255,180,40,0)');
            g.fillStyle = w;
            g.fillRect(k.x - 44, k.y - 44, 88, 88);
            g.globalCompositeOperation = 'source-over';
            oval(k.x, k.y + 10, 17, 5, 'rgba(0,0,0,.5)');
            box(k.x - 15, k.y - 10, 30, 20, '#241008');
            box(k.x - 14, k.y - 9, 28, 8, '#d08830');
            box(k.x - 14, k.y - 1, 28, 10, '#9a5820');
            box(k.x - 14, k.y - 9, 28, 2, '#ffd080');
            for (const o of [-14, -2, 10]) box(k.x + o, k.y - 9, 4, 18, '#f0d060');
            box(k.x - 3, k.y - 3, 6, 6, '#fff0a0');
            box(k.x - 1, k.y - 1, 2, 3, '#402008');
            if (fl(s.t * 3) % 2) txt('OPEN', k.x, k.y - 22, '#ffe080', { al: 'c', sh: '#160c1c' });
          },
        ]),
        ...s.sl.map((q) => [
          q.y + 8,
          () => {
            oval(q.x + 1, q.y + q.h, q.w + 1, q.keg ? 4 : 6, 'rgba(0,0,0,.42)');
            put(q.j.c, q.x, q.y);
          },
        ]),
        ...s.e.map((e) => [
          e.y,
          () => {
            if (e.born > 0) {
              const r = e.born * 26;
              g.strokeStyle = '#ff5060';
              g.lineWidth = 1;
              g.beginPath();
              g.arc(e.x, e.y, r, 0, TAU);
              g.stroke();
              return;
            }
            if (e.big) {
              oval(e.x, e.y + 34, 38, 10, 'rgba(0,0,0,.45)');
              put(e.j.c, e.x, e.y + Math.round(Math.sin(s.t * 5) * 1.5));
              return;
            }
            oval(e.x, e.y + 10, 9, 4, 'rgba(0,0,0,.45)');
            const st = fl(s.t * 7 + e.ph) % 2;
            dot(e.x - 5, e.y + 8 + st, 3, 3, '#2a1830');
            dot(e.x + 2, e.y + 9 - st, 3, 3, '#2a1830');
            const c = gel(e.k, 'c', 21, G16);
            put(e.hit > 0 ? white(c) : c, e.x, e.y - st);
            dot(e.x - 5, e.y - 3 - st, 3, 4, '#fff');
            dot(e.x + 2, e.y - 3 - st, 3, 4, '#fff');
            const A = Math.atan2(h.y - e.y, h.x - e.x);
            dot(e.x - 4 + Math.cos(A), e.y - 2 - st + Math.sin(A), 1, 2, '#000');
            dot(e.x + 3 + Math.cos(A), e.y - 2 - st + Math.sin(A), 1, 2, '#000');
            line(e.x + Math.cos(A) * 5, e.y + 4 + Math.sin(A) * 4, e.x + Math.cos(A) * 15, e.y + 4 + Math.sin(A) * 12, '#181020', 4);
            line(e.x + Math.cos(A) * 6, e.y + 4 + Math.sin(A) * 5, e.x + Math.cos(A) * 14, e.y + 4 + Math.sin(A) * 11, '#a08468', 2);
          },
        ]),
        [
          h.y,
          () => {
            if (blink(s) && h.dash <= 0) return;
            oval(h.x, h.y + 9, 8, 4, 'rgba(0,0,0,.45)');
            if (h.dash > 0) {
              const u = 1 - h.dash / 0.36;
              for (let i = 1; i < 4; i++) {
                const p = h.trail[h.trail.length - 1 - i * 3];
                if (p) {
                  g.globalAlpha = 0.3 - i * 0.07;
                  put(gel('hero', 'c', 20, G16), p[0], p[1]);
                  g.globalAlpha = 1;
                }
              }
              put(gel('hero', 'c', 20, G16), h.x, h.y - Math.sin(u * 3.14) * 11, { a: u * TAU * Math.sign(h.dx || 1) });
              return;
            }
            const st = hyp(h.vx, h.vy) > 5 ? fl(s.t * 10) % 2 : 0;
            dot(h.x - 5, h.y + 7 + st, 4, 3, '#30304a');
            dot(h.x + 1, h.y + 8 - st, 4, 3, '#30304a');
            put(gel('hero', 'c', 20, G16), h.x, h.y - 1 - st);
            const X = Math.cos(h.a),
              Y = Math.sin(h.a),
              k = h.muz > 0 ? -2 : 0;
            line(h.x + X * (6 + k), h.y + 3 + Y * 5, h.x + X * (18 + k), h.y + 3 + Y * 15, '#181020', 5);
            line(h.x + X * (7 + k), h.y + 3 + Y * 6, h.x + X * (17 + k), h.y + 3 + Y * 14, s.gun ? MINT : '#c8ccd8', s.gun ? 3.4 : 2);
            if (h.muz > 0) {
              disc(h.x + X * 21, h.y + 3 + Y * 18, 5, '#ffb030');
              disc(h.x + X * 21, h.y + 3 + Y * 18, 3, '#fff');
            }
          },
        ],
      ];
      L.sort((a, b) => a[0] - b[0]).forEach((q) => q[1]());
      chunks(s);
      for (const p of s.p) dot(p.x, p.y - p.z * 0.35, p.r, p.r, p.c);
      for (const b of s.b) {
        disc(b.x, b.y, 4, '#0c2a28');
        disc(b.x, b.y, 3, MINT);
        disc(b.x, b.y, 1.4, '#fff');
      }
      for (const q of s.eb) {
        disc(q.x, q.y, 5.4, '#30060c');
        disc(q.x, q.y, 4.4, '#ff3a20');
        disc(q.x, q.y, 2.4, '#ffe8b0');
      }
      for (const p of s.pop) txt(p.t, p.x, p.y - 12, '#fff', { al: 'c', sh: '#160c1c' });
      const hp = Math.max(1, 3 - (s.lost % 3));
      for (let i = 0; i < 3; i++) {
        const x = 8 + i * 15,
          c = i < hp ? '#f02838' : '#38202c';
        box(x, 7, 13, 6, '#160c1c');
        box(x + 1, 6, 5, 7, c);
        box(x + 7, 6, 5, 7, c);
        box(x + 2, 9, 9, 6, c);
        box(x + 4, 13, 5, 4, c);
        if (i < hp) box(x + 2, 7, 2, 2, '#ffc0c8');
      }
      txt(s.score, 472, 8, '#f0e4c8', { al: 'r', sh: '#160c1c' });
      box(404, 240, 70, 25, '#160c1c');
      box(406, 242, 66, 21, '#3a3048');
      line(416, 253, 440, 253, s.gun ? MINT : '#c8ccd8', s.gun ? 7 : 5);
      box(414, 252, 6, 8, '#8a5428');
      if (s.gun) for (const o of [-3, 0, 3]) box(441, 252 + o, 4, 1, '#fff');
      txt('~', 456, 249, '#fff', { al: 'c' });
      const B = s.e.find((e) => e.big);
      if (B) {
        box(140, 254, 200, 9, '#160c1c');
        box(142, 256, 196 * clamp((B.j.n / B.j.n0 - 0.36) / 0.64, 0, 1), 5, '#e02838');
      }
    },
  });
}
