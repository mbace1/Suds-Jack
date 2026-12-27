// two/shelf.js — your three best runs of each season, on this device, each one ready to be watched.
import { pack, sound } from './reel.js';
export const KEEP = 3, better = (a, b) => b.t - a.t || b.flow - a.flow || a.when - b.when, shelfKey = 'hyperDaggerTwo:runs';
export class Shelf {
  constructor(seasons, disk = globalThis.localStorage) { this.disk = disk; this.all = {}; try { const o = JSON.parse(disk.getItem(shelfKey) || '{}'); for (const s of seasons) { const k = `${s.id}:${s.rules}`, a = (Array.isArray(o[k]) ? o[k] : []).filter(r => sound(r, seasons)).sort(better).slice(0, KEEP); if (a.length) this.all[k] = a; } } catch {} }
  of(s) { return this.all[`${s.id}:${s.rules}`] || []; }
  /** Put a run where it belongs. Says its place, 0 for the best, or -1 when three better ones are there already. */
  async add(run) {
    const k = `${run.s}:${run.r}`, o = { ...await pack(run), when: Date.now() }, list = [...(this.all[k] || []), o].sort(better).slice(0, KEEP); this.all[k] = list; this._save(); return list.indexOf(o);
  }
  /** A full disk loses third places first, then second ones; a best run goes only when nothing else is left. */
  _save() { for (;;) { try { this.disk.setItem(shelfKey, JSON.stringify(this.all)); return true; } catch { const l = Object.values(this.all).sort((a, b) => b.length - a.length)[0]; if (!l?.length) return false; l.pop(); if (!l.length) for (const k in this.all) if (!this.all[k].length) delete this.all[k]; } } }
}
