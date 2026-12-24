// ── Palette ────────────────────────────────────────────────────────────────
// Tiny Hawk art direction: flat-shaded low-poly read as vector poster art.
// No lights anywhere — "shading" is three explicit tones per surface (lit top /
// mid lip / dark body), so every colour decision lives here and the whole game
// re-tints in one edit. Endless is a dusk session; Run mode districts will add
// their own entries to ZONES below.
// Art direction matches tinyhawk: Skate Story. Near-black, one cold hue, and
// the only bright things are the glowing edge of the hill and the skater. The
// glow values are HDR (over 1.0) so bloom picks them out selectively — see
// `main.js`. Everything else stays matte and nearly silhouette.
export const COL = {
  // Sky: a cold gradient into black
  skyTop:    0x03060c,
  skyMid:    0x0a1b2c,
  skyBot:    0x16394e,
  sun:       0x9fd8e8,

  // Parallax silhouettes, far → near. They separate in VALUE, not hue.
  farHills:  0x123246,
  midHills:  0x0b2032,
  nearHills: 0x06121e,

  // The rideable ground
  groundTop: 0x1d4a5e,   // the surface you skate
  groundLip: 0x123344,
  groundBody:0x050e18,   // the mass below, silhouette

  // The rider: a fat bird on a skateboard. It is the one warm thing in a cold
  // world, so it carries the same three hues the human rider did — the red mass,
  // the cream, the yellow — just rearranged into a bird.
  bird:      0xe0483f,   // the body: one big round-ish mass
  belly:     0xffcf9e,   // cream, front-heavy, so the silhouette has a front
  wing:      0xa8322c,   // a darker tone of the body, or the wing vanishes
  beak:      0xf5d13f,   // beak and feet, the only yellow
  eye:       0xf7f3ea,
  board:     0xf2f0e6,
  wheels:    0x2a2833,
  ink:       0x03060c,
  scarf:     0xffd23f,   // streams behind: it says which way, and how fast

  // Feedback
  perfect:   0x8fe6d8,
  fever:     0x9fd8e8,
  bail:      0xff6a5a,
  dust:      0xffffff,
  hudInk:    0xf4f1e8,
};

// HDR glow. Over 1.0 on any channel = picked up by bloom.
export const GLOW = {
  edge:    [0.55, 1.5, 1.85],   // the lit lip of the hill you ride
  perfect: [0.7, 2.0, 1.9],
  fever:   [1.0, 1.7, 2.0],
};

// ── The hours ──────────────────────────────────────────────────────────────
// The run travels dusk → night → aurora → dawn and round again, one every
// HOUR_LEN metres. Every hour keeps the house rule: a near-black world whose
// only bright thing is the lit edge of the hill. Only the light changes.
//   sky top / middle / horizon, moon-or-sun, far / mid / near hills,
//   the ground you ride, the light inside the hill, its glowing edge (HDR), stars
export const HOUR_LEN = 420;
export const HOURS = [
  { sky: [0x140a2e, 0x6a2a63, 0xf0764f], sun: 0xffd9a0, hills: [0x6b2f5c, 0x3a1c46, 0x1c0f2a], top: 0x8a3f5c, in: 0x5a1f48, edge: [1.75, 0.62, 0.34], stars: 0.15 },
  { sky: [0x03060c, 0x0b2440, 0x1c5670], sun: 0xc4ecf6, hills: [0x173f58, 0x0d2840, 0x071626], top: 0x1d4a5e, in: 0x0d3a52, edge: [0.55, 1.5, 1.85], stars: 1 },
  { sky: [0x04081c, 0x0d3b46, 0x2f9c74], sun: 0xd8ffe4, hills: [0x1b5a54, 0x123a44, 0x0a1c2a], top: 0x246a58, in: 0x0f4a44, edge: [0.7, 1.9, 0.95], stars: 0.8 },
  { sky: [0x1b2350, 0x8a5a94, 0xffb98a], sun: 0xfff0c4, hills: [0x8b5f90, 0x4d3a6c, 0x231d42], top: 0x9a6a8c, in: 0x55376e, edge: [1.7, 1.0, 0.7], stars: 0 },
];

// Zone tints for Run mode districts (design doc §7 — phase change re-tints the
// same geometry). Endless uses the base scheme above.
export const ZONES = {
  dusk:     { groundTop: 0x6fe0b0, groundLip: 0x2f9e77, groundBody: 0x14343a },
  plaza:    { groundTop: 0xf2e6c9, groundLip: 0xc2a878, groundBody: 0x4a3b2c },
  docks:    { groundTop: 0x8fd4ff, groundLip: 0x3f86bb, groundBody: 0x16304a },
  downtown: { groundTop: 0xd7c6ff, groundLip: 0x7f68c4, groundBody: 0x241b3d },
};
