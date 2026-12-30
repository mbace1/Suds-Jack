// THE FIGHTERS THAT MOVE (v46): which drawing of a packed sheet is on screen.
//
// Pure — no DOM, no clock — so a bare-node gate holds every timing. The sheets
// are packed by tools/clips/pack.py out of the finished clips in
// art-src/sprites/cast/.
//
// One sheet per fighter: a column per drawing, a row per facing. Row 0 looks
// DOWN-right along a tile edge, row 1 UP-right; mirrored, that is the board's
// four directions. Nobody ever looks flat left or right.

export const CELL_W = 128, CELL_H = 104;
// Sheet pixels to one of those units. The people are ~276 pixels tall in their
// own drawings; this keeps 232 of them (v50). It was 1, which kept 58.
export const FINE = 4;
export const sheetSrc = id => `art-src/sprites/bodies/${id}.webp`;
// Who has a drawn sheet, by unit or enemy id. Everyone else keeps one plate.
export const BODY_SHEETS = new Set([
  'cleaver', 'conductor', 'denny', 'deuce', 'grunt_alfie', 'grunt_barfly', 'grunt_beard', 'grunt_chain',
  'grunt_curt', 'grunt_duffy', 'grunt_hollow', 'grunt_milo', 'grunt_ragged', 'grunt_runt', 'grunt_sable',
  'grunt_smoke', 'grunt_spike', 'grunt_tanner', 'grunt_track', 'gunner', 'knuckle', 'leopard',
  'otter', 'reed', 'rook', 'sledge', 'vex',
]);
// The six stock fighters were one man with six weapons. They wear people who are
// drawn, matched by what they carry. Looks only: names, stats and rules stay.
export const STAND_INS = {
  blade: ['otter'], niner: ['deuce'], wrench: ['rook'],
  grunt_blunt: ['grunt_duffy', 'grunt_ragged', 'knuckle'], grunt_handgun: ['grunt_track', 'denny', 'gunner'],
  grunt_shotgun: ['gunner', 'grunt_tanner', 'grunt_sable', 'denny'],
};
/** Who looks like whom in one fight: uid -> sheet, nobody twice while there is a choice. */
export function castBodies(units, encounter = {}, cast = new Map()) {
  const own = [...(encounter.playerSpawns || []).map(s => s.unit), ...(encounter.enemySpawns || []).map(s => s.enemy), ...(encounter.reinforcements || []).map(s => s.enemy)];
  const taken = new Set([...own, ...cast.values()]);
  // Somebody of yours may be wearing a drawing a rival was born with (house.js):
  // yours keeps it, and the rival looks like somebody else tonight.
  const ours = new Set(units.filter(u => u.body).map(u => u.body)); ours.forEach(b => taken.add(b));
  for (const u of units) {
    if (cast.has(u.uid)) continue;
    const pool = STAND_INS[u.defId];
    const spare = () => [...BODY_SHEETS].filter(b => b.startsWith('grunt_')).find(b => !taken.has(b));
    const body = u.body || (BODY_SHEETS.has(u.defId) ? (u.faction === 'enemy' && ours.has(u.defId) && spare()) || u.defId : pool && (pool.find(b => !taken.has(b)) || pool[0]));
    if (body) { cast.set(u.uid, body); taken.add(body); }
  }
  return cast;
}
// Where the feet stand inside a cell, and how tall a standing fighter is.
export const FOOT_X = 64, FOOT_Y = 84, STAND = 58;

// THE FIFTEEN DRAWINGS, in sheet order (the packer's NAMES; a gate compares
// them). Few and strong rather than many and weak: a pixel sprite is read as a
// run of held poses.
export const NAMES = ['idle', 'run1', 'run2', 'run3', 'run4', 'ready', 'windup', 'contact', 'follow', 'recover', 'impact', 'recoil', 'stagger', 'buckle', 'down'];
const f = (d, ms, more) => ({ d: NAMES.indexOf(d), ms, ...more });

// Which drawing, for how long. The two guides are the owner's: FINAL FANTASY
// TACTICS for standing and walking (nobody is ever quite still, a walk is four
// drawings, two facings mirrored cover the four tile directions) and METAL SLUG
// TACTICS for a blow (hold the wind-up, land it in one drawing, take your time
// coming out). The hold is what makes it read: a swing with no wait before it
// is only a blur. `low` drops the body a hair onto its legs, so a sprite
// breathes without a second drawing.
export const CLIPS = {
  idle: [f('idle', 520), f('idle', 440, { low: 1 })],
  run: [f('run1', 80), f('run2', 80), f('run3', 80), f('run4', 80)],
  strike: [f('ready', 50), f('windup', 180), f('contact', 130, { contact: true }), f('follow', 150), f('recover', 110)],
  hit: [f('impact', 90), f('recoil', 170), f('impact', 70)],
  down: [f('impact', 70), f('stagger', 130), f('buckle', 150), f('down', Infinity)],
};

export const LOOPS = new Set(['idle', 'run']);
const sum = list => list.reduce((n, x) => n + x.ms, 0);
/** How long one pass of a clip takes. */
export const clipMs = name => sum(CLIPS[name]);
/** When the blow lands, measured from the start of the swing. */
export const CONTACT_MS = sum(CLIPS.strike.slice(0, CLIPS.strike.findIndex(x => x.contact)));

/** What to draw for a clip at `ms` ({ col, low }), or null once it has ended. */
export function frameAt(name, ms) {
  const list = CLIPS[name];
  if (!list) return null;
  let t = Math.max(0, ms);
  if (LOOPS.has(name)) t %= clipMs(name);
  for (const x of list) {
    if (t < x.ms) return { col: x.d, low: x.low || 0 };
    t -= x.ms;
  }
  return null;
}
