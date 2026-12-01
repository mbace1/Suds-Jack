// NO STANDING (RFH, Helsinki 7 · Lapinlahti, Alapitkä), 2D v1 stills, 30 Nov. Owner, 30 Nov: "Go with D, show stills. Then B".
// Pitch B of plan/films/54-pitches-30-nov.md.
// DEVICE: the pun, taken literally. "Standing" is a legal word; here the people who object are laid flat, one stamp at a
// time, and the permit stays upright. Nordic folk-art peg dolls in snow at blue dusk, no faces.
//   1 · PERMIT   the permit on its stake in a snowy field at dusk; GRANTED stamps onto it
//   2 · OBJECT   33 peg dolls pop up in rows facing it, and a village banner on two poles
//   3 · NONE     a big wooden stamp, NOT EXAMINED, comes down three times; each hit lays a third of the dolls flat
//   4 · WHY      the banner too: NO STANDING, and it tips into the snow
//   5 · STILL    wide: everyone flat, the snow falling, the permit still standing
// Nobody is named or drawn with a face. 1080×1920, 30 fps.

import * as CAP from '../../pipeline/text/captions.js';

const W = 1080, H = 1920, FPS = 30, TAU = Math.PI * 2;
const Q = new URLSearchParams(location.search), LANG = Q.get('lang') || 'en';
const FONT_DIR = Q.get('fonts') || '../../am/' + encodeURIComponent('代码工程') + '/lib/fonts/';
for (const [fam, file] of [['Inter', 'Inter-var.woff'], ['RobotoCondensed', 'RobotoCondensed-var.woff'], ['Anton-400', 'Anton-400.woff']]) {
  const f = new FontFace(fam, `url(${FONT_DIR}${file})`, fam === 'Anton-400' ? {} : { weight: '100 900' }); document.fonts.add(await f.load()); }
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
const ease = { out: (k) => 1 - Math.pow(1 - clamp(k), 3), io: (k) => { k = clamp(k); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; },
  back: (k) => { k = clamp(k); const s = 1.7; return 1 + (s + 1) * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2); },
  bounce: (k) => { k = clamp(k); return k < 0.7 ? Math.pow(k / 0.7, 2) : 1 - Math.sin((k - 0.7) / 0.3 * Math.PI) * 0.08 * (1 - (k - 0.7) / 0.3); } };
const rng = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };

await CAP.loadFonts(FONT_DIR);
const COPY = await CAP.loadCopy('copy.json');
const BEATS = [['s1', 0], ['s2', 4.4], ['s3', 9.0], ['s4', 13.6], ['s5', 18.2], ['end', 22.8]];
const P = CAP.plan(COPY, LANG, BEATS, { snap: 0.25 }), T = P.T, DUR = T.end, UI = P.ui;
const popT = (id) => { const c = P.captions.find((c) => c.id === id); return (c.words.find((w) => w.pop) || c.words[0]).t; };
const EV = { granted: popT('permit'), up: T.s2 + 0.3, upEnd: popT('object'), st0: T.s3 + 0.9, ban: popT('why') - 0.2, glow: popT('still') };
EV.st1 = +(EV.st0 + 0.55).toFixed(3); EV.st2 = +(EV.st1 + 0.55).toFixed(3);
const cueNames = ['granted', 'upEnd', 'st0', 'st1', 'st2', 'ban', 'glow'];

const out = document.createElement('canvas'); out.width = W; out.height = H; document.body.appendChild(out); out.style.width = '100%';
const g = out.getContext('2d');
const C = { snow: '#e3eaf4', snowSh: '#b7c4da', tree: '#17263a', wood: '#e8d3ac', woodDk: '#b8996a', red: '#d8473d', ink: '#2a2420' };
const SCARF = ['#c8402f', '#d9a336', '#3f7a5a', '#3d63a8', '#8a4f8f', '#e07a3c'];
const text = (s, x, y, font, col, align = 'left', base = 'alphabetic') => { g.font = font; g.fillStyle = col; g.textAlign = align; g.textBaseline = base; g.fillText(s, x, y); };

// ------------------------------------------------------------------ the crowd: 33 dolls in four rows, a third per stamp
const DOLLS = []; { const R = rng(11); const rows = [[1235, 0.92, 7], [1345, 1.04, 8], [1468, 1.18, 9], [1600, 1.32, 9]];
  rows.forEach(([y, s, n], r) => { for (let i = 0; i < n; i++) { const x = lerp(170, 910, (i + 0.5) / n) + (R() - 0.5) * 24, third = x < 420 ? 0 : x < 660 ? 1 : 2;
    DOLLS.push({ x, y: y + (R() - 0.5) * 14, s, col: SCARF[Math.floor(R() * SCARF.length)], up: EV.up + (DOLLS.length / 33) * (EV.upEnd - EV.up - 0.3),
      fall: EV['st' + third] + 0.05 + R() * 0.22 + (r === 3 ? 0.06 : 0), dir: R() < 0.5 ? -1 : 1, third }); } }); }
const STAMPX = [295, 540, 785], STAMPY = 1420;

function sky(t) {
  const s = g.createLinearGradient(0, 0, 0, 1080); s.addColorStop(0, '#0d1530'); s.addColorStop(0.55, '#2b3766'); s.addColorStop(0.85, '#7d6f9c'); s.addColorStop(1, '#d7a1a2');
  g.fillStyle = s; g.fillRect(-400, -400, W + 800, 1480);
  // the spruce line on the horizon, and two birches
  const R = rng(5); g.fillStyle = C.tree; g.beginPath(); g.moveTo(-400, 1080);
  for (let x = -400; x <= W + 400; x += 26) { const h = 40 + R() * 90; g.lineTo(x, 1040 - h * 0.2); g.lineTo(x + 13, 1040 - h); g.lineTo(x + 26, 1040 - h * 0.2); }
  g.lineTo(W + 400, 1080); g.closePath(); g.fill();
}
function field() {
  const f = g.createLinearGradient(0, 1020, 0, H); f.addColorStop(0, '#b9c6dc'); f.addColorStop(0.35, C.snow); f.addColorStop(1, '#f2f5fa'); g.fillStyle = f; g.fillRect(-400, 1020, W + 800, H);
  // soft drifts
  const R = rng(9); for (let i = 0; i < 14; i++) { const x = R() * W, y = 1080 + R() * 760, w = 160 + R() * 260; g.fillStyle = 'rgba(160,178,208,.18)'; g.beginPath(); g.ellipse(x, y, w, w * 0.08, 0, 0, TAU); g.fill(); }
}
function permit(t) {
  const x = 540, base = 1120, top = 830, glow = t > EV.glow ? clamp((t - EV.glow) / 0.6) : 0;
  if (glow) { const r = g.createRadialGradient(x, 940, 10, x, 940, 320); r.addColorStop(0, `rgba(255,236,200,${0.35 * glow})`); r.addColorStop(1, 'rgba(255,236,200,0)'); g.fillStyle = r; g.fillRect(x - 340, 600, 680, 680); }
  g.fillStyle = 'rgba(40,50,80,.25)'; g.beginPath(); g.ellipse(x + 10, base + 4, 70, 12, 0, 0, TAU); g.fill();
  g.fillStyle = C.woodDk; g.fillRect(x - 9, top + 120, 18, base - top - 120);
  g.fillStyle = '#7d5d3a'; g.fillRect(x - 130, top - 10, 260, 196); g.fillStyle = '#f8f4e8'; g.fillRect(x - 118, top + 2, 236, 172);
  text(UI.permit, x, top + 52, '400 46px Anton-400', C.ink, 'center'); text(UI.permit2, x, top + 82, '700 16px RobotoCondensed', '#5a5248', 'center');
  g.fillStyle = 'rgba(40,36,32,.3)'; for (let i = 0; i < 3; i++) g.fillRect(x - 92, top + 100 + i * 16, 184 - i * 30, 6);
  if (t > EV.granted) { const k = ease.back((t - EV.granted) / 0.22); g.save(); g.translate(x + 52, top + 146); g.rotate(-0.18); g.scale(lerp(1.8, 1, k), lerp(1.8, 1, k)); g.globalAlpha = clamp(k * 1.5);
    g.strokeStyle = C.red; g.lineWidth = 4; g.strokeRect(-62, -18, 124, 36); text(UI.granted, 0, 2, '800 22px RobotoCondensed', C.red, 'center', 'middle'); g.restore(); }
  // snow on the frame top
  g.fillStyle = '#f4f7fb'; g.beginPath(); g.ellipse(x, top - 10, 134, 9, 0, Math.PI, TAU); g.fill();
}
function doll(d, t) {
  if (t < d.up) return; const k = ease.back((t - d.up) / 0.32), f = t > d.fall ? ease.bounce((t - d.fall) / 0.42) : 0, s = d.s;
  g.save(); g.translate(d.x, d.y);
  // shadow stretches as it falls
  g.fillStyle = 'rgba(70,85,125,.25)'; g.beginPath(); g.ellipse(d.dir * f * 46 * s, 2, (24 + f * 40) * s, 8 * s, 0, 0, TAU); g.fill();
  g.rotate(d.dir * f * 1.48); g.scale(k, k);
  // the peg: a rounded body, a scarf, two painted buttons, a round head with no face
  g.fillStyle = C.wood; g.beginPath(); g.roundRect(-22 * s, -88 * s, 44 * s, 88 * s, [18 * s, 18 * s, 8 * s, 8 * s]); g.fill();
  g.strokeStyle = 'rgba(150,115,70,.35)'; g.lineWidth = 1.5; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-14 * s + i * 12 * s, -80 * s); g.quadraticCurveTo(-10 * s + i * 12 * s, -40 * s, -14 * s + i * 12 * s, -6 * s); g.stroke(); }
  g.fillStyle = d.col; g.fillRect(-23 * s, -86 * s, 46 * s, 14 * s); g.fillRect(6 * s, -78 * s, 10 * s, 26 * s);
  g.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(-14 * s + i * 9 * s, -79 * s, 1.8 * s, 0, TAU); g.fill(); }
  g.fillStyle = '#3a2f27'; g.beginPath(); g.arc(0, -52 * s, 3 * s, 0, TAU); g.arc(0, -36 * s, 3 * s, 0, TAU); g.fill();
  g.fillStyle = C.wood; g.beginPath(); g.arc(0, -108 * s, 22 * s, 0, TAU); g.fill(); g.fillStyle = d.col; g.beginPath(); g.arc(0, -112 * s, 22 * s, Math.PI * 1.05, Math.PI * 1.95); g.fill();
  g.restore();
  // a puff of snow where it lands
  if (t > d.fall + 0.25 && t < d.fall + 1.0) { const p = (t - d.fall - 0.25) / 0.75, R = rng(Math.floor(d.x * 13)); for (let i = 0; i < 10; i++) { const a = R() * Math.PI, r = p * (30 + R() * 40) * s;
    g.fillStyle = `rgba(245,248,252,${0.8 * (1 - p)})`; g.beginPath(); g.arc(d.x + d.dir * 70 * s + Math.cos(a) * r, d.y - Math.sin(a) * r * 0.6, (4 + R() * 5) * s, 0, TAU); g.fill(); } }
}
function banner(t) {
  if (t < EV.upEnd - 0.2) return; const k = ease.back((t - EV.upEnd + 0.2) / 0.35), f = t > EV.ban + 0.35 ? ease.bounce((t - EV.ban - 0.35) / 0.55) : 0;
  const x = 540, y = 1730; g.save(); g.translate(x, y); g.rotate(-f * 1.45 * 0.0); g.scale(k, k);
  // it falls backwards onto the snow: squash it toward the ground
  g.transform(1, 0, 0, 1 - f * 0.88, 0, 0);
  g.fillStyle = 'rgba(70,85,125,.25)'; g.beginPath(); g.ellipse(0, 4, 260, 12, 0, 0, TAU); g.fill();
  g.fillStyle = C.woodDk; g.fillRect(-250, -230, 12, 230); g.fillRect(238, -230, 12, 230);
  g.fillStyle = '#c8402f'; g.fillRect(-244, -226, 488, 92); g.fillStyle = '#f6efe0'; g.fillRect(-236, -218, 472, 76);
  text(UI.banner, 0, -168, '800 40px RobotoCondensed', '#7a2a20', 'center');
  g.restore();
  if (t > EV.ban) { const kk = ease.back((t - EV.ban) / 0.22); g.save(); g.translate(x + 120, y - 120 * (1 - f * 0.88)); g.rotate(-0.15); g.scale(lerp(1.9, 1, kk), lerp(1.9, 1, kk)); g.globalAlpha = clamp(kk * 1.5);
    g.strokeStyle = C.red; g.lineWidth = 5; g.strokeRect(-118, -26, 236, 52); text(UI.nostanding, 0, 2, '800 32px RobotoCondensed', C.red, 'center', 'middle'); g.restore(); }
}
function stamps(t) {
  STAMPX.forEach((sx, i) => { const te = EV['st' + i]; if (t < te - 0.4) return;
    // the imprint stays on the snow
    if (t > te) { g.save(); g.translate(sx, STAMPY + 60); g.scale(0.72, 0.36); g.rotate(-0.08 + i * 0.07); g.globalAlpha = 0.75; g.strokeStyle = C.red; g.lineWidth = 6; g.strokeRect(-150, -38, 300, 76);
      text(UI.stamp, 0, 2, '800 44px RobotoCondensed', C.red, 'center', 'middle'); g.restore(); }
    // the stamp itself: down, a beat, up
    const d = t < te ? ease.io((t - te + 0.4) / 0.4) : 1 - ease.io((t - te - 0.12) / 0.4); if (d <= 0) return;
    const y = lerp(-500, STAMPY - 40, d); g.save(); g.translate(sx, y);
    g.fillStyle = '#5d3e24'; g.beginPath(); g.roundRect(-34, -330, 68, 230, 30); g.fill(); g.fillStyle = '#4a311c'; g.beginPath(); g.ellipse(0, -330, 58, 40, 0, 0, TAU); g.fill();
    g.fillStyle = '#7a5532'; g.fillRect(-170, -100, 340, 70); g.fillStyle = '#3a2a1c'; g.fillRect(-160, -30, 320, 30); g.restore(); });
}
function snowfall(t, a = 1) { const R = rng(3); for (let i = 0; i < 160; i++) { const x = R() * W, sp = 40 + R() * 70, y = (R() * H + t * sp) % H, r = 1.5 + R() * 3;
  g.fillStyle = `rgba(255,255,255,${(0.35 + 0.5 * R()) * a})`; g.beginPath(); g.arc(x + Math.sin(t * 0.9 + i) * 10, y, r, 0, TAU); g.fill(); } }

function scene(t) { sky(t); field(); permit(t); stamps(t);
  [...DOLLS].sort((a, b) => a.y - b.y).forEach((d) => doll(d, t)); banner(t); }
const SHOTS = [
  { t0: () => T.s1, fx: 540, fy: 980, sy: 1160, z0: 1.7, z1: 1.8 },
  { t0: () => T.s2, fx: 540, fy: 1290, sy: 1230, z0: 1.0, z1: 1.04 },
  { t0: () => T.s3, fx: 540, fy: 1320, sy: 1240, z0: 1.0, z1: 1.0 },
  { t0: () => T.s4, fx: 540, fy: 1500, sy: 1470, z0: 1.05, z1: 1.1 },
  { t0: () => T.s5, fx: 540, fy: 1240, sy: 1220, z0: 0.98, z1: 1.12 },
];
const shotAt = (t) => { for (let i = SHOTS.length - 1; i >= 0; i--) if (t >= SHOTS[i].t0()) return i; return 0; };
function tag(text_, a, y = 1700) {
  if (a <= 0 || !text_) return; g.save(); g.globalAlpha = a; g.font = '800 26px Inter'; let w = g.measureText(text_).width; const maxW = 860; if (w > maxW) { g.font = `800 ${Math.floor(26 * maxW / w)}px Inter`; w = g.measureText(text_).width; }
  const x = (W - w - 44) / 2; g.beginPath(); g.roundRect(x, y, w + 44, 56, 8); g.fillStyle = 'rgba(14,20,40,.9)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 2; g.stroke();
  text(text_, x + 22, y + 30, g.font, '#f1f4fa', 'left', 'middle'); g.restore();
}
const TAGS = [['tag1', T.s1 + 1.6, T.s2 - 0.1], ['tag2', EV.upEnd + 0.4, T.s3 - 0.1], ['tag3', EV.st2 + 0.6, T.s4 - 0.1], ['tag4', EV.ban + 0.8, T.s5 - 0.1], ['tag5', EV.glow + 0.6, T.end + 1]];
function grain(t) { const R = rng(Math.floor(t * FPS) + 3); g.save(); g.globalAlpha = 0.05; for (let i = 0; i < 900; i++) { g.fillStyle = R() < 0.5 ? '#fff' : '#000'; g.fillRect(R() * W, R() * H, 2, 2); } g.restore();
  const v = g.createRadialGradient(W / 2, H * 0.6, H * 0.32, W / 2, H * 0.6, H * 0.8); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(10,14,34,.5)'); g.fillStyle = v; g.fillRect(0, 0, W, H); }
function frame(t, captions = true) {
  g.setTransform(1, 0, 0, 1, 0, 0); const i = shotAt(t), S = SHOTS[i], lt = t - S.t0(), dur = (i < 4 ? SHOTS[i + 1].t0() : T.end) - S.t0();
  const z = lerp(S.z0, S.z1, ease.io(lt / dur));
  g.save(); g.translate(W / 2, S.sy); g.scale(z, z); g.translate(-S.fx, -S.fy); scene(t); g.restore();
  snowfall(t);
  const top = g.createLinearGradient(0, 0, 0, 700); top.addColorStop(0, 'rgba(8,12,30,.9)'); top.addColorStop(0.6, 'rgba(8,12,30,.6)'); top.addColorStop(1, 'rgba(8,12,30,0)'); g.fillStyle = top; g.fillRect(0, 0, W, 700);
  grain(t); CAP.bug(g);
  const tg = (a0, a1) => clamp((t - a0) / 0.3) * clamp((a1 - t) / 0.3); for (const [k, a0, a1] of TAGS) tag(UI[k], tg(a0, a1), k === 'tag5' ? 1800 : 1700);
  if (captions) CAP.draw(g, P, t, { busy: BUSY || {} });
  return out;
}
let BUSY = null; if (Q.get('busy') !== '0') BUSY = CAP.measureBusy(g, P, (t) => frame(t, false));
const LOOKS = [{ name: '1-permit', t: EV.granted + 0.8 }, { name: '2-object', t: EV.upEnd + 0.8 }, { name: '3-none', t: EV.st2 + 1.0 }, { name: '4-why', t: EV.ban + 1.2 }, { name: '5-still', t: EV.glow + 1.2 }];
window.__film = { fps: FPS, frames: Math.round(DUR * FPS), events: { ...T, lang: LANG, ...EV, cueNames, ...CAP.events(P), quiet: [], ups: DOLLS.map((d) => +d.up.toFixed(3)), falls: DOLLS.map((d) => +(d.fall + 0.29).toFixed(3)) }, lang: LANG,
  report: { ...CAP.report(g, P, { keep: () => [], busy: BUSY || {} }) },
  looks: LOOKS.map((l) => ({ name: l.name })), look(i) { return frame(LOOKS[i].t).toDataURL('image/png'); },
  frame(i, q = 0.92) { return frame(i / FPS).toDataURL('image/jpeg', q); },
  still(t) { return frame(t).toDataURL('image/png'); } };
window.__ready = true;
