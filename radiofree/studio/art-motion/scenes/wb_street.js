// Shot 3 · 20 November, the street. A Helsinki street at night built as stage flats stepping in to its far end; a
// green tram crosses on its rails down there; snow; lamps. On the right pavement a kiosk is lit, and a ream-stack of
// paper drops onto its counter like a brick: 17 000 000 LINES. The camera leans in to it.
SCENES['wb_street'] = (() => {
  const { stack, box, put, glow, W } = RFP, D = WB, ID = 'wb_street', { clamp, lerp } = U;
  return {
    draw(c, lt) {
      const dur = D.dur(ID), tT = D.at(ID, 'tram', 0.2), tB = D.at(ID, 'brick', 3.0);
      const cam = { x: lerp(-24, 30, D.ease.io(lt / dur)), y: 0, z: D.punch(lt, [tB + 0.3]) * lerp(1.0, 1.12, D.ease.io(lt / dur)), fx: 780, fy: 1360 };
      const posts = [[150, 1720, 1.15], [930, 1560, 0.95], [330, 1280, 0.62], [750, 1220, 0.5]];
      stack(c, [
        { sh: D.sky(), d: 0.02, lift: 0 },
        { sh: D.farRow(), d: 0.04, lift: 0.4 },
        { fn: (g, ox, oy) => { const x = lerp(-520, W + 520, clamp((lt - tT) / 5.6, 0, 1)); put(g, D.tram(), x + ox, 1040 + oy, { sc: 0.4, lift: 0.4 }); }, d: 0.05 },
        { sh: D.road(), d: 0.06, lift: 0 },
        { sh: D.flat(-1, 2), d: 0.08 }, { sh: D.flat(1, 2), d: 0.08 },
        { fn: (g, ox, oy) => posts.slice(2).forEach(([x, y, s]) => { put(g, D.lampPost(), x + ox, y + oy, { sc: s }); glow(g, x + ox, y - 550 * s + oy, 260 * s, 'rgba(255,214,140,', 0.55); }), d: 0.1 },
        { sh: D.flat(-1, 1), d: 0.14 }, { sh: D.flat(1, 1), d: 0.14 },
        { fn: (g, ox, oy) => { put(g, D.kiosk(), 790 + ox, 1600 + oy, { sc: 0.9, lift: 1.1 }); glow(g, 790 + ox, 1360 + oy, 300, 'rgba(255,214,140,', 0.35);
          if (lt >= tB) { const k = clamp((lt - tB) / 0.3, 0, 1), y = k < 1 ? lerp(300, 1400, k * k) : 1400 - Math.abs(Math.sin(clamp((lt - tB - 0.3) / 0.3, 0, 1) * Math.PI)) * 18;
            put(g, D.brick(), 790 + ox, y + oy, { sc: 0.92, rot: k < 1 ? (1 - k) * 0.35 : 0, lift: 1.4 }); } }, d: 0.18 },
        { fn: (g, ox, oy) => posts.slice(0, 2).forEach(([x, y, s]) => { put(g, D.lampPost(), x + ox, y + oy, { sc: s, lift: 1.3 }); glow(g, x + ox, y - 550 * s + oy, 260 * s, 'rgba(255,214,140,', 0.6); }), d: 0.2 },
        { sh: D.flat(-1, 0), d: 0.26 }, { sh: D.flat(1, 0), d: 0.26 },
        { fn: (g) => D.snow(g, lt, 130, 3), d: 0.3 },
      ], cam);
      box(c);
    },
  };
})();
