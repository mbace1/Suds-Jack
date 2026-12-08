// Shot 4 · The lawsuit. Three paper houses stand in a row at the fence, each with one bedroom window lit, the yard's
// glow behind them. Their complaint comes down in front: the court, and the three companies it names, in plain type.
SCENES['ayh_suit'] = (() => {
  const { stack, box, put, glow, W, H } = RFP, D = AYH, ID = 'ayh_suit', { clamp, lerp } = U;
  return {
    draw(c, lt) {
      const dur = D.dur(ID), tD = D.at(ID, 'paper', 0.7), tS = D.at(ID, 'filed', 2.2), [sx, sy] = D.shake(lt, 0.8);
      const cam = { x: Math.sin(lt * 0.3) * 10, y: 0, z: D.punch(lt, [tS + 0.05]) * lerp(1.0, 1.05, D.ease.io(lt / dur)), fx: 540, fy: 1300 };
      stack(c, [
        { sh: D.sky(1120), d: 0.02, lift: 0 },
        { sh: D.hall(1100, 0.8), d: 0.04, lift: 0.3 },
        { sh: D.genRow('suit', 1170, 0.42, 12, null, 10), d: 0.06, lift: 0.4 },
        { fn: (g, ox, oy) => { D.heat(g, lt, 1170, 0.42, 12, 10, ox, oy); glow(g, 540 + ox, 1120 + oy, 760, 'rgba(255,150,50,', 0.3); D.rings(g, 540 + ox, 1140 + oy, lt, { n: 7, gap: 170, k: 0.4 }); }, d: 0.06 },
        { fn: (g) => { g.fillStyle = '#0e1120'; g.fillRect(-100, 1500, W + 200, H); }, d: 0.1 },
        { sh: D.fence(1190, 330), d: 0.12, lift: 0.8 },
        { fn: (g, ox, oy) => [0, 1, 2].forEach((i) => { put(g, D.house(i), [210, 540, 870][i] + ox + sx * (i - 1) * 0.3, 1560 + oy + sy * 0.3, { sc: 1.04, lift: 1.2 }); glow(g, [140, 478, 800][i] + ox, [1390, 1360, 1400][i] + oy, 90, 'rgba(255,200,110,', 0.5); }), d: 0.2 },
        { fn: (g, ox, oy) => { if (lt < tD) return; const k = D.ease.out((lt - tD) / 0.5), x = 540 + ox, y = lerp(-500, 905, k) + oy, rot = lerp(-0.2, -0.03, k), DS = 0.88;   // smaller and higher: the three roofs stay in the picture
          put(g, D.doc('suit', 700, 700, 110, 460), x, y, { rot, lift: 1.6, sc: DS });
          g.save(); g.translate(x, y); g.rotate(rot); g.scale(DS, DS); g.textAlign = 'center';
          g.font = '400 38px Anton-400'; g.fillStyle = D.C.card; g.fillText(D.ui('court', 'U.S. DISTRICT COURT · DISTRICT OF NEW JERSEY'), 0, -282);
          g.font = '700 32px Inter'; g.fillStyle = '#5a5248'; g.fillText(D.ui('suithead', 'PROPOSED CLASS ACTION'), 0, -196);
          g.font = '400 54px Anton-400'; g.fillStyle = D.C.ink; g.fillText(D.ui('plaintiffs', 'THREE NEIGHBORS'), 0, -122);
          g.font = '600 38px Inter'; g.fillStyle = '#5a5248'; g.fillText('v.', 0, -76);
          g.font = '400 88px Anton-400'; g.fillStyle = D.C.ink; ['MICROSOFT', 'NEBIUS', 'DATAONE'].forEach((n, i) => g.fillText(D.ui('d' + (i + 1), n), 0, 14 + i * 90));
          D.stamp(g, 190, 282, D.ui('filed', 'FILED 2 DEC 2026'), lt < tS ? 0 : D.ease.back((lt - tS) / 0.22), { size: 44, rot: -0.1 });
          g.restore(); }, d: 0.3 },
      ], cam);
      D.tag(c, D.ui('tag4', 'ALLEGATIONS IN A LAWSUIT · NOT YET TESTED IN COURT'), clamp((lt - tS - 0.3) / 0.3, 0, 1), 1590);
      box(c);
    },
  };
})();
