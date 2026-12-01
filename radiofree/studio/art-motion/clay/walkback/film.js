// WALKING BACKWARDS (RFH, Helsinki 8 · the July "future diary"), papercut v1 stills, 1 Dec. Owner's pitch:
// pitches/2026-11-30-walking-backwards.md; owner, 1 Dec: "Yes, make stills, keep the disclosure."
// DEVICE: a diary written in July, its dates stamping themselves on a wall calendar; the man who wrote it walks
// BACKWARDS down a night street, away from the calendar, while the rumours walk forwards. No speech, no face.
// LOOK: the house papercut shadowbox (scenes/rfp_kit.js), night: navy card sky, ochre lamplight, magenta for the
// one loud thing. Rendered as a pipeline page film through shim.js (no third-party engine).
//   1 · DIARY      a room at night; on the desk, a page dated 21 JULY 2026; its first line writes itself
//   2 · DATES      the page close: "…and the proof fits in a tweet."; the later dates flicker at its edge
//   3 · THE BRICK  a Helsinki street, snow, a tram; a stack of paper lands on a kiosk counter: 17 000 000 LINES
//   4 · VERIFIED   the November calendar: CLAIM on the 20th, VERIFIED stamps onto the 21st; the replies pile up
//   5 · BACKWARDS  the street: his silhouette walks backwards away from us; his own words hang on the lamp posts
//   6 · NEXT       the room again: January 2027 on the wall, 22 circled; WHO'S KEEPING SCORE?
import * as CAP from '../../pipeline/text/captions.js';

const W = 1080, H = 1920, FPS = 30, TAU = Math.PI * 2;
const Q = new URLSearchParams(location.search), LANG = Q.get('lang') || 'en';
const FONT_DIR = Q.get('fonts') || '../../am/' + encodeURIComponent('代码工程') + '/lib/fonts/';
for (const [fam, file] of [['Inter', 'Inter-var.woff'], ['RobotoCondensed', 'RobotoCondensed-var.woff'], ['Anton-400', 'Anton-400.woff'], ['ArchivoBlack-400', 'ArchivoBlack-400.woff'], ['Caveat-600', 'Caveat-600.woff']]) {
  const f = new FontFace(fam, `url(${FONT_DIR}${file})`, ['Inter', 'RobotoCondensed'].includes(fam) ? { weight: '100 900' } : {}); document.fonts.add(await f.load()); }
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
const ease = { out: (k) => 1 - Math.pow(1 - clamp(k), 3), io: (k) => { k = clamp(k); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; } };
const R = window.RFP, { sheet, sprite, put, stack, words, glow, box, pop } = R;

await CAP.loadFonts(FONT_DIR);
const COPY = await CAP.loadCopy('copy.json');
const BEATS = [['s1', 0], ['s2', 6.5], ['s3', 13.0], ['s4', 20.0], ['s5', 27.0], ['s6', 36.0], ['end', 44.0]];
const P = CAP.plan(COPY, LANG, BEATS, { snap: 0.25 }), T = P.T, DUR = T.end, UI = P.ui;
const popT = (id) => { const c = P.captions.find((c) => c.id === id); return (c.words.find((w) => w.pop) || c.words[0]).t; };
const EV = { write: T.s1 + 1.6, tweet: T.s2 + 1.2, dates: T.s2 + 2.6, tram: T.s3 + 0.3, brick: popT('claim') - 0.25, claimMark: T.s4 + 0.6, stamp: popT('verified'),
  w1: T.s5 + 1.2, w2: T.s5 + 3.0, w3: T.s5 + 4.8, w4: T.s5 + 6.6, circle: popT('next'), score: T.end - 3.4 };
for (let i = 0; i < 4; i++) EV['b' + i] = +(EV.stamp + 0.7 + i * 0.55).toFixed(3);
const cueNames = ['write', 'tweet', 'brick', 'stamp', 'b0', 'w1', 'w2', 'w3', 'w4', 'circle'];

const out = document.createElement('canvas'); out.width = W; out.height = H; document.body.appendChild(out); out.style.width = '100%';
const g = out.getContext('2d');
// the night palette (this film's own): navy card, plum walls, ochre lamplight, one magenta
const N = { sky0: '#070914', sky1: '#0c1022', sky2: '#121a33', sky3: '#1a2442', sky4: '#25304f', roof: '#1b1622', roof2: '#261d2c', wall: '#2b1e2c', wallD: '#1e1520',
  card: '#e2d4b4', cardD: '#c9b994', ink: '#15120f', ochre: '#e3a33a', lamp: '#ffd98a', mag: '#f0027f', snow: '#e6e0d2', snowD: '#bdb8b0', tram: '#2f6b4f', wood: '#3a2618', red: '#b8321e' };
const rngOf = (s) => U.rng(s);

// ------------------------------------------------------------------ sheets: the sky, the far roofs with the radio mast, the room
const sky = sheet('wb_sky', (s) => {
  const bands = [N.sky0, N.sky1, N.sky2, N.sky3, N.sky4]; const step = 1250 / bands.length;
  bands.forEach((col, i) => { s.fillStyle = col; s.beginPath(); s.moveTo(-90, i * step - 90 * (i === 0)); for (let x = -90; x <= W + 90; x += 60) s.lineTo(x, i * step + Math.sin(x * 0.005 + i * 1.7) * 16); s.lineTo(W + 90, H + 90); s.lineTo(-90, H + 90); s.closePath(); s.fill(); });
  const r = rngOf(7); s.fillStyle = N.card; for (let i = 0; i < 70; i++) { const x = r() * W, y = r() * 900, rr = 1.5 + r() * 2.5; s.beginPath(); s.arc(x, y, rr, 0, TAU); s.fill(); }
  s.fillStyle = N.card; s.beginPath(); s.arc(820, 420, 62, 0, TAU); s.fill(); s.fillStyle = N.sky2; s.beginPath(); s.arc(846, 404, 56, 0, TAU); s.fill();
}, 8);
function mast(s, x, base, h, w) {   // a lattice radio mast: two legs, cross-bracing, a red light on top
  s.strokeStyle = N.ink; s.lineWidth = 5; s.beginPath(); s.moveTo(x - w / 2, base); s.lineTo(x, base - h); s.lineTo(x + w / 2, base); s.stroke();
  s.lineWidth = 2.5; for (let k = 0; k < 9; k++) { const y0 = base - h * k / 9, y1 = base - h * (k + 1) / 9, a0 = (w / 2) * (1 - k / 9), a1 = (w / 2) * (1 - (k + 1) / 9);
    s.beginPath(); s.moveTo(x - a0, y0); s.lineTo(x + a1, y1); s.moveTo(x + a0, y0); s.lineTo(x - a1, y1); s.moveTo(x - a1, y1); s.lineTo(x + a1, y1); s.stroke(); }
  s.fillStyle = N.red; s.beginPath(); s.arc(x, base - h - 6, 7, 0, TAU); s.fill();
}
const roofs = sheet('wb_roofs', (s) => {
  const r = rngOf(21); let x = -90;
  s.fillStyle = N.roof; s.beginPath(); s.moveTo(-90, H + 90);
  while (x < W + 90) { const w = 110 + r() * 150, h = 1060 + r() * 140, peak = r() < 0.5; s.lineTo(x, h); if (peak) s.lineTo(x + w / 2, h - 70); s.lineTo(x + w, h); x += w; }
  s.lineTo(W + 90, H + 90); s.closePath(); s.fill();
  // lit windows, ochre, a few dark
  const r2 = rngOf(33); for (let i = 0; i < 90; i++) { const wx = r2() * W, wy = 1180 + r2() * 600; s.fillStyle = r2() < 0.55 ? N.ochre : '#3a2c36'; s.fillRect(wx, wy, 14, 20); }
  mast(s, 300, 1110, 330, 70);
  s.fillStyle = N.snow; s.beginPath(); for (let i = 0; i < 9; i++) { const cx = 60 + i * 130; s.ellipse(cx, 1080 + (i % 3) * 30, 50, 6, 0, 0, TAU); } s.fill();
}, 10);
// the room: a plum wall with the window cut out of it, and a desk
const WIN = [170, 330, 740, 1000];
const wall = sheet('wb_wall', (s) => {
  s.fillStyle = N.wall; s.beginPath(); s.rect(-90, -90, W + 180, H + 180); s.rect(WIN[0], WIN[1], WIN[2] - WIN[0], WIN[3] - WIN[1]); s.fill('evenodd');
  s.strokeStyle = N.card; s.lineWidth = 16; s.strokeRect(WIN[0], WIN[1], WIN[2] - WIN[0], WIN[3] - WIN[1]);
  s.lineWidth = 8; s.beginPath(); s.moveTo((WIN[0] + WIN[2]) / 2, WIN[1]); s.lineTo((WIN[0] + WIN[2]) / 2, WIN[3]); s.moveTo(WIN[0], (WIN[1] + WIN[3]) / 2 - 40); s.lineTo(WIN[2], (WIN[1] + WIN[3]) / 2 - 40); s.stroke();
  s.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 0; y < H; y += 46) s.fillRect(-90, y, W + 180, 3);
}, 14);
const desk = sheet('wb_desk', (s) => { s.fillStyle = N.wood; s.beginPath(); s.moveTo(-90, 1300); s.lineTo(W + 90, 1240); s.lineTo(W + 90, H + 90); s.lineTo(-90, H + 90); s.closePath(); s.fill();
  s.strokeStyle = 'rgba(255,220,170,.12)'; s.lineWidth = 3; for (let i = 0; i < 6; i++) { s.beginPath(); s.moveTo(-90, 1340 + i * 70); s.lineTo(W + 90, 1280 + i * 70 + i * 4); s.stroke(); } }, 16);

// ------------------------------------------------------------------ sprites
const pageSp = sprite('wb_page', 560, 720, 280, 360, (s) => { s.fillStyle = N.card; s.fillRect(-280, -360, 560, 720); s.strokeStyle = 'rgba(80,110,150,.35)'; s.lineWidth = 2;
  for (let y = -250; y < 340; y += 52) { s.beginPath(); s.moveTo(-250, y); s.lineTo(250, y); s.stroke(); } s.strokeStyle = 'rgba(200,60,60,.4)'; s.beginPath(); s.moveTo(-200, -360); s.lineTo(-200, 360); s.stroke(); }, 10);
function calendarSp(mon, year, startDow, days) {
  return sprite(`wb_cal_${mon}`, 600, 640, 300, 40, (s) => {
    s.fillStyle = N.card; s.fillRect(-300, -40, 600, 680); s.fillStyle = N.ink; s.fillRect(-300, -40, 600, 110);
    s.font = '400 64px Anton-400'; s.fillStyle = N.card; s.textAlign = 'center'; s.fillText(`${mon} ${year}`, 0, 48);
    s.font = '700 24px RobotoCondensed'; s.fillStyle = '#6a5c48'; ['M', 'T', 'W', 'T', 'F', 'S', 'S'].forEach((d, i) => s.fillText(d, -255 + i * 85, 112));
    for (let n = 1; n <= days; n++) { const c = (startDow + n - 1) % 7, r = Math.floor((startDow + n - 1) / 7); s.font = '400 40px Anton-400'; s.fillStyle = N.ink; s.fillText(String(n), -255 + c * 85, 170 + r * 88); }
    s.strokeStyle = 'rgba(21,18,15,.2)'; s.lineWidth = 2; for (let r = 0; r <= 6; r++) { s.beginPath(); s.moveTo(-298, 128 + r * 88); s.lineTo(298, 128 + r * 88); s.stroke(); }
  }, 12);
}
const calNov = calendarSp('NOVEMBER', 2026, 6, 30), calJan = calendarSp('JANUARY', 2027, 4, 31);
const calCell = (startDow, n) => { const c = (startDow + n - 1) % 7, r = Math.floor((startDow + n - 1) / 7); return [-255 + c * 85, 156 + r * 88]; };
const lampSp = sprite('wb_lamp', 120, 560, 60, 40, (s) => { s.fillStyle = N.ink; s.fillRect(-7, 20, 14, 520); s.beginPath(); s.moveTo(-40, 20); s.lineTo(40, 20); s.lineTo(22, -30); s.lineTo(-22, -30); s.closePath(); s.fill(); s.fillStyle = N.lamp; s.fillRect(-26, 16, 52, 12); }, 8);
const tramSp = sprite('wb_tram', 760, 300, 380, 150, (s) => { s.fillStyle = N.tram; s.beginPath(); s.roundRect(-380, -110, 760, 230, 40); s.fill(); s.fillStyle = '#e6c13a'; s.fillRect(-380, 60, 760, 26);
  s.fillStyle = N.lamp; for (let i = 0; i < 6; i++) { s.beginPath(); s.roundRect(-330 + i * 112, -76, 90, 100, 10); s.fill(); }
  s.fillStyle = N.ink; s.fillRect(-10, -150, 20, 44); s.fillRect(-90, -150, 180, 8); s.beginPath(); s.arc(-260, 126, 26, 0, TAU); s.arc(260, 126, 26, 0, TAU); s.fill(); }, 12);
const kioskSp = sprite('wb_kiosk', 520, 560, 260, 280, (s) => { s.fillStyle = '#5a2a3a'; s.fillRect(-240, -200, 480, 470); s.fillStyle = N.ink; s.fillRect(-260, -270, 520, 90);
  s.font = '400 64px Anton-400'; s.fillStyle = N.ochre; s.textAlign = 'center'; s.fillText(UI.kiosk, 0, -200); s.fillStyle = N.lamp; s.fillRect(-200, -150, 400, 200);
  s.fillStyle = 'rgba(80,40,20,.5)'; for (let i = 0; i < 5; i++) s.fillRect(-180 + i * 80, -130, 50, 160); s.fillStyle = N.card; s.fillRect(-250, 60, 500, 40); }, 12);
const brickSp = sprite('wb_brick', 340, 260, 170, 130, (s) => { for (let i = 0; i < 12; i++) { s.fillStyle = i % 2 ? N.card : N.cardD; s.fillRect(-150 + (i % 3) * 2, 100 - i * 18, 300, 18); }
  s.fillStyle = N.mag; s.fillRect(-150, -30, 300, 56); s.font = '400 34px Anton-400'; s.fillStyle = '#fff'; s.textAlign = 'center'; s.fillText(UI.lines, 0, 10); }, 10);
const bubbleSp = (k, text) => { const m = document.createElement('canvas').getContext('2d'); m.font = '700 34px Inter'; const w = m.measureText(text).width + 60;
  return sprite(`wb_bub_${k}`, w + 20, 130, (w + 20) / 2, 60, (s) => { s.fillStyle = N.card; s.beginPath(); s.roundRect(-w / 2, -44, w, 88, 30); s.fill(); s.beginPath(); s.moveTo(-w / 2 + 40, 40); s.lineTo(-w / 2 + 30, 70); s.lineTo(-w / 2 + 70, 40); s.fill();
    s.font = '700 34px Inter'; s.fillStyle = N.ink; s.textAlign = 'center'; s.textBaseline = 'middle'; s.fillText(text, 0, 2); }, 8); };
const signSp = (k, text) => { const m = document.createElement('canvas').getContext('2d'); m.font = '400 40px Anton-400'; const w = m.measureText(text).width + 50;
  return sprite(`wb_sign_${k}`, w + 20, 110, (w + 20) / 2, 10, (s) => { s.strokeStyle = N.ink; s.lineWidth = 3; s.beginPath(); s.moveTo(-w / 3, -10); s.lineTo(-w / 3, 20); s.moveTo(w / 3, -10); s.lineTo(w / 3, 20); s.stroke();
    s.fillStyle = N.ochre; s.fillRect(-w / 2, 20, w, 70); s.font = '400 40px Anton-400'; s.fillStyle = N.ink; s.textAlign = 'center'; s.fillText(text, 0, 72); }, 8); };

// ------------------------------------------------------------------ the street (shots 3 and 5): facades in one-point perspective, snow, rails
const VP = [540, 1000];
const street = sheet('wb_street', (s) => {
  s.fillStyle = N.snow; s.beginPath(); s.moveTo(-90, H + 90); s.lineTo(430, 1010); s.lineTo(650, 1010); s.lineTo(W + 90, H + 90); s.closePath(); s.fill();
  s.strokeStyle = N.snowD; s.lineWidth = 6; for (const x of [440, 640]) { s.beginPath(); s.moveTo(x + (x - 540) * 0.2, 1010); s.lineTo(540 + (x - 540) * 9, H + 90); s.stroke(); }
  // facades: left and right, receding, with lit windows
  for (const side of [-1, 1]) { s.fillStyle = side < 0 ? N.roof2 : N.roof; s.beginPath(); const xo = side < 0 ? -90 : W + 90, xi = side < 0 ? 430 : 650;
    s.moveTo(xo, 200); s.lineTo(xi, 760); s.lineTo(xi, 1010); s.lineTo(xo, H + 90); s.closePath(); s.fill();
    const r = rngOf(side < 0 ? 41 : 43); s.fillStyle = N.ochre;
    for (let k = 0; k < 12; k++) for (let j = 0; j < 5; j++) { if (r() < 0.45) continue; const u = k / 12, x = lerp(xo, xi, u), top = lerp(260, 780, u), bot = lerp(1500, 1000, u), y = lerp(top, bot, (j + 0.3) / 5), sz = lerp(70, 12, u);
      s.fillRect(x - sz / 3, y, sz * 0.66 * (side < 0 ? 1 : 1), sz); } }
}, 12);
function snowfall(c, lt, n = 90, seed = 3) { const r = rngOf(seed); c.fillStyle = 'rgba(240,236,228,.85)'; for (let i = 0; i < n; i++) { const x = r() * W, sp = 40 + r() * 80, y = ((r() * H + lt * sp) % (H + 40)) - 20, rr = 2 + r() * 4;
  c.beginPath(); c.arc(x + Math.sin(lt + i) * 12, y, rr, 0, TAU); c.fill(); } }

// ------------------------------------------------------------------ the figure: a silhouette in card, no face, walking backwards
function figure(c, x, y, s, lt) {
  const ph = lt * 4.2, a = Math.sin(ph) * 0.35;
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(20, 6, 90, 16, 0, 0, TAU); c.fill();
  c.fillStyle = N.ink;
  for (const [sgn, k] of [[-1, a], [1, -a]]) { c.save(); c.translate(sgn * 26, -230); c.rotate(k); c.beginPath(); c.roundRect(-16, 0, 32, 230, 12); c.fill(); c.restore(); }
  c.beginPath(); c.moveTo(-70, -250); c.quadraticCurveTo(-80, -430, -40, -470); c.lineTo(40, -470); c.quadraticCurveTo(80, -430, 70, -250); c.closePath(); c.fill();
  for (const [sgn, k] of [[-1, -a], [1, a]]) { c.save(); c.translate(sgn * 66, -450); c.rotate(k * 0.8 + sgn * 0.12); c.beginPath(); c.roundRect(-14, 0, 28, 190, 12); c.fill(); c.restore(); }
  c.beginPath(); c.arc(0, -520, 50, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(227,163,58,.55)'; c.lineWidth = 4; c.beginPath(); c.arc(0, -520, 50, -2.4, -1.2); c.stroke();   // rim light from the lamps
  c.restore();
}

// ------------------------------------------------------------------ the shots
function wallXf(c, cam) { const z = 1 + ((cam.z || 1) - 1) * 0.6, fx = cam.fx ?? W / 2, fy = cam.fy ?? H / 2; c.translate(fx, fy); c.scale(z, z); c.translate(-fx, -fy); c.translate(-cam.x * 0.6, -cam.y * 0.6); }
function room(c, lt, cam, cal, calX, calY) {
  stack(c, [{ sh: sky, d: 0.15 }, { sh: roofs, d: 0.3 }, { fn: (cc, ox, oy) => snowfall(cc, lt, 40, 9), d: 0.3 }, { sh: wall, d: 0.6 }, { sh: desk, d: 1 }], cam);
  c.save(); wallXf(c, cam); put(c, cal, calX, calY, { lift: 0.6, sc: 0.78 }); c.restore();
  glow(c, 880, 1220, 380, 'rgba(255,200,120,', 0.32);
}
function writeText(c, text, x, y, t0, lt, font, col, cps = 22) { const n = Math.floor(clamp((lt - t0) * cps, 0, text.length)); if (n <= 0) return;
  c.font = font; c.fillStyle = col; c.textAlign = 'left'; c.fillText(text.slice(0, n), x, y); }
function shot1(c, lt, t) {
  const cam = { x: lerp(0, 30, ease.io(lt / 6.5)), y: lerp(0, 60, ease.io(lt / 6.5)), z: lerp(1.0, 1.12, ease.io(lt / 6.5)), fx: 560, fy: 1450 };
  room(c, lt, cam, calNov, 770, 700);
  c.save(); const z = cam.z; c.translate(560, 1450); c.scale(z, z); c.translate(-560, -1450);
  put(c, pageSp, 520, 1470, { rot: -0.06, sc: 0.9 });
  c.save(); c.translate(520, 1470); c.rotate(-0.06); c.scale(0.9, 0.9);
  const k = pop(t, T.s1 + 0.6, 0.3); c.save(); c.translate(120, -300); c.rotate(-0.08); c.scale(k, k); c.strokeStyle = N.mag; c.lineWidth = 5; c.strokeRect(-110, -32, 220, 60);
  c.font = '700 32px RobotoCondensed'; c.fillStyle = N.mag; c.textAlign = 'center'; c.fillText(UI.dated, 0, 10); c.restore();
  writeText(c, UI.l1, -230, -170, EV.write - T.s1, lt, '600 46px Caveat-600', '#232a52');
  c.restore(); c.restore();
}
function shot2(c, lt, t) {
  c.fillStyle = N.wood; c.fillRect(0, 0, W, H);
  const z = lerp(1.65, 1.8, ease.io(lt / 6.5)); c.save(); c.translate(540, 1150); c.scale(z, z); c.translate(-540, -1150);
  put(c, pageSp, 540, 1150, { rot: -0.03, sc: 1 });
  c.save(); c.translate(540, 1150); c.rotate(-0.03);
  c.font = '600 46px Caveat-600'; c.fillStyle = '#232a52'; c.textAlign = 'left'; c.fillText(UI.l1, -240, -250);
  writeText(c, UI.l2, -240, -146, EV.tweet - T.s2, lt, '600 46px Caveat-600', '#232a52', 26);
  // the later dates flicker at the page edge
  const dates = ['22 JAN', '7 FEB', '9 FEB', '10 FEB']; dates.forEach((d, i) => { const ti = EV.dates - T.s2 + i * 0.45; if (lt < ti) return; const fl = 0.55 + 0.45 * Math.abs(Math.sin(lt * 7 + i * 2));
    c.globalAlpha = fl; c.font = '700 30px RobotoCondensed'; c.fillStyle = N.mag; c.fillText(d, -240 + i * 128, 30); c.globalAlpha = 1; });
  if (lt > EV.dates - T.s2 + 2.0) { c.globalAlpha = clamp((lt - (EV.dates - T.s2 + 2.0)) / 0.6) * (0.7 + 0.3 * Math.sin(lt * 3)); c.font = '600 40px Caveat-600'; c.fillStyle = N.mag; c.fillText(UI.song, -240, 110); c.globalAlpha = 1; }
  c.restore(); c.restore();
  glow(c, 300, 600, 600, 'rgba(255,200,120,', 0.18);
}
function shot3(c, lt, t) {
  const cam = { x: lerp(-20, 20, ease.io(lt / 7)), y: 0, z: lerp(1.0, 1.08, ease.io(lt / 7)), fx: 540, fy: 1300 };
  stack(c, [{ sh: sky, d: 0.15 }, { sh: street, d: 0.6 }], cam);
  // the tram crosses at the far end
  const tx = lerp(-500, W + 500, clamp((lt - (EV.tram - T.s3)) / 5.5)); put(c, tramSp, tx, 980, { sc: 0.55, lift: 0.5 });
  for (const [x, sc] of [[260, 1.0], [820, 1.0]]) { put(c, lampSp, x, 1080, { sc }); glow(c, x, 1110, 200, 'rgba(255,214,140,', 0.5); }
  put(c, kioskSp, 540, 1380, { sc: 1.0 });
  // the brick: dropped from above, it lands with a bounce
  const k = lt < EV.brick - T.s3 ? -1 : clamp((lt - (EV.brick - T.s3)) / 0.32); if (k >= 0) { const y = k < 1 ? lerp(300, 1420, k * k) : 1420 - Math.abs(Math.sin(clamp((lt - (EV.brick - T.s3) - 0.32) / 0.3) * Math.PI)) * 20;
    put(c, brickSp, 540, y, { sc: 1.0, rot: k < 1 ? (1 - k) * 0.3 : 0 }); }
  snowfall(c, lt, 120, 3);
}
function shot4(c, lt, t) {
  c.fillStyle = N.wall; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 0; y < H; y += 46) c.fillRect(0, y, W, 3);
  const z = lerp(1.08, 1.14, ease.io(lt / 7)); c.save(); c.translate(540, 1000); c.scale(z, z); c.translate(-540, -1000);
  const cx = 540, cy = 640; put(c, calNov, cx, cy, { lift: 0.8 });
  // the July page tucked into the corner of the calendar, glowing once the 21st is stamped
  put(c, pageSp, cx - 330, cy + 690, { rot: -0.16, sc: 0.3 }); if (lt > EV.stamp - T.s4) glow(c, cx - 330, cy + 690, 240, 'rgba(240,2,127,', 0.35 * clamp((lt - (EV.stamp - T.s4)) / 0.5));
  const [x20, y20] = calCell(6, 20), [x21, y21] = calCell(6, 21);
  if (lt > EV.claimMark - T.s4) { c.save(); c.translate(cx + x20, cy + y20 + 34); c.rotate(-0.1); c.font = '600 24px Caveat-600'; c.fillStyle = '#232a52'; c.textAlign = 'center'; c.fillText(UI.claim, 0, 0); c.restore(); }
  const k = pop(t, EV.stamp, 0.22); if (k > 0) { c.save(); c.translate(cx + x21, cy + y21 + 2); c.rotate(-0.14); c.scale(lerp(1.9, 0.9, Math.min(1, k)), lerp(1.9, 0.9, Math.min(1, k))); c.globalAlpha = clamp(k * 1.5);
    c.strokeStyle = N.mag; c.lineWidth = 5; c.strokeRect(-76, -26, 152, 52); c.font = '400 32px Anton-400'; c.fillStyle = N.mag; c.textAlign = 'center'; c.fillText(UI.stamp, 0, 12); c.restore(); }
  c.restore();
  // the replies pile up from the bottom, out of the frame
  ['b1', 'b2', 'b3', 'b4'].forEach((key, i) => { const t0 = EV['b' + i] - T.s4; if (lt < t0) return; const kk = R.ease.back((lt - t0) / 0.3), y = [1360, 1395, 1465, 1500][i] - (lt - t0) * 4;
    put(c, bubbleSp(key, UI[key]), [300, 780, 330, 760][i], y, { sc: kk * 0.95, rot: (i % 2 ? 0.04 : -0.04) }); });
}
function shot5(c, lt, t) {
  const cam = { x: 0, y: 0, z: lerp(1.0, 1.05, ease.io(lt / 9)), fx: 540, fy: 1100 };
  stack(c, [{ sh: sky, d: 0.15 }, { sh: street, d: 0.6 }], cam);
  const posts = [[150, 1560, 1.25], [930, 1360, 0.95], [240, 1200, 0.7], [840, 1110, 0.55]];
  // he walks away from us, facing us: smaller and further with every step
  const u = clamp(lt / 8.6), fy = lerp(1880, 1080, Math.pow(u, 0.75)), fs = lerp(1.55, 0.42, Math.pow(u, 0.75));
  posts.forEach(([x, y, sc], i) => { put(c, lampSp, x, y - 480 * sc, { sc }); glow(c, x, y - 450 * sc, 220 * sc, 'rgba(255,214,140,', 0.5); });
  figure(c, 540 + Math.sin(lt * 0.7) * 10, fy, fs, lt);
  // his words hang on the posts as he passes them
  posts.forEach(([x, y, sc], i) => { const te = EV['w' + (i + 1)] - T.s5; if (lt < te) return; const k = R.ease.back((lt - te) / 0.35), sw = Math.sin((lt - te) * 2.4) * 0.05 * Math.exp(-(lt - te));
    put(c, signSp('w' + (i + 1), UI['w' + (i + 1)]), x + (x < 540 ? 150 : -150) * sc, y - 470 * sc, { sc: sc * k, rot: sw }); });
  // the rumours drift the other way, toward us
  ['b1', 'b2', 'b4'].forEach((key, i) => { const p = ((lt * 0.12 + i * 0.33) % 1), y = lerp(1050, 1560, p), s = lerp(0.5, 1.25, p); c.globalAlpha = 0.85 * Math.min(1, (1 - p) * 4);
    put(c, bubbleSp(key, UI[key]), 540 + (i - 1) * 300 * p, y, { sc: s }); c.globalAlpha = 1; });
  snowfall(c, lt, 120, 5);
}
function shot6(c, lt, t) {
  const cam = { x: lerp(20, 0, ease.io(lt / 8)), y: 0, z: lerp(1.15, 1.25, ease.io(lt / 8)), fx: 700, fy: 700 };
  room(c, lt, cam, calJan, 640, 640);
  const [x22, y22] = calCell(4, 22); const k = clamp((t - EV.circle) / 0.7);
  c.save(); wallXf(c, cam); c.translate(640, 640); c.scale(0.78, 0.78);
  if (k > 0) { c.strokeStyle = N.mag; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.ellipse(x22, y22 - 2, 50, 40, -0.2, -1.4, -1.4 + TAU * 1.08 * ease.out(k)); c.stroke(); glow(c, x22, y22 - 2, 120, 'rgba(240,2,127,', 0.4 * k); }
  c.restore();
  if (t > EV.score) { const kk = R.ease.back((t - EV.score) / 0.35); put(c, words(UI.score, '400 76px Anton-400', N.ochre), 540, 1500, { sc: kk }); }
}
const SHOTS = [shot1, shot2, shot3, shot4, shot5, shot6], STARTS = () => [T.s1, T.s2, T.s3, T.s4, T.s5, T.s6];
const shotAt = (t) => { const s = STARTS(); for (let i = s.length - 1; i >= 0; i--) if (t >= s[i]) return i; return 0; };

function tag(text_, a, y = 1560, col = 'rgba(227,163,58,.7)') {
  if (a <= 0 || !text_) return; g.save(); g.globalAlpha = a; g.font = '800 24px Inter'; const w = g.measureText(text_).width, x = (W - w - 40) / 2;
  g.beginPath(); g.roundRect(x, y, w + 40, 50, 8); g.fillStyle = 'rgba(10,8,14,.9)'; g.fill(); g.strokeStyle = col; g.lineWidth = 2; g.stroke();
  g.fillStyle = '#f2e8d4'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(text_, x + 20, y + 26); g.restore();
}
function frame(t, captions = true) {
  g.setTransform(1, 0, 0, 1, 0, 0); const i = shotAt(t), lt = t - STARTS()[i];
  g.save(); SHOTS[i](g, lt, t); g.restore();
  // a dark band behind the captions, cut like card, so the type reads without dimming the picture under it
  const top = g.createLinearGradient(0, 0, 0, 640); top.addColorStop(0, 'rgba(6,6,12,.88)'); top.addColorStop(0.7, 'rgba(6,6,12,.55)'); top.addColorStop(1, 'rgba(6,6,12,0)'); g.fillStyle = top; g.fillRect(0, 0, W, 640);
  box(g); CAP.bug(g);
  const tg = (a0, a1) => clamp((t - a0) / 0.3) * clamp((a1 - t) / 0.3);
  tag(UI.tag4, tg(EV.stamp + 0.5, T.s5 - 0.1)); tag(UI.tag5, tg(EV.w4 + 0.6, T.s6 - 0.1));
  tag(UI.disclosure, clamp((t - T.s6 - 0.3) / 0.4), 1640, 'rgba(240,2,127,.7)');
  if (captions) CAP.draw(g, P, t, { busy: BUSY || {} });
  return out;
}
let BUSY = null; if (Q.get('busy') !== '0') BUSY = CAP.measureBusy(g, P, (t) => frame(t, false));
const LOOKS = [{ name: '1-diary', t: EV.write + 1.5 }, { name: '2-dates', t: T.s3 - 0.6 }, { name: '3-brick', t: EV.brick + 0.8 }, { name: '4-verified', t: EV.b3 + 0.5 }, { name: '5-backwards', t: EV.w3 + 0.8 }, { name: '6-next', t: EV.score + 0.8 }];
window.__film = { fps: FPS, frames: Math.round(DUR * FPS), events: { ...T, lang: LANG, ...EV, cueNames, ...CAP.events(P), quiet: [] }, lang: LANG,
  report: { ...CAP.report(g, P, { keep: () => [], busy: BUSY || {} }) },
  looks: LOOKS.map((l) => ({ name: l.name })), look(i) { return frame(LOOKS[i].t).toDataURL('image/png'); },
  frame(i, q = 0.92) { return frame(i / FPS).toDataURL('image/jpeg', q); },
  still(t) { return frame(t).toDataURL('image/png'); } };
window.__ready = true;
