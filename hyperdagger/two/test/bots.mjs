// Bots that play the season through the same inputs a player has: a look, a stick, a trigger, two buttons.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { Sim, kindFrom, unpack, KINDS, S1 } from '../js/sim.js';
import { player } from './bot.mjs';
import { sailor } from './sailor.mjs';
import { driver } from './driver.mjs';
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'matter'), meta = JSON.parse(fs.readFileSync(path.join(dir, 'kinds.json')));
export const kinds = {}; for (const k of KINDS) kinds[k] = kindFrom(unpack(JSON.parse(fs.readFileSync(path.join(dir, k + '.json')))), meta[k]);
export { player, sailor, driver };
/** One scale for skill, 0 (a first run ever) to 1 (nobody plays like this). Everything a person gets better at moves together. */
export const skill = k => ({ err: 0.13 - 0.115 * k, turn: 2.8 + 7 * k, react: 0.6 - 0.5 * k, care: 0.12 + 0.88 * k, knack: 0.25 + 0.75 * k });
export const SKILL = { frozen: { move: false, shoot: false, dash: false }, first: skill(0.08), average: skill(0.35), good: skill(0.65), expert: skill(0.95) };
export function play(o = {}, seed = 7, secs = 301, onStep, from = 0, gems = 0, season = S1) { const s = new Sim(kinds, seed, season); s.reset(seed, from, gems); const bot = o.fn || (season.sea ? sailor : season.road ? driver : player)({ ...o, seed: seed * 13 + 1 }), dt = 1 / 60, log = []; for (let t = 0; t < secs && !s.over; t += dt) { s.step(dt, bot(s, dt)); for (const e of s.events) log.push({ t: s.t, ...e }); s.events.length = 0; if (onStep) onStep(s, log); } return { s, log }; }
