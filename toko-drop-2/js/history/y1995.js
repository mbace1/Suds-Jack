// 1995, after Loaded
import {
  TAU, rng, R, setR, rr, cv, tone, sfx, g, CAM, world, box, dot, disc, oval, line, put, txt,
  gel, jel, solidAt, mk, add, bits, sweep, chunks, shot, hurt, walk, aimOf, near, herd, carve, thumb, carveMap, cell,
  sees, field, down, noise, vn, blink, STOPS, shatter, clamp, hyp, fl, pick, C2, once, touch, turn, walls,
} from './core.js?v=200';
{
  const T = 88,
    MW = 18,
    MH = 8,
    KINDS = [
      ['spittor', '#d8402c'],
      ['fanner', '#d030a0'],
      ['orange', '#d87830'],
      ['weeva', '#5a50d8'],
    ],
    G95 = { lv: 13, di: 0.5, ol: '#0c0608' };
  STOPS.push({
    year: 1995,
    name: 'CELL BLOCK',
    after: 'Loaded',
    rule: 'ONE STICK: YOU FIRE WHERE YOU WALK',
    td: "Bodies come apart under fire. What you spill stays, and it's sticky: they wade, you glide.",
    view: [320, 240],
    wave: 'sawtooth',
    secs: 46,
    grav: 420,
    make() {
      const m = carveMap(MW, MH, [
        [1, 2, 3, 3],
        [4, 3, 1, 1],
        [5, 1, 5, 5],
        [10, 3, 1, 2],
        [11, 1, 4, 6],
        [15, 4, 1, 1, 2],
        [16, 3, 1, 3],
      ]);
      const s = mk(1.8 * T, 3.4 * T, { m, w: walls(m, T), two: false, key: false, amb: 0, goo: {}, dec: cv(MW * T, MH * T) });
      s.h.r = 13;
      s.k = [
        { k: 'stick', x: 8.1 * T, y: 3 * T, r: 14 },
        { k: 'pow', x: 9.4 * T, y: 4.6 * T, r: 14 },
        { k: 'key', x: 13.6 * T, y: 1.7 * T, r: 14 },
      ];
      const L = [
          [1, 1.6, 255, 60, 40],
          [3.6, 5, 70, 60, 255],
          [5.2, 1.2, 255, 40, 70],
          [8, 0.8, 200, 60, 255],
          [10, 5.4, 60, 90, 255],
          [6, 5.8, 255, 120, 40],
          [11.2, 1, 40, 200, 170],
          [14.8, 1.4, 255, 60, 40],
          [12.4, 6.6, 255, 170, 60],
          [15, 6.4, 120, 70, 255],
          [16.6, 4.4, 240, 240, 255],
        ],
        q = 4;
      s.lit = noise(MW * q + 1, MH * q + 1, (x, y) => {
        const w = 104 + vn(x * 0.4, y * 0.4) * 70,
          c = [w, w * 0.98, w * 0.96];
        for (const [a, b, r, u, v] of L) {
          const d = Math.max(0, 1 - hyp(x / q - a, y / q - b) / 1.9) ** 1.2 * 1.15;
          c[0] += r * d;
          c[1] += u * d;
          c[2] += v * d;
        }
        return c.map((v) => Math.min(255, v));
      });
      const pt = (x, y, w, h, n) => {
        for (let i = 0; i < n; i++) {
          const [k, c] = pick(KINDS);
          s.e.push({
            x: rr(x, x + w) * T,
            y: rr(y, y + h) * T,
            r: 15,
            k,
            c,
            v: rr(38, 62),
            wake: false,
            ph: rr(0, 6),
            pw: 1,
            j: jel(gel(k, 'c', 42, G95), 2),
          });
        }
      };
      pt(3.2, 2.4, 0.6, 2.2, 2);
      pt(6.4, 1.5, 3.3, 4.2, 15);
      pt(11.6, 1.6, 3, 5, 18);
      return s;
    },
    // the whole block, painted once: plates and gratings, brick with pipes and barred cells, and the tops of the walls
    map(s) {
      return once('m95', () => {
        const r0 = R;
        setR(rng(12));
        const c = cv(MW * T, MH * T),
          q = C2(c),
          b = (x, y, w, h, k) => {
            q.fillStyle = k;
            q.fillRect(x, y, w, h);
          };
        const plate = (sd) =>
            noise(T, T, (x, y) => {
              const hx = x % 44,
                hy = y % 44,
                e = Math.min(hx, hy, 43 - hx, 43 - hy),
                n = vn(x * 0.09 + sd, y * 0.09) * 0.6 + vn(x * 0.3 + 9, y * 0.3 + sd) * 0.3 + vn(x * 1.1, y * 1.1) * 0.2,
                v = (96 + n * 130) * (e < 1 ? 0.16 : e < 2 ? 1.25 : 1) * ((fl(x / 44) + fl(y / 44)) % 2 ? 0.9 : 1.06),
                rv = hyp(Math.min(hx, 43 - hx) - 5, Math.min(hy, 43 - hy) - 5) < 1.8 ? 1.5 : 1,
                ru = Math.max(0, 1 - e / 9) * Math.max(0, vn(x * 0.13 + 4 + sd, y * 0.13) - 0.42) * 2.6;
              return [v * rv * (1 - ru * 0.15), v * rv * (1 - ru * 0.5), v * rv * (0.95 - ru * 0.75)];
            }),
          P = [plate(0), plate(20), plate(41)];
        const grate = noise(T, T, (x, y) => {
          const e = Math.min(x, y, T - 1 - x, T - 1 - y),
            v = e < 5 ? 150 - e * 12 : x % 8 < 2 ? 120 : y % 22 < 2 ? 88 : 12;
          return [v, v * 0.95, v * 0.88];
        });
        const brick = noise(T, 62, (x, y) => {
          const r = fl(y / 8),
            u = (x + (r % 2) * 9) % 18,
            w = y % 8,
            k = vn(fl((x + (r % 2) * 9) / 18) * 3.1, r * 2.3),
            v =
              (u < 1 || w < 1 ? 34 : u < 2 || w < 2 ? 190 : 118 + k * 70 + vn(x * 0.6, y * 0.6) * 26) *
              (0.6 + y / 150) *
              (y > 56 ? 0.6 : 1);
          return [v, v * 0.84, v * 0.74];
        });
        for (let y = 0; y < MH; y++)
          for (let x = 0; x < MW; x++) {
            const X = x * T,
              Y = y * T,
              v = s.m[y][x];
            if (v !== 1) {
              q.drawImage((x * 5 + y * 3) % 7 === 0 ? grate : P[(x * 7 + y * 5) % 3], X, Y);
              if (v === 2 || (x === 4 && y === 3) || x === 10)
                for (let i = -T; i < T; i += 14) {
                  q.save();
                  q.beginPath();
                  q.rect(X, Y + T - 12, T, 12);
                  q.clip();
                  q.fillStyle = '#e0b010';
                  q.beginPath();
                  q.moveTo(X + i, Y + T);
                  q.lineTo(X + i + 7, Y + T);
                  q.lineTo(X + i + 19, Y + T - 12);
                  q.lineTo(X + i + 12, Y + T - 12);
                  q.fill();
                  q.restore();
                }
            } else {
              b(X, Y, T, T, '#17151b');
              for (let i = 0; i < 40; i++) b((X + rr(0, T)) | 0, (Y + rr(0, T)) | 0, 1, 1, pick(['#26222c', '#0e0c12']));
            }
          }
        for (let y = 0; y < MH; y++)
          for (let x = 0; x < MW; x++) {
            const X = x * T,
              Y = y * T;
            if (s.m[y][x] !== 1) {
              if (s.m[y]?.[x - 1] === 1) {
                const w = q.createLinearGradient(X, 0, X + 16, 0);
                w.addColorStop(0, 'rgba(0,0,0,.7)');
                w.addColorStop(1, 'rgba(0,0,0,0)');
                q.fillStyle = w;
                q.fillRect(X, Y, 16, T);
              }
              if (s.m[y - 1]?.[x] === 1) {
                const w = q.createLinearGradient(0, Y, 0, Y + 18);
                w.addColorStop(0, 'rgba(0,0,0,.75)');
                w.addColorStop(1, 'rgba(0,0,0,0)');
                q.fillStyle = w;
                q.fillRect(X, Y, T, 18);
              }
              continue;
            }
            const o = (a, d) => (s.m[y + d]?.[x + a] ?? 1) !== 1;
            if (o(0, 1)) {
              q.drawImage(brick, X, Y + T - 62);
              const k = (x * 3 + y) % 3;
              if (k === 0) {
                b(X + 18, Y + 32, 52, 50, '#0a080c');
                b(X + 20, Y + 34, 48, 46, '#050408');
                b(X + 34, Y + 46, 5, 4, '#e02020');
                b(X + 45, Y + 46, 5, 4, '#e02020');
                for (let i = 0; i < 6; i++) {
                  b(X + 22 + i * 8, Y + 33, 4, 48, '#33343c');
                  b(X + 22 + i * 8, Y + 33, 1, 48, '#9aa0ac');
                }
                b(X + 16, Y + 30, 56, 3, '#70747e');
                b(X + 16, Y + 54, 56, 3, '#70747e');
              } else if (k === 1) {
                b(X + 28, Y + 36, 32, 34, '#26282e');
                b(X + 30, Y + 38, 28, 18, '#083818');
                for (let i = 0; i < 5; i++) b(X + 32, Y + 40 + i * 3, 6 + ((i * 11) % 18), 1, '#40ff80');
                for (let i = 0; i < 4; i++) b(X + 31 + i * 7, Y + 61, 4, 4, ['#f03020', '#f0c020', '#30d050', '#6080ff'][i]);
              } else {
                for (const u of [22, 60]) {
                  b(X + u, Y + 26, 9, 62, '#3a2a20');
                  b(X + u + 2, Y + 26, 3, 62, '#a07848');
                  b(X + u - 2, Y + 44, 13, 5, '#6a4c30');
                  b(X + u - 2, Y + 70, 13, 5, '#6a4c30');
                }
              }
              b(X, Y + 30, T, 7, '#38241c');
              b(X, Y + 31, T, 2, '#b07850');
              for (let i = 10; i < T; i += 29) b(X + i, Y + 28, 5, 11, '#6a4632');
            }
            for (const [a, d, u, v, w, h] of [
              [-1, 0, 0, 0, 5, T],
              [1, 0, T - 5, 0, 5, T],
              [0, -1, 0, 0, T, 5],
              [0, 1, 0, T - 66, T, 5],
            ])
              if (o(a, d)) {
                b(X + u, Y + v, w, h, '#5c5864');
                b(X + u, Y + v, Math.min(w, w > h ? w : 2), Math.min(h, h > w ? h : 2), '#a8a4b4');
              }
          }
        for (const [x, y, k] of [
          [1.2, 2.25, 0],
          [3.7, 4.75, 1],
          [5.2, 5.7, 0],
          [5.5, 5.8, 0],
          [9.75, 1.22, 1],
          [9.7, 5.7, 0],
          [11.25, 6.75, 1],
          [14.75, 1.25, 0],
          [14.45, 1.2, 0],
          [14.7, 6.7, 1],
          [5.25, 1.25, 1],
        ]) {
          const X = x * T,
            Y = y * T;
          q.fillStyle = 'rgba(0,0,0,.55)';
          q.beginPath();
          q.ellipse(X + 4, Y + 14, 20, 9, 0, 0, TAU);
          q.fill();
          if (k) {
            b(X - 16, Y - 22, 32, 36, '#241408');
            b(X - 15, Y - 21, 30, 12, '#b07a3c');
            b(X - 15, Y - 9, 30, 22, '#7a4c22');
            for (let i = 0; i < 3; i++) b(X - 15 + i * 10, Y - 9, 1, 22, '#3a200c');
            b(X - 15, Y - 1, 30, 4, '#48484e');
            b(X - 15, Y - 21, 30, 1, '#f0c080');
          } else {
            b(X - 12, Y - 18, 24, 30, '#1c0a08');
            const cl = ['#4a120c', '#a83020', '#d85030', '#a02c1c', '#701c10', '#48100a'];
            for (let i = 0; i < 6; i++) b(X - 11 + i * 3.7, Y - 17, 4, 28, cl[i]);
            b(X - 12, Y - 8, 24, 2, '#2c0c08');
            b(X - 12, Y + 3, 24, 2, '#2c0c08');
            q.fillStyle = '#e07850';
            q.beginPath();
            q.ellipse(X, Y - 18, 12, 5, 0, 0, TAU);
            q.fill();
            q.fillStyle = '#5a1810';
            q.beginPath();
            q.ellipse(X, Y - 18, 9, 3.4, 0, 0, TAU);
            q.fill();
          }
        }
        setR(r0);
        return c;
      });
    },
    eye(s) {
      return { x: clamp(s.h.x - 160, 0, MW * T - 320), y: clamp(s.h.y - 120, 0, MH * T - 240) };
    },
    splat(s, x, y, c, n, r) {
      const q = C2(s.dec);
      for (let i = 0; i < n; i++) {
        const a = rr(0, TAU),
          d = rr(0, r) * R(),
          z = rr(1, r * 0.34);
        q.fillStyle = tone(c, rr(0.3, 0.62));
        q.beginPath();
        q.ellipse(x + Math.cos(a) * d * 1.3, y + Math.sin(a) * d, z * 1.4, z, 0, 0, TAU);
        q.fill();
        if (i % 3 === 0) {
          q.fillStyle = tone(c, 1.15);
          q.fillRect(x + Math.cos(a) * d * 1.3 - z * 0.5, y + Math.sin(a) * d - z * 0.6, Math.max(1, z * 0.6), 1);
        }
      }
      const k = `${fl(x / 22)},${fl(y / 22)}`;
      s.goo[k] = (s.goo[k] ?? 0) + n;
    },
    step(s, dt, I) {
      const h = s.h;
      walk(s, I, dt, 122, null, s.w);
      if (!s.two) I = { ...I, ax: h.fx, ay: h.fy, fire: true };
      const a = aimOf(I);
      h.a += clamp(turn(h.a, a), -14 * dt, 14 * dt);
      if (I.fire && h.cd <= 0) {
        h.cd = s.two ? 0.075 : 0.1;
        h.muz = 0.06;
        for (const [o, w] of s.pow
          ? [
              [-5, -0.17],
              [-5, 0],
              [5, 0],
              [5, 0.17],
            ]
          : s.two
            ? [
                [-5, 0],
                [5, 0],
              ]
            : [[0, 0]])
          shot(
            s,
            h.x + Math.cos(h.a) * 22 - Math.sin(h.a) * o,
            h.y - 4 + Math.sin(h.a) * 22 + Math.cos(h.a) * o,
            h.a + w + rr(-0.05, 0.05),
            380,
            { r: 4, l: 0.7 },
          );
        sfx(170, 60, 0.07, 0.04);
      }
      h.muz = (h.muz ?? 0) - dt;
      s.ft = (s.ft ?? 0) - dt;
      if (s.ft < 0) {
        s.ft = 0.25;
        s.f = field(s.m, T, h.x, h.y);
      }
      s.say = (s.say ?? 0) - dt;
      for (const e of s.e) {
        const d = hyp(h.x - e.x, h.y - e.y);
        if (!e.wake && d < 175 && sees(s.m, T, e, h)) e.wake = true;
        if (e.wake) {
          const t = sees(s.m, T, e, h) ? h : (down(s.f, T, e.x, e.y) ?? h),
            w = s.goo[`${fl(e.x / 22)},${fl((e.y + 14) / 22)}`] > 7;
          e.wade = w;
          herd(s, e, t.x, t.y, e.v * (w ? 0.42 : 1) * (s.two ? 1 : 0.6), dt, 28, s.w);
        }
        if (touch(e, h, -7)) hurt(s, { push: 70 });
      }
      for (const b of s.b) {
        if (cell(s.m, T, b.x, b.y) > 0) {
          b.dead = true;
          bits(s, b.x, b.y, ['#fff0a0', '#c080ff'], 3, 90);
          continue;
        }
        for (const e of s.e)
          if (!b.dead && !e.dead && hyp(b.x - e.x, b.y - e.y) < 24) {
            const n = carve(s, e, b, s.two ? 5.5 : 7, { up: 120, v: 1.8, by: s.two ? 1 : 2 });
            if (!n) continue;
            b.dead = true;
            e.wake = true;
            e.x += b.vx * 0.006;
            e.y += b.vy * 0.006;
            bits(s, b.x, b.y, [e.c, tone(e.c, 0.5)], 7, 170, { a: b.a, w: 0.9, r: 4 });
            this.splat(s, e.x + b.vx * 0.07 * R(), e.y + 14 + b.vy * 0.07 * R(), e.c, 5, 16);
            if (e.j.n < e.j.n0 * (s.two ? 0.62 : 0.7)) {
              e.dead = true;
              shatter(s, e, { up: 170, v: 3 });
              add(s, 150);
              bits(s, e.x, e.y, [e.c, tone(e.c, 0.5), tone(e.c, 1.3)], 26, 220, { r: 5 });
              this.splat(s, e.x, e.y + 12, e.c, 26, 34);
              s.shake = 4;
              sfx(110, 30, 0.22, 0.09);
            }
          }
      }
      for (const k of s.k)
        if (touch(k, h, 6)) {
          k.dead = true;
          sfx(400, 1400, 0.5, 0.1);
          s.shake = 5;
          if (k.k === 'stick') {
            s.two = true;
            s.say = 1.7;
            add(s, 5000);
          } else if (k.k === 'pow') {
            s.pow = true;
            add(s, 2000, k.x, k.y - 20, 'WIDE BORE');
          } else {
            s.key = true;
            s.m[4][15] = 0;
            add(s, 2000, k.x, k.y - 20, 'RED KEY');
          }
        }
      sweep(s);
      if (h.x > 16.1 * T) s.over = true;
    },
    bot(s) {
      const h = s.h,
        goal = s.k.find((k) => k.k === 'stick') ?? s.k.find((k) => k.k === 'pow') ?? s.k[0] ?? { x: 16.5 * T, y: 4.5 * T };
      s.gt = (s.gt ?? 0) - 1;
      if (s.gt < 0) {
        s.gt = 10;
        s.gf = field(s.m, T, goal.x, goal.y);
      }
      const go = hyp(goal.x - h.x, goal.y - h.y) < 130 ? goal : (down(s.gf, T, h.x, h.y) ?? goal),
        foe = near(s.e, h.x, h.y, (e) => e.wake && sees(s.m, T, h, e));
      const I = thumb(
        s,
        foe && foe.d < 120 && s.two && s.e.filter((e) => e.wake && hyp(e.x - h.x, e.y - h.y) < 130).length > 1 ? null : go,
        s.e.filter((e) => e.wake),
        { see: s.two ? 44 : 26, ok: (e) => e.wake && sees(s.m, T, h, e), range: 170 },
      );
      if (!s.two && foe && foe.d < 130) {
        const q = foe.d || 1,
          u = (foe.e.x - h.x) / q,
          v = (foe.e.y - h.y) / q,
          away = foe.d < 46 || (s.run ?? 0) > 0;
        s.run = foe.d < 46 ? 0.8 : (s.run ?? 0) - 1 / 60;
        const w = away ? -0.95 : 0.21;
        I.mx = u * w + (away ? -v * 0.5 : 0);
        I.my = v * w + (away ? u * 0.5 : 0);
      }
      return I;
    },
    draw(s) {
      const h = s.h,
        c = this.eye(s);
      CAM.x = Math.round(c.x);
      CAM.y = Math.round(c.y);
      world();
      box(CAM.x, CAM.y, 320, 240, '#000');
      const X0 = fl(CAM.x / T),
        Y0 = fl(CAM.y / T);
      g.drawImage(this.map(s), CAM.x, CAM.y, 320, 240, CAM.x, CAM.y, 320, 240);
      g.drawImage(s.dec, CAM.x, CAM.y, 320, 240, CAM.x, CAM.y, 320, 240);
      if (s.key) {
        box(16.1 * T, 4 * T, 5, T, '#fff');
      }
      // coloured light, poured on corner by corner and blended between, as the first PlayStation did it
      g.imageSmoothingEnabled = true;
      g.globalCompositeOperation = 'multiply';
      g.drawImage(s.lit, 0, 0, MW * T + T / 4, MH * T + T / 4);
      g.globalCompositeOperation = 'overlay';
      g.globalAlpha = 0.6;
      g.drawImage(s.lit, 0, 0, MW * T + T / 4, MH * T + T / 4);
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'lighter';
      if (h.muz > 0) {
        const x = h.x + Math.cos(h.a) * 34,
          y = h.y + Math.sin(h.a) * 34,
          w = g.createRadialGradient(x, y, 0, x, y, 80);
        w.addColorStop(0, 'rgba(150,100,255,.75)');
        w.addColorStop(1, 'rgba(60,30,160,0)');
        g.fillStyle = w;
        g.fillRect(x - 80, y - 80, 160, 160);
      }
      g.globalCompositeOperation = 'source-over';
      g.imageSmoothingEnabled = false;
      for (let y = Y0; y < Y0 + 4; y++)
        for (let x = X0; x < X0 + 5; x++)
          if ((s.m[y]?.[x] ?? 1) === 2) {
            box(x * T + 20, y * T - 30, 48, T + 30, '#50080c');
            for (let i = 0; i < 6; i++) box(x * T + 22, y * T - 28 + i * 20, 44, 14, i % 2 ? '#a01820' : '#c02830');
            box(x * T + 36, y * T + 24, 16, 20, '#e0c030');
          }
      for (const k of s.k) {
        const y = k.y + Math.sin(s.t * 4) * 3;
        oval(k.x, k.y + 16, 15, 6, 'rgba(0,0,0,.5)');
        if (k.k === 'pow') {
          box(k.x - 14, y - 10, 28, 22, '#101820');
          box(k.x - 13, y - 9, 26, 8, '#60d0a8');
          box(k.x - 13, y - 1, 26, 12, '#288068');
          for (const o of [-8, -1, 6]) {
            box(k.x + o, y - 1, 4, 9, '#ffe080');
            box(k.x + o, y - 1, 1, 9, '#fff');
          }
        } else if (k.k === 'stick') {
          oval(k.x, y + 12, 15, 7, '#16161c');
          oval(k.x, y + 10, 15, 7, '#50525e');
          oval(k.x, y + 9, 8, 4, '#202228');
          line(k.x, y + 9, k.x + 3, y - 10, '#d0d4e0', 5);
          line(k.x - 1, y + 9, k.x + 2, y - 10, '#fff', 1);
          disc(k.x + 3, y - 14, 9, '#a01020');
          disc(k.x + 2, y - 15, 7, '#f03040');
          disc(k.x, y - 18, 2.5, '#ffd0d0');
        } else {
          disc(k.x - 7, y, 8, '#c01828');
          disc(k.x - 7, y, 4, '#400408');
          box(k.x, y - 2, 17, 5, '#f03040');
          box(k.x + 10, y + 2, 4, 6, '#c01828');
        }
        if (fl(s.t * 3) % 2)
          txt(k.k === 'stick' ? 'SECOND STICK' : k.k === 'pow' ? 'WIDE BORE' : 'KEY', k.x, y - 36, '#fff', { al: 'c', sh: '#000' });
      }
      for (const e of [...s.e, h].sort((a, b) => a.y - b.y)) {
        if (hyp(e.x - h.x, e.y - h.y) > 230) continue;
        oval(e.x + 5, e.y + 17, 18, 8, 'rgba(0,0,0,.45)');
        if (e === h) {
          if (blink(s)) continue;
          const gx = Math.cos(h.a),
            gy = Math.sin(h.a),
            gun = () => {
              for (const o of s.two ? [-9, 9] : [8]) {
                line(
                  h.x - gy * o + gx * 4,
                  h.y + 2 + gx * o * 0.6 + gy * 4,
                  h.x - gy * o + gx * 25,
                  h.y + 1 + gx * o * 0.6 + gy * 22,
                  '#181820',
                  8,
                );
                line(
                  h.x - gy * o + gx * 5,
                  h.y + 1 + gx * o * 0.6 + gy * 4,
                  h.x - gy * o + gx * 24,
                  h.y + gx * o * 0.6 + gy * 21,
                  '#90949c',
                  3,
                );
              }
            };
          if (gy < 0) gun();
          put(
            gel('hero', Math.abs(gx) > 0.7 ? 'c' : 'c', 44, { lv: 15, ol: '#101018' }),
            h.x,
            h.y - Math.abs(Math.sin(s.t * 11)) * (hyp(h.vx, h.vy) > 9 ? 3 : 0),
          );
          if (gy >= 0) gun();
          if (h.muz > 0) {
            disc(h.x + gx * 32, h.y + gy * 30, 8, '#ffd040');
            disc(h.x + gx * 32, h.y + gy * 30, 4, '#fff');
          }
        } else {
          const b = e.wake ? Math.abs(Math.sin(s.t * (e.wade ? 4 : 8) + e.ph)) * 4 : 0;
          put(e.j.c, e.x, e.y - b);
          if (solidAt(e.j, -5, 0)) {
            box(Math.round(e.x) - 9, Math.round(e.y - b) - 2, 6, 4, '#fff');
            box(Math.round(e.x) - 7, Math.round(e.y - b) - 1, 3, 3, '#a00');
          }
          if (solidAt(e.j, 6, 0)) {
            box(Math.round(e.x) + 3, Math.round(e.y - b) - 2, 6, 4, '#fff');
            box(Math.round(e.x) + 5, Math.round(e.y - b) - 1, 3, 3, '#a00');
          }
        }
      }
      chunks(s);
      for (const p of s.p) dot(p.x - p.r / 2, p.y - p.z * 0.4, p.r, p.r, p.c);
      for (const b of s.b) {
        g.globalCompositeOperation = 'lighter';
        oval(b.x, b.y, 11, 7, 'rgba(90,60,255,.5)');
        g.globalCompositeOperation = 'source-over';
        line(b.x - Math.cos(b.a) * 16, b.y - Math.sin(b.a) * 16, b.x, b.y, '#ffd040', 3);
        g.strokeStyle = '#e0c8ff';
        g.lineWidth = 2;
        g.beginPath();
        g.ellipse(b.x, b.y, 6, 4, 0, 0, TAU);
        g.stroke();
        disc(b.x, b.y, 2, '#fff');
      }
      for (const p of s.pop) txt(p.t, p.x, p.y, '#ffe080', { al: 'c', sh: '#000' });
      // the camera hangs at a slight tilt: the far rows are drawn narrower than the near ones
      {
        const t = once('t95', () => cv(320, 240)),
          q = C2(t);
        q.drawImage(g.canvas, 0, 0);
        CAM.x = CAM.y = 0;
        world();
        for (let y = 0; y < 240; y += 2) {
          const w = 320 / (1.0 + 0.16 * (y / 240));
          g.drawImage(t, (320 - w) / 2, y, w, 2, 0, y, 320, 2);
        }
      }
      box(16, 18, 60, 44, '#0a1014');
      g.strokeStyle = '#4a646c';
      g.lineWidth = 4;
      g.strokeRect(18, 20, 56, 40);
      g.strokeStyle = '#8aa8b0';
      g.lineWidth = 1;
      g.strokeRect(16.5, 18.5, 59, 43);
      for (const [x, y] of [
        [16, 18],
        [73, 18],
        [16, 59],
        [73, 59],
      ]) {
        disc(x + 1, y + 1, 5, '#30444c');
        disc(x + 1, y + 1, 2, '#90b0b8');
      }
      box(24, 26, 9, 9, '#d8d8d8');
      box(27, 27, 3, 7, '#e01010');
      box(25, 29, 7, 3, '#e01010');
      box(35, 27, 30, 5, '#500');
      box(35, 27, 30 - Math.min(26, s.lost * 6), 5, '#f01818');
      box(35, 27, 30, 1, 'rgba(255,255,255,.4)');
      box(27, 40, 3, 9, '#d09030');
      box(27, 38, 3, 3, '#ffd080');
      box(35, 40, 30, 5, '#001050');
      box(35, 40, 27, 5, '#2030f0');
      txt(s.score, 68, 50, '#fff', { al: 'r' });
      txt(!s.two ? 'ONE STICK' : !s.key ? 'FIND THE KEY' : 'GET OUT', 312, 14, '#fff', { al: 'r', sh: '#000' });
      if (s.say > 0) {
        const u = Math.min(1, (1.7 - s.say) * 6),
          z = u < 1 ? 6 : 5,
          C = ['#fff', '#fff', '#ffc0c0', '#ff4050', '#c01020'];
        box(0, 66, 320, 98, 'rgba(0,0,0,.62)');
        box(0, 66, 320, 2, '#ff4050');
        box(0, 162, 320, 2, '#ff4050');
        txt('SECOND', 160, 74, C, { al: 'c', s: z, sh: '#300008' });
        txt('STICK', 160, 120, C, { al: 'c', s: z, sh: '#300008' });
      }
    },
  });
}
