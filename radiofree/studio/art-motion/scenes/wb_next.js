// Shot 6 · The room again, January. The same window and desk; the calendar on the wall now reads JANUARY 2027, and the
// 22nd circles itself in magenta. The street outside is empty. WHO'S KEEPING SCORE? lands on the desk in cut letters.
// The film's disclosure sits under it: it was made with Anthropic's tools (owner, 1 Dec: "keep the disclosure").
SCENES['wb_next'] = (() => {
  const { stack, box, put, glow, words } = RFP, D = WB, ID = 'wb_next', { clamp, lerp } = U;
  return {
    draw(c, lt) {
      const dur = D.dur(ID), tC = D.at(ID, 'circle', 1.2), tS = D.at(ID, 'score', 4.4);
      const cam = { x: lerp(16, -6, D.ease.io(lt / dur)), y: 0, z: D.punch(lt) * lerp(1.12, 1.22, D.ease.io(lt / dur)), fx: 820, fy: 700 };
      const k = clamp((lt - tC) / 0.8, 0, 1);
      stack(c, [
        { sh: D.sky(), d: 0.03, lift: 0 }, { sh: D.city(), d: 0.06, lift: 0.4 }, { fn: (g) => D.snow(g, lt, 50, 11, 0.6), d: 0.06 },
        { sh: D.wall(), d: 0.1, lift: 1 },
        { fn: (g, ox, oy) => { put(g, D.calJan(), 820 + ox, 520 + oy, { sc: 0.66, lift: 0.7 });
          if (k > 0) { const [x, y] = D.cell(4, 22); g.save(); g.translate(820 + ox, 520 + oy); g.scale(0.66, 0.66);
            g.strokeStyle = D.C.mag; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.ellipse(x, y, 54, 44, -0.2, -1.4, -1.4 + Math.PI * 2 * 1.08 * D.ease.out(k)); g.stroke(); g.restore();
            glow(g, 820 + ox + x * 0.66, 520 + oy + y * 0.66, 120, 'rgba(240,2,127,', 0.45 * k); } }, d: 0.1 },
        { sh: D.desk(), d: 0.3, lift: 1.2 },
        { fn: (g, ox, oy) => { glow(g, 640 + ox, 1330 + oy, 520, 'rgba(255,196,110,', 0.32); put(g, D.page(), 470 + ox, 1490 + oy, { rot: -0.07, sc: 0.85, lift: 0.5 }); }, d: 0.32 },
        { fn: (g, ox, oy) => put(g, D.deskLamp(), 930 + ox, 1440 + oy, { lift: 1.3 }), d: 0.36 },
      ], cam);
      if (lt > tS) put(c, D.cut(D.ui('score', "WHO'S KEEPING SCORE?"), '400 84px Anton-400', D.C.ochre), 540, 1440, { sc: D.ease.back((lt - tS) / 0.35), lift: 1.4 });
      D.tag(c, D.ui('disclosure', "MADE WITH ANTHROPIC'S TOOLS"), clamp((lt - 0.4) / 0.4, 0, 1), 1590, D.C.mag);
      box(c);
    },
  };
})();
