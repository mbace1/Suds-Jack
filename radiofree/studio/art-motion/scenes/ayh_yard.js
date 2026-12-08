// Shot 2 · The yard. Outside the fence: the windowless hall, and in front of it the generators in three cut rows, each
// with its number stencilled on the side — the near row ends on 60, 61, 62. Heat climbs off every stack. A neighbour's
// roof and its one lit bedroom window stand in the bottom corner, on this side of the chain-link.
SCENES['ayh_yard'] = (() => {
  const { stack, box, put, glow, W, H } = RFP, D = AYH, ID = 'ayh_yard', { clamp, lerp } = U;
  return {
    draw(c, lt) {
      const dur = D.dur(ID), tN = D.at(ID, 'count', 1.2);
      const cam = { x: lerp(-36, 36, D.ease.io(lt / dur)), y: 0, z: D.punch(lt, [tN]) * 1.03, fx: 540, fy: 1100 };
      stack(c, [
        { sh: D.sky(760), d: 0.02, lift: 0 },
        { sh: D.hall(790, 1.15), d: 0.05, lift: 0.4 },
        { fn: (g, ox, oy) => glow(g, 540 + ox, 820 + oy, 800, 'rgba(255,150,50,', 0.3), d: 0.05 },
        { fn: (g) => { g.fillStyle = '#17191f'; g.fillRect(-100, 780, W + 200, H); }, d: 0.06 },
        { sh: D.genRow('y1', 900, 0.5, 11, 37, -40), d: 0.09, lift: 0.5 },
        { fn: (g, ox, oy) => D.heat(g, lt, 900, 0.5, 11, -40, ox, oy), d: 0.09 },
        { sh: D.genRow('y2', 1110, 0.8, 7, 50, -30), d: 0.16, lift: 0.8 },
        { fn: (g, ox, oy) => D.heat(g, lt, 1110, 0.8, 7, -30, ox, oy), d: 0.16 },
        { sh: D.genRow('y3b', 1420, 1.25, 4, 59, -20), d: 0.27, lift: 1.2 },
        { fn: (g, ox, oy) => { D.heat(g, lt, 1420, 1.25, 4, -20, ox, oy);
          const k = lt < tN ? 0 : D.ease.back((lt - tN) / 0.3); if (k) { const x = -20 + 3 * 226 * 1.25 + 55 + ox, y = 1420 - 55 + oy; g.save(); g.strokeStyle = D.C.amber; g.lineWidth = 9; g.globalAlpha = clamp(k, 0, 1); g.beginPath(); g.ellipse(x, y, 88 * k, 58 * k, -0.08, 0, Math.PI * 2); g.stroke(); g.restore(); } }, d: 0.27 },
        { fn: (g, ox, oy) => D.rings(g, 540 + ox, 1240 + oy, lt, { n: 8, gap: 190, k: 0.34, a0: 0, a1: Math.PI * 2 }), d: 0.28 },
        { sh: D.fence(1500, 520), d: 0.4, lift: 1.6 },
        { fn: (g, ox, oy) => { put(g, D.house(1), 150 + ox, 2050 + oy, { sc: 1.5, lift: 1.4 }); glow(g, 100 + ox, 1700 + oy, 150, 'rgba(255,200,110,', 0.45); }, d: 0.48 },
      ], cam);
      D.tag(c, D.ui('tag2', 'GAS GENERATORS, NEXT TO HOMES'), clamp((lt - tN - 0.2) / 0.3, 0, 1), 1570);
      box(c);
    },
  };
})();
