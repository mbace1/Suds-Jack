// Shot 5 · The nightstand, close. The clock, the glass, the earplugs that did not help; the window's amber lies on all
// of it and the rings keep coming. On the punchline the minute turns: 3:47 becomes 3:48. Nothing else changes.
SCENES['ayh_clock'] = (() => {
  const { stack, box, put, glow, W, H } = RFP, D = AYH, ID = 'ayh_clock', { clamp, lerp } = U;
  return {
    draw(c, lt) {
      const dur = D.dur(ID), tT = D.at(ID, 'turn', 2.4), [sx, sy] = D.shake(lt, 1.3);
      const cam = { x: Math.sin(lt * 0.3) * 8, y: 0, z: D.punch(lt, [tT]) * lerp(1.0, 1.07, D.ease.io(lt / dur)), fx: 480, fy: 1100 };
      stack(c, [
        { sh: D.sky(700), d: 0.02, lift: 0 },
        { sh: D.hall(700, 0.9), d: 0.03, lift: 0.3 },
        { sh: D.genRow('clk', 800, 0.6, 8, null, 40), d: 0.05, lift: 0.4 },
        { fn: (g, ox, oy) => { D.heat(g, lt, 800, 0.6, 8, 40, ox, oy); glow(g, 600 + ox, 720 + oy, 700, 'rgba(255,150,50,', 0.36); }, d: 0.05 },
        { fn: (g, ox, oy) => { g.fillStyle = D.C.wall0; g.fillRect(-100 + ox, -100, 250, H); g.fillRect(-100, 830 + oy, W + 200, H); g.fillStyle = D.C.sheetC; g.fillRect(150 + ox, -100, 24, 930 + oy + 100); g.fillRect(150 + ox, 806 + oy, W, 26); g.fillRect(620 + ox, -100, 16, 910 + oy + 100);
          g.fillStyle = D.C.pillowD; g.fillRect(110 + ox, 830 + oy, W, 40); }, d: 0.1 },
        { fn: (g, ox, oy) => { D.shaft(g, [[180 + ox, 870 + oy], [W + 60, 870 + oy], [W + 60, 1760], [-60, 1760]], 0.12); D.rings(g, 620 + ox, 760 + oy, lt, { n: 8, gap: 180, k: 0.5, a0: -0.1, a1: Math.PI + 0.1 }); }, d: 0.11 },
        { sh: D.standTop(), d: 0.26, lift: 1.3 },
        { fn: (g, ox, oy) => { put(g, D.clockBody(1), 400 + ox + sx, 1440 + oy + sy, { sc: 1.5, lift: 0.9 });
          const turned = lt >= tT, flick = turned && lt < tT + 0.12 ? 0.35 : 1; D.digits(g, 400 + ox + sx - 250, 1440 + oy + sy - 250, 1.5, turned ? D.ui('clock2', '3:48') : D.ui('clock', '3:47'), flick);
          glow(g, 400 + ox, 1300 + oy, 420, 'rgba(255,170,60,', 0.34); }, d: 0.28 },
        { fn: (g, ox, oy) => { D.glass(g, 850 + ox + sx * 0.6, 1470 + oy, 1.15, lt); put(g, D.plugs(), 890 + ox + sx, 1600 + oy + sy, { rot: 0.2, sc: 1.2, lift: 0.3 }); }, d: 0.32 },
      ], cam);
      D.tag(c, D.ui('tag5a', 'MICROSOFT: SUPPLIERS MUST MEET THE LAW'), clamp((lt - 1.0) / 0.3, 0, 1), 1508);
      D.tag(c, D.ui('tag5b', 'NEBIUS, DATAONE: NO COMMENT ON THE CASE'), clamp((lt - 1.4) / 0.3, 0, 1), 1570);
      box(c);
    },
  };
})();
