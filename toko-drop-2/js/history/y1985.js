// 1985, after Gauntlet
import {
  TAU, rr, cv, sfx, g, CAM, world, box, dot, disc, oval, put, txt, gel, dig, mk, add, bits,
  sweep, chunks, shot, walk, aimOf, near, herd, carve, thumb, carveMap, cell, sees, field, down, follow, noise, vn, STOPS,
  big, rend, shatter, hyp, fl, C2, once, touch, walls,
} from './core.js?v=198';
{
  const T = 16,
    MW = 34,
    MH = 24,
    G85 = { lv: 5, di: 0.7, ol: '#1a0c04' };
  STOPS.push({
    year: 1985,
    name: 'THE NESTS',
    after: 'Gauntlet',
    rule: 'NESTS NEVER STOP HATCHING. CUT THEM.',
    td: 'Nests are living jelly: a shot-through nest falls in two, and both halves hatch.',
    view: [336, 240],
    wave: 'square',
    secs: 38,
    make() {
      const m = carveMap(MW, MH, [
        [1, 1, 9, 10],
        [10, 5, 2, 2],
        [12, 1, 13, 9],
        [26, 1, 7, 14],
        [25, 4, 1, 2],
        [4, 11, 2, 3],
        [1, 14, 14, 9],
        [15, 17, 3, 2],
        [18, 12, 7, 11],
        [25, 17, 1, 2],
        [26, 16, 7, 7],
      ]);
      for (const [x, y, w, h] of [
        [16, 1, 1, 5],
        [20, 4, 1, 6],
        [6, 17, 5, 1],
        [6, 18, 1, 3],
        [29, 6, 1, 5],
        [21, 15, 1, 5],
      ])
        for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) m[j][i] = 1;
      const s = mk(4.5 * T, 4.5 * T, { m, hp: 700, w: walls(m, T), field: null });
      s.h.r = 5;
      for (const [x, y] of [
        [8, 9],
        [14.5, 3],
        [23, 7],
        [31, 4],
        [28, 12],
        [22, 20],
      ])
        s.e.push(this.nest(x * T, y * T, 26));
      for (const [x, y] of [
        [2, 9],
        [18.5, 2.5],
        [31, 9.5],
        [12, 21],
        [23.5, 13.5],
      ])
        s.k.push({ k: 'food', x: x * T, y: y * T, r: 6 });
      for (const [x, y] of [
        [13.3, 8],
        [18, 8.5],
        [27, 2],
        [27, 14],
        [3, 21],
      ])
        s.k.push({ k: 'gold', x: x * T, y: y * T, r: 6 });
      for (const [x, y] of [
        [9, 9],
        [21, 12],
      ])
        s.k.push({ k: 'potion', x: x * T, y: y * T, r: 6 });
      s.k.push({ k: 'exit', x: 30 * T, y: 20.5 * T, r: 9 });
      for (const [x, y, w, h] of [
        [13, 1.6, 3, 5],
        [21.4, 1.6, 3, 7],
        [2, 15, 11, 1.4],
        [2, 19, 3, 3],
        [8, 19, 5, 3],
        [18.6, 13, 2, 8],
        [22.5, 16, 2, 6],
        [27, 8, 1.6, 5],
      ])
        for (let i = 0; i < w * h * 1.1; i++) {
          const X = rr(x, x + w) * T,
            Y = rr(y, y + h) * T;
          if (!s.w(X, Y, 5)) s.e.push({ k: 'g', x: X, y: Y, r: 6, hp: 1, v: rr(30, 44), ph: rr(0, 6) });
        }
      return s;
    },
    nest(x, y, px) {
      return big('magna', 'c', px, { ...G85, sat: 0.9, dark: 0.85 }, { x, y, k: 'n', still: true, st: rr(0.4, 1.2), depth: 3 });
    },
    step(s, dt, I) {
      const h = s.h;
      walk(s, I, dt, 92, null, s.w);
      s.hp -= dt;
      h.a = hyp(I.ax, I.ay) > 0.1 ? aimOf(I) : h.a;
      if (I.fire && h.cd <= 0) {
        h.cd = 0.1;
        shot(s, h.x, h.y, h.a, 230, { r: 3, d: 2 });
        sfx(400, 150, 0.06, 0.03);
      }
      s.ft = (s.ft ?? 0) - dt;
      if (s.ft < 0) {
        s.ft = 0.25;
        s.f = field(s.m, T, h.x, h.y);
      }
      for (const e of s.e) {
        const d = hyp(h.x - e.x, h.y - e.y);
        if (e.k === 'n') {
          e.st -= dt;
          const n = s.e.length;
          if (e.st < 0 && d < 170 && n < 130) {
            e.st = e.half ? 0.9 : 0.55;
            const a = rr(0, TAU),
              x = e.x + Math.cos(a) * 17,
              y = e.y + Math.sin(a) * 17;
            if (!s.w(x, y, 5)) s.e.push({ k: 'g', x, y, r: 6, hp: 1, v: rr(34, 46), ph: rr(0, 6) });
          }
          continue;
        }
        if (d > 260) continue;
        const t = d < 60 || sees(s.m, T, e, h) ? h : (down(s.f, T, e.x, e.y) ?? h);
        herd(s, e, t.x, t.y, e.v, dt, 11, s.w);
        if (touch(e, h, -3)) {
          e.dead = true;
          s.hp -= 20;
          s.say = 0.4;
          if (h.inv < 0) {
            s.lost += 0.2;
            h.inv = 0.1;
          }
          bits(s, e.x, e.y, '#d8d8d8', 6, 70);
          sfx(180, 60, 0.15, 0.06);
        }
      }
      for (const b of s.b) {
        if (cell(s.m, T, b.x, b.y) === 1) {
          b.dead = true;
          bits(s, b.x, b.y, '#ffb060', 3, 50);
          continue;
        }
        for (const e of s.e)
          if (!b.dead && !e.dead && touch(b, e, e.big ? 6 : 1)) {
            if (e.big) {
              if (!carve(s, e, b, 4, { up: 60 })) continue;
              b.dead = true;
              add(s, 10);
              sfx(120, 60, 0.05, 0.05);
              const f = e.j.n / e.j.n0;
              if (!e.half && f < 0.8) {
                const w = rend(s, e, b.a);
                if (w) {
                  w.y += 2;
                  w.st = 1;
                  s.e.push(w);
                }
              } else if (e.half ? f < 0.62 : f < 0.4) {
                e.dead = true;
                shatter(s, e);
                add(s, 100, e.x, e.y);
              }
            } else {
              if (--b.d <= 0) b.dead = true;
              e.dead = true;
              add(s, 10);
              bits(s, e.x, e.y, ['#f0f0f0', '#9a9aa8'], 8, 80);
              sfx(260, 90, 0.08, 0.04);
            }
          }
      }
      for (const k of s.k)
        if (touch(k, h, 3)) {
          if (k.k === 'exit') {
            s.over = true;
            sfx(300, 1200, 0.6, 0.08);
          } else {
            k.dead = true;
            if (k.k === 'food') {
              s.hp += 100;
              add(s, 0, k.x, k.y, '+100');
            } else if (k.k === 'potion') {
              s.flash = 0.35;
              s.shake = 6;
              add(s, 0, k.x, k.y, 'MAGIC');
              for (const e of s.e)
                if (hyp(e.x - h.x, e.y - h.y) < 150) {
                  if (e.big) {
                    for (let i = 0; i < 5; i++) dig(e.j, rr(-9, 9), rr(-9, 9), 4, 9);
                    if (e.j.n < e.j.n0 * 0.5) {
                      e.dead = true;
                      shatter(s, e);
                    }
                  } else {
                    e.dead = true;
                    add(s, 10);
                    bits(s, e.x, e.y, ['#80a0ff', '#fff'], 5, 90);
                  }
                }
              sfx(200, 1800, 0.5, 0.12, 'sawtooth');
            } else add(s, 100, k.x, k.y);
            sfx(600, 1200, 0.14, 0.06);
          }
        }
      sweep(s);
    },
    bot(s) {
      const h = s.h,
        seen = near(s.e, h.x, h.y, (e) => e.big && sees(s.m, T, h, e)),
        ex = s.k.find((k) => k.k === 'exit');
      s.gt = (s.gt ?? 0) - 1;
      if (s.gt < 0) {
        s.gt = 9;
        const food = near(s.k, h.x, h.y, (k) => k.k !== 'exit');
        s.goal = food && food.d < 90 ? food.e : ex;
        s.gf = field(s.m, T, s.goal.x, s.goal.y);
      }
      const n = hyp(s.goal.x - h.x, s.goal.y - h.y) < 26 ? s.goal : (down(s.gf, T, h.x, h.y) ?? s.goal);
      const crowd = s.e.filter((e) => !e.big && hyp(e.x - h.x, e.y - h.y) < 75).length;
      return thumb(
        s,
        seen && seen.d < 105 && s.t < 30 ? (crowd > 14 ? { x: h.x * 2 - seen.e.x, y: h.y * 2 - seen.e.y } : null) : n,
        s.e.filter((e) => !e.big),
        { see: 20, range: 130, aim: s.e, ok: (e) => sees(s.m, T, h, e) && (e.big || hyp(e.x - h.x, e.y - h.y) < 48) },
      );
    },
    draw(s) {
      const h = s.h;
      box(0, 0, 336, 240, '#000');
      follow(s, MW * T, MH * T, 232, 240);
      g.save();
      g.beginPath();
      g.rect(0, 0, 232, 240);
      g.clip();
      world();
      const map = once('m85', () => {
        const c = cv(MW * T, MH * T),
          q = C2(c);
        const fl0 = noise(32, 32, (x, y) => {
          const b = fl(y / 4),
            u = (x + b * 5) % 8,
            v = y % 4,
            k = u === 0 || v === 0 ? 0.35 : 1 - vn(x * 0.9, y * 0.9) * 0.45;
          return [118 * k, 66 * k, 22 * k];
        });
        q.fillStyle = q.createPattern(fl0, 'repeat');
        q.fillRect(0, 0, c.width, c.height);
        for (let y = 0; y < MH; y++)
          for (let x = 0; x < MW; x++)
            if (s.m[y][x] === 1) {
              q.fillStyle = 'rgba(0,0,0,.45)';
              q.fillRect(x * T + 4, y * T + 4, T + 4, T + 4);
            }
        for (let y = 0; y < MH; y++)
          for (let x = 0; x < MW; x++)
            if (s.m[y][x] === 1) {
              for (let j = 0; j < 4; j++)
                for (let i = 0; i < 2; i++) {
                  const X = x * T + i * 8,
                    Y = y * T + j * 4;
                  q.fillStyle = '#5a2408';
                  q.fillRect(X, Y, 8, 4);
                  q.fillStyle = (i + j) % 2 ? '#d47838' : '#c0642a';
                  q.fillRect(X + 1, Y, 7, 3);
                  q.fillStyle = '#f0a060';
                  q.fillRect(X + 1, Y, 6, 1);
                }
            }
        return c;
      });
      g.drawImage(map, 0, 0);
      for (const k of s.k)
        if (k.k === 'exit') {
          box(k.x - 9, k.y - 9, 18, 18, '#101010');
          for (let i = 0; i < 4; i++) box(k.x - 8 + i * 2, k.y - 7 + i * 4, 16 - i * 4, 3, ['#707070', '#585858', '#404040', '#282828'][i]);
          txt('EXIT', k.x, k.y - 4, '#fff', { al: 'c' });
        } else if (k.k === 'food') {
          oval(k.x, k.y + 2, 7, 4, '#e8e8f0');
          oval(k.x, k.y, 5, 4, '#c04818');
          dot(k.x - 3, k.y - 3, 3, 2, '#ff9050');
        } else if (k.k === 'potion') {
          oval(k.x, k.y + 6, 6, 2, 'rgba(0,0,0,.5)');
          disc(k.x, k.y + 1, 6, '#101040');
          disc(k.x, k.y + 1, 5, '#3060ff');
          disc(k.x - 1, k.y, 2.4, '#a0c8ff');
          box(k.x - 2, k.y - 8, 4, 5, '#c0d8ff');
          box(k.x - 3, k.y - 9, 6, 2, '#c08040');
          if (fl(s.t * 5) % 3 === 0) dot(k.x + 3, k.y - 6, 1, 1, '#fff');
        } else {
          oval(k.x, k.y + 1, 7, 5, '#7a5a08');
          disc(k.x, k.y - 1, 5, '#ffd030');
          dot(k.x - 2, k.y - 4, 2, 2, '#fff6b0');
        }
      const gh = { lv: 5, grey: 1, dark: 1.75, ol: '#303038' };
      for (const e of [...s.e].sort((a, b) => a.y - b.y)) {
        if (e.big) {
          oval(e.x + 2, e.y + e.r * 0.7, e.r, e.r * 0.45, 'rgba(0,0,0,.45)');
          put(e.j.c, e.x, e.y + Math.sin(s.t * 7) * 0.6);
          if (!e.half) {
            const q = fl(s.t * 8) % 2;
            dot(e.x - 3, e.y - 1, 2, 2, q ? '#fff' : '#ffb000');
            dot(e.x + 2, e.y + 1, 2, 2, q ? '#ff5000' : '#fff');
          }
        } else {
          oval(e.x + 2, e.y + 6, 6, 3, 'rgba(0,0,0,.4)');
          put(gel('fanner', 'c', 15, gh), e.x, e.y - Math.abs(Math.sin(s.t * 9 + e.ph)) * 2, { flip: h.x < e.x });
          dot(e.x - 3, e.y - 1, 2, 2, '#400');
          dot(e.x + 1, e.y - 1, 2, 2, '#400');
        }
      }
      chunks(s);
      for (const p of s.p) dot(p.x, p.y - p.z * 0.3, 1, 1, p.c);
      for (const b of s.b) {
        const q = fl(s.t * 20) % 4;
        g.save();
        g.translate(b.x, b.y);
        g.rotate((q * TAU) / 8 + b.a);
        box(-5, -1, 10, 2, '#a0f0ff');
        box(1, -3, 3, 6, '#ffffff');
        g.restore();
      }
      oval(h.x + 2, h.y + 7, 7, 3, 'rgba(0,0,0,.45)');
      put(gel('hero', 'c', 17, { lv: 5, ol: '#300' }), h.x, h.y - (hyp(h.vx, h.vy) > 5 ? Math.abs(Math.sin(s.t * 12)) * 1.5 : 0));
      for (const p of s.pop) txt(p.t, p.x, p.y - 8, '#fff', { al: 'c', sh: '#000' });
      g.restore();
      CAM.x = CAM.y = 0;
      world();
      txt('THE', 284, 6, '#a0a0a8', { al: 'c' });
      txt('NESTS', 284, 15, ['#ff9090', '#e03030', '#901010'], { al: 'c', s: 2 });
      txt('LEVEL  2', 284, 40, '#a8a8b0', { al: 'c', fat: 1 });
      txt('DROP', 284, 54, '#ff2020', { al: 'c' });
      txt('SCORE', 250, 64, '#ff2020');
      txt('HEALTH', 294, 64, '#ff2020');
      txt(s.score, 278, 74, '#ff2020', { al: 'r', fat: 1 });
      txt(Math.max(0, Math.ceil(s.hp)), 331, 74, fl(s.t * 6) % 2 && s.say > 0 ? '#fff' : '#ff2020', { al: 'r', fat: 1 });
      for (const [n, y, c] of [
        ['GLOBBO', 100, '#30a0ff'],
        ['MAGNA', 138, '#ffff40'],
        ['SPLITTA', 176, '#20ff20'],
      ]) {
        txt(n, 284, y, c, { al: 'c' });
        txt('SCORE', 250, y + 9, c);
        txt('HEALTH', 294, y + 9, c);
        txt('NOT PLAYING', 284, y + 19, '#a8a8b0', { al: 'c' });
      }
      if (s.say > 0) s.say -= 0.016;
    },
  });
}
