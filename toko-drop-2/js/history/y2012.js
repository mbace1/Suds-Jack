// 2012, after Hotline Miami
import {
  TAU, rng, R, setR, rr, cv, tone, sfx, g, CAM, CALM, world, box, dot, disc, oval, line, put,
  txt, gel, jel, slit, mk, add, bits, sweep, shot, spit, walk, aimOf, near, herd, thumb, carveMap, cell, sees,
  field, down, STOPS, clamp, hyp, lerp, fl, ri, pick, C2, once, touch, turn, walls,
} from './core.js?v=200';
{
  const T = 16,
    MW = 46,
    MH = 26,
    S12 = { sat: 0.95 },
    RM = [
      [2, 9, 10, 9, 0],
      [14, 2, 12, 10, 1],
      [14, 14, 14, 10, 2],
      [28, 2, 15, 9, 3],
      [30, 13, 14, 11, 1],
    ];
  const SUIT = { purp: ['#f0e8f0', '#a8a0c0'], splitta: ['#f0c040', '#a07018'], hero: ['#d83050', '#801028'] };
  // a man from above: shoulders in a jacket, arms forward, a jelly for a head
  const body = (k) =>
    once('bd12' + k, () => {
      const c = cv(30, 30),
        q = C2(c),
        [a, b] = SUIT[k],
        e = (x, y, u, v, f) => {
          q.fillStyle = f;
          q.beginPath();
          q.ellipse(x, y, u, v, 0, 0, TAU);
          q.fill();
        };
      e(15, 14, 13, 7.4, '#140818');
      e(6.5, 19, 3.8, 6, '#140818');
      e(23.5, 19, 3.8, 6, '#140818');
      e(15, 14, 12, 6.4, b);
      e(15, 13, 11, 5, a);
      e(6.5, 19, 2.8, 5, a);
      e(23.5, 19, 2.8, 5, a);
      e(6.5, 23, 2.2, 2.2, '#e8b088');
      e(23.5, 23, 2.2, 2.2, '#e8b088');
      q.fillStyle = b;
      q.fillRect(14, 9, 2, 9);
      q.drawImage(gel(k, 't', 15, S12), 7.5, 6.5);
      return c;
    });
  STOPS.push({
    year: 2012,
    name: 'ONE HIT',
    after: 'Hotline Miami',
    rule: 'ONE HIT KILLS THEM. ONE HIT KILLS YOU.',
    td: 'Every shot is a blade: it slices them in two along the line you fired.',
    view: [480, 270],
    wave: 'sawtooth',
    secs: 40,
    make() {
      const m = carveMap(MW, MH, [
        ...RM.map((r) => r.slice(0, 4)),
        [12, 11, 1, 2],
        [13, 11, 1, 2],
        [12, 16, 2, 2],
        [26, 6, 2, 2],
        [28, 18, 2, 2],
        [36, 11, 2, 2],
        [19, 12, 2, 2],
      ]);
      const s = mk(4 * T, 13.5 * T, { m, w: walls(m, T), dec: cv(MW * T, MH * T), dt: 0, cp: { x: 4 * T, y: 13.5 * T }, combo: 0, ct: 0 });
      s.h.r = 6;
      for (const [x, y, w, h, n] of [
        [9, 10, 2, 4, 2],
        [16, 3, 9, 8, 9],
        [16, 15, 11, 8, 9],
        [30, 3, 12, 7, 11],
        [32, 14, 11, 9, 12],
      ])
        for (let i = 0; i < n; i++)
          s.e.push({
            x: rr(x, x + w) * T,
            y: rr(y, y + h) * T,
            r: 7,
            a: rr(0, TAU),
            re: rr(0.42, 0.62),
            wt: rr(0, 2),
            k: R() < 0.35 ? 'splitta' : 'purp',
            gun: R() < 0.6,
            see: 0,
          });
      s.n = s.e.length;
      s.gun = 'PISTOL';
      s.k = [
        { k: 'SHOTGUN', x: 9 * T, y: 16.8 * T, r: 8 },
        { k: 'SHOTGUN', x: 25 * T, y: 21.5 * T, r: 8 },
        { k: 'MACHINE GUN', x: 40.5 * T, y: 21 * T, r: 8 },
        { k: 'SHOTGUN', x: 24 * T, y: 4 * T, r: 8 },
      ];
      return s;
    },
    eye(s) {
      return { x: clamp(s.h.x - 240, -40, MW * T - 440), y: clamp(s.h.y - 135, -30, MH * T - 240) };
    },
    step(s, dt, I) {
      const h = s.h;
      if (s.dt > 0) {
        s.dt -= dt;
        if (s.dt <= 0) {
          Object.assign(h, s.cp);
          h.inv = 0.7;
          s.eb = [];
          for (const e of s.e) e.see = 0;
        }
        return;
      }
      h.inv = Math.min(h.inv, 0.7);
      walk(s, I, dt, 128, null, s.w);
      h.a = hyp(I.ax, I.ay) > 0.1 ? aimOf(I) : h.a;
      s.ct -= dt;
      if (s.ct < 0) s.combo = 0;
      if (I.fire && h.cd <= 0) {
        const G = s.gun;
        h.cd = G === 'SHOTGUN' ? 0.42 : G === 'MACHINE GUN' ? 0.07 : 0.16;
        h.muz = 0.05;
        for (const o of G === 'SHOTGUN' ? [-0.22, -0.11, 0, 0.11, 0.22] : [G === 'PISTOL' ? 0 : rr(-0.08, 0.08)])
          shot(s, h.x + Math.cos(h.a) * 13, h.y + Math.sin(h.a) * 13, h.a + o, 560, { l: 0.8 });
        s.shake = G === 'SHOTGUN' ? 5 : 2.4;
        sfx(220, 50, 0.1, 0.07);
        for (const e of s.e) if (hyp(e.x - h.x, e.y - h.y) < 110) e.loud = 1;
      }
      h.muz = (h.muz ?? 0) - dt;
      for (const k of s.k)
        if (touch(k, h, 4) && s.gun !== k.k) {
          k.dead = true;
          s.gun = k.k;
          add(s, 0, k.x, k.y, k.k);
          sfx(300, 900, 0.15, 0.09);
        }
      s.k = s.k.filter((k) => !k.dead);
      const rm = RM.find(([x, y, w, q]) => h.x > x * T && h.x < (x + w) * T && h.y > y * T && h.y < (y + q) * T);
      if (rm && !s.e.some((e) => sees(s.m, T, e, h))) s.cp = { x: h.x, y: h.y };
      for (const e of s.e) {
        const v = sees(s.m, T, e, h),
          d = hyp(h.x - e.x, h.y - e.y),
          A = Math.atan2(h.y - e.y, h.x - e.x);
        if (v && d < 230 && (e.see > 0 || Math.abs(turn(e.a, A)) < 1.1 || d < 40)) {
          e.see += dt;
          e.a += turn(e.a, A) * Math.min(1, dt * 12);
          if (e.gun) {
            if (e.see > e.re) {
              e.see = e.re - 0.5;
              spit(s, e.x + Math.cos(e.a) * 9, e.y + Math.sin(e.a) * 9, e.a + rr(-0.07, 0.07), 260, { l: 1.6 });
              sfx(260, 70, 0.08, 0.04);
            }
          } else if (e.see > 0.2) herd(s, e, h.x, h.y, 122, dt, 14, s.w);
        } else if (e.hunt) {
          e.see = Math.max(0, e.see - dt);
          s.ft = (s.ft ?? 0) - 1;
          if (s.ft < 0) {
            s.ft = 200;
            s.hf = field(s.m, T, h.x, h.y);
          }
          const t = down(s.hf, T, e.x, e.y);
          if (t) {
            herd(s, e, t.x, t.y, 96, dt, 13, s.w);
            e.a = Math.atan2(t.y - e.y, t.x - e.x);
          }
        } else {
          e.see = Math.max(0, e.see - dt);
          e.wt -= dt;
          if (e.wt < 0) {
            e.wt = rr(0.8, 2.4);
            e.ga = (Math.round(rr(0, 4)) * TAU) / 4;
          }
          if (e.ga != null) {
            e.a += turn(e.a, e.ga) * dt * 5;
            const x = e.x + Math.cos(e.a) * 22 * dt,
              y = e.y + Math.sin(e.a) * 22 * dt;
            if (!s.w(x, y, 9) && cell(s.m, T, x, y) !== 1) {
              e.x = x;
              e.y = y;
            } else e.ga += Math.PI;
          }
        }
        if (touch(e, h, -3)) this.die(s);
      }
      for (const b of s.b) {
        if (cell(s.m, T, b.x, b.y) === 1) {
          b.dead = true;
          bits(s, b.x, b.y, ['#fff', '#d0c0a0'], 5, 90);
          continue;
        }
        for (const e of s.e)
          if (!b.dead && !e.dead && touch(b, e, 3)) {
            e.dead = true;
            s.combo++;
            s.ct = 2.2;
            add(s, 200 * s.combo, e.x, e.y, `${200 * s.combo}`);
            s.shake = 5;
            sfx(120, 30, 0.2, 0.1);
            const c = e.k === 'purp' ? '#c040d0' : '#50b030',
              q = C2(s.dec);
            for (let i = 0; i < 60; i++) {
              const L = i < 34 ? rr(0, 46) : rr(0, 16),
                a = i < 34 ? b.a + rr(-0.4, 0.4) : rr(0, TAU),
                z = i < 34 ? ri(1, 3) : ri(2, 6);
              q.fillStyle = tone(c, rr(0.35, 0.8));
              q.fillRect((e.x + Math.cos(a) * L) | 0, (e.y + Math.sin(a) * L) | 0, z, z);
            }
            const j = jel(body(e.k), 1),
              w = slit(j, b.a - e.a + Math.PI / 2, 0, 1);
            for (const [p, sg] of [[{ c: j.c, x: 0, y: 0 }, 1], ...w.slice(0, 1).map((p) => [p, -1])]) {
              q.save();
              q.translate(e.x + Math.cos(b.a) * 8 - Math.sin(b.a) * 7 * sg, e.y + Math.sin(b.a) * 8 + Math.cos(b.a) * 7 * sg);
              q.rotate(e.a - Math.PI / 2 + sg * 0.35);
              q.drawImage(p.c, -p.c.width / 2, -p.c.height / 2);
              q.restore();
            }
          }
      }
      for (const q of s.eb)
        if (cell(s.m, T, q.x, q.y) === 1) {
          q.dead = true;
          bits(s, q.x, q.y, '#fff', 3, 60);
        } else if (touch(q, h, -1)) {
          q.dead = true;
          this.die(s);
        }
      sweep(s);
      if (s.e.length < 5 && (s.bk ?? 0) < 2) {
        s.bk = (s.bk ?? 0) + 1;
        add(s, 0, h.x, h.y - 24, 'BACK-UP');
        s.shake = 4;
        sfx(700, 300, 0.4, 0.09);
        const far = RM.map(([x, y, w, q]) => [(x + w / 2) * T, (y + q / 2) * T, w, q]).filter(([x, y]) => hyp(x - h.x, y - h.y) > 210);
        for (let i = 0; i < 15; i++) {
          const [x, y, w, q] = pick(far);
          s.e.push({
            x: x + rr(-0.4, 0.4) * w * T,
            y: y + rr(-0.4, 0.4) * q * T,
            r: 7,
            a: rr(0, TAU),
            re: rr(0.4, 0.6),
            wt: rr(0, 2),
            k: R() < 0.35 ? 'splitta' : 'purp',
            gun: R() < 0.55,
            see: 0,
            hunt: true,
          });
        }
      }
      if (!s.e.length) {
        s.end = (s.end ?? 1) - dt;
        if (s.end < 0) s.over = true;
      }
    },
    die(s) {
      const h = s.h;
      if (h.inv > 0 || s.dt > 0) return;
      s.lost++;
      s.dt = 0.55;
      s.combo = 0;
      const q = C2(s.dec);
      for (let i = 0; i < 40; i++) {
        q.fillStyle = pick(['#ffffff', '#dfe6ea', '#a9b6bd']);
        q.fillRect((h.x + rr(-16, 16) * R()) | 0, (h.y + rr(-16, 16) * R()) | 0, ri(1, 4), ri(1, 4));
      }
      sfx(400, 30, 0.4, 0.12);
    },
    bot(s) {
      const h = s.h,
        f = near(s.e, h.x, h.y, (e) => sees(s.m, T, h, e));
      s.gt = (s.gt ?? 0) - 1;
      if (s.gt < 0 || !s.gf) {
        s.gt = 12;
        const d = field(s.m, T, h.x, h.y);
        s.goal = [...s.e].sort((a, b) => (d[fl(a.y / T)]?.[fl(a.x / T)] ?? 999) - (d[fl(b.y / T)]?.[fl(b.x / T)] ?? 999))[0] ?? h;
        s.gf = field(s.m, T, s.goal.x, s.goal.y);
      }
      const gn = near(s.k, h.x, h.y, (k) => k.k !== s.gun && (s.gun === 'PISTOL' || k.k === 'MACHINE GUN') && sees(s.m, T, h, k)),
        n = gn ? gn.e : (down(s.gf, T, h.x, h.y) ?? s.goal);
      const I = thumb(
        s,
        gn && (!f || f.d > 60)
          ? gn.e
          : f
            ? { x: h.x - (f.e.y - h.y) * Math.sign(Math.sin(s.t * 5)), y: h.y + (f.e.x - h.x) * Math.sign(Math.sin(s.t * 5)) }
            : n,
        s.eb,
        { see: 46, fear: 1.4, ok: (e) => sees(s.m, T, h, e), range: 300 },
      );
      if (!f) {
        I.ax = n.x - h.x;
        I.ay = n.y - h.y;
      }
      return I;
    },
    yard() {
      return once('y12', () => {
        const c = cv(MW * T + 480, MH * T + 270),
          q = C2(c),
          r0 = R;
        setR(rng(4));
        q.fillStyle = 'rgba(0,0,0,.26)';
        q.fillRect(0, 0, c.width, c.height);
        for (let i = 0; i < 2600; i++) {
          q.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.12)';
          q.fillRect(rr(0, c.width) | 0, rr(0, c.height) | 0, 2, 1);
        }
        for (let x = 0; x < c.width; x += 46) {
          q.fillStyle = 'rgba(255,255,255,.34)';
          q.fillRect(x, 36, 3, 62);
          q.fillRect(x, c.height - 78, 3, 62);
        }
        const car = (x, y, k) => {
          const b = (a, d, w, h, f) => {
            q.fillStyle = f;
            q.fillRect(x + a, y + d, w, h);
          };
          b(3, 5, 32, 62, 'rgba(0,0,0,.5)');
          for (const [a, d] of [
            [-2, 8],
            [30, 8],
            [-2, 44],
            [30, 44],
          ])
            b(a, d, 4, 11, '#0a0a0e');
          b(0, 0, 32, 62, tone(k, 0.6));
          b(1, 1, 30, 60, k);
          b(3, 2, 26, 1, tone(k, 1.5));
          b(4, 18, 24, 10, '#182030');
          b(6, 19, 8, 7, '#6890b0');
          b(4, 30, 24, 14, tone(k, 1.25));
          b(4, 46, 24, 7, '#182030');
          b(2, 0, 7, 3, '#fff8c0');
          b(23, 0, 7, 3, '#fff8c0');
          b(2, 59, 7, 3, '#f02030');
          b(23, 59, 7, 3, '#f02030');
        };
        car(150, 36, '#e8e8f0');
        car(380, 34, '#d02848');
        car(520, 38, '#30a8b0');
        car(250, c.height - 80, '#e8b030');
        car(660, c.height - 82, '#7040c8');
        setR(r0);
        return c;
      });
    },
    draw(s) {
      const h = s.h,
        c = this.eye(s),
        P = [
          [255, 60, 160],
          [120, 50, 230],
          [40, 200, 230],
          [250, 130, 60],
        ],
        ph = (s.t * 0.35) % 4,
        A = P[fl(ph)],
        B = P[(fl(ph) + 1) % 4],
        u = ph % 1,
        col = (o) => `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], u) * o)).join(',')})`;
      CAM.x = CAM.y = 0;
      world();
      const bg = g.createLinearGradient(0, 0, 0, 270);
      bg.addColorStop(0, col(0.62));
      bg.addColorStop(1, col(0.28));
      g.fillStyle = bg;
      g.fillRect(0, 0, 480, 270);
      g.save();
      const sw = CALM ? 0 : Math.sin(s.t * 0.9) * 0.022;
      g.translate(240, 135);
      g.rotate(sw);
      g.translate(-240 - Math.round(c.x) + (CALM ? 0 : Math.sin(s.t * 1.3) * 2), -135 - Math.round(c.y));
      g.drawImage(this.yard(), -240, -135);
      const map = once('m12', () => {
        const c = cv(MW * T, MH * T),
          q = C2(c),
          b = (x, y, w, h, k) => {
            q.fillStyle = k;
            q.fillRect(x, y, w, h);
          };
        for (let y = 0; y < MH; y++)
          for (let x = 0; x < MW; x++)
            if (s.m[y][x] !== 1) {
              const X = x * T,
                Y = y * T,
                r = RM.find(([a, d, w, h]) => x >= a && x < a + w && y >= d && y < d + h),
                k = r ? r[4] : 0;
              if (k === 0 || k === 2)
                for (let j = 0; j < 4; j++) {
                  const v = ((x * 3 + j * 7 + y * 5) % 5) * 5;
                  b(X, Y + j * 4, 16, 4, `rgb(${148 + v},${88 + v},${46 + v * 0.6})`);
                  b(X, Y + j * 4 + 3, 16, 1, '#6a3a1c');
                  if ((x + j * 3 + y) % 4 === 0) b(X + 5, Y + j * 4, 1, 4, '#6a3a1c');
                }
              else if (k === 1) {
                for (let j = 0; j < 2; j++)
                  for (let i = 0; i < 2; i++) {
                    b(X + i * 8, Y + j * 8, 8, 8, (i + j) % 2 ? '#c8d8d0' : '#5f9a98');
                    b(X + i * 8, Y + j * 8 + 7, 8, 1, 'rgba(0,0,0,.2)');
                  }
              } else {
                for (let i = 0; i < 4; i++) {
                  b(X + i * 4, Y, 4, 16, i % 2 ? '#a02858' : '#7a1c4c');
                }
                b(X, Y + 7, 16, 1, 'rgba(255,220,240,.12)');
              }
            }
        const rug = (x, y, w, h, a, d, e) => {
          b(x, y, w, h, a);
          b(x + 3, y + 3, w - 6, h - 6, d);
          for (let i = 6; i < w - 6; i += 8) b(x + i, y + 6, 4, h - 12, e);
          for (let i = 0; i < w; i += 3) {
            b(x + i, y - 2, 1, 2, a);
            b(x + i, y + h, 1, 2, a);
          }
        };
        rug(4 * T, 11 * T, 6 * T, 5 * T, '#e8c050', '#28606a', '#3a8088');
        rug(17 * T, 16 * T, 8 * T, 6 * T, '#f0f0e0', '#c83878', '#e87090');
        const sofa = (x, y, w, h, c) => {
          b(x + 2, y + 3, w, h, 'rgba(0,0,0,.4)');
          b(x, y, w, h, tone(c, 0.55));
          b(x + 2, y + 5, w - 4, h - 7, c);
          for (let i = 12; i < w - 4; i += 12) b(x + i, y + 5, 1, h - 7, tone(c, 0.6));
          b(x + 2, y + 5, w - 4, 2, tone(c, 1.3));
        };
        sofa(5 * T, 9 * T + 1, 52, 18, '#48a0a8');
        sofa(20 * T, 2 * T + 1, 60, 18, '#e8e0d0');
        sofa(32 * T, 2 * T + 1, 64, 18, '#e8a838');
        sofa(34 * T, 22 * T - 3, 64, 18, '#d04878');
        for (const [x, y] of [
          [19 * T, 19 * T],
          [34 * T, 6 * T],
          [37 * T, 18 * T],
        ]) {
          b(x + 2, y + 3, 34, 20, 'rgba(0,0,0,.4)');
          b(x, y, 34, 20, '#4a2410');
          b(x + 1, y + 1, 32, 17, '#8a4c24');
          b(x + 4, y + 4, 8, 6, '#e8e8f0');
          b(x + 18, y + 6, 10, 7, '#30b0c8');
          b(x + 20, y + 8, 6, 3, '#fff');
        }
        const sh = (x, y, w, h) => b(x + 2, y + 3, w, h, 'rgba(0,0,0,.4)'),
          plant = (x, y) => {
            q.fillStyle = 'rgba(0,0,0,.35)';
            q.beginPath();
            q.arc(x + 2, y + 3, 10, 0, TAU);
            q.fill();
            q.fillStyle = '#8a4020';
            q.beginPath();
            q.arc(x, y, 6, 0, TAU);
            q.fill();
            for (let i = 0; i < 9; i++) {
              q.strokeStyle = i % 2 ? '#2f9040' : '#58c050';
              q.lineWidth = 3;
              q.beginPath();
              q.moveTo(x, y);
              q.lineTo(x + Math.cos(i * 0.7) * 11, y + Math.sin(i * 0.7) * 11);
              q.stroke();
            }
          },
          bed = (x, y, c) => {
            sh(x, y, 40, 54);
            b(x, y, 40, 54, '#5a2c18');
            b(x + 2, y + 3, 36, 49, '#f0ece4');
            b(x + 2, y + 18, 36, 34, c);
            b(x + 2, y + 18, 36, 4, tone(c, 1.35));
            for (let i = 26; i < 50; i += 8) b(x + 2, y + i, 36, 1, tone(c, 0.75));
            for (const o of [4, 21]) {
              b(x + o, y + 5, 15, 10, '#fff');
              b(x + o, y + 14, 15, 1, '#b8b0b8');
            }
          };
        // kitchen along the first tiled room
        sh(14 * T, 2 * T, 80, 15);
        b(14 * T, 2 * T, 80, 15, '#30343c');
        b(14 * T, 2 * T, 80, 12, '#d8dce4');
        b(14 * T + 5, 2 * T + 2, 18, 8, '#70808c');
        b(14 * T + 7, 2 * T + 3, 14, 6, '#a8b8c4');
        for (let i = 0; i < 4; i++) {
          q.fillStyle = '#202024';
          q.beginPath();
          q.arc(14 * T + 36 + (i % 2) * 10, 2 * T + 3.5 + fl(i / 2) * 5, 2.4, 0, TAU);
          q.fill();
        }
        b(14 * T + 60, 2 * T, 20, 15, '#f4f4f8');
        b(14 * T + 62, 2 * T + 11, 16, 2, '#9098a4');
        sh(17 * T, 7 * T, 48, 30);
        b(17 * T, 7 * T, 48, 30, '#5c3014');
        b(17 * T + 2, 7 * T + 1, 44, 26, '#a86030');
        b(17 * T + 2, 7 * T + 1, 44, 2, '#d89050');
        for (const [x, y, c] of [
          [8, 8, '#e04040'],
          [22, 14, '#f0f0f0'],
          [36, 8, '#40a0e0'],
        ]) {
          q.fillStyle = '#fff';
          q.beginPath();
          q.arc(17 * T + x, 7 * T + y, 5, 0, TAU);
          q.fill();
          q.fillStyle = c;
          q.beginPath();
          q.arc(17 * T + x, 7 * T + y, 3, 0, TAU);
          q.fill();
        }
        bed(39 * T, 2 * T + 3, '#3868d0');
        sh(30 * T, 8 * T, 54, 32);
        b(30 * T, 8 * T, 54, 32, '#4a2410');
        b(30 * T + 3, 8 * T + 3, 48, 26, '#1c8848');
        b(30 * T + 3, 8 * T + 3, 48, 2, '#105828');
        for (const [x, y, c] of [
          [14, 12, '#fff'],
          [30, 9, '#f03030'],
          [34, 16, '#f0d020'],
          [27, 20, '#3050f0'],
          [40, 13, '#101010'],
        ]) {
          q.fillStyle = c;
          q.beginPath();
          q.arc(30 * T + x, 8 * T + y, 2, 0, TAU);
          q.fill();
        }
        for (const [x, y] of [
          [2.8, 9.8],
          [11.2, 17.2],
          [25.2, 11.2],
          [14.8, 14.9],
          [27.2, 23.2],
          [42.2, 10.2],
          [30.9, 22.9],
          [43.2, 13.9],
        ])
          plant(x * T, y * T);
        sh(36 * T, 14 * T, 90, 10);
        b(36 * T, 13 * T + 2, 90, 16, '#282030');
        for (let i = 0; i < 3; i++) {
          b(36 * T + 4 + i * 29, 13 * T + 4, 24, 11, '#40e0f0');
          b(36 * T + 6 + i * 29, 13 * T + 6, 12, 2, '#e0ffff');
        }
        for (let y = 0; y < MH; y++)
          for (let x = 0; x < MW; x++)
            if (s.m[y][x] === 1) {
              const X = x * T,
                Y = y * T,
                o = (a, d) => (s.m[y + d]?.[x + a] ?? 1) !== 1;
              for (const [w, k] of [
                [8, '#0a0410'],
                [6, '#c8a8a0'],
                [5, '#fff4ec'],
              ]) {
                if (o(-1, 0)) b(X, Y, w, T, k);
                if (o(1, 0)) b(X + T - w, Y, w, T, k);
                if (o(0, -1)) b(X, Y, T, w, k);
                if (o(0, 1)) b(X, Y + T - w, T, w, k);
                for (const [a, d] of [
                  [-1, -1],
                  [1, -1],
                  [-1, 1],
                  [1, 1],
                ])
                  if (o(a, d) && !o(a, 0) && !o(0, d)) b(a < 0 ? X : X + T - w, d < 0 ? Y : Y + T - w, w, w, k);
              }
            }
        return c;
      });
      g.drawImage(map, 0, 0);
      g.drawImage(s.dec, 0, 0);
      const fat = (t, x, y, z, a = 'c') => {
        txt(t, x + 2, y + 2, '#200828', { al: a, s: z });
        txt(t, x + 1, y + 1, '#e02080', { al: a, s: z });
        txt(t, x, y, '#fff', { al: a, s: z });
      };
      const man = (e, k) => {
        const a = e.a,
          x = e.x,
          y = e.y;
        oval(x + 2, y + 3, 12, 10, 'rgba(0,0,0,.42)');
        {
          const st = Math.sin(s.t * 13 + (e.wt ?? 0) * 3) * (k === 'hero' ? (hyp(h.vx, h.vy) > 9 ? 1 : 0) : 0.8) * 6;
          for (const o of [-1, 1]) {
            const u = o * st;
            oval(x + Math.cos(a) * u - Math.sin(a) * o * 4.5, y + Math.sin(a) * u + Math.cos(a) * o * 4.5, 3.4, 3.4, '#1c1024');
          }
        }
        if (e.gun !== false) {
          const L = k === 'hero' && s.gun !== 'PISTOL' ? 24 : 18;
          line(x + Math.cos(a) * 7, y + Math.sin(a) * 7, x + Math.cos(a) * L, y + Math.sin(a) * L, '#101018', 4.4);
          line(x + Math.cos(a) * 8, y + Math.sin(a) * 8, x + Math.cos(a) * (L - 1), y + Math.sin(a) * (L - 1), '#98a0ac', 2);
        }
        put(body(k), x, y, { a: a - Math.PI / 2 });
      };
      for (const k of s.k) {
        const y = k.y + Math.sin(s.t * 5) * 1.5,
          L = k.k === 'SHOTGUN' ? 13 : 11;
        oval(k.x + 1, k.y + 7, 13, 3, 'rgba(0,0,0,.4)');
        line(k.x - L, y + 3, k.x + L, y - 3, '#101018', 6);
        line(k.x - L + 1, y + 3, k.x - L + 8, y + 1, '#c07030', 3.4);
        line(k.x - L + 8, y + 1, k.x + L - 1, y - 3, '#d0d8e4', 2.4);
        if (k.k !== 'SHOTGUN') line(k.x + 1, y, k.x + 3, y + 7, '#707884', 3);
        if (hyp(k.x - h.x, k.y - h.y) < 90) fat(k.k, k.x, y - 18, 1);
      }
      for (const e of s.e) man(e, e.k);
      if (s.dt <= 0) {
        man(h, 'hero');
        if (h.muz > 0) disc(h.x + Math.cos(h.a) * 19, h.y + Math.sin(h.a) * 19, 6, '#fff8b0');
      }
      for (const p of s.p) dot(p.x, p.y, 2, 2, p.c);
      for (const b of s.b) {
        const x = Math.sin(b.a) * 7,
          y = Math.cos(b.a) * 7;
        line(b.x - Math.cos(b.a) * 26, b.y - Math.sin(b.a) * 26, b.x, b.y, 'rgba(111,245,208,.55)', 2);
        line(b.x - x, b.y + y, b.x + x, b.y - y, '#fff', 2);
      }
      for (const q of s.eb) line(q.x, q.y, q.x - q.vx * 0.05, q.y - q.vy * 0.05, '#fff060', 2);
      for (const p of s.pop) fat(p.t, p.x, p.y - 10, 1);
      g.restore();
      g.fillStyle = 'rgba(0,0,0,.10)';
      for (let y = 0; y < 270; y += 2) g.fillRect(0, y, 480, 1);
      fat(`${s.score}PTS`, 470, 9, 2, 'r');
      if (s.combo > 1) fat(`${s.combo}X COMBO`, 470, 30, 1, 'r');
      fat(s.gun, 10, 238, 1, 'l');
      fat(`${s.e.length} LEFT`, 10, 252, 1, 'l');
      if (s.dt > 0) {
        box(0, 108, 480, 48, 'rgba(10,2,20,.72)');
        fat('AGAIN', 240, 121, 3);
      }
    },
  });
}
