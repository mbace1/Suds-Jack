// Who, on what, throwing what. No three.js, no DOM: the rules, the menus and
// the drawing all read these tables.

// Stats run 1–5 and move a kart by a few per cent, never more: the choice is
// "how it feels", and nobody should lose a race in the garage.
export const DRIVERS = [
  { id: 'eeri', name: 'Eeri', weight: 1 },
  { id: 'ade', name: 'Ade', weight: 1 },
  // Eeri's friends, the cardboard robots: js/boxhead.js
  { id: 'pip', name: 'Pip', weight: 3, box: '#ff7f6e', hat: true },
  { id: 'sunny', name: 'Sunny', weight: 2, box: '#ffc63f', hat: true },
  { id: 'plum', name: 'Plum', weight: 2, box: '#8f7be0' },
  { id: 'puddle', name: 'Puddle', weight: 1, box: '#5fb0e8' },
  { id: 'pea', name: 'Pea', weight: 1, box: '#9ccb4f', hat: true },
  { id: 'oat', name: 'Oat', weight: 3, box: '#e9e2d0', hat: true },
];

// len = metres nose to tail on the road. seat = where the driver sits, in the
// model's own units. Each has one line that says who it is.
export const MACHINES = [
  { id: 'dumptruck', name: 'Tipper', speed: 5, accel: 2, turn: 2, weight: 5, dirt: 4, len: 3.0, seat: [-0.72, 1.16, 0], ds: 1.25 },
  { id: 'forklift', name: 'Forks', speed: 3, accel: 4, turn: 4, weight: 3, dirt: 2, len: 2.7, seat: [-0.33, 0.62, 0], ds: 0.95 },
  { id: 'roller', name: 'Rolla', speed: 4, accel: 2, turn: 3, weight: 5, dirt: 5, len: 2.8, seat: [-0.62, 1.16, 0], ds: 1.05 },
  { id: 'excavator', name: 'Digby', speed: 4, accel: 3, turn: 3, weight: 4, dirt: 5, len: 3.1, seat: [-1.02, 0.86, 0.06], ds: 0.95 },
  { id: 'crane', name: 'Hookie', speed: 5, accel: 1, turn: 2, weight: 5, dirt: 3, len: 2.7, seat: [-1.12, 1.18, 0], ds: 1.05, tall: true },
  { id: 'pipelayer', name: 'Pipsa', speed: 3, accel: 3, turn: 3, weight: 4, dirt: 5, len: 2.9, seat: [-0.72, 1.12, 0], ds: 1.05 },
  { id: 'cherrypicker', name: 'Cherry', speed: 4, accel: 3, turn: 2, weight: 4, dirt: 2, len: 2.9, seat: 'basket', bx: 0, ds: 1.05 },
  { id: 'floodlight', name: 'Beamer', speed: 2, accel: 5, turn: 4, weight: 2, dirt: 3, len: 2.3, seat: [-0.38, 0.92, 0], ds: 1.0 },
  { id: 'compressor', name: 'Puff', speed: 3, accel: 4, turn: 5, weight: 2, dirt: 1, len: 2.4, seat: [-0.2, 0.52, 0], ds: 0.52 },
  { id: 'generator', name: 'Genny', speed: 2, accel: 5, turn: 5, weight: 2, dirt: 2, len: 2.1, seat: [0, 0.78, 0], ds: 0.56, wheels: true },
  { id: 'wheelbarrow', name: 'Barrow', speed: 1, accel: 5, turn: 5, weight: 1, dirt: 4, len: 2.6, seat: [0.02, 0.36, 0], ds: 0.56, flip: true },
  { id: 'rollerbot', name: 'Dozy', speed: 3, accel: 4, turn: 4, weight: 3, dirt: 4, len: 2.2, seat: [-0.02, 0.45, 0], ds: 0.5 },
];

// body colours: the yellow of a machine is turned to this hue, everything that
// isn't yellow stays as it was painted
export const PAINTS = [
  { id: 'yellow', hex: '#ffc21f' }, { id: 'orange', hex: '#ff6a1a' }, { id: 'red', hex: '#e8322a' },
  { id: 'pink', hex: '#ff6fa8' }, { id: 'violet', hex: '#8a5cf0' }, { id: 'blue', hex: '#2f7df0' },
  { id: 'teal', hex: '#18b8a8' }, { id: 'green', hex: '#46b83c' }, { id: 'white', hex: '#f1ead8' }, { id: 'black', hex: '#3a3f4a' },
];

export const CLASSES = [
  { id: 'small', k: 0.74, ai: 0.9 }, { id: 'day', k: 0.87, ai: 0.965 },
  { id: 'rush', k: 1, ai: 0.985 }, { id: 'mirror', k: 1, ai: 1.0, mirror: true },
];

export const POINTS = [15, 12, 10, 9, 9, 8, 8, 7, 7, 6, 6, 6, 5, 5, 5, 4, 4, 4, 3, 3, 3, 2, 2, 1];

// `drag` can be held behind the kart as a shield. `w` = weight at the front,
// middle and back of the field.
export const ITEMS = {
  bolts: { w: [30, 6, 0] },
  juice: { w: [4, 26, 12], uses: 1 },
  juice3: { w: [0, 14, 26], uses: 3 },
  gold: { w: [0, 2, 16], time: 7.5 },
  tyre: { w: [20, 14, 0], drag: true },
  tyre3: { w: [2, 12, 2], uses: 3, drag: true },
  vac: { w: [4, 22, 6], drag: true },
  paint: { w: [26, 8, 0], drag: true },
  hopper: { w: [2, 10, 4], drag: true },
  horn: { w: [8, 4, 0] },
  roller: { w: [4, 9, 2] },
  spring: { w: [6, 9, 3] },
  hat: { w: [0, 3, 16], time: 7.5 },
  power: { w: [0, 0, 7] },
  ball: { w: [0, 3, 5] },
  truck: { w: [0, 0, 18], time: 6 },
};
export const ITEM_IDS = Object.keys(ITEMS);

export const CUP = ['groundworks', 'pipeworks', 'grove', 'nightshift'];
