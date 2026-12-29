// THE POSTCARDS — the picture on each one. The cove's shelf, the card that
// takes you home and the ones that come when you call all show these.
export const PLACES = ['cove', 'wood', 'cave', 'ridge', 'lake', 'dunes', 'ice'];
// other games, kept in the cove only: place/guest.js
export const PLAYS = ['dustwake'];
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const W = 512, H = 342, INK = { cove: ['#4a3524', '#fff6df'], wood: ['#efe4cc', '#ffcf8f'], cave: ['#efe4cc', '#9ff5e4'], ridge: ['#fff6e4', '#4a2a4a'], lake: ['#143c38', '#d9f2e2'], dunes: ['#fff1dc', '#5a2c30'], ice: ['#e8fff2', '#bff5d4'], dustwake: ['#ffe9c4', '#ffd79a'] };
const PAINT = {
  cove(g) {
    const sky = g.createLinearGradient(0, 0, 0, H); [[0, '#8f8fc4'], [0.32, '#e8bfae'], [0.52, '#ffe3ae'], [0.53, '#c99a72'], [0.75, '#6d8a92'], [1, '#3f6d78']].forEach(k => sky.addColorStop(...k));
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    const sun = g.createRadialGradient(236, 160, 4, 236, 160, 150); sun.addColorStop(0, 'rgba(255,252,232,1)'); sun.addColorStop(0.14, 'rgba(255,238,190,.85)'); sun.addColorStop(1, 'rgba(255,214,150,0)'); g.fillStyle = sun; g.fillRect(0, 0, W, 182);
    g.fillStyle = 'rgba(255,240,205,.75)'; for (let i = 0; i < 26; i++) { const y = 184 + i * 4.2, w = 8 + i * 2.3 * (0.6 + 0.4 * Math.sin(i * 2.4)); g.fillRect(236 - w / 2 + 7 * Math.sin(i * 1.9), y, w, 1.7); }
    g.fillStyle = '#e9cfa2'; g.beginPath(); g.moveTo(W, 214); g.quadraticCurveTo(330, 236, 292, H); g.lineTo(W, H); g.fill();
    g.strokeStyle = '#3d2f22'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(430, 262); g.quadraticCurveTo(424, 160, 384, 88); g.stroke();
    g.strokeStyle = '#33502a'; g.lineWidth = 7; for (let i = 0; i < 9; i++) { const a = -2.9 + i * 0.36, l = 86 + 16 * Math.sin(i * 2); g.beginPath(); g.moveTo(384, 88); g.quadraticCurveTo(384 + Math.cos(a) * l * 0.6, 88 + Math.sin(a) * l * 0.6 - 16, 384 + Math.cos(a) * l, 88 + Math.sin(a) * l * 0.7 + 34); g.stroke(); }
  },
  wood(g) {
    const rnd = rng(7);
    const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#0d1526'); sky.addColorStop(0.62, '#2b3553'); sky.addColorStop(1, '#46506c');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    for (let row = 0; row < 3; row++) for (let i = 0; i < 26 - row * 6; i++) {      // the wood, far to near
      const x = rnd() * W, w = 2 + row * 3 + rnd() * 2, l = 58 - row * 17;
      if (row === 2 && Math.abs(x - W / 2) < 95) continue;
      g.fillStyle = `rgb(${l},${l + 6},${l + 22})`; g.fillRect(x, 0, w, H);
      for (let y = 20 + rnd() * 30; y < H * 0.62; y += 24 + rnd() * 16) { g.beginPath(); g.moveTo(x + w / 2, y - 14); g.lineTo(x - 26 - row * 12, y + 14); g.lineTo(x + 26 + row * 12, y + 14); g.fill(); }
    }
    g.fillStyle = '#5a678c'; g.beginPath(); g.moveTo(0, H); g.lineTo(0, 250); g.quadraticCurveTo(W / 2, 214, W, 246); g.lineTo(W, H); g.fill();
    g.fillStyle = '#74819f'; g.beginPath(); g.moveTo(170, H); g.quadraticCurveTo(300, 270, 262, 230); g.quadraticCurveTo(330, 275, 330, H); g.fill();
    g.globalCompositeOperation = 'lighter';
    for (const [x, y, r] of [[262, 176, 128], [262, 176, 38], [262, 262, 92]]) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,186,96,0.75)'); q.addColorStop(1, 'rgba(255,150,60,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H); }
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#15161d'; g.fillRect(259, 186, 5, 62); g.fillStyle = '#ffe9bd'; g.fillRect(253, 164, 17, 22);
    g.fillStyle = 'rgba(255,255,255,0.8)'; for (let i = 0; i < 90; i++) { const r = 0.8 + rnd() * 1.6; g.fillRect(rnd() * W, rnd() * H, r, r); }
  },
  cave(g) {
    const rnd = rng(19);
    const rock = g.createLinearGradient(0, 0, 0, H); rock.addColorStop(0, '#1a1613'); rock.addColorStop(0.55, '#2b2824'); rock.addColorStop(1, '#0c1a1c');
    g.fillStyle = rock; g.fillRect(0, 0, W, H);
    g.fillStyle = '#d9ecd2'; g.beginPath(); g.ellipse(300, 20, 74, 34, 0.1, 0, 7); g.fill();          // the hole in the roof
    g.globalCompositeOperation = 'lighter';
    const beam = g.createLinearGradient(0, 20, 0, 262); beam.addColorStop(0, 'rgba(255,246,214,0.62)'); beam.addColorStop(1, 'rgba(120,230,214,0.16)');
    g.fillStyle = beam; g.beginPath(); g.moveTo(236, 22); g.lineTo(364, 22); g.lineTo(330, 262); g.lineTo(158, 262); g.fill();
    const pool = g.createRadialGradient(246, 262, 6, 246, 262, 190); pool.addColorStop(0, 'rgba(120,255,232,0.95)'); pool.addColorStop(0.45, 'rgba(26,170,164,0.65)'); pool.addColorStop(1, 'rgba(0,60,70,0)');
    g.save(); g.translate(0, 180); g.scale(1, 0.32); g.fillStyle = pool; g.fillRect(0, 0, W, H * 2); g.restore();
    g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 34; i++) { const x = rnd() * W, w = 5 + rnd() * 17, l = 18 + rnd() * 92; if (x > 214 && x < 388) continue; g.fillStyle = `rgb(${22 + rnd() * 16 | 0},${19 + rnd() * 13 | 0},${17 + rnd() * 10 | 0})`; g.beginPath(); g.moveTo(x - w, 0); g.quadraticCurveTo(x - 1, l * 0.5, x, l); g.quadraticCurveTo(x + 1, l * 0.5, x + w, 0); g.fill(); }
    g.strokeStyle = '#3f5a2a'; g.lineWidth = 3; for (let i = 0; i < 15; i++) { const x = 226 + rnd() * 148, l = 40 + rnd() * 84; g.beginPath(); g.moveTo(x, 14); g.quadraticCurveTo(x + 5, l * 0.6, x - 2, l); g.stroke(); }
    g.strokeStyle = 'rgba(206,255,246,0.75)'; g.lineWidth = 2; for (const [x, y, r] of [[246, 268, 18], [246, 268, 36], [246, 268, 58], [128, 286, 14], [128, 286, 27]]) { g.beginPath(); g.ellipse(x, y, r, r * 0.27, 0, 0, 7); g.stroke(); }
    // the line of neon where the rock meets the water, blue to pink, and its light on both
    { const hue = g.createLinearGradient(20, 0, W - 20, 0); hue.addColorStop(0, '#2fc0ff'); hue.addColorStop(0.5, '#a98cff'); hue.addColorStop(1, '#ff3d9c'); g.strokeStyle = hue; g.globalCompositeOperation = 'lighter';
      for (const [w, a] of [[52, 0.10], [28, 0.14], [12, 0.30], [3, 1]]) { g.lineWidth = w; g.globalAlpha = a; g.beginPath(); g.moveTo(0, 214); g.bezierCurveTo(90, 188, 180, 196, 262, 192); g.bezierCurveTo(350, 188, 430, 194, W, 216); g.stroke(); }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  },
  ridge(g) {
    const rnd = rng(25);
    const sky = g.createLinearGradient(0, 0, 0, 230); sky.addColorStop(0, '#4a5fa6'); sky.addColorStop(0.55, '#c9a0b4'); sky.addColorStop(1, '#ffd49a');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'lighter'; const sun = g.createRadialGradient(178, 142, 4, 178, 142, 150); sun.addColorStop(0, 'rgba(255,246,214,1)'); sun.addColorStop(0.10, 'rgba(255,226,160,0.7)'); sun.addColorStop(1, 'rgba(255,190,120,0)'); g.fillStyle = sun; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
    // three ranges, each nearer one darker and sharper
    for (const [y, h, c, n] of [[206, 40, '#d8a596', 9], [220, 76, '#a87b86', 6], [238, 118, '#6b5468', 4]]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, H); for (let i = 0; i <= n * 2; i++) g.lineTo(i / (n * 2) * W, i % 2 ? y - h * (0.45 + rnd() * 0.55) : y - rnd() * 14); g.lineTo(W, H); g.fill(); }
    // the sea of cloud, in heaps
    for (let row = 0; row < 5; row++) for (let i = 0; i < 26; i++) { const x = rnd() * W, y = 226 + row * 26 + rnd() * 10, q = 20 + rnd() * 22 + row * 4, m = g.createRadialGradient(x - q * 0.2, y - q * 0.5, 1, x, y, q); m.addColorStop(0, '#fff0e2'); m.addColorStop(0.6, '#e8cbd2'); m.addColorStop(1, '#b9a3c6'); g.fillStyle = m; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); }
    // a balloon, and a string of flags across the top
    g.fillStyle = '#c23a2a'; g.beginPath(); g.arc(352, 128, 26, 2.6, 6.83); g.quadraticCurveTo(370, 160, 357, 172); g.lineTo(347, 172); g.quadraticCurveTo(332, 158, 330, 141); g.fill(); g.fillStyle = '#f2c46a'; g.fillRect(345, 103, 14, 68); g.fillStyle = '#5a3a22'; g.fillRect(347, 178, 10, 8);
    ['#2b4f9c', '#f1ead8', '#b93424', '#2f7a43', '#e2a02c', '#2b4f9c', '#f1ead8', '#b93424', '#2f7a43', '#e2a02c', '#2b4f9c'].forEach((c, i) => { const x = 236 + i * 24, y = 38 + 26 * Math.sin((i + 0.5) / 11 * Math.PI); g.fillStyle = c; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 18, y + 1); g.lineTo(x + 21, y + 19); g.lineTo(x + 3, y + 18); g.fill(); });
  },
  lake(g, cv) {
    const rnd = rng(27), LINE = 206;
    const sky = g.createLinearGradient(0, 0, 0, LINE); sky.addColorStop(0, '#6f9fb4'); sky.addColorStop(1, '#efe6cc'); g.fillStyle = sky; g.fillRect(0, 0, W, LINE);
    // the towers, far to near, each with its green on and its feet in the mist
    for (const [x, w, h, rock, leaf] of [[60, 120, 96, '#b9c6bd', '#a3b8a6'], [420, 150, 110, '#b4c2b8', '#9db39f'], [250, 90, 88, '#a3b1a3', '#7f9d83'], [138, 108, 142, '#b9ae97', '#4f7b50'], [352, 86, 126, '#c8b799', '#4a7a49'], [476, 96, 150, '#a8a08a', '#3b6b42']]) {
      g.fillStyle = rock; g.beginPath(); g.moveTo(x - w / 2, LINE); g.bezierCurveTo(x - w * 0.52, LINE - h * 0.8, x - w * 0.30, LINE - h, x, LINE - h); g.bezierCurveTo(x + w * 0.34, LINE - h, x + w * 0.50, LINE - h * 0.7, x + w / 2, LINE); g.fill();
      g.fillStyle = leaf; for (let i = 0; i < 46; i++) { const a = rnd() * Math.PI, e = rnd() < 0.55, q = 0.72 + 0.28 * rnd(), px = x - Math.cos(a) * w * 0.36 * (e ? q : 1), py = e ? LINE - (0.45 + 0.55 * Math.sin(a)) * h * q : LINE - rnd() * h * 0.26; g.beginPath(); g.arc(px, py, 4 + rnd() * 8, 0, 7); g.fill(); } }
    const mist = g.createLinearGradient(0, LINE - 46, 0, LINE); mist.addColorStop(0, 'rgba(244,240,224,0)'); mist.addColorStop(1, 'rgba(244,240,224,0.85)'); g.fillStyle = mist; g.fillRect(0, LINE - 46, W, 46);
    // the lake holds all of it, upside down and greener
    g.save(); g.translate(0, LINE * 2); g.scale(1, -1); g.drawImage(cv, 0, 0, W, LINE, 0, 0, W, LINE); g.restore();
    const deep = g.createLinearGradient(0, LINE, 0, H); deep.addColorStop(0, 'rgba(38,140,118,0.45)'); deep.addColorStop(1, 'rgba(6,84,70,0.92)'); g.fillStyle = deep; g.fillRect(0, LINE, W, H - LINE);
    g.fillStyle = 'rgba(240,246,226,0.35)'; for (let i = 0; i < 46; i++) { const y = LINE + 4 + rnd() * rnd() * 120; g.fillRect(rnd() * W, y, 12 + rnd() * 40, 1.4); }
    // the raft house, and a light put out on the water
    g.fillStyle = '#3a2817'; g.fillRect(300, 226, 132, 8); g.fillStyle = '#9b7443'; g.fillRect(330, 190, 78, 36); g.fillStyle = '#ffcf7a'; g.fillRect(348, 200, 16, 14); g.fillStyle = '#6d5230'; g.beginPath(); g.moveTo(292, 194); g.lineTo(368, 158); g.lineTo(442, 194); g.fill(); g.fillStyle = '#3a2817'; g.fillRect(304, 194, 4, 34); g.fillRect(426, 194, 4, 34);
    const glow = g.createRadialGradient(214, 262, 1, 214, 262, 34); glow.addColorStop(0, 'rgba(255,214,130,1)'); glow.addColorStop(0.15, 'rgba(255,190,90,0.6)'); glow.addColorStop(1, 'rgba(255,170,70,0)'); g.fillStyle = glow; g.fillRect(176, 226, 76, 72);
  },
  // last light: a knife of a crest with the sand smoking off it, and a string of camels
  dunes(g) {
    const rnd = rng(37);
    const sky = g.createLinearGradient(0, 0, 0, 236); [[0, '#3f4a92'], [0.45, '#a9789a'], [0.78, '#f0a878'], [1, '#ffd9a0']].forEach(k => sky.addColorStop(...k)); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'lighter'; const sun = g.createRadialGradient(118, 178, 6, 118, 178, 170); sun.addColorStop(0, 'rgba(255,246,214,1)'); sun.addColorStop(0.09, 'rgba(255,190,110,0.42)'); sun.addColorStop(1, 'rgba(255,150,80,0)'); g.fillStyle = sun; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#c98a72'; g.beginPath(); g.moveTo(0, 222); g.quadraticCurveTo(90, 196, 190, 214); g.quadraticCurveTo(260, 226, 330, 210); g.lineTo(W, 226); g.lineTo(W, H); g.lineTo(0, H); g.fill();
    // the big one: a lit back, a shaded face, and the line between them
    const crest = () => { g.moveTo(0, 262); g.bezierCurveTo(96, 236, 196, 212, 292, 128); };
    const lit = g.createLinearGradient(60, 0, 420, 0); lit.addColorStop(0, '#ffc98a'); lit.addColorStop(1, '#e88f4e'); g.fillStyle = lit; g.beginPath(); crest(); g.quadraticCurveTo(330, 170, 230, 250); g.quadraticCurveTo(160, 300, 180, H); g.lineTo(0, H); g.fill();
    const dim = g.createLinearGradient(0, 130, 0, H); dim.addColorStop(0, '#9c5a58'); dim.addColorStop(1, '#5e3f63'); g.fillStyle = dim; g.beginPath(); g.moveTo(292, 128); g.bezierCurveTo(360, 150, 440, 200, W, 222); g.lineTo(W, H); g.lineTo(180, H); g.quadraticCurveTo(160, 300, 230, 250); g.quadraticCurveTo(330, 170, 292, 128); g.fill();
    // smoke off the crest, the light behind it
    g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 70; i++) { const k = rnd(), x = 226 + k * 190, y = (x < 292 ? 128 + (292 - x) * 0.72 : 128 + (x - 292) * 0.40) - 2 - rnd() * 9, q = 7 + rnd() * 18, m = g.createRadialGradient(x, y, 1, x, y, q); m.addColorStop(0, 'rgba(255,170,100,0.055)'); m.addColorStop(1, 'rgba(255,196,130,0)'); g.fillStyle = m; g.fillRect(x - q, y - q, q * 2, q * 2); } g.globalCompositeOperation = 'source-over';
    // camels, going home along the edge
    g.fillStyle = '#3a1f2a'; g.strokeStyle = '#3a1f2a'; g.lineCap = 'round'; for (const [x, y] of [[352, 151], [386, 167], [420, 183]]) { g.beginPath(); g.ellipse(x, y - 17, 11, 6, 0.1, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + 1, y - 23, 5, 5, 0, 0, 7); g.fill(); g.lineWidth = 2; for (const d of [-8, -5, 6, 9]) { g.beginPath(); g.moveTo(x + d, y - 14); g.lineTo(x + d + (d % 2 ? 2 : -1), y + 2); g.stroke(); } g.lineWidth = 3.4; g.beginPath(); g.moveTo(x - 10, y - 18); g.quadraticCurveTo(x - 18, y - 16, x - 18, y - 28); g.lineTo(x - 23, y - 28); g.stroke(); }
    // ripples at your feet
    const rip = g.createLinearGradient(20, 0, 176, 0); rip.addColorStop(0, 'rgba(120,58,52,0.42)'); rip.addColorStop(1, 'rgba(120,58,52,0)'); g.strokeStyle = rip; g.lineWidth = 2; for (let i = 0; i < 13; i++) { const y = 262 + i * 7; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 172 - i * 1.5; x += 12) g.lineTo(x, y - x * 0.07 + 2.6 * Math.sin(x * 0.07 + i * 1.7)); g.stroke(); }
  },
  // night on the lake: the lights, twice, and one warm window
  ice(g, cv) {
    const rnd = rng(43), LINE = 196;
    const sky = g.createLinearGradient(0, 0, 0, LINE); sky.addColorStop(0, '#050a1c'); sky.addColorStop(1, '#17304e'); g.fillStyle = sky; g.fillRect(0, 0, W, LINE);
    g.fillStyle = 'rgba(255,255,255,0.75)'; for (let i = 0; i < 110; i++) { const r = 0.6 + rnd() * 1.3; g.fillRect(rnd() * W, rnd() * 150, r, r); }
    // curtains: one line, and a ray stood up from every step along it
    g.globalCompositeOperation = 'lighter'; for (const [y0, amp, len, k, ph] of [[142, 26, 104, 0.30, 0], [104, 22, 74, 0.20, 2.1]]) for (let x = 0; x < W; x += 2) { const y = y0 - x * 0.05 + amp * Math.sin(x * 0.011 + ph) + 9 * Math.sin(x * 0.034 + ph * 2), a = k * (0.35 + 0.65 * Math.abs(Math.sin(x * 0.083 + Math.sin(x * 0.021) * 3))) * Math.min(1, (0.55 + 0.45 * Math.sin(x * 0.013 + 1 + ph)) * 1.2), m = g.createLinearGradient(0, y - len, 0, y + 5); m.addColorStop(0, 'rgba(190,70,190,0)'); m.addColorStop(0.45, `rgba(110,120,170,${a * 0.5})`); m.addColorStop(0.9, `rgba(70,255,160,${a})`); m.addColorStop(1, 'rgba(70,255,160,0)'); g.fillStyle = m; g.fillRect(x, y - len, 4, len + 5); }
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#1d3a56'; g.beginPath(); g.moveTo(0, LINE); g.quadraticCurveTo(120, 160, 230, 184); g.quadraticCurveTo(360, 146, W, 178); g.lineTo(W, LINE); g.fill();
    // the lake holds it all, darker
    g.save(); g.translate(0, LINE * 2); g.scale(1, -1); g.globalAlpha = 0.72; g.drawImage(cv, 0, 0, W, LINE, 0, 0, W, LINE); g.restore(); const deep = g.createLinearGradient(0, LINE, 0, H); deep.addColorStop(0, 'rgba(6,20,34,0.25)'); deep.addColorStop(1, 'rgba(3,10,20,0.86)'); g.fillStyle = deep; g.fillRect(0, LINE, W, H - LINE);
    g.strokeStyle = 'rgba(190,232,240,0.34)'; g.lineWidth = 1.4; for (const p of [[40, 342, 150, 262, 300, 236, 470, 204], [300, 236, 350, 290, 330, 342], [150, 262, 60, 226, 0, 220], [350, 290, 440, 270, W, 286]]) { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); }
    g.fillStyle = '#8fb4cc'; for (let i = 0; i < 30; i++) { const y = 206 + rnd() * rnd() * 130; g.globalAlpha = 0.35 + 0.4 * rnd(); g.beginPath(); g.ellipse(rnd() * W, y, 14 + rnd() * (y - 190) * 0.7, 1 + (y - 200) * 0.035, 0, 0, 7); g.fill(); } g.globalAlpha = 1;
    // the sauna on its point, three trees behind it, and a lantern put out on the ice
    g.fillStyle = '#7fa6c0'; g.beginPath(); g.ellipse(410, 214, 104, 15, 0, 0, 7); g.fill();
    for (const [x, h] of [[352, 92], [470, 104], [440, 78]]) for (let k = 0; k < 7; k++) { const y = 210 - h * k / 7, w = 17 * (1 - k / 7.6); g.fillStyle = '#10222c'; g.beginPath(); g.moveTo(x - w, y); g.lineTo(x + w, y); g.lineTo(x, y - h / 4.4); g.fill(); g.fillStyle = '#a9c9dc'; g.beginPath(); g.moveTo(x - w, y - 2); g.quadraticCurveTo(x, y - 7, x + w, y - 2); g.lineTo(x, y - h / 4.4); g.fill(); }
    g.fillStyle = '#26160f'; g.fillRect(372, 176, 68, 36); g.fillStyle = '#c3dcea'; g.beginPath(); g.moveTo(360, 180); g.lineTo(406, 148); g.lineTo(452, 180); g.lineTo(446, 184); g.lineTo(406, 158); g.lineTo(366, 184); g.fill(); g.fillStyle = '#26160f'; g.beginPath(); g.moveTo(372, 180); g.lineTo(406, 158); g.lineTo(440, 180); g.fill();
    const lamp = (x, y, r) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,214,130,0.95)'); q.addColorStop(0.2, 'rgba(255,170,70,0.45)'); q.addColorStop(1, 'rgba(255,150,60,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalCompositeOperation = 'source-over'; };
    lamp(420, 192, 34); g.fillStyle = '#ffe2a0'; g.fillRect(412, 186, 15, 13); for (const [x, y, s] of [[322, 234, 5], [262, 256, 7], [176, 292, 10]]) { lamp(x, y, s * 7); g.fillStyle = '#ffe9bd'; g.fillRect(x - s / 2, y - s * 0.8, s, s * 1.3); }
  },
  // somebody else's desert: a road of quiet sand, and what is under it
  dustwake(g) {
    const rnd = rng(24);
    const sky = g.createLinearGradient(0, 0, 0, 216); [[0, '#2f63a8'], [0.55, '#86a6c4'], [1, '#f3cf9c']].forEach(k => sky.addColorStop(...k)); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 60; i++) { const x = 190 + rnd() * 330, y = 26 + (x - 190) * 0.12 + rnd() * 74, q = 10 + rnd() * 30, m = g.createRadialGradient(x, y, 1, x, y, q); m.addColorStop(0, 'rgba(255,238,214,0.34)'); m.addColorStop(1, 'rgba(255,238,214,0)'); g.fillStyle = m; g.fillRect(x - q, y - q, q * 2, q * 2); }
    // mesas: beds of rock, the sun on their tops
    for (const [x0, x1, top, c, d] of [[300, W, 158, '#d9ab8b', '#c08c6d'], [0, 210, 132, '#a65f41', '#7d4330']]) {
      g.save(); g.beginPath(); g.moveTo(x0, 222); const n = 22; for (let i = 0; i <= n; i++) { const u = i / n, e = Math.min(1, (x0 ? u : 1 - u) * 3.2); g.lineTo(x0 + (x1 - x0) * u, 222 - (222 - top) * e * [1, 1, 0.97, 0.97, 0.84, 0.84, 0.95, 0.95, 0.95, 0.78, 0.78][i % 11]); } g.lineTo(x1, 222); g.closePath(); g.clip();
      g.fillStyle = c; g.fillRect(x0, 0, x1 - x0, H); for (let y = top; y < 222; y += 5 + rnd() * 9) { g.fillStyle = rnd() < 0.6 ? d : '#e2a079'; g.globalAlpha = 0.35 + rnd() * 0.4; g.fillRect(x0, y, x1 - x0, 1 + rnd() * 4); } g.globalAlpha = 1; g.restore(); }
    const sand = g.createLinearGradient(0, 206, 0, H); sand.addColorStop(0, '#dba56c'); sand.addColorStop(0.4, '#c5834a'); sand.addColorStop(1, '#6f3d22'); g.fillStyle = sand; g.beginPath(); g.moveTo(0, 220); g.quadraticCurveTo(130, 202, 270, 214); g.quadraticCurveTo(410, 224, W, 206); g.lineTo(W, H); g.lineTo(0, H); g.fill();
    g.strokeStyle = 'rgba(90,44,20,0.30)'; g.lineWidth = 1.4; for (let i = 0; i < 26; i++) { const y = 226 + i * i * 0.17 + i * 1.2; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= W; x += 24) g.lineTo(x, y + 3 * Math.sin(x * 0.02 + i * 1.3)); g.stroke(); }
    // poles, and the wire gone slack
    g.strokeStyle = '#33201a'; g.lineCap = 'round'; for (const [x, y, h] of [[470, 232, 62], [432, 224, 40], [408, 220, 26]]) { g.lineWidth = h / 16; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 2, y - h); g.moveTo(x - h * 0.2, y - h * 0.88); g.lineTo(x + h * 0.24, y - h * 0.86); g.stroke(); } g.lineWidth = 1; g.beginPath(); g.moveTo(W, 190); g.quadraticCurveTo(496, 192, 471, 178); g.quadraticCurveTo(452, 198, 433, 189); g.quadraticCurveTo(420, 201, 409, 196); g.stroke();
    // her: three jaws open round a throat, up out of the sand
    const X = 292, Y = 196, jaw = a => { g.save(); g.translate(X, Y); g.rotate(a);
      g.beginPath(); g.moveTo(-34, -14); g.bezierCurveTo(-46, -62, -22, -98, 0, -116); g.bezierCurveTo(22, -98, 46, -62, 34, -14); g.closePath(); g.fillStyle = '#d98a66'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#3a1512'; g.stroke();
      g.beginPath(); g.moveTo(-26, -20); g.bezierCurveTo(-34, -60, -16, -88, 0, -102); g.bezierCurveTo(16, -88, 34, -60, 26, -20); g.closePath(); g.fillStyle = '#8c2a2c'; g.fill(); g.save(); g.clip(); g.strokeStyle = 'rgba(58,10,16,0.75)'; g.lineWidth = 3; for (let y = -24; y > -100; y -= 8) { g.beginPath(); g.moveTo(-36, y); g.quadraticCurveTo(0, y - 8, 36, y); g.stroke(); } g.restore();
      g.fillStyle = '#f6e6bd'; for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const y = -28 - i * 10.5, x = s * (29 - Math.max(0, i - 2) * 4.6), l = 15 - i; g.beginPath(); g.moveTo(x, y - 3.4); g.lineTo(x - s * l, y + 3); g.lineTo(x, y + 3.4); g.fill(); } g.restore(); };
    g.fillStyle = '#5c2622'; g.beginPath(); g.moveTo(X - 62, 262); g.quadraticCurveTo(X - 40, 214, X - 34, Y); g.lineTo(X + 34, Y); g.quadraticCurveTo(X + 42, 214, X + 66, 262); g.fill(); g.strokeStyle = 'rgba(30,8,8,0.6)'; g.lineWidth = 3; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(X - 40 - i * 5, 218 + i * 10); g.quadraticCurveTo(X, 230 + i * 10, X + 42 + i * 5, 218 + i * 10); g.stroke(); }
    jaw(2.12); jaw(-2.12); jaw(0);
    g.fillStyle = '#b8523f'; g.beginPath(); g.arc(X, Y, 35, 0, 7); g.fill(); g.lineWidth = 3; g.strokeStyle = '#3a1512'; g.stroke(); g.fillStyle = '#14060a'; g.beginPath(); g.arc(X, Y, 25, 0, 7); g.fill(); g.fillStyle = '#f6e6bd'; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; g.beginPath(); g.moveTo(X + Math.cos(a - 0.13) * 29, Y + Math.sin(a - 0.13) * 29); g.lineTo(X + Math.cos(a) * 13, Y + Math.sin(a) * 13); g.lineTo(X + Math.cos(a + 0.13) * 29, Y + Math.sin(a + 0.13) * 29); g.fill(); }
    // what she threw up, and a small man with a long coat who should be quieter
    for (let i = 0; i < 90; i++) { const a = rnd() * 6.283, q = 6 + rnd() * 24, x = X + Math.cos(a) * (40 + rnd() * 92), y = 268 + Math.sin(a) * 14 - rnd() * 22, m = g.createRadialGradient(x, y, 1, x, y, q); m.addColorStop(0, 'rgba(232,182,124,0.5)'); m.addColorStop(1, 'rgba(232,182,124,0)'); g.fillStyle = m; g.fillRect(x - q, y - q, q * 2, q * 2); }
    g.save(); g.translate(276, -4); g.fillStyle = 'rgba(50,22,12,0.45)'; g.beginPath(); g.ellipse(166, 306, 30, 4, 0, 0, 7); g.fill(); g.fillStyle = '#2a1a16'; g.beginPath(); g.moveTo(140, 262); g.lineTo(152, 262); g.lineTo(162, 298); g.lineTo(148, 294); g.lineTo(134, 300); g.fill(); g.fillRect(138, 294, 4, 13); g.fillRect(149, 293, 4, 13); g.fillStyle = '#c0392b'; g.fillRect(140, 259, 12, 5); g.fillStyle = '#e0b08a'; g.fillRect(142, 251, 8, 8); g.fillStyle = '#4a2f20'; g.fillRect(135, 249, 22, 3); g.fillRect(141, 243, 10, 6); g.restore();
  },
};
export function picture(THREE, name, call) {
  const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = W; cv.height = H;
  PAINT[name](g, cv);
  g.strokeStyle = '#efe4cc'; g.lineWidth = 22; g.strokeRect(0, 0, W, H);
  const font = px => `bold ${px}px ui-monospace, Menlo, Consolas, monospace`;
  g.font = font(30); g.fillStyle = INK[name][0]; g.fillText((PLAYS.includes(name) ? '' : 'THE ') + name.toUpperCase(), 32, 58);
  g.font = font(20); g.fillStyle = INK[name][1]; g.fillText(`[ ${call} ]`, 32, 312);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
