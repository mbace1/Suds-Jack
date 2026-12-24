// VALOMERKKI's paint: the bar after closing. Four walls round one lamp each,
// the charms on the shelf, the tags under the stacks. All canvas, no images.
// Light is PAINTED into every wall (a pool that falls to near-black), so the
// room is dark everywhere the lamp is not and no station needs its own rig.

import { drawBadge } from '../../../toko/js/face.js';   // the brand's own mark, from the site's toko/

const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const rnd = seed => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
export const WALL = { w: 170, h: 150, px: 8 };      // world units, and pixels per unit
const F = "'Arial Black', Impact, sans-serif";

// a wall in local units: x right, y UP, the station's middle at 0,0
function wall(seed, base, paint) {
  const [c, g] = mk(WALL.w * WALL.px, WALL.h * WALL.px), r = rnd(seed);
  g.fillStyle = base; g.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,220,170'},${0.015 + r() * 0.03})`; g.fillRect(r() * c.width, r() * c.height, 8 + r() * 60, 3 + r() * 14); }
  g.save(); g.scale(WALL.px, WALL.px); g.translate(WALL.w / 2, WALL.h / 2);
  const U = { g, r,
    box(x, y, w, h, col) { g.fillStyle = col; g.fillRect(x, -y - h, w, h); },
    text(s, x, y, size, col, align = 'center', font = F) { g.fillStyle = col; g.font = `${size}px ${font}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, -y); },
    wood(x, y, w, h, col = '#5a3418') { U.box(x, y, w, h, col); for (let i = 0; i < h * 2; i++) U.box(x, y + r() * h, w, 0.12 + r() * 0.2, `rgba(0,0,0,${0.1 + r() * 0.2})`); U.box(x, y + h - 0.5, w, 0.5, 'rgba(255,210,150,.28)'); },
  };
  paint(U);
  // the lamp: a warm pool, then everything past it falls away
  const pool = g.createRadialGradient(0, -8, 8, 0, -2, 82);
  pool.addColorStop(0, 'rgba(255,196,110,.20)'); pool.addColorStop(0.4, 'rgba(60,20,6,.10)'); pool.addColorStop(0.75, 'rgba(8,3,2,.72)'); pool.addColorStop(1, 'rgba(6,2,2,.97)');
  g.fillStyle = pool; g.fillRect(-WALL.w / 2, -WALL.h / 2, WALL.w, WALL.h);
  g.restore();
  return c;
}
function bottle(U, x, y, h, col) {
  const { g } = U, w = h * 0.26;
  g.fillStyle = col; g.beginPath();
  g.moveTo(x - w / 2, -y); g.lineTo(x - w / 2, -y - h * 0.58); g.quadraticCurveTo(x - w * 0.18, -y - h * 0.68, x - w * 0.18, -y - h); g.lineTo(x + w * 0.18, -y - h);
  g.quadraticCurveTo(x + w * 0.18, -y - h * 0.68, x + w / 2, -y - h * 0.58); g.lineTo(x + w / 2, -y); g.fill();
  U.box(x - w * 0.36, y + h * 0.08, w * 0.12, h * 0.42, 'rgba(255,240,200,.4)');
  U.box(x - w / 2, y + h * 0.18, w, h * 0.22, 'rgba(240,225,190,.75)');
}

// THE TILL: back bar, bottles, the counter it stands on
export const tillWall = () => wall(11, '#4a2010', U => {
  U.box(-40, -6, 80, 62, '#1c0d08'); U.box(-38, -4, 76, 58, '#2c140b');
  const cols = ['#7a3a10', '#2f5a34', '#8a6a1c', '#54202a', '#345064', '#9a8a60'];
  for (const y of [36, 20]) { U.wood(-38, y - 1.6, 76, 1.6); for (let x = -35; x < 37; x += 5.2 + U.r() * 1.5) bottle(U, x, y, 9 + U.r() * 4, cols[Math.floor(U.r() * 6)]); }
  U.text('VALOMERKKI', 0, 51, 5.2, '#ffcf60'); U.text('LAST CALL', 0, 47, 2.2, '#e8b070');
  U.wood(-85, -75, 170, 45, '#4c2a13'); U.wood(-85, -32, 170, 5, '#8a5a2c');
});
// THE SHELF: charms upstairs, yours on the hooks under them
export const shelfWall = () => wall(23, '#3d2a1c', U => {
  U.box(-37, -30, 74, 80, '#1a0f09'); U.box(-35, -28, 70, 76, '#33200f');
  U.wood(-37, 5, 74, 3.2, '#8a5a2c'); U.wood(-37, -24, 74, 3.2, '#6d4420');
  U.wood(-37, 48, 74, 4, '#8a5a2c');
  U.box(-20, 37, 40, 8, '#efe2c0'); U.box(-19.4, 37.6, 38.8, 6.8, '#1d3b2a'); U.text('LUCK, SECOND HAND', 0, 41, 2.7, '#f6e6b0');
  U.text('YOURS', 0, -1.2, 2.6, '#d8a860');
  U.wood(-85, -75, 170, 40, '#4c2a13');
});
// THE DOOR: steel, a chain across it, the phone beside it
export const doorWall = () => wall(37, '#35302b', U => {
  for (let y = -70; y < 72; y += 7) for (let x = -84 + ((y / 7) & 1 ? 0 : 6); x < 84; x += 12) { U.box(x, y, 11.5, 6.5, `rgba(${120 + U.r() * 40},${80 + U.r() * 20},60,.28)`); }
  U.box(-27, -58, 44, 104, '#16181b'); U.box(-24.5, -58, 39, 101, '#4a5157');
  for (const y of [-52, -20, 12]) { U.box(-21, y, 32, 26, '#3b4248'); U.box(-21, y + 25, 32, 1, '#7c868d'); }
  for (let i = 0; i < 40; i++) U.box(-24 + U.r() * 38, -57 + U.r() * 98, 0.5 + U.r() * 3, 0.3 + U.r() * 1.2, `rgba(150,80,40,${U.r() * 0.5})`);
  U.box(10, -8, 2.2, 12, '#c9a24a');
  U.box(-20, 49, 30, 7, '#0d3a22'); U.text('ULOS', -5, 52.6, 5, '#7dffb0');
  // the phone's board
  U.wood(21, -8, 18, 30, '#6d4420'); U.text('TOKO', 30, 18.5, 3, '#ff5ab0');
  U.box(-85, -75, 170, 17, '#14100d');
  // the trapdoor in the floor in front of the door
  U.box(-20, -72, 30, 12, '#2c1c10'); U.box(-19, -71, 28, 10, '#4a2f1a'); U.box(-6, -71, 0.6, 10, '#120a05'); U.box(-9, -66.5, 2, 1, '#c9a24a');
});

// ── the charms: one 128 px picture each, a flat fill inside a hard line ──
const P = {
  steady(g) { hand(g, '#e8b48a'); }, 
  pint(g) { g.fillStyle = '#f0a81c'; g.fillRect(38, 40, 44, 66); g.fillStyle = '#ffe9a8'; g.fillRect(44, 46, 7, 54); g.fillStyle = '#fffaf0'; for (const [x, r] of [[42, 11], [56, 14], [72, 13], [81, 9]]) dot(g, x, 38, r); g.lineWidth = 7; g.beginPath(); g.arc(84, 72, 17, -1.4, 1.4); g.stroke(); g.strokeRect(38, 40, 44, 66); },
  brass(g) { coin(g, 64, 66, 40, '#e0aa30', '1:50'); },
  cheap(g) { coin(g, 64, 66, 44, '#d08a3c', '1'); },
  red(g) { g.fillStyle = '#ff3040'; dot(g, 64, 54, 34, true); g.fillStyle = '#ffb0a0'; dot(g, 52, 42, 9); g.fillStyle = '#9aa0a8'; g.fillRect(48, 86, 32, 24); g.strokeRect(48, 86, 32, 24); g.beginPath(); g.moveTo(48, 98); g.lineTo(80, 98); g.stroke(); },
  file(g) { g.save(); g.translate(64, 64); g.rotate(-0.7); g.fillStyle = '#b9c0c8'; g.fillRect(-9, -52, 18, 70); g.strokeRect(-9, -52, 18, 70); g.lineWidth = 2; for (let y = -46; y < 14; y += 6) { g.beginPath(); g.moveTo(-8, y); g.lineTo(8, y + 5); g.stroke(); } g.lineWidth = 5; g.fillStyle = '#b5442a'; g.fillRect(-11, 18, 22, 34); g.strokeRect(-11, 18, 22, 34); g.restore(); },
  // a sleeve from the shoulder to a point, a fist folded back, and the knock
  elbow(g) {
    const arm = [[22, 34], [84, 66], [34, 98]];
    g.lineCap = g.lineJoin = 'round'; g.lineWidth = 36; path(g, arm); g.strokeStyle = '#3f6fb0'; g.lineWidth = 26; path(g, arm);
    g.strokeStyle = '#120804'; g.lineWidth = 5; g.fillStyle = '#e8b48a'; dot(g, 28, 100, 16, true); g.fillStyle = '#d8a860'; dot(g, 82, 66, 10, true);
    g.strokeStyle = '#ffd23f'; g.lineWidth = 7; for (const [a, b] of [[[104, 44], [116, 32]], [[108, 66], [124, 66]], [[104, 88], [116, 100]]]) path(g, [a, b]);
  },
  jar(g) { g.fillStyle = 'rgba(190,225,230,.55)'; g.fillRect(34, 40, 60, 70); g.fillStyle = '#e0aa30'; for (const [x, y] of [[46, 98], [64, 100], [82, 97], [54, 84], [74, 84], [64, 72]]) dot(g, x, y, 10, true); g.strokeRect(34, 40, 60, 70); g.fillStyle = '#b5442a'; g.fillRect(30, 26, 68, 16); g.strokeRect(30, 26, 68, 16); },
  round(g) { for (const x of [38, 64, 90]) { g.fillStyle = '#e8f0f2'; g.fillRect(x - 11, 50, 22, 42); g.fillStyle = '#d8902c'; g.fillRect(x - 11, 64, 22, 28); g.strokeRect(x - 11, 50, 22, 42); } g.fillStyle = '#7a4a22'; g.fillRect(16, 94, 96, 12); g.strokeRect(16, 94, 96, 12); },
  roll(g) { for (const [x, y, a] of [[44, 78, -0.25], [82, 56, 0.35]]) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#f4ead0'; g.fillRect(-23, -23, 46, 46); g.strokeRect(-23, -23, 46, 46); g.fillStyle = '#d01c2c'; for (const [dx, dy] of [[-11, -11], [11, 11], [0, 0], [11, -11], [-11, 11]]) dot(g, dx, dy, 5); g.restore(); } },
  spare(g) { g.fillStyle = '#4a6a48'; g.beginPath(); g.moveTo(28, 34); g.lineTo(100, 34); g.lineTo(100, 88); g.lineTo(64, 110); g.lineTo(28, 88); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#e0aa30'; dot(g, 50, 32, 14, true); dot(g, 78, 30, 14, true); g.fillStyle = '#5d8159'; g.fillRect(26, 36, 76, 16); g.strokeRect(26, 36, 76, 16); },
  book(g) { g.fillStyle = '#f0e6cc'; g.fillRect(36, 28, 64, 80); g.strokeRect(36, 28, 64, 80); g.fillStyle = '#24507a'; g.fillRect(28, 22, 64, 80); g.strokeRect(28, 22, 64, 80); g.fillStyle = '#ffd76a'; g.font = `900 34px ${F}`; g.textAlign = 'center'; g.fillText('%', 60, 74); },
};
P.cat = g => { g.fillStyle = '#1c1a22'; g.beginPath(); g.moveTo(26, 22); g.lineTo(48, 42); g.lineTo(80, 42); g.lineTo(102, 22); g.lineTo(104, 78); g.quadraticCurveTo(64, 126, 24, 78); g.closePath(); g.fill(); g.lineWidth = 3; g.strokeStyle = '#ff5ab0'; g.stroke(); g.fillStyle = '#ffe06a'; for (const x of [46, 82]) { g.beginPath(); g.ellipse(x, 68, 11, 8, 0, 0, 7); g.fill(); } g.fillStyle = '#120804'; for (const x of [46, 82]) g.fillRect(x - 2, 60, 4, 16); g.fillStyle = '#ff5ab0'; g.fillRect(59, 84, 10, 6); g.strokeStyle = '#120804'; g.lineWidth = 5; };
P.sock = g => { g.save(); g.lineCap = g.lineJoin = 'round'; g.lineWidth = 48; path(g, [[52, 30], [52, 82], [88, 92]]); g.strokeStyle = '#c8bfa8'; g.lineWidth = 38; path(g, [[52, 30], [52, 82], [88, 92]]); g.restore(); g.fillStyle = '#b5442a'; g.fillRect(29, 22, 46, 15); g.strokeRect(29, 22, 46, 15); g.fillStyle = '#e0aa30'; dot(g, 44, 18, 11, true); dot(g, 62, 15, 11, true); };
function dot(g, x, y, r, line) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); if (line) g.stroke(); }
function path(g, p) { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
function coin(g, x, y, r, col, s) { g.fillStyle = col; dot(g, x, y, r, true); g.lineWidth = 3; g.beginPath(); g.arc(x, y, r - 8, 0, 7); g.stroke(); g.fillStyle = '#2a1405'; g.font = `900 ${s.length > 1 ? r * 0.62 : r}px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y + 2); }
function hand(g, col) { g.fillStyle = col; for (const x of [34, 49, 64, 79]) { g.beginPath(); g.roundRect(x, x === 34 || x === 79 ? 32 : 22, 15, 50, 7); g.fill(); g.stroke(); } g.beginPath(); g.roundRect(34, 62, 60, 46, 14); g.fill(); g.stroke(); g.beginPath(); g.roundRect(88, 54, 15, 36, 7); g.fill(); g.stroke(); }
const cache = {};
export function charmCanvas(id) {
  if (cache[id]) return cache[id];
  const [c, g] = mk(128, 128);
  g.strokeStyle = '#120804'; g.lineWidth = 5; g.lineJoin = 'round';
  P[id]?.(g);
  return (cache[id] = c);
}

// TOKO'S COIN: black, a magenta rim, his face struck into it
let _toko = null;
export function tokoCanvas() {
  if (_toko) return _toko;
  const [c, g] = mk(256, 256);
  g.fillStyle = '#0a0a0c'; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = '#f0027f'; g.lineWidth = 12; g.beginPath(); g.arc(128, 128, 116, 0, 7); g.stroke();
  drawBadge(g, 128, 128, 98, { ground: '#0a0a0c', ink: '#f0027f' });
  return (_toko = c);
}

// the enamel tag over a window's stacks: how many markka stand under it
export function tagCanvas(n, span, hot, c) {
  const g = (c ??= mk(256, 64)[0]).getContext('2d');
  c.width = Math.round(64 * span / 3.4); c.height = 64;
  g.fillStyle = hot ? '#b01022' : '#23150c'; g.fillRect(0, 0, c.width, 64);
  g.strokeStyle = hot ? '#ffd23f' : '#c9a24a'; g.lineWidth = 5; g.strokeRect(3, 3, c.width - 6, 58);
  g.fillStyle = '#ffe9b0'; g.font = `900 44px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), c.width / 2, 35);
  return c;
}
// the display on the till
export function tillCanvas(till, tab, c) {
  const g = (c ??= mk(512, 192)[0]).getContext('2d');
  g.fillStyle = '#07140c'; g.fillRect(0, 0, 512, 192);
  g.textBaseline = 'middle'; g.font = '700 38px monospace'; g.fillStyle = '#2f9c5c'; g.textAlign = 'left'; g.fillText('PAID', 24, 46); g.fillText('TAB', 24, 140);
  g.textAlign = 'right'; g.font = '900 78px monospace'; g.fillStyle = till >= tab ? '#a8ffc8' : '#58e08c'; g.fillText(String(till), 488, 50); g.fillStyle = '#ffb040'; g.fillText(String(tab), 488, 144);
  return c;
}
