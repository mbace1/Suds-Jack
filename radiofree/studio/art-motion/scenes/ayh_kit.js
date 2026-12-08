// The kit for "All You Can Hear" (RFH, US series · the Vineland, New Jersey data-center noise suit, filed 2 Dec 2026) —
// the papercut box in CLEAN LIGHT (rfp_clean.js), at night. One bedroom and what is outside its window: a deep blue
// room, and ONE warm colour that does not belong in it — the sodium amber of the generator yard next door. The amber
// is the noise made visible: it comes through the window, lies across the bed, and travels as cut RINGS (the drone)
// through every Vineland shot. Nobody has a face: the sleeper is a blanket and a pillow held over a head.
//   Times come from window.FILM_PLAN (pipeline/plan.mjs): AYH.at('ayh_room', 'ring') is the cue in shot seconds.
window.AYH = (() => {
  const { W, H, sheet, sprite, put, glow } = RFP, TAU = Math.PI * 2, { clamp, lerp } = U;
  const FP = window.FILM_PLAN || { shots: [], cues: {}, ui: {} };
  const shotOf = (id) => FP.shots.find((s) => s.id === id) || { t0: 0, dur: 6.4 };
  const at = (id, name, dflt = 0) => { const v = FP.cues[`${id}.${name}`]; return v === undefined ? dflt : v - shotOf(id).t0; };
  const dur = (id) => shotOf(id).dur;
  const ui = (k, d = '') => (FP.ui && FP.ui[k]) || d;
  const C = {
    sky0: '#05070f', sky1: '#0a0e1e', sky2: '#151a30', sky3: '#3a2a2e', sky4: '#8a4a22', glow: '#e88a2a',
    wall0: '#161c3a', wall1: '#1d2548', trim: '#2a3360', floor: '#0d1126',
    bed0: '#27305c', bed1: '#34407a', sheetC: '#c9cfe6', pillow: '#e4e6f2', pillowD: '#b4b9d2', head: '#3b2a22',
    wood0: '#2a1b14', wood1: '#4a2e1c', wood2: '#6a4428', woodHi: '#99653a',
    hall0: '#1a1d26', hall1: '#252a36', hall2: '#323848', gen0: '#3b4a46', gen1: '#4d605a', gen2: '#66796f', genD: '#222c2a',
    amber: '#ffab3d', amberD: '#b8641a', lamp: '#ffd98a', ink: '#12100e', card: '#ece2c8', cardD: '#cbbf9f', paper: '#f3ecd8',
    red: '#d0321e', steel: '#58616c', fence: '#0c0e14', house0: '#232844', house1: '#2f3660', roof: '#141830', win: '#f2c268',
  };
  const ease = { out: (k) => 1 - Math.pow(1 - clamp(k, 0, 1), 3), io: (k) => { k = clamp(k, 0, 1); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; },
    back: (k) => { k = clamp(k, 0, 1); const s = 1.7; return 1 + (s + 1) * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2); } };
  function punch(lt, hits = [], { open = 0.05, settle = 0.35, kick = 0.03 } = {}) {
    let z = 1 + open * (1 - ease.out(lt / settle));
    for (const h of hits) if (lt >= h) z += kick * Math.exp(-(lt - h) * 7) * (1 - Math.exp(-(lt - h) * 60));
    return z;
  }
  /** the drone, as a tremor: everything in the room shakes a hair, all the time (never eases: the sound never stops) */
  const shake = (lt, a = 1, ph = 0) => [Math.sin(lt * 61 + ph) * 1.6 * a, Math.cos(lt * 53 + ph * 1.7) * 1.2 * a];

  // ── outside: the sky, the hall, the generators ──────────────────────────────────────────
  /** the night sky over the yard: banded navy card that burns to sodium orange at the horizon; cut stars only up high */
  const sky = (hz = 980) => sheet('ayh_sky_' + hz, (g) => {
    const bands = [C.sky0, C.sky1, C.sky2, C.sky3, C.sky4, C.glow], ys = [-90, hz - 760, hz - 470, hz - 250, hz - 110, hz - 30];
    bands.forEach((col, i) => { g.fillStyle = col; g.beginPath(); g.moveTo(-90, ys[i]); for (let x = -90; x <= W + 90; x += 50) g.lineTo(x, ys[i] + (i ? Math.sin(x * 0.007 + i * 1.7) * 14 : 0)); g.lineTo(W + 90, H + 90); g.lineTo(-90, H + 90); g.closePath(); g.fill(); });
    const r = U.rng(23); g.fillStyle = C.card; for (let i = 0; i < 46; i++) { const x = r() * W, y = r() * (hz - 520), s = 1.2 + r() * 2.2; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, rr = k % 2 ? s * 0.4 : s * 1.4; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); }
  }, 6);
  /** the data hall: one long windowless block, roof chillers, a strip of loading-bay light; no name on it */
  const hall = (base = 1000, sc = 1) => sheet(`ayh_hall_${base}_${sc}`, (g) => {
    const h = 330 * sc; g.fillStyle = C.hall0; g.fillRect(-90, base - h, W + 180, h);
    g.fillStyle = C.hall1; for (let x = -90; x < W + 90; x += 86 * sc) g.fillRect(x, base - h, 40 * sc, h);          // the ribbed cladding
    g.fillStyle = C.hall2; g.fillRect(-90, base - h - 12 * sc, W + 180, 14 * sc);
    for (let i = 0; i < 9; i++) { const x = -40 + i * 135 * sc; g.fillStyle = C.hall1; g.fillRect(x, base - h - 58 * sc, 96 * sc, 48 * sc); g.fillStyle = C.genD; for (let k = 0; k < 4; k++) g.fillRect(x + 8 * sc + k * 22 * sc, base - h - 50 * sc, 12 * sc, 34 * sc); }
    g.fillStyle = C.amberD; g.fillRect(-90, base - 46 * sc, W + 180, 10 * sc); g.fillStyle = C.amber; for (let x = 30; x < W; x += 210 * sc) g.fillRect(x, base - 96 * sc, 54 * sc, 34 * sc);
  }, 10);
  /** one generator: a container on skids, louvred doors, an exhaust stack, a beacon; its number stencilled on the side */
  function gen(g, x, y, s, n) {
    g.fillStyle = C.genD; g.fillRect(x - 92 * s, y - 14 * s, 184 * s, 14 * s);
    g.fillStyle = C.gen0; g.fillRect(x - 100 * s, y - 118 * s, 200 * s, 106 * s); g.fillStyle = C.gen1; g.fillRect(x - 100 * s, y - 118 * s, 200 * s, 16 * s);
    g.fillStyle = C.genD; for (let k = 0; k < 6; k++) g.fillRect(x - 86 * s, y - 92 * s + k * 12 * s, 70 * s, 6 * s);    // louvres
    g.fillStyle = C.gen2; g.fillRect(x + 2 * s, y - 94 * s, 84 * s, 70 * s); g.fillStyle = C.gen0; g.fillRect(x + 42 * s, y - 94 * s, 3 * s, 70 * s);
    g.fillStyle = C.steel; g.fillRect(x + 56 * s, y - 176 * s, 22 * s, 60 * s); g.fillStyle = C.genD; g.fillRect(x + 52 * s, y - 182 * s, 30 * s, 10 * s);
    g.fillStyle = C.amber; g.beginPath(); g.arc(x - 78 * s, y - 126 * s, 8 * s, 0, TAU); g.fill();
    if (n && s > 0.5) { g.font = `400 ${Math.round(40 * s)}px Anton-400`; g.fillStyle = C.card; g.textAlign = 'center'; g.fillText(String(n).padStart(2, '0'), x + 44 * s, y - 44 * s); }
  }
  /** a row of generators as ONE cut sheet at its own depth; `first` numbers them, so the near row ends on 62 */
  const genRow = (key, y, s, n, first, x0 = 0) => sheet(`ayh_gens_${key}`, (g) => { const gap = 226 * s; for (let i = 0; i < n; i++) gen(g, x0 + i * gap, y, s, first == null ? 0 : first + i);
    g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(-90, y, W + 180, 16 * s); }, Math.round(6 + s * 8));
  /** exhaust heat: cut wiggles rising from a row's stacks, always moving (drawn live, in front of its row) */
  function heat(c, lt, y, s, n, x0, ox = 0, oy = 0) { c.save(); c.strokeStyle = 'rgba(255,190,110,.42)'; c.lineWidth = Math.max(1.6, 4 * s); c.lineCap = 'round';
    for (let i = 0; i < n; i++) { const x = x0 + i * 226 * s + 67 * s + ox, b = y - 186 * s + oy; for (let k = 0; k < 3; k++) { const p = (lt * 0.55 + k / 3 + i * 0.17) % 1, yy = b - p * 150 * s; c.globalAlpha = (1 - p) * 0.9;
      c.beginPath(); c.moveTo(x + Math.sin(p * 9 + i) * 10 * s, yy); c.quadraticCurveTo(x + Math.sin(p * 9 + i + 1.5) * 22 * s, yy - 20 * s, x + Math.sin(p * 9 + i + 3) * 10 * s, yy - 40 * s); c.stroke(); } } c.restore(); }
  /** the chain-link fence between the yard and the houses: posts, rails, the diamond mesh */
  const fence = (top = 1480, hgt = 440) => sheet(`ayh_fence_${top}`, (g) => {
    g.strokeStyle = C.fence; g.lineWidth = 3; for (let x = -200; x < W + 200; x += 44) { g.beginPath(); g.moveTo(x, top + hgt); g.lineTo(x + hgt * 0.62, top); g.moveTo(x + hgt * 0.62, top + hgt); g.lineTo(x, top); g.stroke(); }
    g.fillStyle = C.fence; g.fillRect(-90, top - 6, W + 180, 14); g.fillRect(-90, top + hgt - 12, W + 180, 16); for (let x = 40; x < W + 90; x += 330) g.fillRect(x, top - 46, 20, hgt + 60);
  }, 12);
  /** the DRONE, drawn: cut amber rings spreading from where the yard is. Never fades in or out; `k` is brightness only */
  function rings(c, cx, cy, lt, { n = 7, gap = 150, k = 0.5, a0 = -Math.PI, a1 = 0, w = 7 } = {}) { c.save(); c.lineCap = 'round';
    for (let i = 0; i < n; i++) { const r = ((lt * 62 + i * gap) % (n * gap)) + 40, f = 1 - r / (n * gap + 40); c.globalAlpha = k * f; c.strokeStyle = C.amber; c.lineWidth = w * (0.5 + f);
      c.setLineDash([r * 0.5, r * 0.09]); c.beginPath(); c.arc(cx, cy, r, a0, a1); c.stroke(); } c.setLineDash([]); c.restore(); }

  // ── the bedroom ─────────────────────────────────────────────────────────────────────────
  const WIN = { x0: 150, y0: 300, x1: 690, y1: 1010 };
  /** the wall: night-blue paper with a faint stripe, the window cut out of it, its frame and sill in pale card */
  const wall = () => sheet('ayh_wall', (g) => {
    g.fillStyle = C.wall0; g.beginPath(); g.rect(-90, -90, W + 180, H + 180); g.rect(WIN.x0, WIN.y0, WIN.x1 - WIN.x0, WIN.y1 - WIN.y0); g.fill('evenodd');
    g.fillStyle = 'rgba(190,205,255,.04)'; for (let x = -90; x < W + 90; x += 40) { g.fillRect(x, -90, 14, WIN.y0 + 90); g.fillRect(x, WIN.y1, 14, H); if (x < WIN.x0 - 14 || x > WIN.x1) g.fillRect(x, WIN.y0, 14, WIN.y1 - WIN.y0); }
    g.fillStyle = C.sheetC; g.fillRect(WIN.x0 - 22, WIN.y0 - 22, WIN.x1 - WIN.x0 + 44, 22); g.fillRect(WIN.x0 - 22, WIN.y0, 22, WIN.y1 - WIN.y0); g.fillRect(WIN.x1, WIN.y0, 22, WIN.y1 - WIN.y0);
    g.fillRect((WIN.x0 + WIN.x1) / 2 - 8, WIN.y0, 16, WIN.y1 - WIN.y0); g.fillRect(WIN.x0, WIN.y0 + 330, WIN.x1 - WIN.x0, 14);
    g.fillStyle = C.pillowD; g.fillRect(WIN.x0 - 44, WIN.y1, WIN.x1 - WIN.x0 + 88, 34);
  }, 16);
  /** a curtain: a tall cut cloth with folds, pulled to one side (it does not help) */
  const curtain = (side) => sprite('ayh_curtain' + side, 200, 860, 100, 20, (g) => { g.fillStyle = C.bed1; g.beginPath(); g.moveTo(-90, 0); g.lineTo(90, 0); for (let y = 0; y <= 800; y += 80) g.lineTo(80 + Math.sin(y * 0.02) * 10 - (y / 800) * 30 * side, y); g.lineTo(-80, 800); g.closePath(); g.fill();
    g.fillStyle = 'rgba(0,0,0,.2)'; for (let k = -2; k <= 2; k++) g.fillRect(k * 34 - 5, 10, 9, 780); g.fillStyle = C.wood1; g.fillRect(-100, -14, 200, 18); }, 10);
  /** the picture on the wall, knocked askew: a framed print of a quiet field (what the view used to be) */
  const picture = () => sprite('ayh_picture', 300, 250, 150, 20, (g) => { g.strokeStyle = C.ink; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -14); g.lineTo(-70, 20); g.moveTo(0, -14); g.lineTo(70, 20); g.stroke();
    g.fillStyle = C.wood2; g.fillRect(-140, 20, 280, 200); g.fillStyle = '#9db7d8'; g.fillRect(-120, 40, 240, 160); g.fillStyle = '#5f8a5a'; g.beginPath(); g.moveTo(-120, 200); g.lineTo(-120, 140); g.quadraticCurveTo(0, 100, 120, 150); g.lineTo(120, 200); g.fill();
    g.fillStyle = C.paper; g.beginPath(); g.arc(70, 80, 18, 0, TAU); g.fill(); }, 10);
  /** the bed: headboard at the right, the mattress and a turned-down sheet; the sleeper is a blanket ridge */
  const bed = () => sheet('ayh_bed', (g) => {
    g.fillStyle = C.wood1; g.beginPath(); g.roundRect(800, 1130, 380, 520, 40); g.fill(); g.fillStyle = C.wood2; g.beginPath(); g.roundRect(830, 1160, 330, 200, 26); g.fill();     // headboard
    g.fillStyle = C.sheetC; g.fillRect(-90, 1500, W + 180, 130);                                                                                              // mattress edge
    g.fillStyle = C.bed0; g.beginPath(); g.moveTo(-90, 1480); g.bezierCurveTo(120, 1380, 300, 1400, 470, 1330); g.bezierCurveTo(600, 1270, 700, 1300, 790, 1390); g.lineTo(840, 1500); g.lineTo(W + 90, 1520); g.lineTo(W + 90, H + 90); g.lineTo(-90, H + 90); g.closePath(); g.fill();   // the blanket over a body on its side
    g.strokeStyle = C.bed1; g.lineWidth = 14; g.beginPath(); g.moveTo(-90, 1486); g.bezierCurveTo(120, 1386, 300, 1406, 470, 1336); g.bezierCurveTo(600, 1276, 700, 1306, 790, 1396); g.stroke();   // the ridge of the body catches the window
    g.fillStyle = C.bed1; g.beginPath(); g.moveTo(-90, 1640); g.bezierCurveTo(300, 1590, 700, 1600, W + 90, 1650); g.lineTo(W + 90, H + 90); g.lineTo(-90, H + 90); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 5; for (const [a, b, cc, d] of [[150, 1440, 260, 1620], [420, 1370, 470, 1600], [650, 1320, 640, 1560]]) { g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo((a + cc) / 2 + 30, (b + d) / 2, cc, d); g.stroke(); }
    g.fillStyle = C.sheetC; g.beginPath(); g.moveTo(730, 1380); g.lineTo(900, 1420); g.lineTo(900, 1500); g.lineTo(760, 1500); g.closePath(); g.fill();     // the turned-down sheet
  }, 18);
  /** the pillow held down over the head, and the forearm holding it: the whole portrait of the person */
  const pillow = () => sprite('ayh_pillow', 420, 300, 210, 150, (g) => {
    g.fillStyle = C.pillowD; g.beginPath(); g.roundRect(-150, 20, 330, 110, 44); g.fill();                                   // the pillow underneath
    g.fillStyle = C.head; g.beginPath(); g.ellipse(-10, 10, 96, 40, 0, Math.PI, TAU); g.fill();                              // a sliver of hair, nothing else
    g.fillStyle = C.pillow; g.beginPath(); g.moveTo(-180, -10); g.quadraticCurveTo(-10, -120, 180, -30); g.quadraticCurveTo(200, 20, 160, 30); g.quadraticCurveTo(0, -30, -170, 34); g.closePath(); g.fill();   // the one pressed on top
    g.fillStyle = '#8f9bd6'; g.beginPath(); g.moveTo(-208, 110); g.quadraticCurveTo(-200, -60, -60, -112); g.lineTo(-22, -52); g.quadraticCurveTo(-120, -16, -118, 120); g.closePath(); g.fill();                // the pyjama sleeve: an elbow up, an arm pulling the pillow down
    g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 5; g.beginPath(); g.moveTo(-170, 60); g.quadraticCurveTo(-150, -30, -70, -70); g.stroke();
    g.fillStyle = '#6f7cc0'; g.beginPath(); g.moveTo(-72, -118); g.lineTo(-20, -52); g.lineTo(-36, -44); g.lineTo(-90, -106); g.closePath(); g.fill();                                                            // the cuff
    g.fillStyle = '#c79a7c'; g.beginPath(); g.ellipse(4, -74, 50, 30, 0.5, 0, TAU); g.fill();                                                                                                                    // the hand, gripping the pillow's edge
    g.strokeStyle = 'rgba(90,50,30,.55)'; g.lineWidth = 5; g.lineCap = 'round'; for (const k of [0, 1, 2]) { g.beginPath(); g.moveTo(-8 + k * 20, -66 + k * 9); g.lineTo(10 + k * 20, -44 + k * 9); g.stroke(); }  // knuckles dug in
  }, 12);
  /** the nightstand top (a sheet, for the close shot) and the small table (a sprite, for the wide one) */
  const stand = () => sprite('ayh_stand', 330, 520, 165, 20, (g) => { g.fillStyle = C.wood2; g.fillRect(-150, 0, 300, 26); g.fillStyle = C.wood1; g.fillRect(-136, 26, 272, 420); g.fillStyle = C.wood0; g.fillRect(-116, 56, 232, 110); g.fillRect(-116, 190, 232, 110);
    g.fillStyle = C.woodHi; g.fillRect(-20, 100, 40, 12); g.fillRect(-20, 234, 40, 12); }, 14);
  const standTop = () => sheet('ayh_standtop', (g) => { const top = g.createLinearGradient(0, 1180, 0, 1700); top.addColorStop(0, C.wood1); top.addColorStop(1, C.wood2); g.fillStyle = top;
    g.beginPath(); g.moveTo(-90, 1230); g.lineTo(W + 90, 1190); g.lineTo(W + 90, 1700); g.lineTo(-90, 1700); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,220,170,.10)'; g.lineWidth = 3; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(-90, 1270 + i * 54); g.bezierCurveTo(300, 1260 + i * 54, 700, 1240 + i * 56, W + 90, 1230 + i * 58); g.stroke(); }
    g.fillStyle = C.woodHi; g.fillRect(-90, 1700, W + 180, 18); g.fillStyle = C.wood0; g.fillRect(-90, 1718, W + 180, H); }, 18);
  /** the alarm clock: a black box, amber seven-segment digits (drawn live so the minute can turn) */
  const clockBody = (s) => sprite('ayh_clock' + s, 460, 250, 230, 220, (g) => { g.fillStyle = C.ink; g.beginPath(); g.roundRect(-210, -190, 420, 190, 26); g.fill(); g.fillStyle = '#241a12'; g.beginPath(); g.roundRect(-186, -168, 372, 146, 14); g.fill();
    g.fillStyle = C.ink; g.fillRect(-170, 0, 50, 14); g.fillRect(120, 0, 50, 14); }, 10);
  const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abfgcd' };
  function digits(c, x, y, s, text, a = 1) { c.save(); c.translate(x, y); c.scale(s, s); let cx = 0; const w = 62, h = 108, t = 13;
    for (const ch of text) { if (ch === ':') { c.fillStyle = C.amber; c.globalAlpha = a; c.fillRect(cx + 4, 28, 13, 13); c.fillRect(cx + 4, 70, 13, 13); cx += 30; continue; }
      const on = SEG[ch] || ''; const seg = (k, x0, y0, ww, hh) => { c.globalAlpha = on.includes(k) ? a : 0.07; c.fillStyle = C.amber; c.beginPath(); c.roundRect(cx + x0, y0, ww, hh, 5); c.fill(); };
      seg('a', t, 0, w - 2 * t, t); seg('g', t, h / 2 - t / 2, w - 2 * t, t); seg('d', t, h - t, w - 2 * t, t); seg('f', 0, t * 0.6, t, h / 2 - t); seg('b', w - t, t * 0.6, t, h / 2 - t); seg('e', 0, h / 2 + t * 0.4, t, h / 2 - t); seg('c', w - t, h / 2 + t * 0.4, t, h / 2 - t);
      cx += w + 18; } c.restore(); }
  /** the glass of water: the drone stands in it as rings (drawn live) */
  function glass(c, x, y, s, lt) { c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(14, 6, 86, 16, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(190,215,245,.20)'; c.beginPath(); c.moveTo(-70, -220); c.lineTo(70, -220); c.lineTo(58, 0); c.lineTo(-58, 0); c.closePath(); c.fill();
    c.fillStyle = 'rgba(150,195,240,.42)'; c.beginPath(); c.moveTo(-66, -150); c.lineTo(66, -150); c.lineTo(58, 0); c.lineTo(-58, 0); c.closePath(); c.fill();
    c.fillStyle = 'rgba(200,225,250,.55)'; c.beginPath(); c.ellipse(0, -150, 66, 17, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2.6; for (let k = 0; k < 3; k++) { const p = (lt * 1.6 + k / 3) % 1; c.globalAlpha = 1 - p; c.beginPath(); c.ellipse(0, -150, 8 + p * 54, 2 + p * 13, 0, 0, TAU); c.stroke(); } c.globalAlpha = 1;
    c.strokeStyle = 'rgba(235,240,255,.6)'; c.lineWidth = 4; c.beginPath(); c.ellipse(0, -220, 70, 18, 0, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(-70, -220); c.lineTo(-58, 0); c.moveTo(70, -220); c.lineTo(58, 0); c.stroke();
    c.restore(); }
  /** earplugs on their cord: tried, did not help */
  const plugs = () => sprite('ayh_plugs', 240, 110, 120, 80, (g) => { g.strokeStyle = '#5a78c8'; g.lineWidth = 5; g.beginPath(); g.moveTo(-80, 0); g.bezierCurveTo(-40, -70, 40, 40, 80, -10); g.stroke();
    g.fillStyle = C.amber; for (const [x, y, r] of [[-86, 4, -0.5], [86, -6, 0.7]]) { g.save(); g.translate(x, y); g.rotate(r); g.beginPath(); g.roundRect(-13, -22, 26, 44, 12); g.fill(); g.restore(); } }, 6);
  /** the amber light the yard throws through the window, across whatever is in the room */
  function shaft(c, pts, a = 0.16) { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(255,150,50,${a})`; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); c.restore(); }

  // ── the paperwork ───────────────────────────────────────────────────────────────────────
  const desk = () => sheet('ayh_desk', (g) => { const top = g.createLinearGradient(0, 700, 0, H); top.addColorStop(0, '#3b3f4a'); top.addColorStop(1, '#565b68'); g.fillStyle = top; g.fillRect(-90, -90, W + 180, H + 180);
    g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = 3; for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo(-90, 120 + i * 120); g.bezierCurveTo(300, 100 + i * 120, 700, 140 + i * 120, W + 90, 110 + i * 120); g.stroke(); } }, 6);
  /** a wire in-tray, seen from above, with its label; empty */
  const tray = () => sprite('ayh_tray', 660, 560, 330, 280, (g) => { g.fillStyle = '#20242c'; g.beginPath(); g.roundRect(-310, -250, 620, 500, 22); g.fill(); g.fillStyle = '#2b3039'; g.beginPath(); g.roundRect(-284, -224, 568, 448, 14); g.fill();
    g.strokeStyle = 'rgba(160,170,190,.28)'; g.lineWidth = 4; for (let x = -250; x <= 250; x += 50) { g.beginPath(); g.moveTo(x, -224); g.lineTo(x, 224); g.stroke(); } for (let y = -180; y <= 180; y += 60) { g.beginPath(); g.moveTo(-284, y); g.lineTo(284, y); g.stroke(); }
    g.fillStyle = C.card; g.fillRect(-150, -276, 300, 62); g.font = '400 44px Anton-400'; g.fillStyle = C.ink; g.textAlign = 'center'; g.fillText(ui('tray', 'AIR PERMITS'), 0, -230); }, 14);
  /** a sheet of typed paper: rule lines for text, a header band; the live text is drawn on top by the scene */
  const doc = (key, w, h, head, from = 250) => sprite('ayh_doc_' + key + from, w, h, w / 2, h / 2, (g) => { g.fillStyle = C.paper; g.fillRect(-w / 2, -h / 2, w, h); g.fillStyle = '#2b3348'; g.fillRect(-w / 2, -h / 2, w, head);
    g.fillStyle = 'rgba(20,18,15,.16)'; for (let y = -h / 2 + head + from; y < h / 2 - 50; y += 34) g.fillRect(-w / 2 + 50, y, (w - 100) * (0.55 + 0.45 * Math.abs(Math.sin(y * 1.7))), 8); }, 12);
  /** a paper house: a neighbour. A gable, a door, one lit bedroom window upstairs */
  const house = (i) => sprite('ayh_house' + i, 320, 420, 160, 400, (g) => { const w = [270, 250, 280][i], hh = [250, 280, 240][i], col = [C.house0, C.house1, C.house0][i];
    g.fillStyle = col; g.fillRect(-w / 2, -hh, w, hh); g.fillStyle = C.roof; g.beginPath(); g.moveTo(-w / 2 - 18, -hh + 4); g.lineTo(0, -hh - 110); g.lineTo(w / 2 + 18, -hh + 4); g.closePath(); g.fill();
    g.fillStyle = C.roof; g.fillRect(w / 4, -hh - 96, 26, 70); g.fillStyle = C.win; g.fillRect(-w / 4 - 28, -hh + 44, 56, 66); g.fillStyle = '#10142a'; g.fillRect(w / 5 - 24, -hh + 44, 48, 66); g.fillRect(-20, -100, 44, 100); g.fillStyle = col; g.fillRect(-w / 4 - 2, -hh + 44, 4, 66); }, 12);

  // ── furniture every film has ────────────────────────────────────────────────────────────
  function tag(c, text, a = 1, y = 1560, col = C.amber) { if (a <= 0 || !text) return; c.save(); c.globalAlpha = a; c.font = '800 26px Inter'; const w = c.measureText(text).width, x = 110;
    y = Math.min(y, RFP.SAFE_B - 60); c.fillStyle = col; c.fillRect(x, y, w + 40, 50); c.fillStyle = C.ink; c.textBaseline = 'middle'; c.fillText(text, x + 20, y + 26); c.restore(); }
  function stamp(c, x, y, text, k, { col = C.red, size = 40, rot = -0.14 } = {}) { if (k <= 0) return; c.save(); c.translate(x, y); c.rotate(rot); const s = lerp(1.9, 1, Math.min(1, k)); c.scale(s, s); c.globalAlpha = clamp(k * 1.6, 0, 1);
    c.font = `400 ${size}px Anton-400`; const w = c.measureText(text).width + 34; c.strokeStyle = col; c.lineWidth = 5; c.strokeRect(-w / 2, -size * 0.75, w, size * 1.45); c.fillStyle = col; c.textAlign = 'center'; c.fillText(text, 0, size * 0.38); c.restore(); }
  return { C, W, H, FP, at, dur, ui, ease, punch, shake, sky, hall, gen, genRow, heat, fence, rings, WIN, wall, curtain, picture, bed, pillow, stand, standTop, clockBody, digits, glass, plugs, shaft, desk, tray, doc, house, tag, stamp };
})();
