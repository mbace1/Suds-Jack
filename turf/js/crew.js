// WATCH, CALL OR PLAY (v51). Who gives the orders, switched at any moment.
//   play   you do, as always
//   call   one shout a round, then they get on with it
//   watch  they do, by what is in their notebooks (habits.js)
// Every order they give goes through the plan the player's own orders go
// through: shown on the board first, with its cost, then done. So it can always
// be stopped, and stopping it leaves that person and that plan in your hands.
import { canUnitAct, endPlayerTurn } from './combat.js?v=28';
import { decide, CALLS } from './habits.js?v=5';

export const MODES = [
  { id: 'play', name: 'Play', sub: 'You move them' },
  { id: 'call', name: 'Call', sub: 'You shout once' },
  { id: 'watch', name: 'Watch', sub: 'They do it' },
];
const SHOW_MS = 850, REST_MS = 160;

/** @param on {state(), input(), defs(), habits(defId), blocked(), busy(), change(), mode(id)} */
export function createCrew(on) {
  let mode = 'play', shout = null, target = null, asking = false, armed = null, timer = 0, round = 0, allowed = false;
  const mine = () => { const s = on.state(); return allowed && s && s.turn === 'player' && !s.result ? s : null; };
  const driving = () => mode !== 'play' && !!mine();
  const next = s => s.units.find(u => u.faction === 'player' && u.hp > 0 && canUnitAct(u));
  const later = (fn, ms) => { clearTimeout(timer); const s = on.state(); timer = setTimeout(() => { if (on.state() === s && driving()) fn(); }, ms); };
  const think = (s, u, call = shout, at = target) => decide(s, u, { habits: on.habits(u.defId), call, target: at, defs: on.defs() });

  function tick() {
    const s = mine(); if (!s || mode === 'play') return;
    if (on.blocked()) { later(tick, 200); return; }
    if (mode === 'call' && round !== s.round) { ask(); return; }
    const u = next(s);
    if (!u) { on.input().drop(); later(() => { endPlayerTurn(s); on.change(); }, REST_MS + 200); return; }
    const d = think(s, u);
    on.input().propose(d.cmd, { why: d.why, taught: !!d.by });
    later(() => act(d), d.cmd.type === 'done' ? 260 : SHOW_MS);
  }
  function act(d) {
    if (on.blocked()) { later(() => act(d), 200); return; }
    on.input().carryOut(d.cmd.uid);
    later(tick, Math.max(REST_MS, on.busy() + REST_MS));
  }

  // ── the shout ────────────────────────────────────────────────────
  function ask() { asking = true; armed = null; shout = null; clearTimeout(timer); on.input().drop(); on.change(); }
  const rivals = s => s.units.filter(u => u.faction === 'enemy' && u.hp > 0).sort((a, b) => a.hp - b.hp || (a.uid < b.uid ? -1 : 1));
  // Held in the hand: the board shows what the first of them would do about it.
  function hold(id, at = null) {
    const s = mine(), u = s && next(s); if (!u) return;
    armed = id; target = at;
    const d = think(s, u, id === 'on' ? null : id, at);
    on.input().propose(d.cmd, { why: d.why, taught: !!d.by });
  }
  function go() { asking = false; shout = armed === 'on' ? null : armed; armed = null; round = mine().round; on.input().drop(); tick(); }
  function press(id) {
    const s = mine(); if (!s || !asking) return;
    if (id === 'that') { const list = rivals(s), i = list.findIndex(u => u.uid === target); hold('that', list[armed === 'that' ? (i + 1) % list.length : 0]?.uid); return; }
    if (armed === id || id === 'on') { armed = id; go(); return; }
    hold(id);
  }
  function cards() {
    if (!asking) return [];
    const s = mine(), at = s && s.units.find(u => u.uid === target);
    return CALLS.map((c, i) => ({ id: c.id, control: `call-${c.id}`, face: [0, 2, 3, 1][i], name: c.name, on: armed === c.id, off: '', blurb: c.text,
      sub: c.id === 'that' && armed === 'that' && at ? at.name : { push: 'Everybody forward', hold: 'Nobody moves', out: 'Where it is safest', that: 'All on one rival' }[c.id] }))
      .concat({ id: 'on', control: 'call-on', face: armed ? null : 'R2', name: 'Say nothing', sub: 'As they were taught', off: '', on: false });
  }

  function set(id) {
    if (!MODES.some(m => m.id === id) || id === mode) return;
    const was = mode; mode = id; clearTimeout(timer);
    if (mode === 'play') { if (asking) on.input().drop(); else on.input().keep(); asking = false; }
    else { on.input().drop(); asking = false; round = mode === 'call' && was === 'watch' && mine() ? mine().round : 0; }
    shout = null; target = null; armed = null;
    on.mode(mode); on.change();
    if (driving()) later(tick, 200);
  }
  return {
    mode: () => mode, set, driving, asking: () => driving() && asking, shout: () => shout, cards, press,
    cycle() { if (allowed) set(MODES[(MODES.findIndex(m => m.id === mode) + 1) % MODES.length].id); },
    /** The board was touched. While they work, that is you stepping in. */
    touch(hit) {
      if (!driving()) return;
      if (!asking) { set('play'); return; }
      if (hit && hit.faction === 'enemy') { if (armed === 'that' && target === hit.uid) go(); else hold('that', hit.uid); }
    },
    confirm() { if (!driving()) return; if (!asking) set('play'); else { if (!armed) armed = 'on'; go(); } },
    back() { if (asking && armed) { armed = null; target = null; on.input().drop(); on.change(); } },
    /** A turn of yours begins, or a new fight does. */
    begin() { asking = false; shout = null; armed = null; target = null; clearTimeout(timer); if (driving()) later(tick, 350); },
    allow(yes) { allowed = yes; round = 0; },
    stop() { clearTimeout(timer); },
  };
}
