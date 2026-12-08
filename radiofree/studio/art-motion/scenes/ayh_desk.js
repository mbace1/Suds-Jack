// Shot 3 · The state's desk. From above: a wire tray labelled AIR PERMITS with nothing in it, and beside it the one
// paper there is — the state environment department's penalty, with the sum and the count. Its date stamps itself on.
SCENES['ayh_desk'] = (() => {
  const { stack, box, put, glow, W, H } = RFP, D = AYH, ID = 'ayh_desk', { clamp, lerp } = U;
  return {
    draw(c, lt) {
      const dur = D.dur(ID), tF = D.at(ID, 'fine', 0.9), tS = D.at(ID, 'stamp', 2.0);
      const cam = { x: Math.sin(lt * 0.35) * 8, y: lerp(-20, 20, D.ease.io(lt / dur)), z: D.punch(lt, [tS + 0.05]) * 1.02, fx: 540, fy: 900 };
      stack(c, [
        { sh: D.desk(), d: 0.02, lift: 0 },
        { fn: (g, ox, oy) => glow(g, 420 + ox, 700 + oy, 900, 'rgba(255,240,210,', 0.16), d: 0.02 },
        { fn: (g, ox, oy) => { put(g, D.tray(), 450 + ox, 900 + oy, { rot: -0.05, sc: 1.3, lift: 1.1 });
          g.save(); g.translate(450 + ox, 900 + oy); g.rotate(-0.05); g.font = '700 44px Inter'; g.fillStyle = 'rgba(200,210,230,.34)'; g.textAlign = 'center'; g.fillText(D.ui('empty', '( EMPTY )'), 0, 12); g.restore(); }, d: 0.06 },
        { fn: (g, ox, oy) => { const k = D.ease.out((lt - tF) / 0.45), x = lerp(W + 400, 650, k) + ox, y = 1290 + oy, rot = lerp(0.5, 0.07, k); if (lt < tF) return;
          put(g, D.doc('fine', 620, 560, 96, 330), x, y, { rot, lift: 1.3 });
          g.save(); g.translate(x, y); g.rotate(rot); g.textAlign = 'center';
          g.font = '400 36px Anton-400'; g.fillStyle = D.C.card; g.fillText(D.ui('agency', 'NJ DEPT. OF ENVIRONMENTAL PROTECTION'), 0, -218);
          g.font = '700 30px Inter'; g.fillStyle = '#5a5248'; g.fillText(D.ui('finehead', 'PENALTY · AIR POLLUTION CONTROL'), 0, -136);
          g.font = '400 150px Anton-400'; g.fillStyle = D.C.ink; g.fillText(D.ui('sum', '$1,070,000'), 0, 24);
          g.font = '400 46px Anton-400'; g.fillStyle = D.C.red; g.fillText(D.ui('count', '62 GENERATORS · NO PERMITS'), 0, 94);
          D.stamp(g, 150, 200, D.ui('stamp', '22 SEP 2026'), lt < tS ? 0 : D.ease.back((lt - tS) / 0.22), { size: 46, rot: -0.12 });
          g.restore(); }, d: 0.1 },
      ], cam);
      D.tag(c, D.ui('tag3', 'STATE PENALTY, 22 SEP 2026 · DATAONE DISPUTES IT'), clamp((lt - tS - 0.3) / 0.3, 0, 1), 1570);
      box(c);
    },
  };
})();
