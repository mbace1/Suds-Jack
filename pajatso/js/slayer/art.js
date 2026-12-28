// Everything in the room that is a picture, drawn in code.
import { drawFace, GEO } from '../../../toko/js/face.js';
const BLACK = '"Arial Black", Impact, "Roboto Condensed", sans-serif';
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const face = (g, cx, cy, w, color) => drawFace(g, cx - w / 2, cy - w / 2, w, { color, ink: color });

// A vault under a dungeon: violet stone, two alcoves a side, and on every ledge
// what other people left behind. `lit` is the same wall with only its lamps
// on, laid over it as light.
export function roomCanvas(lit) {
  const [c, g] = mk(2048, 1152), rnd = seeded(5), pillars = [[0, 56], [644, 92], [1330, 92], [1994, 54]];
  g.fillStyle = lit ? '#000' : '#0b0514'; g.fillRect(0, 0, 2048, 1152);
  if (!lit) {
    for (let y = 0, r = 0; y < 1152; y += 64, r++) for (let x = r % 2 ? -72 : 0; x < 2048; x += 144) {
      const v = rnd(), k = 1 - Math.abs(y - 560) / 900; g.fillStyle = `hsl(${268 + v * 16},${34 + v * 14}%,${(7 + v * 5) * k}%)`; g.beginPath(); g.roundRect(x + 3, y + 3, 138, 58, 7); g.fill();
      g.fillStyle = 'rgba(214,170,255,.07)'; g.fillRect(x + 8, y + 4, 128, 3);
      if (v > 0.82) { g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 40, y + 4); g.lineTo(x + 56, y + 26); g.lineTo(x + 48, y + 58); g.stroke(); }
    }
  }
  for (const [x0, x1] of [[70, 640], [1430, 1980]]) {
    const pink = x0 < 900, w = x1 - x0, hue = pink ? 'rgba(255,40,150,' : 'rgba(30,170,255,';
    if (!lit) { g.fillStyle = '#05020b'; g.beginPath(); g.moveTo(x0, 720); g.lineTo(x0, 330); g.quadraticCurveTo(x0, 190, x0 + w / 2, 176); g.quadraticCurveTo(x1, 190, x1, 330); g.lineTo(x1, 720); g.fill(); g.strokeStyle = '#2b1740'; g.lineWidth = 18; g.stroke(); }
    for (const y of [390, 550, 710]) {
      if (lit) { const a = g.createLinearGradient(0, y - 130, 0, y); a.addColorStop(0, 'rgba(0,0,0,0)'); a.addColorStop(1, `${hue}.6)`); g.fillStyle = a; g.fillRect(x0, y - 130, w, 130); g.fillStyle = pink ? '#ff7cc4' : '#8fdcff'; g.fillRect(x0, y, w, 5); }
      else { g.fillStyle = '#33204a'; g.fillRect(x0 - 10, y, w + 20, 16); g.fillStyle = '#150a22'; g.fillRect(x0 - 10, y + 16, w + 20, 8); }
      for (let x = x0 + 30; x < x1 - 34;) {
        const k = rnd();
        if (k < 0.2) { skull(g, x + 18, y - 26, 25, lit ? 'rgba(255,240,225,.5)' : '#2c2430', lit ? '#000' : '#08040c'); x += 58; continue; }
        if (k < 0.32 && x < x1 - 110) {
          g.fillStyle = lit ? 'rgba(255,150,60,.22)' : '#2b1510'; g.beginPath(); g.roundRect(x, y - 44, 84, 44, 4); g.fill(); g.beginPath(); g.roundRect(x, y - 72, 84, 30, [15, 15, 2, 2]); g.fill();
          g.fillStyle = lit ? 'rgba(255,205,80,.75)' : '#4a3210'; for (const q of [0, 38, 76]) g.fillRect(x + q, y - 72, 8, 72); g.fillRect(x, y - 46, 84, 6); g.beginPath(); g.arc(x + 42, y - 40, 9, 0, 7); g.fill(); x += 98; continue;
        }
        const n = 3 + Math.floor(rnd() * 11); for (let i = 0; i < n; i++) { const dx = (rnd() - 0.5) * 5; g.fillStyle = lit ? `rgba(255,${190 + i * 3},70,${0.3 + 0.035 * i})` : `hsl(42,60%,${11 + (i % 2) * 4}%)`; g.beginPath(); g.roundRect(x + dx, y - 8 - i * 8, 34, 7, 3); g.fill(); }
        x += 38 + rnd() * 9;
      }
    }
  }
  if (!lit) {
    for (const [x, w] of pillars) { const p = g.createLinearGradient(x, 0, x + w, 0); p.addColorStop(0, '#0c0616'); p.addColorStop(0.45, '#34204c'); p.addColorStop(1, '#0c0616'); g.fillStyle = p; g.fillRect(x, 0, w, 800); g.fillStyle = '#3d2758'; g.fillRect(x - 12, 126, w + 24, 24); g.fillRect(x - 12, 752, w + 24, 26); }
    g.fillStyle = '#10081a'; g.fillRect(0, 776, 2048, 376); for (let x = 0; x < 2048; x += 170) { g.fillStyle = '#1d1030'; g.fillRect(x + 6, 792, 158, 340); g.fillStyle = 'rgba(214,170,255,.08)'; g.fillRect(x + 6, 792, 158, 5); }
  }
  return c;
}
function skull(g, x, y, r, bone, hole) {
  g.fillStyle = bone; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.beginPath(); g.roundRect(x - r * 0.6, y + r * 0.45, r * 1.2, r * 0.6, 4); g.fill();
  g.fillStyle = hole; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + s * r * 0.4, y + r * 0.1, r * 0.27, r * 0.32, 0, 0, 7); g.fill(); } g.beginPath(); g.moveTo(x, y + r * 0.35); g.lineTo(x - r * 0.12, y + r * 0.6); g.lineTo(x + r * 0.12, y + r * 0.6); g.fill();
}
function seeded(s) { return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

// a neon sign: white-hot core, coloured halo, on nothing (it is added light)
export function neonCanvas(w, h, color, draw) {
  const [c, g] = mk(w, h); g.lineCap = g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const [blur, lw, col, a] of [[46, 13, color, 0.55], [18, 10, color, 0.9], [4, 7, color, 1], [0, 3, '#fff', 0.95]]) { g.shadowColor = color; g.shadowBlur = blur; g.strokeStyle = col; g.lineWidth = lw; g.globalAlpha = a; draw(g, lw); }
  return c;
}
export const SIGNS = {
  slay: () => neonCanvas(512, 224, '#ff2f9a', g => { g.font = `900 150px ${BLACK}`; g.strokeText('SLAY', 256, 118); }),
  sword: () => neonCanvas(640, 192, '#22c8ff', g => {
    g.beginPath(); g.moveTo(214, 74); g.lineTo(540, 74); g.lineTo(596, 96); g.lineTo(540, 118); g.lineTo(214, 118); g.moveTo(236, 96); g.lineTo(520, 96); g.stroke();
    g.beginPath(); g.roundRect(190, 36, 24, 120, 11); g.moveTo(190, 82); g.lineTo(96, 82); g.moveTo(190, 110); g.lineTo(96, 110); g.stroke(); g.beginPath(); g.arc(72, 96, 25, 0, 7); g.stroke();
  }),
  // the thing to be slain: a coin with a skull struck on it
  coin: () => neonCanvas(448, 448, '#ffb020', g => {
    g.beginPath(); g.arc(224, 224, 166, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(178, 306); g.lineTo(178, 276); g.arc(224, 204, 86, 2.25, 0.9); g.lineTo(270, 306); g.closePath(); g.moveTo(208, 306); g.lineTo(208, 282); g.moveTo(240, 306); g.lineTo(240, 282); g.stroke();
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(224 + s * 34, 210, 19, 23, 0, 0, 7); g.stroke(); }
    g.beginPath(); g.moveTo(224, 238); g.lineTo(214, 256); g.lineTo(234, 256); g.closePath(); g.stroke();
  }),
  // the brand's own geometry, drawn thinner for a tube
  toko: () => neonCanvas(384, 384, '#ff2fa8', (g, lw) => drawFace(g, 72, 72, 240, { color: g.strokeStyle, stroke: GEO.stroke * lw / 16 })),
};

export function crownCanvas() {
  const [c, g] = mk(1200, 340);
  const v = g.createLinearGradient(0, 0, 0, 340); v.addColorStop(0, '#3a0440'); v.addColorStop(1, '#12021c'); g.fillStyle = v; g.fillRect(0, 0, 1200, 340);
  for (let i = -20; i < 20; i++) { g.fillStyle = i % 2 ? 'rgba(255,60,190,.14)' : 'rgba(0,0,0,0)'; g.beginPath(); g.moveTo(600, 420); g.lineTo(600 + i * 74, -40); g.lineTo(600 + (i + 1) * 74, -40); g.fill(); }
  g.strokeStyle = '#ffcf4a'; g.lineWidth = 12; g.strokeRect(10, 10, 1180, 320);
  g.font = `900 158px ${BLACK}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.shadowColor = '#ff2f9a'; g.shadowBlur = 46; g.strokeStyle = '#ff2f9a'; g.lineWidth = 26; g.strokeText('COIN SLAYER', 600, 180, 1060);
  g.shadowBlur = 0; const y = g.createLinearGradient(0, 110, 0, 250); y.addColorStop(0, '#fffbe0'); y.addColorStop(0.5, '#ffd83a'); y.addColorStop(1, '#ff8a1a');
  g.fillStyle = y; g.fillText('COIN SLAYER', 600, 180, 1060);
  return c;
}
// a wing of the opened machine: chevrons climbing toward the crown
export function wingCanvas(flip) {
  const [c, g] = mk(192, 1024); g.fillStyle = '#12021c'; g.fillRect(0, 0, 192, 1024);
  for (let i = 0; i < 12; i++) { const y = 80 + i * 78; g.strokeStyle = ['#ff2f9a', '#ff8a1a', '#ffd83a', '#22c8ff'][i % 4]; g.lineWidth = 20; g.lineJoin = 'round'; g.beginPath(); g.moveTo(26, y + 40); g.lineTo(96, y - 10); g.lineTo(166, y + 40); g.stroke(); }
  g.strokeStyle = '#ffcf4a'; g.lineWidth = 10; g.strokeRect(6, 6, 180, 1012);
  return c;
}
export function lipCanvas() {
  const [c, g] = mk(1200, 360); const v = g.createLinearGradient(0, 0, 0, 360); v.addColorStop(0, '#5a0a3a'); v.addColorStop(1, '#14020e'); g.fillStyle = v; g.fillRect(0, 0, 1200, 360);
  for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#ff2f9a' : '#ffcf4a'; g.globalAlpha = 0.85; const x = 60 + i * 90; g.beginPath(); g.moveTo(x - 30, 34); g.lineTo(x + 30, 34); g.lineTo(x, 78); g.fill(); }
  g.globalAlpha = 1; g.font = `900 170px ${BLACK}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = '#2a0016'; g.lineWidth = 26; g.strokeText('AVALANCHE', 600, 215, 1080); g.fillStyle = '#ffe27a'; g.fillText('AVALANCHE', 600, 215, 1080);
  return c;
}
// the coin's face: grey, so every metal is a tint of it; Toko is struck on it
export function coinFace() {
  const [c, g] = mk(256, 256); g.fillStyle = '#b8b8b8'; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = '#fff'; g.lineWidth = 14; g.beginPath(); g.arc(128, 128, 116, 0, 7); g.stroke(); g.strokeStyle = '#6a6a6a'; g.lineWidth = 6; g.beginPath(); g.arc(128, 128, 104, 0, 7); g.stroke();
  face(g, 131, 134, 128, '#5a5a5a'); face(g, 127, 129, 128, '#f6f6f6'); return c;
}
export function tokenFace() {
  const [c, g] = mk(512, 512); g.fillStyle = '#f0027f'; g.fillRect(0, 0, 512, 512); g.strokeStyle = '#fff'; g.lineWidth = 16; g.beginPath(); g.arc(256, 256, 222, 0, 7); g.stroke(); g.lineWidth = 6; g.setLineDash([14, 14]); g.beginPath(); g.arc(256, 256, 198, 0, 7); g.stroke(); face(g, 256, 262, 280, '#fff'); return c;
}
// the other slayers, turning up for the noise: a silhouette with the neon
// catching one side of it, so it is a body in a room and not an outline
export function personCanvas(i) {
  const [c, g] = mk(256, 640), rim = ['#ff2f9a', '#22c8ff', '#ffb020', '#b06aff'][i % 4], left = i < 3 ? 1 : -1;
  const up = i % 3 !== 1, hat = i % 2 === 0, hair = i % 4 === 1, skirt = i % 3 === 0;
  const body = () => {
    g.lineCap = g.lineJoin = 'round';
    g.beginPath(); g.ellipse(128, 186, 32, 39, 0, 0, 7); g.fill(); g.fillRect(114, 214, 28, 30);
    if (hair) { g.beginPath(); g.ellipse(128, 178, 42, 48, 0, Math.PI, 0); g.lineTo(172, 236); g.lineTo(84, 236); g.fill(); }
    if (hat) { g.beginPath(); g.arc(128, 172, 40, Math.PI, 0); g.lineTo(168, 196); g.lineTo(88, 196); g.fill(); for (const q of [-1, 1]) { g.beginPath(); g.moveTo(128 + q * 34, 158); g.quadraticCurveTo(128 + q * 74, 152, 128 + q * 66, 100); g.quadraticCurveTo(128 + q * 54, 134, 128 + q * 28, 140); g.fill(); } }
    g.beginPath(); g.moveTo(74, 262); g.quadraticCurveTo(100, 236, 128, 238); g.quadraticCurveTo(156, 236, 182, 262); g.lineTo(172, 400);
    if (skirt) { g.lineTo(196, 500); g.lineTo(60, 500); } else { g.lineTo(178, 440); g.lineTo(78, 440); } g.lineTo(84, 400); g.closePath(); g.fill();
    for (const s of [-1, 1]) { g.lineWidth = 32; g.beginPath(); g.moveTo(128 + s * 22, 430); g.lineTo(128 + s * 28, 640); g.stroke(); }
    for (const s of [-1, 1]) { const x = 128 + s * 44, lift = up || s === (i % 2 ? 1 : -1); g.lineWidth = 25; g.beginPath(); g.moveTo(x, 266); if (lift) { g.lineTo(x + s * 38, 214); g.lineTo(x + s * 28, 122); } else { g.lineTo(x + s * 24, 340); g.lineTo(x + s * 4, 396); } g.stroke(); }
  };
  for (const [col, dx, blur] of [[rim, left * 6, 18], ['#ffffff', left * 3.4, 0], ['#0a0412', 0, 0]]) { g.save(); g.translate(dx, -Math.abs(dx) * 0.5); g.fillStyle = g.strokeStyle = col; g.shadowColor = col; g.shadowBlur = blur; g.globalAlpha = col === '#ffffff' ? 0.75 : 1; body(); g.restore(); }
  // what is held up: a blade, or a coin somebody has already won
  if (up) {
    g.save(); g.translate(194, 116); g.rotate(0.16); g.lineJoin = 'round';
    if (i % 2) { g.shadowColor = '#ffb020'; g.shadowBlur = 20; g.fillStyle = '#ffc52e'; g.beginPath(); g.arc(0, -24, 27, 0, 7); g.fill(); g.shadowBlur = 0; g.strokeStyle = '#fff0b0'; g.lineWidth = 4; g.beginPath(); g.arc(0, -24, 19, 0, 7); g.stroke(); }
    else { g.shadowColor = rim; g.shadowBlur = 18; g.fillStyle = '#f2f6ff'; g.beginPath(); g.moveTo(-7, -14); g.lineTo(-7, -92); g.lineTo(0, -110); g.lineTo(7, -92); g.lineTo(7, -14); g.fill(); g.shadowBlur = 0; g.fillStyle = '#ffc52e'; g.fillRect(-22, -16, 44, 8); g.fillRect(-4, -10, 8, 26); }
    g.restore();
  }
  return c;
}
// the opened face: the same paint with every red turned violet, and stars
export function nightFace(c, hue = 278) {
  const g = c.getContext('2d'); g.save(); g.globalCompositeOperation = 'hue'; g.fillStyle = `hsl(${hue},100%,50%)`; g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'lighter'; const r = seeded(3), u = c.width / 62;
  for (let i = 0; i < 90; i++) { const x = r() * c.width, y = r() * 25 * u, q = (0.1 + r() * 0.3) * u; g.fillStyle = `hsla(${200 + r() * 140},100%,75%,${0.3 + r() * 0.6})`; g.beginPath(); g.moveTo(x, y - q * 2); g.lineTo(x + q * 0.4, y - q * 0.4); g.lineTo(x + q * 2, y); g.lineTo(x + q * 0.4, y + q * 0.4); g.lineTo(x, y + q * 2); g.lineTo(x - q * 0.4, y + q * 0.4); g.lineTo(x - q * 2, y); g.lineTo(x - q * 0.4, y - q * 0.4); g.fill(); }
  g.restore();
}
// where the pot stood: thirteen columns of light dancing to the band, and what
// has been won so far, big enough to read across a room
export function makeWall() { const [c, g] = mk(570, 290); return { c, g, v: new Array(13).fill(0) }; }
export function drawWall({ g, v }, o) {
  g.fillStyle = '#0a0314'; g.fillRect(0, 0, 570, 290);
  for (let k = 0; k < 13; k++) {
    const want = 0.25 + 0.55 * o.beat * (0.5 + 0.5 * Math.sin(k * 1.7 + Math.floor(o.time * 4.2) * 2.3)) + 0.2 * Math.sin(o.time * 5 + k); v[k] += (want - v[k]) * 0.4;
    const x = k * 570 / 13; for (let r = 0; r < 12; r++) { const on = r / 12 < v[k]; g.fillStyle = `hsla(${(o.hue + k * 9 + r * 6) % 360},100%,${on ? 56 : 20}%,${on ? 0.8 : 0.35})`; g.fillRect(x + 4, 282 - r * 23.4, 570 / 13 - 8, 17); }
  }
  if (!o.text) return;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const s = 150 + 26 * o.kick; g.font = `900 ${s}px ${BLACK}`; g.lineWidth = 30; g.strokeStyle = '#0a0314'; g.strokeText(o.text, 285, 150, 540); g.fillStyle = o.kick > 0.5 ? '#fff' : '#ffe14a'; g.fillText(o.text, 285, 150, 540);
}
export function dotsCanvas() { const [c, g] = mk(1024, 512), r = seeded(9); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 512); for (let i = 0; i < 90; i++) { g.fillStyle = ['#ff8ad0', '#8fe4ff', '#ffe08a', '#ffffff'][i % 4]; g.globalAlpha = 0.35 + r() * 0.5; g.beginPath(); g.ellipse(r() * 1024, r() * 512, 6 + r() * 6, 8 + r() * 8, r() * 3, 0, 7); g.fill(); } return c; }
export function raysCanvas() { const [c, g] = mk(1024, 1024); g.translate(512, 512); for (let i = 0; i < 24; i++) { g.rotate(Math.PI / 12); const w = g.createRadialGradient(0, 0, 60, 0, 0, 512); w.addColorStop(0, 'rgba(255,255,255,.85)'); w.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = w; g.beginPath(); g.moveTo(0, 0); g.lineTo(512, -34); g.lineTo(512, 34); g.fill(); } return c; }
export function softCanvas() { const [c, g] = mk(128, 128), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, '#fff'); r.addColorStop(0.4, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return c; }

// the screen in the middle of the opened machine
export const LADDER = ['#3a86ff', '#28e07a', '#ff3048', '#ffc52e', 'rainbow'];
export const ladder = (n, time) => { const c = LADDER[Math.max(0, Math.min(4, n))]; return c === 'rainbow' ? `hsl(${Math.round(200 + 215 * (0.5 - 0.5 * Math.cos(time * 1.9))) % 360},100%,62%)` : c; };
export function makeLcd() { const [c, g] = mk(480, 256); return { c, g }; }
export function drawLcd({ g }, o) {
  const W = 480, H = 256, lv = Math.floor((o.mult - 1) * 4 / 7 + 0.001), col = ladder(lv, o.time);
  g.fillStyle = '#080212'; g.fillRect(0, 0, W, H);
  g.save(); g.translate(W / 2, H / 2 + 8); g.rotate(o.time * 0.5); for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.fillStyle = i % 2 ? col : 'transparent'; g.globalAlpha = 0.22 + 0.3 * o.pulse; g.beginPath(); g.moveTo(0, 0); g.lineTo(340, -88); g.lineTo(340, 88); g.fill(); } g.restore();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  if (o.pulse > 0.45 || o.mult === 1) { const s = 150 + 50 * o.pulse; face(g, o.mult === 1 ? W / 2 : 92, H / 2, o.mult === 1 ? s : 120, '#fff'); }
  if (o.mult > 1) { g.font = `900 ${Math.round(176 + 34 * o.pulse)}px ${BLACK}`; g.lineWidth = 24; g.strokeStyle = '#000'; const x = W / 2 + (o.pulse > 0.45 ? 56 : 0); g.strokeText(`×${o.mult}`, x, H / 2); g.fillStyle = o.pulse > 0.6 ? '#fff' : col; g.fillText(`×${o.mult}`, x, H / 2); }
  if (o.left > 0) { g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(16, H - 24, W - 32, 12); g.fillStyle = o.left < 0.25 && Math.floor(o.time * 6) % 2 ? '#fff' : col; g.fillRect(16, H - 24, (W - 32) * o.left, 12); }
}

// The old machine is painted by classic/art.js, which belongs to another game.
// Its words are swapped while it paints, so that file stays as it is.
const WORDS = { PAJATSO: 'COIN SLAYER', '★  1 MARKKA  ★': '★  INSERT COIN  ★', POTTI: 'JACKPOT', '1:00': '1', '1:50': '1½', '7:00': '7', '1mk': '1 IN', VAIHTOKONE: 'NO CHANGE', 'RAHA KAHDEKSI': 'GIVEN', 'MYNTVÄXLARE': 'NO MERCY', 'TVÅ MYNT': 'SHOWN', '2×50p': '×100' };
export function reworded(paint) {
  const p = CanvasRenderingContext2D.prototype, was = [p.fillText, p.strokeText];
  const swap = f => function (text, x, y, max) { const to = WORDS[text]; if (!to) return f.call(this, text, x, y, ...(max ? [max] : [])); return f.call(this, to, x, y, Math.max(this.measureText(text).width * (text === 'PAJATSO' && this.canvas.width > 600 ? 1.42 : 1.15), this.canvas.width < 200 ? 100 : 0)); };
  p.fillText = swap(was[0]); p.strokeText = swap(was[1]);
  try { return paint(); } finally { [p.fillText, p.strokeText] = was; }
}

// ── the pachinko boards (boards.js) ── each one's paint: a night of its own
// hue, a picture that says what the board is, and every pocket labelled
const BOARD_ART = {
  ribs: [18, (g, u, X, Y) => { g.lineWidth = 2.1 * u; for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const y = 58 - i * 4.6, w = 20 - i * 1.6; g.beginPath(); g.moveTo(X(1.5), Y(y)); g.bezierCurveTo(X(1.5 + s * w * 0.7), Y(y + 6), X(1.5 + s * w * 1.25), Y(y + 1), X(1.5 + s * w * 0.95), Y(y - 7)); g.stroke(); } g.lineWidth = 3 * u; g.beginPath(); g.moveTo(X(1.5), Y(62)); g.lineTo(X(1.5), Y(31)); g.stroke(); }],
  well: [196, (g, u, X, Y) => { for (let i = 0; i < 8; i++) { g.lineWidth = (0.5 + i * 0.16) * u; g.beginPath(); g.ellipse(X(6), Y(40 + i * 1.7), (4 + i * 4) * u, (1.8 + i * 1.7) * u, 0, 0, 7); g.stroke(); } }],
  cart: [350, (g, u, X, Y) => { g.lineWidth = 1.1 * u; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(X(-24), Y(38), (14 + i * 6) * u, -Math.PI / 2, 0); g.stroke(); } }],
  hoard: [300, (g, u, X, Y) => { const r = seeded(21); g.lineWidth = 0.3 * u; for (let i = 0; i < 150; i++) { const x = -26 + r() * 55, d = Math.abs(x - 1.5) / 28, y = 31 + r() * 22 * (0.35 + d); g.beginPath(); g.ellipse(X(x), Y(y), 1.9 * u, 0.75 * u, (r() - 0.5) * 0.7, 0, 7); g.fill(); g.stroke(); } }],
};
const WORTH = { one: '1', half: '2', x3: '3', potti: '20' };
export function paintBoard(c, L, u) {
  const g = c.getContext('2d'), X = x => (x + 31) * u, Y = y => (82 - y) * u, [hue, picture] = BOARD_ART[L.board]; g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  const v = g.createLinearGradient(0, 0, 0, Y(30)); v.addColorStop(0, `hsl(${hue},75%,13%)`); v.addColorStop(0.55, `hsl(${hue + 14},80%,30%)`); v.addColorStop(1, `hsl(${hue},80%,17%)`); g.fillStyle = v; g.fillRect(0, 0, c.width, c.height);
  const cx = X(1.5), cy = Y(50); for (let i = 0; i < 24; i++) { g.fillStyle = i % 2 ? `hsla(${hue + 30},100%,65%,.07)` : 'rgba(0,0,0,.09)'; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, 60 * u, i * P / 12, (i + 1) * P / 12); g.fill(); }
  const r = seeded(3); for (let i = 0; i < 70; i++) { g.fillStyle = `hsla(${hue + r() * 90},100%,80%,${0.2 + r() * 0.5})`; g.beginPath(); g.arc(r() * c.width, r() * 34 * u, (0.06 + r() * 0.16) * u, 0, 7); g.fill(); }
  g.lineCap = 'round'; g.strokeStyle = `hsla(${hue + 25},90%,72%,.2)`; g.fillStyle = `hsla(${hue + 25},80%,30%,.55)`; picture(g, u, X, Y);
  // the lane, and the gold line that follows the rail
  g.lineCap = 'butt'; g.strokeStyle = `hsl(${hue},70%,7%)`; g.lineWidth = 3 * u; g.beginPath(); g.arc(X(0), Y(50), 28.5 * u, P, 2 * P); g.stroke(); g.fillStyle = `hsl(${hue},70%,7%)`; g.fillRect(X(-30), Y(50), 3 * u, 46 * u);
  g.strokeStyle = 'rgba(255,214,90,.85)'; g.lineWidth = 0.22 * u; g.beginPath(); g.arc(X(0), Y(50), 26.3 * u, P * 1.03, P * 1.97); g.stroke();
  // the housing of the screen
  const [hx, hy] = L.screen; g.fillStyle = '#0d0418'; g.beginPath(); for (const s of L.segs) if (s.kind === 'frame') g.lineTo(X(s.ax), Y(s.ay)); g.closePath(); g.fill(); g.strokeStyle = '#ffcf4a'; g.lineWidth = 0.4 * u; g.stroke();
  const sign = (x, y, text, w, bg, ink, size) => { g.fillStyle = bg; g.beginPath(); g.roundRect(X(x) - w * u / 2, Y(y) - size * 0.72 * u, w * u, size * 1.44 * u, 0.4 * u); g.fill(); g.strokeStyle = ink; g.lineWidth = 0.14 * u; g.stroke(); g.fillStyle = ink; g.font = `900 ${size * u}px ${BLACK}`; g.fillText(text, X(x), Y(y) + 0.05 * u, w * u * 0.88); };
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (L.ride) { const y = L.byId.start.y - 3.5; g.strokeStyle = '#0a0410'; g.lineWidth = 1.3 * u; g.beginPath(); g.moveTo(X(L.ride.x0 - 3), Y(y)); g.lineTo(X(L.ride.x1 + 3), Y(y)); g.stroke(); g.strokeStyle = '#ffcf4a'; g.lineWidth = 0.22 * u; for (const d of [-0.6, 0.6]) { g.beginPath(); g.moveTo(X(L.ride.x0 - 3), Y(y + d)); g.lineTo(X(L.ride.x1 + 3), Y(y + d)); g.stroke(); } }
  for (const p of L.pockets) {
    if (p.pot != null || p.pay === 'attacker' || p.ride) continue; const gold = p.pay === 'potti', st = p.pay === 'start';
    g.fillStyle = gold ? '#7a0030' : st ? '#04301c' : '#0b0412'; g.fillRect(X(p.x - p.w / 2), Y(p.y), p.w * u, p.depth * u);
    if (gold) { const q = g.createRadialGradient(X(p.x), Y(p.y - 1), 0, X(p.x), Y(p.y - 1), 5 * u); q.addColorStop(0, 'rgba(255,214,60,.75)'); q.addColorStop(1, 'rgba(255,180,40,0)'); g.fillStyle = q; g.fillRect(X(p.x - 5), Y(p.y + 4), 10 * u, 10 * u); }
    if (st) sign(p.x, p.y - p.depth - 1.2, 'START', 5.6, '#063a22', '#7dffb4', 1.3); else sign(p.x, p.y - p.depth - 1.2, WORTH[p.pay], gold ? 3.8 : 2.7, gold ? '#ffd23f' : '#1a0826', gold ? '#7a0030' : '#ffe08a', gold ? 1.7 : 1.4);
  }
  const a = L.byId.attacker; if (a) { const x0 = X(a.x - a.w / 2), w = a.w * u, y0 = Y(a.y - 2.3), h = 1.7 * u; g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip(); g.fillStyle = '#2a0014'; g.fillRect(x0, y0, w, h); g.fillStyle = '#ffcf4a'; for (let x = x0 - h; x < x0 + w; x += 1.8 * u) { g.beginPath(); g.moveTo(x, y0 + h); g.lineTo(x + 0.9 * u, y0 + h); g.lineTo(x + 0.9 * u + h, y0); g.lineTo(x + h, y0); g.fill(); } g.restore(); sign(a.x, a.y - 3.15, 'FLAP  3', Math.min(7.4, a.w - 0.6), '#7a0030', '#ffe9a0', 1.2); }
  g.restore();
}
export function cartCanvas() { const [c, g] = mk(384, 128); g.fillStyle = '#063a22'; g.beginPath(); g.roundRect(6, 6, 372, 116, 26); g.fill(); g.strokeStyle = '#7dffb4'; g.lineWidth = 9; g.stroke(); g.fillStyle = '#c8ffdf'; g.font = `900 84px ${BLACK}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('START', 192, 70, 330); return c; }

// ── the run of vaults ──
// a painted thing dyed another colour, in place: every stroke of it stays.
// Each step is a blend and what to lay over it
export function dye(c, steps) { const g = c.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); for (const [how, color] of steps) { g.globalCompositeOperation = how; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height); } g.restore(); return c; }
export function copyOf(src) { const [c, g] = mk(src.width, src.height); g.drawImage(src, 0, 0); return c; }
// Toko's wheel, clockwise from the top
const SLICE = { 1.5: ['#22308a', '#9fd8ff'], 2: ['#c01070', '#ffffff'], 3: ['#e8860a', '#2a0a00'], 5: ['#ffd83a', '#7a0030'], skull: ['#120418', '#cbb79a'] };
export function makeWheel() { const [c, g] = mk(1024, 1024); return { c, g }; }
export function drawWheel({ g }, S, { hot = -1, on = false } = {}) {
  const sum = S.reduce((a, s) => a + s.w, 0); let f = 0; g.clearRect(0, 0, 1024, 1024); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  S.forEach((s, i) => {
    const a0 = f / sum * Math.PI * 2 - Math.PI / 2, a1 = (f + s.w) / sum * Math.PI * 2 - Math.PI / 2, [bg, ink] = SLICE[s.k === 'skull' ? 'skull' : s.n], dim = hot >= 0 && i !== hot; f += s.w;
    g.fillStyle = i === hot && on ? '#fff' : bg; g.beginPath(); g.moveTo(512, 512); g.arc(512, 512, 512, a0, a1); g.fill();
    if (dim) { g.fillStyle = 'rgba(8,2,16,.62)'; g.fill(); } g.strokeStyle = '#ffcf4a'; g.lineWidth = 7; g.stroke();
    g.save(); g.globalAlpha = dim ? 0.45 : 1; g.translate(512, 512); g.rotate((a0 + a1) / 2 + Math.PI / 2);
    const wide = Math.min(1, s.w / 0.8);
    if (s.k === 'skull') { skull(g, 0, -412, 46, ink, bg); if (s.n > 1) { g.font = `900 64px ${BLACK}`; g.fillStyle = '#ffd83a'; g.fillText(`×${s.n}`, 0, -316, 120); } }
    else { g.font = `900 ${Math.round(92 * wide + 14)}px ${BLACK}`; g.fillStyle = i === hot && on ? '#c01070' : ink; g.fillText(`×${s.n}`, 0, -404, 168 * wide + 10); }
    g.restore();
  });
}
// the door's face: plates, rivets, and the skull everything here is paid to
export function doorCanvas() {
  const [c, g] = mk(1024, 1024); g.fillStyle = '#5c5674'; g.fillRect(0, 0, 1024, 1024); g.translate(512, 512);
  for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * Math.PI / 4); g.fillStyle = i % 2 ? '#4a4562' : '#6d6688'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 500, -Math.PI / 8, Math.PI / 8); g.fill(); g.strokeStyle = '#1a1428'; g.lineWidth = 12; g.stroke(); for (const d of [330, 455]) for (const q of [-0.26, 0.26]) { g.fillStyle = '#2a2238'; g.beginPath(); g.arc(Math.cos(q) * d, Math.sin(q) * d, 15, 0, 7); g.fill(); g.fillStyle = '#b6aed0'; g.beginPath(); g.arc(Math.cos(q) * d - 3, Math.sin(q) * d - 4, 9, 0, 7); g.fill(); } g.restore(); }
  g.strokeStyle = '#1a1428'; g.lineWidth = 20; for (const d of [280, 492]) { g.beginPath(); g.arc(0, 0, d, 0, 7); g.stroke(); } g.fillStyle = '#2c2440'; g.beginPath(); g.arc(0, 0, 270, 0, 7); g.fill();
  skull(g, 0, -30, 205, '#8f86a8', '#120a1e'); const r = seeded(11); g.lineCap = 'round'; for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(${r() < 0.5 ? '0,0,0' : '230,220,255'},${0.08 + r() * 0.14})`; g.lineWidth = 2 + r() * 4; const x = (r() - 0.5) * 900, y = (r() - 0.5) * 900; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 130, y + (r() - 0.5) * 50); g.stroke(); }
  return c;
}
// what is behind it: arch after arch, and a light at the end
export function passageCanvas() {
  const [c, g] = mk(512, 512); g.fillStyle = '#0a0412'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 7; i++) { const s = 0.78 ** i, L = 10 + i * 12; g.fillStyle = `hsl(280,30%,${L * 0.7}%)`; g.beginPath(); g.arc(256, 256 + 8 * i, 250 * s, 0, 7); g.fill(); g.fillStyle = `hsl(285,35%,${L}%)`; g.beginPath(); g.arc(256, 256 + 8 * i, 226 * s, 0, 7); g.fill(); }
  const w = g.createRadialGradient(256, 308, 6, 256, 308, 190); w.addColorStop(0, '#fff'); w.addColorStop(0.3, 'rgba(255,250,235,.85)'); w.addColorStop(1, 'rgba(255,240,220,0)'); g.fillStyle = w; g.fillRect(0, 0, 512, 512); return c;
}
export function makePrice() { const [c, g] = mk(960, 330); return { c, g }; }
export function drawPrice({ g }, head, price, paid) {
  g.fillStyle = '#0a0312'; g.fillRect(0, 0, 960, 330); g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = paid ? '#40ff90' : '#ff3048'; g.shadowBlur = 26;
  g.fillStyle = paid ? '#c8ffdc' : '#ff8a94'; g.font = `900 ${paid ? 210 : 70}px ${BLACK}`; g.fillText(head, 480, paid ? 172 : 64, 900); if (!paid) { g.fillStyle = '#ffe9c0'; g.font = `900 190px ${BLACK}`; g.fillText(price, 480, 208, 900); } g.shadowBlur = 0;
}
// a relic's picture for its card: the same neon as the signs
const P = Math.PI, ICON = {
  fuse: ['#ff8a1a', g => { g.beginPath(); g.arc(120, 156, 62, 0, 7); g.moveTo(150, 100); g.quadraticCurveTo(164, 52, 206, 62); g.stroke(); for (let i = 0; i < 5; i++) { const a = i * 1.25; g.beginPath(); g.moveTo(212 + Math.cos(a) * 12, 62 + Math.sin(a) * 12); g.lineTo(212 + Math.cos(a) * 28, 62 + Math.sin(a) * 28); g.stroke(); } }],
  hot: ['#ff3048', g => { g.beginPath(); g.moveTo(128, 34); g.bezierCurveTo(210, 112, 208, 222, 128, 222); g.bezierCurveTo(48, 222, 52, 140, 92, 106); g.bezierCurveTo(98, 140, 122, 128, 128, 34); g.stroke(); g.font = `900 66px ${BLACK}`; g.strokeText('3', 130, 172); }],
  high: ['#22c8ff', g => { for (const y of [70, 128, 186]) { g.beginPath(); g.moveTo(66, y + 26); g.lineTo(128, y - 26); g.lineTo(190, y + 26); g.stroke(); } }],
  jaw: ['#ffb020', g => { g.beginPath(); g.moveTo(40, 84); g.quadraticCurveTo(128, 30, 216, 84); g.moveTo(40, 172); g.quadraticCurveTo(128, 236, 216, 172); g.stroke(); g.beginPath(); for (let i = 0; i < 4; i++) { g.moveTo(52 + i * 42, 82); g.lineTo(70 + i * 42, 116); g.lineTo(88 + i * 42, 82); g.moveTo(52 + i * 42, 174); g.lineTo(70 + i * 42, 142); g.lineTo(88 + i * 42, 174); } g.stroke(); }],
  barrel: ['#b06aff', g => { for (const y of [72, 134]) { g.beginPath(); g.roundRect(40, y, 134, 46, 8); g.stroke(); g.beginPath(); g.arc(212, y + 23, 14, 0, 7); g.stroke(); } }],
  fist: ['#ff2f9a', g => { g.beginPath(); g.roundRect(64, 92, 128, 92, 22); g.stroke(); for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(64 + i * 32, 92); g.lineTo(64 + i * 32, 138); g.stroke(); } for (const a of [-2.2, -1.57, -0.94]) { g.beginPath(); g.moveTo(128 + Math.cos(a) * 78, 128 + Math.sin(a) * 58); g.lineTo(128 + Math.cos(a) * 112, 128 + Math.sin(a) * 92); g.stroke(); } g.beginPath(); g.moveTo(92, 184); g.lineTo(92, 222); g.lineTo(164, 222); g.lineTo(164, 184); g.stroke(); }],
  tooth: ['#f0e6ff', g => { g.beginPath(); g.moveTo(66, 74); g.quadraticCurveTo(96, 34, 128, 62); g.quadraticCurveTo(160, 34, 190, 74); g.quadraticCurveTo(200, 120, 168, 218); g.quadraticCurveTo(152, 222, 146, 160); g.quadraticCurveTo(128, 132, 110, 160); g.quadraticCurveTo(104, 222, 88, 218); g.quadraticCurveTo(56, 120, 66, 74); g.stroke(); }],
  vein: ['#ffd83a', g => { for (const [x, y] of [[128, 78], [84, 150], [172, 150]]) { g.beginPath(); g.moveTo(x - 24, y - 24); g.lineTo(x + 24, y - 24); g.lineTo(x + 40, y + 28); g.lineTo(x - 40, y + 28); g.closePath(); g.stroke(); } }],
  rain: ['#28e07a', g => { for (const [x, y, r] of [[80, 70, 24], [172, 86, 28], [112, 148, 28], [186, 184, 22], [62, 200, 18]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.moveTo(x, y - r - 12); g.lineTo(x, y - r - 28); g.stroke(); } }],
  magnet: ['#ff2f9a', g => { g.beginPath(); g.arc(128, 136, 84, 0, 7); g.moveTo(128, 136); g.lineTo(82, 66); g.moveTo(128, 136); g.lineTo(174, 66); g.moveTo(110, 26); g.lineTo(146, 26); g.lineTo(128, 58); g.closePath(); g.stroke(); g.font = `900 44px ${BLACK}`; g.strokeText('5', 128, 92); }],
  charm: ['#ff8ad0', g => { g.beginPath(); g.moveTo(92, 206); g.lineTo(92, 180); g.arc(128, 120, 70, 2.25, 0.9); g.lineTo(164, 206); g.closePath(); g.stroke(); for (const s of [-1, 1]) { g.beginPath(); g.arc(128 + s * 28, 122, 14, P, 0); g.stroke(); } g.beginPath(); g.arc(128, 150, 20, 0.3, P - 0.3); g.stroke(); }],
  key: ['#22c8ff', g => { g.beginPath(); g.arc(84, 84, 38, 0, 7); g.moveTo(112, 112); g.lineTo(158, 150); g.lineTo(166, 214); g.moveTo(162, 184); g.lineTo(196, 178); g.moveTo(166, 210); g.lineTo(204, 204); g.stroke(); }],
};
export const relicIcon = id => neonCanvas(256, 256, ICON[id][0], (g, lw) => { g.lineWidth = lw * 0.9; ICON[id][1](g); });
