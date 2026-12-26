// Suds Jack v10 — the rules, the input and the HUD. The picture is js/ (WebGL),
// handed the state below once a frame; without it this file draws the old
// Horizon Mesh lines itself. See DESIGN.md. No imports: test/core.mjs runs it bare.
// Bomb Jack × Tempest × Tiny Wings × Suda51

(() => {
  "use strict";

  const canvas = document.getElementById("c");
  const ctx = canvas.getContext("2d");
  const elScore = document.getElementById("score");
  const elBest = document.getElementById("best");
  const elLives = document.getElementById("lives");
  const elWave = document.getElementById("wave");
  const overlay = document.getElementById("overlay");
  const playBtn = document.getElementById("play");
  const elMult = document.getElementById("mult");
  const elSuds = document.getElementById("suds");
  // js/words.js, if it is there: the same line in the player's language
  const tell = window.__sudzWords || ((s, v) => { for (const k in v) s = s.replaceAll(`{${k}}`, v[k]); return s; });
  const overlayTag = overlay.querySelector(".tag");
  const overlaySub = overlay.querySelector(".sub");
  const overlayHowto = overlay.querySelector(".howto");
  const overlayHint = overlay.querySelector(".hint");

  const VERSION = "v11";
  const LANES = 9, MID = 4;
  const SLICE_COUNT = 31;
  const SLICE_SPACING = 0.036;

  // Physics — z is UP, 0 = ground
  // THE JUMP IS THE GAME (Bomb Jack's): hold and it goes high and floats down, let
  // go and it is short; a tap up there stops you where you are; down dives.
  const JUMP_V = 17, BOOST_V = 23, BOUNCE_V = 13;
  const RISE_G = 30, CUT_G = 74, FALL_G = 38;    // going up held, going up let go, coming down
  const GLIDE = -3, DIVE = -34, HANG_V = 5.4;    // the floating speed, the dive, what a tap gives you
  const GLIDE_COST = 0.5, HANG_COST = 0.13;      // of your air, a second and a tap; the web and what you catch give it back
  const MOVE_SPEED = 8;
  const ROUND_R = 2.86;                          // a ring's middle is this far off the web, world units (js/space.js)
  const PLAYER_DEPTH = 0.88;
  const HUNT_DEPTH = 0.79, HUNT_LANES = 2.6, HUNT_UP = 2.4;      // the hunter: where it stops steering, and how fast it steers
  const HIT_NEAR = 0.862, HIT_PAST = 0.906;      // how far off he can still catch a bubble
  const HURT_NEAR = 0.868, HURT_PAST = 0.891;    // and what can hurt him: only what touches him in the picture
  const JUMP_UNITS = 0.62;                       // js/space.js JUMP: height in the rules → in the world
  const WAVE_LEN = 34, FLIGHT = 3.4, FLIGHT_Z = 6.6;
  const HI_KEY = "sudsJack.horizon.best";

  // Perspective — low camera, deep Tempest-style web
  const FAR_SCALE = 0.035;
  const NEAR_SCALE = 1.0;
  const VANISH_Y = 0.48;
  const NEAR_Y = 0.92;
  const DEPTH_CURVE = 1.8;
  const MESH_WIDTH = 1.16;
  const ELEV_PX = 36;

  let W = 0, H = 0, dpr = 1;
  let mode = "title";
  let score = 0, best = Number(localStorage.getItem(HI_KEY) || 0) || 0;
  let lives = 3, mult = 1, combo = 0;
  let t = 0, last = 0, hue = 172, seed = 11;
  let distance = 0, intensity = 1, wave = 1;
  let shake = 0, flash = 0, travelled = 0;
  let warned = false, surge = null, surgeAt = WAVE_LEN, flight = 0, flown = 0;      // THE BIG ONE: see launch()
  let nearAt = 0, overAt = 0, thaw = 0, via = "key", taught = 0, padStartDown = false;
  let suds = 0, lit = null, thingId = 0, events = [], held = false, buffer = 0, vel = 0, air = 1, over = false, diving = false, slams = 0;
  let rich = 0, haul = 0, worth = 100, golden = false, toldDive = 0;      // THE TURN: phrases still to come out gold, how many you have had, whether any are left
  // Some waves are SHUT: the web closes into a ring and lane 8 has lane 0 for a
  // neighbour, so there is no end to be cornered at, and none to rest against
  // (js/space.js ROADS draws them; the test holds the two lists together).
  const SHUT = [0, 1, 0, 1, 0, 1, 0], shutWave = n => !!SHUT[(Math.max(1, n) - 1) % SHUT.length];
  let shut = false;            // and you are standing on it: it opens under every flight
  const fit = (l, ring = shut) => ring ? ((l + 0.5) % LANES + LANES) % LANES - 0.5 : Math.max(0, Math.min(LANES - 1, l));
  const away = (a, b) => { const d = a - b; return shut ? ((d % LANES) + LANES * 1.5) % LANES - LANES / 2 : d; };      // how far a is to the right of b, the short way
  const say = (type, more) => { events.push(Object.assign({ type, lane: player.lane, depth: PLAYER_DEPTH, up: player.z * JUMP_UNITS }, more)); };

  const keys = new Set();
  // One thumb, anywhere: drag to steer, flick up or tap to jump, and a second
  // finger jumps the moment it lands.
  const thumbs = new Map();
  let steer = null;            // the lane a dragging thumb is asking for
  let padJumpDown = false, padDown = false, padYDown = false;

  const player = {
    lane: (LANES - 1) / 2,
    z: 0, vz: 0,
    onGround: true, floating: false,
    boostUntil: 0, invuln: 0, facing: 1
  };

  let slices = [];
  let nextSliceId = 0;
  let nextFarRow = -1;
  let things = [];
  let particles = [];
  let spawnTimer = 0.55;
  let lastSpawnLane = -1;
  // the old blips, for when there is no js/sound.js
  let audioCtx = null;
  function ensureAudio() {
    window.__sudzView?.unlock();
    if (audioCtx || window.__sudzView) return;
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
  }
  function blip(freq, dur, type, vol, slide) {
    if (!audioCtx || window.__sudzView) return;
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = type || "square";
    o.frequency.value = freq;
    if (slide) o.frequency.linearRampToValueAtTime(slide, audioCtx.currentTime + dur);
    g.gain.value = vol || 0.07;
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    o.connect(g); g.connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + dur);
  }
  function sfxJump(peak) { blip(peak ? 420 : 240, 0.1, "triangle", 0.08, peak ? 560 : 150); }
  function sfxCollect() { blip(700, 0.06, "sine", 0.06, 1000); }
  function sfxBoost() { blip(170, 0.14, "sawtooth", 0.05, 400); }
  function sfxHit() { blip(80, 0.16, "sawtooth", 0.09, 30); }
  function sfxStomp() { blip(120, 0.08, "square", 0.07, 50); }

  function rand() {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function vanish() {
    return { x: W * 0.5, y: H * VANISH_Y };
  }

  function depthCurve(depth) {
    const d = Math.max(0, Math.min(1, depth));
    return Math.pow(d, DEPTH_CURVE);
  }

  function perspectiveScale(depth) {
    const d = depthCurve(depth);
    return FAR_SCALE + (NEAR_SCALE - FAR_SCALE) * d;
  }

  function project(lane, depth, elev, jumpZ) {
    const v = vanish();
    const rawDepth = Math.max(0, Math.min(1.05, depth));
    const d = depthCurve(rawDepth);
    const s = perspectiveScale(rawDepth);
    const nearY = H * NEAR_Y;
    const baseY = v.y + (nearY - v.y) * d;
    const totalElev = Math.max(0, (elev || 0) + (jumpZ || 0));
    const elevPx = totalElev * ELEV_PX * s;
    const totalW = W * MESH_WIDTH * s;
    const x = v.x + (lane - (LANES - 1) / 2) * (totalW / (LANES - 1));
    return { x, y: baseY - elevPx, s };
  }

  // The water rolls gently, and on it stand WAVES: a ramp of foam one lane wide
  // that climbs away from you for six rows and drops. You see it coming, you ride
  // up it, and a jump off it is the big one. (It used to be noise with a
  // threshold: a fifth of the river was "peak", so none of it meant anything.)
  const RAMP_EVERY = 15, RAMP = 6;
  const pick = n => { const x = Math.sin(n * 127.1 + 31.7) * 43758.5453; return x - Math.floor(x); };
  function terrainHeight(lane, row) {
    const world = row * 0.22;
    if (surge !== null && row >= surge - 3 && row < surge + 9) {       // the wall: every lane at once, then flat water behind it
      const up = (surge + 9 - row) / 9; return row < surge ? 0.1 : 0.1 + 0.54 * up * up * (0.94 + 0.06 * Math.sin(lane * 2.3 + row));
    }
    let h = 0.1 + 0.05 * Math.sin(world * 0.5 + lane * 0.65) + 0.04 * Math.sin(world * 1.1 - lane * 0.9) + 0.03 * Math.sin(world * 0.21 + lane * 0.35);
    for (let k = 0; k < 2; k++) {
      const r = row + k * 8, block = Math.floor(r / RAMP_EVERY), ahead = RAMP_EVERY - 1 - (r - block * RAMP_EVERY);
      if (ahead >= RAMP) continue;
      const at = k ? (Math.floor(pick(block * 2) * LANES) + 4) % LANES : Math.floor(pick(block * 2) * LANES), side = Math.abs(lane - at);
      if (side < 2) h = Math.max(h, (0.14 + 0.5 * Math.pow((ahead + 1) / RAMP, 1.2)) * (side ? 0.5 : 1));
    }
    return Math.max(0, Math.min(0.64, h));
  }

  function makeSlice(depth, row) {
    const heights = [];
    const peak = [];
    for (let lane = 0; lane < LANES; lane++) {
      const h = terrainHeight(lane, row);
      heights.push(h);
      peak.push(h > 0.4);
    }
    return { depth, row, heights, peak, id: nextSliceId++ };
  }

  function ensureSlices() {
    if (!slices.length) {
      for (let i = 0; i < SLICE_COUNT; i++) {
        slices.push(makeSlice(i * SLICE_SPACING, i));
      }
      nextFarRow = -1;
    }
    while (slices.length < SLICE_COUNT) {
      const minDepth = Math.min(...slices.map(s => s.depth));
      slices.push(makeSlice(minDepth - SLICE_SPACING, nextFarRow--));
    }
  }

  function terrainAt(lane, depth) {
    if (!slices.length) return 0;
    let behind = null;
    let ahead = null;
    for (const slice of slices) {
      if (slice.depth <= depth && (!behind || slice.depth > behind.depth)) behind = slice;
      if (slice.depth >= depth && (!ahead || slice.depth < ahead.depth)) ahead = slice;
    }
    behind ||= ahead;
    ahead ||= behind;
    const base = Math.floor(lane), round = l => shut ? (l + LANES) % LANES : Math.max(0, Math.min(LANES - 1, l));
    const lo = round(base), hi = round(base + 1), laneMix = lane - base;
    const sample = slice => slice.heights[lo] * (1 - laneMix) + slice.heights[hi] * laneMix;
    if (behind === ahead) return sample(behind);
    const depthMix = (depth - behind.depth) / (ahead.depth - behind.depth);
    return sample(behind) * (1 - depthMix) + sample(ahead) * depthMix;
  }

  function terrainPeak(lane, depth) {
    return terrainAt(lane, depth) > 0.4;
  }

  function currentSpeed() {
    return mode === "play" ? 0.17 + Math.min(0.196, (wave - 1) * 0.028) + Math.min(0.05, Math.max(0, wave - 8) * 0.006) : 0.12;
  }

  function advanceLandscape(dt) {
    const travel = currentSpeed() * dt;
    for (const s of slices) s.depth += travel;
    slices = slices.filter(s => s.depth < 1.08);
    ensureSlices();
    if (mode === "play") {
      distance += travel * 12;
      if (surge === null && !flight && distance > surgeAt) { surge = nextFarRow - 10; warned = false; }
      if (surge !== null) { const top = slices.find(r => r.row === surge); if (top && !warned && PLAYER_DEPTH - top.depth < currentSpeed() * 2) { warned = true; say("surge"); } if (top && top.depth >= PLAYER_DEPTH) launch(); }
    }
    return travel;
  }

  // One thing on the water. `up` is in world units: 0 rides on it.
  function put(kind, lane, back = 0, up = 0, fly = false) {
    const thing = {
      id: ++thingId, kind, up, fly, lit: false,
      lane: fly ? Math.max(0, Math.min(LANES - 1, lane)) : fit(lane, mode === "play" && shutWave(wave)),
      depth: -0.01 - back,
      alive: true,
      phase: rand() * 12,
      gold: rich > 0 && kind !== "orb" && kind !== "boost",
      speed: kind === "dart" ? 1.22 : 1
    };
    things.push(thing);
    lastSpawnLane = Math.round(thing.lane);
    return thing;
  }

  // THE RIVER IS WRITTEN IN PHRASES, not in single notes: each spawn is a small
  // arrangement with an answer in it, and returns how much water it takes up.
  // Half of them are aimed at the lane you are in, because a hazard that comes
  // down somewhere else asks nothing.
  // Spacing is in SECONDS, so a phrase fits the jump it was written for at any speed.
  const GAP = 0.052;
  const PHRASES = {
    trail(l) { const d = l > MID ? -1 : 1; for (let i = 0; i < 5; i++) put("orb", l + d * i * 0.6, at(i * 0.2)); return 1; },
    weave(l) { for (let i = 0; i < 6; i++) put("orb", l + Math.sin(i * 1.05) * 1.6, at(i * 0.22)); return 1.3; },
    // one short hop over a pinwheel, or one on to it
    arc(l) { put("crawler", l, at(0.32)); [[0, 0.4], [0.14, 1.4], [0.32, 1.9], [0.5, 1.4], [0.64, 0.4]].forEach(([s, u]) => put("orb", l, at(s), u)); return 1; },
    // THE LONG ONE: up, and float down a line of rings, with nothing to land on under it
    float(l) { const d = l > MID ? -1 : 1; FLOATS.forEach(([s, u], i) => put("orb", l + d * i * 0.55, at(s), u)); for (const s of [0.65, 1, 1.35]) put("crawler", l + d * s * 2.2, at(s)); return 2.2; },
    // from one side of the web to the other in one jump
    swing(l) { const d = l > MID ? -1 : 1, from = MID - d * 3.4; FLOATS.forEach(([s, u], i) => put("orb", from + d * i * 1.1, at(s), u)); return 2.1; },
    // straight up, through the middle of a ring, and down on what was the ceiling
    across(l) { [[0.12, 1], [0.27, 2], [0.5, 2.6]].forEach(([s, u]) => put("orb", l, at(s), u)); [[0.85, 2.2], [1.15, 1.6], [1.45, 0.9]].forEach(([s, u]) => put("orb", l + LANES / 2, at(s), u)); put("crawler", l, at(1.1)); return 2; },
    // pinwheel to pinwheel, and a ring over every bounce
    hop(l) { const d = l > MID ? -1 : 1; for (let i = 0; i < 3; i++) { put("crawler", l + d * i, at(0.3 + i * 0.86)); put("orb", l + d * (i + 0.5), at(0.3 + i * 0.86 + 0.42), 1.8); } return 2.8; },
    // a sky of them: which way through is up to you
    cloud(l) { for (let i = 0; i < 3; i++) { put("orb", l - 1.1 + (i % 2) * 0.5, at(0.25 + i * 0.34), 1 + i * 0.3); put("orb", l + 1.1 - (i % 2) * 0.5, at(0.42 + i * 0.34), 2.6 - i * 0.3); } put("dart", l, at(0.95), 1.5); return 1.7; },
    guard(l) { put("crawler", l, 0); put("orb", l, at(0.35)); put("crawler", l + (l > MID ? -2 : 2), at(0.55)); put("orb", l + (l > MID ? -2 : 2), at(0.9)); return 1.1; },
    duck(l) { put("boost", l, 0); [[0.2, 2], [0.42, 2.7], [0.75, 2.7], [1.1, 2.2], [1.45, 1.5]].forEach(([s, u]) => put("orb", l, at(s), u)); return 1.6; },
    // under them or over them; over them pays
    // a row of them, low or high: under it, or over it, and the ring says which pays
    darts(l) { const v = 0.22, high = wave > 1 && rand() < 0.5, s = 1 + v * 0.2 / currentSpeed(); for (let i = -1; i <= 1; i++) put("dart", l + i, at(s), high ? 2.3 : 1.2); put("orb", l, at(0.12), high ? 0 : 1.2); put("orb", l, at(0.32), high ? 0.9 : 2.7); return 1; },
    // traffic: they come at every height, and the rings hang between them
    flock(l) { for (let i = 0; i < 4; i++) { const s = 0.5 + i * 0.42; put("dart", l + (i % 2 ? 1.3 : -1.3) * (rand() < 0.3 ? 0 : 1), at(s * 1.5), [2.4, 1.1, 2.9, 1.6][i]); put("orb", l + (i % 2 ? -1 : 1), at(s), [1.6, 2.4, 1.3, 2.5][i]); } return 2; },
    // a wall with one way through, and a way over it for somebody who jumps
    gate(l) { const g = Math.max(1, Math.min(LANES - 2, Math.round(l + (rand() < 0.5 ? -2 : 2)))); for (let i = 0; i < LANES; i++) if (Math.abs(i - g) > 0.5 && (wave > 4 || i % 2 === g % 2 || Math.abs(i - l) < 1)) put("spike", i, 0); put("orb", g, 0); put("orb", g, at(0.25)); put("orb", l, 0, 2.3); return 0.9; },
    // one that comes for you: along the web and up, until it is too close to change its mind
    hunt(l) { put("hunter", MID + (l > MID ? -3 : 3), 0, 1.3); put("orb", l, at(0.45), 1.5); put("orb", l + (l > MID ? -1 : 1), at(0.8), 2.4); return wave > 6 ? 1 : 1.5; },
    swarm(l) { for (let i = 0; i < 4; i++) put("crawler", l - 1.5 + i, at((i % 2) * 0.35)); put("orb", l, at(0.2), 1.9); put("orb", l, at(0.75)); return 1.2; },
  };
  const FLOATS = [[0.12, 1], [0.27, 2.1], [0.48, 2.8], [0.8, 2.6], [1.1, 2.1], [1.4, 1.6], [1.68, 1]];      // a held jump, second by second
  const at = s => s * currentSpeed();
  const BOOK = [["float", 1, 6], ["trail", 1, 2.5], ["weave", 1, 2], ["arc", 1, 4], ["hop", 1, 4], ["swing", 1, 4], ["guard", 1, 2], ["cloud", 2, 4], ["duck", 2, 2.4], ["darts", 2, 4], ["flock", 2, 4], ["gate", 3, 3], ["hunt", 3, 3.4], ["swarm", 4, 3]];
  let lastPhrase = "";
  const RICH = ["swarm", "flock", "hop", "gate", "darts"];           // what the web sends while it is gold: the more the better
  function nextPhrase(forced) {
    if (rich > 0 && !forced) { const name = RICH[Math.floor(rand() * RICH.length)], room = PHRASES[name](Math.max(1, Math.min(LANES - 2, Math.round(player.lane)))); rich--; lastPhrase = name; return room; }
    const open = BOOK.filter(b => b[1] <= wave && b[0] !== lastPhrase);
    let n = rand() * open.reduce((a, b) => a + b[2], 0), name = open[0][0];
    for (const b of open) { n -= b[2]; if (n <= 0) { name = b[0]; break; } }
    name = forced || name; lastPhrase = name;
    if (name === "swing" && mode === "play" && shutWave(wave)) name = "across";
    let lane = rand() < Math.min(0.75, 0.46 + wave * 0.04) ? Math.round(player.lane) : Math.floor(rand() * LANES);
    if (forced === undefined && lane === lastSpawnLane && rand() < 0.6) lane = (lane + 2 + Math.floor(rand() * 5)) % LANES;
    return PHRASES[name](lane);
  }

  // Is there time to get there: along the web, and up, from wherever you are now?
  function canReach(th, v) {
    const left = (PLAYER_DEPTH - th.depth) / v - 0.1; if (left < 0.42) return false;
    if ((Math.abs(away(th.lane, player.lane)) - 0.6) / 6.2 > left) return false;
    const z = (th.up - 0.9) / JUMP_UNITS; if (z <= player.z + 0.2) return player.onGround || player.z - Math.max(0, z) < 34 * left;
    if (z > 4.5) return false;
    const climb = (JUMP_V - Math.sqrt(Math.max(0, JUMP_V * JUMP_V - 2 * RISE_G * z))) / RISE_G;
    return (player.onGround ? 0 : 0.15 + player.z / 12) + climb + 0.12 < left;
  }

  // THE LIT ONE. One ring at a time, always one you can get to from here.
  function light() {
    if (lit && lit.alive) return;
    lit = null;
    let pick = null; const v = currentSpeed();
    for (const th of things) {
      if (!th.alive || th.kind !== "orb" || (pick && th.depth < pick.depth)) continue;
      if (flight) { if (!th.fly || th.depth > 0.8) continue; }
      else if (th.depth < 0.02 || !canReach(th, v)) continue;
      pick = th;
    }
    if (pick) { pick.lit = true; lit = pick; }
  }

  function addSuds(n) { if (suds < 1 && !golden) { suds = Math.min(1, suds + n); if (suds >= 1) say("full"); updateHud(); } }

  // THE BIG ONE. A wave ends in a wall of foam across the whole river. Nobody can
  // miss it or lose to it: it throws you over the bar for three seconds, through
  // a trail of bubbles laid along your own arc, and you land in the next wave.
  const arc = k => FLIGHT_Z * Math.pow(Math.sin(Math.PI * Math.max(0, Math.min(1, k))), 0.62);
  function launch() {
    surge = null; surgeAt = distance + currentSpeed() * FLIGHT * 12 + WAVE_LEN;
    shut = false; player.lane = fit(player.lane); steer = null;
    wave++; intensity = 1 + Math.min(6, wave - 1) * 0.18; flash = 0.35;
    flight = FLIGHT; player.onGround = false; player.floating = true; player.boostUntil = t + FLIGHT; player.vz = BOOST_V;
    for (const th of things) if (th.kind !== "orb" && th.depth > 0.3) th.alive = false;
    rich = 0;
    const v = currentSpeed(), from = player.lane, side = from > MID ? -1 : 1;
    for (let i = 0; i < 13; i++) {
      const when = 0.62 + i * 0.18, lane = MID + (from - MID) * Math.max(0, 1 - i / 4) + side * Math.sin(i * 0.52) * 2.6;
      put("orb", lane, 0, arc(when / FLIGHT) * JUMP_UNITS, true).depth = PLAYER_DEPTH - v * when;
    }
    flown = 0;
    spawnTimer = 0.02; if (lit) { lit.lit = false; lit = null; }
    say("peakjump", { points: 0, big: true }); say("wave", { big: true });
    blip(220 + wave * 35, 0.12, "square", 0.045, 390 + wave * 35);
    updateHud();
  }

  // THE TURN (Bomb Jack's power ball). Charged, a DIVE turns everything sharp on the
  // web to gold, and the next two phrases with it. It is yours to time: early and
  // there is little on the web, late and you have had to live through it. What has
  // turned stays turned until it has gone by, so nothing goes sharp in your hands.
  const sharp = th => th.kind !== "orb" && th.kind !== "boost";
  function turn() {
    suds = 0; haul = 0; golden = true; rich = 2; spawnTimer = Math.min(spawnTimer, 0.01); let n = 0;
    for (const th of things) if (th.alive && sharp(th) && !th.gold) { th.gold = true; th.close = false; n++; }
    worth = Math.round(50 + 30 * Math.pow(Math.min(10, n), 1.5));           // the more you turn at once, the more each of them is worth: that is what waiting is for
    say("wash", { points: pay(200 + n * 50), n }); flash = 0.4; updateHud();
  }
  function take(th, at) {                // each one is worth more than the last, and catching it out of the air keeps you up
    th.alive = false; haul++; if (haul % 2) chainUp();
    if (!player.onGround && !flight) { air = 1; over = false; if (player.vz < 4) player.vz = BOUNCE_V * 0.75; diving = false; player.boostUntil = t + 0.1; }
    at.points = pay(worth * (1 + 0.25 * Math.min(12, haul - 1))); at.n = haul; at.big = haul >= 6; say("gold", at); burst(th.lane, th.depth, 0, 12, 40);
  }

  function burst(lane, depth, elev, count, hOff) {
    const p = project(lane, depth, elev, 0);
    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2;
      const sp = 40 + rand() * 90;
      particles.push({
        x: p.x, y: p.y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 30,
        life: 0.25 + rand() * 0.35,
        hue: (hue + hOff + rand() * 40) % 360,
        size: 2 + rand() * 2.5
      });
    }
  }

  function pay(pts) { const got = Math.round(pts * mult); score += got; updateHud(); return got; }
  function chainUp() { combo++; mult = Math.min(8, 1 + Math.floor(combo / 3)); }
  function chainCut() { combo = Math.floor(combo / 2); mult = Math.min(8, 1 + Math.floor(combo / 3)); updateHud(); }     // a miss costs half of it, a hit all
  function chainOff() { combo = 0; mult = 1; updateHud(); }

  function tryJump() {
    if (mode !== "play" || flight) return;
    if (!player.onGround) {
      if (player.vz < 0 && player.z < 0.7) { buffer = 0.13; return; }       // a touch early still counts
      // a tap in the air: going up it stops you there, coming down it holds you a moment
      if (player.vz > 5) { player.vz = 1; diving = false; say("hover"); return; }
      if (air < 0.04) return;
      player.vz = Math.max(player.vz, HANG_V); air = Math.max(0, air - HANG_COST); diving = false; say("hover");
      return;
    }
    buffer = 0; air = 1; diving = false; over = false;
    ensureAudio();
    const peak = terrainPeak(player.lane, PLAYER_DEPTH);
    player.vz = peak ? BOOST_V : JUMP_V;
    player.onGround = false;
    sfxJump(peak);
    if (peak) {
      player.boostUntil = t + 0.55;
      const got = pay(50); addSuds(0.04);
      say("peakjump", { points: got });
      burst(player.lane, PLAYER_DEPTH, terrainAt(player.lane, PLAYER_DEPTH), 14, 30);
      flash = 0.22;
    } else say("jump");
  }
  function dive() {
    if (mode !== "play" || flight || player.onGround || diving) return;
    diving = true; player.vz = DIVE; say("dive");
  }
  // is somebody still holding the jump
  const holding = () => keys.has("Space") || keys.has("KeyW") || keys.has("ArrowUp") || padJumpDown || [...thumbs.values()].some(f => f.jumped);

  const put_ = (e, v) => { if (e && e.textContent !== v) e.textContent = v; };
  function updateHud() {
    put_(elScore, String(score | 0));
    put_(elBest, String(Math.max(best, score) | 0));
    put_(elLives, lives > 0 ? "● ".repeat(lives).trim() : "—");
    put_(elWave, tell("WAVE {n}", { n: wave }));
    put_(elMult, "×" + mult);
    if (elMult) elMult.className = "m" + mult;
    if (elSuds) { elSuds.style.width = Math.round(suds * 100) + "%"; elSuds.className = suds >= 1 ? "full" : ""; }
  }

  function startGame() {
    ensureAudio();
    mode = "play";
    score = 0; lives = 3; mult = 1; combo = 0;
    wave = 1; surge = null; surgeAt = 22; flight = 0; shut = false;        // the first one comes early: everybody should see it
    player.lane = (LANES - 1) / 2;
    player.z = 0; player.vz = 0;
    player.onGround = true; player.floating = false; player.invuln = 0; air = 1; diving = false;
    things = []; particles = []; suds = 0; lit = null; vel = 0; buffer = 0; lastPhrase = ""; rich = haul = 0; golden = false;
    if (window.__sudzSeed) seed = window.__sudzSeed;
    distance = 0; intensity = 1; slices = []; ensureSlices();
    spawnTimer = 0;
    lastSpawnLane = -1;
    // already on its way: the first bubble is a second and a half off, not five
    for (let i = 0; i < 3; i++) put("orb", player.lane, -0.5 + i * GAP * 1.3);
    PHRASES.float(player.lane); for (const th of things.slice(3)) th.depth += 0.27;
    overlay.classList.remove("show");
    say("start", { via });
    updateHud();
  }

  function hurt() {
    if (player.invuln > 0) return;
    lives--;
    player.invuln = 1.6;
    shake = 12; thaw = 0.45;
    chainOff();
    sfxHit();
    say(lives > 0 ? "hurt" : "over");
    if (lives <= 0) {
      mode = "over"; overAt = t; steer = null;
      const record = score > best;
      if (record) {
        best = score;
        localStorage.setItem(HI_KEY, String(best));
      }
      overlayTag.textContent = tell(record ? "A NEW BEST, WAVE {n}" : "DOWN ON WAVE {n}", { n: wave });
      overlaySub.textContent = (score | 0).toLocaleString("en") + (record ? "" : "  ·  " + tell("best {n}", { n: (best | 0).toLocaleString("en") }));
      overlayHowto.innerHTML = "";
      playBtn.textContent = tell("PLAY AGAIN");
      overlay.classList.add("show", "over");
    }
    updateHud();
  }

  function readGamepad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    let pad = null;
    for (const candidate of pads) {
      if (candidate && candidate.connected) { pad = candidate; break; }
    }
    if (!pad) { padJumpDown = padStartDown = false; return 0; }

    const ax = pad.axes[0] || 0;
    let move = Math.abs(ax) > 0.2 ? Math.sign(ax) * Math.min(1, (Math.abs(ax) - 0.2) / 0.65) : 0;
    if (pad.buttons[14]?.pressed) move = -1;
    if (pad.buttons[15]?.pressed) move = 1;
    const jump = !!pad.buttons[0]?.pressed, down = !!(pad.buttons[1]?.pressed || pad.buttons[2]?.pressed || pad.buttons[13]?.pressed);
    if (down && !padDown) dive(); padDown = down;
    const start = !!pad.buttons[9]?.pressed;
    if (move || jump) via = "pad";
    if (start && !padStartDown && mode === "play") pause(!held);
    padStartDown = start;
    const y = !!pad.buttons[3]?.pressed; if (y && !padYDown) window.__sudzView?.band?.(); padYDown = y;
    if (jump && !padJumpDown) {
      if (held) pause(false);
      else if (mode !== "play") again();
      else tryJump();
    }
    padJumpDown = jump;
    return move;
  }

  function pause(on) {
    if (on && mode !== "play") return;
    held = on; last = 0; if (!on) thaw = 0.7;
    document.body?.classList.toggle("held", held); window.__sudzView?.duck(held);
  }
  // a jump pressed as you go down must not start the next run
  function again(wait = 0.6) { if (mode === "title" || (mode === "over" && t - overAt > wait)) startGame(); }

  window.addEventListener("keydown", e => {
    if (["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Space"].includes(e.code)) e.preventDefault();
    if (e.repeat || keys.has(e.code)) return;
    keys.add(e.code); via = "key";
    const jump = e.code === "Space" || e.code === "KeyW" || e.code === "ArrowUp";
    if (held && mode === "play" && (e.code === "Space" || e.code === "Enter")) { pause(false); return; }
    if (e.code === "Enter" && (mode === "title" || mode === "over")) startGame();
    if (e.code === "KeyM") window.__sudzView?.mute();
    if (e.code === "KeyN") window.__sudzView?.band?.();
    if (mode === "play" && (e.code === "KeyP" || e.code === "Escape")) pause(!held);
    else if (jump && mode !== "play") again();
    else if (jump && !held) tryJump();
    else if (!held && (e.code === "ArrowDown" || e.code === "KeyS")) dive();
  });
  window.addEventListener("keyup", e => keys.delete(e.code));
  document.addEventListener?.("visibilitychange", () => { if (document.hidden && !held) pause(true); });
  window.addEventListener("blur", () => { keys.clear(); thumbs.clear(); steer = null; });

  overlay.addEventListener("click", () => again(0.4));             // anywhere, the button included
  document.getElementById("pause")?.addEventListener("click", () => pause(true));

  function onTS(e) {
    e.preventDefault();
    via = "touch";
    if (held) { pause(false); return; }
    if (mode !== "play") { again(); return; }
    for (const te of e.changedTouches) {
      if ([...thumbs.values()].some(f => f.main)) { thumbs.set(te.identifier, { jumped: true }); tryJump(); continue; }
      thumbs.set(te.identifier, { x: te.clientX, y: te.clientY, lane: player.lane, t: e.timeStamp, moved: 0, jumped: false, main: true });
    }
  }
  function onTM(e) {
    e.preventDefault();
    if (mode !== "play") return;
    for (const te of e.changedTouches) {
      const f = thumbs.get(te.identifier);
      if (!f || !f.main) continue;
      f.nowX = te.clientX;
      const dx = te.clientX - f.x, dy = te.clientY - f.y;
      f.moved = Math.max(f.moved, Math.hypot(dx, dy));
      const per = Math.min(64, W / 11), to = f.lane + dx / per;
      if (Math.abs(dx) > 5) steer = shut ? to : Math.max(0, Math.min(LANES - 1, to));
      if (!shut && (to < 0 || to > LANES - 1)) { f.x = te.clientX; f.lane = steer ?? f.lane; }      // at the bank: turning back answers at once
      if (dy < -26 && !f.jumped) { f.jumped = true; tryJump(); }
      if (dy > -8 && f.jumped) f.jumped = false;           // thumb back down: ready to flick again
      if (dy > 34 && !player.onGround && e.timeStamp - (f.high ?? 0) < 260) dive();                       // a flick down: dive
      if (dy < 6) f.high = e.timeStamp;
      if (dy > 20 && player.onGround || dy > 60) f.y = te.clientY - 20;                   // and the flick is measured from wherever it rests
    }
  }
  function onTE(e) {
    e.preventDefault();
    for (const te of e.changedTouches) {
      const f = thumbs.get(te.identifier);
      if (f && f.main) { steer = null; if (!f.jumped && f.moved < 14 && e.timeStamp - f.t < 260) tryJump(); }
      thumbs.delete(te.identifier);
    }
  }
  canvas.addEventListener("mousedown", () => { if (held) pause(false); });
  canvas.addEventListener("touchstart", onTS, { passive: false });
  canvas.addEventListener("touchmove", onTM, { passive: false });
  canvas.addEventListener("touchend", onTE, { passive: false });
  canvas.addEventListener("touchcancel", onTE, { passive: false });

  // z is UP. True on the frame he comes down.
  function fall(dt) {
    if (player.onGround) return false;
    if (flight) {
      flight = Math.max(0, flight - dt);
      const z = arc(1 - flight / FLIGHT); player.vz = (z - player.z) / Math.max(dt, 1e-3); player.z = z;
      if (flight) return false;
      player.z = 0;
    }
    const hold = mode === "play" && holding(), mid = ROUND_R / JUMP_UNITS, was = player.vz;
    if (diving) player.vz = DIVE;
    else if (player.vz > 0) {
      const up = hold || t < player.boostUntil;                   // near the middle of a ring there is nothing much to fall to
      player.vz -= (up ? shut && player.z > mid * 0.7 ? RISE_G * 0.45 : RISE_G : CUT_G) * dt;
    } else {
      player.floating = hold && air > 0;
      if (!player.floating) player.vz -= FALL_G * dt;
      else { air = Math.max(0, air - GLIDE_COST * dt); player.vz = player.vz > GLIDE ? Math.max(GLIDE, player.vz - RISE_G * dt) : player.vz + (GLIDE - player.vz) * Math.min(1, dt * 16); }
    }
    player.z += (diving ? DIVE : (was + player.vz) / 2) * dt;     // halfway between: the same jump at 30 frames a second as at 120
    // through the middle of a ring: what was over your head is under your feet
    if (shut && player.z > mid && over) { player.z = mid; player.vz = Math.min(0, player.vz); }        // once a jump, or nobody would ever come down
    else if (shut && player.z > mid) {
      over = true;
      player.lane = fit(player.lane + LANES / 2); player.z = 2 * mid - player.z; player.vz = -Math.abs(player.vz); steer = null;
      for (const f of thumbs.values()) if (f.main) { f.x = f.nowX ?? f.x; f.lane = player.lane; }
      addSuds(0.05); say("cross", { points: pay(150) });
    }
    if (player.z > 0) return false;
    player.z = 0; player.vz = 0; player.onGround = true; player.floating = false; air = 1; over = false;
    return true;
  }

  function update(dt) {
    t += dt;
    hue = (hue + dt * (12 + intensity * 4)) % 360;
    if (shake > 0) shake *= 0.86;
    if (flash > 0) flash -= dt;
    const travel = advanceLandscape(dt);
    travelled += travel;
    const padInput = readGamepad();

    for (const th of things) {
      if (!th.alive) continue;
      th.depth += travel * th.speed;
      th.phase += dt * (5 + intensity);
      if (th.kind === "crawler") {
        th.lane += Math.sin(th.phase * 0.35) * 0.32 * dt;
        th.lane = fit(th.lane, shut || (mode === "play" && shutWave(wave)));
      }
      if (th.kind === "hunter" && mode === "play" && !flight && !th.gold && th.depth > 0.12 && th.depth < HUNT_DEPTH) {
        const d = away(player.lane, th.lane), u = Math.max(0.55, Math.min(2.6, player.z * JUMP_UNITS)) - th.up;
        th.lane = fit(th.lane + Math.max(-HUNT_LANES * dt, Math.min(HUNT_LANES * dt, d))); th.up += Math.max(-HUNT_UP * dt, Math.min(HUNT_UP * dt, u));
      }
      if (th.gold && !flight && th.depth > 0.4) { const d = away(player.lane, th.lane); th.lane = fit(th.lane + Math.max(-1.9 * dt, Math.min(1.9 * dt, d))); }      // gold comes to you, if you are anywhere near
      if (th.kind === "hunter" && !th.set && th.depth >= HUNT_DEPTH) { th.set = true; if (mode === "play" && !th.gold) say("lock", { lane: th.lane, depth: th.depth, up: th.up }); }
      if (th.lit && th.depth > HIT_PAST) {
        th.lit = false; lit = null;
        if (mode === "play" && !th.fly) { if (combo > 1) say("miss", { lane: th.lane, up: th.up }); chainCut(); }
      }
      if (th.depth > 1.05) th.alive = false;
    }

    if (mode === "title") {
      spawnTimer -= travel;
      if (spawnTimer <= 0) spawnTimer = nextPhrase(["trail", "arc", "weave", "duck"][Math.floor(rand() * 4)]) * 0.12 + 0.2;
      player.lane = MID + Math.sin(t * 0.5) * 2.2; player.input = Math.cos(t * 0.5);
      if (player.onGround && Math.sin(t * 0.9) > 0.995) { player.vz = JUMP_V; player.onGround = false; say("jump"); }
      fall(dt);
      for (const th of things) if (th.alive && th.depth > HIT_NEAR && Math.abs(th.lane - player.lane) < 0.7 && Math.abs(th.up - player.z * JUMP_UNITS) < 1 && th.kind === "orb") { th.alive = false; events.push({ type: "collect", lane: th.lane, depth: th.depth, up: th.up, kind: th.kind, points: 0 }); }
      things = things.filter(th => th.alive);
      light();
      return;
    }
    if (mode !== "play") return;

    let input = 0;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) input -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) input += 1;
    let quick = 1;
    if (steer !== null && !input) { input = Math.max(-1, Math.min(1, away(steer, player.lane) * 1.6)); quick = 1.7; }   // he keeps up with the thumb
    input += padInput;
    input = Math.max(-1, Math.min(1, input));
    if (input) player.facing = input;
    player.input = input;
    vel += (input * MOVE_SPEED * quick * (diving ? 0.35 : 1) - vel) * Math.min(1, dt * (player.onGround ? input ? 20 : 26 : input ? 13 : 9));      // on the web it bites, in the air it carries
    player.lane += vel * dt;
    if (!shut && (player.lane < 0 || player.lane > LANES - 1)) vel = 0;
    player.lane = fit(player.lane);

    if (buffer > 0) { buffer -= dt; if (player.onGround) tryJump(); }
    const flew = flight > 0;
    if (fall(dt)) {
      if (flew) shut = shutWave(wave);
      say("land", { big: flew, slam: diving });
      if (diving) {                               // a dive lands like a hammer: what stands beside you goes
        let n = 0; for (const th of things) if (th.alive && th.kind === "crawler" && Math.abs(away(th.lane, player.lane)) < 1.7 && Math.abs(th.depth - PLAYER_DEPTH) < 0.07) { th.alive = false; n++; chainUp(); say("stomp", { lane: th.lane, depth: th.depth, up: 0, kind: th.kind, points: pay(240), chain: combo }); }
        const full = suds >= 1; diving = false; if (n) slams += n; if (full && !flew) turn();
      }
      if (flew) for (const th of things) if (th.kind !== "orb" && th.kind !== "boost" && th.depth > PLAYER_DEPTH - currentSpeed() * 0.9) th.alive = false;      // his splash clears a second of water
      if (flew && flown >= 13) say("perfect", { points: pay(2000) }); if (buffer > 0) tryJump(); }

    if (player.invuln > 0) player.invuln -= dt;

    spawnTimer -= travel;                       // in water, not seconds: the river is as full at any speed
    if (spawnTimer <= 0 && surge === null) spawnTimer = at(nextPhrase()) + Math.max(0.03, 0.1 - wave * 0.01);
    light();
    // charged, and up in the air: the first times, the word for it
    if (suds >= 1 && toldDive < 3 && !flight && !player.onGround && player.vz < 6 && !player.told) { player.told = true; toldDive++; say("teach", { via, dive: true }); }
    if (player.onGround) player.told = false;
    // the first time grime is coming at you, and only then: the word, in time to use it
    if (taught < 3 && player.onGround) {
      const v = currentSpeed(), th = things.find(x => x.alive && x.kind === "crawler" && !x.gold && !x.told && Math.abs(away(x.lane, player.lane)) < 0.7 && x.depth > PLAYER_DEPTH - v * 0.75 && x.depth < PLAYER_DEPTH - v * 0.3);
      if (th) { th.told = true; taught++; say("teach", { via }); }
    }

    const high = player.z * JUMP_UNITS;
    for (const th of things) {
      if (!th.alive || th.depth < HIT_NEAR || th.depth > HIT_PAST) continue;
      const off = Math.abs(away(th.lane, player.lane)), good = th.kind === "orb" || th.kind === "boost";
      if (th.gold) {
        if (off < 0.95 && Math.abs((th.kind === "dart" || th.kind === "hunter" ? th.up : 0.5) - high) < 1.15) take(th, { lane: th.lane, depth: th.depth, up: th.up, kind: th.kind });
        continue;
      }
      if (!good) {
        if (flight) continue;                    // nothing touches him up there
        if (off < 0.95) th.close = true;
        if (th.kind === "crawler" && player.vz < -1 && player.z > 0.12) { if (off > 0.72) continue; }     // coming down on it: be kind
        else if (off > 0.5 || th.depth < HURT_NEAR || th.depth > HURT_PAST) continue;
      } else if (off > (player.onGround ? 0.72 : 0.9) && !(th.kind === "orb" && facing(th, high))) continue;
      const ground = terrainAt(th.lane, th.depth), at = { lane: th.lane, depth: th.depth, up: th.up, kind: th.kind };
      if (th.kind === "orb") {
        if (Math.abs(th.up - high) > 1.05 && !facing(th, high)) continue;
        th.alive = false;
        if (th.lit) { chainUp(); lit = null; }
        if (!player.onGround && !flight) { air = Math.min(1, air + (th.lit ? 0.3 : 0.04)); if (th.lit && !diving && player.vz < 5) { player.vz = 5; player.boostUntil = Math.max(player.boostUntil, t + 0.1); } }      // the lit one gives you a lift: from ring to ring you never have to come down
        at.points = pay(th.lit ? 200 : 100); at.big = th.lit; at.chain = combo;
        if (flight && th.up > 1) flown++;
        addSuds(th.lit ? 0.08 : 0.025);
        sfxCollect(); say(th.lit ? "lit" : "collect", at);
        burst(th.lane, th.depth, ground, 10, 130);
      } else if (th.kind === "boost") {
        if (high > 1.4) continue;
        th.alive = false;
        sfxBoost();
        player.vz = Math.max(player.vz, BOOST_V * 0.8); air = 1; diving = false;
        player.onGround = false; player.floating = true; player.boostUntil = t + 0.5;
        at.points = pay(200); addSuds(0.06); say("boost", at);
        burst(th.lane, th.depth, ground, 16, 40);
      } else if (th.kind === "crawler" && player.vz < -1 && player.z > 0.12) {
        th.alive = false;
        const hard = diving, full = suds >= 1; diving = false; air = 1; over = false; player.vz = hard ? JUMP_V : BOUNCE_V; player.z = Math.max(player.z, 0.3); player.boostUntil = t + 0.12;
        sfxStomp(); chainUp(); taught = 3;
        at.points = pay(hard ? 360 : 240); at.chain = combo; addSuds(0.06); say("stomp", at);
        burst(th.lane, th.depth, ground, 16, 0); if (hard && full) turn();
      } else {
        if (th.kind === "hunter" && diving && Math.abs(th.up - high) < 1.3) { th.alive = false; chainUp(); at.points = pay(500); at.chain = combo; addSuds(0.1); say("stomp", at); continue; }      // straight through it
        const hit = th.kind === "crawler" ? player.z < 0.4 : th.kind === "dart" || th.kind === "hunter" ? Math.abs(th.up - high) < 0.78 : player.z < 1.3;
        if (hit && player.invuln <= 0) { th.alive = false; hurt(); if (mode !== "play") break; }
      }
    }
    // a hazard that went by close enough to touch, and did not
    for (const th of things) if (th.close && th.alive && th.depth > HIT_PAST) { th.close = false; if (player.invuln <= 0) { const got = pay(25); addSuds(0.02); if (t - nearAt < 0.35) continue; nearAt = t; say("near", { lane: th.lane, up: th.up, kind: th.kind, points: got }); } }
    things = things.filter(th => th.alive);
    if (golden && !rich && !things.some(th => th.gold)) { golden = false; if (haul) say("haul", { n: haul }); }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 140 * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
  }

  // on a ring, near the middle, the far side's air is your air too
  const facing = (th, high) => shut && high + th.up > 2 * ROUND_R - 1 && (Math.min(high, th.up) > 2.1 || Math.abs(away(th.lane, player.lane + LANES / 2)) < 0.9);

  const S = { rows: null, things: null, player: { lane: MID, up: 0, vz: 0, onGround: true, floating: false, input: 0, invuln: 0, boosting: false }, quality: "high" };
  function state(dt) {
    S.mode = mode; S.t = t; S.dt = dt; S.wave = wave; S.speed = currentSpeed(); S.travel = travelled;
    S.rows = slices; S.things = things; S.mult = mult; S.chain = combo; S.suds = suds; S.events = events; S.shut = shut; S.flight = flight / FLIGHT; S.golden = golden;
    const p = S.player;
    p.lane = player.lane; p.up = player.z * JUMP_UNITS; p.vz = player.vz; p.onGround = player.onGround; p.floating = player.floating;
    p.input = player.input || 0; p.invuln = player.invuln; p.boosting = t < player.boostUntil && !diving; p.air = air; p.diving = diving;
    return S;
  }
  function render(dt) {
    const view = window.__sudzView;
    if (view) {
      slices.sort((a, b) => a.depth - b.depth);
      view.frame(state(dt)); events.length = 0;
      ctx.clearRect(0, 0, W, H);
      return;
    }
    events.length = 0;
    if (window.__sudzWait) { ctx.clearRect(0, 0, W, H); return; }      // the picture is on its way
    lines();
  }

  function lines() {
    ctx.save();
    if (shake > 0.5) {
      ctx.translate((rand() - 0.5) * shake, (rand() - 0.5) * shake);
    }

    ctx.fillStyle = "#05060a";
    ctx.fillRect(0, 0, W, H);

    const v = vanish();
    const g = ctx.createRadialGradient(v.x, v.y, 0, v.x, v.y, H * 0.5);
    g.addColorStop(0, `hsla(${hue}, 90%, 45%, ${0.18 + flash * 0.35})`);
    g.addColorStop(0.5, `hsla(${(hue + 40) % 360}, 60%, 25%, 0.05)`);
    g.addColorStop(1, "transparent");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    const sorted = slices.slice().sort((a, b) => a.depth - b.depth);

    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    for (let lane = 0; lane < LANES; lane++) {
      ctx.beginPath();
      let started = false;
      for (const s of sorted) {
        if (s.depth < 0.01 || s.depth > 1.0) continue;
        const p = project(lane, s.depth, s.heights[lane] || 0, 0);
        if (!started) { ctx.moveTo(p.x, p.y); started = true; }
        else ctx.lineTo(p.x, p.y);
      }
      if (started) {
        ctx.strokeStyle = `hsla(${(hue + lane * 9) % 360}, 100%, 55%, 0.5)`;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }

    for (const s of sorted) {
      if (s.depth < 0.03 || s.depth > 0.98) continue;
      ctx.beginPath();
      for (let lane = 0; lane < LANES; lane++) {
        const p = project(lane, s.depth, s.heights[lane] || 0, 0);
        if (lane === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      const fade = Math.min(1, s.depth * 1.5);
      ctx.strokeStyle = `hsla(${(hue + s.depth * 50) % 360}, 100%, 50%, ${0.12 + fade * 0.45})`;
      ctx.lineWidth = 0.9 + s.depth * 1.1;
      ctx.stroke();

      for (let lane = 0; lane < LANES; lane++) {
        if (!s.peak[lane]) continue;
        const p = project(lane, s.depth, s.heights[lane], 0);
        const sz = 3 + s.depth * 9;
        ctx.strokeStyle = `hsla(${(hue + 45) % 360}, 100%, 75%, ${0.3 + fade * 0.55})`;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(p.x - sz, p.y + 1);
        ctx.lineTo(p.x, p.y - sz * 1.2);
        ctx.lineTo(p.x + sz, p.y + 1);
        ctx.stroke();
      }
    }

    for (const th of things) {
      if (!th.alive || th.depth > 1.0) continue;
      let lift = 0.035;
      lift += (th.up || 0) * 0.12;
      if (th.kind === "boost") lift = 0.08;
      else if (th.kind === "dart") lift = 0.17;
      const elev = terrainAt(th.lane, th.depth) + lift;
      const p = project(th.lane, th.depth, elev, 0);
      const s = p.s;
      const pulse = 0.9 + 0.1 * Math.sin(th.phase);
      ctx.lineWidth = 1.5 + s * 0.5;

      if (th.kind === "orb" || th.gold) {
        ctx.strokeStyle = th.gold ? "#ffd21f" : th.lit ? "#fff3b0" : `hsl(${(hue + 120) % 360}, 100%, 70%)`;
        ctx.shadowColor = ctx.strokeStyle;
        ctx.shadowBlur = 10 * s;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 5 * s * pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;
      } else if (th.kind === "boost") {
        ctx.strokeStyle = `hsl(${(hue + 40) % 360}, 100%, 70%)`;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - 8 * s);
        ctx.lineTo(p.x + 6 * s, p.y + 5 * s);
        ctx.lineTo(p.x - 6 * s, p.y + 5 * s);
        ctx.closePath();
        ctx.stroke();
      } else if (th.kind === "crawler") {
        ctx.strokeStyle = `hsl(${(hue + 5) % 360}, 100%, 55%)`;
        ctx.beginPath();
        ctx.moveTo(p.x - 6 * s, p.y);
        ctx.lineTo(p.x + 6 * s, p.y);
        ctx.moveTo(p.x, p.y - 5 * s);
        ctx.lineTo(p.x, p.y + 5 * s);
        ctx.stroke();
      } else if (th.kind === "spike") {
        ctx.strokeStyle = `hsl(${(hue + 0) % 360}, 100%, 55%)`;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - 9 * s);
        ctx.lineTo(p.x + 7 * s, p.y + 6 * s);
        ctx.lineTo(p.x, p.y + 2 * s);
        ctx.lineTo(p.x - 7 * s, p.y + 6 * s);
        ctx.closePath();
        ctx.stroke();
      } else {
        ctx.strokeStyle = `hsl(${(hue + 180) % 360}, 100%, 65%)`;
        ctx.beginPath();
        ctx.moveTo(p.x - 9 * s, p.y - 2 * s);
        ctx.lineTo(p.x, p.y + 4 * s);
        ctx.lineTo(p.x + 9 * s, p.y - 2 * s);
        ctx.moveTo(p.x, p.y + 4 * s);
        ctx.lineTo(p.x, p.y - 7 * s);
        ctx.stroke();
      }
    }

    if (mode === "play") {
      if (!(player.invuln > 0 && Math.floor(t * 14) % 2 === 0)) {
        const elev = terrainAt(player.lane, PLAYER_DEPTH);
        const jumpZ = Math.min(1.1, player.z * 0.07);
        const p = project(player.lane, PLAYER_DEPTH, elev, jumpZ);
        const py = Math.max(H * 0.08, Math.min(H * 0.82, p.y));
        const col = `hsl(${(hue + 8) % 360}, 100%, 75%)`;
        ctx.strokeStyle = col;
        ctx.shadowColor = col;
        ctx.shadowBlur = 16;
        ctx.lineWidth = 2.4;
        const f = player.facing;
        ctx.beginPath();
        ctx.moveTo(p.x, py - 14);
        ctx.lineTo(p.x + 12 * f, py);
        ctx.lineTo(p.x, py + 12);
        ctx.lineTo(p.x - 12 * f, py);
        ctx.closePath();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(p.x - 5, py + 12);
        ctx.lineTo(p.x - 9, py + 18);
        ctx.moveTo(p.x + 5, py + 12);
        ctx.lineTo(p.x + 9, py + 18);
        ctx.stroke();
        if (player.floating) {
          ctx.globalAlpha = 0.4;
          ctx.beginPath();
          ctx.moveTo(p.x, py + 13);
          ctx.lineTo(p.x - f * 7, py + 30);
          ctx.lineTo(p.x + f * 5, py + 26);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        ctx.shadowBlur = 0;
      }
    }

    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life * 2.4);
      ctx.fillStyle = `hsl(${p.hue}, 100%, 65%)`;
      const sz = p.size || 3;
      ctx.fillRect(p.x - sz / 2, p.y - sz / 2, sz, sz);
    }
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  // ── Toko at the table ────────────────────────────────────────────────
  // The sticker in the corner (and TOKO beside HOME on a touchscreen) opens
  // the counter over the run instead of leaving for the arcade
  // (toko/js/table.js). These are this game's two seams: how to stop the
  // clock, and what he should already know when he opens — the run in this
  // game's own words. `last` is reset on the way back, or the first frame
  // carries the whole conversation.
  let tokoHeld = false;
  window.__tokoTable = {
    pause() { tokoHeld = true; window.__sudzView?.duck(true); },
    resume() { tokoHeld = false; last = 0; thaw = 0.7; window.__sudzView?.duck(false); },
    recap() {
      if (mode === "play") return [
        `WAVE ${wave}, ${score | 0} POINTS, ${lives} ${lives === 1 ? "LIFE" : "LIVES"} LEFT.`,
        score > best ? "YOU ARE PAST YOUR BEST. KEEP IT." : `YOUR BEST IS ${best | 0}.`,
      ];
      if (mode === "over") return [
        `DOWN ON WAVE ${wave} WITH ${score | 0} POINTS.`,
        score >= best && score > 0 ? "A NEW BEST." : `YOUR BEST IS ${best | 0}.`,
        "TAKE THE GOLD RING. IT IS THE ONLY ONE THAT BUILDS THE CHAIN.",
      ];
      return null;
    },
  };

  function frame(ts) {
    if (tokoHeld || held) { last = ts; if (held && !tokoHeld) readGamepad(); requestAnimationFrame(frame); return; }
    if (!last) last = ts;
    let dt = Math.min(0.05, (ts - last) / 1000);
    last = ts;
    if (thaw > 0) { thaw -= dt; dt *= 1 - Math.max(0, thaw) * 1.2; }        // eases back in after a pause or a knock
    update(dt);
    render(dt);
    requestAnimationFrame(frame);
  }

  resize();
  window.addEventListener("resize", resize);
  ensureSlices();
  updateHud();
  window.__sudz = {
    state: () => ({
      mode, score, best, lives, wave, distance, combo, multiplier: mult,
      player: { lane: player.lane, z: player.z, onGround: player.onGround },
      things: things.map(th => ({ lane: th.lane, depth: th.depth, kind: th.kind, alive: th.alive })),
      slices: slices.length, suds, flight, chain: combo, golden, haul,
      shut, air, diving, slams, lit: lit && lit.alive ? { lane: lit.lane, depth: lit.depth, up: lit.up } : null
    }),
    // for the tests and the film rig
    debug: { suds: v => { suds = v; updateHud(); }, wave: n => { wave = n; shut = shutWave(n); surgeAt = distance + WAVE_LEN; surge = null; }, surge: () => { surgeAt = 0; }, calm: () => { flight = 0; surge = null; surgeAt = distance + WAVE_LEN; }, phrase: n => nextPhrase(n), things: () => things, rows: () => slices, player, hold: v => { held = !!v; }, step: (dt, draw = true) => { update(dt); if (draw) render(dt); else events.length = 0; } }
  };
  requestAnimationFrame(frame);
})();
