// shots.js — THE PODS' OWN SHOTS (v195): five weapons told apart by eye, by ear and by the hole they leave (render/shots.js,
// audio.js, render/actors.js _bite). A look and a sound only: speed, count and the 0.15 m a shot hits within are
// TUNING.bullets' and TUNING.hero.weapons'. The bare gun is not here: it is as it was.
//
// What the five share is a pale `mint` nose (each says how many m of it), so a shot of yours never reads as a gel's, which
// is a round ball with a white middle, whatever the two colours are.
//   body   `a` m round at the nose, `b` at the tail, `len` m between; `across`: it lies across its flight; `tear`: a tear's
//          shape, drawn in to a point behind; `at`: more than one a shot, [forward, side] m each
//   sound  tones [wave, from Hz, to Hz, s, level, after s], a hiss [s, level, from Hz, to Hz, q], every `every`th volley, each
//          up to `vary` off its pitch; or one `hold` kept up while you fire, which sinks to `sink`[1] of its level over
//          `sink`[0] s, so a long fight is not a whistle
//   hole   in a big jelly, × the bare gun's: `wide`, `deep` (or `through` it, a straight bore at most that far), `chunk` how
//          often it takes a lump, `same` shots down one hole, or a `row` that many widths apart, `half` to each side. None:
//          the bare gun's. Together they take about as much of a body as the gun does (test/shots.mjs)
//   pop    flat kites out of the muzzle, [angle, from, long, wide] in m, swelling from `from` for `life` s; `mint` its paleness
export const SHOTS = { mint: 0xc8ffe9, rim: 0.45, shine: 0.25, popY: 0.42, spent: 0.08,   // spent: s a short shot (SHOTGUN's) shrinks over as its reach runs out
  of: {
    laser: { color: 0xff2348, mint: 0.42, body: { a: 0.085, b: 0.05, len: 1.5 },   // a long thin needle
      sound: { hold: { type: 'triangle', f: 740, vol: 0.0125, time: 0.2, from: 1.12, ease: 0.02, sink: [1.5, 0.55] } },
      hole: { wide: 0.6, through: 2.2, chunk: 0 },
      pop: { life: 0.05, from: 0.7, mint: 0.75, kites: [[0, -0.1, 1.1, 0.16]] } },
    shotgun: { color: 0xff8a1e, mint: 0.15, body: { a: 0.145, len: 0.2, across: true },   // a short fat pellet, wider than long
      sound: { vary: 0.04, tones: [['sine', 230, 70, 0.1, 0.035], ['triangle', 520, 150, 0.05, 0.04]], hiss: [0.045, 0.035, 1300, 450, 0.8] },
      hole: { wide: 1.35, deep: 0.65, chunk: 0.3 },
      pop: { life: 0.07, from: 0.6, mint: 0.75, kites: [[-0.8, 0, 0.5, 0.2], [-0.42, 0, 0.75, 0.26], [0, 0, 0.9, 0.3], [0.42, 0, 0.75, 0.26], [0.8, 0, 0.5, 0.2]] } },
    burst: { color: 0x12d8c0, mint: 0.13, body: { a: 0.075, len: 0.24 }, at: [[0.1, 0], [-0.08, 0.13], [-0.08, -0.13]],   // three slugs tight together
      sound: { vary: 0.02, tones: [['triangle', 760, 520, 0.028, 0.055], ['triangle', 760, 520, 0.028, 0.045, 0.045], ['triangle', 900, 600, 0.034, 0.048, 0.09]] },
      hole: { wide: 0.8, deep: 1.45, same: 8, chunk: 0.5 },
      pop: { life: 0.06, from: 0.6, mint: 0.75, kites: [[-0.3, 0, 0.55, 0.14], [0, 0, 0.7, 0.14], [0.3, 0, 0.55, 0.14]] } },
    // v205 the CHEESE WIRE (sim: TUNING.hero.weapons.wire): steel, as wide as it cuts, a grip at each end. `cut`: it slices
    // a big jelly level, at the waist
    wire: { color: 0xe8f4ff, mint: 0.1, wire: { r: 0.09, wide: 2.2, grip: 0.24, bow: 0.4 }, body: { a: 0.17, len: 0, across: true }, cut: 'waist',
      sound: { vary: 0.02, tones: [['triangle', 1560, 1180, 0.22, 0.05], ['triangle', 2340, 1790, 0.16, 0.022]], hiss: [0.16, 0.05, 5200, 1800, 1.4] },
      hole: { wide: 0.7, through: 3, chunk: 0 },
      pop: { life: 0.06, from: 0.6, mint: 0.75, kites: [[-1.35, 0, 0.9, 0.12], [1.35, 0, 0.9, 0.12]] } },
    rapid: { color: 0xa24dff, mint: 0.13, body: { a: 0.12, b: 0.09, len: 0.14 },   // a small bead
      sound: { every: 2, vary: 0.05, tones: [['triangle', 420, 250, 0.036, 0.046]] },
      hole: { wide: 0.78, deep: 1.7, row: 1.7, half: 0.6, chunk: 0.4 },
      pop: { life: 0.035, from: 0.7, mint: 0.75, kites: [[0, -0.05, 0.42, 0.2]] } },
    spread: { color: 0xffcf12, mint: 0.16, body: { a: 0.19, len: 0.46, tear: 1.7 },   // a wide drop, its tail behind it
      sound: { every: 2, vary: 0.05, tones: [['triangle', 980, 1620, 0.045, 0.038]], hiss: [0.05, 0.07, 2200, 6000, 1.2] },
      pop: { life: 0.055, from: 0.65, mint: 0.75, kites: [[-0.7, 0.12, 0.34, 0.12], [-0.35, 0.12, 0.34, 0.12], [0, 0.12, 0.34, 0.12], [0.35, 0.12, 0.34, 0.12], [0.7, 0.12, 0.34, 0.12]] } },
  } };
