// Shot 5 · He walks backwards. Down the middle of the snowy street, facing us, the man walks AWAY from us — backwards —
// smaller with every step, rim-lit by the lamps. As he passes each post, his own words hang on it: NOT A TIME
// TRAVELER · NOV 21: AN ANNIVERSARY · JAN 22: MY BIRTHDAY · THE SONG: POETRY. The rumours drift the other way.
SCENES['wb_walk'] = (() => {
  const { stack, box, put, glow } = RFP, D = WB, ID = 'wb_walk', { clamp, lerp } = U;
  const POSTS = [[160, 1760, 1.2], [920, 1500, 0.92], [330, 1300, 0.66], [760, 1210, 0.5]];
  return {
    draw(c, lt) {
      const dur = D.dur(ID), ws = [1, 2, 3, 4].map((i) => D.at(ID, 'w' + i, 0.8 + (i - 1) * 1.9));
      const cam = { x: Math.sin(lt * 0.3) * 10, y: 0, z: lerp(1.0, 1.06, D.ease.io(lt / dur)), fx: 540, fy: 1250 };
      const u = clamp(lt / (dur - 0.6), 0, 1), fy = lerp(1900, 1130, Math.pow(u, 0.72)), fs = lerp(1.5, 0.36, Math.pow(u, 0.72));
      const hang = (g, ox, oy, i) => { const [x, y, s] = POSTS[i], t0 = ws[i]; if (lt < t0) return; const k = D.ease.back((lt - t0) / 0.35), sw = Math.sin((lt - t0) * 2.6) * 0.06 * Math.exp(-(lt - t0) * 1.2);
        put(g, D.sign('w' + (i + 1), D.ui('w' + (i + 1), '')), clamp(x, 330, 750) + ox, y - 640 * s + oy, { sc: s * 0.7 * k, rot: sw, lift: 0.8 }); };
      stack(c, [
        { sh: D.sky(), d: 0.02, lift: 0 }, { sh: D.farRow(), d: 0.04, lift: 0.4 }, { sh: D.road(), d: 0.06, lift: 0 },
        { sh: D.flat(-1, 2), d: 0.08 }, { sh: D.flat(1, 2), d: 0.08 },
        { fn: (g, ox, oy) => [2, 3].forEach((i) => { const [x, y, s] = POSTS[i]; put(g, D.lampPost(), x + ox, y + oy, { sc: s }); glow(g, x + ox, y - 550 * s + oy, 260 * s, 'rgba(255,214,140,', 0.55); hang(g, ox, oy, i); }), d: 0.1 },
        { sh: D.flat(-1, 1), d: 0.14 }, { sh: D.flat(1, 1), d: 0.14 },
        { fn: (g, ox, oy) => D.figure(g, 540 + ox + Math.sin(lt * 0.6) * 8, fy + oy, fs, lt), d: 0.16 },
        { fn: (g, ox, oy) => [0, 1].forEach((i) => { const [x, y, s] = POSTS[i]; put(g, D.lampPost(), x + ox, y + oy, { sc: s, lift: 1.3 }); glow(g, x + ox, y - 550 * s + oy, 260 * s, 'rgba(255,214,140,', 0.6); hang(g, ox, oy, i); }), d: 0.2 },
        { sh: D.flat(-1, 0), d: 0.26 }, { sh: D.flat(1, 0), d: 0.26 },
        { fn: (g, ox, oy) => ['b1', 'b2', 'b4'].forEach((k, i) => { const p = (lt * 0.11 + i * 0.33) % 1, y = lerp(1120, 1600, p), s = lerp(0.45, 1.15, p);
          g.save(); g.globalAlpha = 0.9 * Math.min(1, (1 - p) * 4, p * 6); put(g, D.bubble(k, D.ui(k, k)), 540 + (i - 1) * 320 * p + ox, y + oy, { sc: s, lift: 1.2 }); g.restore(); }), d: 0.28 },
        { fn: (g) => D.snow(g, lt, 130, 5), d: 0.3 },
      ], cam);
      D.tag(c, D.ui('tag5', 'HIS WORDS, 25 NOV · THE REPLIES: PARAPHRASED'), clamp((lt - ws[3] - 0.6) / 0.3, 0, 1), 1590);
      box(c);
    },
  };
})();
