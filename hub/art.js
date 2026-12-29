// Cabinet marquees — one tiny pixel drawing per game, painted in code.
// 128×72 canvases upscaled with image-rendering: pixelated, same trick the
// games themselves use. No image assets anywhere on this site.

const W = 128, H = 72;

function pen(ctx) {
  const p = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x | 0, y | 0, Math.max(1, w | 0), Math.max(1, h | 0)); };
  const disc = (cx, cy, r, c) => {
    for (let dy = -r; dy <= r; dy++) {
      const dx = Math.floor(Math.sqrt(r * r - dy * dy));
      p(cx - dx, cy + dy, dx * 2 + 1, 1, c);
    }
  };
  // a straight line of pixels, for the vector-art marquees
  const line = (x0, y0, x1, y1, c) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= n; i++) p(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, 1, 1, c);
  };
  const bands = (cols) => cols.forEach((c, i) => p(0, i * H / cols.length, W, Math.ceil(H / cols.length), c));
  return { p, disc, line, bands };
}

// Blend two hex colours. Box-art skies are ramps, not bands, and a neon edge is
// a colour walking toward its accent — both want this rather than a palette.
const mix = (c1, c2, t) => {
  const k = Math.max(0, Math.min(1, t));
  const ch = (c, i) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16);
  const v = i => Math.round(ch(c1, i) + (ch(c2, i) - ch(c1, i)) * k).toString(16).padStart(2, '0');
  return `#${v(0)}${v(1)}${v(2)}`;
};

export const ART = {
  tacticsyard(g,a){
    g.bands(['#09121b','#183542','#24282a']);
    for(let i=0;i<9;i++){g.line(8+i*7,38-i*2,57+i*7,64-i*2,'#536763');g.line(8+i*6,38+i*3,64+i*6,22+i*3,'#536763');}
    for(const [x,y] of [[37,36],[76,41]]){g.p(x,y,22,8,'#817f75');g.line(x,y,x+22,y,'#c7aa79');}
    for(const [x,y,c] of [[37,52,a],[56,57,a],[87,29,'#c87539'],[66,25,'#c87539']]){g.disc(x,y-8,2,'#c7aa79');g.p(x-2,y-6,5,7,c);g.line(x-1,y,x-3,y+5,'#101619');g.line(x+2,y,x+4,y+5,'#101619');}
    g.p(13,19,2,16,'#817f75');g.disc(14,18,3,'#d09535');
  },
  warehouse(g,a){
    g.bands(['#17242d','#263d49','#50626a','#7a7c72']);
    for(const x of [8,36,92,120]){g.p(x,0,3,55,'#91a9ad');g.line(x,0,64,30,'#6d858f')}
    for(const x of [14,42,78,106])g.p(x,7,12,13,'#c1dde0');
    g.line(0,65,126,45,'#e2d6b1');g.line(0,67,126,47,a);g.line(20,62,20,72,'#26313a');g.line(109,49,109,65,'#26313a');
    g.disc(67,27,5,'#dab08a');g.p(61,31,11,15,'#e0e8dc');g.line(62,43,53,54,'#202c3b');g.line(69,44,75,50,'#202c3b');g.line(54,54,76,51,a);g.line(62,34,51,38,'#e0e8dc');g.line(71,33,82,29,'#e0e8dc');
    for(const [x,y] of [[74,56],[80,57],[84,53],[79,61]])g.line(72,53,x,y,'#ffe78c');
  },

  // Suds Jack: a splinter in two arcs, a gold ring just ahead, a triangle turning on the horizon
  tube(g, a) {
    ['#06030f', '#0a0418', '#100624', '#180831', '#240b3f', '#33104d'].forEach((c, i) => g.p(0, i * 5, W, 5, c)); g.p(0, 30, W, H - 30, '#03040c');
    for (const [x, y] of [[9, 6], [24, 15], [38, 4], [97, 5], [112, 13], [121, 4], [16, 24], [105, 22]]) g.p(x, y, 1, 1, '#b9c4ff');
    let T = [[37, 30], [91, 30], [64, 1]]; for (let i = 0; i < 5; i++) { T.forEach((p, k) => { const q = T[(k + 1) % 3]; g.line(...p, ...q, i ? ['#c8502a', '#ff4f9a', '#ff9a3c'][i % 3] : '#ffc24a'); }); T = T.map((p, k) => { const q = T[(k + 1) % 3]; return [p[0] + (q[0] - p[0]) * .2, p[1] + (q[1] - p[1]) * .2]; }); }
    // the grid, and the ring a landing sends through it
    for (let i = -9; i <= 9; i++) g.line(64 + i * 5, 31, 64 + i * 26, H, mix('#2f55ff', '#101a70', Math.abs(i) / 9));
    for (let i = 0; i < 9; i++) { const y = 31 + i * i * .62 + i * .4; for (let x = 0; x < W; x++) { const d = Math.abs(Math.hypot((x - 64) * .55, (y - 58) * 1.5) - 20), k = Math.max(0, 1 - d / 5); g.p(x, y - k * 3, 1, 1, k > .15 ? mix('#2f55ff', a, k) : mix('#101a70', '#2f55ff', Math.min(1, i / 5))); } }
    // cyan ones further off, the gold one next, a blade beside it
    const ring = (x, y, r, c, d) => { g.disc(x, y, r, c); g.disc(x, y, r - (r > 5 ? 2 : 1), d); };
    ring(71, 26, 3, '#25d6ff', '#04131c'); ring(69, 32, 3, '#25d6ff', '#04131c');
    for (let i = 0; i < 12; i++) { const b = i * Math.PI / 6; g.line(65 + Math.cos(b) * 9, 41 + Math.sin(b) * 9, 65 + Math.cos(b) * (i & 1 ? 11 : 13), 41 + Math.sin(b) * (i & 1 ? 11 : 13), i & 1 ? '#ff9a2e' : '#ffd21f'); }
    ring(65, 41, 7, '#ffd21f', '#3a2600'); ring(65, 41, 3, '#fff3b0', '#3a2600');
    for (const [x, y, u, v] of [[0, 0, 7, -3], [0, 0, 3, 7], [0, 0, -7, 3], [0, 0, -3, -7]]) { g.line(98 + x, 41 + y, 98 + u, 41 + v, '#ff2fd0'); g.line(98 + u, 41 + v, 98 + u * .5 - v * .6, 41 + v * .5 + u * .6, '#ff2fd0'); g.line(98, 41, 98 + u * .5 - v * .6, 41 + v * .5 + u * .6, '#a01a86'); }
    // you: the line behind, the splinter, and an arc either side
    for (let y = 64; y < H; y++) { g.p(60, y, 1, 1, a); g.p(67, y, 1, 1, a); }
    for (const d of [-1, 1]) for (let y = -8; y <= 8; y++) { const o = 17 * Math.sqrt(1 - (y / 9) ** 2 * .8), n = 11 * Math.sqrt(Math.max(0, 1 - (y / 9) ** 2 * .25)); if (o > n) for (let x = n; x <= o; x++) g.p(64 + d * x - (d < 0 ? 1 : 0), 60 + y, 1, 1, x > o - 1.6 ? '#ffffff' : y > 2 ? '#c79b1e' : '#56607c'); }
    for (let y = 0; y < 17; y++) { const w = y < 9 ? y * .8 : (16 - y) * 1; g.p(64 - w, 52 + y, w, 1, '#ffffff'); g.p(64, 52 + y, w, 1, '#8fb6ff'); }
  },

  // Toko Drop: a gel and the ring it just exhaled
  // Toko Drop (Godot): the same gels, but the cover is the ROOM. The Godot
  // port's signature read is the wide neon grid seen down its own perspective
  // with the swarm small inside it — where the browser cabinet's cover is a
  // face, this one is a place. Two cabinets for one game need to be tellable
  // apart at a glance, and the marquee is what does it.
  gelgrid(g, a) {
    g.p(0, 0, W, H, '#05060f');
    // The floor, as a trapezoid of scanlines: narrow at the top (far edge),
    // wide at the bottom. One row per source line is the whole 2600 trick.
    for (let i = 0; i < 26; i++) {
      const t = i / 25;
      const half = 10 + t * 52;
      const y = 22 + i * 1.85;
      g.p(64 - half, y, half * 2, 1, i % 4 === 0 ? '#123a4a' : '#0b2430');
    }
    // Verticals converging on the vanishing point.
    for (let k = -5; k <= 5; k++) {
      const topX = 64 + k * 2.0;
      const botX = 64 + k * 10.4;
      for (let i = 0; i < 26; i++) {
        const t = i / 25;
        g.p(topX + (botX - topX) * t, 22 + i * 1.85, 1, 1, '#10333f');
      }
    }
    // The rail: the boundary you are actually clamped against.
    g.p(54, 21, 20, 1, '#8f86e8');
    g.p(6, 68, 116, 1, '#8f86e8');
    // The swarm, small in a big room, and the hero lit against it.
    g.disc(44, 44, 5, '#2f7f66');
    g.disc(86, 38, 4, '#7a3a8f');
    g.p(96, 52, 6, 6, '#c8a83a');
    g.disc(64, 50, 4, a);
    g.p(62, 48, 2, 2, '#0b1a16');
    g.p(66, 48, 2, 2, '#0b1a16');
    g.p(61, 45, 3, 1, '#dff6ff');
  },

  gel(g, a) {
    g.p(0, 0, W, H, '#07120f');
    for (let i = 0; i < 12; i++) {
      const t = i / 12 * Math.PI * 2;
      g.p(64 + Math.cos(t) * 40, 36 + Math.sin(t) * 26, 3, 3, '#e8e05a');
    }
    g.disc(64, 38, 17, '#2f7f66');
    g.disc(64, 36, 15, a);
    g.p(56, 30, 4, 4, '#0b1a16');
    g.p(68, 30, 4, 4, '#0b1a16');
    g.p(56, 45, 16, 2, '#0b1a16');
    g.p(52, 22, 6, 3, '#c9fbe8');           // gel highlight
  },

  // Hyper Dagger: a swarm coming out of the dark, and the only light in the
  // world is the one you are making.
  //
  // Devil Daggers rather than HYPERDEMON (owner's call, and Bone Dust sits on
  // the same side). The two look nothing alike and the difference is one
  // decision: where the light is. HYPERDEMON burns the whole sky behind the
  // swarm, so a skull reads as a SILHOUETTE punched out of a blaze. Devil
  // Daggers has no sky at all — pitch black, no horizon, no grid you can see —
  // and the only thing lighting anything is your own dagger stream coming up
  // from the bottom of the frame. So the light is UNDER the swarm, jaws are the
  // brightest thing on the picture, and every crown falls away into the void.
  // An earlier pass had the burning sky and it was the wrong game on the front.
  //
  // Still the Atari idiom: a 2600 changed colour once per scanline, so the
  // light on a face is a stack of flat steps with hard seams (TONE), never a
  // ramp — which suits the game's own rule of black and bone with dark red the
  // only colour allowed in. Depth is the ONLY other tool: further back is
  // smaller, and dimmer by a fixed number of steps down the same ladder, until
  // the last of them is barely out of the black.
  // Toko Trip: the nook at golden hour, looking down its own inlet. The chair
  // is the subject and it is EMPTY — the invitation is the game. Palm cropped
  // by the right frame (cropping is what makes a foreground), rimmed in two
  // colours so it is never a black cutout; the sky is flat bars with hard
  // seams, 2600-style; the cave's magenta is one distant wink, not a theme.
  cove(g, a) {
    const SKY = ['#4a3a6a', '#6a4a72', '#96527a', '#c4647a', '#e0806a', '#e8a05c'];
    const HOR = 30;
    SKY.forEach((c, i) => g.p(0, i * 5, W, 5, c));

    // the sun, low over the sea, with one hard halo band — no gradients
    g.disc(58, 24, 7, '#f8d8a0');
    g.disc(58, 24, 5, '#ffeecb');

    // the sea: the game's own teal walking toward the horizon light
    for (let y = HOR; y < 54; y++) {
      const t = (y - HOR) / 24;
      g.p(0, y, W, 1, mix(mix(a, '#1d5a56', t * 0.75), '#e8a05c', Math.max(0, 0.3 - t)));
    }
    // sun glitter: a broken column, brightest at the horizon
    for (let y = HOR; y < 50; y += 2) {
      const w2 = Math.max(1, 7 - (y - HOR) * 0.28);
      if ((y >> 1) % 3 !== 0) g.p(58 - w2 / 2 + ((y * 7) % 3) - 1, y, w2, 1, mix('#ffe2a8', a, (y - HOR) / 30));
    }
    // the cave, far up the coast: one magenta arch, lit, tiny
    g.p(10, 26, 8, 4, '#241a20');
    g.line(11, 29, 13, 26, '#ff4fd8'); g.line(13, 26, 15, 26, '#ff4fd8'); g.line(15, 26, 17, 29, '#ff4fd8');
    g.p(12, 31, 5, 1, mix('#ff4fd8', a, 0.6));

    // the beach, sunset-warmed, and the inlet cutting into it toward the nook
    for (let y = 54; y < H; y++) {
      const t = (y - 54) / (H - 54);
      g.p(0, y, W, 1, mix('#d8b988', '#e9dcb0', t));
    }
    for (let y = 42; y < 66; y++) {
      // the channel: sea colour reaching down-left, widening seaward
      const t = (y - 42) / 24;
      const cx = 74 - t * 26, w2 = 30 - t * 21;
      if (y >= 54) {
        g.p(cx - w2 / 2 - 2, y, w2 + 4, 1, '#b99c72');          // wet rim
        g.p(cx - w2 / 2, y, w2, 1, mix(a, '#1d5a56', 0.25 + t * 0.3));
        if (y % 3 === 0) g.p(cx - w2 / 2, y, 2, 1, '#f2e9d8');   // foam flecks
      }
    }

    // the deck and the empty chair, bottom-left, cropped by the frame
    for (let y = 62; y < H; y += 3) g.p(0, y, 34, 2, y % 2 ? '#8a705a' : '#967a62');
    g.p(0, 60, 34, 2, '#6a5544');
    g.p(8, 42, 3, 22, '#4a3a30');                                 // chair back leg
    g.p(8, 40, 14, 4, '#5a4638');                                 // seat
    g.p(9, 41, 12, 2, mix(a, '#1d5a56', 0.2));                    // the cushion
    g.p(6, 24, 4, 18, '#4a3a30');                                 // backrest
    g.p(10, 24, 1, 18, '#e8a05c');                                // sunset rim
    g.p(6, 23, 5, 1, '#f0b060');
    // the lantern beside it, already on
    g.p(26, 34, 2, 26, '#3a2e26');
    g.disc(27, 32, 3, '#ffbf7a');
    g.disc(27, 32, 1, '#ffeecb');

    // the palm, in from the right frame, lit side toward the sun
    const trunk = [[126, 71], [120, 56], [113, 42], [107, 29], [103, 17], [101, 6]];
    for (let i = 0; i < trunk.length - 1; i++) {
      const [x0, y0] = trunk[i], [x1, y1] = trunk[i + 1];
      for (let d = -2; d <= 2; d++) g.line(x0 + d, y0, x1 + d, y1, d < 1 ? '#4a3a2c' : '#7a5c40');
      g.line(x0 + 3, y0, x1 + 3, y1, '#c98a52');                  // sun rim
    }
    for (const [dx, dy, c] of [[-26, 2, '#1d2a18'], [-18, -8, '#243420'], [-6, -12, '#2c4026'],
      [8, -10, '#243420'], [18, -2, '#1d2a18'], [-12, 6, '#182414']]) {
      g.line(101, 6, 101 + dx, 6 + dy, c);
      g.line(101, 7, 101 + dx, 7 + dy, mix(c, '#e8a05c', 0.35));  // each frond lit above
    }
    g.disc(101, 8, 2, '#4a3a2c');
  },
  // Hyper Dagger 2.0: a head too big for the frame, a hole shot through its brow, and the sun coming out of it
  burning(g, a) {
    ['#120306', '#1d0507', '#2e0808', '#470d09', '#66150b', '#8a220d', '#ad3410'].forEach((c, i) => g.p(0, i * 7, W, 7, c));
    g.p(0, 49, W, H - 49, '#0e0405');
    // the plates of the floor, and the lava between them
    for (const [x0, y0, x1, y1] of [[0, 55, 30, 52], [30, 52, 38, 60], [38, 60, 22, 71], [38, 60, 60, 66], [97, 53, 127, 56], [97, 53, 88, 62], [88, 62, 104, 71], [88, 62, 60, 66], [60, 66, 63, 71], [127, 65, 104, 71], [0, 66, 22, 71]]) { g.line(x0, y0 + 1, x1, y1 + 1, '#7a1c08'); g.line(x0, y0, x1, y1, a); }
    const cx = 64, INK = '#090203', ROCK = '#2b0c0a', CRAG = '#4a1710', BONE = '#e9c9ae', LIT = '#fff0d8', SHADE = '#a86f58';
    // [y, half width] of the skull, crown to jaw; the mask of bone is narrower and starts at the brow
    const at = (rows, y) => { for (let i = 1; i < rows.length; i++) if (y <= rows[i][0]) { const [y0, w0] = rows[i - 1], [y1, w1] = rows[i]; return w0 + (w1 - w0) * (y - y0) / (y1 - y0); } return 0; };
    const HEAD = [[5, 13], [9, 23], [16, 29], [30, 30], [38, 27], [44, 20], [58, 18], [62, 14]], MASK = [[21, 25], [28, 27], [37, 24], [42, 18], [46, 13]];
    // horns: thick at the temple, hooked at the tip, one black line round each
    for (const s of [-1, 1]) for (const [grow, c, tip] of [[1, INK, INK], [0, CRAG, BONE]]) for (let i = 0; i <= 26; i++) { const k = i / 26, r = (1 - k) * 6 + .7 + grow, x = cx + s * (24 + 21 * Math.sin(k * 1.75)), y = 17 - 18 * k * k + 3 * k; g.disc(Math.round(x), Math.round(y), Math.round(r), k > .55 ? tip : c); }
    for (let y = 4; y <= 63; y++) { const w = Math.round(at(HEAD, Math.min(62, Math.max(5, y)))) + 1; g.p(cx - w, y, w * 2 + 1, 1, INK); }
    for (let y = 5; y <= 62; y++) { const w = Math.round(at(HEAD, y)); g.p(cx - w, y, w * 2 + 1, 1, ROCK); g.p(cx - w, y, Math.max(2, w * .22), 1, CRAG); }
    for (let y = 21; y <= 46; y++) { const w = Math.round(at(MASK, y)); g.p(cx - w, y, w * 2 + 1, 1, BONE); g.p(cx + Math.round(w * .55), y, w - Math.round(w * .55) + 1, 1, SHADE); if (y < 24) g.p(cx - w, y, w * 1.5, 1, LIT); }
    // fire in the cracks of the rock
    for (const [x0, y0, x1, y1] of [[43, 12, 48, 18], [48, 18, 46, 21], [56, 6, 60, 13], [60, 13, 57, 20], [49, 48, 52, 55], [52, 55, 48, 61], [78, 47, 75, 54], [75, 54, 79, 61]]) g.line(x0, y0, x1, y1, a);
    // the scowl: two slots that fall toward the nose, burning
    for (const s of [-1, 1]) for (let i = 0; i < 15; i++) { const x = cx + s * (20 - i), top = 27 + Math.round(i * .38), h = i < 2 || i > 12 ? 3 : 5; g.p(x, top - 1, 1, h + 2, INK); g.p(x, top, 1, h, i > 3 && i < 11 ? '#fff3b0' : '#ffb03a'); }
    for (let i = 0; i < 7; i++) g.p(cx - (i >> 1), 35 + i, (i >> 1) * 2 + 1, 1, INK);
    // teeth, and the dark behind them
    g.p(cx - 13, 47, 27, 7, INK); for (let i = 0; i < 6; i++) { const l = i === 0 || i === 5 ? 7 : 3; g.p(cx - 13 + i * 5, 46, 3, l, i > 3 ? SHADE : BONE); g.p(cx - 11 + i * 5, 58 - (i % 2), 3, 3, SHADE); }
    // the hole, and the sun through it: rays first, so its ragged edge cuts them
    const hx = 78, hy = 16; for (let x = hx; x < W; x++) { const k = (x - hx) / (W - hx), mid = hy - 7 * k, half = 5 + 15 * k; g.p(x, mid - half, 1, half * 2, k > .6 ? '#c9501a' : '#ee7a26'); g.p(x, mid - half * .55, 1, half * 1.1, k > .6 ? '#ee7a26' : '#ffb04c'); if (k < .75) g.p(x, mid - half * .2, 1, half * .4, '#ffe3a0'); }
    const ring = (r, c) => { for (let y = -r - 2; y <= r + 2; y++) for (let x = -r - 2; x <= r + 2; x++) { const n = Math.atan2(y, x), e = r + Math.sin(n * 7 + 1) * .7 + Math.sin(n * 4) * .5; if (x * x + y * y <= e * e) g.p(hx + x, hy + y, 1, 1, c); } };
    ring(10, INK); ring(9, a); ring(7, '#ffc65a'); ring(5, '#fffbe6');
    // your daggers, on their way in, cropped by the frame because you are standing here
    for (const [x, y, l] of [[8, 70, 20], [30, 71, 13], [101, 70, 15]]) { const dx = (hx - x) / 62, dy = (hy - y) / 62; for (let i = 0; i < l; i++) { const w = i > l - 4 ? 1 : 3; g.p(x + dx * i * 1.3 - 1, y + dy * i * 1.3 - 1, w + 2, w + 2, INK); } for (let i = 0; i < l; i++) { const w = i > l - 4 ? 1 : 3; g.p(x + dx * i * 1.3, y + dy * i * 1.3, w, w, i < 4 ? SHADE : LIT); } }
  },

  skull(g, a) {
    const VOID = '#050406';
    // one ladder of bone under one light. A skull nearer the daggers starts
    // further up it; a skull further back starts lower, and the far ones never
    // reach the top rungs at all. Nothing here is blended.
    const TONE = ['#0d0b0a', '#1d1917', '#332c26', '#564c41', '#8a7f70', '#c0b6a5', '#eae3d4'];
    g.p(0, 0, W, H, VOID);

    // There is no floor. Devil Daggers gives you an edge to fall off and
    // nothing whatever to look at, and two passes here proved it: a grid read
    // as shelving, and flat rows of warm brown across the bottom read as a
    // muddy streak. What is left is one barely-there seam at the very bottom
    // so the swarm is not floating in a plain rectangle.
    g.p(0, 69, W, 1, mix(VOID, '#2a1712', 0.5));

    // One skull, lit from below. `s` is half-width at the temples, `step` is
    // how far down the tone ladder distance has pushed it.
    //
    // The light is FOUR FLAT STEPS, not a ramp. A ramp was the first cut and
    // every face came out one muddy mid-grey, because almost all of a skull's
    // area is temple and cheek and a smooth ramp gives those nearly the same
    // value. Hard seams at fixed heights is both what a 2600 actually did and
    // the only thing that reads as a light source at this size.
    const rungOf = t => t < 0.28 ? 2 : t < 0.55 ? 4 : t < 0.76 ? 5 : 6;

    // A skull is a DOME AND A BLOCK, not a taper. The first cut described the
    // outline as one smooth profile narrowing from temples to chin, and every
    // head came out a mushroom — because a taper is exactly what a mushroom is.
    // What makes the shape read at 17 pixels is that the cranium is a circle
    // whose sides drop straight at the temples, and the jaw is a separate,
    // clearly narrower box hanging under it with a step between them.
    const head = (cx, cy, s, step) => {
      const rs = s, dome = rs * 2, h = Math.round(dome + s * 0.55);
      // The jaw is narrower than the cranium — but LESS so the smaller the
      // head, because a 10px dome on a 6px jaw is a mushroom, and the far ones
      // in the swarm all came out as ice-cream cones until this was scaled.
      const jw = s * Math.min(0.82, 0.56 + Math.max(0, 12 - s) * 0.026);
      const half = i => {
        if (i <= rs * 1.2) {                           // the cranium, a circle
          const dy = rs - i;
          return Math.max(s * 0.55, Math.sqrt(Math.max(0, rs * rs - dy * dy)));
        }
        if (i <= dome) return s * 0.95;                // temples, straight down
        return jw;                                     // and the jaw under it
      };
      for (let i = 0; i <= h; i++) {
        const w = Math.round(half(i));
        const c = TONE[Math.max(0, Math.min(6, rungOf(i / h) - step))];
        g.p(cx - w - 1, cy + i, w * 2 + 3, 1, VOID);   // the hard line
        g.p(cx - w, cy + i, w * 2 + 1, 1, c);
      }
      // Sockets are cut back to the void rather than filled — that is what
      // makes a skull read at this size, and it costs the same at any distance.
      const ew = Math.max(2, Math.round(s * 0.44)), eo = Math.round(s * 0.09);
      const ey = cy + Math.round(h * 0.42), eh = Math.max(2, Math.round(s * 0.46));
      g.p(cx - eo - ew, ey, ew, eh, VOID);
      g.p(cx + eo, ey, ew, eh, VOID);
      // What looks out is a POINT, not a pane. Filling the socket turned them
      // into lit windows and the head stopped being bone.
      if (s > 6) {
        const d = Math.max(1, Math.round(s * 0.20)), dy = ey + eh - d - 1;
        g.p(cx - eo - ew + 1, dy, d, d, a);
        g.p(cx + eo + ew - d - 1, dy, d, d, a);
      }
      if (s > 11) g.p(cx - 1, cy + Math.round(dome * 0.80), 3, Math.round(s * 0.24), VOID);
      // the step under the cranium — the shadow line that says the jaw is a
      // separate bone hanging off it, and the thing that stops the two blocks
      // reading as one lump. Worth its one pixel even on the far ones.
      g.p(cx - Math.round(jw) - 1, cy + Math.round(dome), Math.round(jw) * 2 + 3, 1, VOID);
      if (s > 8) {
        // teeth sit at the TOP of the jaw, not down the middle of it — centred
        // they turned the whole jaw into one bright slab with a stripe in it
        const ty = cy + Math.round(dome) + 2, tw = Math.max(1, Math.round(s * 0.12));
        for (let k = -2; k <= 2; k++) g.p(cx + k * tw * 2 - tw, ty, tw, Math.round(s * 0.26), VOID);
        // and the one rim the rules demand: a hero cannot be a shape in the
        // dark, so the underside of the jaw catches the ember it is lit by
        g.p(cx - Math.round(s * 0.5), cy + h + 1, Math.round(s), 1, mix(VOID, a, 0.7));
      }
    };

    // The swarm, back to front so nearer heads overlap the ones behind them —
    // at this size overlap sells depth harder than scale does.
    head(23, 16, 5, 4);
    head(108, 14, 6, 4);
    head(38, 30, 7, 3);
    head(100, 27, 8, 3);
    head(16, 42, 10, 2);
    head(112, 44, 9, 2);
    head(67, 8, 17, 0);         // the one in your face, on the top rungs

    // The daggers, entering from the corner nearest the player. They are the
    // light source, so they are the only pure white here, and they run along
    // the BOTTOM rather than up through the swarm — routed across the middle
    // they crossed the big skull's socket and read as stuck in its face.
    // The ember goes ON the stream rather than under the picture: it is the
    // light these things are throwing, so it has to sit where they are.
    for (let i = 0; i < 7; i++) {
      const t = i / 7, x = 2 + t * 34, y = 70 - t * 13;
      g.p(x - 5, y - 2, 17, 5, mix(VOID, a, 0.16));    // the glow it throws
      g.p(x - 1, y - 1, 9, 4, VOID);
      g.p(x, y, 7, 2, '#ffffff');
      g.p(x - 4, y, 4, 1, a);                          // the tail
    }
  },

  // The secret cabinet: the workshop's own mark, in the workshop's own two
  // colours. Not tinted from an accent like every other marquee here — magenta
  // and black IS the brand and a marquee that recoloured it would be the one
  // picture on this floor that lies about what it is showing.
  //
  // Redrawn in pixels rather than imported from toko/js/face.js. That module is
  // built for smooth canvas at 44px and up, where the mark is arcs; at 128x72
  // behind pixelated upscaling those arcs would be rasterised twice and the
  // eye slots — the most sensitive measurement in the brand — would close. The
  // slots are cut here as explicit gaps so they cannot.
  mask(g) {
    const INK = '#000000', MARK = '#F0027F';
    g.p(0, 0, W, H, INK);
    // a lit disc behind it, the badge carrier
    g.disc(64, 36, 30, '#12060c');
    g.disc(64, 36, 29, '#1a0810');

    // An arc of fat pixels, degrees from east. Y GROWS DOWNWARD on a canvas,
    // so 90 is the BOTTOM of the circle and an arc "opening up" is 0..180, not
    // 180..360. The first cut had the mouth the other way round and the mark
    // came out as one magenta blob — the mouth was arching over the eyes it is
    // supposed to sit under.
    const S = 3;
    const arc = (cx, cy, r, a0, a1, c) => {
      for (let d = a0; d <= a1; d += 1.5) {
        const t = d * Math.PI / 180;
        g.p(Math.round(cx + Math.cos(t) * r - S / 2), Math.round(cy + Math.sin(t) * r - S / 2), S, S, c);
      }
    };

    // The mouth: two nested arcs opening UP, both stopping short of a
    // semicircle so the tips stand up straight and leave air under the eyes.
    arc(64, 34, 17, 20, 160, MARK);
    arc(64, 34, 9, 26, 154, MARK);

    // Each eye: a crown opening DOWN with two straight legs, and a stem
    // dropped from the inside of the crown. The STEM is what cuts the two
    // slots, and the slots are what make an eye an eye rather than a blob —
    // which is why the stroke is the most sensitive number in this brand and
    // why the gaps are stated here as arithmetic instead of hoped for.
    for (const dx of [-14, 14]) {
      const cx = 64 + dx, cy = 24, r = 8, leg = 6;
      arc(cx, cy, r, 180, 360, MARK);
      g.p(cx - r - 1, cy, S, leg, MARK);            // left leg
      g.p(cx + r - 1, cy, S, leg, MARK);            // right leg
      g.p(cx - 1, cy - r + S, S, leg + r - S, MARK); // the stem, off the crown
    }
  },

  // Drop Cabal: sunset rows, sandbags, one little commando
  cabal(g, a) {
    g.bands(['#2a1a3a', '#5a2a4a', '#8a3a44', a]);
    g.disc(96, 30, 11, '#f7d98a');
    g.p(0, 40, W, 2, '#3a2436');
    for (let x = 0; x < W; x += 12) { g.p(x, 44, 10, 6, '#6b5a44'); g.p(x + 2, 42, 6, 3, '#7d6a52'); }
    g.p(0, 56, W, 16, '#2c3a2c');
    g.p(58, 50, 8, 12, '#3ad0b0');          // the gel commando
    g.p(60, 46, 5, 5, '#4ae8c8');
    g.p(66, 52, 10, 2, '#d8d3c8');          // rifle
    for (const [x, y] of [[20, 30], [110, 34], [78, 26]]) { g.p(x, y, 5, 5, '#e85a4a'); }
  },

  // Paper Route: the road runs off at an angle, which is what says isometric
  route(g, a) {
    g.p(0, 0, W, H, a);                     // sky
    g.p(0, 20, W, H - 20, '#7ec86a');       // lawns
    const roadX = y => -34 + (y - 20) * 1.55;
    for (let y = 20; y < H; y++) {
      g.p(roadX(y) - 3, y, 3, 1, '#b8b2a2');    // kerb
      g.p(roadX(y), y, 46, 1, '#8a8a8a');
      g.p(roadX(y) + 46, y, 3, 1, '#b8b2a2');
    }
    for (let y = 22; y < H; y += 9) g.p(roadX(y) + 21, y, 2, 4, '#f2f2e8');   // lane
    const house = (x, y, body) => {         // teal = subscriber, coral = not
      for (let i = 0; i < 10; i++) g.p(x - 2 + i * 1.5, y - i, 30 - i * 3, 1, '#c74a3a');
      g.p(x, y, 26, 18, body);
      g.p(x + 9, y + 9, 8, 9, '#2a4a46');
    };
    house(78, 16, '#4ad0b8');
    house(30, 6, '#e8846a');
    g.p(46, 44, 7, 11, '#f2d24a');          // the rider
    g.p(47, 39, 5, 5, '#f2f2e8');
    g.p(45, 55, 9, 3, '#2a2a2a');
    for (let i = 0; i < 5; i++) g.p(58 + i * 8, 40 - i * (4 - i * 0.7), 3, 3, '#f2f2e8');   // the throw
  },

  // Powder: a rocket sled coming past you out of the canyon. The two walls and the
  // bridge are the frame, lighter at the lip than the sky behind them; the hull
  // runs off the left edge, and the chrome can nearest you is the size of the
  // cockpit, because that is what the concept plates and the game are about.
  powder(g, a) {
    const ink = '#0d0716', cream = '#f0e6cc', lit = '#fffaf0', dim = '#b9a98f';
    const poly = (pts, c) => {
      const ys = pts.map(p => p[1]);
      for (let y = Math.min(...ys); y <= Math.max(...ys); y++) {
        const xs = [];
        for (let i = 0; i < pts.length; i++) {
          const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length];
          if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) xs.push(x0 + (y - y0) / (y1 - y0) * (x1 - x0));
        }
        xs.sort((m, n) => m - n);
        for (let i = 0; i + 1 < xs.length; i += 2) g.p(Math.round(xs[i]), y, Math.round(xs[i + 1]) - Math.round(xs[i]) + 1, 1, c);
      }
    };
    const oval = (cx, cy, rx, ry, c) => {
      for (let dy = -ry; dy <= ry; dy++) {
        const dx = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / (ry + 0.5)) ** 2)));
        g.p(cx - dx, cy + dy, dx * 2 + 1, 1, c);
      }
    };

    // the sky: six flat bars, violet down to a pink haze
    ['#2b1850', '#48297a', '#6d43a0', '#9a68be', '#c795d2', '#efc6dd'].forEach((c, i) => g.p(0, i * 5, W, 5, c));
    // the ringed body, and the sun low over the far end of the canyon
    oval(45, 11, 8, 8, '#c08fc8'); g.p(38, 9, 15, 2, '#d9b2da'); g.p(39, 14, 13, 2, '#a273b4');
    for (let i = -15; i <= 15; i++) { const y = 11 + Math.round(i * 0.22); g.p(45 + i, y, 1, 1, '#f3dcef'); if (Math.abs(i) > 8) g.p(45 + i, y + 1, 1, 1, '#a273b4'); }
    oval(78, 19, 8, 8, '#fbe3ea'); oval(78, 19, 6, 6, '#ffffff');

    // the floor of the canyon: pale sand, rippled in flat bars toward you
    g.p(0, 30, W, H - 30, '#c9b9dc');
    for (const [y, h, c] of [[31, 1, '#f3e4ee'], [35, 1, '#b5a2cd'], [40, 2, '#b5a2cd'], [47, 2, '#a994c4'], [56, 3, '#a994c4'], [66, 3, '#9983b8']]) g.p(0, y, W, h, c);

    // the bridge from wall to wall, and the walls: rust on the lit side, plum
    // on the other, both with a bright lip so they frame the sky
    g.p(48, 24, 42, 2, '#5c3a6a'); g.p(48, 23, 42, 1, '#8c639a');
    for (const x of [58, 70, 82]) g.p(x, 26, 2, 5, '#5c3a6a');
    poly([[0, 3], [15, 5], [27, 13], [35, 16], [44, 25], [53, 32], [0, 44]], '#8a3638');
    poly([[0, 20], [22, 23], [36, 28], [50, 32], [0, 44]], '#6c2734');
    poly([[0, 33], [24, 32], [46, 32], [0, 43]], '#4f1c30');
    for (const [x0, y0, x1, y1] of [[0, 3, 15, 5], [15, 5, 27, 13], [27, 13, 35, 16], [35, 16, 44, 25], [44, 25, 53, 32]]) g.line(x0, y0, x1, y1, '#e08a68');
    poly([[127, 1], [115, 4], [106, 12], [98, 15], [92, 23], [84, 32], [127, 42]], '#4a2352');
    poly([[127, 20], [110, 24], [96, 29], [86, 32], [127, 42]], '#331740');
    for (const [x0, y0, x1, y1] of [[127, 1, 115, 4], [115, 4, 106, 12], [106, 12, 98, 15], [98, 15, 92, 23], [92, 23, 84, 32]]) g.line(x0, y0, x1, y1, '#b678ba');

    // the one it is ahead of, far back on the floor
    g.p(66, 33, 9, 2, cream); g.p(64, 32, 3, 1, '#ffffff'); g.p(64, 35, 3, 1, '#ffffff'); g.p(56, 33, 8, 1, a);

    // THE SLED, coming past you. Its shadow, then the sand it is throwing
    poly([[8, 61], [60, 66], [108, 71], [60, 71], [4, 66]], '#6f5a96');
    for (const [x, y, w] of [[2, 58, 7], [12, 62, 5], [0, 64, 9], [22, 67, 6], [8, 69, 8], [36, 69, 4]]) g.p(x, y, w, 2, '#f7f1fa');

    // rockets lit: the far one behind the hull
    poly([[30, 34], [68, 32], [68, 37], [30, 36]], a); g.p(44, 34, 24, 2, '#ffffff');

    // the far can, over the back of the hull
    poly([[66, 29], [104, 34], [104, 45], [66, 38]], ink);
    poly([[67, 30], [104, 35], [104, 43], [67, 37]], '#8d86a6'); poly([[67, 31], [104, 36], [104, 39], [67, 33]], '#ffffff');
    oval(105, 40, 3, 6, ink); oval(105, 40, 2, 5, '#dcd6ea'); oval(106, 40, 1, 3, ink);

    // the hull: a fin, a long cream body with a dark lower half, a chrome nose
    poly([[3, 22], [9, 22], [26, 37], [3, 38]], ink); poly([[4, 23], [8, 23], [23, 37], [4, 37]], a); g.line(4, 23, 8, 23, lit);
    poly([[0, 35], [44, 34], [78, 39], [104, 47], [114, 55], [104, 60], [60, 59], [0, 49]], ink);
    poly([[0, 36], [44, 35], [78, 40], [103, 48], [112, 55], [103, 58], [60, 57], [0, 47]], cream);
    poly([[0, 36], [44, 35], [78, 40], [102, 48], [78, 42], [44, 37], [0, 38]], lit);
    poly([[0, 43], [60, 50], [92, 54], [60, 57], [0, 47]], '#5b3a92');
    for (const [x, y, w] of [[10, 43, 5], [52, 48, 6], [66, 50, 4], [82, 52, 5]]) g.p(x, y, w, 2, cream);   // the paint is flaking
    poly([[96, 46], [104, 48], [112, 55], [103, 58], [96, 57]], '#8d86a6'); poly([[96, 47], [103, 49], [109, 53], [96, 51]], '#ffffff');
    // the bay behind the cockpit, cut open on the engine
    poly([[24, 36], [42, 36], [42, 47], [24, 45]], ink);
    for (const x of [26, 30, 34, 38]) { g.p(x, 38, 2, 6, '#a59eb8'); g.p(x, 38, 2, 1, '#ffffff'); }
    g.p(27, 32, 13, 4, ink); g.p(28, 33, 11, 2, '#a59eb8');
    // the bubble canopy, and the number on its side
    poly([[46, 35], [51, 29], [61, 29], [72, 39]], ink); poly([[48, 35], [52, 30], [60, 30], [69, 38]], '#2f5f8f'); g.p(52, 31, 7, 1, '#d5f0ff'); g.p(51, 32, 2, 2, '#d5f0ff');
    oval(78, 47, 4, 4, ink); oval(78, 47, 3, 3, '#ffffff'); g.p(78, 45, 1, 5, ink); g.p(77, 46, 1, 1, ink);

    // and the near can, the size of the cockpit: chrome in flat bands, a
    // black mouth with the fan in it
    // the near one burns right across the hull and out of the frame
    poly([[0, 46], [20, 47], [50, 48], [50, 60], [20, 56], [0, 53]], a);
    poly([[0, 48], [50, 49], [50, 59], [0, 51]], '#fbe6ff'); poly([[14, 50], [50, 51], [50, 57], [14, 51]], '#ffffff');
    poly([[48, 47], [106, 54], [106, 72], [48, 60]], ink);
    poly([[49, 48], [106, 55], [106, 71], [49, 59]], '#8d86a6');
    poly([[49, 49], [106, 56], [106, 60], [49, 52]], '#ffffff');
    poly([[49, 52], [106, 60], [106, 62], [49, 54]], '#cfc6e2');
    poly([[49, 56], [106, 66], [106, 71], [49, 59]], '#3d2a63');
    poly([[62, 50], [70, 51], [70, 63], [62, 61]], a); poly([[92, 54], [96, 54], [96, 69], [92, 68]], ink);
    oval(108, 62, 7, 10, ink); oval(108, 62, 6, 9, '#f4f0fb'); oval(109, 62, 5, 8, ink);
    oval(110, 62, 4, 7, '#2a1c46'); oval(111, 62, 3, 5, ink);                       // deep, not a wheel
    for (const [x, y] of [[106, 57], [108, 55], [111, 55], [113, 58], [106, 66], [108, 69], [111, 68]]) g.p(x, y, 1, 2, '#a59eb8');
    g.p(110, 60, 3, 4, '#8d86a6'); g.p(110, 60, 2, 2, '#ffffff');
  },

  // Flowsnow: a cover, not an icon. A sky in flat Atari bars, snow dunes as
  // hard lit/shadow faces, an arch (lighter than the sky behind it) framing
  // the far field, and the traveller cropped by the bottom edge, mid-carve,
  // the spray in the cabinet's own accent and the scarf the one red thing.
  flowsnow(g, a) {
    // the sky: one colour per scanline band, dusk-blue to peach
    const sky = ['#2c3160', '#3a4478', '#55628f', '#7d7ea0', '#a98fa2', '#d2a094', '#eeb48e', '#f6c59b'];
    sky.forEach((c, i) => g.p(0, i * 4, W, 4, c));
    g.disc(98, 27, 6, '#fff0d8');                          // the low sun
    g.disc(98, 27, 9, mix('#fff0d8', '#f6c59b', 0.75));
    g.disc(98, 27, 6, '#fff4e2');
    // far dunes: a ridge line, lit face left, shadow face right
    const ridge = x => 33 + Math.round(Math.sin(x * 0.045) * 3 + Math.sin(x * 0.11 + 1) * 1.5);
    for (let x = 0; x < W; x++) {
      const y = ridge(x);
      const lit = Math.cos(x * 0.045) > 0;
      g.p(x, y, 1, H - y, lit ? '#f1dccf' : '#a8a6cf');
    }
    // the near swell: a second, lower crest, warmer and sharper
    const crest = x => 47 + Math.round(Math.sin(x * 0.03 + 2.2) * 5);
    for (let x = 0; x < W; x++) {
      const y = crest(x);
      const lit = Math.cos(x * 0.03 + 2.2) > -0.2;
      g.p(x, y, 1, H - y, lit ? '#f8e8dc' : '#b3b0d6');
      g.p(x, y, 1, 1, lit ? '#fff7ee' : '#c9c4e2');       // the crest line
    }
    // a standing arch on the left, darker than the snow and lighter than the sky
    g.p(10, 14, 4, 30, '#6b678a'); g.p(26, 12, 4, 32, '#6b678a'); g.p(8, 10, 24, 4, '#7a7698');
    g.p(12, 16, 1, 27, '#8c88a8'); g.p(28, 14, 1, 29, '#8c88a8');
    // the track: a cool line coming up out of the frame to the board
    for (let y = H - 1; y > 54; y--) g.p(70 + Math.round((H - y) * 0.55), y, 3, 1, '#b9b6dc');
    // the spray, in the accent: a fan thrown off the edge, biggest nearest
    for (let i = 0; i < 9; i++) {
      const t = i / 9;
      g.disc(84 + i * 4, 58 - i * 3.2 + Math.sin(i) * 1.5, Math.max(1, 4 - i * 0.35), i % 3 === 2 ? '#fff6ee' : mix(a, '#fff6ee', t * 0.6));
    }
    // the traveller, cropped by the bottom edge: the board, the robe, the hood, the scarf
    g.p(60, 63, 22, 2, '#2b2531'); g.p(58, 62, 3, 2, '#2b2531'); g.p(81, 61, 3, 2, '#2b2531');
    g.p(66, 46, 9, 17, '#8a2c2a'); g.p(64, 55, 13, 8, '#8a2c2a'); g.p(65, 62, 11, 1, '#5c1c1e');
    g.p(67, 40, 7, 7, '#6c2022'); g.p(69, 43, 3, 2, '#14101a');
    g.p(75, 47, 4, 3, '#8a2c2a'); g.p(78, 45, 3, 3, '#8a2c2a');  // the arm out, for balance
    // the scarf, streaming back and up to the left
    const scarf = [[64, 44], [59, 42], [54, 41], [49, 41], [44, 42], [40, 44]];
    scarf.forEach(([x, y], i) => g.p(x, y, 5, 2, i % 3 === 2 ? '#b9532f' : '#f2e0c2'));
  },

  // SKLTR: green bones in the dark
  bones(g, a) {
    g.p(0, 0, W, H, '#04070a');
    for (let i = 0; i < 40; i++) g.p((i * 53) % W, (i * 31) % H, 1, 1, '#0e2a18');
    g.p(50, 14, 28, 24, a);
    g.p(54, 20, 7, 8, '#04070a');
    g.p(67, 20, 7, 8, '#04070a');
    g.p(58, 32, 12, 3, '#04070a');
    g.p(56, 38, 16, 6, a);
    for (let i = 0; i < 3; i++) g.p(48, 46 + i * 6, 32, 3, '#1f9e3a');
    g.p(30, 44, 14, 3, a); g.p(84, 50, 14, 3, a);
    g.p(28, 40, 4, 8, a); g.p(96, 46, 4, 8, a);
  },

  // Neon Ronin: the box-art shot. A gate framing a stair that climbs away in
  // one-point perspective to whoever is waiting at the top, the ronin at the
  // foot of it with his back to us, a planet sitting low behind the whole
  // thing — Phantasy Star III's composition, lit in neon instead of oils.
  slash(g, a) {
    const VX = 64, VY = 21;                       // the vanishing point
    const yAt = t => VY + 3 + 46 * Math.pow(t, 1.45);
    const halfAt = t => 6 + 36 * Math.pow(t, 1.25);

    // sky: violet overhead ramping to hot magenta down at the horizon
    for (let y = 0; y < H; y++) g.p(0, y, W, 1, mix('#120726', '#5e1150', Math.pow(y / H, 1.4)));
    for (let i = 0; i < 34; i++) {                // stars, and one thing falling
      g.p((i * 47) % W, (i * 29) % 40, 1, 1, i % 5 ? '#6a4a86' : '#e8d9f2');
    }
    g.line(103, 5, 116, 15, '#c9a8e8');
    g.p(116, 15, 2, 2, '#f2e4ff');

    // the planet, huge and low, most of it out of frame
    g.disc(12, 46, 25, '#341856');
    for (let dy = -25; dy <= 25; dy++) {          // one lit limb, facing the glow
      g.p(12 + Math.floor(Math.sqrt(625 - dy * dy)) - 2, 46 + dy, 2, 1, '#a84c96');
    }

    // the glow at the head of the stair — wide and shallow, so it sits on the
    // horizon rather than reading as a moon behind the figure
    for (let r = 20; r > 0; r--) {
      const c = mix('#5e1150', a, 0.05 + (20 - r) * 0.021);
      for (let dy = -r; dy <= r; dy++) {
        const dx = Math.floor(Math.sqrt(r * r - dy * dy) * 1.5);
        g.p(VX - dx, VY + dy * 0.8, dx * 2 + 1, 1, c);
      }
    }

    // the stair as one solid mass, then every riser lit along its front edge
    for (let y = VY + 3; y < H; y++) {
      const hw = halfAt(Math.pow((y - VY - 3) / 46, 1 / 1.45));
      g.p(VX - hw, y, hw * 2, 1, '#150a26');
    }
    for (let i = 1; i <= 12; i++) {
      const t = i / 12, y = yAt(t), hw = halfAt(t);
      g.p(VX - hw, y, hw * 2, 1, mix('#3a1440', a, 0.22 + t * 0.62));
      if (t > 0.4) g.p(VX - hw, y + 1, hw * 2, 1, '#280e2e');
    }
    // two thin beams down the rails. The box art fans light down the stair;
    // at this size anything thicker than a pixel stops being light and starts
    // being a second staircase.
    for (const s of [-1, 1]) {
      for (let i = 0; i <= 40; i++) {
        const t = i / 40, y = yAt(t), x = VX + s * halfAt(t);
        g.p(x, y, 1, 1, mix('#2ae8e0', '#0e4a52', t));
      }
      g.p(VX + s * halfAt(0.5), yAt(0.5), 2, 2, '#bffff8');
    }

    // whoever is waiting up there, and the ring of orbs hanging over them
    g.p(VX - 2, VY - 7, 4, 9, '#bff6f0');
    g.p(VX - 5, VY - 5, 3, 1, '#7ff2ea');
    g.p(VX + 4, VY - 5, 3, 1, '#7ff2ea');
    g.p(VX - 1, VY - 10, 2, 3, '#eafffd');
    for (let i = 0; i < 5; i++) g.p(VX - 8 + i * 4, VY - 15 - (i % 2 ? 2 : 0), 3, 3, i % 2 ? a : '#ff8fd8');

    // The ronin, back to us, at the foot of the stair. The temptation is to
    // make him a black silhouette, and that is exactly what does not work: the
    // stair behind him is already dark, so he disappears into it. The box art
    // gets round this by LIGHTING the cloak — a pale mass against dark steps —
    // so this does the same in violet, with his own colour down one edge and
    // the gate's cyan down the other.
    // He is cropped by the bottom of the frame, and that crop is doing real
    // work: a figure standing fully inside a converging staircase just reads as
    // a runner laid down the middle of it. Cut off at the shoulders' height he
    // is unmistakably in front of the scene, the stair stays whole behind him,
    // and the shape left to read is only head-notch-shoulders — which is the
    // part a person recognises anyway.
    const cx = 58, RIM = mix('#553492', a, 0.95), COLD = '#8ff0f6';
    for (let i = 0; i < 14; i++) {                             // the cloak
      const y = 58 + i, w = 26 + i * 1.1, x0 = cx - w / 2;
      g.p(x0, y, w, 1, mix('#4d2f85', '#2b1a4e', i / 13));     // falling into shadow

      g.p(x0 + w * 0.28, y, 1, 1, '#33205c');                  // two folds hanging
      g.p(x0 + w * 0.7, y, 1, 1, '#33205c');
      g.p(x0, y, 2, 1, RIM);
      g.p(x0 + w - 2, y, 2, 1, '#5fd4de');
    }
    g.p(cx - 12, 54, 24, 4, '#4d2f85');                        // shoulders, narrower
    g.p(cx - 11, 53, 22, 1, RIM);                              // the step that reads
    g.p(cx - 12, 54, 2, 4, RIM);
    g.p(cx + 10, 54, 2, 4, '#5fd4de');
    g.p(cx - 3, 52, 6, 2, '#160c2c');                          // neck
    g.p(cx - 4, 44, 8, 8, '#160c2c');                          // head
    g.p(cx - 3, 43, 6, 1, '#160c2c');                           // crown, rounded off
    g.p(cx - 3, 42, 6, 1, RIM);
    g.p(cx - 4, 43, 1, 1, RIM);
    g.p(cx + 3, 43, 1, 1, COLD);
    g.p(cx - 5, 44, 1, 8, RIM);
    g.p(cx + 4, 44, 1, 8, COLD);
    g.p(cx - 1, 40, 3, 3, '#160c2c');                          // the knot
    g.p(cx - 1, 39, 3, 1, RIM);
    g.line(cx + 10, 55, cx + 19, 48, '#3b2368');               // the sword arm
    g.line(cx + 10, 54, cx + 19, 47, COLD);
    g.p(cx + 19, 46, 3, 3, '#eafffd');                         // the hand on it
    g.line(cx + 21, 47, 106, 13, '#1a8f96');                   // the raised blade
    g.line(cx + 21, 46, 106, 12, '#eafffd');
    g.p(105, 10, 3, 3, '#ffffff');

    // the gate, last, so it frames everything: two piers and the span, with the
    // neon on the inside edge where the light would actually spill from
    for (let y = 0; y < H; y++) {
      // stone, and it has to be lighter than the sky or the gate is just a
      // cyan outline floating in the dark
      const stone = y % 8 === 0 ? '#3d2452' : (y % 8 === 7 ? '#150b22' : '#26153a');
      g.p(0, y, 13, 1, stone);
      g.p(115, y, 13, 1, stone);
      g.p(6, y, 1, 1, y % 16 < 8 ? '#150b22' : '#26153a');     // a course, offset
      g.p(121, y, 1, 1, y % 16 < 8 ? '#26153a' : '#150b22');
      g.p(13, y, 1, 1, '#2ae8e0');
      g.p(114, y, 1, 1, '#2ae8e0');
      g.p(14, y, 1, 1, '#0d3038');
      g.p(113, y, 1, 1, '#0d3038');
    }
    for (let x = 13; x < 115; x++) {
      const ay = 4 + 16 * Math.pow((x - 64) / 51, 2);
      for (let y = 0; y < ay; y++) {
        g.p(x, y, 1, 1, (x + Math.round(ay)) % 9 === 0 ? '#3d2452' : '#26153a');
      }
      g.p(x, ay, 1, 1, '#2ae8e0');
      g.p(x, ay + 1, 1, 1, '#0d3038');
    }
  },

  // Flash Prince: the cover shot, which is a man on the wrong side of a lip.
  //
  // Every one of these games has the same photograph on its box in some form —
  // a small figure with his back to you, dwarfed by somewhere he should not be
  // — so this is that, with the two things the game is doing said at once. The
  // sky blends ACROSS as well as down (jungle violet on the left, sandstone on
  // the right) because the world changing biome under you is the whole idea;
  // and the man is hanging off the front edge with the frame cutting him at the
  // knees, because a figure cropped by the frame is in front of the picture
  // rather than in it. He is lit — pale shirt against black rock. A silhouette
  // here would have vanished into the ledge he is hanging from, which is the
  // mistake Neon Ronin's first pass made.
  ledge(g, a) {
    const INK = '#05060a', BONE = '#c2cede', SUIT = '#2f3d5e', SKIN = '#c89878';
    const STONE = '#c89a58', DEEP = '#1a1008';

    const L = ['#181038', '#2c1442', '#4a1c4e', '#63264a', '#123043'];
    const R = ['#20182c', '#3c2230', '#6e4030', '#9a5a34', '#4a3626'];
    for (let i = 0; i < 5; i++) {
      for (let x = 0; x < W; x += 8) g.p(x, i * 8, 8, 8, mix(L[i], R[i], x / 120));
    }
    g.disc(46, 12, 6, '#d6ff78');                 // the two suns, low and close
    g.disc(60, 19, 3, '#d6ff78');

    // a ridge, and the ground the pylon is standing on
    for (let x = 0; x < W; x++) {
      const y = 38 - Math.round(Math.sin(x * 0.05) * 4 + Math.sin(x * 0.13) * 2);
      g.p(x, y, 1, 46 - y, mix('#0c3040', '#33241a', x / 120));
    }

    // The pylon. It has to be LIGHTER than the sky behind it or it is an
    // outline floating in the dark — the rule Neon Ronin's gate taught. And it
    // has to be TALL: the first pass sat it low and wide and it read as a shed.
    // Egyptian batter, so the wall leans in the whole way up.
    for (let y = 8; y < 47; y++) {
      const xl = 76 + Math.round((47 - y) * 0.2);
      g.p(xl, y, W - xl, 1, STONE);
      g.p(xl, y, 2, 1, mix(STONE, DEEP, 0.5));
      if (y % 8 === 0) g.p(xl + 2, y, W - xl - 2, 1, mix(STONE, DEEP, 0.3));
    }
    g.p(72, 3, W - 72, 6, mix(STONE, '#ffffff', 0.22));        // the lintel
    g.p(72, 9, W - 72, 1, mix(STONE, DEEP, 0.55));
    for (let i = 0; i < 6; i++) g.p(85 + i * 7, 13, 3, 5, mix(STONE, DEEP, 0.62));

    // the doorway, and the light coming out of it that is not firelight
    g.p(92, 21, 26, 26, DEEP);
    for (let y = 24; y < 47; y++) g.p(95, y, 20, 1, mix('#46f0ff', '#0a2c38', (y - 24) / 26));
    g.p(102, 24, 6, 23, '#d6f8ff');

    // the ledge he is over the front of. Not flat black — a couple of lit
    // faces far down in it, so the drop reads as a drop and not as a border.
    g.p(0, 46, W, 26, INK);
    g.p(0, 46, W, 2, mix('#7a5330', '#c89a58', 0.55));
    for (let x = 0; x < W; x += 9) g.p(x + (x % 18 ? 1 : 4), 48, 4, 1, '#2a1c12');
    g.p(8, 62, 20, 1, '#241a14');
    g.p(58, 68, 26, 1, '#241a14');
    g.p(96, 58, 14, 1, '#241a14');

    // And the man. Hands over the lip, arms straight and taking the weight,
    // legs going out of frame at the bottom — the crop is what says he is in
    // front of the picture rather than standing somewhere in it.
    const cx = 38;
    g.p(cx - 10, 43, 5, 5, SKIN);                // the two hands, over the lip
    g.p(cx + 5, 43, 5, 5, SKIN);
    g.p(cx - 9, 47, 4, 10, BONE);                // arms, straight, holding on
    g.p(cx + 5, 47, 4, 10, BONE);
    g.p(cx - 9, 47, 1, 10, mix(BONE, INK, 0.45));
    g.p(cx - 6, 55, 13, 12, BONE);               // the pale shirt: the one lit
    g.p(cx - 6, 55, 13, 2, mix(BONE, '#ffffff', 0.55));  // thing in this corner
    g.p(cx - 6, 55, 2, 12, mix(BONE, INK, 0.4));
    g.p(cx - 5, 66, 12, 6, SUIT);                // and the legs, going off frame
    g.p(cx - 5, 66, 4, 6, mix(SUIT, INK, 0.45));
    g.p(cx - 4, 46, 8, 9, SKIN);                 // head, tipped back to look up
    g.p(cx - 5, 44, 9, 4, '#0d0d14');
    g.p(cx - 5, 46, 2, 5, '#0d0d14');
    g.p(cx + 3, 50, 2, 2, mix(SKIN, INK, 0.35));

    // one frond in from the corner, solid, so the jungle is still in the shot
    g.p(0, 0, 8, 40, INK);
    for (let i = 0; i < 4; i++) {
      const a2 = 0.02 + i * 0.36;
      const len = 36 - i * 4;
      for (let k = 0; k <= 34; k++) {
        const t = k / 34, r = len * t;
        g.disc(3 + Math.cos(a2) * r, -1 + Math.sin(a2) * r + 14 * t * t,
          Math.max(1.3, 3.6 - t * 2.4), INK);
      }
    }
  },

  // The Game of Life: its own treeline, under its own sun
  // Radio Free Helsinki: half a codec screen. Toko's gel on the left reading
  // the wire, the feed itself on the right, and ONE amber line where a
  // bulletin has been decoded — amber is the only warm colour on the dial, and
  // it never shows up until the listener asks what the wording was doing.
  codec(g, a) {
    g.p(0, 0, W, H, '#04070a');
    g.p(4, 5, 120, 62, '#081218');

    // the portrait frame, with codec corner brackets
    g.p(8, 9, 38, 54, '#0a1a1e');
    for (const [x, y, w, h] of [[8, 9, 38, 1], [8, 62, 38, 1], [8, 9, 1, 54], [45, 9, 1, 54]])
      g.p(x, y, w, h, '#1c4a38');
    for (const [x, y] of [[8, 9], [42, 9], [8, 59], [42, 59]]) {
      g.p(x, y, 4, 1, '#7dffb2'); g.p(x === 8 ? x : x + 3, y, 1, 4, '#7dffb2');
    }

    // Toko's gel — the teal blob from toko-drop, sat in the frame
    g.disc(27, 34, 13, '#00806b');
    g.disc(27, 33, 12, '#00ccaa');
    g.p(22, 30, 3, 5, '#08110f');
    g.p(30, 30, 3, 5, '#08110f');
    g.p(23, 28, 2, 2, '#7ff0dd');
    g.p(20, 44, 15, 15, '#00806b');           // shoulders, joined to the head

    // the feed: one line a bulletin, scrolling past
    const runs = [30, 22, 34, 26, 31, 19];
    runs.forEach((w, i) => {
      const y = 11 + i * 8;
      const decoded = i === 2;
      g.p(51, y, 2, 4, decoded ? '#ffb43a' : '#3f9a6e');
      g.p(55, y, w, 2, decoded ? '#ffb43a' : '#7dffb2');
      g.p(55, y + 3, Math.round(w * 0.6), 1, '#1c4a38');
    });

    // the band, in the cabinet's own colour
    let py = 61;
    for (let x = 52; x < 121; x += 2) {
      const y = 61 + Math.round(Math.sin(x * 0.5) * Math.sin(x * 0.13) * 4);
      g.line(x - 2, py, x, y, a);
      py = y;
    }

    // the glass
    for (let y = 5; y < 67; y += 2) g.p(4, y, 120, 1, 'rgba(4,7,10,0.34)');
  },

  treeline(g, a) {
    g.bands(['#7fb2d9', '#93bfdd', '#cfe3ea', '#cfe3ea']);
    g.disc(96, 18, 9, '#f2d98c');
    for (let x = 0; x < W; x += 8) {
      const h = 16 + ((x * 7) % 12);
      g.p(x, H - h, 8, h, '#3d5232');
      g.p(x + 3, H - h - 5, 2, 5, '#3d5232');
    }
    g.p(0, H - 10, W, 10, '#2a3423');
    g.p(58, H - 26, 3, 14, '#6b4f3a');      // one tree apart from the rest
    g.disc(59, H - 30, 8, a);
  },

  // Toko Slime: the big lime cube in the tiled pool, its heart showing, half sawn through
  bathhouse(g, a) {
    for (let y = 0; y < 26; y++) g.p(0, y, W, 1, mix('#4a413c', '#2f2a2a', y / 26));
    for (const x of [4, 30, 82, 108]) { g.p(x, 0, 17, 20, '#e9e4d8'); g.p(x + 8, 0, 1, 20, '#6b625a'); g.p(x, 9, 17, 1, '#6b625a'); }
    g.p(0, 24, W, 3, '#efe7d6'); for (let x = 0; x < W; x += 3) { g.p(x, 27, 3, 2, ['#1f3f47', '#d9743c', '#2f6670', '#e8d9b8'][(x * 7 / 3 | 0) % 4]); g.p(x, 29, 3, 2, ['#2f6670', '#1f3f47', '#e8d9b8', '#1f3f47'][(x * 5 / 3 | 0) % 4]); }
    for (let y = 31; y < H; y++) g.p(0, y, W, 1, mix('#4f8c8d', '#79b3ae', (y - 31) / 41));
    for (let i = -9; i <= 9; i++) g.line(64 + i * 8, 31, 64 + i * 17, H, '#35686c'); for (const y of [36, 43, 52, 63]) g.p(0, y, W, 1, '#35686c');
    // the light it lets through, on the floor
    for (let y = 52; y < 66; y++) { const w = 34 - Math.abs(y - 58) * 2; g.p(76 - w * .3, y, w + 14, 1, mix(a, '#2f7d5c', .45)); } for (const [x, y] of [[92, 56], [98, 59], [88, 61], [104, 57], [96, 63]]) g.p(x, y, 4, 1, '#c8ff8a');
    // the body: side, face, top; the cut along the waist, open on the right
    for (let y = 0; y < 44; y++) { const cut = y > 23 && y < 29, sag = y > 28 ? 2 : 0; if (!cut) { g.p(38 + sag, 13 + y, 10, 1, mix('#2f8f34', '#1d6a2c', y / 44)); g.p(48 + sag, 13 + y, 38, 1, mix('#8cf060', '#3fae38', y / 44)); } else { const w = 12 - (y - 23) * 1.5; g.p(38, 13 + y, 10 + w, 1, '#2f8f34'); } }
    for (let i = 0; i < 6; i++) g.p(38 + i * 1.7, 12 - i, 47 + i * .4, 1, mix('#b8ff8c', '#7ee05a', i / 6)); g.p(50, 14, 34, 1, '#e4ffcc'); g.p(49, 16, 1, 18, '#d2ffb0');
    for (const x of [64, 72, 80]) { g.p(x, 36, 1, 6, '#b8ff8c'); g.p(x - 1, 41, 3, 1, '#7ee05a'); } for (const [x, y] of [[90, 39], [95, 43], [92, 47]]) { g.disc(x, y, 2, a); g.p(x - 1, y - 1, 1, 1, '#f0ffe0'); }
    g.disc(65, 49, 5, '#c9e84a'); g.disc(64, 48, 3, '#f4ff9c');
    // eyes, not happy about it
    for (const [x, y] of [[57, 24], [75, 23]]) { g.disc(x, y, 5, '#ffffff'); g.disc(x - 1, y + 2, 2, '#14181b'); g.p(x + 2, y - 3, 2, 1, '#dfe8e4'); }
    // you, and what you are saying
    g.disc(20, 58, 6, '#c9c4ba'); g.disc(19, 57, 5, '#ffffff'); g.p(21, 55, 1, 3, '#14181b'); g.p(24, 55, 1, 3, '#14181b'); for (const [x, y] of [[29, 53], [36, 48], [43, 43]]) { g.p(x, y, 4, 2, '#ffffff'); g.p(x - 2, y + 2, 2, 1, '#cfe8e4'); }
  },

  // The Game of Life 2.0: a dark room, an open door, and all of it out there
  threshold(g, a) {
    for (let y = 0; y < H; y++) g.p(0, y, W, 1, mix('#0d0f1a', '#1a1626', y / H));
    for (let x = 6; x < W; x += 13) g.p(x, 0, 1, 56, '#15131f');
    g.p(0, 56, W, 16, '#231a22'); for (let y = 58; y < H; y += 4) g.p(0, y, W, 1, '#1a131b');
    // the light the door lets in, spread over the boards
    for (let y = 58; y < H; y++) { const k = (y - 58) / 14; g.p(45 - k * 22, y, 40 + k * 30, 1, mix('#f0c878', '#6b4a3c', k)); if (y % 4 === 2) g.p(45 - k * 22, y, 40 + k * 30, 1, mix('#c99a5c', '#4d352f', k)); }
    const X = 44, Y = 3, w = 42, h = 55;
    for (let y = 0; y < h; y++) g.p(X, Y + y, w, 1, mix(mix('#3f8ccc', '#a9d8e2', y / 26), '#fbe6b4', (y - 20) / 18));
    g.disc(77, 33, 5, '#fff6d4');
    // the balloon, gone up
    for (let y = -7; y <= 8; y++) { const r = y < 0 ? Math.sqrt(49 - y * y) : 7 * Math.cos(y / 9 * 1.4); for (let x = -r | 0; x <= r; x++) g.p(57 + x, 13 + y, 1, 1, Math.abs(y + 1) < 2 ? ((x + 20) % 3 ? '#f4c552' : '#2450a0') : x > 3 ? '#1d3f86' : x < -3 ? '#7fb4e4' : '#3f7cc8'); }
    g.p(55, 24, 5, 3, '#a06c30'); g.p(55, 21, 1, 3, '#6b4420'); g.p(59, 21, 1, 3, '#6b4420');
    for (let x = 0; x < w; x++) { const h1 = 38 - Math.round(3 * Math.sin(x / 7)), h2 = 45 + Math.round(2 * Math.sin(x / 9 + 1)); g.p(X + x, Y + h1, 1, h - h1, '#7fae8c'); g.p(X + x, Y + h2, 1, h - h2, '#5c9a48'); if (x % 3 === 0) g.p(X + x, Y + h2, 1, 1, '#a8cc62'); }
    g.p(62, 47, 6, 11, '#e6cf9e'); g.p(63, 44, 3, 4, '#e6cf9e');
    // blossom leaning in from the right, and what the wind has already taken
    g.line(85, 50, 79, 24, '#4a3036'); g.line(84, 50, 78, 24, '#4a3036'); g.line(80, 30, 72, 22, '#4a3036');
    for (const [x, y, r] of [[82, 16, 5], [77, 21, 5], [83, 25, 4], [73, 24, 3], [79, 12, 4]]) { g.disc(x, y, r, mix(a, '#7a3a5c', .3)); g.disc(x - 1, y - 1, r - 1, a); g.p(x - 2, y - 3, 2, 1, '#fff0f0'); }
    // the frame is lighter than the room, or it is only an outline in the dark
    g.p(X - 4, 0, 4, 58, '#8a5a40'); g.p(X + w, 0, 4, 58, '#5d3b34'); g.p(X - 4, 0, w + 8, 3, '#a87050'); g.p(X - 1, 3, 1, 55, '#e8b47c'); g.p(X + w, 3, 1, 55, '#c98d62');
    for (let i = 0; i < 26; i++) g.p(X + w + 4 + i, 1 + i * .3, 1, 57 + i * .35, i < 1 ? '#c98d62' : i === 25 ? '#2a1c26' : i > 5 && i < 20 ? '#4a2f32' : '#3a2630'); g.disc(112, 40, 1, '#f4c552');
    // someone on the sill, half way out, lit from in front
    g.p(53, 38, 7, 12, '#12101a'); g.p(54, 50, 2, 9, '#12101a'); g.p(58, 49, 2, 8, '#12101a'); g.disc(56, 34, 4, '#12101a'); g.p(60, 35, 1, 13, '#ffe0a0'); g.p(60, 31, 1, 4, '#ffe0a0'); g.p(57, 30, 3, 1, '#ffe0a0'); g.line(52, 40, 49, 46, '#12101a'); g.line(53, 40, 50, 46, '#12101a'); g.p(60, 40, 3, 2, '#12101a'); g.p(62, 37, 2, 4, '#12101a'); g.p(63, 36, 1, 3, '#ffe0a0');
    for (const [x, y] of [[70, 34], [66, 40], [73, 43], [47, 28], [38, 52], [30, 61], [52, 64], [71, 62], [92, 66], [24, 44], [63, 69]]) { g.p(x, y, 2, 1, a); g.p(x, y, 1, 1, '#fff0f0'); }
  },

  // Tiny Hawk: the prism skater on a lit rail, in the near-black park
  prism(g, a) {
    g.p(0, 0, W, H, '#03060c');
    g.p(0, 40, W, 32, '#0e1a28');                       // the flat, barely there
    for (let i = 0; i < 26; i++) {                      // pinpoint lights
      const x = (i * 37) % W, y = (i * 13) % 34;
      g.p(x, y, 1, 1, i % 4 ? '#7fd8ea' : '#e8d9b0');
    }
    g.line(4, 46, 124, 38, a);                          // the rail, glowing
    g.line(4, 47, 124, 39, '#2b6d7a');
    g.line(0, 60, W, 56, '#1b4a5a');                    // a ground marking
    const cx = 60, cy = 34;                             // faceted body
    g.p(cx - 4, cy + 6, 14, 2, '#dff6ff');              // board
    g.p(cx - 2, cy - 2, 5, 8, '#4fd0e0');
    g.p(cx + 3, cy - 4, 5, 9, '#b06ce0');
    g.p(cx + 1, cy - 9, 5, 5, '#e0e06c');
    g.p(cx + 5, cy + 2, 4, 6, '#6ce09a');
    g.p(cx - 1, cy + 3, 4, 5, '#e06c8a');
  },

  // Tiny 2D: the lit lip of the hill, and the fat bird riding it
  lip(g, a) {
    g.bands(['#03060c', '#071522', '#0a2030', '#0a2030']);
    g.disc(102, 16, 7, '#9fd8e8');                      // moon
    const hill = (x) => 42 + Math.sin(x / 26) * 13 + Math.sin(x / 9) * 3;
    for (let x = 0; x < W; x++) {
      const y = hill(x);
      g.p(x, y, 1, H - y, '#061019');                   // the dark mass
      g.p(x, y, 1, 2, a);                               // the glowing lip
      g.p(x, y + 2, 1, 1, '#2b6d7a');
    }
    // The rider is a fat bird, and at nine pixels tall the only things that say
    // so are the beak and the tail — so those get a pixel each and the body
    // gets everything else.
    const sx = 44, sy = hill(44) - 8;
    g.p(sx - 5, sy + 8, 11, 2, '#dff6ff');              // board
    g.p(sx - 2, sy + 6, 3, 2, '#f5d13f');               // feet
    g.p(sx - 3, sy + 2, 7, 5, '#e0483f');               // the mass
    g.p(sx + 1, sy + 3, 3, 4, '#ffcf9e');               // cream belly, in front
    g.p(sx - 6, sy + 2, 3, 2, '#a8322c');               // tail, out the back
    g.p(sx - 1, sy - 2, 5, 4, '#e0483f');               // head
    g.p(sx + 4, sy - 1, 2, 2, '#f5d13f');               // beak
    g.p(sx + 1, sy - 1, 1, 1, '#f7f3ea');               // eye
    g.p(sx, sy - 4, 2, 2, '#a8322c');                   // tuft
  },

  // Kindling: a small thing keeping a fire, seen from behind it.
  //
  // Two passes were thrown away to get here, and both failed the same way: they
  // put the creature in the middle of the room facing us, which is a picture of a
  // character. This game is not about a character, it is about how much of a room
  // one small light can hold — so the composition is the FIRE, at full brightness,
  // with the creature between us and it, cropped by the bottom of the frame.
  //
  // That crop is what makes it foreground rather than a sprite standing in a
  // scene (the lesson Neon Ronin's gate and Hyper Dagger's jaws both paid for),
  // and being between us and the light is what lets it be dark without being a
  // hole in the picture: it is rimmed in ember down the fire side and in cold
  // window-light down the other, which is the two-colour rim rule.
  //
  // The idiom is the house one. The wall is flat horizontal bars with hard seams
  // (a 2600 changes colour once per scanline, so firelight on plaster is banding,
  // never a gradient) and the light on the floor is four stepped tones fanning
  // out of the hearth — a wedge, because a full-width band reads as furniture.
  hearth(g, a) {
    // THE BONFIRE CAMP. Redrawn for the art pass (2026-08-17): the cabinet used
    // to advertise a cozy interior — a mantel, a stone hearth, a window — and
    // the game has not been that since the pivot. A marquee for a room the game
    // does not have is worse than no marquee, because it is a promise.
    //
    // Staged off the approved scene sheets, same as the game: tree cropped
    // left, ruined arch as the framing device, fire left of centre, the
    // companion cropped by the bottom edge, castle on the horizon.
    //
    // The house rules the other covers were built on all still apply. The sky
    // is flat horizontal bars with hard seams, because a 2600 changes colour
    // once per scanline and a night sky is banding, never a gradient. The arch
    // is LIGHTER than the sky behind it — a framing device darker than its
    // background is an outline floating in the void, which is the mistake this
    // rack has made before. And the companion is cropped by the frame, which is
    // what makes a foreground figure read as foreground rather than as a small
    // thing standing in the middle distance.
    const SKY = ['#0d1730', '#111c39', '#152242', '#1a284c', '#203055', '#26375e'];
    SKY.forEach((c, i) => g.p(0, i * 7, W, 7, c));
    g.p(0, 42, W, 3, '#2a3a5c');

    // the moon, and the one bright thing that is not the fire
    g.disc(105, 11, 6, '#dfe8f2');
    g.disc(103, 9, 2, '#bcc9dc');
    for (let i = 0; i < 9; i++) g.p(70 + ((i * 17) % 56), 3 + ((i * 11) % 26), 1, 1, '#cfe4ea');

    // the castle on its hill: a silhouette with two windows lit, a long way off
    g.p(86, 30, 22, 15, '#22304c');
    g.p(100, 24, 6, 12, '#22304c');
    g.p(105, 24, 1, 12, '#33415f');
    for (let i = 0; i < 4; i++) g.p(88 + i * 4, 28, 2, 2, '#22304c');
    g.p(102, 28, 1, 2, a);
    g.p(91, 35, 1, 2, '#b2481c');

    // the treeline, closing the horizon
    for (let x = 60; x < W + 6; x += 5) {
      const h = 9 + (x % 3) * 4;
      for (let i = 0; i < h; i++) {
        const half = Math.max(1, Math.round((i / h) * h * 0.42));
        g.p(x - half, 45 - h + i, half * 2 + 1, 1, '#0b1220');
      }
    }
    // the ground. Its top edge is RAGGED: a straight line all the way across
    // read as the lip of a shelf with the camp standing on it.
    for (let x = 0; x < W; x++) {
      const y0 = 45 + Math.round(Math.sin(x * 0.21) + Math.sin(x * 0.07) * 1.5);
      g.p(x, y0, 1, H - y0, '#141b18');
    }

    // THE ARCH — the framing device, and the fire is seen through it
    const acx = 52, spring = 30, rOut = 17, rIn = 12;
    for (let y = spring - rOut; y < 52; y++) {
      let out, inn;
      if (y < spring) {
        const dy = spring - y;
        out = Math.sqrt(Math.max(0, rOut * rOut - dy * dy));
        inn = dy <= rIn ? Math.sqrt(Math.max(0, rIn * rIn - dy * dy)) : 0;
        if (out <= 0.5) continue;
      } else { out = rOut; inn = rIn; }
      for (const side of [-1, 1]) {
        for (let d = Math.round(inn); d < Math.round(out); d++) {
          const px = acx + side * d;
          if ((((px * 37) ^ (y * 91)) >>> 3) % 100 > 93) continue;      // a stone gone
          // blocks, 4x3, courses offset — texture is a value step, never a line
          const by = Math.floor(y / 3), bx = Math.floor((px + (by % 2) * 2) / 4);
          const k = (((bx * 7369) ^ (by * 3121)) >>> 0) % 3;
          const joint = ((px + (by % 2) * 2) % 4 === 3) || (y % 3 === 2);
          const ramp = ['#39445a', '#4a5668', '#5c6878'];
          g.p(px, y, 1, 1, joint ? '#2a3346' : ramp[k]);
        }
      }
    }
    for (let ang = -0.95; ang <= 0.95; ang += 0.05) {   // moss on the top only
      const px = Math.round(acx + Math.sin(ang) * (rOut - 1));
      const py = Math.round(spring - Math.cos(ang) * (rOut - 1));
      if (((px * 9176) ^ py) % 3 === 0) continue;
      g.p(px, py, 1, 2, '#3f5936');
    }

    // the big tree, cropped by the top-left corner, with the banner on it
    for (let y = 0; y < H; y++) {
      const wd = 11 + Math.round((y / H) ** 3 * 8);
      for (let x = 0; x < wd; x++) g.p(x, y, 1, 1, ((x * 5) ^ (y >> 3)) % 4 > 1 ? '#33251b' : '#472f1e');
    }
    for (const [cx2, cy2, cr] of [[4, 2, 15], [20, 0, 12], [10, 14, 10]]) g.disc(cx2, cy2, cr, '#16241a');
    g.p(11, 14, 12, 2, '#5a3f26');                      // the beam
    for (let i = 0; i < 18; i++) {
      const tear = i > 13 ? (i - 13) * 2 : 0;
      g.p(15, 16 + i, 8 - tear, 1, i % 6 === 5 ? '#3f1c26' : '#6e2c3a');
    }
    g.p(17, 22, 4, 1, '#c08b3e'); g.p(18, 20, 2, 6, '#c08b3e');   // the sigil

    // the ground light: a wedge out of the fire, four stepped tones, because a
    // full-width band reads as furniture rather than as firelight
    const POOL = ['#6b5330', '#4c3a1f', '#332714', '#20190e'];
    for (let y = 45; y < H; y++) {
      const k = (y - 45) / (H - 45);
      const w2 = Math.round(64 - k * 22), x0 = Math.round(18 - k * 14);
      g.p(x0, y, w2, 1, POOL[Math.min(3, Math.floor(k * 4.4))]);
    }

    // THE FIRE — the brightest thing on the cabinet by a wide margin
    const fx = 46, base = 52;
    for (let i = 0; i < 5; i++) {
      g.disc(fx - 8 + i * 4, base + 2, 3, '#333f50');
      g.p(fx - 9 + i * 4, base - 1, 3, 1, '#6b5330');
    }
    // THREE tongues, not one. A single tapered stack is a shape, and fire is
    // not a shape — it is several arguing. One cone with a smooth taper is the
    // shape a traffic cone has, which is what the first cut of this drew.
    const tongue = (x, h, wide, phase) => {
      for (let i = 0; i < h; i++) {
        const k = i / h;
        const sway = Math.sin(phase + k * 5) * (0.8 + k * 3.4);
        const bw = Math.max(1, Math.round(wide * (1 - k * k * 0.95) * (1 - k * 0.35)));
        const col = k < 0.16 ? '#fff2cf' : k < 0.44 ? '#ffc768' : k < 0.76 ? a : '#b2481c';
        g.p(x - bw / 2 + sway * k, base - 1 - i, bw, 1, col);
      }
    };
    // Narrow and TALL. At 128px across, a 12px-wide flame is fatter than it is
    // hot: the white core sits at the base, so a wide core is a white brick with
    // a taper on it. Flame is a vertical.
    tongue(fx, 25, 8, 0);
    tongue(fx + 4, 15, 5, 2.1);
    tongue(fx - 5, 12, 4, 4.3);
    for (let i = 0; i < 5; i++) g.p(fx + 5 + i * 2, 30 - i * 4, 1, 1, '#ffe6a8');   // sparks

    // EMBER, cropped by the bottom of the frame and turned toward the fire.
    // It is a dark body in a dark picture, so it gets the two-colour rim the
    // rack learned on Neon Ronin: ember down the fire side, cold moonlight down
    // the other. Without both it is a hole where the hero should be.
    const cx = 88, DARK = '#1c2333', MID = '#2f3950';
    const bodyW = y => Math.round(9 + (y - 54) * 0.7);
    for (let y = 54; y < H; y++) {
      const w2 = bodyW(y), in_ = y < 57 ? (57 - y) * 2 : 0;
      g.p(cx - w2 + in_, y, (w2 - in_) * 2, 1, DARK);
    }
    g.disc(cx, 47, 10, DARK);                           // the big head
    for (const side of [-1, 1]) {                       // the horns
      for (let i = 0; i < 14; i++) {
        const k = i / 13;
        const hx = Math.round(cx + side * Math.sin(k * 1.35) * 8);
        const hy = Math.round(38 - k * 11);
        const wd = Math.max(1, Math.round(3 - k * 2.2));
        g.p(hx - (side < 0 ? wd - 1 : 0), hy, wd, 2, k < 0.45 ? '#8f7c5c' : '#c7b189');
      }
    }
    g.p(cx - 12, 53, 24, 3, '#7e2a2a');                 // the scarf
    g.p(cx - 12, 53, 12, 1, '#a8402f');
    for (const dx of [-6, 2]) {                         // the eyes
      g.p(cx + dx, 45, 4, 4, '#e8eef4');
      g.p(cx + dx, 46, 3, 3, '#12141c');
      g.p(cx + dx, 45, 1, 1, '#ffffff');
    }
    for (let y = 37; y < H; y++) {                      // the two rims
      let lit = -1, dark = -1;
      for (let x = 66; x < 116; x++) {
        const dxh = x - cx, dyh = y - 47;
        const ink = (dxh * dxh + dyh * dyh <= 100) || (y >= 54 && Math.abs(x - cx) <= bodyW(y) - (y < 57 ? (57 - y) * 2 : 0));
        if (ink && lit < 0) lit = x;
        if (ink) dark = x;
      }
      if (lit < 0) continue;
      g.p(lit, y, 1, 1, a);
      g.p(lit + 1, y, 1, 1, '#8f5a2e');
      g.p(dark, y, 1, 1, '#4a5f6b');
    }

    // brambles cropping the bottom-right corner, in silhouette
    for (let i = 0; i < 7; i++) {
      const bx = 112 + i * 4, h = 8 + (i % 3) * 6;
      for (let k = 0; k < h; k++) g.p(bx + Math.round(Math.sin(k * 0.5 + i) * 2), H - k, 2, 1, '#05070b');
    }
  },

  // 20/20: the chart, getting away from you
  optotype(g, a) {
    g.p(0, 0, W, H, '#f2efe6');
    g.p(0, 0, W, 6, '#dcd6c8');
    const E = (x, y, s, c) => {
      g.p(x, y, s * 5, s, c);
      g.p(x, y, s, s * 5, c);
      g.p(x, y + s * 2, s * 4, s, c);
      g.p(x, y + s * 4, s * 5, s, c);
    };
    E(10, 16, 6, '#1a1a1a');
    E(52, 20, 4, '#1a1a1a');
    E(78, 24, 3, '#3a3a3a');
    E(96, 26, 2, '#5a5a5a');
    E(110, 28, 1, '#7a7a7a');
    g.p(8, 58, 112, 2, '#c8c2b4');
    g.p(8, 62, 40, 4, a);
  },

  // Eeri: the worksite as a stage set. The scaffold is the frame and it is a
  // solid mass, not an outline; the machine is cropped at the right edge so
  // it reads as foreground; its bucket hangs over the kid, who is lit —
  // hard hat and vest — against the dug ground. Master System register:
  // flat fills inside a hard black line.
  // Eeri (Godot): the browser cabinet's cover is a wide SITE; this one is the
  // DIORAMA BOX, because what the port added is LIGHT. The browser build
  // renders unlit — three.js MeshBasicMaterial has nothing to light — and
  // bakes its depth haze into the paintings. The port lights the actors for
  // real and lets them throw contact shadows into a painted set, which is
  // ART_BRIEF's 80% reference asking by name for "soft friendly light".
  // A lit figure in a built set is exactly what the other cabinet cannot show.
  diorama(g, a) {
    const INK = '#1a1410', CARD = '#c9a678', CARD_DK = '#9d7c53';
    const WALL = '#e7d9bd', WALL_SH = '#bda88a';

    g.p(0, 0, W, H, '#12161d');                                 // the dark around the box

    // THE BOX: a shallow stage, walls cropped by the frame so it reads as a
    // set you are looking INTO rather than a picture hung flat.
    g.p(6, 4, 116, 56, WALL);                                   // back wall
    g.p(6, 4, 10, 56, WALL_SH);                                 // left wall, in shade
    g.p(112, 4, 10, 56, mix(WALL, '#ffffff', 0.18));            // right wall, lit
    g.p(6, 52, 116, 16, CARD);                                  // the floor boards
    for (let x = 10; x < 122; x += 9) g.p(x, 52, 1, 16, CARD_DK);
    g.p(6, 52, 116, 1, CARD_DK);                                // the floor line

    // THE KEY, from upper-left: a warm wash down the back wall, and the
    // corner it does not reach left cool. One light, stated.
    for (let i = 0; i < 7; i++) {
      g.p(16, 4 + i * 4, 60 - i * 6, 4, mix('#fff0cf', WALL, 0.35 + i * 0.09));
    }
    g.p(96, 4, 16, 34, mix(WALL, '#6f7f96', 0.30));             // the cool corner

    // Set dressing, kept to two pieces so the figure stays the subject.
    g.p(24, 34, 16, 18, mix(a, INK, 0.28));                     // a hoarding panel
    g.p(24, 34, 16, 2, mix(a, '#ffffff', 0.35));                // its lit top edge
    g.p(88, 40, 18, 12, '#8fa0ae');                             // a stack of pipe
    for (let i = 0; i < 3; i++) g.disc(92 + i * 7, 46, 3, '#6f8092');

    // THE SHADOW: long, hard-edged and thrown to the lower-right, away from
    // the key. It is the whole point of the cover, so it is drawn before the
    // figure and given more room than the figure itself.
    g.p(62, 56, 26, 4, mix(CARD, INK, 0.42));
    g.p(60, 54, 12, 3, mix(CARD, INK, 0.34));

    // EERI, small in the box and lit from the left: olive cap with its
    // spikes, navy tee, machine-yellow wellies. Cropped by nothing — he is
    // the subject, and the room is what he is standing in.
    g.p(56, 30, 10, 12, '#2e3a5c');                             // tee
    g.p(56, 30, 4, 12, mix('#2e3a5c', '#ffffff', 0.22));        // lit side
    g.p(58, 42, 3, 6, '#3c4358'); g.p(62, 42, 3, 6, '#3c4358'); // legs
    g.p(57, 48, 5, 3, '#ffb01f'); g.p(61, 48, 5, 3, '#ffb01f'); // wellies
    // The cap must not eat the face. Drawn first cut, its disc covered all
    // but three pixels of the head and he read as a green lump — so the cap
    // sits HIGHER and SMALLER than the skull, which is how a cap actually
    // sits, and leaves a face to put an eye in.
    g.disc(61, 27, 6, '#f0c9a4');                               // head
    g.disc(61, 21, 5, '#8a9a4e');                               // cap crown
    g.p(56, 21, 10, 3, '#8a9a4e');                              // its band
    g.p(65, 22, 6, 2, '#6f7d3f');                               // the peak, forward
    for (let i = 0; i < 3; i++) g.disc(58 + i * 3, 16, 2, '#6f7d3f');  // spikes
    g.p(63, 27, 2, 2, INK);                                     // eye
    g.p(63, 31, 3, 1, mix('#f0c9a4', INK, 0.45));               // the line mouth
  },

  // Eeri as he is now: the dinosaur helmet, in the cab of his digger, on the
  // farm. Cut card and stitching, like the game.
  dinodig(g, a) {
    const INK = '#2a1c14', HI = mix(a, '#ffffff', 0.4), LO = mix(a, '#7a3c00', 0.45);
    // a paper sky, peach at the top
    for (let i = 0; i < 6; i++) g.p(0, i * 8, W, 8, mix('#f3b48c', '#fde6c8', i / 5));
    g.disc(33, 11, 6, '#fff4d8');
    g.p(58, 7, 16, 3, '#fff7ea'); g.p(62, 4, 8, 3, '#fff7ea');
    // hills: card laid on card, each with its stitched edge
    const hill = (cx, r, y, c) => { for (let x = 0; x < W; x++) { const d = (x - cx) / r, h = Math.round(y + d * d * 14); if (h < 60) { g.p(x, h, 1, 60 - h, c); if (x % 4 < 2) g.p(x, h + 2, 1, 1, mix(c, '#ffffff', 0.45)); } } };
    hill(96, 46, 27, '#9cc4a0'); hill(26, 40, 31, '#e2b45c'); hill(118, 44, 38, '#d99a48');
    // the red barn, cropped by the left edge
    const R = '#d03a2c', RD = '#a82820', CR = '#fdecc8';
    for (let i = 0; i < 12; i++) g.p(0, 14 + i, 13 + Math.round(i * 1.5), 1, i < 2 ? CR : R);
    g.p(0, 26, 32, 32, R); for (let x = 3; x < 32; x += 5) g.p(x, 26, 1, 32, RD);
    g.p(0, 26, 34, 2, CR); g.p(30, 28, 2, 30, CR);
    g.p(0, 36, 23, 22, CR); g.p(0, 38, 21, 20, '#5a2c1c');
    g.p(0, 47, 19, 11, '#e8b23c'); g.p(2, 44, 12, 4, '#f6cf62'); g.p(0, 51, 19, 1, '#b87f22');
    g.disc(11, 21, 3, CR);
    // the ground: grass lip, then dug earth in waves
    g.p(0, 57, W, 15, '#b8743c'); g.p(0, 57, W, 3, '#4fae3c');
    for (let x = 0; x < W; x += 3) g.p(x, 56 - (x * 7 % 3 ? 0 : 1), 2, 2, '#6cc84c');
    for (let x = 0; x < W; x++) g.p(x, 65 + Math.round(Math.sin(x / 7) * 1.4), 1, 7, '#8a4c28');
    // the digger
    const arm = (x0, y0, x1, y1, w, c) => { for (let k = -w; k <= w; k++) { g.line(x0, y0 + k, x1, y1 + k, c); g.line(x0 + k, y0, x1 + k, y1, c); } };
    arm(82, 44, 104, 22, 3, INK); arm(82, 44, 104, 22, 2, a); g.line(83, 41, 103, 21, HI);
    arm(104, 22, 114, 38, 3, INK); arm(104, 22, 114, 38, 2, a);
    g.disc(104, 22, 3, INK); g.disc(104, 22, 1, HI);
    for (let i = 0; i < 11; i++) g.p(106 + (i >> 1), 37 + i, 16 - i, 1, INK);          // bucket
    for (let i = 0; i < 8; i++) g.p(108 + (i >> 1), 38 + i, 12 - i, 1, '#7d8896');
    g.p(111, 48, 2, 3, '#7d8896'); g.p(115, 48, 2, 3, '#7d8896');
    g.p(44, 51, 44, 10, INK); g.p(42, 53, 48, 6, INK);                                 // tracks
    for (let x = 48; x < 88; x += 9) { g.disc(x, 56, 3, '#6f7884'); g.p(x, 56, 1, 1, '#d8dee6'); }
    g.p(43, 42, 46, 10, INK); g.p(44, 43, 44, 8, a); g.p(44, 43, 44, 2, HI); g.p(44, 49, 44, 2, LO);
    g.p(41, 38, 9, 12, INK); g.p(42, 39, 7, 10, LO);
    g.p(50, 14, 31, 4, INK); g.p(51, 15, 29, 2, a); g.p(62, 11, 6, 3, '#ff7a2c');      // roof, lamp
    g.p(51, 18, 3, 24, INK); g.p(52, 18, 1, 24, a); g.p(77, 18, 3, 24, INK); g.p(78, 18, 1, 24, a);
    g.p(54, 18, 23, 24, '#b4d8d4');
    // Eeri: big head, the helmet with the green spikes, dark overalls
    const SK = '#ffd9b4', OL = '#93994e', OD = '#6c7238';
    g.p(58, 36, 14, 6, '#2c3a4a'); g.p(70, 36, 6, 3, '#2c3a4a'); g.p(75, 35, 2, 3, SK);
    g.p(57, 27, 17, 10, INK); g.p(58, 27, 15, 9, SK); g.p(59, 36, 12, 1, INK);
    g.p(56, 22, 19, 6, INK); g.p(58, 20, 14, 3, INK);
    g.p(57, 23, 17, 4, OL); g.p(59, 21, 12, 3, OL); g.p(60, 21, 7, 1, mix(OL, '#ffffff', 0.4)); g.p(57, 26, 21, 2, OD);
    [[57, 20], [62, 17], [67, 18]].forEach(([x, y]) => { g.p(x, y + 1, 4, 3, '#3f9a3c'); g.p(x + 1, y, 2, 1, '#62c04c'); });
    g.p(66, 29, 2, 4, INK); g.p(71, 29, 2, 4, INK); g.p(63, 33, 2, 1, '#f39a86'); g.p(67, 33, 1, 1, '#b4503c'); g.p(68, 34, 3, 1, '#b4503c'); g.p(71, 33, 1, 1, '#b4503c');
    // gold nuts to go and get, over the top of the arm
    [[90, 12], [104, 8], [118, 12]].forEach(([x, y]) => { [2, 3, 4, 4, 4, 3, 2].forEach((w, i) => g.p(x - w, y - 3 + i, w * 2 + 1, 1, '#8a5200')); [2, 3, 3, 3, 2].forEach((w, i) => g.p(x - w, y - 2 + i, w * 2 + 1, 1, i ? '#ffcf30' : '#fff3b0')); g.p(x - 1, y - 1, 3, 3, '#8a5200'); });
  },

  worksite(g, a) {
    const INK = '#1a1410', DK = mix(a, INK, 0.34), STEEL = '#7a8a9a', STEEL2 = '#5f7080';
    const HOR = 50;

    // sky: flat bands, brightest at the horizon
    for (let i = 0; i < 6; i++) g.p(0, i * 9, W, 9, mix('#3f9ee4', '#a9dcf3', i / 5));
    g.disc(102, 13, 6, '#f4faff');
    g.p(16, 11, 15, 3, '#f4faff'); g.p(20, 8, 8, 3, '#f4faff');   // flat clouds
    g.p(60, 21, 12, 3, '#e8f5ff');

    // skyline, pushed toward the sky — the diorama's air
    const far = '#9dc0d6', far2 = '#b0cfe2';
    [[24, 30], [34, 22], [44, 34], [58, 26], [70, 38], [82, 30], [96, 24], [108, 33]]
      .forEach(([x, h], i) => {
        g.p(x, HOR - h, 11, h, i % 2 ? far : far2);
        g.p(x, HOR - h, 4, h, mix(far2, '#ffffff', 0.25));         // lit left face
      });
    g.p(88, 6, 2, 44, far);                                        // tower crane mast
    g.p(64, 6, 44, 2, far);                                        // its jib
    g.p(76, 8, 1, 7, far); g.p(75, 15, 3, 3, far);                 // hoist + hook

    // the ground: dug earth with the green lip that means "you can stand here"
    g.p(0, HOR, W, H - HOR, '#8a6242');
    g.p(0, HOR, W, 2, '#3cc85a');
    g.p(0, 60, W, 12, '#6e4c32');

    // THE FRAME: a scaffold bay, solid, cropped by the left edge
    g.p(0, 0, 7, 62, STEEL2); g.p(13, 0, 6, 62, STEEL2);
    g.p(0, 17, 19, 4, '#a87c52'); g.p(0, 37, 19, 4, '#a87c52');    // planks
    g.p(0, 21, 19, 1, INK); g.p(0, 41, 19, 1, INK);
    for (let y = 6; y < 58; y += 12) { g.p(4, y, 2, 2, INK); g.p(16, y, 2, 2, INK); }
    g.p(19, 24, 10, 3, mix(a, INK, 0.1));                          // a hoarding panel

    // THE MACHINE: cropped at the right edge, bucket swung over the kid
    g.p(74, 56, 54, 12, INK);                                      // tracks
    g.p(76, 58, 50, 8, '#26221c');
    for (let x = 80; x < 124; x += 10) g.disc(x, 62, 3, STEEL);
    g.p(78, 52, 48, 5, STEEL2);                                    // deck
    g.p(82, 36, 46, 17, INK);                                      // house, outlined
    g.p(84, 38, 42, 14, a);
    g.p(84, 38, 42, 4, mix(a, '#ffffff', 0.22));                   // lit top face
    g.p(112, 30, 14, 8, DK);                                       // counterweight
    g.p(90, 28, 3, 8, '#26221c');                                  // exhaust
    for (let x = 88; x < 118; x += 9) g.p(x, 46, 2, 2, INK);       // the bolt motif

    // boom → stick → bucket, sweeping left and down over the kid
    const arm = (x0, y0, x1, y1, w, c) => {
      for (let k = -w; k <= w; k++) g.line(x0, y0 + k, x1, y1 + k, c);
    };
    arm(86, 40, 62, 20, 3, INK); arm(86, 40, 62, 20, 2, a);
    arm(62, 20, 56, 30, 3, INK); arm(62, 20, 56, 30, 2, a);
    // the bucket: open at the top, tapered, teeth down — a bucket has to be
    // a bucket at this size or it reads as a box hanging off a stick
    g.p(50, 30, 13, 2, INK);
    g.p(51, 31, 11, 1, '#26221c');                                 // the open mouth
    g.p(50, 32, 13, 5, INK); g.p(51, 33, 11, 3, STEEL);
    g.p(52, 37, 9, 2, INK); g.p(53, 38, 7, 1, STEEL2);             // taper
    g.p(53, 39, 2, 2, STEEL2); g.p(56, 39, 2, 2, STEEL2); g.p(59, 39, 2, 2, STEEL2);
    g.p(52, 53, 10, 2, mix('#8a6242', INK, 0.3));                  // its shadow, on the dirt

    // THE KID: small, lit, with somewhere to be — hat and vest carry him
    const kx = 32;
    g.p(kx, 44, 4, 6, '#3a4a5c'); g.p(kx + 5, 44, 4, 6, '#3a4a5c'); // legs
    g.p(kx - 1, 48, 5, 2, INK); g.p(kx + 5, 48, 5, 2, INK);         // boots
    g.p(kx - 1, 36, 11, 9, INK);                                    // body outline
    g.p(kx, 37, 9, 7, '#ff7a1a');                                   // hi-vis vest
    g.p(kx, 40, 9, 2, '#f4faff');                                   // its band
    g.p(kx + 1, 30, 7, 7, '#f2c9a0');                               // head
    g.p(kx + 1, 30, 7, 1, INK);
    g.p(kx + 5, 33, 2, 2, INK);                                     // one eye
    g.p(kx + 1, 26, 7, 4, a);                                       // the hard hat
    g.p(kx - 1, 29, 11, 2, DK);                                     // its brim
    g.p(kx + 3, 52, 5, 2, mix('#8a6242', INK, 0.3));                // his shadow
  },
  // ── the flow twins ─────────────────────────────────────────────────────
  // One city drawn twice — Piritori by night, Toko Move by day — so the two
  // cabinets say on the shelf what the code says underneath: same geometry,
  // opposite weather. The diagram is the subject AND the framing device: fat
  // route lines crop at the frame (foreground), stops sit lighter than the
  // paper behind them, and the one thing happening differs per cover.
  padmap(g, a) {
    // the room, not the map: dark, and lit only by the screen
    for (let y = 0; y < H; y++) g.p(0, y, W, 1, mix('#0a0c10', '#05070a', y / H));
    // the glow the tube throws on the wall, FIRST and symmetric — drawn as
    // rings growing outward from the set so it never steps off one corner.
    // The first cut walked the rectangle's origin and left a grey wedge in the
    // top-left that read as a rendering fault rather than light.
    for (let i = 10; i > 0; i--) {
      const t = i / 10;
      g.p(12 - i * 2, 6 - i * 1.6, 104 + i * 4, 50 + i * 3.2, mix('#0a0c10', '#131a24', 1 - t));
    }
    // the set, standing on the floor — a fat bezel with the picture inside it,
    // and it is LIGHTER than the wall so the frame reads as a frame rather
    // than an outline floating in the void
    g.p(12, 6, 104, 50, '#2a2f38');
    g.p(14, 8, 100, 46, '#131820');
    // the SAME Kallio geometry as the pair above, squeezed into the picture
    const M = (x, y) => [16 + x * 0.75, 10 + y * 0.58];
    const fat = (pts, c) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, ay] = M(...pts[i]), [bx, by] = M(...pts[i + 1]);
        for (let o = 0; o < 2; o++) g.line(ax, ay + o, bx, by + o, c);
      }
    };
    fat([[18, 4], [18, 30], [52, 64], [88, 64]], '#146a70');
    fat([[4, 66], [46, 66], [96, 16], [124, 16]], '#e2dccd');
    fat([[70, 4], [96, 30]], '#2c5a3a');
    for (const [x, y] of [[18, 30], [46, 66], [124, 16]]) {
      const [cx, cy] = M(x, y); g.disc(cx, cy, 2, '#8c8778'); g.disc(cx, cy, 1, '#0b0e13');
    }
    const [px, py] = M(96, 16);
    g.disc(px, py, 3, '#e2dccd'); g.disc(px, py, 1, '#0b0e13');
    for (let i = 0; i < 14; i++) {
      const t = i / 14 * Math.PI * 2;
      g.p(px + Math.cos(t) * 7 * 1.3, py + Math.sin(t) * 7, 1, 1, '#ff7a1a');
    }
    // scanlines, so the picture is a PICTURE and not a second map
    for (let y = 9; y < 54; y += 3) g.p(14, y, 100, 1, '#0d1219');
    // the pad, cropped by the bottom edge — cropping is what makes it read as
    // foreground rather than a diagram of a controller
    g.p(38, 60, 52, 12, '#1e242c');
    g.p(34, 62, 60, 8, '#1e242c');
    g.disc(48, 65, 4, '#11161d'); g.disc(48, 65, 2, a);
    g.disc(80, 65, 4, '#11161d'); g.disc(80, 65, 2, a);
    // the d-pad, four ticks, and the two face buttons in the accent
    g.p(38, 64, 6, 2, '#3a424d'); g.p(40, 62, 2, 6, '#3a424d');
    g.p(88, 62, 2, 2, '#e2dccd'); g.p(92, 65, 2, 2, '#e2dccd');
  },

  nightmap(g, a) {
    // charcoal paper with the water pulling cold at the bottom-left
    for (let y = 0; y < H; y++) g.p(0, y, W, 1, mix('#12161c', '#0b0e13', y / H));
    for (let y = 56; y < H; y++) g.p(0, y, 40 - (y - 56) * 1.4, 1, '#17242f');
    // corridors nobody has built on: faint dashes
    for (let x = 8; x < W; x += 8) g.p(x, 14, 3, 1, '#1d242e');
    for (let x = 4; x < W; x += 8) g.p(x, 50, 3, 1, '#1d242e');
    // the arterial, bottom-left to top-right, 45° bend — fat, bone white
    const art_ = [[4, 66], [46, 66], [96, 16], [124, 16]];
    const fat = (pts, c) => { for (let i = 0; i < pts.length - 1; i++) for (let o = 0; o < 2; o++) g.line(pts[i][0], pts[i][1] + o, pts[i + 1][0], pts[i + 1][1] + o, c); };
    fat([[18, 4], [18, 30], [52, 64], [88, 64]], '#146a70');    // a cold cross line
    fat(art_, '#e2dccd');
    fat([[70, 4], [96, 30]], '#2c5a3a');                        // a spur
    // stops: discs LIGHTER than the paper, dark cores — bends and ends
    for (const [x, y] of [[18, 30], [46, 66], [70, 4], [124, 16]]) { g.disc(x, y, 3, '#8c8778'); g.disc(x, y, 1, '#0b0e13'); }
    // Piritori itself, where the arterial breaks upward: ringed by a patrol
    const px = 96, py = 16;
    g.disc(px, py, 4, '#e2dccd'); g.disc(px, py, 2, '#0b0e13');
    for (let i = 0; i < 16; i++) { const t = i / 16 * Math.PI * 2; g.p(px + Math.cos(t) * 9 * 1.3, py + Math.sin(t) * 9, 1, 1, '#ff7a1a'); }
    // the queue: a fan of tiny marks waiting beside the square
    for (let i = 0; i < 7; i++) g.p(px - 16 - (i % 3) * 4, py + 6 + ((i * 5) % 11), 1, 2, '#b9b2a0');
    // one thing happening: the consignment, magenta, halfway up the climb —
    // somewhere to be, and a trail saying which way it is going
    g.p(66, 45, 3, 3, '#F0027F');
    g.p(61, 51, 2, 2, '#7a1a4a'); g.p(57, 55, 1, 1, '#4a1230');
  },
  // Toko Move: the sheet on the table, and a train crossing the water
  metro(g, a) {
    // The table first, and it is DARKER than the paper. The sheet is the
    // framing device, and a frame only reads as one when it is a step away in
    // value from what is behind it — this cover has exactly one step of depth
    // and that is the whole trick.
    for (let y = 0; y < H; y++) g.p(0, y, W, 1, mix('#c9c2b0', '#a89f8d', y / H));

    // the sheet, running off the right and the bottom: cropped, so it sits in
    // FRONT rather than floating in the middle of the table
    const SX = 8, SY = 6;
    g.p(SX - 2, SY - 2, W, H, '#857f6d');
    for (let y = SY; y < H; y++) g.p(SX, y, W - SX, 1, mix('#f7f4eb', '#e7e2d2', (y - SY) / (H - SY)));

    // the river: one flat colour per scanline with a hard edge either side,
    // which is the Atari constraint and also just how a printed map does water
    for (let y = SY; y < H; y++) {
      const t = (y - SY) / (H - SY);
      const cx = (70 + Math.sin(t * 2.4 + 0.5) * 7) | 0;
      g.p(cx, y, 15, 1, '#c3dbe8');
      g.p(cx - 1, y, 1, 1, '#a9cadd');
      g.p(cx + 15, y, 1, 1, '#a9cadd');
    }

    // ONE line carries the cover and a second feeds into it. Neither of them
    // stops in mid-air: the accent runs off both edges and the red runs off the
    // bottom, because a route that simply ends in open paper reads as unfinished
    // art rather than as a terminus.
    const fat = (pts, c, w) => {
      for (let i = 0; i < pts.length - 1; i++) {
        for (let o = -w; o <= w; o++) {
          g.line(pts[i][0], pts[i][1] + o, pts[i + 1][0], pts[i + 1][1] + o, c);
          g.line(pts[i][0] + o, pts[i][1], pts[i + 1][0] + o, pts[i + 1][1], c);
        }
      }
    };
    fat([[26, 74], [26, 58], [40, 44], [52, 44]], '#d8452f', 1);
    fat([[4, 26], [36, 26], [52, 42], [126, 42]], a, 2);

    // the stops, in the game's own alphabet: paper inside a hard dark line, and
    // big enough that a triangle is a triangle rather than a dark smudge. Every
    // one of them sits ON a line — a shape floating beside the track was what
    // made the first cut unreadable.
    const INK = '#1d242b', PAPER = '#fbfaf6';
    const ring = (x, y) => { g.disc(x, y, 6, INK); g.disc(x, y, 3, PAPER); };
    const box = (x, y) => { g.p(x - 6, y - 6, 13, 13, INK); g.p(x - 3, y - 3, 7, 7, PAPER); };
    const tri = (x, y) => {
      for (let r = 0; r <= 11; r++) { const w = 1 + ((r * 1.15) | 0); g.p(x - (w >> 1), y - 6 + r, w, 1, INK); }
      for (let r = 0; r <= 5; r++) { const w = 1 + ((r * 1.15) | 0); g.p(x - (w >> 1), y - 1 + r, w, 1, PAPER); }
    };
    ring(20, 26); tri(52, 43); box(112, 42);

    // one thing happening: the train is out over the water, drawn the way the
    // game draws it — a paper casing, then a THIN dark edge around the line's
    // own colour. A fat dark edge round a pale middle just makes another stop.
    g.p(72, 36, 19, 13, '#f7f4eb');
    g.p(73, 37, 17, 11, INK);
    g.p(74, 38, 15, 9, a);

    // and the reason it is wanted: a queue standing at the interchange
    for (let i = 0; i < 4; i++) {
      const x = 44 + i * 10, y = 60;
      if (i % 2) { g.p(x - 3, y - 3, 7, 7, INK); g.p(x - 1, y - 1, 3, 3, PAPER); }
      else { g.disc(x, y, 3, INK); g.p(x - 1, y - 1, 3, 3, PAPER); }
    }
  },

  // Pajatso, after the owner's photographs: a 1 mk machine on an orange Kallio
  // bar wall. The framing device is the TEAK CASE, lighter than the red face
  // inside it; the thing everybody remembers is the POT — columns of coins
  // stacked in a hump behind chrome dividers — and the one thing happening is
  // a coin riding the chrome rail over the top toward the row of windows,
  // whose middle one is the red 7:00. Two brown bottles on top are cropped by
  // the top edge and the crank by the right edge: the bar and the hand.
  pajatso(g, a) {
    // the bar: orange paint on a white wall
    g.p(0, 0, W, 72, '#e9e4da');
    for (let y = 0; y < 72; y++) g.p(14, y, 100, 1, mix('#e4611d', '#c94f14', (y % 7) / 14));
    // two bottles on the case, cropped by the top edge
    for (const [x, h] of [[50, 12], [66, 10]]) {
      g.p(x, 8 - h + 4, 5, h - 2, '#6b2a0a'); g.p(x + 1, 0, 3, 8 - h + 4, '#5a2208'); g.p(x + 1, 8 - h + 5, 1, h - 4, '#d88a4a');
    }
    // the case: teak, a black 1 mk plate down the right, the dark side beyond
    g.p(28, 8, 74, 64, '#a8743e');
    for (let x = 28; x < 102; x += 3) g.p(x, 8, 1, 64, mix('#8a5a2c', '#a8743e', ((x * 5) % 7) / 7));
    g.p(101, 9, 4, 63, '#1c1c20');
    g.p(91, 12, 7, 56, '#0d0d0f'); g.p(93, 26, 3, 4, '#c9ccd0'); g.p(92, 38, 5, 2, '#f4f4f4'); g.p(92, 50, 5, 1, '#9a9ca0');
    // the face: red, darker at the top
    for (let y = 12; y < 70; y++) g.p(32, y, 58, 1, mix('#5e0a12', '#a8141f', Math.min(1, (y - 12) / 22)));
    // the rail over the top and down the left
    const cx = 61, cy = 36, R = 24;
    for (let t = Math.PI; t <= 2 * Math.PI + 0.01; t += 0.02) g.p(Math.round(cx + Math.cos(t) * R), Math.round(cy + Math.sin(t) * R), 1, 1, '#eef2f6');
    for (let t = Math.PI; t <= Math.PI * 1.3; t += 0.03) g.p(Math.round(cx + Math.cos(t) * (R - 2)), Math.round(cy + Math.sin(t) * (R - 2)), 1, 1, '#c8ccd4');
    g.p(cx - R, cy, 1, 34, '#eef2f6'); g.p(cx - R + 2, cy, 1, 32, '#c8ccd4');
    // a few chrome nails in the red
    for (let y = 18, r = 0; y < 32; y += 4, r++) for (let x = 46 + (r % 2) * 3; x < 80; x += 6) if (Math.hypot(x - cx, y - cy) < R - 4) g.p(x, y, 1, 1, '#e9ecef');
    // THE GREY BAND and its nine windows, the red 7:00 in the middle
    g.p(39, 33, 51, 9, '#c9ccd0'); g.p(39, 33, 51, 1, '#eef0f2');
    for (let i = 0; i < 9; i++) {
      const x = 40 + i * 5.6 | 0;
      g.p(x, 34, 4, 3, '#0c0c0e'); g.p(x, 38, 4, 3, '#101012');
      g.p(x + 1, 39, 2, 1, i === 4 ? '#ff3b3b' : '#f4f4f4');
    }
    // the V deflectors
    g.line(40, 44, 58, 50, '#1a0306'); g.line(89, 44, 66, 50, '#1a0306');
    // THE POT: pale columns, chrome dividers, and the hump of coins
    g.p(38, 52, 52, 18, '#d7dadd');
    for (let x = 38; x < 90; x += 4) g.p(x, 52, 1, 18, '#8e9297');
    const hump = [2, 3, 4, 6, 8, 10, 11, 10, 8, 6, 4, 3, 2];
    hump.forEach((n, k) => { for (let j = 0; j < n; j++) g.p(39 + k * 4, 69 - j * 1.6 | 0, 3, 1, j % 2 ? '#86651f' : a); });
    g.p(58, 51, 12, 1, a);
    // THE COIN, riding the rail over the top, the rail flashing behind it
    const ang = -Math.PI * 0.36, rr = R - 1;
    for (let i = 2; i <= 6; i++) { const t = ang - i * 0.09; g.p(Math.round(cx + Math.cos(t) * rr), Math.round(cy + Math.sin(t) * rr), 1, 1, mix(a, '#5e0a12', i / 5)); }
    const kx = Math.round(cx + Math.cos(ang) * rr), ky = Math.round(cy + Math.sin(ang) * rr);
    g.disc(kx, ky, 3, '#3a2408'); g.disc(kx, ky, 2, a); g.p(kx - 1, ky - 1, 1, 1, '#fff6c0');
    // the crank on the side, cropped by the right edge
    g.disc(112, 60, 5, '#c8ccd4'); g.p(111, 46, 3, 14, '#e9ecef'); g.p(113, 40, 15, 7, '#151515'); g.p(113, 40, 15, 1, '#555');
  },

  // Slay Kallio: a cover, not an icon. A plank bridge at the wrong end of the
  // night, seen along the deck. The framing device is the BRIDGE — lighter
  // than the water and the trees behind it, so it reads as a thing rather
  // than a hole — a bum cropped by the bottom edge in the foreground (cropping
  // is what makes a figure read as near), a rat facing him down the boards,
  // and everything else falling away out of focus.
  bench(g, a) {
    const HZ = 30;
    // an overcast sky, warming down toward the treeline, in flat bars
    for (let i = 0; i < HZ; i++) g.p(0, i, W, 1, mix('#6f7f88', '#b9a48a', (i / HZ) ** 1.3));

    // the far bank: a dark mass of canopy, hazed and low in contrast, with
    // one block of flats behind it
    g.p(74, HZ - 17, 15, 17, '#4a4a52'); g.p(90, HZ - 12, 12, 12, '#43434b');
    for (let i = 0; i < 5; i++) g.p(77 + (i % 3) * 5, HZ - 14 + Math.floor(i / 3) * 5, 2, 2, '#c8a86a');
    for (let x = -4; x < W + 8; x += 11) {
      g.disc(x, HZ - 4 - ((x * 7) % 5), 8 + ((x * 3) % 4), '#2b3a26');
      g.disc(x + 4, HZ - 8 - ((x * 5) % 4), 5, '#3f5230');
    }
    g.p(0, HZ, W, 3, '#41482f');

    // the canal: dark, with the treeline smeared down into it
    g.p(0, HZ + 3, W, 12, '#3a4448');
    for (let i = 0; i < 16; i++) g.p((i * 17) % W, HZ + 4 + (i % 8), 5 + (i % 9), 1, '#33403e');
    for (let i = 0; i < 6; i++) g.p((i * 23) % W, HZ + 6 + (i % 7), 9, 1, '#5f7176');

    // THE BRIDGE. Boards running across, a gap of shadow between each, and the
    // beams and piles carrying the eye down into the water — the structure is
    // underneath, which is the whole reason this is a bridge and not a bench.
    g.p(0, HZ + 15, W, 2, '#6a563e');                       // the far edge
    for (let x = 0; x < W; x += 5) {
      g.p(x, HZ + 17, 4, 13, x % 10 ? '#8a7053' : '#7d6549');
      g.p(x + 4, HZ + 17, 1, 13, '#3a2e20');                // the gap
    }
    g.p(0, HZ + 24, W, 2, '#9c8161');                       // worn strip
    g.p(0, HZ + 30, W, 3, '#4a3c2c');                       // the near edge, in shadow
    for (const x of [16, 62, 106]) {                        // piles into the water
      g.p(x, HZ + 33, 4, 24, '#5a4834'); g.p(x, HZ + 40, 4, 2, '#6a4a32');
    }
    g.p(0, HZ + 33, W, 3, '#463726');                       // the stringer

    // the rat, mid-deck, facing the near figure down the boards
    g.p(78, HZ + 20, 12, 6, '#5a4a3e'); g.disc(90, HZ + 21, 4, '#6a5648');
    g.p(93, HZ + 21, 4, 1, '#c08878'); g.p(70, HZ + 20, 8, 1, '#c08878');
    g.p(80, HZ + 26, 2, 3, '#443830'); g.p(86, HZ + 26, 2, 3, '#443830');
    g.p(88, HZ + 19, 2, 1, '#c04040');

    // the bum, cropped by the bottom of the frame and lit down his front edge:
    // a dark shape on a dark scene disappears, whatever rim you give it
    g.p(20, 22, 18, 50, '#4a4438');                          // the long coat
    g.p(20, 22, 5, 50, '#332f28');                           // its shadow side
    g.p(35, 22, 3, 50, a);                                   // the lit edge
    g.p(22, 44, 16, 3, '#3b3830');                           // a fold
    g.disc(29, 16, 8, '#c89878');                            // head
    g.p(35, 13, 3, 9, mix('#c89878', a, 0.5));
    g.p(33, 16, 3, 2, '#17120e');                            // eye
    g.p(23, 6, 15, 7, '#4a3a2a');                            // hair
    g.p(24, 60, 3, 12, '#2e2a24'); g.p(31, 60, 4, 12, '#332f28');   // legs
    g.p(21, 68, 20, 4, '#8e9198');                           // and a tin base

    // the bottle in his hand, held out over the boards
    g.p(40, 34, 5, 12, '#3d5c40'); g.p(41, 30, 3, 5, '#3d5c40'); g.p(40, 38, 5, 3, a);
    g.p(37, 33, 4, 5, '#c89878');

    // the miniature look this game is built on: focus falling away top and
    // bottom, and the whole frame graded down toward the shadows
    for (let i = 0; i < 12; i++) g.p(0, i, W, 1, `rgba(198,206,206,${(12 - i) * 0.020})`);
    for (let i = 0; i < 12; i++) g.p(0, H - 1 - i, W, 1, `rgba(12,14,16,${(12 - i) * 0.028})`);
    for (let i = 0; i < 5; i++) { g.p(0, i, W, 1, 'rgba(0,0,0,0.10)'); g.p(0, H - 1 - i, W, 1, 'rgba(0,0,0,0.10)'); }
  },

  // Toko Move v3.1 — the Kauppatori stop as the game draws it: cream paper,
  // flat iso, an old green tram pulling in, the SkyWheel and the market tents
  // behind, the stop plate, and the courier with Toko's face waiting with a
  // parcel. The same 30° projection as the scenes (axis −0.866, 0.5): every
  // shape is a box or a line laid along it, so the drawing cannot drift off
  // its own geometry the way a hand-placed picture would.
  tramstop(g, a) {
    const A = [0.866, -0.5], B = [0.866, 0.5];                  // along the street, across it
    const at = (P, u, v, h = 0) => [P[0] + A[0] * u + B[0] * v, P[1] + A[1] * u + B[1] * v - h];
    const poly = (pts, c) => {
      const ys = pts.map(q => q[1]);
      for (let y = Math.floor(Math.min(...ys)); y < Math.ceil(Math.max(...ys)); y++) {
        const yc = y + 0.5; let lo = Infinity, hi = -Infinity;
        for (let i = 0; i < pts.length; i++) {
          const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
          if ((ay <= yc && by > yc) || (by <= yc && ay > yc)) { const x = ax + (yc - ay) * (bx - ax) / (by - ay); lo = Math.min(lo, x); hi = Math.max(hi, x); }
        }
        const l = Math.round(lo), r = Math.round(hi);
        if (r > l) g.p(l, y, r - l, 1, c);
      }
    };
    // a box standing on its nearest bottom corner N: L along, D across (away), H up
    const box = (N, L, D, H, top, right, left) => {
      if (right) poly([N, at(N, L, 0), at(N, L, 0, H), at(N, 0, 0, H)], right);
      if (left) poly([N, at(N, 0, -D), at(N, 0, -D, H), at(N, 0, 0, H)], left);
      if (top) poly([at(N, 0, 0, H), at(N, L, 0, H), at(N, L, -D, H), at(N, 0, -D, H)], top);
    };
    // a line along the street, named by where it crosses x = 0
    const along = (c, c0, x0 = 0, x1 = W) => g.line(x0, c - 0.577 * x0, x1, c - 0.577 * x1, c0);
    const PAPER = '#f3efe3', INK = '#1f2d38', WIRE = '#8b9297';
    // a disc measured to the pixel CENTRES: pen's disc leaves one pixel on the
    // top and bottom row, which at a five-pixel head is a gear, not a face
    const round = (cx, cy, r, c) => { for (let y = -Math.ceil(r); y <= Math.ceil(r); y++) { const dx = Math.sqrt(Math.max(0, r * r - y * y)); if (dx >= 0.5) g.p(Math.round(cx - dx), cy + y, Math.round(cx + dx) - Math.round(cx - dx), 1, c); } };

    g.p(0, 0, W, H, PAPER);

    // ── the block behind: pale, windowed, cut by the top of the frame ──
    box([17, 19], 30, 26, 30, '#ebe5d6', '#e2dac8', '#d8cfbb');
    for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { const q = at([17, 19], 4 + k * 7, 0, 6 + r * 7); g.p(q[0], q[1] - 3, 3, 3, '#d4cab4'); }
    for (let r = 0; r < 3; r++) for (let k = 0; k < 2; k++) { const q = at([17, 19], 0, -6 - k * 9, 6 + r * 8); g.p(q[0] - 3, q[1] - 3, 2, 3, '#cbc1aa'); }
    box([58, 4], 20, 18, 14, '#ebe5d6', '#e2dac8', '#d8cfbb');
    g.p(74, 8, 1, 4, '#b5bcab');                                          // a tree on the far kerb

    // ── the overhead wire and its pole ─────────────────────────────────
    along(57, WIRE);
    g.p(38, 17, 1, 25, WIRE); g.line(38, 18, 49, 25, WIRE);
    round(74.5, 5, 3.4, '#cdd7c6');

    // ── Kauppatori: the market tents and the SkyWheel, behind the track ──
    poly([at([3, 58], 0, 0), at([3, 58], 36, 0), at([3, 58], 36, -5), at([3, 58], 0, -5)], '#d6e7ea');
    const tent = (N, roof, dark) => {
      box(N, 5, 5, 3, null, '#fbf8f0', '#e9e4d6');
      const t = at(N, 0, 0, 3), apex = at(N, 2.5, -2.5, 7);
      poly([t, at(N, 5, 0, 3), apex], roof); poly([t, apex, at(N, 0, -5, 3)], dark);
    };
    tent([17, 54], '#58b06a', '#3f8c52'); tent([23, 50.5], '#f2c230', '#d7a51b');
    tent([29, 47], '#38a7d4', '#2486b0'); tent([35, 43.5], '#e4673b', '#c24e27');
    // the wheel: a thin ring, eight gondolas, two legs down to the quay
    const WX = 12, WY = 29, WR = 11;
    g.line(WX, WY, WX - 6, WY + 18, '#7f878c'); g.line(WX, WY, WX + 6, WY + 18, '#7f878c');
    for (let i = 0; i < 48; i++) { const t = i / 48 * Math.PI * 2; g.p(WX + Math.cos(t) * WR, WY + Math.sin(t) * WR, 1, 1, '#c3c8cb'); }
    for (let i = 0; i < 8; i++) {
      const t = i / 8 * Math.PI * 2 + 0.2;
      g.line(WX, WY, WX + Math.cos(t) * WR, WY + Math.sin(t) * WR, '#dde0e0');
      g.p(WX + Math.cos(t) * WR - 1, WY + Math.sin(t) * WR - 1, 2, 2, i % 2 ? '#38a7d4' : '#e4673b');
    }
    g.p(WX - 1, WY - 1, 3, 3, '#6d757a');

    // ── the track and the platform edge ─────────────────────────────────
    along(72.5, '#c9c4b6', 0, 70); along(79.5, '#c9c4b6', 0, 76);
    along(84, '#dcd7ca');
    for (let o = 0; o < 2; o++) along(88 + o, '#ead27e', 0, W);
    along(104, '#e0dccf'); along(110, '#e0dccf');

    // ── the tram: a Nr II, cream over green, pulling in from the right ──
    const T = [71, 41], TL = 80, TD = 10, TH = 13;
    box(T, TL, TD, TH, '#d9cfb1', null, null);
    poly([T, at(T, TL, 0), at(T, TL, 0, 6), at(T, 0, 0, 6)], '#2e7d4f');        // the green flank
    poly([T, at(T, TL, 0), at(T, TL, 0, 1.5), at(T, 0, 0, 1.5)], '#1d4f33');    // its skirt
    poly([at(T, 0, 0, 6), at(T, TL, 0, 6), at(T, TL, 0, TH), at(T, 0, 0, TH)], '#ece4c8');  // cream above
    for (let k = 0; k < 8; k++) {                                              // windows down the side
      const u = 3 + k * 9; if (k === 3) continue;
      poly([at(T, u, 0, 7), at(T, u + 6, 0, 7), at(T, u + 6, 0, 11.5), at(T, u, 0, 11.5)], '#243746');
    }
    poly([at(T, 29, 0, 1), at(T, 35, 0, 1), at(T, 35, 0, 12), at(T, 29, 0, 12)], '#246340');  // the doors
    poly([at(T, 30, 0, 7), at(T, 34, 0, 7), at(T, 34, 0, 11), at(T, 30, 0, 11)], '#2c4252');
    // the front: cream over green, two panes, two lamps
    poly([T, at(T, 0, -TD), at(T, 0, -TD, 6), at(T, 0, 0, 6)], '#2a7148');
    poly([T, at(T, 0, -TD), at(T, 0, -TD, 1.5), at(T, 0, 0, 1.5)], '#1a462d');
    poly([at(T, 0, 0, 6), at(T, 0, -TD, 6), at(T, 0, -TD, TH), at(T, 0, 0, TH)], '#e3dabd');
    poly([at(T, 0, -1, 7), at(T, 0, -4.5, 7), at(T, 0, -4.5, 11.5), at(T, 0, -1, 11.5)], '#1f3140');
    poly([at(T, 0, -5.5, 7), at(T, 0, -9, 7), at(T, 0, -9, 11.5), at(T, 0, -5.5, 11.5)], '#1f3140');
    for (const v of [-1.5, -8.5]) { const q = at(T, 0, v, 3); g.p(q[0], q[1], 1, 1, '#fff4c6'); }
    // the pantograph, up on the wire
    const pg = at(T, 6, -5, TH); poly([pg, at(pg, 5, 0), at(pg, 5, -3), at(pg, 0, -3)], '#9aa2a8');
    g.line(pg[0] + 2, pg[1] - 1, pg[0] - 2, pg[1] - 8, '#55606a'); g.line(pg[0] - 2, pg[1] - 8, pg[0] + 3, pg[1] - 11, '#55606a');

    // ── the shelter: dark roof, glass back, the bench, someone waiting ──
    const S0 = [33, 66];
    poly([at(S0, 0, -1, 0), at(S0, 25, -1, 0), at(S0, 25, -1, 19), at(S0, 0, -1, 19)], 'rgba(176,212,222,0.55)');
    round(42.5, 46, 2.6, '#3a2b24'); g.p(43, 46, 2, 2, '#8a5a3c');             // hair, a face
    g.p(40, 49, 5, 8, '#b97c55'); g.p(44, 51, 2, 2, '#e8e2d6');                // the jacket, a phone
    g.p(43, 56, 5, 2, '#3b4650'); g.p(46, 56, 2, 6, '#3b4650');                // knees, shins
    poly([at(S0, 1, 0, 2), at(S0, 22, 0, 2), at(S0, 22, 0, 3), at(S0, 1, 0, 3)], '#a8812c');
    poly([at(S0, 1, 0, 3), at(S0, 22, 0, 3), at(S0, 22, 0, 5), at(S0, 1, 0, 5)], '#e2b94c');   // the bench
    g.p(S0[0], S0[1] - 21, 2, 22, INK);                                        // the posts
    { const q = at(S0, 25, 0); g.p(q[0], q[1] - 21, 2, 22, INK); }
    box(at(S0, -1, 1.5, 20), 28, 7, 2, '#4a5862', '#2a3843', '#33414c');      // the roof
    { const q = at(S0, 25, 0); poly([[q[0] + 2, q[1] - 21], [q[0] + 6, q[1] - 23], [q[0] + 6, q[1] + 1], [q[0] + 2, q[1] + 3]], 'rgba(176,212,222,0.7)'); }
    box([27, 74], 4, 3, 9, '#2b3b47', '#1f2d38', '#2b3b47'); g.p(28, 67, 2, 3, '#a9bcc6');  // the ticket machine

    // ── the plate: the stop's name and its line, on its own post ────────
    const PX = 3, PY = 52, PW = 53, PH = 13;
    g.p(PX + 21, PY + PH, 2, H - PY - PH, INK);
    g.p(PX, PY, PW, PH, '#f2c230'); g.p(PX + 1, PY + 1, PW - 2, PH - 2, '#1f3442');
    const FONT = { K: '101101110101101', A: '010101111101101', U: '101101101101111', P: '110101110100100',
      T: '111010010010010', O: '010101101101010', R: '110101110101101', I: '111010010010111', 2: '110001010100111' };
    const glyph = (ch, x, y, c) => [...FONT[ch]].forEach((b, i) => { if (b === '1') g.p(x + i % 3, y + (i / 3 | 0), 1, 1, c); });
    [...'KAUPPATORI'].forEach((ch, i) => glyph(ch, PX + 3 + i * 4, PY + 4, '#f3efe3'));
    g.p(PX + 44, PY + 3, 7, 7, a); g.p(PX + 45, PY + 4, 5, 5, '#1f3442'); glyph('2', PX + 46, PY + 4, '#f3efe3');

    // ── the courier: Toko's face, the coat, the parcel, waiting for this one ──
    const CX = 92, FY = 15;
    g.p(CX - 3, FY + 21, 2, 11, '#16212b'); g.p(CX + 1, FY + 21, 2, 11, '#16212b');   // legs
    g.p(CX - 4, FY + 32, 4, 1, '#ffffff'); g.p(CX, FY + 32, 4, 1, '#ffffff');         // shoes
    g.p(CX - 4, FY + 5, 8, 17, '#22323f');                                            // the coat
    g.line(CX + 3, FY + 6, CX - 3, FY + 17, '#d9b04a');                              // the strap
    g.p(CX - 9, FY + 10, 6, 5, '#ffffff'); g.p(CX - 9, FY + 15, 6, 1, '#d8d2c4');    // the parcel
    g.p(CX - 4, FY + 11, 2, 3, '#e2b48d');                                            // a hand on it
    // the face is the approved mark (toko/master): two arches, the small smile, the big one, in paper
    round(CX + 0.5, FY - 4, 10, PAPER); round(CX + 0.5, FY - 4, 9, a);
    ['.###.....###.', '#...#...#...#', '#...#...#...#', '.............', '#..#.....#..#', '#..#.....#..#', '#...#####...#', '.#.........#.', '..#.......#..', '...#######...']
      .forEach((row, y) => [...row].forEach((c, x) => { if (c === '#') g.p(CX - 6 + x, FY - 9 + y, 1, 1, PAPER); }));
    // and someone further down the platform, waiting for the same tram
    round(113, 10, 2.6, '#e3b58e'); g.p(111, 7, 4, 2, '#c99a52'); g.p(111, 9, 1, 4, '#c99a52');
    g.p(110, 13, 6, 12, '#6f9a2a'); g.p(111, 25, 2, 10, '#22323f'); g.p(114, 25, 2, 10, '#22323f');
  },

  // TURF: a yard at night in the rain, drawn the way the game is now: pixel
  // people with a hard black line round them, on a 2:1 board. Yours is cut by
  // the bottom of the frame and lit from both sides (lamp and cold), the rival
  // stands on his own tile, and the arrow says what he is about to do. That
  // arrow is the game: you see every blow before it lands.
  backlot(g, a) {
    const ink = '#07080c';
    const poly = (pts, c) => {
      const ys = pts.map(p => p[1]);
      for (let y = Math.min(...ys); y <= Math.max(...ys); y++) {
        const xs = [];
        for (let i = 0; i < pts.length; i++) {
          const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length];
          if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) xs.push(x0 + (y - y0) / (y1 - y0) * (x1 - x0));
        }
        xs.sort((m, n) => m - n);
        for (let i = 0; i + 1 < xs.length; i += 2) g.p(Math.round(xs[i]), y, Math.round(xs[i + 1]) - Math.round(xs[i]) + 1, 1, c);
      }
    };
    // a tile of the board: the same 2:1 diamond the game is played on
    const tile = (cx, cy, r, edge, fill) => {
      for (let i = 0; i <= r; i++) { const w = (r - i) * 2; if (fill) { g.p(cx - w, cy - i, w * 2 + 1, 1, fill); g.p(cx - w, cy + i, w * 2 + 1, 1, fill); } }
      for (let i = 0; i <= r; i++) for (const sy of [-1, 1]) { const w = (r - i) * 2; g.p(cx - w, cy + sy * i, 2, 1, edge); g.p(cx + w - 1, cy + sy * i, 2, 1, edge); }
    };

    // the block behind: a cold sky, a wall of windows, two of them lit
    g.p(0, 0, W, 6, '#0d1420');
    g.p(0, 4, W, 20, '#2b2f3a'); g.p(0, 4, W, 1, '#4d5566');
    for (let x = 3; x < W; x += 13) for (const y of [7, 15]) { const on = (x * 7 + y * 3) % 11 < 3; g.p(x, y, 6, 6, '#14171f'); g.p(x + 1, y + 1, 4, 4, on ? '#ffc25e' : '#3b4556'); g.p(x + 3, y + 1, 1, 4, '#14171f'); }
    g.p(0, 23, W, 3, '#1a1c24');

    // the yard: wet asphalt, and the lamp standing in it
    g.p(0, 26, W, H - 26, '#3a3430');
    for (let k = -4; k < 12; k++) { g.line(k * 20 - 20, 26, k * 20 + 72, 72, '#4d453f'); g.line(k * 20 + 20, 26, k * 20 - 72, 72, '#4d453f'); }
    for (const [y, half, c] of [[26, 13, '#8a6238'], [29, 18, '#775632'], [32, 22, '#66492d'], [35, 25, '#554030']]) g.p(72 - half, y, half * 2, 3, c);
    for (let y = 45; y < H; y += 3) { const w = 9 - (y - 45) * 0.22; g.p(72 - w / 2 + (y * 5) % 4 - 1, y, w, 1, mix('#c08a48', '#4a4038', (y - 45) / 30)); }        // it runs down the wet ground
    g.p(71, 2, 2, 26, ink); g.p(63, 2, 10, 2, ink); g.p(61, 3, 7, 3, '#fff1c4'); g.p(60, 6, 9, 1, '#ffc25e');

    // rain, straight through the light
    for (let i = 0; i < 26; i++) { const x = (i * 37) % 132, y = (i * 23) % 60; g.line(x, y, x - 2, y + 6, x > 48 && x < 90 ? '#d9b98a' : '#66788f'); }

    // his tile, and the arrow that says what he is about to do
    tile(99, 58, 9, '#e8683a', '#5a2c22');
    for (let i = 0; i < 4; i++) g.p(80 - i * 5, 59 + i, 3, 2, '#ffbe3a');
    poly([[63, 60], [68, 57], [68, 66]], '#ffbe3a');

    // the rival: a hood, a bat, and a hard black line round all of it
    poly([[91, 40], [107, 40], [110, 55], [106, 59], [92, 59], [88, 53]], ink);
    poly([[92, 41], [106, 41], [108, 52], [105, 53], [93, 53], [90, 51]], '#6b7a3c'); g.p(92, 41, 4, 11, '#92a356'); g.p(103, 42, 3, 11, '#48542a');
    g.p(92, 53, 6, 6, '#3c4658'); g.p(100, 53, 6, 6, '#2c3444'); g.p(91, 58, 7, 3, ink); g.p(100, 58, 8, 3, ink); g.p(91, 58, 6, 2, '#d8d4c8'); g.p(100, 58, 6, 2, '#d8d4c8');
    g.disc(98, 34, 7, ink); g.disc(98, 34, 6, '#6b7a3c'); g.p(93, 30, 3, 6, '#92a356'); g.p(93, 33, 8, 6, ink); g.p(94, 34, 6, 5, '#d89a6c'); g.p(94, 35, 2, 1, ink); g.p(98, 35, 2, 1, ink); g.p(94, 38, 4, 1, '#7a3e2c');
    poly([[108, 22], [113, 22], [112, 46], [108, 46]], ink); g.p(109, 23, 3, 16, '#d9a05a'); g.p(109, 23, 1, 16, '#ffd694'); g.p(109, 39, 2, 6, '#8a5a30');
    g.p(105, 42, 6, 5, ink); g.p(106, 43, 4, 3, '#d89a6c');
    // full cover: a skip, hard outlined like everything else here
    poly([[112, 54], [128, 50], [128, 72], [116, 72]], ink); poly([[114, 56], [128, 52], [128, 72], [118, 72]], '#2f6a55'); g.line(114, 56, 128, 52, '#6fbf9c'); g.line(116, 62, 128, 59, '#1d4638');

    // YOURS: the leopard coat, near enough that the frame cuts her at the hip.
    // Lamp on one side of her, cold on the other
    tile(30, 71, 17, a, '#22465c');
    poly([[12, 42], [24, 35], [41, 36], [52, 44], [56, 72], [6, 72]], ink);
    poly([[13, 43], [25, 36], [40, 37], [50, 45], [53, 72], [8, 72]], '#d08f3e');
    poly([[40, 37], [50, 45], [53, 72], [46, 72], [43, 50]], '#f0bc62');
    poly([[13, 43], [17, 41], [14, 72], [8, 72]], a);
    for (const [x, y] of [[19, 44], [25, 48], [18, 53], [24, 58], [17, 63], [40, 45], [46, 52], [41, 57], [47, 63], [40, 67], [24, 68], [31, 71]]) { g.p(x, y, 4, 3, '#4a2614'); g.p(x + 1, y + 1, 2, 1, '#a3622a'); }
    poly([[28, 40], [39, 40], [38, 72], [29, 72]], ink); g.p(30, 34, 7, 14, '#c07f56'); g.p(30, 48, 6, 24, '#2a2230');
    // the head: yellow hair past the shoulders, eyes on him
    poly([[20, 14], [26, 8], [39, 8], [46, 15], [47, 40], [40, 46], [38, 34], [27, 34], [25, 46], [17, 40]], ink);
    poly([[21, 15], [27, 9], [38, 9], [44, 15], [45, 39], [41, 43], [38, 32], [26, 32], [24, 43], [19, 39]], '#e6b23c');
    poly([[34, 9], [38, 9], [44, 15], [45, 39], [42, 41], [40, 18]], '#ffe487'); poly([[21, 15], [24, 12], [22, 40], [19, 38]], '#a8742a');
    g.p(27, 16, 14, 17, ink); g.p(28, 33, 11, 1, ink); g.p(28, 16, 12, 17, '#e0a274'); g.p(36, 16, 4, 17, '#f6c79a'); g.p(28, 14, 12, 4, '#e6b23c'); g.p(28, 17, 4, 2, '#e6b23c');
    g.p(31, 21, 4, 1, ink); g.p(37, 21, 3, 1, ink); g.p(32, 22, 2, 2, '#ffffff'); g.p(33, 22, 1, 2, ink); g.p(37, 22, 2, 2, '#ffffff'); g.p(38, 22, 1, 2, ink);
    g.p(35, 24, 2, 3, '#b8744c'); g.p(33, 29, 5, 1, '#8a2f2c');
    // and the knife, up between the two of them
    poly([[48, 50], [58, 45], [63, 50], [54, 60]], ink); poly([[49, 51], [58, 47], [61, 50], [54, 58]], '#f0bc62'); g.p(56, 43, 7, 7, ink); g.p(57, 44, 5, 5, '#e0a274');
    poly([[59, 44], [59, 26], [63, 22], [65, 28], [63, 44]], ink); poly([[60, 42], [60, 27], [63, 24], [64, 28], [62, 42]], '#dfe9f2'); g.p(60, 28, 1, 14, a);
  },
  // Toko Drop 2.0: a jelly as big as a house, shot to pieces by a drop. The
  // cube fills the frame and runs off the top of it, lit in three flat faces;
  // the shots go in at its left side and the hole goes right through, so you
  // see the floor behind it. A slab is coming off the corner on its strings.
  // The hero is the one white thing here, small, and with its back to the gel
  // the frame has cut in half. (The key kept its name from the first cover,
  // which was the driveway at night.)
  driveway(g, a) {
    const ink = '#0a0812';
    const poly = (pts, c) => {
      const ys = pts.map(p => p[1]);
      for (let y = Math.min(...ys); y <= Math.max(...ys); y++) {
        const xs = [];
        for (let i = 0; i < pts.length; i++) {
          const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length];
          if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) xs.push(x0 + (y - y0) / (y1 - y0) * (x1 - x0));
        }
        xs.sort((m, n) => m - n);
        for (let i = 0; i + 1 < xs.length; i += 2) g.p(Math.round(xs[i]), y, Math.round(xs[i + 1]) - Math.round(xs[i]) + 1, 1, c);
      }
    };
    const oval = (cx, cy, rx, ry, c) => {
      for (let dy = -ry; dy <= ry; dy++) {
        const dx = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / (ry + 0.5)) ** 2)));
        g.p(cx - dx, cy + dy, dx * 2 + 1, 1, c);
      }
    };

    // the floor: a dark grid, and the pool of light under the cube in flat rings
    g.p(0, 0, W, H, '#17163a');
    for (const [rx, ry, c] of [[70, 28, '#24204a'], [58, 22, '#3b2f4c'], [46, 16, '#5c4646']]) oval(82, 56, rx, ry, c);
    for (const y of [3, 11, 21, 33, 48, 66]) g.p(0, y, W, 1, '#2b5c78');
    for (let k = -5; k <= 6; k++) g.line(60 + k * 14, 0, 60 + k * 27, H, '#2b5c78');

    // THE CUBE: ink all round, then top, left face, right face
    poly([[56, 6], [92, -6], [122, 4], [120, 47], [88, 64], [55, 49]], ink);
    poly([[58, 7], [92, -4], [120, 5], [88, 16]], '#fff2a6');
    poly([[57, 9], [87, 18], [87, 62], [57, 48]], '#f2c832');
    poly([[89, 18], [119, 7], [118, 46], [89, 62]], '#c08a1e');
    g.line(88, 17, 88, 62, '#ffe679'); g.line(58, 8, 88, 17, '#fff8d0'); g.line(88, 17, 120, 6, '#ffe679');
    poly([[57, 42], [87, 55], [87, 62], [57, 48]], '#d9a526'); poly([[89, 54], [118, 39], [118, 46], [89, 62]], '#94631a');

    // the bite: ragged, out of the near edge and through the top face. Pale lip,
    // the thick wet wall inside it, and the floor through the far side
    poly([[54, 14], [66, 10], [76, 17], [80, 28], [75, 38], [78, 46], [68, 47], [62, 43], [54, 45]], ink);
    poly([[54, 17], [66, 12], [75, 18], [78, 28], [73, 37], [76, 45], [68, 45], [61, 41], [54, 43]], '#fff8d0');
    poly([[54, 20], [66, 15], [73, 20], [75, 28], [70, 37], [72, 42], [61, 39], [54, 40]], '#b8771c');
    poly([[54, 23], [64, 19], [70, 23], [71, 30], [66, 36], [54, 37]], '#7a4616');
    poly([[53, 26], [61, 22], [66, 27], [62, 34], [53, 34]], '#17163a'); g.p(54, 33, 9, 1, '#2b5c78');
    g.p(53, 16, 4, 29, '#17163a'); g.p(53, 21, 4, 1, '#2b5c78'); g.p(53, 33, 4, 1, '#2b5c78'); g.p(57, 16, 1, 7, ink); g.p(57, 38, 1, 6, ink);
    // it runs: goo hanging off the lip and down the face
    for (const [x, y, h] of [[66, 46, 7], [71, 45, 4], [62, 20, 6], [75, 34, 5]]) { g.p(x, y, 2, h, '#fff2a6'); g.p(x, y + h, 2, 1, '#d9a526'); }
    // and a crack from it, right across to where the slab is leaving
    for (const [x0, y0, x1, y1] of [[78, 28, 84, 31], [84, 31, 88, 28], [88, 28, 95, 34], [95, 34, 101, 32], [101, 32, 106, 38]]) { g.line(x0, y0, x1, y1, ink); g.line(x0, y0 + 1, x1, y1 + 1, '#fff2a6'); }

    // a slab coming off the near corner, and the strings still holding it
    poly([[104, 36], [128, 24], [128, 60], [106, 66]], ink);
    for (const [y0, y1] of [[36, 40], [44, 47], [52, 56]]) { g.line(98, y0, 108, y1, '#ffe679'); g.line(98, y0 + 1, 108, y1 + 1, '#c08a1e'); }
    poly([[106, 38], [128, 27], [128, 34], [106, 45]], '#fff2a6'); poly([[106, 45], [128, 34], [128, 58], [107, 64]], '#f2c832'); poly([[106, 56], [128, 47], [128, 58], [107, 64]], '#d9a526');

    // bits of it in the air, no two the same, every one with its black line
    for (const q of [[[44, 9], [51, 6], [53, 12], [47, 15]], [[35, 20], [41, 19], [39, 25]], [[44, 51], [53, 49], [54, 56], [47, 58]], [[29, 6], [34, 4], [34, 9]], [[40, 61], [45, 60], [43, 65]], [[92, 66], [101, 64], [103, 70], [94, 71]], [[68, 63], [75, 62], [74, 68]]]) {
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) poly(q.map(([x, y]) => [x + dx, y + dy]), ink);
      poly(q, '#f2c832'); g.p(q[0][0] + 1, q[0][1], 3, 1, '#fff2a6');
    }

    // the shots: cold, bright, and a flash where they go in
    for (const [x, y] of [[34, 40], [42, 38], [50, 36]]) { g.p(x - 2, y, 6, 3, '#2f8f9c'); g.p(x, y, 4, 2, '#c9fbff'); }
    for (const [x0, y0, x1, y1] of [[55, 26, 55, 43], [48, 34, 63, 34], [50, 29, 60, 39], [60, 29, 50, 39]]) g.line(x0, y0, x1, y1, '#ffffff');
    g.disc(55, 34, 3, '#ffffff');

    // the hero: a white drop, both eyes on what it is doing
    oval(21, 53, 11, 3, '#0e0d24');
    oval(20, 44, 11, 9, ink); oval(20, 44, 10, 8, '#b9bcd6'); oval(20, 42, 9, 6, '#f1f0f6'); g.p(13, 38, 7, 2, '#ffffff'); g.p(27, 47, 3, 1, '#fff2a6'); g.p(25, 49, 4, 1, '#d8c49a');
    g.p(21, 40, 3, 5, ink); g.p(27, 40, 3, 5, ink); g.p(22, 40, 1, 2, '#ffffff'); g.p(28, 40, 1, 2, '#ffffff');

    // and one behind it, cut by the frame: warm on one side, cold on the other
    oval(8, H + 1, 17, 12, ink); oval(7, H + 1, 16, 11, '#58b7d6'); oval(9, H + 2, 15, 11, a); oval(8, H + 4, 14, 11, '#c9622e');
    g.p(9, H - 6, 3, 4, ink); g.p(17, H - 6, 3, 4, ink); g.p(10, H - 6, 1, 2, '#ffffff'); g.p(18, H - 6, 1, 2, '#ffffff');
  },

};

// ── the glass ──────────────────────────────────────────────────────
// Every marquee is seen through the same curved screen the experiences in
// gameoflife use — barrel distortion, one scanline per source row, a corner
// vignette. That one runs in WebGL because it presents a moving picture; a
// marquee never changes, so this is a single pixel remap done once at load and
// never touched again. Nine cabinets cost nine 256×144 passes, total, forever.
const CURVE = 0.075;
const NORM = 1 / (1 + CURVE);          // overscan, so the art still fills the frame
const SCALE = 2;

function throughGlass(src, dst) {
  const dw = W * SCALE, dh = H * SCALE;
  dst.width = dw; dst.height = dh;
  const sctx = src.getContext('2d');
  const dctx = dst.getContext('2d');
  const s = sctx.getImageData(0, 0, W, H).data;
  const out = dctx.createImageData(dw, dh);
  const o = out.data;

  for (let y = 0; y < dh; y++) {
    for (let x = 0; x < dw; x++) {
      const cx = (x + 0.5) / dw * 2 - 1, cy = (y + 0.5) / dh * 2 - 1;
      const k = (1 + CURVE * (cx * cx + cy * cy)) * NORM;
      const u = (cx * k) * 0.5 + 0.5, v = (cy * k) * 0.5 + 0.5;
      const d = (y * dw + x) * 4;
      o[d + 3] = 255;
      if (u < 0 || u > 1 || v < 0 || v > 1) continue;      // past the glass: black
      const si = ((Math.min(H - 1, v * H) | 0) * W + (Math.min(W - 1, u * W) | 0)) * 4;
      // one dark line per source row, and the corners falling away
      const scan = 1 - 0.1 * (0.5 + 0.5 * Math.cos(v * H * Math.PI * 2));
      const r2 = cx * cx + cy * cy;
      const f = scan * (1 - 0.24 * r2 * r2);
      o[d] = s[si] * f;
      o[d + 1] = s[si + 1] * f;
      o[d + 2] = s[si + 2] * f;
    }
  }
  dctx.putImageData(out, 0, 0);
}

// paint one marquee into a canvas element, through the glass
export function drawMarquee(canvas, key, accent) {
  const src = document.createElement('canvas');
  src.width = W; src.height = H;
  const ctx = src.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  (ART[key] ?? ART.gel)(pen(ctx), accent);
  throughGlass(src, canvas);
}
