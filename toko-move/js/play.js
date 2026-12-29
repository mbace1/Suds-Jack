// Toko Move v3 — THE STAGE (owner, 2026-11-02: "more of the new design, less
// of the old map with visible trams on a realistic schedule … more curated
// narrative roguelike with fun choices and minimalistic visuals"; signed off as
// turn-based card hops, the scenes as the main view with the board between
// moments, and a slim job strip). Act 1 since v3.1 (ACT1.md): risky cards with
// their stakes on the button, the reveal that follows, euros, the weather, the
// old trams, the key stations' landmarks, and the motion.
//
// journey.js is the game and knows nothing of a screen; this file acts it out.
// One moment at a time:
//   · AT A STOP   the iso stop scene — its landmark if it is a key station,
//                 its plate, the tram that came or is coming (six models,
//                 look only) — and ONE card at the bottom: a Toko face, one
//                 line, at most two buttons, each with its price in time and
//                 its stakes ("maybe ×1.3 · or +3:00"). A corner inset of the
//                 board shows the offers as the paths they are
//   · ABOARD      the tram interior (the night car on NIGHT) with the in-car
//                 display, and, if the deck deals one there, its card
//   · BETWEEN     the board: the courier disc rides the real line; a walk is
//                 a dash; the weather falls on it
//   · A REVEAL    what a choice did: the line (often the funny one) and its
//                 chips — ×1.3, +3:00, +€120 · job gone
//   · DELIVERED   a stamp: the fee, and what was inside all along
// The clock moves only by the prices you choose and what they cost you, so
// nothing happens while you read. Every animation is skippable by a tap and
// none of them is a timer the game waits on to be fair: the state has already
// moved when it starts.
import { rumble } from '../../hub/rumble.js?v=1';
import { tr, LANG } from './lang.js?v=42';
import * as J from './journey.js?v=34';
import * as App from './app.js?v=12';
import * as Runs from './runs.js?v=23';
import { HopBoard, lerpCam } from './hopboard.js?v=11';
import * as Street from './street.js?v=16';
import * as PL from './playlog.js?v=2';
import { loadGround } from './ground.js?v=12';
import { skinFor } from './skin.js?v=1';
import { moodFace, MOODS } from './events.js?v=10';
import { buildRealHelsinki } from './real-helsinki.js?v=5';
import { DETOURS } from './detours.js?v=2';
import { drawLine, drawPicture } from './shiftline.js?v=18';
import { colourOf, parcelHtml } from './parcels.js?v=1';
import { esc } from './ui.js?v=2';
import { STORE } from './platform.js?v=1';
import { lineFamily } from './board.js?v=8';
import { TRAMS } from './cards.js?v=10';
import { mountAudio } from './audio.js?v=5';
import { loadStanding, saveStanding } from './regulars.js?v=4';
import { addNote } from './sealed.js?v=2';
import { MISSIONS, PERKS, STRIKES, loadMissions, missionOpen, recordMission, perkPool, doneCount } from './missions.js?v=10';
import * as Road from './road.js?v=14';
import { WAYS, HARD_VERDICTS } from './hardlife.js?v=1';
import { NAME as ZOMBIES, zombieLine } from './zombies.js?v=4';
import { ANSWER, BEFORE_NAME, beforeLine, toldBefore } from './before.js?v=1';
import { ALL_IDS, SMALL, SMALL_IDS, ORDER_NAME, orderLine, knownOf, TOTAL, REVEALED, WHOLE } from './secrets.js?v=5';
import * as Box from './boxes.js?v=3';
import { NIGHT_DOORS, nightKey } from './before.js?v=1';
import * as Stops from './stops.js?v=1';
import * as Life from './life.js?v=1';
import { RULES as SKY, ruleOf } from './sky.js?v=1';
import { buildGraph, walkPath, withTrams } from './walkpath.js?v=2';
import { PLACE_SCENES, placeAt, showPlaces, walkPlace, wantPlaces } from './places.js?v=11';
import { boxPicture, BOX_OF } from './box-art.js?v=9';
import * as Bag from './bag.js?v=2';
import { thingIcon, bossIcon } from './bag-art.js?v=2';
import { GOODS, GOODS_ALL } from './goods.js?v=2';
import { secretIcon, drawingSvg, boxSvg } from './secret-art.js?v=6';
import { MOMENTS, faceIn, keepIn, pickupMoment, doorMoment, deliveryMoment, boardMoment, walkMoment, cardMoment, choiceMoment, haltMoment } from './moments.js?v=6';
import { resolveMode, dailyShare, errandShare, longShare, errandStore, errandOf, W } from './modes.js?v=25';
import { recordDaily, todayRecord, streak, dateKey } from './daily.js?v=2';

export const BUILD_VERSION = '6.21';
const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
// a run of the ladder, today's daily, or a day of the week (modes.js, ACT1.md §12)
const MODE = resolveMode(params);
// (v4.0) MEDIUM, HARD and NIGHT have side tracks: an errand somewhere else on the map, for money.
// ?written is the shift as v3.21 dealt it, so it has none.
// (v5.0) and the day's four runs carry a bag (bag.js): what a run is made of now
showPlaces(wantPlaces(params.get('places')));
const RUN = MODE.mode === 'run' && !params.has('written') ? Runs.withTrips(Runs.withKit(Runs.withDetours(MODE.run))) : params.has('written') ? MODE.run : Runs.withTrips(MODE.run), SIDES = !!RUN.detours, KIT = !!RUN.kit;
const TRIPS = !!RUN.trips;                                                // (v6.0) the way is chosen whole, on the map; one thing happens on it
const HARD = !!RUN.moped;                                                 // (v4.3) HARD LIFE: the moped, the rent, the cold (hardlife.js)
const euros = n => (n < 0 ? `−€${-n}` : `€${n}`);
const SEED = MODE.seed || (1000 + Math.floor(Math.random() * 9000));
const SKIN = skinFor({ mutator: RUN.skin || null });
const NIGHT = SKIN.id === 'night';
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ── the scenes (art/minimal-metro-look/layers/*/MOTION.md; make_act1.py) ──
// Each is a stack of full-frame layers, cut once to WebP in two native plates
// (9:16 and 16:9 — each its own composition, not a crop). The frame is fitted
// to COVER the screen and every layer moves inside it, so a sway is a sway of
// the car and never of the screen. `face` is the courier's Toko face (the
// push-in's origin); `focus` is the point a cropped screen keeps in view.
const SCENES = {
  tram: { layers: ['01-outside-tile', '02-car', '03-people', '04-courier'], tile: { '916': 1222 / 1920, '169': 1670 / 1080 }, face: { '916': [.53, .34], '169': [.43, .22] }, focus: { '916': [.5, .5], '169': [.5, .45] } },
  night: { layers: ['01-outside-tile', '02-car', '03-people', '04-courier'], drift: true, rim: { '169': .1 }, face: { '916': [.29, .59], '169': [.29, .25] }, focus: { '916': [.42, .55], '169': [.45, .5] } },
  // the metro by day (v3.11): the tram's car in the metro's colours, a tunnel for a window (make_cars.py)
  metro: { layers: ['01-outside-tile', '02-car', '03-people', '04-courier'], tile: { '916': 1222 / 1920, '169': 1670 / 1080 }, face: { '916': [.53, .34], '169': [.43, .22] }, focus: { '916': [.5, .5], '169': [.5, .45] } },
  stop: { layers: ['01-backdrop', '02-street', '04-shelter', '05-people', '06-courier'], face: { '916': [.89, .32], '169': [.59, .33] }, focus: { '916': [.68, .4], '169': [.55, .45] } },
};
SCENES.road = { layers: [], ...Road.SPEC };
// THE MOMENTS (v3.12, js/moments.js): the owner's art pack, one full-frame
// picture per beat of the job, cut for each format; the push-in starts at the
// courier's face.
for (const id of Object.keys(MOMENTS)) SCENES[`m-${id}`] = { moment: id, layers: [], face: { '916': faceIn(id, '916'), '169': faceIn(id, '169') }, focus: { '916': keepIn(id, '916'), '169': keepIn(id, '169') } };
Object.assign(SCENES, PLACE_SCENES);
// The key stations (ACT1.md §7): their plate is the bold one. Since v3.10 every
// place has a landmark behind the stop (act1.json's `land`), not only these.
const LANDMARKS = new Set(['rautatientori', 'senaatintori', 'kauppatori', 'kamppi', 'kallionkirkko', 'hakaniemi', 'ooppera', 'lasipalatsi', 'olympiaterminaali', 'hietalahti', 'kalasatama', 'pasila']);
const WX = { clear: { glyph: '☀', name: 'Clear', line: 'A quiet city.' }, rain: { glyph: '☂', name: 'Rain', line: 'Paper gets wet. Bring a bag.' },
  snow: { glyph: '❄', name: 'Snow', line: 'Walks are slow and the trams are full.' }, fog: { glyph: '〰', name: 'Fog', line: 'You can hear the city better than you can see it.' } };
const SLUSH = { glyph: '❄', name: 'Slush' };
const NIGHT_WX = { clear: 'The last trams are running. Mostly.' };

const CSS = `${HARD ? Road.ROAD_CSS : ''}
/* (v5.0) THE BAG: what is in it, over the card; a thing that pays jumps and says how much */
#v3bag{position:absolute;right:10px;justify-content:flex-end;bottom:calc(var(--bagb,0px) + 10px);z-index:3;display:flex;flex-wrap:wrap-reverse;gap:5px;max-width:calc(100vw - 20px);pointer-events:none}.newThing>svg,.newThing>:first-child{flex:none}
#v3bag[hidden],body:has(#end:not([hidden])) #v3bag{display:none}#v3bag .bt{position:relative;width:34px;height:34px;border-radius:50%;box-shadow:0 0 0 2px #fff,0 2px 7px rgba(21,38,43,.35)}#v3bag .bt svg{display:block;width:34px;height:34px}
#v3bag .bt.in{animation:btIn .55s cubic-bezier(.2,.9,.3,1.4)}#v3bag .bt.pay{animation:btPay .7s cubic-bezier(.2,.9,.3,1.4)}
#v3bag .bt b{position:absolute;left:50%;bottom:36px;transform:translateX(-50%);padding:1px 6px;border-radius:999px;background:#15262b;color:#ffd75e;font-size:13px;font-weight:850;white-space:nowrap;animation:btUp 1.7s ease-out both}
@keyframes btIn{from{transform:scale(0) rotate(-40deg)}to{transform:none}}@keyframes btPay{0%{transform:none}35%{transform:translateY(-9px) scale(1.22)}100%{transform:none}}@keyframes btUp{0%{opacity:0;margin-bottom:-10px}18%{opacity:1;margin-bottom:0}75%{opacity:1}100%{opacity:0;margin-bottom:12px}}
@media (orientation:landscape){#v3bag{left:10px;right:auto;justify-content:flex-start;bottom:14px;max-width:46vw}#v3bag .bt:last-child b{left:50%;right:auto;transform:translateX(-50%)}#v3bag .bt:first-child b{left:0;transform:none}#v3.kit #v3left,#v3.kit #v3mini.left~#v3left{bottom:72px}}
.evBtn .evThing{grid-column:1;grid-row:1/span 2;width:36px;height:36px}.evBtn .evThing svg{display:block}.evBtn:has(.evThing) .evPad{grid-column:1;grid-row:1/span 2;align-self:end;justify-self:end;margin:0 -8px -6px 0;transform:scale(.72)}
.evHead .thing{flex:none}.evText .bossRule{display:block;margin:0 0 6px;color:#33454c}#v3bag .bt:last-child b{left:auto;right:0;transform:none}.evBtn .evNum.x{font-size:14px;padding:2px 8px;border-radius:999px;background:var(--c);color:#fff}.evSub .pays{font-weight:800;color:#1d7a49}.evPrimary .evSub .pays{color:#ffd75e}.evSub .costs{font-weight:800;color:#b3402c}.evPrimary .evSub .costs{color:#ffb59a}
.dots .bossDot{color:#cf4a34;font-size:.95em}.bagRow{display:flex;flex-wrap:wrap;gap:8px 12px;justify-content:center;margin:10px 0 2px}.bagRow>span{display:flex;align-items:center;gap:5px;font-size:13.5px;font-weight:800;color:#15262b}
.newThing{display:flex;align-items:center;gap:10px;text-align:left;margin:8px 0 0;padding:8px 10px;border-radius:14px;background:#fff4d6}.newThing b{display:block;font-size:14px;color:#15262b}.newThing small{font-size:12.5px;color:#4b5a61}.newThing i{font-style:normal;display:block;font-size:10.5px;font-weight:850;letter-spacing:1.1px;color:#7a5200}
.people{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:6px;margin:8px 0 2px;align-items:start}.ppl{border:1.5px solid #cfc7b2;border-radius:14px;background:#fffef8;color:#15262b;overflow:hidden}.ppl summary{display:flex;align-items:center;gap:10px;min-height:52px;padding:5px 12px 5px 7px;cursor:pointer;list-style:none;box-sizing:border-box}.ppl summary::-webkit-details-marker{display:none}.ppl img,.ppl summary>i{width:40px;height:40px;border-radius:50%;flex:none;background:#efe6cf}.ppl summary>i{display:grid;place-items:center;font:800 18px/1 system-ui;border:2px dashed #b9b19c;background:none;color:#6b6450;box-sizing:border-box}.ppl summary span{flex:1;min-width:0;display:grid}.ppl summary b{font-size:15px}.ppl small{font-size:12.5px;color:#4c5a5f}.ppl em{font-style:normal;letter-spacing:2px;color:#1d7a49}.ppl p{margin:0;padding:0 12px 10px;font-size:14px;line-height:1.4}.veil .card .ppl :is(p,b,summary){color:#15262b!important}.veil .card .ppl small{color:#4c5a5f!important}.stillTo{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 8px}.stillTo span{padding:5px 10px;border-radius:999px;border:1.5px dashed currentColor;font-size:13px;line-height:1.3}
.keep .mutHead{display:flex;justify-content:center;gap:8px}#keepBox{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:6px}#keepBox button{display:flex;align-items:center;gap:8px;min-height:48px;padding:5px 9px;border-radius:12px;border:2px solid #cfc7b2;background:#fffef8;color:#15262b;font:inherit;text-align:left;cursor:pointer;opacity:.62}#keepBox button[aria-pressed=true]{opacity:1;border-color:#1d7a49;box-shadow:0 0 0 2px #1d7a49}#keepBox span{display:grid}#keepBox b{font-size:13.5px}#keepBox small{font-size:12.5px;color:#1d7a49;font-weight:800}
.bagAll{display:flex;flex-wrap:wrap;gap:7px;margin:8px 0 2px}.bagAll .shut{width:34px;height:34px;border-radius:50%;border:2px dashed #b9b19c;box-sizing:border-box}
/* the hour of the run, laid on the picture: early gold, a plain noon, long light, dusk */
#v3.h-easy #v3dark,#v3.h-hard #v3dark,#v3.h-evening #v3dark{display:block;position:absolute;inset:0;pointer-events:none;mix-blend-mode:multiply}
#v3.h-easy #v3dark{background:linear-gradient(180deg,#ffe3b8,#fff6e6 45%,#fff)}
#v3.h-hard #v3dark{background:linear-gradient(200deg,#ffd9a0,#ffeccf 50%,#ffe6cf)}
#v3.h-evening #v3dark{background:linear-gradient(180deg,#ffd4b8,#ffdfd6 42%,#e6def5)}#v3.kit:has(#v3board.on) #v3dark{display:none!important}
@property --p{syntax:'<number>';inherits:false;initial-value:0}
#v3{position:fixed;inset:0;overflow:hidden;overflow:clip;background:#f4f1e8;color:#15262b;font-family:Inter,system-ui,-apple-system,'Segoe UI',sans-serif;-webkit-user-select:none;user-select:none;touch-action:manipulation}
#v3[hidden]{display:none}
.cam{position:absolute;left:0;top:0;width:0;height:0;transform-origin:0 0;transition:transform .42s cubic-bezier(.3,.75,.25,1),opacity .45s ease}
.cam.still{transition:opacity .45s ease}.cam.ghost{pointer-events:none}.cam.gone{opacity:0}
#v3 .frame{position:absolute;left:0;top:0;overflow:hidden}
#v3 .frame.push{animation:v3push 2.4s ease-out both}
@keyframes v3push{from{transform:scale(1)}to{transform:scale(1.035)}}
/* (v3.28) a moment is one flat picture, and after its push it stood still: it now keeps drifting in on the
   courier's face (the frame's transform-origin), slowly, and back — the picture never freezes */
#v3 .cam.moment .frame.push{animation:v3push 2.4s ease-out both,v3breathe 17s ease-in-out 2.4s infinite alternate}
@keyframes v3breathe{from{transform:scale(1.035)}to{transform:scale(1.075)}}
#v3 .L{position:absolute;inset:0;background-size:100% 100%;background-repeat:no-repeat}
#v3 .L.tile{background-size:auto 100%;background-repeat:repeat-x;animation:v3scroll 11s linear infinite}
@keyframes v3scroll{from{background-position:0 0}to{background-position:calc(var(--tw,1000px) * -1) 0}}
#v3 .L.drift{background-size:auto 100%;background-repeat:repeat-x;animation:v3drift 9s ease-in-out infinite alternate}
@keyframes v3drift{from{background-position:0 0}to{background-position:-28px 0}}
#v3 .sway{animation:v3sway 1.6s ease-in-out infinite}
#v3 .sway.lag{animation-delay:-.08s}
#v3 .cam.night-car .sway{animation-duration:1.1s}
#v3 .bob{animation:v3sway 1.6s ease-in-out infinite,v3bob .8s ease-in-out infinite}
@keyframes v3sway{0%,100%{transform:translateY(-1.4px)}50%{transform:translateY(1.4px)}}
@keyframes v3bob{0%,100%{margin-top:0}50%{margin-top:.8px}}
#v3 .shift{animation:v3shift 4s ease-in-out infinite alternate}
@keyframes v3shift{from{transform:translateX(0)}to{transform:translateX(2px)}}
#v3 .idle{animation:v3idle 2.4s ease-in-out infinite alternate}
@keyframes v3idle{from{transform:translateY(0)}to{transform:translateY(1.5px)}}
#v3 .L.wheel{animation:v3turn 48s linear infinite}
@keyframes v3turn{to{transform:rotate(360deg)}}
#v3 .L.ferry{animation:v3ferry 3.4s ease-in-out infinite alternate}
@keyframes v3ferry{from{transform:translateY(0) rotate(0)}to{transform:translateY(2.5px) rotate(.25deg)}}
/* the street (v4.1, street.js): the owner's tram picture in layers */
#v3 .L.sky{background:linear-gradient(#5b9ccd,#6fabd6 34%,#9cc6df 60%)}#v3 .L.sky.rain{background:#bfcbd3}#v3 .L.sky.snow{background:linear-gradient(#b7c6d2,#d3dde4 45%)}#v3 .L.sky.fog{background:#cfd8dc}
/* the night's street (v4.3) */
#v3 .L.sky.dark{background:linear-gradient(#070c20,#101b40 26%,#22346a 52%)}#v3 .L.sky.dark.fog{background:linear-gradient(#0d1428,#243252 45%,#3a4a6b 60%)}
#v3 .L.stars{bottom:60%;background:radial-gradient(circle at 24% 30%,#fff 0 .8px,transparent 1.4px),radial-gradient(circle at 62% 18%,#dfe8ff 0 1px,transparent 1.6px),radial-gradient(circle at 80% 62%,#fff 0 .7px,transparent 1.3px),radial-gradient(circle at 44% 70%,#fff 0 .6px,transparent 1.2px);background-size:19% 37%,31% 53%,23% 41%,13% 29%;opacity:.7}
#v3 .L.moon{border-radius:50%;background:radial-gradient(circle at 38% 40%,#fffbe8 0 30%,#f3e6bd 62%,#dfcd98);box-shadow:0 0 34px 10px rgba(255,240,196,.35),0 0 110px 50px rgba(190,205,255,.16)}
#v3.night .L.wall{opacity:.3}#v3.night .L.actor{filter:brightness(.74) saturate(.82) sepia(.18) drop-shadow(0 0 1px rgba(255,196,120,.55))}
#v3 .L.neon{overflow:visible;animation:v3neon 9s steps(1) infinite}#v3 .L.neon text{font:800 31px Inter,system-ui,sans-serif;fill:none;stroke:#ffd9e6;stroke-width:1.7;filter:drop-shadow(0 0 1.5px #ff4f8b) drop-shadow(0 0 5px #ff2f77) drop-shadow(0 0 12px #ff2f77)}
@keyframes v3neon{0%,61%,63.5%,66%{opacity:1}62%,64.5%{opacity:.25}65%{opacity:.8}}
#v3 .L.tv{background:#a9ccff;mix-blend-mode:screen;opacity:0;animation:v3tv 5.2s steps(1) infinite}@keyframes v3tv{0%{opacity:.1}9%{opacity:.4}17%{opacity:.05}31%{opacity:.3}38%{opacity:.5}52%{opacity:.12}70%{opacity:.36}83%{opacity:0}}
/* (v4.5) the zombies: they sway about their feet, each in its own time, and come in from the dark */
#v3 .L.zombie{transform-origin:41% 96%;animation:v3zin .9s ease-out both,v3zsway 4.6s ease-in-out infinite alternate}#v3 .L.zombie.left{scale:-1 1;transform-origin:41% 96%}#v3 .L.zombie.z1{animation-duration:1.2s,5.4s}#v3 .L.zombie.z2{animation-duration:.8s,3.9s}#v3 .L.zombie.z3{animation-duration:1.4s,6.2s}#v3 .L.zombie.z4{animation-duration:1.1s,4.9s}#v3 .L.zombie.z5{animation-duration:1.5s,5.8s}
@keyframes v3zin{from{opacity:0;translate:-30% 0}}@keyframes v3zsway{from{transform:rotate(-1.4deg)}to{transform:rotate(3.2deg) skewX(-2deg)}}
#v3 .L.watcher{opacity:0;animation:v3watch 27s ease-in-out infinite}#v3 .L.watcher path{fill:#33230f}@keyframes v3watch{0%,46%{opacity:0;transform:translateX(26%)}50%,71%{opacity:.92;transform:none}75%,100%{opacity:0;transform:translateX(-22%)}}
#v3 .L.clouds{height:25%;bottom:auto;left:0;right:0;animation:v3cloud 46s ease-in-out infinite alternate}
@keyframes v3cloud{from{transform:translateX(-2.2%)}to{transform:translateX(3.4%)}}
#v3 .L.wall{mix-blend-mode:color;-webkit-mask-size:100% 100%;mask-size:100% 100%}
#v3 .L.courier{transform-origin:40% 92%;animation:v3breath 2.6s ease-in-out infinite alternate}
@keyframes v3breath{from{transform:none}to{transform:scale(1.006,1.016)}}
#v3 .L.dusk{background:linear-gradient(#0b1530,#1b2a4d 60%,rgba(27,42,77,0) 92%);opacity:.86}
#v3 .cam.night-stop .L:not(.dusk):not(.glow){filter:brightness(.5) saturate(.72)}
#v3 .L.tram.glow{filter:drop-shadow(0 0 14px rgba(255,196,110,.75)) brightness(1.08)}
#v3 .L.tram{will-change:transform}
#v3 .L.tram[hidden]{display:none}
#v3 .chip{position:absolute;transform:translate(-50%,-50%);display:grid;place-items:center;border-radius:6px;color:#fff;font:900 clamp(9px,1.6vmin,16px)/1 Inter,system-ui,sans-serif;letter-spacing:.5px}
#v3 .chip.halted{background:transparent;color:#ffd2c2;animation:v3pulse 2s ease-out infinite}
@keyframes v3pulse{from{box-shadow:0 0 0 0 rgba(226,104,60,.8)}to{box-shadow:0 0 0 1.4em rgba(226,104,60,0)}}
#v3 .plate{align-self:flex-start;display:flex;flex-direction:column;align-items:flex-start;gap:5px;padding:7px 10px 8px;border-radius:10px;background:#15262b;color:#e6edf0;box-shadow:0 3px 10px rgba(21,38,43,.25);pointer-events:none;animation:v3here .35s cubic-bezier(.2,.8,.3,1.1) both}
@keyframes v3here{from{opacity:0;transform:translateX(-14px)}to{opacity:1;transform:none}}
#v3 .plate[hidden]{display:none}
#v3 .plate b{font:800 12.5px/1 Inter,system-ui,sans-serif;letter-spacing:1.2px;white-space:nowrap}
#v3 .plate .lines{display:flex;gap:3px}
#v3 .plate .lines i{font-style:normal;display:grid;place-items:center;min-width:18px;height:15px;padding:0 3px;border-radius:4px;font:800 10px/1 Inter,system-ui,sans-serif;color:#fff;box-shadow:0 0 0 1.5px #fff}
#v3 .plate.key{box-shadow:0 0 0 2px #ffcc00,0 3px 10px rgba(21,38,43,.25)}
#v3wx{position:absolute;inset:0;pointer-events:none;z-index:2;opacity:0;transition:opacity .4s}
#v3wx.on{opacity:1}
#v3wx.snow{background-image:radial-gradient(circle at 30% 20%,#fff 0 1.3px,transparent 2px),radial-gradient(circle at 70% 60%,rgba(255,255,255,.8) 0 1px,transparent 1.7px),radial-gradient(circle at 20% 80%,rgba(255,255,255,.9) 0 1.7px,transparent 2.5px),radial-gradient(circle at 60% 35%,#fff 0 2.4px,transparent 3.4px),radial-gradient(circle at 85% 75%,rgba(255,255,255,.75) 0 3.2px,transparent 4.6px);background-size:73px 109px,61px 83px,131px 97px,173px 211px,263px 307px;animation:v3snow 9s linear infinite;filter:drop-shadow(0 0 1px rgba(120,145,160,.6))}
@keyframes v3snow{from{background-position:0 0,0 0,0 0,0 0,0 0}to{background-position:-73px 327px,-61px 249px,-131px 388px,-173px 633px,-263px 921px}}
#v3wx.rain{background-image:repeating-linear-gradient(105deg,transparent 0 22px,rgba(120,160,190,.38) 22px 23.5px,transparent 23.5px 47px);background-size:100% 140px;animation:v3rain .45s linear infinite}
@keyframes v3rain{from{background-position:0 0}to{background-position:-36px 140px}}
#v3wx.fog{background:linear-gradient(180deg,rgba(236,240,242,.0),rgba(236,240,242,.55) 45%,rgba(236,240,242,.15)),radial-gradient(60% 30% at 30% 55%,rgba(255,255,255,.45),transparent),radial-gradient(50% 25% at 70% 40%,rgba(255,255,255,.35),transparent);background-size:100% 100%,200% 100%,200% 100%;animation:v3fog 14s ease-in-out infinite alternate}
/* (v6.14) over a painting the fog thickens toward the far end and leaves the people clear */
#v3:not(.night):has([data-moment^="at-"]) #v3wx.fog{background:linear-gradient(180deg,rgba(236,240,242,.5),rgba(236,240,242,.42) 26%,rgba(236,240,242,.08) 52%,transparent),radial-gradient(60% 9% at 30% 36%,rgba(255,255,255,.5),transparent),radial-gradient(50% 8% at 74% 27%,rgba(255,255,255,.42),transparent);background-size:100% 100%,200% 100%,200% 100%}
@keyframes v3fog{from{background-position:0 0,0 0,0 0}to{background-position:0 0,-60% 0,40% 0}}
#v3.night #v3wx.fog{background:linear-gradient(180deg,rgba(60,76,112,.1),rgba(84,100,138,.42) 30%,rgba(84,100,138,.08) 62%,transparent),radial-gradient(60% 24% at 30% 44%,rgba(130,146,182,.34),transparent);background-size:100% 100%,200% 100%}
#v3.night:has([data-moment^="at-night-"]) #v3wx.fog{background:linear-gradient(180deg,rgba(96,114,156,.05),rgba(96,114,156,.2) 26%,rgba(96,114,156,.06) 52%,transparent),radial-gradient(56% 13% at 28% 50%,rgba(150,166,204,.3),transparent),radial-gradient(48% 10% at 74% 36%,rgba(150,166,204,.24),transparent);background-size:100% 100%,200% 100%,200% 100%}
#v3board{position:absolute;inset:0;width:100%;height:100%;opacity:0;pointer-events:none}
#v3board.on{opacity:1;pointer-events:auto;animation:v3in .24s ease-out}#v3board.grown.on{animation:none}#v3board.closing{opacity:1}
#v3board.dive{animation:v3dive .42s cubic-bezier(.45,0,.7,.6) both}
@keyframes v3in{from{opacity:0}to{opacity:1}}@keyframes v3dive{from{opacity:1;transform:none}to{opacity:0;transform:scale(1.7)}}
#v3 .L.actor{animation:v3actor .45s cubic-bezier(.2,.7,.2,1) both}
#v3 .L.actor.out{opacity:0;transition:opacity .25s}
@keyframes v3actor{from{opacity:0;transform:translateY(1.2%)}to{opacity:1;transform:none}}
#v3top{position:absolute;left:0;right:0;top:calc(env(safe-area-inset-top) + 10px);display:flex;flex-direction:column;align-items:center;gap:6px;pointer-events:none;z-index:3}
#v3top .v3pill{transform-origin:50% 50%}   /* fitTop() places it between the HUB button and ♪ */
#v3sound{position:absolute;top:calc(env(safe-area-inset-top) + 8px);right:calc(env(safe-area-inset-right) + 8px);z-index:5;width:44px;height:44px;border-radius:50%;border:0;background:#fff;color:#233d4d;font:700 19px/44px system-ui,sans-serif;box-shadow:0 0 0 1px rgba(21,38,43,.12),0 2px 6px rgba(21,38,43,.14);cursor:pointer;padding:0}
#v3sound.off{color:rgba(35,61,77,.38);text-decoration:line-through}
#v3.night #v3sound{background:#161e24;color:#f6f9fc;box-shadow:0 0 0 1px #2a363e}#v3.night #v3sound.off{color:rgba(246,249,252,.38)}
.v3pill{display:inline-flex;align-items:center;gap:9px;padding:3px 3px 3px 12px;height:40px;border-radius:999px;background:#fff;box-shadow:0 0 0 1px rgba(21,38,43,.12),0 2px 6px rgba(21,38,43,.14)}
.v3pill .clk{font-size:18px;font-weight:800;font-variant-numeric:tabular-nums;line-height:1}
.v3pill .wxg{font-size:14px;line-height:1;opacity:.75}
.v3pill .dots{font-size:14px;letter-spacing:2px;color:#233d4d;line-height:1}
.v3pill .dots .dotN{font-size:12px;letter-spacing:0;margin-right:4px;font-weight:800}
.evPad{display:inline-grid;place-items:center;min-width:22px;height:22px;margin-right:8px;border-radius:50%;border:2px solid currentColor;color:inherit;font:800 12px/1 system-ui,sans-serif;flex:none;box-sizing:border-box}
.evPad:empty{visibility:hidden}.padLit{outline:3px solid #ffcc00!important;outline-offset:3px}
.v3pill .dots i{font-style:normal;color:#e2683c}
.v3pill .dots .pop{display:inline-block;animation:v3pop .5s ease-out}
@keyframes v3pop{0%{transform:scale(1)}35%{transform:scale(1.8)}100%{transform:scale(1)}}
.v3pill .eur{font-size:15px;font-weight:800;color:#3f7a45;font-variant-numeric:tabular-nums;line-height:1;min-width:2.6em;text-align:right}
.v3pill .eur.up{animation:v3pop .5s ease-out}
.v3ring{position:relative;display:inline-grid;place-items:center;width:34px;height:34px;border-radius:50%;background:conic-gradient(var(--ring,#233d4d) calc(var(--p) * 1%),#e2e6e1 0);transition:--p .9s ease-out}
.v3ring::after{content:'';position:absolute;inset:4px;border-radius:50%;background:#fff}
.v3ring .pcl{position:relative;z-index:1}
.v3strip{display:flex;align-items:center;gap:7px;max-width:min(94vw,470px);min-height:30px;padding:4px 13px;border-radius:999px;background:rgba(255,253,247,.95);box-shadow:0 0 0 1px rgba(21,38,43,.10);font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden}
.v3strip[hidden]{display:none}
.v3strip b{font-weight:800;letter-spacing:1px;overflow:hidden;text-overflow:ellipsis;min-width:0}
/* the parcel's name gives way first (its picture stays), then the address; the clock never */
.v3strip>*{flex:none}.v3strip b{flex:0 1 auto}.v3strip .what{flex:0 1000 auto;min-width:0;overflow:hidden;text-overflow:ellipsis}
@media (max-width:360px){.v3strip{gap:5px;padding:4px 10px;font-size:12px}.v3strip b{letter-spacing:.2px}.v3strip .what{display:none}}
.v3strip .fee{color:#3f7a45;font-weight:800;font-variant-numeric:tabular-nums}
.v3strip .mult{color:#3f7a45;font-weight:800}.v3strip .mult.down{color:#b34a36}
.v3strip .left{color:#69777a;font-variant-numeric:tabular-nums}
.v3strip .left.late{color:#b34a36}
/* the errand you said yes to (v4.0): its own chip under the strip, the map pin's diamond and colour */
#v3left{position:absolute;left:12px;top:calc(env(safe-area-inset-top) + 98px);z-index:3;display:flex;flex-direction:column;gap:8px;max-width:calc(100vw - min(34vw,164px) - 36px);pointer-events:none}
#v3side.cold{background:#22455f;gap:4px}#v3side.cold.near{background:#b3402c}#v3side.cold i{width:9px;height:15px;border-radius:3px;background:rgba(255,255,255,.28)}#v3side.cold i.on{background:#fff}#v3eur.owe{color:#b34a36}
#v3side{align-self:flex-start;max-width:100%;display:flex;align-items:center;gap:6px;min-height:28px;padding:4px 11px;border-radius:999px;background:#6b3fa0;color:#fff;font-size:12.5px;font-weight:800;box-shadow:0 0 0 2px #fff,0 3px 10px rgba(21,38,43,.22);white-space:nowrap}
#v3side[hidden]{display:none}#v3side b{overflow:hidden;text-overflow:ellipsis;letter-spacing:.6px}#v3side span{flex:none}
#v3mini.left~#v3left{left:auto;right:12px;align-items:flex-end}#v3mini.left~#v3left>*{align-self:flex-end}#v3side.up{animation:v3bump .5s cubic-bezier(.2,.9,.3,1.35) 2}
@media (orientation:landscape){#v3left,#v3mini.left~#v3left{top:auto;bottom:16px;left:12px;right:auto;max-width:calc(50vw - 40px);align-items:flex-start}}
.v3pill .dots .x{font-style:normal;color:#c2442a;font-weight:900}#v3.night .v3pill .dots .x{color:#ffb59a}
.v3rev .open{margin-top:8px;font-size:12.5px;font-weight:900;letter-spacing:.8px;color:#6b3fa0}.v3rev .strike{margin-top:8px;font-size:12.5px;font-weight:900;letter-spacing:.8px;color:#a13d1d}
.eventCard[data-word] .evLine{animation:v3bump .45s cubic-bezier(.2,.9,.3,1.35) both}
/* the shift as a line (v4.0) */
.lineBox{display:block;width:100%;padding:0;margin:10px 0 9px;border:0;border-radius:12px;overflow:hidden;background:none;cursor:pointer;box-shadow:0 0 0 2px var(--navy,#233d4d)}.lineBox canvas{display:block;width:100%;aspect-ratio:16/10}
.lineBtns{display:flex;gap:8px}.lineBtns .btn{flex:1;min-height:44px;padding:0 8px;font-size:12px}.lineBtns [hidden]{display:none}
#linePic{z-index:60;padding:14px;background:rgba(15,24,29,.86)}#linePic img{display:block;max-width:100%;max-height:calc(100dvh - 90px);margin:0 auto;border-radius:12px}#linePic .btn{display:block;margin:10px auto 0;min-width:180px;min-height:44px}
.evStk .c+.c::before{content:' · ';opacity:.7;white-space:pre}.evStk b.c{font-weight:800;color:#a13d1d}.evPrimary .evStk b.c{color:#ffb59a}
.call{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:2px 10px;align-items:baseline;margin:8px 0 0!important;padding:7px 11px;border-radius:11px;background:#e6f4e4;color:#15262b;text-align:left;font-size:13.5px;line-height:1.25}.call small{font-size:10px!important;font-weight:800;letter-spacing:.8px;color:inherit!important}.call span{font-weight:700}.call i{font-style:normal}.call b{color:#17622f;white-space:nowrap}.call.down{background:#fbe5dd}.call.down b{color:#a02c17}.call+.call{margin-top:5px!important}#end.late .call{background:#16302a;color:#fbf1dc!important}#end.late .call.down{background:#3a1f1c}#end.late .call.up b{color:#a5ecc0!important}#end.late .call.down b{color:#ffb59a!important}
/* (v6.15) the way on is always on the screen, however much there is to read above it */
#end.run :is(#nextRun,#again.prime){position:sticky;bottom:0;z-index:2;box-shadow:0 0 0 6px #fffdf7,0 18px 0 8px #fffdf7,0 -12px 14px 2px #fffdf7}#end.veil.late :is(#nextRun,#again.prime){box-shadow:0 0 0 6px #0f1118,0 18px 0 8px #0f1118,0 -12px 14px 2px #0f1118}
.metBox{margin:10px 0 0;font-size:12.5px;line-height:1.5;color:#40525a}.metBox b{color:#6b3fa0}
#v3.night .v3pill,#v3.night .v3strip{background:#161e24;color:#f6f9fc;box-shadow:0 0 0 1px #2a363e}
#v3.night .v3pill .dots{color:#f6f9fc}#v3.night .v3pill .eur,#v3.night .v3strip .fee{color:#7ad3b0}
#v3.night .v3ring{background:conic-gradient(var(--ring,#7ad3b0) calc(var(--p) * 1%),#2a363e 0)}
#v3.night .v3ring::after{background:#161e24}
#v3mini{position:absolute;right:12px;top:calc(env(safe-area-inset-top) + 98px);width:min(34vw,164px);aspect-ratio:1;padding:0;border:0;border-radius:18px;overflow:hidden;background:#f4f1e8;box-shadow:0 0 0 3px #fff,0 4px 14px rgba(21,38,43,.25);cursor:pointer;z-index:3;transition:opacity .2s}
#v3mini canvas{display:block;width:100%;height:100%}
#v3mini[hidden]{display:none}
#v3mini.left{right:auto;left:12px}   /* v3.22: the inset steps aside when Toko's face would be under it */
#v3mini .tag{position:absolute;left:8px;bottom:6px;font:800 10px/1 ui-monospace,Menlo,monospace;letter-spacing:1.5px;color:#15262b;background:rgba(255,255,255,.85);padding:3px 5px;border-radius:5px}
#v3panel,.sheetGone{position:absolute;left:0;right:0;bottom:0;box-sizing:border-box;overflow:hidden;padding:15px max(14px,calc(50vw - 260px)) calc(env(safe-area-inset-bottom) + 14px);border-radius:22px 22px 0 0;background:#fffdf7;box-shadow:0 -4px 22px rgba(21,38,43,.2);z-index:4}
#v3panel:empty{display:none}#v3panel.away{transform:translateY(105%);visibility:hidden;transition:transform .3s ease-in,visibility 0s .2s}
.sheetGone{pointer-events:none;animation:v3sheet .42s cubic-bezier(.3,.75,.25,1) both}@keyframes v3sheet{to{transform:translateY(103%)}}
#v3panel:has(.v3sign),.sheetGone:has(.v3sign){background:#101418}
@media (orientation:landscape){#v3{--side:min(400px,46vw)}#v3panel,.sheetGone{left:auto;top:0;width:var(--side);height:auto!important;padding:56px 16px 14px;border-radius:20px 0 0 20px;display:flex;flex-direction:column;justify-content:safe center;overflow-y:auto;box-shadow:-4px 0 22px rgba(21,38,43,.2)}#v3panel:empty{display:none}#v3panel.away{transform:translateX(105%)}.sheetGone{animation-name:v3sheetX}@keyframes v3sheetX{to{transform:translateX(103%)}}
#v3top{right:var(--side)}#v3mini{top:calc(env(safe-area-inset-top) + 80px);right:auto;left:12px;width:min(19vw,36vh,150px)}
/* (v4.2) sideways it lives on the left already: out of the face's way is down, or across where the stop's name is */
#v3mini.left{top:auto;bottom:14px}#v3:has(#v3here:not([hidden])) #v3mini.left{top:calc(env(safe-area-inset-top) + 80px);bottom:auto;left:auto;right:calc(var(--side) + 12px)}}
:is(#v3panel,.sheetGone) .eventCard{margin:0;padding:0;border:0;background:none;box-shadow:none}
:is(#v3panel,.sheetGone) .evHead{align-items:center}:is(#v3panel,.sheetGone) .evLine{font-size:16px;font-weight:700;line-height:1.28}:is(#v3panel,.sheetGone) .evOpts{gap:7px;margin-top:12px}
#v3panel .evHead>*{animation:v3opt .16s ease-out both}.sheetGone *{animation:none!important}
/* THE APP (v4.2, app.js): what it says is dark, what a person says is light. Its card is the same card */
#v3panel.app,.sheetGone.app{background:#101418}
#v3.night :is(#v3panel,.sheetGone):not(.app):not(:has(.v3sign)){background:#0d0f16;box-shadow:0 -1px 0 #3a2a2c,0 -14px 40px rgba(0,0,0,.72)}
/* (v4.7; owner: "overall darker") the lamp over the courier is the only light there is, and past it the night goes to black */
#v3dark{position:absolute;inset:0;z-index:1;pointer-events:none;display:none}#v3.night #v3dark{display:block;background:radial-gradient(70% 40% at 34% 46%,rgba(4,5,10,0) 24%,rgba(4,5,10,.58) 74%,rgba(4,5,10,.84)),linear-gradient(rgba(4,5,10,.62),rgba(4,5,10,.12) 34%,rgba(4,5,10,.1) 60%,rgba(4,5,10,.72))}@media (orientation:landscape){#v3.night #v3dark{background:radial-gradient(46% 66% at 34% 58%,rgba(4,5,10,0) 24%,rgba(4,5,10,.58) 78%,rgba(4,5,10,.82))}}
#v3.night:has([data-moment^="at-night-"]) #v3dark{background:linear-gradient(rgba(4,5,10,.42),rgba(4,5,10,0) 16%)}
#v3.kit:has([data-moment^="at-snow-"]) #v3dark{background:linear-gradient(200deg,#fff3e2,#fff 60%)}
#v3.night :is(#v3panel,.sheetGone):not(.app) :is(.evLine,.v3stamp,.v3stamp .big){color:#fbf1dc}#v3.night :is(#v3panel,.sheetGone):not(.app) .evAt{color:#ffc873}
#v3.night :is(#v3panel,.sheetGone):not(.app) .v3rev :is(.say,.their){color:#fbf1dc}#v3.night :is(#v3panel,.sheetGone):not(.app) .v3rev .tag{color:#ffc873}#v3.night :is(#v3panel,.sheetGone):not(.app) .v3rev .open{color:#cdb3ff}#v3.night :is(#v3panel,.sheetGone):not(.app) .v3rev .strike{color:#ffb59a}#v3.night :is(#v3panel,.sheetGone):not(.app) .evPrimary{background:#e39a45;color:#14100c;border-color:#e39a45}#v3.night :is(#v3panel,.sheetGone):not(.app) .evGhost{background:#1a1d28;color:#f3e9d6;border-color:#3c4152}#v3.night :is(#v3panel,.sheetGone):not(.app) :is(.evSpecial,.evVery){background:#251b13;color:#ffdca4;border-color:#a3682a!important;box-shadow:none}#v3.night :is(#v3panel,.sheetGone):not(.app) .evVery{border-color:#3f97ad!important}#v3.night :is(#v3panel,.sheetGone):not(.app) :is(.evSpecial,.evVery) :is(.evSub,.evNum){color:#dcc6a2}#v3.night :is(#v3panel,.sheetGone):not(.app) :is(.evSpecial,.evVery) :is(.evNum.up,.evSub em.usually){color:#9fe0b4}#v3.night :is(#v3panel,.sheetGone):not(.app) :is(.evSpecial,.evVery) :is(.evNum.no,.evSub b,.evSub em.long){color:#ffb59a}#v3.night :is(#v3panel,.sheetGone):not(.app) .evVery .evStar{color:#6fd0e6}
#v3.night :is(#v3panel,.sheetGone):not(.app) .evPrimary :is(.evSub,.evNum.up,.evSub em.usually,.evSub em.maybe){color:#2c2a22}#v3.night :is(#v3panel,.sheetGone):not(.app) .evPrimary :is(.evNum.no,.evSub b,.evSub em.long){color:#6d1804}
#v3.night :is(#v3panel,.sheetGone):not(.app) .evGhost .evSub{color:#c3cce4}#v3.night :is(#v3panel,.sheetGone):not(.app) .evGhost :is(.evNum.up,.evSub em.usually){color:#9fe0b4}#v3.night :is(#v3panel,.sheetGone):not(.app) .evGhost :is(.evNum.no,.evSub b,.evSub em.long){color:#ffb59a}#v3.night :is(#v3panel,.sheetGone):not(.app) .evGhost .evSub em.maybe{color:#ffd75e}
.app .evLine{color:#fff}.app .evAt{color:#c8ff3e}.wxDay{display:block;font-size:12.5px;font-weight:750;line-height:1.35;margin-top:3px;animation:v3day .5s ease-out .3s both}.vieHello{flex-wrap:wrap}.vieHello .wxDay{flex-basis:100%;color:#c8ff3e}
.vie{flex:none;display:grid;place-items:center;width:44px;height:44px;border-radius:13px;background:#c8ff3e;color:#101418;font:900 25px/1 Inter,system-ui,-apple-system,'Segoe UI',sans-serif;font-style:normal}
.vieBox{flex:none;display:flex;flex-direction:column;align-items:center;gap:5px;width:52px}
.vieStar{padding:3px 0;width:52px;text-align:center;border-radius:999px;background:#1d242a;color:#c8ff3e;font-size:13px;font-weight:850;line-height:1;font-variant-numeric:tabular-nums;white-space:nowrap}
.vieStar.up{animation:vieUp .6s ease-out .25s both}.vieStar.down{animation:vieDown .6s ease-out .25s both}
@keyframes vieUp{40%{transform:scale(1.22);background:#c8ff3e;color:#101418}}@keyframes vieDown{40%{transform:scale(1.22);background:#e2683c;color:#101418}}
.evText{flex:1;min-width:0}.evText .evLine{display:block}.evNote{margin:3px 0 0;font-size:13.5px;font-weight:500;line-height:1.3;color:#b9c4cb}
.app .evPrimary{background:#c8ff3e;color:#101418;border-color:#c8ff3e}.app .evGhost{background:#1d242a;color:#fff;border-color:#39434b}
.app .evPrimary .evSub{color:#2c3a10}.app .evPrimary .evNum.up{color:#101418}.app .evPrimary .evNum.no,.app .evPrimary .evSub b,.app .evPrimary .evSub em.long{color:#8a230b}.app .evPrimary .evSub em.usually,.app .evPrimary .evSub em.maybe{color:#101418}
.app .evGhost .evSub{color:#b9c4cb}.app .evGhost .evNum.up{color:#c8ff3e}.app .evGhost .evNum.no,.app .evGhost .evSub b,.app .evGhost .evSub em.long{color:#ffb59a}.app .evGhost .evSub em.usually{color:#c8ff3e}.app .evGhost .evSub em.maybe{color:#ffd75e}
#v3panel.app .v3rev .say{color:#fff}#v3panel.app .v3rev .tag{color:#c8ff3e}
/* a rule, said once: the app's strip over somebody else's card */
.vieTip{display:flex;align-items:center;gap:9px;margin:0 0 11px;padding:8px 11px;border-radius:13px;background:#101418;color:#fff;font:600 13.5px/1.3 Inter,system-ui,-apple-system,'Segoe UI',sans-serif;animation:v3opt .3s ease-out .35s both}
.vieTip .vie{width:26px;height:26px;border-radius:8px;font-size:15px}
/* its review of a drop: the stars land one at a time */
.app .v3stamp{border-color:#39434b;color:#fff}.app .v3stamp .big{color:#fff}.app .v3stamp .pts{color:#c8ff3e;font-size:19px}.app .v3stamp .inside{color:#dfe6ea;font-size:14.5px}.app .v3stamp .xtra{color:#b9c4cb}.app .v3stamp .xtra.note{color:#e8d9a8}
.app .v3stamp .xtra.strike,.app .v3stamp.late .big{color:#ffb59a}.app .v3stamp.pickup .big{color:#c8ff3e}
.vieStars{display:inline-flex;gap:3px;font-size:25px;line-height:1;color:#ffd23f}.vieStars i{font-style:normal;animation:v3star .38s cubic-bezier(.2,.9,.3,1.5) both}.vieStars i:nth-child(2){animation-delay:.1s}.vieStars i:nth-child(3){animation-delay:.2s}.vieStars i:nth-child(4){animation-delay:.3s}.vieStars i:nth-child(5){animation-delay:.4s}.vieStars .off{color:#46525b}
.v3rev .vieStars{font-size:18px;margin-top:9px;color:#b98308}.v3rev .vieStars .off{color:#d6d8d2}.v3rev .their{margin-top:3px;font-size:13.5px;font-style:italic;color:#4d5a5e}
.vieEnd{display:flex;align-items:center;gap:11px;margin:10px 0;padding:10px 12px;border-radius:15px;background:#101418;color:#fff;text-align:left;font:600 13.5px/1.3 Inter,system-ui,-apple-system,'Segoe UI',sans-serif}
.vieEnd .vie{width:38px;height:38px;border-radius:11px;font-size:21px}.vieEnd b{font-size:22px;font-weight:900;color:#c8ff3e;white-space:nowrap;font-variant-numeric:tabular-nums}.vieEnd span{flex:1}
@media (prefers-reduced-motion:reduce){.vieStar,.vieTip,.vieStars i{animation:none!important}}
#v3panel .leaving{animation:v3leave .18s ease-in both}
@keyframes v3stamp{from{opacity:0;transform:translateY(28px) scale(.98)}to{opacity:1;transform:none}}
/* (v3.28) a card's buttons come in one after another, from above (never past the screen's edge), and the
   day's line (v3.23) is drawn in under its own rule */
:is(#v3panel,.sheetGone) .eventOpt{animation:v3opt .3s cubic-bezier(.2,.8,.3,1.15) both}
:is(#v3panel,.sheetGone) .eventOpt:nth-child(1){animation-delay:.1s}:is(#v3panel,.sheetGone) .eventOpt:nth-child(2){animation-delay:.17s}:is(#v3panel,.sheetGone) .eventOpt:nth-child(3){animation-delay:.24s}
@keyframes v3opt{from{opacity:0;transform:translateY(-7px)}to{opacity:1;transform:none}}
@keyframes v3day{from{opacity:0;background-size:0 2px}to{opacity:1;background-size:100% 2px}}
/* the end card's stars land one at a time */
.runStars .st{display:inline-block;animation:v3star .42s cubic-bezier(.2,.9,.3,1.5) both}
.runStars .st:nth-child(1){animation-delay:.35s}.runStars .st:nth-child(2){animation-delay:.65s}.runStars .st:nth-child(3){animation-delay:.95s}
@keyframes v3star{from{opacity:0;transform:scale(.2) rotate(-40deg)}to{opacity:1;transform:none}}
/* the title's picture drifts behind the card */
#title.veil{animation:v3title 30s ease-in-out infinite alternate}
@keyframes v3title{from{background-position:0 0,47% 26%,0 0}to{background-position:0 0,53% 33%,0 0}}
@media (prefers-reduced-motion:reduce){:is(#v3panel,.sheetGone) .eventOpt,.wxDay,.runStars .st,#title.veil{animation:none!important}}
@keyframes v3leave{to{opacity:0;transform:translateY(16px)}}
.evAt{display:block;font-size:11px;font-weight:800;letter-spacing:1.2px;color:#69777a;margin-bottom:4px}
/* (v4.1; owner: "too much text") a button is one line: what you do, and the one number it comes down to. A
   second, small line only when there is a catch: a risk, a cost, too late */
:is(#v3panel,.sheetGone) .evBtn{display:grid;grid-template-columns:auto minmax(0,1fr) auto;column-gap:10px;row-gap:1px;align-items:center;min-height:50px;padding:7px 16px;border-radius:16px;text-align:left}
.evBtn .evName{grid-column:2;font-size:15px;font-weight:750;line-height:1.2;color:inherit}.evBtn .evPad{grid-row:1/span 2;margin:0}
.evBtn .evNum{grid-column:3;font-size:17px;font-weight:850;line-height:1.15;font-variant-numeric:tabular-nums;white-space:nowrap;color:inherit}
.evNum.up{color:#2f6b3a}.evPrimary .evNum.up{color:#a6e3b0}.evNum.no{color:#a13d1d}.evPrimary .evNum.no{color:#ffb59a}
.evSub{grid-column:2/span 2;font-size:12.5px;font-weight:600;line-height:1.25;color:#52636b}.evPrimary .evSub{color:#cfe0e6}
.evSub .p+.p::before{content:' · ';opacity:.6;white-space:pre}
.evSub em{font-style:normal;font-weight:800}.evSub em.usually{color:#2f6b3a}.evSub em.maybe{color:#7a5a00}.evSub em.long{color:#a13d1d}
.evPrimary .evSub em.usually{color:#a6e3b0}.evPrimary .evSub em.maybe{color:#ffd75e}.evPrimary .evSub em.long{color:#ffb59a}
.evSub b{font-weight:800;color:#a13d1d}.evPrimary .evSub b{color:#ffb59a}
#v3name{position:absolute;z-index:6;left:0;right:0;bottom:calc(env(safe-area-inset-bottom) + 5.5vh);text-align:center;pointer-events:none;color:#fff;animation:v3named .5s cubic-bezier(.2,.8,.3,1)}
#v3name[hidden]{display:none}#v3name b{display:table;margin:0 auto;background:#15262b;padding:7px 18px;font:900 clamp(30px,9vw,54px)/1.05 Inter,system-ui,sans-serif;letter-spacing:-.5px;border-radius:12px}
#v3.landed #v3here{visibility:hidden}@keyframes v3named{from{opacity:0;transform:translateY(16px)}}
/* the stop's plate stands on the card, at the left: the picture's top is the landmark's */
#v3 #v3here{position:absolute;left:12px;align-self:auto;bottom:calc(var(--bagb,var(--card,0px)) + 14px);z-index:3}
.app .evSub :is(.ok,.pays),.app .evGhost .evSub :is(.ok,.pays){color:#a6e3b0}.app .evPrimary .evSub :is(.ok,.pays){color:#1d4a08}.app .evSpecial .evSub :is(.ok,.pays){color:#2f6b3a}.app .evSub .no{color:#ffb59a}.app :is(.evPrimary,.evSpecial) .evSub .no{color:#8a230b}.app .bossRule b{color:#c8ff3e}
#v3.night :is(#v3panel,.sheetGone):not(.app) .evSub :is(.ok,.pays){color:#9fe0b4}#v3.night :is(#v3panel,.sheetGone):not(.app) .evSub .no{color:#ffb59a}#v3.night :is(#v3panel,.sheetGone):not(.app) .evPrimary .evSub :is(.ok,.pays){color:#173d1c}#v3.night :is(#v3panel,.sheetGone):not(.app) .evPrimary .evSub .no{color:#6d1804}
.evBtn .evNum.part{color:#7a5a00;font-size:15px}.evBtn:has(.evClue) .evNum{grid-row:1;align-self:start}
@media (orientation:landscape){#v3:has(#v3bag:not([hidden])) #v3here{bottom:76px}}
@media (orientation:landscape) and (max-height:480px){.evBtn:has(.evClue){min-height:44px!important;padding-block:4px!important}.evClue{font-size:12.5px}.evCard .evNote,.eventCard[data-kind=plan] .evNote{display:none}}
.evStep{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:5px}.evStep b{background:#15262b;color:#fff;border-radius:6px;padding:3px 8px;font-size:11.5px;font-weight:850;letter-spacing:.9px}.evStep i{font-style:normal}
.evClue{grid-column:2/span 2;font-size:14px;font-weight:600;font-style:italic;line-height:1.25}.evSub .ok,.evSub .pays{color:#2f6b3a;font-weight:750}.evPrimary .evSub :is(.ok,.pays){color:#a6e3b0}.evSub .no{color:#a13d1d;font-weight:750}.evPrimary .evSub .no{color:#ffb59a}
.evSub .time{font-weight:750}.evNote.bossRule{display:flex;gap:7px;align-items:center}.bossRule svg{flex:none}
/* PICK A BOX (v6.0) is the app, the whole screen of it: a picture, where to, what it sounds like, how long, how much */
#v3.picking #v3panel{top:0;height:auto!important;border-radius:0;display:flex;flex-direction:column;justify-content:flex-start;overflow-y:auto;padding-top:calc(env(safe-area-inset-top) + 74px)}
#v3.picking #v3panel .evLine{font-size:23px;font-weight:850;line-height:1.15;letter-spacing:-.3px}#v3.picking #v3panel .evNote{font-size:14.5px}#v3.picking #v3panel .vieBox{display:none}#v3.picking #v3top{z-index:6}#v3.picking #v3strip{display:none}#v3.picking #v3sound{z-index:6}#v3.picking :is(#v3mini,#v3here,#v3left){visibility:hidden}
#v3.picking .evBtn{padding:12px 14px}#v3.picking .evBtn:has(.evBox){grid-template-columns:84px minmax(0,1fr) auto;column-gap:14px;row-gap:2px;padding:12px 14px 12px 12px;border-radius:18px;align-content:center;min-height:112px}
.evBox{grid-column:1;grid-row:1/span 3;width:84px;height:84px;align-self:center}.evBox .boxPic{display:block}#v3.picking .evBtn:has(.evBox) .evName{font-size:18px;font-weight:850}#v3.picking .evBtn:has(.evBox) .evNum{font-size:20px}
#v3.picking .evBtn:has(.evBox) :is(.evClue,.evSub){grid-column:2/span 2}#v3.picking .evBtn:has(.evBox) .evSub{font-size:14px;line-height:1.35}#v3.picking .evBtn:has(.evBox) .evPad{grid-column:1;grid-row:1/span 3;align-self:start;justify-self:start;z-index:1;margin:-4px 0 0 -4px}
.evSub .tagN{display:inline-block;padding:0 7px;margin-left:3px;border-radius:999px;border:1px solid currentColor;font-size:12px;font-weight:750;line-height:1.5;white-space:nowrap}
#v3.picking .evBtn.eventOpt{background:#1d242a;color:#fff;border-color:#39434b}#v3.picking .evBtn .evNum.up{color:#c8ff3e}#v3.picking .evBtn .evSub{color:#b9c4cb}#v3.picking .evBtn .evClue{color:#e6ecef}#v3.picking .evBtn .evSub .time{color:#fff}#v3.picking .evBtn .evSub .no{color:#ffb59a}#v3.picking .evBtn .evSub .pays{color:#c8ff3e}#v3.picking .evBtn .evSub .rule{color:#ffd75e}
#v3.picking .evBtn.eventOpt:is(:hover,:focus-visible,:active){border-color:#c8ff3e}
@media (orientation:portrait) and (min-height:760px){#v3.picking .evOpts{gap:12px!important;margin-top:18px!important}#v3.picking .evBtn:has(.evBox){grid-template-columns:104px minmax(0,1fr) auto;min-height:min(20vh,176px)}.evBox,.evBox .boxPic{width:104px;height:104px}#v3.picking .evBtn:has(.evBox) .evName{font-size:19px}#v3.picking .evClue{font-size:15px}}
@media (orientation:landscape){#v3.picking #v3panel{left:0;width:auto;padding:66px max(24px,calc(50vw - 480px)) 14px;justify-content:safe center}#v3.picking #v3top{right:0}#v3.picking .evOpts:has(.evBox){display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}#v3.picking .evBtn:has(.evBox){grid-template-columns:minmax(0,1fr) auto;align-content:start}#v3.picking .evBox{grid-column:1/span 2;grid-row:1;justify-self:center}#v3.picking .evBtn:has(.evBox) .evName{grid-column:1;grid-row:2}#v3.picking .evBtn:has(.evBox) .evNum{grid-column:2;grid-row:2}#v3.picking .evBtn:has(.evBox) :is(.evClue,.evSub){grid-column:1/span 2}#v3.picking .evBtn:has(.evBox) .evPad{grid-row:1}}
@media (orientation:landscape) and (max-height:480px){#v3.picking #v3panel{padding-top:54px}#v3.picking .evBox,#v3.picking .evBox .boxPic{width:60px;height:60px}#v3.picking #v3panel .evLine{font-size:19px}#v3.picking .evBtn:has(.evBox) :is(.evSub){font-size:12.5px}}
@media (orientation:portrait) and (max-height:700px){#v3.picking #v3panel{padding-top:calc(env(safe-area-inset-top) + 62px)}#v3.picking .evBtn:has(.evBox){grid-template-columns:64px minmax(0,1fr) auto;min-height:92px;padding-block:8px}.evBox,.evBox .boxPic{width:64px;height:64px}}
/* a card that would not fit (fitPanel): t1 is the same card set smaller, t2 lets the hint go */
#v3panel:is(.t1,.t2) .evLine{font-size:14.5px;line-height:1.22}#v3panel:is(.t1,.t2) .evOpts{gap:5px;margin-top:8px}#v3panel:is(.t1,.t2) .evBtn{min-height:44px;padding-block:4px}#v3panel:is(.t1,.t2) .evSub{font-size:11.5px;line-height:1.2}#v3panel:is(.t1,.t2) .vieTip{font-size:12px;line-height:1.25;padding:5px 9px;margin-bottom:8px}
#v3panel.t2 .vieTip{display:none}#v3panel.t2 .evLine{font-size:13.5px}#v3panel.t2 .evName{font-size:13.5px}
@media (orientation:landscape){#v3panel:is(.t1,.t2){padding-top:12px}#v3panel:is(.t1,.t2)>section>:first-child,#v3panel.t2 .evHead{margin-right:52px}}
/* the smallest phones: all three boxes on the screen, with room for a wider font than this one */
@media (orientation:portrait) and (max-height:700px) and (max-width:374px){#v3.picking #v3panel{padding-top:calc(env(safe-area-inset-top) + 58px)}#v3.picking #v3panel .evLine{font-size:18px}#v3.picking #v3panel .evNote{display:none}#v3.picking .evOpts{margin-top:8px!important;gap:6px!important}#v3.picking .evBtn:has(.evBox){grid-template-columns:56px minmax(0,1fr) auto;column-gap:10px;row-gap:1px;min-height:96px;padding:8px 12px 8px 9px}.evBox,.evBox .boxPic{width:56px;height:56px}#v3.picking .evBtn:has(.evBox) .evName{font-size:16px}#v3.picking .evBtn:has(.evBox) .evNum{font-size:17px}#v3.picking .evBtn:has(.evBox) :is(.evClue,.evSub){font-size:13.5px;line-height:1.25}.evSub .tagN{font-size:11px;padding:0 5px}}
#v3.night :is(#v3panel,.sheetGone):not(.app) .evNote{color:#c3cce4}
#v3.ways :is(#v3dark,#v3wx){display:none!important}
/* CHOOSE THE WAY: each part of a way wears its line's colour, as it does on the map */
.wy{white-space:nowrap}.wy i{display:inline-block;width:11px;height:11px;margin-right:6px;border-radius:4px;background:var(--ink);box-shadow:0 0 0 2px #fff}.wy i.ft{background:none;box-shadow:none;border-radius:0;border-bottom:3px dotted currentColor;height:4px;vertical-align:3px}.plus{opacity:.6}
.evStar{color:#b98308;margin-right:5px}.evVery .evStar{color:#12677f}
/* v3.18: the menus wear the game's own lower third (owner: "This same lower third look, should be used in
   menus and the intro screen"): the card sits at the foot of an approved picture, with the same pill buttons */
.veil{align-items:flex-end;padding:12px 12px calc(12px + env(safe-area-inset-bottom));background:rgba(237,242,238,.28)}
#title.veil{background:linear-gradient(rgba(237,242,238,0) 35%,rgba(237,242,238,.6)),url(scenes/moments/916/tram-stop.webp) center 28%/cover no-repeat,#edf2ee}
@media (orientation:landscape){.veil{justify-content:flex-end}#title.veil{background-image:linear-gradient(90deg,rgba(237,242,238,0) 40%,rgba(237,242,238,.6)),url(scenes/moments/169/tram-stop.webp)}}
#title.veil.late{background:linear-gradient(rgba(5,6,12,.42),rgba(5,6,12,.18) 30%,rgba(5,6,12,.8)),url(scenes/street/title-night.webp) 86% 0/auto 66% no-repeat,#07090f}
@media (orientation:landscape){#title.veil.late{background:linear-gradient(90deg,rgba(5,6,12,.3),rgba(5,6,12,.2) 40%,#07090f 62%),url(scenes/street/title-night.webp) 0 70%/max(62vw,100vh) auto no-repeat,#07090f;animation-name:v3late}}@keyframes v3late{from{background-position:0 0,0 62%}to{background-position:0 0,0 76%}}
/* AN IPAD ON ITS SIDE, or a laptop (v6.14): the same card, set for a screen held further away, and nothing under the end card's fold */
@media (orientation:landscape) and (min-height:700px) and (min-width:1000px){#v3{--side:min(520px,44vw)}:is(#v3panel,.sheetGone)>*{zoom:1.25}#v3.picking #v3panel{padding-inline:max(24px,calc(50vw - 620px))}.evBox,.evBox .boxPic{width:128px;height:128px}#v3.picking .evOpts{margin-top:18px!important;gap:12px!important}#v3.picking .evBtn:has(.evBox){padding-block:14px}#v3top>*{zoom:1.12}#title .card,#end .card{max-width:500px;max-height:calc(100dvh - 24px)}#padSay{font-size:12.5px}}
@media (orientation:landscape){#v3:has(#v3bag:not([hidden])) #v3mini.left{bottom:78px}}#padSay{margin:8px 0 0;text-align:center}#padSay:empty{display:none}
.veil.late{background:rgba(4,5,10,.62)}
.veil .card{max-width:440px;border-radius:18px;padding:14px 14px 12px;border:1px solid #c5cec8;box-shadow:0 3px 0 #d3d8d1,0 10px 30px rgba(21,38,43,.2);max-height:min(76dvh,680px);overflow-y:auto;animation:v3stamp .3s cubic-bezier(.2,.8,.3,1.2) both}
.veil .card h1{font-size:24px;display:flex;align-items:center;gap:10px}.veil .card h1 .evFace{width:40px;height:40px;flex:none}
.veil .btn{border-radius:999px;min-height:48px;border:1.5px solid #233d4d;font-weight:800;letter-spacing:.5px}
.veil .btn.ghost{background:#fffdf7;color:#15262b}
.veil .run{border-radius:999px;border:1.5px solid #233d4d;min-height:46px;padding:2px 14px}
.veil .run.on{background:#233d4d;color:#fff;border-color:#233d4d}.veil .run.on small{color:#cfe0e6}
.veil .run.locked{border:1.5px dashed #b9c2bd;color:#69777a}
.veil .runList.solo .run.on{background:#eef5ef;color:#15262b}.veil .runList.solo .run.on small{color:#52636b}   /* the only run: START is the one navy button */
.veil .mutHead{margin-top:10px}
.runChips.solo{display:none}#title .btnRow{display:flex;gap:8px;margin-top:8px}#title .btnRow .btn{flex:1;margin:0!important}#end .runBox{border:0;background:none;padding:0}#end.run #endNote{display:none}
.runChips{display:flex;flex-wrap:wrap;gap:7px;margin:12px 0 2px}.veil .runChips .run{flex:1 1 28%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:50px;padding:5px 8px;border-radius:14px;color:#15262b;text-decoration:none;text-align:center}
.runChips .run b{font-size:13px;letter-spacing:.8px;line-height:1}.runChips .run .runS{font-size:12px;letter-spacing:1px;line-height:1;color:#b98308}.veil .runChips .run.on{color:#fff}.runChips .run.on .runS{color:#ffd75e}
#title .versionHero{position:absolute;right:16px;top:18px;margin:0;font-size:11px;font-weight:700;color:#69777a}#title .versionHero small{display:none}#title .card{position:relative}#title #titleWhen{display:none}
#title .cardBody>p{font-size:15px;line-height:1.35;margin-top:8px}#title .cardBody>p.hint{font-size:14px;font-weight:700;color:#15262b;margin-top:4px}
#title #moreBtn,#title .btnRow #langLink{min-height:44px;padding:0 10px;display:flex;align-items:center;justify-content:center;border-width:1px;border-color:#c5cec8;font-size:12px;letter-spacing:.8px;color:#40525a}#title .credits{font-size:11px;line-height:1.3;margin-top:6px}
.endEur{font-size:34px;font-weight:900;line-height:1.1;text-align:center;color:#2f6b3a;font-variant-numeric:tabular-nums}
.endMore{margin:10px 0}.endMore summary{min-height:44px;display:flex;align-items:center;justify-content:center;font-size:12.5px;font-weight:800;letter-spacing:1px;color:#40525a;cursor:pointer;list-style:none}.endMore summary::-webkit-details-marker{display:none}.endMore summary::after{content:'▾';margin-left:7px}.endMore[open] summary::after{content:'▴'}
.playsText{white-space:pre-wrap;font-size:11px;line-height:1.45;max-height:200px;overflow:auto;text-align:left}
#title .card{max-height:min(60dvh,600px)}
/* a short phone: the card takes more of it, so the pitch and the goal stand above START */
@media (max-height:700px) and (orientation:portrait){#title .card{max-height:74dvh}#title .versionHero{margin-top:2px}#title .card>.hint,#title .cardBody>p{margin-top:6px}}
@media (orientation:landscape){#title .card{max-height:calc(100dvh - 24px)}}
.veil a.btn{display:block;text-align:center;text-decoration:none;line-height:1.25;padding:13px 12px}
.veil #play{position:sticky;bottom:-12px;z-index:2;margin-top:16px;box-shadow:0 0 0 6px #fffdf7,0 -6px 8px 2px #fffdf7}
/* after eleven the cards on the title and the end are the night's own */
.veil.late .card{background:#0f1118;border-color:#3a2a2c;box-shadow:0 3px 0 #05060a,0 12px 40px rgba(0,0,0,.7);color:#fbf1dc}
.veil.late .card :is(h1,h2,h3,p,li,b,summary,.big,.mutHead,.cardBody,#titleGoal,.runT):not(.app *,[data-app] *,.btn *){color:#fbf1dc}
.veil.late .card :is(small,.hint,.fine,.versionHero,.credits,.runT small):not(.app *,[data-app] *,.btn *){color:#b4bfdc}
.veil.late .card :is(.btn.ghost,.run:not(.on),#titleBtns .btn){background:#1a1d28;color:#fbf1dc;border-color:#3c4152}.veil.late .card .run:not(.on) b{color:#fbf1dc}.veil.late .card .run.locked{border-color:#3c4152;color:#b4bfdc}
.veil.late .card :is(.run.on,.btn:not(.ghost)){background:#e39a45;color:#14100c;border-color:#e39a45}.veil.late .card .run.on :is(b,small,.runS,.runT){color:#1a1f33!important}.veil.late .card :is(.btn.ghost,.btnRow .btn),.veil.late .card :is(.btn.ghost,.btnRow .btn) *{color:#fbf1dc!important}.veil.late .card .runS{color:#ffd75e}
.veil.late .card .versionHero{color:#b4bfdc!important}.veil.late .card .runStars .st{color:#ffd75e!important}
.veil.late .card .bagRow>span{color:#fbf1dc}.veil.late .card .newThing{background:#231f33}.veil.late .card .newThing b{color:#fbf1dc}.veil.late .card .newThing i{color:#ffd75e}.veil.late .card .newThing small{color:#b4bfdc}
.veil.late .card #play{box-shadow:0 0 0 6px #0f1118,0 -6px 8px 2px #0f1118}
/* v3.18: three at every choice; the third sometimes special (gold), now and then very special */
.evSpecial{background:#fff3cf;color:#15262b;border-color:#d39a14!important}
.evVery{background:linear-gradient(100deg,#e9f8fc 0%,#fff6d8 45%,#e9f8fc 90%);background-size:220% 100%;color:#15262b;border-color:#33b2d2!important;box-shadow:0 0 0 2px rgba(51,178,210,.25);animation:evShine 2.6s linear infinite}
@keyframes evShine{to{background-position:-220% 0}}
@media (prefers-reduced-motion:reduce){.evVery{animation:none}}
.v3sign{display:flex;align-items:center;gap:10px;padding:2px;background:#101418;color:#ffb648;font:700 15px/1.2 ui-monospace,'SF Mono',Menlo,Consolas,monospace;letter-spacing:1px;flex-wrap:wrap}
.v3sign .lb{display:inline-grid;place-items:center;min-width:34px;height:26px;padding:0 6px;border-radius:6px;color:#fff;font-weight:900}
.v3sign .nx{color:#fff}.v3sign .then{flex-basis:100%;font-size:11px;color:#ffb648;opacity:.75;letter-spacing:1.5px}.v3sign .model{flex-basis:100%;font-size:11px;color:#8a949b;letter-spacing:2px}
.v3stamp{display:flex;flex-direction:column;align-items:center;gap:5px;padding:12px 14px;border-radius:14px;border:3px solid #233d4d;text-align:center;animation:v3bump .42s cubic-bezier(.2,.9,.3,1.35) both}
@keyframes v3bump{0%{opacity:0;transform:translateY(24px) scale(.92) rotate(-1.5deg)}100%{opacity:1;transform:none}}
.v3stamp .big{font-size:21px;font-weight:900;letter-spacing:3px;color:#233d4d}
.v3stamp.late{border-color:#e2683c}.v3stamp.late .big{color:#b34a36}
.v3stamp .pts{font-size:16px;font-weight:800;color:#3f7a45}
.v3stamp .inside{font-size:13px;color:#4d5a5e;font-style:italic}
.v3stamp .xtra{font-size:12px;font-weight:700;color:#233d4d}.v3stamp .xtra.strike{color:#b34a36;letter-spacing:1px;font-weight:900}.v3stamp .xtra.note{font-weight:400;font-style:italic;color:#6b5a2e}
.v3strip .race{color:#b5532c;font-weight:700}#v3.night .v3strip .left{color:#a9b7bf}#v3.night .v3strip .left.late,#v3.night .v3strip .race{color:#ffb59a}#v3.night .v3strip .mult{color:#7ad3b0}#v3.night .v3strip .mult.down{color:#ffb59a}
.v3stamp.rare{border-color:#c9a24a}.v3stamp.rare .big{color:#8a6802}
.v3stamp.wxs{border-color:#33b2d2}.v3stamp.wxs .big{color:#176b73}
.v3rev{display:flex;gap:12px;align-items:center;padding:2px;animation:v3bump .4s cubic-bezier(.2,.9,.3,1.35) both}
.v3rev .evFace{flex:none}.evHead .evWho,.v3rev .evWho{width:56px;height:56px;flex:none;border-radius:50%;object-fit:cover;box-shadow:0 0 0 2px #1d2b3a}i.evWho{display:grid;place-items:center;background:#e8a13c;color:#1d2b3a;font-weight:800;font-size:26px;line-height:1;font-style:normal}.evCrate,.evCrate .boxPic{display:block;width:56px;height:56px;flex:none;background:none}
/* (v4.4) a secret: the street holds its breath round the courier */
#v3hush{position:absolute;inset:0;z-index:2;pointer-events:none;opacity:0;transition:opacity .5s;background:radial-gradient(58% 44% at 38% 46%,transparent 30%,rgba(5,7,20,.74))}#v3.hush #v3hush{opacity:1}
/* the police (v5.1): the lamp of a car you do not see, blue from one side and then the other */
#v3.cops #v3hush:before,#v3.cops #v3hush:after{content:'';position:absolute;inset:0;background:radial-gradient(70% 60% at 0 58%,rgba(52,120,255,.72),transparent 72%);animation:cops 1.500s infinite}#v3.cops #v3hush:after{background:radial-gradient(70% 60% at 100% 58%,rgba(52,120,255,.72),transparent 72%);animation-delay:-.75s}
@keyframes cops{0%,46%{opacity:1}50%,96%{opacity:.12}100%{opacity:1}}@media (prefers-reduced-motion:reduce){#v3.cops #v3hush:before,#v3.cops #v3hush:after{animation:none;opacity:.6}}
.secretIcon{border-radius:50%;flex:none}.v3rev .open.known,.runOpened.known{color:#d9c8ff}.runOpened.known{display:flex;gap:8px;align-items:center;justify-content:center;text-align:left;font-size:14px;letter-spacing:0;text-transform:none}
.secretBox{display:flex;gap:14px;align-items:flex-start;text-align:left}.theDrawing{width:112px;flex:none;transform:rotate(-1.5deg)}.secrets ul{list-style:none;margin:0;padding:0;display:grid;gap:9px;flex:1;text-align:left}.secrets ul.secretList{margin-top:10px}.secrets li b,.secrets li span{display:block}.secrets li.bagged{display:flex;gap:10px;align-items:center}.secrets li b{font-size:12.5px}.secrets li span{font-size:13.5px;line-height:1.35}
#v3hush .coldBox{position:absolute;left:50%;top:calc((100% - var(--card,300px))*.54);width:min(62vw,250px);transform:translate(-50%,-50%);overflow:visible;filter:drop-shadow(0 14px 18px rgba(0,0,0,.5))}
.coldBox{animation:v3box .32s cubic-bezier(.2,1.4,.4,1) both}@keyframes v3box{from{opacity:0;translate:0 24px}}.coldBox .part{transform-origin:100px 96px;animation:v3part .7s .25s cubic-bezier(.2,1.5,.4,1) both,v3beat 1s 1s ease-in-out infinite}@keyframes v3part{from{transform:translateY(64px) scale(.5)}}@keyframes v3beat{12%{transform:scale(1.07,.96)}24%{transform:none}}
.coldBox .glow{transform-origin:100px 66px;animation:v3glow 2s ease-in-out infinite alternate}@keyframes v3glow{to{opacity:.6;transform:scale(.92)}}.coldBox .lid{transform-origin:28px 94px;animation:v3tick 1s steps(1) infinite}@keyframes v3tick{50%{transform:rotate(-1.6deg)}60%{transform:none}}
@media (orientation:portrait){#v3.beside #v3hush .coldBox{left:73%;top:calc((100% - var(--card,300px))*.4);width:min(44vw,190px)}}
@media (orientation:landscape){#v3hush .coldBox{left:calc((100% - var(--card,300px))*.7);top:60%;width:min(28vw,46vh)}}
@media (prefers-reduced-motion:reduce){.coldBox,.coldBox *{animation:none!important}}.shut{display:flex;flex-wrap:wrap;gap:5px;margin-top:12px;opacity:.6}
.v3rev .say{font-size:16px;font-weight:700;line-height:1.3;color:#15262b}
.v3rev .chips{display:flex;flex-wrap:wrap;gap:5px;margin-top:7px}
.v3rev .chips i{font-style:normal;font-size:15px;font-weight:850;padding:4px 11px;border-radius:999px;background:#e2f0e4;color:#2f6b3a;transform-origin:0 50%;animation:v3chip .4s ease-out .15s both}@keyframes v3chip{0%{opacity:0;transform:scale(.8)}60%{opacity:1;transform:scale(1.05)}100%{transform:none}}
.v3rev .chips i.bad{background:#fde0d4;color:#a13d1d}
.v3rev .tag{font-size:10.5px;font-weight:900;letter-spacing:1.6px;color:#69777a;margin-bottom:3px}
.v3tap{position:absolute;right:14px;bottom:calc(env(safe-area-inset-bottom) + 14px);font:700 11px/1 ui-monospace,Menlo,monospace;letter-spacing:1.5px;color:rgba(21,38,43,.55);pointer-events:none;z-index:4}
#v3.night .v3tap{color:rgba(246,249,252,.6)}
.carried{margin-top:10px;text-align:left}.carried h3{font-size:11px;letter-spacing:1.5px;color:var(--dim,#69777a)}.carried li{font-size:12.5px;margin:4px 0 0 18px}
.carried li small{color:var(--dim,#69777a)}
/* v3.17: the missions on the map, a pin where each one starts */
.missionMap{position:relative;margin:4px 0 8px;border-radius:14px;overflow:hidden;box-shadow:0 0 0 1px #c5cec8;background:#f4f1e8}
.missionMap canvas{display:block;width:100%;height:clamp(150px,24vh,210px);cursor:pointer;touch-action:manipulation}
/* ── v6.14 ── the ride's sign: the line, the next real stop, a dot for every stop */
.v3sign{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:2px 12px;font:700 15px/1.2 Inter,system-ui,sans-serif;letter-spacing:0;color:#fff}
.v3sign .lb{min-width:44px;height:44px;border-radius:12px;font-size:20px}.v3sign .nxt{min-width:0}.v3sign small{display:block;font-size:11.5px;font-weight:700;letter-spacing:.6px;color:#ffb648}.v3sign .nx{display:block;font-size:20px;font-weight:850;line-height:1.15;color:#fff;overflow-wrap:anywhere}
.v3sign .togo{text-align:right;line-height:1}.v3sign .togo b{font-size:22px;font-weight:850}.v3sign .togo small{margin-top:3px;color:#b9c4cb}
.rail{grid-column:1/-1;display:flex;align-items:center;margin:11px 0 5px;height:14px;position:relative}.rail i{flex:1 1 0;height:4px;background:#3a444b;position:relative}.rail i:first-child{flex:0 0 0}
.rail i::after{content:'';position:absolute;right:-5px;top:-3px;width:10px;height:10px;border-radius:50%;box-sizing:border-box;background:#101418;border:2.5px solid #6b777e;z-index:1}.rail i.was{background:var(--ink)}.rail i.was::after{background:var(--ink);border-color:#fff}
.rail i.now{background:linear-gradient(90deg,var(--ink),#3a444b)}.rail i.now::after{border-color:#ffb648;animation:v3now 1s ease-in-out infinite alternate}@keyframes v3now{to{transform:scale(1.45)}}.rail i:last-child::after{border-radius:3px;border-color:#fff}
.v3sign .model{grid-column:1/-1;color:#8a949b;font-weight:600;letter-spacing:.2px;font-size:11.5px}.v3sign .model>span::before{content:none}
.eventCard .onLine{display:flex;align-items:center;gap:8px;margin:0 0 9px;font-size:12.5px;font-weight:750;color:#52636b}.eventCard .onLine .lb{display:grid;place-items:center;min-width:26px;height:22px;padding:0 5px;border-radius:6px;color:#fff;font-weight:900}.eventCard .onLine .rail{flex:1;margin:0;--track:#d3d8d5}
.eventCard .onLine .rail i{background:#d3d8d5}.eventCard .onLine .rail i.was{background:var(--ink)}.eventCard .onLine .rail i.now{background:#d3d8d5}.eventCard .onLine .rail i::after{background:#fff;border-color:#a7b2b4;width:8px;height:8px;top:-2px}.eventCard .onLine .rail i.was::after{background:var(--ink);border-color:var(--ink)}
#v3.night .eventCard .onLine{color:#c3cce4}#v3.night .eventCard .onLine .rail i:not(.was){background:#3c4152}#v3.night .eventCard .onLine .rail i:not(.was)::after{background:#0d0f16;border-color:#76809a}
/* the street behind the glass */
#v3 .L.life{width:100%;height:100%;overflow:visible}#v3 .L.life text{font-family:Inter,system-ui,sans-serif}
.pWalk{animation:pBob .46s ease-in-out infinite alternate}.pStand{animation:pIdle 1.9s ease-in-out infinite alternate}@keyframes pBob{to{transform:translateY(-2px)}}@keyframes pIdle{to{transform:translateY(-.8px) rotate(.5deg)}}
.pWalk .lgA,.pWalk .lgB{transform-origin:0 -42px;transform-box:view-box;animation:pLeg .46s ease-in-out infinite alternate}.pWalk .lgB{animation-direction:alternate-reverse}@keyframes pLeg{from{transform:rotate(-14deg)}to{transform:rotate(16deg)}}
.stroll{animation:pStroll 9s linear infinite alternate}.stroll.back{animation-direction:alternate-reverse}@keyframes pStroll{from{transform:translateX(-70px)}to{transform:translateX(70px)}}
/* somebody passes in front of the picture, close and out of focus */
#v3front{position:absolute;left:0;right:0;top:0;bottom:var(--bagb,0px);overflow:hidden;pointer-events:none;z-index:1}#v3front svg{position:absolute;bottom:-40vh;height:76vh;width:auto;aspect-ratio:120/132;overflow:visible;filter:blur(1.6px) brightness(.62) saturate(.8)}#v3:is(:has(#v3board.on),.picking,.hush) #v3front{display:none}#v3.night #v3front svg{filter:blur(1.6px) brightness(.34)}
#v3:has(#v3panel .eventCard) #v3front svg{bottom:-48vh}
@media (orientation:landscape){#v3:has(#v3panel .eventCard) #v3front svg{bottom:-60vh}#v3front{right:var(--side);bottom:0}#v3front svg{height:112vh;bottom:-60vh}}
/* the tram that brought you, close enough to touch */
.v3off{position:absolute;top:-4%;left:0;width:320%;height:108%;z-index:8;pointer-events:none;transform:translateX(36%);filter:drop-shadow(-14px 0 24px rgba(0,0,0,.35))}.v3off svg{width:100%;height:100%;display:block}.v3off b{position:absolute;left:44%;top:4%;padding:.1em .5em;border-radius:12px;color:#fff;font:900 44px/1.1 Inter,system-ui,sans-serif}
/* choices: every button weighs the same, and what it does to you is a tag in its own colour */
.evSub.fx{display:flex;flex-wrap:wrap;gap:4px 5px;margin-top:4px}.evSub.fx .p::before{content:none!important}.evSub.fx .p{padding:2px 8px;border-radius:999px;background:#eceff0;color:#41525a;font-size:12.5px;font-weight:700}.evSub.fx .p.pays{background:#dff1e3;color:#1f6135}.evSub.fx .p:is(.costs,.no){background:#fde3d9;color:#9b3414}.evSub.fx .p:is(.ok,.nil){background:#e2f0e4;color:#2f6b3a}.evSub.fx .p.risk{background:#fff0c4;color:#6a4c00}.evSub.fx .p.mob{background:#fde3d9;color:#9b3414}
.evSub.fx .p em{color:inherit!important;font-style:normal;font-weight:850}.evSub.fx .p.if{background:#e2f0e4;color:#1f5a33;border-radius:9px}.evSub.fx .p.or{background:#fde3d9;color:#9b3414;border-radius:9px}
#v3.night .evSub.fx .p.if,.app .evSub.fx .p:is(.if,.pays,.ok,.nil){background:#17352a;color:#9fe0b4!important}#v3.night .evSub.fx .p.or,.app .evSub.fx .p:is(.or,.costs,.no){background:#43221b;color:#ffb59a!important}.app .evSub.fx .p{background:#2b343b;color:#dfe6ea}
.app .evAsk{color:#c8ff3e}.evAsk{margin:12px 0 -4px;font-size:13px;font-weight:800;color:#52636b}#v3.night .evAsk{color:#ffc873}
#v3.night .evSub.fx .p{background:#262b38;color:#d5dcee}#v3.night .evSub.fx .p:is(.pays,.ok,.nil){background:#17352a;color:#9fe0b4}#v3.night .evSub.fx .p:is(.costs,.no,.mob){background:#43221b;color:#ffb59a}#v3.night .evSub.fx .p.risk{background:#3b2f14;color:#ffd75e}
/* the goal, and how near it is */
.goal{display:block;margin:0 0 7px}.goal .gt{display:flex;justify-content:space-between;gap:8px;font-size:13px;font-weight:750;line-height:1.3}.goal .gt b{white-space:nowrap}.goal .gb{display:block;position:relative;height:8px;margin-top:5px;border-radius:99px;background:rgba(120,140,145,.28);overflow:hidden}.goal .gb i{position:absolute;inset:0 auto 0 0;width:var(--w);border-radius:99px;background:#4aa564;transition:width .9s .25s cubic-bezier(.3,.7,.3,1)}
.v3stamp .goal{align-self:stretch;margin:8px 0 0;text-align:left}:is(.app,#v3.night) .goal{color:#dfe6ea}.app .goal .gb i{background:#c8ff3e}
.v3rev .left{margin-top:7px;font-size:13px;font-weight:750;color:#52636b}#v3.night .v3rev .left,.app .v3rev .left{color:#c3cce4}.v3stamp.wxs .rule{font-size:15.5px;font-weight:750;line-height:1.35;max-width:32ch}
.v3strip{font-size:14px;min-height:34px}.v3strip .left{font-weight:750;color:#43545b}#v3.night .v3strip .left{color:#d5dcee}.v3strip .left.soon{color:#b34a36}#v3.night .v3strip .left:is(.soon,.late){color:#ffb59a}
/* the weather, nearer and further (the far half is #v3wx's own) */
#v3wx::after{content:'';position:absolute;inset:-10%;opacity:0}#v3wx.snow::after{opacity:.9;background-image:radial-gradient(circle at 22% 30%,#fff 0 3.6px,transparent 5.4px),radial-gradient(circle at 74% 68%,rgba(255,255,255,.9) 0 2.8px,transparent 4.4px);background-size:310px 420px,430px 560px;animation:v3near 6.5s linear infinite,v3gust 5.8s ease-in-out infinite alternate}
@keyframes v3near{from{background-position:0 0,0 0}to{background-position:-90px 840px,-150px 1120px}}@keyframes v3gust{from{transform:translateX(-14px)}to{transform:translateX(22px)}}
#v3wx.rain::after{opacity:.75;inset:auto 0 0 0;height:34%;background-image:radial-gradient(ellipse 9px 3px at 18% 60%,transparent 55%,rgba(225,238,245,.85) 62%,transparent 78%),radial-gradient(ellipse 7px 2.4px at 66% 25%,transparent 55%,rgba(225,238,245,.75) 62%,transparent 78%),radial-gradient(ellipse 10px 3.4px at 42% 84%,transparent 55%,rgba(225,238,245,.8) 62%,transparent 78%);background-size:137px 91px,173px 119px,211px 143px;animation:v3splash .84s steps(4) infinite}
@keyframes v3splash{0%{background-position:0 0,0 0,0 0}25%{background-position:53px 31px,71px 47px,29px 83px}50%{background-position:97px 67px,19px 89px,131px 17px}75%{background-position:23px 53px,113px 13px,67px 59px}}
@media (prefers-reduced-motion:reduce){.pWalk,.pStand,.pWalk line,.stroll,.rail i::after,#v3wx::after{animation:none!important}#v3front{display:none}}
@media (prefers-reduced-motion:reduce){#v3 .L,#v3 .sway,#v3 .bob,#v3 .shift,#v3 .idle,#v3 .frame.push,#v3wx,#v3 .chip.halted,#v3board,#v3 .plate,#v3panel *{animation:none!important}#v3 .cam{transition:none!important}}
`;

// ── the page ───────────────────────────────────────────────────────────────
// The old real-time game's chrome stays in index.html for ?classic and the
// tester links (boot.js); none of it belongs on this stage.
for (const id of ['hud', 'map', 'transitPanel', 'zoomRail', 'pop', 'feed', 'sheet', 'paused', 'upgrade']) $(id)?.remove();
document.head.insertAdjacentHTML('beforeend', `<style id="v3css">${CSS}</style>`);
document.body.insertAdjacentHTML('afterbegin', `<div id="v3" hidden class="${NIGHT ? 'night' : KIT ? `kit h-${RUN.id}` : ''}"><div class="cam"><div class="frame" id="v3frame"></div></div><div id="v3dark"></div><div id="v3front" aria-hidden="true"></div><div id="v3wx"></div><div id="v3hush"></div><canvas id="v3board" aria-label="the board: where you are going"></canvas>
<div id="v3top"><span class="v3pill" id="v3pill"><span class="wxg" id="v3wxg" aria-hidden="true"></span><span class="clk" id="v3clock">07:00</span><span class="dots" id="v3dots" aria-label="jobs"></span><span class="eur" id="v3eur">€0</span><span class="v3ring" id="v3ring" title="time left on this job"></span></span><div class="v3strip" id="v3strip" hidden></div></div>
<div id="v3name" role="status" hidden></div><button id="v3sound" type="button" aria-pressed="true" aria-label="sound on" title="sound on">♪</button><button id="v3mini" type="button" hidden aria-label="the board"><canvas id="v3minic"></canvas><span class="tag">MAP</span></button><div id="v3here" class="plate" hidden></div><div id="v3left"><div id="v3side" hidden></div></div><div id="v3bag" hidden role="img"></div><div id="v3panel" aria-live="polite"></div></div>`);
let frameEl = $('v3frame'), camEl = frameEl.parentElement;
const stage = $('v3'), panel = $('v3panel'), wxEl = $('v3wx');
// focusing a button that is still sliding in scrolled the stage under the HUD
// (overflow:hidden is a scroll container); the stage never scrolls
stage.addEventListener('scroll', () => { stage.scrollTop = 0; stage.scrollLeft = 0; });

// ── the frame ──────────────────────────────────────────────────────────────
let fmt = '', scene = '', sceneKey = '', ACT = null;
// sound (v3.2): the house kit, mounted on the handle at the bottom of the file
let audio = null;
const sfx = name => audio?.play(name);
function sizeFrame() {
  const f = innerWidth / innerHeight < 1 ? '916' : '169';
  if (f !== fmt) { fmt = f; stage.classList.toggle('fmt-916', f === '916'); stage.classList.toggle('fmt-169', f === '169'); if (scene) paintScene(scene, view, true); }
  place();
  board?.resize(); mini?.resize(); if (still) still();
}
// THE CAMERA (v4.1; owner: "Text area sometimes blocks images"). The picture is fitted to what the card
// leaves free, never under it: the frame covers the whole screen in its own pixels, and .cam scales and
// moves it so that it covers the free part with the scene's focus in the middle. The card and the picture
// move on the same clock (--move), so the one gives way exactly as the other comes in.
let tramIn = false, panelBox = 0, camNow = { x: 0, y: 0, k: 1, W: 0, H: 0 };
const wide = () => fmt === '169', UNDER = 22;                             // the picture runs this far under the card's round corners
const looksAt = () => { const sc = SCENES[scene]; if (scene !== 'stop' || !view.in || view.in.kind === 'legacy') return sc;
  if (view.in.kind === 'place') return SCENES[`m-${view.in.pic}`];
  const sp = NIGHT ? Street.SPEC_NIGHT : Street.SPEC; return { ...sp, face: { '916': sp.face, '169': sp.face }, ratio: 1, focus: actorWant ? sp.focusActor : tramIn ? sp.focus : sp.focusEmpty }; };
function place(still = false, box = panelBox) {
  const sc = looksAt(); if (!sc) return;
  const vw = stage.clientWidth || innerWidth, vh = stage.clientHeight || innerHeight, ar = sc.ratio || (wide() ? 16 / 9 : 9 / 16), [fx, fy] = sc.focus[fmt];
  const cover = (w, h) => { const W = Math.max(w, h * ar); return [W, W / ar]; }, [W0, H0] = cover(vw, vh);
  const w = wide() && box ? Math.max(vw * 0.34, vw - box + UNDER) : vw, h = !wide() && box ? Math.max(vh * 0.34, vh - box + UNDER) : vh, [W, H] = cover(w, h), k = W / W0;
  const clamp = (v, lo) => Math.max(lo, Math.min(0, v)), top = wide() ? 40 : 84;                     // the pill and the strip stand on the picture's top
  const f = sc.face?.[fmt], rim = sc.rim?.[fmt] || 0;           // (v6.15) on a squarer screen the middle can leave his face half out: it comes back in
  const mid = w / 2 - fx * W, x = clamp(rim ? Math.max(mid, -(f[0] - rim) * W) : mid, w - W), y = clamp((top + h) / 2 - fy * H, h - H);
  Object.assign(frameEl.style, { width: `${W0}px`, height: `${H0}px`, transformOrigin: `${sc.face[fmt][0] * 100}% ${sc.face[fmt][1] * 100}%` });
  if (scene === 'road') frameEl.style.setProperty('--fh', `${Math.round(H0)}px`);
  if (sc.tile) frameEl.style.setProperty('--tw', `${Math.round(H0 * sc.tile[fmt])}px`);
  camEl.classList.toggle('still', still); camEl.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${k.toFixed(4)})`;
  if (still) void camEl.offsetWidth;
  camNow = { x, y, k, W, H };
}
// Everything the panel says goes through here: it comes in, changes size and leaves in one movement with the picture.
function setPanel(html) {
  const had = panel.innerHTML !== '', was = panelBox;
  if (!html) { if (had && !CALM && was) { const g = panel.cloneNode(true); g.removeAttribute('id'); g.className = 'sheetGone'; g.querySelectorAll('[id]').forEach(e => e.removeAttribute('id')); g.querySelectorAll('button').forEach(e => { e.disabled = true; e.classList.remove('eventOpt'); }); g.style.height = `${panel.offsetHeight}px`; stage.append(g); setTimeout(() => g.remove(), 420); }
    panel.innerHTML = ''; measurePanel(); return; }
  panel.classList.toggle('app', /^<\w+[^>]* data-app\b/.test(html));
  for (const m of panel.getAnimations?.() || []) m.cancel();               // a card still growing would be measured half way
  panel.innerHTML = html; panel.style.height = ''; measurePanel();
  if (CALM) return;
  const ease = { duration: 420, easing: 'cubic-bezier(.3,.75,.25,1)' };
  if (!had) panel.animate([{ transform: wide() ? 'translateX(100%)' : 'translateY(100%)' }, { transform: 'none' }], ease);
  else if (!wide() && Math.abs(panelBox - was) > 3) panel.animate([{ height: `${was}px` }, { height: `${panelBox}px` }], ease);
}
// the bag stands on the card's edge whatever moves it: a new card, a tip, a line that turns out longer in Finnish
if ('ResizeObserver' in window) new ResizeObserver(() => stage.style.setProperty('--bagb', `${wide() || !panel.innerHTML ? 0 : panel.offsetHeight}px`)).observe(panel);
// The letters are the phone's own and some are a fifth wider than others. A card too tall for its place is set
// smaller, in two steps, before a button may go below the edge.
function fitPanel() {
  panel.classList.remove('t1', 't2'); if (!panel.innerHTML || !stage.clientHeight) return;
  const high = () => { const s = getComputedStyle(panel); return [...panel.children].reduce((n, e) => n + e.offsetHeight, parseFloat(s.paddingTop) + parseFloat(s.paddingBottom)); };
  const room = wide() || stage.classList.contains('picking') ? stage.clientHeight : stage.clientHeight * .68;
  for (const c of ['t1', 't2']) if (high() > room + .5) panel.classList.add(c);
}
function measurePanel() { fitPanel(); panelBox = !panel.innerHTML || panel.classList.contains('away') ? 0 : wide() ? panel.offsetWidth : panel.offsetHeight; if (panelBox && !panel.querySelector('.v3rev')) stage.style.setProperty('--card', `${panelBox}px`); if (!stage.hidden && scene) place(); }
// THE CARD'S SUBJECT, IN THE SCENE (v3.9; owner, 2026-11-06: "lots more art and
// scenarios in these styles"). A story card dealt at the stop lays its actor —
// the gull on the parcel, the lady at the kerb — over the courier, drawn in the
// stop's own flat iso (art/minimal-metro-look/make_actors.py), and takes it
// away when the card is answered. act1.json lists who has one; a card without
// one plays over the bare stop, as every card did before.
let actorWant = null;
function setActor(id) { const was = actorWant; actorWant = id; applyActor(); if (was !== id && scene === 'stop') place(); }
function applyActor() {
  const cur = frameEl.querySelector('.L.actor:not(.out)'), want = scene === 'stop' ? actorWant : null;
  if (cur && cur.dataset.actor === want) return;
  if (cur) { cur.classList.add('out'); setTimeout(() => cur.remove(), 280); }
  if (!want) return;
  const html = view.in?.kind === 'street' ? Street.actorHtml(want, PLACES) : L('stop', `07-actor-${want}`, 'actor', ` data-actor="${want}"`), courier = frameEl.querySelector('.L.idle');
  if (courier) courier.insertAdjacentHTML('afterend', html); else frameEl.insertAdjacentHTML('beforeend', html);
}
const L = (name, l, cls = '', extra = '', style = '') => `<div class="L ${cls}" style="background-image:url(scenes/${name}/${fmt}/${l}.webp);${style}"${extra}></div>`;
// A scene is built once per place: the stop's landmark and plate are part of
// it, the tram is a layer of its own that comes and goes without a rebuild.
let view = {}, covered = 0, PLACES = null;
// One picture gives way to the next (v4.1): the new one is built underneath, the old one keeps moving on top
// until the new one's art is in hand, and then fades. Nothing goes through a blank.
const have = new Set();
const hold = url => new Promise(done => { if (have.has(url)) return done(); const im = new Image(); im.onload = im.onerror = () => { have.add(url); done(); }; im.src = url; });
const warm = urls => { for (const u of urls) hold(u); };
const artOf = el => [...el.querySelectorAll('.L')].map(e => /url\("?([^")]+)/.exec(e.style.backgroundImage)?.[1]).filter(Boolean);
function paintScene(name, v = {}, force = false) {
  if (name === 'stop') v = { ...v, in: Street.standsIn({ own: TRIPS, at: v.at, fmt, sky: sky(), model: v.model || v.tram?.model, busy: !!(v.street || v.mob || v.tram?.halted || v.tram?.ghost) }) };
  if (name !== scene) $('v3front').innerHTML = '';                      // whoever was walking past stayed behind
  const inCar = v.ride && Life.GLASS[name]?.[fmt] ? v.ride : null;
  const key = name === 'stop' ? `stop|${v.at || ''}|${S?.weather || ''}|${v.in.kind}|${v.in.pic || ''}|${v.mob ? 'mob' : ''}` : name === 'road' ? `road|${v.at}|${S?.weather || ''}` : `${name}|${v.car || ''}|${v.crowd || ''}|${S?.weather || ''}|${inCar ? `${inCar.line.id}:${inCar.from}:${inCar.to}` : ''}`;
  if (key === sceneKey && !force) { view = v; hereSign(); return 0; }
  view = v;
  const first = !scene, old = camEl, cut = first || force || CALM || performance.now() < covered || $('v3board').classList.contains('on'); scene = name; sceneKey = key;
  const sc = looksAt(), legacy = name === 'stop' && v.in.kind === 'legacy', moment = !!SCENES[name].moment || (name === 'stop' && v.in.kind === 'place');
  for (const [c, on] of [['night-stop', NIGHT && legacy], ['night-car', name === 'night'], ['moment', moment]]) stage.classList.toggle(c, on);
  old.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
  camEl = document.createElement('div'); camEl.className = `cam${NIGHT && legacy ? ' night-stop' : ''}${name === 'night' ? ' night-car' : ''}${moment ? ' moment' : ''}`;
  frameEl = document.createElement('div'); frameEl.className = 'frame'; frameEl.id = 'v3frame'; camEl.append(frameEl); old.before(camEl);
  let html = '';
  if (legacy) {
    const land = ACT?.land?.[v.at]?.[fmt] ? v.at : null, extra = land && ACT?.land?.[land]?.[fmt];
    html += L('stop', '01-backdrop');
    if (land) html += L('stop', `01b-land-${land}`, 'land', ` data-land="${land}"`);
    if (extra?.wheel) html += L('stop', '01c-wheel', 'wheel', '', `transform-origin:${extra.wheel[0] * 100}% ${extra.wheel[1] * 100}%`);
    if (extra?.ferry) html += L('stop', '01c-ferry', 'ferry');
    if (NIGHT) html += '<div class="L dusk"></div>';      // the night sky over the far city; every layer is dimmed on its own, so a lit tram can glow
    html += L('stop', '02-street') + `<div class="L tram" id="v3tram" hidden><span class="chip" id="v3chip"></span></div>`
      + L('stop', '04-shelter') + L('stop', '05-people', 'shift')
      // the weather lying ON the stop (v3.10): snow on the roof and the bench, puddles
      + ((ACT?.wx || []).includes(S?.weather) ? L('stop', `05b-wx-${S.weather}`, 'wxl') : '')
      + L('stop', '06-courier', 'idle');
  } else if (name === 'stop' && v.in.kind === 'street') html = Street.streetHtml({ at: v.at, weather: S?.weather || 'clear', boxes: PLACES, night: NIGHT, moon: S?.day === 'fullmoon', twin: orderIs() >= WHOLE, mob: !!v.mob });
  else if (name === 'road') html = Road.roadHtml({ at: v.at, weather: S?.weather || 'snow', layers: S?.perks || [] });
  else if (moment) html = L(sc.place ? 'places' : 'moments', sc.place || sc.moment, 'moment', ` data-moment="${sc.moment}"`);
  else html = sc.layers.map((l, i) => {
    const cls = i === 0 ? (sc.tile ? 'tile' : sc.drift ? 'drift' : '') : (i === 1 ? 'sway' : i === 2 ? 'sway lag' : 'bob');
    return (l = carLayer(name, l, v)) && L(name, l, cls) + (i === 0 && inCar ? windowOf(name, inCar) : '');
  }).join('');
  frameEl.innerHTML = html;
  tramIn = false; if (name === 'stop') setTram(view.tram || null);
  if (name === 'road') Road.pace(frameEl, old.querySelector('.frame')?.pace || 0, 0);
  place(true); if (!CALM) frameEl.classList.add('push');
  applyActor(); hereSign(); weather();
  if (cut) { old.remove(); return 0; }
  old.classList.add('ghost');
  Promise.race([Promise.all(artOf(frameEl).map(hold)), new Promise(d => setTimeout(d, 900))]).then(() => { old.classList.add('gone'); setTimeout(() => old.remove(), 520); });
  return 260;   // how long until the new scene is the one you see
}
// the street behind the glass (v6.14, life.js), and where it has got to: t is along the hop, 0 to 1
const viewOf = (car, hop) => ({ car, fmt, stops: stopsOf(hop), sky: car === 'night' ? 'night' : S?.weather || 'clear', seed: `${S?.seed}:${hop.from}:${hop.to}`, number: hop.line.mode === 'metro' ? '' : hop.line.family || hop.line.label, ink: lineMark(hop).ink });
const windowOf = (car, hop) => Life.windowSvg(viewOf(car, hop));
function slideWindow(hop, t) { const el = frameEl.querySelector('#v3life'); if (!el || hop.kind !== 'ride') return; const stops = stopsOf(hop), x = Life.slideOf(stops, t), mid = Number(el.dataset.mid), rows = [...el.querySelectorAll('[data-go]')];
  const near = Life.NEAR.map(d => Life.stopAt(stops, t) + d).filter(i => i >= 0 && i < stops.length), has = near.join(); if (el.dataset.has !== has) { el.dataset.has = has; rows[0].parentNode.querySelectorAll('[data-i]').forEach(g => { if (!near.includes(Number(g.dataset.i))) g.remove(); });
    for (const i of near) if (!rows[0].querySelector(`[data-i="${i}"]`)) Life.windowPart(viewOf(scene, hop), i).forEach((h, r) => rows[r].insertAdjacentHTML('beforeend', h)); }
  rows.forEach(g => g.setAttribute('transform', `translate(${(mid + x * Number(g.dataset.go)).toFixed(1)} 0)`)); }
const carView = (hop, card) => ({ car: carOf(hop), crowd: crowdOf(hop, card), ride: hop?.kind === 'ride' ? hop : null });
// Where you are: the stop's name and its lines, beside the corner map while you stand at one
function hereSign() {
  const el = $('v3here'), at = scene === 'stop' || scene === 'road' ? view.at : null, html = at ? plateHtml(at) : '';
  el.hidden = !html || $('v3board').classList.contains('on'); if (html && el.dataset.at !== at) { el.dataset.at = at; el.innerHTML = html; el.classList.toggle('key', LANDMARKS.has(at)); }
}
// The stop's plate: its name and the lines that stop there; a key station's is
// ringed in yellow.
function plateHtml(at) {
  if (!at || !net) return '';
  const fams = [...new Set((net.at.get(at) || []).map(l => l.mode === 'metro' ? 'M' : l.family))].sort((a, b) => (a === 'M') - (b === 'M') || String(a).localeCompare(String(b), 'en', { numeric: true })).slice(0, 6);
  return `<b>${esc(net.name(at).toUpperCase())}</b><span class="lines">${fams.map(f => `<i style="background:${inkOf(f)}">${esc(f)}</i>`).join('')}</span>`;
}
const inkOf = fam => { if (fam === 'M') return SKIN.metro; const l = board?.transit.layers.find(x => x.mode !== 'SUBWAY' && lineFamily(x.name) === fam); return l?.colour || '#52676d'; };

// ── the trams at the stop (look only) ─────────────────────────────────────
// `tram` is { model, family, halted, ghost }: the model's layer, the line's
// number on its front chip (a ghost has none), and the coral pulse when halted.
function setTram(t) {
  const el = $('v3tram'), was = tramIn; passed++; tramIn = !!(el && t) && !t.passing; if (was !== tramIn && scene === 'stop') place();
  if (!el) return; el.getAnimations().forEach(a => a.cancel());
  if (!t) { el.hidden = true; return; }
  const street = el.classList.contains('street');
  el.hidden = false; if (!street) el.style.backgroundImage = `url(scenes/stop/${fmt}/03-tram-${t.model}.webp)`; el.dataset.model = t.model;
  const chip = $('v3chip'), c = street ? Street.SIGN : ACT?.trams?.[t.model]?.[fmt];
  if (c) Object.assign(chip.style, { left: `${c[0] * 100}%`, top: `${c[1] * 100}%`, width: `${c[2] * 100}%`, height: `${c[3] * 100}%` });
  chip.textContent = t.ghost ? '' : (t.family || ''); chip.style.background = t.ghost ? 'transparent' : inkOf(t.family);
  chip.classList.toggle('halted', !!t.halted); el.classList.toggle('glow', !!t.ghost);
}
// The city goes on while you think (v4.1): a tram of a line that runs here comes by now and then, stops, and
// leaves. It is only scenery: nothing waits for it and nothing you do has to.
let passed = 0, passTimer = 0;
function passBy() {
  clearTimeout(passTimer); if (CALM || view.in?.kind !== 'street' || S?.halt) return;
  passTimer = setTimeout(async () => {
    const fams = [...new Set((net.at.get(view.at) || []).filter(l => l.mode !== 'metro').map(l => l.family))], idle = () => !busy && !boardOpen && scene === 'stop' && view.in?.kind === 'street' && !tramIn && !actorWant && !document.hidden;
    if (!fams.length || !idle()) return passBy();
    setTram({ model: 'artic', family: fams[Math.floor(performance.now()) % fams.length], passing: true }); const me = passed, el = $('v3tram');
    const go = (dir, ms) => new Promise(done => { const a = el.animate(Street.driveFrames(dir), { duration: ms, fill: 'forwards' }); a.onfinish = a.oncancel = done; });
    await go('in', 2600); if (passed !== me) return passBy(); await new Promise(d => setTimeout(d, 2200)); if (passed !== me) return passBy();
    await go('out', 2200); if (passed === me) setTram(null); passBy();
  }, 5200 + performance.now() % 2600);
}
// Drive along the track: in from up the line, or on and away. A Web Animation,
// so a tap finishes it.
function drive(dir) {
  const el = $('v3tram');
  if (dir === 'in' && el && !el.hidden && !el.classList.contains('glow')) sfx(el.dataset.model === 'museum' ? 'museum' : 'bell'); if (!el || el.hidden || CALM) { if (dir === 'out' && el) { el.hidden = true; tramIn = false; } return Promise.resolve(); }
  const ax = ACT?.axis?.[fmt] || [-0.866, 0.5], D = frameEl.offsetWidth * 0.9, off = `translate(${-ax[0] * D}px, ${-ax[1] * D}px)`, away = `translate(${ax[0] * D}px, ${ax[1] * D}px)`;
  const a = el.classList.contains('street') ? el.animate(Street.driveFrames(dir), { duration: dir === 'in' ? 1500 : 1300, fill: 'forwards' }) : el.animate(dir === 'in' ? [{ transform: off }, { transform: 'none' }] : [{ transform: 'none' }, { transform: away }],
    { duration: dir === 'in' ? 950 : 850, easing: dir === 'in' ? 'cubic-bezier(.15,.7,.25,1)' : 'cubic-bezier(.6,0,.85,.4)', fill: 'forwards' });
  // the tap that hurries it is its own: a later beat's skip is never cleared by this one finishing
  return new Promise(done => { let over = false; const end = () => { if (over) return; over = true; if (skip === end) skip = null; if (dir === 'out') { el.hidden = true; tramIn = false; if (scene === 'stop') place(); } a.cancel(); done(); };
    skip = end; a.onfinish = end; });
}

// The weather falls on the stop and on the board, never inside the car.
// SOMEBODY WALKS PAST (v6.14, life.js): in front of the picture, now and then, while you stand somewhere. Never on the
// map, never over a card, never twice at once, and not at all with reduced motion.
let walkN = 0, walkT = 0;
function streetLife() { clearTimeout(walkT); if (CALM || !TRIPS) return; const at = S?.at || '', sk = NIGHT ? 'night' : S?.weather || 'clear';
  walkT = setTimeout(() => { const box = $('v3front'), out = scene === 'stop' || (/^m-at-/.test(scene || '') && !/walk/.test(scene)); if (S && out && !document.hidden && !box.childElementCount && !$('v3board').classList.contains('on') && !stage.classList.contains('picking')) { const p = Life.passer(walkN, sk, at); box.innerHTML = p.svg; const el = box.firstElementChild, w = box.clientWidth, me = el.getBoundingClientRect().width, turn = p.back ? ' scaleX(-1)' : '';
    const a = el.animate([{ transform: `translateX(${p.back ? w + 20 : -me - 20}px)${turn}` }, { transform: `translateX(${p.back ? -me - 20 : w + 20}px)${turn}` }], { duration: p.ms * Math.max(1, w / 700), easing: 'linear' }); a.onfinish = a.oncancel = () => el.remove(); }
    walkN++; streetLife(); }, walkN ? Life.quietMs(walkN, sk, at) : 1600); }
function weather() {
  if (!walkT) streetLife();
  const w = S?.weather || 'clear', show = w !== 'clear' && (scene === 'stop' || scene === 'road' || /^m-at-/.test(scene || '') || $('v3board').classList.contains('on'));
  wxEl.className = show ? `${w} on` : w; hereSign();
  audio?.bed(show ? w : (NIGHT && !stage.hidden ? 'night' : null));
}

// ── loading ────────────────────────────────────────────────────────────────
let net = null, board = null, mini = null, S = null, still = null, PACK = null;
const getJson = async url => { const r = await fetch(url, { cache: 'no-store' }); if (!r.ok) throw new Error(`${url} ${r.status}`); return r.json(); };
const ready = (async () => {
  const play = $('play'); if (play) { play.disabled = true; play.textContent = 'LOADING HELSINKI…'; }
  // the ground (v3.8): the water, the streets, the quarters and the landmarks
  // the real-time board already drew — the journey's board stands on it now
  const [pack, ground, act, places] = await Promise.all([getJson('./cities/helsinki.json'), loadGround('./cities/ground/').catch(() => null), getJson('./scenes/stop/act1.json').catch(() => null), getJson('./scenes/street/street.json').catch(() => null)]); PLACES = places; warm(Street.files('lasipalatsi', NIGHT ? 'rain' : 'clear', places, NIGHT, (Runs.loadMemory().secrets?.order | 0) >= REVEALED)); warm(Street.files('lasipalatsi', NIGHT ? 'snow' : 'rain', places, NIGHT));
  net = J.network(buildRealHelsinki(pack)); ACT = act; PACK = pack;
  board = new HopBoard($('v3board'), { pack, ground, skin: SKIN, net }); board.label = tr;
  mini = new HopBoard($('v3minic'), { pack, water: ground?.water, skin: SKIN, net, detail: false }); mini.label = tr;
  board.stopsOf = mini.stopsOf = stopsOf; board.onFoot = mini.onFoot = streetPath(ground);
  if (play) { play.disabled = false; play.textContent = MODE.mode === 'mission' ? 'START THE ERRAND' : 'START SHIFT'; }
})().catch(err => { const p = $('play'); if (p) p.textContent = 'MAP LOAD FAILED'; console.error(err); throw err; });

// THE REAL WAY THERE (v6.14): the stops a ride calls at (stops.js), and the streets a walk follows (walkpath.js: the street
// map in the centre, the tram streets beyond it; a walk with neither is still a straight line). Each is worked out once.
const callsOf = new Map();
function stopsOf(hop) { if (hop?.kind !== 'ride' || !hop.line || !PACK) return null; const key = `${hop.line.sourceId}|${hop.from}|${hop.to}`; if (!callsOf.has(key)) callsOf.set(key, Stops.stopsAlong(PACK, hop.line.sourceId, board.hopPath(hop), net.name(hop.from), net.name(hop.to))); return callsOf.get(key); }
function streetPath(ground) { let g = null; const ways = new Map(), roads = ground?.streets?.roads; if (!roads) return null;
  return (a, b) => { const [x, y] = a.id < b.id ? [a, b] : [b, a], key = `${x.id}|${y.id}`; if (!ways.has(key)) { g ||= buildGraph(withTrams(roads, PACK.lines.filter(l => l.mode === 'TRAM' && l.path?.length > 1).map(l => l.path))); ways.set(key, walkPath(g, x, y)); } const w = ways.get(key); return !w || x === a ? w : [...w].reverse(); }; }

// ── the title card: Act 1, the ladder (runs.js) ───────────────────────────
const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];
const hhmm = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
function paintTitle() {
  // Toko on the title, as on every card (v3.18)
  const h1 = document.querySelector('#title .card h1'); if (h1 && !h1.querySelector('.face')) h1.insertAdjacentHTML('afterbegin', face('info'));
  const start = (RUN.startHour ?? 7) * 60, end = start + (RUN.shiftMin || J.SHIFT_SECONDS / 60);
  const set = (id, t) => { const e = $(id); if (e) e.textContent = t; };
  set('titleWhen', `Act 1 · Helsinki · ${hhmm(start)} · ${RUN.title}`);
  const body = document.querySelector('#title .cardBody p'); if (body) body.textContent = NIGHT && MODE.mode === 'run' ? 'After eleven the app has other customers. Do not ask what you carry.' : Box.SAID.brief[0];
  // v3.16: the run's roguelike rules, said once (strikes, the perk draft)
  const rules = J.strikesOf(RUN) ? ` ${COUNT[J.strikesOf(RUN)]}${SIDES ? ' strikes' : ' late drops'} and it is over.` : '';
  set('titleGoal', RUN.endless ? `Boxes keep coming until ${hhmm(end)}. ${COUNT[J.strikesOf(RUN)]} late ones and it is over. Stars at ${RUN.stars.join(', ')} boxes.`
    : `${COUNT[RUN.target] || RUN.target} boxes before ${hhmm(end)}.${rules}${RUN.kit?.press ? ` ${Box.SAID.room[0]}` : ''}`);
  // (v4.4) and what you know so far
  if (NIGHT && MODE.mode === 'run') { const k = knownOf(Runs.loadMemory().secrets), g = $('titleGoal'); if (k && g) g.insertAdjacentHTML('beforeend', ` <span class="knownN">SECRETS ${k}/${TOTAL}</span>`); }
  if (KIT) { const b = Bag.loadBag(); $('titleGoal')?.insertAdjacentHTML('beforeend', ` <span class="knownN bagN">BAG ${Bag.START.length + b.open}/${Bag.TOTAL}</span>`); }
  const n = $('shiftNo'); if (n) n.hidden = true;
  if (NIGHT) for (const id of ['title', 'end']) $(id).classList.add('late');
  if (HARD) Road.titleRoad($('title'), 'lasipalatsi');
  if (HARD) set('titleGoal', `The moped costs €${RUN.rent}. ${COUNT[RUN.target]} deliveries to earn it back.${rules}`);
  const all = Runs.loadRuns(), star = k => '★'.repeat(k) + '☆'.repeat(3 - k), row = $('mutRow');
  // (v3.26) the long shift sits after the ladder, opened by EASY; its line is its best, in jobs
  // and until EASY is done the ladder is the run you can play and what it opens, not a wall of locks
  const fresh = !all.easy?.done, ladder = [...Runs.RUNS, ...Runs.BESIDE].filter(r => !fresh || r.id === RUN.id || Runs.unlocked(r.id, all));
  // (v4.1; owner: "Beginning has too much text") the title is the picture, the name, one goal, the runs as
  // chips and START. What is not needed to start is behind MORE: the missions, the week, the log.
  if (row) row.innerHTML = `<div class="runChips${fresh ? ' solo' : ''}">${ladder.filter(r => Runs.unlocked(r.id, all)).map(r => { const rec = all[r.id];
    return `<a class="run${r.id === RUN.id ? ' on' : ''}" href="${Runs.runHref(r.id, location.search)}" data-run="${r.id}"${r.id === RUN.id ? ' aria-current="true"' : ''}><b>${esc(r.short || r.name)}</b><span class="runS" title="${rec.stars} stars">${r.endless ? (rec.best ? rec.best : '∞') : star(rec.stars)}</span></a>`; }).join('')}</div>`;
  const shut = [...Runs.RUNS, ...Runs.BESIDE].find(r => !Runs.unlocked(r.id, all)), key = shut && (Runs.BY_ID[shut.opens] || Runs.RUNS[Runs.RUNS.indexOf(shut) - 1]);
  $('titleMore').innerHTML = (shut ? `<p class="hint opensNext">${esc(shut.name)} opens when ${esc(key.name)} is done</p>` : '') + (fresh ? '' : bagAll() + `<div id="peopleBox">${peopleAll()}</div>` + missionList(all));
  // the daily, the week and LIVE are still the real-time game, and still the
  // reward for clearing NIGHT (owner: ladder first)
  const extras = Runs.extrasOpen(all);
  const dl = $('dailyLink'); if (dl) dl.hidden = !extras;
  const wl = $('weekLink'); if (wl) { wl.hidden = !extras; wl.textContent = 'OR THE WEEK · five shifts, rent due Friday'; }
  const ll = $('liveLink'); if (ll) ll.hidden = !extras || STORE;
  if (MODE.mode !== 'run') paintModeTitle(start, end);
  paintPlays(); mountMore(all);
}
// MISSIONS (v3.14, missions.js): the errands, the first open once EASY is done,
// each after the one before; a locked one says what opens it
function mountMore(all) {
  const box = $('titleMore'); if (!box) return;
  for (const id of ['weekLink', 'liveLink']) { const e = $(id); if (e) box.append(e); }
  let line = $('titleBtns'); if (!line) { line = document.createElement('div'); line.id = 'titleBtns'; line.className = 'btnRow'; box.before(line); }
  const any = box.querySelector(':scope > :not([hidden])'); $('moreBtn')?.remove(); if ($('langLink')) line.append($('langLink')); if (!any) return;
  line.insertAdjacentHTML('afterbegin', `<button class="btn ghost wide" id="moreBtn" type="button" aria-expanded="false" aria-controls="titleMore">${all.easy?.done ? 'MISSIONS AND MORE' : 'MORE'}</button>`);
  const b = $('moreBtn'); box.hidden = true;
  b.onclick = () => { const open = box.hidden; box.hidden = !open; b.setAttribute('aria-expanded', String(open)); document.querySelector('#title .card').classList.toggle('open', open); if (open) { paintMissionMap(); b.scrollIntoView({ block: 'start', behavior: CALM ? 'auto' : 'smooth' }); } };
}
// every thing there is, and how many are still to come (v5.0)
function bagAll() { const b = Bag.loadBag(), open = Bag.openIds(b.open);
  return `<p class="mutHead">THE BAG ${open.length}/${Bag.TOTAL}</p><div class="bagAll">${open.map(id => `<span title="${esc(tr(Bag.ITEMS[id].name[0]))}">${thingIcon(id, 34)}</span>`).join('')}${'<span class="shut"></span>'.repeat(Bag.TOTAL - open.length)}</div>`; }
// (v6.20) THE PEOPLE: whose door you have been to, what they told you, and where the rest of it waits
function peopleAll() {
  const known = Runs.memoryFor().doors || {}, ids = Object.keys(Box.DOORS), heard = k => Math.min(Box.PARTS, known[k] | 0), or = at => at.map(x => net.name(x)).join(' / ');
  if (!net) return '';                                   // the stops' names come with the map: painted again when it is here
  const row = (id, key, D) => { const n = heard(key), A = Box.DOORS[id]; return `<details class="ppl" data-who="${key}"><summary><img src="scenes/people/${id}.webp" alt="" width="40" height="40"><span><b>${esc(A.name)}</b><small>${esc(or(A.at))}</small></span><em aria-label="${n}/${Box.PARTS}">${'●'.repeat(n)}${'○'.repeat(Box.PARTS - n)}</em></summary>${D.story.slice(0, n).map(p => `<p>${esc(p[0])}</p>`).join('')}${n < Box.PARTS ? '<p class="hint">There is more. Be on time, and ask about it.</p>' : ''}</details>`; };
  const list = (keyOf, book) => { const met = ids.filter(id => heard(keyOf(id))), rest = ids.filter(id => !met.includes(id));
    return `${met.length}/${ids.length}</p><div class="people">${met.map(id => row(id, keyOf(id), book[id])).join('')}</div>${rest.length ? `<p class="hint">${met.length ? 'Somebody has a story here too. Be on time, and ask about it.' : 'Bring a box on time, and ask about it. Somebody has a story here:'}</p><div class="stillTo">${rest.map(id => `<span>${esc(or(Box.DOORS[id].at))}</span>`).join('')}</div>` : ''}`; };
  return `<p class="mutHead"><span>PEOPLE</span> ${list(id => id, Box.DOORS)}` + (ids.some(id => heard(nightKey(id))) ? `<p class="mutHead"><span>AFTER ELEVEN</span> ${list(nightKey, NIGHT_DOORS)}` : '');
}
function missionList(all = Runs.loadRuns()) {
  const ms = loadMissions(), easy = all.easy?.done, on = MODE.mode === 'mission' ? MODE.mission.id : null;
  // the map (v3.17) once there is somewhere to go: a pin per mission, the list below it says the same in words
  const map = MISSIONS.some(m => missionOpen(m.id, ms, easy)) ? '<div class="missionMap"><canvas id="missionMap" aria-hidden="true"></canvas></div>' : '';
  const today = map ? errandOf(dateKey()) : null, done = today && todayRecord(dateKey(), errandStore());
  const errand = today ? `<a class="btn ghost wide" id="errandLink" href="?errand">TODAY'S ERRAND · ${esc(today.name)}${done ? ' · DONE' : ''}</a>` : '';
  return `<p class="mutHead">MISSIONS</p>${map}${errand}<div class="runList missionList">${MISSIONS.map((m, i) => missionOpen(m.id, ms, easy)
    ? `<a class="run${m.id === on ? ' on' : ''}" href="?mission=${m.id}" data-mission="${m.id}"><span class="runG" aria-hidden="true">${m.glyph}</span><span class="runT"><b>${esc(m.name)}</b><small>${esc(m.title)} · ${m.steps.length} jobs</small></span><span class="runS">${ms[m.id].done ? '✓' : ''}</span></a>`
    : `<span class="run locked" data-mission="${m.id}" aria-disabled="true"><span class="runG" aria-hidden="true">🔒</span><span class="runT"><b>${esc(m.name)}</b><small>${i ? `finish ${esc(MISSIONS[i - 1].name)} to open` : 'finish MORNING to open'}</small></span></span>`).join('')}</div>`;
}
// The mission map: drawn once Helsinki is loaded, its open pin breathing while
// the title is up; a tap on a pin that is open plays it.
let pinBoard = null, pinLoop = 0;
async function paintMissionMap() {
  const cv = $('missionMap'); if (!cv) return;
  await ready; if (!cv.getClientRects().length) return;
  if (!pinBoard || pinBoard.canvas !== cv) pinBoard = new HopBoard(cv, { pack: PACK, water: board.water, skin: SKIN, net, detail: false });
  pinBoard.label = tr; pinBoard.resize();
  const ms = loadMissions(), easy = Runs.loadRuns().easy?.done, on = MODE.mode === 'mission' ? MODE.mission.id : null;
  const pins = MISSIONS.map(m => { const open = missionOpen(m.id, ms, easy), done = ms[m.id].done;
    return { id: m.id, at: m.start, glyph: m.glyph, state: done ? 'done' : open ? 'open' : 'locked', label: m.name, on: m.id === on }; });
  let spots = [];
  cancelAnimationFrame(pinLoop);
  const frame = now => { if (!cv.isConnected) return; spots = pinBoard.drawPins({ pins, t: now / 1600 }); cv.dataset.pins = spots.map(p => `${p.id}:${p.state}:${Math.round(p.x)}:${Math.round(p.y)}`).join(' ');
    if (!CALM && pins.some(p => p.state === 'open') && !$('title').hidden) pinLoop = requestAnimationFrame(frame); };
  frame(performance.now());
  cv.onclick = e => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    const hit = spots.filter(p => p.state !== 'locked').map(p => ({ p, d: Math.hypot(p.x - x, p.y - y) })).sort((a, b) => a.d - b.d)[0];
    if (hit && hit.d < 30) location.href = `?mission=${hit.p.id}`; };
}
// YOUR PLAY LOG (v3.21, js/playlog.js): what this device has played, as text to read and to copy back
function paintPlays() {
  const row = $('titleMore'), sessions = PL.load(); if (!row || !sessions.length) return;
  row.insertAdjacentHTML('beforeend', `<button class="btn ghost wide" id="playsBtn" type="button">YOUR PLAY LOG · ${sessions.length}</button><div class="dailyBox" id="playsBox" hidden><pre class="shareText playsText">${esc(PL.report(sessions, BUILD_VERSION))}</pre><button class="btn prime wide" id="playsCopy" type="button">COPY THE LOG</button><p class="hint">Kept on this device only. Paste it to the developer to tune the game.</p></div>`);
  $('playsBtn').onclick = () => { $('playsBox').hidden = !$('playsBox').hidden; };
  $('playsCopy').onclick = async () => { try { await navigator.clipboard.writeText(PL.report(PL.load(), BUILD_VERSION)); $('playsCopy').textContent = 'COPIED'; } catch { $('playsCopy').textContent = 'SELECT AND COPY'; } };
}
// the session being played, and where it is written down at the end (or when the page is left)
let play = null;
function endPlay(over) {
  if (!play) return; const p = play; play = null;
  PL.close(p, { done: S?.done || 0, target: S?.target || 0, late: S?.late || 0, strikes: S?.strikes || 0, failed: !!S?.failed, score: S?.score || 0, quit: !over, state: S ? J.stateOf(S) : null });
  const all = PL.load(); all.push(p); PL.save(all);
  try { globalThis.TokoPlayLog?.logPlay?.('tokomove', 'shift', PL.line(p)); } catch {}   // the arcade's shared log, when the cabinet has loaded it (never a path out of the game: itch carries none)
}
addEventListener('pagehide', () => { if (play && S && S.phase !== 'end') endPlay(false); });
// The daily and the week on the title card: what this shift is, what stands.
function paintModeTitle(start, end) {
  const set = (id, t) => { const e = $(id); if (e) e.textContent = t; };
  for (const id of ['dailyLink', 'weekLink', 'liveLink']) { const e = $(id); if (e) e.hidden = true; }
  const row = $('mutRow'); $('titleMore').innerHTML = '';
  if (MODE.errand) {
    // today's errand (v3.17): the day's mission, the same for everyone; the first finish stands
    set('titleWhen', `Errand ${MODE.number} · ${MODE.label} · ${MODE.mission.name}`);
    set('titleGoal', `The same errand for everyone today. ${MODE.mission.blurb} Two late drops and it is lost. Your first finish stands.`);
    const rec = todayRecord(MODE.key, errandStore());
    if (row) row.innerHTML = (rec ? `<p class="mutHead">TODAY'S STANDS</p><div class="dailyBox"><p class="dailyGrid">${esc(rec.text.split('\n')[1])}</p><p class="hint">Play it again for practice; it will not count.</p></div>` : '')
      + `<p class="hint mutBlurb"><a href="?">← the runs</a></p>`;
    const p = $('play'); if (p) p.textContent = 'START THE ERRAND';
    return;
  }
  if (MODE.mode === 'mission') {
    set('titleWhen', `Mission · ${MODE.mission.name} · ${hhmm(start)}`);
    set('titleGoal', `${MODE.mission.blurb} ${COUNT[RUN.target]} jobs. Two late drops and it is lost.`);
    if (row) row.innerHTML = `<p class="hint mutBlurb"><a href="?">← the runs</a></p>`;
    $('titleMore').innerHTML = missionList();
    const p = $('play'); if (p) p.textContent = 'START THE ERRAND';
    return;
  }
  if (MODE.mode === 'daily') {
    set('titleWhen', `Daily ${MODE.number} · ${MODE.label} · ${hhmm(start)}`);
    set('titleGoal', `The same boxes and the same bag for everyone today. Your first finish stands.`);
    const rec = todayRecord(MODE.key);
    if (row) row.innerHTML = rec ? `<p class="mutHead">TODAY'S STANDS</p><div class="dailyBox"><p class="dailyGrid">${esc(dailyShare(MODE, rec.results, rec.target || RUN.target, rec.score).split('\n')[1])}</p><p class="hint">Play it again for practice; it will not count.</p></div>` : '';
    return;
  }
  const w = MODE.week;
  if (W.isOver(w)) {
    const v = W.verdict(w);
    set('titleWhen', `Week ${w.seed} · over`); set('titleGoal', v.paid ? `The rent is paid, with €${v.over} over.` : `The week came up €${-v.over} short of the rent.`);
    const play = $('play'); if (play) { play.textContent = 'A NEW WEEK'; play.dataset.newWeek = '1'; }
  } else {
    const p = W.pace(w);
    set('titleWhen', `Week ${w.seed} · ${MODE.day.name} · ${hhmm(start)}`);
    set('titleGoal', `${MODE.day.name[0] + MODE.day.name.slice(1).toLowerCase()} of five. €${p.total} of the €${W.rentOf(w)} rent${p.done ? (p.need ? `, about €${p.perDay} a shift to go` : ', and the rent is covered') : ''}.`);
  }
  if (row) row.innerHTML = `<p class="mutHead">THE WEEK</p><div class="weekStrip">${W.DAY_NAMES.map((d, i) => { const sh = w.shifts[i];
    return `<span class="wd${i === w.day ? ' now' : ''}${sh ? ' done' : ''}"><b>${d.slice(0, 3)}</b><i>${sh ? `€${sh.euros}` : i === w.day ? 'today' : '·'}</i></span>`; }).join('')}</div>`;
}

// ── the HUD: one pill and one strip ────────────────────────────────────────
let shownMin = null, rollTimer = 0, shownEur = 0, eurTimer = 0, shownDone = 0;
const roll = (from, to, ms, paint, timerSet) => { const t0 = performance.now(); const id = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / ms), v = Math.round(from + (to - from) * (1 - (1 - k) ** 2)); paint(v); if (k >= 1) clearInterval(id); }, 30); timerSet(id); };
function paintHud() {
  const s = S, clock = $('v3clock'), mins = (RUN.startHour ?? 7) * 60 + Math.floor(s.clock / 60);
  $('v3wxg').textContent = s.weather !== 'clear' ? WX[s.weather]?.glyph || '' : ''; $('v3wxg').title = WX[s.weather]?.name || '';
  // the clock ROLLS to its new time (art bible: transitions/hud-clock-roll)
  clearInterval(rollTimer);
  if (shownMin == null || CALM || mins - shownMin > 90 || mins < shownMin) { shownMin = mins; clock.textContent = hhmm(mins); }
  else { const from = shownMin; roll(from, mins, Math.min(900, 120 + (mins - from) * 40), m => { clock.textContent = hhmm(m); }, id => { rollTimer = id; }); shownMin = mins; }
  // the money rolls too, and bumps when it goes up
  const eur = $('v3eur'); clearInterval(eurTimer);
  if (CALM || s.score === shownEur) eur.textContent = euros(s.score);
  else { const up = s.score > shownEur; roll(shownEur, s.score, 700, v => { eur.textContent = euros(v); }, id => { eurTimer = id; }); if (up) { eur.classList.remove('up'); void eur.offsetWidth; eur.classList.add('up'); } }
  shownEur = s.score; eur.classList.toggle('owe', s.score < 0);
  const fresh = s.results.length > shownDone; shownDone = s.results.length;
  // (v3.26) the long shift has no last dot: the jobs so far (the last nine, with the count before them) and the one under way
  const dots = s.run.endless ? s.results.length + 1 : s.target, from = s.run.endless ? Math.max(0, dots - 10) : 0;
  $('v3dots').innerHTML = (from ? `<b class="dotN">${s.results.length}</b>` : '') + Array.from({ length: dots - from }, (_, k) => { const i = from + k, d = i < s.results.length ? (s.results[i] === 'late' ? '<i>●</i>' : '●') : s.boss && i === s.target - 1 ? '<span class="bossDot">◆</span>' : '○'; return fresh && i === s.results.length - 1 ? `<span class="pop">${d}</span>` : d; }).join('') + '<i class="x">✕</i>'.repeat(SIDES ? s.sold + s.lost : 0);
  const ring = $('v3ring'), job = s.job, left = J.timeLeft(s);
  if (job) { const p = Math.max(0, Math.min(1, left / job.limit)); ring.style.setProperty('--p', String(Math.round(p * 100))); ring.style.setProperty('--ring', p < 0.3 ? '#e2683c' : (NIGHT ? '#7ad3b0' : '#233d4d')); ring.innerHTML = parcelHtml(job.cargo, { max: 17 }); }
  else { ring.style.setProperty('--p', '0'); ring.innerHTML = ''; }
  // the strip: the job, where it goes, what it pays, how long it has
  const strip = $('v3strip');
  if (job) { strip.hidden = false; const pays = Math.round(job.fee * job.mult);
    const sealed = !dropOf(job), hers = J.raceLeft(s), race = hers != null && hers < left ? `<span class="left race">beat her ${watch(hers)}</span>` : '';   // whichever clock runs out first
    strip.innerHTML = `${parcelHtml(job.cargo, { max: 15 })}${job.regular ? `<span class="what">${esc(job.regular.name)}</span>` : ''}<span class="to" aria-hidden="true">→</span><b>${sealed ? `${tr('RIDE THE')} ${esc(job.sealed.family)}` : esc(net.name(job.to).toUpperCase())}</b><span class="fee">€${pays}</span>${race || `<span class="left${left < 0 ? ' late' : ''}">${left < 0 ? `late by ${watch(-left)}` : `${watch(left)} left`}</span>`}`; }
  else strip.hidden = true;
  // the errand under way: where, and what is waiting there (it goes on arrival, or when you turn back)
  const chip = $('v3side'), t = s.detour?.on && s.at !== s.detour.to ? s.detour : null; chip.hidden = !t;
  if (t) { const was = Number(chip.dataset.cut) || 0; chip.dataset.cut = t.cut; chip.innerHTML = `<span aria-hidden="true">◆</span><b>${esc(net.name(t.to).toUpperCase())}</b><span>€${t.cut}</span>`; chip.classList.toggle('up', !!(was && t.cut > was)); } else chip.dataset.cut = 0;
  // HARD LIFE: the cold, in the same place (no errands on that run)
  if (HARD) { const top = s.coldMax, n = s.chill; chip.hidden = false; chip.classList.add('cold'); chip.classList.toggle('near', n >= top - 1); chip.setAttribute('aria-label', `cold ${n} of ${top}`);
    chip.innerHTML = `<span aria-hidden="true">❄</span>${Array.from({ length: top }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}`; }
  paintBag();
  fitTop();
}
// THE BAG ON SCREEN (v5.0): what is in it, in the order it was packed. A thing that pays jumps and says how much
let bagShown = 0;
function paintBag() { const el = $('v3bag'), bag = S.bag || []; el.hidden = !bag.length; if (el.childElementCount === bag.length) return;
  el.innerHTML = bag.map((id, i) => `<span class="bt${i >= bagShown ? ' in' : ''}" data-thing="${id}">${thingIcon(id, 34)}</span>`).join(''); bagShown = bag.length; el.setAttribute('aria-label', bag.map(id => tr(Bag.ITEMS[id].name[0])).join(', ')); }
function popBag(list) { if (!list?.length) return; sfx('coin');
  list.forEach(({ id, eur }, i) => setTimeout(() => { const e = $('v3bag').querySelector(`[data-thing="${id}"]`); if (!e) return; e.querySelector('b')?.remove(); e.classList.remove('pay', 'in'); void e.offsetWidth; e.classList.add('pay'); e.insertAdjacentHTML('beforeend', `<b>+€${eur}</b>`); const b = e.lastElementChild; setTimeout(() => b.remove(), 1700); }, CALM ? 0 : i * 420)); }
// The pill lives between two corners it does not own: the arcade's HUB button
// top-left and ♪ top-right. A fixed margin fitted the day's pill and put the
// night's — five jobs and the weather — under the HUB button, and nothing fits
// a 320px phone at full size. So it is MEASURED: centred if it clears both,
// slid if it fits but not centred, and scaled down only when it cannot fit.
function fitTop() {
  const pill = $('v3pill'), snd = $('v3sound'); if (!pill || !snd || stage.hidden) return;
  pill.style.transform = '';
  const box = $('v3top').getBoundingClientRect(), W = box.left * 2 + box.width, home = document.querySelector('.arcade-home'), hr = home?.getBoundingClientRect();
  const L = hr && hr.width ? hr.right + 6 : 8, R = Math.min(snd.getBoundingClientRect().left - 6, box.right - 4), w = pill.offsetWidth;
  const x0 = (W - w) / 2, x1 = x0 + w;
  if (x0 >= L && x1 <= R) return;
  if (w <= R - L) { pill.style.transform = `translateX(${Math.round(x0 < L ? L - x0 : R - x1)}px)`; return; }
  const k = Math.max(0.6, (R - L) / w);
  pill.style.transform = `translateX(${Math.round((L + R) / 2 - W / 2)}px) scale(${k.toFixed(3)})`;
}

// ── the card ───────────────────────────────────────────────────────────────
// Prices read as a stopwatch, "+6:00": the classic deck's "+40 s" scaled to a
// tram ride would be "+1260 s", which nobody can compare at a glance. Under
// the label, the STAKES (ACT1.md §3): the odds as a word, then what is won,
// then what is lost — "maybe ×1.3 · or +3:00".
// What is left on the job is told the same way, to the second: rounded up to a
// minute, a +9:00 tram "fitted" 9 min left and was late. No time, no price.
const watch = sec => { const s = Math.floor(sec); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
// THE ONE NUMBER (v4.1; owner: "too much text and not as good UI"). A button used to carry its price, the
// whole way in words, the odds, the win and the loss, three small lines of it. It comes down to one number
// now: minutes to the drop for a way there, the money for money, else what it costs you in time. Under it,
// only a catch: too late, a risk and what it can cost, a price besides.
// "Late" is the model's word, never read off the rounded minutes, and what fits never reads as longer
// than the clock beside it.
const verdict = w => (!w ? '' : w.ends ? 'the shift ends first' : w.late ? 'too late' : w.her ? 'she gets there first' : '');
const wayMin = w => Math.max(1, Math.min(w.late ? Infinity : Math.floor(J.timeLeft(S) / 60), Math.ceil(w.total / 60)));
const mins = sec => (sec < 60 ? `−${Math.ceil(sec)} s` : `−${Math.ceil(sec / 60)} min`);   // (v6.0) off the time you have left
const deci = t => (LANG === 'fi' ? String(t).replace('.', ',') : String(t));
let feeNow = 0;                                                        // what the box in hand pays, as the card was dealt
// the model's own shorthand, as it is said: +3:00 is minutes off your clock, ×1.2 is euros on this box
const plain = c => { if (/★$/.test(c)) return deci(c); const m = /^\+(\d+):(\d\d)$/.exec(c), k = /^clock ×([\d.]+)$/.exec(c), f = /^×([\d.]+)$/.exec(c), both = /^€(\d+) ×([\d.]+)$/.exec(c);
  if (m) return mins(Number(m[1]) * 60 + Number(m[2])); if (k) return Number(k[1]) < 1 ? 'less time' : 'more time'; if (both) return `€${Math.round(both[1] * both[2])}`;
  if (f && feeNow) { const d = Math.round(feeNow * (Number(f[1]) - 1)); return d < 0 ? `−€${-d}` : `+€${Math.max(1, d)}`; } if (f) return `${Math.round(Number(f[1]) * 100)}% of the pay`;
  return c === 'opens something' ? Box.SAID.forgood[0] : c; };
// how a way stands against the clock: the one thing a button about time has to say
const room = w => { if (!w || w.total == null) return null; if (w.ends) return ['no', 'the shift ends first']; const left = (w.limit ?? J.timeLeft(S)) - w.total;
  if (w.late || left < 0) return ['no', `${Math.max(1, Math.ceil(-left / 60))} min late`]; if (w.her) return ['no', 'she gets there first']; const n = Math.floor(left / 60); return ['ok', n ? `${n} min to spare` : 'just in time']; };
function sayOption(c, o) {
  const sub = [], num = { t: '', k: '' }, P = (t, k = '') => sub.push(`<span class="p ${k}">${esc(t)}</span>`), st = o.stakes;
  if (c.kind === 'bag' || c.kind === 'door') {                                                  // a thing: what it does, and whether it goes with the ones you have
    if (o.cost) Object.assign(num, { t: `−€${o.cost}`, k: 'no' }); else if (o.cash) Object.assign(num, { t: `+€${o.cash}`, k: 'up' }); else if (o.ask) Object.assign(num, { t: `${o.part}/${Box.PARTS}`, k: 'part' });
    if (o.thing) { P(Bag.lineOf(o.thing, S.bag)); if (o.colour !== 'gold' && Bag.count(S.bag, o.colour) > 0) P(Box.SAID.match[0], 'pays'); } else if (o.coffee) P('a strike less'); else if (o.ask) P(st.sure[0], 'pays');
    return { num, sub: sub.join('') }; }
  if (c.kind === 'plan' && !o.kiosk) {                                                          // a box: the clue, how far it is and how long you get, and who is at the door
    Object.assign(num, { t: /^€\d+/.exec((st.sure || st.win)[0])[0], k: 'up' }); if (st.odds) num.t = plain(st.win[0]); const away = o.way ? Math.max(1, Math.ceil(o.way.total / 60)) : 0, have = Math.floor(o.limit / 60);
    if (TRIPS) return { num, clue: o.clue, sub: (o.way ? `<span class="p">${away} min away</span>, <span class="time${o.way.late ? ' no' : ''}">you have ${have}</span>` : `<span class="p">${Box.SAID.ride[0]}</span>, <span class="time">you have ${have} min</span>`)
      + (o.far ? ` <span class="tagN rule">${esc(o.far)}</span>` : '') + (o.rule ? ` <span class="tagN rule">${esc(o.rule)}</span>` : '') + (st.odds ? ` <span class="tagN no">${esc(st.odds)}</span>` : '') + (o.who?.more ? ` <span class="tagN pays">${esc(o.who.name)} again</span>` : '') };
    return { num, clue: o.clue, sub: (o.way ? `<span class="p">${Math.max(1, Math.ceil(o.way.total / 60))} min away</span><span class="p time${o.way.late ? ' no' : ''}">${Math.floor(o.limit / 60)} min to get there</span>` : `<span class="p">${Box.SAID.ride[0]}</span><span class="p time">${Math.floor(o.limit / 60)} min to get there</span>`)
      + (o.rule ? `<span class="p rule">${esc(o.rule)}</span>` : '') + (st.odds ? `<span class="p">${esc(st.odds)}</span>` : '') + (o.who?.more ? `<span class="p pays">${esc(o.who.name)} again</span>` : '') }; }
  const win = (st?.sure || st?.win || []).filter(x => x !== 'fine' && !/min (that way|clock)$/.test(x)).map(plain), lose = (st?.lose || []).map(plain);
  const take = re => { const i = win.findIndex(x => re.test(x)); return i < 0 ? null : win.splice(i, 1)[0]; };
  const drop = take(/^\d+ min to the drop$/), money = take(/^[+−]?€\d+( or nothing)?$/), offer = c.kind === 'dispatch' && o.way;
  if (offer && !sub.length) { P(`${Math.max(1, Math.ceil(o.way.total / 60))} min away`); P(`${Math.floor(o.limit / 60)} min to get there`, `time${o.way.late ? ' no' : ''}`); take(/^(less|more) time$/); }
  else { const r = room(o.way); if (r) P(r[1], r[0]); }
  if (o.hop?.to && S.job && !o.hop.moped && o.hop.kind !== 'back' && !o.hop.hops && o.hop.to !== (S.detour?.on ? S.detour.to : dropOf(S.job)) && (S.detour?.on || dropOf(S.job))) P('then change');
  if (o.hop?.foot && o.hop.via.length) P(`you pass ${net.name(o.hop.via[Math.floor(o.hop.via.length / 2)])}`);
  if (o.hop?.full) P('the first one is full');
  if (o.mob) sub.push('<b class="p mob">zombies there</b>');
  if (TRIPS && o.hop?.hops) { const calls = board.hopsOf(o.hop, S.at).reduce((n, h) => n + Math.max(0, (stopsOf(h)?.length || 1) - 1), 0); if (calls) P(calls === 1 ? '1 stop' : `${calls} stops`); }   // (v6.14) the real ones
  const pay = (n, why) => sub.push(`<span class="p ${n > 0 ? 'pays' : 'costs'}">${n > 0 ? '+' : '−'}€${Math.abs(n)} <span>${esc(why)}</span></span>`);
  if (o.bag) pay(o.bag, 'from your bag');
  if (o.sky) { pay(o.sky.eur, o.sky.chip); if (o.sky.slip) P(o.sky.slip.chip, 'risk'); }            // what this sky does to that way (sky.js)
  if (o.hop?.kind === 'moped') P(o.hop.indoors ? 'too cold: 6 min indoors' : o.hop.step ? `❄ ${o.hop.step > 0 ? '+' : '−'}${Math.abs(o.hop.step)}` : 'no colder', o.hop.indoors ? 'frozen' : '');
  if (o.hop && (o.way?.total != null || !dropOf(S.job))) num.t = `${o.way?.total != null ? wayMin(o.way) : Math.max(1, Math.ceil(o.price / 60))} min`;                               // a way there
  else if (money && (!st?.odds || c.rival)) { const [m, rest] = /^(€\d+) (or nothing)$/.exec(money)?.slice(1) || [money]; num.t = m; num.k = /^−/.test(m) ? 'no' : 'up'; if (rest) win.unshift(rest); }
  else if (drop) num.t = drop.replace(' to the drop', '');
  else if (o.price > 0) Object.assign(num, { t: mins(o.price), k: 'no' });
  if (money && !num.t.startsWith(money.split(' ')[0])) win.unshift(money);
  if (o.price > 0 && !o.hop && num.t !== mins(o.price)) win.push(mins(o.price));
  if (st?.odds) { const odd = Box.SAID[st.odds]?.[0];                                             // a risk: how often it works and what you get, then what if it does not
    sub.push(`<span class="p if"><em class="${st.odds === 'long shot' ? 'long' : esc(st.odds)}">${esc(odd || st.odds)}</em>${win.length ? `<span>: </span>${win.map(x => `<span>${esc(x)}</span>`).join(', ')}` : ''}</span>`);
    if (lose.length) sub.push(`<span class="p or"><span>${Box.SAID.ifnot[0]}</span>: ${lose.map(x => `<span>${esc(x)}</span>`).join(', ')}</span>`); }
  else for (const w of win) P(w, /^\+€/.test(w) ? 'pays' : /^−/.test(w) ? 'costs' : '');
  if (TRIPS && c.kind === 'story' && !sub.length && !num.t) P('costs nothing', 'nil');
  return { num, fx: TRIPS, sub: sub.join('') };
}
// (v6.9) whose words they are: the face of whoever is talking (tools/cut_people.py), or the box that did it. Two of the twelve have no painted face yet, and get their letter
const FACES = new Set(['docker', 'student', 'new-parent', 'pensioner', 'nurse', 'musician', 'office', 'grandfather', 'artist', 'twins', 'shopkeeper', 'teenager']);
const headOf = ({ who, box }, px = 56) => box ? `<span class="evFace evCrate">${boxPicture(BOX_OF[box], px)}</span>` : FACES.has(who) ? `<img class="evFace evWho" src="scenes/people/${who}.webp" alt="" width="${px}" height="${px}">` : `<i class="evFace evWho">${esc(Box.DOORS[who]?.name[0] || '')}</i>`;
const whoSays = (c, r) => (c?.kind === 'story' && (c.who || c.box)) || (c?.kind === 'door' && r?.told) ? c : c?.icon;
const face = (mood, px = 44) => { const url = moodFace(mood), disc = (MOODS[mood] || MOODS.info).disc; return url ? `<img class="evFace" src="${url}" alt="" width="${px}" height="${px}">` : `<i class="evFace" style="background:${disc}"></i>`; };
// THE APP (v4.2, app.js): its mark, its rating of you, and what it says on this card: a rule the first
// time it matters (kept, so never again), else a remark. A card painted twice says the same thing twice.
// the box, open, at the door
const boxIcon = () => '<svg class="boxOpen" width="44" height="44" viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="13" fill="#15262b"/><path d="M12 24h24v14H12Z" fill="#e0b070"/><path d="M12 24 6 17l12-1 6 8 6-8 12 1-6 7Z" fill="#f3cd92"/><path d="M24 15V8M17 14l-3-5M31 14l3-5" stroke="#ffe06a" stroke-width="2.6" stroke-linecap="round"/></svg>';
const vie = () => `<i class="vie" aria-hidden="true">${App.APP.letter}</i>`;
const starsHtml = n => `<span class="vieStars" role="img" aria-label="${n} of 5 stars">${[1, 2, 3, 4, 5].map(i => `<i class="${i > n ? 'off' : ''}">★</i>`).join('')}</span>`;
// a review quotes what was inside: “A love letter, laminated. Finally.”
const quote = (inside, says) => { const c = tr(inside); return `“${c[0].toUpperCase()}${c.slice(1)}. ${tr(says)}”`; };
let heard = new Set(), dealt = '', appSays = { tip: null, note: null }, appKeeps = App.loadApp(), shownRating = 5;
function appSpeaks(c) {
  const tip = App.tipFor(S, c, appKeeps.tips);
  if (tip) appKeeps = App.keepApp({ tips: { [tip.id]: 1 } });
  appSays = { tip: tip?.text || null, note: tip ? null : App.noteFor(S, c, heard) };
  if (appSays.note) heard.add(appSays.note);
}
function ratingChip() {
  const r = App.showRating(App.ratingOf(S)), was = App.showRating(shownRating); shownRating = App.ratingOf(S);
  return `<span class="vieStar${Number(r) > Number(was) ? ' up' : Number(r) < Number(was) ? ' down' : ''}" aria-label="rating ${deci(r)}">${deci(r)} ★</span>`;
}
// THE HEADING (v6.0; owner: "It's hard to understand what I'm doing or choosing"): which of the four steps this is, and
// which box; and once, at the start, what the last box will be
const heading = c => `<span class="evAt evStep"><b>${Box.STEPS[c.step][0]}</b>${c.step === 'pack' || c.nth == null ? '' : `<i>BOX ${c.nth}${c.of ? ` OF ${c.of}` : ''}</i>`}</span>`;
const ahead = c => { if (!S.boss || S.boss.gone || !(c.why === 'pack' || (c.kind === 'plan' && !S.log.length))) return ''; const B = Bag.BOSSES[S.boss.id]; return `<p class="evNote bossRule">${bossIcon(S.boss.id, 22)}<span><b>THE LAST BOX</b> <span>${esc(B.name[0])}.</span> <span>${esc(B.rule[0])}</span></span></p>`; };
// a way's name, each part of it in the colour it has on the map
const wayName = o => { const hs = o.hop?.hops; if (!hs?.length) return `<span>${esc(o.label)}</span>`; const words = o.label.split(' + '), firsts = hs.filter((h, j) => !j || J.wordOf(h) !== J.wordOf(hs[j - 1]));
  return words.map((w, i) => `<span class="wy"><i class="${firsts[i]?.kind === 'ride' ? '' : 'ft'}" style="--ink:${firsts[i]?.kind === 'ride' ? board.inkOf(firsts[i]) : 'currentColor'}"></i><span>${esc(w)}</span></span>`).join('<span class="plus"> + </span>'); };
// (v6.14) aboard, the card says where the tram is standing: the line, the stop, and how far along you are
const onLine = c => { const h = pendingHop; if (!TRIPS || c.kind !== 'story' || h?.kind !== 'ride') return ''; const st = stopsOf(h), at = st.find(x => Math.abs(x.at - pendingAt) < 1e-6), { ink, no } = lineMark(h); return `<div class="onLine"><span class="lb" style="background:${ink}">${esc(no)}</span><b>${esc(at ? at.name : `→ ${net.name(h.to)}`)}</b>${railHtml(h, pendingAt)}</div>`; };
// THE GOAL (v6.14): the money for the third star and how much of it you have, before the first box and at every door
const goalHtml = () => { if (MODE.mode === 'week') { const w = MODE.week, r = W.rentOf(w), t = W.total(w) + Math.max(0, S.score); return `<span class="goal"><span class="gt"><span>Rent on Friday</span><b>€${t}/${r}</b></span><span class="gb"><i style="--w:${Math.min(100, Math.round(t / r * 100))}%"></i></span></span>`; }
  const par = RUN.par, late = SIDES ? S.strikes : S.late; if (RUN.endless) { const k = RUN.stars.findIndex(n => S.done < n), n = RUN.stars[k]; return n ? `<span class="goal"><span class="gt"><span>${n} boxes: ${'★'.repeat(k + 1)}</span><b>${S.done}/${n}</b></span><span class="gb"><i style="--w:${Math.round(S.done / n * 100)}%"></i></span></span>` : ''; }
  if (!TRIPS || !par || !(MODE.mode === 'run' || MODE.mode === 'daily')) return ''; const got = Math.max(0, S.score);
  return `<span class="goal"><span class="gt"><span>${late ? 'One came late: the third star is gone' : got >= par ? 'Enough for ★★★. Stay on time.' : `€${par} and never late: ★★★`}</span><b>€${got}</b></span>${late ? '' : `<span class="gb"><i style="--w:${Math.min(100, Math.round(got / par * 100))}%"></i></span>`}</span>`; };
function paintCard(c) {
  const key = `${S.log.length}:${c.kind}:${c.id || ''}:${c.text}`;
  feeNow = S.job ? S.job.fee * S.job.mult : 0;
  if (key !== dealt) { dealt = key; appSpeaks(c); sfx(c.kind === 'halt' || c.rival ? 'event' : 'deal'); }
  const app = App.isApp(c), says = app ? appSays.tip || appSays.note : null, tip = !app && appSays.tip ? `<p class="vieTip">${vie()}<span>${esc(appSays.tip)}</span></p>` : '';
  const cls = (o, i) => o.tier === 'very' ? 'evVery' : o.tier === 'special' ? 'evSpecial' : i === 0 && !TRIPS ? 'evPrimary' : 'evGhost';   // (v6.14) the first of three is not the right one: it looks like the others
  const star = o => o.tier ? `<span class="evStar" title="${o.tier === 'very' ? 'very special' : 'special'}">${o.tier === 'very' ? '✦' : '★'}</span>` : '';
  setPanel(`<section${app ? ' data-app' : ''} class="eventCard mood-${esc(c.mood)}" data-kind="${c.kind}"${c.kind === 'route' && S.detour?.fresh ? ' data-word="1"' : ''}${c.id ? ` data-card="${c.id}"` : ''}>${tip}${onLine(c)}<div class="evHead">${TRIPS && c.kind === 'plan' ? '' : c.boss ? bossIcon(c.boss, TRIPS ? 96 : 44) : app ? `<span class="vieBox">${vie()}${ratingChip()}</span>` : c.icon ? secretIcon(c.icon) : c.kind === 'story' && (c.who || c.box) ? headOf(c) : c.kind === 'door' ? boxIcon() : face(c.mood)}<div class="evText">${heading(c)}<b class="evLine">${esc(c.text)}</b>${app && appSays.tip ? '' : ahead(c)}${says ? `<p class="evNote">${esc(says)}</p>` : ''}${c.step === 'pack' ? goalHtml() : ''}</div></div>${c.kind === 'story' && TRIPS ? '<p class="evAsk">What do you do?</p>' : ''}<div class="evOpts evStack">${c.options.map((o, i) => { const { num, sub, clue, fx } = sayOption(c, o);
    return `<button class="evBtn ${cls(o, i)} eventOpt" type="button" data-i="${i}"${o.tier ? ` data-tier="${o.tier}"` : ''}>${o.thing ? `<span class="evThing">${thingIcon(o.thing, 36)}</span>` : o.size && TRIPS ? `<span class="evBox">${boxPicture(o.way ? BOX_OF[o.cargo] : 'noaddress', 84)}</span>` : ''}<span class="evName">${o.thing || o.size || o.hop?.hops ? '' : star(o)}${wayName(o)}</span>${clue ? `<span class="evClue">${esc(clue)}</span>` : ''}${num.t ? `<span class="evNum ${num.k}"${o.colour ? ` style="--c:${Bag.COLOURS[o.colour].deep}"` : ''}>${esc(num.t)}</span>` : ''}${sub ? `<small class="evSub${fx ? ' fx' : ''}">${sub}</small>` : ''}</button>`; }).join('')}</div></section>`);
  const armed = performance.now() + 300;
  panel.querySelectorAll('.eventOpt').forEach(b => b.addEventListener('click', () => { if (performance.now() >= armed) pick(Number(b.dataset.i)); }));
  stage.classList.toggle('picking', TRIPS && (c.kind === 'plan' || c.kind === 'dispatch')); stage.classList.toggle('ways', TRIPS && c.kind === 'route'); padGlyphs();
}

// Where the drop is — unless the parcel is sealed and its label has not made
// sense yet (ACT1.md §11): the strip, the corner map and the board all ask here.
const dropOf = job => job && !(job.sealed && !job.sealed.revealed) ? job.to : undefined;
// The errand on the map (v4.0): its pin while it is asked for and while you are on the way,
// and with the question, the two ways with their minutes. At the place itself only the drop is left.
const sideOf = c => { const t = S?.detour; if (!t || S.at === t.to) return null; const [no, yes] = c?.state === 'detour' ? c.options.map(o => o.way) : [], m = w => tr(`${Math.ceil(w.total / 60)} min`);
  return { to: t.to, on: !!t.on, ways: no && yes ? { straight: m(no), via: m(yes), late: no.late, lateVia: yes.late } : null }; };
// the corner inset: here, the drop, and the hops on offer as their own paths
function paintMini(c) {
  if (TRIPS && (c?.kind === 'route' || c?.kind === 'plan' || c?.kind === 'bag')) { $('v3mini').hidden = true; still = null; return; }
  const btn = $('v3mini'), hops = c?.kind === 'route' ? c.options.map(o => o.hop).filter(h => h?.to) : [];
  // at dispatch the drop on offer is the job's; it shows where it is before you take it
  const job = S.job || (S.offer ? { to: S.offer.to, cargo: S.offer.cargo, sealed: S.offer.sealed } : null), show = !!job && c && (c.kind !== 'story' || !!c.detour);
  btn.hidden = !show; if (!show) { still = null; return; }
  clearFace(btn);
  const opts = { at: S.at, dest: dropOf(job), destColour: colourOf(job.cargo), previews: hops, labels: false, lift: false, halted: haltedLayer, side: sideOf(c), mob: mobOn() }, was = mini.canvas.width > 1 ? mini.cam : null, w0 = mini.canvas.width;
  still = () => { mini.resize(); glide(mini, opts, mini.camera(mini.pointsOf(opts), false), { from: null }); };
  mini.resize(); glide(mini, opts, mini.camera(mini.pointsOf(opts), false), { from: w0 === mini.canvas.width ? was : null });
}
// Toko's face is never under the corner map (owner, 2026-11-09: "Toko face get buried behind map"):
// where the scene puts the face on screen, against where the inset sits; if they meet, the inset goes left
function clearFace(btn) {
  const sc = looksAt(), f = sc?.face?.[fmt]; btn.classList.remove('left'); if (!f) return;
  const fx = camNow.x + f[0] * camNow.W, fy = camNow.y + f[1] * camNow.H, r = btn.getBoundingClientRect(), s0 = stage.getBoundingClientRect(), pad = 34;
  const x = fx + s0.left, y = fy + s0.top;
  if (x > r.left - pad && x < r.right + pad && y > r.top - pad && y < r.bottom + pad) btn.classList.add('left');
}
// the zombies (v4.5): on the map wherever they are, by name on the large one
const mobOn = () => (S?.mob ? { at: S.mob.at, name: tr('ZOMBIES') } : null);
const haltedLayer = layer => !!S?.halt && String(layer.mode || '').toUpperCase() !== 'SUBWAY' && J.halted(S, lineFamily(layer.name));

// THE BOARD MOVES (v4.1; owner: "Smooth movements from art to map and in map movement"). It opens out of
// the corner map — the same picture, growing to the whole screen — and goes back into it; between two
// cards the corner map glides to its next view; a walk is followed by the camera, which pushes in on the
// stop, and the stop's picture comes up through it. Asked for less motion, each is one still frame.
const ramp = (k, a, b) => { k = Math.max(0, Math.min(1, (k - a) / (b - a))); return k * k * (3 - 2 * k); };
let inset = null;                                                        // where the corner map stood when it was last drawn
const boxOf = el => { const r = el.getBoundingClientRect(), s = stage.getBoundingClientRect(); return r.width ? { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height } : null; };
function glide(bd, opts, to, { from = bd.cam, ms = 560, clip = null, paint = null, done = null } = {}) {
  const me = bd.token = (bd.token || 0) + 1;
  if (CALM || !from || ms <= 0) { bd.hold = false; bd.draw({ ...opts, cam: to }); done?.(); return; }
  const d = bd.d, px = q => q && { x: q.x * d, y: q.y * d, w: q.w * d, h: q.h * d };
  bd.prepare([0, .25, .5, .75, 1].map(u => ({ cam: lerpCam(from, to, u), clip: px(clip?.(u)) })), opts);
  const t0 = performance.now(), step = now => { if (bd.token !== me) return; const k = Math.min(1, Math.max(0, (now - t0) / ms)), u = ramp(k, 0, 1);
    paint?.(u); bd.draw({ ...opts, cam: lerpCam(from, to, u) }); if (k < 1) requestAnimationFrame(step); else done?.(); };
  step(t0);
}
// the board's window while it opens (u 0 → 1) from the corner map's place
const windowAt = (q, u) => { const W = stage.clientWidth, H = stage.clientHeight, m = (a, b) => a + (b - a) * u; return { x: m(q.x, 0), y: m(q.y, 0), w: m(q.w, W), h: m(q.h, H) }; };
const cutTo = (cv, q, u) => { const w = windowAt(q, u); cv.style.clipPath = u >= 1 ? '' : `inset(${w.y.toFixed(1)}px ${(stage.clientWidth - w.x - w.w).toFixed(1)}px ${(stage.clientHeight - w.y - w.h).toFixed(1)}px ${w.x.toFixed(1)}px round ${(18 * (1 - u)).toFixed(1)}px)`; };
function growBoard(opts, to, done) {
  const cv = $('v3board'), q = inset, from = !CALM && q && mini.cam ? board.camOf(mini, q) : null; inset = null;
  cv.classList.remove('dive'); cv.classList.toggle('grown', !!from); cv.classList.add('on');
  if (!from) return glide(board, opts, to, { from: null, done });
  glide(board, opts, to, { from, ms: 520, clip: u => windowAt(q, u), paint: u => cutTo(cv, q, u), done });
}
// The full board, opened from the inset: the same picture with names on it.
let boardOpen = false, boardOpts = null;
function openBoard(at0 = false) {
  const c = J.card(net, S); if (!c || busy) return;
  const cv = $('v3board'); boardOpen = true; board.resize();
  const job = S.job || (S.offer ? { to: S.offer.to, cargo: S.offer.cargo, sealed: S.offer.sealed } : null);
  boardOpts = { at: S.at, dest: dropOf(job), destColour: job ? colourOf(job.cargo) : undefined, previews: c.kind === 'route' ? c.options.map(o => o.hop).filter(h => h?.to) : [], lift: false, halted: haltedLayer, side: sideOf(c), mob: mobOn() };
  inset = at0 === true || $('v3mini').hidden ? null : boxOf($('v3mini'));
  panel.classList.add('away'); measurePanel(); $('v3mini').hidden = true;
  growBoard(boardOpts, board.camera(board.pointsOf(boardOpts), false));
  hint('TAP TO CLOSE'); weather(); markUi();
}
$('v3mini').addEventListener('click', openBoard);
$('v3board').addEventListener('click', () => { if (!boardOpen) return; boardOpen = false; const cv = $('v3board');
  cv.classList.remove('on'); cv.classList.add('closing'); panel.classList.remove('away'); hint(''); render(); measurePanel();
  const q = $('v3mini').hidden || CALM ? null : boxOf($('v3mini')), over = () => { cv.classList.remove('closing', 'grown'); cv.style.clipPath = ''; };
  if (!q) return over();
  glide(board, boardOpts, board.camOf(mini, q), { ms: 380, clip: u => windowAt(q, 1 - u), paint: u => cutTo(cv, q, 1 - u), done: over }); });
function hint(t) { let h = stage.querySelector('.v3tap'); if (!t) { h?.remove(); return; } if (!h) { h = document.createElement('div'); h.className = 'v3tap'; stage.append(h); } h.textContent = t; }

// ── the moment ─────────────────────────────────────────────────────────────
let busy = false, pendingHop = null, skip = null, arrived = null;
const interior = hop => NIGHT ? 'night' : hop?.model === 'metro' ? 'metro' : 'tram';
// The old trams from inside (v3.3, look only like the outside): the museum
// tram in varnished wood and brass, the Nr I and Nr II in their 1970s
// orange and beige; the newer three are the car as painted
// (art/minimal-metro-look/make_interiors.py). The night car is the night car.
const CAR = { museum: 'museum', nr1: 'old', nr2: 'old' };
const carOf = hop => (!NIGHT && CAR[hop?.model]) || '';
// WHO ELSE IS IN THE CAR, AND WHAT THE WINDOW SHOWS (v3.11; owner, 2026-11-06:
// "lots more art and scenarios in these styles", and 2026-11-07 on the night
// window's rain). The car fills when the card says so — the crush, or a tram
// you had to let go by because it was full — and empties for the humming at
// the back. The window carries the day's weather, which the stop's own rain
// never could (it is never drawn inside a car). A layer the art does not have
// (a rush car in the museum tram, rain in a tunnel) is the plain one.
const crowdOf = (hop, card) => card === 'humming' ? 'empty' : NIGHT || CAR[hop?.model] ? '' : card === 'crush' || hop?.full ? 'rush' : '';
const WINDOW_WX = { tram: ['rain', 'snow', 'fog'], night: ['snow', 'fog'] };   // the night window already rains
function carLayer(name, l, v) {
  if (l === '01-outside-tile') return (WINDOW_WX[name] || []).includes(S?.weather) ? `${l}-${S.weather}` : l;
  if (v.crowd === 'empty' && l === '03-people') return '';
  if (v.crowd === 'rush' && (l === '03-people' || l === '04-courier')) return `${l}-rush`;
  return v.car ? `${l}-${v.car}` : l;
}
const modelName = id => TRAMS.find(t => t.id === id)?.name || id;
function tramFor(c) {
  if (c.kind === 'halt') return { model: S.hop?.model && S.hop.model !== 'metro' ? S.hop.model : 'nr2', family: S.halt.family, halted: true };
  if (c.tram === 'museum') return { model: 'museum', family: '', ghost: true };
  return null;
}
// HARD LIFE stands and rides in one picture (road.js): by the kerb with the wheels still, or the street going by
const standRoad = (at = pendingHop ? pendingHop.from : S.at) => { hideBoard(); setActor(null); paintScene('road', { at }); Road.dress(frameEl, S.perks); Road.pace(frameEl, 0); };
function rideRoad(hop, t0 = 0, t1 = 1) {
  game.boards++; game.rides = (game.rides || 0) + 1; sfx('moped'); hideBoard(); paintScene('road', { at: hop.from }); Road.dress(frameEl, S.perks); Road.pace(frameEl, 1, 900);
  setPanel(`<div class="v3sign" role="status"><span class="lb" style="background:#2b353c">${S.weather === 'rain' ? '☂' : '❄'}</span><span>${esc((hop.warm ? WAYS.main : WAYS[hop.way]).label.en.toUpperCase())}</span></div>`);
  return new Promise(done => {
    const dur = CALM ? 400 : (2600 + 2200 * Math.min(1, hop.price / 1300)) * (t1 - t0) + 500, start = performance.now(), btn = $('v3mini'); btn.hidden = false; clearFace(btn); mini.resize();
    const opts = hopOpts(hop, { labels: false, lift: false }), all = mini.camera(mini.pointsOf(opts), false), look = t => lerpCam(all, closeOn(mini, hop, t, all, 1.5), ramp(t, 0, 0.25) * (1 - ramp(t, 0.88, 1) * 0.35));
    mini.token = (mini.token || 0) + 1; if (!CALM) mini.prepare([0, .25, .5, .75, 1].map(k => ({ cam: look(t0 + (t1 - t0) * k) })), opts); else mini.hold = false;
    let over = false, slow = false; const end = () => { if (over) return; over = true; skip = null; btn.hidden = true; if (t1 === 1) paintScene('road', { at: hop.to }); Road.pace(frameEl, 0, 600); done(); }; skip = end;
    const tick = now => { if (over) return; const k = Math.min(1, Math.max(0, (now - start) / dur)); if (k > 0.82 && !slow) { slow = true; if (t1 === 1) paintScene('road', { at: hop.to }); Road.pace(frameEl, 0.35, 500); }
      mini.draw({ ...opts, t: t0 + (t1 - t0) * k, cam: CALM ? all : look(t0 + (t1 - t0) * k) }); if (k >= 1) end(); else requestAnimationFrame(tick); };
    requestAnimationFrame(tick); });
}
const onFoot = () => (!HARD && pendingHop?.kind === 'walk' ? walkPlace(sky()) : null);
function render() {
  paintHud();
  const c = J.card(net, S);
  if (!c) return finish();
  if (TRIPS && c.kind === 'route') { paintCard(c); paintMini(c); showWays(c); setTimeout(markUi, 320); return; }
  if (HARD) { standRoad(); }
  else if (c.kind === 'story' && pendingHop) {
    // a card dealt on the way: aboard is the car, on foot is the board mid-walk
    setActor(null);
    const cm = cardMoment(c.id, fmt, sky());                               // the card's own scene (v3.13): the saved seat
    if (onFoot()) { hideBoard(); paintScene(`m-${onFoot()}`); }            // the painted street (v6.5)
    else if (pendingHop.kind === 'walk') { showBoard(pendingHop, 0.5, c.id); }   // what you walk past rides beside you (v3.9)
    else if (cm) { hideBoard(); paintScene(`m-${cm}`); }
    else { hideBoard(); paintScene(interior(pendingHop), carView(pendingHop, c.id)); slideWindow(pendingHop, pendingAt); }
  } else if (c.kind === 'halt' && haltMoment(c.cause, fmt, sky())) {
    // the march on Mannerheimintie (v3.16): the line held, drawn from above
    hideBoard(); setActor(null); paintScene(`m-${haltMoment(c.cause, fmt, sky())}`); arrived = null;
  } else if (c.kind === 'story' && cardMoment(c.id, fmt, sky())) {
    // a card with a scene of its own (v3.13): the tourist and her map, the sealed parcel's choice
    hideBoard(); setActor(null); paintScene(`m-${cardMoment(c.id, fmt, sky())}`); arrived = null;
  } else {
    hideBoard();
    const t = tramFor(c), who = c.kind === 'story' && (ACT?.actors || []).includes(c.id) ? c.id : null;
    const wait = paintScene('stop', { at: S.at, tram: t || arrived || null, street: !!who || TRIPS && ['event', 'stop', 'favour', 'halt', 'kiosk'].includes(c.step), mob: !!c.mob });
    if (view.in.kind === 'place') arrived = null;             // no track in that picture: the tram has gone already
    const leaving = !t && arrived; setActor(who);
    if (!wait) setTram(t || arrived || null);
    // the tram that brought you leaves, while the next card comes in; a ghost
    // or a halted tram pulls in to be looked at
    if (leaving) { const go = arrived; arrived = null; setTimeout(() => { if (!busy && $('v3tram')?.dataset.model === go.model) drive('out'); }, wait + 650); }
    else if (t && !CALM) setTimeout(() => drive('in'), wait);
  }
  stage.classList.toggle('halt', c.kind === 'halt'); stage.classList.toggle('hush', !!c.secret || !!c.police); stage.classList.toggle('cops', !!c.police); const inBag = c.secret?.id === 'order' || c.secret?.id === 'goods'; $('v3hush').innerHTML = inBag ? boxSvg(c.icon) : ''; stage.classList.toggle('beside', inBag && scene !== 'stop' && pendingHop?.kind !== 'walk');   // aboard, Toko's face is large and on the left: the box stands clear of it
  paintCard(c); paintMini(c); if (c.kind === 'story' && pendingHop?.kind === 'walk' && !onFoot()) showBoard(pendingHop, 0.5, c.id); setTimeout(markUi, 320); passBy();   // once its buttons are armed
}

// The camera on a hop: close on the courier, wherever t is; `card` px of the screen's foot are the card's.
const closeOn = (bd, hop, t, whole, by = 1.5, card = 0) => { const p = bd.spot(hop, t); return { cx: p.x, cy: p.y, sc: whole.sc * by, up: bd.canvas.height * 0.03 + card * bd.d / 2 }; };
const hopOpts = (hop, extra = {}) => ({ at: S.at, hop, dest: dropOf(S.job || (TRIPS ? tripJob : null)), destColour: S.job || (TRIPS && tripJob) ? colourOf((S.job || tripJob).cargo) : undefined, halted: haltedLayer, mob: mobOn(), ...extra });
// Where a walk stopped for a card: the courier in the free part of the board, what you met beside them.
function showBoard(hop, t = 1, vignette = null) {
  const cv = $('v3board'), was = cv.classList.contains('on'); cv.classList.add('on'); if (!was) board.resize();
  const opts = hopOpts(hop, { t, vignette }), to = closeOn(board, hop, t, board.camera(board.pointsOf(opts)), 1.5, wide() ? 0 : panelBox);
  glide(board, opts, to, { from: was ? board.cam : null, ms: 420 }); weather();
}
// Away from the board: the camera keeps going, into the stop, while the picture there comes up through it.
// CHOOSE THE WAY (v6.0): the map is the screen, every way on offer drawn on it in its line's colour, and the card at its foot
let waysOn = false;
function waysView(c) { const ways = c.options.map(o => o.hop).filter(h => h?.hops?.length), blind = !dropOf(S.job), shown = blind ? ways.map(w => ({ ...w, hops: w.hops.slice(0, 1) })) : ways;
  const opts = { at: S.at, dest: dropOf(S.job), destColour: colourOf(S.job.cargo), previews: shown, halted: haltedLayer, mob: mobOn() }, box = wide() ? { top: 98, bottom: 34, left: 46, right: panel.offsetWidth + 60 } : { top: 112, bottom: panelBox + 34, left: 44, right: 72 };
  return { opts, cam: board.cameraIn([...board.waysPoints(S.at, shown), ...board.pointsOf(opts)], box) }; }
function showWays(c) { const cv = $('v3board'), was = cv.classList.contains('on'); setActor(null); inset = null; cv.classList.remove('dive'); cv.classList.add('on'); board.resize(); waysOn = true;
  const go = () => { const { opts, cam } = waysView(c), far = { ...cam, sc: cam.sc * .8 }; glide(board, opts, cam, { from: was ? board.cam : far, ms: 520 }); }; if (CALM) go(); else setTimeout(go, was ? 0 : 60); weather(); }
function hideBoard() {
  const cv = $('v3board'); if (cv.classList.contains('on')) { cv.classList.remove('on', 'grown'); board.token = (board.token || 0) + 1;
    if (!CALM) { covered = performance.now() + 60; cv.classList.add('dive'); setTimeout(() => cv.classList.remove('dive'), 460); } }
  weather(); }
function rideBoard(hop, t0 = 0, t1 = 1) {
  game.boards++; sfx(hop.kind === 'walk' ? 'walk' : 'ride'); markUi();
  return new Promise(done => {
    const cv = $('v3board'), was = cv.classList.contains('on'); if (!was) board.resize(); $('v3mini').hidden = true;
    const opts = hopOpts(hop), all = board.camera(board.pointsOf(opts)), ease = k => k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2, dur = CALM ? 300 : (1900 + 1000 * Math.min(1, hop.price / 900)) * (t1 - t0);
    const at = k => t0 + (t1 - t0) * ease(k), look = k => { const c = lerpCam(t0 ? closeOn(board, hop, t0, all) : all, closeOn(board, hop, at(k), all), t0 ? 1 : ramp(k, 0, 0.45)); return t1 === 1 ? lerpCam(c, closeOn(board, hop, 1, all, 2), ramp(k, 0.8, 1)) : c; };
    let over = false; const end = () => { if (over) return; over = true; skip = null; board.token++; cv.style.clipPath = ''; if (CALM) board.hold = false; board.draw({ ...opts, t: t1, cam: CALM ? all : look(1) }); done(); };
    skip = end;
    const go = () => { if (over) return; const me = board.token = (board.token || 0) + 1, start = performance.now();
      if (!CALM) board.prepare([0, .15, .3, .45, .6, .75, .9, 1].map(k => ({ cam: look(k) })), opts);
      const step = now => { if (over || board.token !== me) return; const k = Math.min(1, Math.max(0, (now - start) / dur)); board.draw({ ...opts, t: at(k), cam: CALM ? all : look(k) }); if (k >= 1) end(); else requestAnimationFrame(step); };
      requestAnimationFrame(step); };
    if (was) go(); else growBoard({ ...opts, t: t0 }, look(0), go);
    weather();
  });
}
// A beat that a tap ends early.
const beat = ms => new Promise(done => { let over = false; const end = () => { if (over) return; over = true; skip = null; done(); }; skip = end; setTimeout(end, CALM ? Math.min(ms, 600) : ms); });
// A tap that HURRIES something must not also press what appears under it:
// the skip runs on pointerup, and the browser's click for the same tap comes
// after — onto the next card's button, or the end card's NEXT (a playtest of
// v3.1 tapped through the last stamp straight into MEDIUM). That click is
// swallowed, and a fresh card's buttons arm a beat after they appear.
let quietUntil = 0;
stage.addEventListener('pointerup', e => { if (skip && !e.target.closest('button')) { quietUntil = performance.now() + 450; skip(); } });
document.addEventListener('click', e => { if (performance.now() < quietUntil) { e.preventDefault(); e.stopPropagation(); } }, true);
addEventListener('keydown', e => { if (skip && !stage.hidden && (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape')) { e.preventDefault(); skip(); } });

// ── THE SCREEN'S MACHINE (v3.20) ───────────────────────────────────────────
// The screen was a state machine held in loose variables (S, busy, skip,
// boardOpen, the title and end veils). Named once here, derived from those same
// variables so it can never disagree with them:
//   loading → title → card ⇄ moving (a hop, a moment, a reveal, a stamp)
//                       card ⇄ board (the full map, opened from the corner)
//                       … → end
// The page wears it (body[data-ui], body[data-state] = the run's state, see
// journey.js STATES) and __tm3.machine() reports it, so CSS, tests and agents
// read one name instead of inferring it from the DOM.
export const UI = {
  loading: 'Helsinki is loading', title: 'the title card: pick a run or a mission, then START',
  card: 'a card is waiting for a choice (keys 1, 2, 3 choose too)', moving: 'something is playing out; a tap hurries it',
  board: 'the whole map is open; a tap closes it', end: 'the end card' };
function uiState() {
  if (!S) return net ? 'title' : 'loading';
  if (!$('end').hidden || S.phase === 'end' && !busy) return 'end';
  if (boardOpen) return 'board';
  if (busy) return 'moving';
  if (skip && !panel.querySelector('.eventOpt:not([disabled])')) return 'moving';   // (v6.14) a card that is up is a card, whatever still plays behind it
  return panel.querySelector('.eventOpt:not([disabled])') ? 'card' : 'moving';
}
function markUi() { const b = document.body, u = uiState(); b.dataset.ui = u; b.dataset.state = S ? J.stateOf(S) : ''; if (u === 'card' && play) PL.shown(play, { state: J.stateOf(S) }); }
// a card can be answered from the keyboard too: 1, 2, 3 are its buttons (the cabinet's keys, and a pad's through the hub)
addEventListener('keydown', e => { const n = /^[1-3]$/.test(e.key) ? Number(e.key) : /^Digit[1-3]$/.test(e.code || '') ? Number(e.code.slice(5)) : 0;
  if (!n || uiState() !== 'card') return;
  const lit = n === 1 && padKind() && panel.querySelector('.eventOpt.padLit:not([disabled])');   // (v6.14) cross presses the button the d-pad lit
  const b = lit || panel.querySelector(`.eventOpt[data-i="${n - 1}"]:not([disabled])`); if (b) { e.preventDefault(); b.click(); } });

// (v3.27) THE PAD ON EVERY SCREEN (owner: "Dualsense with ipad doesn't work"). A pad
// reached the game only through the cards: the hub's bridge (hub/padkeys.js) turns
// its buttons into keys, and only a card listened, so START SHIFT, the run list,
// the end card and the map were out of reach for anyone holding only a pad. Now:
//   · on a card, cross / circle / square (A, B, X) are its three buttons as before,
//     and each button wears its pad button while a pad is connected
//   · on the title and the end card, the d-pad (the arrow keys) walks the screen's
//     buttons and links, lit; cross (1) presses the lit one, or the screen's main
//     button when none is lit (START SHIFT; NEXT, else AGAIN)
//   · with the map open, any of them closes it
//   · (v3.29) a shoulder button (M on a keyboard) opens the map from a card, and closes it; the corner
//     map wears L1 (LB) while a pad is connected
const PAD_GLYPHS = { ps: ['✕', '○', '□'], xb: ['A', 'B', 'X'] };
function padKind() {
  const p = [...(navigator.getGamepads?.() || [])].find(x => x && x.connected);
  return p ? (/054c|dualsense|dualshock|wireless controller|playstation/i.test(p.id) ? 'ps' : 'xb') : null;
}
function padGlyphs() {
  const k = padKind(), g = k && PAD_GLYPHS[k], opts = [...panel.querySelectorAll('.eventOpt')], lit = opts.findIndex(b => b.classList.contains('padLit'));
  opts.forEach((b, i) => { let t = b.querySelector('.evPad'); const say = g && (lit < 0 ? g[i] : i === lit ? g[0] : i ? g[i] : '');   // cross goes with the light
    if (!g || !g[i]) { t?.remove(); return; }
    if (!t) { t = document.createElement('span'); t.className = 'evPad'; t.setAttribute('aria-hidden', 'true'); b.prepend(t); }
    t.textContent = say; });
  const tag = document.querySelector('#v3mini .tag'); if (tag) tag.textContent = k ? `${k === 'ps' ? 'L1' : 'LB'} · MAP` : 'MAP';
}
// THE TITLE SAYS WHETHER THE CONTROLLER IS THERE (v6.14; owner, Chrome on an iPad: nothing worked). Other iPad browsers
// than Safari are reported not to hand a page the controller (WebKit bug 269292), so there it suggests Safari.
const ipadOther = () => /CriOS|FxiOS|EdgiOS|OPT\//.test(navigator.userAgent) && Math.min(screen.width, screen.height) >= 700;
function padSay() { const c = $('credits'); if (!c) return; let p = $('padSay'); if (!p) { p = document.createElement('p'); p.id = 'padSay'; p.className = 'hint'; p.setAttribute('role', 'status'); c.before(p); }
  const t = padKind() ? 'Controller ready.' : ipadOther() ? 'Controller not working? Try Safari.' : ''; if (p.dataset.t !== t) { p.dataset.t = t; p.textContent = t; } }
const padSeen = () => { padGlyphs(); padSay(); };
addEventListener('gamepadconnected', padSeen); addEventListener('gamepaddisconnected', padSeen); padSay();
const PRIMARY = { title: '#play', end: '#nextRun, #again' };
const padTargets = () => { const v = [...document.querySelectorAll('.veil:not([hidden])')].pop();
  return v ? [...v.querySelectorAll('button:not([disabled]), a[href]')].filter(el => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden') : []; };
function padLight(el) { document.querySelectorAll('.padLit').forEach(x => x !== el && x.classList.remove('padLit')); el.classList.add('padLit'); el.focus({ preventScroll: true }); el.scrollIntoView?.({ block: 'nearest' }); }
addEventListener('pointerdown', () => { const l = document.querySelectorAll('.padLit'); l.forEach(x => x.classList.remove('padLit')); if (l.length) padGlyphs(); });
addEventListener('keydown', e => {
  const ui = uiState(), arrow = /^Arrow(Up|Down|Left|Right)$/.exec(e.key || ''), n = /^[1-3]$/.test(e.key) ? Number(e.key) : /^Digit[1-3]$/.test(e.code || '') ? Number(e.code.slice(5)) : 0;
  const map = e.key === 'm' || e.key === 'M' || e.code === 'KeyM';        // (v3.29) M, or a pad's shoulder buttons through the hub
  if (ui === 'card') { if (map && !$('v3mini').hidden) { e.preventDefault(); openBoard(); } else if (arrow) { e.preventDefault(); padStep(arrow[1], [...panel.querySelectorAll('.eventOpt:not([disabled])')]); padGlyphs(); } else if (n) padGlyphs(); return; }   // the card's own handler answers 1, 2, 3
  if (ui === 'board') { if (arrow || n || map) { e.preventDefault(); $('v3board').click(); } return; }
  if (ui !== 'title' && ui !== 'end') return;
  if (!arrow && n !== 1) return;
  const t = padTargets(); if (!t.length) return;
  e.preventDefault();
  const at = t.findIndex(el => el.classList.contains('padLit'));
  if (n === 1) { (at >= 0 ? t[at] : document.querySelector(PRIMARY[ui]) || t[0])?.click(); return; }
  padStep(arrow[1], t, document.querySelector(PRIMARY[ui]));
});
// the first push lights the button cross would press anyway, so it says what it will do; the next ones walk
function padStep(way, t, first = null) { const at = t.findIndex(el => el.classList.contains('padLit')), step = way === 'Down' || way === 'Right' ? 1 : -1;
  if (t.length) padLight(at < 0 ? (t.includes(first) ? first : t[step > 0 ? 0 : t.length - 1]) : t[(at + step + t.length) % t.length]); }

// The in-car display: the line, where it is going, the next stop — and, on a
// tram, which tram (look only).
// THE SIGN OVER THE DOOR (v6.14): the line, the next real stop, and every stop of the ride as a dot on it, so you
// always see how far along you are. The line is drawn a dot a stop; a long one keeps the last dozen.
let signOf = '';
const lineMark = hop => { const layer = board.transit.layers.find(l => l.id === hop.line?.sourceId); return { ink: layer?.colour || '#52676d', no: hop.line.mode === 'metro' ? 'M' : (hop.line.family || hop.line.label) }; };
function railHtml(hop, t) { const st = stopsOf(hop), n = Stops.nextOf(st, t), from = Math.max(0, Math.min(st.length - 13, n - 4)), { ink } = lineMark(hop);
  return `<span class="rail" style="--ink:${ink}" aria-hidden="true">${st.slice(from).map((x, i) => `<i class="${i + from < n ? 'was' : i + from === n ? 'now' : ''}"></i>`).join('')}</span>`; }
function sign(hop, t = 0) {
  const st = stopsOf(hop), n = Stops.nextOf(st, t), left = st.length - 1 - n, { ink, no } = lineMark(hop), where = J.terminus(net, hop), model = hop.model && hop.model !== 'metro' ? modelName(hop.model) : '';
  const say = `<span class="lb" style="background:${ink}">${esc(no)}</span><span class="nxt"><small>${left ? 'NEXT STOP' : 'YOU GET OFF AT'}</small><b class="nx">${esc(st[n].name)}</b></span><span class="togo">${left ? `<b>${left}</b><small>${left === 1 ? 'more stop' : 'more stops'}</small>` : ''}</span>${railHtml(hop, t)}<small class="model">${where ? `<span>${esc(where)}</span>` : ''}${model ? ` · <span>${esc(model)}</span>` : ''}</small>`;
  const on = panel.querySelector('.v3sign'), key = `${hop.line.id}:${hop.from}:${n}`; if (on && signOf === key) return; signOf = key; if (on) on.innerHTML = say; else setPanel(`<div class="v3sign" role="status">${say}</div>`);
}

// THE RIDE, INSIDE (v3.19; owner: "The traveling on a tram visual is a great one and should be
// used more … the background looks great moving … a longer loop of travel"). A ride stays in
// the car for its whole length: the window carries the travel and slows at each stop the line
// passes, the sign names the next one, and the corner map follows the courier along the line.
// A tap hurries it, as a hop on the board always could.
function rideInside(hop, t0 = 0, t1 = 1) {
  game.boards++; game.rides = (game.rides || 0) + 1; sfx('ride');
  return new Promise(done => {
    // (v6.14) as long as its stops: the ride goes from one to the next, slow out of each and slow into the one after
    const stops = stopsOf(hop), at = t => { let i = 0; while (i < stops.length - 2 && t >= stops[i + 1].at) i++; return i + Math.min(1, (t - stops[i].at) / Math.max(1e-6, stops[i + 1].at - stops[i].at)); };
    const u0 = at(t0), u1 = t1 >= 1 ? stops.length - 1 : at(t1), tAt = u => { const i = Math.min(stops.length - 2, Math.floor(u)), f = ramp(u - i, .06, .94); return stops[i].at + (stops[i + 1].at - stops[i].at) * f; };
    const dur = CALM ? 400 : Math.max(1900, Math.min(8200, 700 + 950 * (u1 - u0))), start = performance.now();
    const tile = frameEl.querySelector('.L.tile, .L.drift'), anim = tile?.getAnimations?.()[0];
    const btn = $('v3mini'); btn.hidden = false; clearFace(btn); mini.resize();
    const opts = hopOpts(hop, { labels: false, lift: false }), all = mini.camera(mini.pointsOf(opts), false), look = t => lerpCam(all, closeOn(mini, hop, t, all, 1.7), ramp(t, t0, t0 + 0.25) * (1 - ramp(t, 0.88, 1) * 0.35));
    mini.token = (mini.token || 0) + 1; if (!CALM) mini.prepare([0, .2, .4, .6, .8, 1].map(k => ({ cam: look(t0 + (t1 - t0) * k) })), opts); else mini.hold = false;
    let over = false, called = Math.floor(u0 + 1e-6);
    const end = () => { if (over) return; over = true; skip = null; if (anim) anim.playbackRate = 1; slideWindow(hop, t1); btn.hidden = true; done(); };
    skip = end;
    const tick = now => { if (over) return; const k = Math.max(0, Math.min(1, (now - start) / dur)), u = u0 + (u1 - u0) * k, t = tAt(u), f = u - Math.floor(u);
      if (anim) anim.playbackRate = .08 + 1.5 * Math.sin(Math.PI * f);
      if (Math.floor(u) > called) { called = Math.floor(u); if (called < stops.length - 1) sfx('stop'); }
      sign(hop, t); slideWindow(hop, t);
      mini.draw({ ...opts, t, cam: CALM ? all : look(t) });
      if (k >= 1) end(); else requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });
}

// A moment of the job (v3.12): its picture, its line, a beat; skippable.
// the hour and the weather the art has to match (js/moments.js): 'night', or the day's weather
const sky = () => (NIGHT ? 'night' : S?.weather || 'clear');
async function moment(id, html = '', ms = 1500) {
  if (!id) return false;
  hideBoard(); setActor(null); $('v3mini').hidden = true;
  inset = null; const wait = paintScene(`m-${id}`); setPanel(html);
  await beat(ms + wait); return true;
}
// What a choice did (ACT1.md §3): the line, and its chips.
const leftSay = () => { const t = J.timeLeft(S); return t < 0 ? 'late now' : t < 60 ? 'less than a minute left' : `${Math.floor(t / 60)} min left`; };   // what it left you with
async function reveal(rv, opened = null, review = null, app = false, secret = null, icon = null) {
  if (!rv || (!rv.say && !rv.chips.length)) return;
  const struck = SIDES && (rv.lost || rv.sold) ? `STRIKE ${S.strikes} OF ${J.strikesOf(RUN)}${S.failed ? ' · THE SHIFT IS LOST' : ''}` : '';
  const mood = rv.sold ? 'opportunity' : rv.how === 'win' ? 'opportunity' : rv.how === 'lose' ? 'warning' : 'info';
  const tag = rv.busted ? 'BUSTED' : rv.lost ? 'LOST' : rv.sold ? (rv.sold.cash > 0 ? 'SOLD' : 'SWINDLED') : rv.how === 'win' ? 'IT WORKED' : rv.how === 'lose' ? 'IT DID NOT' : '';
  const bad = c => /^(\+\d|−€|×0\.|€0|job gone|parcel gone|a strike|no errand|fees)/.test(c) && !/^\+€|next box/.test(c);
  sfx(rv.sold ? (rv.sold.cash > 0 ? 'coin' : 'lose') : rv.how === 'win' ? 'win' : rv.how === 'lose' ? 'lose' : rv.chips.some(c => /^\+€/.test(c)) ? 'coin' : 'tap');
  setPanel(`<div${app ? ' data-app' : ''} class="v3rev ${rv.sold ? 'sold' : rv.how}" role="status" data-how="${rv.how}">${app ? vie() : icon?.who || icon?.box ? headOf(icon) : icon ? secretIcon(icon) : face(mood)}<div>${tag ? `<div class="tag">${tag}</div>` : ''}<div class="say">${esc(rv.say)}</div>${rv.chips.length ? `<div class="chips">${rv.chips.map(c => `<i class="${bad(c) ? 'bad' : ''}">${esc(plain(c))}</i>`).join('')}</div>` : ''}${TRIPS && S.job && S.phase !== 'end' && rv.chips.some(c => /^[+−]\d|clock/.test(c)) ? `<div class="left">${esc(leftSay())}</div>` : ''}${struck ? `<div class="strike">${struck}</div>` : ''}${review ? `${starsHtml(review.stars)}<div class="their">${esc(App.reviewLine(S, review))}</div>` : ''}${opened ? `<div class="open">OPENED FOR GOOD: ${esc(opened.name)}</div>` : ''}${secret ? `<div class="open known">A SECRET · ${secret.known}/${TOTAL}</div>` : ''}</div></div>`);
  paintHud();
  await beat((rv.say.length > 70 ? 3200 : 2500) + (struck || opened || secret ? 700 : 0) + (review ? 700 : 0));
  stage.classList.remove('hush', 'cops'); $('v3hush').innerHTML = '';
}

const learned = [];   // the secrets this shift told (v4.4)
const openedNow = [];   // what this shift opened for good (v4.0), for the end card
// THE TRIP, PLAYED (v6.0): one hop to its end, or to where the thing happens (`to` .4 or .5); a change goes straight into the next car
async function playLeg(hop, { first = false, from = 0, to = 1, open = null, under = null } = {}) {
  const tram = hop.kind === 'ride' && hop.model && hop.model !== 'metro';
  if (from === 0) { inset = null; $('v3mini').hidden = true; setPanel('');
    if (first && tram && !(Street.standsIn({ own: TRIPS, at: hop.from, fmt, sky: sky(), model: hop.model }).kind === 'place' && boardMoment(hop, fmt, sky()))) {
      hideBoard(); const wait = paintScene('stop', { at: hop.from, street: true, model: hop.model }); if (wait) await beat(wait); setTram({ model: hop.model, family: hop.line.family }); await drive('in'); }
    if (hop.model === 'museum') await rare();
    if (first) { await moment(boardMoment(hop, fmt, sky()), '', 1100); await moment(walkMoment(hop, fmt, sky()), '', 1100); } }
  if (hop.kind === 'ride') { hideBoard(); paintScene(interior(hop), carView(hop)); slideWindow(hop, from); sign(hop, from); if (open) { await beat(900); await reveal({ say: `Aboard the ${open.family}, the label makes sense: ${open.stop}.`, chips: [], how: 'win' }); sign(hop, from); } await rideInside(hop, from, to); }
  else { setPanel(under ? skyHtml(under) : ''); if (under?.slip) sfx('lose'); await rideBoard(hop, from, to); if (under?.slip) await beat(900); }
  if (hop.kind === 'ride' && under && from === 0) await skyNote(under);
  if (to === 1) cameBy = hop.kind === 'ride' ? hop : null;
  if (to === 1) arrived = tram ? { model: hop.model, family: hop.line.family } : null;
}
// THE SKY, ON THE WAY (v6.14, sky.js): one line and what it did, under the map while you walk, or as you step off
const skyHtml = y => `<div class="v3rev sky ${y.slip ? 'lose' : 'sure'}" role="status">${face(y.slip ? 'warning' : 'info')}<div><div class="say">${esc(y.say)}</div><div class="chips">${y.eur ? `<i class="${y.eur < 0 ? 'bad' : ''}">${y.eur < 0 ? '−' : '+'}€${Math.abs(y.eur)}</i>` : ''}${y.time ? `<i class="bad">${mins(y.time)}</i>` : ''}</div></div></div>`;
const skyNote = async y => { setPanel(skyHtml(y)); await beat(1500); };
let cameBy = null;                                                        // the ride that brought you: its tram draws off as you arrive
let pendingAt = .5;                                                      // where on its hop the thing happens: at a real stop, where somebody can step on
let tripJob = null;                                                      // the job the trip is for: over by the time its last hop is drawn
async function playTrip(r, wasHop) {
  const under = hop => r.sky?.find(y => y.hop === hop) || null;             // what the sky does on this hop (v6.14)
  if (wasHop) { await playLeg(wasHop, { from: pendingAt }); }
  const legs = r.legs || []; for (const [k, hop] of legs.entries()) await playLeg(hop, { first: k === 0 && !wasHop, under: under(hop), open: r.unsealed?.leg === k ? r.unsealed : null });
  if (r.part) { pendingAt = (r.part.kind === 'ride' && Stops.callNear(stopsOf(r.part))?.at) || .5; await playLeg(r.part, { first: !legs.length && !wasHop, to: pendingAt, under: under(r.part), open: r.unsealed && r.unsealed.leg === legs.length ? r.unsealed : null }); pendingHop = r.part; }
}
async function pick(i) {
  if (busy || !S || S.phase === 'end') return;
  busy = true; panel.querySelectorAll('button').forEach(b => { b.disabled = true; }); markUi();
  sfx('tap');
  const wasHop = pendingHop, before = J.card(net, S), hadJob = !!S.job; if (S.job) tripJob = S.job; stage.classList.remove('picking', 'ways'); waysOn = false;
  if (play && before) PL.picked(play, { state: before.state, i, tier: before.options[i]?.tier, n: before.options.length });
  const r = J.choose(net, S, i);
  if (r.error) { busy = false; render(); return; }
  paintHud(); popBag(r.bag);
  try {
    if (r.kind === 'dispatch' && !hadJob && S.job) {            // the job is taken: the parcel is handed over
      if (r.coin != null) await reveal({ say: `The coin says: ${J.cargoWord(S.job.cargo).toLowerCase()} for ${S.job.toName}.`, chips: [`+€${J.COIN_CASH}`], how: 'win' }, null, null, true);
      if (r.coffee) await reveal({ say: 'She takes the coffee, and the job is yours. No race.', chips: [`−€${J.COFFEE}`], how: 'sure' });
      sfx('coin');
      // (a sealed parcel's address stays hidden: the line is the one its dispatch card said)
      const what = S.job.sealed ? 'A box with no address, only a sticker.' : `${J.cargoWord(S.job.cargo)} for ${S.job.toName}.`;
      const how = S.job.express ? '<span class="xtra">double or nothing</span>' : '';
      const got = `<div data-app class="v3stamp pickup" role="status"><span class="big">PICKED UP</span><span>${esc(what)}</span>${how}<span class="pts">€${S.job.fee}</span><span class="xtra">${Math.floor(S.job.limit / 60)} min to get there</span></div>`;
      if (HARD) { setPanel(got); await beat(1100); } else await moment(pickupMoment(S.at, S.job, fmt, sky()), got, 1400);
    }
    if (TRIPS) {
      const said = r.kind === 'dispatch' && !hadJob;
      pendingHop = null;
      if (r.reveal && !said) { const cm = before?.kind === 'story' ? choiceMoment(before.id, before.options[i]?.label, fmt, sky()) : null; if (cm) { hideBoard(); setActor(null); paintScene(`m-${cm}`); arrived = null; }
        if (r.opened) openedNow.push(r.opened); if (r.secret) { learned.push(r.secret.id); sfx('act'); }
        await reveal(r.reveal, r.opened, r.delivered ? null : r.review, App.isApp(before), r.secret, whoSays(before, r)); }
      else if (r.kind === 'bag' || r.kind === 'door') { if (r.thing || r.cash) sfx('coin'); await beat(r.thing ? 650 : 200); }
      else if (r.kind === 'perk' && r.cash) await reveal({ say: 'You keep the cash.', chips: [`+€${r.cash}`], how: 'win' }, null, null, true);
      else if (r.perk) await reveal({ say: `${PERKS[r.perk].name}, for the rest of the ${MODE.mode === 'mission' ? 'errand' : 'shift'}.`, chips: [PERKS[r.perk].line], how: 'win' }, null, null, true);
      if (wasHop || r.legs?.length || r.part) await playTrip(r, wasHop);
      if (pendingHop) { busy = false; return render(); }
      if (r.delivered || J.stateOf(S) === 'place') await landed(r.delivered?.to);
    } else if (r.hop && HARD) {
      $('v3mini').hidden = true; await rideRoad(r.hop, 0, r.story ? 0.5 : 1);
      if (r.indoors) await reveal({ say: r.indoors, chips: ['+6:00'], how: 'lose' });
      if (r.reveal) { if (r.reveal.how === 'lose') Road.fall(frameEl); await reveal(r.reveal); }
      if (r.story) { pendingHop = r.hop; busy = false; return render(); }
    } else if (r.hop) {
      inset = $('v3mini').hidden ? null : boxOf($('v3mini')); $('v3mini').hidden = true;
      const tram = r.hop.kind === 'ride' && r.hop.model && r.hop.model !== 'metro';
      // the tram you chose pulls in (look only: the model is drawn, the ride is the same)
      if (tram && !(Street.standsIn({ own: TRIPS, at: r.hop.from, fmt, sky: sky(), model: r.hop.model }).kind === 'place' && boardMoment(r.hop, fmt, sky()))) {   // a place with a picture of its own goes straight to the boarding one
        const wait = paintScene('stop', { at: r.hop.from, street: true, model: r.hop.model }); setPanel(''); if (wait) await beat(wait);
        setTram({ model: r.hop.model, family: r.hop.line.family }); await drive('in'); }
      else setPanel('');
      if (r.hop.model === 'museum') await rare();
      await moment(boardMoment(r.hop, fmt, sky()), '', 1100);   // stepping aboard (v3.12): a tram stop, the Kalasatama platform, the stairs down
      await moment(walkMoment(r.hop, fmt, sky()), '', 1100);    // setting off on foot in the snow (v3.13)
      if (r.hop.kind === 'ride') { hideBoard(); paintScene(interior(r.hop), carView(r.hop)); slideWindow(r.hop, 0); sign(r.hop); }
      if (r.unsealed) { await beat(900); await reveal({ say: `Aboard the ${r.unsealed.family}, the label makes sense: ${r.unsealed.stop}.`, chips: [], how: 'win' }); }
      if (r.story) { pendingHop = r.hop; busy = false; return render(); }
      if (r.hop.kind === 'ride') await rideInside(r.hop);         // v3.19: the ride stays in the car
      else { setPanel(''); await rideBoard(r.hop); }
      if (r.reveal) await reveal(r.reveal);                   // the weather's stakes on a walk land on the way
      if (tram) arrived = { model: r.hop.model, family: r.hop.line.family };
    } else if (wasHop) {
      // the card on the way is answered: what it did, the rest of the hop, then the stop
      pendingHop = null;
      if (r.secret) { learned.push(r.secret.id); sfx('act'); }
      if (r.reveal) await reveal(r.reveal, null, r.delivered ? null : r.review, false, r.secret, whoSays(before, r));
      setPanel('');
      if (HARD) await rideRoad(wasHop, 0.5, 1);
      else if (wasHop.kind === 'ride') { paintScene(interior(wasHop), carView(wasHop)); await rideInside(wasHop, 0.4, 1); }
      else await rideBoard(wasHop, wasHop.kind === 'walk' ? 0.5 : 0, 1);
      if (wasHop.kind === 'ride' && wasHop.model && wasHop.model !== 'metro') arrived = { model: wasHop.model, family: wasHop.line.family };
    } else if ((r.kind === 'bag' || r.kind === 'door') && !r.reveal) {
      if (r.thing || r.cash) sfx('coin'); await beat(r.thing ? 650 : 200);
    } else if (r.kind === 'perk' && r.cash) {
      await reveal({ say: 'You keep the cash.', chips: [`+€${r.cash}`], how: 'win' }, null, null, true);
    } else if (r.perk) {
      // a perk drafted (v3.14; on every run since v3.16): kept for the rest of it
      if (HARD) Road.dress(frameEl, S.perks);
      await reveal({ say: HARD ? `${PERKS[r.perk].name}. On it goes.` : `${PERKS[r.perk].name}, for the rest of the ${MODE.mode === 'mission' ? 'errand' : 'shift'}.`, chips: [PERKS[r.perk].line], how: 'win' }, null, null, true);
    } else if (r.reveal) {
      // a choice with its consequence drawn (v3.13): walking the lady across is the crossing
      const cm = before?.kind === 'story' ? choiceMoment(before.id, before.options[i]?.label, fmt, sky()) : null;
      if (cm) { hideBoard(); setActor(null); paintScene(`m-${cm}`); arrived = null; }
      if (r.opened) openedNow.push(r.opened);
      if (r.secret) { learned.push(r.secret.id); sfx('act'); }
      await reveal(r.reveal, r.opened, r.delivered ? null : r.review, App.isApp(before), r.secret, whoSays(before, r));
    }
    pendingHop = null;
    if (!TRIPS && (r.hop || wasHop) && !r.end) await landed();
    if (r.delivered) await stamp(r.delivered, r.review);
  } finally { busy = false; }
  render();
}

// A delivery: the fee, and what was inside all along.
async function stamp(d, review) {
  // at the door (or at the steps) by day; the night shift stamps it at the stop
  const m = HARD ? null : placeAt(d.to, sky()) || (TRIPS ? doorMoment(d.to, fmt, sky()) : deliveryMoment(d, fmt, sky()));
  hideBoard(); setActor(null); $('v3mini').hidden = true;
  if (m) { paintScene(`m-${m}`); arrived = null; }               // the tram has gone while you were at the door
  else if (HARD) standRoad(S.at);
  else { paintScene('stop', { at: S.at, tram: arrived }); setTram(arrived); }
  sfx('stamp'); setTimeout(() => sfx(d.late ? 'late' : 'deliver'), 140);
  if (MODE.mode === 'week') { W.progress(MODE.week, { score: S.score * W.PER_EURO, results: S.results }); MODE.week.bag = topThings(); W.saveWeek(MODE.week, MODE.store); }
  const note = d.sealed ? addNote(net.name(d.to)).split(' · ').slice(1).join(' · ') : '';
  popBag(d.pops);
  const extra = (d.boss ? `<span class="xtra boss">${bossIcon(d.boss, 26)} <span>${d.beat ? 'The last box, done right' : 'The last box'}</span></span>` : '')
    + (d.race ? `<span class="xtra">${d.race === 'won' ? Box.SAID.won[0] : Box.SAID.lost[0]}</span>` : '')
    + (d.strike ? `<span class="xtra strike">STRIKE ${d.strike} OF ${J.strikesOf(S.run)}${d.strike >= J.strikesOf(S.run) ? ` · THE ${MODE.mode === 'mission' ? 'ERRAND' : 'SHIFT'} IS LOST` : ''}</span>` : '')
    + (d.row ? `<span class="xtra">${d.row.n} on time in a row: +€${d.row.eur}</span>` : '')
    + (d.tip ? `<span class="xtra">${esc(d.regular || 'A regular')} tips €${d.tip}</span>` : '') + (note ? `<span class="xtra note">${esc(note)}</span>` : '');
  setPanel(`<div data-app class="v3stamp${d.late ? ' late' : ''}" role="status"><span class="big">${d.late ? 'DELIVERED LATE' : 'DELIVERED'}</span><span>${esc(net.name(d.to))}</span>${starsHtml(review.stars)}<span class="inside">${esc(d.door ? '' : d.door === false && !S.failed ? Box.DOOR_WORDS.shut[0] : quote(d.contents, App.reviewLine(S, review)))}</span>${extra}<span class="pts">+€${d.pay}</span>${goalHtml()}</div>`);
  paintHud();
  await beat(d.door ? 1900 : 2500);
}
// (v6.14) the tram you came on fills the screen, and draws off it: behind it is the place. Resolves when it covers
// everything; what it resolves to sends it away. A tap hurries it like anything else.
function drawOff(hop) { if (CALM) return Promise.resolve(null); const { ink, no } = lineMark(hop), el = document.createElement('div'); el.className = 'v3off'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = Life.wipeSvg({ night: NIGHT, metro: hop.line.mode === 'metro', number: no, ink });
  stage.append(el); setPanel(''); sfx(hop.line.mode === 'metro' ? 'ride' : 'bell');
  return new Promise(done => { const a = el.animate([{ transform: 'translateX(36%)' }, { transform: 'translateX(-31%)' }], { duration: 420, easing: 'cubic-bezier(.3,.6,.4,1)', fill: 'forwards' });
    a.onfinish = () => done(() => { const b = el.animate([{ transform: 'translateX(-31%)' }, { transform: 'translateX(-101%)' }], { duration: 760, delay: 120, easing: 'cubic-bezier(.6,0,.75,.5)', fill: 'forwards' }); b.onfinish = b.oncancel = () => el.remove(); }); }); }
// WHERE YOU ARE NOW (v6.0): the place, and its name in large letters, before anything asks you anything
async function landed(at = S.at) {
  if (HARD) return; const by = cameBy; cameBy = null; const off = by ? await drawOff(by) : null; if (off) covered = performance.now() + 400; hideBoard(); setActor(null); setPanel(''); $('v3mini').hidden = true;
  stage.classList.add('landed');
  const wait = paintScene('stop', { at, tram: arrived, mob: false }); if (!wait) setTram(arrived);
  const el = $('v3name'); el.innerHTML = `<b>${esc(net.name(at))}</b>`; el.hidden = false; game.landed = at; off?.();
  await beat(1500 + wait); el.hidden = true; stage.classList.remove('landed');
}
// The museum tram: super rare (signed off), and worth a moment.
async function rare() {
  setPanel(`<div class="v3stamp rare" role="status"><span class="big">MUSEUM TRAM</span><span>It runs on the same rails. It is just older than everyone aboard.</span></div>`);
  await beat(2200);
}
// The shift's weather, said once at the start (ACT1.md §4).
async function forecast() {
  const w = HARD && S.weather === 'snow' ? SLUSH : WX[S.weather] || WX.clear, line = HARD ? 'Fat tyres. Thin gloves.' : NIGHT && NIGHT_WX[S.weather] ? NIGHT_WX[S.weather] : w.line;
  // on a clear morning there is no weather to warn of: the app greets who it knows (v4.2)
  const rule = NIGHT && ruleOf(S) ? SKY.night.say[0] : ruleOf(S)?.say[0];                          // (v6.14) and what this sky asks of you
  const hello = S.weather === 'clear' && !NIGHT && MODE.mode !== 'daily' && !MODE.errand ? App.helloOf(appKeeps.last) : null;
  // (v6.0) and the kind of day it is, here and not on the first card: that one has enough to say
  const first = J.card(net, S), day = !first?.day && !first?.area ? '' : `<span class="wxDay">${first.at.split(' · ').map(x => `<span>${esc(x)}</span>`).join(' · ')}</span>`;
  if (HARD) standRoad(S.at); else paintScene('stop', { at: S.at }); sfx('forecast'); weather();
  if (hello) setPanel(`<div data-app class="evHead vieHello" role="status">${vie()}<b class="evLine">${esc(hello)}</b>${rule ? `<span class="wxDay">${esc(rule)}</span>` : ''}${day}</div>`);
  else setPanel(`<div class="v3stamp wxs" role="status"><span class="big"><span aria-hidden="true">${rule && NIGHT ? '☾' : esc(w.glyph)}</span> <span>${rule && NIGHT ? 'NIGHT' : esc(w.name.toUpperCase())}</span></span><span${rule ? ' class="rule"' : ''}>${esc(rule || line)}</span>${day}</div>`);
  await beat(rule && S.weather !== 'clear' ? 3600 : day ? 2600 : 1800);
}

// ── the end: the run's result (runs.js), and what you carried ─────────────
function finish() {
  setTimeout(markUi, 0); endPlay(true);                                  // the end card is up by then, whichever mode it is
  hideBoard(); setActor(null); $('v3mini').hidden = true; setPanel(''); wxEl.className = ''; audio?.bed(null);
  appKeeps = App.keepApp({ last: App.ratingOf(S) });
  if (MODE.mode !== 'run') return finishMode(); $('end').classList.add('run');
  Runs.remember(S.keep);                                  // what the city remembers (ACT1.md §10)
  if (S.keep.regulars) saveStanding({ ...loadStanding(), ...S.keep.regulars });   // the regulars' standing (§11)
  const r = Runs.record(RUN.id, { par: RUN.par, delivered: S.done, target: S.target, late: SIDES ? S.strikes : S.late, score: S.score, failed: !!S.failed, rating: App.ratingOf(S) });
  const i = Runs.ORDER.indexOf(RUN.id), next = i < 0 ? null : Runs.RUNS[i + 1], star = n => '★'.repeat(n) + '☆'.repeat(3 - n);
  const struck = J.strikesOf(RUN) && S.strikes >= J.strikesOf(RUN);
  const why = HARD ? (struck ? 'three late drops: the shift is lost' : !r.done ? `deliver all ${S.target} to complete ${RUN.name}` : r.stars === 1 ? 'every box delivered · and you still owe the moped' : r.stars === 2 ? `the moped is paid · €${RUN.par} for the third star` : 'the moped is paid, and there is some left') : RUN.endless ? `${S.done} jobs · ${struck ? `${COUNT[S.strikes].toLowerCase()} late drops ended it` : 'the clock ended it'}${r.stars < 3 ? ` · ${RUN.stars[r.stars]} for the next star` : ''}`
    : r.done ? (r.stars === 1 ? (SIDES ? 'every box delivered · not without a strike' : 'every box delivered · some late') : r.stars === 2 ? `every box on time · €${RUN.par} for the third star` : 'every box on time, and good money') : struck ? `${COUNT[S.strikes].toLowerCase()} ${SIDES ? 'strikes' : 'late drops'}: the shift is lost` : `deliver all ${S.target} to complete ${RUN.name}`;
  const build = S.perks.length ? `<p class="hint">${HARD ? 'wearing' : 'your build'}: ${S.perks.map(p => esc(PERKS[p].name)).join(' · ')}</p>` : '';
  // (v3.30) the long shift: each new star opens two trade-offs for every shift after it, and the result is a line to send
  // (v6.17: a star opens one more thing for every bag, now that this run carries one)
  const gained = RUN.endless ? Array.from({ length: Math.max(0, r.stars - r.starsWas) }) : [];
  const longText = RUN.endless ? longShare({ results: S.results, score: S.score, stars: r.stars, perks: S.bag.map(id => tr(Bag.ITEMS[id].name[0])).slice(0, 4) }, location.href.split('#')[0].replace(/[?&](lang|seed)=[^&]*/g, '')) : '';
  const share = RUN.endless && S.done ? `<p class="dailyGrid">${esc(longText.split('\n')[1].split(' · ')[0])}</p><button class="btn ghost wide" id="shareLong" type="button">COPY THE RESULT</button><pre class="shareText" id="shareText" translate="no" hidden>${esc(longText)}</pre>` : '';
  const opened = r.opened.map(id => `<p class="runOpened">${esc(Runs.BY_ID[id].name)} IS OPEN</p>`).join('') + (r.extrasOpened ? '<p class="runOpened">THE DAILY AND THE WEEK ARE OPEN</p>' : '') + (RUN.id === 'night' && r.first ? '<p class="runOpened">ACT 1 COMPLETE</p>' : '');
  // who you have met, and what that opened (v4.0): the drawer that fills up shift by shift
  // (v5.0) the bag: what each thing brought in, and what is new in every bag after this
  const kept = KIT ? ([...openedNow.filter(o => o.thing), ...gained].forEach(() => Bag.openOne()), Bag.keepRun)({ done: r.done && !RUN.endless, boss: S.boss?.id, beat: !!S.boss?.beat }) : null, brought = bagRowHtml();
  const fresh = kept ? kept.opened.map(id => `<div class="newThing">${thingIcon(id, 40)}<span><i>NEW IN THE BAG</i><b>${esc(Bag.ITEMS[id].name[0])}</b><small>${esc(Bag.lineOf(id))}</small></span></div>`).join('') : '';
  const heardOf = KIT ? Object.entries(S.keep.doors || {}) : [], stories = heardOf.length ? `<p class="metBox"><b>AT THE DOOR</b><br>${heardOf.map(([id, k]) => `<span>${esc(Box.DOORS[id.split('@')[0]].name)} ${k}/${Box.PARTS}</span>`).join(' · ')}</p>` : '';
  // (v6.15) the best call of the shift and the dearest, in the words of the buttons you pressed
  const called = callsHtml();
  const known = SIDES ? DETOURS.filter(d => S.met[d.id]) : [], met = SIDES ? `<p class="metBox"><b>PEOPLE MET ${known.length}/${DETOURS.length}</b>${known.length ? '<br>' : ''}${known.map(d => `<span>${esc(d.short)}</span>`).join(' · ')}</p>` : '';
  // (v4.4) NIGHT's drawer: what you know, and how many are still shut
  const told = NIGHT ? learned.map(id => `<p class="runOpened known">${secretIcon(id === 'order' ? 'box' : id === 'zombies' ? 'zombie' : id === 'goods' ? GOODS[goodsIs() - 1].icon : 'key', 26)}<span>${esc(secretLine(id))}</span></p>`).join('') + (toldBefore(S.known) >= ANSWER && toldBefore(S.memory.doors) < ANSWER ? `<p class="runOpened known">${secretIcon('key', 26)}<span>${esc(beforeLine(ANSWER)[0])}</span></p>` : '') : '';
  const go = r.done && next && Runs.unlocked(next.id, r.all) ? `<a class="btn prime wide" id="nextRun" href="${Runs.runHref(next.id, location.search)}">NEXT · ${esc(next.name)}</a>` : '';
  $('endTitle').textContent = RUN.endless ? `${S.done} BOXES` : r.done ? `${RUN.name} COMPLETE` : 'NOT YET';
  const carried = S.seen.length ? `<div class="carried"><h3>WHAT YOU CARRIED</h3><ul>${S.seen.map(x => `<li>${esc(x.contents)} <small>· ${x.how}</small></li>`).join('')}</ul></div>` : '';
  // (v4.1) the result first: stars, euros, the shift's line, NEXT; the rest is one tap away
  $('endStats').innerHTML = `<div class="dailyBox runBox"><p class="runStars" aria-label="${r.stars} of 3 stars">${[...star(r.stars)].map(ch => `<span class="st">${ch}</span>`).join('')}</p><p class="endEur">${euros(S.score)}</p><p class="hint">${esc(why)}${r.newBest && r.all[RUN.id].plays > 1 ? ' · a new best' : ''}</p>${brought}${called}${stories}${opened}${fresh}${openedNow.map(o => `<p class="runOpened">OPENED FOR GOOD: ${esc(o.name)}</p>`).join('')}${told}${lineHtml()}${share}${go}</div>${NIGHT ? drawerHtml() : ''}`
    + `<details class="endMore"><summary>THE WHOLE SHIFT</summary>${build}${met}${HARD ? `<p>moped rent <b>−€${RUN.rent}</b></p>` : ''}<p>earned <b>€${S.score + (RUN.rent || 0)}</b></p><p>deliveries <b>${RUN.endless ? `${S.done} · best ${r.all[RUN.id].best}` : `${S.done}/${S.target}`}</b></p><p>on time <b>${S.done - S.late}</b></p>${J.strikesOf(RUN) ? `<p>strikes <b>${S.strikes}/${J.strikesOf(RUN)}</b></p>` : ''}${S.sold ? `<p>sold <b>${S.sold}</b></p>` : ''}<p>best streak <b>${S.bestStreak}</b></p>${carried}</details>`;
  $('endNote').textContent = RUN.endless ? (struck ? 'Too many late drops.' : 'Ten o\'clock. The shift is over.') : r.done ? 'Every box delivered.' : struck ? (SIDES ? 'Too many strikes.' : 'Too many late drops.') : 'The shift ended.';
  const again = $('again'); if (again) { again.textContent = RUN.endless ? `${RUN.name} AGAIN` : r.done ? `${RUN.name} AGAIN · A NEW SHIFT` : `TRY ${RUN.name} AGAIN`; again.classList.toggle('prime', !go); again.classList.toggle('ghost', !!go); again.onclick = () => { location.href = Runs.runHref(RUN.id, location.search); }; }
  if ($('shareLong')) $('shareLong').onclick = async () => { const pre = $('shareText'); pre.hidden = false; try { await navigator.clipboard.writeText(longText); $('shareLong').textContent = 'COPIED'; } catch { $('shareLong').textContent = 'SELECT AND COPY'; } };
  $('end').hidden = false; mountLine(RUN.name);
  sfx(RUN.id === 'night' && r.first && r.done ? 'act' : r.done ? 'end' : 'miss');
  game.result = RUN.endless ? { ...r, gained, text: longText } : r;
}

// THE SECRETS (v4.4, secrets.js): one line each, the drawing once you have seen what it is of, and a keyhole for
// every one still shut
const orderIs = () => S?.secrets?.order | 0, metIs = () => S?.secrets?.zombies | 0, goodsIs = () => Math.min(GOODS_ALL, S?.secrets?.goods | 0), secretLine = id => (id === 'goods' ? GOODS[goodsIs() - 1].line : id === 'order' ? orderLine(orderIs()) : id === 'zombies' ? zombieLine(metIs()) : SMALL[id].line)[0];
function drawerHtml() {
  const m = S.secrets || {}, n = orderIs(), row = (name, line, n = '') => `<li><b>${esc(name)}${n ? ` <i>${n}</i>` : ''}</b><span>${esc(line)}</span></li>`, known = SMALL_IDS.filter(id => m[id]);
  const bag = GOODS.slice(0, goodsIs()), told = toldBefore(S.known), heard = Object.keys(S.known || {}).some(k => k.endsWith('@night')); if (!n && !known.length && !bag.length && !heard) return '';
  return `<details class="endMore secrets"${S.keep.secrets || Object.keys(S.keep.doors || {}).some(k => k.endsWith('@night')) ? ' open' : ''}><summary>SECRETS ${knownOf(m)}/${TOTAL}</summary><div class="secretBox">${n >= REVEALED ? drawingSvg(n, n >= WHOLE ? moodFace('info') : '') : ''}<ul>${n ? row(ORDER_NAME[0], orderLine(n)[0]) : ''}${metIs() ? row(ZOMBIES[0], zombieLine(metIs())[0]) : ''}</ul></div><ul class="secretList">${heard ? row(BEFORE_NAME[0], beforeLine(told)[0], `${Math.min(told, ANSWER)}/${ANSWER}`) : ''}${bag.map(g => `<li class="bagged">${secretIcon(g.icon, 34)}<div><b>${esc(g.name[0])}</b><span>${esc(g.line[0])}</span></div></li>`).join('')}${known.map(id => row(SMALL[id].name[0], SMALL[id].line[0])).join('')}</ul>${knownOf(m) < TOTAL ? `<p class="shut" aria-label="${TOTAL - knownOf(m)} still shut">${secretIcon('key', 22).repeat(TOTAL - knownOf(m))}</p>` : ''}</details>`;
}

// THE SHIFT AS A LINE (v4.0, shiftline.js): the shift drawn over the city, on the end card; a tap opens
// the whole picture, to keep or to send. Every run has one, with side tracks or without.
const appHtml = () => { const r = App.ratingOf(S); return `<div class="vieEnd" role="group" aria-label="WHAT THE APP SAYS">${vie()}<span>${esc(HARD && S.score < 0 ? HARD_VERDICTS.short.en : HARD && r >= 3 ? HARD_VERDICTS.even.en : App.verdictOf(r))}</span><b>${deci(App.showRating(r))} ★</b></div>`; };
const lineHtml = () => `${appHtml()}<button class="lineBox" id="lineBox" type="button" aria-label="the shift as a line"><canvas id="lineCv"></canvas></button><div class="lineBtns"><button class="btn ghost" id="lineSave" type="button">SAVE THE PICTURE</button><button class="btn ghost" id="lineShare" type="button" hidden>SHARE</button></div>`;
function mountLine(name) {
  const cv = $('lineCv'), line = J.lineOf(S); if (!cv) return; if (line.stops.length < 1) { $('lineBox').hidden = true; $('lineSave').hidden = true; return; }
  const opts = { line, net, pack: PACK, ground: { water: board.water }, skin: SKIN, errand: id => J.errandName(id) || '' }, d = Math.min(2, devicePixelRatio || 1), r = cv.getBoundingClientRect();
  cv.width = Math.max(1, Math.round(r.width * d)); cv.height = Math.max(1, Math.round(r.height * d)); game.line = drawLine(cv, { ...opts, scale: d * Math.max(0.8, Math.min(1.15, r.width / 330)) });
  const pic = () => { const c = document.createElement('canvas'); game.picture = drawPicture(c, { ...opts, title: tr(name), sum: `${euros(S.score)} · ${S.done}/${S.run.endless ? '∞' : S.target}${S.failed ? ` · ${tr('STRUCK OUT')}` : ''}`, foot: tr(`Helsinki · shift ${S.seed}`) }); return c; };
  const file = () => new Promise(done => pic().toBlob(b => done(new File([b], `toko-move-${S.seed}.png`, { type: 'image/png' })), 'image/png'));
  $('lineSave').onclick = async () => { const f = await file(), a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  let can = false; try { can = !!navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] }); } catch {}
  $('lineShare').hidden = !can; $('lineShare').onclick = async () => { try { await navigator.share({ files: [await file()] }); } catch {} };
  $('lineBox').onclick = () => { $('linePic')?.remove(); const v = document.createElement('div'); v.className = 'veil'; v.id = 'linePic'; v.innerHTML = `<div><img alt="the shift as a line" src="${pic().toDataURL('image/png')}"><button class="btn prime" type="button">CLOSE</button></div>`; v.onclick = () => { v.remove(); markUi(); }; document.body.append(v); };
}

// what every end card with a bag shows: what each thing brought in, and the best and the dearest call
const bagRowHtml = () => (KIT && S.bag.length ? `<div class="bagRow" role="group" aria-label="the bag">${S.bag.map(id => `<span data-thing="${id}">${thingIcon(id, 30)}€${S.bagEur[id] || 0}</span>`).join('')}</div>` : '');
function callsHtml() {
  const calls = KIT ? J.callsOf(S, id => net.name(id)) : {}, { best: up, worst: down } = calls, callRow = (head, cls, label, what) => `<p class="call ${cls}"><small>${head}</small>${label}<b>${what}</b></p>`;
  return (up ? callRow('BEST CALL', 'up', `<span>${esc(up.label)}</span>`, `+€${up.eur}`) : '')
    + (down ? callRow('WORST CALL', 'down', down.late ? `<span><i>Late to</i> ${esc(down.late)}</span>` : `<span>${esc(down.label)}</span>`, down.lost ? 'a box lost' : down.late ? (down.none ? 'no pay' : 'half the pay') : down.eur < 0 ? `−€${-down.eur}` : mins(down.secs)) : '');
}
const newThing = id => `<div class="newThing">${thingIcon(id, 40)}<span><i>NEW IN THE BAG</i><b>${esc(Bag.ITEMS[id].name[0])}</b><small>${esc(Bag.lineOf(id))}</small></span></div>`;
// (v6.19) THREE THINGS STAY OVERNIGHT: the week's bag is packed again every evening, by you
const KEEP = 3, topThings = () => [...S.bag].sort((a, b) => (S.bagEur[b] || 0) - (S.bagEur[a] || 0)).slice(0, KEEP);
function mountKeep(w) {
  const box = $('keepBox'); if (!box) return;
  const paint = () => { for (const b of box.querySelectorAll('button')) b.setAttribute('aria-pressed', String(w.bag.includes(b.dataset.keep))); $('keepN').textContent = `${w.bag.length}/${Math.min(KEEP, S.bag.length)}`; };
  box.onclick = ev => { const b = ev.target.closest('button'); if (!b) return; const id = b.dataset.keep;
    w.bag = w.bag.includes(id) ? w.bag.filter(x => x !== id) : [...w.bag, id].slice(-KEEP); W.saveWeek(w, MODE.store); paint(); };
  paint();
}

// The daily's end: the grid, the euros, whether this finish stands, the streak,
// and the line to send. The week's: the day banked, the rent, and tomorrow.
function finishMode() {
  const done = J.complete(S), again = $('again');
  if (MODE.errand) {
    // today's errand: the first finish stands, and the line to send
    const lost = !done, text = errandShare(MODE, { results: S.results, target: S.target, score: S.score, lost, perks: S.perks.map(p => PERKS[p].name) }, location.href.split('#')[0].replace(/[?&](lang|seed|date)=[^&]*/g, ''));
    const rec = recordDaily(MODE.key, { results: [...S.results], score: S.score, target: S.target, done, text }, errandStore());
    $('endTitle').textContent = `ERRAND ${MODE.number}${done ? ' DONE' : ' LOST'}`;
    $('endStats').innerHTML = `<div class="dailyBox runBox"><p class="dailyHead">${esc(MODE.mission.name)} · ${esc(MODE.label)} · the same errand for everyone</p><p class="dailyGrid">${esc(text.split('\n')[1])}</p>`
      + `<p class="hint">${rec.first ? 'This finish is the day\'s result.' : `Today's result already stands. This one was practice.`} · ${streak(MODE.key, errandStore())} day streak</p>`
      + `<button class="btn prime wide" id="shareDaily" type="button">COPY THE RESULT</button><pre class="shareText" id="shareText" hidden>${esc(text)}</pre>${lineHtml()}</div>`;
    $('endNote').textContent = 'A new errand tomorrow.';
    $('shareDaily').onclick = async () => { const pre = $('shareText'); pre.hidden = false; try { await navigator.clipboard.writeText(text); $('shareDaily').textContent = 'COPIED'; } catch { $('shareDaily').textContent = 'SELECT AND COPY'; } };
    if (again) { again.textContent = 'PLAY IT AGAIN · PRACTICE'; again.classList.remove('prime'); again.classList.add('ghost'); again.onclick = () => { location.href = location.href; }; }
    $('end').hidden = false; mountLine(MODE.mission.name); sfx(done ? 'end' : 'miss'); game.result = { mode: 'errand', first: rec.first, done, id: MODE.mission.id, text };
    return;
  }
  if (MODE.mode === 'mission') {
    const m = MODE.mission, rec = recordMission(m.id, { done, score: S.score }), next = MISSIONS[MISSIONS.indexOf(m) + 1];
    const why = done ? 'Every errand run.' : S.strikes >= STRIKES ? `Two late drops: ${m.name.toLowerCase()} is lost.` : 'The errand did not get done.';
    $('endTitle').textContent = done ? 'MISSION COMPLETE' : 'MISSION LOST';
    $('endStats').innerHTML = `<div class="dailyBox runBox"><p class="dailyHead">${esc(m.name)} · ${esc(m.title)}</p><p class="hint">${esc(why)}</p>`
      + (S.perks.length ? `<p class="hint">${HARD ? 'wearing' : 'your build'}: ${S.perks.map(p => esc(PERKS[p].name)).join(' · ')}</p>` : '')
      + (rec.opened ? `<p class="runOpened">${esc(next.name)} IS OPEN</p>` : '') + (rec.perk ? `<p class="runOpened">A NEW PERK: ${esc(PERKS[rec.perk].name.toUpperCase())}</p>` : '')
      + (done && next && rec.all && missionOpen(next.id, rec.all, true) ? `<a class="btn prime wide" id="nextRun" href="?mission=${next.id}">NEXT · ${esc(next.name)}</a>` : '')
      + `${lineHtml()}</div><p>earned <b>€${S.score}</b></p><p>deliveries <b>${S.done}/${S.target}</b></p><p>strikes <b>${S.strikes}/${STRIKES}</b></p>`;
    $('endNote').textContent = done ? 'A new version of it every time you run it.' : 'Every attempt is a different errand.';
    if (again) { again.textContent = done ? `${m.name} AGAIN · A NEW VERSION` : `TRY ${m.name} AGAIN`; again.classList.toggle('prime', !done); again.classList.toggle('ghost', done); again.onclick = () => { location.href = location.href.replace(/[?&]seed=\d+/, ''); }; }
    $('end').hidden = false; mountLine(m.name); sfx(done ? 'end' : 'miss');
    game.result = { mode: 'mission', id: m.id, done, strikes: S.strikes, perks: [...S.perks], opened: rec.opened };
    return;
  }
  if (MODE.mode === 'daily') {
    const rec = recordDaily(MODE.key, { results: [...S.results], score: S.score, target: S.target, euros: true });
    const stars = Runs.starsFor(RUN, { delivered: S.done, target: S.target, late: S.strikes, score: S.score, failed: !!S.failed });
    const text = dailyShare(MODE, S.results, S.target, S.score, location.href.split('#')[0].replace(/[?&](lang|seed)=[^&]*/g, ''), { stars, bag: topThings().map(id => tr(Bag.ITEMS[id].name[0])) });
    $('endTitle').textContent = `DAILY ${MODE.number}${done ? ' COMPLETE' : ''}`;
    $('endStats').innerHTML = `<div class="dailyBox runBox"><p class="dailyHead">${esc(MODE.label)} · the same shift for everyone</p><p class="runStars" aria-label="${stars} of 3 stars">${[...'★'.repeat(stars) + '☆'.repeat(3 - stars)].map(ch => `<span class="st">${ch}</span>`).join('')}</p><p class="dailyGrid">${esc(text.split('\n')[1])}</p>${bagRowHtml()}${callsHtml()}`
      + `<p class="hint">${rec.first ? 'This finish is the day\'s result.' : `Today's result already stands: €${rec.record.score}. This one was practice.`} · ${streak(MODE.key)} day streak</p>`
      + `<button class="btn prime wide" id="shareDaily" type="button">COPY THE RESULT</button><pre class="shareText" id="shareText" hidden>${esc(text)}</pre>${lineHtml()}</div>`;
    $('endNote').textContent = 'A new daily tomorrow.';
    $('shareDaily').onclick = async () => { const pre = $('shareText'); pre.hidden = false; try { await navigator.clipboard.writeText(text); $('shareDaily').textContent = 'COPIED'; } catch { $('shareDaily').textContent = 'SELECT AND COPY'; } };
    if (again) { again.textContent = 'PLAY IT AGAIN · PRACTICE'; again.classList.remove('prime'); again.classList.add('ghost'); again.onclick = () => { location.href = location.href; }; }
    $('end').hidden = false; mountLine(`DAILY ${MODE.number}`); game.result = { mode: 'daily', first: rec.first, score: S.score, text };
    return;
  }
  // the week: the day closes with what it banked (×PER_EURO: week.js counts points)
  Runs.remember(S.keep); if (S.keep.regulars) saveStanding({ ...loadStanding(), ...S.keep.regulars });
  const w = W.close(MODE.week, { score: S.score * W.PER_EURO, results: [...S.results] }); W.saveWeek(w, MODE.store);
  w.bag = topThings(); W.saveWeek(w, MODE.store); openedNow.filter(o => o.thing).forEach(() => Bag.openOne());
  const over = W.isOver(w), v = W.verdict(w), was = Bag.loadBag().open, won = over && v.paid && Bag.openOne() > was ? Bag.LATER[was] : null, p = W.pace(w), day = w.shifts[w.shifts.length - 1];
  $('endTitle').textContent = `${day.name} ${done ? 'DONE' : 'OVER'}`;
  $('endStats').innerHTML = `<div class="dailyBox runBox"><p class="dailyHead">Week ${w.seed} · ${esc(day.name)}</p><p class="dailyGrid">${W.dayGrid(day.results, S.target)} · €${day.euros}</p>`
    + `<div class="weekStrip">${W.DAY_NAMES.map((d, i) => `<span class="wd${w.shifts[i] ? ' done' : ''}"><b>${d.slice(0, 3)}</b><i>${w.shifts[i] ? `€${w.shifts[i].euros}` : '·'}</i></span>`).join('')}</div>`
    + (over ? `<p class="weekVerdict ${v.paid ? 'paid' : 'short'}">${v.paid ? `RENT PAID · €${v.over} over` : `SHORT €${-v.over} ON THE RENT`}</p>` : `<p class="hint">€${p.total} of €${W.rentOf(w)} · about €${p.perDay} a shift to go</p>`)
    + (over || S.bag.length <= KEEP ? bagRowHtml() : `<div class="keep"><p class="mutHead"><span>THREE THINGS STAY WITH YOU</span> <b id="keepN"></b></p><div id="keepBox">${S.bag.map(id => `<button type="button" data-keep="${id}">${thingIcon(id, 34)}<span><b>${esc(Bag.ITEMS[id].name[0])}</b><small>€${S.bagEur[id] || 0}</small></span></button>`).join('')}</div></div>`)
    + (won ? newThing(won) : '') + callsHtml() + `${lineHtml()}</div>`; mountKeep(w);
  $('endNote').textContent = over ? 'Friday night. The week is done.' : `${W.DAY_NAMES[w.day]} is next.`;
  if (again) { again.textContent = over ? 'A NEW WEEK' : `NEXT · ${W.DAY_NAMES[w.day]}`; again.classList.add('prime'); again.classList.remove('ghost');
    again.onclick = () => { if (over) W.clearWeek(MODE.store); location.href = location.href; }; }
  $('end').hidden = false; mountLine(day.name); game.result = { mode: 'week', day: day.name, euros: day.euros, over, paid: v.paid, total: v.total };
  sfx(over ? (v.paid ? 'act' : 'miss') : 'end');
}

// ── start ──────────────────────────────────────────────────────────────────
async function start() {
  await ready;
  $('title').hidden = true; stage.hidden = false;
  if (MODE.mode === 'week' && W.isOver(MODE.week)) { W.clearWeek(MODE.store); location.href = location.href; return; }
  const own = MODE.mode !== 'daily' && !MODE.errand, carry = MODE.mode === 'week' ? (MODE.week.bag || []).filter(id => Bag.ITEMS[id]) : [];   // the daily is the same shift for everyone: nothing of this device's in it
  // a run's perks come from the same pool the missions grow (the daily's is the first three, the same for everyone)
  let run = MODE.mode === 'mission' || !RUN.perks ? RUN : { ...RUN, perkPool: perkPool(own ? doneCount(loadMissions()) : 0, own ? Runs.loadRuns().long.stars : 0) };   // (v3.30) and what the long shift's stars opened
  // ?written is the shift as v3.21 dealt it, for a seed a test or a trailer names: the written deck only,
  // none made from modules (v3.22), and an ordinary day (v3.23)
  if (params.has('written')) run = { ...run, modules: 0, days: false };
  S = J.newRun(net, run, SEED, { memory: own ? { ...Runs.memoryFor(), bag: Bag.loadBag().open, carry } : MODE.mode === 'daily' ? { runs: 1 } : {}, standing: own ? loadStanding() : {} }); shownMin = null; shownRating = 5; heard = new Set(); appKeeps = App.loadApp();
  play = PL.start({ version: BUILD_VERSION, mode: MODE.errand ? 'errand' : MODE.mode, run: MODE.mode === 'mission' ? MODE.mission.id : RUN.id, seed: SEED, day: S.day });
  if (MODE.mode === 'week') { W.begin(MODE.week); W.saveWeek(MODE.week, MODE.store); } shownEur = 0; shownDone = 0; bagShown = 0; arrived = null;
  sizeFrame(); paintHud();
  busy = true; try { await forecast(); } finally { busy = false; }
  render();
}
paintTitle(); ready.then(() => { const e = $('peopleBox'); if (e && !e.innerHTML) e.innerHTML = peopleAll(); }).catch(() => {});
$('play')?.addEventListener('click', start);
addEventListener('resize', () => { if (!stage.hidden) { sizeFrame(); fitTop(); if (boardOpen) openBoard(true); else if (waysOn && !busy) { const c = J.card(net, S); if (c?.kind === 'route') { board.resize(); measurePanel(); const { opts, cam } = waysView(c); board.draw({ ...opts, cam }); } } } });
sizeFrame();

// For the gates: what the screen is showing, read-only. Every action a gate
// takes is a tap on a real button.
// `boards` counts the hops played on the board — a hurried player skips each
// in a frame, so a gate counts them rather than hoping to sample one.
// `board()` (v3.8) says what the board stands on, and `probe(lat, lon)` reads
// the colour it painted at a real place — so a gate can ask whether the South
// Harbour is water without knowing anything about the projection.
const game = { version: BUILD_VERSION, mode: MODE.mode, run: RUN, seed: SEED, ready, state: () => S,
  // the two machines, as one reading (v3.20): where the run is (journey.js STATES), where the screen is (UI),
  // where the run may go next, what the card offers, and anything that does not hold
  plays: () => PL.summarise(PL.load()), playReport: () => PL.report(PL.load(), BUILD_VERSION), playing: () => play,
  machine: () => { const st = S ? J.stateOf(S) : null, c = S && st !== 'end' ? J.card(net, S) : null;
    return { state: st, ui: uiState(), next: st ? J.STATES[st].next : [], about: st ? J.STATES[st].card : UI[uiState()],
      options: c ? c.options.map(o => ({ label: o.label, price: o.price, tier: o.tier || null })) : [], problems: S ? J.check(net, S) : [] }; }, net: () => net, card: () => (S ? J.card(net, S) : null), busy: () => busy, scene: () => scene, result: null, boards: 0,
  xy: id => { const p = board.xy(id), d = board.d; return { x: p.x / d, y: p.y / d }; },            // where a stop is on the screen's map, css px
  sideTags: () => (still && !$('v3mini').hidden && J.stateOf(S) === 'detour' ? mini.tags?.length || 0 : 0),
  board: () => ({ ground: !!board?.ground, sea: board?.sea?.sea.length || 0, islands: board?.sea?.islands.length || 0, streets: board?.streets.length || 0, marks: board?.marks.length || 0, ms: board?.baseMs ?? null, view: board?.view || null }),
  probe: (lat, lon) => { if (Array.isArray(lat)) return lat.map(([a, o]) => game.probe(a, o)); if (!board?.fit || !$('v3board').classList.contains('on')) return null; const p = board.fit(lat, lon), c = $('v3board'); if (p.x < 0 || p.y < 0 || p.x >= c.width || p.y >= c.height) return null; return [...c.getContext('2d').getImageData(Math.round(p.x), Math.round(p.y), 1, 1).data].slice(0, 3); } };
globalThis.__tm3 = game;
markUi(); ready.then(markUi, () => {});
audio = mountAudio(game, { button: 'v3sound', clock: () => S?.clock ?? 0 });
rumble.button($('v3sound'), { id: 'v3rumble', icon: true, css: 'position:absolute;top:calc(env(safe-area-inset-top) + 58px);right:calc(env(safe-area-inset-right) + 8px);z-index:5;width:44px;height:44px;border-radius:50%;border:0;background:#fff;color:#233d4d;font:700 19px/1 system-ui;cursor:pointer' });
