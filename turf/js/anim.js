// The animation layer — plays the cast frame sets on the board.
//
// Three facts about this game shape every decision in here:
//
//  1. **combat.js is pure and bare-node tested.** No animation hook goes in
//     it. Instead this reads `state.log`, the append-only event list combat.js
//     already writes ({type:'move', uid, x, y} / {type:'attack', attackerUid,
//     targetUid, hit, killed, ...}). That log carries the attacker's identity,
//     which a state DIFF cannot recover — a diff only sees the target's hp
//     drop, so it can animate the flinch but never the swing. Same "read
//     events out of the game rather than hooking into it" discipline eeri's
//     dev/FX pack uses, with a better source than polling.
//
//  2. **The game is event-driven — render() fires from onChange(), there is
//     no rAF loop anywhere.** A playing clip needs one, so this owns it. It
//     starts on the first scheduled clip and STOPS itself the moment nothing
//     is animating: a tactics game sits idle on the player's turn for minutes
//     at a time and a permanent rAF would burn a laptop battery to redraw an
//     identical frame.
//
//  3. **Only two of the fourteen characters have frames** (gunner, leopard —
//     the cast/ pilot). Everyone else has one static plate. So every lookup
//     here is allowed to return null, and the renderer keeps its existing
//     `unit.sprite` path for them. Adding a character is one line in CAST
//     once its frames land, not a change to any of this logic.

// The feel spec (MST_PARITY §2.7). Pure and bare-node tested; this file is
// only the clock that drives it.
import { KILL, TIERS, tierFor, addTrauma, decayTrauma, shakeAt, punchAt, PUNCH_MS } from './impact.js?v=2';
import { walkPath, walkMs, alongPath, legsOf, SHOVE_MS, SETTLE } from './stage.js?v=2';
import { frameAt, clipMs, CONTACT_MS } from './bodies.js?v=5';

const CAST_DIR = 'art-src/sprites/cast/';

// Which unit ids have a real 7-pose x 2-facing frame set on disk. The value
// is the file prefix, kept separate from the unit id so a future unit can
// reuse another character's frames without being renamed.
export const CAST = {
  gunner: 'gunner',
  leopard: 'leopard',
};

// [pose, ms] pairs. `Infinity` holds that pose until something else is
// scheduled — which is what makes `idle` a resting state rather than a clip
// that ends, and what leaves a corpse lying in `death-down` rather than
// snapping back to standing.
const CLIPS = {
  idle: [['idle', Infinity]],
  move: [['move', Infinity]],   // held until the walk ends; schedule() is told how long
  attack: [['attack-windup', 230], ['attack-release', 280], ['idle', Infinity]],
  hit: [['hit', 300], ['idle', Infinity]],
  death: [['death-fall', 300], ['death-down', Infinity]],
};


// ── POSTURE: the motion that does not need a frame ─────────────────
//
// Owner, 2026-09-06: "can the TURF asset pipeline just make a standing
// cardboard character, that is then just moved to animate, while only the
// art frame changes when it's an already approved concept like 'attack with
// knife'... similar to Paper Mario, with movement more on the physical
// object and much less frames of animation."
//
// It can, and the repo had already proved both halves of it:
//
//   * ART_REQUEST §2.2 MEASURED which rows a generator can actually deliver.
//     IDLE and MOVE come back usable; ATTACK/HIT/DIE fail on every sheet
//     tested, for two independent reasons (motion FX keyed against a flat
//     background is an unsolvable conflict, and the frame pitch on those
//     rows is not uniform so a fixed-cell slice cannot extract them).
//   * spritecheck.py's standing lesson is that no similarity metric
//     separates a pose change from a camera change — a regenerated attack
//     pair passed every IoU check and was still wrong.
//   * So the seven-pose contract asked art for exactly the frames that
//     cannot be produced, and the result is on disk: TWO of fourteen
//     operators have a frame set. The other twelve are single plates that
//     slide across the board like stickers.
//   * slaykallio/js/puppet.js already ships the alternative — a flat cutout,
//     mirrored by negative scale, that TOPPLES about its feet on an axis
//     tilted into the scene when it dies, precisely because a cutout tipping
//     in the picture plane reads as a sprite rotating while one tipping into
//     the scene reads as a thing that was standing there.
//
// So the motion lives here now, as a transform, and the art contract drops
// to a standing plate. A frame swap is still honoured wherever frames exist
// (spriteFor is untouched) — it is an upgrade for an approved pose, not the
// price of admission for having a character move at all.
//
// Every value is in the units the renderer wants: `hop` and `lean` in board
// pixels and radians about the FEET, `squash` as a signed stretch, `tip`
// 0..1 for the topple. A unit doing nothing returns `IDLE_POSTURE`, which is
// not quite zero — a board of perfectly still cutouts reads as a paused game.
// yaw/pitch are the CARD's own angles (standee.js), not screen rotations:
// yaw turns it about its vertical axis and shows its cut edge, pitch takes
// it over onto the floor. `lean` survives as a small picture-plane tilt for
// the swing, because a body leaning into a blow really does tilt.
// v45: yaw is always 0. The owner asked for the cardboard to go (2026-09-29),
// and the card's TURN was half of it — a body swinging round its own axis and
// going edge-on is a paper standee's move, not a soldier's. A figure faces the
// camera and flips by mirroring, which is what Metal Slug Tactics' sprites do.
// The field is kept so standee.js's transform stays one code path.
const IDLE_POSTURE = { hop: 0, yaw: 0, pitch: 0, lean: 0, squash: 0, dir: 1 };

// Deliberately small. This is a tactics board, not a platformer: the motion
// has to say "that one moved" and then get out of the way of the numbers
// the player is actually reading.
const HOP_H = 3.2;        // board px at the top of a stride
const LEAN_MAX = 0.10;    // radians, leaning into travel
const LUNGE = 2.6;        // board px thrown toward the target on a swing
const RECOIL = 2.2;       // board px thrown away from a hit
const BREATH_H = 0.5;     // idle bob, barely there and never zero
// 70 degrees, not 90. A card taken all the way flat foreshortens to nothing
// and reads as a smear; stopping short leaves a body on the floor that is
// still legibly a body, and the extrusion showing as its top face does the
// rest of the work.
const FALL_PITCH = 1.22;

// Progress through the CURRENT step of a clip, 0..1. Takes the clock rather
// than reading one, so it stays as testable in bare node as the rest of this
// file — every timing in the suite is driven off an injected `now`.
function clipProgress(a, t) {
  const steps = CLIPS[a.clip];
  const dur = steps[a.i][1];
  if (!Number.isFinite(dur)) return 1;
  return Math.min(1, Math.max(0, (t - a.startedAt) / dur));
}

// The whole motion vocabulary, in one function, keyed off the clip the unit
// is already playing. Nothing new is tracked: `sync` has always known when a
// unit walked, swung, was hit or died — that knowledge simply had nowhere to
// go except a filename.
export function postureFor(a, tw, t) {
  const p = { ...IDLE_POSTURE };
  // Which way this motion reads on screen. render.js's projection puts +x to
  // the lower right and +y to the lower left, so the sign of (dgx - dgy) is
  // the same left/right the mirror is chosen from — one rule, two uses.
  const dir = a && a.mirror ? -1 : 1;
  p.dir = dir;

  // TRAVEL. The tween is the authority on whether a unit is between tiles,
  // because a knockback moves a unit with no clip at all. Two strides per
  // tile crossed, an arc that never quite leaves the ground.
  if (tw) {
    const k = Math.min(1, Math.max(0, (t - tw.startedAt) / tw.dur));
    const strides = Math.max(1, Math.round(Math.hypot(tw.fgx, tw.fgy) * 2));
    p.hop = Math.abs(Math.sin(k * Math.PI * strides)) * HOP_H;
    // Squash at each footfall — the arc's own low points, so the two cannot
    // drift out of phase the way two independent clocks would.
    const land = Math.max(0, -Math.cos(k * Math.PI * 2 * strides));
    p.squash = land * 0.07;
    p.lean = dir * LEAN_MAX * 0.5 * Math.sin(Math.min(1, k * 3) * Math.PI / 2);
  }

  if (!a) return p;
  const k = clipProgress(a, t);
  const pose = CLIPS[a.clip][a.i][0];

  // THE SWING. A lunge out and back, with the body leaning past its feet at
  // full extension — which is the whole reason a windup and a release read
  // as one motion rather than two pictures.
  if (pose === 'attack-windup') {
    p.lean = -dir * LEAN_MAX * 0.9 * k;
    p.hop += 0.6 * k;
  } else if (pose === 'attack-release') {
    const punch = k < 0.35 ? k / 0.35 : 1 - (k - 0.35) / 0.65;
    p.lean = dir * LEAN_MAX * 1.6 * punch;
    p.lunge = dir * LUNGE * punch;
    p.squash = 0.05 * punch;
  }
  // TAKING ONE. Thrown back and tipped away from the blow, snapping upright.
  else if (pose === 'hit') {
    const g = 1 - k;
    p.lean = -dir * LEAN_MAX * 1.3 * g;
    p.lunge = -dir * RECOIL * g;
    p.squash = -0.06 * g;
  }
  // THE TOPPLE, straight out of slaykallio/js/puppet.js and for its reason:
  // a cutout that tips in the PICTURE plane reads as a sprite being rotated,
  // and one that tips INTO the scene reads as a thing that was standing
  // there. render.js does the second by pairing the rotation with a vertical
  // squash, so the figure shortens as it goes over.
  else if (pose === 'death-fall') {
    // Over it goes, accelerating the way something toppling actually does —
    // slow off the balance point, fast into the floor.
    p.pitch = FALL_PITCH * (k * k);
    p.hop = Math.sin(k * Math.PI) * 1.4;
  } else if (pose === 'death-down') { p.pitch = FALL_PITCH; }
  // Nothing is ever perfectly still. A board of frozen cutouts reads as a
  // paused game, and this is the cheapest possible answer to that: half a
  // pixel, on a slow clock offset per unit so the squad does not breathe in
  // unison like a chorus line.
  return p;
}

export function framePath(prefix, pose, back) {
  return `${CAST_DIR}${prefix}-${pose}${back ? '-back' : ''}.png`;
}

// Feel timings. Deliberately short: this is a tactics game, and an animation
// the player has to WAIT through stops being feedback and becomes a toll on
// every single order. Long enough to read the motion, over before it is in
// the way.
// Walk and shove timings live in stage.js, which owns when things happen.
const FLASH_MS = 220, FLOAT_MS = 780;

const REST_MS = 120;
const easeOut = t => 1 - (1 - t) * (1 - t);
// When a swing lands, for a figure with no strike frames: the release pose's
// own furthest reach (postureFor's 0.35 of the way through it).
export const PLATE_CONTACT_MS = CLIPS.attack[0][1] + CLIPS.attack[1][1] * 0.35;
// The four clips a drawn fighter has frames for, by this file's names.
const BODY_CLIP = { move: 'run', attack: 'strike', hit: 'hit', death: 'down', idle: 'idle' };
// Stable per-unit phase for the idle breath. A uid, not an index: a unit's
// rhythm must not change because somebody died earlier in the array.
function hashUid(uid) {
  let h = 0;
  for (let i = 0; i < uid.length; i++) h = (h * 31 + uid.charCodeAt(i)) | 0;
  return Math.abs(h);
}

// Facing, straight out of render.js's own isometric projection
// (x = (gx-gy)*W/2, y = (gx+gy)*H/2) rather than a hand-kept lookup table:
//
//   screen dx = dgx - dgy   → negative means the move reads LEFT  → mirror
//   screen dy = dgx + dgy   → negative means the move reads UP    → away → back
//
// That is the whole "2 drawn facings cover the board's 4 directions" claim in
// cast/README.md, expressed as the two signs it actually reduces to. The
// board is orthogonal (grid.js), so exactly one of dgx/dgy is ever non-zero
// and both signs are unambiguous.
export function facingFor(dgx, dgy) {
  return { mirror: (dgx - dgy) < 0, back: (dgx + dgy) < 0 };
}

export function nearestFoe(units, u) {
  let best = null, far = Infinity;
  for (const o of units) {
    if (o.hp <= 0 || o.faction === u.faction || o.faction === 'objective') continue;
    const d = Math.abs(o.x - u.x) + Math.abs(o.y - u.y);
    if (d < far) { far = d; best = o; }
  }
  return best;
}

// onEvent fires once per log entry, in order, as sync() reads it. Audio hangs
// off this rather than walking state.log itself: two independent cursors over
// the same list is two chances to double-fire or skip, and they would drift
// the moment one of them was reset and the other was not.
//
// `onSound(entry, layer)` is told WHEN each sound is due, not merely that
// something happened: see stage.js. `bodyOf(unit)` names the packed sheet a unit
// is drawn from, or null for a single plate.
export function createAnimator({ onFrame, onEvent = null, onSound = null, bodyOf = () => null, now: rawNow = () => performance.now(), reduced = false }) {
  // THE HITSTOP CLOCK. Everything in this file reads `now()`, so freezing it
  // holds every clip, tween, flash and floater mid-pose for a beat — which is
  // what a freeze-frame IS. The game is NOT paused: no input is swallowed and
  // no turn is delayed, because main.js's phase pacing runs on its own timers.
  // Time spent frozen is subtracted rather than skipped, so a clip resumes
  // exactly where it stopped instead of jumping to where it would have been.
  let frozenUntil = 0, frozenDebt = 0, freezeBegan = 0;
  function now() {
    const t = rawNow();
    if (freezeBegan) {
      if (t < frozenUntil) return freezeBegan - frozenDebt;
      frozenDebt += t - freezeBegan;
      freezeBegan = 0;
    }
    return t - frozenDebt;
  }
  function freeze(ms) {
    if (reduced || ms <= 0) return;
    const t = rawNow();
    // A second kill inside a hitstop EXTENDS it rather than restarting it;
    // restarting would let a chain of kills hold the board still indefinitely.
    frozenUntil = Math.max(frozenUntil, t + ms);
    if (!freezeBegan) freezeBegan = t;
    start();
  }

  // The shake runs on the REAL clock, deliberately: a hitstop with the camera
  // held still as well is a dropped frame, and a hitstop with the camera
  // shaking under a frozen figure is the effect this is for.
  let trauma = 0, traumaAt = rawNow();
  let punch = 0, punchAt_ = 0;
  // uid → { prefix, body, clip, i, startedAt, mirror, back }
  const live = new Map();
  // uid -> which way somebody stands before they have done anything: toward
  // the nearest person they are here to fight, not toward the camera.
  const stance = new Map();
  // Where each unit stood last time we looked, and with how much health. The
  // move log records the DESTINATION and combat.js has already moved the unit
  // by the time we read it, so neither is recoverable from state.
  const lastPos = new Map(), lastHp = new Map();
  // uid -> [{ path, at, dur }]: glides, in fractional tiles behind the true
  // position. A list, because one order can walk somebody into a shove, and
  // each is an offset from where it ends, so they simply add.
  const tweens = new Map();
  const flashes = new Map();   // uid -> { startedAt, dur }
  const hurts = new Map();     // uid -> [{ at, was }]: health not yet lost on screen
  const busy = new Map();      // uid -> when it is free to start something else
  const ghosts = new Map();    // tile -> [{ at, was }]: cover the rules broke and the eye has not
  const falls = new Map();     // uid -> when they went over the side
  const cues = [];             // { at, fn }: everything that waits for its moment
  const fx = [];               // { kind, gx, gy, dir, startedAt, dur }
  let pushAt = null;           // the tile a kill pushes the camera toward
  let lastTier = null;         // the tier of the most recent blow
  const floats = [];           // { gx, gy, text, kind, startedAt, dur }
  let cursor = 0;       // how far through state.log we have read
  let raf = null;

  // units.json's `id` becomes `defId` on the live unit (combat.js makeUnit).
  const prefixFor = unit => (unit && CAST[unit.defId]) || null;

  // EVERY unit gets a clip, frames or not. Through v45 this returned early for
  // a unit with no frame set, which was twelve of the fourteen operators and
  // every rival in the game: postureFor's lunge, flinch and fall were written
  // for exactly those figures and had never once run on them.
  function schedule(unit, clipName, facing, at = now()) {
    const prev = live.get(unit.uid);
    // A death outranks everything: a unit killed by the blow that also made
    // it flinch must not be left playing `hit` over its own corpse.
    if (prev && prev.clip === 'death' && clipName !== 'death') return;
    live.set(unit.uid, {
      prefix: prefixFor(unit),
      body: bodyOf(unit),
      clip: clipName,
      i: 0,
      startedAt: at,
      ...(facing || prev ? { mirror: (facing || prev).mirror, back: (facing || prev).back } : stanceOf(unit)),
    });
    start();
  }

  const stanceOf = unit => stance.get(unit.uid) || { mirror: unit.faction !== 'player', back: false };

  function cue(at, fn) { cues.push({ at, fn }); start(); }
  const free = uid => Math.max(now(), busy.get(uid) || 0);

  // Draw a unit back at the start of `path` until `at`, then along it.
  function glide(uid, path, at, dur, lift = 0, spin = 0) {
    if (path.length < 2) return;
    if (!tweens.has(uid)) tweens.set(uid, []);
    tweens.get(uid).push({ path, at, dur, lift, spin });
    start();
  }

  function addFx(kind, gx, gy, dir, at, dur, n = 0, more = null) { fx.push({ kind, gx, gy, dir, startedAt: at, dur, n, ...more }); start(); }
  function placeStarts() { let from = now(); for (const v of busy.values()) from = Math.max(from, v); return { at: from + 120 }; }
  function ghost(k, at, was) { if (!ghosts.has(k)) ghosts.set(k, []); ghosts.get(k).push({ at, was }); }
  function sound(entry, name, at) { if (onSound) cue(at, () => { try { onSound(entry, name); } catch { /* never fatal */ } }); }

  // Reads whatever combat.js has appended since the last call and gives each
  // entry its place in time. Called from the same onChange() that triggers a
  // render, so it never misses an entry and never replays one.
  function sync(state) {
    const log = state.log || [];
    // A fresh encounter resets the log — rewind rather than reading garbage
    // off the end of a shorter array.
    if (log.length < cursor) { reset(); }
    for (const u of state.units) {
      if (stance.has(u.uid) || u.faction === 'objective') continue;
      const foe = nearestFoe(state.units, u);
      if (foe) stance.set(u.uid, facingFor(foe.x - u.x, foe.y - u.y));
    }
    let last = null;    // when the latest blow landed, and when what it shoved stops
    let place = null;   // what the place is doing as the round turns
    let swing = null;   // the last blow, so a Cleave is one swing and not three
    for (; cursor < log.length; cursor++) {
      const e = log[cursor];
      report(e, state);
      if (e.type === 'move') {
        const u = state.units.find(x => x.uid === e.uid);
        if (!u) continue;
        const from = lastPos.get(e.uid), at = free(e.uid);
        lastPos.set(e.uid, { x: e.x, y: e.y });
        sound(e, 'move', at);
        if (!from || (from.x === e.x && from.y === e.y)) continue;
        const path = walkPath(state, e.uid, from, e), dur = walkMs(path);
        for (const leg of legsOf(path)) {
          const f = facingFor(leg.dx, leg.dy), t = at + leg.at * dur;
          cue(t, () => { const a = live.get(e.uid); if (a && a.clip === 'move') { a.mirror = f.mirror; a.back = f.back; } else schedule(u, 'move', f, t); });
        }
        cue(at + dur, () => { const a = live.get(e.uid); if (a && a.clip === 'move') schedule(u, 'idle', null, at + dur); });
        for (let t = 0; t < dur; t += 190) { const p = alongPath(path, t / dur); addFx('dust', p.x, p.y, 1, at + t, 260); }
        glide(e.uid, path, at, dur);
        busy.set(e.uid, at + dur);
      } else if (e.type === 'roll') {
        const u = state.units.find(x => x.uid === e.uid), at = free(e.uid); if (!u) continue;
        cue(at, () => schedule(u, 'move', facingFor(e.x - e.from.x, e.y - e.from.y), at));
        glide(e.uid, [e.from, { x: e.x, y: e.y }], at, 280, 9); addFx('dust', e.from.x, e.from.y, 1, at, 300); addFx('dust', e.x, e.y, 1, at + 230, 300);
        cue(at + 280, () => { const a = live.get(e.uid); if (a && a.clip === 'move') schedule(u, 'idle', null, at + 280); });
        sound(e, 'whoosh', at); busy.set(e.uid, at + 300); lastPos.set(e.uid, { x: e.x, y: e.y });
      } else if (e.type === 'counter') {
        const a = state.units.find(x => x.uid === e.uid), t = state.units.find(x => x.uid === e.targetUid), at = (last ? last.contact : now()) + 150; if (!a || !t) continue;
        const f = facingFor(t.x - a.x, t.y - a.y), contact = at + CONTACT_MS;
        cue(at, () => { schedule(a, 'attack', f, at); }); addFx('word', a.x, a.y, 1, at, 700, 0, { text: 'COUNTER!', ink: '#7fe8ff' });
        hurt(t, e.damage, contact); blow({ hit: true, damage: e.damage, bonus: 0 }, { a, t, killed: e.killed, tier: tierFor({ hit: true, killed: e.killed, damage: e.damage, maxHp: t.maxHp }), shoved: false, ranged: false, contact, toward: f });
        busy.set(e.uid, contact + SETTLE.attacker); busy.set(e.targetUid, contact + (e.killed ? SETTLE.fallen : SETTLE.target)); last = { contact, crash: contact + 45 };
      } else if (e.type === 'disarm') {
        addFx('word', e.x, e.y, 1, (last ? last.contact : now()) + 60, 800, 0, { text: 'DROPPED IT', ink: '#9dffb0' });
      } else if (e.type === 'sweep') {
        // The low bridge, or the beam on the crane: it crosses, with or without anybody to hit.
        place = placeStarts(); const b = state.floor.bridge; addFx('gate', 0, 0, 1, place.at, 1000, 0, { run: b.run }); busy.set('place', place.at + 1000); sound(e, b.on ? 'beam' : 'train', place.at);
      } else if (e.type === 'carried') {
        // The place takes everybody at once: one bridge, one pull of the water.
        const u = state.units.find(x => x.uid === e.uid); if (!u) continue;
        if (!place) { place = placeStarts(); sound(e, e.why === 'brake' ? 'brake' : 'water', place.at); }
        const run = e.why === 'bridge' && state.floor.bridge.run, at = run ? place.at + (e.from.x - run[0]) / (run[1] - run[0]) * 1000 : place.at, dur = e.why === 'bridge' ? 260 : 620;
        glide(e.uid, [e.from, { x: e.x, y: e.y }], at, dur, e.why === 'bridge' ? 10 : 0); lastPos.set(e.uid, { x: e.x, y: e.y });
        if (e.damage) { hurt(u, e.damage, at); cue(at, () => { flashes.set(u.uid, { startedAt: at, dur: FLASH_MS }); schedule(u, e.killed ? 'death' : 'hit', null, at); floats.push({ gx: e.from.x, gy: e.from.y, text: String(e.damage), kind: e.killed ? 'kill' : 'dmg', startedAt: at, dur: FLOAT_MS }); jolt(TIERS[2], { x: e.from.x, y: e.from.y }); }); }
        busy.set(e.uid, at + dur);
      } else if (e.type === 'pass') {
        // Played with the blow that started it, below.
      } else if (e.type === 'hazard' && e.lethal && e.kind === 'edge') {
        const u = state.units.find(x => x.uid === e.uid), at = Math.max(free(e.uid), last ? last.crash : 0); if (!u) continue;
        hurt(u, e.damage, at); falls.set(e.uid, at); addFx('word', e.x, e.y, 1, at + 60, 900, 0, { text: e.name.toUpperCase() + '!', ink: '#ffcf5a', small: true });
        sound(e, 'fall', at); cue(at, () => { schedule(u, 'hit', null, at); jolt(KILL, null); }); busy.set(e.uid, at + 760);
      } else if (e.type === 'hazard') {
        // Hazard damage needs its own number or a unit quietly loses health
        // with nothing on screen accounting for it. The event carries the
        // tile, so this works for a burn the unit is standing in as well as
        // for a body that was shoved somewhere fatal.
        const u = state.units.find(x => x.uid === e.uid), at = free(e.uid);
        if (u) hurt(u, e.damage, at);
        sound(e, e.killed ? 'down' : 'hit', at);
        cue(at, () => {
          if (u) {
            flashes.set(u.uid, { startedAt: at, dur: FLASH_MS });
            if (e.killed) schedule(u, 'death', null, at);
          }
          floats.push({
            gx: e.x, gy: e.y,
            text: e.lethal ? e.name.toUpperCase() : String(e.damage),
            kind: e.killed ? 'kill' : 'dmg', startedAt: at, dur: FLOAT_MS,
          });
          // The shove that put them here gave this death up (below), so the
          // kill is felt now, where and when they actually fall.
          if (e.killed) jolt(KILL, { x: e.x, y: e.y });
        });
        if (e.killed) busy.set(e.uid, at + SETTLE.fallen);
      } else if (e.type === 'attack') {
        const a = state.units.find(x => x.uid === e.attackerUid);
        const t = state.units.find(x => x.uid === e.targetUid);
        if (!t) continue;
        const same = swing && e.ability && swing.by === e.attackerUid && !swing.at.has(e.targetUid);
        const at = same ? swing.start : Math.max(free(e.attackerUid), free(e.targetUid));
        const toward = a ? facingFor(t.x - a.x, t.y - a.y) : null;
        const contact = at + (a && bodyOf(a) ? CONTACT_MS : PLATE_CONTACT_MS);
        const ranged = !!(a && a.weapon && a.weapon.archetype === 'ranged');
        if (a && !same) cue(at, () => schedule(a, 'attack', toward, at));
        if (!same) swing = { by: e.attackerUid, start: at, at: new Set() };
        swing.at.add(e.targetUid);
        // A body that dies in the fire it was shoved into was not killed by
        // the shove: that death is the hazard entry's, one beat later.
        const killed = e.killed && !(e.hazard && e.hazard.killed) && !(e.slam && e.slam.killed);
        const tier = tierFor({ hit: e.hit, killed, damage: e.damage, maxHp: t.maxHp });
        const passed = []; for (let j = cursor + 1; e.hit && log[j] && log[j].type === 'pass'; j++) passed.push(log[j]);
        const shoved = !passed.length && !!(e.hit && e.knockback && e.knockback.moved);
        if (a && a.weapon) {
          const w = a.weapon, start = e.forecast && e.forecast.route ? e.forecast.route[0].from : t;
          if (w.thrown || w.id === 'crossbow') for (let i = 0; i < (w.id === 'stars' ? 2 : 1); i++) addFx('throw', a.x, a.y, 1, contact - 150 + i * 45, 150, 0, { to: { x: start.x, y: start.y }, arm: w.id });
          else if (w.archetype === 'ranged') addFx('tracer', a.x, a.y, 1, contact, 110, 0, { to: { x: start.x, y: start.y } });
          else if (['sword', 'machete', 'axe', 'knife', 'bat', 'chain'].includes(w.id)) addFx('slash', start.x, start.y, toward && toward.mirror ? -1 : 1, contact - 40, 190);
        }
        if (!e.hit && e.dodged) { const s = t.y === (a ? a.y : 0) ? [0, 0.45] : [0.45, 0], p = { x: t.x, y: t.y }; glide(t.uid, [p, { x: p.x + s[0], y: p.y + s[1] }, p], contact - 90, 300, 3); }
        if (e.hit) hurt(t, e.damage, contact);
        blow(e, { a, t, killed: killed && !passed.length, tier, shoved, ranged, contact, toward, tile: passed.length ? e.forecast.route[0].from : null });
        last = { contact, crash: contact + (shoved ? SHOVE_MS * 0.8 : 45) };
        if (shoved) {
          const end = { x: t.x, y: t.y }, n = e.knockback.moved;
          glide(t.uid, [{ x: end.x - e.knockback.dx * n, y: end.y - e.knockback.dy * n }, end], contact, SHOVE_MS, e.knockback.thrown ? 20 : 0);
          addFx('dust', end.x, end.y, 1, contact + SHOVE_MS * 0.7, 300);
        }
        if (passed.length) {
          // PASSED ON: the next one winds up while they are still in the air, and
          // meets them. Every pass is a bigger blow than the one before.
          const fly = (p, q) => 110 + 55 * (Math.abs(p.x - q.x) + Math.abs(p.y - q.y));
          let from = e.forecast.route[0].from, when = contact;
          passed.forEach((p, i) => {
            const d = fly(from, p.at), hitAt = when + d + 35, m = state.units.find(x => x.uid === p.uid);
            glide(t.uid, [from, p.at], when + 35, d, i ? 15 : 9, i ? 1 : 0); from = p.at; when = hitAt;
            const dir = p.moved ? facingFor(p.dx, p.dy) : toward;
            if (m) cue(Math.max(at, hitAt - CONTACT_MS), () => schedule(m, 'attack', dir, Math.max(at, hitAt - CONTACT_MS)));
            hurt(t, p.damage, hitAt); addFx('burst', p.at.x, p.at.y, 1, hitAt, 260 + i * 60); addFx('word', p.at.x, p.at.y, 1, hitAt, 720 + i * 120, 0, { text: `${['WHAM', 'KRAK', 'BOOM'][Math.min(i, 2)]} ${p.damage}${'!'.repeat(Math.min(3, i + 1))}`, ink: ['#ffb84a', '#ff7a4a', '#ff4a7a'][Math.min(i, 2)] });
            const big = p.killed ? KILL : TIERS[Math.min(TIERS.length - 1, 2)];
            sound(p, { tier: big, ranged: false, shoved: true, at: hitAt }, hitAt);
            cue(hitAt, () => { flashes.set(t.uid, { startedAt: hitAt, dur: FLASH_MS }); schedule(t, p.killed ? 'death' : 'hit', null, hitAt); jolt(big, p.at); });
            busy.set(p.uid, hitAt + SETTLE.attacker);
          });
          const p = passed.at(-1), end = { x: p.x, y: p.y };
          if (!p.killed) { const d = fly(from, end); glide(t.uid, [from, end], when + 45, d, 17, 1); when += 45 + d; addFx('dust', end.x, end.y, 1, when - 40, 320); }
          last = { contact: when, crash: when };
          busy.set(e.targetUid, when + (p.killed ? SETTLE.fallen : 60));
        }
        lastPos.set(t.uid, { x: t.x, y: t.y });
        busy.set(e.attackerUid, contact + SETTLE.attacker);
        if (!passed.length) busy.set(e.targetUid, contact + (killed ? SETTLE.fallen : shoved ? SHOVE_MS : SETTLE.target));
      } else if (e.type === 'slam') {
        // A shoved body meeting something solid: the thing goes when they
        // reach it, and both ends of it are felt then.
        const u = state.units.find(x => x.uid === e.uid), at = last ? last.crash : free(e.uid);
        if (!u) continue;
        const broke = e.became === 'gone' || e.became === 'rubble', k = `${e.x},${e.y}`;
        hurt(u, e.damage, at);
        if (e.was) { ghost(k, at, e.was); addFx('chunks', e.x, e.y, 1, at, broke ? 460 : 300, broke ? 16 : 6); }
        if (broke) addFx('dust', e.x, e.y, 1, at, 360);
        if (!e.struck) sound(e, e.into === 'body' ? 'thud' : broke ? 'crash' : 'chip', at);
        if (e.killed) sound(e, 'down', at + 60);
        cue(at, () => {
          flashes.set(u.uid, { startedAt: at, dur: FLASH_MS });
          if (e.killed || e.struck) schedule(u, e.killed ? 'death' : 'hit', null, at);
          floats.push({ gx: u.x + 0.75, gy: u.y + 0.75, text: e.into === 'edge' ? `${e.damage} HANGS ON` : `+${e.damage}`, kind: e.killed ? 'kill' : 'dmg', startedAt: at + 90, dur: FLOAT_MS });
          if (!e.struck || e.killed) jolt(e.killed ? KILL : broke ? TIERS[2] : TIERS[1], { x: e.x, y: e.y });
        });
        busy.set(e.uid, Math.max(free(e.uid), at + (e.killed ? SETTLE.fallen : SETTLE.target)));
      } else if (e.type === 'chip') {
        const at = (last ? last.contact : now()) + 50, broke = e.became !== 'worn';
        ghost(`${e.x},${e.y}`, at, e.was);
        addFx('chunks', e.x, e.y, 1, at, broke ? 460 : 280, broke ? 14 : 5);
        sound(e, broke ? 'crash' : 'chip', at);
      } else if (e.type === 'pickup') {
        sound(e, 'pickup', free(e.uid));
      }
    }
    for (const u of state.units) { lastPos.set(u.uid, { x: u.x, y: u.y }); lastHp.set(u.uid, u.hp); }
    settle();
  }

  // Health leaves the bar when the blow lands. `was` is what it read before.
  function hurt(u, damage, at) {
    const was = lastHp.has(u.uid) ? lastHp.get(u.uid) : u.hp;
    if (!hurts.has(u.uid)) hurts.set(u.uid, []);
    hurts.get(u.uid).push({ at, was });
    lastHp.set(u.uid, Math.max(0, was - damage));
  }

  // What a blow of this size does to the view.
  function jolt(tier, tile) {
    lastTier = tier;
    if (reduced) return;
    // The decay clock STARTS when the trauma does. Without this reset
    // `traumaAt` is whatever the last frame was, and the loop stops
    // itself whenever nothing is animating — so after an idle player
    // turn the very next tick decayed a fresh shake by several seconds
    // and the board never moved at all. Measured, not reasoned.
    traumaAt = rawNow();
    trauma = addTrauma(trauma, tier);
    if (tier.punch) { punch = tier.punch; punchAt_ = rawNow(); pushAt = tile; }
    if (tier.freeze) freeze(tier.freeze);
  }

  // Everything one blow does, all of it at the contact.
  function blow(e, { a, t, killed, tier, shoved, ranged, contact, toward, tile: struckAt = null }) {
    // The tier is read once, beside the flash and the floater that describe
    // the same blow, so shake, hitstop and sound cannot disagree about it.
    sound(e, { tier, ranged, shoved, at: contact }, contact);
    const tile = struckAt || { x: t.x - (shoved ? e.knockback.dx * e.knockback.moved : 0), y: t.y - (shoved ? e.knockback.dy * e.knockback.moved : 0) };
    const dir = toward && toward.mirror ? -1 : 1;
    if (ranged && a) addFx('muzzle', a.x, a.y, dir, contact, 90);
    if (e.hit) addFx(killed || tier.id === 'heavy' ? 'burst' : 'spark', tile.x, tile.y, dir, contact, killed ? 260 : 190);
    if (killed) addFx('dust', t.x, t.y, 1, contact + 250, 340);
    cue(contact, () => {
      if (e.hit) {
        // Only a landed blow moves the target. A miss animating a flinch
        // would tell the player they were hit when the roll says they were
        // not — the telegraph/readability contract this game is built on.
        schedule(t, killed ? 'death' : 'hit', a ? facingFor(a.x - t.x, a.y - t.y) : null, contact);
        flashes.set(t.uid, { startedAt: contact, dur: FLASH_MS });
      }
      // The momentum share is named in the floater rather than folded
      // silently into the total: a hit that suddenly reads 5 instead of 4
      // with no reason on screen is exactly the unexplained number a
      // full-information game is not allowed to show.
      floats.push({ gx: tile.x, gy: tile.y, text: !e.hit ? (e.dodged ? 'DODGED' : 'MISS') : e.bonus > 0 ? `${e.damage} (+${e.bonus})` : String(e.damage),
        kind: !e.hit ? 'miss' : killed ? 'kill' : 'dmg', startedAt: contact, dur: FLOAT_MS });
      // Last: this stops the clock everything above has just been placed on.
      jolt(tier, tile);
    });
  }

  // Split out so the event walk above stays about animation. Called for every
  // entry, including the ones no clip cares about (pickup, enemy-turn).
  function report(e, state) {
    if (onEvent) { try { onEvent(e, state); } catch { /* sound is never fatal */ } }
  }

  // Advances every live clip and reports whether any is still running.
  function settle() {
    let t = now();
    let animating = false;
    // Due cues first, oldest first: a cue may start a clip this same pass
    // should advance, and a hitstop inside one holds the clock for the rest.
    cues.sort((x, y) => x.at - y.at);
    while (cues.length && cues[0].at <= t) { cues.shift().fn(); t = now(); }
    if (cues.length) animating = true;
    for (const [uid, a] of live) {
      if (a.body) {
        // A drawn fighter's clip runs on its own frame times (bodies.js).
        if (a.clip === 'idle') continue;
        const ms = t - a.startedAt, name = BODY_CLIP[a.clip];
        if (frameAt(name, ms) == null) { a.clip = 'idle'; a.i = 0; a.startedAt = t; } else if (a.clip !== 'death' || ms < 700) animating = true;
        continue;
      }
      const steps = CLIPS[a.clip];
      let elapsed = t - a.startedAt;
      while (a.i < steps.length) {
        const dur = steps[a.i][1];
        if (!Number.isFinite(dur)) break;   // resting pose — hold it
        if (elapsed < dur) break;
        elapsed -= dur;
        a.i++;
        a.startedAt = t - elapsed;
      }
      if (a.i >= steps.length) { live.delete(uid); continue; }
      if (Number.isFinite(steps[a.i][1])) animating = true;
    }
    for (const [uid, list] of tweens) {
      const left = list.filter(tw => t - tw.at < tw.dur);
      if (left.length) { tweens.set(uid, left); animating = true; } else tweens.delete(uid);
    }
    for (let i = fx.length - 1; i >= 0; i--) {
      if (t - fx[i].startedAt >= fx[i].dur) fx.splice(i, 1); else animating = true;
    }
    for (const [uid, list] of hurts) {
      const left = list.filter(h => t < h.at);
      if (left.length) hurts.set(uid, left); else hurts.delete(uid);
    }
    for (const [k, list] of ghosts) {
      const left = list.filter(h => t < h.at);
      if (left.length) { ghosts.set(k, left); animating = true; } else ghosts.delete(k);
    }
    for (const [uid, fl] of flashes) {
      if (t - fl.startedAt >= fl.dur) flashes.delete(uid); else animating = true;
    }
    for (let i = floats.length - 1; i >= 0; i--) {
      if (t - floats[i].startedAt >= floats[i].dur) floats.splice(i, 1); else animating = true;
    }
    return animating;
  }

  function tick() {
    raf = null;
    const t = rawNow();
    trauma = decayTrauma(trauma, Math.max(0, t - traumaAt));
    traumaAt = t;
    const animating = settle();
    onFrame();
    // Keep the loop alive while anything physical is still moving: a frozen
    // clip reports "not animating" (its clock is stopped), and a shake or a
    // punch outliving the clip that caused it still has frames to draw.
    if (animating || trauma > 0 || freezeBegan || (punch && t - punchAt_ < PUNCH_MS)) start();
    else rest();
  }

  // Nobody stands perfectly still. Between orders the board is redrawn a few
  // times a second, not sixty: idle art has four frames, and a phone left on
  // the table should not be running a game loop. (The breath was written for
  // v38 and never seen, because the loop stopped the moment nothing moved.)
  let resting = null;
  function rest() {
    if (reduced || resting != null || typeof requestAnimationFrame !== 'function' || !live.size && !lastPos.size) return;
    resting = setTimeout(() => { resting = null; start(); }, REST_MS);
  }

  function reset() {
    cursor = 0;
    for (const m of [falls, live, stance, lastPos, lastHp, tweens, flashes, hurts, busy, ghosts]) m.clear();
    floats.length = cues.length = fx.length = 0;
  }

  function start() {
    if (raf == null && typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(tick);
  }

  return {
    sync,
    // What the board should be drawn at right now: an offset in BOARD pixels
    // and a transient scale. camera.js composes it into the one --cam
    // transform, so this never writes a style and there is still exactly one
    // writer of that property.
    impact() {
      if (reduced) return { x: 0, y: 0, scale: 1, frozen: false };
      const t = rawNow();
      const sh = shakeAt(trauma, t);
      return { x: sh.x, y: sh.y, scale: punchAt(punch, t - punchAt_), at: pushAt, frozen: !!freezeBegan };
    },
    // The tier of the most recent blow — main.js reads it to pick the sound
    // layers, so the mix is tiered by the same number the shake is.
    lastTier: () => lastTier,
    // What the renderer asks per unit. null = "no frame set, draw the static
    // plate you already had" — the path 12 of 14 characters take today.
    spriteFor(unit) {
      const a = live.get(unit.uid), body = bodyOf(unit);
      if (body) {
        const clip = a ? BODY_CLIP[a.clip] : 'idle';
        // Off step with one another, or a row of six breathes like a choir.
        const ms = clip === 'idle' ? now() + hashUid(unit.uid) % 960 : now() - a.startedAt;
        const f = frameAt(clip, ms) || frameAt('idle', 0);
        return { body, col: f.col, low: f.low, row: (a || stanceOf(unit)).back ? 1 : 0, mirror: (a || stanceOf(unit)).mirror };
      }
      const prefix = prefixFor(unit);
      if (!prefix) return null;
      const pose = a ? CLIPS[a.clip][a.i][0] : 'idle';
      const back = a ? a.back : false;
      return {
        src: framePath(prefix, pose, back),
        mirror: a ? a.mirror : false,
        // The character's IDLE frame, as the scale reference for every other
        // frame of the same character. Sizing each frame to a fixed on-board
        // height independently would divide out the pose: a deep attack
        // crouch is genuinely shorter than full extension, and normalising it
        // away scales the crouch back UP to standing height — erasing the
        // body-height rhythm that is most of what makes an attack read, and
        // making the character appear to swell and shrink between frames.
        // Measured on this cast: gunner's windup and release differ 36.7% in
        // ink height, so this is not a rounding concern.
        refSrc: framePath(prefix, 'idle', back),
      };
    },
    // True while this unit is mid-death — render.js keeps drawing a unit at
    // hp 0 for exactly as long as this says so, otherwise the corpse is
    // filtered out of the draw list on the very frame the death clip starts
    // and the animation is never seen at all.
    isDying(unit) {
      const a = live.get(unit.uid);
      return !!(a && a.clip === 'death') || falls.has(unit.uid);
    },
    // Fractional TILE offset to add to a unit's grid position before
    // projecting it. Zero once the tween has landed, which is most of the
    // time — a tactics board is still between orders.
    // Over the side and out of the picture.
    gone(unit) { const at = falls.get(unit.uid); return at != null && now() - at > 700; },
    offsetFor(unit) {
      const t = now(), went = falls.get(unit.uid);
      if (went != null && t >= went) { const k = (t - went) / 700; start(); return { gx: 0, gy: 0, lift: 14 * k - 330 * k * k, falling: k, spin: k * 0.9 }; }
      const list = tweens.get(unit.uid);
      if (!list) return null;
      let gx = 0, gy = 0, lift = 0, spin = 0;
      for (const tw of list) {
        const k = Math.min(1, Math.max(0, (t - tw.at) / tw.dur)), end = tw.path[tw.path.length - 1];
        const p = alongPath(tw.path, tw.dur === SHOVE_MS ? easeOut(k) : k);
        gx += p.x - end.x; gy += p.y - end.y;
        if (tw.lift && k > 0 && k < 1) lift += Math.sin(easeOut(k) * Math.PI) * tw.lift;
        if (tw.spin && k > 0 && k < 1) spin = tw.spin * k;
      }
      return { gx, gy, lift, spin };
    },
    // The transform to draw this unit under — see postureFor's header. Idle
    // gets a breath here rather than inside postureFor because the phase is
    // per-unit and postureFor is deliberately pure.
    postureFor(unit) {
      const a = live.get(unit.uid), t = now();
      // A drawn fighter's motion is in its frames; the card must not add its own.
      if (bodyOf(unit)) return postureFor(null, null, t);
      const walk = (tweens.get(unit.uid) || []).find(tw => tw.dur !== SHOVE_MS && t >= tw.at && t < tw.at + tw.dur);
      const p = postureFor(a, walk ? { fgx: walk.dur / 230, fgy: 0, dur: walk.dur, startedAt: walk.at } : null, t);
      if ((!a || a.clip === 'idle') && !tweens.has(unit.uid)) {
        const phase = (hashUid(unit.uid) % 1000) / 1000 * Math.PI * 2;
        p.hop = (Math.sin(now() / 1400 + phase) * 0.5 + 0.5) * BREATH_H;
      }
      return p;
    },
    // What the health bar should read. combat.js has already taken the damage;
    // the player has not seen it land yet.
    hpFor(unit) {
      const t = now(), next = (hurts.get(unit.uid) || []).find(h => t < h.at);
      return next ? next.was : unit.hp;
    },
    // How a piece of cover should still look, or null for as the rules have it.
    coverWas(k) {
      const t = now(), next = (ghosts.get(k) || []).find(h => t < h.at);
      return next ? next.was : null;
    },
    effects() {
      const t = now();
      return fx.filter(f => t >= f.startedAt).map(f => ({ ...f, k: Math.min(1, (t - f.startedAt) / f.dur) }));
    },
    // How long until everything already ordered has played out, in ms. The
    // enemy phase and the result screen wait for this rather than guessing.
    busyFor() {
      const t = now();
      let end = t;
      for (const v of busy.values()) end = Math.max(end, v);
      for (const c of cues) end = Math.max(end, c.at);
      return end - t + (freezeBegan ? Math.max(0, frozenUntil - rawNow()) : 0);
    },
    // 0..1, how hard this unit is flashing right now.
    flashFor(unit) {
      const fl = flashes.get(unit.uid);
      if (!fl) return 0;
      return 1 - Math.min(1, (now() - fl.startedAt) / fl.dur);
    },
    // Damage numbers and MISS, with their own rise/fade progress.
    floaters() {
      const t = now();
      return floats.map(f => ({ ...f, k: Math.min(1, (t - f.startedAt) / f.dur) }));
    },
    settle,
    // Full reset, not just "cancel the rAF" — a new encounter is a new log,
    // and leaving the cursor where the last one ended would skip that many
    // entries of the new one. (sync's own rewind only catches the case where
    // the new log is SHORTER than the cursor, which is not guaranteed.)
    stop() {
      if (raf != null && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(raf);
      raf = null;
      if (resting != null) clearTimeout(resting);
      resting = null;
      reset();
    },
    // for tests / the debug hook
    _live: live,
  };
}
