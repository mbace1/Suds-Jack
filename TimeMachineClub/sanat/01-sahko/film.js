// SÄHKÖ: who made the word? Eight beats, one word on the screen at a time. The two dots of the Ä are the spark gap.
import { c, C, INK, WHITE, W, H, cl, lerp, ease, pop, rnd, wide, word, letter, toko, spark, blinks, ground, film } from '../../lib/sana.js';
const SAY = [[0.35, 2.7, 'Kuka keksi sanan sähkö?'], [3.0, 6.5, 'Ennen sanottiin: elektrisiteetti.'], [6.7, 8.2, 'Huh. Aika pitkä!'], [8.6, 11.9, 'Vuonna 1845 lääkäri Samuel Roos mietti uutta sanaa.'], [12.3, 13.9, 'Kipinä sähähti…'], [14.1, 15.7, '…ja säkenöi.'], [16.2, 18.4, 'Sähkö!'], [18.9, 22.0, 'Keksi oma sana!']];
const f = new FontFace('Inter', 'url(../../lib/inter-500.woff2)'); document.fonts.add(await f.load());
const say = (t, col) => { const s = SAY.find(([a, b]) => t >= a && t < b); if (!s) return; c.fillStyle = col; c.font = '500 47px Inter'; c.textAlign = 'center'; c.letterSpacing = '-0.5px'; const w = s[2].split(' '), L = ['']; for (const x of w) { const q = (L[L.length - 1] + ' ' + x).trim(); if (c.measureText(q).width > 820) L.push(x); else L[L.length - 1] = q; } L.forEach((x, i) => c.fillText(x, W / 2, 1520 + i * 62)); };
// the mouth moves with the words: a small breath of the original smile, never a new shape
const talk = (t) => { const s = SAY.find(([a, b]) => t >= a && t < b - 0.35); return s ? 1 + 0.035 * Math.sin((t - s[0]) * 21) + 0.02 * Math.sin((t - s[0]) * 34 + 1) : 1; };
const Z = 236, FY = 640, WY = 1040, breathe = (t) => 5 * Math.sin(t * 1.9);
film({ dur: 22.4, draw: (t, i) => {
  const k2 = Math.floor(i / 2);
  if (t < 2.85) {   // 1. the question
    ground(C.yellow); const a = pop((t - 0.05) / 0.7); toko(c, W / 2, FY + breathe(t), 560 * a, { blink: blinks(t, [1.15]), grin: talk(t) });
    word(c, 'SÄHKÖ', W / 2, WY, Z, { each: (n) => { const k = (t - 0.75 - n * 0.075) / 0.6; return { show: k > 0.03, sy: pop(k), sx: pop(k) }; } }); say(t, INK);
  } else if (t < 8.35) {   // 2-3. the old word is a train, and it takes its time
    ground(C.yellow); const s = 'ELEKTRISITEETTI', L = wide(s, 400), k = cl((t - 2.85) / 3.75), x = lerp(W + 40, -L - 60, k); toko(c, W / 2, FY + breathe(t), 560, { blink: Math.max(blinks(t, [3.3, 7.0, 7.32]), 0), grin: talk(t), rot: 0.055 * Math.sin(cl((t - 2.9) / 3.6) * Math.PI) * -1 });
    if (k < 1) word(c, s, x + L / 2, WY - 40, 400, { each: (n) => ({ dy: -7 * Math.abs(Math.sin(t * 9 + n * 0.8)) }) }); say(t, INK);
  } else if (t < 16.05) {   // 4-6. lights out. 1845. two dots, and something jumps between them
    ground(INK); const u = t - 8.35, y = ease((t - 11.6) / 0.5); toko(c, W / 2, FY + breathe(t), 560, { blink: blinks(t, [8.55, 11.2, 13.3, 15.2]), grin: talk(t) });
    if (t > 8.9 && t < 11.75) word(c, '1845', W / 2, WY, Z, { col: WHITE, each: (n) => { const k = (t - 8.95 - n * 0.09) / 0.5; const q = pop(k) * (1 - ease((t - 11.45) / 0.25)); return { show: k > 0.03 && q > 0.02, sy: q, sx: q }; } });
    if (t > 11.9) { const on = (t0, d) => t >= t0 && t < t0 + d, hiss = on(12.35, 0.55) || on(13.05, 0.32), glit = on(14.2, 0.5) || on(14.85, 0.45), D = word(c, 'SÄHKÖ', W / 2, WY, Z, { col: WHITE, dots: null, each: (n) => { const t0 = n < 3 ? 12.35 + n * 0.16 : 14.2 + (n - 3) * 0.2, k = (t - t0) / 0.45; return { show: k > 0.03, sy: pop(k), sx: pop(k), dx: (hiss && n < 3) || (glit && n > 2) ? 5 * (rnd(k2 + n) - 0.5) : 0 }; } });
      const x0 = W / 2 - wide('SÄHKÖ', Z) / 2, dot = (n) => { let x = x0; [...'SÄHKÖ'].slice(0, n).forEach((q) => { x += wide(q, Z) + 0.085 * Z; }); const d = n === 1 ? [0.135, 0.575] : [0.20, 0.60]; return d.map((q) => [x + q * Z, WY - 0.165 * Z]); }, P = dot(1), Q = dot(4), r = 0.108 * Z, disc = ([x, y], s = 1) => { c.fillStyle = WHITE; c.beginPath(); c.arc(x, y, r * s, 0, 7); c.fill(); }; const a = pop((t - 11.95) / 0.5); disc(P[0], a); disc(P[1], a); if (t > 14.2) { const b = pop((t - 14.2) / 0.4); disc(Q[0], b); disc(Q[1], b); }
      if (hiss) spark(c, P[0], P[1], { seed: k2, w: 13, jag: 0.30, n: 5 }); if (glit) { spark(c, P[1], Q[0], { seed: k2, w: 13, jag: 0.085, n: 9, bow: 64 }); spark(c, Q[0], Q[1], { seed: k2 + 9, w: 13, jag: 0.30, n: 5 }); } }
    say(t, WHITE);
  } else if (t < 18.6) {   // 7. the light comes on
    ground(C.yellow); const k = (t - 16.05) / 0.7, z = 1 + 0.16 * (1 - pop(k)); toko(c, W / 2, FY - 34 * Math.sin(cl(k) * Math.PI) + breathe(t), 560 * z, { blink: blinks(t, [17.6]), grin: 1 + 0.07 * Math.exp(-(t - 16.05) * 1.6) + (talk(t) - 1) }); const D = word(c, 'SÄHKÖ', W / 2, WY, Z * 1, { each: (n) => ({ dy: -46 * Math.max(0, Math.sin((t - 16.15 - n * 0.07) * 8.5)) * Math.exp(-(t - 16.1) * 2.1) }) });
    if (t < 16.75 || (t > 17.25 && t < 17.5)) { spark(c, D[1][0], D[1][1], { seed: k2, w: 13, jag: 0.30, n: 5 }); spark(c, D[1][1], D[4][0], { seed: k2 + 4, w: 13, jag: 0.085, n: 9, bow: 64 }); spark(c, D[4][0], D[4][1], { seed: k2 + 8, w: 13, jag: 0.30, n: 5 }); } say(t, INK);
  } else {   // 8. and now you
    ground(C.magenta); toko(c, W / 2, FY + breathe(t), 560, { blink: blinks(t, [18.75, 20.9]), grin: talk(t) }); const g = [['KEKSI', 18.95], ['OMA SANA', 19.45]]; g.forEach(([s, t0], l) => word(c, s, W / 2, WY - 30 + l * 205, 152, { col: WHITE, each: (n) => { const k = (t - t0 - n * 0.05) / 0.5; return { show: k > 0.03, sy: pop(k), sx: pop(k) }; } })); } } });
