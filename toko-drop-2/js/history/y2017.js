// 2017, after Nex Machina
import {
  TAU, R, rr, cv, tone, MINT, sfx, g, CAM, world, box, disc, oval, line, word, gel, white, jel,
  mk, add, bits, sweep, chunks, shot, spit, hurt, walk, dashing, aimOf, near, herd, carve, thumb, vn, blink, STOPS,
  rend, clamp, hyp, pick, C2, once, K, setG, touch,
} from './core.js?v=199';
{
  const Y17 = (y, z = 0) => 62 + y * 0.84 - z,
    B17 = [90, 60, 870, 480],
    VS = 3.1;
  // a gel as cubes: its picture from above, one slice for every step up, so it can be dug and cut like the rest
  const vox = (j) => {
    const { w, h, o, d, depth } = j,
      H = Math.round(w * 0.62),
      c = [],
      r = w / 2;
    for (let z = 0; z < H; z++) {
      const k = cv(w, h),
        q = C2(k),
        im = q.createImageData(w, h),
        f = Math.sqrt(Math.max(0, 1 - (z / H) ** 2.4));
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const i = y * w + x,
            e = hyp(x + 0.5 - (j.ox ?? r), y + 0.5 - (j.oy ?? h / 2)) / (j.or ?? r);
          if (d[i] >= depth || e > f + 0.04 || (d[i] > 0 && z > H * (1 - d[i] / depth))) continue;
          const top = z === H - 1 || e > Math.sqrt(Math.max(0, 1 - ((z + 1) / H) ** 2.4)) || d[i] > 0,
            m = (0.5 + (0.55 * z) / H) * (top ? 1.18 : 0.8) * ((x + y + z) % 2 ? 1 : 0.92);
          for (let t = 0; t < 3; t++) im.data[i * 4 + t] = Math.min(255, o.data[i * 4 + t] * m);
          im.data[i * 4 + 3] = 255;
        }
      q.putImageData(im, 0, 0);
      c.push(k);
    }
    return c;
  };
  const stack = (L, x, y, z, k = VS, wh) => {
    g.imageSmoothingEnabled = false;
    const w = L[0].width * k,
      h = L[0].height * k * 0.84;
    for (let i = 0; i < L.length; i++) g.drawImage(wh ? white(L[i]) : L[i], x - w / 2, Y17(y, z + (i + 1) * k * 0.92) - h / 2, w, h + 0.6);
    g.imageSmoothingEnabled = true;
  };
  const V = (kind, n) => once(`v17${kind}${n}`, () => vox(jel(gel(kind, 't', n, { sat: 1.1 }), 2)));
  const cube = (x, y, w, d, hh, c, z = 0) => {
    box(x - w, Y17(y + d, z + hh), w * 2, hh + 0.5, tone(c, 0.45));
    box(x - w, Y17(y - d, z + hh), w * 2, d * 1.68, c);
    box(x - w, Y17(y - d, z + hh), w * 2, 1.6, tone(c, 1.4));
  };
  STOPS.push({
    year: 2017,
    name: 'STRAIGHT THROUGH',
    after: 'Nex Machina',
    rule: 'SPACE DASHES THROUGH THEM, AND THROUGH THE BEAM',
    td: "Gels built from cubes, and the dash is a blade: go through a giant and it's two.",
    hd: 1,
    wave: 'sawtooth',
    secs: 40,
    grav: 700,
    unproject: (s, x, y) => ({ x, y: (y - 62) / 0.84 }),
    make() {
      return this.arena(mk(200, 270), 0);
    },
    arena(s, n) {
      Object.assign(s, {
        n,
        rt: 0,
        pu: n ? ['RANGE'] : ['SPREAD', 'TRIPLE DASH'],
        pk: 14,
        e: [],
        b: [],
        eb: [],
        k: [],
        pr: [],
        beam: null,
        bt: 3.2,
        wave: 0,
      });
      s.h.r = 13;
      for (let i = 0; i < 4; i++) s.k.push({ x: rr(260, 800), y: rr(110, 430), r: 11, d: rr(0, 6) });
      for (let i = 0; i < 20; i++) s.pr.push({ x: rr(110, 850), y: pick([rr(68, 112), rr(430, 472)]), r: 16, hp: 2, h: rr(24, 74) });
      return s;
    },
    step(s, dt, I) {
      const h = s.h;
      if (s.fly > 0) {
        s.fly -= dt;
        if (s.fly <= 0) {
          this.arena(s, s.n + 1);
          h.x = 150;
          h.inv = 1;
        }
        return;
      }
      s.rt += dt;
      if (h.dcd < -0.25) h.ds = 0;
      if (I.act && h.dcd <= 0) {
        h.ds = ((h.ds ?? 0) + 1) % 3;
        for (const e of s.e) e.cut = 0;
      }
      for (const k of s.up17 ?? [])
        if (touch(k, h, 10)) {
          k.dead = true;
          s[{ SPREAD: 'spread', 'TRIPLE DASH': 'tri', RANGE: 'range' }[k.k]] = true;
          add(s, 500, k.x, k.y - 34, k.k);
          s.shake = 6;
          sfx(400, 1700, 0.4, 0.1);
        }
      s.up17 = (s.up17 ?? []).filter((k) => !k.dead);
      if (!dashing(s, I, dt, 950, 0.17, s.tri && (h.ds ?? 0) < 2 ? 0.2 : 0.5, B17)) walk(s, I, dt, 235, B17);
      h.a = aimOf(I);
      if (I.fire && h.cd <= 0) {
        h.cd = 0.075;
        for (const [o, w] of s.spread
          ? [
              [-9, -0.13],
              [-9, 0],
              [9, 0],
              [9, 0.13],
            ]
          : [
              [-9, 0],
              [9, 0],
            ])
          shot(s, h.x - Math.sin(h.a) * o, h.y + Math.cos(h.a) * o, h.a + w, s.range ? 1050 : 850, { r: s.range ? 9 : 6 });
        sfx(420, 160, 0.05, 0.03);
      }
      const boom = (x, y, c, n, v, z = 16) =>
          bits(s, x, y, [c, tone(c, 1.5), tone(c, 0.7), '#ffb040'], n, v, { r0: 4, r: 11, up: 360, life: 1.7 }),
        CC = { spittor: '#ff4a30', orange: '#ff9020', weeva: '#5058ff' },
        kill = (e, dash) => {
          e.dead = true;
          if (--s.pk <= 0 && s.pu.length) {
            s.pk = 16;
            s.up17 = [...(s.up17 ?? []), { k: s.pu.shift(), x: clamp(e.x, 160, 800), y: clamp(e.y, 120, 420), r: 16 }];
          }
          add(s, (e.big ? 800 : 150) * (dash ? 2 : 1), e.x, e.y - 24);
          boom(e.x, e.y, CC[e.k] ?? '#ffd030', e.big ? 70 : 18, e.big ? 520 : 380);
          s.shake = Math.max(s.shake, e.big ? 12 : 3);
          sfx(e.big ? 80 : 180, 40, e.big ? 0.4 : 0.14, 0.07);
        };
      if (s.wave < 3 && s.rt > [0.2, 3.8, 7.6][s.wave]) {
        const w = s.wave++,
          n = [20, 26, 28][w];
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU;
          s.e.push({
            x: clamp(480 + Math.cos(a) * 340, 120, 840),
            y: clamp(270 + Math.sin(a) * 190, 90, 450),
            r: 15,
            hp: 3,
            v: rr(85, 140),
            k: pick(['spittor', 'orange', 'weeva']),
            born: 0.6 + i * 0.02,
            z: 260,
            ph: rr(0, 6),
          });
        }
        if (w || s.n) {
          const j = jel(gel('curbking', 't', 30, { sat: 1.1 }), 2);
          s.e.push({ x: 700, y: 270, r: 42, pw: VS, j, L: vox(j), v: 48, big: true, k: 'curbking', born: 0.8, z: 260, cd: 2, ph: 0 });
        }
      }
      s.bt -= dt;
      if (!s.beam && s.bt < 0 && s.e.length) s.beam = { x: 870, w: 1 };
      if (s.beam) {
        if (s.beam.w > 0) s.beam.w -= dt;
        else {
          s.beam.x -= 215 * dt;
          if (Math.abs(s.beam.x - h.x) < 12) hurt(s);
          if (s.beam.x < 90) {
            s.beam = null;
            s.bt = 3.4;
          }
        }
      }
      for (const e of [...s.e]) {
        e.born -= dt;
        e.z = Math.max(0, e.z - 520 * dt);
        if (e.born > 0) continue;
        e.hit = (e.hit ?? 0) - dt;
        if (e.vx2) {
          e.x += e.vx2 * dt;
          e.y += e.vy2 * dt;
          e.vx2 *= 0.94;
          e.vy2 *= 0.94;
        }
        const t = (!e.big && near(s.k, e.x, e.y, (k) => hyp(k.x - e.x, k.y - e.y) < 130)?.e) || h;
        herd(s, e, t.x, t.y, e.v, dt, e.big ? 60 : 33);
        e.x = clamp(e.x, 104, 856);
        e.y = clamp(e.y, 74, 466);
        if (e.big && (e.cd -= dt) < 0) {
          e.cd = 2;
          for (let i = 0; i < 12; i++) spit(s, e.x, e.y, (i / 12) * TAU + s.t, 170, { r: 7, l: 4 });
        }
        for (const k of s.k)
          if (!e.big && touch(e, k, -4)) {
            k.dead = true;
            boom(k.x, k.y, '#7dfcff', 12, 240);
            sfx(300, 60, 0.4, 0.08);
          }
        if (touch(e, h, h.dash > 0 ? 12 : e.big ? -14 : -7)) {
          if (h.dash > 0) {
            if (!e.big) kill(e, true);
            else if (!e.half && !e.cut) {
              e.cut = 1;
              const a = Math.atan2(h.dy, h.dx),
                w = rend(s, e, a);
              if (w) {
                for (const [q, o] of [
                  [e, 1],
                  [w, 1],
                ]) {
                  const sd = Math.sign(-(q.x - h.x) * Math.sin(a) + (q.y - h.y) * Math.cos(a)) || 1;
                  q.vx2 = -Math.sin(a) * sd * 260;
                  q.vy2 = Math.cos(a) * sd * 260;
                  q.j.n0 = q.j.n;
                  q.j.ox = null;
                  Object.assign(q.j, { ox: q.j.w / 2, oy: q.j.h / 2, or: Math.max(q.j.w, q.j.h) * 0.52 });
                  q.L = vox(q.j);
                  q.r = 30;
                  q.cd = 1.5;
                  q.half = true;
                }
                s.e.push(w);
                boom(h.x, h.y, '#ffe040', 40, 460);
                s.shake = 11;
                add(s, 2000, h.x, h.y - 40, 'CUT IN TWO');
              }
            }
          } else hurt(s, { push: 70, v: 300 });
        }
      }
      for (const b of s.eb)
        if (b.x < 90 || b.x > 870 || b.y < 60 || b.y > 480) b.dead = true;
        else if (touch(b, h, -4)) hurt(s, { push: 70, v: 300 });
      for (const b of s.b) {
        if (b.x < 70 || b.x > 890 || b.y < 40 || b.y > 500) {
          b.dead = true;
          continue;
        }
        for (const p of s.pr)
          if (!b.dead && touch(b, p)) {
            b.dead = true;
            p.hp--;
            p.h *= 0.7;
            boom(p.x, p.y, '#5a6b8f', 4, 200);
            if (p.hp <= 0) {
              p.dead = true;
              boom(p.x, p.y, '#8fa3cc', 11, 260);
            }
          }
        for (const e of s.e)
          if (!b.dead && !e.dead && e.born <= 0) {
            if (e.big) {
              if (hyp(b.x - e.x, b.y - e.y) > 58 || !carve(s, e, b, 2.6, { up: 200, v: 3 })) continue;
              b.dead = true;
              e.L = vox(e.j);
              boom(b.x, b.y, '#ffd030', 3, 260);
              add(s, 10);
              if (e.j.n < e.j.n0 * (e.half ? 0.5 : 0.36)) kill(e);
            } else if (touch(b, e)) {
              b.dead = true;
              e.hp--;
              e.hit = 0.05;
              if (e.hp <= 0) kill(e);
            }
          }
      }
      for (const k of s.k) {
        if (R() < 0.02) k.d = rr(0, 6);
        k.x = clamp(k.x + Math.cos(k.d) * 18 * dt, 130, 830);
        k.y = clamp(k.y + Math.sin(k.d) * 18 * dt, 100, 440);
        if (!k.dead && touch(k, h, 10)) {
          k.dead = true;
          s.sv = (s.sv ?? 0) + 1;
          add(s, 1000 * s.sv, k.x, k.y - 26);
          sfx(500, 1500, 0.25, 0.08);
        }
      }
      sweep(s);
      s.pr = s.pr.filter((p) => !p.dead);
      if (s.wave === 3 && !s.e.length) {
        if (s.n) s.over = true;
        else {
          s.fly = 1;
          s.beam = null;
          sfx(120, 700, 0.9, 0.08);
        }
      }
    },
    bot(s) {
      const h = s.h,
        k = near(s.up17?.length ? s.up17 : s.k, h.x, h.y),
        G = near(s.e, h.x, h.y, (e) => e.big && !e.half && e.born <= 0),
        I = thumb(s, k?.e ?? { x: 480, y: 270 }, [...s.e.filter((e) => e.born <= 0), ...s.eb], { box: B17, see: 105 });
      if (s.beam && s.beam.w <= 0 && Math.abs(s.beam.x - h.x) < 95 && s.beam.x > h.x) {
        I.mx = 1;
        I.my = 0;
        I.act = s.beam.x - h.x < 70;
      } else if (G && G.d < 130 && h.dcd <= 0) {
        I.mx = G.e.x - h.x;
        I.my = G.e.y - h.y;
        const m = hyp(I.mx, I.my);
        I.mx /= m;
        I.my /= m;
        I.act = true;
      } else if (s.e.filter((e) => e.born <= 0 && hyp(e.x - h.x, e.y - h.y) < 62).length > 1) I.act = true;
      return I;
    },
    draw(s) {
      const f = s.fly > 0 ? 1 - s.fly : 0,
        e3 = f * f * (3 - 2 * f),
        pan = e3 * 1000,
        h = s.h;
      const sky = g.createLinearGradient(0, 0, 0, 540);
      sky.addColorStop(0, '#0c0618');
      sky.addColorStop(1, '#2a0c1c');
      g.fillStyle = sky;
      g.fillRect(0, 0, 960, 540);
      for (let i = 0; i < 40; i++) {
        const x = ((i * 197 + 40) % 1400) - pan * 0.35 - 100,
          y = (i * 83) % 560,
          z = 22 + ((i * 37) % 60);
        box(x, y, z, z * 3, i % 3 ? '#180c2c' : '#22103a');
        box(x, y, z, 3, '#3a1c50');
        if (i % 4 === 0) box(x + z * 0.4, y + 14, 4, z * 2, '#ff6a20');
      }
      const plat = once('p17', () => {
        const c = cv(1600, 1000),
          o = g,
          k0 = K,
          cam = { ...CAM };
        setG(C2(c), 1.6);
        CAM.x = 40;
        CAM.y = 20;
        world();
        g.fillStyle = '#0c1020';
        g.fillRect(84, Y17(484), 792, 70);
        for (let i = 0; i < 44; i++) {
          const hh = 24 + ((i * 7) % 5) * 9;
          box(84 + i * 18, Y17(484), 17, hh, i % 2 ? '#1a2340' : '#141b34');
          if (i % 5 === 2) box(84 + i * 18 + 5, Y17(484) + 8, 7, 4, '#ff7a20');
        }
        for (let j = 0; j < 21; j++)
          for (let i = 0; i < 39; i++) {
            const q = vn(i * 0.45, j * 0.45),
              z = q > 0.68 ? 5 : q > 0.5 ? 2 : 0,
              c2 = q > 0.68 ? '#4c5884' : q > 0.5 ? '#38426a' : (i + j) % 2 ? '#2a3256' : '#262e50',
              x = 100 + i * 20,
              y = 70 + j * 20;
            cube(x, y, 9.4, 9.4, z + 2, c2, 0);
            if ((i * 11 + j * 17) % 53 === 0) box(x - 4, Y17(y - 4, z + 2), 8, 7, '#ff7a20');
          }
        g.strokeStyle = '#ff8a1f';
        g.lineWidth = 3;
        g.strokeRect(88, Y17(58), 784, 356);
        g.strokeStyle = 'rgba(255,170,80,.35)';
        g.lineWidth = 9;
        g.strokeRect(88, Y17(58), 784, 356);
        setG(o, k0);
        Object.assign(CAM, cam);
        return c;
      });
      const pl = (ox) => g.drawImage(plat, ox + 40, 20, 1000, 625);
      pl(-pan);
      if (f) pl(1000 - pan);
      const hx = h.x + (f ? e3 * (150 - h.x) : 0);
      if (!f) {
        for (const k of s.k) {
          g.strokeStyle = '#7dfcff';
          g.lineWidth = 2.5;
          g.beginPath();
          g.ellipse(k.x, Y17(k.y), 21 + Math.sin(s.t * 6) * 2, 14, 0, 0, TAU);
          g.stroke();
        }
        if (h.dash > 0 || h.dcd > 0.2)
          (h.trail ?? []).forEach(([x, y], i, A) => {
            g.globalAlpha = ((0.5 * (i + 1)) / A.length) * Math.min(1, h.dcd * 2.4);
            box(x - 13, Y17(y, 24), 26, 26, MINT);
            g.globalAlpha = 1;
          });
        for (const e of s.e) if (e.born < 0.5) oval(e.x, Y17(e.y), e.big ? (e.half ? 34 : 50) : 19, e.big ? 36 : 13, 'rgba(0,0,0,.42)');
        const L = [
          ...(s.up17 ?? []).map((k) => [
            k.y,
            () => {
              const c = { SPREAD: '#40e8ff', 'TRIPLE DASH': MINT, RANGE: '#ffd030' }[k.k],
                z = 12 + Math.sin(s.t * 5) * 4;
              g.strokeStyle = c;
              g.lineWidth = 3;
              g.beginPath();
              g.ellipse(k.x, Y17(k.y), 28 + Math.sin(s.t * 6) * 3, 19, 0, 0, TAU);
              g.stroke();
              cube(k.x, k.y, 13, 13, 22, c, z);
              cube(k.x, k.y, 7, 7, 4, '#ffffff', z + 22);
              word(k.k, k.x, Y17(k.y, z + 54), 15, '#fff');
            },
          ]),
          ...s.pr.map((p) => [p.y, () => cube(p.x, p.y, 14, 10, p.h, '#56648c')]),
          ...s.k.map((k) => [k.y, () => stack(V('hero', 8), k.x, k.y, 2)]),
          ...s.e.map((e) => [
            e.y,
            () => {
              const b = e.big ? e.z : Math.abs(Math.sin(s.t * 9 + e.ph)) * 5 + e.z;
              stack(e.big ? e.L : V(e.k, 12), e.x, e.y, b + 3, VS, e.hit > 0);
              if (!e.big) for (const o of [-6, 3]) box(e.x + o, Y17(e.y + 13, b + 17), 4, 5, '#fff6b0');
            },
          ]),
          [
            h.y,
            () => {
              if (blink(s)) return;
              oval(h.x, Y17(h.y), 17, 10, 'rgba(0,0,0,.45)');
              stack(V('hero', 14), h.x, h.y, 4, 2.6);
              const u = Math.cos(h.a),
                v = Math.sin(h.a) * 0.84;
              for (const o of [-5, 5]) {
                const ex = h.x + u * 11 - v * o,
                  ey = Y17(h.y, 26) + v * 9 + u * o * 0.6;
                if (v > -0.6) box(ex - 2, ey - 3, 4, 7, '#0a0a14');
              }
            },
          ],
        ];
        L.sort((a, b) => a[0] - b[0]).forEach((q) => q[1]());
        for (const p of s.p) {
          const r = p.r * Math.min(1, p.l * 3);
          cube(p.x, p.y, r * 0.5, r * 0.4, r, p.c, p.z * 0.5);
        }
        chunks(s);
        g.globalCompositeOperation = 'lighter';
        for (const b of s.b) {
          const x = b.x,
            y = Y17(b.y, 14),
            u = x - b.vx * 0.028,
            v = Y17(b.y - b.vy * 0.028, 14);
          line(x, y, u, v, 'rgba(111,245,208,.3)', 12);
          line(x, y, u, v, MINT, 4.5);
          line(x, y, u, v, '#fff', 1.6);
        }
        g.globalCompositeOperation = 'source-over';
        for (const b of s.eb) {
          disc(b.x, Y17(b.y, 12), 9, '#ff2f7f');
          disc(b.x, Y17(b.y, 12), 5, '#fff');
        }
        if (s.beam) {
          const x = s.beam.x,
            w = s.beam.w > 0;
          box(x - (w ? 2 : 6), Y17(60, 34), w ? 4 : 12, 387, w ? 'rgba(255,60,60,.35)' : '#ff3b3b');
          if (!w) box(x - 2, Y17(60, 34), 4, 387, '#fff');
        }
      } else {
        oval(hx, Y17(h.y), 17, 10, 'rgba(0,0,0,.45)');
        stack(V('hero', 14), hx, h.y, 4 + Math.sin(e3 * Math.PI) * 130, 2.6);
      }
      const F = '700 $px "Archivo",system-ui,sans-serif';
      word(s.score.toLocaleString('en'), 28, 30, 28, '#fff', 'left', F);
      word(`WORLD 1-${s.n + 1}`, 932, 28, 20, '#ffb060', 'right', F);
      for (let i = 0; i < 4; i++) box(28 + i * 16, 50, 12, 12, i < s.k.length ? '#7dfcff' : '#2a3350');
      for (const p of s.pop) if (!f) word(p.t, p.x, Y17(p.y), 19, '#fff', 'center', F);
    },
  });
}
