// 1986, after Ikari Warriors
import {
  TAU, rng, R, setR, rr, sfx, g, CAM, world, box, dot, disc, oval, put, txt, gel, jel, mk,
  add, bits, sweep, chunks, shot, spit, hurt, walk, aimOf, herd, carve, thumb, noise, vn, blink, STOPS, shatter, clamp,
  hyp, lerp, fl, ri, C2, once, touch,
} from './core.js?v=198';
{
  const LEN = 900,
    B86 = { lv: 4, di: 0.6, ol: '#04041c' };
  STOPS.push({
    year: 1986,
    name: 'UPRIVER',
    after: 'Ikari Warriors',
    rule: 'MARCH NORTH. SPACE THROWS.',
    td: 'The tank is a jelly you climb inside. Their shots bite holes in it until it falls off you.',
    view: [216, 288],
    wave: 'square',
    secs: 36,
    make() {
      const s = mk(108, LEN - 40, {
        far: LEN,
        gren: 49,
        ammo: 99,
        lob: [],
        sq: [860, 815, 770, 725, 680, 630, 580, 540, 500, 460, 420, 380, 340, 300, 250, 200, 150].map((y) => ({ y })),
      });
      s.h.r = 6;
      s.k.push({ k: 'tank', x: 120, y: 520, r: 14 }, { k: 'TWIN SHOT', x: 74, y: 790, r: 9 }, { k: 'LONG SHOT', x: 146, y: 690, r: 9 });
      for (const [x, y] of [
        [70, 742],
        [148, 650],
        [66, 300],
        [150, 236],
      ])
        s.e.push({ gn: true, x, y, r: 8, v: 0, cd: 1.5, ph: 0, ox: 0, hp: 4 });
      s.foe = { big: true, x: 108, y: 330, r: 15, pw: 1, cd: 2, a: 1.57, j: jel(gel('weeva', 't', 38, B86), 2) };
      s.e.push(s.foe);
      return s;
    },
    wet(x, y, r) {
      return y + r > 408 && y - r < 446 && (x - r < 84 || x + r > 132);
    },
    ed(y) {
      return [22 + vn(y * 0.03, 3) * 20, 194 - vn(y * 0.03, 9) * 20];
    },
    step(s, dt, I) {
      const h = s.h,
        [L, Rr] = this.ed(h.y);
      walk(s, I, dt, s.tank ? 50 : 60, null, (x, y, r) => this.wet(x, y, r - 2));
      h.x = clamp(h.x, L + 6, Rr - 6);
      h.y = clamp(h.y, 20, Math.min(LEN - 12, s.far + 200));
      s.far = Math.min(s.far, h.y);
      h.a = hyp(I.ax, I.ay) > 0.1 ? aimOf(I) : h.a;
      if (I.fire && h.cd <= 0) {
        if (s.tank) {
          h.cd = 0.34;
          shot(s, h.x + Math.cos(h.a) * 16, h.y + Math.sin(h.a) * 16, h.a, 230, { r: 5, d: 5, shell: 1 });
          sfx(90, 30, 0.25, 0.1);
        } else {
          h.cd = 0.12;
          for (const o of s.twin ? [-3.5, 3.5] : [0])
            shot(s, h.x + Math.cos(h.a) * 8 - Math.sin(h.a) * o, h.y + Math.sin(h.a) * 8 + Math.cos(h.a) * o, h.a, s.long ? 280 : 230, {
              l: s.long ? 0.72 : 0.5,
            });
          sfx(500, 200, 0.05, 0.03);
        }
      }
      if (I.act && !(s.gc > 0) && !s.tank) {
        s.gc = 0.7;
        s.gren--;
        s.lob.push({ x: h.x, y: h.y, tx: h.x + Math.cos(h.a) * 74, ty: h.y + Math.sin(h.a) * 74, t: 0 });
      }
      s.gc = (s.gc ?? 0) - dt;
      const blast = (x, y, r) => {
        s.boom = [...(s.boom ?? []), { x, y, t: 0, r }];
        s.shake = 4;
        sfx(90, 25, 0.4, 0.12, 'sawtooth');
        for (const e of s.e)
          if (e.big) {
            if (hyp(e.x - x, e.y - y) < r + 14) {
              carve(s, e, { x: e.x + rr(-8, 8), y: e.y + rr(-8, 8), a: rr(0, 6) }, 9, { by: 2, up: 80 });
              if (e.j.n < e.j.n0 * 0.55 && !e.dead) {
                e.dead = true;
                shatter(s, e);
                add(s, 2000, e.x, e.y);
              }
            }
          } else if (hyp(e.x - x, e.y - y) < r + 6) {
            e.dead = true;
            add(s, 100);
            bits(s, e.x, e.y, ['#3050e0', '#e0b080', '#101040'], 9, 90);
          }
      };
      for (const l of s.lob) {
        l.t += dt * 1.7;
        if (l.t >= 1) {
          l.dead = true;
          blast(l.tx, l.ty, 26);
        }
      }
      s.lob = s.lob.filter((l) => !l.dead);
      for (const b of s.boom ?? []) b.t += dt * 2.2;
      s.boom = (s.boom ?? []).filter((b) => b.t < 1);
      for (const q of s.sq)
        if (!q.done && h.y < q.y + 40) {
          q.done = true;
          const n = 11 + ri(0, 5),
            side = R() < 0.4;
          for (let i = 0; i < n; i++)
            s.e.push({
              x: side ? rr(40, 176) : 60 + (i % 4) * 28,
              y: h.y - 200 - fl(i / 4) * 17 - (h.y - 200 - fl(i / 4) * 17 > 400 && h.y - 200 - fl(i / 4) * 17 < 452 ? 56 : 0),
              r: 6,
              v: rr(34, 48),
              cd: rr(0.6, 2.4),
              ph: rr(0, 6),
              ox: rr(-30, 30),
            });
        }
      for (const e of s.e) {
        if (e.gn || e.big) {
          const d = hyp(h.x - e.x, h.y - e.y),
            A = Math.atan2(h.y - e.y, h.x - e.x);
          e.a = A;
          if (e.y > h.y + 130) {
            e.dead = true;
            continue;
          }
          if (d > 185) continue;
          e.cd -= dt;
          if (e.big) {
            e.x += clamp(h.x - e.x, -1, 1) * 16 * dt;
            if (d > 90) e.y += 9 * dt;
            e.y = Math.min(e.y, 392);
          }
          if (e.cd < 0) {
            e.cd = e.big ? 1.7 : e.n === 2 ? 1.6 : 0.16;
            e.n = ((e.n ?? 0) + 1) % 3;
            spit(
              s,
              e.x + Math.cos(A) * (e.big ? 20 : 9),
              e.y + Math.sin(A) * (e.big ? 20 : 9),
              A,
              e.big ? 100 : 115,
              e.big ? { r: 4.5, big: 1 } : {},
            );
            sfx(e.big ? 110 : 300, 50, 0.12, 0.05);
          }
          if (touch(e, h, e.big ? 4 : -2)) {
            if (s.tank && !e.big) {
              e.dead = true;
              add(s, 300);
            } else hurt(s);
          }
          continue;
        }
        const d = herd(s, e, h.x + e.ox, h.y, e.v, dt, 14, (x, y, r) => this.wet(x, y, r));
        const [l, r] = this.ed(e.y);
        e.x = clamp(e.x, l + 5, r - 5);
        e.cd -= dt;
        e.a = Math.atan2(h.y - e.y, h.x - e.x);
        if (e.cd < 0 && d < 190 && e.y > h.y - 190) {
          e.cd = rr(1.3, 2.6);
          spit(s, e.x, e.y, e.a, 86);
        }
        if (touch(e, h, s.tank ? 8 : -3)) {
          if (s.tank) {
            e.dead = true;
            add(s, 100);
            bits(s, e.x, e.y, ['#3050e0', '#e0b080'], 9, 90);
          } else hurt(s);
        }
      }
      for (const b of s.b)
        for (const e of s.e)
          if (!b.dead && !e.dead && touch(b, e, e.big ? 5 : 1)) {
            if (e.big) {
              if (!carve(s, e, b, b.shell ? 9 : 4, { up: 60, by: b.shell ? 2 : 1 })) continue;
              b.dead = true;
              bits(s, b.x, b.y, ['#6060ff', '#c0c0ff'], 5, 90);
              sfx(130, 60, 0.07, 0.05);
              if (e.j.n < e.j.n0 * 0.55) {
                e.dead = true;
                shatter(s, e);
                blast(e.x, e.y, 26);
                add(s, 2000, e.x, e.y);
              }
              continue;
            }
            if (!b.shell) b.dead = true;
            if (e.gn && !b.shell && --e.hp > 0) {
              bits(s, b.x, b.y, '#d8b070', 4, 60);
              continue;
            }
            e.dead = true;
            add(s, 100);
            bits(s, e.x, e.y, ['#3050e0', '#e0b080', '#101040'], 9, 90);
            sfx(200, 60, 0.12, 0.05);
            if (b.shell && --b.d <= 0) {
              b.dead = true;
              blast(b.x, b.y, 22);
            }
          }
      for (const b of s.b)
        if (b.shell && b.l < 0.2 && !b.dead) {
          b.dead = true;
          blast(b.x, b.y, 22);
        }
      for (const q of s.eb)
        if (s.tank ? hyp(q.x - h.x, q.y - h.y) < 19 : touch(q, h, -1)) {
          q.dead = true;
          if (s.tank) {
            q.a = Math.atan2(q.vy, q.vx);
            const T = { j: s.tank, x: h.x, y: h.y, pw: 1 };
            carve(s, T, q, 4.6, { up: 60 });
            bits(s, q.x, q.y, ['#40d040', '#c0ff90'], 6, 80);
            sfx(160, 90, 0.08, 0.06);
            if (s.tank.n < s.tank.n0 * 0.5) {
              shatter(s, T);
              s.tank = null;
              h.inv = 1.4;
              add(s, 0, h.x, h.y - 14, 'OUT!');
            }
          } else hurt(s);
        }
      for (const k of s.k)
        if (touch(k, h, 2)) {
          k.dead = true;
          if (k.k !== 'tank') {
            if (k.k === 'TWIN SHOT') s.twin = true;
            else s.long = true;
            add(s, 500, k.x, k.y - 10, k.k);
            sfx(500, 1300, 0.25, 0.08);
            continue;
          }
          s.tank = jel(gel('sludge', 't', 34, B86), 2);
          add(s, 0, h.x, h.y - 20, 'GET IN');
          sfx(200, 800, 0.4, 0.08);
        }
      sweep(s);
      if (h.y < 60) s.over = true;
    },
    bot(s) {
      const h = s.h,
        t = s.k.find((k) => h.y < k.y + 90 && h.y > k.y - 20);
      const I = thumb(s, t ? t : { x: 108, y: h.y - 60 }, s.tank ? [] : [...s.e, ...s.eb], {
        see: 30,
        fear: 1.2,
        range: s.tank ? 170 : 135,
      });
      if (!s.tank && s.e.filter((e) => hyp(e.x - h.x, e.y - h.y) < 95).length > 3) I.act = true;
      const c = s.e.filter((e) => hyp(e.x - h.x, e.y - h.y) < 130).length;
      if (c > 1 && !t) I.my = Math.max(I.my, s.tank ? -0.4 : c > 3 ? 0.1 : -0.3);
      return I;
    },
    draw(s) {
      const h = s.h;
      CAM.y = Math.round(clamp(Math.min(s.far + 40, h.y + 40) - 190, 0, LEN - 288));
      world();
      const map = once('m86', () => {
        const r0 = R;
        setR(rng(5));
        const c = noise(216, LEN, (x, y) => {
            const v = vn(x * 0.7, y * 0.7),
              p = (x * 7 + y * 13) % 17 < 2 ? 0.75 : 1;
            return [(96 + v * 22) * p, (72 + v * 18) * p, (8 + v * 8) * p];
          }),
          q = C2(c);
        const fern = (x, y, k = 1) => {
          q.fillStyle = '#0c3008';
          q.fillRect(x - 4 * k, y + 1, 9 * k, 3);
          for (let i = -3; i <= 3; i++) {
            q.strokeStyle = i % 2 ? '#2c7010' : '#58a020';
            q.lineWidth = 1.4;
            q.beginPath();
            q.moveTo(x, y + 2);
            q.quadraticCurveTo(x + i * 1.6 * k, y - 5 * k, x + i * 2.6 * k, y - (3 - Math.abs(i)) * 1.4 * k);
            q.stroke();
          }
        };
        for (let y = 24; y < LEN; y += 26)
          for (let i = 0; i < 4; i++) {
            const x = 40 + ((i * 47 + y * 3) % 138),
              Y = y + rr(-6, 6);
            if ((i + y) % 3) fern(x, Y);
            else {
              q.fillStyle = '#3c2c04';
              q.fillRect(x - 3, Y - 2, 7, 5);
              q.fillStyle = '#6c5410';
              q.fillRect(x - 2, Y - 2, 5, 2);
            }
          }
        for (let y = 404; y < 450; y++)
          for (let x = 0; x < 216; x++) {
            const e = Math.min(y - 404, 449 - y) + vn(x * 0.2, y * 0.1) * 5 - 2.5;
            if (e < 0) continue;
            const w = (x + fl(vn(x * 0.08, y * 0.3) * 14) + y * 5) % 19;
            q.fillStyle = e < 2 ? '#d0b868' : e < 4 ? '#58b0e8' : w < 5 ? '#58a0f0' : w < 7 ? '#a8e0ff' : '#1848c0';
            q.fillRect(x, y, 1, 1);
          }
        q.fillStyle = '#2c1804';
        q.fillRect(80, 398, 56, 58);
        for (let y = 399; y < 455; y += 5) {
          q.fillStyle = '#a86c28';
          q.fillRect(82, y, 52, 4);
          q.fillStyle = '#d89c48';
          q.fillRect(82, y, 52, 1);
          q.fillStyle = '#583408';
          q.fillRect(100 + ((y * 7) % 20), y, 1, 4);
        }
        for (const x of [79, 133]) {
          q.fillStyle = '#402408';
          q.fillRect(x, 392, 4, 70);
          q.fillStyle = '#c08838';
          for (let y = 392; y < 462; y += 14) q.fillRect(x, y, 4, 5);
        }
        for (const [x, y] of [
          [58, 826],
          [160, 760],
          [52, 596],
          [164, 566],
          [100, 480],
          [60, 368],
          [160, 340],
          [104, 180],
          [58, 140],
        ]) {
          q.fillStyle = '#201c10';
          q.beginPath();
          q.ellipse(x + 2, y + 6, 13, 6, 0, 0, TAU);
          q.fill();
          for (const [a, b, r, c] of [
            [0, 0, 11, '#585048'],
            [-1, -2, 9, '#888070'],
            [-3, -4, 5, '#c0b8a0'],
            [8, 4, 6, '#484038'],
            [7, 2, 4, '#807868'],
          ]) {
            q.fillStyle = c;
            q.beginPath();
            q.ellipse(x + a, y + b, r, r * 0.75, 0, 0, TAU);
            q.fill();
          }
        }
        for (const Y of [700, 210]) {
          q.strokeStyle = '#181000';
          q.lineWidth = 2;
          q.beginPath();
          q.moveTo(20, Y);
          for (let x = 20; x < 200; x += 7) q.lineTo(x, Y + rr(-4, 4));
          q.stroke();
        }
        for (let y = 0; y < LEN; y += 9) {
          const [l, r] = this.ed(y);
          for (const [x, sd] of [
            [l, -1],
            [r, 1],
          ]) {
            q.fillStyle = '#0a2004';
            q.fillRect(sd < 0 ? 0 : x + 2, y - 5, sd < 0 ? x - 2 : 216, 12);
          }
        }
        for (const pass of [0, 1])
          for (let y = -10; y < LEN + 30; y += pass ? 34 : 19) {
            const [l, r] = this.ed(y);
            for (const [x, sd] of [
              [l, 1],
              [r, -1],
            ]) {
              const X = x - sd * (pass ? 22 : 12),
                Y = y + rr(-6, 6),
                n = pass ? 7 : 5;
              for (let i = 0; i < n; i++) {
                const a = (i / (n - 1) - 0.5) * 2.7 + rr(-0.15, 0.15),
                  L = rr(17, 27) * (pass ? 1.25 : 0.9),
                  ex = X + sd * Math.cos(a) * L,
                  ey = Y + Math.sin(a) * L + 6,
                  mx = X + sd * Math.cos(a) * L * 0.55,
                  my = Y + Math.sin(a) * L * 0.55 - 7;
                for (const [w, c, o] of [
                  [8, '#06200a', 2],
                  [6, '#1c5408', 0],
                  [4, i % 2 ? '#48901c' : '#5ca824', -1],
                  [1.4, '#a0d850', -2],
                ]) {
                  q.strokeStyle = c;
                  q.lineWidth = w;
                  q.lineCap = 'round';
                  q.beginPath();
                  q.moveTo(X, Y + o);
                  q.quadraticCurveTo(mx, my + o, lerp(mx, ex, w > 5 ? 1 : 0.8), lerp(my, ey, w > 5 ? 1 : 0.8) + o);
                  q.stroke();
                }
              }
              q.fillStyle = '#28600c';
              q.beginPath();
              q.arc(x + sd * 2, Y + 9, 5, 0, TAU);
              q.fill();
              q.fillStyle = '#70a83c';
              q.beginPath();
              q.arc(x + sd, Y + 8, 3, 0, TAU);
              q.fill();
            }
          }
        setR(r0);
        return c;
      });
      g.drawImage(map, 0, 0);
      for (const [x, y] of [
        [70, 742],
        [148, 650],
        [66, 300],
        [150, 236],
      ])
        for (let r = 0; r < 2; r++)
          for (let i = 0; i < 4 - r; i++) {
            const X = x - 17 + i * 11 + r * 5,
              Y = y + 11 - r * 5;
            oval(X, Y + 1, 7, 4, '#302008');
            oval(X, Y, 6, 3, '#c0a060');
            box(X - 3, Y - 2, 5, 1, '#e8d8a0');
          }
      for (const k of s.k) {
        if (k.k !== 'tank') {
          const on = fl(s.t * 6) % 2;
          oval(k.x, k.y + 8, 8, 3, 'rgba(0,0,0,.5)');
          box(k.x - 8, k.y - 8, 16, 15, '#000');
          box(k.x - 7, k.y - 7, 14, 13, on ? '#f03020' : '#f8a020');
          box(k.x - 5, k.y - 5, 10, 9, '#fff8d0');
          txt(k.k[0], k.x - 2, k.y - 4, '#c01010');
          continue;
        }
        oval(k.x + 3, k.y + 5, 18, 15, 'rgba(0,0,0,.5)');
        put(gel('sludge', 't', 34, B86), k.x, k.y);
        disc(k.x, k.y, 7, '#083008');
        if (fl(s.t * 4) % 2) txt('GET IN', k.x, k.y - 28, '#fff', { al: 'c', sh: '#000' });
      }
      const gun = (x, y, a, c) => {
        for (let i = 3; i < 11; i++) dot(x + Math.cos(a) * i, y + Math.sin(a) * i, 2, 2, c);
      };
      for (const e of [...s.e].sort((a, b) => a.y - b.y)) {
        if (e.big) {
          oval(e.x + 3, e.y + 5, 20, 16, 'rgba(0,0,0,.5)');
          box(e.x - 20, e.y - 15, 7, 32, '#101030');
          box(e.x + 13, e.y - 15, 7, 32, '#101030');
          for (let i = 0; i < 8; i++) {
            const v = i * 4 + (fl(s.t * 8) % 4) - 14;
            box(e.x - 19, e.y + v, 5, 2, '#5058a8');
            box(e.x + 14, e.y + v, 5, 2, '#5058a8');
          }
          put(e.j.c, e.x, e.y);
          for (let i = 4; i < 23; i++) dot(e.x + Math.cos(e.a) * i - 1, e.y + Math.sin(e.a) * i - 1, 5, 5, '#080820');
          for (let i = 4; i < 23; i++) dot(e.x + Math.cos(e.a) * i, e.y + Math.sin(e.a) * i, 3, 3, '#a0a0ff');
          continue;
        }
        oval(e.x + 1, e.y + 7, 6, 3, 'rgba(0,0,0,.5)');
        const st = fl(s.t * 8 + e.ph) % 2;
        dot(e.x - 4, e.y + 5 + st, 3, 3, '#0c0c30');
        dot(e.x + 2, e.y + 6 - st, 3, 3, '#0c0c30');
        put(gel('angler', 'c', 16, { ...B86, dark: 0.95 }), e.x, e.y);
        dot(e.x - 6, e.y - 6, 13, 2, e.gn ? '#581008' : '#101048');
        dot(e.x - 3, e.y - 9, 7, 3, e.gn ? '#d83020' : '#2838b0');
        gun(e.x, e.y + 1, e.a ?? 0, '#101018');
        dot(e.x - 4, e.y - 2, 9, 3, '#e0b080');
        dot(e.x - 3, e.y - 1, 2, 1, '#000');
        dot(e.x + 2, e.y - 1, 2, 1, '#000');
      }
      if (s.tank) {
        oval(h.x + 4, h.y + 6, 19, 16, 'rgba(0,0,0,.5)');
        put(s.tank.c, h.x, h.y + (fl(s.t * 12) % 2));
        put(gel('hero', 'c', 13, { lv: 5, ol: '#000' }), h.x, h.y);
        for (let i = 7; i < 21; i++) {
          dot(h.x + Math.cos(h.a) * i - 1, h.y + Math.sin(h.a) * i - 1, 4, 4, '#0c3008');
        }
        for (let i = 7; i < 21; i++) dot(h.x + Math.cos(h.a) * i, h.y + Math.sin(h.a) * i, 2, 2, '#80e060');
      } else if (!blink(s)) {
        oval(h.x + 1, h.y + 8, 7, 3, 'rgba(0,0,0,.5)');
        const st = fl(s.t * 9) % 2;
        dot(h.x - 4, h.y + 6 + st, 3, 3, '#200');
        dot(h.x + 2, h.y + 7 - st, 3, 3, '#200');
        put(gel('hero', 'c', 17, { lv: 5, ol: '#000' }), h.x, h.y);
        dot(h.x - 7, h.y - 4, 15, 2, '#e02020');
        gun(h.x, h.y + 2, h.a, '#181820');
      }
      chunks(s);
      for (const p of s.p) dot(p.x, p.y - p.z * 0.3, 2, 2, p.c);
      for (const q of s.eb) {
        const z = q.big ? 2 : 0;
        disc(q.x, q.y, 3.2 + z, '#101010');
        disc(q.x, q.y, 2.2 + z, q.big ? '#ff8030' : '#fff');
      }
      for (const b of s.b)
        if (b.shell) {
          disc(b.x, b.y, 4, '#c05000');
          disc(b.x, b.y, 2.4, '#fff0a0');
        } else {
          dot(b.x - 1, b.y - 1, 3, 3, '#fff');
        }
      for (const l of s.lob) {
        const x = lerp(l.x, l.tx, l.t),
          y = lerp(l.y, l.ty, l.t);
        oval(x, y, 3, 2, 'rgba(0,0,0,.5)');
        disc(x, y - Math.sin(l.t * 3.14) * 26, 3, '#c0c0c8');
      }
      for (const b of s.boom ?? []) {
        const r = b.r * Math.min(1, b.t * 2.4);
        for (let i = 0; i < 9; i++) {
          const a = i * 2.4 + b.x,
            d = r * 0.62 * (((i * 7) % 5) / 5);
          disc(b.x + Math.cos(a) * d, b.y + Math.sin(a) * d, r * 0.5 * (1.1 - b.t), b.t > 0.6 ? '#502000' : i % 3 ? '#ff7000' : '#fff0a0');
        }
      }
      for (const p of s.pop) txt(p.t, p.x, p.y, '#fff', { al: 'c', sh: '#000' });
      CAM.y = 0;
      world();
      box(0, 0, 216, 17, '#000');
      txt('HI-SCORE', 92, 1, '#b8b8d8', { al: 'c', fat: 1 });
      txt(s.score, 76, 9, '#b8b8d8', { al: 'r', fat: 1 });
      txt('30000', 140, 9, '#b8b8d8', { al: 'r', fat: 1 });
      box(0, 18, 18, 44, '#000');
      disc(9, 26, 4, '#a0a0b0');
      box(7, 20, 4, 3, '#d0d0e0');
      txt(s.gren, 3, 32, '#b8b8d8');
      box(3, 44, 11, 3, '#a0a0b0');
      box(5, 47, 3, 4, '#a0a0b0');
      txt(99, 3, 53, '#b8b8d8');
    },
  });
}
