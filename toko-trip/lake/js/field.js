// THE LAKE'S ONE SOURCE OF TRUTH: where the towers stand, how high the water is,
// where a foot may go, and where the rain is right now. Pure functions and a few
// uniforms; no scene code here.
//
// The place is real: a raft house on Cheow Lan Lake, Khao Sok, southern Thailand.
// A valley of limestone towers and rainforest, dammed in the 1980s, so the hills
// are islands and some of the drowned trees still stand in the bays. The bay here
// is made up; what is in it is not.
//
// Metres. The seat is the origin and the boards are y = 0. The sitter faces −z.
import { wetAt } from '../../place/now.js?v=2';
import * as THREE from 'three';
import { rng, smooth, lerp } from '../../cove/js/shade.js?v=5';
import { n3 } from '../../cove/js/solid.js?v=6';
const { uniform, uniformArray, float, vec2, dot, smoothstep } = THREE.TSL;
export { rng, smooth, lerp, n3 };

export const TIER = /OculusBrowser|Quest/i.test(navigator.userAgent) || /[?&]quest\b/.test(location.search)
  ? { name: 'quest', density: 0.5, scale: 1.0, mirror: 384 } : { name: 'desk', density: 1, scale: 1.0, mirror: 768 };
export const SUN = new THREE.Vector3(-0.80, 0.50, -0.42).normalize(), MOON = new THREE.Vector3(0.80, 0.52, 0.02).normalize();   // toward them
export const WATER = -0.36, WALK_R = 19, REACH = 1100;

export const f2 = (x, z, s, n = 4) => { let a = 0.5, v = 0, w = 0; for (let i = 0; i < n; i++) { v += a * n3(x, i * 7.3, z, s + i); w += a; a *= 0.5; x = x * 2.03 + 11.7; z = z * 2.03 - 5.1; } return v / w; };

// ---- the towers ----------------------------------------------------------------------
// x, z, how wide, how high, how long for its width, turned how far, and what it
// is: 1 a tower of bare rock, 0 a forested hill. Placed by eye, for the seat.
export const TOWERS = [
  [34, -128, 10, 47, 1.25, 0.3, 1], [51, -141, 12, 66, 1.15, 1.0, 1], [71, -152, 11, 40, 1.35, 0.2, 1],          // three brothers
  [-88, -104, 40, 78, 1.35, 0.5, 0.9], [-150, -165, 62, 142, 1.25, 0.9, 1], [-74, -215, 36, 112, 1.2, 0.1, 1],     // the wall on your left
  [128, -84, 40, 66, 1.4, 2.2, 0.75], [205, -120, 66, 150, 1.2, 0.4, 1], [168, -235, 58, 176, 1.1, 1.3, 1],        // and on your right
  [-14, -380, 58, 138, 1.3, 0.2, 1], [82, -430, 74, 205, 1.2, 1.1, 1], [-128, -455, 92, 232, 1.25, 0.6, 1], [-62, -300, 26, 58, 1.3, 1.9, 0.9],
  [18, -720, 130, 262, 1.5, 0.1, 0.8], [250, -640, 150, 330, 1.3, 0.8, 1], [-330, -610, 170, 318, 1.3, 0.3, 0.9], [-330, -260, 90, 205, 1.3, 1.4, 1], [400, -300, 120, 262, 1.2, 0.2, 1],
  [6, 74, 44, 36, 1.7, 1.57, 0.15], [-78, 58, 42, 44, 1.4, 0.7, 0.3], [92, 62, 46, 52, 1.4, 2.4, 0.35], [-190, 30, 62, 120, 1.3, 0.2, 0.9], [220, 60, 70, 140, 1.3, 1.8, 0.8], [-20, 190, 100, 150, 1.5, 1.5, 0.6], [170, 230, 110, 190, 1.2, 0.7, 0.9], [-200, 220, 110, 200, 1.2, 0.3, 0.9],
].map(([x, z, R, H, long, turn, bare], i) => ({ x, z, R, H, long, turn, bare, seed: 11 + i * 17 }));

// The forest that was here before the water. Bare, silver, and in nobody's way.
export const SNAGS = [[-9.5, -15, 4.6, 0.17], [-12.2, -17.5, 2.9, 0.12], [-7.4, -21, 6.4, 0.21], [6.2, -27, 5.2, 0.18], [8.8, -29.5, 3.1, 0.13], [-20, -31, 7.6, 0.24], [-23, -28, 3.8, 0.15], [15, -44, 7.0, 0.23], [1.5, -52, 4.4, 0.19], [-31, -47, 8.5, 0.27], [26, -38, 4.9, 0.19], [-15, -58, 5.8, 0.22], [33, -61, 8.0, 0.26], [-44, -40, 6.2, 0.22]].map(([x, z, h, r], i) => ({ x, z, h, r, s: 5 + i * 3 }));

// ---- where you are ---------------------------------------------------------------------
export const DECK = { x0: -2.7, x1: 2.7, z0: -3.05, z1: 1.9 }, WALK = { x0: 2.7, x1: 14.6, z0: 0.55, z1: 1.55 }, PIER = { x0: 14.6, x1: 17.6, z0: -1.2, z1: 1.9 };
export const EAVE = { z: -1.78, y: 2.16, x: 3.02 }, WALL = { z: 1.62 };
const within = (q, x, z, m = 0) => x > q.x0 + m && x < q.x1 - m && z > q.z0 + m && z < q.z1 - m;
export const onBoards = (x, z) => within(DECK, x, z) || within(WALK, x, z) || within(PIER, x, z);
export const groundHeight = (x, z) => onBoards(x, z) ? 0 : WATER;
export const groundNormal = (x, z, out = new THREE.Vector3()) => out.set(0, 1, 0);
export const roofed = (x, z) => z > EAVE.z && z < 2.4 && Math.abs(x) < EAVE.x;
export const lieAt = (x, z) => roofed(x, z) ? { x: Math.min(1.9, Math.max(-1.9, x)), z: -2.66 } : { x, z };      // out from under the eave, where there is a sky
// Your neighbours: the same house again, along the shore. x, z, turned.
export const HUTS = [[21.5, -1.6, 0.10], [28.6, -3.6, 0.22], [35.4, -7.0, 0.38], [41.6, -11.8, 0.54], [46.9, -17.8, 0.70]].map(([x, z, turn], i) => ({ x, z, turn, i }));
export const BOAT = { x: -4.15, z: -1.7, turn: 0.10 }, TABLE = { x: 0.92, z: -0.42, y: 0.36 }, LAMP = new THREE.Vector3(-1.32, 1.66, -1.30), CHIME = new THREE.Vector3(1.55, 1.62, -1.52);
export const POSTS = [[-2.55, -1.55], [2.55, -1.55]];
export const dry = (x, z) => { const m = 0.32; return (within(DECK, x, z, m) && z < WALL.z - 0.30) || (x > DECK.x1 - m - 0.01 && x < PIER.x0 + m + 0.01 && z > WALK.z0 + 0.22 && z < WALK.z1 - 0.22) || within(PIER, x, z, m); };
export const SOLIDS = [...POSTS.map(([x, z]) => ({ x, z, r: 0.20 })), { x: TABLE.x, z: TABLE.z, r: 0.36 }];

// ---- what moves ----------------------------------------------------------------------------
export const uTime = uniform(0), uWind = uniform(1);
export const LAT = 9;                // degrees north, for the hour the sun goes
export const FACE = 100 * Math.PI / 180 - Math.atan2(SUN.x, -SUN.z);      // the compass bearing you face: the sun here is morning
export const SKY_R = 2000;
export const LOOK = { v: 0, u: uniform(0) };          // 0 morning, 1 night
// ONE SHOWER at a time, coming over the lake from beyond the towers toward you
// and on over the hill behind. A band with a front and a back; the water, the
// air, the sky, the roof and the sound all ask it the same thing.
export const DIR = new THREE.Vector2(0.34, 0.94), FROM = -760, LONG = 560, PACE = 9;
export const uHead = uniform(-5000), uGust = uniform(0), uOver = uniform(0), uDamp = uniform(0);      // over: how dark it has made it here. damp: how wet the boards are
export function season(d, live) { RAIN.season = live ? wetAt(d) : null; }      // the lake's wet months are the cove's
export const RAIN = { head: -5000, live: false, due: 34, here: 0, over: 0, damp: 0, gust: 0, count: 0 };
const _r = rng(808);
export const rainAt = (x, z) => { const s = x * DIR.x + z * DIR.y, h = RAIN.head; return smooth(h, h - 70, s) * smooth(h - LONG, h - LONG + 120, s); };
export const rainNode = p => { const s = dot(p, vec2(DIR.x, DIR.y)); return smoothstep(uHead, uHead.sub(70), s).mul(smoothstep(uHead.sub(LONG), uHead.sub(LONG - 120), s)); };
export function callRain(near = false) { if (RAIN.live && RAIN.head < LONG) { if (near) RAIN.head = Math.max(RAIN.head, -230); return false; } RAIN.live = true; RAIN.count++; RAIN.head = near ? -330 : FROM; return true; }
export function weather(dt, t) {
  const R = RAIN; if (!R.live && t > R.due) callRain();
  if (R.live) { R.head += PACE * dt; if (R.head > LONG + 330) { R.live = false; R.head = -5000; R.due = t + (150 + 130 * _r()) * (R.season == null ? 1 : 1.8 - R.season); } }
  R.here = rainAt(0, 0);
  // the cloud's shadow gets here before the rain does, and so does the wind out of it
  R.over = R.live ? smooth(-190, 20, R.head) * smooth(LONG + 250, LONG - 40, R.head) : 0;
  R.gust = 0.10 + 0.05 * Math.sin(t * 0.31) + (R.live ? 0.85 * Math.exp(-(((R.head + 34) / 62) ** 2)) + 0.18 * R.here : 0);
  R.damp = R.here > 0.05 ? Math.min(1, R.damp + dt * R.here / 7) : Math.max(0, R.damp - dt / 75);
  uHead.value = R.head; uOver.value = R.over; uDamp.value = R.damp; uGust.value = R.gust * uWind.value;
}
