// The sand lab's sums, no pictures. Prints numbers and PASS / FAIL.
//   LINE    the driver holds the line through the set pieces, unhurt
//   LEDGER  sand is neither made nor lost by a groove, a crater or a slide
//   AGREE   the sand the pads ride on is the sand that is drawn
//   SAME    base() in GLSL is base() in JavaScript
import { open } from './_browser.mjs';
const { page: p, base, errors, close } = await open({ width: 320, height: 200, settle: 10 });
await p.goto(`${base}/powder/sandlab.html?px=0.5&q=${process.argv[2] || 'low'}`, { waitUntil: 'load' });
await p.waitForFunction(() => window.__ready, null, { timeout: 25000 });
await p.evaluate(() => { __lab.pause(true); __lab.toggleAuto(true); });
let bad = 0;
const say = (n, ok, t) => { if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}  ${t}`); };

const L = await p.evaluate(process_trace => {
  const L = __lab, r = []; r.trace = [];
  for (const start of [0, 30]) {
    L.live.clear(); L.place(L.player, start, 22); L.place(L.leader, start - 26, 24);
    let tun = 0, wave = 0, t = 0, air = 0;
    while (L.player.pos.z > -330 && t < 30) {
      L.sim(1 / 60); t += 1 / 60;
      // the pads need the mirror to follow them; the picture does not matter
      L.live.update(L.player.pos.x, L.player.pos.z, 1 / 60, false);
      const v = L.player, off = Math.abs(v.pos.x - L.lineX(v.pos.z)), z = v.pos.z;
      if (z < -56 && z > -114) tun = Math.max(tun, off);
      if (z < -166 && z > -234) wave = Math.max(wave, off);
      if (!v.grounded) air++;
      if (process_trace && Math.round(t * 60) % 15 === 0) r.trace.push([z.toFixed(0), (v.pos.x - L.lineX(z)).toFixed(1), v.kph.toFixed(0), v.slip.toFixed(1), v.damage.toFixed(2), v.grounded ? '' : 'air', v.pos.y.toFixed(1)].join(' '));
    }
    r.push({ tun: +tun.toFixed(2), wave: +wave.toFixed(2), t: +t.toFixed(1), hull: +L.player.damage.toFixed(2), air: +(air / 60).toFixed(1), leader: +L.leader.damage.toFixed(2) });
  }
  return { r, trace: r.trace };
}, process.argv.includes('--trace'));
if (L.trace.length) console.log(L.trace.join('\n'));
// the bore is 9 m across and the sled 4: past 3 m off the middle it is on the wall
say('LINE', L.r.every(r => r.tun < 3 && r.wave < 3 && r.hull === 0 && r.t < 25), JSON.stringify(L.r));

if (process.argv.includes('--line')) { await close(); process.exit(0); }
const G = await p.evaluate(() => {
  const L = __lab, { THREE, renderer: R, live: S } = L, N = S.N, out = {};
  const read = () => {
    // half-float target, read back as floats through a float copy
    const t = new THREE.WebGLRenderTarget(N, N, { type: THREE.FloatType, format: THREE.RGBAFormat, depthBuffer: false });
    const m = new THREE.ShaderMaterial({ uniforms: { t: { value: S.u.tLive.value } }, depthTest: false, blending: THREE.NoBlending, toneMapped: false,
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform highp sampler2D t; void main(){gl_FragColor=texelFetch(t,ivec2(gl_FragCoord.xy),0);}' });
    const s = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q);
    R.setRenderTarget(t); R.render(s, new THREE.Camera());
    const d = new Float32Array(N * N * 4); R.readRenderTargetPixels(t, 0, 0, N, N, d); R.setRenderTarget(null); t.dispose(); m.dispose();
    return d;
  };
  const sums = d => { let net = 0, abs = 0, hi = 0, lo = 0, nan = 0; for (let i = 0; i < d.length; i += 4) { const h = d[i]; if (!(h > -9 && h < 9)) { nan++; continue; } net += h; abs += Math.abs(h); hi = Math.max(hi, h); lo = Math.min(lo, h); } const a = S.dx * S.dx; return { net: +(net * a).toFixed(3), moved: +(abs * a / 2).toFixed(2), hi: +hi.toFixed(2), lo: +lo.toFixed(2), nan }; };
  const mirror = () => { let net = 0, abs = 0; for (const h of S.H) { net += h; abs += Math.abs(h); } const a = S.c * S.c; return { net: +(net * a).toFixed(3), moved: +(abs * a / 2).toFixed(2) }; };
  const X = 210, Z = 95;                          // open dunes, steep enough to slide
  S.clear(); S.update(X, Z, 0.016);
  // two crossing grooves, a tight one, a deep one on a lee face, a landing
  for (let i = 0; i < 60; i++) {
    const a = i * 0.7, b = a + 0.7;
    S.groove(X - 20 + a, Z - 10, X - 20 + b, Z - 10, 0.5, 0.30, 0.4, 0.8);
    S.groove(X + 4, Z - 26 + a, X + 4, Z - 26 + b, 0.5, 0.30, 0, 0.8);
    const q = i * 0.07, w = q + 0.07;
    S.groove(X + 14 * Math.cos(q), Z + 14 * Math.sin(q), X + 14 * Math.cos(w), Z + 14 * Math.sin(w), 0.7, 0.42, -0.5, 0.8);
    S.update(X, Z, 0.016);
  }
  S.crater(X - 12, Z + 12, 2.3, 0.5); S.update(X, Z, 0.016);
  out.cut = sums(read()); out.cutM = mirror();
  for (let i = 0; i < 180; i++) S.update(X, Z, 0.016);
  const d = read();
  out.rest = sums(d); out.restM = mirror();
  // agreement: what is drawn, averaged over what the pads can resolve
  // at the middle of each of their cells: the drawn texels that cover it
  let n = 0, e2 = 0, worst = 0; const errs = [], k = N / S.M;
  for (let j = 0; j < S.M; j++) for (let i = 0; i < S.M; i++) {
    let g = 0; for (let v = 0; v < k; v++) for (let u = 0; u < k; u++) g += d[((j * k + v) * N + i * k + u) * 4];
    g /= k * k; const h = S.H[j * S.M + i];
    if (Math.abs(g) < 0.004 && Math.abs(h) < 0.004) continue;
    const e = Math.abs(g - h); errs.push(e); n++; e2 += e * e; worst = Math.max(worst, e);
  }
  errs.sort((a, b) => a - b);
  out.agree = { n, rms: +Math.sqrt(e2 / n).toFixed(4), p95: +errs[Math.floor(n * 0.95)].toFixed(4), worst: +worst.toFixed(3) };
  return out;
});
say('LEDGER', Math.abs(G.cut.net) < 0.01 * G.cut.moved && Math.abs(G.rest.net) < 0.02 * G.rest.moved && G.rest.nan === 0, `drawn ${JSON.stringify(G.cut)} after sliding ${JSON.stringify(G.rest)}`);
say('LEDGER (pads)', Math.abs(G.restM.net) < 0.02 * G.restM.moved, `${JSON.stringify(G.cutM)} after ${JSON.stringify(G.restM)}`);
// a groove is 30 to 40 cm deep and a runner sinks 20: within 4 is the same groove
say('AGREE', G.agree.rms < 0.04, JSON.stringify(G.agree));

const B = await p.evaluate(async () => {
  const { glsl, base } = await import('./lab/field.js?v=1');
  const { THREE, renderer: R } = __lab, N = 128;
  const t = new THREE.WebGLRenderTarget(N, N, { type: THREE.FloatType, format: THREE.RGBAFormat, depthBuffer: false });
  const m = new THREE.ShaderMaterial({ depthTest: false, blending: THREE.NoBlending, toneMapped: false, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: glsl('b') + 'void main(){vec2 p=(gl_FragCoord.xy-64.)*11.3-vec2(0.,9000.);gl_FragColor=vec4(b(p.x,p.y));}' });
  const s = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q);
  R.setRenderTarget(t); R.render(s, new THREE.Camera()); const d = new Float32Array(N * N * 4); R.readRenderTargetPixels(t, 0, 0, N, N, d); R.setRenderTarget(null);
  let w = 0; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) w = Math.max(w, Math.abs(d[(j * N + i) * 4] - base((i + 0.5 - 64) * 11.3, (j + 0.5 - 64) * 11.3 - 9000)));
  return w;
});
say('SAME', B < 0.005, `worst ${(B * 1000).toFixed(2)} mm, nine kilometres out`);
if (errors.length) { bad++; console.log('PAGE ERRORS', errors); }
await close();
process.exit(bad ? 1 : 0);
