// ONE IDEA, FOUR INPUTS (TURF 2.0): point at something and the board shows
// everything that would follow; confirm and it happens. A mouse points by
// hovering, a finger by tapping once, a stick and the arrow keys by moving the
// cursor. They all end in `state.plan`, and only `commit` ever gives an order.
//
// The four cards are the four face buttons: strike, two skills, done.
import { screenToGrid, toScreen, TILE_W, SPRITE_H } from './render.js?v=37';
import {
  selectUnit, moveUnit, attackFrom, movableTiles, attackableTargets, canUnitAct, endPlayerTurn, endUnitTurn,
  getUnit, useAbility, previewAttack, previewAbility, previewCommand, reloadUnit, firingOptions, endings, AIMS,
} from './combat.js?v=25';
import { abilityTargets, findAbility, abilitiesFor, canAfford, whyNot, weaponSuits } from './abilities.js?v=7';
import { magOf, roundsLeft, needsReload } from './ammo.js?v=3';
import { walkPath } from './stage.js?v=1';
import { key } from './grid.js?v=9';
import { watchBattlePad } from './battlepad.js?v=2';

/** @param on {change(), order(kind), back(), device(name), look(held), point(tile), pan(dx,dy), menu(), blocked(), auto(), crew(), hand(plan), mode()} */
export function createInputHandler({ stage, camera, getState, getLayout, getAbilities, on }) {
  // Which card is in hand: null, 'strike', a skill's id, 'reload' or 'done'.
  let aim = 'body', armed = null, plan = null, cursor = null, showCursor = false, float = null, device = null;
  const live = () => { const s = getState(); return s && s.turn === 'player' && !s.result && !on.blocked() && !on.auto() ? s : null; };
  // Somebody else is giving the orders (crew.js): every press goes to them first.
  const crew = () => { const c = on.crew && on.crew(); return c && c.driving() && !on.blocked() ? c : null; };
  const me = s => (s.selected ? getUnit(s, s.selected) : null);
  const use = name => { if (device !== name) { device = name; on.device(name); } showCursor = name === 'pad' || name === 'keys'; };

  // ── what the board has to know ───────────────────────────────────
  function refreshSelectionOverlay(state = getState()) {
    const sel = me(state), skill = sel && findAbility(getAbilities(), armed);
    if (!sel) { armed = null; plan = null; }
    const free = sel && !skill && armed !== 'done' && armed !== 'reload';
    state.moveTiles = free && armed !== 'strike' ? movableTiles(state, sel) : new Map();
    state.attackTiles = free ? attackableTargets(state, sel) : [];
    state.abilityTiles = skill ? abilityTargets(state, sel, skill) : null;
    state.armedAbility = skill ? armed : null;
    state.forecasts = skill ? previewAbility(state, sel.uid, skill) : new Map();
    for (const uid of state.attackTiles) { const f = previewAttack(state, sel.uid, uid); if (f) state.forecasts.set(uid, f); }
    state.aimUid = armed === 'strike' && plan && plan.type === 'attack' ? plan.targetUid : null;
    state.aimTiles = state.aimUid ? firingOptions(state, sel.uid, state.aimUid, aim) : null;
    state.plan = plan; state.cursor = showCursor ? cursor : null;
  }
  const changed = () => { refreshSelectionOverlay(); on.change(); };

  // ── plans ────────────────────────────────────────────────────────
  // A plan carries the engine's own dry run of itself: the rivals' answer, and
  // what it costs you, are read off that and never worked out here.
  function look(state, p, cmd) {
    const { branches } = previewCommand(state, cmd);
    p.branches = branches; p.after = branches[0].chance >= 0.5 || !branches[1] ? branches[0] : branches[1];
    return p;
  }
  function planMove(state, u, x, y) {
    return look(state, { type: 'move', uid: u.uid, x, y, ghost: { x, y }, path: walkPath(state, u.uid, u, { x, y }) }, { type: 'move', uid: u.uid, x, y });
  }
  // `way` picks among the places a passed body could end up (combat.js endings).
  function planStrike(state, u, targetUid, from, way = 0) {
    if (!duel(state)) aim = 'body';
    const opts = firingOptions(state, u.uid, targetUid, aim); if (!opts.length) return null;
    const t = (from && opts.find(o => o.x === from.x && o.y === from.y)) 
      // A blow that is on from here does not walk anybody anywhere unasked.
      || (!passing(state) && opts.find(o => o.x === u.x && o.y === u.y)) || opts[0], at = { x: t.x, y: t.y };
    const p = { type: 'attack', uid: u.uid, targetUid, from: at, choices: opts.length, forecast: t.forecast, ghost: at, path: walkPath(state, u.uid, u, at) };
    if (duel(state)) p.aim = aim;
    const ways = passing(state) ? endings(state, u.uid, targetUid, at, 4, aim) : [];
    if (ways.length) { p.ways = ways; p.way = way % ways.length; p.pass = ways[p.way].dirs; p.forecast = ways[p.way].forecast; }
    return look(state, p, { type: 'attack', uid: u.uid, targetUid, from: at, pass: p.pass, aim: p.aim });
  }
  const duel = s => !!(s.rules && s.rules.duel), passing = s => !!(s.rules && s.rules.pass);
  function planSkill(state, u, ability, t) {
    const targets = ability.shape === 'adjacent-all' ? t.all : t.uid ? [t.uid] : undefined;
    const p = { type: 'ability', uid: u.uid, id: ability.id, target: t.uid || t, targets, at: t.uid ? getUnit(state, t.uid) : t.self || t.all ? u : t };
    p.forecast = t.uid ? state.forecasts?.get(t.uid) || previewAbility(state, u.uid, ability).get(t.uid) : null;
    return look(state, p, { type: 'ability', uid: u.uid, ability, targets, tile: ability.shape === 'empty-tile' ? { x: t.x, y: t.y } : undefined, shots: ability.shape === 'single' ? ability.shots || 1 : undefined });
  }
  const samePlan = (a, b) => !!a && !!b && ['type', 'uid', 'x', 'y', 'targetUid', 'id', 'way', 'aim'].every(k => a[k] === b[k])
    && (a.from ? a.from.x === b.from.x && a.from.y === b.from.y : true) && (a.at ? a.at.x === b.at.x && a.at.y === b.at.y : true);

  /** What confirming HERE would do. Null when it would give no order. */
  function planAt(state, hit, x, y) {
    const u = me(state); if (!u) return null;
    const skill = findAbility(getAbilities(), armed);
    if (skill) {
      const legal = state.abilityTiles || [];
      const t = legal.find(l => (l.uid ? hit && l.uid === hit.uid : l.self || l.all ? hit && (hit.uid === u.uid || (l.all || []).includes(hit.uid)) : l.x === x && l.y === y));
      return t ? planSkill(state, u, skill, t) : null;
    }
    if (hit && hit.uid !== u.uid && (state.attackTiles || []).includes(hit.uid)) {
      return planStrike(state, u, hit.uid, plan && plan.targetUid === hit.uid ? plan.from : null, plan && plan.targetUid === hit.uid ? plan.way || 0 : 0);
    }
    // One of the other places they could end up.
    if (plan && plan.ways && !hit) { const i = plan.ways.findIndex(w => w.end.x === x && w.end.y === y); if (i >= 0) return planStrike(state, u, plan.targetUid, plan.from, i); }
    if (armed === 'strike' && plan && (state.aimTiles || []).some(t => t.x === x && t.y === y)) return planStrike(state, u, plan.targetUid, { x, y });
    if (!hit && armed !== 'strike' && state.moveTiles?.has(key(x, y)) && !(x === u.x && y === u.y)) return planMove(state, u, x, y);
    return null;
  }

  /** The same plan, asked for by the crew rather than by a hand. */
  function propose(cmd, note) {
    const s = getState(), u = getUnit(s, cmd.uid); if (!u) return;
    armed = null; plan = null; selectUnit(s, u.uid); refreshSelectionOverlay(s);
    if (cmd.type === 'move') plan = planMove(s, u, cmd.x, cmd.y);
    else if (cmd.type === 'attack') { aim = 'body'; plan = planStrike(s, u, cmd.targetUid, cmd.from); if (plan && cmd.pass && plan.ways) { const i = plan.ways.findIndex(w => JSON.stringify(w.dirs) === JSON.stringify(cmd.pass)); if (i > 0) plan = planStrike(s, u, cmd.targetUid, cmd.from, i); } armed = 'strike'; }
    else if (cmd.type === 'ability') {
      armed = cmd.id; refreshSelectionOverlay(s);
      const t = (s.abilityTiles || []).find(q => (q.all ? q.all.includes(cmd.target) : q.uid === cmd.target));
      plan = t && planSkill(s, u, findAbility(getAbilities(), cmd.id), t);
    } else if (cmd.type === 'reload') { armed = 'reload'; plan = look(s, { type: 'reload', uid: u.uid, at: u }, { type: 'reload', uid: u.uid }); }
    else plan = { type: 'done', uid: u.uid, at: u };
    if (plan) Object.assign(plan, { by: 'crew', note });
    changed();
  }
  function carryOut(uid) { const s = getState(); if (!plan || plan.uid !== uid || !commit(s)) { endUnitTurn(s, uid); changed(); } }

  function commit(crewState = null) {
    const s = crewState || live(); if (!s) return false;
    const p = plan; if (!p) return false;
    if (!crewState) on.hand(p);
    plan = null; armed = null; aim = 'body'; s.plan = null;
    let r = { ok: false };
    if (p.type === 'move') r = moveUnit(s, p.uid, p.x, p.y);
    else if (p.type === 'attack') r = attackFrom(s, p.uid, p.targetUid, p.from, p.pass, p.aim);
    else if (p.type === 'ability') r = useAbility(s, p.uid, p.id, p.target, getAbilities());
    else if (p.type === 'reload') r = reloadUnit(s, p.uid);
    else if (p.type === 'done') r = endUnitTurn(s, p.uid);
    const u = getUnit(s, p.uid); if (u && u.hp > 0) cursor = { x: u.x, y: u.y };
    float = null;
    changed();
    on.order(p.type, r);
    return !!r.ok;
  }

  // ── pointing ─────────────────────────────────────────────────────
  function inside(s, x, y) { return x >= 0 && y >= 0 && x < s.grid.cols && y < s.grid.rows; }
  // Whoever's drawing is under the point; the one in front wins.
  function unitAtPoint(state, px, py) {
    let best = null, depth = -Infinity;
    for (const u of state.units) {
      if (u.hp <= 0) continue;
      const a = toScreen(getLayout(), u.x, u.y);
      if (Math.abs(px - a.x) > TILE_W * 0.3 || py < a.y - SPRITE_H - 6 || py > a.y + 5) continue;
      if (u.x + u.y > depth) { depth = u.x + u.y; best = u; }
    }
    return best;
  }
  const readPoint = (s, px, py) => {
    const hit = unitAtPoint(s, px, py); if (hit) return { hit, x: hit.x, y: hit.y };
    const { x, y } = screenToGrid(getLayout(), px, py);
    return { hit: s.units.find(u => u.hp > 0 && u.x === x && u.y === y) || null, x, y };
  };
  const readTile = (s, t) => ({ hit: s.units.find(u => u.hp > 0 && u.x === t.x && u.y === t.y) || null, ...t });

  function hover(px, py) {
    const s = live(); if (!s) return;
    const at = readPoint(s, px, py), next = planAt(s, at.hit, at.x, at.y);
    if (!next && armed) return;                    // a card in hand keeps its plan
    if (next ? samePlan(next, plan) : !plan) return;
    plan = next && Object.assign(next, { by: 'hover' }); changed();
  }
  /** The second half of every input: `at` was pointed at and confirmed. */
  function pick({ hit, x, y }, by) {
    if (crew()) { crew().touch(hit); return; }
    const s = live(); if (!s) return;
    const u = me(s); let next = planAt(s, hit, x, y);
    // Tapping open ground with a strike in hand means they would rather walk.
    if (!next && by === 'touch' && armed === 'strike') { armed = null; refreshSelectionOverlay(s); next = planAt(s, hit, x, y); }
    if (next) {
      // A finger has no hover, so its first tap is the pointing.
      if (by !== 'touch' || samePlan(next, plan)) { plan = next; commit(); return; }
      plan = Object.assign(next, { by }); if (next.type === 'attack') armed = 'strike';
      changed(); return;
    }
    if (hit && hit.faction === 'player' && canUnitAct(hit) && hit.uid !== s.selected) { select(hit.uid); return; }
    if (u && hit && hit.uid === u.uid && !armed && !plan) return;
    if (armed || plan) { armed = null; plan = null; changed(); return; }
    if (s.selected && by !== 'pad' && by !== 'keys') { s.selected = null; changed(); }
  }
  function select(uid) {
    if (crew()) crew().set('play');
    const s = live(), u = s && getUnit(s, uid); if (!u || !canUnitAct(u)) return false;
    armed = null; plan = null; float = null; selectUnit(s, uid); cursor = { x: u.x, y: u.y };
    changed(); on.order('select', { ok: true }); return true;
  }
  function cycle(d) {
    const s = live(); if (!s) return;
    const crew = s.units.filter(u => u.faction === 'player' && u.hp > 0 && canUnitAct(u)); if (!crew.length) return;
    const i = crew.findIndex(u => u.uid === s.selected);
    select(crew[(i < 0 ? (d > 0 ? 0 : crew.length - 1) : i + d + crew.length) % crew.length].uid);
  }

  // ── the cards ────────────────────────────────────────────────────
  function cards() {
    if (crew()) return crew().cards();
    const s = getState(), u = s && me(s); if (!u || s.turn !== 'player' || s.result) return [];
    const mag = magOf(u.weapon), dry = needsReload(u), out = [];
    const reach = attackableTargets(s, u).length, spent = 'Already done this turn';
    out.push(dry
      ? { id: 'reload', control: 'reload', face: 0, name: 'Reload', sub: `${roundsLeft(u)}/${mag} rounds`, off: u.actedAction ? spent : '', on: armed === 'reload' }
      : { id: 'strike', control: 'strike', face: 0, name: 'Strike', sub: `${u.weapon.name}${mag == null ? '' : ` · ${roundsLeft(u)}/${mag}`}`, off: u.actedAction ? spent : reach ? '' : 'Nobody in reach', on: armed === 'strike' });
    // With a strike in hand the two skill buttons say how: where on them, and where to.
    if (armed === 'strike' && plan && duel(s)) {
      const A = AIMS[aim];
      if (plan.ways && plan.ways.length > 1) out.push({ id: 'way', control: 'way', face: 2, name: 'Send them', sub: `Way ${plan.way + 1} of ${plan.ways.length}`, off: '', on: false });
      out.push({ id: 'aim', control: 'aim', face: 3, name: `Aim: ${A.name}`, sub: A.does, off: '', on: false });
      out.push({ id: 'back', control: 'done', face: 1, name: 'Back', sub: 'Put it away', off: '', on: false });
      return out;
    }
    abilitiesFor(u, getAbilities()).forEach((a, i) => {
      const can = canAfford(u, a), legal = can && abilityTargets(s, u, a).length;
      out.push({ id: a.id, control: `ability-${a.id}`, face: i % 2 ? 3 : 2, name: a.name, cost: a.cost, have: u.momentum || 0, inert: !weaponSuits(u, a), sub: short(a), off: can ? (legal ? '' : a.requiresFlank ? 'Needs one of yours beside them' : 'Nobody in reach') : (u.momentum || 0) < a.cost && !u.actedAction && weaponSuits(u, a) ? `Run ${a.cost - (u.momentum || 0)} more first` : u.actedAction ? 'Already done this turn' : whyNot(u, a), on: armed === a.id, blurb: a.blurb });
    });
    if (mag != null && !dry && roundsLeft(u) < mag) out.push({ id: 'reload', control: 'reload', name: 'Reload', sub: `${roundsLeft(u)}/${mag} rounds`, off: u.actedAction ? spent : '', on: armed === 'reload', small: true });
    const back = armed || (plan && plan.by === 'touch');
    out.push({ id: back ? 'back' : 'done', control: 'done', face: 1, name: back ? 'Back' : 'Done', sub: back ? 'Put it away' : 'Finish with them', off: '', on: false });
    return out;
  }
  const short = a => ({ roll: 'No blow, hard to hit', cleave: 'Hit all beside you', takedown: '+3, hard shove', backstab: '+4 if flanked', openings: '+2 if flanked', snapshot: 'Two shots', steady: 'Cannot miss, +1', overwatch: 'Shoot who moves', cripple: '1, and slows 2', shove: 'Shove 3 tiles', wallop: '+1, slams for 3', barricade: 'Put up cover', planted: 'Guard who is near' }[a.id] || a.line);

  // Pressing a card takes it up at its best target; pressing it again walks to
  // the next one, so a controller never has to aim at anything.
  function press(id) {
    if (crew()) { crew().press(id); return; }
    const s = live(), u = s && me(s); if (!u) return;
    if (id === 'back') { back(); return; }
    if ((id === 'way' || id === 'aim') && plan && plan.type === 'attack') {
      const names = Object.keys(AIMS), was = plan;
      if (id === 'aim') aim = names[(names.indexOf(aim) + 1) % names.length];
      plan = planStrike(s, u, was.targetUid, was.from, id === 'way' ? was.way + 1 : 0); if (plan) plan.by = 'card'; changed(); return;
    }
    const card = cards().find(c => c.id === id); if (!card || card.off) return;
    if (id === 'done') { if (plan && plan.type === 'done') { commit(); return; } armed = 'done'; plan = { type: 'done', uid: u.uid, at: u }; changed(); return; }
    if (id === 'reload') { if (plan && plan.type === 'reload') { commit(); return; } armed = 'reload'; plan = look(s, { type: 'reload', uid: u.uid, at: u }, { type: 'reload', uid: u.uid }); changed(); return; }
    const again = armed === id; armed = id;
    if (!again) { plan = null; aim = 'body'; }
    refreshSelectionOverlay(s);
    const worth = f => (f ? (f.lethal ? 100 : 0) + f.chance * ((f.shots || 1) * f.damage + (f.extra || 0)) : 0);
    const list = (id === 'strike' ? s.attackTiles.map(uid => ({ uid })) : s.abilityTiles).slice()
      .sort((a, b) => worth(s.forecasts.get(b.uid)) - worth(s.forecasts.get(a.uid)));
    if (!list.length) { armed = null; changed(); return; }
    const was = plan ? list.findIndex(t => (t.uid ? t.uid === (plan.targetUid || plan.target) : plan.at && t.x === plan.at.x && t.y === plan.at.y)) : -1;
    const t = list[(was + 1) % list.length];
    plan = id === 'strike' ? planStrike(s, u, t.uid) : planSkill(s, u, findAbility(getAbilities(), id), t);
    if (plan) { plan.by = 'card'; const to = t.uid ? getUnit(s, t.uid) : t.self || t.all ? u : t; cursor = { x: to.x, y: to.y }; float = null; }
    changed();
  }
  function back() {
    if (crew()) { crew().back(); return; }
    const s = live(); if (!s) return;
    on.back();
    if (armed || plan) { armed = null; plan = null; aim = 'body'; const u = me(s); if (u) cursor = { x: u.x, y: u.y }; float = null; changed(); return; }
    if (s.selected) { s.selected = null; changed(); }
  }
  function endTurn() {
    const s = live(); if (!s) return;
    armed = null; plan = null; endPlayerTurn(s); changed();
  }
  const nobodyLeft = s => !s.units.some(u => u.faction === 'player' && u.hp > 0 && canUnitAct(u));
  function confirm(by) {
    if (crew()) { crew().confirm(); return; }
    const s = live(); if (!s) return;
    if (plan) { commit(); return; }
    if (nobodyLeft(s)) { endTurn(); return; }
    if (cursor) pick(readTile(s, cursor), by); else cycle(1);
  }

  // ── the cursor ───────────────────────────────────────────────────
  function pointCursor(x, y) {
    const s = live(); if (!s) return;
    x = Math.min(s.grid.cols - 1, Math.max(0, x)); y = Math.min(s.grid.rows - 1, Math.max(0, y));
    if (cursor && cursor.x === x && cursor.y === y && showCursor && s.cursor) return;
    cursor = { x, y };
    const at = readTile(s, cursor), next = planAt(s, at.hit, x, y);
    if (next || !armed) plan = next && Object.assign(next, { by: 'cursor' });
    if (armed === 'done' || armed === 'reload') { armed = null; plan = null; }
    changed(); on.point(cursor);
  }
  const home = s => { const u = me(s) || s.units.find(v => v.faction === 'player' && v.hp > 0); return u ? { x: u.x, y: u.y } : { x: 0, y: 0 }; };
  function step(dx, dy) {
    const s = live(); if (!s) return;
    if (!cursor) cursor = home(s);
    float = null; pointCursor(cursor.x + dx, cursor.y + dy);
  }

  // ── listeners ────────────────────────────────────────────────────
  // pointerup for a mouse and touchend for a finger, never click: other code on
  // the page may cancel a touchstart, and then neither pointerup nor click comes.
  const offs = [], hear = (el, type, fn, o) => { el.addEventListener(type, fn, o); offs.push(() => el.removeEventListener(type, fn, o)); };
  const ours = e => !e.target.closest('button, a, summary, .overlay');
  const dragged = () => camera.consumedDrag();
  hear(stage, 'pointermove', e => { if (e.pointerType !== 'mouse' || e.buttons || !ours(e)) return; use('mouse'); const p = camera.toBoard(e.clientX, e.clientY); hover(p.px, p.py); });
  hear(stage, 'pointerup', e => {
    if (e.pointerType === 'touch' || dragged() || !ours(e)) return;
    e.preventDefault(); use('mouse'); const s = live() || (crew() && getState()); if (!s) return;
    if (e.button === 2) { back(); return; }
    const p = camera.toBoard(e.clientX, e.clientY); pick(readPoint(s, p.px, p.py), 'mouse');
  });
  hear(stage, 'contextmenu', e => e.preventDefault());
  hear(stage, 'touchend', e => {
    if (dragged() || !ours(e)) return; const t = e.changedTouches[0]; if (!t) return;
    e.preventDefault(); use('touch'); const s = live() || (crew() && getState()); if (!s) return;
    const p = camera.toBoard(t.clientX, t.clientY); pick(readPoint(s, p.px, p.py), 'touch');
  });
  const DIR = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
  hear(window, 'keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.target?.closest?.('input, textarea, select, [contenteditable="true"]')) return;
    const k = e.key.toLowerCase(), press_ = k === 'enter' || k === ' ';
    if (press_ && e.target?.closest?.('button, a, summary')) return;
    if (k === 'm' || (k === 'escape' && getState() && !armed && !plan)) { e.preventDefault(); on.menu(); return; }
    if (k === 'c' && !e.repeat && !on.blocked()) { use('keys'); on.mode(); return; }
    if (!live() && !crew()) return;
    if (DIR[k]) { e.preventDefault(); use('keys'); step(...DIR[k]); return; }
    if (k === 'shift') { if (!e.repeat) on.look(true); return; }
    if (e.repeat) return;
    const act = press_ ? () => confirm('keys') : k === 'escape' ? back : k === 'q' ? () => cycle(-1) : k === 'tab' ? () => cycle(e.shiftKey ? -1 : 1)
      : k === 'r' ? () => press('reload') : k === 'e' ? endTurn : /^[1-6]$/.test(k) ? () => { const c = cards()[k - 1]; if (c) press(c.id); } : null;
    if (act) { e.preventDefault(); use('keys'); act(); }
  });
  hear(window, 'keyup', e => { if (e.key === 'Shift') on.look(false); });

  const face = i => { const list = cards().filter(c => c.face === i && !c.small); if (!list.length) return; if (list.length === 1) { press(list[0].id); return; }
    // Two skills on one button: walk the first one's targets, then the other's.
    const at = list.findIndex(c => c.on), ok = list.filter(c => !c.off); if (!ok.length) return;
    press((at < 0 ? ok[0] : ok[(ok.indexOf(list[at]) + 1) % ok.length]).id); };
  const pad = watchBattlePad({
    active: () => !!live() || !!crew(),
    press(i) {
      use('pad');
      if (i === 0 || i === 2 || i === 3) { const s = live(); if (s && i === 0 && !me(s)) confirm('pad'); else face(i); }
      else if (i === 1) { const c = cards().find(q => q.face === 1); if (c) press(c.id); }
      else if (i === 7) confirm('pad');
      else if (i === 4) cycle(-1); else if (i === 5) cycle(1);
      else if (i === 9) on.menu(); else if (i === 8) on.mode();
    },
    step(dx, dy) { use('pad'); step(dx, dy); },
    left(x, y, dt) {
      const s = live(); if (!s) return; use('pad');
      if (!float) { const p = toScreen(getLayout(), (cursor || home(s)).x, (cursor || home(s)).y); float = { ...p }; }
      const l = Math.hypot(x, y), v = 60 + 170 * l; float.x += x * v * dt; float.y += y * v * 0.62 * dt;
      const t = screenToGrid(getLayout(), float.x, float.y), cx = Math.min(s.grid.cols - 1, Math.max(0, t.x)), cy = Math.min(s.grid.rows - 1, Math.max(0, t.y));
      if (cx !== t.x || cy !== t.y) { const p = toScreen(getLayout(), cx, cy); float.x += (p.x - float.x) * 0.5; float.y += (p.y - float.y) * 0.5; }
      pointCursor(cx, cy);
    },
    leftEnd() { float = null; },
    right(x, y, dt) { use('pad'); on.pan(x * 620 * dt, y * 620 * dt); },
    look(held) { on.look(held); },
  });

  return {
    propose, carryOut, keep() { if (plan) { plan.by = 'touch'; delete plan.note; } },
    refreshSelectionOverlay, select, press, back, confirm: () => confirm('touch'), cycle, endTurn, cards,
    plan: () => plan, device: () => device, use,
    drop() { armed = null; plan = null; const s = getState(); if (s) refreshSelectionOverlay(s); },
    hoverBoard: hover, tapBoard: (px, py, by = 'touch') => { const s = live() || (crew() && getState()); if (s) pick(readPoint(s, px, py), by); },
    nobodyLeft: () => nobodyLeft(getState()),
    destroy() { offs.forEach(f => f()); pad.stop(); },
  };
}
