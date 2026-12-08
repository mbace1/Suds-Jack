// Shot 1 · The bedroom, 3:47 AM. A calm blue room; through the window, where a field used to be, the data center and
// its generator yard burn amber. The light lies across the bed, the drone crosses the room as rings, the picture on
// the wall hangs askew and the water in the glass will not sit still. The sleeper holds a pillow over their head.
SCENES['ayh_room'] = (() => {
  const { stack, box, put, glow } = RFP, D = AYH, ID = 'ayh_room', { clamp, lerp } = U, WN = D.WIN;
  return {
    draw(c, lt) {
      const dur = D.dur(ID), [sx, sy] = D.shake(lt, 1);
      const cam = { x: Math.sin(lt * 0.3) * 10, y: lerp(0, 30, D.ease.io(lt / dur)), z: D.punch(lt) * lerp(1.0, 1.08, D.ease.io(lt / dur)), fx: 420, fy: 700 };
      stack(c, [
        { sh: D.sky(900), d: 0.02, lift: 0 },
        { sh: D.hall(880, 0.62), d: 0.04, lift: 0.3 },
        { sh: D.genRow('roomfar', 930, 0.3, 16, null, 20), d: 0.05, lift: 0.3 },
        { fn: (g, ox, oy) => D.heat(g, lt, 930, 0.3, 16, 20, ox, oy), d: 0.05 },
        { sh: D.genRow('roomnear', 1000, 0.5, 9, null, 60), d: 0.07, lift: 0.4 },
        { fn: (g, ox, oy) => { D.heat(g, lt, 1000, 0.5, 9, 60, ox, oy); glow(g, 420 + ox, 900 + oy, 520, 'rgba(255,150,50,', 0.35); }, d: 0.07 },
        { sh: D.wall(), d: 0.12, lift: 1 },
        { fn: (g, ox, oy) => { put(g, D.curtain(-1), WN.x0 - 40 + ox, WN.y0 - 60 + oy, { lift: 0.8 }); put(g, D.curtain(1), WN.x1 + 40 + ox, WN.y0 - 60 + oy, { lift: 0.8 });
          put(g, D.picture(), 900 + ox + sx, 600 + oy + sy, { rot: 0.11 + Math.sin(lt * 47) * 0.006, sc: 0.9, lift: 0.6 }); }, d: 0.13 },
        { fn: (g, ox, oy) => { D.shaft(g, [[WN.x0 + ox, WN.y1 + oy], [WN.x1 + ox, WN.y1 + oy], [1250, 1960], [-60, 1960]], 0.1);
          D.rings(g, 420 + ox, 760 + oy, lt, { n: 8, gap: 170, k: 0.5, a0: -0.25, a1: Math.PI + 0.25 }); }, d: 0.14 },
        { fn: (g, ox, oy) => { put(g, D.stand(), 250 + ox, 1200 + oy, { lift: 1 }); put(g, D.clockBody(0.5), 210 + ox + sx, 1202 + oy, { sc: 0.46, lift: 0.4 }); D.digits(g, 136 + ox + sx, 1128 + oy, 0.44, D.ui('clock', '3:47'));
          glow(g, 210 + ox, 1160 + oy, 170, 'rgba(255,170,60,', 0.5); D.glass(g, 345 + ox + sx * 0.5, 1202 + oy, 0.46, lt); }, d: 0.22 },
        { sh: D.bed(), d: 0.3, lift: 1.3 },
        { fn: (g, ox, oy) => put(g, D.pillow(), 820 + ox + sx * 0.4, 1370 + oy + sy * 0.4, { rot: -0.05, lift: 0.8 }), d: 0.31 },
              ], cam);
      D.tag(c, D.ui('tag1', 'VINELAND, NEW JERSEY · 3:47 AM'), clamp((lt - 0.4) / 0.3, 0, 1), 1570);
      box(c);
    },
  };
})();
