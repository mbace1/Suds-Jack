// The sun test — PLAN.md step 1b, behind ?sun=1. v12's world, one new rule.
//
// Your lead over nightfall is a distance, and the sun's height IS that
// distance. Ride west faster than the planet turns and it climbs; slower and
// it sinks. There is no clock on the screen.
//   light   warms the hull, and heats the turbine as it always did
//   shade   cools the turbine (a boost there is nearly free) and frosts the hull
//   night   the frost front goes over you; about five seconds to get out of it
//
// The sun stands dead ahead, so every shadow in the world runs straight down
// the z axis and ONE sweep over a grid of heights finds them all: walking away
// from the sun, the shadow's ceiling is the higher of this ground and the last
// ceiling, less the sun's slope. The ground is painted from that grid and the
// sled asks the same grid, so what looks like shade is shade.
import * as THREE from 'three';
import { PAL, SUN_DIR } from './palette.js?v=11';

export const TUNE = {
  perDeg: 105,             // metres of lead to a degree (a planet 6 km in radius)
  start: 10, max: 14,      // degrees
  night: 34, nightLeg: 2,  // m/s the terminator moves, and how much faster each leg
  pit: 4,                  // degrees the sun drops while you are in the hub
  shadeCool: 0.42,         // turbine heat lost a second in shade, on top of its own
  shadeIce: 0.09, shadeCap: 0.8, thaw: 0.34, nightIce: 0.2,
  iceDrag: 0.22,           // power an iced sled loses
  hubEvery: 8,             // gates to a hub; the first is gate index 7, out on the flats
};
const CELL = 5, C = 192, R = 256, BACK = 40;   // the grid: 960 m across, 1080 ahead, 200 behind
const mod = (a, n) => ((a % n) + n) % n;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** Before anything is built from it: the sun stands due west, dead ahead. */
export function faceWest() { aim(TUNE.start); }
function aim(deg) { const a = deg * Math.PI / 180; SUN_DIR[0] = 0; SUN_DIR[1] = -Math.sin(a); SUN_DIR[2] = Math.cos(a); }

// the light at 14, 5, 2, 0 and -3 degrees: what the sky and air are multiplied by, and the sun's own colour
const CURVE = [
  [-3, [0.10, 0.12, 0.30], [0.4, 0.2, 0.2], 0.0, [0.30, 0.42, 0.85], 0.42],
  [0, [0.42, 0.28, 0.46], [1.0, 0.34, 0.20], 0.7, [0.46, 0.44, 0.86], 0.55],
  [2, [0.80, 0.46, 0.48], [1.0, 0.45, 0.24], 1.7, [0.58, 0.44, 0.76], 0.72],
  [5, [1.0, 0.76, 0.70], [1.0, 0.70, 0.42], 2.3, [0.58, 0.45, 0.78], 0.85],
  [10, [1, 1, 1], [1.0, 0.90, 0.76], 2.4, [0.54, 0.42, 0.75], 0.95],
];

const SHADE_GLSL = `
uniform highp sampler2D tShade;
uniform vec4 uShade;                         // the window's first cell, cell size, on
uniform float uFrost, uGain;
varying vec3 vSunP;
float sunLit(vec3 p) {
  if (uShade.w < 0.5) return 1.0;
  vec2 g = p.xz / uShade.z - 0.5, w = floor(g), f = g - w;
  vec2 rel = w - uShade.xy;
  if (rel.x < 1.0 || rel.y < 1.0 || rel.x > ${C - 3}.0 || rel.y > ${R - 3}.0) return 1.0;
  ivec2 n = ivec2(${C}, ${R}), a = ivec2(mod(w, vec2(n))), b = ivec2(mod(w + 1.0, vec2(n)));
  float s = mix(mix(texelFetch(tShade, a, 0).r, texelFetch(tShade, ivec2(b.x, a.y), 0).r, f.x),
                mix(texelFetch(tShade, ivec2(a.x, b.y), 0).r, texelFetch(tShade, b, 0).r, f.x), f.y);
  float edge = smoothstep(1.0, 14.0, min(rel.x, ${C}.0 - rel.x));
  return 1.0 - smoothstep(0.5, 2.0, s - p.y) * edge;
}
float frostAt(vec3 p) {
  float n = sin(p.x * 0.11) * 5.0 + sin(p.x * 0.043 + p.z * 0.03) * 9.0 + sin(p.x * 0.7 + p.z * 0.5) * 1.2;
  return smoothstep(0.0, 14.0, p.z - uFrost + n);
}`;

export class SunRun {
  /** @param {object} g  what main.js owns: scene, terrain, sky, key, fill, hemi, shipLight, renderer, FOG, state, hud, route, toast, audio */
  constructor(g) {
    this.g = g;
    this.H = new Float32Array(C * R); this.S = new Float32Array(C * R);
    this.c0 = this.r0 = null; this.tall = new Map();
    this.tex = new THREE.DataTexture(this.S, C, R, THREE.RedFormat, THREE.FloatType);
    this.u = { tShade: { value: this.tex }, uShade: { value: new THREE.Vector4(0, 0, CELL, 0) }, uFrost: { value: 1e6 }, uGain: { value: 1 } };
    this._paint(g.terrain.mat, 'ground'); this._paint(g.terrain.kit.mat.baked, 'props');
    this.sunMat = g.sky.group.children.find(m => m.material?.blending === THREE.AdditiveBlending).material;
    this.sun0 = this.sunMat.color.clone();
    this.dome = g.sky.group.children[0].material; this.range = g.sky.group.children[1].material;
    this.fog0 = new THREE.Color(PAL.fog); this.tint = new THREE.Color();
    this.lead = TUNE.start * TUNE.perDeg; this.leg = 0; this.ice = 0; this.lit = 1; this.t = 0;
    this.best = 0; try { this.best = Number(localStorage.getItem('powderSunBest')) || 0; } catch { /* private window */ }
    this.ui = document.createElement('div');
    this.ui.id = 'ice'; this.ui.setAttribute('aria-hidden', 'true');
    const css = document.createElement('style');
    css.textContent = `#ice { position: fixed; inset: 0; z-index: 4; pointer-events: none; opacity: 0;
      background: radial-gradient(ellipse at 50% 52%, transparent 34%, rgba(190,222,255,.42) 72%, rgba(226,242,255,.94) 100%); }
      .sun #time, .sun #race > .lbl { display: none; } .sun #race .row > div:nth-child(2) { display: none; }
      #hubd { font-size: 24px; font-weight: bold; }
      #say { position: fixed; left: 50%; top: 27%; transform: translateX(-50%); z-index: 11; pointer-events: none; text-align: center;
        font: bold 17px/1.35 'Courier New', monospace; color: #fff4e2; text-shadow: 0 1px 8px #1d1726, 0 0 2px #1d1726; width: max-content; max-width: min(88vw, 520px);
        padding: 8px 14px; background: rgba(29,23,38,.62); border-radius: 3px; }
      #say:empty { display: none; }
      #msg p { font-size: 15px; font-weight: normal; line-height: 1.5; margin: 8px 0; }`;
    document.head.append(css); document.body.append(this.ui);
    this.say = document.createElement('div'); this.say.id = 'say'; document.body.append(this.say);
    document.getElementById('cluster').classList.add('sun');
    const d = document.createElement('div'); d.innerHTML = '<div class="lbl">NEXT HUB</div><div id="hubd">0 m</div>';
    document.getElementById('race').prepend(d); this.hubd = d.lastChild;
    this._hub();
    this.light();
  }

  get deg() { return this.lead / TUNE.perDeg; }
  get frostZ() { return (this.p ? this.p.pos.z : 0) + this.lead; }

  // ------------------------------------------------------------- the picture
  _paint(mat, id) {
    const prev = mat.onBeforeCompile, key = mat.customProgramCacheKey?.() || '';
    mat.onBeforeCompile = (sh, r) => {
      prev?.call(mat, sh, r);
      Object.assign(sh.uniforms, this.u);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSunP;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvSunP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + SHADE_GLSL)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{
  float lit = sunLit(vSunP);
  reflectedLight.directDiffuse *= mix(vec3(0.20, 0.23, 0.36), vec3(${id === 'ground' ? 'uGain' : '1.0'}), lit);
  reflectedLight.indirectDiffuse *= mix(vec3(0.82, 0.88, 1.05), vec3(1.0), lit);
  float fr = frostAt(vSunP);
  vec3 all = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
  float l = dot(all, vec3(0.3, 0.5, 0.2));
  reflectedLight.directDiffuse = mix(reflectedLight.directDiffuse, vec3(0.50, 0.74, 1.05) * (l * 0.8 + 0.10), fr);
  reflectedLight.indirectDiffuse *= 1.0 - fr;
  reflectedLight.directDiffuse += vec3(0.5, 0.85, 1.2) * fr * (1.0 - fr) * 1.6;      // the front itself, bright
}`);
    };
    mat.customProgramCacheKey = () => key + '|sun-' + id;
    mat.needsUpdate = true;
  }

  /** Everything the sun's height decides about how the world is lit. */
  light() {
    const e = clamp(this.deg, -3, TUNE.max), g = this.g;
    let i = 0; while (i < CURVE.length - 2 && e > CURVE[i + 1][0]) i++;
    const A = CURVE[i], B = CURVE[i + 1], k = clamp((e - A[0]) / (B[0] - A[0]), 0, 1);
    const mixc = (c, j) => c.setRGB(...A[j].map((v, n) => v + (B[j][n] - v) * k));
    aim(Math.max(e, -2.5));
    g.sky.toSun.set(-SUN_DIR[0], -SUN_DIR[1], -SUN_DIR[2]);
    mixc(this.tint, 1);
    this.dome.color.copy(this.tint); this.range.color.copy(this.tint);
    g.scene.fog.color.copy(this.fog0).multiply(this.tint);
    mixc(g.key.color, 2); g.key.intensity = (A[3] + (B[3] - A[3]) * k);
    mixc(g.hemi.color, 4); g.hemi.intensity = A[5] + (B[5] - A[5]) * k;
    // flat ground takes less light the lower the sun is, and lit has to stay
    // plainly brighter than shade: that is the thing you steer by
    this.u.uGain.value = clamp(0.34 / Math.max(Math.sin(e * Math.PI / 180), 0.05), 1.4, 4.6) * ss(-0.6, 1.2, e);
    g.fill.intensity = 1.05 * (0.35 + 0.65 * ss(0, 6, e));
    g.shipLight.intensity = 1.25 * (0.35 + 0.65 * ss(-1, 5, e)) * (0.55 + 0.45 * this.lit);
    g.shipLight.color.copy(g.key.color).lerp(_white, 0.45);
    // it swells and reddens as it goes down, the way a sun does
    this.sunMat.color.copy(this.sun0).multiply(_c.copy(g.key.color)).multiplyScalar(e > -1 ? 1 : 0);
  }

  // ---------------------------------------------------------------- the shade
  _height(c, r) {
    const x = (c + 0.5) * CELL, z = (r + 0.5) * CELL;
    return this.g.terrain.height(x, z);
  }
  _follow(x, z) {
    const c0 = Math.round(x / CELL) - C / 2, r0 = Math.round(z / CELL) + BACK - R;
    const all = this.c0 === null || Math.abs(c0 - this.c0) >= C || Math.abs(r0 - this.r0) >= R;
    const oc = this.c0, or = this.r0; this.c0 = c0; this.r0 = r0;
    const fill = (c, r) => { this.H[mod(r, R) * C + mod(c, C)] = this._height(c, r); };
    if (all) { for (let r = r0; r < r0 + R; r++) for (let c = c0; c < c0 + C; c++) fill(c, r); return; }
    for (let r = r0; r < r0 + R; r++) {
      const fresh = r < or || r >= or + R;
      if (fresh) { for (let c = c0; c < c0 + C; c++) fill(c, r); continue; }
      if (c0 > oc) for (let c = oc + C; c < c0 + C; c++) fill(c, r);
      if (c0 < oc) for (let c = c0; c < oc; c++) fill(c, r);
    }
  }
  /** What stands on a tile, as (cell, top) pairs: a monolith's shadow is as real as a dune's. */
  _tops(tile) {
    const m = new Map();
    for (const o of tile.props.children) {
      if (!o.isMesh || o.userData.spin !== undefined || o.material !== this.g.terrain.kit.mat.baked) continue;
      o.updateMatrixWorld(); const P = o.geometry.attributes.position, v = new THREE.Vector3(), q = [];
      for (let i = 0; i < P.count; i += 3) {
        q.length = 0; for (let k = 0; k < 3; k++) q.push(v.fromBufferAttribute(P, i + k).applyMatrix4(o.matrixWorld).clone());
        for (const [a, b, c] of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0.5, 0.5, 0], [0, 0.5, 0.5], [0.5, 0, 0.5], [0.34, 0.33, 0.33]]) {
          const x = q[0].x * a + q[1].x * b + q[2].x * c, y = q[0].y * a + q[1].y * b + q[2].y * c, z = q[0].z * a + q[1].z * b + q[2].z * c;
          const cc = Math.floor(x / CELL), rr = Math.floor(z / CELL), key = cc + ',' + rr, e = m.get(key);
          if (!e || e[2] < y) m.set(key, [cc, rr, y]);
        }
      }
    }
    return [...m.values()];
  }
  sweep(x, z) {
    this._follow(x, z);
    const H = this.H, S = this.S, drop = CELL * Math.tan(Math.max(this.deg, 0.15) * Math.PI / 180);
    S.set(H);
    const { c0, r0 } = this;
    for (const [k, t] of this.g.terrain.tiles) {
      let e = this.tall.get(k);
      if (!e || e.baked !== t.baked) this.tall.set(k, e = { baked: t.baked, tops: this._tops(t) });
      for (const [c, r, y] of e.tops) {
        if (c < c0 || c >= c0 + C || r < r0 || r >= r0 + R) continue;
        const i = mod(r, R) * C + mod(c, C); if (S[i] < y) S[i] = y;
      }
    }
    for (const k of this.tall.keys()) if (!this.g.terrain.tiles.has(k)) this.tall.delete(k);
    for (let r = r0 + 1; r < r0 + R; r++) {
      const a = mod(r - 1, R) * C, b = mod(r, R) * C;
      for (let c = 0; c < C; c++) { const s = S[a + c] - drop; if (s > S[b + c]) S[b + c] = s; }
    }
    this.tex.needsUpdate = true;
    this.u.uShade.value.set(c0, r0, CELL, 1);
  }
  /** Is this point in the sun? 0..1, from the grid the ground is painted with. */
  litAt(x, y, z) {
    if (this.lead <= 0) return 0;
    const gx = x / CELL - 0.5, gz = z / CELL - 0.5, c = Math.floor(gx), r = Math.floor(gz), f = gx - c, h = gz - r;
    if (this.c0 === null || c < this.c0 + 1 || r < this.r0 + 1 || c > this.c0 + C - 3 || r > this.r0 + R - 3) return 1;
    const at = (i, j) => this.S[mod(j, R) * C + mod(i, C)];
    const s = (at(c, r) * (1 - f) + at(c + 1, r) * f) * (1 - h) + (at(c, r + 1) * (1 - f) + at(c + 1, r + 1) * f) * h;
    return 1 - ss(0.5, 2, s - y);
  }

  // ------------------------------------------------------------------ the hub
  hubIndex(leg) { return TUNE.hubEvery * (leg + 1) - 1; }
  _hub() {
    const G = this.hubG = new THREE.Group(), hull = new THREE.MeshLambertMaterial({ color: PAL.hull }), dark = new THREE.MeshLambertMaterial({ color: PAL.rockDark });
    const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(PAL.hot).multiplyScalar(2.2) });
    const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; G.add(m); return m; };
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2 + Math.PI / 8, x = Math.cos(a) * 62, z = Math.sin(a) * 62;
      add(new THREE.CylinderGeometry(1.8, 4.2, 46, 6), i % 2 ? hull : dark, x, 20, z);
      add(new THREE.SphereGeometry(3, 10, 8), glow, x, 45, z);
    }
    add(new THREE.CylinderGeometry(3, 9, 120, 8), dark, 0, 58, -92);
    add(new THREE.SphereGeometry(7, 14, 10), glow, 0, 122, -92);
    // seen from kilometres away: the one thing in the world the air does not hide
    const beam = this.beam = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 900, 10, 1, true), new THREE.MeshBasicMaterial({
      color: new THREE.Color(2.2, 0.62, 0.12), transparent: true, opacity: 0.85, fog: false, depthWrite: false, side: THREE.DoubleSide }));
    beam.position.set(0, 540, -92); beam.layers.set(2); G.add(beam);
    this.g.scene.add(G);
  }
  _placeHub() {
    const h = this.hub = this.g.route.at(this.hubIndex(this.leg), {});
    this.hubG.position.set(h.x, h.y - 3, h.z);
  }

  // ---------------------------------------------------------------- the rules
  start(player, field) {
    this.p = player; this.field = field;
    if (this.arrived) { this.arrived = false; this.leg++; this.lead = Math.max(1.5, this.deg - TUNE.pit) * TUNE.perDeg; }
    else { this.leg = 0; this.lead = TUNE.start * TUNE.perDeg; this.total = 0; }
    this.ice = 0; this.lit = 1; this.t = 0; this.tick = 0; this.low = false; this.dark = 0; this.stats = { shade: 0, night: 0 };
    this._placeHub(); this.c0 = null; this.sweep(player.pos.x, player.pos.z); this.light();
    document.getElementById('gate').textContent = '0';
    this._say(this.leg ? `Leg ${this.leg + 1}. The night is faster now.` : 'Chase the sun. The orange beam is the hub.', 4);
  }
  /** Leg two starts where leg one ended, so the caller can put the sled there. */
  get from() { return this.arrived ? this.hub : null; }
  _say(t, s) { this.say.textContent = t; this.sayT = s; }

  step(dt) {
    const p = this.p; this.t += dt; this.total += dt;
    const night = TUNE.night + TUNE.nightLeg * this.leg;
    this.lead = Math.min(TUNE.max * TUNE.perDeg, this.lead + (-p.vel.z - night) * dt);
    if (this.tick++ % 6 === 0) this.sweep(p.pos.x, p.pos.z);
    const lit = this.litAt(p.pos.x, p.pos.y + 0.6, p.pos.z);
    this.lit += (lit - this.lit) * Math.min(1, 8 * dt);
    // ---- cold and warm
    if (this.lead <= 0) {
      this.ice += TUNE.nightIce * dt; this.stats.night += dt;
      if (!this.dark) { this.dark = 1; this._say('NIGHT. Get back to the light.', 4); this.g.audio.overheat(); }
    } else {
      this.dark = 0;
      if (this.lit < 0.5) {
        this.stats.shade += dt;
        if (this.ice < TUNE.shadeCap) this.ice = Math.min(TUNE.shadeCap, this.ice + TUNE.shadeIce * dt);
        if (!this.told) { this.told = true; this._say('Shade. The turbine cools, so boost. The hull frosts, so be quick.', 5); }
      } else this.ice -= TUNE.thaw * this.lit * dt;
    }
    this.ice = clamp(this.ice, 0, 1);
    if (this.lit < 0.5) p.heat = Math.max(0, p.heat - TUNE.shadeCool * dt);
    p.power = p.basePower * (1 - TUNE.iceDrag * ss(0.35, 1, this.ice));
    if (!this.low && this.deg < 3) { this.low = true; this._say('The sun is going down. Faster.', 3); }
    if (this.deg > 4.5) this.low = false;
    // ---- the grid freezes too
    for (let i = 1; i < this.field.length; i++) if (this.field[i].pos.z > this.frostZ) this.field[i].power = 0;
    this.light();
    this.u.uFrost.value = this.frostZ;
    this.ui.style.opacity = (ss(0.08, 1, this.ice) * 0.95).toFixed(3);
    if (this.sayT > 0 && (this.sayT -= dt) <= 0) this.say.textContent = '';
    const dx = this.hub.x - p.pos.x, dz = this.hub.z - p.pos.z, d = Math.hypot(dx, dz);
    this.hubd.textContent = d > 1000 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m';
    this.beam.material.opacity = 0.85 * ss(60, 400, d);
    // a hub is wide: pass within its ring, or level with it at the posts
    if (d < 70 || (dz > -8 && Math.abs(dx) < 130 && dz < 60)) return this._arrive();
    if (this.ice >= 1) return 'THE NIGHT CAUGHT YOU';
    if (p.damage >= 1) return 'HULL FAILURE';
    // past the hub and gone: it is behind you, so it is over the day line soon
    if (dz > 420) return 'YOU MISSED THE HUB';
    return null;
  }
  _arrive() {
    this.arrived = true;
    if (this.leg + 1 > this.best) { this.best = this.leg + 1; try { localStorage.setItem('powderSunBest', String(this.best)); } catch { /* fine */ } }
    return 'HUB REACHED';
  }

  card(reason) {
    this.say.textContent = '';
    const m = Math.floor(this.total / 60), s = Math.floor(this.total % 60), time = `${m}:${String(s).padStart(2, '0')}`;
    const hubs = this.leg + (this.arrived ? 1 : 0);
    const line = this.arrived
      ? `The sun is ${this.deg.toFixed(0)}° up. The pit costs you ${TUNE.pit}°, and the next night is faster. Your hull is repaired.`
      : { 'THE NIGHT CAUGHT YOU': 'The ground froze under you. Speed west lifts the sun, and shade recharges boost.',
        'HULL FAILURE': 'Hitting walls broke the hull. Follow the gates to the breaches.', 'YOU MISSED THE HUB': 'It is under the orange beam. Ride into the ring.' }[reason];
    return `<b>${reason}</b><p>${line}</p><p>Hubs ${hubs}. Best ${this.best}. Time ${time}. In shade ${this.stats.shade.toFixed(0)} s.</p>` +
      `<p><strong>${this.arrived ? 'Tap or press Enter for the next leg' : 'Tap or press Enter to go again'}</strong></p>`;
  }
  static menu(chassis, logo) {
    return `${logo}<p><strong>Sun test.</strong> The sun is your clock. Ride west fast and it climbs. Slow down and it sets, and the ground freezes behind you.</p>` +
      '<p>Shade cools the turbine, so boost there. It also frosts the hull, so do not stay.</p>' +
      '<p>Reach the hub under the orange beam. Then see how many hubs you can string together.</p>' +
      '<p>Left thumb steers and gives power. Right thumb pulled down is boost.<br>Keys: WASD and Space. C camera, F swaps the sled.</p>' +
      `<p>Sled: ${chassis === 'front' ? 'nose rockets' : 'aft rockets'}</p><p><strong>Tap or press Enter to start</strong></p>`;
  }
}
const _white = new THREE.Color(1, 1, 1), _c = new THREE.Color();
