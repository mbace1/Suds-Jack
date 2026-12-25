// 2003, after Crimsonland
import {
  TAU, rng, R, setR, rr, cv, tone, MINT, sfx, g, box, disc, oval, line, put, word, gel, jel,
  dig, mk, add, bits, sweep, chunks, shot, hurt, walk, aimOf, near, herd, carve, thumb, noise, vn, blink, STOPS,
  big, shatter, clamp, hyp, lerp, fl, ri, pick, C2, once, touch, turn,
} from './core.js?v=198';
{
  const W3 = 720,
    H3 = 540,
    B3 = [8, 34, 712, 532],
    CC = { spittor: '#d03a28', splitta: '#4a9a28', weeva: '#4848c8', magna: '#c89028' };
  STOPS.push({
    year: 2003,
    name: 'NO FLOOR LEFT',
    after: 'Crimsonland',
    rule: 'HUNDREDS COME. NOTHING IS CLEANED UP.',
    td: 'Level up and pick a 2.0 weapon: CORKSCREW or RICOCHET. The brutes are carved, not counted down.',
    view: [W3, H3],
    hd: 1,
    wave: 'triangle',
    secs: 38,
    make() {
      const s = mk(360, 280, { dec: cv(W3, H3), xp: 0, lv: 1, gunk: 'gun', next: 0.2, seen: 0, drop: 26, nd: 0, ice: 0 });
      s.h.r = 11;
      return s;
    },
    corpse(s, e, a) {
      const q = C2(s.dec),
        c = CC[e.k];
      for (let i = 0; i < 13; i++) {
        q.fillStyle = tone(c, rr(0.18, 0.42));
        q.globalAlpha = 0.75;
        q.beginPath();
        const d = rr(0, 26) * R(),
          t = rr(0, TAU);
        q.ellipse(e.x + Math.cos(t) * d + Math.cos(a) * 8, e.y + Math.sin(t) * d + Math.sin(a) * 8, rr(1.5, 8), rr(1.5, 6), t, 0, TAU);
        q.fill();
      }
      q.globalAlpha = 1;
      const w = jel(gel(e.k, 't', 38, { dark: 0.3, sat: 0.6 }), 2);
      for (let i = 0; i < 3; i++) dig(w, rr(-9, 9), rr(-9, 9), 5, 2);
      q.save();
      q.translate(e.x, e.y);
      q.rotate(rr(0, TAU));
      q.scale(1.1, 0.85);
      q.strokeStyle = tone(c, 0.2);
      q.lineWidth = 3;
      q.beginPath();
      for (let i = 0; i < 7; i++) {
        const t = i * 0.9 + 0.3,
          l = rr(17, 27);
        q.moveTo(Math.cos(t) * 9, Math.sin(t) * 9);
        q.lineTo(Math.cos(t + 0.3) * l * 0.7, Math.sin(t + 0.3) * l * 0.7);
        q.lineTo(Math.cos(t) * l, Math.sin(t) * l);
      }
      q.stroke();
      q.drawImage(w.c, -19, -19);
      q.restore();
    },
    step(s, dt0, I) {
      const h = s.h,
        dt = s.pads ? dt0 * 0.12 : dt0;
      walk(s, I, dt0, 150, B3);
      h.a += turn(h.a, aimOf(I)) * Math.min(1, dt0 * 16);
      if (I.fire && h.cd <= 0 && !s.pads) {
        const P = Math.cos(h.a) * 16,
          Q = Math.sin(h.a) * 16;
        if (s.gunk === 'gun') {
          h.cd = 0.08;
          for (const o of s.fire > 0 ? [-0.16, 0, 0.16] : [0])
            shot(s, h.x + P, h.y + Q, h.a + o + rr(-0.07, 0.07), 620, { d: s.fire > 0 ? 3 : 1, hit: new Set() });
        } else if (s.gunk === 'cork') {
          h.cd = 0.085;
          for (const f of [0, Math.PI]) shot(s, h.x + P, h.y + Q, h.a, 440, { d: 4, cork: f, r: 5, l: 1.4, hit: new Set() });
        } else {
          h.cd = 0.075;
          for (const o of [-0.07, 0.07]) shot(s, h.x + P, h.y + Q, h.a + o, 560, { d: 2, ric: 3, l: 1.9, hit: new Set() });
        }
        sfx(300, 90, 0.05, 0.03);
        h.muz = 0.04;
      }
      h.muz = (h.muz ?? 0) - dt;
      s.next -= dt;
      if (s.next < 0 && !s.pads && s.t < 34) {
        s.next = Math.max(0.1, 0.3 - s.t * 0.007);
        const side = ri(0, 3),
          n = 4 + fl(s.t / 4);
        for (let i = 0; i < n && s.e.length < 170; i++) {
          const u = rr(0, 1),
            k = R() < 0.5 ? 'spittor' : R() < 0.5 ? 'splitta' : R() < 0.6 ? 'weeva' : 'magna';
          s.e.push({
            x: side === 0 ? -20 : side === 1 ? W3 + 20 : u * W3,
            y: side === 2 ? 10 : side === 3 ? H3 + 20 : u * H3,
            r: 14,
            k,
            hp: k === 'magna' ? 4 : 2,
            v: { spittor: 62, splitta: 74, weeva: 96, magna: 46 }[k] * rr(0.85, 1.15),
            a: 0,
            ph: rr(0, 6),
          });
        }
      }
      for (const [i, t] of [11, 19, 27].entries())
        if (s.t > t && s.seen <= i) {
          s.seen++;
          const k = ['berg', 'kettle', 'maw'][i],
            c = big(
              i ? 'kettle' : 'curbking',
              't',
              118,
              { dark: 0.8, sat: 0.75 },
              { k: 'B', x: i % 2 ? -40 : W3 + 40, y: rr(120, 420), v: 40, depth: 3 },
            );
          s.e.push(c);
        }
      for (const e of s.e) {
        const D = hyp(h.x - e.x, h.y - e.y);
        if (e.big && s.ice <= 0) {
          e.x += ((h.x - e.x) / (D || 1)) * e.v * dt;
          e.y += ((h.y - e.y) / (D || 1)) * e.v * dt;
          if (D < e.r) hurt(s, { push: 90 });
          continue;
        }
        if (s.ice > 0) continue;
        herd(s, e, h.x, h.y, e.v, dt, 24);
        if (D < 18) hurt(s, { push: 90 });
      }
      s.near = 0;
      s.ice -= dt;
      const kill = (e, a) => {
        e.dead = true;
        this.corpse(s, e, a);
        add(s, 50 * s.lv);
        s.xp++;
        if (--s.drop <= 0) {
          s.drop = 58;
          s.k.push({ k: ['NUKE', 'FREEZE', 'FIRE SHOTS'][s.nd++ % 3], x: clamp(e.x, 60, 660), y: clamp(e.y, 80, 490), r: 16, l: 9 });
        }
        bits(s, e.x, e.y, [CC[e.k], tone(CC[e.k], 0.6)], 7, 170, { r: 3, a, w: 1 });
        sfx(130, 50, 0.08, 0.04);
      };
      if (!s.pads)
        for (const k of s.k) {
          k.l -= dt;
          if (k.l < 0) k.dead = true;
          else if (touch(k, h, 6)) {
            k.dead = true;
            add(s, 0, h.x, h.y - 26, k.k);
            sfx(500, 1400, 0.3, 0.09);
            if (k.k === 'NUKE') {
              s.nuke = { x: h.x, y: h.y, r: 0 };
              s.shake = 12;
              sfx(70, 20, 1, 0.18, 'sawtooth');
            } else if (k.k === 'FREEZE') s.ice = 4;
            else s.fire = 6;
          }
        }
      s.fire = (s.fire ?? 0) - dt;
      if (s.nuke) {
        const n = s.nuke;
        n.r += 620 * dt;
        for (const e of s.e) if (!e.dead && !e.big && hyp(e.x - n.x, e.y - n.y) < n.r) kill(e, Math.atan2(e.y - n.y, e.x - n.x));
        if (n.r > 300) s.nuke = null;
      }
      for (const b of s.b) {
        if (b.cork != null) {
          const w = Math.cos(s.t * 26 + b.cork) * 360 * dt;
          b.x += -Math.sin(b.a) * w;
          b.y += Math.cos(b.a) * w;
        }
        if (b.x < 4 || b.x > W3 - 4 || b.y < 30 || b.y > H3 - 4) {
          if (b.ric-- > 0) {
            if (b.x < 4 || b.x > W3 - 4) b.vx *= -1;
            else b.vy *= -1;
            b.a = Math.atan2(b.vy, b.vx);
            b.x = clamp(b.x, 5, W3 - 5);
            b.y = clamp(b.y, 31, H3 - 5);
            b.hit.clear();
          } else b.dead = true;
          continue;
        }
        for (const e of s.e) {
          if (b.dead) break;
          if (e.dead || b.hit?.has(e)) continue;
          if (e.big) {
            if (hyp(b.x - e.x, b.y - e.y) > e.j.w * 0.6) continue;
            const n = carve(s, e, b, s.gunk === 'gun' ? 7 : 8.5, { up: 40, v: 2.4 });
            if (!n) continue;
            if (--b.d <= 0) b.dead = true;
            else b.hit?.add(e);
            bits(s, b.x, b.y, ['#e0b050', '#a07020'], 4, 200, { a: b.a + 3.14, w: 1, r: 4 });
            if (e.j.n < e.j.n0 * 0.42) {
              e.dead = true;
              shatter(s, e, { n: 5, v: 3, up: 40 });
              add(s, 3000, e.x, e.y);
              s.xp += 20;
              s.shake = 6;
              for (let i = 0; i < 9; i++) this.corpse(s, { k: 'magna', x: e.x + rr(-40, 40), y: e.y + rr(-40, 40) }, 0);
            }
          } else if (touch(b, e, 1)) {
            if (--b.d <= 0) b.dead = true;
            else b.hit?.add(e);
            if (--e.hp <= 0 || s.gunk !== 'gun') kill(e, b.a);
            else {
              e.x += Math.cos(b.a) * 5;
              e.y += Math.sin(b.a) * 5;
            }
          }
        }
      }
      if (s.xp > 60 && s.lv === 1 && !s.pads) {
        s.pads = [
          { k: 'cork', x: clamp(h.x - 120, 60, 660), y: h.y, t: 'CORKSCREW' },
          { k: 'ric', x: clamp(h.x + 120, 60, 660), y: h.y, t: 'RICOCHET' },
        ];
        s.pt = 0;
        sfx(400, 1200, 0.5, 0.08);
      }
      if (s.pads) {
        s.pt += dt0;
        for (const p of s.pads)
          if (hyp(p.x - h.x, p.y - h.y) < 34 && s.pt > 0.8) {
            s.gunk = p.k;
            s.lv = 2;
            s.pads = null;
            h.inv = 1;
            add(s, 0, h.x, h.y - 26, p.t);
            sfx(500, 1500, 0.4, 0.09);
            for (const e of s.e) if (!e.big && hyp(e.x - h.x, e.y - h.y) < 110) kill(e, Math.atan2(e.y - h.y, e.x - h.x));
            break;
          }
      }
      sweep(s);
      if (s.t > 34 && !s.e.length) s.over = true;
    },
    bot(s) {
      if (s.pads) {
        const p = s.pads[0];
        return s.pt < 1.3
          ? { mx: 0, my: 0, ax: 1, ay: 0, fire: false }
          : { mx: Math.sign(p.x - s.h.x) * 0.8, my: 0, ax: 1, ay: 0, fire: false };
      }
      const a = s.t * 0.55;
      const pk = near(s.k, s.h.x, s.h.y);
      return thumb(s, pk && pk.d < 260 ? pk.e : { x: 360 + Math.cos(a) * 170, y: 285 + Math.sin(a) * 120 }, s.e, {
        box: B3,
        edge: 70,
        see: 85,
        fear: 0.7,
        range: 420,
      });
    },
    draw(s) {
      const h = s.h;
      g.drawImage(
        once('g03', () => {
          const r0 = R;
          setR(rng(8));
          const Z = 1.4,
            c = noise(W3 * Z, H3 * Z, (X, Y) => {
              const x = X / Z,
                y = Y / Z,
                a = vn(x * 0.011, y * 0.011),
                b = vn(x * 0.05 + 7, y * 0.05),
                e = vn(x * 0.33, y * 0.33),
                d = vn(x * 1.3, y * 1.3),
                k = 0.5 + b * 0.3 + e * 0.3 + d * 0.3,
                t = clamp((a + (e - 0.5) * 0.25 - 0.47) * 7, 0, 1);
              return [lerp(122, 66, t) * k, lerp(92, 84, t) * k, lerp(58, 38, t) * k];
            }),
            q = C2(c);
          q.scale(Z, Z);
          q.lineCap = 'round';
          for (let i = 0; i < 5; i++) {
            let x = rr(0, W3),
              y = rr(0, H3),
              a = rr(0, 6);
            q.strokeStyle = 'rgba(28,18,10,.55)';
            q.lineWidth = 1.6;
            q.beginPath();
            q.moveTo(x, y);
            for (let j = 0; j < 22; j++) {
              a += rr(-0.6, 0.6);
              x += Math.cos(a) * 11;
              y += Math.sin(a) * 11;
              q.lineTo(x, y);
            }
            q.stroke();
          }
          for (let i = 0; i < 520; i++) {
            const x = rr(0, W3),
              y = rr(30, H3),
              t = vn(x * 0.011, y * 0.011);
            if (t < 0.46) continue;
            for (let j = 0; j < 5; j++) {
              q.strokeStyle = pick(['#33461a', '#4c6426', '#65803a', '#263612']);
              q.lineWidth = 1.5;
              q.beginPath();
              q.moveTo(x, y);
              q.lineTo(x + rr(-5, 5), y - rr(4, 10));
              q.stroke();
            }
          }
          for (let i = 0; i < 70; i++) {
            const x = rr(0, W3),
              y = rr(30, H3),
              z = rr(2, 8) * R() + 2;
            q.fillStyle = 'rgba(0,0,0,.45)';
            q.beginPath();
            q.ellipse(x + 2, y + 2, z, z * 0.8, 0, 0, TAU);
            q.fill();
            q.fillStyle = tone('#8b8272', rr(0.6, 0.95));
            q.beginPath();
            for (let j = 0; j < 7; j++)
              q.lineTo(x + Math.cos(j * 0.9) * z * rr(0.75, 1.1), y + Math.sin(j * 0.9) * z * 0.8 * rr(0.75, 1.1));
            q.fill();
            q.fillStyle = 'rgba(255,245,220,.25)';
            q.beginPath();
            q.ellipse(x - z * 0.25, y - z * 0.3, z * 0.45, z * 0.3, 0, 0, TAU);
            q.fill();
          }
          const v = q.createRadialGradient(360, 280, 200, 360, 280, 480);
          v.addColorStop(0, 'rgba(0,0,0,0)');
          v.addColorStop(1, 'rgba(6,4,2,.62)');
          q.fillStyle = v;
          q.fillRect(0, 0, W3, H3);
          setR(r0);
          return c;
        }),
        0,
        0,
        W3,
        H3,
      );
      g.drawImage(s.dec, 0, 0);
      if (s.pads)
        for (const p of s.pads) {
          box(p.x - 62, p.y - 40, 124, 80, 'rgba(10,14,22,.82)');
          g.strokeStyle = '#8fb4d8';
          g.lineWidth = 1.5;
          g.strokeRect(p.x - 62, p.y - 40, 124, 80);
          word(p.t, p.x, p.y + 26, 14, '#fff');
          if (p.k === 'cork')
            for (const f of [0, 3.14]) {
              g.strokeStyle = MINT;
              g.lineWidth = 3;
              g.beginPath();
              for (let i = -44; i < 45; i += 3) g.lineTo(p.x + i, p.y - 10 + Math.sin(i * 0.14 + f + s.pt * 6) * 13);
              g.stroke();
            }
          else {
            g.strokeStyle = MINT;
            g.lineWidth = 3;
            g.beginPath();
            g.moveTo(p.x - 48, p.y + 8);
            g.lineTo(p.x - 20, p.y - 28);
            g.lineTo(p.x + 10, p.y + 8);
            g.lineTo(p.x + 40, p.y - 28);
            g.stroke();
          }
        }
      for (const [kd, n, L] of [
        ['spittor', 4, 24],
        ['weeva', 3, 21],
        ['splitta', 2, 23],
        ['magna', 3, 23],
      ]) {
        const pass = (dx, dy) => {
          g.beginPath();
          for (const e of s.e) {
            if (e.k !== kd || e.big) continue;
            const a = e.a ?? 0,
              W = s.ice > 0 ? e.ph : s.t * e.v * 0.2 + e.ph;
            for (const sd of [-1, 1])
              for (let i = 0; i < n; i++) {
                const sw = Math.sin(W + i * 2.1 + (sd > 0 ? 3.1 : 0)) * 0.34,
                  t = a + sd * (kd === 'splitta' ? 0.45 + i * 1.7 : 0.55 + i * (2.1 / n)) + sw,
                  x = e.x + dx,
                  y = e.y + dy;
                g.moveTo(x + Math.cos(t) * 8, y + Math.sin(t) * 8);
                g.lineTo(x + Math.cos(t + sd * 0.25) * L * 0.72, y + Math.sin(t + sd * 0.25) * L * 0.72);
                g.lineTo(x + Math.cos(t - sd * 0.05) * L, y + Math.sin(t - sd * 0.05) * L);
              }
          }
        };
        g.lineJoin = 'round';
        pass(3, 5);
        g.strokeStyle = 'rgba(0,0,0,.35)';
        g.lineWidth = 3;
        g.stroke();
        pass(0, 0);
        g.strokeStyle = tone(CC[kd], 0.3);
        g.lineWidth = 3.6;
        g.stroke();
        g.strokeStyle = tone(CC[kd], 0.85);
        g.lineWidth = 1.5;
        g.stroke();
      }
      for (const e of [...s.e].sort((a, b) => !!a.big - !!b.big)) {
        if (e.big) {
          oval(e.x + 7, e.y + 9, e.j.w * 0.4, e.j.h * 0.4, 'rgba(0,0,0,.4)');
          const q = 1 + Math.sin(s.t * 6) * 0.025;
          put(e.j.c, e.x, e.y, { w: e.j.w * q, h: e.j.h / q });
          continue;
        }
        oval(e.x + 5, e.y + 7, 14, 12, 'rgba(0,0,0,.42)');
        const w = 1 + Math.sin(s.t * 10 + e.ph) * 0.1;
        const c = gel(e.k, 't', 60, { dark: s.ice > 0 ? 1.1 : 0.8, sat: s.ice > 0 ? 0.35 : 0.85, hue: 0 });
        g.save();
        g.translate(e.x, e.y);
        g.rotate((e.a ?? 0) + Math.PI / 2);
        g.drawImage(c, -16.5 * w, -17.5 / w, 33 * w, 35 / w);
        if (s.ice > 0) {
          g.fillStyle = 'rgba(150,220,255,.45)';
          g.beginPath();
          g.arc(0, 0, 15, 0, TAU);
          g.fill();
        }
        g.fillStyle = '#200';
        g.fillRect(-8, -13, 6, 5);
        g.fillRect(2, -13, 6, 5);
        g.fillStyle = s.ice > 0 ? '#e8ffff' : '#ffe860';
        g.fillRect(-7, -12, 4, 3);
        g.fillRect(3, -12, 4, 3);
        g.restore();
      }
      for (const k of s.k)
        if (k.l > 2.5 || fl(k.l * 8) % 2) {
          const c = { NUKE: '#ff5a2a', FREEZE: '#7fd8ff', 'FIRE SHOTS': '#ffc030' }[k.k],
            y = k.y + Math.sin(s.t * 5) * 3;
          oval(k.x + 3, k.y + 15, 14, 6, 'rgba(0,0,0,.5)');
          disc(k.x, y, 18, '#0a0c12');
          disc(k.x, y, 16, tone(c, 0.45));
          g.strokeStyle = c;
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(k.x, y, 16, 0, TAU);
          g.stroke();
          if (k.k === 'NUKE') {
            disc(k.x, y, 4, '#fff');
            for (let i = 0; i < 3; i++) {
              g.fillStyle = '#fff';
              g.beginPath();
              g.arc(k.x, y, 12, i * 2.09 - 0.5, i * 2.09 + 0.5);
              g.arc(k.x, y, 6, i * 2.09 + 0.5, i * 2.09 - 0.5, true);
              g.fill();
            }
          } else if (k.k === 'FREEZE')
            for (let i = 0; i < 3; i++)
              line(
                k.x - Math.cos(i * 1.05) * 10,
                y - Math.sin(i * 1.05) * 10,
                k.x + Math.cos(i * 1.05) * 10,
                y + Math.sin(i * 1.05) * 10,
                '#fff',
                2.4,
              );
          else
            for (const o of [-6, 0, 6]) {
              g.fillStyle = '#fff';
              g.beginPath();
              g.moveTo(k.x + o - 3, y + 7);
              g.quadraticCurveTo(k.x + o - 4, y - 2, k.x + o, y - 9 + Math.abs(o) * 0.5);
              g.quadraticCurveTo(k.x + o + 4, y - 2, k.x + o + 3, y + 7);
              g.fill();
            }
          word(k.k, k.x, y + 30, 11, '#fff');
        }
      if (s.nuke) {
        const n = s.nuke,
          a = 1 - n.r / 300;
        for (const [w, c] of [
          [46, `rgba(255,120,30,${a * 0.5})`],
          [18, `rgba(255,220,140,${a})`],
          [5, `rgba(255,255,255,${a})`],
        ]) {
          g.strokeStyle = c;
          g.lineWidth = w;
          g.beginPath();
          g.arc(n.x, n.y, Math.max(1, n.r - w * 0.3), 0, TAU);
          g.stroke();
        }
      }
      chunks(s);
      for (const p of s.p) disc(p.x, p.y - p.z * 0.2, p.r, p.c);
      for (const b of s.b) {
        const c = b.cork != null || b.ric != null ? MINT : s.fire > 0 ? '#ff9a30' : '#ffe9b0';
        line(b.px ?? b.x, b.py ?? b.y, b.x, b.y, c, 3);
        disc(b.x, b.y, b.cork != null ? 4 : 2.2, '#fff');
      }
      if (!blink(s)) {
        oval(h.x + 5, h.y + 6, 14, 12, 'rgba(0,0,0,.45)');
        line(h.x + Math.cos(h.a) * 8, h.y + Math.sin(h.a) * 8, h.x + Math.cos(h.a) * 27, h.y + Math.sin(h.a) * 27, '#22252c', 7);
        line(h.x + Math.cos(h.a) * 8, h.y + Math.sin(h.a) * 8, h.x + Math.cos(h.a) * 26, h.y + Math.sin(h.a) * 26, '#878d99', 3);
        put(gel('hero', 't', 70, {}), h.x, h.y, { w: 38, a: h.a - Math.PI / 2 });
        if (h.muz > 0) disc(h.x + Math.cos(h.a) * 32, h.y + Math.sin(h.a) * 32, 7, '#fff2c0');
      }
      for (const p of s.pop) if (+p.t > 1000 || !+p.t) word(p.t, p.x, p.y, 17, '#fff');
      box(0, 0, W3, 26, 'rgba(8,12,20,.78)');
      box(10, 8, 120, 10, '#30080a');
      box(10, 8, 120 - Math.min(108, s.lost * 24), 10, '#c8281e');
      box(10, 8, 120, 3, 'rgba(255,255,255,.22)');
      word(String(s.score), 360, 14, 17, '#e8eef6');
      if (s.ice > 0) {
        box(0, 26, W3, H3, 'rgba(90,170,230,.13)');
        word('FREEZE', 360, 46, 13, '#c8f0ff');
        box(320, 54, (80 * s.ice) / 4, 4, '#7fd8ff');
      } else if (s.fire > 0) {
        word('FIRE SHOTS', 360, 46, 13, '#ffe0a0');
        box(320, 54, (80 * s.fire) / 6, 4, '#ffc030');
      }
      box(W3 - 182, 8, 130, 10, '#0c1c38');
      box(W3 - 182, 8, 130 * Math.min(1, s.xp / (s.lv === 1 ? 60 : 420)), 10, '#4f8fe0');
      word(`LV ${s.lv}`, W3 - 10, 14, 15, '#fff', 'right');
      if (s.pads) word('LEVEL UP: STEP ON ONE', 360, 70, 22, '#fff');
    },
  });
}
