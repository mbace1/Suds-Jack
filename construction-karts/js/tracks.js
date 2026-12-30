// The four cup courses and the Long Haul. A course is ONE BIG THING you can see
// from the start line, and the road is whatever gets you round it. It crosses
// over itself, coils, falls off edges. If it could be a real kart track, it is
// wrong.
//
// Points are [x, z, y, {w: half width}]. Everything on the road is placed by
// point number; `M.name` is the number a stretch starts at.
// themes: 0 groundworks · 1 pipeworks · 2 grove · 3 night shift
function path() {
  const p = [], M = {}, o = {
    p, M, mark(n) { M[n] = p.length; return o; }, to(x, z, y, w) { p.push([x, z, y, w && { w }]); return o; },
    // part of a coil: centre, radius from → to, angle from → to (degrees), n steps, height from → to
    arc(cx, cz, r0, r1, a0, a1, n, y0, y1, w) { for (let i = 0; i <= n; i++) { const t = i / n, a = (a0 + (a1 - a0) * t) * Math.PI / 180, r = r0 + (r1 - r0) * t; o.to(+(cx + Math.cos(a) * r).toFixed(2), +(cz + Math.sin(a) * r).toFixed(2), +(y0 + (y1 - y0) * t).toFixed(2), w); } return o; },
  };
  return o;
}
const line = (u, y = 0) => ({ u, y, ds: [-7, -3.5, 0, 3.5, 7] });

// THE PIT: down the spiral round a digger as big as a house, out underneath
// the road you came in on, up a conveyor belt, over the gap.
const groundworks = (() => {
  const { p, M } = path().to(-10, -70, 34, 11).to(40, -70, 34, 13).mark('coil').arc(90, 12, 82, 40, -90, 450, 14, 34, 2, 9.5)
    .mark('under').to(35, 53, 2, 10).to(-15, 46, 2, 11).mark('bowl').to(-62, 52, 3, 12).to(-115, 62, 3, 13).to(-168, 40, 6, 12).mark('belt').to(-196, -8, 15, 9.5).to(-180, -54, 27, 9.5).mark('leap').to(-130, -70, 37, 11).to(-84, -70, 34.5, 13);
  const c = M.coil;
  return {
    id: 'groundworks', theme: 0, laps: 3, width: 9.5, pts: p,
    skins: [[0, c + 0.4, 'card'], [c + 0.4, M.under + 0.6, 'dirt'], [M.under + 0.6, M.belt, 'card'], [M.belt, M.leap + 0.25, 'steel'], [M.leap + 0.25, 99, 'card']],
    flags: { SKY: [[c + 5, c + 7.4], [M.leap - 0.9, M.leap + 0.12], [M.leap + 0.55, M.leap + 0.95]], GAP: [[M.leap + 0.12, M.leap + 0.55]], OPEN_R: [[c + 1.5, c + 4.5], [c + 8, c + 12]], RIDE_L: [[c + 0.5, c + 3.5]] },
    bowls: [[M.bowl, M.belt - 0.2, 6]],
    hills: [{ u: c - 0.35, h: 2.4, up: 16 }, { kind: 'roll', u: c + 9.2, n: 3, gap: 0.62, h: 1.3 }, { u: M.under + 1.1, h: 2.2, up: 15 }],
    branches: [{ id: 'span', kind: 'girder', lap: 2, from: M.under + 1.6, to: M.belt + 0.55, bridge: true, width: 3.8, shoulder: 0.9, flags: { OPEN_L: [[1, 2]], OPEN_R: [[1, 2]] }, pts: [[-42, 48, 0], [-92, 28, 7], [-150, 6, 5], [-194, -27, 0]] }],
    ramps: [{ u: M.leap + 0.12, h: 1.6, len: 11, w: 10.8 }],
    belts: [{ from: M.belt, to: M.leap, d0: -9.5, d1: -3.2, v: 9 }, { from: M.belt, to: M.leap, d0: -3.2, d1: 3.2, v: -7 }, { from: M.belt, to: M.leap, d0: 3.2, d1: 9.5, v: 9 }],
    pads: [{ u: 0.7, d: 5 }, { u: M.leap - 0.25, d: -6 }, { u: M.leap - 0.25, d: 6 }, { u: M.under - 0.6, d: 0 }, { on: 'span', u: 1.4 }],
    rails: [{ kind: 'pipe', from: c + 8.2, to: c + 11.4, d: 9.8, h: 2.4 }, { kind: 'pipe', from: M.bowl + 0.2, to: M.bowl + 1.9, d: 0, h: 5 }],
    boxes: [line(c + 1.2), line(c + 7.6), line(M.bowl + 0.6), line(M.leap + 0.97)],
    bolts: [{ u: 0.5, d: -4 }, { u: c + 2.6, d: -5, n: 8 }, { u: c + 6, d: 4 }, { u: c + 10.6, d: -4, n: 8 }, { u: M.bowl + 1.2, d: -9, n: 6 }, { u: M.bowl + 1.7, d: 9, n: 6 }, { u: M.belt + 0.7, d: 6 }, { on: 'span', u: 0.8, n: 7 }],
    swings: [{ u: M.under + 0.35, amp: 7, period: 5 }],
    bounces: [{ u: M.bowl + 2.45, ds: [-5, 5] }],
    bigs: [{ k: 'excavator', x: 92, z: 10, y: 1, s: 58, spin: 0.35, turn: 2.4 }, { k: 'ring', u: 0.9, r: 15, c: '#ff8a2a', dot: '#fff4df' }, { k: 'ring', u: M.bowl - 0.25, r: 15, c: '#2f8fe0', dot: '#ffc21f' }, { k: 'workerbot', u: M.leap + 0.35, d: 34, s: 30, y: -34, turn: -1.4 }, { k: 'dumptruck', u: M.bowl + 1.1, d: -44, s: 26, turn: 0.5 }, { k: 'crane', u: M.leap - 1.5, d: 38, s: 30, turn: 1 }],
  };
})();

// THE SPLASH: a water slide that dives under the start, a lake, and a pipe that
// winds itself up the water tower.
const pipeworks = (() => {
  const { p, M } = path().to(-30, 60, 38, 11).to(12, 60, 38, 12).mark('slide').arc(55, 118, 58, 58, -90, 180, 8, 37, 13, 10.5).mark('chute').to(-3, 74, 10, 10).to(-3, 20, 5, 10).mark('lake').arc(-69, -34, 66, 66, 0, -180, 5, 0, 0, 15)
    .mark('tower').arc(-91, 16, 44, 44, 180, -270, 12, 3, 38, 9);
  const s = M.slide, t = M.tower;
  return {
    id: 'pipeworks', theme: 1, laps: 3, width: 10, pts: p,
    skins: [[0, s + 0.3, 'card'], [s + 0.3, M.lake - 0.2, 'flume'], [M.lake - 0.2, t, 'plank'], [t, t + 5.5, 'steel'], [t + 5.5, 99, 'card']],
    flags: { SKY: [[0, s + 5.5], [t + 2.2, 99]], WATER: [[M.lake + 0.2, t - 0.35]], TUNNEL: [[t + 6.2, t + 8.4]], OPEN_L: [[t + 9.5, t + 11.5]], OPEN_R: [[t + 3.5, t + 5.8]] },
    bowls: [[s + 0.3, M.chute + 1.2, 6.5], [t + 0.4, t + 5.4, 4]],
    hills: [{ kind: 'roll', u: s + 2.3, n: 3, gap: 1.1, h: 1.6, up: 13, down: 12 }, { u: M.lake - 0.12, h: 2.6, up: 18 }, { u: t + 9.6, h: 1.8, up: 14 }],
    branches: [{ id: 'pipe', kind: 'pipe', lap: 2, from: M.lake - 0.55, to: t + 0.35, width: 4, shoulder: 0.9, bridge: true, flags: { TUNNEL: [[0.5, 3.4]] }, pts: [[-3, -4, 0], [-34, -44, 6], [-72, -58, 7], [-112, -44, 5], [-135, 6, 0]] }],
    ramps: [{ u: M.lake + 2.6, h: 1.8, len: 10, w: 4, d: -8 }, { u: M.lake + 3.4, h: 1.8, len: 10, w: 4, d: 8 }],
    pads: [{ u: s - 0.25, d: 0, w: 2.6 }, { u: M.chute + 1.3, d: -4 }, { u: M.chute + 1.3, d: 4 }, { u: t + 0.9, d: 0 }, { u: t + 8.8, d: 4 }, { on: 'pipe', u: 0.8 }, { on: 'pipe', u: 2.4 }],
    rails: [{ kind: 'pipe', from: M.chute + 0.1, to: M.chute + 1.3, d: 0, h: 4.4 }, { kind: 'pipe', from: M.lake + 0.7, to: M.lake + 2.2, d: 9, h: 2.8 }],
    boxes: [line(0.75), line(s + 4.2), line(M.lake + 1.7), line(t + 5), line(t + 10.4)],
    bolts: [{ u: s + 1.2, d: 8, n: 7 }, { u: s + 3, d: -8, n: 7 }, { u: s + 6.1, d: 8, n: 7 }, { u: M.lake + 1.1, d: -7, n: 7 }, { u: M.lake + 3.6, d: 0, n: 7 }, { u: t + 2.4, d: 6, n: 7 }, { u: t + 7, d: 0, n: 8 }, { on: 'pipe', u: 1.4, n: 7 }],
    vents: [{ u: t + 5.9, d: -4 }, { u: t + 6.0, d: 4, phase: 2 }],
    bounces: [{ u: M.lake + 2, ds: [-6, 4], vy: 14 }, { u: M.lake + 4.1, ds: [-3, 7], vy: 14 }],
    bigs: [{ k: 'tank', x: -91, z: 16, y: -1, r: 27, h: 60 }, { k: 'ring', u: s - 0.1, r: 15, c: '#1f8fe0', dot: '#ffffff' }, { k: 'pipelayer', x: -69, z: -30, y: -4, s: 24, turn: 0.6, spin: 0.15 }, { k: 'hopper', u: s + 4, d: 36, s: 30, y: -24, turn: 2.6 }, { k: 'ring', u: M.lake + 0.5, r: 19, c: '#ff8a2a', dot: '#fff4df' }, { k: 'boltbot', u: M.lake + 3, d: 40, s: 26, turn: -1.5 }],
  };
})();

// THE TREE: up and round it on planks, out of the top, and fly.
const grove = (() => {
  const { p, M } = path().to(-20, 0, 4, 11).to(30, -3, 3, 11).to(75, 0, 4, 11).mark('tree').arc(120, 46, 46, 42, -90, 450, 14, 5, 50, 8.5).mark('top').to(96, 88, 51, 9).mark('land').to(-24, 94, 22, 15).to(-62, 110, 15, 12).to(-110, 88, 11, 10).to(-160, 102, 9, 10).to(-203, 66, 8, 10).to(-198, 18, 6, 10).to(-160, -3, 4, 10).to(-108, 0, 4, 11);
  const t = M.tree, l = M.land;
  return {
    id: 'grove', theme: 2, laps: 3, width: 9.5, pts: p,
    skins: [[0, t + 0.5, 'moss'], [t + 0.5, M.top + 0.1, 'plank'], [M.top + 0.1, l + 1.5, 'moss'], [l + 1.5, l + 3.2, 'dirt'], [l + 3.2, 99, 'moss']],
    flags: { SKY: [[t + 2.6, M.top + 0.1]], GAP: [[M.top + 0.1, l - 0.08]], GLIDE: [[M.top - 0.05, l + 0.05]], TUNNEL: [[1.1, 1.9]], OPEN_L: [[t + 4, t + 9], [t + 10.5, t + 13.5]], RIDE_R: [[l + 4.2, l + 5.6]] },
    bowls: [[l + 0.6, l + 2.4, 5]],
    hills: [{ u: 0.75, h: 2, up: 14 }, { u: t + 3.4, h: 1.6, up: 13 }, { u: t + 9.8, h: 1.7, up: 13 }, { kind: 'roll', u: l + 2.7, n: 3, gap: 0.34, h: 1.5 }, { u: l + 6.4, h: 2.4, up: 16 }],
    branches: [{ id: 'rope', kind: 'rope', lap: 3, from: l + 0.9, to: l + 5.7, width: 3.4, shoulder: 0.6, bridge: true, flags: { OPEN_L: [[1, 2]], OPEN_R: [[1, 2]] }, pts: [[-58, 109, 0], [-100, 60, 6], [-142, 34, 5], [-172, -1, 0]] }],
    ramps: [{ u: M.top + 0.1, h: 2.6, len: 14, w: 9, glide: true }],
    pads: [{ u: M.top - 0.6, d: 0, w: 2.6 }, { u: 2.5, d: 4 }, { u: t + 6.6, d: -4 }, { u: l + 3.6, d: 4 }, { u: l + 7.3, d: -5 }, { on: 'rope', u: 1.6 }],
    rails: [{ kind: 'log', from: t + 4.6, to: t + 7.6, d: 8.6, h: 2.4 }, { kind: 'log', from: l + 4.3, to: l + 5.5, d: -9.6, h: 2.6 }],
    boxes: [line(2.3), line(t + 5.6), line(t + 11.6), line(l + 1.6), line(l + 5.2)],
    bolts: [{ u: 1.3, d: 0, n: 7 }, { u: t + 1.6, d: 4, n: 7 }, { u: t + 8.2, d: -4, n: 7 }, { u: M.top + 0.45, d: 0, y: 2, n: 9 }, { u: l + 0.9, d: -9, n: 6 }, { u: l + 1.9, d: 8, n: 6 }, { u: l + 4.5, d: 3, n: 7 }, { on: 'rope', u: 1.1, n: 7 }],
    swings: [{ u: l + 4.0, amp: 6, period: 4.6 }],
    bounces: [{ u: l + 0.32, ds: [-9, 0, 9], vy: 15 }, { u: l + 6.95, ds: [-5, 5], vy: 13 }],
    bigs: [{ k: 'tree', x: 120, z: 46, y: 0, r: 28, h: 84 }, { k: 'tree', x: 194, z: -14, r: 6, h: 56 }, { k: 'tree', x: 196, z: 96, r: 7, h: 66 }, { k: 'tree', x: 60, z: 138, r: 6, h: 52 }, { k: 'tree', x: 62, z: -48, r: 6, h: 60 }, { k: 'tree', x: -72, z: 48, r: 6, h: 44 }, { k: 'bucket', u: l + 0.4, d: 32, s: 24, turn: -1.3 }, { k: 'rollerbot', u: l + 3, d: 34, s: 22, turn: -1.5 }, { k: 'shrooms', u: l + 0.4, d: -34 }, { k: 'shrooms', u: l + 5, d: 30 }, { k: 'shrooms', u: 0.6, d: 30 }, { k: 'cherrypicker', u: t - 0.4, d: -34, s: 26, turn: 1.9 }],
  };
})();

// THE LIGHTS: a road of light tiles in the night sky, down into the container
// streets where the weights fall, and up round the crane again.
const nightshift = (() => {
  const k = 1.08, { p, M } = path().to(-20 * k, 0, 32, 11).to(30 * k, 0, 32, 11).mark('fall').arc(76 * k, 78 * k, 78 * k, 78 * k, -90, 180, 8, 32, 3, 9.5).mark('street').to(-2 * k, 42 * k, 0, 11).to(13 * k, 6 * k, 0, 10).to(-14 * k, -30 * k, 0, 10).mark('climb').arc(-79 * k, -72 * k, 72 * k, 72 * k, 0, -270, 9, 1, 32, 9);
  const f = M.fall, s = M.street, c = M.climb;
  return {
    id: 'nightshift', theme: 3, laps: 3, width: 9.5, pts: p,
    skins: [[0, f + 4.6, 'neon'], [f + 4.6, s - 0.5, 'steel'], [s - 0.5, c + 1, 'brick'], [c + 1, c + 4, 'steel'], [c + 4, 99, 'neon']],
    flags: { SKY: [[0, f + 6.4], [c + 2.6, 99]], GAP: [[f + 3.1, f + 3.52]], OPEN_L: [[0.2, f + 2.5], [f + 3.9, f + 4.6], [c + 5, c + 9]], OPEN_R: [[f + 0.2, f + 2.5], [c + 5, c + 8]] },
    bowls: [[f + 4.8, s - 0.6, 6]],
    hills: [{ kind: 'roll', u: f + 0.6, n: 3, gap: 0.42, h: 1.4 }, { u: s + 0.05, h: 2.2, up: 15 }, { u: c + 4.2, h: 2.2, up: 16 }, { u: c + 6.6, h: 2.2, up: 16 }],
    branches: [{ id: 'deck', kind: 'container', lap: 3, from: c + 0.25, to: c + 6.2, width: 4.2, shoulder: 0.8, bridge: true, flags: { OPEN_L: [[1, 2]], OPEN_R: [[1, 2]], GAP: [[1.42, 1.56]] }, pts: [[-8.5, -90, 0], [-50, -108, 5], [-105, -84, 4], [-160, -58, 0]] }],
    ramps: [{ on: 'deck', u: 1.42, h: 1.4, len: 9, w: 5 }, { u: f + 3.1, h: 1.8, len: 12, w: 9.2 }],
    belts: [{ from: c + 1, to: c + 4, d0: -9, d1: 0, v: 8 }, { from: c + 1, to: c + 4, d0: 0, d1: 9, v: -6 }],
    pads: [{ u: f + 2.8, d: 0, w: 2.6 }, { u: s - 0.75, d: 0 }, { u: c + 3.7, d: -4 }, { u: c + 8.3, d: 4 }, { on: 'deck', u: 1.05 }],
    rails: [{ kind: 'cable', from: f + 3.0, to: f + 4.4, d: -8.4, h: 2.8 }, { kind: 'cable', from: c + 4.6, to: c + 6.4, d: -8.6, h: 3 }, { kind: 'cable', from: s + 0.4, to: s + 1.7, d: 10.6, h: 2.8 }],
    boxes: [line(0.75), line(f + 5.6), line(s + 1.45), line(c + 3.2), line(c + 7.6)],
    bolts: [{ u: f + 1.8, d: 4, n: 7 }, { u: f + 5.2, d: -8, n: 6 }, { u: f + 6.4, d: 8, n: 6 }, { u: s + 1, d: 0, n: 7 }, { u: c + 1.6, d: -5, n: 7 }, { u: c + 5.4, d: 3, n: 7 }, { u: c + 8.4, d: -3, n: 7 }, { on: 'deck', u: 1.9, n: 6 }],
    stomps: [{ u: s + 0.72, d: -5 }, { u: s + 0.72, d: 5, phase: 1.8 }, { u: s + 1.25, d: 0, phase: 0.9 }, { u: s + 1.9, d: -5, phase: 1.8 }, { u: s + 1.9, d: 5 }, { u: s + 2.6, d: 0, phase: 0.9 }],
    bounces: [],
    bigs: [{ k: 'crane', x: -85, z: -78, y: 0, s: 44, spin: 0.5, turn: 0 }, { k: 'floodlight', u: f + 2, d: 40, s: 40, y: -30, turn: 2.2 }, { k: 'ring', u: f + 0.3, r: 14, c: '#ff4fa0', dot: '#5fd8ff', em: 1.4 }, { k: 'ring', u: f + 1.9, r: 14, c: '#5fd8ff', dot: '#ffd050', em: 1.4 }, { k: 'ring', u: c + 5.6, r: 14, c: '#ffd050', dot: '#ff4fa0', em: 1.4 }, { k: 'ring', u: c + 8.2, r: 14, c: '#8a6cff', dot: '#5fd8ff', em: 1.4 }, { k: 'forklift', x: 84, z: 86, y: 0, s: 34, turn: 2, spin: 0.3 }],
  };
})();

// ---- one road from morning to night. 4 km, no laps, 24 karts become 4.
const Z = [0, 0, 0, 20, 70, 110, 100, 50, 0, -20, 20, 90, 150, 160, 110, 60, 60, 110, 170, 190, 150, 90, 60, 90, 150, 180, 150, 90, 40, 30, 70, 130, 160, 130, 70, 30, 50, 110, 150, 130, 70, 20, 0, 0, 0];
const Y = [0, 0, 0, 3, 7, 12, 11, 13, 10, 4, 9, 10, 5, 1, 0, 0, 0, 0, 4, 10, 16, 15, 19, 16, 24, 31, 29, 38, 46, 38, 20, 22, 14, 16, 9, 13, 12, 17, 12, 14, 6, 8, 2, 0, 0];
const haul = {
  id: 'haul', open: true, theme: 0, width: 9.8,
  pts: Z.map((z, i) => [i * 88 - 20 * Math.sin(i * 1.3), z * 1.75, Y[i], i < 3 || i > 42 ? { w: 11.5 } : undefined]),
  themes: [[0, 11.5, 0], [11.5, 22.5, 1], [22.5, 33.5, 2], [33.5, 44, 3]],
  flags: { WATER: [[13.6, 17.4]], GAP: [[7.35, 7.52], [28.5, 29.6]], GLIDE: [[28.4, 29.75]], BRIDGE: [[7.1, 7.35], [7.6, 7.9], [19.6, 21.4], [25.2, 26.2], [28.2, 28.5], [35.4, 37.2]], RIDE_L: [[4.6, 6.4], [24.4, 25.6], [37.2, 38.8]], RIDE_R: [[9.6, 11], [18.4, 19.6], [33.5, 34.8]], TUNNEL: [[22.35, 22.75]] },
  skins: [[0, 4.6, 'card'], [4.6, 8.6, 'dirt'], [8.6, 11.5, 'card'], [11.5, 13.6, 'flume'], [13.6, 18, 'plank'], [18, 22.4, 'steel'], [22.4, 26, 'moss'], [26, 28.6, 'plank'], [28.6, 31.6, 'moss'], [31.6, 33.5, 'dirt'], [33.5, 37, 'brick'], [37, 44, 'neon']],
  bowls: [[11.6, 13, 5], [24.4, 25.6, 4.5], [31.7, 33.2, 5]],
  belts: [{ from: 18.2, to: 19.2, d0: -9.8, d1: 0, v: 9 }, { from: 18.2, to: 19.2, d0: 0, d1: 9.8, v: -6 }],
  stomps: [{ u: 34.8, d: -5 }, { u: 34.8, d: 5, phase: 1.8 }, { u: 35.2, d: 0, phase: 0.9 }],
  bounces: [{ u: 15.4, ds: [-5, 5] }, { u: 29.9, ds: [-6, 0, 6], vy: 14 }, { u: 38.6, ds: [-5, 5] }],
  bigs: [{ k: 'excavator', u: 4.2, d: -46, s: 34, turn: 1 }, { k: 'ring', u: 1.4, r: 16, c: '#ff8a2a', dot: '#fff4df' }, { k: 'workerbot', u: 9.4, d: 44, s: 32, turn: -1.4 }, { k: 'ring', u: 13.3, r: 16, c: '#1f8fe0', dot: '#ffffff' }, { k: 'tank', u: 17.6, d: 56, r: 16, h: 44 }, { k: 'boltbot', u: 20.6, d: -46, s: 30, turn: 1.4 }, { k: 'tree', u: 27, d: -64, r: 13, h: 52 }, { k: 'shrooms', u: 30.3, d: 32 }, { k: 'bucket', u: 32, d: -42, s: 28, turn: 1.4 }, { k: 'crane', u: 36.5, d: 50, s: 40, turn: -1 }, { k: 'ring', u: 38.2, r: 15, c: '#ff4fa0', dot: '#5fd8ff', em: 1.4 }, { k: 'ring', u: 40, r: 15, c: '#5fd8ff', dot: '#ffd050', em: 1.4 }, { k: 'ring', u: 41.8, r: 15, c: '#ffd050', dot: '#ff4fa0', em: 1.4 }],
  hills: [{ u: 2, h: 2.4 }, { u: 5.95, h: 2 }, { kind: 'roll', u: 10.3, n: 3, gap: 0.2 }, { u: 12, h: 2.2 }, { u: 19.6, h: 2 }, { u: 23.3, h: 2.2 }, { u: 26.6, h: 2.6, up: 18 }, { kind: 'roll', u: 30.1, n: 3, gap: 0.2 }, { u: 34.2, h: 2.2 }, { kind: 'roll', u: 36.1, n: 4, gap: 0.19 }, { u: 40.9, h: 3.2, up: 20 }],
  ramps: [{ u: 7.35, h: 1.8, len: 11, w: 9.6 }, { u: 13.5, h: 1.5, len: 10, w: 9 }, { u: 28.5, h: 2.8, len: 14, w: 9.6, glide: true }, { u: 3.6, h: 1.4, len: 8, w: 3, d: -5 }, { u: 11.4, h: 1.4, len: 8, w: 3, d: 5 }, { u: 16.4, h: 1.5, len: 9, w: 3, d: -5 }, { u: 23.7, h: 1.4, len: 9, w: 3, d: 5 }, { u: 32.4, h: 1.5, len: 9, w: 3, d: -4 }, { u: 40.3, h: 1.5, len: 9, w: 3.4, d: 5 }],
  pads: [2.4, 7.1, 10.2, 13.2, 17.8, 21.6, 25, 28.2, 32, 35.2, 38.9, 41.5].map((u, i) => ({ u, d: [0, -4, 5, 0, -5, 4, -4, 0, 5, -5, 4, 0][i] })),
  rails: [{ kind: 'pipe', from: 1.8, to: 3.4, d: 11, h: 2.4 }, { kind: 'pipe', from: 8.2, to: 9.6, d: -11, h: 2.8 }, { kind: 'pipe', from: 14.6, to: 16.2, d: 11, h: 2.6 }, { kind: 'pipe', from: 20.2, to: 21.6, d: -11, h: 3 }, { kind: 'log', from: 26.3, to: 27.6, d: 11, h: 2.6 }, { kind: 'log', from: 31, to: 32.2, d: -11, h: 2.6 }, { kind: 'cable', from: 35.6, to: 37.2, d: 11, h: 3 }, { kind: 'cable', from: 39.2, to: 40.8, d: -11, h: 2.8 }],
  boxes: [3, 6.4, 9.2, 12.4, 15.2, 18.9, 21.9, 24.2, 27.3, 30.4, 33.6, 36.4, 39.4, 42].map((u) => ({ u })),
  bolts: [1.5, 4.2, 5.6, 8.5, 10.6, 14.1, 17, 19.6, 23, 25.6, 29, 31.4, 34.4, 37.8, 41].map((u, i) => ({ u, d: [-4, 4, 0, 5, -5][i % 5], y: u === 29 ? 4 : 0 })),
  vents: [{ u: 20.4, d: -4 }, { u: 20.8, d: 3, phase: 1.6 }, { u: 21.2, d: 0, phase: 2.7 }],
  swings: [{ u: 5.2, amp: 7, period: 5 }, { u: 31.7, amp: 6, period: 4.6 }],
  gates: [{ u: 7.9, keep: 20 }, { u: 14.6, keep: 16 }, { u: 22.2, keep: 12 }, { u: 30.6, keep: 8 }, { u: 37.4, keep: 4 }],
};

export const TRACKS = { groundworks, pipeworks, grove, nightshift, haul };
