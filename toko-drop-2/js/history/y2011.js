// 2011, after The Binding of Isaac
import {
  TAU, R, rr, cv, tone, MINT, sfx, g, box, disc, oval, line, put, word, gel, white, jel, slit,
  mk, add, bits, lump, sweep, chunks, shot, spit, hurt, walk, near, herd, carve, thumb, noise, vn, blink, STOPS,
  rend, shatter, clamp, hyp, lerp, fl, C2, once, touch,
} from './core.js?v=198';
{
  const VX = 720,
    VY = 468,
    B11 = [74, 116, 646, 424],
    INK = '#140c08',
    ink = (kind, px, o = {}) => gel(kind, 'c', px * 2, { ol: INK, ow: 5, sat: 0.62, dark: 0.92, ...o }),
    DR = { x: 660, y: 270 };
  const heart = (x, y, z, c) => {
    g.beginPath();
    g.moveTo(x, y + z * 0.9);
    g.bezierCurveTo(x - z * 1.5, y, x - z * 0.9, y - z, x, y - z * 0.25);
    g.bezierCurveTo(x + z * 0.9, y - z, x + z * 1.5, y, x, y + z * 0.9);
    g.fillStyle = c;
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 3;
    g.stroke();
  };
  STOPS.push({
    year: 2011,
    name: 'DOWNSTAIRS',
    after: 'The Binding of Isaac',
    rule: 'THE DOORS LOCK. TEARS FLY FOUR WAYS.',
    td: 'The item is CORKSCREW. And the boss, cut at the waist, keeps hopping on its lower half.',
    view: [VX, VY],
    hd: 1,
    wave: 'sine',
    secs: 60,
    make() {
      const s = mk(130, 270, { room: 0, cork: false, dec: cv(VX, VY) });
      s.h.r = 13;
      this.fill(s);
      return s;
    },
    fill(s) {
      s.e = [];
      s.b = [];
      s.eb = [];
      s.k = [];
      s.rt = 0;
      s.dec = cv(VX, VY);
      const n = s.room;
      s.rocks = [
        [
          [230, 160],
          [272, 160],
          [230, 196],
          [500, 380],
          [542, 380],
          [520, 164],
          [250, 380],
        ],
        [
          [104, 146],
          [146, 146],
          [104, 392],
          [616, 392],
          [574, 392],
          [616, 146],
        ],
        [
          [160, 172],
          [202, 172],
          [560, 172],
          [160, 376],
          [518, 376],
          [560, 376],
          [360, 150],
          [360, 396],
        ],
        [
          [106, 146],
          [614, 146],
          [106, 392],
          [614, 392],
        ],
      ][n];
      const f = (k, c, o) => {
        for (let i = 0; i < c; i++) {
          let x, y;
          do {
            x = rr(300, 610);
            y = rr(150, 390);
          } while (this.solid(s)(x, y, 24));
          s.e.push({ x, y, k, a: rr(0, 6), cd: rr(0.6, 2), ph: rr(0, 6), ...o });
        }
      };
      if (n === 0) {
        f('fly', 6, { r: 8, hp: 1, v: 62 });
        f('walk', 3, { r: 17, hp: 3, v: 46 });
        f('spid', 3, { r: 9, hp: 1, v: 0 });
      }
      if (n === 1) s.k.push({ x: 360, y: 262, r: 16, k: 'item' });
      if (n === 2) {
        f('fly', 5, { r: 8, hp: 1, v: 70 });
        f('walk', 3, { r: 17, hp: 3, v: 54 });
        f('spit', 1, { r: 17, hp: 4, v: 0 });
        f('spid', 3, { r: 9, hp: 1, v: 0 });
      }
      if (n === 3)
        s.e.push(
          (s.boss = {
            big: true,
            k: 'boss',
            x: 470,
            y: 270,
            r: 58,
            pw: 1,
            j: jel(ink('hoppa', 82, { sat: 0.8 }), 3),
            z: 0,
            vz: 0,
            cd: 1,
            kind: 'whole',
          }),
        );
    },
    solid(s) {
      return (x, y, r) => s.rocks.some(([a, b]) => Math.abs(x - a) < 20 + r * 0.7 && Math.abs(y - b) < 18 + r * 0.6);
    },
    goo(s, x, y, c, n = 8, r = 18) {
      const q = C2(s.dec);
      q.globalAlpha = 0.6;
      for (let i = 0; i < n; i++) {
        q.fillStyle = tone(c, rr(0.35, 0.6));
        q.beginPath();
        q.ellipse(x + rr(-r, r) * R(), y + rr(-r, r) * 0.7 * R(), rr(2, r * 0.45), rr(2, r * 0.3), 0, 0, TAU);
        q.fill();
      }
      q.globalAlpha = 1;
    },
    step(s, dt, I) {
      const h = s.h,
        sol = this.solid(s);
      if (s.slide > 0) {
        s.slide -= dt * 1.7;
        if (s.slide <= 0) {
          s.room++;
          this.fill(s);
          h.x = 100;
          h.inv = 0.8;
        }
        return;
      }
      if (s.hold > 0) {
        s.hold -= dt;
        return;
      }
      s.rt += dt;
      walk(s, I, dt, 128, B11, sol);
      if (Math.abs(I.ax) > Math.abs(I.ay)) h.a = I.ax > 0 ? 0 : Math.PI;
      else if (I.ay) h.a = I.ay > 0 ? Math.PI / 2 : -Math.PI / 2;
      s.face = I.fire ? h.a : hyp(I.mx, I.my) > 0.2 ? Math.atan2(I.my, I.mx) : Math.PI / 2;
      if (I.fire && h.cd <= 0) {
        h.cd = s.cork ? 0.22 : 0.26;
        for (const f of s.cork ? [0, Math.PI] : [null]) {
          shot(s, h.x + Math.cos(h.a) * 14, h.y - 8 + Math.sin(h.a) * 14, h.a, 245, { r: 7, l: 0.95, cork: f });
          const b = s.b.at(-1);
          b.vx += h.vx * 0.3;
          b.vy += h.vy * 0.3;
        }
        sfx(520, 260, 0.1, 0.05);
      }
      for (const e of s.e) {
        const d = hyp(h.x - e.x, h.y - e.y) || 1;
        if (e.k === 'fly') {
          e.a += rr(-6, 6) * dt;
          e.x = clamp(e.x + (((h.x - e.x) / d) * e.v + Math.cos(e.a * 3) * 46) * dt, 84, 636);
          e.y = clamp(e.y + (((h.y - e.y) / d) * e.v + Math.sin(e.a * 3) * 46) * dt, 120, 418);
        } else if (e.k === 'spid') {
          e.cd -= dt;
          if (e.cd < 0) {
            e.cd = rr(0.5, 1.3);
            e.a = Math.atan2(h.y - e.y, h.x - e.x) + rr(-0.9, 0.9);
            e.go = 0.28;
          }
          e.go = (e.go ?? 0) - dt;
          if (e.go > 0) {
            const x = e.x + Math.cos(e.a) * 210 * dt,
              y = e.y + Math.sin(e.a) * 210 * dt;
            if (!sol(x, y, 6)) {
              e.x = clamp(x, 84, 636);
              e.y = clamp(y, 126, 414);
            }
          }
        } else if (e.k === 'walk') herd(s, e, h.x, h.y, e.v, dt, 38, sol);
        else if (e.k === 'spit') {
          e.cd -= dt;
          if (e.cd < 0) {
            e.cd = 2;
            const a = Math.atan2(h.y - e.y, h.x - e.x);
            for (const o of [-0.2, 0.2]) spit(s, e.x, e.y - 6, a + o, 135, { r: 6, l: 2.6 });
            e.pump = 0.3;
            sfx(200, 90, 0.15, 0.05);
          }
          e.pump = (e.pump ?? 0) - dt;
        } else {
          e.cd -= dt;
          if (e.z <= 0 && e.cd < 0) {
            e.vz = e.kind === 'whole' ? 330 : 270;
            e.z = 0.1;
            const w = e.kind === 'top' ? 0.35 : 1;
            e.jx = clamp(h.x + rr(-40, 40), 130, 590) - e.x;
            e.jy = clamp(h.y + rr(-20, 20), 170, 390) - e.y;
            e.k2 = w;
          }
          if (e.z > 0) {
            const T = e.kind === 'whole' ? 1.1 : 0.9;
            e.z += e.vz * dt;
            e.vz -= 600 * dt;
            e.x = clamp(e.x + (e.jx / T) * dt * e.k2, 110, 610);
            e.y = clamp(e.y + (e.jy / T) * dt * e.k2, 150, 400);
            if (e.z <= 0) {
              e.z = 0;
              e.cd = e.kind === 'legs' ? 0.28 : e.kind === 'whole' ? 0.75 : 0.9;
              e.sq = 0.3;
              s.shake = 6;
              sfx(80, 30, 0.3, 0.12);
              if (e.kind !== 'legs') {
                const n = e.kind === 'whole' ? 10 : 6;
                for (let i = 0; i < n; i++) spit(s, e.x, e.y, (i / n) * TAU + s.t, 110, { r: 6, l: 2.6 });
                if (s.e.filter((o) => o.k === 'fly').length < 4)
                  for (const o of [-1, 1])
                    s.e.push({ k: 'fly', x: e.x + o * 40, y: e.y, r: 8, hp: 1, v: 66, a: rr(0, 6), cd: 1, ph: rr(0, 6) });
              }
            }
          }
          e.sq = (e.sq ?? 0) - dt;
          if (e.z < 24 && Math.abs(e.x - h.x) < e.j.w * 0.27 && Math.abs(e.y - h.y) < 24) hurt(s);
          continue;
        }
        if (touch(e, h, -7)) hurt(s, { push: 60 });
      }
      for (const b of s.b) {
        if (b.cork != null) {
          const w = Math.cos(s.t * 13 + b.cork) * 240 * dt;
          b.x += Math.abs(Math.sin(b.a)) * w;
          b.y += Math.abs(Math.cos(b.a)) * w;
        }
        if (b.x < 70 || b.x > 650 || b.y < 98 || b.y > 430 || (b.cork == null && sol(b.x, b.y + 4, 0))) {
          b.dead = true;
          bits(s, b.x, b.y, MINT, 6, 90);
          continue;
        }
        for (const e of s.e)
          if (!b.dead && !e.dead) {
            if (e.big) {
              if (hyp(b.x - e.x, b.y - (e.y - e.z)) > e.j.w * 0.55) continue;
              e.lift = e.z;
              if (!carve(s, e, b, 11, { up: 90 })) continue;
              b.dead = true;
              bits(s, b.x, b.y, ['#e08070', MINT], 7, 140, { r: 3 });
              this.goo(s, e.x + rr(-20, 20), e.y + 34, '#b04040', 3, 16);
              add(s, 50);
              sfx(150, 80, 0.07, 0.06);
              const f = e.j.n / e.j.n0;
              if (e.kind === 'whole' && f < 0.74) {
                const w = rend(s, e, 0);
                if (w) {
                  s.eb = [];
                  const [t, l] = e.y < w.y ? [e, w] : [w, e];
                  t.kind = 'top';
                  l.kind = 'legs';
                  for (const q of [t, l]) {
                    q.z = 0;
                    q.vz = 0;
                    q.cd = 0.5;
                    q.j.n0 = q.j.n;
                    q.big = true;
                  }
                  t.x -= 46;
                  l.x += 40;
                  l.y += 16;
                  s.e.push(w);
                  s.shake = 9;
                  add(s, 0, e.x, e.y - 60, 'IN HALF');
                } else e.j.n0 = e.j.n * 1.25;
              } else if (e.kind !== 'whole' && f < 0.55) {
                e.dead = true;
                shatter(s, e, { n: 4, v: 2, up: 130 });
                this.goo(s, e.x, e.y + 14, '#b04040', 26, 60);
                bits(s, e.x, e.y, ['#e08070', '#a04040'], 40, 220, { r: 4 });
                sfx(90, 30, 0.6, 0.14);
                s.shake = 8;
              }
            } else if (hyp(b.x - e.x, b.y - e.y) < e.r + 9) {
              b.dead = true;
              e.hp--;
              e.hit = 0.08;
              bits(s, b.x, b.y, MINT, 5, 90);
              if (e.k === 'walk') {
                e.x += Math.cos(b.a) * 7;
                e.y += Math.sin(b.a) * 7;
              }
              if (e.hp <= 0) {
                e.dead = true;
                const c = e.k === 'fly' ? '#604848' : e.k === 'spid' ? '#7a3a30' : e.k === 'spit' ? '#c04030' : '#b05050';
                this.goo(s, e.x, e.y + 8, c, 14, e.r * 2);
                bits(s, e.x, e.y, [c, tone(c, 1.4)], 14, 160, { r: 4 });
                if (e.k !== 'fly' && e.k !== 'spid')
                  for (const w of slit(
                    jel(ink(e.k === 'spit' ? 'spittor' : 'splitta', 24, e.k === 'spit' ? {} : { hue: -68, sat: 0.36, dark: 1.05 }), 1),
                    b.a,
                  ))
                    lump(s, w, e.x, e.y, Math.cos(b.a) * 60, Math.sin(b.a) * 60, { k: 0.5, up: 120 });
                add(s, 100);
                sfx(160, 50, 0.2, 0.08);
              }
            }
          }
      }
      for (const q of s.eb)
        if (q.x < 74 || q.x > 646 || q.y < 104 || q.y > 428 || sol(q.x, q.y, 0)) q.dead = true;
        else if (touch(q, h, -4)) {
          q.dead = true;
          hurt(s, { push: 0 });
        }
      for (const k of s.k)
        if (touch(k, h, 4)) {
          k.dead = true;
          s.cork = true;
          s.hold = 1.3;
          sfx(330, 990, 0.7, 0.1);
        }
      for (const e of s.e) if (e.hit) e.hit -= dt;
      sweep(s);
      s.open = !s.e.length && !s.k.length;
      if (s.open && s.room < 3 && Math.abs(h.y - DR.y) < 24 && h.x > 622) {
        s.slide = 1;
        sfx(200, 500, 0.3, 0.05);
      }
      if (s.room === 3 && !s.e.length) {
        s.end = (s.end ?? 1.6) - dt;
        if (s.end < 0) s.over = true;
      }
    },
    bot(s) {
      const h = s.h,
        sol = this.solid(s),
        B = s.e.find((e) => e.big),
        n = near(s.e, h.x, h.y);
      let goal =
        s.k[0] ??
        (s.open
          ? { x: 640, y: 270 }
          : n
            ? Math.abs(n.e.x - h.x) > Math.abs(n.e.y - h.y) !== s.rt % 7 > 4.5
              ? { x: h.x, y: n.e.y }
              : { x: n.e.x, y: h.y }
            : null);
      if (goal && s.rocks.length && s.open) {
        if (h.x < 560 && Math.abs(h.y - 230) > 8 && sol(h.x + 34, h.y, 12)) goal = { x: h.x, y: h.y < 270 ? h.y - 40 : h.y + 40 };
      }
      if (n && !B && s.rt % 6 > 4.4) goal = { x: 360 + Math.cos(s.t * 1.4) * 150, y: 270 + Math.sin(s.t * 1.4) * 70 };
      const I = thumb(s, goal, [...s.e.map((e) => (e.big ? { x: e.x, y: e.y, r: e.j.w * 0.35 } : e)), ...s.eb], {
        box: B11,
        see: B ? 70 : 62,
        fear: 0.9,
      });
      if (n) {
        const dx = n.e.x - h.x,
          dy = n.e.y - h.y;
        I.fire = Math.min(Math.abs(dx), Math.abs(dy)) < (n.e.big ? 46 : 26);
      }
      return I;
    },
    room(n, rocks) {
      return once('r11' + n, () => {
        const Z = 1.6,
          c = cv(VX * Z, VY * Z),
          q = C2(c);
        const f = noise(VX * Z, VY * Z, (X, Y) => {
          const x = X / Z,
            y = Y / Z,
            w = vn(x * 0.017 + n * 9, y * 0.017) * 0.55 + vn(x * 0.07, y * 0.07) * 0.3 + vn(x * 0.21, y * 0.21) * 0.15,
            b = Math.round(w * 9) / 9,
            ed = Math.abs(w * 9 - Math.round(w * 9)) > 0.46 ? 0.88 : 1,
            v = (0.52 + b * 0.78) * ed + vn(x * 1.1, y * 1.1) * 0.06;
          return [150 * v, 104 * v, 70 * v];
        });
        q.drawImage(f, 0, 0, c.width, c.height);
        q.scale(Z, Z);
        const poly = (p, c) => {
          q.fillStyle = c;
          q.beginPath();
          p.forEach(([x, y], i) => q[i ? 'lineTo' : 'moveTo'](x, y));
          q.fill();
        };
        const a = [10, 52, 710, 468 - 4],
          b = [70, 104, 650, 430];
        poly(
          [
            [a[0], a[1]],
            [a[2], a[1]],
            [b[2], b[1]],
            [b[0], b[1]],
          ],
          'rgba(58,34,20,.80)',
        );
        poly(
          [
            [a[0], a[1]],
            [b[0], b[1]],
            [b[0], b[3]],
            [a[0], a[3]],
          ],
          'rgba(44,25,15,.82)',
        );
        poly(
          [
            [a[2], a[1]],
            [b[2], b[1]],
            [b[2], b[3]],
            [a[2], a[3]],
          ],
          'rgba(44,25,15,.82)',
        );
        poly(
          [
            [a[0], a[3]],
            [b[0], b[3]],
            [b[2], b[3]],
            [a[2], a[3]],
          ],
          'rgba(36,20,12,.85)',
        );
        const lp = (e, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t)][e];
        q.strokeStyle = 'rgba(20,10,5,.6)';
        q.lineWidth = 2;
        for (const t of [0.33, 0.66, 1]) {
          q.strokeRect(lp(0, t), lp(1, t), lp(2, t) - lp(0, t), lp(3, t) - lp(1, t));
        }
        for (let i = 0; i < 26; i++) {
          const row = i % 3,
            t0 = row / 3,
            t1 = (row + 1) / 3,
            x = 60 + i * 24;
          for (const [s0, s1] of [
            [1, 1],
            [3, 3],
          ]) {
            const m = (t) => (x - 360) * (1 - t * 0.17) + 360;
            q.beginPath();
            q.moveTo(m(t0), lp(s0, t0));
            q.lineTo(m(t1), lp(s1, t1));
            q.stroke();
          }
          const y = 90 + i * 14,
            my = (t) => (y - 262) * (1 - t * 0.2) + 266;
          for (const e of [0, 2]) {
            q.beginPath();
            q.moveTo(lp(e, t0), my(t0));
            q.lineTo(lp(e, t1), my(t1));
            q.stroke();
          }
        }
        q.strokeStyle = INK;
        q.lineWidth = 4;
        q.strokeRect(b[0], b[1], b[2] - b[0], b[3] - b[1]);
        for (let i = 0; i < 64; i++) {
          const x = rr(90, 630),
            y = rr(120, 415);
          q.fillStyle = 'rgba(40,22,12,.4)';
          q.beginPath();
          q.ellipse(x, y, rr(1, 6), rr(1, 4), 0, 0, TAU);
          q.fill();
          if (i % 3 === 0) {
            q.fillStyle = '#b08e70';
            q.strokeStyle = INK;
            q.lineWidth = 2;
            q.beginPath();
            q.ellipse(x + 14, y + 4, rr(2.5, 5), rr(2, 3.6), 0, 0, TAU);
            q.fill();
            q.stroke();
          }
          if (i % 4 === 0) {
            q.strokeStyle = 'rgba(38,20,12,.55)';
            q.lineWidth = 1.4;
            q.beginPath();
            q.moveTo(x, y);
            q.lineTo(x + rr(-20, 20), y + rr(-9, 9));
            q.lineTo(x + rr(-34, 34), y + rr(-16, 16));
            q.stroke();
          }
        }
        if (n === 0) {
          q.fillStyle = 'rgba(44,22,12,.72)';
          q.font = '900 30px "Archivo",system-ui,sans-serif';
          q.textAlign = 'center';
          q.fillText('TWO THUMBS', 360, 256);
          q.fillText('FOUR WAYS', 360, 292);
        }
        for (const [x, y] of rocks) {
          const w = 1 + ((x * 7 + y * 3) % 5) * 0.03,
            sk = ((x + y) % 7) - 3;
          q.save();
          q.translate(x, y);
          q.scale(((x + y) % 2 ? -1 : 1) * w, w);
          q.fillStyle = 'rgba(0,0,0,.42)';
          q.beginPath();
          q.ellipse(3, 16, 25, 11, 0, 0, TAU);
          q.fill();
          const B = [
            [-22, 14],
            [-24, -3 + sk],
            [-14, -20],
            [3, -26 - sk],
            [17, -17],
            [24, 0],
            [20, 15],
            [0, 20],
          ];
          q.lineJoin = 'round';
          q.fillStyle = '#6d5f57';
          q.beginPath();
          B.forEach(([a, b]) => q.lineTo(a, b));
          q.closePath();
          q.fill();
          q.fillStyle = '#9a8a7e';
          q.beginPath();
          q.moveTo(-24, -3 + sk);
          q.lineTo(-14, -20);
          q.lineTo(3, -26 - sk);
          q.lineTo(17, -17);
          q.lineTo(6, -7);
          q.lineTo(-10, -5);
          q.closePath();
          q.fill();
          q.fillStyle = '#c2b3a4';
          q.beginPath();
          q.moveTo(-15, -15);
          q.lineTo(1, -22 - sk);
          q.lineTo(8, -17);
          q.lineTo(-8, -11);
          q.closePath();
          q.fill();
          q.fillStyle = '#4c413c';
          q.beginPath();
          q.moveTo(6, -7);
          q.lineTo(17, -17);
          q.lineTo(24, 0);
          q.lineTo(20, 15);
          q.lineTo(9, 17);
          q.closePath();
          q.fill();
          q.strokeStyle = 'rgba(20,12,8,.7)';
          q.lineWidth = 2;
          q.beginPath();
          q.moveTo(-10, -5);
          q.lineTo(-6, 5);
          q.lineTo(-13, 12);
          q.moveTo(6, -7);
          q.lineTo(9, 17);
          q.stroke();
          q.strokeStyle = INK;
          q.lineWidth = 4.5;
          q.beginPath();
          B.forEach(([a, b]) => q.lineTo(a, b));
          q.closePath();
          q.stroke();
          q.restore();
        }
        return c;
      });
    },
    door(x, y, open, sd) {
      g.save();
      g.translate(x, y);
      g.scale(sd, 1);
      g.fillStyle = '#57361f';
      g.strokeStyle = INK;
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(-12, -34);
      g.lineTo(26, -44);
      g.lineTo(26, 44);
      g.lineTo(-12, 34);
      g.closePath();
      g.fill();
      g.stroke();
      g.fillStyle = open ? '#050302' : '#8a5a34';
      g.beginPath();
      g.moveTo(-8, -24);
      g.lineTo(18, -31);
      g.lineTo(18, 31);
      g.lineTo(-8, 24);
      g.closePath();
      g.fill();
      g.stroke();
      if (!open) {
        line(-8, 0, 18, 0, INK, 3);
        disc(3, 0, 6, '#c8b070');
        disc(3, 0, 2.5, INK);
      }
      g.restore();
    },
    draw(s) {
      const h = s.h;
      box(0, 0, VX, VY, '#080504');
      const t = s.slide > 0 ? 1 - s.slide : 0,
        e2 = t * t * (3 - 2 * t);
      g.save();
      g.translate(-e2 * VX, 0);
      g.drawImage(this.room(s.room, s.rocks), 0, 0, VX, VY);
      g.drawImage(s.dec, 0, 0, VX, VY);
      if (s.room < 3) this.door(DR.x, DR.y, s.open, 1);
      if (s.room) this.door(60, 270, s.open, -1);
      if (t) {
        g.drawImage(this.room('x', []), VX, 0, VX, VY);
        this.door(VX + 60, 270, true, -1);
        g.restore();
      } else {
        for (const k of s.k) {
          oval(k.x, k.y + 26, 22, 8, 'rgba(0,0,0,.35)');
          g.fillStyle = '#9a8f88';
          g.strokeStyle = INK;
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(k.x - 20, k.y + 6);
          g.lineTo(k.x + 20, k.y + 6);
          g.lineTo(k.x + 14, k.y + 28);
          g.lineTo(k.x - 14, k.y + 28);
          g.closePath();
          g.fill();
          g.stroke();
          this.corks(k.x, k.y - 16 + Math.sin(s.t * 4) * 3);
        }
        for (const e of [...s.e, h].sort((a, b) => a.y - b.y)) {
          if (e === h) {
            if (blink(s)) continue;
            oval(h.x, h.y + 17, 15, 6, 'rgba(0,0,0,.35)');
            const w = hyp(h.vx, h.vy) > 5 ? Math.sin(s.t * 16) * 3 : 0;
            for (const o of [-6, 6]) {
              g.fillStyle = '#e9e4dd';
              g.strokeStyle = INK;
              g.lineWidth = 3;
              g.beginPath();
              g.ellipse(h.x + o, h.y + 14 + (o > 0 ? w : -w) * 0.6, 5, 5, 0, 0, TAU);
              g.fill();
              g.stroke();
            }
            const up = s.hold > 0;
            put(ink('hero', 27, { sat: 1, dark: 1 }), h.x, h.y - 7, { w: 54 });
            if (up) this.corks(h.x, h.y - 48);
            continue;
          }
          if (e.big) {
            oval(e.x, e.y + e.j.h * 0.34, e.j.w * 0.42, 15, 'rgba(0,0,0,.4)');
            const q = e.sq > 0 ? 1 + e.sq * 0.7 : e.z > 0 ? 0.94 : 1 + Math.sin(s.t * 6) * 0.02;
            put(e.j.c, e.x, e.y - e.z + (q - 1) * 30, { w: e.j.w * q, h: e.j.h / q });
            continue;
          }
          oval(e.x, e.y + e.r, e.r, e.r * 0.4, 'rgba(0,0,0,.35)');
          const J = Math.sin(s.t * 12 + e.ph);
          if (e.k === 'spid') {
            const u = e.go > 0 ? 1 : 0;
            for (const sd of [-1, 1])
              for (let i = 0; i < 4; i++) {
                const w = Math.sin(s.t * 30 + i * 2) * 3 * u;
                for (const [c, z] of [
                  [INK, 4.5],
                  ['#8a4a3a', 1.8],
                ]) {
                  g.strokeStyle = c;
                  g.lineWidth = z;
                  g.beginPath();
                  g.moveTo(e.x, e.y - u * 5);
                  g.lineTo(e.x + sd * (9 + i), e.y - 9 + i * 3 - u * 5 + w);
                  g.lineTo(e.x + sd * (15 + (i % 2) * 2), e.y - 1 + i * 4 + w);
                  g.stroke();
                }
              }
            disc(e.x, e.y - u * 5, 9.5, INK);
            disc(e.x, e.y - u * 5, 7.2, '#a8564a');
            disc(e.x - 3, e.y - 1 - u * 5, 2.4, '#fff');
            disc(e.x + 3, e.y - 1 - u * 5, 2.4, '#fff');
            disc(e.x - 3, e.y - u * 5, 1.1, INK);
            disc(e.x + 3, e.y - u * 5, 1.1, INK);
          } else if (e.k === 'fly') {
            for (const o of [-1, 1]) {
              g.fillStyle = 'rgba(225,225,235,.7)';
              g.strokeStyle = INK;
              g.lineWidth = 1.6;
              g.beginPath();
              g.ellipse(e.x + o * 7, e.y - 7, 7, 3.4, o * (fl(s.t * 30) % 2 ? 0.7 : -0.2), 0, TAU);
              g.fill();
              g.stroke();
            }
            disc(e.x, e.y, 7.5, INK);
            disc(e.x - 3, e.y - 1, 2.2, '#d03020');
            disc(e.x + 3, e.y - 1, 2.2, '#d03020');
          } else {
            const c = ink(e.k === 'spit' ? 'spittor' : 'splitta', 28, e.k === 'spit' ? {} : { hue: -68, sat: 0.36, dark: 1.05 }),
              q = e.k === 'spit' ? 1 + Math.max(0, e.pump ?? 0) * 0.8 : 1 + J * 0.05;
            put(e.hit > 0 ? white(c) : c, e.x, e.y - 4, { w: 56 * q, h: 56 / q });
            for (const o of [-8, 8]) {
              disc(e.x + o, e.y - 7, 6, INK);
              disc(e.x + o * 0.95, e.y - 8, 2, '#c23030');
            }
            g.fillStyle = INK;
            g.beginPath();
            g.ellipse(e.x, e.y + 7, 8, 4 + Math.abs(J) * 3, 0, 0, TAU);
            g.fill();
            box(e.x - 4, e.y + 4, 3, 3, '#efe6d4');
            box(e.x + 2, e.y + 4, 3, 3, '#efe6d4');
            for (const o of [-9, 9]) line(e.x + o, e.y, e.x + o * 1.05, e.y + 12, '#9f2424', 3);
          }
        }
        chunks(s);
        for (const p of s.p) disc(p.x, p.y - p.z * 0.4, p.r, p.c);
        for (const q of s.eb) {
          disc(q.x, q.y, 8, INK);
          disc(q.x, q.y, 6, '#b52222');
          disc(q.x - 2, q.y - 2, 1.8, '#ffb0a0');
        }
        for (const b of s.b) {
          oval(b.x, b.y + 16, 6, 3, 'rgba(0,0,0,.25)');
          disc(b.x, b.y, 10.5, INK);
          disc(b.x, b.y, 8, MINT);
          disc(b.x - 2.6, b.y - 3, 2.6, '#f2fffb');
        }
        g.restore();
      }
      const v = g.createRadialGradient(360, 250, 230, 360, 250, 470);
      v.addColorStop(0, 'rgba(0,0,0,0)');
      v.addColorStop(1, 'rgba(0,0,0,.72)');
      g.fillStyle = v;
      g.fillRect(0, 0, VX, VY);
      g.globalCompositeOperation = 'lighter';
      for (const x of [210, 510]) {
        const w = g.createRadialGradient(x, 84, 0, x, 84, 150 + Math.sin(s.t * 9 + x) * 6);
        w.addColorStop(0, 'rgba(255,150,60,.34)');
        w.addColorStop(1, 'rgba(255,90,20,0)');
        g.fillStyle = w;
        g.fillRect(x - 160, 46, 320, 200);
      }
      g.globalCompositeOperation = 'source-over';
      for (const x of [210, 510]) {
        const q = Math.sin(s.t * 13 + x) * 2;
        box(x - 5, 84, 10, 16, INK);
        box(x - 3, 86, 6, 12, '#7a4c28');
        for (const [z, c] of [
          [1, INK],
          [0.72, '#ff8a28'],
          [0.4, '#ffe890'],
        ]) {
          g.fillStyle = c;
          g.beginPath();
          g.moveTo(x - 10 * z, 82);
          g.quadraticCurveTo(x - 9 * z, 72, x + q, 84 - 26 * z - 4);
          g.quadraticCurveTo(x + 9 * z, 72, x + 10 * z, 82);
          g.closePath();
          g.fill();
        }
      }
      box(0, 0, VX, 46, '#060403');
      const hp = Math.max(1, 3 - (s.lost % 3));
      for (let i = 0; i < 3; i++) heart(206 + i * 30, 23, 11, i < hp ? '#d42020' : '#3a1512');
      word('LIFE', 158, 23, 15, '#cfc6bd');
      for (const i of [0, 1, 2]) box(38 + i * 28, 21, 14, 4, '#7a7068');
      for (const i of [0, 1, 2, 3]) {
        const x = 18 + i * 28;
        box(x, 12, 22, 21, i === s.room ? '#fff' : i < s.room ? '#8a8078' : '#4a4038');
        box(x + 2, 14, 18, 17, i === s.room ? '#cfc6bd' : i < s.room ? '#5c544c' : '#221b16');
        if (i === 1) {
          disc(x + 11, 22, 4, '#e8c040');
        }
        if (i === 3) {
          disc(x + 11, 21, 5, '#c83030');
          box(x + 8, 24, 6, 4, '#c83030');
          disc(x + 9, 21, 1.4, INK);
          disc(x + 13, 21, 1.4, INK);
        }
      }
      word(String(s.score), 700, 23, 17, '#cfc6bd', 'right');
      g.strokeStyle = '#cfc6bd';
      g.lineWidth = 2;
      g.strokeRect(330, 7, 34, 32);
      if (s.cork) this.corks(347, 23, 0.6);
      const B = s.e.filter((e) => e.big);
      if (B.length) {
        box(258, 60, 204, 14, INK);
        box(261, 63, 198 * clamp(B.reduce((a, e) => a + e.j.n, 0) / (s.n1 ??= B[0].j.n0), 0, 1), 8, '#c01c1c');
      }
      if (s.hold > 0) {
        box(0, 196, VX, 64, 'rgba(6,4,3,.86)');
        word('CORKSCREW', 360, 220, 30, '#fff');
        word('Tears that twist round each other', 360, 245, 15, '#cfc6bd');
      }
      for (const p of s.pop) if (!+p.t) word(p.t, p.x, p.y, 24, '#fff');
    },
    corks(x, y, k = 1) {
      for (const [w, c] of [
        [8, INK],
        [3.6, MINT],
      ])
        for (const f of [0, 3.14]) {
          g.strokeStyle = c;
          g.lineWidth = w * k;
          g.lineCap = 'round';
          g.beginPath();
          for (let i = -14; i <= 14; i++) g.lineTo(x + i * k, y + Math.sin(i * 0.4 + f) * 7 * k);
          g.stroke();
        }
      g.lineCap = 'butt';
    },
  });
}
