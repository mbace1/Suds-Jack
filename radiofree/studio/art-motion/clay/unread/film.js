// UNREAD (RFH, Helsinki 6 · the PM's AI report), 2D v1 stills, 30 Nov. Owner, 30 Nov: "Go with D, show stills. Then B".
// Pitch D of plan/films/55-two-new-pitches-30-nov.md.
// DEVICE: the object waits. A sealed report on an empty government desk, drawn as a cold blue architectural print; the
// folder and the lamp are the only warm things. Time passes in the picture: the calendar, the windows, the dust.
//   1 · ORDERED   wide: the office at night; the folder lands on the desk under the lamp
//   2 · HANDED    close: RECEIVED · OCT 2026 stamps onto the folder
//   3 · WAITING   wide: the calendar runs through November, days and nights pass in the windows, a cleaning trolley
//                 crosses twice, dust settles on the folder
//   4 · REPORTED  the desk: three newspapers land beside the folder, AI REPORT on each
//   5 · UNREAD    close: the folder, still tied, under dust; the lamp clicks off
// No people are drawn at all; no logos or mastheads (outlet names as plain text). 1080×1920, 30 fps.

import * as CAP from '../../pipeline/text/captions.js';

const W = 1080, H = 1920, FPS = 30, TAU = Math.PI * 2;
const Q = new URLSearchParams(location.search), LANG = Q.get('lang') || 'en';
const FONT_DIR = Q.get('fonts') || '../../am/' + encodeURIComponent('代码工程') + '/lib/fonts/';
for (const [fam, file] of [['Inter', 'Inter-var.woff'], ['RobotoCondensed', 'RobotoCondensed-var.woff'], ['Anton-400', 'Anton-400.woff']]) {
  const f = new FontFace(fam, `url(${FONT_DIR}${file})`, fam === 'Anton-400' ? {} : { weight: '100 900' }); document.fonts.add(await f.load()); }
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
const ease = { out: (k) => 1 - Math.pow(1 - clamp(k), 3), io: (k) => { k = clamp(k); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; },
  back: (k) => { k = clamp(k); const s = 1.6; return 1 + (s + 1) * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2); } };
const rng = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const mix = (a, b, k) => { const pa = a.match(/\w\w/g).map((h) => parseInt(h, 16)), pb = b.match(/\w\w/g).map((h) => parseInt(h, 16));
  return '#' + pa.map((v, i) => Math.round(lerp(v, pb[i], clamp(k))).toString(16).padStart(2, '0')).join(''); };

await CAP.loadFonts(FONT_DIR);
const COPY = await CAP.loadCopy('copy.json');
const BEATS = [['s1', 0], ['s2', 4.4], ['s3', 8.6], ['s4', 13.4], ['s5', 17.8], ['end', 23.2]];
const P = CAP.plan(COPY, LANG, BEATS, { snap: 0.25 }), T = P.T, DUR = T.end, UI = P.ui;
const popT = (id) => { const c = P.captions.find((c) => c.id === id); return (c.words.find((w) => w.pop) || c.words[0]).t; };
const EV = { drop: popT('ordered') - 0.1, stamp: popT('handed'), lapse: T.s3 + 0.15, nov30: T.s4 - 0.5, trolley0: T.s3 + 1.0, trolley1: T.s3 + 2.9,
  p0: popT('papers') - 0.35, p1: popT('papers'), p2: popT('papers') + 0.3, off: popT('read') + 0.15, flutter: T.end - 1.6 };
const cueNames = ['drop', 'stamp', 'nov30', 'p0', 'p1', 'p2', 'off'];

const out = document.createElement('canvas'); out.width = W; out.height = H; document.body.appendChild(out); out.style.width = '100%';
const g = out.getContext('2d');
const C = { ink: '#9fd0ff', inkHi: '#d6ecff', bgTop: '#071427', bgLow: '#0e2a4b', folder: '#d9b36a', folderDk: '#a9844a', string: '#f3e7c8',
  warm: '#ffcf7a', red: '#ff5a4e', paper: '#e9e4d6' };
const text = (s, x, y, font, col, align = 'left', base = 'alphabetic') => { g.font = font; g.fillStyle = col; g.textAlign = align; g.textBaseline = base; g.fillText(s, x, y); };
const line = (x1, y1, x2, y2, a = 0.55, w = 2, col = C.ink) => { g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.globalAlpha = 1; };
const quad = (pts) => { g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) g.lineTo(...pts[i]); g.closePath(); };

// ------------------------------------------------------------------ time in the picture
const MONTHS = ['OCT', 'NOV'];
function dateAt(t) { if (t < EV.lapse) return ['OCT', 31]; const k = ease.io((t - EV.lapse) / (EV.nov30 - EV.lapse)); return ['NOV', Math.max(1, Math.round(k * 30))]; }
// day and night in the windows: one cycle per calendar day during the lapse; night outside the lapse
function daylight(t) { if (t < EV.lapse || t > EV.nov30) return 0; const k = ease.io((t - EV.lapse) / (EV.nov30 - EV.lapse)) * 30; return 0.5 - 0.5 * Math.cos(k * TAU); }
function dust(t) { const a = clamp((t - EV.lapse) / (EV.nov30 - EV.lapse)) * 0.75; return t > T.s4 ? a + 0.25 * clamp((t - T.s4) / (T.end - T.s4)) : a; }
const lampOn = (t) => t < EV.off;

// ------------------------------------------------------------------ the room, one-point perspective, as a drafted print
const VP = [540, 860], BW = { x0: 190, x1: 890, y0: 650, y1: 1070 };
const WINS = [[230, 690, 420, 1000], [660, 690, 850, 1000]];
const DESK = { back: [250, 830, 1235], front: [80, 1000, 1505], bottom: 1650 };
const FOLDER = { cx: 540, cy: 1376, tw: 340, bw: 430, ty: 1290, by: 1470 };
function room(t) {
  const day = daylight(t), lit = lampOn(t) ? 1 : 0;
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, C.bgTop); bg.addColorStop(1, mix('0e2a4b', '16385e', day * 0.6)); g.fillStyle = bg; g.fillRect(-400, -400, W + 800, H + 800);
  // drafting grid
  g.globalAlpha = 0.05; g.strokeStyle = C.ink; g.lineWidth = 1; for (let x = -400; x < W + 400; x += 60) { g.beginPath(); g.moveTo(x, -400); g.lineTo(x, H + 400); g.stroke(); }
  for (let y = -400; y < H + 400; y += 60) { g.beginPath(); g.moveTo(-400, y); g.lineTo(W + 400, y); g.stroke(); } g.globalAlpha = 1;
  // walls, floor and ceiling edges
  g.fillStyle = mix('0b203b', '1d4469', day * 0.5); g.fillRect(BW.x0, BW.y0, BW.x1 - BW.x0, BW.y1 - BW.y0);
  line(BW.x0, BW.y0, BW.x1, BW.y0, 0.8, 3); line(BW.x0, BW.y1, BW.x1, BW.y1, 0.8, 3); line(BW.x0, BW.y0, BW.x0, BW.y1, 0.8, 3); line(BW.x1, BW.y0, BW.x1, BW.y1, 0.8, 3);
  for (const [cx, cy] of [[BW.x0, BW.y0], [BW.x1, BW.y0], [BW.x0, BW.y1], [BW.x1, BW.y1]]) { const dx = cx - VP[0], dy = cy - VP[1]; line(cx, cy, cx + dx * 6, cy + dy * 6, 0.7, 3); }
  // floor boards to the vanishing point, and rows
  for (let i = -8; i <= 8; i++) { const x = BW.x0 + (BW.x1 - BW.x0) * (i + 8) / 16; const dx = x - VP[0], dy = BW.y1 - VP[1]; line(x, BW.y1, x + dx * 6, BW.y1 + dy * 6, 0.16, 1.5); }
  for (let k = 1; k < 9; k++) { const y = BW.y1 + (H - BW.y1) * Math.pow(k / 9, 1.8); line(-400, y, W + 400, y, 0.12, 1.5); }
  // windows: the sky, the snow, the mullions
  for (const [x0, y0, x1, y1] of WINS) {
    const sky = g.createLinearGradient(0, y0, 0, y1); sky.addColorStop(0, mix('050d1c', '7f9fc2', day)); sky.addColorStop(1, mix('0b1a33', 'c7d6e6', day)); g.fillStyle = sky; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    // the street lamp outside at night, the low sun by day
    g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip();
    const R = rng(x0 * 7 + 3); for (let i = 0; i < 46; i++) { const sx = x0 + R() * (x1 - x0), sp = 30 + R() * 50, sy = y0 + ((R() * (y1 - y0) + t * sp) % (y1 - y0));
      g.fillStyle = `rgba(235,244,255,${0.35 + 0.5 * R()})`; g.fillRect(sx + Math.sin(t * 1.3 + i) * 4, sy, 3, 3); }
    g.fillStyle = mix('0d1d33', '9ab0c8', day); g.fillRect(x0, y1 - 46, x1 - x0, 46);   // the rooftops opposite, under snow
    g.restore();
    line(x0, y0, x1, y0, 0.9, 3, C.inkHi); line(x0, y1, x1, y1, 0.9, 3, C.inkHi); line(x0, y0, x0, y1, 0.9, 3, C.inkHi); line(x1, y0, x1, y1, 0.9, 3, C.inkHi);
    line((x0 + x1) / 2, y0, (x0 + x1) / 2, y1, 0.7, 2, C.inkHi); line(x0, y0 + (y1 - y0) * 0.42, x1, y0 + (y1 - y0) * 0.42, 0.7, 2, C.inkHi);
  }
  // drafting annotations
  line(BW.x0, BW.y0 - 34, BW.x1, BW.y0 - 34, 0.45, 1.5); line(BW.x0, BW.y0 - 46, BW.x0, BW.y0 - 22, 0.45, 1.5); line(BW.x1, BW.y0 - 46, BW.x1, BW.y0 - 22, 0.45, 1.5);
  text('7 200', (BW.x0 + BW.x1) / 2, BW.y0 - 44, '600 20px RobotoCondensed', 'rgba(159,208,255,.6)', 'center');
  text('W-01', 325, 1028, '600 18px RobotoCondensed', 'rgba(159,208,255,.55)', 'center'); text('W-02', 755, 1028, '600 18px RobotoCondensed', 'rgba(159,208,255,.55)', 'center');
  calendar(t);
}
function calendar(t) {
  const [mon, d] = dateAt(t), x0 = 478, y0 = 712, w = 124, h = 168;
  g.fillStyle = '#e8eef6'; g.fillRect(x0, y0, w, h); g.fillStyle = C.red; g.fillRect(x0, y0, w, 40);
  text(mon, x0 + w / 2, y0 + 30, '800 28px RobotoCondensed', '#fff', 'center');
  text(String(d), x0 + w / 2, y0 + 136, '400 88px Anton-400', '#13233a', 'center');
  // a page tearing away while the lapse runs
  if (t > EV.lapse && t < EV.nov30) { const f = (ease.io((t - EV.lapse) / (EV.nov30 - EV.lapse)) * 30) % 1; g.save(); g.globalAlpha = 1 - f; g.translate(x0 + w / 2, y0 + 40 + f * 60); g.rotate(f * 0.9);
    g.fillStyle = '#dfe6ef'; g.fillRect(-w / 2, 0, w, h - 40); g.restore(); }
  g.strokeStyle = C.inkHi; g.lineWidth = 2; g.strokeRect(x0, y0, w, h);
}
function trolley(t, t0) {
  const k = (t - t0) / 1.4; if (k < 0 || k > 1) return; const x = lerp(-160, W + 160, k), y = 1150;
  g.save(); g.globalAlpha = 0.85; g.strokeStyle = C.inkHi; g.lineWidth = 3; g.strokeRect(x - 70, y - 60, 140, 60); g.strokeRect(x - 60, y - 110, 50, 50);
  g.beginPath(); g.arc(x - 50, y + 10, 10, 0, TAU); g.arc(x + 50, y + 10, 10, 0, TAU); g.stroke(); line(x + 40, y - 60, x + 70, y - 190, 0.85, 3, C.inkHi); g.restore();
}
function desk(t) {
  const [bx0, bx1, by] = DESK.back, [fx0, fx1, fy] = DESK.front, lit = lampOn(t);
  quad([[bx0, by], [bx1, by], [fx1, fy], [fx0, fy]]); g.fillStyle = '#10294a'; g.fill();
  g.fillStyle = '#0a1d36'; g.fillRect(fx0, fy, fx1 - fx0, DESK.bottom - fy);
  line(bx0, by, bx1, by, 0.9, 3); line(fx0, fy, fx1, fy, 0.9, 3); line(bx0, by, fx0, fy, 0.9, 3); line(bx1, by, fx1, fy, 0.9, 3);
  line(fx0, DESK.bottom, fx1, DESK.bottom, 0.8, 3); line(fx0, fy, fx0, DESK.bottom, 0.8, 3); line(fx1, fy, fx1, DESK.bottom, 0.8, 3);
  for (const x of [fx0 + 30, fx1 - 30]) line(x, DESK.bottom, x, DESK.bottom + 220, 0.8, 3);
  text('DESK · 3 600 × 1 200', (fx0 + fx1) / 2, DESK.bottom + 44, '600 20px RobotoCondensed', 'rgba(159,208,255,.55)', 'center');
  // the lamp's pool of light
  if (lit) { g.save(); g.globalCompositeOperation = 'lighter'; const r = g.createRadialGradient(560, 1370, 20, 560, 1370, 520); r.addColorStop(0, 'rgba(255,190,100,.42)'); r.addColorStop(0.5, 'rgba(255,170,80,.14)'); r.addColorStop(1, 'rgba(255,160,70,0)');
    g.fillStyle = r; quad([[bx0, by], [bx1, by], [fx1, fy], [fx0, fy]]); g.fill(); g.restore(); }
  // the lamp: a base, two arms, a shade
  const hx = 770, hy = 1110; g.strokeStyle = lit ? '#e8c27a' : C.ink; g.lineWidth = 5; g.beginPath(); g.moveTo(860, 1330); g.lineTo(900, 1210); g.lineTo(hx + 30, hy + 10); g.stroke();
  g.fillStyle = lit ? '#e8c27a' : '#1a3558'; g.beginPath(); g.ellipse(860, 1336, 54, 16, 0, 0, TAU); g.fill();
  quad([[hx - 50, hy + 40], [hx + 40, hy - 10], [hx + 70, hy + 30], [hx - 10, hy + 84]]); g.fillStyle = lit ? '#f2d18f' : '#1a3558'; g.fill(); g.strokeStyle = C.inkHi; g.lineWidth = 2; g.stroke();
  if (lit) { g.save(); g.globalCompositeOperation = 'lighter'; const c = g.createRadialGradient(hx, hy + 60, 4, hx, hy + 60, 90); c.addColorStop(0, 'rgba(255,230,170,.9)'); c.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = c; g.fillRect(hx - 100, hy - 40, 200, 200); g.restore(); }
}
function folder(t, dropK = 1) {
  const F = FOLDER, lift = (1 - dropK) * -220, lit = lampOn(t);
  g.save(); g.translate(0, lift); g.globalAlpha = clamp(dropK * 3);
  // shadow, the folder, its back cover peeking, the string
  quad([[F.cx - F.tw / 2 + 14, F.ty + 12], [F.cx + F.tw / 2 + 14, F.ty + 12], [F.cx + F.bw / 2 + 14, F.by + 14], [F.cx - F.bw / 2 + 14, F.by + 14]]); g.fillStyle = 'rgba(0,0,0,.35)'; g.fill();
  quad([[F.cx - F.tw / 2 - 6, F.ty - 6], [F.cx + F.tw / 2 + 2, F.ty - 6], [F.cx + F.bw / 2 + 4, F.by + 2], [F.cx - F.bw / 2 - 8, F.by + 2]]); g.fillStyle = C.folderDk; g.fill();
  quad([[F.cx - F.tw / 2, F.ty], [F.cx + F.tw / 2, F.ty], [F.cx + F.bw / 2, F.by], [F.cx - F.bw / 2, F.by]]);
  g.fillStyle = lit ? C.folder : '#5d5a52'; g.fill(); g.strokeStyle = 'rgba(60,40,15,.6)'; g.lineWidth = 2; g.stroke();
  // the cover flutters once at the very end
  const fl = t > EV.flutter ? Math.sin(clamp((t - EV.flutter) / 0.7) * Math.PI) : 0;
  if (fl > 0) { quad([[F.cx + F.bw / 2 - 90, F.by], [F.cx + F.bw / 2, F.by], [F.cx + F.bw / 2 - 6, F.by - 40 * fl]]); g.fillStyle = '#f2ead8'; g.fill(); }
  // the label
  g.save(); g.translate(F.cx, (F.ty + F.by) / 2 - 22); g.scale(1, 0.72);
  g.fillStyle = 'rgba(255,250,236,.92)'; g.fillRect(-120, -42, 240, 84); g.strokeStyle = 'rgba(40,30,10,.5)'; g.lineWidth = 2; g.strokeRect(-120, -42, 240, 84);
  text(UI.folder, 0, -4, '800 30px RobotoCondensed', '#2a2216', 'center'); text(UI.folder2, 0, 26, '700 17px RobotoCondensed', '#5a4a30', 'center'); g.restore();
  text(UI.to, F.cx - 80, F.by - 16, '700 15px RobotoCondensed', 'rgba(50,35,15,.75)', 'center');
  // the string, tied in a bow, never untied
  g.strokeStyle = C.string; g.lineWidth = 4; g.beginPath(); g.moveTo(F.cx - (F.tw + F.bw) / 4, (F.ty + F.by) / 2 + 22); g.lineTo(F.cx + (F.tw + F.bw) / 4, (F.ty + F.by) / 2 + 22);
  g.moveTo(F.cx + 70, F.ty); g.lineTo(F.cx + 80, F.by); g.stroke();
  g.beginPath(); g.ellipse(F.cx + 62, (F.ty + F.by) / 2 + 22, 16, 9, -0.5, 0, TAU); g.ellipse(F.cx + 96, (F.ty + F.by) / 2 + 22, 16, 9, 0.5, 0, TAU); g.stroke();
  // the stamp
  if (t > EV.stamp) { const k = ease.back((t - EV.stamp) / 0.22), s = lerp(1.8, 1, k); g.save(); g.translate(F.cx + 120, F.by - 32); g.rotate(-0.12); g.scale(s * 0.72, s * 0.56); g.globalAlpha = clamp(k * 1.4) * 0.88;
    g.strokeStyle = C.red; g.lineWidth = 4; g.strokeRect(-110, -22, 220, 44); text(UI.received, 0, 2, '800 22px RobotoCondensed', C.red, 'center', 'middle'); g.restore(); }
  // dust: specks that only ever accumulate
  const d = dust(t); if (d > 0) { const R = rng(77); const n = Math.floor(d * 1400); for (let i = 0; i < n; i++) { const u = R(), v = R(), y = lerp(F.ty, F.by, v), half = lerp(F.tw, F.bw, v) / 2, x = F.cx + (u * 2 - 1) * half;
      g.fillStyle = `rgba(${R() < 0.5 ? '225,220,205' : '170,165,150'},${0.25 + 0.5 * R()})`; g.fillRect(x, y, 2 + R() * 2, 2); }
    g.fillStyle = `rgba(200,196,182,${d * 0.28})`; quad([[F.cx - F.tw / 2, F.ty], [F.cx + F.tw / 2, F.ty], [F.cx + F.bw / 2, F.by], [F.cx - F.bw / 2, F.by]]); g.fill(); }
  g.restore();
}
// the newspapers: plain sheets with AI REPORT and the outlet's name as text, no mastheads
const PAPERS = [{ x: 330, y: 1300, r: -0.32, lab: 'paper1' }, { x: 770, y: 1300, r: 0.28, lab: 'paper2' }, { x: 430, y: 1480, r: 0.1, lab: 'paper3' }];
function papers(t) {
  PAPERS.forEach((p, i) => { const te = EV['p' + i]; if (t < te - 0.25) return; const k = ease.back((t - te + 0.25) / 0.35);
    g.save(); g.translate(p.x, p.y - (1 - k) * 260); g.rotate(p.r * k + (1 - k) * 0.6); g.scale(1, 0.74); g.globalAlpha = clamp(k * 2);
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(-108, -66, 228, 150); g.fillStyle = lampOn(t) ? C.paper : '#7d7a72'; g.fillRect(-118, -78, 228, 150);
    text(UI.head, -4, -26, '400 42px Anton-400', '#141414', 'center'); g.fillStyle = 'rgba(20,20,20,.35)'; for (let j = 0; j < 4; j++) g.fillRect(-100, -6 + j * 16, 190 - (j % 2) * 40, 7);
    text(UI[p.lab], -4, 62, '800 16px RobotoCondensed', '#3a3a3a', 'center'); g.restore(); });
}

// ------------------------------------------------------------------ the shots
function scene(t) { room(t); trolley(t, EV.trolley0); trolley(t, EV.trolley1); desk(t); folder(t, t < EV.drop - 0.3 ? 0 : ease.back((t - EV.drop + 0.3) / 0.3)); papers(t);
  if (!lampOn(t)) { g.fillStyle = 'rgba(4,10,24,.35)'; g.fillRect(-400, -400, W + 800, H + 800); } }
// each shot: a focus point, where it sits on screen, a zoom, and a slow push
const SHOTS = [
  { t0: () => T.s1, fx: 540, fy: 1060, sy: 1180, z0: 1.0, z1: 1.05 },
  { t0: () => T.s2, fx: 540, fy: 1390, sy: 1260, z0: 2.1, z1: 2.2 },
  { t0: () => T.s3, fx: 540, fy: 1060, sy: 1180, z0: 1.0, z1: 1.0 },
  { t0: () => T.s4, fx: 545, fy: 1380, sy: 1250, z0: 1.45, z1: 1.52 },
  { t0: () => T.s5, fx: 540, fy: 1380, sy: 1250, z0: 2.3, z1: 2.55 },
];
const shotAt = (t) => { for (let i = SHOTS.length - 1; i >= 0; i--) if (t >= SHOTS[i].t0()) return i; return 0; };

function tag(text_, a, y = 1700) {
  if (a <= 0 || !text_) return; g.save(); g.globalAlpha = a; g.font = '800 26px Inter'; let w = g.measureText(text_).width; const maxW = 860; if (w > maxW) { g.font = `800 ${Math.floor(26 * maxW / w)}px Inter`; w = g.measureText(text_).width; }
  const x = (W - w - 44) / 2; g.beginPath(); g.roundRect(x, y, w + 44, 56, 8); g.fillStyle = 'rgba(6,14,28,.92)'; g.fill(); g.strokeStyle = 'rgba(159,208,255,.6)'; g.lineWidth = 2; g.stroke();
  text(text_, x + 22, y + 30, g.font, '#e2eefb', 'left', 'middle'); g.restore();
}
const TAGS = [['tag1', T.s1 + 1.6, T.s2 - 0.1], ['tag2', EV.stamp + 0.5, T.s3 - 0.1], ['tag3', EV.nov30 + 0.4, T.s4 - 0.1], ['tag4', EV.p2 + 0.5, T.s5 - 0.1], ['tag5', EV.off + 0.6, T.end + 1]];
function grain(t) { const R = rng(Math.floor(t * FPS) + 3); g.save(); g.globalAlpha = 0.05; for (let i = 0; i < 900; i++) { g.fillStyle = R() < 0.5 ? '#fff' : '#000'; g.fillRect(R() * W, R() * H, 2, 2); } g.restore();
  const v = g.createRadialGradient(W / 2, H * 0.6, H * 0.3, W / 2, H * 0.6, H * 0.78); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)'); g.fillStyle = v; g.fillRect(0, 0, W, H); }
function frame(t, captions = true) {
  g.setTransform(1, 0, 0, 1, 0, 0); const i = shotAt(t), S = SHOTS[i], lt = t - S.t0(), dur = (i < 4 ? SHOTS[i + 1].t0() : T.end) - S.t0();
  const z = lerp(S.z0, S.z1, ease.io(lt / dur));
  g.save(); g.translate(W / 2, S.sy); g.scale(z, z); g.translate(-S.fx, -S.fy); scene(t); g.restore();
  // keep the caption band readable over the print
  const top = g.createLinearGradient(0, 0, 0, 760); top.addColorStop(0, 'rgba(5,12,24,.94)'); top.addColorStop(0.6, 'rgba(5,12,24,.8)'); top.addColorStop(1, 'rgba(5,12,24,0)'); g.fillStyle = top; g.fillRect(0, 0, W, 760);
  grain(t); CAP.bug(g);
  const tg = (a0, a1) => clamp((t - a0) / 0.3) * clamp((a1 - t) / 0.3); for (const [k, a0, a1] of TAGS) tag(UI[k], tg(a0, a1));
  if (captions) CAP.draw(g, P, t, { busy: BUSY || {} });
  return out;
}
let BUSY = null; if (Q.get('busy') !== '0') BUSY = CAP.measureBusy(g, P, (t) => frame(t, false));
const LOOKS = [{ name: '1-ordered', t: EV.drop + 0.8 }, { name: '2-handed', t: EV.stamp + 0.8 }, { name: '3-waiting', t: lerp(EV.lapse, EV.nov30, 0.55) }, { name: '4-reported', t: EV.p2 + 0.8 }, { name: '5-unread', t: EV.off + 1.0 }];
window.__film = { fps: FPS, frames: Math.round(DUR * FPS), events: { ...T, lang: LANG, ...EV, cueNames, ...CAP.events(P), quiet: [] }, lang: LANG,
  report: { ...CAP.report(g, P, { keep: () => [], busy: BUSY || {} }) },
  looks: LOOKS.map((l) => ({ name: l.name })), look(i) { return frame(LOOKS[i].t).toDataURL('image/png'); },
  frame(i, q = 0.92) { return frame(i / FPS).toDataURL('image/jpeg', q); },
  still(t) { return frame(t).toDataURL('image/png'); } };
window.__ready = true;
