// 1982, after Robotron: 2084
import {
  TAU, R, rr, cv, sfx, g, box, dot, line, put, txt, art, gel, mk, add, bits, sweep, chunks,
  shot, spit, hurt, walk, aimOf, near, carve, thumb, blink, STOPS, big, rend, shatter, clamp, hyp, fl, ri, C2,
  once, touch,
} from './core.js?v=200';
{
  const RED = [
      '....rrrr....',
      '..rrrrrrrr..',
      '..gggggggg..',
      '..rrrrrrrr..',
      '.rrrwrrwrrr.',
      'yrrrrwwrrrry',
      'y.rrrrrrrr.y',
      'y.rrrrrrrr.y',
      '..rrrrrrrr..',
      '...yy..yy...',
      '...yy..yy...',
      '..yyy..yyy..',
    ],
    RED2 = [...RED.slice(0, 9), '...yy..yy...', '..yyy...yy..', '........yyy.'];
  const ME = [
      '...wwww...',
      '..wwwwww..',
      '.wwwwwwww.',
      '.wwkwwkww.',
      'wwwkwwkwww',
      'wwwwwwwwww',
      '.wwwwwwww.',
      '..wwwwww..',
      '...m..m...',
      '..mm..mm..',
    ],
    ME2 = [...ME.slice(0, 8), '..mm..m...', '......mm..'],
    KID = ['.ww.', 'wwww', 'kwwk', 'wwww', '.cc.', 'cccc', 'cccc', '.dd.', '.dd.', '.ww.'];
  const STAR = [
      '...o...o...',
      '....o.o....',
      '.o...o...o.',
      '..o..o..o..',
      '....ooo....',
      'ooooowooooo',
      '....ooo....',
      '..o..o..o..',
      '.o...o...o.',
      '....o.o....',
      '...o...o...',
    ],
    P = { r: '#ff1a00', g: '#00c000', y: '#ffd800', w: '#ffffff', k: '#000', o: '#ffa000', m: '#c040ff' };
  const A = (n, r, p = P) => once('a82' + n, () => art(r, p)),
    FAM = [
      ['#2040ff', '#808080'],
      ['#ff40c0', '#00c000'],
      ['#ffd800', '#ff1a00'],
    ],
    hulk = { dark: 0.72, di: 1, pal: ['#00d800', '#00a000', '#006000', '#70ff30'] };
  const HULK = () =>
    once('hulk', () => {
      const c = cv(27, 30),
        q = C2(c);
      q.drawImage(gel('splitta', 'c', 27, hulk), 0, 0);
      const b = (x, y, w, h, k) => {
        q.fillStyle = k;
        q.fillRect(x, y, w, h);
      };
      b(6, 10, 5, 4, '#000');
      b(16, 10, 5, 4, '#000');
      b(8, 11, 2, 2, '#ff1a00');
      b(17, 11, 2, 2, '#ff1a00');
      b(8, 18, 11, 2, '#ff1a00');
      b(7, 24, 5, 5, '#00a000');
      b(15, 24, 5, 5, '#00a000');
      b(6, 28, 6, 2, '#ff1a00');
      b(15, 28, 6, 2, '#ff1a00');
      return c;
    });
  const ENF = [
    '...cccc...',
    '..cccccc..',
    '.cwwccwwc.',
    '.ckwcckwc.',
    'cccccccccc',
    'c.crrrrc.c',
    'c.cccccc.c',
    '..cc..cc..',
    '..c....c..',
  ];
  const rows = (c, x, y, t, side) => {
    const n = side ? c.width : c.height;
    for (let i = 0; i < n; i++) {
      const o = (i - n / 2) * (1 + t * 7);
      if (side) g.drawImage(c, i, 0, 1, c.height, Math.round(x + o), Math.round(y - c.height / 2), 1, c.height);
      else g.drawImage(c, 0, i, c.width, 1, Math.round(x - c.width / 2), Math.round(y + o), c.width, 1);
    }
  };
  STOPS.push({
    year: 1982,
    name: 'LAST FAMILY',
    after: 'Robotron: 2084',
    rule: 'SAVE THE LITTLE ONES',
    td: "The green giant can't be killed in the original. Here you carve it apart.",
    view: [292, 240],
    wave: 'square',
    secs: 34,
    box: [10, 19, 282, 227],
    make() {
      const s = mk(146, 122, { wave: 0, fx: [], sv: 0 });
      s.h.r = 4;
      this.fill(s);
      return s;
    },
    fill(s) {
      s.wave++;
      s.fam = 0;
      s.e = [];
      s.k = [];
      s.born = 0.6;
      s.pace = 0;
      const far = (m) => {
        for (;;) {
          const p = { x: rr(18, 274), y: rr(28, 218) };
          if (hyp(p.x - s.h.x, p.y - s.h.y) > m) return p;
        }
      };
      for (let i = 0; i < 26 + s.wave * 7; i++) s.e.push({ ...far(56), r: 5, k: 'g', st: rr(0, 0.3), f: 0 });
      for (let i = 0; i < 1 + s.wave; i++)
        s.e.push(big('splitta', 'c', 27, hulk, { ...far(80), k: 'h', pic: HULK(), depth: 1, st: 0, dir: ri(0, 3), r: 9 }));
      for (let i = 0; i < 9; i++) s.e.push({ ...far(34), r: 4, k: 'x', still: true });
      if (s.wave > 1) for (let i = 0; i < 2; i++) s.e.push({ ...far(90), r: 6, k: 's', n: 3, st: 1.5, a: rr(0, 6) });
      for (let i = 0; i < 6; i++) s.k.push({ ...far(36), r: 4, c: i % 3, d: rr(0, TAU) });
      s.h.inv = 1;
    },
    step(s, dt, I) {
      const h = s.h;
      walk(s, I, dt, 72, this.box);
      s.pace += dt;
      s.born -= dt;
      if (I.fire && h.cd <= 0) {
        h.cd = 0.09;
        {
          const a = (Math.round(aimOf(I) / (TAU / 8)) * TAU) / 8;
          for (const o of s.twin ? [-3, 3] : [0]) shot(s, h.x - Math.sin(a) * o, h.y + Math.cos(a) * o, a, 250, { l: 1.1 });
        }
        sfx(900, 200, 0.07, 0.03);
      }
      if (s.born > 0) return;
      const boom = (e, c, side) => {
        s.fx.push({ c, x: e.x, y: e.y, t: 0, side });
      };
      for (const e of s.e) {
        if (e.k === 'x' || e.dead) continue;
        e.st -= dt;
        const d = hyp(h.x - e.x, h.y - e.y) || 1;
        if (e.k === 'g' && e.st <= 0) {
          e.f ^= 1;
          e.st = Math.max(0.05, 0.25 - s.pace * 0.009 - s.wave * 0.02);
          e.x += ((h.x - e.x) / d) * 3.4;
          e.y += ((h.y - e.y) / d) * 3.4;
          for (const x of s.e)
            if (x.k === 'x' && !x.dead && touch(e, x, -2)) {
              e.dead = x.dead = true;
              boom(e, A('r', RED), 0);
            }
        }
        if (e.k === 'h' && e.st <= 0) {
          e.st = 0.13;
          e.f = (e.f ?? 0) ^ 1;
          const t = near(s.k, e.x, e.y)?.e ?? h;
          if (R() < 0.16) e.dir = Math.abs(t.x - e.x) > Math.abs(t.y - e.y) ? (t.x > e.x ? 0 : 1) : t.y > e.y ? 2 : 3;
          e.x = clamp(e.x + [3, -3, 0, 0][e.dir], 20, 272);
          e.y = clamp(e.y + [0, 0, 3, -3][e.dir], 32, 214);
          for (const k of s.k)
            if (touch(e, k, -2)) {
              k.dead = true;
              s.pop.push({ skull: 1, x: k.x, y: k.y, t: '', l: 1.2 });
              sfx(200, 60, 0.3);
            }
        }
        if (e.k === 's') {
          e.a += dt * 1.4;
          e.x = clamp(e.x + Math.cos(e.a) * 45 * dt, 18, 274);
          e.y = clamp(e.y + Math.sin(e.a * 1.7) * 45 * dt, 28, 218);
          if (e.st < 0 && e.n > 0) {
            e.n--;
            e.st = 2;
            s.e.push({ x: e.x, y: e.y, r: 5, k: 'f', st: rr(0.6, 1.4), a: rr(0, 6) });
          }
          if (!e.n) e.dead = true;
        }
        if (e.k === 'f') {
          e.a += dt;
          e.x = clamp(e.x + (((h.x - e.x) / d) * 20 + Math.cos(e.a * 2) * 20) * dt, 18, 274);
          e.y = clamp(e.y + (((h.y - e.y) / d) * 20 + Math.sin(e.a * 2) * 20) * dt, 28, 218);
          if (e.st < 0) {
            e.st = rr(1.2, 2.2);
            spit(s, e.x, e.y, Math.atan2(h.y - e.y, h.x - e.x) + rr(-0.3, 0.3), 82, { l: 2.4 });
            sfx(1200, 300, 0.12, 0.03);
          }
        }
      }
      for (const k of s.k) {
        if (R() < 0.02) k.d = (Math.round(rr(0, 8)) * TAU) / 8;
        k.x = clamp(k.x + Math.cos(k.d) * 9 * dt, 18, 274);
        k.y = clamp(k.y + Math.sin(k.d) * 9 * dt, 28, 216);
        if (!k.dead && touch(k, h, 3)) {
          k.dead = true;
          if (++s.sv === 3) {
            s.twin = true;
            add(s, 0, h.x, h.y - 14, 'TWIN FIRE');
            sfx(400, 1600, 0.4, 0.09);
          }
          s.fam = Math.min(5, s.fam + 1);
          add(s, s.fam * 1000, k.x, k.y);
          sfx(500 + s.fam * 160, 1200 + s.fam * 200, 0.22, 0.07);
        }
      }
      for (const b of s.b) {
        if (b.x < 9 || b.x > 283 || b.y < 18 || b.y > 228) {
          b.dead = true;
          continue;
        }
        for (const e of s.e)
          if (!e.dead && !b.dead && touch(b, e, e.big ? 5 : 2)) {
            if (e.k === 'h') {
              const n = carve(s, e, b, 3.1, { up: 0, v: 1.6 });
              if (!n) continue;
              b.dead = true;
              add(s, 10);
              e.x += b.vx * 0.004;
              e.y += b.vy * 0.004;
              bits(s, b.x, b.y, ['#00e000', '#b0ff40'], 3, 60);
              sfx(140, 80, 0.05, 0.04);
              const f = e.j.n / e.j.n0;
              if (!e.half && f < 0.62) {
                const w = rend(s, e, b.a);
                if (w) {
                  w.dir = ri(0, 3);
                  s.e.push(w);
                  w.x += 3;
                  e.x -= 3;
                }
              } else if (e.half && f < 0.5) {
                e.dead = true;
                shatter(s, e, { up: 0, v: 3 });
                add(s, 5000, e.x, e.y);
                sfx(300, 30, 0.5, 0.1);
              }
              break;
            }
            b.dead = true;
            e.dead = true;
            boom(e, e.k === 'g' ? A('r' + e.f, e.f ? RED2 : RED) : A('x', STAR), Math.abs(b.vx) > Math.abs(b.vy) ? 1 : 0);
            if (e.k !== 'x') add(s, e.k === 'g' ? 100 : 150);
            sfx(240, 60, 0.12, 0.05);
          }
        for (const q of s.eb) if (!q.dead && !b.dead && touch(b, q, 2)) q.dead = b.dead = true;
      }
      for (const q of s.eb)
        if (touch(q, h, -1)) {
          q.dead = true;
          hurt(s, { v: 90 });
        }
      for (const e of s.e)
        if (!e.dead && touch(e, h, e.big ? -4 : -2) && hurt(s, { v: 90 })) {
          s.fam = 0;
          break;
        }
      for (const f of s.fx) f.t += dt * 2.2;
      s.fx = s.fx.filter((f) => f.t < 1);
      sweep(s);
      if (!s.e.some((e) => e.k !== 'x' && e.k !== 'h')) {
        if (s.t > 24) s.over = true;
        else this.fill(s);
      }
    },
    bot(s) {
      const h = s.h,
        f = near(s.k, h.x, h.y, (k) => !s.e.some((e) => e.k !== 'x' && hyp(e.x - k.x, e.y - k.y) < 22));
      const H = near(s.e, h.x, h.y, (e) => e.k === 'h'),
        foe = near(s.e, h.x, h.y, (e) => e.k !== 'h' && e.k !== 'x');
      return thumb(s, f?.e, [...s.e, ...s.eb], {
        box: this.box,
        see: 30,
        fear: 1.1,
        ok: (e) => (e.k === 'h' ? H.d < 60 && (!foe || foe.d > 45) : e.k !== 'x' || hyp(e.x - h.x, e.y - h.y) < 22),
      });
    },
    draw(s) {
      const h = s.h;
      box(0, 0, 292, 240, '#000');
      g.strokeStyle = ['#ff4000', '#ff8000', '#ffc000', '#ff4000', '#ff0060'][fl(s.t * 5) % 5];
      g.lineWidth = 2;
      g.strokeRect(8, 17, 276, 212);
      txt(s.score, 118, 6, '#fff', { fat: 1, al: 'r' });
      for (let i = 0; i < 2; i++) put(A('h', ME), 128 + i * 11, 10, { w: 7 });
      txt(s.wave, 142, 232, '#fff', { fat: 1 });
      txt('WAVE', 154, 232, '#ff1a00', { fat: 1 });
      const born = s.born > 0 ? s.born / 0.6 : 0;
      for (const e of s.e) {
        const c = e.k === 'g' ? A('r' + e.f, e.f ? RED2 : RED) : e.k === 'x' ? A('x', STAR) : null;
        if (born && c) {
          rows(c, e.x, e.y, born, fl(e.x) % 2);
          continue;
        }
        if (c) put(c, e.x, e.y);
        else if (e.k === 'h') put(e.j.c, e.x, e.y - (e.f ? 1 : 0));
        else if (e.k === 's') {
          const q = fl(s.t * 14) % 4;
          g.lineWidth = 1;
          g.strokeStyle = ['#ff1a00', '#ffa000', '#ff40c0', '#ffd800'][q];
          for (let r = 2 + q; r < 9; r += 3) {
            g.beginPath();
            g.arc(e.x, e.y, r, 0, TAU);
            g.stroke();
          }
        } else put(A('enf', ENF, { c: '#2060ff', w: '#fff', k: '#000', r: '#ff40c0' }), e.x, e.y);
      }
      for (const k of s.k)
        put(
          once('k82' + k.c, () => art(KID, { w: '#fff', k: '#000', c: FAM[k.c][0], d: FAM[k.c][1] })),
          k.x,
          k.y + (fl(s.t * 6 + k.x) % 2),
        );
      for (const f of s.fx) rows(f.c, f.x, f.y, f.t, f.side);
      chunks(s);
      for (const p of s.p) dot(p.x, p.y, 1, 1, p.c);
      for (const q of s.eb) {
        const c = ['#fff', '#ff40c0', '#00c0ff'][fl(s.t * 20) % 3];
        dot(q.x - 2, q.y, 5, 1, c);
        dot(q.x, q.y - 2, 1, 5, c);
      }
      for (const b of s.b) line(b.x, b.y, b.x - Math.cos(b.a) * 7, b.y - Math.sin(b.a) * 7, '#fff', 1);
      if (!blink(s)) put(fl(s.t * 9) % 2 && hyp(h.vx, h.vy) > 5 ? A('h2', ME2) : A('h', ME), h.x, h.y);
      for (const p of s.pop)
        if (p.skull) {
          dot(p.x - 3, p.y - 3, 7, 5, '#fff');
          dot(p.x - 2, p.y - 2, 2, 2, '#000');
          dot(p.x + 1, p.y - 2, 2, 2, '#000');
          dot(p.x - 1, p.y + 2, 3, 2, '#fff');
        } else if (+p.t >= 1000) txt(p.t, p.x, p.y - 3, '#fff', { al: 'c' });
    },
  });
}
