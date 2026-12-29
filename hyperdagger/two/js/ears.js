// two/ears.js — what is near you, and on which side, before you see it.
// Every kind has one voice of its own that never stops while it lives; the nearest of its
// kind carries it. All synthesised, on top of the kit the first game already has.
const VOICE = {
  skull: { wave: null, noise: [1700, 5], lfo: 11, depth: 1, peak: .20, near: 4.5 },          // teeth
  skull2: { wave: null, noise: [2300, 6], lfo: 8.3, depth: 1, peak: .14, near: 4.5 },
  spider: { wave: null, noise: [4200, 9], lfo: 19, depth: 1, peak: .30, near: 6 },            // needles on stone
  squid: { wave: ['sawtooth', 82.4, 123.8], noise: null, lfo: .7, depth: .5, peak: .16, near: 8, tone: 560 },   // a choir with its mouth shut
  brute: { wave: ['sawtooth', 41, 43.5], noise: [140, 1], lfo: 5.5, depth: .7, peak: .34, near: 7, tone: 210 },
  dread: { wave: ['triangle', 98, 104.5], noise: [520, 7], lfo: 3.1, depth: .7, peak: .30, near: 7, tone: 900, of: 'sea road' },   // a cracked bell
  wave: { wave: ['sawtooth', 31, 46.6], noise: [310, .6], lfo: .8, depth: .3, peak: .62, near: 10, tone: 170, of: 'sea' },
  surf: { wave: null, noise: [520, .5], lfo: .17, depth: .6, peak: .05, near: 1e4, of: 'sea' },
  hum: { wave: ['sawtooth', 55, 55.7], noise: null, lfo: 6, depth: .25, peak: .10, near: 1e4, tone: 230, of: 'road' },          // the pads of the truck under you
  rush: { wave: null, noise: [820, .4], lfo: .31, depth: .4, peak: .10, near: 1e4, of: 'road' },                                // the road going by
  dying: { wave: ['square', 392, 415], noise: null, lfo: 5.5, depth: 1, peak: .15, near: 9, tone: 1500, of: 'road' },          // pads that are about to stop
  scrape: { wave: null, noise: [2700, 1.6], lfo: 23, depth: .6, peak: .34, near: 9, of: 'road' },                              // steel dragged along the road
  gale: { wave: null, noise: [430, .8], lfo: .5, depth: .4, peak: .30, near: 1e4, of: 'road' },
  worm: { wave: ['sawtooth', 61, 92.6], noise: [950, 2], lfo: 13, depth: .85, peak: .30, near: 11, tone: 700 },   // a chain dragged over a rail
};

export class Ears {
  constructor(kit) { this.kit = kit; this.v = null; this.here = { x: 0, y: 0, z: 0 }; this.yaw = 0; }

  /** Only the voices of this season are made. `true` still means the sea. */
  start(where = 'ember') {
    const c = this.kit.ctx; if (!c || this.v) return; this.v = {}; this.bus = c.createGain(); this.bus.gain.value = 1; this.bus.connect(this.kit.master);
    for (const [k, V] of Object.entries(VOICE)) {
      if (!k.startsWith('skull') && !(V.of || 'ember').includes(where === true ? 'sea' : where || 'ember')) continue;
      const beat = c.createGain(), out = c.createGain(), soft = c.createBiquadFilter(), src = []; out.gain.value = 0; soft.type = 'lowpass'; soft.frequency.value = 5000; beat.gain.value = 1 - V.depth / 2;
      if (V.wave) { const tone = c.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = V.tone; tone.Q.value = 3; tone.connect(beat); for (const hz of V.wave.slice(1)) { const o = c.createOscillator(); o.type = V.wave[0]; o.frequency.value = hz; o.connect(tone); o.start(); src.push(o); } }
      if (V.noise) { const n = c.createBufferSource(), f = c.createBiquadFilter(); n.buffer = this.kit.noiseBuf; n.loop = true; f.type = 'bandpass'; f.frequency.value = V.noise[0]; f.Q.value = V.noise[1]; n.connect(f).connect(beat); n.start(Math.random() * .3); n.playbackRate.value = .9; src.push(n); }
      const l = c.createOscillator(), a = c.createGain(); l.type = V.depth > .8 ? 'square' : 'sine'; l.frequency.value = V.lfo; a.gain.value = V.depth / 2; l.connect(a).connect(beat.gain); l.start(); src.push(l);
      const pan = this._pan(); beat.connect(out).connect(soft); if (pan) soft.connect(pan).connect(this.bus); else soft.connect(this.bus); this.v[k] = { out, soft, pan, src };
    }
  }
  stop() { if (!this.v) return; const v = this.v, t = this.kit.ctx.currentTime, bus = this.bus; this.v = null; bus.gain.setTargetAtTime(0, t, .12); for (const k in v) for (const s of v[k].src) s.stop(t + .8); setTimeout(() => bus.disconnect(), 1000); }
  _pan() { const c = this.kit.ctx; return c.createStereoPanner ? c.createStereoPanner() : null; }

  /** Where a place is from your ears: side -1..1, front -1..1, distance. */
  bearing(p) { const x = p.x - this.here.x, y = p.y - this.here.y, z = p.z - this.here.z, L = Math.hypot(x, y, z) || .01, s = Math.sin(this.yaw), c = Math.cos(this.yaw); return { side: (x * c - z * s) / L, front: (-x * s - z * c) / L, L }; }

  update(sim, yaw) {
    this.here = sim.eye; this.yaw = yaw; if (!this.v) return; const t = this.kit.ctx.currentTime, d = b => Math.hypot(b.p.x - this.here.x, b.p.y - this.here.y, b.p.z - this.here.z), nearest = a => a.reduce((m, b) => (!m || d(b) < d(m) ? b : m), null);
    const skulls = sim.skulls.filter(s => s.stun <= 0).sort((a, b) => d(a) - d(b)), who = { skull: skulls[0], skull2: skulls[1], spider: nearest(sim.spiders), squid: nearest(sim.bigs.filter(b => b.kind === 'squid')), brute: nearest([...sim.bigs.filter(b => b.kind === 'brute'), ...(sim.giant ? [sim.giant] : [])]), worm: nearest(sim.worms.flatMap(w => w.links)), dread: nearest(sim.skulls.filter(s => s.kind === 'dread')), ...(sim.sea ? { wave: this._front(sim.sea), surf: { p: { x: this.here.x, y: 0, z: this.here.z - 1 } } } : {}), ...(sim.road ? this._convoy(sim.road, nearest) : {}) };
    for (const k in this.v) {
      const n = this.v[k], b = who[k], V = VOICE[k]; if (!b || sim.over) { n.out.gain.setTargetAtTime(0, t, .08); continue; }
      const q = this.bearing(b.p), loud = V.peak / (1 + (q.L / V.near) ** 2) * (1 + (b.flare || b.w?.gape || 0) * .9); n.out.gain.setTargetAtTime(loud, t, .05); n.soft.frequency.setTargetAtTime(q.front > 0 ? 5200 : 1100 + 3000 * (1 + q.front), t, .05); n.pan?.pan.setTargetAtTime(q.side * .92, t, .04);
    }
  }
  /** The truck you ride hums under you; the one that is dying, and the wreck, sound from where they are. */
  _convoy(r, nearest) { const e = this.here, by = (x, y, z, flare = 0) => ({ p: { x: e.x + x, y: e.y + y, z: e.z + z }, flare }), g = r.gust && r.gust.t > 0 ? Math.sin(Math.min(1, r.gust.t / r.gust.long) * Math.PI) : 0; return { hum: r.on && by(0, -1, -.4, r.on.heat), rush: by(0, -.2, -1, r.on ? -.3 : .8), dying: nearest(r.trucks.filter(b => b.fail && !b.wreck && !b.gone)), scrape: nearest(r.trucks.filter(b => b.wreck && !b.gone)), gale: g > .02 && by(0, 0, -1, g * 1.6 - .8) }; }
  /** The nearest water of the nearest wave: it comes at you as a wall of noise, from its own side. */
  _front(sea) { const e = this.here; let best = null, m = 60; for (const c of sea.crests) { const a = e.x * c.d.x + e.z * c.d.z - c.front; if (Math.abs(a) < m) { m = Math.abs(a); best = { p: { x: e.x - c.d.x * a, y: e.y, z: e.z - c.d.z * a }, flare: c.kind === 'great' ? 1 : c.kind === 'wall' ? .5 : -.4 }; } } return best; }
  /** Play one of the kit's sounds from a place in the world. */
  at(p, play, reach = 14) {
    const kit = this.kit, c = kit.ctx; if (!c) return; if (!p) { play(); return; } const q = this.bearing(p), g = c.createGain(), f = c.createBiquadFilter(), pan = this._pan(), was = kit.master; g.gain.value = 1 / (1 + (q.L / reach) ** 2); f.type = 'lowpass'; f.frequency.value = q.front > -.1 ? 9000 : 1700; f.connect(g); if (pan) { pan.pan.value = q.side * .85; g.connect(pan).connect(was); } else g.connect(was);
    kit.master = f; try { play(); } finally { kit.master = was; } setTimeout(() => (pan || g).disconnect(), 2600);
  }
}
