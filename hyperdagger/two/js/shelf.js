// two/shelf.js — your three best runs of each season, on this device, each one ready to be watched.
import { pack, sound } from './reel.js';
export const KEEP = 3, better = (a, b) => b.t - a.t || b.flow - a.flow || a.when - b.when, shelfKey = 'hyperDaggerTwo:runs';
/** The browser's own storage, or nothing where it is refused: then a run lives as long as the page does. */
export const disk = () => { try { return globalThis.localStorage || null; } catch { return null; } };
/** The old game's own best times, in seconds. They are read and never written: other rules, another record. */
export const OLD = { ember: ['hyperDaggerHiHyper', 'hyperDaggerHi'], sea: ['hyperDaggerHiHyper:inca'], road: ['hyperDaggerHiTruckV58'] };
export const old = (s, d = disk()) => { try { return Math.max(0, ...(OLD[s.id] || []).map(k => parseFloat(d.getItem(k))).filter(t => t > 0 && t < 36000)); } catch { return 0; } };
export class Shelf {
  constructor(seasons, d = disk()) { this.disk = d; this.all = {}; try { const o = JSON.parse(d.getItem(shelfKey) || '{}'); for (const s of seasons) { const k = `${s.id}:${s.rules}`, a = (Array.isArray(o[k]) ? o[k] : []).filter(r => sound(r, seasons)).sort(better).slice(0, KEEP); if (a.length) this.all[k] = a; } } catch {} }
  of(s) { return this.all[`${s.id}:${s.rules}`] || []; }
  /** Put a run where it belongs. Says its place, 0 for the best, or -1 when three better ones are there already. */
  async add(run) {
    const k = `${run.s}:${run.r}`, o = { ...await pack(run), when: Date.now() }, list = [...(this.all[k] || []), o].sort(better).slice(0, KEEP); this.all[k] = list; this._save(); return list.indexOf(o);
  }
  /** A full disk loses third places first, then second ones; a best run goes only when nothing else is left. */
  _save() { if (!this.disk) return false; for (;;) { try { this.disk.setItem(shelfKey, JSON.stringify(this.all)); return true; } catch { const l = Object.values(this.all).sort((a, b) => b.length - a.length)[0]; if (!l?.length) return false; l.pop(); if (!l.length) for (const k in this.all) if (!this.all[k].length) delete this.all[k]; } } }
}
