// Bots that play the slice through the same inputs a player has: a look, a stick, a trigger, two buttons.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { Sim, kindFrom, unpack } from '../js/sim.js';
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'matter'), meta = JSON.parse(fs.readFileSync(path.join(dir, 'kinds.json')));
export const kinds = {}; for (const k of ['brute', 'skull']) kinds[k] = kindFrom(unpack(JSON.parse(fs.readFileSync(path.join(dir, k + '.json')))), meta[k]);
import { player } from './bot.mjs';
export { player };
export function play(o = {}, seed = 7, secs = 61, onStep) { const s = new Sim(kinds, seed), bot = o.fn || player({ ...o, seed: seed * 13 + 1 }), dt = 1 / 60, log = []; for (let t = 0; t < secs && !s.over; t += dt) { s.step(dt, bot(s, dt)); for (const e of s.events) log.push({ t: s.t, ...e }); s.events.length = 0; if (onStep) onStep(s, log); } return { s, log }; }
