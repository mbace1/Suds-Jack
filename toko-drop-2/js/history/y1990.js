// 1990, after Smash TV
import {
  TAU, R, rr, cv, tone, sfx, g, box, dot, disc, oval, line, put, txt, gel, jel, solidAt, slit,
  mk, add, bits, lump, sweep, chunks, shot, spit, hurt, walk, aimOf, near, herd, carve, thumb, noise, vn, blink,
  STOPS, big, rend, shatter, clamp, hyp, fl, ri, C2, once, touch,
} from './core.js?v=199';
{
  const G90 = { lv: 6, di: 0.6, ol: '#06120a' },
    D = [
      [202, 62],
      [384, 145],
      [202, 242],
      [26, 145],
    ];
  STOPS.push({
    year: 1990,
    name: 'FOUR DOORS',
    after: 'Smash TV',
    rule: 'WATCH THE DOORS. GRAB THE LOOT.',
    td: 'The last guest is a 2.0 giant, carved in chunks and cut in two at the waist.',
    view: [410, 256],
    wave: 'sawtooth',
    secs: 46,
    box: [27, 64, 383, 241],
    make() {
      const s = mk(202, 145, {
        gun: 0,
        next: 1.5,
        q: [
          [0.4, [3], 16],
          [2.6, [1], 18],
          [5.4, [0, 2], 26],
          [8.6, [1, 3], 30],
          [12, [0, 1, 2, 3], 34],
          [16, [3, 1], 18],
        ],
        flash: [0, 0, 0, 0],
      });
      s.h.r = 7;
      s.dec = cv(410, 256);
      return s;
    },
    stain(s, x, y, c, r) {
      const q = C2(s.dec);
      for (let i = 0; i < 9; i++) {
        q.fillStyle = tone(c, rr(0.35, 0.7));
        q.fillRect((x + rr(-r, r)) | 0, (y + rr(-r, r) * 0.6) | 0, ri(1, 4), ri(1, 3));
      }
    },
    step(s, dt, I) {
      const h = s.h;
      walk(s, I, dt, 98, this.box);
      h.a = hyp(I.ax, I.ay) > 0.1 ? aimOf(I) : h.a;
      s.gun -= dt;
      if (I.fire && h.cd <= 0) {
        h.cd = 0.08;
        for (const k of s.gun > 0 ? [-0.24, -0.12, 0, 0.12, 0.24] : [0])
          shot(s, h.x + Math.cos(h.a) * 9, h.y - 2 + Math.sin(h.a) * 9, h.a + k, 290, { r: 3 });
        sfx(260, 90, 0.06, 0.03);
      }
      for (const w of s.q)
        if (s.t > w[0] && w[2] > 0) {
          for (const d of w[1]) s.flash[d] = 0.8;
          w[3] = (w[3] ?? 0.5) - dt;
          if (w[3] < 0) {
            w[3] = 0.42;
            for (const d of w[1])
              for (let i = 0; i < Math.min(4, w[2]); i++) {
                const [x, y] = D[d],
                  v = d % 2;
                s.e.push({
                  x: x + (v ? 0 : ((i % 4) - 1.5) * 10),
                  y: y + (v ? ((i % 4) - 1.5) * 10 : 0),
                  r: 7,
                  hp: 1,
                  v: rr(34, 44),
                  ph: rr(0, 6),
                  k: 'g',
                });
              }
            w[2] -= Math.min(4, w[2]);
          }
        }
      s.flash = s.flash.map((v) => v - dt);
      if (s.t > 16 && !s.boss) {
        s.boss = big('curbking', 'c', 104, { lv: 7, di: 0.6, ol: '#1c1404' }, { x: 202, y: 40, k: 'b', depth: 3, cd: 2 });
        s.e.push(s.boss);
        s.shake = 6;
        sfx(60, 30, 1, 0.15);
      }
      s.next -= dt;
      if (s.next < 0 && s.k.length < 6) {
        s.next = 1.1;
        const k = R() < 0.16 && s.gun < 0 ? 4 : ri(0, 3);
        s.k.push({ x: rr(50, 360), y: rr(90, 225), r: 8, k, l: 6 });
      }
      for (const e of s.e) {
        if (e.k === 'b') {
          e.cd -= dt;
          e.wob = (e.wob ?? 0) + dt;
          const d = hyp(h.x - e.x, h.y - e.y) || 1,
            v = e.half ? 24 : 16;
          e.x += ((h.x - e.x) / d) * v * dt;
          e.y += ((h.y - e.y) / d) * v * dt;
          e.x = clamp(e.x, 60, 350);
          e.y = clamp(e.y, 70, 215);
          if (e.cd < 0) {
            e.cd = e.half ? 1.6 : 2.1;
            const n = e.half ? 7 : 12,
              o = rr(0, 1);
            for (let i = 0; i < n; i++) spit(s, e.x, e.y, ((i + o) / n) * TAU, 62, { r: 4 });
            sfx(140, 70, 0.2, 0.06);
          }
          if (Math.abs(e.x - h.x) < e.j.w * 0.36 && Math.abs(e.y - h.y) < e.j.h * 0.3 && solidAt(e.j, h.x - e.x, h.y - e.y)) hurt(s);
          continue;
        }
        herd(s, e, h.x, h.y, e.v, dt, 12);
        if (touch(e, h, -4)) hurt(s);
      }
      for (const b of s.b) {
        if (b.x < 24 || b.x > 386 || b.y < 58 || b.y > 244) {
          b.dead = true;
          continue;
        }
        for (const e of s.e)
          if (!b.dead && !e.dead) {
            if (e.k === 'b') {
              if (hyp(b.x - e.x, b.y - e.y) > e.j.w * 0.6) continue;
              const n = carve(s, e, b, 5.4, { up: 110, v: 1.6 });
              if (!n) continue;
              b.dead = true;
              add(s, 100);
              this.stain(s, b.x, b.y + 12, '#c8d040', 14);
              bits(s, b.x, b.y, ['#e8f060', '#a8b030', '#ffffff'], 4, 130, { a: b.a + 3.14, w: 1.2 });
              sfx(120, 70, 0.04, 0.05);
              const f = e.j.n / e.j.n0;
              if (!e.half && f < 0.74) {
                const w = rend(s, e, rr(-0.2, 0.2));
                if (w) {
                  w.y -= 12;
                  w.x += 26;
                  e.y += 10;
                  e.x -= 20;
                  w.cd = 1;
                  s.e.push(w);
                  s.shake = 9;
                  add(s, 5000, e.x, e.y - 30);
                }
              } else if (e.half && f < 0.5) {
                e.dead = true;
                shatter(s, e, { n: 5, up: 150, v: 2.2 });
                s.shake = 10;
                add(s, 25000, e.x, e.y);
                bits(s, e.x, e.y, ['#e8f060', '#a8b030', '#fff'], 60, 220, { r: 4 });
                sfx(70, 25, 1, 0.18);
                if (!s.e.some((o) => o.k === 'b' && !o.dead)) s.end = 2.2;
              }
            } else if (touch(b, e, 1)) {
              b.dead = e.dead = true;
              add(s, 200);
              const c = e.v > 41 ? '#e07028' : '#3cc048';
              bits(s, e.x, e.y, [c, tone(c, 0.6), '#c02020'], 12, 130, { r: 3 });
              this.stain(s, e.x, e.y + 5, c, 8);
              for (const w of slit(jel(gel('splitta', 'c', 16, G90), 1), b.a))
                lump(s, w, e.x, e.y, b.vx * 0.3, b.vy * 0.3, { up: 90, l: 0.8 });
              sfx(150, 40, 0.14, 0.05);
            }
          }
      }
      for (const q of s.eb) {
        if (q.x < 24 || q.x > 386 || q.y < 60 || q.y > 244) q.dead = true;
        else if (touch(q, h, -2)) {
          q.dead = true;
          hurt(s);
        }
      }
      for (const k of s.k) {
        k.l -= dt;
        if (k.l < 0) k.dead = true;
        else if (touch(k, h, 3)) {
          k.dead = true;
          if (k.k === 4) {
            s.gun = 7;
            add(s, 0, k.x, k.y - 10, '5-WAY');
          } else add(s, [1000, 2500, 5000, 500][k.k], k.x, k.y - 10);
          sfx(700, 1500, 0.15, 0.06);
        }
      }
      sweep(s);
      if (s.end) {
        s.end -= dt;
        if (s.end < 0) s.over = true;
      }
    },
    bot(s) {
      const h = s.h,
        k = near(s.k, h.x, h.y, (k) => !s.e.some((e) => hyp(e.x - k.x, e.y - k.y) < (e.big ? 60 : 22))),
        B = s.e.find((e) => e.big);
      return thumb(
        s,
        k?.e ?? (B ? { x: B.x > 202 ? 70 : 335, y: B.y > 150 ? 90 : 215 } : { x: 202, y: 145 }),
        [...s.e.map((e) => (e.big ? { x: e.x, y: e.y, r: e.j.w * 0.42 } : e)), ...s.eb],
        { box: this.box, see: 44, ok: (e) => !e.big || !s.e.some((o) => !o.big && hyp(o.x - h.x, o.y - h.y) < 70) },
      );
    },
    draw(s) {
      const h = s.h;
      const room = once('r90', () => {
        const c = cv(410, 256),
          q = C2(c),
          b = (x, y, w, h, c) => {
            q.fillStyle = c;
            q.fillRect(x, y, w, h);
          };
        b(0, 0, 410, 256, '#c8c8d0');
        b(3, 3, 404, 250, '#e8e8f0');
        b(14, 8, 382, 240, '#222');
        const f = noise(362, 186, (x, y) => {
          const v = 48 + vn(x * 0.35, y * 0.35) * 8 + (vn(x * 0.06, y * 0.06) > 0.7 ? -9 : 0);
          return [v, v, v + 1];
        });
        q.drawImage(f, 24, 58);
        const steps = (x, y, w, h, v) => {
          b(x, y, w, h, '#2c2c30');
          for (let i = 0; i < (v ? h : w); i += 4) {
            if (v) {
              b(x + 4, y + i, w - 8, 2, '#4c4c50');
              b(x + 4, y + i + 2, w - 8, 1, '#1c1c20');
            } else {
              b(x + i, y + 4, 2, h - 8, '#4c4c50');
              b(x + i + 2, y + 4, 1, h - 8, '#1c1c20');
            }
          }
          if (v) {
            b(x, y, 3, h, '#5c5c62');
            b(x + w - 3, y, 3, h, '#1a1a1c');
          } else {
            b(x, y, w, 3, '#5c5c62');
            b(x, y + h - 3, w, 3, '#1a1a1c');
          }
        };
        steps(184, 30, 36, 86, 1);
        steps(184, 174, 36, 74, 1);
        steps(24, 128, 120, 34, 0);
        steps(262, 128, 124, 34, 0);
        for (const [x, y, w, h] of [
          [186, 118, 32, 2],
          [186, 171, 32, 2],
          [147, 130, 2, 30],
          [256, 130, 2, 30],
        ])
          b(x, y, w, h, '#a01818');
        q.fillStyle = '#3e3e42';
        q.beginPath();
        for (let i = 0; i < 8; i++) q.lineTo(202 + Math.cos(((i + 0.5) * TAU) / 8) * 33, 145 + Math.sin(((i + 0.5) * TAU) / 8) * 31);
        q.fill();
        q.strokeStyle = '#66666c';
        q.stroke();
        q.fillStyle = '#9c1c1c';
        for (let i = 0; i < 4; i++) {
          const a = (i * TAU) / 4;
          q.beginPath();
          for (const [r, o] of [
            [25, 0],
            [14, 0.6],
            [14, -0.6],
          ])
            q.lineTo(202 + Math.cos(a + o) * r, 145 + Math.sin(a + o) * r);
          q.fill();
        }
        for (const [x, y] of [
          [92, 100],
          [290, 100],
          [96, 198],
          [288, 198],
        ])
          for (let i = 0; i < 5; i++) {
            b(x + i * 3, y, 1, 12, '#111');
            b(x + i * 3 + 1, y, 1, 12, '#66666a');
          }
        for (const [x, y] of [
          [140, 90],
          [310, 215],
          [250, 210],
          [70, 220],
        ])
          for (let i = 0; i < 16; i++) b(x + rr(-9, 9), y + rr(-6, 6), ri(2, 7), 1, '#262628');
        b(14, 8, 382, 50, '#55565c');
        for (let x = 14; x < 396; x += 24) {
          b(x, 10, 22, 14, x % 48 ? '#6a6b72' : '#5e5f66');
          b(x, 24, 22, 2, '#2c2d32');
          b(x + 3, 30, 16, 9, '#3c3d44');
          b(x + 3, 30, 16, 2, '#8a8b94');
          b(x + 6, 42, 10, 10, '#28292e');
        }
        b(14, 56, 382, 3, '#d0d0d8');
        b(14, 59, 382, 2, '#18181c');
        b(162, 4, 80, 50, '#3a3b42');
        b(166, 8, 72, 42, '#7c7d88');
        b(170, 12, 64, 36, '#26272e');
        q.fillStyle = '#b01c1c';
        q.beginPath();
        q.moveTo(184, 14);
        q.lineTo(220, 14);
        q.lineTo(202, 26);
        q.fill();
        q.strokeStyle = '#3050b0';
        q.lineWidth = 3;
        q.beginPath();
        q.moveTo(174, 20);
        q.lineTo(202, 40);
        q.lineTo(230, 20);
        q.stroke();
        for (const x of [14, 388])
          for (let y = 60; y < 246; y += 22) {
            b(x, y, 8, 20, '#8a8b94');
            b(x + 2, y + 2, 4, 16, '#4a4b52');
          }
        b(154, 246, 96, 6, '#a0a0aa');
        for (const x of [16, 346]) {
          b(x, 6, 46, 44, '#8a8b94');
          b(x + 3, 9, 40, 38, '#3c3d44');
          b(x + 8, 24, 30, 20, '#000');
        }
        b(30, 48, 104, 30, '#77787f');
        b(33, 51, 98, 24, '#26272c');
        b(36, 53, 92, 13, '#000');
        b(266, 48, 104, 30, '#77787f');
        b(269, 51, 98, 24, '#000');
        return c;
      });
      g.drawImage(room, 0, 0);
      g.drawImage(s.dec, 0, 0);
      D.forEach(([x, y], i) => {
        if (s.flash[i] > 0 && fl(s.t * 9) % 2) {
          g.fillStyle = '#ff3030';
          if (i % 2) g.fillRect(i === 1 ? 386 : 21, y - 18, 3, 36);
          else g.fillRect(x - 18, i ? 243 : 57, 36, 3);
        }
      });
      const ink = '#0c0c0c';
      for (const k of s.k)
        if (k.l > 1.5 || fl(k.l * 10) % 2) {
          const x = k.x,
            y = k.y;
          box(x - 8, y - 7, 18, 18, '#101010');
          box(x - 9, y - 8, 17, 17, '#d0d0d8');
          box(x - 7, y - 6, 13, 13, k.k === 4 ? '#1840a0' : '#0c6828');
          if (k.k === 0) {
            box(x - 6, y - 2, 11, 6, '#40c060');
            box(x - 5, y - 4, 11, 6, '#a0f0a0');
            box(x - 1, y - 3, 3, 4, '#106020');
          } else if (k.k === 1) {
            box(x - 6, y + 1, 11, 4, '#e0a010');
            box(x - 4, y - 3, 8, 4, '#ffd840');
            box(x - 3, y - 3, 6, 1, '#fff');
          } else if (k.k === 2) {
            box(x - 6, y - 4, 11, 9, '#e02040');
            box(x - 2, y - 4, 3, 9, '#ffe040');
            box(x - 6, y - 1, 11, 2, '#ffe040');
          } else if (k.k === 3) {
            box(x - 5, y - 3, 10, 8, '#604028');
            box(x - 4, y - 2, 6, 6, '#80e0ff');
          } else for (const a of [-1, 0, 1]) line(x - 5, y, x + 5, y + a * 5, '#fff', 1);
        }
      for (const e of [...s.e, h].sort((a, b) => a.y - b.y)) {
        if (e === h) {
          if (blink(s)) continue;
          oval(h.x, h.y + 8, 8, 3, 'rgba(0,0,0,.5)');
          const st = fl(s.t * 10) % 2;
          dot(h.x - 5, h.y + 5 + st, 4, 4, '#2040a0');
          dot(h.x + 1, h.y + 6 - st, 4, 4, '#2040a0');
          put(gel('hero', 'c', 19, { lv: 7, ol: '#101018' }), h.x, h.y - 1);
          for (let i = 5; i < 14; i++) dot(h.x + Math.cos(h.a) * i - 1, h.y + 1 + Math.sin(h.a) * i, 3, 3, i > 11 ? '#c0c0c8' : '#505058');
          if (h.cd > 0.05) disc(h.x + Math.cos(h.a) * 16, h.y + 1 + Math.sin(h.a) * 16, 3, '#ffe080');
          continue;
        }
        if (e.k === 'b') {
          oval(e.x, e.y + e.j.h * 0.34, e.j.w * 0.46, e.j.h * 0.16, 'rgba(0,0,0,.5)');
          const q = Math.sin(e.wob * 6) * 0.02;
          put(e.j.c, e.x, e.y, { w: Math.round(e.j.w * (1 + q)), h: Math.round(e.j.h * (1 - q)) });
          continue;
        }
        oval(e.x, e.y + 7, 7, 3, 'rgba(0,0,0,.5)');
        const st = fl(s.t * 8 + e.ph) % 2;
        dot(e.x - 4, e.y + 5 + st, 3, 3, '#183818');
        dot(e.x + 1, e.y + 6 - st, 3, 3, '#183818');
        put(gel('splitta', 'c', 16, e.v > 41 ? { ...G90, hue: -75 } : { ...G90, dark: 0.85 }), e.x, e.y);
        dot(e.x - 4, e.y - 2, 3, 2, '#fff');
        dot(e.x + 1, e.y - 2, 3, 2, '#fff');
        dot(e.x - 3, e.y - 2, 1, 2, ink);
        dot(e.x + 2, e.y - 2, 1, 2, ink);
        line(e.x + 3, e.y + 3, e.x + 9, e.y + 1, '#b07038', 2);
      }
      chunks(s);
      for (const p of s.p) dot(p.x, p.y - p.z * 0.35, p.r, p.r, p.c);
      for (const q of s.eb) {
        disc(q.x, q.y, 4, '#701010');
        disc(q.x, q.y, 2.8, '#ff5040');
        disc(q.x - 1, q.y - 1, 1, '#fff');
      }
      for (const b of s.b) {
        line(b.x, b.y, b.x - Math.cos(b.a) * 6, b.y - Math.sin(b.a) * 6, '#ffb030', 2);
        dot(b.x, b.y, 1, 1, '#fff');
      }
      put(gel('hero', 'c', 16, { lv: 5 }), 39, 17);
      txt('1', 39, 28, '#40b0ff', { al: 'c', s: 2 });
      put(gel('weeva', 'c', 14, { lv: 5 }), 369, 17);
      txt('0', 369, 28, '#40b0ff', { al: 'c', s: 2 });
      txt(String(s.score).padStart(8, '0'), 82, 54, ['#80d8ff', '#2888d8', '#104888'], { al: 'c', fat: 1, s: 1.5 });
      const B = s.e.filter((e) => e.big),
        m = B.length ? B.reduce((a, e) => a + e.j.n, 0) / s.boss.j.n0 : 1;
      box(36, 69, 92, 3, '#400808');
      box(36, 69, 92 * clamp(m, 0, 1), 3, '#e02020');
      txt(s.gun > 0 ? '5-WAY' : 'TWO STICKS', 318, 54, '#e020e0', { al: 'c', fat: 1 });
      txt(s.gun > 0 ? Math.ceil(s.gun) : 'TO PLAY', 318, 65, '#e020e0', { al: 'c', fat: 1 });
      for (const p of s.pop) txt(p.t, p.x, p.y - 6, '#ffe040', { al: 'c', sh: '#000', fat: 1 });
    },
  });
}
