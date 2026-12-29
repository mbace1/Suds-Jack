// The sound, played into a file: nobody here can hear it, so this checks what
// can be checked. node test/sound.mjs [out.wav] [board|runner|ray]
import { open } from './_browser.mjs'; import { writeFileSync } from 'node:fs';
const out = process.argv[2], kind = process.argv[3] || 'board';
const { page: p, base, close } = await open({ width: 100, height: 60, settle: 10 });
await p.goto(`${base}/powder/models/manifest.json`);
const R = await p.evaluate(async ([b, kind]) => {
  const { Sound } = await import(`${b}/powder/lab/sound.js?v=1`), sr = 44100, T = 20, c = new OfflineAudioContext(2, sr * T, sr), a = new Sound(c); a.startLoops();
  const parts = [['grid', 0, 2], ['launch', 2, 5], ['carve right', 5, 7], ['in the air', 7, 7.6], ['carve left', 7.6, 9.8], ['straight', 9.8, 11.5], ['cockpit', 11.5, 13.5], ['redline', 13.5, 16], ['blown', 16, 18.4], ['idle', 18.4, 20]];
  let n1 = 0.2, sp = 0;
  for (let t = 0; t < T; t += 1 / 30) {
    const at = parts.find(q => t >= q[1] && t < q[2])?.[0], carve = at?.startsWith('carve'), side = at === 'carve left' ? -1 : 1, want = { grid: 0.45, launch: 1, blown: 0.4, idle: 0.2 }[at] ?? 0.95; n1 += (want - n1) / 30 / 0.7; sp += ({ grid: 0, blown: 30, idle: 6, launch: 42, redline: 66 }[at] ?? 46) / 45 - sp / 45;
    a.drive({ n1, speed: sp, ground: at !== 'in the air', slip: carve ? 3.5 : 0.3, edge: carve ? 1.3 : 0, lean: carve ? side * 0.6 : 0, sink: carve ? 0.32 : 0.12, od: at === 'redline', red: at === 'redline' && t > 14.5, heat: 0.95, packed: false, inside: at === 'cockpit', kind, dead: at === 'blown', left: 14 + 8 * Math.sin(t), right: 18, rivals: [{ d: Math.abs(t - 10.5) * 22 + 5, n1: 0.9, pan: Math.max(-0.8, Math.min(0.8, (t - 10.5) * 1.5)), rate: t < 10.5 ? 1.07 : 0.94, kind: 'ray' }, { d: 999 }] }, t);
  }
  a.light(false, 0.4); a.light(false, 1.0); a.light(true, 2.0); a.release(1.2, 7.0); a.land(5, 7.6); a.release(1.2, 9.8); a.gate(10.4); a.overheat(16); a.impact(14, 17.8);
  const B = await c.startRendering(), l = B.getChannelData(0), r = B.getChannelData(1), res = parts.map(([n, s, e]) => {
    let q = 0, pk = 0, hot = 0, bal = [0, 0]; const i0 = Math.round((s + 0.35 * Math.min(1, e - s)) * sr), i1 = Math.round((e - 0.03) * sr); for (let i = i0; i < i1; i++) { q += l[i] ** 2 + r[i] ** 2; pk = Math.max(pk, Math.abs(l[i]), Math.abs(r[i])); hot += Math.abs(l[i]) > 0.92; bal[0] += l[i] ** 2; bal[1] += r[i] ** 2; }
    // where the energy sits: four bands by one-pole splits
    const cut = [160, 700, 2800], e4 = [0, 0, 0, 0], y = [0, 0, 0]; for (let i = i0; i < i1; i++) { const x = l[i] + r[i]; for (let k = 0; k < 3; k++) y[k] += (x - y[k]) * (1 - Math.exp(-6.283 * cut[k] / sr)); e4[0] += y[0] ** 2; e4[1] += (y[1] - y[0]) ** 2; e4[2] += (y[2] - y[1]) ** 2; e4[3] += (x - y[2]) ** 2; } const sum = e4.reduce((a, b) => a + b);
    return { n, db: 10 * Math.log10(q / 2 / (i1 - i0)), pk, hot: hot / (i1 - i0), side: 10 * Math.log10(bal[1] / bal[0]), bands: e4.map(v => Math.round(100 * v / sum)) };
  });
  // a picture of it: log frequency up, time across
  const W = 900, H = 300, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), im = g.createImageData(W, H), N = 2048, F = 120;
  for (let x = 0; x < W; x++) { const o = Math.min(l.length - N, Math.floor(x / W * l.length)); for (let k = 0; k < F; k++) { const f = 40 * Math.pow(300, k / F), w = 2 * Math.PI * f / sr, M = Math.min(N, Math.round(sr / f * 14)); let re = 0, i2 = 0; for (let i = 0; i < M; i += 2) { const h = 0.5 - 0.5 * Math.cos(6.283 * i / M), v = (l[o + i] + r[o + i]) * h; re += v * Math.cos(w * i); i2 += v * Math.sin(w * i); } const db = Math.max(0, Math.min(1, (20 * Math.log10(Math.hypot(re, i2) / M + 1e-7) + 80) / 62)); for (let y = 0; y < H / F; y++) { const q = ((H - 1 - Math.floor(k * H / F) - y) * W + x) * 4; im.data[q] = 255 * Math.min(1, db * 1.8); im.data[q + 1] = 255 * Math.max(0, db * 1.7 - 0.6); im.data[q + 2] = 255 * Math.max(0, 0.5 * db + db * db * 0.3); im.data[q + 3] = 255; } } }
  g.putImageData(im, 0, 0); g.fillStyle = '#fff'; g.font = '12px sans-serif'; for (const [n, s] of parts) { g.fillRect(s / T * W, 0, 1, H); g.fillText(n, s / T * W + 3, 12); }
  const pcm = new Int16Array(l.length * 2); for (let i = 0; i < l.length; i++) { pcm[i * 2] = l[i] * 32767; pcm[i * 2 + 1] = r[i] * 32767; } let s = ''; const u = new Uint8Array(pcm.buffer); for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768));
  return { res, png: cv.toDataURL(), pcm: btoa(s) };
}, [base, kind]);
await close();
for (const q of R.res) console.log(q.n.padEnd(12), `${q.db.toFixed(1)} dB  peak ${q.pk.toFixed(2)}  right-left ${q.side.toFixed(1)} dB  low/body/mid/high ${q.bands.join('/')}  near clip ${(q.hot * 100).toFixed(2)}%`);
if (out) { const d = Buffer.from(R.pcm, 'base64'), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + d.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(44100, 24); h.writeUInt32LE(176400, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(d.length, 40); writeFileSync(out, Buffer.concat([h, d])); writeFileSync(out.replace(/\.wav$/, '.png'), Buffer.from(R.png.split(',')[1], 'base64')); }
const G = Object.fromEntries(R.res.map(q => [q.n, q])), bad = []; const need = (ok, t) => ok || bad.push(t);
need(R.res.every(q => Number.isFinite(q.db) && q.pk <= 1), 'levels broken'); need(R.res.every(q => q.hot < 0.01), 'clipping'); need(G.redline.db > G.straight.db + 1, 'the redline is not louder'); need(G['carve right'].side > 0.5 && G['carve left'].side < -0.5, 'the edge is not on its side'); need(G.cockpit.bands[3] < G.straight.bands[3], 'the glass does not dull it'); need(G['in the air'].bands[2] + G['in the air'].bands[3] < G['carve right'].bands[2] + G['carve right'].bands[3], 'the snow does not stop in the air');
console.log(bad.length ? 'FAIL ' + bad.join(', ') : 'PASS'); process.exit(bad.length ? 1 : 0);
