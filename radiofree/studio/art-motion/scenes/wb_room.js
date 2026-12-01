// Shot 1 · The room, July. A winter-night room (the film is made in November; the page is dated July): the window
// on the left full of Helsinki roofs and the radio mast, snow falling past it; a desk lamp's warm pool on the desk;
// the diary page under it. 21 JULY 2026 stamps itself on the page, then the first line writes itself.
SCENES['wb_room'] = (() => {
  const { stack, box, put, glow } = RFP, D = WB, ID = 'wb_room', { clamp, lerp } = U;
  return {
    draw(c, lt) {
      const dur = D.dur(ID), tD = D.at(ID, 'date', 0.5), tW = D.at(ID, 'write', 1.5);
      const cam = { x: Math.sin(lt * 0.35) * 10, y: lerp(0, 50, D.ease.io(lt / dur)), z: D.punch(lt) * lerp(1.0, 1.12, D.ease.io(lt / dur)), fx: 520, fy: 1420 };
      stack(c, [
        { sh: D.sky(), d: 0.03, lift: 0 },
        { sh: D.city(), d: 0.06, lift: 0.4 },
        { fn: (g) => D.snow(g, lt, 50, 9, 0.6), d: 0.06 },
        { sh: D.wall(), d: 0.1, lift: 1 },
        { fn: (g, ox, oy) => put(g, D.calNov(), 820 + ox, 520 + oy, { sc: 0.66, lift: 0.7 }), d: 0.1 },
        { sh: D.desk(), d: 0.3, lift: 1.2 },
        { fn: (g, ox, oy) => { glow(g, 640 + ox, 1330 + oy, 520, 'rgba(255,196,110,', 0.42);
          const px = 470 + ox, py = 1490 + oy; put(g, D.page(), px, py, { rot: -0.07, sc: 0.85, lift: 0.5 });
          g.save(); g.translate(px, py); g.rotate(-0.07); g.scale(0.85, 0.85);
          D.stamp(g, 120, -300, D.ui('dated', '21 JULY 2026'), lt < tD ? 0 : D.ease.back((lt - tD) / 0.25), { size: 34, rot: -0.08 });
          const t1 = D.ui('l1', "It's November 21st, 2026."), n = Math.floor(clamp((lt - tW) * 20, 0, t1.length));
          g.font = '600 50px Caveat-600'; g.fillStyle = D.C.blueInk; g.fillText(t1.slice(0, n), -190, -224);
          g.restore(); }, d: 0.32 },
        { fn: (g, ox, oy) => { put(g, D.deskLamp(), 930 + ox, 1440 + oy, { lift: 1.3 }); glow(g, 685 + ox, 1200 + oy, 160, 'rgba(255,230,170,', 0.8); }, d: 0.36 },
      ], cam);
      box(c);
    },
  };
})();
