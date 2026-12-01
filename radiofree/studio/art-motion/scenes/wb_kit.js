// The kit for "Walking Backwards" (RFH, Helsinki 8 · the July "future diary"; owner's pitch 2026-11-30) — the papercut
// box in CLEAN LIGHT (rfp_clean.js), at night. A Helsinki winter night as a lit miniature: navy card sky, snow, ochre
// windows and lamps (the only warm light), and magenta for the one loud thing in each shot (the stamp, the circle).
// The street is a THEATRE of flats: building blocks cut as sheets that step in toward the end of the street, each at
// its own depth, so the camera's drift opens real parallax between them. No face is drawn: the man is a silhouette.
//   Times come from window.FILM_PLAN (pipeline/plan.mjs): WB.at('wb_street', 'brick') is the cue in shot seconds.
window.WB = (() => {
  const { W, H, sheet, sprite, put, glow, words } = RFP, TAU = Math.PI * 2, { clamp, lerp } = U;
  const FP = window.FILM_PLAN || { shots: [], cues: {}, ui: {} };
  const shotOf = (id) => FP.shots.find((s) => s.id === id) || { t0: 0, dur: 6.43 };
  const at = (id, name, dflt = 0) => { const v = FP.cues[`${id}.${name}`]; return v === undefined ? dflt : v - shotOf(id).t0; };
  const dur = (id) => shotOf(id).dur;
  const ui = (k, d = '') => (FP.ui && FP.ui[k]) || d;
  const C = {
    sky0: '#060813', sky1: '#0b1022', sky2: '#111a34', sky3: '#182544', sky4: '#22325a',
    bld0: '#171320', bld1: '#221a2b', bld2: '#2d2236', bld3: '#3a2c40', trim: '#4a3a4e',
    wall0: '#2a1c2a', wall1: '#352433', wood0: '#2b1a10', wood1: '#4a2c19', wood2: '#6b4126', woodHi: '#9a6239',
    snow: '#e9e4d8', snowD: '#c4bfb6', snowB: '#9fa3b4', ochre: '#e8a53a', lamp: '#ffd98a', win: '#f0b452', winD: '#8a5a2a',
    card: '#ece0c2', cardD: '#cdbf9c', ink: '#15120f', blueInk: '#25305e', mag: '#f0027f', red: '#c4381f',
    tram: '#2e6a4e', tramL: '#3f8563', cream: '#efdcae', steel: '#4b5560',
  };
  const ease = { out: (k) => 1 - Math.pow(1 - clamp(k, 0, 1), 3), io: (k) => { k = clamp(k, 0, 1); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; },
    back: (k) => { k = clamp(k, 0, 1); const s = 1.7; return 1 + (s + 1) * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2); } };
  function punch(lt, hits = [], { open = 0.05, settle = 0.35, kick = 0.035 } = {}) {
    let z = 1 + open * (1 - ease.out(lt / settle));
    for (const h of hits) if (lt >= h) z += kick * Math.exp(-(lt - h) * 7) * (1 - Math.exp(-(lt - h) * 60));
    return z;
  }

  // ── the sky and the city ─────────────────────────────────────────────────────────────
  /** the winter night: banded navy card, cut stars, a crescent moon */
  const sky = () => sheet('wb_sky', (g) => {
    const bands = [C.sky0, C.sky1, C.sky2, C.sky3, C.sky4], step = 1300 / bands.length;
    bands.forEach((col, i) => { g.fillStyle = col; g.beginPath(); g.moveTo(-90, i ? i * step : -90); for (let x = -90; x <= W + 90; x += 50) g.lineTo(x, i * step + Math.sin(x * 0.006 + i * 1.9) * 18); g.lineTo(W + 90, H + 90); g.lineTo(-90, H + 90); g.closePath(); g.fill(); });
    const r = U.rng(17); g.fillStyle = C.card; for (let i = 0; i < 80; i++) { const x = r() * W, y = r() * 950, s = 1.4 + r() * 2.4; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, rr = k % 2 ? s * 0.4 : s * 1.4; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); }
    g.fillStyle = C.card; g.beginPath(); g.arc(800, 360, 66, 0, TAU); g.fill(); g.fillStyle = C.sky1; g.beginPath(); g.arc(828, 342, 58, 0, TAU); g.fill();
  }, 6);
  /** a lattice radio mast: two legs, the bracing, a red light at the top */
  function mast(g, x, base, h, w) {
    g.strokeStyle = C.ink; g.lineWidth = 6; g.beginPath(); g.moveTo(x - w / 2, base); g.lineTo(x, base - h); g.lineTo(x + w / 2, base); g.stroke();
    g.lineWidth = 2.6; for (let k = 0; k < 10; k++) { const y0 = base - h * k / 10, y1 = base - h * (k + 1) / 10, a0 = (w / 2) * (1 - k / 10), a1 = (w / 2) * (1 - (k + 1) / 10);
      g.beginPath(); g.moveTo(x - a0, y0); g.lineTo(x + a1, y1); g.moveTo(x + a0, y0); g.lineTo(x - a1, y1); g.moveTo(x - a1, y1); g.lineTo(x + a1, y1); g.stroke(); }
    g.fillStyle = C.red; g.beginPath(); g.arc(x, base - h - 8, 8, 0, TAU); g.fill();
  }
  /** a city block: a cut silhouette with a pitched or flat roof, chimneys, snow on the ledges, rows of windows */
  function block(g, x0, x1, top, bottom, col, seed, { peak = false, lit = 0.55, rows = 0, mastAt = null } = {}) {
    const r = U.rng(seed), w = x1 - x0;
    g.fillStyle = col; g.beginPath(); g.moveTo(x0, bottom); g.lineTo(x0, top); if (peak) g.lineTo((x0 + x1) / 2, top - w * 0.22); g.lineTo(x1, top); g.lineTo(x1, bottom); g.closePath(); g.fill();
    for (let i = 0; i < 2; i++) { const cx = x0 + w * (0.2 + 0.55 * r()); g.fillRect(cx, top - 50 - (peak ? w * 0.08 : 0), 24, 60); }
    g.fillStyle = C.snow; g.beginPath(); if (peak) { g.moveTo(x0 - 6, top + 4); g.lineTo((x0 + x1) / 2, top - w * 0.22 - 6); g.lineTo(x1 + 6, top + 4); g.lineTo((x0 + x1) / 2, top - w * 0.22 + 8); g.closePath(); } else g.rect(x0 - 6, top - 6, w + 12, 12); g.fill();
    const nr = rows || Math.floor((bottom - top) / 120), cols = Math.max(2, Math.floor(w / 90));
    for (let j = 0; j < nr; j++) for (let i = 0; i < cols; i++) {
      const wx = x0 + (i + 0.5) * w / cols - 16, wy = top + 50 + j * ((bottom - top - 80) / nr);
      const on = r() < lit; g.fillStyle = on ? C.win : C.winD; g.globalAlpha = on ? 1 : 0.45; g.fillRect(wx, wy, 32, 46); g.globalAlpha = 1;
      g.fillStyle = C.snow; g.fillRect(wx - 4, wy + 46, 40, 5);
    }
    if (mastAt != null) mast(g, x0 + w * mastAt, top, 360, 78);
  }
  /** the roofs seen from the room's window: two rows of blocks, the RFH mast on one roof */
  const city = () => sheet('wb_city', (g) => {
    block(g, -90, 160, 1010, H, C.bld1, 3, { peak: true }); block(g, 160, 420, 1080, H, C.bld0, 5, { mastAt: 0.5 }); block(g, 420, 600, 960, H, C.bld2, 7, { peak: true });
    block(g, 600, 860, 1040, H, C.bld1, 9); block(g, 860, W + 90, 990, H, C.bld2, 11, { peak: true });
  }, 8);

  // ── the room ─────────────────────────────────────────────────────────────────────────
  const WIN = { x0: 110, y0: 330, x1: 590, y1: 1060 };   // the window on the left; the calendar hangs on the wall to its right
  /** the wall: plum paper with a faint stripe, the big window cut out of it, a deep sill */
  const wall = () => sheet('wb_wall', (g) => {
    g.fillStyle = C.wall0; g.beginPath(); g.rect(-90, -90, W + 180, H + 180); g.rect(WIN.x0, WIN.y0, WIN.x1 - WIN.x0, WIN.y1 - WIN.y0); g.fill('evenodd');
    g.fillStyle = 'rgba(255,230,200,.035)'; for (let x = -90; x < W + 90; x += 36) { g.fillRect(x, -90, 12, WIN.y0 + 90); g.fillRect(x, WIN.y1, 12, H); }
    g.fillStyle = C.card; g.fillRect(WIN.x0 - 22, WIN.y0 - 22, WIN.x1 - WIN.x0 + 44, 22); g.fillRect(WIN.x0 - 22, WIN.y0, 22, WIN.y1 - WIN.y0); g.fillRect(WIN.x1, WIN.y0, 22, WIN.y1 - WIN.y0);
    g.fillRect((WIN.x0 + WIN.x1) / 2 - 8, WIN.y0, 16, WIN.y1 - WIN.y0); g.fillRect(WIN.x0, WIN.y0 + 250, WIN.x1 - WIN.x0, 14);
    g.fillStyle = C.cardD; g.fillRect(WIN.x0 - 40, WIN.y1, WIN.x1 - WIN.x0 + 80, 34);
  }, 16);
  /** the desk: a wide top in perspective, its front edge, a darker underside */
  const desk = () => sheet('wb_desk', (g) => {
    const top = g.createLinearGradient(0, 1250, 0, 1700); top.addColorStop(0, C.wood1); top.addColorStop(1, C.wood2); g.fillStyle = top;
    g.beginPath(); g.moveTo(-90, 1290); g.lineTo(W + 90, 1250); g.lineTo(W + 90, 1700); g.lineTo(-90, 1700); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,220,170,.10)'; g.lineWidth = 3; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(-90, 1330 + i * 52); g.bezierCurveTo(300, 1320 + i * 52, 700, 1300 + i * 54, W + 90, 1290 + i * 56); g.stroke(); }
    g.fillStyle = C.woodHi; g.fillRect(-90, 1700, W + 180, 18); g.fillStyle = C.wood0; g.fillRect(-90, 1718, W + 180, H);
  }, 18);
  /** the diary page: cream, ruled blue, a red margin; a torn top edge */
  const page = () => sprite('wb_page', 600, 760, 300, 380, (g) => {
    g.fillStyle = C.card; g.beginPath(); g.moveTo(-300, -360); for (let x = -300; x <= 300; x += 20) g.lineTo(x, -372 + (x / 20 % 2 ? 8 : 0)); g.lineTo(300, 380); g.lineTo(-300, 380); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(70,100,150,.38)'; g.lineWidth = 2; for (let y = -270; y < 360; y += 56) { g.beginPath(); g.moveTo(-270, y); g.lineTo(270, y); g.stroke(); }
    g.strokeStyle = 'rgba(200,60,60,.45)'; g.beginPath(); g.moveTo(-210, -360); g.lineTo(-210, 380); g.stroke();
  }, 10);
  /** a wall calendar: a black header with the month, the day grid in Anton */
  function calendar(mon, year, startDow, days) {
    return sprite(`wb_cal_${mon}`, 620, 700, 310, 40, (g) => {
      g.fillStyle = C.card; g.fillRect(-310, -40, 620, 720); g.fillStyle = C.ink; g.fillRect(-310, -40, 620, 116);
      g.fillStyle = C.cardD; for (const x of [-180, 180]) { g.beginPath(); g.arc(x, -40, 14, 0, TAU); g.fill(); }
      g.font = '400 66px Anton-400'; g.fillStyle = C.card; g.textAlign = 'center'; g.fillText(`${mon} ${year}`, 0, 52);
      g.font = '700 24px RobotoCondensed'; g.fillStyle = '#6a5c48'; ['M', 'T', 'W', 'T', 'F', 'S', 'S'].forEach((d, i) => g.fillText(d, -264 + i * 88, 118));
      g.strokeStyle = 'rgba(21,18,15,.18)'; g.lineWidth = 2; for (let r = 0; r <= 6; r++) { g.beginPath(); g.moveTo(-306, 134 + r * 90); g.lineTo(306, 134 + r * 90); g.stroke(); }
      for (let n = 1; n <= days; n++) { const [x, y] = cell(startDow, n); g.font = '400 42px Anton-400'; g.fillStyle = C.ink; g.fillText(String(n), x, y + 16); }
    }, 12);
  }
  const cell = (startDow, n) => { const c = (startDow + n - 1) % 7, r = Math.floor((startDow + n - 1) / 7); return [-264 + c * 88, 162 + r * 90]; };
  const calNov = () => calendar('NOVEMBER', 2026, 6, 30), calJan = () => calendar('JANUARY', 2027, 4, 31);
  /** the desk lamp: a heavy base, a jointed arm, a green shade, its bulb */
  const deskLamp = () => sprite('wb_desklamp', 360, 520, 300, 470, (g) => {
    g.fillStyle = '#1c2a22'; g.beginPath(); g.ellipse(0, 0, 90, 26, 0, 0, TAU); g.fill();
    g.strokeStyle = '#2a3a30'; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -10); g.lineTo(-60, -230); g.lineTo(-210, -320); g.stroke();
    g.fillStyle = '#245a3e'; g.beginPath(); g.moveTo(-170, -380); g.lineTo(-290, -280); g.lineTo(-210, -200); g.closePath(); g.fill();
    g.fillStyle = C.lamp; g.beginPath(); g.ellipse(-245, -240, 40, 18, 0.7, 0, TAU); g.fill();
  }, 10);

  // ── the street: stage flats stepping in toward the far end ──────────────────────────
  /** the far end of the street: a row of facades across it, lower and bluer with distance */
  const farRow = () => sheet('wb_far', (g) => { block(g, 300, 470, 760, 1100, C.bld2, 21, { peak: true, rows: 3 }); block(g, 470, 620, 820, 1100, C.bld3, 23, { rows: 3, mastAt: 0.55 }); block(g, 620, 790, 780, 1100, C.bld2, 25, { peak: true, rows: 3 });
    g.fillStyle = C.snowB; g.fillRect(260, 1080, 560, 30); }, 8);
  /** a side flat: one building block on the left or right, nearer flats taller and wider */
  const flat = (side, i) => sheet(`wb_flat_${side}_${i}`, (g) => {
    const near = [[-90, 120, 180], [60, 250, 470], [200, 330, 700]][i], [xa, xb, top] = near, bottom = [H, 1500, 1160][i];
    const x0 = side < 0 ? xa : W - xb, x1 = side < 0 ? xb : W - xa;
    block(g, x0, x1, top, bottom, [C.bld0, C.bld1, C.bld2][i], 40 + i * 3 + (side > 0 ? 9 : 0), { peak: i === 2, lit: 0.6 });
    // a dark side return, so the flat reads as a block with a thickness facing the street
    g.fillStyle = 'rgba(0,0,0,.35)'; const e = side < 0 ? x1 : x0, wd = [40, 26, 16][i]; g.fillRect(side < 0 ? e : e - wd, top, wd, bottom - top);
  }, [16, 12, 9][i]);
  /** the street floor: snow, the two pavements, the tram rails running to the far end */
  const road = () => sheet('wb_road', (g) => {
    g.fillStyle = C.snow; g.beginPath(); g.moveTo(-90, H + 90); g.lineTo(330, 1100); g.lineTo(750, 1100); g.lineTo(W + 90, H + 90); g.closePath(); g.fill();
    g.fillStyle = C.snowD; for (const [a, b] of [[330, 410], [670, 750]]) { g.beginPath(); g.moveTo(a, 1100); g.lineTo(b, 1100); g.lineTo(b === 410 ? 260 : W + 90, H + 90); g.lineTo(a === 330 ? -90 : 820, H + 90); g.closePath(); g.fill(); }
    g.strokeStyle = C.steel; g.lineWidth = 5; for (const x of [500, 580]) { g.beginPath(); g.moveTo(x, 1100); g.lineTo(540 + (x - 540) * 10, H + 90); g.stroke(); }
    g.fillStyle = 'rgba(160,165,185,.25)'; const r = U.rng(31); for (let i = 0; i < 40; i++) { const y = 1120 + r() * 760, w = 60 + r() * 160; g.beginPath(); g.ellipse(540 + (r() - 0.5) * (y - 1000) * 1.4, y, w, w * 0.08, 0, 0, TAU); g.fill(); }
  }, 10);
  /** a street lamp: a black post, a lantern with its warm pane */
  const lampPost = () => sprite('wb_post', 140, 640, 70, 600, (g) => { g.fillStyle = C.ink; g.fillRect(-8, -560, 16, 560); g.fillRect(-22, -20, 44, 20); g.fillRect(-44, -600, 88, 14);
    g.beginPath(); g.moveTo(-34, -586); g.lineTo(34, -586); g.lineTo(24, -520); g.lineTo(-24, -520); g.closePath(); g.fill(); g.fillStyle = C.lamp; g.fillRect(-22, -578, 44, 52); }, 8);
  /** the tram: a long green car with cream band and lit windows, its pole to the wire */
  const tram = () => sprite('wb_tram', 900, 340, 450, 200, (g) => {
    g.fillStyle = C.tram; g.beginPath(); g.roundRect(-440, -130, 880, 250, 44); g.fill(); g.fillStyle = C.tramL; g.fillRect(-440, -130, 880, 30);
    g.fillStyle = C.cream; g.fillRect(-440, 60, 880, 30); g.fillStyle = C.lamp; for (let i = 0; i < 7; i++) { g.beginPath(); g.roundRect(-400 + i * 116, -90, 92, 110, 12); g.fill(); }
    g.fillStyle = C.ink; g.fillRect(-12, -200, 12, 74); g.beginPath(); g.arc(-300, 128, 30, 0, TAU); g.arc(300, 128, 30, 0, TAU); g.fill();
  }, 12);
  /** a kiosk: a small lit booth with an awning and a counter */
  const kiosk = () => sprite('wb_kiosk', 520, 620, 260, 600, (g) => {
    g.fillStyle = '#5a2638'; g.fillRect(-230, -440, 460, 440); g.fillStyle = C.ink; g.fillRect(-250, -520, 500, 90);
    g.font = '400 66px Anton-400'; g.fillStyle = C.ochre; g.textAlign = 'center'; g.fillText(ui('kiosk', 'KIOSKI'), 0, -450);
    g.fillStyle = C.lamp; g.fillRect(-190, -400, 380, 220); g.fillStyle = 'rgba(90,40,20,.45)'; for (let i = 0; i < 5; i++) g.fillRect(-170 + i * 76, -380, 44, 180);
    g.fillStyle = C.card; g.fillRect(-250, -180, 500, 40); g.fillStyle = C.snow; g.fillRect(-256, -530, 512, 14);
  }, 12);
  /** the paper brick: a ream stack with a magenta band, 17 000 000 LINES */
  const brick = () => sprite('wb_brick', 360, 300, 180, 150, (g) => { for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? C.card : C.cardD; g.fillRect(-160 + (i % 3) * 2, 110 - i * 17, 320, 17); }
    g.fillStyle = C.mag; g.fillRect(-160, -20, 320, 60); g.font = '400 36px Anton-400'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(ui('lines', '17 000 000 LINES'), 0, 22); }, 10);
  /** a reply: a card speech bubble with its text */
  function bubble(key, text) { const m = document.createElement('canvas').getContext('2d'); m.font = '700 36px Inter'; const w = Math.ceil(m.measureText(text).width) + 64;
    return sprite(`wb_bub_${key}`, w + 20, 140, (w + 20) / 2, 64, (g) => { g.fillStyle = C.card; g.beginPath(); g.roundRect(-w / 2, -46, w, 92, 32); g.fill(); g.beginPath(); g.moveTo(-w / 2 + 44, 42); g.lineTo(-w / 2 + 30, 76); g.lineTo(-w / 2 + 76, 42); g.fill();
      g.font = '700 36px Inter'; g.fillStyle = C.ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 0, 2); }, 8); }
  /** his words, on a card hung from a lamp post by two strings */
  function sign(key, text) { const m = document.createElement('canvas').getContext('2d'); m.font = '400 44px Anton-400'; const w = Math.ceil(m.measureText(text).width) + 56;
    return sprite(`wb_sign_${key}`, w + 20, 130, (w + 20) / 2, 10, (g) => { g.strokeStyle = C.ink; g.lineWidth = 3; g.beginPath(); g.moveTo(-w / 3, -6); g.lineTo(-w / 3, 22); g.moveTo(w / 3, -6); g.lineTo(w / 3, 22); g.stroke();
      g.fillStyle = C.ochre; g.fillRect(-w / 2, 22, w, 78); g.font = '400 44px Anton-400'; g.fillStyle = C.ink; g.textAlign = 'center'; g.fillText(text, 0, 80); }, 8); }
  /** the man: a silhouette in card, walking BACKWARDS (facing us, moving away), rim-lit by the lamps */
  function figure(c, x, y, s, lt, lamp = 1) {
    const ph = lt * 4.0, a = Math.sin(ph) * 0.32;
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = 'rgba(10,10,30,.35)'; c.beginPath(); c.ellipse(-60, 6, 140, 18, 0, 0, TAU); c.fill();   // the long shadow, thrown by the lamp behind
    c.fillStyle = C.ink;
    for (const [sx, k] of [[-1, a], [1, -a]]) { c.save(); c.translate(sx * 28, -250); c.rotate(-k); c.beginPath(); c.roundRect(-17, 0, 34, 250, 12); c.fill(); c.fillRect(-20, 236, 44, 16); c.restore(); }
    c.beginPath(); c.moveTo(-78, -260); c.quadraticCurveTo(-92, -470, -46, -500); c.lineTo(46, -500); c.quadraticCurveTo(92, -470, 78, -260); c.closePath(); c.fill();
    for (const [sx, k] of [[-1, -a], [1, a]]) { c.save(); c.translate(sx * 72, -480); c.rotate(k * 0.7 + sx * 0.14); c.beginPath(); c.roundRect(-15, 0, 30, 200, 13); c.fill(); c.restore(); }
    c.fillRect(-56, -520, 112, 28); c.beginPath(); c.arc(0, -560, 52, 0, TAU); c.fill();   // collar, head (a cap brim, no face)
    c.fillRect(-64, -606, 128, 14);
    c.strokeStyle = `rgba(255,200,120,${0.55 * lamp})`; c.lineWidth = 5; c.beginPath(); c.arc(0, -560, 52, -2.6, -1.0); c.moveTo(-86, -440); c.quadraticCurveTo(-92, -470, -46, -500); c.stroke();
    c.restore();
  }
  /** snow, in front of everything, deterministic; flakes nearer the lens are bigger */
  function snow(c, lt, n = 110, seed = 3, a = 0.9) { const r = U.rng(seed); for (let i = 0; i < n; i++) { const d = r(), x = r() * W, sp = 50 + d * 110, y = ((r() * (H + 60) + lt * sp) % (H + 60)) - 30, rr = 1.6 + d * 5.4;
    c.fillStyle = `rgba(240,236,228,${(0.4 + 0.5 * d) * a})`; c.beginPath(); c.arc(x + Math.sin(lt * 0.9 + i) * 14 * d, y, rr, 0, TAU); c.fill(); } }
  /** a where/what tag in the lower corner, above the feed's caption line */
  function tag(c, text, a = 1, y = 1560, col = C.ochre) { if (a <= 0 || !text) return; c.save(); c.globalAlpha = a; c.font = '800 26px Inter'; const w = c.measureText(text).width, x = 110;
    y = Math.min(y, RFP.SAFE_B - 60); c.fillStyle = col; c.fillRect(x, y, w + 40, 50); c.fillStyle = C.ink; c.textBaseline = 'middle'; c.fillText(text, x + 20, y + 26); c.restore(); }
  /** a hand-stamp landing: big, then settled, slightly turned */
  function stamp(c, x, y, text, k, { col = C.mag, size = 40, rot = -0.14 } = {}) { if (k <= 0) return; c.save(); c.translate(x, y); c.rotate(rot); const s = lerp(1.9, 1, Math.min(1, k)); c.scale(s, s); c.globalAlpha = clamp(k * 1.6, 0, 1);
    c.font = `400 ${size}px Anton-400`; const w = c.measureText(text).width + 34; c.strokeStyle = col; c.lineWidth = 5; c.strokeRect(-w / 2, -size * 0.75, w, size * 1.45); c.fillStyle = col; c.textAlign = 'center'; c.fillText(text, 0, size * 0.38); c.restore(); }
  /** cut lettering through the CLEAN sprite (rfp_kit's words() makes an old-style sprite the clean put cannot draw) */
  function cut(text, font, col) { const m = document.createElement('canvas').getContext('2d'); m.font = font; const tw = Math.ceil(m.measureText(text).width) + 24, th = Math.ceil(parseInt(font.replace(/^\d+\s+/, '')) * 1.3);
    return sprite(`wb_cut_${text}_${font}_${col}`, tw, th, tw / 2, th * 0.78, (g) => { g.font = font; g.fillStyle = col; g.textAlign = 'center'; g.fillText(text, 0, 0); }, 6); }
  return { cut, C, W, H, FP, at, dur, ui, ease, punch, sky, city, wall, desk, page, calNov, calJan, cell, deskLamp, farRow, flat, road, lampPost, tram, kiosk, brick, bubble, sign, figure, snow, tag, stamp, WIN };
})();
