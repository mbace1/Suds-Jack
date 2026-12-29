// One leg of the track round the planet: a hub, 3.2 km, the next hub. The race
// has been going for hundreds of years, so there are wrecks on it, and when you
// lose a sled it stays where it stopped. A wreck ages:
//   0  fresh      it lies on the sand, in the way
//   1  a ramp     the wind has banked sand against it: ride up it and jump
//   2  a dune     only the tail stands out
// The bank is not a model. It is put into the live sand (live.js), so it is cut,
// packed and slides like the rest of the ground.
import * as THREE from 'three';
import { base, canyon, PERIOD } from './field.js?v=4';
import { Ship, ORDER } from './ship.js?v=3';
import { gate } from './parts.js?v=3';

const ss = (a, b, x) => { const t = x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a); return t * t * (3 - 2 * t); };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/** Every part gives something and takes something. None adds a button. */
export const PARTS = {
  cold: { name: 'COLD LOOP', gives: 'Powder cools you twice as fast.', costs: 'The packed line runs hotter.', cool: 2, line: 1.7 },
  hot: { name: 'HOT TURBINE', gives: 'Full power almost at once.', costs: 'Boost heats you faster.', boost: 0.35, feel: F => { F.spoolUp *= 0.35; } },
  wide: { name: 'WIDE RUNNERS', gives: 'Rides high and easy in deep powder.', costs: 'Less bite in a turn.', feel: F => { F.plow *= 0.5; F.wallow *= 0.5; F.planeFull *= 0.8; F.edge *= 0.85; } },
  skate: { name: 'GROOVE SKATES', gives: 'Much faster on the packed line.', costs: 'Slower in fresh powder.', packed: 1.16, fresh: 0.94 },
};

/** Sand against a wreck. f metres past it along the track, s to the side: height. */
const PILE = [
  (f, s) => 0.6 * (1 - ss(1.4, 4.2, Math.abs(s))) * (1 - ss(2.5, 7, Math.abs(f))),
  // it steepens all the way to the lip, so the lip throws you
  (f, s) => 3.4 * (f < 0 ? Math.pow(clamp(1 + f / 20, 0, 1), 1.6) : clamp(1 - f / 3.6, 0, 1)) * (1 - ss(2.6, 7, Math.abs(s))),
  (f, s) => 2.3 * ss(-19, -2, f) * (1 - ss(0, 11, f)) * (1 - ss(2, 10.5, Math.abs(s))),
];
const LIE = [            // how the hull lies: metres past the mark, to the side, up, pitch, roll
  { f: 0, s: 0, y: 0.55, pitch: -0.05, roll: 0.42 },
  { f: 4.2, s: 0.6, y: 1.05, pitch: -0.16, roll: 0.24 },
  { f: 1.5, s: 2.6, y: 1.55, pitch: -0.62, roll: 0.35 },
];
const BALLS = [          // what you can hit: along the hull, radius
  [[-3, 0.8], [-0.6, 1.1], [2.2, 1.4]], [[-3, 0.5]], [[3, 1.0]],
];

export class Leg {
  constructor(scene, length) {
    this.scene = scene; this.length = length; this.list = []; this.ships = new Map(); this.tex = null;
    this.g = new THREE.Group(); scene.add(this.g); this._bays();
  }
  /** Who lies on the leg out of this hub. mine: the sleds you lost, newest first. */
  set(hub, mine) {
    for (const w of this.list) w.ship.dispose();
    let s = hub * 7919 + 13; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; rnd();
    const own = mine.filter(w => w.hub === hub).map(w => ({ ...w, mine: true, stage: clamp(w.age - 1, 0, 2) }));
    // somewhere on the second, third and fourth stretch, where there is room to go round
    const spots = [[1, 60, 8], [2, 170, 0.5], [3, 60, 0]], old = [['', 'a few hours old'], ['', 'nine years old'], ['', 'older than the hub']];
    const theirs = spots.map(([k, z, off], i) => ({ z: canyon.clearing(-k * PERIOD + z + (rnd() - 0.5) * 160), off, stage: i, kind: ORDER[(hub + i) % 3], num: 2 + Math.floor(rnd() * 96), age: old[i][1], scheme: 1 + Math.floor(rnd() * 5) }))
      .filter(w => own.every(o => Math.abs(o.z - w.z) > 30));
    this.list = [...theirs, ...own].map(w => {
      const m = canyon.midX(w.z), W = canyon.halfW(w.z), x = clamp(w.mine ? w.x : canyon.lineX(w.z) + w.off, m - W + 5, m + W - 5), yaw = Math.atan2(canyon.midX(w.z - 6) - canyon.midX(w.z + 6), 12);
      const L = LIE[w.stage], sy = Math.sin(yaw), cy = Math.cos(yaw), ship = new Ship(w.kind, w.num, w.mine ? 0 : w.scheme, 0.42, 512), at = (f, d) => [x + sy * f + cy * d, w.z - cy * f + sy * d];
      const [hx, hz] = at(L.f, L.s), y = base(hx, hz) + L.y; if (ship.blades) ship.blades.visible = ship.arms.visible = false;
      ship.fire.visible = false; ship.glass.visible = !w.stage; ship.U.uHot.value = 0; ship.U.uDust.value = [0.95, 1.05, 1.1][w.stage]; ship.U.uWear.value = [0.16, 0.30, 0.42][w.stage];
      ship.g.rotation.order = 'YXZ'; ship.g.rotation.set(L.pitch, -(yaw + (w.stage ? 0 : 0.5)), -L.roll); ship.g.position.set(hx, y, hz); this.scene.add(ship.g); ship.g.updateMatrixWorld(true); if (this.tex) ship.env(this.tex, 1);
      const balls = BALLS[w.stage].map(([z, r]) => { const p = new THREE.Vector3(0, 0, z).applyMatrix4(ship.g.matrixWorld); return { x: p.x, y: p.y, z: p.z, r }; });
      return { ...w, x, yaw, sy, cy, ship, balls, off: x - canyon.lineX(w.z), laid: false, said: false };
    });
  }
  /** The sand is new (a new race, another quality): every bank has to be laid again. */
  forget() { for (const w of this.list) { w.laid = false; w.said = false; } }
  env(tex) { this.tex = tex; for (const w of this.list) w.ship.env(tex, 1); }
  /** The sand remembers one stretch at a time, so a bank goes in as you come near. */
  lay(live, z) {
    for (const w of this.list) {
      const gap = z - w.z; if (w.laid || gap > 470 || gap < -60) continue;
      w.laid = true; live.pile(w.x, w.z, 21, (dx, dz) => PILE[w.stage](dx * w.sy - dz * w.cy, dx * w.cy + dz * w.sy));
    }
  }
  /** A sled against a wreck: it does not move, you do. */
  collide(v, hit) {
    for (const w of this.list) {
      if (Math.abs(w.z - v.pos.z) > 11 || Math.abs(w.x - v.pos.x) > 11) continue;
      for (const b of w.balls) for (const o of [-2.6, 1.4]) {
        const x = v.pos.x - Math.sin(v.yaw) * o, z = v.pos.z + Math.cos(v.yaw) * o; let dx = x - b.x, dz = z - b.z; const d = Math.hypot(dx, dz), R = b.r + 1.0;
        if (d >= R || d < 1e-3 || Math.abs(v.pos.y - b.y) > b.r + 0.55) continue;
        dx /= d; dz /= d; v.pos.x += dx * (R - d) * 0.6; v.pos.z += dz * (R - d) * 0.6; const vn = v.vel.x * dx + v.vel.z * dz;
        if (vn < 0) { v.vel.x -= dx * vn * 1.15; v.vel.z -= dz * vn * 1.15; hit(v, -vn); }
      }
    }
  }
  /** How far off the line a driver should go to clear what is ahead, or null. */
  clear(z) { for (const w of this.list) { const gap = z - w.z; if (gap > -4 && gap < 95 && Math.abs(w.off) < 9) return w.pass ??= this._pass(w); } return null; }
  /** Round it on the side with room: the tightest spot on the way past, either way. */
  _pass(w) {
    const tight = o => { let c = 99; for (let d = 40; d >= -24; d -= 8) { const z = w.z + d, k = 1 - Math.abs(d) / 60; c = Math.min(c, canyon.rock(canyon.lineX(z) + (w.off + o) * k, 1.6, z)); } return c; };
    const best = [9, -9].map(o => [o, tight(o) - Math.abs(w.off + o) * 0.15]).sort((a, b) => b[1] - a[1])[0]; return w.off + best[0];
  }
  /** Yours within reach? */
  near(p) { return this.list.find(w => Math.abs(p.z - w.z) < 8 && Math.abs(p.x - w.x) < 8); }
  /** One you have not been told about, coming up. */
  ahead(z) { const w = this.list.find(w => !w.said && z - w.z < 130 && z - w.z > 20); if (w) w.said = true; return w; }
  update(z, sun) { for (const w of this.list) { const g = z - w.z, on = g < 430 && g > -70; w.ship.g.visible = on; if (on) w.ship.gmat.userData.u.uSunC.value.copy(sun); } }

  // ------------------------------------------------------- the hub's bays
  _bays() {
    this.bays = new THREE.Group(); this.bays.visible = false; this.g.add(this.bays); this.offer = [];
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide };
    this.signs = [-1, 0, 1].map(i => {
      const c = document.createElement('canvas'); c.width = 1024; c.height = 400; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const col = i ? new THREE.Color(0.7, 2.6, 2.4) : new THREE.Color(3.0, 1.5, 0.5), s = new THREE.Mesh(new THREE.PlaneGeometry(13, 5.1), new THREE.MeshBasicMaterial({ ...add, map: t, color: col })); s.position.set(i * 14.6, 11.2, 0.3);
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(13, 8.4), new THREE.ShaderMaterial({ ...add, uniforms: { uC: { value: col }, uT: { value: 0 } }, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `varying vec2 vU; uniform vec3 uC; uniform float uT; void main() { vec2 e = min(vU, 1.0 - vU) * vec2(13.0, 8.4); float f = exp(-min(e.x, e.y) * 3.2), s = 0.5 + 0.5 * sin(vU.y * 60.0 - uT * 6.0); gl_FragColor = vec4(uC * (0.9 * f + 0.05 * s * s), 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` })); sheet.position.set(i * 14.6, 4.2, 0);
      this.bays.add(s, sheet); return { c, t, sheet };
    });
  }
  /** What this hub has: the middle fixes the hull, and either side holds a part you do not carry. */
  stock(hub, have) {
    let s = hub * 104729 + 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; rnd();
    const left = Object.keys(PARTS).filter(k => !have.includes(k)), pick = () => left.length ? left.splice(Math.floor(rnd() * left.length), 1)[0] : 'fix';
    this.offer = [pick(), 'fix', pick()];
    this.signs.forEach(({ c, t }, i) => {
      const g = c.getContext('2d'), P = PARTS[this.offer[i]]; g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 400); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 128px system-ui, sans-serif';
      const words = P ? P.name.split(' ') : ['FIX HULL']; words.forEach((w, n) => g.fillText(w, 512, 200 + (n - (words.length - 1) / 2) * 136, 980)); t.needsUpdate = true;
    });
  }
  /** Which one did you ride into? */
  bay(x, z) { const G = gate(this.length / PERIOD), u = (x - G.x) * Math.cos(G.yaw); return this.offer[u < -7.3 ? 0 : u > 7.3 ? 2 : 1]; }
  showBays(on, dt) { this.bays.visible = on; if (on) { const G = gate(this.length / PERIOD); this.bays.position.set(G.x, 1.2, G.z); this.bays.rotation.y = -G.yaw; for (const s of this.signs) s.sheet.material.uniforms.uT.value += dt; } }
}

// ------------------------------------------------- the sleds you have lost
const KEY = 'powder2-wrecks';
export const lost = {
  read() { try { const a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a.filter(w => ORDER.includes(w.kind) && [w.z, w.x, w.hub, w.num, w.age].every(Number.isFinite)) : []; } catch { return []; } },
  write(a) { try { localStorage.setItem(KEY, JSON.stringify(a.slice(0, 4))); } catch { /* no memory: nothing stays */ } },
  /** Another racer sets out: every wreck is that much older. */
  age() { const a = this.read(); for (const w of a) w.age++; this.write(a); return a; },
};
