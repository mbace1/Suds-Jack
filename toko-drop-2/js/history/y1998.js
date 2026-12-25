// 1998, after Tapan Kaikki 3
import {
  TAU, R, rr, cv, tone, MINT, sfx, g, CAM, world, box, dot, disc, oval, line, put, txt, gel,
  jel, slit, mk, add, bits, lump, sweep, chunks, shot, spit, hurt, walk, aimOf, near, herd, thumb, carveMap, cell,
  sees, field, down, vn, blink, STOPS, clamp, hyp, fl, ri, pick, C2, once, touch, turn, walls,
} from './core.js?v=198';
{
  const T = 20,
    MW = 40,
    MH = 28,
    TOP = { lv: 9, di: 0.4, ol: '#08080c' };
  STOPS.push({
    year: 1998,
    name: 'KAIKKI IRTI',
    after: 'Tapan Kaikki 3',
    rule: 'YOU SEE WHERE YOU LOOK. KILLS BUY A GUN.',
    td: "The shop sells 2.0's CHEESE WIRE: one line, and everyone behind it is in two pieces.",
    view: [320, 240],
    wave: 'square',
    secs: 46,
    make() {
      const m = carveMap(MW, MH, [
        [1, 1, 12, 9],
        [14, 1, 11, 6],
        [26, 1, 13, 10],
        [1, 11, 8, 16],
        [10, 11, 15, 8],
        [10, 20, 15, 7],
        [26, 12, 13, 15],
        [13, 3, 1, 3],
        [25, 3, 1, 3],
        [4, 10, 3, 1],
        [9, 14, 1, 3],
        [18, 7, 3, 4],
        [16, 19, 3, 1],
        [25, 22, 1, 3],
        [31, 11, 3, 1],
        [9, 22, 1, 3],
      ]);
      for (const [x, y, w, h] of [
        [5, 4, 2, 1],
        [30, 5, 5, 1],
        [32, 6, 1, 2],
        [4, 17, 1, 4],
        [30, 17, 1, 5],
        [34, 20, 3, 1],
      ])
        for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) m[j][i] = 1;
      const s = mk(3 * T, 3 * T, {
        m,
        w: walls(m, T),
        cash: 0,
        wire: false,
        shop: { x: 17.5 * T, y: 15 * T },
        dec: cv(MW * T, MH * T),
        crates: [
          [11, 2],
          [24, 5],
          [27, 2],
          [38, 9],
          [2, 25],
          [23, 12],
          [23, 25],
          [27, 25],
          [38, 13],
        ],
      });
      const pt = (x, y, w, h, n) => {
        for (let i = 0; i < n; i++) {
          let X, Y;
          do {
            X = rr(x, x + w) * T;
            Y = rr(y, y + h) * T;
          } while (s.w(X, Y, 8));
          s.e.push({
            x: X,
            y: Y,
            r: 8.5,
            k: pick(['globbo', 'spittor', 'splitta', 'purp']),
            hp: 2,
            a: rr(0, TAU),
            cd: 1,
            hot: 0,
            turn: rr(1, 3),
            v: 48,
          });
        }
      };
      pt(8, 2, 4, 7, 4);
      pt(15, 2, 9, 4, 6);
      pt(27, 2, 11, 8, 9);
      pt(2, 13, 6, 12, 7);
      pt(11, 12, 5, 6, 4);
      pt(20, 12, 4, 6, 3);
      pt(11, 21, 13, 5, 9);
      pt(27, 13, 11, 13, 12);
      s.br = [
        [9.5, 3.5],
        [10.5, 7.5],
        [20.5, 2.5],
        [23.5, 4.5],
        [30.5, 8.5],
        [36.5, 3.5],
        [37.5, 8.5],
        [3.5, 14.5],
        [6.5, 22.5],
        [3.5, 24.5],
        [21.5, 12.5],
        [13.5, 24.5],
        [21.5, 22.5],
        [32.5, 18.5],
        [35.5, 15.5],
        [29.5, 24.5],
        [37.5, 22.5],
      ].map(([x, y]) => ({ x: x * T, y: y * T, r: 8, hp: 2 }));
      s.n = s.e.length;
      return s;
    },
    eye(s) {
      return { x: clamp(s.h.x - 160, 0, MW * T - 320), y: clamp(s.h.y - 120, 0, MH * T - 240) };
    },
    gore(s, x, y, c, n, r) {
      const q = C2(s.dec);
      for (let i = 0; i < n; i++) {
        q.fillStyle = tone(c, rr(0.3, 0.75));
        const z = ri(1, 4);
        q.fillRect((x + rr(-r, r) * R()) | 0, (y + rr(-r, r) * R()) | 0, z, z);
      }
    },
    step(s, dt, I) {
      const h = s.h;
      h.r = 7;
      walk(
        s,
        I,
        dt,
        88,
        null,
        (x, y, r) =>
          s.w(x, y, r) ||
          s.br.some((q) => (q.x - x) ** 2 + (q.y - y) ** 2 < 144 && (q.x - x) ** 2 + (q.y - y) ** 2 < (q.x - h.x) ** 2 + (q.y - h.y) ** 2),
      );
      if (hyp(I.ax, I.ay) > 0.1) h.a += clamp(turn(h.a, aimOf(I)), -10 * dt, 10 * dt);
      if (I.fire && h.cd <= 0) {
        if (s.wire) {
          h.cd = 0.34;
          shot(s, h.x + Math.cos(h.a) * 10, h.y + Math.sin(h.a) * 10, h.a, 300, { wire: 1, l: 0.62, r: 15, hit: new Set() });
          sfx(1400, 500, 0.12, 0.05, 'sine');
        } else {
          h.cd = 0.17;
          shot(s, h.x + Math.cos(h.a) * 10, h.y + Math.sin(h.a) * 10, h.a + rr(-0.05, 0.05), 330, { l: 0.7 });
          sfx(320, 60, 0.09, 0.06);
          h.muz = 0.05;
        }
        for (const e of s.e) if (hyp(e.x - h.x, e.y - h.y) < 130) e.hot = Math.max(e.hot, 2.5);
      }
      h.muz = (h.muz ?? 0) - dt;
      s.ft = (s.ft ?? 0) - dt;
      if (s.ft < 0) {
        s.ft = 0.3;
        s.f = field(s.m, T, h.x, h.y);
      }
      for (const e of s.e) {
        const see = sees(s.m, T, e, h),
          d = hyp(h.x - e.x, h.y - e.y);
        if (see && d < 170 && (Math.abs(turn(e.a, Math.atan2(h.y - e.y, h.x - e.x))) < 0.9 || d < 45)) e.hot = 3;
        e.hot -= dt;
        e.cd -= dt;
        if (e.hot > 0) {
          const t = see ? h : (down(s.f, T, e.x, e.y) ?? h);
          if (!see || d > 78) herd(s, e, t.x, t.y, e.v, dt, 15, s.w);
          const a = Math.atan2(t.y - e.y, t.x - e.x);
          e.a = a;
          if (see && e.cd < 0 && d < 165) {
            e.cd = rr(1, 1.9);
            spit(s, e.x + Math.cos(a) * 9, e.y + Math.sin(a) * 9, a + rr(-0.08, 0.08), 128, { l: 2 });
            sfx(260, 90, 0.08, 0.03);
          }
        } else {
          e.turn -= dt;
          if (e.turn < 0) {
            e.turn = rr(1, 2.6);
            e.a += rr(-1.6, 1.6);
          }
        }
        if (touch(e, h, -4)) hurt(s);
      }
      const C = { globbo: '#20c0b0', spittor: '#e04838', splitta: '#50c020', purp: '#a040e0' },
        die = (e, a) => {
          e.dead = true;
          s.cash += 100;
          add(s, 100, e.x, e.y, '+100');
          this.gore(s, e.x, e.y, C[e.k], 46, 24);
          bits(s, e.x, e.y, [C[e.k], tone(C[e.k], 0.5)], 14, 110, { r: 3 });
          for (const w of slit(jel(gel(e.k, 't', 21, TOP), 1), a))
            lump(s, w, e.x, e.y, -Math.sin(a) * 50, Math.cos(a) * 50, { up: 20, l: 1.4 });
          const w = jel(gel(e.k, 't', 21, TOP), 1);
          slit(w, a);
          lump(s, { c: w.c }, e.x, e.y, Math.sin(a) * 50, -Math.cos(a) * 50, { up: 20, l: 1.4 });
          sfx(130, 40, 0.18, 0.07);
        };
      const blow = (q) => {
        if (q.dead) return;
        q.dead = true;
        s.boom = [...(s.boom ?? []), { x: q.x, y: q.y, t: 0 }];
        s.shake = 7;
        sfx(80, 22, 0.6, 0.15, 'sawtooth');
        bits(s, q.x, q.y, ['#ff9020', '#ffe080', '#802000', '#404048'], 30, 190, { r: 4 });
        const w = C2(s.dec);
        for (let i = 0; i < 90; i++) {
          const a = rr(0, TAU),
            d = rr(0, 34) * Math.sqrt(R());
          w.fillStyle = `rgba(8,6,4,${rr(0.2, 0.6)})`;
          w.fillRect((q.x + Math.cos(a) * d) | 0, (q.y + Math.sin(a) * d) | 0, ri(2, 6), ri(2, 6));
        }
        for (const e of s.e) if (!e.dead && hyp(e.x - q.x, e.y - q.y) < 58) die(e, Math.atan2(e.y - q.y, e.x - q.x));
        for (const o of s.br) if (hyp(o.x - q.x, o.y - q.y) < 52) blow(o);
        if (hyp(h.x - q.x, h.y - q.y) < 36) hurt(s);
      };
      for (const o of s.boom ?? []) o.t += dt * 1.9;
      s.boom = (s.boom ?? []).filter((o) => o.t < 1);
      for (const b of s.b) {
        for (const q of s.br)
          if (!q.dead && !b.dead && touch(b, q, b.wire ? 4 : 1)) {
            if (!b.wire) b.dead = true;
            q.hp -= b.wire ? 2 : 1;
            if (q.hp <= 0) blow(q);
            else bits(s, b.x, b.y, '#ffb060', 4, 70);
          }
        if (b.dead) continue;
        if (cell(s.m, T, b.x, b.y) === 1) {
          b.dead = true;
          bits(s, b.x, b.y, '#ffe0a0', 3, 60);
          continue;
        }
        for (const e of s.e)
          if (!e.dead && !b.dead) {
            if (b.wire) {
              const dx = e.x - b.x,
                dy = e.y - b.y,
                al = dx * Math.cos(b.a) + dy * Math.sin(b.a),
                ac = -dx * Math.sin(b.a) + dy * Math.cos(b.a);
              if (Math.abs(al) < 9 && Math.abs(ac) < 21) die(e, b.a + Math.PI / 2);
            } else if (touch(b, e, 1)) {
              b.dead = true;
              e.hot = 4;
              this.gore(s, e.x, e.y, C[e.k], 8, 12);
              if (--e.hp <= 0) die(e, b.a);
            }
          }
      }
      for (const q of s.eb)
        if (cell(s.m, T, q.x, q.y) === 1 || s.br.some((o) => !o.dead && touch(o, q))) q.dead = true;
        else if (touch(q, h, -2)) {
          q.dead = true;
          hurt(s);
        }
      if (!s.wire && s.cash >= 300 && hyp(h.x - s.shop.x, h.y - s.shop.y) < 24) {
        s.wire = true;
        s.cash -= 300;
        add(s, 0, h.x, h.y + 26, 'CHEESE WIRE');
        sfx(500, 1600, 0.4, 0.1);
      }
      s.br = s.br.filter((q) => !q.dead);
      sweep(s);
      if (!s.e.length) {
        s.end = (s.end ?? 1.2) - dt;
        if (s.end < 0) s.over = true;
      }
    },
    bot(s) {
      const h = s.h,
        foe = near(s.e, h.x, h.y, (e) => sees(s.m, T, h, e));
      s.gt = (s.gt ?? 0) - 1;
      if (s.gt < 0) {
        s.gt = 14;
        const shop = s.cash >= 300 && !s.wire;
        if (shop) s.goal = s.shop;
        else {
          const d = field(s.m, T, h.x, h.y);
          s.goal = [...s.e].sort((a, b) => (d[fl(a.y / T)]?.[fl(a.x / T)] ?? 999) - (d[fl(b.y / T)]?.[fl(b.x / T)] ?? 999))[0] ?? h;
        }
        s.gf = field(s.m, T, s.goal.x, s.goal.y);
      }
      const n = down(s.gf, T, h.x, h.y) ?? s.goal,
        hold = foe && foe.d < 105 && !(s.cash >= 300 && !s.wire);
      const I = thumb(s, hold ? { x: h.x + Math.cos(s.t * 1.7) * 20, y: h.y + Math.sin(s.t * 1.7) * 20 } : n, [...s.eb, ...s.e], {
        see: 32,
        ok: (e) => sees(s.m, T, h, e),
        range: s.wire ? 150 : 160,
      });
      if (!foe) {
        I.ax = n.x - h.x;
        I.ay = n.y - h.y;
      }
      I.fire = I.fire && Math.abs(turn(h.a, aimOf(I))) < 0.35;
      return I;
    },
    draw(s) {
      const h = s.h,
        c = this.eye(s);
      CAM.x = Math.round(c.x);
      CAM.y = Math.round(c.y);
      world();
      const map = once('m98', () => {
        const c = cv(MW * T, MH * T),
          q = C2(c),
          b = (x, y, w, h, c) => {
            q.fillStyle = c;
            q.fillRect(x, y, w, h);
          };
        const kind = (x, y) => (x < 13 && y < 10 ? 0 : x > 25 && y < 11 ? 2 : x > 25 ? 1 : y > 19 && x > 9 ? 0 : x < 9 ? 3 : 1);
        for (let y = 0; y < MH; y++)
          for (let x = 0; x < MW; x++) {
            const X = x * T,
              Y = y * T,
              k = kind(x, y);
            if (s.m[y][x] === 1) continue;
            if (k === 0) {
              b(X, Y, T, T, '#1a1a30');
              for (let j = 0; j < 4; j++)
                for (let i = 0; i < 2; i++) {
                  const v = (i + j + x + y) % 2;
                  b(X + i * 10 + 1, Y + j * 5 + 1, v ? 8 : 3, 3, '#3c3c70');
                  b(X + i * 10 + 1, Y + j * 5 + 1, v ? 8 : 3, 1, '#5a5a98');
                  if (!v) b(X + i * 10 + 6, Y + j * 5, 3, 5, '#4a4a84');
                }
            } else if (k === 1) {
              b(X, Y, T, T, '#101014');
              for (let i = 0; i < 5; i++) {
                b(X + i * 4, Y, 2, T, '#50505a');
                b(X, Y + i * 4, T, 1, '#6a6a76');
              }
            } else if (k === 2) {
              b(X, Y, T, T, '#7a4820');
              for (let j = 0; j < 4; j++) {
                b(X, Y + j * 5, T, 1, '#241204');
                b(X + ((x * 7 + j * 11) % T), Y + j * 5, 1, 5, '#241204');
                b(X, Y + j * 5 + 1, T, 1, '#a86c34');
              }
            } else {
              b(X, Y, T, T, '#565c66');
              b(X, Y, T, 1, '#7c8492');
              b(X, Y, 1, T, '#7c8492');
              if ((x * 3 + y * 7) % 11 === 0) {
                b(X + 4, Y + 4, 12, 12, '#30343c');
                for (let i = 0; i < 4; i++) b(X + 5, Y + 5 + i * 3, 10, 1, '#8c94a2');
              }
              b(X + T - 1, Y, 1, T, '#1a1c20');
              b(X, Y + T - 1, T, 1, '#1a1c20');
            }
          }
        for (const [x, y, w] of [
          [18, 7, 3],
          [4, 10, 3],
          [31, 11, 3],
        ])
          for (let i = 0; i < w * T; i++)
            for (let j = 0; j < T; j++)
              if ((i + j) % 20 < 10) {
                q.fillStyle = (i + j) % 20 < 9 ? '#d8d000' : '#7a7400';
                q.fillRect(x * T + i, y * T + j, 1, 1);
              }
        for (let y = 0; y < MH; y++)
          for (let x = 0; x < MW; x++)
            if (s.m[y][x] === 1) {
              const X = x * T,
                Y = y * T,
                o = (a, b) => (s.m[b]?.[a] ?? 1) === 1,
                n = [vn(x, y) * 10, 0][0];
              for (let j = 0; j < 4; j++) {
                b(X, Y + j * 5, T, 5, '#3c2420');
                for (let i = -1; i < 2; i++) {
                  const u = i * 10 + (j % 2) * 5,
                    a = Math.max(0, u),
                    z = Math.min(T, u + 9) - a;
                  if (z > 0) {
                    const k = tone('#a8604c', 0.72 + ((x * 7 + y * 11 + i * 5 + j * 3) % 7) * 0.06);
                    b(X + a, Y + j * 5, z, 4, k);
                    b(X + a, Y + j * 5, z, 1, tone(k, 1.25));
                  }
                }
              }
              if (!o(x, y - 1)) {
                b(X, Y, T, 4, '#d8c0b0');
                b(X, Y + 4, T, 1, '#301814');
              }
              if (!o(x - 1, y)) b(X, Y, 3, T, '#c0a698');
              if (!o(x, y + 1)) {
                b(X, Y + T - 4, T, 4, '#20100e');
              }
              if (!o(x + 1, y)) b(X + T - 3, Y, 3, T, '#30181a');
            } else {
              if (s.m[y - 1]?.[x] === 1) {
                q.fillStyle = 'rgba(0,0,0,.45)';
                q.fillRect(x * T, y * T, T, 5);
              }
              if (s.m[y]?.[x - 1] === 1) {
                q.fillStyle = 'rgba(0,0,0,.35)';
                q.fillRect(x * T, y * T, 4, T);
              }
            }
        for (const [x, y] of s.crates) {
          const X = x * T,
            Y = y * T;
          b(X, Y, T, T, '#3a1c08');
          b(X + 1, Y + 1, 18, 18, '#8a4c1c');
          b(X + 1, Y + 9, 18, 2, '#4a2408');
          b(X + 9, Y + 1, 2, 18, '#4a2408');
          b(X + 2, Y + 2, 7, 1, '#c07830');
          b(X + 3, Y + 4, 4, 3, '#d03020');
          b(X + 13, Y + 4, 4, 3, '#c0c0c0');
        }
        const [X, Y] = [16 * T, 13 * T];
        b(X - 2, Y, 64, 16, '#40200c');
        b(X, Y + 1, 60, 11, '#a8682c');
        b(X, Y + 1, 60, 2, '#e0a050');
        b(X + 6, Y + 5, 14, 3, '#d0d0d8');
        b(X + 26, Y + 4, 10, 5, '#404048');
        b(X + 42, Y + 5, 12, 2, '#6ff5d0');
        return c;
      });
      g.drawImage(map, 0, 0);
      g.drawImage(s.dec, 0, 0);
      txt('SHOP', s.shop.x, 12.4 * T, fl(s.t * 3) % 2 && s.cash >= 300 && !s.wire ? '#ffff40' : '#fff', { al: 'c', sh: '#000' });
      txt(s.wire ? 'SOLD' : 'WIRE 300', s.shop.x, 14.1 * T, '#ffe080', { al: 'c', sh: '#000' });
      const man = (e, k, hero) => {
        const x = Math.round(e.x),
          y = Math.round(e.y),
          a = e.a;
        for (const o of [-4, 4])
          for (let i = 4; i < 9; i++)
            dot(x + Math.cos(a) * i - Math.sin(a) * o, y + Math.sin(a) * i + Math.cos(a) * o, 3, 3, hero ? '#e8e8f0' : '#c89058');
        for (let i = 7; i < 15; i++) dot(x + Math.cos(a) * i, y + Math.sin(a) * i, 2, 2, '#8a8a92');
        put(gel(k, 't', 21, TOP), x, y, { a: a - Math.PI / 2 });
      };
      for (const q of s.br) {
        const x = Math.round(q.x),
          y = Math.round(q.y);
        oval(x + 2, y + 3, 9, 9, 'rgba(0,0,0,.5)');
        disc(x, y, 9, '#1c0806');
        disc(x, y, 8, '#c03020');
        disc(x - 1, y - 1, 6.4, '#e85838');
        disc(x, y, 5, '#a02818');
        box(x - 4, y - 1, 8, 3, '#ffd040');
        box(x + 3, y - 5, 2, 2, '#200');
      }
      chunks(s);
      for (const e of s.e) if (hyp(e.x - h.x, e.y - h.y) < 230) man(e, e.k);
      if (!blink(s)) {
        man(h, 'hero', true);
        if (h.muz > 0) disc(h.x + Math.cos(h.a) * 17, h.y + Math.sin(h.a) * 17, 4, '#ffe080');
      }
      for (const o of s.boom ?? [])
        for (let i = 0; i < 12; i++) {
          const a = i * 2.4,
            d = 40 * Math.min(1, o.t * 2.2) * (((i * 7) % 5) / 5 + 0.15),
            z = 17 * (1 - o.t) * (0.7 + (i % 3) * 0.25);
          disc(
            Math.round(o.x + Math.cos(a) * d),
            Math.round(o.y + Math.sin(a) * d - o.t * 8),
            z,
            o.t > 0.55 ? '#48302a' : i % 3 === 0 ? '#fff0a0' : i % 3 === 1 ? '#ffa020' : '#e84810',
          );
        }
      for (const p of s.p) dot(p.x, p.y, p.r, p.r, p.c);
      for (const b of s.b)
        if (b.wire) {
          const u = Math.sin(b.a) * 17,
            v = Math.cos(b.a) * 17;
          line(b.x - u, b.y + v, b.x + u, b.y - v, '#e8fff8', 1);
          disc(b.x - u, b.y + v, 2, MINT);
          disc(b.x + u, b.y - v, 2, MINT);
          g.globalAlpha = 0.35;
          line(b.x - u - Math.cos(b.a) * 6, b.y + v - Math.sin(b.a) * 6, b.x + u - Math.cos(b.a) * 6, b.y - v - Math.sin(b.a) * 6, MINT, 1);
          g.globalAlpha = 1;
        } else dot(b.x - 1, b.y - 1, 2, 2, '#fff080');
      for (const q of s.eb) dot(q.x - 1, q.y - 1, 3, 3, '#ff9040');
      const D = once('d98', () => cv(320, 240)),
        q = C2(D);
      q.setTransform(1, 0, 0, 1, 0, 0);
      q.globalCompositeOperation = 'source-over';
      q.clearRect(0, 0, 320, 240);
      q.fillStyle = 'rgba(0,0,6,.42)';
      q.fillRect(0, 0, 320, 240);
      q.globalCompositeOperation = 'destination-out';
      q.translate(-CAM.x, -CAM.y);
      const rg = (x, y, r, a) => {
        const w = q.createRadialGradient(x, y, 0, x, y, r);
        w.addColorStop(0, `rgba(0,0,0,${a})`);
        w.addColorStop(0.6, `rgba(0,0,0,${a * 0.6})`);
        w.addColorStop(1, 'rgba(0,0,0,0)');
        q.fillStyle = w;
      };
      rg(h.x, h.y, 60, 0.95);
      q.beginPath();
      q.arc(h.x, h.y, 60, 0, TAU);
      q.fill();
      rg(h.x, h.y, 210, 1);
      q.beginPath();
      q.moveTo(h.x, h.y);
      for (let i = -14; i <= 14; i++) {
        const a = h.a + i * 0.045;
        let r = 8;
        while (r < 210 && cell(s.m, T, h.x + Math.cos(a) * r, h.y + Math.sin(a) * r) !== 1) r += 6;
        q.lineTo(h.x + Math.cos(a) * (r + 12), h.y + Math.sin(a) * (r + 12));
      }
      q.fill();
      for (const [x, y] of [
        [7, 6],
        [19, 3],
        [32, 3],
        [5, 14],
        [17.5, 13],
        [17, 23],
        [32, 14],
        [36, 24],
        [5, 24],
      ]) {
        rg(x * T, y * T, 62, 0.7);
        q.beginPath();
        q.arc(x * T, y * T, 62, 0, TAU);
        q.fill();
      }
      g.drawImage(D, CAM.x, CAM.y);
      g.globalCompositeOperation = 'lighter';
      for (const [x, y, c] of [
        [7, 6, '90,120,255'],
        [19, 3, '255,170,70'],
        [32, 3, '255,170,70'],
        [5, 14, '110,255,150'],
        [17.5, 13, '255,190,90'],
        [17, 23, '90,120,255'],
        [32, 14, '255,90,70'],
        [36, 24, '255,170,70'],
        [5, 24, '110,255,150'],
      ]) {
        const X = x * T,
          Y = y * T;
        if (hyp(X - h.x, Y - h.y) > 280) continue;
        const w = g.createRadialGradient(X, Y, 0, X, Y, 78);
        w.addColorStop(0, `rgba(${c},.34)`);
        w.addColorStop(1, `rgba(${c},0)`);
        g.fillStyle = w;
        g.fillRect(X - 78, Y - 78, 156, 156);
      }
      g.globalCompositeOperation = 'source-over';
      for (const p of s.pop) txt(p.t, p.x, p.y - 8, '#ffff60', { al: 'c', sh: '#000' });
      CAM.x = CAM.y = 0;
      world();
      txt(s.wire ? 'cheese wire'.toUpperCase() : 'PISTOL', 4, 222, '#fff', { sh: '#000' });
      for (let i = 0; i < 44; i++) box(4 + i, 232, 1, 3, i < 44 - s.lost * 8 ? `rgb(${220 - i * 4},${60 + i * 4},60)` : '#300');
      txt(`${s.cash} MK`, 316, 222, '#ffff60', { al: 'r', sh: '#000' });
      txt(`${s.n - s.e.length}/${s.n}`, 316, 231, '#fff', { al: 'r', sh: '#000' });
      txt(`0:${String(fl(s.t)).padStart(2, '0')}`, 160, 4, '#fff', { al: 'c', sh: '#000' });
    },
  });
}
