// Shot 4 · 21 November, the calendar. The November page fills the wall: CLAIM is pencilled on the 20th, then
// VERIFIED stamps itself onto the 21st in magenta and the July page tucked behind the calendar lights up. The replies
// pin themselves to the wall below, one after another (paraphrased themes, nobody's words).
SCENES['wb_cal'] = (() => {
  const { stack, box, put, glow, W, H } = RFP, D = WB, ID = 'wb_cal', { clamp, lerp } = U;
  return {
    draw(c, lt) {
      const dur = D.dur(ID), tC = D.at(ID, 'claim', 0.6), tS = D.at(ID, 'stamp', 1.6), tB = D.at(ID, 'replies', 2.3);
      const cam = { x: Math.sin(lt * 0.4) * 8, y: 0, z: D.punch(lt, [tS + 0.05]) * lerp(1.0, 1.05, D.ease.io(lt / dur)), fx: 540, fy: 1100 };
      const CX = 540, CY = 660, SC = 1.08;
      stack(c, [
        { fn: (g) => { g.fillStyle = D.C.wall0; g.fillRect(-100, -100, W + 200, H + 200); g.fillStyle = 'rgba(255,230,200,.035)'; for (let x = -90; x < W + 90; x += 36) g.fillRect(x, -100, 12, H + 200);
          glow(g, 540, 900, 900, 'rgba(255,196,110,', 0.22); }, d: 0.02 },
        { fn: (g, ox, oy) => { const k = lt > tS ? clamp((lt - tS) / 0.5, 0, 1) : 0; put(g, D.page(), 860 + ox, 1300 + oy, { rot: 0.16, sc: 0.34, lift: 0.5 }); if (k) glow(g, 860 + ox, 1300 + oy, 260, 'rgba(240,2,127,', 0.4 * k); }, d: 0.05 },
        { fn: (g, ox, oy) => { put(g, D.calNov(), CX + ox, CY + oy, { sc: SC, lift: 0.9 });
          g.save(); g.translate(CX + ox, CY + oy); g.scale(SC, SC);
          const [x20, y20] = D.cell(6, 20), [x21, y21] = D.cell(6, 21);
          if (lt > tC) { g.save(); g.translate(x20, y20 + 46); g.rotate(-0.08); g.font = '600 26px Caveat-600'; g.fillStyle = D.C.blueInk; g.textAlign = 'center'; g.fillText(D.ui('claim', 'CLAIM'), 0, 0); g.restore(); }
          D.stamp(g, x21 + 6, y21 + 6, D.ui('stamp', 'VERIFIED'), lt < tS ? 0 : D.ease.back((lt - tS) / 0.22), { size: 30, rot: -0.16 });
          g.restore(); }, d: 0.06 },
        { fn: (g, ox, oy) => ['b1', 'b2', 'b3', 'b4'].forEach((k, i) => { const t0 = tB + i * 0.5; if (lt < t0) return; const p = D.ease.back((lt - t0) / 0.3);
          put(g, D.bubble(k, D.ui(k, k)), [300, 760, 330, 740][i] + ox, [1420, 1455, 1525, 1560][i] + oy - (lt - t0) * 3, { sc: 0.9 * p, rot: [-0.05, 0.04, 0.03, -0.04][i], lift: 1.2 }); }), d: 0.12 },
      ], cam);
      D.tag(c, D.ui('tag4', 'VERIFIED IN LEAN · HUMANS ARE STILL READING IT'), clamp((lt - tS - 0.6) / 0.3, 0, 1), 1590);
      box(c);
    },
  };
})();
