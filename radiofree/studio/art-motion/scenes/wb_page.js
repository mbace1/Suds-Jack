// Shot 2 · The page, close. The first line is there; the second writes itself — "…and the proof fits in a tweet."
// Then the later dates flicker at the bottom of the page in magenta, and last, the line about The Song.
SCENES['wb_page'] = (() => {
  const { stack, box, put, glow, W, H } = RFP, D = WB, ID = 'wb_page', { clamp, lerp } = U;
  return {
    draw(c, lt) {
      const dur = D.dur(ID), tT = D.at(ID, 'tweet', 1.0), tD = D.at(ID, 'dates', 2.4);
      const cam = { x: lerp(-12, 12, D.ease.io(lt / dur)), y: 0, z: D.punch(lt) * lerp(1.0, 1.06, D.ease.io(lt / dur)), fx: 540, fy: 1180 };
      stack(c, [
        { fn: (g) => { g.fillStyle = D.C.wood1; g.fillRect(-100, -100, W + 200, H + 200); g.strokeStyle = 'rgba(255,220,170,.08)'; g.lineWidth = 3; for (let y = -60; y < H; y += 54) { g.beginPath(); g.moveTo(-100, y); g.bezierCurveTo(300, y - 10, 700, y + 14, W + 100, y - 6); g.stroke(); } }, d: 0.02 },
        { fn: (g, ox, oy) => { glow(g, 820 + ox, 700 + oy, 700, 'rgba(255,196,110,', 0.16);
          const px = 540 + ox, py = 1190 + oy; put(g, D.page(), px, py, { rot: -0.03, sc: 1.5, lift: 0.6 });
          g.save(); g.translate(px, py); g.rotate(-0.03); g.scale(1.5, 1.5);
          g.font = '600 46px Caveat-600'; g.fillStyle = D.C.blueInk; g.fillText(D.ui('l1', "It's November 21st, 2026."), -190, -280);
          const t2 = D.ui('l2', '…and the proof fits in a tweet.'), n = Math.floor(clamp((lt - tT) * 22, 0, t2.length)); g.fillText(t2.slice(0, n), -190, -168);
          ['22 JAN', '7 FEB', '9 FEB', '10 FEB'].forEach((d, i) => { const ti = tD + i * 0.4; if (lt < ti) return; const fl = 0.55 + 0.45 * Math.abs(Math.sin(lt * 6 + i * 2));
            g.globalAlpha = fl; g.font = '700 30px RobotoCondensed'; g.fillStyle = D.C.mag; g.fillText(d, -190 + i * 112, 2); g.globalAlpha = 1; });
          const tS = tD + 1.9; if (lt > tS) { g.globalAlpha = clamp((lt - tS) / 0.6, 0, 1) * (0.75 + 0.25 * Math.sin(lt * 3)); g.font = '600 40px Caveat-600'; g.fillStyle = D.C.mag; g.fillText(D.ui('song', '14 FEB · The Song is first played…'), -190, 112); g.globalAlpha = 1; }
          g.restore(); }, d: 0.12 },
      ], cam);
      box(c);
    },
  };
})();
