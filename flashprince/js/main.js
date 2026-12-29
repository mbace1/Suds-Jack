// Flash Prince.
//
// The world came back. For eighteen versions this was one flat floor and one
// man, which is what it took to get every frame of him measured, mapped and
// anchored — and that work is why the rooms can have him back: he is the same
// blitted figure on a tile grid now instead of on a bench.
//
// He is never drawn. Every state he can reach here maps onto a row of the SNES
// sheet (see sprite.js), so what you are looking at is always Conrad's own
// pixels — and if the sheet has not arrived yet the stage shows nothing rather
// than falling back to something that is not him.
//
// Two modes. FREE drives him with the controls, which is the only way to judge
// whether a move reads at the speed it actually plays. GALLERY steps through
// the animations one at a time, looping, with its name and frame count on
// screen, which is the only way to judge a cycle on its own.

import { rumble } from '../../hub/rumble.js?v=1';
import { Screen, W, H } from './screen.js?v=64';
import { paletteAt, C } from './palette.js?v=52';
import { Hero } from './hero.js?v=68';
import { World, ROOMS, ROOM_H } from './level.js?v=69';
import { paintBack, drawAir, drawFore, drawFloodWater, halo } from './scenery.js?v=68';
import { Post } from './bench.js';
import { Swordsman } from './foe.js?v=51';
import { Sentry, advanceBolt, drawBolt } from './sentry.js?v=66';
import { HybridKeeper } from './hybrid.js?v=66';
import { GlassGrazer, SurveyDrone, RushWarden } from './ecology.js?v=67';
import { ROUTE_SAVE, decodeRouteSave, encodeRouteSave } from './route-save.js?v=68';
import { Input } from './input.js?v=54';
import { Sound } from './sound.js';
import { Editor, BRUSHES } from './editor.js';
import { setOn, isOn, droneTune } from './audio.js';
import { loadSheet, drawSprite, ready, ANIM, frameCount, CHARACTER_COLOURS, characterVariant } from './sprite.js?v=62';

const FLOOR = 144;                 // the ground line, in picture pixels
// The gallery keeps one flat palette, cool and quiet, so a cycle reads. The
// GAME does not — every room sits at its own place on the palette line and
// the jungle turns into Egypt without ever announcing it.
const PAL = paletteAt(1.15);

// The gallery's running order — roughly the order a man does them in.
const REEL = [
  ['stand', 'STANDING'],
  ['step', 'WALK · first step'],
  ['stepB', 'WALK · second step'],
  ['run', 'RUN — twenty frames'],
  ['legacyRun', 'V18 RUN — legacy character'],
  ['runStart', 'RUN · winding up'],
  ['skid', 'RUN · coming to a halt'],
  ['turn', 'TURNING ROUND'],
  ['crouch', 'CROUCHING'],
  ['crouchLow', 'CROUCHED'],
  ['rise', 'STANDING UP'],
  ['stepUp', 'LOW CLIMB'],
  ['collect', 'PICKING UP'],
  ['roll', 'THE ROLL'],
  ['hurt', 'TAKING A HIT'],
  ['shocked', 'SHOCKED'],
  ['gather', 'JUMP · gather'],
  ['airUp', 'JUMP · drive'],
  ['land', 'JUMP · landing'],
  ['gatherRun', 'RUNNING JUMP · gather'],
  ['airRun', 'RUNNING JUMP · flight'],
  ['fall', 'FALLING'],
  ['landHard', 'LANDING HARD'],
  ['hang', 'HANGING'],
  ['mantle', 'PULLING UP'],
  ['lower', 'CLIMBING DOWN'],
  ['wake', 'GETTING UP'],
  ['dead', 'DEAD'],
  ['drawGun', 'PISTOL · drawing'],
  ['aim', 'PISTOL · aimed'],
  ['fire', 'PISTOL · the shot'],
  ['crouchDraw', 'PISTOL · going down'],
  ['crouchAim', 'PISTOL · aimed, crouched'],
  ['crouchFire', 'PISTOL · the shot, crouched'],
  ['swordDraw', 'SWORD · drawing'],
  ['swordGuard', 'SWORD · guard'],
  ['swordAdvance', 'SWORD · advance'],
  ['swordRetreat', 'SWORD · retreat'],
  ['swordLunge', 'SWORD · lunge'],
  ['swordStrike', 'SWORD · strike'],
  ['swordParry', 'SWORD · parry'],
  ['swordSheathe', 'SWORD · sheathing'],
];

class Stage {
  constructor() {
    this.scr = new Screen(document.getElementById('screen'));
    // He is blitted, not drawn from the sixteen, so the quantise pass is told
    // to leave his own fourteen colours alone.
    this.scr.keepColours(CHARACTER_COLOURS);
    this.scr.setPalette(PAL);
    loadSheet();
    this.input = new Input(this.scr);
    this.world = new World();
    this.hero = new Hero(48, FLOOR);
    // The pistol is his — Conrad's own frames, same build as everything else.
    // The sword is HOLSTERED: it is off the other sheet and it is the one thing
    // here that changes what he looks like mid-move.
    this.hero.hasGun = true;
    // The sword is IN. It reads as the same man now, the grammar has been in
    // hero.js since the beginning, and there is finally something to swing it
    // at — a post, so the reach and the one frame the edge lands on are things
    // you can feel rather than take on trust.
    this.hero.hasSword = false;
    // The bench's post survives as a room fixture: any room that wants one puts
    // it where it likes. Rooms that do not, do not get one.
    this.post = null;
    this.foes = [];
    this.sentries = [];
    this.hybrids = [];
    this.grazers = [];
    this.drones = [];
    this.wardens = [];
    this.bolts = [];
    this.snd = new Sound();
    this.ed = new Editor(this.scr);
    this.hybridOutcome = null;
    this.bioSeed = 0;
    this.hybridHint = 0;
    this.combatHint = 0;
    this.routeHint = 0;
    this.missionComplete = false;
    this.tapes = 0;
    this.parts = 0;
    this.facilityPower = 0;
    this.powerHint = 0;
    this.lootFlash = 0;
    this.lootTitle = '';
    this.impacts = [];
    this.checkpointRoom = 0;
    this.defeated = new Set();
    this.collected = new Set();
    this.wildlifeChoice = null;
    this.loadProgress();
    const requestedScene = location.hash.slice(1);
    // The cabinet has linked to #flooded-city since that biome shipped. Keep
    // the public name stable even though the room's internal scene name is
    // floodedHub; otherwise Play from the Hub silently starts in the jungle.
    const sceneName = requestedScene === 'flooded-city' ? 'floodedHub' : requestedScene;
    let requestedRoom = sceneName
      ? ROOMS.findIndex(room => room.scene === sceneName) : 0;
    // The cabinet's chapter entry resumes the furthest safe room. Named scene
    // links remain exact so they still work as QA entrances.
    if (requestedScene === 'flooded-city') {
      const chapterStart = ROOMS.findIndex(room => room.scene === 'floodedHub');
      this.checkpointRoom = Math.max(this.checkpointRoom, chapterStart);
      requestedRoom = this.checkpointRoom;
      this.saveProgress();
    } else if (!requestedScene && this.checkpointRoom >= 14) {
      requestedRoom = this.checkpointRoom;
    }
    this.enterRoom(Math.max(0, requestedRoom));
    this.hero.go('wake');
    this.mode = 'select';
    this.characterChoice = 0;
    this.reel = 0;
    this.t = 0;
    this.clock = 0;
    this.hint = 420;              // the control line fades out of the way
    this.flash = 0;
    this.tracer = null;
  }

  loadProgress() {
    try {
      const s = decodeRouteSave(localStorage.getItem(ROUTE_SAVE), ROOMS.length);
      if (!s) return;
      Object.assign(this, s);
      this.defeated = new Set(s.defeated);
      this.collected = new Set(s.collected);
    } catch { /* private/embedded storage can be unavailable */ }
  }

  saveProgress() {
    try {
      localStorage.setItem(ROUTE_SAVE, encodeRouteSave(this));
    } catch { /* progress remains valid for this play session */ }
  }

  resetRoute() {
    this.checkpointRoom = 0; this.facilityPower = 0; this.hybridOutcome = null;
    this.bioSeed = 0; this.tapes = 0; this.parts = 0; this.missionComplete = false;
    this.wildlifeChoice = null; this.defeated.clear(); this.collected.clear();
    try { localStorage.removeItem(ROUTE_SAVE); } catch {}
    const flooded = location.hash.slice(1) === 'flooded-city';
    if (flooded) this.checkpointRoom = ROOMS.findIndex(r => r.scene === 'floodedHub');
    this.enterRoom(this.checkpointRoom);
    this.saveProgress();
  }

  // ── the editor ─────────────────────────────────────────────────────
  // Its own tick, because none of the game's rules apply while you are laying
  // tiles: nothing falls, nothing thinks, and the clock is only there to blink
  // the cursor.
  editing(inp) {
    const ed = this.ed;
    if (inp.point) {
      const p = this.scr.toPicture(inp.point.x, inp.point.y);
      const tx = Math.floor(p.x / 16), ty = Math.floor(p.y / 16);
      if (tx >= 0 && tx < 20 && ty >= 0 && ty < 12) ed.cursor = { tx, ty };
      // The strip along the bottom is the palette: a click down there picks a
      // brush rather than painting one.
      if (inp.pointPress && p.y > H - 12) {
        const i = Math.floor(p.x / (W / BRUSHES.length));
        if (i >= 0 && i < BRUSHES.length) { ed.brush = i; return; }
      }
    }
    if (inp.pointPress) ed.painting = inp.pointButton === 2 ? -1 : 1;
    if (inp.pointRelease) ed.painting = 0;
    // the keyboard does the same job, for laying a floor without a mouse
    if (inp.dir && inp.dirHeld === 1) ed.cursor.tx = Math.max(0, Math.min(19, ed.cursor.tx + inp.dir));
    if (inp.up) ed.cursor.ty = Math.max(0, ed.cursor.ty - 1);
    if (inp.down) ed.cursor.ty = Math.min(11, ed.cursor.ty + 1);
    if (inp.jumpPress) ed.set(ed.cursor.tx, ed.cursor.ty, BRUSHES[ed.brush].ch);
    if (inp.firePress) ed.brush = (ed.brush + 1) % BRUSHES.length;
    if (inp.gunPress) ed.dump();
    if (inp.hitPress) ed.revert(this.world);
    if (inp.carefulPress) { ed.commit(this.world); this.mode = 'free'; this.enterRoom(this.world.index); return; }
    ed.paintAt(ed.cursor.tx, ed.cursor.ty);
  }

  // Walking into a room is the only load there is. The palette comes with it,
  // the drone retunes to it, and whoever lives here is stood up where the map
  // said. Enemies other than the swordsman are not built yet, so their markers
  // are read and skipped rather than silently dropped.
  enterRoom(i, from = null) {
    this.world.load(i, from === 'right' ? -1 : 1, this.ed.mapFor(i));
    const w = this.world;
    this.scr.setPalette(paletteAt(w.room.t));
    droneTune(w.room.t);
    const live = w.spawns.filter(s => !this.defeated.has(`${w.index}:${s.key}`));
    const bind = (s, enemy) => {
      enemy.spawnKey = `${w.index}:${s.key}`; enemy.spawnKind = s.kind; return enemy;
    };
    this.foes = live.filter(s => s.kind === 's')
      .map(s => bind(s, new Swordsman(s.x, s.y, -1, [10, W - 10])));
    this.sentries = live.filter(s => s.kind === 'g')
      .map(s => bind(s, new Sentry(s.x, s.y, -1)));
    this.hybrids = live.filter(s => s.kind === 'H')
      .map(s => bind(s, new HybridKeeper(s.x, s.y, this.hybridOutcome)));
    this.grazers = live.filter(s => s.kind === 'b')
      .map((s, k) => bind(s, new GlassGrazer(s.x, s.y, k & 1 ? -1 : 1)));
    this.drones = live.filter(s => s.kind === 'd')
      .map(s => bind(s, new SurveyDrone(s.x, s.y, -1)));
    this.wardens = live.filter(s => s.kind === 'w')
      .map(s => bind(s, new RushWarden(s.x, s.y, -1)));
    this.bolts = [];
    this.unbuilt = w.spawns.filter(s => !['s', 'g', 'H', 'b', 'd', 'w'].includes(s.kind)).length;
    this.post = null;
    if (this.facilityPower > 0) {
      for (const p of w.pickups) if (p.kind === 'socket') p.taken = true;
    }
    for (const p of w.pickups) if (this.collected.has(`${w.index}:${p.key}`)) p.taken = true;
    const h = this.hero;
    if (from === 'left') { h.x = 6; h.face = 1; }
    else if (from === 'right') { h.x = W - 6; h.face = -1; }
    else if (w.spawn) { h.x = w.spawn.x; h.y = w.spawn.y; h.face = 1; }
    if (from) h.y = this.groundUnder(h.x, h.y);
    h.vx = 0; h.vy = 0;
    if (from) h.go(h.rest());
    this.snd.wasFoe = null;
    if (w.room.checkpoint && from && w.index > this.checkpointRoom) {
      this.checkpointRoom = w.index;
      this.lootTitle = 'CHECKPOINT · ROUTE REMEMBERED'; this.lootFlash = 170;
      this.saveProgress();
    }
    if (w.room.missionEnd && from && !this.missionComplete) {
      this.missionComplete = true;
      this.lootTitle = this.hybridOutcome === 'allied' && this.wildlifeChoice === 'spared'
        ? 'GARDEN COVENANT COMPLETE' : 'CITY SIGNAL RESTORED';
      this.lootFlash = 300;
      this.saveProgress();
    }
  }

  // Coming in from the side, he arrives at whatever height the floor is at.
  groundUnder(x, y) {
    for (let ty = Math.floor(y / 16); ty < 12; ty++) {
      if (this.world.solidTile(Math.floor(x / 16), ty)) return ty * 16;
    }
    return y;
  }

  // ── the frame ──────────────────────────────────────────────────────
  step() {
    this.clock++;
    const inp = this.input;
    inp.poll();
    try { this.tick(inp); } finally { inp.flush(); }
  }

  // Everything that reads input goes in here, and `step` clears the one-shot
  // presses afterwards WHATEVER happens. Leaving that out is what made the
  // controls feel broken: jumpPress, firePress, gunPress and carefulPress are
  // edges that are supposed to last exactly one frame, and unflushed they latch
  // on for good — so he jumps at every opening he gets, the sword draws and
  // sheathes itself, and one press of the mode button flips the mode sixty
  // times a second.
  tick(inp) {
    // WebAudio needs a gesture, so the first press of anything is the cue.
    if (inp.anyPress || inp.dir) this.snd.wake();
    if (inp.mutePress) setOn(!isOn());

    // Start/escape always returns to the character menu. The default is the
    // complete Conrad set; the immutable v18 runner remains selectable here.
    if (inp.pausePress && this.mode !== 'select') {
      this.characterChoice = this.hero.character === 'classic' ? 1
        : this.hero.character === 'legacy' ? 2 : 0;
      this.mode = 'select';
      return;
    }

    if (this.mode === 'select') {
      if (inp.dir && inp.dirHeld === 1) {
        this.characterChoice = (this.characterChoice + inp.dir + 3) % 3;
      }
      if (inp.gunPress) {
        this.scr.setScaleMode(this.scr.scaleMode === 'integer4' ? 'fit' : 'integer4');
      }
      if (inp.hitPress || inp.modePress) {
        this.resetRoute();
      }
      if (inp.jumpPress || inp.firePress) {
        this.hero.character = ['conrad', 'classic', 'legacy'][this.characterChoice];
        const spawn = this.world.spawn ?? { x: 48, y: this.groundUnder(48, FLOOR) };
        this.hero.reset(spawn.x, spawn.y);
        this.hero.health = 3;
        this.hero.go('wake');
        this.mode = 'free';
      }
      return;
    }

    // Its own button now: FIRE belongs to the pistol, and a button that both
    // shoots and changes what the whole screen is doing is not a button.
    // Three modes on one button: play it, look at one animation, build a room.
    if (inp.modePress) {
      this.mode = this.mode === 'free' ? 'gallery' : this.mode === 'gallery' ? 'edit' : 'free';
      this.t = 0;
      if (this.mode === 'edit') this.ed.begin(this.world);
      if (this.mode === 'free') this.enterRoom(this.world.index);
    }

    if (this.mode === 'edit') { this.editing(inp); return; }

    if (this.mode === 'gallery') {
      if (inp.dir && inp.dirHeld === 1) {
        this.reel = (this.reel + inp.dir + REEL.length) % REEL.length;
        this.t = 0;
      }
      if (inp.jumpPress) this.paused = !this.paused;
      if (!this.paused) this.t++;
      return;
    }

    const h = this.hero;
    if (this.hint > 0) this.hint--;
    if (inp.hitPress) h.strike(0, h.x - h.face * 10, this, inp.careful ? 'shock' : 'hit');
    this.world.update(h);
    h.update(this.world, inp, this);
    if (h.drinkQueued) { h.drinkQueued = false; this.collectUnder(h); }
    if (this.lootFlash > 0) this.lootFlash--;
    if (this.powerHint > 0) this.powerHint--;
    if (this.hybridHint > 0) this.hybridHint--;
    if (this.combatHint > 0) this.combatHint--;
    if (this.routeHint > 0) this.routeHint--;
    if (this.bioSeed && !h.shielding) h.shield = Math.min(100, h.shield + 0.08);
    for (const p of this.impacts) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.08; p.t--;
    }
    this.impacts = this.impacts.filter(p => p.t > 0);

    // A screen is a composition with a hard cut either side of it: walk off the
    // edge and the next one is simply THERE. No scrolling, no camera.
    if (h.x < 2 && this.world.index > 0) { this.enterRoom(this.world.index - 1, 'right'); return; }
    if (h.x > W - 2 && this.world.index < ROOMS.length - 1) {
      if (this.world.room.requiresPower && this.facilityPower <= 0) {
        h.x = W - 5; h.vx = 0; h.go('bump'); this.powerHint = 150;
      } else if (this.world.room.requiresHybrid && !this.hybridOutcome) {
        h.x = W - 5; h.vx = 0; h.go('bump'); this.hybridHint = 180;
      } else if (this.world.room.requiresClear && this.hostilesAlive()) {
        h.x = W - 5; h.vx = 0; h.go('bump'); this.routeHint = 180;
      } else {
        if (this.world.room.scene === 'cultivationCanal' && !this.wildlifeChoice) {
          this.wildlifeChoice = 'spared'; this.saveProgress();
        }
        this.enterRoom(this.world.index + 1, 'left'); return;
      }
    }
    h.x = Math.max(2, Math.min(W - 2, h.x));
    if (h.y > ROOM_H + 10) this.kill();

    // What the room can do to you. `lethal` is spikes up, a slab coming down,
    // a lit field — it does not care which, and neither does he.
    if (!h.dead && h.hurtT <= 0 && this.world.lethal(h.x - 4, h.y - (h.low ? 16 : 30), 8, h.low ? 16 : 30)) {
      h.strike(1, h.x, this);
    }
    this.picking(h);

    if (this.flash > 0) this.flash--;
    if (this.tracer && --this.tracer.t <= 0) this.tracer = null;
    if (h.shotQueued) { h.shotQueued = false; this.flash = 3; this.snd.shot(); this.shoot(h); }
    if (this.post) this.post.update();

    for (const foe of this.foes) {
      foe.update(h);
      if (foe.hitQueued) {
        foe.hitQueued = false;
        const t = foe.tip();
        if (this.reached(foe.x, t.x, h.x)) {
          const front = (foe.x - h.x) * h.face > 0;
          if (h.shielding && front) {
            h.shield = Math.max(0, h.shield - 18);
            h.shieldFlash = 8;
            foe.go('clang');
            this.snd.woodHit();
          } else if (!h.guarding) h.strike(1, foe.x, this);
        }
      }
    }
    for (const sentry of this.sentries) {
      sentry.update(h);
      if (sentry.shotQueued) {
        sentry.shotQueued = false;
        this.bolts.push(sentry.bolt());
        this.snd.shot();
      }
    }
    for (const hybrid of this.hybrids) {
      hybrid.update(h);
      if (!hybrid.hostile && !hybrid.resolved && Math.abs(hybrid.x - h.x) < 110) {
        this.hybridHint = Math.max(this.hybridHint, 2);
      }
      if (hybrid.giftQueued) {
        hybrid.giftQueued = false;
        this.resolveHybrid('allied');
      }
      if (hybrid.shotQueued) {
        hybrid.shotQueued = false;
        this.bolts.push(hybrid.spore());
      }
    }
    for (const grazer of this.grazers) {
      grazer.update(h);
      if (grazer.hitQueued) {
        grazer.hitQueued = false;
        if (Math.abs(grazer.x - h.x) < 30) {
          const front = (grazer.x - h.x) * h.face > 0;
          if (h.shielding && front) {
            h.shield = Math.max(0, h.shield - 12); h.shieldFlash = 7;
            grazer.go('recover'); this.snd.woodHit();
          } else h.strike(1, grazer.x, this);
        }
      }
      this.dropFrom(grazer, 'seed', 'GRAZER LIGHT SEED');
    }
    for (const drone of this.drones) {
      drone.update(h);
      if (drone.shotQueued) {
        drone.shotQueued = false; this.bolts.push(drone.bolt()); this.snd.shot();
      }
      this.dropFrom(drone, 'salvage', 'SURVEY OPTIC');
    }
    for (const warden of this.wardens) {
      warden.update(h);
      if (warden.hitQueued) {
        warden.hitQueued = false;
        if (Math.abs(warden.x - h.x) < 34) {
          const front = (warden.x - h.x) * h.face > 0;
          if (h.shielding && front) {
            h.shield = Math.max(0, h.shield - 28); h.shieldFlash = 10;
            warden.openCore(); this.combatHint = 100; this.snd.woodHit();
          } else h.strike(1, warden.x, this, 'shock');
        }
      }
      this.dropFrom(warden, 'salvage', 'WARDEN MEMORY CORE');
    }
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const bolt = this.bolts[i];
      const result = advanceBolt(bolt, h);
      if (result === 'reflect') {
        bolt.vx *= -1.18;
        bolt.px = bolt.x;
        bolt.friendly = true;
        h.shield = Math.max(0, h.shield - 8);
        h.shieldFlash = 6;
        this.spark(bolt.x, bolt.y, Math.sign(bolt.vx));
        this.snd.woodHit();
        continue;
      }
      if (!result && bolt.friendly) {
        const targets = [...this.sentries, ...this.foes, ...this.hybrids,
          ...this.grazers, ...this.drones, ...this.wardens].filter(e => !e.dead);
        const hit = targets.find(e => this.reached(bolt.px, bolt.x, e.x, 7)
          && bolt.y >= e.y - 36 && bolt.y <= e.y);
        if (hit) {
          hit.struck(h.x, true);
          if (hit.dead) this.rememberDefeat(hit);
          if (this.hybrids.includes(hit) && hit.resolved) this.resolveHybrid('slain');
          this.spark(bolt.x, bolt.y, Math.sign(bolt.vx));
          this.bolts.splice(i, 1);
          continue;
        }
      }
      if (!result) continue;
      this.bolts.splice(i, 1);
      if (result === 'shield') {
        h.shield = Math.max(0, h.shield - 22);
        h.shieldFlash = 9;
        this.snd.woodHit();
      } else if (result === 'hit') h.strike(1, bolt.fromX, this, 'shock');
    }
    // The edge lands on ONE frame in the middle of the swing. That is the whole
    // design of the sword.
    if (h.swingQueued) {
      h.swingQueued = false;
      const e = h.swordTip();
      if (this.post && this.reached(h.x, e.x, this.post.x)) { this.post.hit(this.post.x, h.face); this.snd.woodHit(); }
      for (const foe of this.foes) {
        if (!foe.dead && this.reached(h.x, e.x, foe.x)) {
          if (foe.struck(h.x) === 'parried') h.go('clang');
          if (foe.dead) this.rememberDefeat(foe);
        }
      }
    }
    this.snd.frame(h, this.foes.find(f => !f.dead) ?? this.foes[0]);
  }

  // What is lying on the floor of this room. A weapon is picked up by walking
  // over it; a flask has to be crouched over, which is PoP's rule and the only
  // reason a health pickup is ever a decision.
  picking(h) {
    for (const p of this.world.pickups) {
      if (p.taken) continue;
      if (Math.abs(p.x - h.x) > 9 || Math.abs(p.y - h.y) > 20) continue;
      if (p.kind === 'gun') { p.taken = true; h.hasGun = true; }
      else if (p.kind === 'sword') { p.taken = true; h.hasSword = true; }
      if (p.taken && p.key) {
        this.collected.add(`${this.world.index}:${p.key}`); this.saveProgress();
      }
    }
  }

  floorPickupUnder(h) {
    return this.world.pickups.find(p => !p.taken && ['cell', 'tape', 'loot', 'socket', 'seed', 'salvage'].includes(p.kind)
      && (p.kind !== 'socket' || this.parts > 0)
      && Math.abs(p.x - h.x) <= 9 && Math.abs(p.y - h.y) <= 20);
  }

  // Called by the crouched state before it starts the committed pickup move.
  // The item is awarded on the move's authored contact frame, not on crouch.
  flaskUnder(h) { return !!this.floorPickupUnder(h); }

  collectUnder(h) {
    const p = this.floorPickupUnder(h);
    if (!p) return;
    p.taken = true;
    if (p.key) this.collected.add(`${this.world.index}:${p.key}`);
    if (p.kind === 'cell') h.health = Math.min(3, h.health + 1);
    else if (p.kind === 'tape') {
      this.tapes++; this.lootTitle = this.world.room.tapeTitle ?? 'ARCHIVE TAPE'; this.lootFlash = 210;
    } else if (p.kind === 'loot') {
      this.parts++; this.lootTitle = this.world.room.lootTitle ?? 'RETRO MACHINE PART'; this.lootFlash = 150;
    } else if (p.kind === 'salvage') {
      this.parts++; h.shield = Math.min(100, h.shield + 35);
      this.lootTitle = p.title ?? 'RETRO MACHINE SALVAGE'; this.lootFlash = 170;
    } else if (p.kind === 'seed') {
      this.bioSeed = 1; h.shield = 100;
      this.lootTitle = p.title ?? 'LIVING LIGHT SEED'; this.lootFlash = 170;
    } else {
      this.parts--; this.facilityPower = 1; h.shield = 100;
      this.lootTitle = 'TRANSIT HEART ONLINE'; this.lootFlash = 180; this.powerHint = 0;
    }
    this.saveProgress();
  }

  // A blade sweeps a SPAN, from the man to the point — being at the tip is not
  // the test, being anywhere along it is. Checking the tip alone let a strike
  // pass straight through someone standing chest to chest.
  reached(from, tip, x, pad = 5) {
    return x >= Math.min(from, tip) - pad && x <= Math.max(from, tip) + pad;
  }

  shoot(h) {
    const targets = [];
    for (const foe of this.foes) if (!foe.dead) targets.push({ x: foe.x, enemy: foe });
    for (const sentry of this.sentries) if (!sentry.dead) targets.push({ x: sentry.x, enemy: sentry });
    for (const hybrid of this.hybrids) if (!hybrid.dead) targets.push({ x: hybrid.x, enemy: hybrid });
    for (const grazer of this.grazers) if (!grazer.dead) targets.push({ x: grazer.x, enemy: grazer });
    for (const drone of this.drones) if (!drone.dead) targets.push({ x: drone.x, enemy: drone });
    for (const warden of this.wardens) if (!warden.dead) targets.push({ x: warden.x, enemy: warden });
    if (this.post) targets.push({ x: this.post.x, foe: null });
    const ahead = targets
      .filter(t => (t.x - h.x) * h.face > 0 && Math.abs(t.x - h.x) < 200)
      .sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0];
    const m = h.muzzle();
    this.tracer = { x1: m.x, y: m.y, x2: ahead?.x ?? m.x + h.face * 190, t: 4 };
    if (!ahead) return;
    if (ahead.enemy) {
      const result = ahead.enemy.struck(h.x);
      if (result === 'armored') {
        this.combatHint = 150;
        this.spark(ahead.x - h.face * 10, m.y, -h.face);
        this.snd.woodHit();
        return;
      }
      if (ahead.enemy.dead) this.rememberDefeat(ahead.enemy);
      if (this.hybrids.includes(ahead.enemy) && ahead.enemy.resolved) this.resolveHybrid('slain');
    }
    else this.post.hit(ahead.x, h.face);
    this.spark(ahead.x, m.y, -h.face);
  }

  spark(x, y, dir = 1) {
    for (let k = 0; k < 5; k++) {
      this.impacts.push({ x, y, vx: dir * (0.35 + k * 0.12), vy: -0.8 + k * 0.3, t: 8 + k });
    }
  }

  dropFrom(enemy, kind, title) {
    if (!enemy.dropQueued) return;
    enemy.dropQueued = false;
    this.rememberDefeat(enemy);
    this.world.pickups.push({ kind, title, key: `drop:${enemy.spawnKey}`,
      x: enemy.x, y: enemy.y - 6, taken: false });
  }

  hostilesAlive() {
    return this.foes.some(e => !e.dead) || this.sentries.some(e => !e.dead)
      || this.hybrids.some(e => !e.dead && e.hostile)
      || this.grazers.some(e => !e.dead && e.hostile)
      || this.drones.some(e => !e.dead) || this.wardens.some(e => !e.dead);
  }

  rememberDefeat(enemy) {
    if (!enemy?.dead || !enemy.spawnKey || this.defeated.has(enemy.spawnKey)) return;
    this.defeated.add(enemy.spawnKey);
    if (enemy.spawnKind === 'b') this.wildlifeChoice = 'hunted';
    this.saveProgress();
  }

  resolveHybrid(outcome) {
    if (this.hybridOutcome === outcome) return;
    if (this.hybridOutcome && outcome !== 'slain') return;
    this.hybridOutcome = outcome;
    this.bioSeed = 1;
    this.hero.shield = 100;
    this.hybridHint = 0;
    this.lootTitle = outcome === 'allied'
      ? 'SEED COVENANT · SHIELD REGEN UP' : 'SEED TAKEN · GARDEN HOSTILE';
    this.lootFlash = 240;
    this.saveProgress();
  }

  // the hero asks the game for these; on a floor with nothing on it they are
  // all no-ops
  kill() {
    this.enterRoom(this.checkpointRoom);
    const spawn = this.world.spawn ?? { x: 48, y: this.groundUnder(48, FLOOR) };
    this.hero.reset(spawn.x, spawn.y);
    this.hero.health = 3;
    this.hero.go('wake');
    this.bolts = [];
  }
  hurt() {}

  // ── drawing ────────────────────────────────────────────────────────
  paint() {
    const scr = this.scr;
    if (this.mode === 'select') {
      this.scr.setPalette(PAL);
      this.backdrop(scr);
      this.characterSelect(scr);
      scr.present();
      this.padZones();
      return;
    }
    if (this.mode === 'gallery') { this.scr.setPalette(PAL); this.backdrop(scr); this.gallery(scr); }
    else if (this.mode === 'edit') { this.editor(scr); scr.present(); this.padZones(); return; }
    else this.free(scr);

    this.chrome(scr);
    scr.present();
    this.padZones();
  }

  characterSelect(scr) {
    scr.rect(0, FLOOR, W, H - FLOOR, C.SOLID);
    scr.rect(0, FLOOR, W, 1, C.EDGE);
    const frame = Math.floor(this.clock / 4) % 20;
    drawSprite(scr, 'run', frame, 58, FLOOR, 1);
    drawSprite(scr, 'run', frame, 160, FLOOR, 1, 'classicBody');
    drawSprite(scr, 'legacyRun', frame, 262, FLOOR, 1);
    this.centre(scr, 'CHOOSE CHARACTER', 22, C.LUX);
    this.centre(scr, 'FLASH PRINCE       COURIER       V18 RUN', 42, C.EDGE, 6);
    this.centre(scr, 'DEFAULT          FULL SET        ARCHIVE', 52, C.DARK, 6);
    const x = [58, 160, 262][this.characterChoice];
    scr.rect(x - 29, FLOOR + 8, 58, 2, C.LUX);
    const scale = this.scr.scaleMode === 'integer4' ? 'MODERN 4X' : 'CLASSIC FIT';
    this.centre(scr, `E / GUN  DISPLAY: ${scale}`, H - 26, C.EDGE, 6);
    this.centre(scr, 'G / REEL  RESET SAVED ROUTE', H - 17, C.DARK, 6);
    this.centre(scr, '◀ ▶  CHOOSE       JUMP / FIRE  START', H - 8, C.DARK, 6);
  }

  // Flat bands and a hard horizon — the least backdrop that still gives him a
  // floor to stand on and a value to read against.
  // The gallery's backdrop: flat bands and a hard horizon, the least there is
  // that still gives him a floor and a value to read against.
  backdrop(scr) {
    scr.clear(C.SKY_HI);
    scr.rect(0, 44, W, 40, C.SKY_LO);
    scr.rect(0, 84, W, 34, C.FAR);
    scr.rect(0, 118, W, H - 118, C.MID);
  }

  free(scr) {
    const w = this.world;
    scr.clear(C.VOID);
    // The static half of a room is painted once and blitted after that. The
    // KEY has to carry the palette as well as the index, or walking back into
    // a room you have already seen serves you the last biome's colours.
    scr.cached(`back:${w.index}`, () => paintBack(scr, w.room, w.index));
    drawAir(scr, w.room, this.clock);
    w.drawTiles(scr);
    w.drawTraps(scr);
    if (w.room.requiresHybrid && !this.hybridOutcome) {
      // The sanctum seals itself with a visible woven membrane until the
      // keeper encounter resolves. The room-edge collision already blocks the
      // route; this makes that rule legible before the player reaches it.
      scr.rect(W - 7, 42, 7, 134, C.DARK);
      for (let y = 45; y < 174; y += 12) {
        scr.poly([W - 7, y, W - 2, y + 5, W - 7, y + 10], y % 3 ? C.LUX : C.EDGE);
      }
      scr.rect(W - 2, 42, 2, 134, C.LUX2);
    }
    if (w.room.requiresClear && this.hostilesAlive()) {
      // Security shutters are visible before the edge collision says no.
      scr.rect(W - 8, 48, 8, 128, C.DARK);
      for (let y = 50; y < 175; y += 10) {
        scr.rect(W - 7, y, 6, 5, (y + this.clock) % 3 ? C.SOLID : C.ALERT);
        scr.rect(W - 6, y + 1, 4, 1, C.EDGE);
      }
    }
    if (w.door) halo(scr, w.door.x, w.door.y - 16, 22 + Math.sin(this.clock * 0.06) * 3);

    if (this.post) this.post.draw(scr, C);
    for (const foe of this.foes) foe.draw(scr);
    for (const sentry of this.sentries) sentry.draw(scr);
    for (const hybrid of this.hybrids) hybrid.draw(scr);
    for (const grazer of this.grazers) grazer.draw(scr);
    for (const drone of this.drones) drone.draw(scr);
    for (const warden of this.wardens) warden.draw(scr);
    for (const bolt of this.bolts) drawBolt(scr, bolt);
    for (const p of this.impacts) scr.rect(p.x, p.y, p.t > 8 ? 2 : 1, 1, p.t & 1 ? C.LUX2 : C.LUX);

    const h = this.hero;
    // A contact shadow. Without one he is a cut-out laid on the picture rather
    // than a man standing in it — one flat ellipse, all a sixteen-colour screen
    // can afford and all the references use.
    if (!h.dead && w.boxSolid(h.x - 2, h.y + 1, 4, 3)) {
      const wd = h.low ? 13 : 9;
      scr.poly([h.x - wd, h.y - 1, h.x + wd, h.y - 1, h.x + wd - 3, h.y + 2, h.x - wd + 3, h.y + 2], C.DARK);
    }
    const blink = h.hurtT > 0 && (h.hurtT >> 1) % 2 === 0;
    const sp = h.sprite();
    const variant = characterVariant(h.character);
    if (sp && !blink) drawSprite(scr, sp.anim, Math.floor(sp.f), h.x, sp.lipY ?? h.y, h.face, variant);
    if (h.shielding || h.shieldFlash > 0) {
      const x = Math.round(h.x + h.face * 17);
      const pulse = h.shieldFlash > 0 ? 2 : (this.clock >> 2) % 2;
      scr.rect(x, h.y - 31, 1 + pulse, 26, C.LUX);
      scr.rect(x - h.face * 2, h.y - 27, 1, 18, C.EDGE);
      for (let y = h.y - 28; y < h.y - 7; y += 7) scr.rect(x - 1, y, 3, 2, C.LUX2);
    }
    if (this.tracer) {
      const a = Math.min(this.tracer.x1, this.tracer.x2);
      const b = Math.max(this.tracer.x1, this.tracer.x2);
      scr.rect(a, this.tracer.y, Math.max(1, b - a), 1, this.tracer.t > 2 ? C.LUX2 : C.LUX);
    }
    if (this.flash > 0) {
      const m = h.muzzle();
      scr.rect(m.x - 1, m.y - 1, 3, 2, C.LUX2);
      scr.rect(m.x + h.face * 2, m.y, 3, 1, C.LUX);
    }
    drawFloodWater(scr, w.room, this.clock, h);
    drawFore(scr, w.room, w.index);
    if (!ready()) this.centre(scr, 'LOADING THE SHEET', 96, C.LUX);
  }

  // The room as a grid of characters, which is what it is. No biome art here
  // on purpose — you are laying out a SHAPE, and dressing it while you build
  // it is how a level ends up designed around its own decoration.
  editor(scr) {
    const ed = this.ed;
    scr.clear(C.VOID);
    for (let ty = 0; ty < 12; ty++) {
      for (let tx = 0; tx < 20; tx++) {
        const ch = ed.at(tx, ty);
        const x = tx * 16, y = ty * 16;
        if (ch !== ' ') {
          const solid = '#~^'.includes(ch);
          scr.rect(x, y, 16, 16, solid ? C.SOLID : C.FAR);
          scr.rect(x, y, 16, 1, C.EDGE);
          if (!solid) scr.text(ch, x + 6, y + 5, C.LUX, 6);
        }
        // a dot at every corner, so an empty room still reads as a grid
        scr.rect(x, y, 1, 1, C.DARK);
      }
    }
    const { tx, ty } = ed.cursor;
    const on = (this.clock >> 3) & 1;
    scr.rect(tx * 16, ty * 16, 16, 1, on ? C.LUX : C.LUX2);
    scr.rect(tx * 16, ty * 16 + 15, 16, 1, on ? C.LUX : C.LUX2);
    scr.rect(tx * 16, ty * 16, 1, 16, on ? C.LUX : C.LUX2);
    scr.rect(tx * 16 + 15, ty * 16, 1, 16, on ? C.LUX : C.LUX2);

    // the brush strip
    const bw = W / BRUSHES.length;
    for (let i = 0; i < BRUSHES.length; i++) {
      const x = Math.round(i * bw);
      scr.rect(x, H - 12, Math.ceil(bw) - 1, 11, i === ed.brush ? C.LUX2 : C.MID);
      const ch = BRUSHES[i].ch;
      scr.text(ch === ' ' ? '.' : ch, x + 5, H - 9, i === ed.brush ? C.VOID : C.EDGE, 6);
    }
    scr.text(`ROOM ${ed.index}  ${BRUSHES[ed.brush].name}`, 4, 4, C.LUX, 6);
    scr.text('SHIFT TEST   E DUMP   H REVERT   X BRUSH   RMB ERASE', 4, H - 20, C.DARK, 6);
  }

  gallery(scr) {
    const [name, label] = REEL[this.reel];
    const a = ANIM[name];
    const n = frameCount(name);
    const hold = a.hold ?? 4;
    const i = Math.floor(this.t / hold);
    const frame = a.loop ? i % n : Math.min(i, n - 1);
    if (!a.loop && i >= n + 8) this.t = 0;      // a beat, then round again

    // the ledge moves anchor on the LIP, not the floor, so the gallery has to
    // give them a lip to anchor to or they hang in the air
    const y = a.ledge ? FLOOR - 46 : FLOOR;
    if (!a.ledge) {
      scr.rect(0, FLOOR, W, H - FLOOR, C.SOLID);
      scr.rect(0, FLOOR, W, 1, C.EDGE);
      scr.poly([W / 2 - 9, FLOOR - 1, W / 2 + 9, FLOOR - 1, W / 2 + 6, FLOOR + 2, W / 2 - 6, FLOOR + 2], C.DARK);
    } else {
      // the lip these three hang from, so there is something to hang from
      scr.rect(0, y, W / 2 - 6, H - y, C.SOLID);
      scr.rect(0, y, W / 2 - 6, 1, C.EDGE);
    }
    drawSprite(scr, name, frame, W / 2, y, 1, characterVariant(this.hero.character));

    this.centre(scr, label, 22, C.LUX);
    const who = this.hero.character === 'classic' ? 'COURIER'
      : this.hero.character === 'legacy' ? 'V18 ARCHIVE' : 'FLASH PRINCE';
    this.centre(scr, `${who}  ·  ${frame + 1} / ${n}${this.paused ? '  ·  HELD' : ''}`, 34, C.EDGE, 6);
    this.centre(scr, `${this.reel + 1} of ${REEL.length}`, FLOOR + 14, C.DARK);
  }

  // Two rows of marks, top right: his and the other man's. A duel with no
  // count in it is a sparring session — you need to be able to see that the
  // last exchange cost you something.
  marks(scr) {
    const row = (n, max, y, col) => {
      for (let i = 0; i < max; i++) {
        scr.rect(W - 8 - i * 5, y, 3, 5, i < n ? col : C.DARK);
      }
    };
    row(this.hero.health, 3, 4, C.LUX);
    if (this.hero.weapon === 'gun') {
      const n = Math.ceil(this.hero.shield / 20);
      for (let i = 0; i < 5; i++) scr.rect(6 + i * 4, 13, 3, 2, i < n ? C.LUX : C.DARK);
    }
    // whoever is still on his feet in this room, if anyone
    const live = this.foes.find(f => !f.dead);
    const machine = this.sentries.find(s => !s.dead);
    const hybrid = this.hybrids.find(s => !s.dead);
    const grazer = this.grazers.find(s => !s.dead && s.hostile);
    const drone = this.drones.find(s => !s.dead);
    const warden = this.wardens.find(s => !s.dead);
    if (live) row(live.health, 2, 12, C.EDGE);
    else if (machine) row(machine.health, 2, 12, C.ALERT);
    else if (hybrid && hybrid.hostile) row(hybrid.health, 3, 12, C.ALERT);
    else if (hybrid && !hybrid.allied) {
      const n = Math.ceil(hybrid.bondRatio * 5);
      for (let i = 0; i < 5; i++) scr.rect(W - 8 - i * 5, 12, 3, 2, i < n ? C.LUX2 : C.DARK);
    } else if (warden) row(warden.health, 3, 12, warden.exposed ? C.LUX2 : C.ALERT);
    else if (drone) row(drone.health, 2, 12, C.LUX2);
    else if (grazer) row(grazer.health, 2, 12, C.EDGE);
  }

  chrome(scr) {
    this.marks(scr);
    const s = 6;
    if (this.mode === 'gallery') {
      this.centre(scr, '◀ ▶  ANIMATION      JUMP  HOLD      REEL  BACK', H - 10, C.DARK, s);
      return;
    }
    const h = this.hero;
    // clear of the arcade's HOME button, which sits in the top-left corner
    scr.text(h.state.toUpperCase(), 6, 30, C.EDGE, 8);
    const sp = h.sprite();
    if (sp) scr.text(`${sp.anim}`, 6, 40, C.DARK, s);
    if (this.hint > 0) {
      this.centre(scr, '◀ ▶  WALK, HOLD TO RUN   ▲  JUMP / PULL UP   ▼  CROUCH / CLIMB DOWN', H - 18, C.DARK, s);
      this.centre(scr, 'E  PISTOL OUT      X  FIRE      SHIFT  SHIELD / CAREFUL', H - 10, C.DARK, s);
      this.centre(scr, 'H  TAKE A HIT      M  SOUND      G  ANIMATION GALLERY', H - 2, C.DARK, s);
    }
    if (this.lootFlash > 0) {
      scr.rect(67, 8, 186, 18, C.DARK);
      const tag = this.lootTitle.includes('TAPE') || this.world.room.tapeTitle === this.lootTitle
        ? `ARCHIVE ${String(this.tapes).padStart(2, '0')}` : `PART ${String(this.parts).padStart(2, '0')}`;
      this.centre(scr, `${tag} · ${this.lootTitle}`, 14, C.LUX, 6);
    } else if (this.tapes > 0 || this.parts > 0) {
      scr.text(`VHS ${String(this.tapes).padStart(2, '0')}  PART ${String(this.parts).padStart(2, '0')}`, W - 96, 22, C.LUX, 6);
    }
    if (this.powerHint > 0) {
      scr.rect(72, 48, 176, 16, C.DARK);
      this.centre(scr, this.parts > 0 ? 'INSERT RELAY CORE' : 'RELAY CORE REQUIRED', 53, C.LUX, 6);
    }
    if (this.hybridHint > 0) {
      scr.rect(62, 48, 196, 16, C.DARK);
      this.centre(scr, 'E GUN · HOLD SHIELD TO ANSWER · OR FIRE', 53, C.LUX, 6);
    } else if (this.combatHint > 0) {
      scr.rect(54, 48, 212, 16, C.DARK);
      this.centre(scr, 'FRONT PLATE LOCKED · SHIELD THE RUSH', 53, C.LUX, 6);
    } else if (this.routeHint > 0) {
      scr.rect(67, 48, 186, 16, C.DARK);
      this.centre(scr, 'SECURITY SHUTTER · CLEAR THE ROOM', 53, C.LUX, 6);
    }
  }

  centre(scr, str, y, ci, size = 8) {
    scr.text(str, Math.round((W - scr.textW(str, size)) / 2), y, ci, size);
  }

  // ── the touch pad ──────────────────────────────────────────────────
  // Portrait gives it a real panel under the picture; landscape puts it back
  // over the corners. Only on a touchscreen — a mouse does not need a d-pad
  // drawn for it. Same rules as before, minus the buttons for weapons this
  // stage does not have.
  padZones() {
    const scr = this.scr, band = scr.band;
    const zones = [];
    const add = (name, x, y, w, h) => zones.push({ name, x, y, w, h });

    if (band) {
      const u = Math.min(band.h / 3.1, band.w / 7.4);
      const cy = band.y + band.h * 0.5, cx = band.w * 0.24;
      add('up', cx - u / 2, cy - u * 1.55, u, u);
      add('down', cx - u / 2, cy + u * 0.55, u, u);
      add('left', cx - u * 1.6, cy - u / 2, u, u);
      add('right', cx + u * 0.6, cy - u / 2, u, u);
      const rx = band.w * 0.78;
      add('jump', rx - u * 0.1, cy - u * 0.8, u * 1.6, u * 1.6);
      add('fire', rx - u * 1.9, cy - u * 1.5, u * 1.3, u * 1.3);
      add('gunbtn', rx - u * 1.9, cy + u * 0.15, u * 1.3, u * 1.3);
      add('mode', band.w - u * 1.35, band.y + u * 0.15, u * 1.2, u * 0.8);
      add('menu', band.w - u * 2.75, band.y + u * 0.15, u * 1.2, u * 0.8);
      add('careful', cx - u * 1.6, cy + u * 1.75, u * 3.2, u * 0.95);
    } else {
      const pw = W * scr.scale, ph = H * scr.scale;
      const u = Math.min(ph / 6.2, pw / 14);
      const cy = scr.oy + ph - u * 1.6, cx = scr.ox + u * 1.75;
      add('up', cx - u / 2, cy - u * 1.5, u, u);
      add('down', cx - u / 2, cy + u * 0.5, u, u);
      add('left', cx - u * 1.55, cy - u / 2, u, u);
      add('right', cx + u * 0.55, cy - u / 2, u, u);
      const rx = scr.ox + pw - u * 1.7;
      add('jump', rx - u * 0.75, cy - u * 0.75, u * 1.5, u * 1.5);
      add('fire', rx - u * 2.5, cy - u * 1.45, u * 1.15, u * 1.15);
      add('gunbtn', rx - u * 2.5, cy + u * 0.2, u * 1.15, u * 1.15);
      add('mode', scr.ox + pw - u * 1.4, scr.oy + u * 0.2, u * 1.2, u * 0.8);
      add('menu', scr.ox + pw - u * 2.8, scr.oy + u * 0.2, u * 1.2, u * 0.8);
      add('careful', cx - u * 1.55, cy + u * 1.7, u * 3.1, u * 0.85);
    }
    this.input.setZones(zones);
    if (!(this.input.touch || this.input.coarse)) return;

    const d = scr.dctx;
    if (band) {
      d.fillStyle = '#07080b';
      d.fillRect(band.x, band.y, band.w, band.h);
      d.fillStyle = 'rgba(180,200,210,.16)';
      d.fillRect(band.x, band.y, band.w, Math.max(1, band.h * 0.006));
    }
    const GLYPH = { up: '▲', down: '▼', left: '◀', right: '▶' };
    const WORD = { jump: 'JUMP', fire: 'FIRE', gunbtn: 'GUN', mode: 'REEL', menu: 'MENU',
      careful: this.hero.weapon === 'gun' ? 'SHIELD' : 'CAREFUL' };
    for (const z of zones) {
      const on = this.input.zoneHeld(z.name);
      const r = Math.min(z.w, z.h) * 0.22;
      d.beginPath();
      if (d.roundRect) d.roundRect(z.x, z.y, z.w, z.h, r);
      else d.rect(z.x, z.y, z.w, z.h);
      d.fillStyle = on ? 'rgba(140,190,170,.34)' : band ? 'rgba(150,175,185,.10)' : 'rgba(150,175,185,.055)';
      d.fill();
      d.strokeStyle = on ? 'rgba(190,235,215,.85)' : band ? 'rgba(160,185,195,.34)' : 'rgba(160,185,195,.22)';
      d.lineWidth = Math.max(1, z.h * 0.035);
      d.stroke();
      const word = WORD[z.name];
      const size = Math.round(word ? Math.min(z.h * 0.44, z.w * 0.22) : z.h * 0.44);
      d.fillStyle = on ? '#dff6ea' : 'rgba(206,226,232,.78)';
      d.font = `${word ? 'bold ' : ''}${size}px "Courier New", ui-monospace, monospace`;
      d.textAlign = 'center';
      d.textBaseline = 'middle';
      d.fillText(word ?? GLYPH[z.name], z.x + z.w / 2, z.y + z.h / 2 + (word ? 0 : size * 0.06));
    }
    d.textAlign = 'left';
    d.textBaseline = 'alphabetic';
  }
}

const stage = new Stage();
let acc = 0, last = performance.now();
// ── Toko at the table ──────────────────────────────────────────────────
// The signature in the corner opens the counter over this game rather than
// navigating away to the arcade (toko/js/table.js). Stopping the clock is the
// one thing the table cannot work out for itself. `last` is reset on the way back, or the
// fixed-step accumulator swallows the conversation and runs five steps at once.
let tokoHeld = false;
window.__tokoTable = {
  pause() { tokoHeld = true; },
  resume() { tokoHeld = false; last = performance.now(); },
  // the run in this game's words (hub/playlog-auto.js logs it when you leave)
  recap() {
    const s = stage;
    if (s.mode !== 'free') return null;
    return [
      `ROOM ${s.world.index + 1} OF ${ROOMS.length}, ${s.hero.health} HEALTH.`,
      `${s.defeated.size} DOWN, ${s.tapes} ${s.tapes === 1 ? 'TAPE' : 'TAPES'} FOUND.`,
    ];
  },
};

function frame(now) {
  if (tokoHeld) { last = now; requestAnimationFrame(frame); return; }
  acc += Math.min(64, now - last);
  last = now;
  while (acc >= 16.667) { stage.step(); acc -= 16.667; }
  stage.paint();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// the switch, on the character screen (which is where Start always takes you)
rumble.button(document.getElementById('screen'), { css: 'position:fixed;right:max(14px,env(safe-area-inset-right));top:calc(max(12px,env(safe-area-inset-top)) + 58px);z-index:60;min-height:44px;padding:0 16px;border-radius:22px;border:1px solid rgba(255,255,255,.35);background:rgba(8,12,22,.72);color:#fff;font:13px/1 inherit;letter-spacing:.06em;cursor:pointer;border-radius:4px;', when: () => stage.mode === 'select' });

window.__fp = {
  stage,
  hero: () => stage.hero,
  debug: {
    state: s => stage.hero.go(s),
    hit: (kind = 'hit') => stage.hero.strike(0, stage.hero.x - stage.hero.face * 10, stage, kind),
    gallery: i => { stage.mode = 'gallery'; stage.reel = i ?? 0; stage.t = 0; },
    free: () => { stage.mode = 'free'; },
    reel: REEL,
  },
};
