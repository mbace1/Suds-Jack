// two/board.js — the world board. Off until it has an address: then no request is made, and nothing about it is shown.
// What is sent, and only when you press Send: three letters, and the run itself. A time on the board is not a claim,
// it carries its run, so anyone can watch it; and one that does not come out as it says is taken off on the device that saw it.
import { pack, sound } from './reel.js';
import { disk } from './shelf.js';
/** The /exec address of hyperdagger/scripts/world-board.gs, once it runs in the owner's own account. */
export const ADDRESS = '';
const LIES = 'hyperDaggerTwo:lies', SEED = 7, num = (x, a, b) => typeof x === 'number' && x >= a && x <= b;
export const letters = s => String(s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3);
/** Only a whole run of the season, from its start, can stand on the board. */
export const fits = r => !!r && r.seed === SEED && r.at === 0 && r.gems === 0 && r.t > 0;
export class Board {
  constructor(seasons, address = ADDRESS, d = disk()) { this.seasons = seasons; this.address = address; this.disk = d; this.lies = new Set(); try { this.lies = new Set(JSON.parse(d.getItem(LIES) || '[]')); } catch {} }
  get on() { return /^https:\/\//.test(this.address); }
  async _ask(q, body) {
    if (!this.on) throw Error('off'); const stop = new AbortController(), wait = setTimeout(() => stop.abort(), 15000);
    try { const r = await fetch(this.address + (q ? '?' + new URLSearchParams(q) : ''), { signal: stop.signal, credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', ...(body ? { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body) } : {}) }); if (!r.ok) throw Error('answer ' + r.status); return await r.json(); } finally { clearTimeout(wait); }
  }
  /** The ten best of a season. What comes back is a stranger's text: only what has the right shape is let through. */
  async top(S) {
    const o = await this._ask({ season: S.id, rules: S.rules }), rows = Array.isArray(o?.top) ? o.top : [];
    return rows.filter(r => r && typeof r.id === 'string' && /^[\w-]{4,40}$/.test(r.id) && letters(r.name) === r.name && r.name && num(r.t, .1, S.end) && num(r.flow, 0, 1) && !this.lies.has(r.id)).sort((a, b) => b.t - a.t || b.flow - a.flow).slice(0, 10).map(({ id, name, t, flow }) => ({ id, name, t, flow, s: S.id }));
  }
  /** The run behind a row, if it is one that can be played, and is the one the row speaks of. */
  async run(row) { const o = (await this._ask({ run: row.id }))?.run; if (!sound(o, this.seasons) || !fits(o) || o.s !== row.s || Math.abs(o.t - row.t) > .01 || Math.abs(o.flow - row.flow) > .001) { this.lie(row.id); throw Error('not a run'); } return o; }
  /** Your run and three letters. Answers with your place, or 0 when this very run is there already. */
  async send(run, name) { if (!fits(run) || !letters(name)) throw Error('not a run'); const { v, s, r, seed, at, gems, t, ticks, hits, flow, over, by, steps, end, b, z } = typeof run.b === 'string' ? run : await pack(run), o = await this._ask(null, { name: letters(name), run: { v, s, r, seed, at, gems, t, ticks, hits, flow, over, by, steps, end, b, z } }); if (o?.already) return 0; if (!num(o?.place, 1, 1e6)) throw Error(String(o?.no || 'no answer')); return o.place; }
  lie(id) { this.lies.add(id); try { this.disk.setItem(LIES, JSON.stringify([...this.lies].slice(-200))); } catch {} }
}
